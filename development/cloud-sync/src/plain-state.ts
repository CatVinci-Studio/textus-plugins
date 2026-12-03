import { inScope } from "./config";
import { MAX_MANIFEST_SIZE, PLAIN_FORMAT, SyncError, encode } from "./model";

/** A file as a plain folder's sync knows it: its content's hash, and the
 *  cloud's tag for that content ("" when the service didn't say). */
export interface Known {
  hash: string;
  tag: string;
}

/** This device's record of a plain folder, in plugin storage. */
export interface PlainBase {
  format: typeof PLAIN_FORMAT;
  /** Each file as both sides had it at the last sync. */
  files: Record<string, Known>;
  /** Files this device leaves out, as they were last synced: kept for
   *  when they are included again. */
  parked?: Record<string, Known>;
  /** A first sync stopped midway (plain-sync.ts): what it sent is kept,
   *  and the folder's record isn't there yet - that isn't a folder lost. */
  unfinished?: true;
}

/** The folder's own record, `.textus-sync/state.json` in it: what each
 *  file's tag stood for, so a device that didn't write it (a phone
 *  joining) needn't download a file to know it has the same one. Another
 *  app's change has a new tag, and is read. */
export interface PlainState {
  format: typeof PLAIN_FORMAT;
  files: Record<string, Known>;
}

export const emptyPlainBase = (): PlainBase => ({
  format: PLAIN_FORMAT,
  files: Object.create(null),
});

const isKnown = (k: unknown): k is Known =>
  !!k &&
  typeof (k as Known).hash === "string" &&
  /^[a-f0-9]{64}$/.test((k as Known).hash) &&
  typeof (k as Known).tag === "string" &&
  (k as Known).tag.length <= 512;

function knownMap(value: unknown): Record<string, Known> {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new Error();
  const out: Record<string, Known> = Object.create(null);
  for (const [path, k] of Object.entries(value)) {
    if (!inScope(path) || !isKnown(k)) throw new Error();
    out[path] = { hash: k.hash, tag: k.tag };
  }
  return out;
}

export function parsePlainBase(raw: unknown): PlainBase {
  if (raw == null) return emptyPlainBase();
  try {
    const b = raw as PlainBase;
    if (b.format !== PLAIN_FORMAT) throw new Error();
    const base: PlainBase = { format: PLAIN_FORMAT, files: knownMap(b.files) };
    if (b.parked) base.parked = knownMap(b.parked);
    if (b.unfinished === true) base.unfinished = true;
    return base;
  } catch {
    throw new SyncError("invalidBase");
  }
}

/** The folder's record; a damaged one is none (each file is read once). */
export function parsePlainState(raw: Uint8Array | null): PlainState | null {
  if (!raw || raw.length > MAX_MANIFEST_SIZE) return null;
  try {
    const value = JSON.parse(new TextDecoder().decode(raw));
    if (value?.format !== PLAIN_FORMAT) return null;
    return { format: PLAIN_FORMAT, files: knownMap(value.files) };
  } catch {
    return null;
  }
}

export const encodeState = (state: PlainState) => encode(state);
