// Workspace's databases: Obsidian bases - ```base blocks in a note and
// .base files - drawn as a table, a board, a calendar, a gallery or a list
// of the notes their filters choose, front matter the columns. Edits in a
// view go to those notes' front matter, or to the base's own views; New
// makes a note. Also Textus AI's tools for databases.

/* global database, dataview, folderPaths, activatePages, linkStyle, pages, lastDrawn */
const t = (key, ...args) => textus.l10n.t(key, ...args);

let root = null;
/** The bases on screen, each sending itself again. */
const live = new Set();

const join = folderPaths.abs;
const relOf = (path) => folderPaths.rel(root, path);
const empty = (v) => v === null || v === undefined || v === "" || (Array.isArray(v) && !v.length);

/** Front matter values as the page can show them: dates as their day. */
function plain(value) {
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  if (Array.isArray(value)) return value.map(plain);
  return value;
}

// Obsidian's property types (its types.json), read when the folder is a
// vault. Textus keeps plugins out of .obsidian, so a type set here is kept in
// the base itself.
async function obsidianTypes() {
  const parsed = await textus.files.appSettings("obsidian", "types.json").catch(() => null);
  return parsed && parsed.types && typeof parsed.types === "object" ? parsed.types : {};
}

/** The views other plugins draw a database with (a timeline...), on a
 *  Textus that has them. */
function pluginViews() {
  const views = textus.views;
  return views && views.databaseViews ? views.databaseViews().catch(() => []) : Promise.resolve([]);
}

/** View `id` of another plugin drawn for `shown`: its HTML, or null when
 *  that plugin isn't on (or failed, said in `problem`). */
async function pluginView(id, data) {
  const views = await pluginViews();
  const view = views.find((v) => v.id === id);
  if (!view) return { id, html: null, missing: true };
  try {
    return { id, label: view.label, html: await textus.views.renderDatabaseView(id, data) };
  } catch (err) {
    return { id, label: view.label, html: null, problem: String((err && err.message) || err) };
  }
}

/** What a base's page draws: view `index` of `target`'s base. */
async function snapshot(target, index) {
  root = await textus.files.root();
  const parsed = database.parseBase(target.source());
  if (parsed.error) return { error: t("notBase"), detail: parsed.error };
  if (!root) return { missing: true };
  const base = parsed.base;
  const i = Math.min(Math.max(0, index | 0), base.views.length - 1);
  const spec = database.viewSpec(base, i);
  const self = relOf(target.path);
  const { rows: chosen, skipped } = database.rowsOf(base, await textus.metadata.all(), self);
  const rows = chosen.map((r) => ({
    rel: r.rel,
    name: r.name,
    file: r.file,
    props: Object.fromEntries(Object.entries(r.props).map(([k, v]) => [k, plain(v)])),
  }));
  const types = database.typesOf(rows, await obsidianTypes(), spec.kinds);
  const shown = database.viewRows(rows, spec, self, database.formulasOf(base));
  const keys = [...new Set([...Object.keys(types), ...(spec.columns || [])])].filter((k) => k !== "icon" && k !== "cover" && k !== "name");
  const options = {};
  for (const k of keys) if (types[k] === "select" || types[k] === "tags") options[k] = database.options(rows, k);
  const group = database.groupKey(spec, rows, types);
  const columns = database.columnsOf(spec, rows).filter((k) => k !== "name");
  const date = database.dateKey(spec, types);
  const plugin = spec.view.includes("#")
    ? await pluginView(spec.view, {
        rows: shown.map((r) => ({ path: r.rel, name: r.name, props: r.props })),
        columns,
        types,
        group: group || undefined,
        date: date || undefined,
      })
    : null;
  return {
    spec,
    index: i,
    views: spec.views,
    folder: database.folderOf(base, self),
    rows: shown.map((r) => ({ rel: r.rel, name: r.name, props: r.props })),
    columns,
    keys,
    types,
    options,
    group,
    groups: database.groups(shown, group, spec.groupOrder).map((g) => ({ value: g.value, rels: g.rows.map((r) => r.rel) })),
    date,
    // Other plugins' views, for the view menus; the one in front drawn.
    pluginViews: (await pluginViews()).map((v) => ({ id: v.id, label: v.label })),
    plugin,
    end: spec.end || Object.keys(types).find((k) => types[k] === "date" && /end|until|due/i.test(k)) || null,
    skipped: skipped.concat(spec.filters.filter((f) => f.raw !== undefined).map((f) => f.raw)),
  };
}

