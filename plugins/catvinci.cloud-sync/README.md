# Cloud Sync

Keep a folder the same on your computers and phones through your own S3-compatible storage, Qiniu Kodo, WebDAV or Nutstore, with older versions kept in the cloud and, if you choose, encrypted before it leaves each device.

With end-to-end encryption on, the storage service sees neither the contents of your files nor their names.
Cloud Sync needs Textus 1.4.1 or later.

## Getting started

1. Open the folder to sync in Textus, then choose **Plugins › Cloud Sync**
   (or **Connection settings…** in its sidebar tab).
2. Pick the storage service and enter its server address and sign-in. Nutstore
   needs only your email and an app password from Account › Security; Qiniu
   Kodo, the bucket's region, its name and an access key.
3. To encrypt, turn on **End-to-end encryption** and set a **sync password**
   of at least 12 characters; keep it in your password manager: it can't be
   reset. Decide this once per remote folder: switching later needs a new,
   empty one.
4. Choose **Save connection**, then **Sync now**.

On another device, open the matching folder and enter the same service and
the same remote folder (and, for an encrypted one, the same sync password). Turn on **Sync automatically**
(while Textus is open): it then syncs a few seconds after you save or rename a
file, and also every 5 minutes in case nothing triggered it (**Sync interval**: 5 to
60 minutes). A file you delete goes out with the next sync. **Plugins › Sync
now** runs a sync at any time.

Once a connection is saved, the status bar shows how sync stands: **Synced ·
2 min. ago**, **Syncing…**, **Sync conflict** or **Sync error**. Click it to
open the panel.

When both devices changed the same file, both versions stay: yours in place,
the other device's in `Sync conflicts/`.

## On a phone

On an iPhone, iPad or Android phone (Textus 1.4.7 or later), Cloud Sync syncs when the folder opens, when you come back to Textus, a few seconds after you save, and when you choose **Sync now**; never in the background. A sync cut short as you leave Textus goes on by itself when you are back.

- **Setting up**: on a device where the folder already syncs, choose **Copy Setup Code** under the connection, send the code to the phone, and paste it into **Setup code**: the service, address and remote folder fill in. Type the account, keys and sync password on the phone; the code never carries them.
- **Large files**: on a phone, files over 32 MiB stay out (**Largest file to sync**, up to 128 MiB) and are listed under the status.
- **Files deleted elsewhere**: on Android they go to `Sync trash/` in the folder, which isn't synced; empty it yourself.
- **iCloud Drive**: a folder there is already synced by iCloud. Cloud Sync says so and still works, but sync a folder one way, not both.
- **Android**: allow Textus to access all files, then open the folder; a folder opened without that can't be synced.

## Plain files or Textus format

**Cloud folder**, in the connection, sets how the cloud holds your folder:

- **Plain files**, which new WebDAV and Nutstore connections start with: your files and folders as they are, so Nutstore's web app, its own apps and any other WebDAV client see your notes. A change made there arrives with the next sync: Cloud Sync compares each file's ETag (or its size and time) with the one it last saw, and reads the file to learn what changed. Conflict copies, deletions (into the service's own recycle bin) and renames (a `MOVE` in the cloud) work as in Textus format. On a WebDAV server a file is written beside its place and then moved over it, so nobody reads half a file; on Nutstore it is written in place, which keeps Nutstore's own versions of the file. It can't do: end-to-end encryption, or Cloud History (use the service's own file versions). Each sync lists the folder, one request per folder; with nothing changed that is all it sends, without a lock. An edit made in another app in the seconds a sync writes that same file can be overwritten; Nutstore's file versions keep it. Cloud Sync keeps a small hidden `.textus-sync/` folder there: its lock, and a record of which content each file's ETag stood for, so a device joining the folder needn't download the files it already has.
- **Textus format**, which S3 starts with and every connection made before 0.12 keeps: files in pieces named by their content, older versions in Cloud History, optional end-to-end encryption; only Textus reads it.

