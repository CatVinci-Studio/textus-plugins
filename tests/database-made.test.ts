import { expect, it, vi } from "vitest";
import { loadPlugin } from "./plugin-host";

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any

/** A base block over the notes of db/, its host the plugin's own: a row
 *  made in its view (made-host.js) stays among the rows it sends. */
async function base(source: string) {
  let render: (block: Any, webview: Any) => Promise<void> = async () => {};
  const docs: Any[] = [
    { rel: "db/a.md", title: "a", frontmatter: { status: "Doing", end_day: "2026-12-01" } },
    { rel: "db/b.md", title: "b", frontmatter: { status: "Doing", end_day: "2026-12-02" } },
  ];
  const renamed: ((c: Any) => void)[] = [];
  loadPlugin("catvinci.database", {
    plugin: { readText: async () => "<html></html>" },
    metadata: { all: async () => docs.slice() },
    files: {
      root: async () => "/root",
      stat: async () => null,
      createFolder: async () => {},
      create: async (path: string) => void docs.push({ rel: path.replace("/root/", ""), frontmatter: {} }),
      onDidRename: (fn: Any) => (renamed.push(fn), { dispose() {} }),
      frontmatter: {
        update: async (path: string, change: (fm: Any) => void) => change(docs.find((d) => "/root/" + d.rel === path).frontmatter),
      },
    },
    views: { registerCodeBlock: (_lang: string, p: Any) => ((render = p.render), { dispose() {} }) },
  });
  const posted: Any[] = [];
  let receive: (m: Any) => Promise<void> = async () => {};
  const block = { path: "/root/Note.md", block: 0, source, setSource: async (text: string) => void (block.source = text), onDidChange: () => {} };
  await render(block, {
    html: "",
    postMessage: (m: Any) => posted.push(m),
    onDidDispose: () => {},
    onDidReceiveMessage: (f: Any) => (receive = f),
  });
  const last = () => posted.filter((m) => m.type === "data").at(-1).data;
  await receive({ type: "ready", index: 0 });
  await vi.waitFor(() => expect(last().rows).toHaveLength(2));
  return {
    send: receive,
    /** The rows sent once the page asks for them again. */
    async rows() {
      await receive({ type: "setMany", cells: [] });
      const data = last();
      return { rels: data.rows.map((r: Any) => r.rel).sort(), made: data.made.map((m: Any) => m.rel), data };
    },
    rename(from: string, to: string) {
      docs.find((d) => d.rel === from).rel = to;
      renamed.forEach((fn) => fn({ from: "/root/" + from, to: "/root/" + to }));
    },
  };
}
const BASE = (extra = "") => `filters:\n  and:\n    - file.inFolder("db")\nviews:\n  - type: table\n${extra}  - type: board\n`;
const FILTERED = BASE('    filters:\n      and:\n        - status == "Doing"\n');
const add = { type: "add", folder: "db", props: {}, title: "New" };

it("a row made in a view is said to be, until the page opens again or every row is asked for", async () => {
  const b = await base(BASE());
  expect((await b.rows()).made).toEqual([]);
  await b.send(add);
  expect((await b.rows()).made).toEqual(["db/New.md"]);
  await b.send({ type: "showAll" });
  expect((await b.rows()).made).toEqual([]);
  await b.send({ ...add, title: "Two" });
  expect((await b.rows()).made).toEqual(["db/Two.md"]);
  await b.send({ type: "ready", index: 0 });
  expect((await b.rows()).made).toEqual([]);
});

it("a row the view's filter leaves out is sent as long as it was just made there, its value set or not", async () => {
  const b = await base(FILTERED);
  await b.send(add);
  expect((await b.rows()).rels).toEqual(["db/New.md", "db/a.md", "db/b.md"]);
  await b.send({ type: "set", rel: "db/New.md", key: "end_day", value: "2026-12-09" });
  const { data } = await b.rows();
  expect(data.rows.filter((r: Any) => r.rel === "db/New.md")).toHaveLength(1);
  expect(data.rows.find((r: Any) => r.rel === "db/New.md").props.end_day).toBe("2026-12-09");
  // Through the filter now: still once.
  await b.send({ type: "set", rel: "db/New.md", key: "status", value: "Doing" });
  expect((await b.rows()).rels).toEqual(["db/New.md", "db/a.md", "db/b.md"]);
});

it("a row the base's own filter leaves out is sent too", async () => {
  const b = await base('filters:\n  and:\n    - status == "Doing"\nviews:\n  - type: table\n');
  await b.send(add);
  expect((await b.rows()).rels).toContain("db/New.md");
});

it("a new sort, filter or view lets it go; a column's width doesn't", async () => {
  const b = await base(FILTERED);
  await b.send(add);
  await b.rows();
  await b.send({ type: "spec", spec: { width: { key: "status", px: 300 } } });
  expect((await b.rows()).made).toEqual(["db/New.md"]);
  await b.send({ type: "spec", spec: { sort: [{ key: "end_day", desc: true }] } });
  const sorted = await b.rows();
  expect([sorted.made, sorted.rels]).toEqual([[], ["db/a.md", "db/b.md"]]);
  await b.send({ ...add, title: "Two" });
  await b.rows();
  await b.send({ type: "select", index: 1 });
  expect((await b.rows()).made).toEqual([]);
});

it("renamed, it is still the row just made", async () => {
  const b = await base(FILTERED);
  await b.send(add);
  await b.rows();
  b.rename("db/New.md", "db/Named.md");
  expect(await b.rows()).toMatchObject({ made: ["db/Named.md"], rels: ["db/Named.md", "db/a.md", "db/b.md"] });
});

it("a view's limit is set and taken away by its place, and said with each view", async () => {
  const b = await base(BASE());
  await b.send({ type: "spec", spec: { limit: 25 }, index: 1 });
  expect((await b.rows()).data.views.map((v: Any) => v.limit)).toEqual([null, 25]);
  await b.send({ type: "spec", spec: { limit: null }, index: 1 });
  expect((await b.rows()).data.views.map((v: Any) => v.limit)).toEqual([null, null]);
});
