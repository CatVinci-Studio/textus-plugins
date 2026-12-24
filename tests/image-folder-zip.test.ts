import { beforeAll, describe, expect, it } from "vitest";
import JSZip from "jszip";
import { folder, loadPlugin } from "./plugin-host";

/** Images Follow Document's zip export (plugins/catvinci.image-folder). */
type Link = { target: string; wiki: boolean };
let pack: { pictures: (text: string) => Link[] };

beforeAll(async () => {
  await import(/* @vite-ignore */ "../plugins/catvinci.image-folder/folder.js");
  await import(/* @vite-ignore */ "../plugins/catvinci.image-folder/pack.js");
  pack = (globalThis as unknown as { imagePack: typeof pack }).imagePack;
});

/** The zip of `markdown` at `path` in a folder of `files`: its entries as
 *  text, and what the user is told. */
async function zip(
  files: Record<string, string>,
  markdown: string,
  path: string | null = "/root/Notes/Note.md",
  resolve: (link: string) => string | null = () => null,
) {
  const before = { ...files };
  const f = folder(files);
  const said: string[] = [];
  let format: {
    extension: string;
    export: (d: object) => Promise<Uint8Array>;
  } | null = null;
  const none = () => ({ dispose() {} });
  // Windows documents: C:\\root, every path asked for in its own form.
  const windows = !!path?.includes("\\");
  const at = (p: string) => {
    expect(p.includes(windows ? "/" : "\\")).toBe(false);
    return windows ? p.replace(/^C:/, "").replace(/\\/g, "/") : p;
  };
  loadPlugin("catvinci.image-folder", {
    files: {
      ...f,
      root: async () => (windows ? "C:\\root" : "/root"),
      stat: async (p: string) => f.stat(at(p)),
      read: async (p: string) => new TextEncoder().encode(await f.readText(at(p))),
      onDidCreate: none,
      onDidRename: none,
    },
    editor: { onDidChange: none, onDidChangeActive: none },
    metadata: { resolveLink: async (link: string) => resolve(link) },
    ui: { message: async (text: string) => void said.push(text) },
    export: {
      registerFormat: (_id: string, given: typeof format) => ((format = given), none()),
    },
  });
  expect(format!.extension).toBe("zip");
  const out = await JSZip.loadAsync(await format!.export({ markdown, html: "", path }));
  const entries: Record<string, string> = {};
  for (const entry of Object.values(out.files))
    if (!entry.dir) entries[entry.name] = await entry.async("string");
  expect(files).toEqual(before);
  return { entries, said };
}

describe("the pictures of a document", () => {
  const targets = (text: string) => pack.pictures(text).map((p) => p.target);

  it("are found however a link writes them", () => {
    expect(
      targets(
        [
          '![a](a.png "t") ![b](<b c.png>) ![d](d%20e.png) ![p](p(1).png)',
          '<img width="3" src="e.jpg"> <IMG src=\'f.gif\'/>',
          "![[g.webp|300]] ![r][ref] [![i](i.png)](https://x.y)",
          "[ref]: h.svg",
        ].join("\n"),
      ),
    ).toEqual(["a.png", "b c.png", "d%20e.png", "p(1).png", "e.jpg", "f.gif", "g.webp", "i.png", "h.svg"]);
  });

  it("are not those on the web, in code or in comments, nor other files", () => {
    expect(
      targets(
        [
          "![w](https://x.y/a.png) ![d](data:image/png;base64,AA) ![s](//x.y/a.png)",
          "`![c](c.png)` ``![c](`c.png)`` <!-- ![m](m.png) -->",
          "```md\n![f](f.png)\n```",
          "- ~~~\n  ![l](l.png)\n  ~~~",
          "[pdf](a.pdf) [^1]: a.png",
          "![yes](yes.png)",
          "````\n```\n![n](n.png)",
        ].join("\n"),
      ),
    ).toEqual(["yes.png"]);
  });

  it("are read quickly in a long document", () => {
    const text = "`".repeat(3) + " x\n" + "[a](".repeat(20000) + "(".repeat(20000) + "`a ".repeat(20000);
    const start = performance.now();
    pack.pictures(text);
    pack.pictures("a `b ".repeat(20000));
    pack.pictures("](" + "(a".repeat(20000));
    pack.pictures("<img ".repeat(20000));
    expect(performance.now() - start).toBeLessThan(2000);
  });
});

