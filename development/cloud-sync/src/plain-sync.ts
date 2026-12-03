import { descend, inScope, isObsidianSetting } from "./config";
import { hash } from "./content";
import { ENCRYPTED_HEAD } from "./encrypted-store";
import { checkDeletions, checkScanned } from "./guard";
import { RemoteLock, type LockNote } from "./lock";
import { conflictPath, decide, plan, type Action } from "./planner";
import { Pool } from "./pool";
import type { PlainRemote } from "./plain-remote";
import {
  encodeState,
  parsePlainState,
  type Known,
  type PlainBase,
} from "./plain-state";
import {
  FORMAT,
  HEAD,
  PLAIN_FORMAT,
  PLAIN_LOCK,
  PLAIN_STATE,
  SyncError,
  TRANSFER_BYTES,
  checkAbort,
  type Entry,
  type LocalFiles,
  type Result,
} from "./model";

export interface PlainOptions {
  local: LocalFiles;
  remote: PlainRemote;
  base: PlainBase;
  saveBase: (base: PlainBase) => Promise<void>;
  signal?: AbortSignal;
  progress?: (phase: string, current: number, total: number) => void;
  /** Transfers at once (Config.parallel). */
  parallel?: number;
  lockNote?: LockNote;
  /** Deletions from the cloud the person agreed to (checkDeletions). */
  allowDeletions?: number;
}

const entry = (hashed: string, size: number): Entry => ({
  hash: hashed,
  size,
  blocks: [],
});
const parentOf = (path: string) =>
  path.slice(0, Math.max(0, path.lastIndexOf("/")));

/**
 * One sync of a plain folder: the cloud holds the files as they are. A
 * file changed in the cloud is one whose tag (ETag, else size and time)
 * isn't the one this device or the folder's record last saw; its content
 * is read to know what it is. Then the same rules as Textus's format:
 * an edit wins over a deletion, two edits keep both, a deletion here goes
 * to the cloud (the service's own recycle bin keeps it), one there to the
 * Trash here. A rename here is a MOVE there.
 */
