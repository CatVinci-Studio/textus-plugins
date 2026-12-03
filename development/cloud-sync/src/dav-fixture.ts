// Tests only: a WebDAV server in memory, on a local port, that can act as
// Nutstore (坚果云) as a real free account answered on 2026-12-02
// (reports/2026-12-02-cloud-sync, "Real Nutstore test"):
// - 600 requests in 30 minutes (help.jianguoyun.com/?p=2064); the next is
//   answered 503 <s:exception>BlockedTemporarily</s:exception>, with no
//   Retry-After, and so is every one after it for many minutes;
// - no burst block was seen at up to 9 requests a second; the one kept
//   here (12 a second, then a minute's block) is a guess above that;
// - PROPFIND with Depth: infinity answered as Depth: 1 (207), silently;
// - at most 750 entries a listing, the rest on pages a Link header names
//   (Nutstore's own Obsidian plugin; not reached in the real test);
// - a folder's href without its trailing slash, lowercase %-escapes;
// - ETag unquoted, the same for the same content wherever it is; GET
//   names it, HEAD names only Last-Modified, PUT neither (201 new, 204
//   replaced);
// - MKCOL of a folder that exists answered 201; of one whose parent is
//   missing 409 AncestorsNotFound; no new folder at the top (the account's
//   sync folders are made in Nutstore's app);
// - MOVE with Overwrite: F onto a file answered 409 DuplicateName.
// Its clock is the test's, so a minute-long block costs no time.
import { createServer, type IncomingMessage, type Server } from "node:http";
import { createHash } from "node:crypto";
import type { Fetch } from "./http";

export interface DavLimits {
  /** Requests in any one second before the burst block. */
  burst: number;
  /** How long a block lasts, ms. */
  block: number;
  /** Requests in 30 minutes (Nutstore free: 600). */
  halfHour: number;
}
export const NUTSTORE_LIMITS: DavLimits = {
  burst: 12,
  block: 60_000,
  halfHour: 600,
};

interface Stored {
  bytes: Buffer;
  etag: string;
  modified: number;
}

const BLOCKED = `<?xml version="1.0" encoding="utf-8"?>
<d:error xmlns:d="DAV:" xmlns:s="http://ns.jianguoyun.com"><s:exception>BlockedTemporarily</s:exception><s:message>Too many requests are received recently</s:message></d:error>`;
const PAGE = 750;

