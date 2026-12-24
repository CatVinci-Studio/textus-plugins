// Image Folder: a picture pasted or dropped into a document moves into
// "<document>.assets/" beside it, and the link with it; renaming the
// document in its folder renames that folder and its links. Textus saves
// the picture first (Settings › Images), so this follows its file events.
// Where Typora front matter or an Obsidian, Logseq or Dendron setting says where pictures go, they stay.
// File › Export also saves the document and its pictures as one zip.
/* global imageFolder, imagePack, folderPaths, freeName, JSZip */
// jszip, run before this file, takes the host's module.exports for itself,
// as a CommonJS module does: given back here.
const Zip = typeof module !== "undefined" && module.exports !== exports ? module.exports : JSZip;
if (typeof module !== "undefined") module.exports = exports;

const t = (key, ...args) => textus.l10n.t(key, ...args);
const WAIT_MS = 3000;

const { slash, native } = folderPaths;

/** Pictures waiting for the editor to write their link: all answered from
 *  one read of the document on each change, not one poll per picture. */
const waiting = new Set();
let checking = false;
let again = false;

async function check() {
  if (checking) return void (again = true);
  checking = true;
  try {
    do {
      again = false;
      if (!waiting.size) return;
      const doc = slash(await textus.editor.getPath());
      const blocks = (await textus.editor.getBlocks()) || [];
      for (const wait of [...waiting]) {
        // Another document came to the front: no link to wait for.
        if (wait.doc !== doc) wait.done(null);
        else {
          const block = blocks.find((b) => imageFolder.relink(b.markdown, wait.forms, "\0") !== b.markdown);
          if (block) wait.done(block);
        }
      }
    } while (again);
  } finally {
    checking = false;
  }
}

/** The block of the document in front linking to one of `forms`, once the
 *  editor has written the link; null when it doesn't within a few seconds
 *  or another document comes to the front. */
function blockLinking(doc, forms) {
  return new Promise((resolve) => {
    const wait = {
      doc,
      forms,
      done: (block) => {
        if (!waiting.delete(wait)) return;
        clearTimeout(timer);
        resolve(block);
      },
    };
    const timer = setTimeout(() => wait.done(null), WAIT_MS);
    waiting.add(wait);
    void check().catch(() => {});
  });
}

/** A path in `dir` for `name` no file has: "a.png", "a-1.png"… */
async function freePath(dir, name, like) {
  const dot = name.lastIndexOf(".");
  const taken = (candidate) => textus.files.stat(native(dir + "/" + candidate, like));
  return dir + "/" + (await freeName(name.slice(0, dot), taken, { ext: name.slice(dot), sep: "-", first: 1 }));
}

/** Whether the document's attachment rule (its front matter first, then
 *  its folder's) comes from an app that places pictures itself. */
async function appPlaces(doc) {
  let rule;
  try {
    rule = (await textus.files.conventions(doc)).attachments;
  } catch {
    return false;
  }
  if (!rule || rule.app !== "obsidian") return imageFolder.appPlaces(rule, null);
  // Its settings through Textus: plugins don't read .obsidian themselves.
  const app = await textus.files.appSettings("obsidian", "app.json", doc).catch(() => null);
  return app ? imageFolder.appPlaces(rule, app) : false;
}

const moving = new Set();

async function onCreate(event) {
  const like = event.path;
  const picture = slash(event.path);
  const doc = slash(await textus.editor.getPath());
  if (!imageFolder.shouldMove(doc, picture) || moving.has(picture)) return;
  if (await appPlaces(native(doc, like))) return;
  moving.add(picture);
  try {
    const forms = imageFolder.srcForms(doc, picture);
    const block = await blockLinking(doc, forms);
    if (!block) return;
    const assets = imageFolder.assetsOf(doc);
    await textus.files.createFolder(native(assets, like)).catch(() => {});
    const target = await freePath(assets, imageFolder.baseOf(picture), like);
    await textus.files.rename(native(picture, like), native(target, like));
    const src = imageFolder.baseOf(assets) + "/" + imageFolder.baseOf(target);
    try {
      await textus.editor.edit([{ action: "replace", block: block.id, text: imageFolder.relink(block.markdown, forms, src) }]);
    } catch (err) {
      // The link stayed as it was: so does the picture.
      await textus.files.rename(native(target, like), native(picture, like));
      throw err;
    }
  } finally {
    moving.delete(picture);
  }
}

/** A document renamed in its folder takes its picture folder along -
 *  unless another document links into that folder too. */
