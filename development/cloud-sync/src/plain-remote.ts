import { providers } from "./config";
import { encodePath, require } from "./http";
import {
  PROPFIND_BODY,
  nextLink,
  parseMultistatus,
  parseObjectList,
  type Listed,
} from "./listing";
import { RemoteStore, tagOf, type Stat } from "./transport";
import {
  MAX_FILES,
  PLAIN_DIR,
  SyncError,
  checkAbort,
  type ObjectStore,
} from "./model";

/** What a plain folder holds, as one listing found it. */
export interface Listing {
  /** Each file under the folder, by its path there. */
  files: Map<string, Stat>;
  /** How many entries each folder held, files and folders, synced or not:
   *  one left empty by this sync's deletions is removed too. */
  entries: Map<string, number>;
}

/** The cloud side of a plain folder: its files as they are. */
export interface PlainRemote extends ObjectStore {
  /** Every file under the folders `enters` lets in. */
  list(
    enters: (dir: string) => boolean,
    signal?: AbortSignal,
  ): Promise<Listing>;
  read(path: string): Promise<{ bytes: Uint8Array; tag: string } | null>;
  /** One file's size and tag; null when it isn't there. */
  stat(path: string): Promise<Stat | null>;
  /** Written whole: never seen half written where the service allows
   *  (safeWrite). Its new stat, or null where the service doesn't say. */
  write(path: string, bytes: Uint8Array): Promise<Stat | null>;
  /** Moved within the folder; false when `to` is taken or `from` gone. */
  rename(from: string, to: string): Promise<boolean>;
  /** An empty folder removed. */
  removeFolder(path: string): Promise<void>;
}

