import { parseBase } from "./content";
import { synchronize } from "./engine";
import { restoreInto, type Restore } from "./history-host";
import { lockNoteIn } from "./lock";
import { pendingIn } from "./pending";
import type { PlainRemote } from "./plain-remote";
import { parsePlainBase } from "./plain-state";
import { syncPlain } from "./plain-sync";
import type { Settings } from "./settings";
import type { Workspace } from "./local";
import { openEncryptedStore } from "./encrypted-store";
import { openPlainStore } from "./plain-store";
import { PlainStore } from "./plain-remote";
import { testConnection, type RemoteStore } from "./transport";
import {
  PLAIN_DIR,
  SyncError,
  checkAbort,
  type Config,
  type ObjectStore,
  type Result,
} from "./model";

/** What one sync of a folder is given, either layout. */
export interface Run {
  ctx: Textus.PluginContext;
  settings: Settings;
  root: string;
  config: Config;
  /** The folder's sync record's key (Settings.baseKey). */
  key: string;
  workspace: Workspace;
  signal: AbortSignal;
  device: string;
  allowDeletions: number;
  progress: (phase: string, current: number, total: number) => void;
  /** Told the folder's keep setting once it is this device's too. */
  adoptedKeep: (days: Config["keepDays"]) => void;
  /** The request budget is nearly spent: no more transfers (budget.ts). */
  stop?: () => boolean;
}

/** The remote folder, opened plain or encrypted as the folder is set up,
 *  its exclusive writes tested once a session (`tested`). */
export async function openRemote(o: {
  ctx: Textus.PluginContext;
  settings: Settings;
  tested: Set<string>;
  root: string;
  config: Config;
  store: RemoteStore;
  test: boolean;
  signal?: AbortSignal;
  unlocking: () => void;
}): Promise<{ key: string; opened: ObjectStore; plain?: PlainStore }> {
  const { ctx, settings, tested, root, config, store, test, signal } = o;
  const key = await settings.baseKey(root, config);
  const pin = await ctx.storage.global.get(`vault:${key}`);
  if (pin != null && (typeof pin !== "string" || !/^[a-f0-9]{64}$/.test(pin)))
    throw new SyncError("invalidBase");
  let opened: ObjectStore;
  if (config.layout === "plain") {
    // The files as they are: the store's own, tested in its own folder.
    const plain = new PlainStore(store);
    if (test || !tested.has(key))
      await testConnection(plain, `${PLAIN_DIR}/probes`);
    tested.add(key);
    checkAbort(signal);
    return { key, opened: plain, plain };
  }
  if (config.encrypt) {
    o.unlocking();
    const encrypted = await openEncryptedStore(
      store,
      await settings.password(root, config),
      { pin: pin as string | undefined, signal },
    );
    await ctx.storage.global.set(`vault:${key}`, encrypted.fingerprint);
    opened = encrypted;
  } else opened = await openPlainStore(store);
  if (test || !tested.has(key)) await testConnection(opened);
  tested.add(key);
  checkAbort(signal);
  return { key, opened };
}

/** A plain folder's sync. */
export function runPlain(run: Run, remote: PlainRemote): Promise<Result> {
  const storage = run.ctx.storage.global;
  return (async () =>
    syncPlain({
      local: run.workspace,
      remote,
      base: parsePlainBase(await storage.get(run.key)),
      saveBase: (next) => storage.set(run.key, next),
      signal: run.signal,
      progress: run.progress,
      parallel: run.config.parallel,
      lockNote: lockNoteIn(storage, run.key),
      allowDeletions: run.allowDeletions,
      stop: run.stop,
    }))();
}

/** A sync in Textus's format: versions kept, a version restored first. */
export async function runChunks(
  run: Run,
  opened: ObjectStore,
  restore?: Restore,
): Promise<Result> {
  const { ctx, config, root, key } = run;
  const storage = ctx.storage.global;
  const base = parseBase(await storage.get(key));
  if (restore) await restoreInto(run.workspace, opened, restore);
  const cleaned = `cleaned:${key}`;
  const cleanupDue =
    Date.now() - Number((await storage.get(cleaned)) ?? 0) > 86_400_000;
  const result = await synchronize({
    store: opened,
    local: run.workspace,
    keep: { days: config.keepDays, chosen: config.keepPending === true },
    // The folder's setting, once published, is this device's too.
    onKeep: async (keep) => {
      if (keep.days === config.keepDays && !config.keepPending) return;
      if (await run.settings.adoptKeep(root, keep, config.keepDays))
        run.adoptedKeep(keep.days);
    },
    device: run.device,
    cleanupDue,
    parallel: config.parallel,
    base,
    signal: run.signal,
    saveBase: (next) => storage.set(key, next),
    pending: pendingIn(storage, key),
    lockNote: lockNoteIn(storage, key),
    allowDeletions: run.allowDeletions,
    progress: run.progress,
    stop: run.stop,
  });
  if (cleanupDue) await storage.set(cleaned, Date.now());
  return result;
}