/** A new note in `folder`, its front matter `props`; its title typed in
 *  the view, or asked for. */
async function addRow(folder, props, typed) {
  const title = typed || (await textus.ui.input({ prompt: t("newTitle") }));
  if (!title || !title.trim()) return;
  const file = join(root, (folder ? folder + "/" : "") + pages.fileName(title) + ".md");
  if (await textus.files.stat(file)) return textus.ui.message(t("exists", title.trim()));
  if (folder) await textus.files.createFolder(join(root, folder)).catch(() => {});
  await textus.files.create(file, "# " + title.trim() + "\n");
  const set = Object.fromEntries(Object.entries(props || {}).filter(([, v]) => !empty(v)));
  if (Object.keys(set).length) await textus.files.frontmatter.update(file, (fm) => Object.assign(fm, set));
}

async function setProp(rel, key, value) {
  await textus.files.frontmatter.update(join(root, rel), (fm) => {
    if (empty(value)) delete fm[key];
    else fm[key] = value;
  });
}

/** Every note the base chooses, view filters aside. */
async function rowsOfBase(target) {
  const parsed = database.parseBase(target.source());
  if (parsed.error) return { base: null, rows: [] };
  return { base: parsed.base, rows: database.rowsOf(parsed.base, await textus.metadata.all(), relOf(target.path)).rows };
}

/** Property `from` called `to` in every row, in the same place, and in the base's views. */
async function renameProp(target, from, to) {
  if (to === undefined) to = (await textus.ui.input({ prompt: t("rename"), value: from })) || "";
  to = to.trim();
  if (!to || to === from) return;
  const { base, rows } = await rowsOfBase(target);
  if (!base) return;
  // A row holding both keeps its own `to`, never one value over the other.
  const both = rows.filter((r) => from in r.props && to in r.props).length;
  if (both && !(await textus.ui.confirm(t("renameBoth", from, to, both), { okLabel: t("rename") }))) return;
  // The base first: refused (changed elsewhere), no note is touched.
  if (!(await target.setSource(database.writeBase(database.renameKey(base, from, to))))) return;
  for (const row of rows)
    if (from in row.props && !(to in row.props))
      await textus.files.frontmatter.update(join(root, row.rel), (fm) =>
        Object.fromEntries(Object.entries(fm).map(([k, v]) => [k === from ? to : k, v])),
      );
}

async function deleteProp(target, key) {
  const { base, rows } = await rowsOfBase(target);
  if (!base) return;
  const using = rows.filter((r) => key in r.props);
  if (using.length && !(await textus.ui.confirm(t("deleteAsk", key, using.length), { okLabel: t("deleteProperty"), danger: true }))) return;
  // The base first, as in renameProp.
  if (!(await target.setSource(database.writeBase(database.dropKey(base, key))))) return;
  for (const row of using)
    await textus.files.frontmatter.update(join(root, row.rel), (fm) => {
      delete fm[key];
      return fm;
    });
}

/** The base changed by `change(base)`, written back; false when refused. */
async function changeBase(target, change) {
  const parsed = database.parseBase(target.source());
  if (parsed.error) return false;
  return target.setSource(database.writeBase(change(parsed.base)));
}

/**
 * Draws `target` - a ```base block, or a .base file - in `webview`.
 * `target`: { path, source(), setSource(text), onDidChange(fn) }.
 */
