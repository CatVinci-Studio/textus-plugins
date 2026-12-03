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
import type { Config, ObjectStore, Result } from "./model";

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
  });
  if (cleanupDue) await storage.set(cleaned, Date.now());
  return result;
}
