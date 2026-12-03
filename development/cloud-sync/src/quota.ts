import { Budget, type Quota } from "./budget";
import { providers } from "./config";
import { hash } from "./content";
import { SyncError, encode, type Config, type Result } from "./model";

/** The errors that mean "the quota, wait": not a failure. */
export const QUOTA_CODES = ["requestBudget", "serviceBlocked"];

interface Storage {
  get(key: string): Promise<unknown>;
  set(key: string, value: unknown): Promise<void>;
}

/**
 * The request budgets of the accounts this device syncs with, where the
 * service has a quota (Nutstore), kept in plugin storage: a sync near the
 * quota pauses, and goes on by itself when the half hour frees (`resume`
 * runs then), after a restart too.
 */
export class QuotaPauses {
  private budgets = new Map<string, Promise<Budget>>();
  private timer?: ReturnType<typeof setTimeout>;
  constructor(
    private storage: Storage,
    private resume: () => void,
    private now: () => number = Date.now,
  ) {}
  /** The account's budget; none where its service has no quota. */
  async of(config: Config, account: string): Promise<Budget | undefined> {
    const { quota } = providers[config.provider] as { quota?: Quota };
    if (!quota || !account) return undefined;
    const id = await hash(
      encode([config.provider, config.endpoint, account.toLowerCase()]),
    );
    const key = `budget:${id.slice(0, 32)}`;
    let budget = this.budgets.get(key);
    if (!budget) {
      budget = new Budget(quota, {
        load: () => this.storage.get(key),
        save: (data) => this.storage.set(key, data),
      }).load();
      this.budgets.set(key, budget);
    }
    return budget;
  }
  /** Throws, and has the sync go on later, while the budget says wait. */
  check(budget?: Budget) {
    const at = budget?.waitUntil();
    if (!budget || !at) return;
    this.schedule(at);
    throw new SyncError(budget.isBlocked ? "serviceBlocked" : "requestBudget", [
      at,
    ]);
  }
  /** A run's end: a pause kept, and its sync goes on when it may. */
  async finished(budget: Budget | undefined, result: Result) {
    if (!budget) return;
    budget.paused = result.paused;
    await budget.save();
    if (result.paused) this.schedule(budget.resumeAt());
  }
  /** A refusal for the quota (QUOTA_CODES) mid-run: goes on later too. */
  stopped(error: SyncError) {
    const at = Number(error.args[0]);
    if (QUOTA_CODES.includes(error.code) && Number.isFinite(at))
      this.schedule(at);
  }
  schedule(at: number) {
    clearTimeout(this.timer);
    // A little after: the window's oldest request has surely left it.
    this.timer = setTimeout(
      () => this.resume(),
      Math.max(1_000, at - this.now() + 2_000),
    );
  }
  stop() {
    clearTimeout(this.timer);
  }
}

/** The status for a pause: how far the sync got, and when it goes on. */
export function pauseText(
  t: (key: string, ...args: unknown[]) => string,
  language: string,
  code: string,
  at: number,
  paused?: [number, number],
): string {
  let time: string;
  try {
    time = new Date(at).toLocaleTimeString(language, {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    time = new Date(at).toISOString().slice(11, 16);
  }
  const n = (v: number) => {
    try {
      return v.toLocaleString(language);
    } catch {
      return String(v);
    }
  };
  if (code === "serviceBlocked") return t("quotaBlocked", time);
  return paused
    ? t("quotaPaused", n(paused[0]), n(paused[1]), time)
    : t("quotaWait", time);
}