function draw(target, webview, context) {
  return context.plugin.readText("view.html").then((html) => {
    webview.html = target.tab ? html.replace("<body>", '<body class="in-tab">') : html;
    // The view in front: the page keeps it (each reader's own), and says.
    let index = 0;
    let sent = 0;
    // What the page last drew: a file event that changes none of it (a
    // save anywhere in the folder) draws nothing again.
    let last = null;
    const send = async (fresh) => {
      const mine = ++sent;
      const data = await snapshot(target, index).catch((err) => ({ error: String((err && err.message) || err) }));
      if (mine !== sent) return;
      const text = JSON.stringify(data);
      if (fresh !== true && text === last) return;
      const changed = text !== last;
      last = text;
      webview.postMessage({ type: "data", data });
      if (changed && !data.error && !data.missing) void drawn.write(index, data);
    };
    // Each reader's view, on this device only: not in the file.
    const store = context.storage.global;
    const drawn = lastDrawn(context, target);
    const remembered = () => store.get("view:" + target.key()).then((v) => v || {}, () => ({}));
    const remember = async (change) =>
      store.set("view:" + target.key(), Object.assign(await remembered(), change)).catch(() => {});
    const select = (i) => {
      index = i;
      void remember({ index });
      webview.postMessage({ type: "selected", index });
      return send();
    };
    live.add(send);
    webview.onDidDispose(() => live.delete(send));
    target.onDidChange(() => send());
    webview.onDidReceiveMessage(async (m) => {
      if (!m) return;
      // View `at` (the one in front unless a menu named another) set to `spec`.
      const set = (spec, at = index) => changeBase(target, (base) => database.setView(base, Math.min(at, base.views.length - 1), spec));
      switch (m.type) {
        case "ready": {
          const kept = await remembered();
          index = typeof kept.index === "number" ? kept.index : m.index | 0;
          webview.postMessage({ type: "selected", index });
          root = await textus.files.root();
          const shown = root && (await drawn.read(index));
          if (shown && !last) webview.postMessage({ type: "data", data: shown });
          return send(true);
        }
        case "select":
          index = m.index | 0;
          void remember({ index });
          return send();
        // A row opens in a tab, as a file does.
        case "open":
          return textus.layout.open(join(root, m.rel));
        // Sent again even when it reads the same ("05" saved as 5): the
        // page waits for it to redraw the cell it edited.
        case "set":
          try {
            await setProp(m.rel, m.key, m.value);
          } finally {
            await send(true);
          }
          return;
        case "add":
          return addRow(m.folder, m.props, m.title);
        case "view":
          return set({ view: m.view }, m.index ?? index);
        // The view in front moves only once the base is written.
        case "addView": {
          let next = index;
          // Another plugin's view is named as that plugin calls it.
          const other = String(m.view).includes("#") ? (await pluginViews()).find((v) => v.id === m.view) : null;
          const name = other ? other.label : database.viewName(m.view);
          const added = (base) => {
            next = base.views.length;
            return database.addView(base, m.view, name);
          };
          if (await changeBase(target, added)) select(next);
          return;
        }
        case "renameView": {
          const name = ((await textus.ui.input({ prompt: t("renameView"), value: m.name || "" })) || "").trim();
          return name && set({ name }, m.index ?? index);
        }
        // A row to the Trash, as the page tree deletes a page (asked first).
        case "deleteRow":
          return textus.commands.execute("catvinci.database.deletePage", join(root, m.rel));
        // A view's tab dragged to another place; the one in front stays in front.
        case "moveView": {
          let next = index;
          const moved = (base) => {
            const from = Math.min(m.from | 0, base.views.length - 1);
            const to = Math.min(m.to | 0, base.views.length - 1);
            if (from === to) return base;
            const views = base.views.slice();
            views.splice(to, 0, ...views.splice(from, 1));
            const order = base.views.map((_, n) => n);
            order.splice(to, 0, ...order.splice(from, 1));
            next = order.indexOf(index);
            return { ...base, views };
          };
          if (await changeBase(target, moved)) select(next);
          return;
        }
        case "deleteView": {
          let next = index;
          const deleted = (base) => {
            if (base.views.length < 2) return base;
            const gone = Math.min(m.index ?? index, base.views.length - 1);
            if (gone <= index) next = Math.max(0, index - 1);
            return { ...base, views: base.views.filter((_, n) => n !== gone) };
          };
          if (await changeBase(target, deleted)) select(next);
          return;
        }
        // Filters, sorts, columns, grouping, the board's order, as the view's menus set them.
        case "spec": {
          const spec = { ...m.spec };
          if (spec.types) {
            spec.kinds = spec.types;
            delete spec.types;
          }
          return set(spec);
        }
        case "renameProp":
          return renameProp(target, m.from, m.to);
        case "deleteProp":
          return deleteProp(target, m.key);
        // Refused or failed too, the page hears back and lets the cell go.
        case "renamePage":
          try {
            await textus.commands.execute("catvinci.database.renamePage", join(root, m.rel), m.title);
          } finally {
            await send(true);
          }
          return;
        // What a menu can't hold - a name, a value - asked in Textus's own field.
        case "addProp": {
          const name = ((await textus.ui.input({ prompt: t("propertyName") })) || "").trim();
          if (!name) return;
          const columns = m.columns.includes(name) ? m.columns : m.columns.concat([name]);
          const spec = { columns };
          if (m.kind !== "text") spec.kinds = { [name]: m.kind };
          return set(spec);
        }
        case "addFilter": {
          const value = m.value !== undefined ? m.value : await textus.ui.input({ prompt: t("value") });
          if (value === null || value === undefined) return;
          const parsed = database.parseBase(target.source());
          if (parsed.error) return;
          const spec = database.viewSpec(parsed.base, Math.min(index, parsed.base.views.length - 1));
          const others = spec.filters.filter((f, i) => i !== m.replace);
          return set({ filters: baseFilters.merge(others, { key: m.key, op: m.op, value: String(value).trim() }) });
        }
        case "newOption": {
          const value = ((await textus.ui.input({ prompt: t("create") })) || "").trim();
          if (!value) return;
          return setProp(m.rel, m.key, m.multi ? (m.current || []).concat([value]) : value);
        }
        case "move": {
          const fm = (await textus.files.frontmatter.get(join(root, m.rel))) || {};
          return setProp(m.rel, m.key, database.regroup(fm[m.key], m.from, m.to));
        }
        default:
          return undefined;
      }
    });
  });
}

