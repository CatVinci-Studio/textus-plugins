import { deviceOf, type Device } from "./device";
import {
  KEEP_DAYS,
  LAYOUTS,
  MAX_FILE_MIB,
  PARALLEL,
  SyncError,
  type Config,
  type KeepDays,
} from "./model";

export const defaults: Config = {
  provider: "s3",
  layout: "chunks",
  endpoint: "",
  region: "us-east-1",
  bucket: "",
  prefix: "textus/my-workspace",
  pathStyle: true,
  automatic: false,
  interval: 5,
  saveGap: 0,
  exclude: "",
  gitignore: false,
  obsidian: false,
  encrypt: false,
  keepDays: 90,
  parallel: 8,
  maxFileMiB: 128,
};
/** How requests go to a service (transport.ts): at most `concurrent` at
 *  once, starts `gap` ms apart; a busy answer (503, 429) waited out
 *  `busyWait` ms (doubling from it, unless the service names a wait) and
 *  sent `busyTries` times in all before the sync stops for now. */
export type { Quota } from "./budget";
import type { Quota } from "./budget";
export interface Pace {
  concurrent: number;
  gap: number;
  busyWait: number;
  busyTries: number;
}

// saveGap: a new connection's wait, in minutes, between a save and its
// sync; Nutstore caps requests per account, so it starts at 3, and with
// few transfers at once (parallel). plainHttp: a server the user runs (a
// NAS, MinIO at home) is often plain HTTP; a hosted service never is.
// layout: what a new connection starts with - a WebDAV folder is one
// people open in the service's web app, so as plain files. safeWrite: a
// plain folder's file written beside it, then moved over it, so it is
// never seen half written; Nutstore keeps its own versions of a file a
// PUT replaces, and its own app writes so.
// pace: Nutstore's own Obsidian plugin sends one request at a time,
// 200 ms apart; a 503 other than its block is waited for 30 s once.
// quota (budget.ts): Nutstore counts 600 requests per account in 30
// minutes (free; 1,500 paid), then answers 503 "BlockedTemporarily" to
// everything till the half hour is over - seen on a real account
// (reports/2026-12-02-cloud-sync). This device keeps to 550 and stops
// starting transfers at 480; a paused sync goes on below 150.
export const providers = {
  s3: {
    transport: "s3",
    endpoint: "",
    saveGap: 0,
    parallel: 8,
    plainHttp: true,
    layout: "chunks",
    safeWrite: false,
    pace: { concurrent: 32, gap: 0, busyWait: 500, busyTries: 4 },
  },
  webdav: {
    transport: "dav",
    endpoint: "",
    saveGap: 0,
    parallel: 4,
    plainHttp: true,
    layout: "plain",
    safeWrite: true,
    pace: { concurrent: 8, gap: 0, busyWait: 500, busyTries: 4 },
  },
  nutstore: {
    transport: "dav",
    endpoint: "https://dav.jianguoyun.com/dav",
    saveGap: 3,
    parallel: 2,
    plainHttp: false,
    layout: "plain",
    safeWrite: false,
    pace: { concurrent: 1, gap: 200, busyWait: 30_000, busyTries: 2 },
    quota: { limit: 550, stopAt: 480, resumeBelow: 150 },
  },
} as const satisfies Record<
  Config["provider"],
  {
    transport: "s3" | "dav";
    endpoint: string;
    saveGap: number;
    parallel: number;
    plainHttp: boolean;
    layout: Config["layout"];
    safeWrite: boolean;
    pace: Pace;
    quota?: Quota;
  }
>;

/** Whether an address as typed goes in the clear: the form warns. */
export const unencrypted = (endpoint: string) =>
  /^http:\/\//i.test(endpoint.trim());

/** The first Textus whose plugin requests may be plain http:// (network:*). */
const PLAIN_HTTP_FROM = [1, 4, 9];

