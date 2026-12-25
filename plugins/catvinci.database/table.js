// A database page's table: a row a page, a column a property, the title
// first. Its cells hold no listeners of their own (grid.js has the
// table's); a change saved redraws only the cells it changed. view.js
// makes it; loaded before it.
window.databaseTable = function (page) {
  "use strict";
  const { el, icon, s, post, shown, label, typeOf, TYPE_ICONS } = page;

  function table() {
    const data = page.data;
    const sorted = (key) => {
      const x = data.spec.sort.find((r) => r.key === key);
      return x ? icon(x.desc ? "chevron" : "sort") : null;
    };
    const widths = data.spec.widths || {};
    const th = (key) => {
      const node = el("th", { class: page.isFrozen(key) ? "frozen" : null, tabindex: "0", "data-key": key, onclick: (e) => page.columnMenu(e.currentTarget, key) },
        icon(TYPE_ICONS[typeOf(key)]), label(key), sorted(key), page.resizer(key));
      // A column but the title is dragged by its grip, the pill on its head,
      // to a new place; the head itself is clicked for its menu.
      if (key !== "name") {
        const grip = el("span", { class: "tx-table-grip tx-table-grip-col", "aria-hidden": "true" });
        grip.addEventListener("click", (e) => e.stopPropagation());
        grip.addEventListener("pointerdown", (e) => page.moveColumn(e, node, key));
        node.append(grip);
      }
      return node;
    };
    const head = el("tr", null, th("name"), data.columns.map(th),
      el("th", { class: "plus", tabindex: "0", "aria-label": s("newProperty"), onclick: (e) => page.addColumnMenu(e.currentTarget) }, icon("plus")),
      el("th", { class: "rest", "aria-hidden": "true" }));
    const rows = page.capped(data.rows).map(bodyRow);
    const span = String(data.columns.length + 3);
    const more = moreRow();
    // New where the row it makes will be: after the last one shown.
    const tail = [
      el("tr", { class: "new-row" }, el("td", { colspan: span }, newRowButton())),
      more,
    ];
    const frame = el("div", { class: "tx-table-frame" }, el("table", { class: "tx-table" }, el("thead", null, head), el("tbody", null, rows, tail)));
    for (const [key, px] of Object.entries(widths)) page.sizeColumn(frame, key, px);
    return el("div", null, frame);
  }

  const bodyRow = (row, i) =>
    el("tr", { "data-rel": row.rel }, titleCell(row, i === 0), page.data.columns.map((key) => fill(el("td"), row, key)), el("td", { class: "plus" }), el("td", { class: "rest" }));
  /** What stands for the rows not drawn, if any. */
  function moreRow() {
    const more = page.moreMark(page.data.rows);
    return more && el("tr", { class: "more-row" }, el("td", { colspan: String(page.data.columns.length + 3) }, more));
  }
  /** The rows let through since the table was drawn, added at its end: those
   *  there are left as they are. */
  function grow() {
    const body = document.querySelector(".tx-table tbody");
    const from = body.querySelectorAll(":scope > tr[data-rel]").length;
    const rows = document.createDocumentFragment();
    rows.append(...page.capped(page.data.rows).slice(from).map((row, i) => bodyRow(row, from + i)));
    for (const [key, px] of Object.entries(page.data.spec.widths || {})) page.sizeColumn(rows, key, px);
    body.querySelector(":scope > .more-row").remove();
    body.querySelector(":scope > .new-row").before(rows);
    const more = moreRow();
    if (more) body.append(more);
  }

  /** A page's title, the arrow beside it to open it. The first is where
   *  Tab comes into the table. */
  function titleCell(row, first) {
    const td = el("td", { class: page.isFrozen("name") ? "title frozen" : "title", "data-key": "name", title: row.name, tabindex: first ? "0" : "-1" });
    fillTitle(td, row);
    return td;
  }
  function fillTitle(td, row) {
    td.title = row.name;
    td.replaceChildren(
      el("span", { class: "name" }, (typeof row.props.icon === "string" ? row.props.icon + " " : "") + row.name),
      el("button", { type: "button", class: "tx-icon-button open", tabindex: "-1", "aria-label": s("open"), onclick: (e) => { e.stopPropagation(); post({ type: "open", rel: row.rel }); } }, icon("open")));
  }

  /** `td` as `row`'s cell of `key`: its value, cut short to one line with
   *  the whole of it on hover. */
  function fill(td, row, key) {
    const type = typeOf(key);
    const value = row.props[key];
    td.className = "cell cell-" + type + (td.classList.contains("sized") ? " sized" : "") + (page.isFrozen(key) ? " frozen" : "");
    td.dataset.key = key;
    td.tabIndex = -1;
    td.replaceChildren(shown(value, type, key) || "");
    const whole = Array.isArray(value) ? value.join(", ") : typeof value === "string" ? value : "";
    if (whole) td.title = whole;
    else td.removeAttribute("title");
    return td;
  }

  /** The cell of `rel` and `key` drawn anew, if it is on screen. */
  function redraw(rel, key) {
    const tr = document.querySelector('.tx-table tbody tr[data-rel="' + CSS.escape(rel) + '"]');
    const td = tr && tr.querySelector('td[data-key="' + CSS.escape(key) + '"]');
    const row = page.data.rows.find((r) => r.rel === rel);
    if (!td || !row) return;
    keepMarks(td, () => (key === "name" ? fillTitle(td, row) : fill(td, row, key)));
  }

  /** `next` with its rows in the order `was` drew them, when they are the
   *  same notes under the same view and rules (one may have the new path
   *  `renamed` gave it): a value changed here moves no row, as in Notion -
   *  the view's sort comes back as its rules change or it is opened again.
   *  Rows just made (made.js) are placed after, wherever `next` has them.
   *  Null to say the order is let go. */
  function inPlace(was, next, renamed) {
    const bare = (spec) => JSON.stringify(Object.assign({}, spec, { widths: null }));
    if (!was || !next || was.error || next.error || was.missing || next.missing || next.plugin || !next.spec || !was.spec) return null;
    if (next.spec.view !== "table" || was.folder !== next.folder || was.index !== next.index || bare(was.spec) !== bare(next.spec)) return null;
    const own = (data) => {
      const made = new Set((data.made || []).map((m) => m.rel));
      return data.rows.filter((r) => !made.has(r.rel));
    };
    const before = own(was);
    const after = own(next);
    if (before.length !== after.length) return null;
    const by = new Map(after.map((r) => [r.rel, r]));
    const lost = before.filter((r) => !by.has(r.rel));
    let moved = null;
    if (lost.length) {
      const known = new Set(before.map((r) => r.rel));
      const fresh = after.filter((r) => !known.has(r.rel));
      if (lost.length !== 1 || fresh.length !== 1 || lost[0].rel !== renamed) return null;
      moved = fresh[0];
    }
    return Object.assign({}, next, { rows: before.map((r) => by.get(r.rel) || moved).concat(next.rows.filter((r) => !after.includes(r))) });
  }

  /** Whether `next` draws as the table `was` does but for its values:
   *  the same notes in the same order, columns, view, rules and grouping.
   *  One note may have a new path where its title was just renamed here
   *  (`renamed`, its path before); any other change of rows - a value
   *  sorted anew, a note gone or come - draws the table again, so nothing
   *  set by place lands on another note. */
  function sameTable(was, next, renamed) {
    if (!was || !next || was.error || next.error || was.missing || next.missing || next.plugin || was.plugin) return false;
    if (next.spec.view !== "table" || was.spec.view !== "table") return false;
    const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    // The bar's tabs too: another view renamed, or its limit set.
    if (!same(was.views, next.views)) return false;
    if (!same(was.spec, next.spec) || !same(was.columns, next.columns) || !same(was.types, next.types) || was.index !== next.index) return false;
    if (!same(was.group, next.group) || (was.made || []).length !== (next.made || []).length || was.rows.length !== next.rows.length) return false;
    let moved = 0;
    for (let i = 0; i < was.rows.length; i++)
      if (was.rows[i].rel !== next.rows[i].rel && (was.rows[i].rel !== renamed || ++moved > 1)) return false;
    return true;
  }
  /** Each row drawn filled with `next`'s row in its place, only the cells
   *  whose note or value changed drawn again. */
  function patch(was, next) {
    const same = (a, b) => JSON.stringify(a === undefined ? null : a) === JSON.stringify(b === undefined ? null : b);
    const trs = document.querySelectorAll(".tx-table tbody > tr[data-rel]");
    trs.forEach((tr, i) => {
      const row = next.rows[i];
      const old = was.rows[i];
      if (!row || !old) return;
      const moved = old.rel !== row.rel;
      if (moved) tr.dataset.rel = row.rel;
      const cells = tr.children;
      if (moved || old.name !== row.name || old.props.icon !== row.props.icon) keepMarks(cells[0], () => fillTitle(cells[0], row));
      next.columns.forEach((key, c) => {
        const td = cells[c + 1];
        if (td && (moved || !same(old.props[key], row.props[key]))) keepMarks(td, () => fill(td, row, key));
      });
    });
  }
  /** `draw` done to `td`, the selection's and the edit's marks kept. */
  function keepMarks(td, draw) {
    const keep = ["active", "in-range", "editing"].filter((c) => td.classList.contains(c));
    draw();
    for (const c of keep) td.classList.add(c);
  }

  /** A select's or multi-select's options, in Textus's menu: one picked,
   *  or toggled for a multi-select; a new one asked for by the host. */
  async function optionsMenu(td, row, key) {
    const multi = typeOf(key) === "tags";
    const value = row.props[key];
    const chosen = (Array.isArray(value) ? value : value ? [value] : []).map(String);
    const items = (page.data.options[key] || []).map((o) => ({ label: o, checked: chosen.includes(o) }));
    if (items.length) items.push("separator");
    items.push({ label: s("create") + "…", value: "\nnew" });
    if (chosen.length) items.push({ label: s("clear"), value: "\nclear" });
    const choice = await page.api.menu(items, td);
    if (choice === null) return;
    const set = (next) => page.history.change([{ rel: row.rel, key, value: next }]);
    if (choice === "\nnew") return post({ type: "newOption", rel: row.rel, key, multi, current: chosen });
    if (choice === "\nclear") return set(null);
    if (!multi) return set(choice === chosen[0] ? null : choice);
    set(chosen.includes(choice) ? chosen.filter((o) => o !== choice) : chosen.concat([choice]));
  }

  /** New, under a table: a row of the table's own cells, its title typed
   *  in the first, until it is made (or left empty). */
  function newRowButton() {
    const button = el("button", { type: "button", class: "tx-button small new" }, icon("plus"), s("add"));
    button.addEventListener("click", () => {
      const title = el("td", { class: "title" });
      const draft = el("tr", { class: "draft-row" }, title, page.data.columns.map((key) => el("td", { class: "cell", "data-key": key })), el("td", { class: "plus" }), el("td", { class: "rest" }));
      button.closest("tr").replaceWith(draft);
      page.editInline(title, "", "text", (text) => post({ type: "add", folder: page.data.folder, props: {}, title: text }));
      title.querySelector("input").placeholder = s("untitled");
    });
    return button;
  }

  return { table, grow, redraw, sameTable, inPlace, patch, optionsMenu };
};