describe("the zip", () => {
  it("keeps pictures beside the document in place, the text byte for byte", async () => {
    const md = "# T\r\n![](Note.assets/a%20b.png) ![](./img/c.png)\r\n";
    const { entries, said } = await zip(
      { "Notes/Note.md": "old", "Notes/Note.assets/a b.png": "AB", "Notes/img/c.png": "C" },
      md,
    );
    expect(entries).toEqual({ "Note.md": md, "Note.assets/a b.png": "AB", "img/c.png": "C" });
    expect(said).toEqual([]);
  });

  it("brings pictures from elsewhere into Note.assets, no name taken twice", async () => {
    const { entries } = await zip(
      {
        "Notes/Note.md": "",
        "Notes/Note.assets/p.png": "1",
        "pics/p.png": "2",
        "other/P.png": "3",
        "top.png": "4",
      },
      '![](Note.assets/p.png) ![x](../pics/p.png "t") ![](../pics/p.png)\n<img src="../other/P.png"> ![](/top.png) ![](/root/pics/p.png)',
    );
    expect(entries).toEqual({
      "Note.md":
        '![](Note.assets/p.png) ![x](Note.assets/p-1.png "t") ![](Note.assets/p-1.png)\n<img src="Note.assets/P-2.png"> ![](Note.assets/top.png) ![](Note.assets/p-1.png)',
      "Note.assets/p.png": "1",
      "Note.assets/p-1.png": "2",
      "Note.assets/P-2.png": "3",
      "Note.assets/top.png": "4",
    });
  });

  it("makes Obsidian's embeds links any app reads, sizes kept", async () => {
    const { entries } = await zip(
      { "Notes/Note.md": "", "Files/Pasted (1) #2.png": "P" },
      "![[Pasted (1) #2.png]] ![[shot.png|300]] ![[shot.png|A cat]]",
      "/root/Notes/Note.md",
      (link) => (link.includes("shot") ? "/root/Files/Pasted (1) #2.png" : null),
    );
    // "#2.png" is a part of the note for Obsidian: not a picture's name.
    expect(entries["Note.md"]).toBe(
      "![[Pasted (1) #2.png]] ![|300](Note.assets/Pasted%20%281%29%20%232.png) ![A cat](Note.assets/Pasted%20%281%29%20%232.png)",
    );
    expect(entries["Note.assets/Pasted (1) #2.png"]).toBe("P");
  });

  it("finds an embed by its name anywhere in the folder, the shortest path first", async () => {
    const { entries } = await zip(
      { "Notes/Note.md": "", "a/b/c/x.png": "far", "a/x.png": "near", "a/not-x.png": "other" },
      "![[x.png]] ![[c/x.png]]",
    );
    expect(entries).toEqual({
      "Note.md": "![](Note.assets/x.png) ![](Note.assets/x-1.png)",
      "Note.assets/x.png": "near",
      "Note.assets/x-1.png": "far",
    });
  });

  it("leaves a link whose picture isn't found, and says which", async () => {
    const { entries, said } = await zip({ "Notes/Note.md": "" }, "![](gone.png) ![](https://x.y/a.png)");
    expect(entries).toEqual({ "Note.md": "![](gone.png) ![](https://x.y/a.png)" });
    expect(said).toEqual(["missing 1 gone.png"]);
  });

  it("asks for an unsaved document to be saved, unless it has no pictures", async () => {
    await expect(zip({}, "![](a.png)", null)).rejects.toThrow("saveFirst");
    expect((await zip({}, "Words", null)).entries).toEqual({ "untitled.md": "Words" });
  });

  it("reads Windows paths", async () => {
    const { entries } = await zip(
      { "Notes/Note.md": "", "Notes/Note.assets/a.png": "A", "pics/b.png": "B" },
      "![](Note.assets/a.png) ![](..\\pics\\b.png) ![](<C:\\root\\pics\\b.png>)",
      "C:\\root\\Notes\\Note.md",
    );
    expect(entries).toEqual({
      "Note.md": "![](Note.assets/a.png) ![](Note.assets/b.png) ![](Note.assets/b.png)",
      "Note.assets/a.png": "A",
      "Note.assets/b.png": "B",
    });
  });
});
