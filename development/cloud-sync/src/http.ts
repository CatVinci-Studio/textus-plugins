import { AwsV4Signer } from "aws4fetch";
import { hash } from "./content";
import { providers, type Pace } from "./config";
import { maskPath, reasonOf, type RequestLog } from "./request-log";
import { WINDOW_MS, type Budget } from "./budget";
import { SyncError, type Config, type Credentials } from "./model";

export type Fetch = Textus.Net["fetch"];
export type Response = Awaited<ReturnType<Fetch>>;
export const pause = (ms: number) =>
  new Promise((resolve) => setTimeout(resolve, ms));
export const encodePath = (path: string) =>
  path.split("/").map(encodeURIComponent).join("/");

/** What may be sent again after no answer, or a gateway's (502, 504):
 *  asking twice changes nothing. A MOVE may have happened. A busy answer
 *  (429, 503) did nothing, so anything is sent again after it. */
const REPEATABLE = new Set([
  "GET",
  "HEAD",
  "PUT",
  "DELETE",
  "PROPFIND",
  "MKCOL",
]);
/** Sent again after no answer or a gateway's, at most this many times in all. */
const ATTEMPTS = 4;
/** The longest wait a service may name (Retry-After) before a sync stops
 *  for now rather than wait it out. */
const LONGEST_WAIT_S = 60;
/** Headers that change what a server does, shown in the request log. */
const NOTED = ["depth", "overwrite", "if-none-match", "if-match"];

export interface RequesterOptions {
  /** Tests run a service's pace faster. */
  pace?: Partial<Pace>;
  log?: RequestLog;
  root?: string;
  /** What pacing counts time by; tests pass the one their sleep moves. */
  clock?: () => number;
  /** The account's request budget, where the service has a quota. */
  budget?: Budget;
}

export interface SendOptions {
  /** Sent again after no clear answer (REPEATABLE's methods by default). */
  repeat?: boolean;
  /** Told of a send that may have landed unanswered. */
  unsure?: () => void;
  /** False where the body carries its own permission (Kodo's upload). */
  signed?: boolean;
}

/** At most `concurrent` requests at once, started `gap` ms apart. */
class Gate {
  private active = 0;
  private waiting: (() => void)[] = [];
  private next = 0;
  constructor(
    private pace: Pace,
    private sleep: (ms: number) => Promise<unknown>,
    private clock: () => number,
  ) {}
  async enter() {
    while (this.active >= this.pace.concurrent)
      await new Promise<void>((wake) => this.waiting.push(wake));
    this.active++;
    const now = this.clock();
    const at = Math.max(now, this.next);
    this.next = at + this.pace.gap;
    if (at > now) await this.sleep(at - now);
  }
  leave() {
    this.active--;
    this.waiting.shift()?.();
  }
}

/**
 * Requests to one storage service as its pace allows (config.ts): signed
 * or signed in, held to so many at once and so far apart, a busy answer
 * waited out and sent again. Everything a sync sends goes through here.
 */
