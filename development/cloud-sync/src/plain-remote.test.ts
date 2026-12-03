import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { identity, normalizeConfig } from "./config";
import { DavFixture } from "./dav-fixture";
import { nextLink, parseMultistatus, parseObjectList } from "./listing";
import { PlainStore } from "./plain-remote";
import { maskPath, reasonOf } from "./request-log";
import { bytes } from "./test-fixtures";
import { RemoteStore, type Fetch } from "./transport";

describe("listings", () => {
  it("reads a multistatus whatever its namespace prefixes and hrefs", () => {
    const xml = `<?xml version="1.0"?>
<D:multistatus xmlns:D="DAV:" xmlns:lp1="DAV:">
<D:response><D:href>/dav/n/</D:href><D:propstat><D:prop><lp1:resourcetype><D:collection/></lp1:resourcetype></D:prop><D:status>HTTP/1.1 200 OK</D:status></D:propstat></D:response>
<D:response><D:href>https://h.example/dav/n/%E6%97%A5%E8%AE%B0%20&amp;%20b.md</D:href><D:propstat><D:prop><lp1:resourcetype/><lp1:getcontentlength>12</lp1:getcontentlength><lp1:getetag>W/"abc"</lp1:getetag><lp1:getlastmodified>Tue, 01 Dec 2026 10:00:00 GMT</lp1:getlastmodified></D:prop><D:status>HTTP/1.1 200 OK</D:status></D:propstat><D:propstat><D:prop><D:quota/></D:prop><D:status>HTTP/1.1 404 Not Found</D:status></D:propstat></D:response>
</D:multistatus>`;
    const [dir, file] = parseMultistatus(xml);
    expect(dir).toMatchObject({ name: "/dav/n/", folder: true });
    expect(file).toMatchObject({
      name: "https://h.example/dav/n/%E6%97%A5%E8%AE%B0%20&%20b.md",
      folder: false,
      size: 12,
      etag: 'W/"abc"',
    });
  });
  it("reads S3's object list and its next page", () => {
    const page =
      parseObjectList(`<ListBucketResult><IsTruncated>true</IsTruncated>
<Contents><Key>p/a &amp; b.md</Key><ETag>&quot;e1&quot;</ETag><Size>3</Size><LastModified>2026-12-01T00:00:00.000Z</LastModified></Contents>
<NextContinuationToken>tok/en=</NextContinuationToken></ListBucketResult>`);
    expect(page.items).toEqual([
      expect.objectContaining({ name: "p/a & b.md", size: 3, etag: '"e1"' }),
    ]);
    expect(page.next).toBe("tok/en=");
    expect(nextLink('<https://x/dav/a/?page=2>; rel="next"')).toBe(
      "https://x/dav/a/?page=2",
    );
  });
});

