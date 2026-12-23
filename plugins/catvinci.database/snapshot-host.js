// What a base's page is sent to draw: its rows through the base's and the
// view's filters, their columns, types, options and groups, and another
// plugin's view of them. host.js sends it; loaded before it.

/* global database, textus, t, relOf */
/* exported snapshot */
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

/** What a base's page draws: view `index` of `target`'s base, with the rows
 *  just made in it (`made`, made-host.js) even where its filters leave them
 *  out. */
async function snapshot(target, index, made) {
  root = await textus.files.root();
  const parsed = database.parseBase(target.source());
  if (parsed.error) return { error: t("notBase"), detail: parsed.error };
  if (!root) return { missing: true };
  const base = parsed.base;
  const i = Math.min(Math.max(0, index | 0), base.views.length - 1);
  const spec = database.viewSpec(base, i);
  const self = relOf(target.path);
  const docs = await textus.metadata.all();
  const asShown = (list) =>
    list.map((r) => ({
      rel: r.rel,
      name: r.name,
      file: r.file,
      props: Object.fromEntries(Object.entries(r.props).map(([k, v]) => [k, plain(v)])),
    }));
  const { rows: chosen, skipped } = database.rowsOf(base, docs, self);
  const rows = asShown(chosen);
  const types = database.typesOf(rows, await obsidianTypes(), spec.kinds);
  const shown = database.viewRows(rows, spec, self, database.formulasOf(base));
  const mine = made.under([i, spec.view, spec.sort, spec.filters, spec.group, spec.limit, base.filters]);
  const left = new Set(mine.map((m) => m.rel));
  for (const row of shown) left.delete(row.rel);
  const kept = left.size ? asShown(database.rowsOf({ ...base, filters: undefined }, docs.filter((d) => left.has(d.rel)), self).rows) : [];
  const all = shown.concat(kept);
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
    // Each with its limit, for its menu.
    views: spec.views.map((v) => ({ ...v, limit: database.viewSpec(base, v.index).limit })),
    folder: database.folderOf(base, self),
    made: mine,
    rows: all.map((r) => ({ rel: r.rel, name: r.name, props: r.props })),
    columns,
    keys,
    types,
    options,
    group,
    groups: database.groups(all, group, spec.groupOrder).map((g) => ({ value: g.value, rels: g.rows.map((r) => r.rel) })),
    date,
    // Other plugins' views, for the view menus; the one in front drawn.
    pluginViews: (await pluginViews()).map((v) => ({ id: v.id, label: v.label })),
    plugin,
    end: spec.end || Object.keys(types).find((k) => types[k] === "date" && /end|until|due/i.test(k)) || null,
    skipped: skipped.concat(spec.filters.filter((f) => f.raw !== undefined).map((f) => f.raw)),
  };
}