export class Requester {
  /** The server's clock minus ours, from its last answer's Date. */
  skew = 0;
  /** Until when every request waits: the server asked to be left. */
  private quietUntil = 0;
  /** Why requests stopped: still busy after the pace's tries. Nutstore's
   *  block lasts minutes, so the run's other requests (a probe's cleanup,
   *  the lock's release) fail at once rather than each wait it out again
   *  and spend the account's quota. */
  private gaveUp?: SyncError;
  private cache = new Map<string, ArrayBuffer>();
  private gate: Gate;
  readonly pace: Pace;
  /** Told when the server asks to wait, in seconds: the status says so. */
  onWait?: (seconds: number) => void;
  readonly log?: RequestLog;
  /** The remote folder's path on the server, for the log's paths. */
  private root: string;
  private clock: () => number;
  readonly budget?: Budget;
  constructor(
    private config: Config,
    private credentials: Credentials,
    private fetch: Fetch,
    private sleep: (ms: number) => Promise<unknown> = pause,
    options: RequesterOptions = {},
  ) {
    this.pace = { ...providers[config.provider].pace, ...options.pace };
    this.log = options.log;
    this.root = options.root ?? "";
    this.clock = options.clock ?? Date.now;
    this.budget = options.budget;
    this.gate = new Gate(this.pace, sleep, this.clock);
  }
  private get s3() {
    return providers[this.config.provider].transport === "s3";
  }
  private async headers(
    method: string,
    url: string,
    body: Uint8Array | undefined,
    extra: Record<string, string>,
  ): Promise<Record<string, string>> {
    if (this.s3) {
      const signed = await new AwsV4Signer({
        url,
        method,
        body: body?.slice().buffer,
        headers: {
          ...extra,
          "x-amz-content-sha256": await hash(body ?? new Uint8Array()),
        },
        accessKeyId: this.credentials.account,
        secretAccessKey: this.credentials.secret,
        sessionToken: this.credentials.sessionToken || undefined,
        service: "s3",
        region: this.config.region,
        cache: this.cache,
      }).sign();
      return Object.fromEntries(signed.headers.entries());
    }
    const bytes = new TextEncoder().encode(
      `${this.credentials.account}:${this.credentials.secret}`,
    );
    return {
      ...extra,
      Authorization: `Basic ${btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join(""))}`,
    };
  }
  /** One request, sent again while the server is busy (its pace's tries),
   *  and after no clear answer if `repeat` (not a MOVE, nor the lock's
   *  DELETE: done the first time, a second could take another device's
   *  lock). Still busy after that: the sync stops ("serviceBusy"). */
  async send(
    method: string,
    url: string,
    body?: Uint8Array,
    extra: Record<string, string> = {},
    {
      repeat = REPEATABLE.has(method),
      unsure,
      signed = true,
    }: SendOptions = {},
  ): Promise<Response> {
    let busyCount = 0;
    if (this.gaveUp) throw this.gaveUp;
    for (let attempt = 0; ; attempt++) {
      const quiet = this.quietUntil - this.clock();
      if (quiet > 0) await this.sleep(quiet);
      const headers = signed
        ? await this.headers(method, url, body, extra)
        : { ...extra };
      try {
        this.budget?.take();
      } catch (error) {
        throw (this.gaveUp = error as SyncError);
      }
      await this.gate.enter();
      const started = Date.now();
      let response: Response;
      try {
        response = await this.fetch(url, { method, body, headers });
      } catch {
        this.note(method, url, extra, "no answer", started);
        if (!repeat || attempt + 1 >= ATTEMPTS)
          throw new SyncError("networkError");
        unsure?.();
        await this.sleep(backoff(500, attempt));
        continue;
      } finally {
        this.gate.leave();
      }
      // A refusal's body read once: its reason, the log and the caller.
      if (response.status >= 400) response = await buffered(response);
      await this.note(method, url, extra, response, started);
      // Textus never follows https:// to http://: the password would go on
      // in the clear. It hands the redirect back, which says why here.
      if (
        response.status >= 300 &&
        response.status < 400 &&
        url.startsWith("https:") &&
        /^http:/i.test(response.headers["location"] ?? "")
      )
        throw new SyncError("insecureRedirect");
      const date = Date.parse(response.headers["date"] ?? "");
      if (Number.isFinite(date)) this.skew = date - Date.now();
      const busy = [429, 503].includes(response.status);
      const gateway = [502, 504].includes(response.status);
      // Nutstore's quota spent: blocked for up to half an hour, so asking
      // again in a minute only spends more. Nothing more till it is over.
      if (
        response.status === 503 &&
        reasonOf(await response.text()) === "BlockedTemporarily"
      ) {
        this.budget?.blocked();
        const until = this.budget?.resumeAt() ?? this.clock() + WINDOW_MS;
        throw (this.gaveUp = new SyncError("serviceBlocked", [until]));
      }
      if (busy) {
        const asked = retryAfter(response.headers["retry-after"]);
        if (++busyCount >= this.pace.busyTries)
          throw (this.gaveUp = new SyncError(
            response.status === 429 ? "rateLimited" : "serviceBusy",
            [response.status],
          ));
        if (asked > LONGEST_WAIT_S)
          throw (this.gaveUp = new SyncError("rateLimited"));
        const wait = Math.max(
          backoff(this.pace.busyWait, busyCount - 1),
          asked * 1000,
        );
        // Busy is for every request: the others hold back too.
        this.quietUntil = Math.max(this.quietUntil, this.clock() + wait);
        this.onWait?.(Math.ceil(wait / 1000));
        await this.sleep(wait);
        continue;
      }
      if (!gateway || !repeat || attempt + 1 >= ATTEMPTS) return response;
      unsure?.();
      await this.sleep(backoff(500, attempt));
    }
  }
  /** The request in the log, when it is on: never a credential or a name. */
  private async note(
    method: string,
    url: string,
    extra: Record<string, string>,
    response: Response | "no answer",
    started: number,
  ) {
    const log = this.log;
    if (!log?.on) return;
    const notes = Object.entries(extra)
      .filter(([k]) => NOTED.includes(k.toLowerCase()))
      .map(([k, v]) => `${k}: ${v}`);
    if (extra.Destination) notes.push(`to ${this.pathOf(extra.Destination)}`);
    let reason: string | undefined;
    if (response !== "no answer" && response.status >= 400)
      reason = reasonOf(await response.text().catch(() => ""));
    log.add(
      {
        method,
        path: this.pathOf(url),
        notes,
        status: response === "no answer" ? response : response.status,
        ms: Date.now() - started,
        reason,
      },
      started,
    );
  }
  /** A request's path as the log shows it: under the remote folder, by
   *  shape; above it (a parent folder made), by depth only. */
  private pathOf(url: string): string {
    let parsed: URL;
    try {
      parsed = new URL(url);
    } catch {
      return "<invalid>";
    }
    const query = parsed.search ? "?list" : "";
    const path = parsed.pathname;
    if (path === this.root || path === `${this.root}/`)
      return `<folder>/${query}`;
    if (this.root && path.startsWith(`${this.root}/`))
      return maskPath(path.slice(this.root.length + 1)) + query;
    const depth = path.split("/").filter(Boolean).length;
    return `<server>/${"<name>/".repeat(Math.max(0, depth - 1))}`;
  }
}

