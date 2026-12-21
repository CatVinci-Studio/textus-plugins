import { expect, it, vi } from "vitest";
import { loadPlugin, memoryStorage } from "./plugin-host";

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any

/** A base block's view, kept per block on this device
 *  (plugins/catvinci.database/host.js), never in the note. */
it("remembers each block's view on this device", async () => {
  let render: (block: Any, webview: Any) => Promise<void> = async () => {};
  const storage = memoryStorage();
  loadPlugin(
    "catvinci.database",
    {
      plugin: { readText: async () => "<html></html>" },
      views: {
        registerCodeBlock: (_lang: string, p: Any) => ((render = p.render), { dispose() {} }),
      },
    },
    storage,
  );
  const open = async (block: number) => {
    const posted: Any[] = [];
    let receive: (m: Any) => Promise<void> = async () => {};
    const source = "views:\n  - type: table\n  - type: board\n";
    await render(
      { path: "/root/Note.md", block, source, setSource: async () => {}, onDidChange: () => {} },
      {
        html: "",
        postMessage: (m: Any) => posted.push(m),
        onDidDispose: () => {},
        onDidReceiveMessage: (f: Any) => (receive = f),
      },
    );
    return { posted, send: (m: Any) => receive(m) };
  };
  const first = await open(0);
  await first.send({ type: "select", index: 1 });
  const again = await open(0);
  await again.send({ type: "ready", index: 0 });
  await vi.waitFor(() =>
    expect(again.posted).toContainEqual({ type: "selected", index: 1 }),
  );
  const other = await open(1);
  await other.send({ type: "ready", index: 0 });
  expect(other.posted).toContainEqual({ type: "selected", index: 0 });
});

it("draws the edited cell again even when the saved value reads the same", async () => {
  let render: (block: Any, webview: Any) => Promise<void> = async () => {};
  const updated: string[] = [];
  loadPlugin("catvinci.database", {
    plugin: { readText: async () => "<html></html>" },
    files: {
      root: async () => "/root",
      frontmatter: { update: async (path: string) => void updated.push(path) },
    },
    views: {
      registerCodeBlock: (_lang: string, p: Any) => ((render = p.render), { dispose() {} }),
    },
  });
  const posted: Any[] = [];
  let receive: (m: Any) => Promise<void> = async () => {};
  await render(
    {
      path: "/root/Note.md",
      block: 0,
      source: "views:\n  - type: table\n",
      setSource: async () => {},
      onDidChange: () => {},
    },
    {
      html: "",
      postMessage: (m: Any) => posted.push(m),
      onDidDispose: () => {},
      onDidReceiveMessage: (f: Any) => (receive = f),
    },
  );
  await receive({ type: "ready", index: 0 });
  const data = () => posted.filter((m) => m.type === "data").length;
  await vi.waitFor(() => expect(data()).toBe(1));
  await receive({ type: "set", rel: "a.md", key: "n", value: "05" });
  expect(updated).toHaveLength(1);
  await vi.waitFor(() => expect(data()).toBe(2));
});

it("shows the rows it last drew at once, while a slow drive's notes are read again", async () => {
  let render: (block: Any, webview: Any) => Promise<void> = async () => {};
  const note = { rel: "db/a.md", path: "/root/db/a.md", title: "a", frontmatter: { n: 1 } };
  // The folder's notes: at once the first time, never the second (a
  // network drive still reading them).
  let slow = false;
  const all = () => (slow ? new Promise(() => {}) : Promise.resolve([note]));
  loadPlugin("catvinci.database", {
    plugin: { readText: async () => "<html></html>" },
    files: { root: async () => "/root" },
    metadata: { all },
    views: {
      registerCodeBlock: (_lang: string, p: Any) => ((render = p.render), { dispose() {} }),
    },
  });
  const open = async (source: string) => {
    const posted: Any[] = [];
    let receive: (m: Any) => Promise<void> = async () => {};
    await render(
      { path: "/root/Note.md", block: 0, source, setSource: async () => {}, onDidChange: () => {} },
      {
        html: "",
        postMessage: (m: Any) => posted.push(m),
        onDidDispose: () => {},
        onDidReceiveMessage: (f: Any) => (receive = f),
      },
    );
    void receive({ type: "ready", index: 0 });
    return posted;
  };
  const source = 'filters:\n  and:\n    - file.inFolder("db")\nviews:\n  - type: table\n';
  const first = await open(source);
  await vi.waitFor(() => expect(first.filter((m) => m.type === "data")).toHaveLength(1));
  const rows = first.find((m) => m.type === "data").data.rows;
  expect(rows.map((r: Any) => r.rel)).toEqual(["db/a.md"]);
  // Opened again: those rows before the notes are read.
  slow = true;
  const again = await open(source);
  await vi.waitFor(() => expect(again.filter((m) => m.type === "data")).toHaveLength(1));
  expect(again.find((m) => m.type === "data").data.rows).toEqual(rows);
  // Another base in its place: nothing kept is shown for it.
  const other = await open(source.replace('"db"', '"elsewhere"'));
  await new Promise((r) => setTimeout(r, 20));
  expect(other.filter((m) => m.type === "data")).toEqual([]);
});

it("writes a paste's or an undo's cells a note at a time, and sends the rows back once", async () => {
  let render: (block: Any, webview: Any) => Promise<void> = async () => {};
  const notes: Record<string, Any> = { "/root/a.md": { n: 1, s: "x" }, "/root/b.md": { n: 2 } };
  const writes: string[] = [];
  loadPlugin("catvinci.database", {
    plugin: { readText: async () => "<html></html>" },
    files: {
      root: async () => "/root",
      frontmatter: {
        update: async (path: string, change: (fm: Any) => void) => {
          writes.push(path);
          change(notes[path]);
        },
      },
    },
    views: {
      registerCodeBlock: (_lang: string, p: Any) => ((render = p.render), { dispose() {} }),
    },
  });
  const posted: Any[] = [];
  let receive: (m: Any) => Promise<void> = async () => {};
  await render(
    { path: "/root/Note.md", block: 0, source: "views:\n  - type: table\n", setSource: async () => {}, onDidChange: () => {} },
    { html: "", postMessage: (m: Any) => posted.push(m), onDidDispose: () => {}, onDidReceiveMessage: (f: Any) => (receive = f) },
  );
  await receive({ type: "ready", index: 0 });
  const data = () => posted.filter((m) => m.type === "data").length;
  await vi.waitFor(() => expect(data()).toBe(1));
  await receive({
    type: "setMany",
    cells: [
      { rel: "a.md", key: "n", value: 5 },
      { rel: "b.md", key: "n", value: 6 },
      { rel: "a.md", key: "s", value: null },
    ],
  });
  expect(writes).toEqual(["/root/a.md", "/root/b.md"]);
  expect(notes).toEqual({ "/root/a.md": { n: 5 }, "/root/b.md": { n: 6 } });
  await vi.waitFor(() => expect(data()).toBe(2));
  await new Promise((r) => setTimeout(r, 20));
  expect(data()).toBe(2);
});

it("0.12.0 asks for Textus 1.5.1-rc.2, so 1.5.1-rc.1 and 1.5.0 keep the version before", async () => {
  const { readFileSync } = await import("node:fs");
  const manifest = JSON.parse(readFileSync(new URL("../plugins/catvinci.database/textus-plugin.json", import.meta.url), "utf8"));
  // The range names a pre-release: the app compares it as one
  // (app/src-tauri/crates/plugins/src/catalog/fitting.rs runs_on).
  expect(manifest.engines.textus).toBe(">=1.5.1-rc.2");
});
