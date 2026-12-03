/**
 * The requests a session sent, kept while the person has the log on, to
 * copy into a bug report: method, the path's shape, a few headers that
 * change what a server does, the status and the time taken. Never an
 * account, a key, a header's secret, a file's or folder's name, nor any
 * content: names become <name>.md, Textus's own files keep theirs.
 */

export interface Logged {
  /** Milliseconds since the log started. */
  at: number;
  method: string;
  path: string;
  /** What a server reads besides the path: Depth, Overwrite, a condition. */
  notes: string[];
  /** The status, or "no answer" when the request failed before one. */
  status: number | "no answer";
  ms: number;
  /** A service's own name for an error (Nutstore's s:exception, S3's
   *  Code), when its answer said one. */
  reason?: string;
}

/** Kept at most: the newest. */
const KEPT = 400;

/** Textus's own names in a cloud folder, kept as they are. */
const OWN = new Set([
  "v1",
  "v2",
  "blocks",
  "snapshots",
  "probes",
  "pending",
  "tmp",
  "head.json",
  "head.bin",
  "lock.json",
  "history.json",
  "history.bin",
  ".textus-sync",
  "state.json",
]);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/;

/** One part of a path, with nothing of its name left. */
function maskPart(part: string, previous: string | undefined): string {
  if (OWN.has(part)) return part;
  const temporary = /^(.*)\.tmp-[0-9a-f-]{36}$/.exec(part);
  if (temporary) return `${maskPart(temporary[1], previous)}.tmp-<uuid>`;
  const uuid = UUID.exec(part);
  if (uuid) return `<uuid>${part.slice(36)}`;
  if (/^[0-9a-f]{64}$/.test(part)) return "<hash>";
  if (previous === "blocks" && /^[0-9a-f]{2}$/.test(part)) return "<xx>";
  // The extension says what kind of file failed, not which.
  const ext = /\.([A-Za-z0-9]{1,8})$/.exec(part)?.[1];
  return ext ? `<name>.${ext.toLowerCase()}` : "<name>";
}

/** A path under the remote folder as the log shows it. */
export function maskPath(relative: string): string {
  if (!relative) return "<folder>/";
  const parts = relative.split("/");
  const out = parts.map((p, i) =>
    p === "" ? "" : maskPart(safeDecode(p), safeDecode(parts[i - 1] ?? "")),
  );
  return `<folder>/${out.join("/")}`;
}

function safeDecode(part: string) {
  try {
    return decodeURIComponent(part);
  } catch {
    return part;
  }
}

/** A service's short name for its error, from its answer's body: a word,
 *  never a message (which may quote a path). */
export function reasonOf(body: string): string | undefined {
  const match =
    /<(?:[\w-]+:)?exception>\s*([A-Za-z][\w.]{0,60})\s*</.exec(body) ??
    /<Code>\s*([A-Za-z][\w.]{0,60})\s*<\/Code>/.exec(body);
  return match?.[1];
}

export class RequestLog {
  private entries: Logged[] = [];
  private started = Date.now();
  /** Recorded only while on: the person turns it on to report a problem. */
  on = false;
  add(entry: Omit<Logged, "at">, startedAt: number) {
    if (!this.on) return;
    this.entries.push({ ...entry, at: startedAt - this.started });
    if (this.entries.length > KEPT) this.entries.splice(0, KEPT / 4);
  }
  clear() {
    this.entries = [];
    this.started = Date.now();
  }
  get size() {
    return this.entries.length;
  }
  /** The log as text to paste: `about` first (versions, service, layout). */
  text(about: string[]): string {
    const lines = this.entries.map((e) => {
      const at = `+${(e.at / 1000).toFixed(3)}s`.padEnd(10);
      const notes = e.notes.length ? ` [${e.notes.join(", ")}]` : "";
      const reason = e.reason ? ` ${e.reason}` : "";
      return `${at} ${e.method.padEnd(8)} ${e.path}${notes} -> ${e.status}${reason} (${e.ms} ms)`;
    });
    return [...about, "", ...lines].join("\n");
  }
}