A cloud folder is never converted: to change, pick a new, empty remote folder. A folder in one format is refused in the other.

## Nutstore

Nutstore counts each account's requests: 600 in 30 minutes on a free account (1,500 on a paid one). The next one is refused (HTTP 503, `BlockedTemporarily`), and so is every request after it until the half hour is over. Cloud Sync counts its own requests per account on this device and stays under 550: near that count it starts no more transfers, records what it finished and says so, for example "synced 420 of 1,300 files, continuing at 14:35". It goes on by itself when the half hour frees, after a restart too; **Sync now** meanwhile says when, instead of failing. A big first sync therefore proceeds in steps of about 500 files per half hour. If Nutstore blocks the account anyway (another device or app spent the quota), Cloud Sync stops at once and waits the half hour out. Each changed file costs about one request, plus one per folder listed; requests go one at a time, 200 ms apart.

**Recovery › Request log** records each request this device sends: its kind, the shape of its path (`<folder>/<name>/<name>.md`), the answer and the time; never an account, key, file name or content. Turn it on, sync, choose **Copy Request Log** and paste it into a bug report.

## Cloud history

Each time a sync replaces or deletes a file, its earlier content stays in the
remote folder. Right-click a file and choose **Cloud History…** to see its
versions (when, from which device, how big), read one and **Restore This
Version**: it becomes the current file and syncs, and the version it replaces
stays in the history. If the file there has edits not yet synced, or is open,
the version is written beside it instead (`Note (3f2a9c1b).md`). **Plugins › Cloud History…** lists the files deleted from
the folder; open one to bring it back.

**Keep cloud history** sets how long, counted from when a version was
replaced: 30, 90 (the default) or 365 days, or always. One setting holds for
the folder: the last one synced from any device, which the others then show.
For the first day one version an hour is kept, then one a day, at most 200 per
file; if the history outgrows 8 MB of records, the oldest versions go first.
Each sync that changes something, and once a day otherwise, lets expired
versions go and deletes the blocks only they used. Space taken before 0.5
(older snapshots) isn't reclaimed. Update every device to 0.5: what a 0.4
device changes joins the history only at the next 0.5 sync, and its own
deletions aren't listed until then.

**Permissions:** read and write the open folder (to scan it and apply what
comes down), and reach any website (only the server you enter). No
telemetry, analytics, remote code or self-updates.

## Details

S3 takes a custom endpoint (empty means AWS), region, bucket, path-style or
virtual-host addressing and an optional session token under **More options**.
Qiniu Kodo takes the bucket's region from Qiniu's list instead of an address,
and an access key without a session token.
In Textus format the remote folder holds the plugin's storage format, not the files as they are (see _Plain files or Textus format_);
use a different one for each workspace.

Credentials are stored through `ctx.secrets`, separately from sync state.
They are never sent back to the settings page or copied to the remote
manifest. Blank credential fields keep an existing connection's credentials.
Changing the endpoint, remote folder or account requires appropriate credentials.
The sync password is also saved locally through `ctx.secrets` for automatic sync,
never returned to the settings page or sent to the storage service. Blank password
fields retain it. Entering a different password here does not re-encrypt an existing
repository: it must match the password used to initialize that remote folder.

## What is synced

- Saved `.md`, `.markdown`, `.mdown`, `.mkd`, `.txt` and `.csv` documents, and
  Obsidian's bases (`.base`) and canvases (`.canvas`).
- Images, PDF, Office/OpenDocument files, audio and video. The exact allowlist
  is `development/cloud-sync/src/config.ts` in the plugin repository.
- Textus project data: `.textus/agent.md`, `style.md`, `style.previous.md`,
  and Markdown under `.textus/library/`, `memory/` and `skills/`.

Global settings, chat history, drafts, unsaved edits, credentials, other
plugins' data, arbitrary dotfiles and build/dependency folders are excluded.
Only files inside the open workspace can be accessed. Files outside it,
including linked attachments outside the folder, are not uploaded.