/** A ```base block as a target. */
function blockTarget(block) {
  return {
    path: block.path,
    // Its place among the note's blocks: a reader's view is kept by it.
    key: () => block.path + "#" + (block.block ?? 0),
    source: () => block.source,
    setSource: async (text) => {
      await block.setSource(text.replace(/\n$/, ""));
      return true;
    },
    onDidChange: (fn) => block.onDidChange(fn),
  };
}

/** A .base file as a target: `this` is the file itself, as in Obsidian.
 *  Changed elsewhere, it is read again; a change made from an older text
 *  isn't written over the newer one, and setSource says false. */
function fileTarget(file) {
  let text = "";
  const listeners = [];
  const reload = async () => {
    text = await file.readText();
    listeners.forEach((fn) => fn());
  };
  const same = (path) => typeof path === "string" && folderPaths.slash(path) === folderPaths.slash(file.path);
  // Written by a plugin, or saved in a tab.
  const watching = [textus.files.onDidChange, textus.files.onDidSave].map((on) =>
    on((e) => {
      if (same(e && e.path)) void reload();
    }),
  );
  return {
    path: file.path,
    key: () => file.path,
    // A tab of its own: the page keeps a gutter, as the other file tabs do.
    tab: true,
    ready: reload(),
    source: () => text,
    setSource: async (next) => {
      if ((await file.readText()) !== text) {
        await reload();
        await textus.ui.notice(t("changedElsewhere"), { tone: "warning" });
        return false;
      }
      text = next;
      await file.writeText(next);
      listeners.forEach((fn) => fn());
      return true;
    },
    onDidChange: (fn) => listeners.push(fn),
    dispose: () => watching.forEach((w) => w.dispose()),
  };
}

/** A folder renamed or moved: bases that name it by its path - written by
 *  hand or in Obsidian - name it by its new one. */
async function followFolder(change) {
  root = await textus.files.root();
  const from = relOf(change.from);
  const to = relOf(change.to);
  if (!root || !from || !to || /\.[a-z0-9]+$/i.test(from)) return;
  const old = (q) => 'file.inFolder("' + from + q;
  for (const doc of await textus.metadata.all()) {
    if (!/\.(md|base)$/i.test(doc.rel)) continue;
    const path = join(root, doc.rel);
    const text = await textus.files.readText(path).catch(() => "");
    if (!text.includes(old('"')) && !text.includes(old("/"))) continue;
    await textus.files.process(path, (t) =>
      t.split(old('"')).join('file.inFolder("' + to + '"').split(old("/")).join('file.inFolder("' + to + "/"),
    );
  }
}