describe("a plain folder on a WebDAV server", () => {
  const dav = new DavFixture(null);
  beforeAll(() => dav.start());
  afterAll(() => dav.stop());
  const store = () =>
    new PlainStore(
      new RemoteStore(
        normalizeConfig({
          provider: "webdav",
          endpoint: "https://nas.example/dav",
          prefix: "notes",
          layout: "plain",
        }),
        { account: dav.account, secret: dav.password },
        dav.fetch,
        dav.sleep,
        { clock: () => dav.now },
      ),
    );
  it("writes beside the file and moves it over, so no one reads half of it", async () => {
    dav.folders.add("/dav/notes/");
    const remote = store();
    expect(await remote.write("深/层/a b#.md", bytes("hello"))).toBeNull();
    expect(dav.files.get("/dav/notes/深/层/a b#.md")?.bytes.toString()).toBe(
      "hello",
    );
    const methods = dav.log.map((r) => `${r.method} ${r.path}`);
    expect(
      methods.some((m) => /^PUT \/dav\/notes\/\.textus-sync\/tmp\//.test(m)),
    ).toBe(true);
    expect(methods).toContain(
      `MOVE ${dav.log.find((r) => r.method === "MOVE")!.path}`,
    );
    expect([...dav.files.keys()].some((k) => k.includes("/tmp/"))).toBe(false);
    // Its tag as the listing will show it, its folder's listing asked.
    const stat = (await remote.tagsOf(["深/层/a b#.md"])).get("深/层/a b#.md");
    expect(stat?.size).toBe(5);
    const listing = await remote.list(() => true);
    expect(listing.files.get("深/层/a b#.md")).toEqual(stat);
  });
  it("renames without overwriting", async () => {
    const remote = store();
    await remote.write("x.md", bytes("x"));
    await remote.write("y.md", bytes("y"));
    expect(await remote.rename("x.md", "y.md")).toBe(false);
    expect(await remote.rename("x.md", "z/x.md")).toBe(true);
    expect(dav.files.get("/dav/notes/z/x.md")?.bytes.toString()).toBe("x");
  });
});

describe("a plain folder on S3", () => {
  it("lists the bucket's keys under the folder, page by page, and reads ETags", async () => {
    const asked: string[] = [];
    const xml = (body: string) => ({
      status: 200,
      ok: true,
      headers: {},
      bytes: async () => bytes(body),
      text: async () => body,
      json: async () => null,
    });
    const fetch: Fetch = async (url) => {
      asked.push(url);
      const token = new URL(url).searchParams.get("continuation-token");
      return token
        ? xml(
            `<ListBucketResult><Contents><Key>notes/b/c.md</Key><ETag>"2"</ETag><Size>1</Size></Contents></ListBucketResult>`,
          )
        : xml(
            `<ListBucketResult><IsTruncated>true</IsTruncated><Contents><Key>notes/a.md</Key><ETag>"1"</ETag><Size>2</Size></Contents><Contents><Key>notes/.textus-sync/state.json</Key><Size>9</Size></Contents><Contents><Key>notes/Drafts/x.md</Key><Size>1</Size></Contents><NextContinuationToken>t2</NextContinuationToken></ListBucketResult>`,
          );
    };
    const remote = new PlainStore(
      new RemoteStore(
        normalizeConfig({
          provider: "s3",
          endpoint: "https://s3.example",
          bucket: "bucket",
          prefix: "notes",
          layout: "plain",
        }),
        { account: "KEY", secret: "secret" },
        fetch,
        async () => {},
      ),
    );
    const listing = await remote.list((dir) => dir !== "Drafts");
    expect([...listing.files]).toEqual([
      ["a.md", { size: 2, tag: "1" }],
      ["b/c.md", { size: 1, tag: "2" }],
    ]);
    expect(new URL(asked[0]).pathname).toBe("/bucket/");
    expect(new URL(asked[0]).searchParams.get("prefix")).toBe("notes/");
  });
});

describe("the request log", () => {
  it("keeps Textus's own names and the shape of the person's, not the names", () => {
    expect(maskPath("v1/blocks/ab/" + "a".repeat(64))).toBe(
      "<folder>/v1/blocks/<xx>/<hash>",
    );
    expect(
      maskPath(
        "v1/probes/0b8e5f2a-1c3d-4e5f-8a9b-0c1d2e3f4a5b.tmp-0b8e5f2a-1c3d-4e5f-8a9b-0c1d2e3f4a5b",
      ),
    ).toBe("<folder>/v1/probes/<uuid>.tmp-<uuid>");
    expect(maskPath("%E6%97%A5%E8%AE%B0/%E7%A7%81%E5%AF%86.MD")).toBe(
      "<folder>/<name>/<name>.md",
    );
    expect(maskPath(".textus-sync/lock.json")).toBe(
      "<folder>/.textus-sync/lock.json",
    );
    expect(
      reasonOf(
        "<s:exception>BlockedTemporarily</s:exception><s:message>/dav/secret</s:message>",
      ),
    ).toBe("BlockedTemporarily");
  });
});

describe("the layout setting", () => {
  it("keeps a saved connection's keys: Textus's format adds nothing to its identity", () => {
    const old = normalizeConfig({ provider: "nutstore", prefix: "a" });
    expect(old.layout).toBe("chunks");
    expect(identity(old)).toBe(
      JSON.stringify([
        "dav",
        "https://dav.jianguoyun.com/dav",
        "",
        "",
        false,
        "a",
      ]),
    );
    const plain = normalizeConfig({
      provider: "nutstore",
      prefix: "a",
      layout: "plain",
      encrypt: true,
    });
    expect(plain.encrypt).toBe(false);
    expect(identity(plain)).not.toBe(identity(old));
  });
});