export async function syncPlain(o: PlainOptions): Promise<Result> {
  const { local, remote, signal } = o;
  const progress = o.progress ?? (() => {});
  checkAbort(signal);
  await local.check();
  progress("scanning", 0, 0);
  const files = await local.scan();
  const lastSynced = { ...o.base.parked, ...o.base.files };
  checkScanned(files, { format: FORMAT, files: hashes(o.base.files) }, local);
  checkAbort(signal);
  // Nothing changed on either side: one listing, no lock, nothing written.
  const look = await survey(o, files, lastSynced, {});
  if (
    Object.keys(lastSynced).length &&
    !look.unknown.size &&
    Object.keys(look.base).length === Object.keys(o.base.files).length &&
    look.actions.every((a) => a.kind === "equal")
  )
    return {
      uploaded: 0,
      downloaded: 0,
      removed: 0,
      moved: 0,
      conflicts: [],
      deferred: [],
      notTrashed: [],
      unchanged: look.actions.length,
    };
  checkAbort(signal);
  progress("locking", 0, 0);
  const lock = new RemoteLock(remote, o.lockNote, signal, PLAIN_LOCK);
  await lock.take();
  let completed = false;
  /** What this run finished, kept when it stops midway (a block, a lost
   *  connection): the next run doesn't read those files again to know them. */
  let finishedSoFar: PlainBase | undefined;
  const pool = new Pool(o.parallel ?? 4, TRANSFER_BYTES);
  try {
    const rawState = await remote.get(PLAIN_STATE);
    if (!rawState) {
      // A folder synced before must never be refilled from scratch.
      if (Object.keys(lastSynced).length && !o.base.unfinished)
        throw new SyncError("remoteMissing");
      if ((await remote.has(HEAD)) || (await remote.has(ENCRYPTED_HEAD)))
        throw new SyncError("remoteHoldsChunks");
    }
    const state = parsePlainState(rawState)?.files ?? {};
    const { listing, stats, base, parked, unknown, remoteFiles, actions } =
      await survey(o, files, lastSynced, state);
    const result: Result = {
      uploaded: 0,
      downloaded: 0,
      removed: 0,
      moved: 0,
      conflicts: [],
      deferred: [],
      notTrashed: [],
      unchanged: 0,
    };
    const next: Record<string, Known> = { ...base };
    finishedSoFar = { format: PLAIN_FORMAT, files: next };
    if (Object.keys(parked).length) finishedSoFar.parked = parked;
    if (!rawState) finishedSoFar.unfinished = true;
    const deleted = new Set<string>();
    const record = (path: string, hashed: string, tag: string) => {
      next[path] = { hash: hashed, tag };
    };
    const done = new Set<string>();

    // A rename here: the cloud's file moved, not sent again.
    const gone = new Map<string, string>();
    for (const a of actions)
      if (a.kind === "deleteRemote") gone.set(remoteFiles[a.path].hash, a.path);
    for (const a of actions) {
      const from = files[a.path] && gone.get(files[a.path].hash);
      if (a.kind !== "upload" || !from || stats.has(a.path) || base[a.path])
        continue;
      checkAbort(signal);
      if (!(await remote.rename(from, a.path))) continue;
      gone.delete(files[a.path].hash);
      const stat = await remote.stat(a.path);
      record(a.path, files[a.path].hash, stat?.tag ?? "");
      delete next[from];
      deleted.add(from);
      done.add(from).add(a.path);
      result.moved++;
    }

    const upload = async (path: string) => {
      const l = files[path];
      const current = await local.read(path);
      if (!current || (await hash(current)) !== l.hash) {
        result.deferred.push(path);
        return;
      }
      const stat = await remote.write(path, current);
      record(path, l.hash, stat?.tag ?? "");
      result.uploaded++;
    };
    // The cloud's version kept beside: "Sync conflicts/…", here and there.
    const keepRemote = async (
      path: string,
      hashed: string,
      bytes: Uint8Array,
    ) => {
      const candidate = conflictPath(path, hashed);
      let target = candidate;
      for (let attempt = 0; attempt < 4; attempt++) {
        const existing = await local.read(target);
        const there = stats.get(target);
        if (
          (!there || next[target]?.hash === hashed) &&
          (existing
            ? (await hash(existing)) === hashed
            : (await local.apply(target, bytes, null)) === true)
        ) {
          const stat = await remote.write(target, bytes);
          record(target, hashed, stat?.tag ?? "");
          result.conflicts.push(target);
          return;
        }
        const dot = candidate.lastIndexOf(".");
        target = `${candidate.slice(0, dot)}-${crypto.randomUUID()}${candidate.slice(dot)}`;
      }
      throw new SyncError("localChanged");
    };
    const fetchAndApply = async (path: string, planned: Action["kind"]) => {
      const l = files[path];
      const got = await remote.read(path);
      // Gone since the listing: looked at again next time.
      if (!got) {
        result.deferred.push(path);
        return;
      }
      const hashed = await hash(got.bytes);
      const tag = got.tag || stats.get(path)!.tag;
      const kind = unknown.has(path)
        ? decide(path, l?.hash, hashed, base[path]?.hash)
        : planned;
      if (kind === "equal") {
        record(path, hashed, tag);
        result.unchanged++;
        return;
      }
      if (kind === "upload") return upload(path);
      if (kind === "download") {
        const applied = await local.apply(path, got.bytes, l?.hash ?? null);
        if (applied === "deferred") {
          result.deferred.push(path);
          return;
        }
        if (applied === true) {
          record(path, hashed, tag);
          result.downloaded++;
          return;
        }
        // An attachment changed there and not here: replaced through the
        // Trash, as it can't be rewritten in place.
        if (l) {
          const trashed = await local.remove(path, l.hash);
          if (trashed === "deferred" || trashed === "refused") {
            result[trashed === "refused" ? "notTrashed" : "deferred"].push(
              path,
            );
            return;
          }
          if (trashed && (await local.apply(path, got.bytes, null)) === true) {
            record(path, hashed, tag);
            result.downloaded++;
            return;
          }
          if (trashed || isObsidianSetting(path)) {
            result.deferred.push(path);
            return;
          }
        }
      }
      // Both changed (or this one changed while it was being applied).
      await keepRemote(path, hashed, got.bytes);
      if (!l) result.deferred.push(path);
      else await upload(path);
    };

    let finished = 0;
    const report = () => progress("transferring", finished, actions.length);
    for (const { path, kind } of actions) {
      checkAbort(signal);
      await local.check();
      report();
      if (done.has(path)) {
        finished++;
        continue;
      }
      const l = files[path];
      if (kind === "equal") {
        record(path, l.hash, stats.get(path)!.tag);
        result.unchanged++;
      } else if (kind === "forget") delete next[path];
      else if (kind === "deleteRemote") {
        await remote.remove(path);
        delete next[path];
        deleted.add(path);
        result.removed++;
      } else if (kind === "deleteLocal") {
        const removed = await local.remove(path, l.hash);
        if (removed === true) {
          delete next[path];
          result.removed++;
        } else if (removed === "refused") result.notTrashed.push(path);
        else result.deferred.push(path);
      } else {
        const size = kind === "upload" ? l.size : stats.get(path)!.size;
        await pool.take(size);
        pool.run(size, async () => {
          try {
            if (kind === "upload") await upload(path);
            else await fetchAndApply(path, kind);
          } finally {
            finished++;
            report();
          }
        });
        continue;
      }
      finished++;
    }
    await pool.drain();
    checkAbort(signal);
    await local.check();
    progress("publishing", actions.length, actions.length);
    const added = Object.keys(next).filter((p) => !listing.files.has(p));
    await removeEmptied(remote, listing.entries, deleted, added);
    // The folder's record: what each tag stands for, this run's included.
    const nextState: Record<string, Known> = {};
    for (const [path, stat] of listing.files) {
      const known = state[path];
      if (known && stat.tag && known.tag === stat.tag) nextState[path] = known;
    }
    for (const path of Object.keys(next))
      if (next[path].tag) nextState[path] = next[path];
    for (const path of deleted) delete nextState[path];
    if (
      !rawState ||
      JSON.stringify(sorted(nextState)) !== JSON.stringify(sorted(state))
    ) {
      await lock.check();
      await remote.put(
        PLAIN_STATE,
        encodeState({ format: PLAIN_FORMAT, files: sorted(nextState) }),
      );
    }
    const saved: PlainBase = { format: PLAIN_FORMAT, files: next };
    if (Object.keys(parked).length) saved.parked = parked;
    await o.saveBase(saved);
    completed = true;
    return result;
  } finally {
    await pool.settle();
    if (!completed && finishedSoFar)
      await o.saveBase(finishedSoFar).catch(() => {});
    try {
      await lock.release();
    } catch {
      if (completed) throw new SyncError("unlockFailed");
    }
  }
}

