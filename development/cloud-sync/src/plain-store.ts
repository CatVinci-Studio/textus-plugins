import { ENCRYPTION_FORMAT } from "./encryption";
import { ENCRYPTED_HEAD } from "./encrypted-store";
import { HEAD, PLAIN_STATE, SyncError, type ObjectStore } from "./model";

/** A folder new to Textus's format that a plain folder's sync already
 *  uses: refused, so the two never mix in one remote folder. Asked only
 *  while the folder has no head, so a synced folder costs nothing. */
export async function refusePlainFolder(raw: ObjectStore) {
  if (await raw.has(PLAIN_STATE)) throw new SyncError("remoteHoldsPlain");
}

/** An unencrypted folder is the store itself; one that holds encrypted data
 *  is refused, so the two never mix in one remote folder. */
export async function openPlainStore(raw: ObjectStore): Promise<ObjectStore> {
  const head = await raw.get(HEAD);
  if (!head) await refusePlainFolder(raw);
  let format: unknown;
  try {
    format = head && JSON.parse(new TextDecoder().decode(head))?.format;
  } catch {
    format = undefined;
  }
  if (format === ENCRYPTION_FORMAT || (await raw.has(ENCRYPTED_HEAD)))
    throw new SyncError("remoteEncrypted");
  return raw;
}
