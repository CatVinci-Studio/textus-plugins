import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { normalizeConfig } from "./config";
import { DavFixture, NUTSTORE_LIMITS } from "./dav-fixture";
import { openEncryptedStore } from "./encrypted-store";
import type { Pace } from "./config";
import { PlainStore } from "./plain-remote";
import { emptyPlainBase, type PlainBase } from "./plain-state";
import { syncPlain } from "./plain-sync";
import { RequestLog } from "./request-log";
import { MemoryLocal, bytes, text } from "./test-fixtures";
import type { LockNote, Note } from "./lock";
import { RemoteStore, testConnection } from "./transport";
import { PLAIN_DIR, SyncError } from "./model";

// Nutstore as dav-fixture.ts mimics it, on the test's clock.
const dav = new DavFixture();
beforeAll(() => dav.start());
afterAll(() => dav.stop());
beforeEach(() => {
  dav.files.clear();
  dav.folders = new Set(["/dav/", "/dav/我的坚果云/"]);
  dav.log = [];
  // A new minute, and no block left from the test before.
  dav.now += 3_600_000;
});

/** How 0.11 sent requests: as many at once as asked, none apart, a 503
 *  tried again after 0.5, 1 and 2 seconds. */
const OLD_PACE: Pace = { concurrent: 64, gap: 0, busyWait: 500, busyTries: 4 };

const store = (pace?: Pace, log?: RequestLog) =>
  new RemoteStore(
    normalizeConfig({
      provider: "nutstore",
      prefix: "我的坚果云/Textus 笔记",
      layout: "plain",
    }),
    { account: dav.account, secret: dav.password },
    dav.fetch,
    dav.sleep,
    { pace, log, clock: () => dav.now },
  );

/** Another app's requests, enough at once to be blocked. */
async function burst() {
  const auth = `Basic ${btoa(`${dav.account}:${dav.password}`)}`;
  for (let i = 0; i < 13; i++)
    await dav.fetch(`${dav.endpoint}/dav/`, {
      method: "GET",
      headers: { Authorization: auth },
    });
}

function notes(count: number) {
  const files: Record<string, string> = {};
  for (let i = 0; i < count; i++)
    files[`日记/2026-11-${String(i + 1).padStart(2, "0")}.md`] = `# Day ${i}`;
  return new MemoryLocal(files);
}

async function plainSync(
  local: MemoryLocal,
  remote: PlainStore,
  base: { v: PlainBase },
) {
  return syncPlain({
    local,
    remote,
    base: base.v,
    saveBase: async (b) => {
      base.v = b;
    },
    parallel: 2,
  });
}