/** The folder as it is now, both sides, and what to do about each file. */
async function survey(
  o: PlainOptions,
  files: Record<string, Entry>,
  lastSynced: Record<string, Known>,
  state: Record<string, Known>,
) {
  const { local, remote, signal } = o;
  const listing = await remote.list(
    (dir) => local.enters?.(dir) ?? descend(dir),
    signal,
  );
  const sizes: Record<string, Entry> = {};
  for (const [path, stat] of listing.files)
    if (inScope(path)) sizes[path] = entry("", stat.size);
  // Left out for its size there, a file here is neither sent nor deleted.
  local.limitRemote?.(sizes);
  for (const path in files) if (!local.wants(path)) delete files[path];
  const stats = new Map(
    [...listing.files].filter(([p]) => inScope(p) && local.wants(p)),
  );
  // What this device leaves out stays parked; included again, it counts
  // only while the file is still here (as in Textus's format).
  const base: Record<string, Known> = {};
  const parked: Record<string, Known> = {};
  for (const [path, known] of Object.entries(lastSynced)) {
    if (!local.wants(path)) parked[path] = known;
    else if (path in o.base.files || path in files) base[path] = known;
  }
  // The cloud's content by its tag, where this device or the folder's
  // record knows it; else it is read to know (a placeholder till then).
  const unknown = new Set<string>();
  const remoteFiles: Record<string, Entry> = {};
  for (const [path, stat] of stats) {
    const seen = [base[path], state[path]].find(
      (k) => k && stat.tag && k.tag === stat.tag,
    );
    if (!seen) unknown.add(path);
    remoteFiles[path] = entry(seen?.hash ?? `?${stat.tag}`, stat.size);
  }
  const baseHashes = hashes(base);
  const actions = plan(files, remoteFiles, baseHashes);
  checkDeletions(actions, files, remoteFiles, baseHashes, o.allowDeletions);
  checkCase(actions, [...listing.files.keys()]);

  return { listing, stats, base, parked, unknown, remoteFiles, actions };
}

function hashes(known: Record<string, Known>): Record<string, string> {
  return Object.fromEntries(Object.entries(known).map(([p, k]) => [p, k.hash]));
}
function sorted<T>(record: Record<string, T>): Record<string, T> {
  return Object.fromEntries(
    Object.entries(record).sort(([a], [b]) => (a < b ? -1 : 1)),
  );
}

/** Two paths that differ only by case or Unicode form: one file on most
 *  services and systems. */
function checkCase(actions: Action[], remotePaths: string[]) {
  const names = new Map(
    remotePaths.map((p) => [p.normalize("NFC").toLowerCase(), p]),
  );
  for (const a of actions) {
    const folded = a.path.normalize("NFC").toLowerCase();
    if (names.has(folded) && names.get(folded) !== a.path)
      throw new SyncError("caseCollision");
    names.set(folded, a.path);
  }
}

/** Folders this sync's deletions left with nothing in them, removed from
 *  the deepest up; best effort - one left behind is only an empty folder. */
async function removeEmptied(
  remote: PlainRemote,
  entries: Map<string, number>,
  deleted: Set<string>,
  added: string[],
) {
  const count = new Map(entries);
  const change = (dir: string, by: number) => {
    if (count.has(dir)) count.set(dir, count.get(dir)! + by);
  };
  // A file new in the cloud: one more in the nearest folder listed (it, or
  // a new folder holding it). Counted too many only keeps a folder.
  for (const path of added) {
    let dir = parentOf(path);
    while (dir && !count.has(dir)) dir = parentOf(dir);
    change(dir, 1);
  }
  for (const path of deleted) change(parentOf(path), -1);
  const dirs = [...count.keys()]
    .filter(Boolean)
    .sort((a, b) => b.split("/").length - a.split("/").length);
  for (const dir of dirs) {
    if (count.get(dir)! > 0 || !entries.get(dir)) continue;
    try {
      await remote.removeFolder(dir);
      change(parentOf(dir), -1);
    } catch {
      /* Left for another time. */
    }
  }
}