/** A database at the caret: a folder unit for it beside the note, its
 *  page holding the base, and a link to it here. */
async function newDatabase() {
  root = await textus.files.root();
  const doc = await textus.editor.getPath();
  if (!root || !doc || !relOf(doc)) return textus.ui.message(t("needsSaved"));
  const name = await textus.ui.input({ prompt: t("dbName") });
  if (!name || !name.trim()) return;
  const docRel = relOf(doc);
  const dir = docRel.includes("/") ? docRel.slice(0, docRel.lastIndexOf("/")) : "";
  const folder = (dir ? dir + "/" : "") + pages.fileName(name);
  const page = folder + "/" + pages.fileName(name) + ".md";
  await textus.files.createFolder(join(root, folder)).catch(() => {});
  if (!(await textus.files.stat(join(root, page))))
    await textus.files.create(join(root, page), "# " + name.trim() + "\n\n```base\n" + database.writeBase(database.unitBase("table")) + "```\n");
  // The link the folder writes (its style and path rules), named as asked.
  await textus.editor.insertText((await linkStyle.linkTo(join(root, page), doc, { alias: name.trim() })) + "\n");
}

/** The ```dataview block holding the selection - else the only one, or one
 *  picked - in place of itself as a ```base block, one undo step. */
async function fromDataview(editor) {
  const blocks = ((await editor.getBlocks()) || []).filter((b) => b.kind === "code" && dataview.blockQuery(b.markdown));
  const selected = ((await editor.getSelection()) || {}).text || "";
  const holding = selected.trim() ? blocks.filter((b) => b.markdown.includes(selected.trim())) : [];
  let block = holding.length === 1 ? holding[0] : blocks.length === 1 ? blocks[0] : null;
  if (!block && blocks.length > 1) {
    const id = await textus.ui.pick(
      blocks.map((b) => ({ label: b.markdown.split("\n")[1] || b.markdown, value: b.id })),
      { placeholder: t("dataviewPick") },
    );
    block = blocks.find((b) => b.id === id);
    if (!block) return;
  }
  if (!block) return textus.ui.notice(t("dataviewNone"));
  const found = dataview.blockQuery(block.markdown);
  const made = found.error ? found : dataview.toBase(found.query);
  if (!made.yaml) return textus.ui.notice(t("dataviewCant", made.error), { tone: "warning" });
  await editor.edit({ action: "replace", block: block.id, text: "```base\n" + made.yaml + "```" });
  if (made.warnings.length) await textus.ui.notice(t("dataviewLeftOut", made.warnings.join(" ")));
}

exports.activate = function (ctx) {
  let pending = null;
  const again = () => {
    clearTimeout(pending);
    pending = setTimeout(() => live.forEach((send) => send()), 150);
  };
  ctx.subscriptions.push(
    textus.views.registerCodeBlock("base", { render: (b, w) => draw(blockTarget(b), w, ctx) }),
    textus.views.registerFileEditor("catvinci.database.base", {
      resolve: async (file, webview) => {
        const target = fileTarget(file);
        webview.onDidDispose(() => target.dispose());
        await target.ready;
        return draw(target, webview, ctx);
      },
    }),
    textus.commands.register("catvinci.database.new", newDatabase),
    textus.commands.registerEditorCommand("catvinci.database.fromDataview", fromDataview),
    textus.ai.registerTool("create_database", createDatabase),
    textus.ai.registerTool("query_rows", queryRows),
    textus.ai.registerTool("add_row", addRowTool),
    // A note edited here, or anywhere: every base on screen again.
    textus.files.onDidChangeRoot(again),
    textus.metadata.onDidChange(again),
    textus.files.onDidChange(again),
    textus.files.onDidCreate(again),
    textus.files.onDidDelete(again),
    textus.files.onDidRename(again),
    textus.files.onDidRename((change) => void followFolder(change)),
  );
  // Its pages tree, a module of its own (pages-host.js).
  activatePages(ctx);
};