/** Whether this Textus sends a plain http:// request. Only the core
 *  major.minor.patch counts, so 1.4.9-rc.1 does; a missing or odd version
 *  is taken as too old, the safe side: the address is refused here, with
 *  a reason, rather than failing later in the app. */
export function plainHttpSupported(appVersion?: string): boolean {
  const core = /^v?(\d+)\.(\d+)\.(\d+)(?![\d.])/.exec(
    String(appVersion ?? "").trim(),
  );
  if (!core) return false;
  const parts = core.slice(1).map(Number);
  for (let i = 0; i < 3; i++)
    if (parts[i] !== PLAIN_HTTP_FROM[i]) return parts[i] > PLAIN_HTTP_FROM[i];
  return true;
}

/** An http:// address on a Textus that would refuse it. */
export function checkPlainHttp(endpoint: string, appVersion?: string) {
  if (unencrypted(endpoint) && !plainHttpSupported(appVersion))
    throw new SyncError("plainHttpNeedsNewerTextus");
}

export function relativePath(value: string): boolean {
  return (
    value.length > 0 &&
    value.length <= 1024 &&
    !/[\\\x00-\x1f\x7f:*?"<>|]/.test(value) &&
    value
      .split("/")
      .every(
        (part) =>
          part !== "" &&
          part !== "." &&
          part !== ".." &&
          !/[. ]$/.test(part) &&
          !/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(part),
      )
  );
}

export function normalizeConfig(
  input: Partial<Config>,
  device: Pick<Device, "parallel" | "maxFileMiB"> = deviceOf(),
): Config {
  const c = { ...defaults, ...input };
  if (!Object.hasOwn(providers, c.provider))
    throw new SyncError("invalidConfig");
  c.prefix = String(c.prefix)
    .trim()
    .replace(/^\/+|\/+$/g, "");
  if (!relativePath(c.prefix)) throw new SyncError("invalidPrefix");
  c.region = String(c.region).trim() || "us-east-1";
  if (!/^[a-z0-9-]+$/.test(c.region)) throw new SyncError("invalidConfig");
  c.bucket = String(c.bucket).trim();
  const spec = providers[c.provider];
  c.endpoint = (spec.endpoint || String(c.endpoint).trim()).replace(/\/+$/, "");
  if (spec.transport === "s3") {
    if (
      !/^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/.test(c.bucket) ||
      c.bucket.includes("..")
    )
      throw new SyncError("invalidBucket");
    c.endpoint ||= `https://s3.${c.region}.amazonaws.com`;
  } else {
    c.region = "";
    c.bucket = "";
    c.pathStyle = false;
  }
  let url: URL;
  try {
    url = new URL(c.endpoint);
  } catch {
    throw new SyncError("invalidEndpoint");
  }
  // As typed: an http:// address is never made https://, nor the reverse.
  const scheme =
    url.protocol === "https:" || (spec.plainHttp && url.protocol === "http:");
  if (!scheme || url.username || url.password || url.search || url.hash)
    throw new SyncError("invalidEndpoint");
  if (
    url.pathname.split("/").some((p) => {
      try {
        return /[\\\x00-\x1f]/.test(decodeURIComponent(p));
      } catch {
        return true;
      }
    })
  )
    throw new SyncError("invalidEndpoint");
  c.endpoint = url.toString().replace(/\/+$/, "");
  c.pathStyle = c.pathStyle !== false;
  c.automatic = c.automatic === true;
  c.exclude = String(c.exclude ?? "").slice(0, 20_000);
  c.gitignore = c.gitignore === true;
  c.obsidian = c.obsidian === true;
  c.layout = (LAYOUTS as readonly string[]).includes(c.layout)
    ? c.layout
    : "chunks";
  // A plain folder is the files as they are: nothing to encrypt them with.
  c.encrypt = c.encrypt === true && c.layout === "chunks";
  c.keepDays = Number(c.keepDays) as KeepDays;
  if (!KEEP_DAYS.includes(c.keepDays)) c.keepDays = defaults.keepDays;
  c.keepPending = c.keepPending === true;
  c.interval = Number(c.interval);
  if (!Number.isInteger(c.interval) || c.interval < 1 || c.interval > 1440)
    throw new SyncError("invalidInterval");
  c.saveGap = Number(input.saveGap ?? spec.saveGap);
  if (!Number.isInteger(c.saveGap) || c.saveGap < 0 || c.saveGap > 60)
    throw new SyncError("invalidSaveGap");
  const parallel = Math.min(spec.parallel, device.parallel);
  c.parallel = Number(input.parallel ?? parallel);
  if (!(PARALLEL as readonly number[]).includes(c.parallel))
    c.parallel = parallel;
  c.maxFileMiB = Number(input.maxFileMiB ?? device.maxFileMiB);
  if (!(MAX_FILE_MIB as readonly number[]).includes(c.maxFileMiB))
    c.maxFileMiB = device.maxFileMiB;
  return c;
}

/** A connection typed in, with the folder's options when it has some: a
 *  different service starts from its own wait and transfers. */
export function withConnection(
  saved: Config | null,
  connection: Partial<Config>,
): Partial<Config> {
  if (!saved) return connection;
  if (saved.provider === connection.provider)
    return { ...saved, ...connection };
  const { saveGap: _gap, parallel: _parallel, ...options } = saved;
  return { ...options, ...connection };
}

/** What names a connection's keys and sync record. A plain folder's is
 *  its own: the same remote folder in the other layout is another one
 *  (and refused). Textus's format adds nothing, so a connection saved
 *  before 0.12 keeps its keys and record. */
export function identity(c: Config): string {
  return JSON.stringify([
    providers[c.provider].transport,
    c.endpoint,
    c.bucket,
    c.region,
    c.pathStyle,
    c.prefix,
    ...(c.layout === "plain" ? ["plain"] : []),
  ]);
}

// Obsidian's bases and canvases are text too.
const documents = /\.(md|markdown|mdown|mkd|txt|csv|base|canvas)$/i;
const attachments =
  /\.(png|jpe?g|gif|webp|svg|avif|bmp|ico|heic|pdf|docx?|xlsx?|pptx?|odt|ods|odp|mp3|wav|m4a|ogg|mp4|mov|webm)$/i;
const ignored = new Set(["node_modules", "dist", "build", "target", "vendor"]);
export const isText = (path: string) =>
  documents.test(path) || /\.svg$/i.test(path) || isObsidianSetting(path);
/** Obsidian's own settings a sync may carry, when asked: none of its
 *  plugins' code, nor what differs per machine (workspace.json). */
export const OBSIDIAN_SETTINGS = [
  "app.json",
  "appearance.json",
  "hotkeys.json",
  "bookmarks.json",
  "graph.json",
  "core-plugins.json",
  "types.json",
];
export const isObsidianSetting = (path: string) =>
  path.startsWith(".obsidian/") &&
  OBSIDIAN_SETTINGS.includes(path.slice(".obsidian/".length));
export function inScope(path: string): boolean {
  if (!relativePath(path)) return false;
  if (isObsidianSetting(path)) return true;
  const parts = path.split("/");
  if (parts[0] === ".textus") {
    return (
      /^\.textus\/(agent|style|style\.previous)\.md$/.test(path) ||
      (/^\.textus\/(library|memory|skills)\/.+\.md$/i.test(path) &&
        parts.slice(1).every((p) => !p.startsWith(".")))
    );
  }
  return (
    parts.every((p) => !p.startsWith(".") && !ignored.has(p.toLowerCase())) &&
    (documents.test(path) || attachments.test(path))
  );
}
export function descend(path: string): boolean {
  return (
    relativePath(path) &&
    path
      .split("/")
      .every((p) => !p.startsWith(".") && !ignored.has(p.toLowerCase()))
  );
}
