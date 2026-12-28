// A database table's cells as Notion's: one cell selected (a ring on it),
// or a block of them; a click edits (a drag or Shift-click selects a block,
// Esc leaves the cell selected), as Enter or typing on a selected one does; the arrows and Tab move, Shift with an arrow or a click makes a
// block; Esc goes back from editing to the cell and lets a block go;
// Delete clears; copy and paste as tab-separated text, the way spreadsheets
// share cells; undo and redo of what was changed here. One set of
// listeners for the whole table. view.js makes it; loaded before it.
window.databaseGrid = function (page) {
  "use strict";
  const { api, edit, history, DATE } = page;
  const body = document.getElementById("body");
  const editor = edit.editor;
  /** The cell selected ({ rel, key }) and the block's other corner. */
  let active = null;
  let anchor = null;
  /** Where the selected cell was, to land near it when its row goes. */
  let lastAt = null;
  let pasting = false;

  /** The rows drawn and where each is, read once a drawing: a move looks
   *  nothing up in the page. */
  let rows = null;
  function index() {
    const tbody = body.querySelector(".tx-table tbody");
    if (rows && rows.tbody === tbody && rows.tbody) return rows;
    const list = tbody ? [...tbody.querySelectorAll(":scope > tr[data-rel]")] : [];
    rows = { tbody, list, at: new Map(list.map((tr, i) => [tr.dataset.rel, i])), keys: ["name"].concat(page.data ? page.data.columns : []) };
    return rows;
  }
  /** Drawn again, or its rows renamed: read anew when next asked. */
  const forget = () => (rows = null);
  const trs = () => index().list;
  const keys = () => index().keys;
  const rowOf = (rel) => page.data.rows.find((r) => r.rel === rel);
  function at(td) {
    const tr = td && td.closest("tr[data-rel]");
    return tr && td.dataset.key ? { rel: tr.dataset.rel, key: td.dataset.key } : null;
  }
  function posOf(cell) {
    const r = index().at.get(cell.rel);
    const c = keys().indexOf(cell.key);
    return r === undefined || c < 0 ? null : { r, c };
  }
  /** A row's cells are in the columns' order, the title first. */
  function tdAt(r, c) {
    const tr = trs()[r];
    const td = tr && tr.children[c];
    return td && td.dataset.key === keys()[c] ? td : null;
  }
  const tdOf = (cell) => {
    const p = cell && posOf(cell);
    return p ? tdAt(p.r, p.c) : null;
  };
  /** The block selected, rows and columns from-to. */
  function block() {
    const a = active && posOf(active);
    const b = (anchor && posOf(anchor)) || a;
    if (!a) return null;
    return { top: Math.min(a.r, b.r), bottom: Math.max(a.r, b.r), left: Math.min(a.c, b.c), right: Math.max(a.c, b.c) };
  }
  /** A cell a change can't reach: a formula's, a file's own, the title (renamed only). */
  const fixed = (key) => key === "name" || page.isFormula(key) || /^file\./.test(key);

  /** The cells marked now and how ("active", "in-range" or both), so a
   *  move touches only the cells whose marks change. */
  let painted = new Map();
  function paint() {
    const next = new Map();
    const b = block();
    if (b) {
      if (b.top !== b.bottom || b.left !== b.right)
        for (let r = b.top; r <= b.bottom; r++) for (let c = b.left; c <= b.right; c++) {
          const td = tdAt(r, c);
          if (td) next.set(td, "in-range");
        }
      const td = tdOf(active);
      if (td) next.set(td, next.has(td) ? "active in-range" : "active");
    }
    for (const [td, was] of painted) if (!next.has(td)) td.classList.remove(...was.split(" "));
    for (const [td, now] of next) {
      const was = painted.get(td);
      if (was === now && td.classList.contains(now.split(" ")[0])) continue;
      td.classList.remove("active", "in-range");
      td.classList.add(...now.split(" "));
    }
    painted = next;
  }

  /** `cell` selected (`extend`: the block from the anchor to it). */
  /** `byPointer`: the table doesn't scroll under the pointer, or the click
   *  that follows the press would land on another cell. */
  function select(cell, extend, byPointer) {
    if (!cell) return;
    if (edit.editing()) edit.away();
    active = cell;
    if (!extend || !anchor) anchor = cell;
    lastAt = posOf(cell);
    paint();
    const td = tdOf(cell);
    if (!td) return;
    if (!byPointer) td.scrollIntoView({ block: "nearest", inline: "nearest" });
    edit.waitOver(td);
  }
  function clear() {
    active = anchor = null;
    paint();
    edit.away();
  }
  /** Drawn anew: the same cell selected, or the one where it was. */
  function restore() {
    forget();
    for (const td of [...painted.keys()]) if (!td.isConnected) painted.delete(td);
    if (!active) return;
    const held = document.activeElement === editor;
    let td = tdOf(active);
    if (!td && lastAt) {
      td = tdAt(Math.min(lastAt.r, trs().length - 1), lastAt.c);
      active = anchor = at(td);
    }
    if (!td) return clear();
    paint();
    if (held && !edit.editing()) edit.waitOver(td);
  }

  function move(dr, dc, extend) {
    const p = active && posOf(active);
    if (!p) return;
    const r = Math.max(0, Math.min(trs().length - 1, p.r + dr));
    const c = Math.max(0, Math.min(keys().length - 1, p.c + dc));
    select(at(tdAt(r, c)), extend);
  }
  /** Tab: the next cell along the row, then the next row's first. */
  function step(by) {
    const p = active && posOf(active);
    if (!p) return;
    const n = p.r * keys().length + p.c + by;
    if (n < 0 || n >= trs().length * keys().length) return select(active);
    select(at(tdAt(Math.floor(n / keys().length), n % keys().length)));
  }

  /** What the selected cell does on Enter: edited, its menu, its box. */
  function activate(typed) {
    const td = tdOf(active);
    const row = active && rowOf(active.rel);
    if (!td || !row) return;
    const key = active.key;
    const done = (_kept, how) => {
      if (how === "tab") step(1);
      else if (how === "back") step(-1);
      else if (how !== "blur") select(active);
    };
    // Edited, the cell comes whole into sight first (a click selecting it
    // never scrolls): the field opens on its text, not shifted in.
    const whole = () => td.scrollIntoView({ block: "nearest", inline: "nearest" });
    if (key === "name") return whole(), edit.editCell(td, row.name, "text", (text) => page.renamePage(row, text), done, typed);
    if (fixed(key)) return;
    const type = page.typeOf(key);
    if (type === "checkbox") return typed ? null : history.change([{ rel: row.rel, key, value: row.props[key] !== true }]);
    if (type === "select" || type === "tags") return typed ? null : page.optionsMenu(td, row, key);
    const kind = type === "date" ? "date" : type === "number" ? "number" : "text";
    whole();
    edit.editCell(td, row.props[key], kind, (text) => history.change([{ rel: row.rel, key, value: valueOf(text, type) }]), done, typed);
  }
  /** A typed or pasted value as its column keeps it; undefined: not one. */
  function valueOf(text, type) {
    const t = String(text).trim();
    if (type === "checkbox") return /^(true|yes|x|1|☑|✓)$/i.test(t) ? true : /^(false|no|0|☐|)$/i.test(t) ? false : undefined;
    if (t === "") return null;
    if (type === "number") return isFinite(Number(t)) ? Number(t) : undefined;
    if (type === "date") return DATE.test(t) ? t : undefined;
    if (type === "tags") return t.split(/\s*,\s*/).filter(Boolean);
    return t;
  }

  /** Every cell of the block, by rows: [{ rel, key, td }]. */
  function cellsOf(b) {
    const out = [];
    for (let r = b.top; r <= b.bottom; r++) {
      const row = [];
      for (let c = b.left; c <= b.right; c++) row.push(at(tdAt(r, c)));
      out.push(row);
    }
    return out;
  }
  function clearCells() {
    const b = block();
    if (!b) return;
    const cells = cellsOf(b).flat().filter((c) => c && !fixed(c.key) && page.typeOf(c.key) !== "checkbox");
    history.change(cells.map((c) => ({ rel: c.rel, key: c.key, value: null })));
  }

  // ------------------------------------------------ copy and paste
  /** A cell as text: a list's items by commas, a box true or false. */
  function textOf(cell) {
    const row = rowOf(cell.rel);
    if (!row) return "";
    const v = cell.key === "name" ? row.name : row.props[cell.key];
    if (v === null || v === undefined) return "";
    return Array.isArray(v) ? v.join(", ") : String(v);
  }
  const quoted = (t) => (/[\t\n\r"]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t);
  const tsv = (b) => cellsOf(b).map((row) => row.map((c) => quoted(c ? textOf(c) : "")).join("\t")).join("\n");
  /** Tab-separated text as rows of cells; a quoted cell may hold tabs and lines. */
  function parse(text) {
    const rows = [[]];
    let cell = "";
    let quote = false;
    const src = String(text).replace(/\r\n?/g, "\n").replace(/\n$/, "");
    for (let i = 0; i < src.length; i++) {
      const ch = src[i];
      if (quote) {
        if (ch === '"' && src[i + 1] === '"') (cell += '"'), i++;
        else if (ch === '"') quote = false;
        else cell += ch;
      } else if (ch === '"' && cell === "") quote = true;
      else if (ch === "\t") rows[rows.length - 1].push(cell), (cell = "");
      else if (ch === "\n") rows[rows.length - 1].push(cell), (cell = ""), rows.push([]);
      else cell += ch;
    }
    rows[rows.length - 1].push(cell);
    return rows;
  }
  /** Pasted from the block's corner on, as far as the table goes - one
   *  value fills the whole block; titles, formulas and values a column
   *  can't hold are passed over. */
  function paste(text) {
    const b = block();
    if (!b) return;
    const grid = parse(text);
    const one = grid.length === 1 && grid[0].length === 1;
    const bottom = one ? b.bottom : Math.min(trs().length - 1, b.top + grid.length - 1);
    const right = one ? b.right : Math.min(keys().length - 1, b.left + Math.max(...grid.map((r) => r.length)) - 1);
    const cells = [];
    for (let r = b.top; r <= bottom; r++)
      for (let c = b.left; c <= right; c++) {
        const cell = at(tdAt(r, c));
        const text = one ? grid[0][0] : (grid[r - b.top] || [])[c - b.left];
        if (!cell || text === undefined || fixed(cell.key)) continue;
        const value = valueOf(text, page.typeOf(cell.key));
        if (value !== undefined) cells.push({ rel: cell.rel, key: cell.key, value });
      }
    history.change(cells);
    anchor = at(tdAt(b.top, b.left));
    active = at(tdAt(bottom, right));
    paint();
    if (tdOf(active)) edit.waitOver(tdOf(active));
  }
  /** Through Textus's clipboard, as its text menu does (a page can't
   *  read the clipboard itself). */
  async function copy(cut) {
    const b = block();
    if (!b) return;
    editor.value = tsv(b);
    editor.select();
    await api.editText(editor, "copy");
    editor.value = "";
    if (cut) clearCells();
  }
  async function pasteFromClipboard() {
    pasting = true;
    editor.value = "";
    try {
      await api.editText(editor, "paste");
      paste(editor.value);
    } finally {
      editor.value = "";
      pasting = false;
    }
  }

  // -------------------------------------------------------- the keys
  const ARROWS = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
  editor.addEventListener("keydown", (e) => {
    if (edit.editing() || !active || e.isComposing || e.keyCode === 229) return;
    const mod = e.metaKey || e.ctrlKey;
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    let used = true;
    if (ARROWS[key] && !mod && !e.altKey) move(ARROWS[key][0], ARROWS[key][1], e.shiftKey);
    else if (key === "Tab") step(e.shiftKey ? -1 : 1);
    else if ((key === "Enter" || key === "F2") && !mod) activate(false);
    else if (key === " " && page.typeOf(active.key) === "checkbox") activate(false);
    else if (key === "Escape") anchor && (anchor.rel !== active.rel || anchor.key !== active.key) ? select(active) : clear();
    else if (key === "Backspace" || key === "Delete") clearCells();
    else if (mod && key === "a") {
      anchor = at(tdAt(0, 0));
      active = at(tdAt(trs().length - 1, keys().length - 1));
      paint();
    } else if (mod && (key === "c" || key === "x")) copy(key === "x");
    else if (mod && key === "v") pasteFromClipboard();
    else if (mod && key === "z") e.shiftKey ? history.redo() : history.undo();
    else if (mod && key === "y") history.redo();
    else used = false;
    if (used) e.preventDefault();
  });
  // Typed while a cell is selected: the edit starts with what was typed,
  // an input method's word too, in the field it was typed in.
  const typing = () => {
    if (edit.editing() || pasting || !active) return;
    const key = active.key;
    const type = page.typeOf(key);
    if (key !== "name" && (fixed(key) || ["checkbox", "select", "tags"].includes(type))) editor.value = "";
    else activate(true);
  };
  editor.addEventListener("input", typing);
  editor.addEventListener("compositionstart", typing);

  // ----------------------------------------------------- the pointer
  let dragging = false;
  body.addEventListener("mousedown", (e) => {
    const cell = at(e.target.closest(".tx-table tbody td"));
    if (!cell) return;
    // The focus stays in the field over the cell (a box in it too, which
    // toggles on its click); no text is chosen.
    if (!e.target.closest("a, button")) e.preventDefault();
    select(cell, e.shiftKey, true);
    dragging = e.button === 0;
  });
  body.addEventListener("mouseover", (e) => {
    if (!dragging) return;
    const cell = at(e.target.closest(".tx-table tbody td"));
    if (cell && active && (cell.rel !== active.rel || cell.key !== active.key)) select(cell, true, true);
  });
  window.addEventListener("mouseup", () => (dragging = false));
  // A click edits the cell pressed; not one that ended a drag or was made
  // with a key held. A checkbox's cell takes a double click beside its box,
  // so that a click near it changes nothing.
  body.addEventListener("click", (e) => {
    const cell = at(e.target.closest(".tx-table tbody td"));
    if (!cell || edit.editing() || e.shiftKey || e.metaKey || e.ctrlKey || e.altKey || e.target.closest("a, button, input")) return;
    if (page.typeOf(cell.key) === "checkbox") return;
    const same = (c) => c && c.rel === cell.rel && c.key === cell.key;
    if (same(active) && same(anchor)) activate(false);
  });
  body.addEventListener("dblclick", (e) => {
    const cell = at(e.target.closest(".tx-table tbody td"));
    if (!cell || page.typeOf(cell.key) !== "checkbox" || e.target.closest("a, button, input")) return;
    select(cell, false, true);
    activate(false);
  });
  body.addEventListener("click", (e) => {
    const box = e.target.closest(".tx-table tbody td input.ui-check");
    const cell = box && at(box.closest("td"));
    if (!cell || fixed(cell.key)) return;
    e.preventDefault();
    select(cell, false, true);
    activate(false);
  });
  // Reached by Tab from the page: the cell selected.
  body.addEventListener("focusin", (e) => {
    const cell = e.target.matches(".tx-table tbody td") && at(e.target);
    if (cell) select(cell);
  });
  // A click anywhere else lets the selection go.
  document.addEventListener("mousedown", (e) => {
    if (active && !e.target.closest(".tx-table tbody, .cell-editor, .date-pop")) clear();
  }, true);

  return { restore, clear, select, active: () => active };
};
