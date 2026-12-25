// A database block's page: the rows host.js sends, as a table (cells
// edited in place), a board (cards dragged between lists), a calendar or a
// gallery. Drawn with Textus's own controls (tx- classes) and menus
// (api.menu); filters, sorts, columns and types are kept in the block's
// lines. Every change goes back to the host, which writes the documents or
// the block; what a menu can't hold (a name, a value) the host asks for.
(function () {
  "use strict";
  const api = acquireTextusApi();
  /** Rows drawn at first, more coming as the list is scrolled to its end:
   *  in a tab of its own (or as many as the view's limit), and in a document,
   *  where they fill the tallest block at once. */
  const PAGE = 25;
  const FIRST = 50;
  /** Rows a document's table draws more at a time (a tab's, a PAGE). */
  const STEP = 100;
  const TYPES = ["text", "number", "select", "tags", "date", "checkbox", "url"];
  const TYPE_ICONS = { text: "text", number: "number", select: "select", tags: "multi", date: "date", checkbox: "checkbox", url: "url" };
  // The order tones are given in (design standard 3.4).
  const TONES = ["blue", "green", "orange", "purple", "red", "teal", "yellow", "pink", "gray"];
  let data = null;
  // Each reader's own: the view in front. Folding the block is Textus's.
  const state = Object.assign({ index: 0 }, api.getState() || {});
  const keep = () => api.setState(state);
  /** How many rows scrolling has let through, past the first page. */
  let more = 0;
  /** "Show N more" pressed: every row, past the view's limit. */
  let all = false;
  const inTab = () => document.body.classList.contains("in-tab");
  /** A field being typed in: the view waits for it before drawing again. */
  let editing = false;
  let stale = false;
  /** The rows the page shows, and the path of a row whose title was just
   *  renamed here: its note's path changes with it. */
  let drawn = null;
  let renamed = null;
  /** A value changed here: rows keep the order drawn (table.js inPlace). */
  let holding = false;

  const $ = (id) => document.getElementById(id);
  // Told its height limit (view.css): from its first paint, as it is
  // Textus that gives it.
  document.documentElement.classList.toggle("limited", !!getComputedStyle(document.documentElement).getPropertyValue("--block-max-height").trim());
  const post = (message) => api.postMessage(message);
  function el(tag, attrs, ...children) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (k === "class") node.className = v;
      else if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
      else if (v !== false && v !== null && v !== undefined) node.setAttribute(k, v === true ? "" : v);
    }
    for (const c of children.flat()) if (c !== null && c !== undefined && c !== false) node.append(c);
    return node;
  }
  const s = (key) => api.t(key);
  const icon = (name) => el("span", { class: "tx-icon", "data-icon": name });
  const typeOf = (key) => (key === "name" ? "text" : data.types[key] || "text");
  const label = (key) => (key === "name" ? s("page") : key.replace(/^formula\./, "ƒ "));
  /** A formula's column: worked out by the base, not typed in. */
  const isFormula = (key) => key.startsWith("formula.");
  const allKeys = () => ["name"].concat(data.keys);
  /** What the block says, changed: filters, sorts, columns or types. */
  const setSpec = (change) => post({ type: "spec", spec: change });

  // ------------------------------------------------------------ values
  /** An option's tone, from its words: the same word keeps its colour
   *  whatever the rows, their order or the base. */
  function tone(word) {
    let h = 0;
    for (const ch of String(word)) h = (h * 31 + ch.codePointAt(0)) >>> 0;
    return TONES[h % TONES.length];
  }
  const tag = (word, key, status) =>
    el("span", { class: "tx-tag" + (status ? " status" : ""), "data-tone": tone(word) }, String(word));
  /** A select that reads as a state - status, stage - gets the dot. */
  const isStatus = (key) => /^(status|state|stage|phase|进度|状态)$/i.test(key || "");

  /** A rating column: five stars when every row's value fits them, else
   *  each as a star and its number - one look down the whole column. */
  const isRating = (key) => /^(rate|rating|stars?)$/i.test(key || "");
  const fits = new WeakMap();
  function starsFit(key) {
    if (!fits.has(data)) fits.set(data, new Map());
    const known = fits.get(data);
    if (!known.has(key))
      known.set(key, data.rows.every((r) => {
        const v = r.props[key];
        return v === null || v === undefined || v === "" || (typeof v === "number" && v >= 0 && v <= 5);
      }));
    return known.get(key);
  }

  function shown(value, type, key) {
    if (type === "checkbox")
      return el("input", { type: "checkbox", class: "ui-check", checked: value === true, tabindex: "-1", "aria-label": key });
    if (value === null || value === undefined || value === "") return "";
    if (Array.isArray(value)) return el("span", { class: "tags" }, value.map((v) => tag(v, key)));
    if (type === "select") return tag(value, key, isStatus(key));
    if (type === "number" && isRating(key))
      return starsFit(key)
        ? el("span", { class: "tx-rating" }, "★".repeat(Math.round(value)) + "☆".repeat(5 - Math.round(value)))
        : el("span", { class: "tx-rating" }, "★ ", el("span", { class: "tx-value" }, String(value)));
    if (type === "url") return el("a", { href: value, target: "_blank", onclick: (e) => e.stopPropagation() }, String(value));
    return String(value);
  }

  const pageLink = (row) =>
    el("button", { type: "button", class: "page-link", onclick: () => post({ type: "open", rel: row.rel }) },
      (typeof row.props.icon === "string" ? row.props.icon + " " : "") + row.name);

  // ------------------------------------------------------- table header
  /** A column's items, its head's menu and a row's Column submenu alike. */
  function columnItems(key) {
    const items = [
      { label: s("ascending"), value: "asc" },
      { label: s("descending"), value: "desc" },
      { label: s("filter") + "…", value: "filter" },
    ];
    // Notion's: the columns up to this one stay at the left, or none do.
    const at = ["name"].concat(data.columns).indexOf(key) + 1;
    items.push("separator", at <= frozen() ? { label: s("unfreeze"), value: "unfreeze" } : { label: s("freezeTo"), value: "freeze" });
    if (key !== "name")
      items.push(
        "separator",
        { label: s("type"), items: TYPES.map((k) => ({ label: s("type." + k), value: "type:" + k, checked: typeOf(key) === k })) },
        { label: s("rename") + "…", value: "rename" },
        { label: s("hide"), value: "hide" },
        "separator",
        { label: s("deleteProperty"), value: "delete", danger: true },
      );
    return items;
  }
  async function columnMenu(th, key) {
    columnChoice(await api.menu(columnItems(key), th), key, th);
  }
  function columnChoice(choice, key, th) {
    if (choice === null) return;
    if (choice === "asc" || choice === "desc") setSpec({ sort: [{ key, desc: choice === "desc" }] });
    else if (choice === "filter") filterOn(key, th);
    else if (choice === "rename") post({ type: "renameProp", from: key });
    else if (choice === "freeze" || choice === "unfreeze") setSpec({ freeze: choice === "freeze" ? ["name"].concat(data.columns).indexOf(key) + 1 : 0 });
    else if (choice === "hide") setSpec({ columns: data.columns.filter((c) => c !== key) });
    else if (choice === "delete") post({ type: "deleteProp", key });
    else if (String(choice).startsWith("type:")) setSpec({ types: { [key]: String(choice).slice(5) } });
  }

  /** The last column's +: a new property of a kind, or a hidden one back. */
  async function addColumnMenu(th) {
    const hidden = data.keys.filter((k) => !data.columns.includes(k));
    const items = [{ label: s("newProperty"), items: TYPES.map((k) => ({ label: s("type." + k), value: "new:" + k })) }];
    if (hidden.length)
      items.push("separator", ...hidden.map((k) => ({ label: k, value: "show:" + k })), { label: s("showAll"), value: "all" });
    const choice = await api.menu(items, th);
    if (choice === null) return;
    if (choice === "all") setSpec({ columns: null });
    else if (String(choice).startsWith("show:")) setSpec({ columns: data.columns.concat([String(choice).slice(5)]) });
    else post({ type: "addProp", kind: String(choice).slice(4), columns: data.columns });
  }

  // ------------------------------------------------------------- table
  const { sizeColumn, fitColumns, resizer, moveColumn, frozen, isFrozen, placeFrozen } = databaseColumns({
    el, s, setSpec, render,
    get data() {
      return data;
    },
  });
  const { DATE, dateInput, picker } = databaseDates({ el, icon, s });
  const edit = databaseCellEdit({
    el, DATE, picker,
    // Rows that came while it was typed in are drawn once it ends.
    setEditing(on) {
      editing = on;
      if (on) return;
      if (stale) Promise.resolve().then(() => !editing && stale && refresh());
      lookAgain();
    },
    refresh: (force) => refresh(force),
  });
  const history = databaseHistory({
    get data() {
      return data;
    },
    setCells,
  });
  const tables = databaseTable({
    api, el, icon, s, post, shown, label, typeOf, TYPE_ICONS, columnMenu, addColumnMenu, sizeColumn, resizer, moveColumn, isFrozen,
    capped: (list) => capped(list),
    moreMark: (list) => moreMark(list),
    editInline: edit.editInline,
    history,
    get data() {
      return data;
    },
  });
  const grid = databaseGrid({
    api, edit, history, DATE, typeOf, isFormula,
    optionsMenu: tables.optionsMenu,
    renamePage(row, title) {
      post({ type: "renamePage", rel: row.rel, title });
      renamed = row.rel;
      holding = true;
      // What was typed, until the rows come back with it.
      row.name = title;
      tables.redraw(row.rel, "name");
    },
    get data() {
      return data;
    },
  });
  /** Cells set ({ rel, key, value }), shown at once: the host writes them
   *  and sends the rows back. */
  function setCells(cells) {
    holding = true;
    if (cells.length === 1) post({ type: "set", ...cells[0] });
    else post({ type: "setMany", cells });
    for (const c of cells) {
      const row = data.rows.find((r) => r.rel === c.rel);
      if (!row) continue;
      if (c.value === null) delete row.props[c.key];
      else row.props[c.key] = c.value;
      tables.redraw(c.rel, c.key);
    }
  }

  /** "+ New": a page named where it's made, with `props` already set. */
  function newButton(props) {
    const button = el("button", { type: "button", class: "tx-button small new" }, icon("plus"), s("add"));
    button.addEventListener("click", () => {
      const holder = el("div", { class: "new-title" });
      button.replaceWith(holder);
      edit.editInline(holder, "", "text", (title) => post({ type: "add", folder: data.folder, props, title }));
      holder.querySelector("input").placeholder = s("untitled");
    });
    return button;
  }

  // ------------------------------------------------------ how many shown
  // Every row, drawn as the list is scrolled to - but in a document, a view
  // with a limit shows that many, then a button for the rest.
  const limited = () => !inTab() && !all && !!data.spec.limit;
  const cap = () => (limited() ? data.spec.limit : inTab() ? (data.spec.limit || PAGE) + more : Math.max(data.spec.limit || 0, FIRST) + more);
  // Rows just made in the view are shown beside those (made.js).
  const made = databaseMade();
  const shownOf = (list) => cap() + made.count(list);
  const capped = (list) => list.slice(0, shownOf(list));
  /** The end of a list cut short: past a limit, "Show N more"; else a mark,
   *  and as it is scrolled into view the next rows come. */
  function moreMark(list) {
    const hidden = list.length - shownOf(list);
    if (hidden <= 0) return null;
    if (limited())
      return el("button", { type: "button", class: "tx-button small show-more", onclick: () => {
        all = true;
        render();
        // Those just made go to their own places among them.
        if (made.count(data.rows)) post({ type: "showAll" });
      } }, s("showMore").replace("{0}", String(hidden)));
    const mark = el("div", { class: "more", "aria-hidden": "true" });
    nearEnd.observe(mark);
    return mark;
  }
  const nearEnd = new IntersectionObserver(
    (seen) => {
      if (!seen.some((x) => x.isIntersecting) || editing) return;
      const table = document.querySelector(".tx-table .more");
      // A table draws the rows that come and no other; another view is drawn
      // again, so twice as many each time.
      more += !table ? PAGE + more : inTab() ? PAGE : STEP;
      if (!table) return render();
      nearEnd.disconnect();
      tables.grow();
      grid.restore();
    },
    // Past New too, which is between the last row and the mark.
    { root: $("body"), rootMargin: "0px 0px 240px 0px" },
  );

  /** The marks looked at again: one that came in sight while a field was
   *  typed in was passed over. */
  function lookAgain() {
    for (const mark of document.querySelectorAll("#body .more")) {
      nearEnd.unobserve(mark);
      nearEnd.observe(mark);
    }
  }

  const views = databaseViews({
    el, icon, s, post, setSpec, shown, tag, isStatus, label, pageLink, newButton, capped, moreMark, render,
    get data() {
      return data;
    },
  });

  const { rules, filterMenu, sortMenu, filterOn, foldLabel, showFolded, closeFolded } = databaseRules({
    api, $, el, icon, s, post, setSpec, label, typeOf, allKeys, render, dateInput,
    setEditing: (on) => (editing = on),
    get data() {
      return data;
    },
  });
  // ----------------------------------------------------------------- rows
  databaseRows({
    api, s, post, columnItems, columnChoice, addColumnMenu,
    get data() {
      return data;
    },
  });

  // ---------------------------------------------------------------- views
  const { viewTabs, viewPicker, pickView } = databaseTabs({
    api, $, el, icon, s, post, render, inTab,
    choose(index) {
      state.index = index;
      more = 0;
      all = false;
      views.resetMonth();
      keep();
      post({ type: "select", index });
    },
    get data() {
      return data;
    },
  });

  /** Another plugin's view of the rows: its HTML, already cleaned of
   *  scripts by Textus; a row in it (data-row) opens on a click. */
  function pluginView(html) {
    const box = el("div", { class: "plugin-view" });
    box.innerHTML = html;
    box.addEventListener("click", (e) => {
      const row = e.target.closest("[data-row]");
      if (row) post({ type: "open", rel: row.getAttribute("data-row") });
    });
    return box;
  }

  // ---------------------------------------------------------------- frame
  // The same view drawn anew keeps where it was scrolled to: WebKit takes
  // a scroller whose content is replaced back to its start.
  function render() {
    const body = $("body");
    const same = drawn && data && drawn.folder === data.folder && drawn.index === data.index && drawn.spec && data.spec && drawn.spec.view === data.spec.view;
    const x = body.scrollLeft;
    const y = body.scrollTop;
    drawBody();
    fitColumns();
    if (same && (body.scrollLeft !== x || body.scrollTop !== y)) body.scrollTo(x, y);
    drawn = data;
    watchWidth();
    grid.restore();
    watchCut();
    markCut();
    placeFrozen();
  }
  /** More than the empty + column out of sight at the right: that edge
   *  fades (view.css). */
  function markCut() {
    const body = $("body");
    const plus = body.querySelector(".tx-table th.plus");
    const hidden = body.scrollWidth - body.clientWidth - body.scrollLeft;
    body.toggleAttribute("data-cut", hidden > (plus ? plus.offsetWidth : 0) + 1);
  }
  $("body").addEventListener("scroll", markCut, { passive: true });
  window.databaseScrollHold($("body"));
  const cutWatch = typeof ResizeObserver === "function" ? new ResizeObserver(() => (markCut(), placeFrozen())) : null;
  /** Read again as the scroller or the table changes width. */
  function watchCut() {
    if (!cutWatch) return;
    cutWatch.disconnect();
    cutWatch.observe($("body"));
    const frame = document.querySelector(".tx-table-frame");
    if (frame) cutWatch.observe(frame);
  }
  /** The rows drawn again: only the cells that changed where the table is
   *  otherwise the same (`force`: all of it). */
  function refresh(force) {
    const was = renamed;
    renamed = null;
    if (force || !tables.sameTable(drawn, data, was)) return render();
    stale = false;
    tables.patch(drawn, data);
    drawn = data;
    grid.restore();
  }
  function drawBody() {
    stale = false;
    const body = $("body");
    if (!data) return;
    if (data.error) return body.replaceChildren(el("div", { class: "tx-empty problem" }, data.error, data.detail ? el("div", { class: "detail" }, data.detail) : null));
    if (data.missing) return body.replaceChildren(el("div", { class: "tx-empty" }, s("missing")));
    const view = data.spec.view;
    $("views").replaceChildren(...viewTabs());
    $("view-pick").replaceChildren(...viewPicker());
    $("filter").setAttribute("aria-label", s("filter"));
    $("sort").setAttribute("aria-label", s("sort"));
    $("count").textContent = s("count").replace("{0}", String(data.rows.length));
    $("add").replaceChildren(icon("plus"), el("span", { class: "label" }, s("add")));
    $("add").setAttribute("aria-label", s("add"));
    $("rules").replaceChildren(...rules());
    closeFolded();
    foldLabel($("rules-fold"));
    const notes = [];
    if (data.skipped && data.skipped.length) notes.push(el("div", { class: "tx-footnote skipped", title: data.skipped.join("\n") }, s("skipped").replace("{0}", String(data.skipped.length))));
    // Another plugin's view that can't draw now (off, or failing): a table.
    const plugin = data.plugin && data.plugin.html == null ? data.plugin : null;
    if (data.spec.unknownView || plugin)
      notes.push(el("div", { class: "tx-footnote", title: (plugin && plugin.problem) || "" }, s("unknownView").replace("{0}", data.spec.unknownView || "")));
    $("notes").replaceChildren(...notes);
    if (!data.rows.length && view !== "calendar" && view !== "table") return body.replaceChildren(el("div", { class: "tx-empty" }, s("empty")));
    nearEnd.disconnect();
    if (data.plugin && data.plugin.html != null) return body.replaceChildren(pluginView(data.plugin.html));
    const draw = { board: views.board, calendar: views.calendar, gallery: views.gallery, list: views.list }[view] || tables.table;
    body.replaceChildren(draw());
  }

  // A table asks for its columns' width (Textus 1.13): the block grows to
  // it, up to the page's right edge. Its columns alone say how wide: never
  // the rest of the row after them, the frame, its zoom or the bar's fit,
  // which follow from it. Other views, and older Textus,
  // keep the text's width.
  const widthWatch = api.setContentWidth && typeof ResizeObserver === "function" ? new ResizeObserver(() => tellWidth()) : null;
  function tellWidth() {
    const frame = document.querySelector(".tx-table-frame");
    const rest = frame && frame.querySelector("th.rest");
    api.setContentWidth(frame && !inTab() ? frame.offsetWidth - rest.offsetWidth : null);
  }
  function watchWidth() {
    if (!widthWatch) return;
    widthWatch.disconnect();
    const frame = document.querySelector(".tx-table-frame");
    if (frame) widthWatch.observe(frame);
    tellWidth();
  }

  $("add").addEventListener("click", () => {
    if (!data) return;
    const button = document.querySelector(".tx-table .new");
    if (button) button.click();
    else post({ type: "add", folder: data.folder, props: {} });
  });
  $("view-pick").addEventListener("click", (e) => data && pickView(e.currentTarget));
  $("rules-fold").addEventListener("click", (e) => data && showFolded(e.currentTarget));
  $("filter").addEventListener("click", (e) => data && filterMenu(e.currentTarget));
  $("sort").addEventListener("click", (e) => data && sortMenu(e.currentTarget));
  api.onMessage((m) => {
    if (m && m.type === "selected") {
      state.index = m.index;
      more = 0;
      all = false;
      keep();
      return;
    }
    if (!m || m.type !== "data") return;
    if (data && data.spec && m.data.spec && data.spec.view !== m.data.spec.view) {
      views.resetMonth();
      more = 0;
    }
    // Another limit set: "Show N more" was for the one before.
    if (data && data.spec && m.data.spec && data.spec.limit !== m.data.spec.limit) all = false;
    // Another base or view: what was undone there is not to be done here.
    if (!data || data.folder !== m.data.folder || data.index !== m.data.index) history.clear();
    const held = holding && tables.inPlace(drawn, m.data, renamed);
    holding = !!held;
    data = held || m.data;
    data = made.arrange(data, data.spec ? cap() : 0);
    history.settle();
    if (editing) stale = true;
    else refresh();
  });
  // Closed while a cell is typed in: what was typed is kept.
  if (api.onWillClose) api.onWillClose(edit.closeEdit);
  post({ type: "ready", index: state.index });
})();