export class DavFixture {
  files = new Map<string, Stored>();
  folders = new Set<string>(["/dav/"]);
  /** Every request: method, path, a few headers, the answer's status. */
  log: { method: string; path: string; depth?: string; status: number }[] = [];
  /** The test's clock, ms; the real one with `realTime`. */
  private virtual = 0;
  realTime = false;
  get now() {
    return this.realTime ? Date.now() : this.virtual;
  }
  set now(ms: number) {
    this.virtual = ms;
  }
  private starts: number[] = [];
  private blockedUntil = 0;
  private server?: Server;
  endpoint = "";
  constructor(
    /** Nutstore's limits and manners; null: a plain WebDAV server. */
    readonly nutstore: DavLimits | null = NUTSTORE_LIMITS,
    readonly account = "reader@example.com",
    readonly password = "app-password",
  ) {}
  /** The test's sleep: time passes on the server's clock. */
  sleep = async (ms: number) => {
    this.now += ms;
  };
  get blocked() {
    return this.log.filter((r) => r.status === 503).length;
  }
  async start() {
    this.server = createServer((req, res) => {
      void this.answer(req).then(({ status, headers, body }) => {
        res.writeHead(status, headers).end(body);
      });
    });
    await new Promise<void>((done) =>
      this.server!.listen(0, "127.0.0.1", done),
    );
    const { port } = this.server.address() as { port: number };
    this.endpoint = `http://127.0.0.1:${port}`;
    return this;
  }
  async stop() {
    await new Promise<void>((done) => this.server?.close(() => done()));
  }
  /** Textus's fetch, to this server whatever the host asked for. */
  fetch: Fetch = async (url, init = {}) => {
    const original = new URL(url);
    const response = await fetch(
      this.endpoint + original.pathname + original.search,
      {
        method: init.method,
        headers: init.headers,
        body:
          init.body instanceof Uint8Array
            ? init.body.slice().buffer
            : init.body,
      },
    );
    const data = new Uint8Array(await response.arrayBuffer());
    return {
      status: response.status,
      ok: response.ok,
      headers: Object.fromEntries(response.headers),
      bytes: async () => data,
      text: async () => new TextDecoder().decode(data),
      json: async () => JSON.parse(new TextDecoder().decode(data)),
    };
  };
  /** A file put there by another app (Nutstore's web app). */
  put(path: string, text: string | Buffer) {
    const bytes = Buffer.from(text);
    this.files.set(path, {
      bytes,
      etag: this.nutstore
        ? createHash("md5").update(bytes).digest("base64url")
        : createHash("md5")
            .update(bytes)
            .update(String(this.now))
            .digest("hex"),
      modified: this.now,
    });
    let dir = path.replace(/[^/]+$/, "");
    while (dir.length > 1) {
      this.folders.add(dir);
      dir = dir.replace(/[^/]+\/$/, "");
    }
  }
  private limit(): boolean {
    const limits = this.nutstore;
    if (!limits) return false;
    const now = this.now;
    this.starts.push(now);
    const second = this.starts.filter((t) => t > now - 1000).length;
    const half = this.starts.filter((t) => t > now - 30 * 60_000).length;
    if (now < this.blockedUntil) return true;
    if (half > limits.halfHour) return true;
    if (second > limits.burst) {
      this.blockedUntil = now + limits.block;
      return true;
    }
    return false;
  }
  private async answer(req: IncomingMessage): Promise<{
    status: number;
    headers?: Record<string, string>;
    body?: string | Buffer;
  }> {
    const chunks: Buffer[] = [];
    for await (const chunk of req) chunks.push(Buffer.from(chunk));
    const method = req.method!;
    const url = new URL(req.url!, "http://x");
    const path = decodeURIComponent(url.pathname);
    const depth = req.headers.depth as string | undefined;
    const done = (
      status: number,
      body?: string | Buffer,
      headers: Record<string, string> = {},
    ) => {
      this.log.push({ method, path, depth, status });
      return { status, headers, body };
    };
    const auth = `Basic ${Buffer.from(`${this.account}:${this.password}`).toString("base64")}`;
    if (req.headers.authorization !== auth) return done(401);
    if (this.limit())
      return done(503, BLOCKED, { "content-type": "application/xml" });
    return this.handle(
      method,
      path,
      url,
      depth,
      req,
      Buffer.concat(chunks),
      done,
    );
  }
  private handle(
    method: string,
    path: string,
    url: URL,
    depth: string | undefined,
    req: IncomingMessage,
    body: Buffer,
    done: (
      status: number,
      body?: string | Buffer,
      headers?: Record<string, string>,
    ) => {
      status: number;
      headers?: Record<string, string>;
      body?: string | Buffer;
    },
  ) {
    const nut = !!this.nutstore;
    const parent = path.replace(/[^/]+\/?$/, "");
    if (method === "MKCOL") {
      const dir = path.endsWith("/") ? path : `${path}/`;
      if (this.folders.has(dir)) return done(nut ? 201 : 405);
      if (!this.folders.has(parent) || (nut && parent === "/dav/"))
        return done(409);
      this.folders.add(dir);
      return done(201);
    }
    if (method === "PROPFIND") {
      if (nut && depth !== "0") depth = "1";
      else if (depth !== "0" && depth !== "1")
        return done(403, "propfind-finite-depth");
      const dir = path.endsWith("/") ? path : `${path}/`;
      const file = this.files.get(path);
      if (!file && !this.folders.has(dir)) return done(404);
      const entries: string[] = [];
      if (file) entries.push(this.entry(path, file));
      else {
        entries.push(this.entry(dir));
        if (depth === "1") {
          const children = [
            ...[...this.folders].filter(
              (f) =>
                f !== dir &&
                f.startsWith(dir) &&
                !f.slice(dir.length, -1).includes("/"),
            ),
            ...[...this.files.keys()].filter(
              (f) => f.startsWith(dir) && !f.slice(dir.length).includes("/"),
            ),
          ].sort();
          const from = Number(url.searchParams.get("offset") ?? 0);
          const page = nut ? children.slice(from, from + PAGE) : children;
          for (const c of page) entries.push(this.entry(c, this.files.get(c)));
          if (nut && from + PAGE < children.length) {
            const next = `${encodeURI(dir)}?offset=${from + PAGE}`;
            return done(207, multistatus(entries), {
              link: `<${next}>; rel="next"`,
            });
          }
        }
      }
      return done(207, multistatus(entries));
    }
    if (method === "GET" || method === "HEAD") {
      const file = this.files.get(path);
      if (!file) return done(404);
      const modified = new Date(file.modified).toUTCString();
      if (nut)
        return method === "HEAD"
          ? done(200, undefined, { "last-modified": modified })
          : done(200, file.bytes, { etag: file.etag });
      return done(200, method === "HEAD" ? undefined : file.bytes, {
        etag: `"${file.etag}"`,
        "last-modified": modified,
      });
    }
    if (method === "PUT") {
      if (!this.folders.has(parent)) return done(409);
      const replaced = this.files.has(path);
      this.put(path, body);
      // Nutstore's PUT answer names no ETag: the client asks.
      return done(
        nut && replaced ? 204 : 201,
        undefined,
        nut ? {} : { etag: `"${this.files.get(path)!.etag}"` },
      );
    }
    if (method === "DELETE") {
      const dir = path.endsWith("/") ? path : `${path}/`;
      if (this.files.delete(path)) return done(204);
      if (!this.folders.has(dir)) return done(404);
      for (const f of [...this.files.keys()])
        if (f.startsWith(dir)) this.files.delete(f);
      for (const f of [...this.folders])
        if (f.startsWith(dir)) this.folders.delete(f);
      return done(204);
    }
    if (method === "MOVE") {
      const to = decodeURIComponent(
        new URL(String(req.headers.destination)).pathname,
      );
      const file = this.files.get(path);
      if (!file) return done(404);
      if (!this.folders.has(to.replace(/[^/]+$/, ""))) return done(409);
      if (this.files.has(to) && req.headers.overwrite === "F")
        return done(nut ? 409 : 412, "DuplicateName");
      this.files.set(to, { ...file, modified: this.now });
      this.files.delete(path);
      return done(201);
    }
    return done(405);
  }
  private entry(path: string, file?: Stored) {
    const nut = !!this.nutstore;
    const href = nut
      ? encodeURI(path.replace(/(.)\/$/, "$1")).replace(/%[0-9A-F]{2}/g, (e) =>
          e.toLowerCase(),
        )
      : encodeURI(path);
    const tag = nut ? file?.etag : `"${file?.etag}"`;
    const props = file
      ? `<d:resourcetype/><d:getcontentlength>${file.bytes.length}</d:getcontentlength><d:getetag>${tag}</d:getetag><d:getlastmodified>${new Date(file.modified).toUTCString()}</d:getlastmodified>`
      : `<d:resourcetype><d:collection/></d:resourcetype>`;
    return `<d:response><d:href>${href}</d:href><d:propstat><d:prop>${props}</d:prop><d:status>HTTP/1.1 200 OK</d:status></d:propstat></d:response>`;
  }
}

function multistatus(entries: string[]) {
  return `<?xml version="1.0" encoding="utf-8"?><d:multistatus xmlns:d="DAV:">${entries.join("")}</d:multistatus>`;
}