async function onRename(event) {
  const from = slash(event.from);
  const to = slash(event.to);
  if (!/\.md$/i.test(from) || !/\.md$/i.test(to) || imageFolder.dirOf(from) !== imageFolder.dirOf(to)) return;
  const oldAssets = imageFolder.assetsOf(from);
  const newAssets = imageFolder.assetsOf(to);
  const like = event.to;
  if (!(await textus.files.stat(native(oldAssets, like))) || (await textus.files.stat(native(newAssets, like)))) return;
  const oldName = imageFolder.baseOf(oldAssets);
  const found = await textus.metadata.search(oldName + "/", { limit: 100 }).catch(() => ({ hits: [] }));
  if (found.truncated || found.hits.some((h) => slash(h.path) !== to && slash(h.path) !== from)) return;
  await textus.files.rename(native(oldAssets, like), native(newAssets, like));
  await textus.files.process(event.to, (text) => imageFolder.rebase(text, oldName, imageFolder.baseOf(newAssets)));
}

/** The file `link` in the document at `doc` shows, "/"-separated: beside
 *  the document, from the folder's top, or where Textus finds the link.
 *  Null for none, or one outside the open folder. */
async function pictureAt(link, doc, root) {
  const isFile = async (path) => {
    const stat = await textus.files.stat(native(path, doc)).catch(() => null);
    return !!stat && !stat.isDir;
  };
  const dir = imageFolder.dirOf(slash(doc));
  const top = root ? slash(root).replace(/\/+$/, "") : null;
  // Obsidian finds an embed by its name anywhere: asked first.
  const linked = async (text) => {
    const path = slash(await textus.metadata.resolveLink(text, doc).catch(() => null));
    return path && (await isFile(path)) ? path : null;
  };
  if (link.wiki) {
    const path = await linked("[[" + link.target + "]]");
    if (path) return path;
  }
  for (const s of imagePack.spellings(link.target)) {
    const full = /^(?:\/|[a-z]:)/i.test(s);
    const tries = full ? [s] : [imagePack.join(dir, s)];
    if (top) tries.push(imagePack.join(top, s));
    for (const path of tries) if (await isFile(path)) return path;
  }
  if (!link.wiki) return linked(link.target);
  // Anywhere in the folder, the shortest path first, as Obsidian does. What
  // a glob reads as its own in a name is asked for as any one character.
  const name = imageFolder.baseOf(link.target).replace(/[[\]{}*?!]/g, "?");
  const named = (await textus.files.find("**/" + name).catch(() => []))
    .filter((f) => ("/" + slash(f.rel)).endsWith("/" + link.target))
    .sort((a, b) => a.rel.length - b.rel.length);
  return named.length ? slash(named[0].path) : null;
}

/** The document and the pictures it shows as a zip that reads the same
 *  anywhere it is unpacked. The files in the folder are not touched. */
async function zipped({ markdown, path }) {
  const links = imagePack.pictures(markdown);
  if (!path && links.length) throw new Error(t("saveFirst"));
  const doc = slash(path) || "/" + t("untitled") + ".md";
  const root = await textus.files.root().catch(() => null);
  const key = (link) => (link.wiki ? "w" : "l") + link.target;
  const found = new Map();
  const bytes = new Map();
  const missing = [];
  for (const link of links) {
    const file = await pictureAt(link, path, root);
    // Read before its link changes: one that can't be read keeps its link.
    if (file && !bytes.has(file)) {
      const data = await textus.files.read(native(file, path)).catch(() => null);
      if (data) bytes.set(file, new Uint8Array(data));
    }
    if (file && bytes.has(file)) found.set(key(link), file);
    else missing.push(link.target);
  }
  const places = imagePack.places(doc, [...bytes.keys()]);
  const zip = new Zip();
  zip.file(imageFolder.baseOf(doc), imagePack.relinked(markdown, (link) => found.get(key(link)) || null, places));
  // Pictures are compressed already, but for these.
  for (const [file, data] of bytes)
    zip.file(places.get(file), data, { compression: /\.(svg|bmp|tiff?)$/i.test(file) ? "DEFLATE" : "STORE" });
  const out = await zip.generateAsync({ type: "uint8array", compression: "DEFLATE" });
  if (missing.length) {
    const names = missing.slice(0, 5).join(", ") + (missing.length > 5 ? "…" : "");
    void textus.ui.message(t("missing", missing.length, names), { tone: "warning" });
  }
  return out;
}

exports.activate = function (ctx) {
  ctx.subscriptions.push(
    textus.export.registerFormat("zip", { label: t("format"), extension: "zip", export: zipped }),
    textus.files.onDidCreate((e) => onCreate(e).catch(() => {})),
    textus.files.onDidRename((e) => onRename(e).catch(() => {})),
    textus.editor.onDidChange(() => void check().catch(() => {})),
    textus.editor.onDidChangeActive(() => void check().catch(() => {})),
  );
};