describe("Nutstore", () => {
  it("stops at once when 0.11's pace runs into a block", async () => {
    // A burst block is the fixture's guess: a real account blocked none at
    // 0.11's pace from a 250 ms-away client, only the half-hour quota.
    const remote = new PlainStore(store(OLD_PACE));
    await expect(
      testConnection(remote, `${PLAIN_DIR}/probes`).then(() =>
        plainSync(notes(20), remote, { v: emptyPlainBase() }),
      ),
    ).rejects.toMatchObject({ code: "serviceBlocked" });
    expect(dav.blocked).toBeGreaterThan(0);
  });

  it("takes a first sync of a folder without one 503: one request at a time, 200 ms apart", async () => {
    const remote = new PlainStore(store());
    const local = notes(30);
    await testConnection(remote, `${PLAIN_DIR}/probes`);
    const result = await plainSync(local, remote, { v: emptyPlainBase() });
    expect(result.uploaded).toBe(30);
    expect(dav.blocked).toBe(0);
    // The files as they are, readable in Nutstore's web app.
    expect(
      dav.files
        .get("/dav/我的坚果云/Textus 笔记/日记/2026-11-01.md")
        ?.bytes.toString(),
    ).toBe("# Day 0");
    // Never a depth Nutstore refuses.
    expect(
      dav.log
        .filter((r) => r.method === "PROPFIND")
        .every((r) => r.depth === "0" || r.depth === "1"),
    ).toBe(true);
  });

  it("syncs Textus's encrypted format too, within the limit", async () => {
    const local = notes(12);
    const opened = await openEncryptedStore(
      store(),
      "test-only long sync passphrase",
    );
    await testConnection(opened);
    await local.sync(opened);
    expect(dav.blocked).toBe(0);
  });

  it("stops at Nutstore's block at once, with when it is over, not after a minute's waits", async () => {
    // Seen on a real account: blocked for about half an hour, so waiting
    // a minute and asking again only spends requests and time.
    const remote = store();
    await burst();
    const before = dav.now;
    const sent = dav.log.length;
    const error = await remote.get("a.md").catch((e) => e);
    expect(error).toBeInstanceOf(SyncError);
    expect(error.code).toBe("serviceBlocked");
    expect(error.args[0]).toBeGreaterThanOrEqual(before + 30 * 60_000);
    expect(dav.log.length).toBe(sent + 1);
    expect(dav.now).toBe(before);
  });

  it("reads a folder of more than 750 entries over Nutstore's pages", async () => {
    for (let i = 0; i < 800; i++)
      dav.put(`/dav/我的坚果云/Textus 笔记/n${i}.md`, String(i));
    const listing = await new PlainStore(store()).list(() => true);
    expect(listing.files.size).toBe(800);
    expect(dav.log.filter((r) => r.method === "PROPFIND")).toHaveLength(2);
  });

  it("logs the request Nutstore refused, by shape, with its reason and no names", async () => {
    const log = new RequestLog();
    log.on = true;
    const remote = store(
      { concurrent: 1, gap: 200, busyWait: 1000, busyTries: 2 },
      log,
    );
    await burst();
    await remote.get("日记/私密.md").catch(() => {});
    const out = log.text(["about"]);
    expect(out).toContain(
      "GET      <folder>/<name>/<name>.md -> 503 BlockedTemporarily",
    );
    expect(out).not.toMatch(/日记|私密|坚果云|Textus 笔记|reader|app-password/);
  });

  it("sees an edit made in Nutstore's web app, and sends one made here", async () => {
    const remote = new PlainStore(store());
    const base = { v: emptyPlainBase() };
    const local = new MemoryLocal({ "a.md": "one", "b.md": "two" });
    await plainSync(local, remote, base);
    dav.now += 60_000;
    dav.put("/dav/我的坚果云/Textus 笔记/a.md", "edited on the web");
    local.files.set("b.md", bytes("edited here"));
    const result = await plainSync(local, remote, base);
    expect(result).toMatchObject({ downloaded: 1, uploaded: 1 });
    expect(text(local.files.get("a.md"))).toBe("edited on the web");
    expect(
      dav.files.get("/dav/我的坚果云/Textus 笔记/b.md")?.bytes.toString(),
    ).toBe("edited here");
  });

  it("spends no more requests once a block outlasted its waits", async () => {
    // Seen on Nutstore: blocked, the probe's cleanup DELETE waited the
    // block out again (3 more minutes, 3 more refused requests).
    const remote = store({
      concurrent: 1,
      gap: 200,
      busyWait: 1000,
      busyTries: 2,
    });
    await burst();
    await expect(remote.get("a.md")).rejects.toMatchObject({
      code: "serviceBlocked",
    });
    const sent = dav.log.length;
    const before = dav.now;
    await expect(remote.remove("a.md")).rejects.toMatchObject({
      code: "serviceBlocked",
    });
    expect(dav.log.length).toBe(sent);
    expect(dav.now).toBe(before);
  });

  it("keeps what a sync fetched before the half-hour quota ran out", async () => {
    // Seen on Nutstore: the 601st request in half an hour is refused, and
    // so is every one after it until the half hour has passed.
    const small = new DavFixture({ ...NUTSTORE_LIMITS, halfHour: 25 });
    await small.start();
    try {
      small.folders = new Set(["/dav/", "/dav/我的坚果云/"]);
      const fast = { concurrent: 1, gap: 200, busyWait: 1000, busyTries: 2 };
      const remote = () =>
        new PlainStore(
          new RemoteStore(
            normalizeConfig({
              provider: "nutstore",
              prefix: "我的坚果云/Textus 笔记",
              layout: "plain",
            }),
            { account: small.account, secret: small.password },
            small.fetch,
            small.sleep,
            { pace: fast, clock: () => small.now },
          ),
        );
      let note: Note | null = null;
      const lockNote: LockNote = {
        load: async () => note,
        save: async (n) => {
          note = n;
        },
      };
      // A device joining a folder of 30 notes.
      for (let i = 0; i < 30; i++)
        small.put(`/dav/我的坚果云/Textus 笔记/日记/${i}.md`, `# Day ${i}`);
      const local = new MemoryLocal();
      const base = { v: emptyPlainBase() };
      const run = () =>
        syncPlain({
          local,
          remote: remote(),
          base: base.v,
          saveBase: async (b) => {
            base.v = b;
          },
          parallel: 2,
          lockNote,
        });
      await expect(run()).rejects.toMatchObject({ code: "serviceBlocked" });
      const fetched = Object.keys(base.v.files).length;
      expect(fetched).toBeGreaterThan(5);
      // Half an hour on, again, till it is done; a run that stopped noted
      // its lock long ago.
      let result;
      for (let i = 0; i < 6 && !result; i++) {
        small.now += 31 * 60_000;
        if (note) note = { ...(note as Note), seen: 0 };
        result = await run().catch(() => undefined);
      }
      expect(result).toBeDefined();
      expect(Object.keys(base.v.files)).toHaveLength(30);
      // Each note fetched once: none read again to know it.
      const gets = small.log.filter(
        (r) => r.method === "GET" && r.path.includes("日记") && r.status < 300,
      );
      expect(gets).toHaveLength(30);
    } finally {
      await small.stop();
    }
  });
});