In Settings you can leave out more: one rule per line, written as in a
`.gitignore` (`drafts/`, `*.pdf`, `!keep.pdf`). A switch applies the folder's
own `.gitignore` as well. Files left out stay as they are on every device:
nothing is uploaded, downloaded or deleted for them. Another switch carries
Obsidian's shared settings (`.obsidian/app.json`, `appearance.json`,
`hotkeys.json`, `bookmarks.json`, `graph.json`, `core-plugins.json`,
`types.json`); its per-device files such as `workspace.json` stay local.

The current limits are 128 MiB per file, 20,000 visited files/folders,
48 directory levels, and an 8 MiB manifest. Empty directories are not synced.
Paths that are unsafe on supported platforms, or differ only in case or
Unicode normalization, stop the run rather than being silently renamed.

## Changes and conflicts

SHA-256 hashes and the last successful sync determine which side changed.
Only changed content is transferred. Files are stored in 2 MiB blocks and
shared blocks are reused; ETags are not treated as content hashes.

- Independent edits are copied to the other device.
- Concurrent edits keep the local file and save the remote version under
  `Sync conflicts/`. Both versions are published for other devices.
- Open destination files are deferred; save and close them, then sync again.
- Existing text files are updated through Textus's version-checked
  `files.process` API. Existing binary files are never overwritten: differing
  attachments keep both versions, even when only one side changed. The current
  plugin API has no conditional binary replacement operation.
- A file deleted on one device is deleted on the others at their next sync,
  and the other devices move it to the system Trash, where you can restore it.
  The deleted file stays in the cloud history for as long as it keeps
  versions. A rename reaches the other devices as a rename.
