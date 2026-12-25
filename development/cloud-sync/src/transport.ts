import { hash } from "./content";
import { FolderMap, listFolder, parentOf, tagOf } from "./folders";
import { multipart, uploadToken } from "./kodo";
import { providers, relativePath } from "./config";
import {
  Requester,
  encodePath,
  pause,
  require,
  type Fetch,
  type RequesterOptions,
  type Response,
  type SendOptions,
} from "./http";
import {
  LOCK,
  PLAIN_LOCK,
  SyncError,
  type Config,
  type Credentials,
  type ObjectStore,
} from "./model";

export type { Fetch } from "./http";
export { tagOf } from "./folders";

/** A file in the cloud as a listing or an answer describes it: its size,
 *  and a tag that changes when its content does (its ETag, else its size
 *  and time). */
export interface Stat {
  size: number;
  tag: string;
}

export type StoreOptions = Omit<RequesterOptions, "root">;

/** One service: the keys of a remote folder as requests. */
export class RemoteStore implements ObjectStore {
  private dirs = new Map<string, Promise<void>>();
  /** What this run knows of the folders there (WebDAV). */
  readonly folders = new FolderMap();
  private making = new Map<string, Promise<boolean>>();
  private learning = new Map<string, Promise<unknown>>();
  readonly http: Requester;
  readonly dav: boolean;
  constructor(
    readonly config: Config,
    private credentials: Credentials,
    fetch: Fetch,
    sleep: (ms: number) => Promise<unknown> = pause,
    options: StoreOptions = {},
  ) {
    this.dav = providers[config.provider].transport === "dav";
    if (
      !credentials.account ||
      !credentials.secret ||
      (this.dav && credentials.account.includes(":"))
    )
      throw new SyncError("credentialsRequired");
    this.http = new Requester(config, credentials, fetch, sleep, {
      ...options,
      root: new URL(this.folderUrl()).pathname.replace(/\/$/, ""),
    });
  }
  set onWait(listener: ((seconds: number) => void) | undefined) {
    this.http.onWait = listener;
  }
  now(): number {
    return Date.now() + this.http.skew;
  }
  /** The remote folder's address, ending in "/". */
  folderUrl(): string {
    const c = this.config;
    const url = new URL(c.endpoint);
    const s3 = !this.dav;
    if (s3 && !c.pathStyle) url.hostname = `${c.bucket}.${url.hostname}`;
    url.pathname =
      url.pathname.replace(/\/$/, "") +
      "/" +
      encodePath(s3 && c.pathStyle ? `${c.bucket}/${c.prefix}` : c.prefix) +
      "/";
    return url.toString();
  }
  target(key: string): string {
    if (!relativePath(key)) throw new SyncError("invalidPath");
    return this.folderUrl() + encodePath(key);
  }
  request(
    method: string,
    url: string,
    body?: Uint8Array,
    extra: Record<string, string> = {},
    options: SendOptions = {},
  ): Promise<Response> {
    return this.http.send(method, url, body, extra, options);
  }
  /** The folders `key` goes in, made from the deepest up: those there
   *  already cost one refused MKCOL at most. */
  async parents(key: string) {
    if (!this.dav) return;
    const parts = `${this.config.prefix}/${key}`.split("/").slice(0, -1);
    const paths = parts.map(
      (_, i) =>
        parts
          .slice(0, i + 1)
          .map(encodeURIComponent)
          .join("/") + "/",
    );
    await this.ensure(paths, paths.length - 1);
  }
  private ensure(paths: string[], i: number): Promise<void> {
    const path = paths[i];
    // Shared, so uploads at once make each folder once.
    let made = this.dirs.get(path);
    if (!made) {
      const refused = () =>
        new SyncError("folderNotCreated", [
          decodeURIComponent(path.slice(0, -1)),
        ]);
      made = (async () => {
        if (await this.folder(path)) return;
        if (i === 0) throw refused();
        await this.ensure(paths, i - 1);
        if (!(await this.folder(path))) throw refused();
      })();
      this.dirs.set(path, made);
      made.catch(() => this.dirs.delete(path));
    }
    return made;
  }
  /** MKCOL: whether the folder is there now. "Already there" is 405;
   *  Nutstore says 409, as for a missing parent, so a 409 is looked at. */
  private async folder(path: string): Promise<boolean> {
    const url = `${this.config.endpoint}/${path}`;
    const res = await this.request("MKCOL", url);
    if ((res.status >= 200 && res.status < 300) || res.status === 405)
      return true;
    if ([401, 403, 429, 507].includes(res.status)) require(res);
    return this.isFolder(url);
  }
  private async isFolder(url: string): Promise<boolean> {
    const res = await this.request("PROPFIND", url, undefined, { Depth: "0" });
    return res.status === 207 || res.status === 200;
  }
  async get(key: string): Promise<Uint8Array | null> {
    return (await this.read(key))?.bytes ?? null;
  }
  /** A file's content, and its tag as the answer gives it. */
  async read(key: string): Promise<{ bytes: Uint8Array; tag: string } | null> {
    const res = await this.request("GET", this.target(key));
    if (res.status === 404) return null;
    require(res);
    const bytes = await res.bytes();
    return {
      bytes,
      tag: tagOf(
        res.headers["etag"],
        bytes.length,
        res.headers["last-modified"],
      ),
    };
  }
  async has(key: string): Promise<boolean> {
    const res = await this.request("HEAD", this.target(key));
    if (res.status === 404) return false;
    require(res);
    return true;
  }
  async put(key: string, bytes: Uint8Array): Promise<void> {
    await this.putTagged(key, bytes);
  }
  /** A PUT, its folders made first when they are known to be missing,
   *  else when it says one is; the new tag when the answer names it. */
  async putTagged(key: string, bytes: Uint8Array): Promise<string> {
    const url = this.target(key);
    const dir = parentOf(key);
    if (this.dav && this.folders.has(dir) === false)
      await this.makeFolders(key);
    let res = await this.request("PUT", url, bytes);
    if (this.dav && [404, 409].includes(res.status)) {
      // A listing above tells which folders to make, here and for the
      // files after it (Textus's v1/blocks/xx/ - 256 of them); up till
      // one is there.
      for (let above = dir; above;) {
        above = parentOf(above);
        if (this.folders.known(above)) break;
        let learnt = this.learning.get(above);
        if (!learnt) {
          learnt = listFolder(this, above).catch(() => null);
          this.learning.set(above, learnt);
        }
        if (await learnt) break;
      }
      await this.makeFolders(key);
      res = await this.request("PUT", url, bytes);
    }
    require(res);
    if (this.dav) this.folders.there(dir);
    const etag = res.headers["etag"];
    return etag ? tagOf(etag, bytes.length, undefined) : "";
  }
  /** The folders `key` goes in: from the top down where what is there is
   *  known (one MKCOL each), else from the deepest up (parents). */
  async makeFolders(key: string) {
    const parts = ["", ...parentOf(key).split("/").filter(Boolean)];
    const dirOf = (i: number) => parts.slice(1, i + 1).join("/");
    let i = parts.length - 1;
    while (i >= 0 && this.folders.has(dirOf(i)) !== true) i--;
    // None known there: from the first known missing, if one is.
    if (i < 0) {
      i = parts.findIndex((_, j) => this.folders.has(dirOf(j)) === false) - 1;
      if (i < -1) return this.parents(key);
    }
    for (let j = i + 1; j < parts.length; j++) {
      const dir = dirOf(j);
      let made = this.making.get(dir);
      if (!made) {
        made = this.mkcol(dir, this.folders.has(dir) === false);
        if (!dir) made = made.then((ok) => ok || this.makeRoot());
        this.making.set(dir, made);
        made.then((ok) => ok || this.making.delete(dir)).catch(() => {});
      }
      if (!(await made)) return this.parents(key);
    }
  }
  /** The remote folder, refused for a missing parent: its parents first
   *  (from the deepest up), then it, as new and empty. */
  private async makeRoot(): Promise<boolean> {
    const parts = this.config.prefix.split("/").filter(Boolean);
    if (parts.length < 2) return false;
    const paths = parts.slice(0, -1).map(
      (_, i) =>
        parts
          .slice(0, i + 1)
          .map(encodeURIComponent)
          .join("/") + "/",
    );
    await this.ensure(paths, paths.length - 1);
    return this.mkcol("", true);
  }
  private async mkcol(dir: string, missing: boolean): Promise<boolean> {
    const res = await this.request(
      "MKCOL",
      dir ? `${this.folderUrl()}${encodePath(dir)}/` : this.folderUrl(),
    );
    if ([401, 403, 429, 503, 507].includes(res.status)) require(res);
    if ((res.status >= 200 && res.status < 300) || res.status === 405) {
      this.folders.there(dir, missing && res.status !== 405);
      return true;
    }
    return false;
  }
  async create(key: string, bytes: Uint8Array): Promise<boolean> {
    const how = providers[this.config.provider].create;
    if (how === "upload") return this.upload(key, bytes);
    if (how === "move") return this.move(key, bytes);
    // Sent again after no answer, a refusal may be to our own first try.
    let resent = false;
    const res = await this.request(
      "PUT",
      this.target(key),
      bytes,
      { "If-None-Match": "*" },
      { unsure: () => (resent = true) },
    );
    if (res.status === 412) return resent && this.holds(key, bytes);
    require(res);
    return true;
  }
  /** Whether `key` holds `bytes`: a refused create, sent again, was ours. */
  private async holds(key: string, bytes: Uint8Array): Promise<boolean> {
    const there = await this.get(key);
    return !!there && (await hash(there)) === (await hash(bytes));
  }
  /** Nutstore supports atomic MOVE with Overwrite:F, including its 409
   *  DuplicateName response; a conditional PUT is not portable across DAV
   *  servers. */
  private async move(key: string, bytes: Uint8Array): Promise<boolean> {
    const temporary = `${key}.tmp-${crypto.randomUUID()}`;
    await this.put(temporary, bytes);
    let moved = false;
    try {
      const res = await this.request(
        "MOVE",
        this.target(temporary),
        undefined,
        { Destination: this.target(key), Overwrite: "F" },
      );
      moved = res.status >= 200 && res.status < 300;
      if (res.status === 412 || (res.status === 409 && (await this.has(key))))
        return false;
      require(res);
      return true;
    } finally {
      // Moved, it is gone already: no request for it.
      if (!moved) await this.remove(temporary).catch(() => {});
    }
  }
  /** Qiniu's S3 address writes over a file that is there; its upload host,
   *  with an insert-only token, refuses (614). 400 is the wrong region,
   *  631 a bucket that isn't there. */
  private async upload(key: string, bytes: Uint8Array): Promise<boolean> {
    const { provider, region, bucket } = this.config;
    if (!relativePath(key)) throw new SyncError("invalidPath");
    const name = `${this.config.prefix}/${key}`;
    const token = await uploadToken(
      this.credentials.account,
      this.credentials.secret,
      bucket,
      name,
      Math.floor(this.now() / 1000) + 3600,
    );
    const boundary = `textus${crypto.randomUUID().replace(/-/g, "")}`;
    let resent = false;
    const res = await this.request(
      "POST",
      `https://${providers[provider].regions?.[region]}/`,
      multipart(boundary, token, name, bytes),
      { "Content-Type": `multipart/form-data; boundary=${boundary}` },
      { repeat: true, signed: false, unsure: () => (resent = true) },
    );
    if (res.status === 614) return resent && this.holds(key, bytes);
    if ([400, 631].includes(res.status)) throw new SyncError("invalidConfig");
    require(res);
    return true;
  }
  async remove(key: string): Promise<void> {
    const res = await this.request(
      "DELETE",
      this.target(key),
      undefined,
      {},
      // Done the first time, a second could take another device's lock.
      { repeat: key !== LOCK && key !== PLAIN_LOCK },
    );
    if (res.status !== 404) require(res);
  }
}