/** WebDAV and S3 as a plain folder, over a service's RemoteStore. */
export class PlainStore implements PlainRemote {
  constructor(private store: RemoteStore) {}
  now() {
    return this.store.now();
  }
  get(key: string) {
    return this.store.get(key);
  }
  has(key: string) {
    return this.store.has(key);
  }
  put(key: string, bytes: Uint8Array) {
    return this.store.put(key, bytes);
  }
  create(key: string, bytes: Uint8Array) {
    return this.store.create(key, bytes);
  }
  remove(key: string) {
    return this.store.remove(key);
  }
  read(path: string) {
    return this.store.read(path);
  }
  async list(
    enters: (dir: string) => boolean,
    signal?: AbortSignal,
  ): Promise<Listing> {
    const listing: Listing = { files: new Map(), entries: new Map() };
    if (this.store.dav) await this.listDav(listing, enters, signal);
    else await this.listS3(listing, enters, signal);
    return listing;
  }
  /** One PROPFIND (Depth: 1) a folder: Nutstore, nginx and others refuse
   *  an infinite depth. Pages its answer names (Link: next) are read too. */
  private async listDav(
    listing: Listing,
    enters: (dir: string) => boolean,
    signal?: AbortSignal,
  ) {
    const root = this.store.folderUrl();
    const folders = [""];
    let count = 0;
    while (folders.length) {
      checkAbort(signal);
      const dir = folders.shift()!;
      let url: string | null = dir ? `${root}${encodePath(dir)}/` : root;
      const base = new URL(url);
      let entries = 0;
      while (url) {
        const res = await this.store.request(
          "PROPFIND",
          url,
          new TextEncoder().encode(PROPFIND_BODY),
          { Depth: "1", "Content-Type": "application/xml; charset=utf-8" },
        );
        // A folder that isn't there yet: an empty one.
        if (res.status === 404 && !dir) return;
        require(res);
        for (const item of parseMultistatus(await res.text())) {
          const name = childName(base, item);
          if (name === null) continue;
          entries++;
          if (++count > MAX_FILES) throw new SyncError("tooManyFiles");
          const path = dir ? `${dir}/${name}` : name;
          if (item.folder) {
            if (path.split("/").length > 48)
              throw new SyncError("tooManyFiles");
            if (path !== PLAIN_DIR && enters(path)) folders.push(path);
          } else listing.files.set(path, statOf(item));
        }
        const next = nextLink(res.headers["link"]);
        url =
          next && new URL(next, url).origin === base.origin
            ? new URL(next, url).toString()
            : null;
      }
      listing.entries.set(dir, entries);
    }
  }
  private async listS3(
    listing: Listing,
    enters: (dir: string) => boolean,
    signal?: AbortSignal,
  ) {
    const c = this.store.config;
    const url = new URL(this.store.folderUrl());
    // The bucket's address: the folder is a key prefix, not a path.
    const endpointPath = new URL(c.endpoint).pathname.replace(/\/$/, "");
    url.pathname = c.pathStyle
      ? `${endpointPath}/${encodeURIComponent(c.bucket)}/`
      : `${endpointPath}/`;
    const prefix = `${c.prefix}/`;
    let token: string | undefined;
    do {
      checkAbort(signal);
      const query = new URLSearchParams({ "list-type": "2", prefix });
      if (token) query.set("continuation-token", token);
      url.search = query.toString();
      const res = await this.store.request("GET", url.toString());
      require(res);
      const page = parseObjectList(await res.text());
      for (const item of page.items) {
        if (!item.name.startsWith(prefix)) continue;
        const path = item.name.slice(prefix.length);
        if (listing.files.size >= MAX_FILES)
          throw new SyncError("tooManyFiles");
        const parts = path.split("/");
        const dirs = parts
          .slice(0, -1)
          .map((_, i) => parts.slice(0, i + 1).join("/"));
        if (!path || path.endsWith("/") || dirs[0] === PLAIN_DIR) continue;
        if (dirs.every(enters)) listing.files.set(path, statOf(item));
      }
      token = page.next;
    } while (token);
  }
  async stat(path: string): Promise<Stat | null> {
    if (!this.store.dav) {
      const res = await this.store.request("HEAD", this.store.target(path));
      if (res.status === 404) return null;
      require(res);
      return {
        size: Number(res.headers["content-length"] ?? 0),
        tag: tagOf(res.headers["etag"], 0, res.headers["last-modified"]),
      };
    }
    const res = await this.store.request(
      "PROPFIND",
      this.store.target(path),
      new TextEncoder().encode(PROPFIND_BODY),
      { Depth: "0", "Content-Type": "application/xml; charset=utf-8" },
    );
    if (res.status === 404) return null;
    require(res);
    const [item] = parseMultistatus(await res.text());
    return item ? statOf(item) : null;
  }
  async write(path: string, bytes: Uint8Array): Promise<Stat | null> {
    const safe =
      this.store.dav && providers[this.store.config.provider].safeWrite;
    let tag: string;
    if (safe) {
      // Beside it first, then over it: a reader never sees half a file.
      const temporary = `${PLAIN_DIR}/tmp/${crypto.randomUUID()}`;
      await this.store.putTagged(temporary, bytes);
      try {
        if (!(await this.move(temporary, path, true)))
          throw new SyncError("httpError", [409]);
      } catch (error) {
        await this.store.remove(temporary).catch(() => {});
        throw error;
      }
      tag = "";
    } else tag = await this.store.putTagged(path, bytes);
    if (tag) return { size: bytes.length, tag };
    return this.stat(path);
  }
  /** MOVE `from` to `to`; true once moved. Not overwriting, a `to` there
   *  already is false. Its folders are made when the server says one is
   *  missing. */
  private async move(from: string, to: string, overwrite: boolean) {
    const send = () =>
      this.store.request("MOVE", this.store.target(from), undefined, {
        Destination: this.store.target(to),
        Overwrite: overwrite ? "T" : "F",
      });
    let res = await send();
    if ([404, 409].includes(res.status) && !(await this.store.has(from)))
      return false;
    if (res.status === 409 && !overwrite && (await this.store.has(to)))
      return false;
    if (res.status === 409) {
      await this.store.parents(to);
      res = await send();
    }
    if (res.status === 412) return false;
    require(res);
    return true;
  }
  async rename(from: string, to: string): Promise<boolean> {
    // S3 has no move: the caller sends the file again.
    if (!this.store.dav) return false;
    return this.move(from, to, false);
  }
  async removeFolder(path: string) {
    if (!this.store.dav) return;
    const res = await this.store.request(
      "DELETE",
      `${this.store.target(path)}/`,
    );
    if (res.status !== 404) require(res);
  }
}

function statOf(item: Listed): Stat {
  return { size: item.size, tag: tagOf(item.etag, item.size, item.modified) };
}

/** An entry's name in the folder listed at `base`; null for the folder
 *  itself, or for an href that isn't in it. */
function childName(base: URL, item: Listed): string | null {
  // By hand, not as a URL: a server that leaves "#" or "?" unescaped in
  // an href still names the file.
  let path: string;
  try {
    path = item.name
      .replace(/^[a-z][a-z0-9+.-]*:\/\/[^/]*/i, "")
      .split("/")
      .map(decodeURIComponent)
      .join("/");
  } catch {
    return null;
  }
  const folder = decodeURIComponent(base.pathname).replace(/\/?$/, "/");
  const rest = path.replace(/\/$/, "");
  if (!`${rest}/`.startsWith(folder) || `${rest}/` === folder) return null;
  const name = rest.slice(folder.length);
  return name && !name.includes("/") ? name : null;
}
