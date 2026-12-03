import { openEncryptedStore } from "./encrypted-store";
import { openPlainStore } from "./plain-store";
import { PlainStore } from "./plain-remote";
import { RemoteStore, testConnection } from "./transport";
import { ENCRYPTED_HEAD } from "./encrypted-store";
import {
  HEAD,
  LOCK,
  PLAIN_DIR,
  PLAIN_STATE,
  SyncError,
  checkAbort,
  type Config,
  type ConnectionInput,
} from "./model";

/** A connection typed in, not yet saved. */
export interface Draft {
  config: Partial<Config>;
  credentials: ConnectionInput;
}

/** A connection tested as typed, before it is saved: `credentials` already
 *  resolved against the saved ones (Settings.resolve). */
export async function testDraft(
  config: Config,
  credentials: ConnectionInput & { syncPassword?: string },
  fetch: ConstructorParameters<typeof RemoteStore>[2],
  signal?: AbortSignal,
) {
  const store = new RemoteStore(config, credentials, fetch);
  if (config.layout === "plain") {
    // A folder in Textus's format is named now, before a sync refuses it.
    if (
      !(await store.has(PLAIN_STATE)) &&
      ((await store.has(HEAD)) || (await store.has(ENCRYPTED_HEAD)))
    )
      throw new SyncError("remoteHoldsChunks");
    await testConnection(new PlainStore(store), `${PLAIN_DIR}/probes`);
    return;
  }
  await testConnection(
    config.encrypt
      ? await openEncryptedStore(store, credentials.syncPassword ?? "", {
          signal,
        })
      : await openPlainStore(store),
  );
}

/** A stale remote lock removed, once the person confirms its start time;
 *  the message key to show, or null when they declined. */
export async function recoverLock(
  store: RemoteStore,
  {
    language,
    confirm,
    signal,
    key = LOCK,
  }: {
    language: string;
    confirm: (at: string) => Promise<boolean>;
    signal?: AbortSignal;
    /** The lock's key: a plain folder's is its own. */
    key?: string;
  },
): Promise<string | null> {
  const raw = await store.get(key);
  if (!raw) return "noLock";
  let at = "—";
  try {
    const parsed = JSON.parse(new TextDecoder().decode(raw));
    if (
      typeof parsed.startedAt === "string" &&
      Number.isFinite(Date.parse(parsed.startedAt))
    )
      at = new Date(parsed.startedAt).toLocaleString(language);
  } catch {
    /* An unknown lock is still removable with confirmation. */
  }
  if (!(await confirm(at))) return null;
  checkAbort(signal);
  const current = await store.get(key);
  if (
    !current ||
    new TextDecoder().decode(raw) !== new TextDecoder().decode(current)
  )
    throw new SyncError("lockLost");
  await store.remove(key);
  return "unlocked";
}