/** An answer whose body is read once and kept. */
async function buffered(response: Response): Promise<Response> {
  const data = await response.bytes().catch(() => new Uint8Array());
  const text = () => new TextDecoder().decode(data);
  return {
    ...response,
    bytes: async () => data,
    text: async () => text(),
    json: async () => JSON.parse(text()),
  };
}

/** A pause before sending again: doubling from `first`, give or take a
 *  fifth, so requests that met the same busy server spread out. */
function backoff(first: number, attempt: number): number {
  return first * 2 ** attempt * (0.8 + Math.random() * 0.4);
}

/** Retry-After in seconds: a number, or a date (HTTP's two forms). */
export function retryAfter(value: string | undefined): number {
  if (!value) return 0;
  const seconds = Number(value);
  if (Number.isFinite(seconds)) return Math.max(0, seconds);
  const at = Date.parse(value);
  return Number.isFinite(at) ? Math.max(0, (at - Date.now()) / 1000) : 0;
}

/** Whether the answer is a success (2xx); otherwise the error it means. */
export function require(response: Response) {
  if (response.status >= 200 && response.status < 300) return;
  if ([401, 403].includes(response.status))
    throw new SyncError("permissionError", [response.status]);
  if (response.status === 429) throw new SyncError("rateLimited");
  if (response.status === 503) throw new SyncError("serviceBusy", [503]);
  if (response.status === 507) throw new SyncError("quotaError");
  throw new SyncError("httpError", [response.status]);
}