- Content leaves the server only when the history lets it go: until then a
  deleted file can be read by anyone who can read the remote folder (and, if
  it's encrypted, knows the sync password). To remove content for good, use
  a fresh remote folder for a cleaned workspace.
- An edit wins over a deletion: if one device deleted a file the other edited
  since they last synced, the edited file comes back everywhere.
- A device syncing a folder for the first time never deletes anything; a file
  only one side has is copied to the other.
- A sync that would delete many files from the cloud (more than ten, and more
  than 30% of the files synced) stops before deleting any and asks; one started
  automatically asks once, and **Sync now** asks again. Files renamed or moved
  don't count. A folder where nothing is found, though many files were synced
  from it, is taken as unreadable (access lost, files not downloaded), and
  the sync stops with nothing deleted.
- Where the system Trash refuses a file deleted elsewhere, it stays in place,
  is listed in the panel, and the next sync tries again;
  the rest of the sync goes on.
- Files open in a tab are not removed or renamed; close them and sync again.
- Update every device to 0.4 before relying on deletions: an older device puts
  a file deleted elsewhere back.

With **Encrypt** on, content and filenames are encrypted before upload; either
way everything travels over HTTPS, unless you enter an `http://` address.
Use a private S3 bucket or WebDAV folder. The service account
needs read, write and delete permission in the dedicated remote folder
(delete is needed for temporary objects and locks).

A WebDAV or S3-compatible server on your own network (a NAS, MinIO) can have
a plain `http://` address. It is kept as you type it, never changed to
`https://`, and a line under the field warns that the account's password and
your files then travel unencrypted: use it only on a network you trust. A
server that answers an `https://` request by sending it to `http://` is not
followed. Nutstore is always HTTPS. Plain `http://` addresses need Textus 1.4.9
or newer; on an older Textus the address is refused with a message (an
`https://` address works on every version).

## Requests per sync

Measured by the tests over HTTP for a small document, after the session's
first sync (the first also checks the server's exclusive writes: 4 requests
more on S3):

| Sync                                  | S3  | WebDAV / Nutstore |
| ------------------------------------- | --- | ----------------- |
| Nothing changed                       | 3   | 3                 |
| One edited document (one 2 MiB block) | 15  | 16                |
| One deleted file                      | 16  | 17                |

With nothing changed on either side, a sync only reads the folder's current
revision and takes no lock. Each further changed block adds 1 request: a block
is sent once, without asking first whether it is there or reading it back
(blocks are named by their contents; every download checks each one). On
WebDAV a block going into a folder that isn't there yet costs 1 more, the folder (and once a sync, a listing of the folder above); taking the lock costs an upload and a `MOVE`. With **Plain files**, a sync with nothing changed costs one listing per folder, and a changed file about one request (its upload, download, `DELETE` or `MOVE`). Syncs after saves wait until saving settles (5 s), then for **Sync
delay** (none to 10 minutes): 3 for a new Nutstore connection, since Nutstore
caps requests per account, and 0 for S3 and WebDAV. A busy server's answer
(429, 503) pauses every request; when it asks for a wait, the status shows
"Waiting for the server" with the seconds, up to 60 s. Asked for longer, that
sync stops and says to try again later; what it sent is kept for the next one.

## End-to-end encryption

With **End-to-end encryption** on, file contents, paths, content hashes and snapshots are authenticated and encrypted
using AES-256-GCM through Web Crypto. Each encryption uses a fresh 96-bit nonce and
a 128-bit tag. Authentication binds the repository's encryption header and the
logical object key, preventing substitution between blocks, manifests and snapshots.

A 256-bit root is derived locally with PBKDF2-HMAC-SHA-256, 600,000 iterations and
a random 256-bit repository salt. HKDF-SHA-256 derives separate keys for AES and
HMAC-SHA-256 object naming. Names for content blocks are keyed HMACs, not public
plaintext hashes. Equal blocks are reused within a repository; unrelated repositories
use different salts and keys. Decryption authenticates bytes before applying files.

Only public KDF parameters, a repository ID and an encrypted fixed verification
message are stored in the encryption descriptor. A device pins the descriptor's
fingerprint after its first successful unlock and stops if it changes or disappears.
Wrong passwords, malformed descriptors and tampered ciphertext stop sync.

The provider can still observe the chosen remote prefix, object sizes and counts,
block reuse within one repository, request timing and the anonymous lock owner/time.
The protocol does not guarantee detection of a malicious server replaying an older
valid encrypted state. Strong passwords matter because remote ciphertext allows
offline password guessing; the KDF raises its cost but cannot make a weak password
strong. This implementation has automated interoperability and tampering tests,
but has not received an independent security audit.

Local files remain readable. The password lives in Textus's per-user local secrets
storage, not in the remote repository; this does not protect a compromised or unlocked
client. Losing the password or original encryption descriptor makes remote recovery
impossible. A full backup must include the descriptor and encrypted objects.

### Remote format

- `v1/head.json`: the public encryption descriptor (`textus-cloud-sync-e2ee/1`).
  The old path is intentional: v0.1 clients reject this format before uploading files.
- `v1/lock.json`: shared exclusion with old and new clients; no document data.
- `v2/head.bin`: encrypted current manifest.
- `v2/history.bin`: encrypted history (each file's older versions and origins).
- `v2/blocks/<prefix>/<HMAC>`: encrypted content blocks.
- `v2/snapshots/<revision>.bin`: encrypted manifests of the current and the
  previous revision.

Without encryption the same objects are stored as JSON and raw blocks:
`v1/head.json`, `v1/history.json`, `v1/blocks/<prefix>/<SHA-256>` and
`v1/snapshots/<revision>.json`. One remote folder is either encrypted or not;
the plugin refuses to mix them.

Encrypted objects contain `TCS2`, a 12-byte nonce, then ciphertext and its 16-byte
GCM tag. AAD is UTF-8 of the canonical JSON header (`format`, `repositoryId`, `kdf`,
`iterations`, `salt`, in that order), a newline and the logical v1 object key. The
password is UTF-8 without normalization. HKDF uses the UTF-8 repository ID as salt
and `textus-cloud-sync-e2ee/1/content` or `/names` as info. Block HMAC input is the
UTF-8 logical `v1/blocks/<hash-prefix>/<SHA-256>` key. The verification plaintext is
`Textus encrypted workspace key check`, with logical key `key-check`; its envelope
is hex-encoded in `verifier`. These choices are verified against Node's independent
PBKDF2, HKDF, HMAC and AES-GCM APIs in tests.

### Moving a folder to encryption

A remote folder isn't converted in place. First ensure one local workspace
contains all the files and conflict copies you need, then select a **new, empty
remote folder**, turn on encryption and set a sync password. Sync that complete
workspace first; other devices can then join with the same password and remote
folder.

The old remote data, including the provider's own version history and backups,
stays unencrypted. Manage old copies through your provider after verifying the
encrypted workspace. In-place password rotation is not supported; use another
new remote folder to change passwords.

## Interrupted sync

A remote lock serializes devices. S3 uses `If-None-Match: *`. Qiniu Kodo's S3
address would write over a lock that is there, so Kodo creates it through
Qiniu's upload host with an `insertOnly` upload token, which refuses a second
one (614); reading and removing it still go to the S3 address. WebDAV uses a
temporary upload followed by `MOVE` with `Overwrite: F`, including Nutstore's
409 response for an existing target. The connection test verifies exclusion
before a sync can touch workspace data. Textus format needs no listing API or
unbounded directory listing; plain files list each folder, one level at a
time (Depth 1, following Nutstore's pages), or S3's `ListObjectsV2`.

Encrypted blocks and an immutable snapshot are written before `v2/head.bin` is
published. The local baseline advances only after publication succeeds.
Retries reuse completed blocks, also after a restart: blocks a stopped sync
stored are remembered locally and not checked again, as long as no other
device published meanwhile. Cancellation stops after the current network
request and releases the lock when possible. Textus's network API bounds a
request to 60 seconds; it does not offer request-level cancellation.

New binary downloads reserve a path with a unique marker recorded in local
plugin storage. After an interrupted write, the next sync resumes that exact
marker instead of uploading it as file content. If another application changes
the file, its content is preserved. Keep the plugin's local data when retrying.

A lock this device left when Textus was closed or stopped mid-sync is taken
back by its next sync, without asking. A running sync renews a note of its
lock every 10 seconds; the next sync takes the lock back once the note is 30
seconds old, waiting out the rest if it starts sooner, and leaves it alone if
the note is renewed meanwhile (a sync still running in another window). Another device's lock is
never taken: after a crash there, **Recovery › Recover stale lock** removes
it only after confirmation. Check that all other devices have stopped syncing
first. Locks never expire on the remote, so a slow device cannot lose its
write ownership just because a timer expired.

What a sync found in each file (size, time, hash) is kept locally between
launches, so the first sync after a restart reads again only the files changed
meanwhile. If the descriptor or current manifest is
accidentally removed, a previously joined device stops. Restore a complete remote
backup with the original descriptor. Encrypted snapshots are bound to their own
object names and cannot be copied directly over `v2/head.bin`; restoring a single
snapshot requires decrypting and re-encrypting it for that logical key. There is
currently no single-snapshot restore UI.
Do not change the remote files while a sync is running.

## Moving from the community plugin

The official plugin is `catvinci.cloud-sync`. The earlier community plugin,
`ciao1019.cloud-sync`, has separate local settings, secrets and sync state.
Before switching, finish or recover any interrupted sync with the old plugin,
then turn off its automatic sync and disable it. Keep a backup of the workspace.

Install the official plugin and enter the same storage connection, exact remote
folder and sync password. The encrypted remote format is unchanged, so existing
v0.2/v0.3 remote data can be read without moving or re-encrypting it. Local
credentials, descriptor pins and baselines are not copied across plugin IDs;
the first run joins the existing remote as a new device and may preserve
conflict copies if files differ. Never run both plugins' automatic sync on the
same workspace. Plaintext v0.1 data still needs the separate upgrade procedure above.

## Development and credits

Source, protocol tests and build instructions live in
[development/cloud-sync](https://github.com/CatVinci-Studio/textus-plugins/tree/main/development/cloud-sync).
The catalog packages the readable files in `plugins/catvinci.cloud-sync/`
without compiling them. Releases follow this repository's official plugin
workflow, with a tag such as `catvinci.cloud-sync-v0.3.0`.

Originally developed by Ciao1019; the 0.3.0 interface and setup improvements
were contributed by ChengAo Shen. The MIT notices are preserved in `LICENSE`
and `THIRD_PARTY_NOTICES.md`. The storage design was informed by Petrichor/Sylva's
`apps/api/internal/cloudsync/`; no Go source or PostgreSQL backup format is copied.

## Changes

- **0.13.0** - Sync through Qiniu Kodo: pick **Qiniu Kodo**, then your bucket's region from the list, and enter the bucket and an access key. As with the other services, two devices never sync into it at once. Thanks to @phonedu.
- **0.12.1** - A new icon, in the same look as the other official plugins.
- **0.12.0** - Nutstore works again: its HTTP 503 meant the account's quota (600 requests in 30 minutes) was spent, as a test on a real account showed. Cloud Sync now counts its requests per account and pauses before the quota, then goes on by itself when the half hour frees ("synced 420 of 1,300 files, continuing at 14:35"), so a big first sync proceeds in steps instead of failing; a block that comes anyway stops every request at once and is waited out. Syncs send about half the requests: about one per changed file plus one per folder (a first sync of 300 plain files: 321 instead of 628), one request at a time, 200 ms apart. **Plain files**, the new default for WebDAV and Nutstore connections, keeps the cloud folder as your files and folders, readable in Nutstore's web app and any other app; edits made there sync back, and a sync with nothing changed costs one listing. It has no end-to-end encryption or Cloud History. Existing connections keep their format; nothing is converted. **Recovery › Request log** records the requests a device sends (no names, keys or content) to copy into a bug report. A lock taken on WebDAV costs one request less.
- **0.11.0** - A WebDAV or S3-compatible server can have a plain `http://` address, such as a NAS at home: a line under the address warns that the password and files then travel unencrypted. An `http://` address is never changed to `https://`, and a redirect from `https://` to `http://` is refused. `http://` addresses need Textus 1.4.9 or newer; an older Textus refuses them with a message, and `https://` addresses work as before.
- **0.10.0** - On iPhone, iPad and Android phones (Textus 1.4.7 or later): it syncs when the folder opens, when you come back to Textus and after you save, never in the background. **Copy Setup Code** carries a connection to another device without its account, keys or password. Disconnecting forgets the folder's sync record too, so connecting again starts with a first sync, which deletes nothing.
- **0.8.1** - A file over 128 MiB no longer stops the whole sync: it stays where it is on every device and is listed under the status. A conflict copy opens from the page with a click. Ready for phones, not offered there yet: a sync when a folder opens and when you come back to Textus, none in the background; settings that survive an iPhone update; a smaller largest file and fewer transfers at once; deleted files kept in "Sync trash/" where there is no system Trash.
- **0.8.0** - Safer when a sync is cut short: a lock this device left (Textus closed or stopped mid-sync) is taken back by its next sync without asking; another device's lock still needs **Recover stale lock**. A sync that would delete many files from the cloud stops and asks first, and a folder where suddenly nothing is found is taken as unreadable, not emptied. A file the system Trash refuses no longer stops the whole sync: it stays in place and is tried again. The first sync after a restart reads only the files changed meanwhile, not the whole folder. Its page is in every language Textus speaks. Its pickers keep Textus's own height.
- **0.7.0** - Faster syncs with fewer requests: with nothing changed, a sync asks the service once instead of 8 to 16 times; a changed file's blocks are sent in one request each, without checking first or reading them back; on WebDAV folders are made only when one is missing. A busy service is waited for (up to a minute, shown in the status) instead of stopping the sync, and requests that got no answer are sent again. The progress counts files that are done. From Textus 1.4.4 the versions it keeps of a document show in Version History too.
- **0.6.1** - A big first sync that stops halfway (cancelled, offline, or slowed by the service) goes on where it stopped next time, instead of checking every file it already sent; on Nutstore that saves most of the requests.
- **0.6.0** - Sync settings rearranged: sync options sit at the top and apply as you pick them, with no Save button. **Sync interval**, **Sync delay**, and **Keep cloud history** are pickers. Files now go up and down several at a time: **Transfers at once** sets how many (S3 8, WebDAV 4, Nutstore 2 to start), and blocks the cloud already holds are no longer checked again. A connected service shows as a card with the account masked and **Test connection**, **Edit** and **Disconnect**; the encryption switch and password are part of the connection. **Test connection** works before saving, and names the missing permission (write, read or delete) when a check fails.
- **0.5.3** - One set of rules for every service: the automatic interval can be 1 to 1,440 minutes, and **After a save, wait** sets how long a sync waits after saving (Nutstore starts at 3 minutes, S3 and WebDAV at 0; WebDAV no longer waits 30 s).
- **0.5.2** - The plugin no longer caps its own requests: a first Nutstore sync of a folder with many files no longer stops at "The service request limit was reached".
- **0.5.1** - A sync interrupted after it wrote the history but before the new state no longer leaves versions in the history that were never synced. Trash and old versions age by the storage server's clock, so a device whose clock is wrong no longer drops what the others keep.
- **0.5.0** - Older versions stay in the cloud: right-click a file › **Cloud History…** to read and restore one, and **Plugins › Cloud History…** brings back deleted files. **Keep cloud history** sets 30, 90 or 365 days, or always, and old versions are cleaned up by themselves. End-to-end encryption is now a switch, off for new connections; connections set up before keep it. Also brings 0.4.7's changes. Needs Textus 1.4.1.
- **0.4.7** - A sync reads again only the files whose size or time changed since the last one, so syncing a big folder while you write takes far less work. Your own rules can leave out more files (written as in a `.gitignore`), the folder's `.gitignore` can count too, and Obsidian's shared settings can sync. A picture or other attachment changed on another device now replaces the one here instead of being kept twice. Needs Textus 1.4.1.
- **0.4.6** - Every language now has the whole page translated, not just a few lines. In a narrow panel the status and the connection hint keep a readable width and the buttons move to their own line.
- **0.4.5** - The sidebar keeps to the sync status and **Sync now**; **Connection settings…** there opens the plugin's own page, where the connection is set up. The sidebar page draws no title of its own, as the sidebar's other tabs. Needs Textus 1.3.13. Shorter help and empty-state text. Its sidebar panel and page follow Textus 1.3.13's layout.
- **0.4.4** - A Cloud Sync tab in the sidebar shows at a glance how sync stands - connected or not, the last sync, any error, which service and remote folder - with the whole connection form below; Settings shows the same page. The service is picked from a dropdown, and a long name, path or error wraps inside the page.
- **0.4.3** - Its bars, lists and controls are Textus's own, grow with the interface and follow every theme; needs Textus 1.3.12.
- **0.4.2** - Its page now says in one sentence what it does, what it can do, and what changed in each version.
- **0.4.1** - Obsidian bases (`.base`) and canvases (`.canvas`) sync too.
- **0.4.0** - Deletions and renames reach your other devices (deleted files go to the system Trash there); automatic sync runs a few seconds after you save; the status bar shows how sync stands; syncs are paced to stay within WebDAV and Nutstore request limits.
- **0.3.1** - Nutstore: a remote folder that already exists no longer stops the sync.
- **0.3.0** - First official version: end-to-end encrypted sync through S3, WebDAV or Nutstore, with conflict copies when both sides changed a file.
