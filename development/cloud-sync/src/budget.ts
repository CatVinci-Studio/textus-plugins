import { SyncError } from "./model";

/** The window a service counts an account's requests in (Nutstore: 600
 *  in 30 minutes on a free account; help.jianguoyun.com/?p=2064). */
export const WINDOW_MS = 30 * 60_000;

/** A service's request quota, as this device keeps under it. */
export interface Quota {
  /** Never more requests than this in a window: one more is refused here. */
  limit: number;
  /** From this many, no transfer starts: the rest of the window is for
   *  finishing (the folder's record, the lock). */
  stopAt: number;
  /** A paused sync goes on once the window holds fewer than this. */
  resumeBelow: number;
}

/** What is kept between runs and restarts, per account. */
export interface BudgetData {
  times: number[];
  blockedUntil?: number;
  /** A sync stopped for the budget: files in step, of all. */
  paused?: [number, number];
}

export interface BudgetStore {
  load(): Promise<unknown>;
  save(data: BudgetData): Promise<void>;
}

/** Saved after this many requests, and when a run ends: a restart forgets
 *  at most this many, which `limit`'s margin under the real quota covers. */
const SAVE_EVERY = 10;

/**
 * One account's requests in the last half hour, counted here so a sync
 * stays under the service's quota instead of running into its block:
 * near the quota it stops starting transfers (`low`), and says when it can
 * go on (`resumeAt`). Requests from other devices aren't seen; a block
 * that comes anyway is noted (`blocked`) and waited out whole.
 */
export class Budget {
  private times: number[] = [];
  blockedUntil = 0;
  paused?: [number, number];
  private unsaved = 0;
  private saving = Promise.resolve();
  constructor(
    readonly quota: Quota,
    private store?: BudgetStore,
    private clock: () => number = Date.now,
  ) {}
  async load() {
    const d = (await this.store?.load().catch(() => null)) as
      Partial<BudgetData> | null | undefined;
    if (!d || typeof d !== "object") return this;
    if (Array.isArray(d.times))
      this.times = d.times
        .filter((t): t is number => Number.isFinite(t))
        .sort((a, b) => a - b)
        .slice(-this.quota.limit);
    if (Number.isFinite(d.blockedUntil)) this.blockedUntil = d.blockedUntil!;
    if (
      Array.isArray(d.paused) &&
      d.paused.length === 2 &&
      d.paused.every(Number.isFinite)
    )
      this.paused = [d.paused[0], d.paused[1]];
    return this;
  }
  /** Requests in the window now. */
  used(): number {
    const since = this.clock() - WINDOW_MS;
    while (this.times.length && this.times[0] <= since) this.times.shift();
    return this.times.length;
  }
  get isBlocked() {
    return this.clock() < this.blockedUntil;
  }
  /** No transfer should start now. */
  low(): boolean {
    return this.isBlocked || this.used() >= this.quota.stopAt;
  }
  /** Before each request: counted, or refused when the budget is spent. */
  take() {
    if (this.isBlocked)
      throw new SyncError("serviceBlocked", [this.resumeAt()]);
    if (this.used() >= this.quota.limit)
      throw new SyncError("requestBudget", [this.resumeAt()]);
    this.times.push(this.clock());
    if (++this.unsaved >= SAVE_EVERY) void this.save();
  }
  /** The service blocked the account anyway: nothing goes till the window
   *  has passed. */
  blocked() {
    this.blockedUntil = this.clock() + WINDOW_MS;
    void this.save();
  }
  /** When a sync may go on: the block's end, else once the window holds
   *  fewer than `resumeBelow` requests. */
  resumeAt(): number {
    const now = this.clock();
    if (now < this.blockedUntil) return this.blockedUntil;
    const n = this.used();
    const keep = this.quota.resumeBelow;
    return n < keep ? now : this.times[n - keep] + WINDOW_MS + 1_000;
  }
  /** Until when a new sync waits: a pause or block not over yet, or a
   *  budget spent; 0 to go now. */
  waitUntil(): number {
    if (!this.isBlocked && !this.paused && this.used() < this.quota.stopAt)
      return 0;
    const at = this.resumeAt();
    return at > this.clock() ? at : 0;
  }
  save(): Promise<void> {
    if (!this.store) return Promise.resolve();
    this.unsaved = 0;
    const data: BudgetData = { times: [...this.times] };
    if (this.blockedUntil > this.clock()) data.blockedUntil = this.blockedUntil;
    if (this.paused) data.paused = this.paused;
    this.saving = this.saving
      .then(() => this.store!.save(data))
      .catch(() => {});
    return this.saving;
  }
}
