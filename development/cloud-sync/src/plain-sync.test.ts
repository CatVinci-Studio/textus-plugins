import { describe, expect, it } from "vitest";
import { hash } from "./content";
import { emptyPlainBase, parsePlainState, type PlainBase } from "./plain-state";
import { syncPlain, type PlainOptions } from "./plain-sync";
import { MemoryLocal, MemoryPlain, bytes, text } from "./test-fixtures";
import { HEAD, PLAIN_LOCK, PLAIN_STATE } from "./model";

/** A device: its files and its record of the plain folder. */
class Device extends MemoryLocal {
  plainBase: PlainBase = emptyPlainBase();
  run(remote: MemoryPlain, extra: Partial<PlainOptions> = {}) {
    return syncPlain({
      local: this,
      remote,
      base: this.plainBase,
      saveBase: async (b) => {
        this.plainBase = b;
      },
      ...extra,
    });
  }
}

const read = (remote: MemoryPlain, path: string) =>
  text(remote.values.get(path));

describe("a plain folder", () => {
  it("holds the files as they are, and brings them to another device", async () => {
    const remote = new MemoryPlain();
    const a = new Device({ "Notes/a.md": "one", "b.md": "two" });
    expect(await a.run(remote)).toMatchObject({ uploaded: 2 });
    expect(read(remote, "Notes/a.md")).toBe("one");
    expect(read(remote, "b.md")).toBe("two");
    expect(remote.values.has(PLAIN_LOCK)).toBe(false);
    const state = parsePlainState(remote.values.get(PLAIN_STATE)!)!;
    expect(Object.keys(state.files).sort()).toEqual(["Notes/a.md", "b.md"]);

    const b = new Device();
    expect(await b.run(remote)).toMatchObject({ downloaded: 2 });
    expect(text(b.files.get("Notes/a.md"))).toBe("one");
  });

  it("asks nothing more of an unchanged folder than a listing", async () => {
    const remote = new MemoryPlain();
    const a = new Device({ "a.md": "one" });
    await a.run(remote);
    remote.calls = [];
    expect(await a.run(remote)).toMatchObject({ unchanged: 1, uploaded: 0 });
    // A listing, without even the lock: no file read or written.
    expect(remote.calls).toEqual(["LIST"]);
  });

  it("knows a joining device's identical files by the folder's record, unread", async () => {
    const remote = new MemoryPlain();
    await new Device({ "a.md": "same", "b.md": "same too" }).run(remote);
    const phone = new Device({ "a.md": "same", "b.md": "same too" });
    remote.calls = [];
    expect(await phone.run(remote)).toMatchObject({ unchanged: 2 });
    expect(remote.calls.filter((c) => c.startsWith("GET"))).toEqual([]);
  });

  it("reads a file another app changed (a new tag) and takes it", async () => {
    const remote = new MemoryPlain();
    const a = new Device({ "a.md": "one" });
    await a.run(remote);
    remote.edit("a.md", "from the web app");
    expect(await a.run(remote)).toMatchObject({ downloaded: 1 });
    expect(text(a.files.get("a.md"))).toBe("from the web app");
    // A new tag over the same content: read once, nothing moved.
    remote.edit("a.md", "from the web app");
    expect(await a.run(remote)).toMatchObject({ unchanged: 1, downloaded: 0 });
  });

  it("keeps both on a conflict: the cloud's beside, here and there", async () => {
    const remote = new MemoryPlain();
    const a = new Device({ "a.md": "base" });
    await a.run(remote);
    remote.edit("a.md", "theirs");
    a.files.set("a.md", bytes("mine"));
    const result = await a.run(remote);
    expect(result.conflicts).toHaveLength(1);
    const copy = result.conflicts[0];
    expect(copy).toMatch(/^Sync conflicts\/a \([0-9a-f]{8}\)\.md$/);
    expect(text(a.files.get(copy))).toBe("theirs");
    expect(read(remote, copy)).toBe("theirs");
    expect(read(remote, "a.md")).toBe("mine");
    // Settled: the next sync moves nothing.
    expect(await a.run(remote)).toMatchObject({ uploaded: 0, downloaded: 0 });
  });

  it("deletes both ways: from the cloud, and to the Trash here", async () => {
    const remote = new MemoryPlain();
    const a = new Device({ "x/a.md": "one", "b.md": "two" });
    const b = new Device();
    await a.run(remote);
    await b.run(remote);
    a.files.delete("x/a.md");
    expect(await a.run(remote)).toMatchObject({ removed: 1 });
    expect(remote.values.has("x/a.md")).toBe(false);
    // The folder it emptied goes too.
    expect(remote.folders).toEqual(["x"]);
    expect(await b.run(remote)).toMatchObject({ removed: 1 });
    expect(b.trashed.map(([p]) => p)).toEqual(["x/a.md"]);
  });

  it("an edit wins over a deletion", async () => {
    const remote = new MemoryPlain();
    const a = new Device({ "a.md": "one" });
    await a.run(remote);
    remote.remove("a.md");
    a.files.set("a.md", bytes("edited"));
    expect(await a.run(remote)).toMatchObject({ uploaded: 1, removed: 0 });
    expect(read(remote, "a.md")).toBe("edited");
  });

  it("moves a file renamed here in the cloud, not sends it again", async () => {
    const remote = new MemoryPlain();
    const a = new Device({ "old/a.md": "content" });
    await a.run(remote);
    a.files.set("new/b.md", a.files.get("old/a.md")!);
    a.files.delete("old/a.md");
    remote.calls = [];
    expect(await a.run(remote)).toMatchObject({ moved: 1, uploaded: 0 });
    expect(remote.calls).toContain("MOVE old/a.md new/b.md");
    expect(read(remote, "new/b.md")).toBe("content");
    expect(await a.run(remote)).toMatchObject({ uploaded: 0, removed: 0 });
  });

  it("keeps a first sync from wiping either side: same names, different content", async () => {
    const remote = new MemoryPlain();
    remote.edit("a.md", "cloud");
    const a = new Device({ "a.md": "here" });
    const result = await a.run(remote);
    expect(result.conflicts).toHaveLength(1);
    expect(text(a.files.get("a.md"))).toBe("here");
    expect(text(a.files.get(result.conflicts[0]))).toBe("cloud");
  });

  it("stops before deleting many files from the cloud", async () => {
    const remote = new MemoryPlain();
    const files: Record<string, string> = {};
    for (let i = 0; i < 20; i++) files[`n${i}.md`] = String(i);
    const a = new Device(files);
    await a.run(remote);
    for (let i = 0; i < 15; i++) a.files.delete(`n${i}.md`);
    await expect(a.run(remote)).rejects.toMatchObject({
      code: "manyDeletions",
      args: [15],
    });
    expect(remote.values.has("n0.md")).toBe(true);
    expect(await a.run(remote, { allowDeletions: 15 })).toMatchObject({
      removed: 15,
    });
  });

  it("refuses a cloud folder in Textus's format, and one gone after syncing", async () => {
    const chunked = new MemoryPlain();
    chunked.edit(HEAD, "{}");
    await expect(
      new Device({ "a.md": "x" }).run(chunked),
    ).rejects.toMatchObject({
      code: "remoteHoldsChunks",
    });
    const remote = new MemoryPlain();
    const a = new Device({ "a.md": "x" });
    await a.run(remote);
    remote.values.clear();
    await expect(a.run(remote)).rejects.toMatchObject({
      code: "remoteMissing",
    });
  });

  it("leaves what this device leaves out alone on both sides", async () => {
    const remote = new MemoryPlain();
    const a = new Device({ "a.md": "one", "Drafts/d.md": "draft" });
    await a.run(remote);
    a.leaves = (p) => p.startsWith("Drafts/");
    a.files.delete("Drafts/d.md");
    remote.edit("Drafts/d.md", "changed elsewhere");
    await a.run(remote);
    expect(read(remote, "Drafts/d.md")).toBe("changed elsewhere");
    // Included again, the missing file is fetched, never taken as deleted.
    a.leaves = () => false;
    expect(await a.run(remote)).toMatchObject({ downloaded: 1, removed: 0 });
  });

  it("replaces an attachment changed elsewhere through the Trash", async () => {
    const remote = new MemoryPlain();
    const a = new Device({ "p.png": "v1" });
    a.binary.add("p.png");
    await a.run(remote);
    remote.edit("p.png", "v2");
    expect(await a.run(remote)).toMatchObject({ downloaded: 1 });
    expect(text(a.files.get("p.png"))).toBe("v2");
    expect(a.trashed.map(([p]) => p)).toEqual(["p.png"]);
  });

  it("records each file by its hash and the cloud's tag", async () => {
    const remote = new MemoryPlain();
    const a = new Device({ "a.md": "one" });
    await a.run(remote);
    expect(a.plainBase.files["a.md"]).toEqual({
      hash: await hash(bytes("one")),
      tag: remote.tags.get("a.md"),
    });
  });
});