/** Tests permissions and the exclusion primitive using disposable objects
 *  only, in `dir` (Textus's format's v1/probes, a plain folder's own). */
export async function testConnection(store: ObjectStore, dir = "v1/probes") {
  const key = `${dir}/${crypto.randomUUID()}`;
  const original = crypto.getRandomValues(new Uint8Array(32));
  let created = false;
  try {
    created = await refused("permissionWrite", () =>
      store.create(key, original),
    );
    if (!created) throw new SyncError("unsafeServer");
    if (await store.create(key, new Uint8Array([9])))
      throw new SyncError("unsafeServer");
    const read = await refused("permissionRead", () => store.get(key));
    if (!read || (await hash(read)) !== (await hash(original)))
      throw new SyncError("unsafeServer");
  } finally {
    if (created) await refused("permissionDelete", () => store.remove(key));
  }
}

/** `run`, a refusal of it (403; a 401 is the sign-in) named for what it
 *  was: writing, reading or deleting - a key often has some of the three. */
async function refused<T>(code: string, run: () => Promise<T>): Promise<T> {
  try {
    return await run();
  } catch (error) {
    if (
      error instanceof SyncError &&
      error.code === "permissionError" &&
      error.args[0] === 403
    )
      throw new SyncError(code);
    throw error;
  }
}
