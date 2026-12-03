import { afterAll, beforeAll, expect, it } from "vitest";
import { normalizeConfig } from "./config";
import { DavFixture } from "./dav-fixture";
import { openPlainStore } from "./plain-store";
import { PlainStore } from "./plain-remote";
import { emptyPlainBase, type PlainBase } from "./plain-state";
import { syncPlain } from "./plain-sync";
import { MemoryLocal, bytes } from "./test-fixtures";
import { RemoteStore, testConnection } from "./transport";
import { PLAIN_DIR } from "./model";

// Requests per sync on Nutstore (dav-fixture.ts answers as a real account
// did): what its quota of 600 per half hour is spent on. 32 notes in 7
// folders (the top one included), names with spaces and in Chinese.
const dav = new DavFixture();
beforeAll(() => dav.start());
afterAll(() => dav.stop());

function vault(): Record<string, string> {
  const files: Record<string, string> = {
    "README.md": "# Notes\n",
    "会议 记录.md": "# 会议\n",
    "Project Notes/plan with spaces.md": "plan\n",
    "Project Notes/todo.md": "- [ ] one\n",
    "a/b/c/deep.md": "deep\n",
  };
  for (let i = 0; Object.keys(files).length < 32; i++)
    files[`${["日记", "Project Notes", "notes", "a/b"][i % 4]}/n-${i}.md`] =
      `# Note ${i}\n${"text ".repeat(20 + i)}`;
  return files;
}
const FOLDERS = 7;
const store = (prefix: string, layout: "plain" | "chunks") =>
  new RemoteStore(
    normalizeConfig({ provider: "nutstore", prefix, layout }),
    { account: dav.account, secret: dav.password },
    dav.fetch,
    dav.sleep,
    { clock: () => dav.now },
  );
async function count(run: () => Promise<unknown>) {
  const start = dav.log.length;
  await run();
  dav.now += 3_600_000;
  return dav.log.length - start;
}

it("costs about one request per file and one per folder, plain files", async () => {
  dav.folders.add("/dav/我的坚果云/");
  const a = new MemoryLocal(vault()),
    b = new MemoryLocal();
  const baseA = { v: emptyPlainBase() as PlainBase },
    baseB = { v: emptyPlainBase() as PlainBase };
  const sync = (local: MemoryLocal, base: { v: PlainBase }) =>
    syncPlain({
      local,
      remote: new PlainStore(store("我的坚果云/plain", "plain")),
      base: base.v,
      saveBase: async (next) => {
        base.v = next;
      },
      parallel: 2,
    });
  // The app tests a connection once a session, before its first sync.
  await testConnection(
    new PlainStore(store("我的坚果云/plain", "plain")),
    `${PLAIN_DIR}/probes`,
  );
  // 0.11-0.12 before: 92, 7, 23, 51, 20.
  // A PUT each, a MKCOL for each new folder, a listing of each folder for
  // the tags the PUTs didn't name; the lock, the record.
  expect(await count(() => sync(a, baseA))).toBeLessThanOrEqual(
    32 + 2 * (FOLDERS - 1) + 10,
  );
  expect(await count(() => sync(a, baseA))).toBe(FOLDERS);
  a.files.set("Project Notes/todo.md", bytes("- [x] one"));
  // One listing (under the lock), the PUT, its folder's tag, the lock.
  expect(await count(() => sync(a, baseA))).toBeLessThanOrEqual(FOLDERS + 9);
  expect(await count(() => sync(b, baseB))).toBeLessThanOrEqual(
    32 + FOLDERS + 6,
  );
  a.files.set("notes/new.md", bytes("new"));
  await sync(a, baseA);
  // Nothing changed here: the listing before the lock stands.
  expect(await count(() => sync(b, baseB))).toBeLessThanOrEqual(FOLDERS + 7);
  expect(dav.blocked).toBe(0);
});

it("makes each block folder once, and checks the lock once a moment, Textus format", async () => {
  const local = new MemoryLocal(vault());
  const opened = await openPlainStore(store("我的坚果云/textus", "chunks"));
  // 0.11-0.12 before: 119 and 17. A new block folder (256 at most, ever)
  // costs its MKCOL, not a refused PUT before it.
  expect(
    await count(() => local.sync(opened, undefined, { parallel: 2 })),
  ).toBeLessThanOrEqual(32 * 2 + 16);
  local.files.set("Project Notes/todo.md", bytes("- [x] one"));
  expect(
    await count(() => local.sync(opened, undefined, { parallel: 2 })),
  ).toBeLessThanOrEqual(13);
});

it("makes a new remote folder and the folders above it once, top down", async () => {
  dav.folders.add("/dav/我的坚果云/");
  const start = dav.log.length;
  // The app's first look at a connection: its folder, and the one above
  // it, aren't there yet.
  await testConnection(
    new PlainStore(store("我的坚果云/新的/笔记", "plain")),
    `${PLAIN_DIR}/probes`,
  );
  const made = dav.log.slice(start);
  const mkcols = made.filter((r) => r.method === "MKCOL");
  // Each of the four folders made by one MKCOL; a refused one for the
  // remote folder, whose parent was missing. Before: 8 MKCOLs, 3 more
  // PROPFINDs.
  expect(mkcols.length).toBeLessThanOrEqual(5);
  expect(
    made.filter((r) => r.method === "PROPFIND").length,
  ).toBeLessThanOrEqual(2);
});
