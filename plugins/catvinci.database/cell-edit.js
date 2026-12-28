// A database table's cell editor: one field floated over the cell it
// edits (float.js), as wide as the cell or wider for a longer value,
// wrapping and growing down as it is typed in, never cut by the table's
// scroller. While a cell is only selected the same field waits unseen over
// it and takes the keys (grid.js reads them): a letter typed, or an input
// method's first key, starts the edit in it with nothing lost. Enter or
// leaving keeps, Esc drops. view.js makes it; loaded before it.
window.databaseCellEdit = function (page) {
  "use strict";
  const { el, DATE, picker } = page;
  const editor = el("textarea", { class: "cell-editor sink", rows: "1", spellcheck: "false", "aria-hidden": "true", tabindex: "-1" });
  document.body.append(editor);
  /** The cell the field is over, and the edit under way in it. */
  let cell = null;
  let edit = null;
  let unfollow = null;

  const measure = document.createElement("canvas").getContext("2d");
  /** How wide `text` is in the field's type. */
  function textWidth(text) {
    const style = getComputedStyle(editor);
    measure.font = style.fontWeight + " " + style.fontSize + " " + style.fontFamily;
    return Math.max(0, ...text.split("\n").map((line) => measure.measureText(line).width));
  }

  /** Where the text of `td` starts, from the cell's own edge (page px):
   *  the field's text is put exactly there, so nothing moves as it opens. */
  function textAt(td, style) {
    const node = td.querySelector(".name") || td;
    const text = [...node.childNodes].find((n) => n.nodeType === 3 && n.data.trim());
    const box = td.getBoundingClientRect();
    const zoom = window.databaseFloat.zoomOf(td);
    const line = parseFloat(style.lineHeight) || parseFloat(style.fontSize) * 1.5;
    if (!text) return { left: parseFloat(style.paddingLeft), top: Math.max(0, (td.offsetHeight - line) / 2), line };
    const range = document.createRange();
    range.selectNodeContents(text);
    const glyphs = range.getBoundingClientRect();
    // The line box's top: the glyphs sit in the middle of its leading.
    const top = (glyphs.top - box.top) / zoom - (line - glyphs.height / zoom) / 2;
    return { left: (glyphs.left - box.left) / zoom, top: Math.max(0, top), line };
  }

  /** The editor's size now, in page px, so following a scroll reads none. */
  let size = { wide: 0, tall: 0 };
  /** The field laid over `td`: its type and inner margins, the text where
   *  the cell has it; wider than the cell for a longer value, up to the
   *  page's width, then wrapping and growing down. The title's room for
   *  its open button isn't kept while it is edited. Read first, then
   *  written, then read once for its height: two layouts in all. */
  function layOver(td) {
    const style = getComputedStyle(td);
    const at = textAt(td, style);
    const cellWide = td.offsetWidth;
    const cellTall = td.offsetHeight;
    const zoom = window.databaseFloat.zoomOf(td);
    const font = parseFloat(style.fontSize);
    for (const p of ["fontFamily", "fontSize", "fontWeight", "lineHeight", "letterSpacing", "fontFeatureSettings"]) editor.style[p] = style[p];
    editor.style.lineHeight = at.line + "px";
    editor.style.paddingLeft = editor.style.paddingRight = at.left + "px";
    editor.style.paddingTop = at.top + "px";
    editor.style.paddingBottom = Math.max(0, cellTall - at.top - at.line) + "px";
    const most = Math.max(cellWide, Math.min(window.innerWidth / zoom, font * 32));
    const want = textWidth(editor.value) + 2 * at.left + font;
    const wide = Math.min(most, Math.max(cellWide, want));
    editor.style.width = wide + "px";
    editor.style.height = "auto";
    editor.style.maxHeight = window.innerHeight / zoom + "px";
    const tall = Math.max(cellTall, editor.scrollHeight);
    editor.style.height = tall + "px";
    size = { wide, tall };
    window.databaseFloat.place(editor, td, { cover: true, size });
  }
  /** The field, unseen, at the start of `td`'s text: one rectangle read and
   *  a transform written, no layout - the selection moves at the pointer's
   *  pace. An input method's words open there. */
  function sinkOver(td) {
    const box = td.getBoundingClientRect();
    const zoom = window.databaseFloat.zoomOf(td);
    editor.style.transform = "translate(" + box.left / zoom + "px, " + box.top / zoom + "px)";
  }
  /** As the rows scroll (once a frame): the field goes with its cell, and
   *  out of sight with it. */
  const again = () => {
    if (!cell || !cell.isConnected) return;
    const body = document.getElementById("body").getBoundingClientRect();
    const at = cell.getBoundingClientRect();
    const hidden = at.bottom < body.top || at.top > body.bottom;
    if (editor.style.visibility !== (hidden ? "hidden" : "")) editor.style.visibility = hidden ? "hidden" : "";
    if (edit) window.databaseFloat.place(editor, cell, { cover: true, size });
    else sinkOver(cell);
  };

  // A key pressed while the cell is only selected: the field is on it
  // first, at once - an input method places its words by the field as its
  // first key goes down, before the next frame would move it.
  editor.addEventListener("keydown", () => {
    if (!edit && cell && cell.isConnected) sinkOver(cell);
  }, true);

  /** The field over `td`, unseen, holding the keys while it is selected. */
  function waitOver(td) {
    if (edit) return;
    cell = td;
    if (!editor.classList.contains("sink")) editor.classList.add("sink");
    if (editor.value) editor.value = "";
    sinkOver(td);
    if (!unfollow) unfollow = window.databaseFloat.follow(again, editor);
    if (document.activeElement !== editor) editor.focus({ preventScroll: true });
  }
  /** No cell selected: the field put away. */
  function away() {
    if (edit) edit.finish(true);
    cell = null;
    if (unfollow) unfollow();
    unfollow = null;
    editor.classList.add("sink");
    editor.value = "";
    if (document.activeElement === editor) editor.blur();
  }

  /** `td` edited: its `value` in the field, or `typed` (the keys that
   *  started it, already in the field); `commit(text)` when kept and
   *  changed, then `done(kept, how)` - "tab", "back" (Shift+Tab), "enter",
   *  "escape" or "blur". */
  function editCell(td, value, kind, commit, done, typed) {
    if (edit) edit.finish(true);
    cell = td;
    const text = value === undefined || value === null ? "" : String(value);
    if (!typed) editor.value = text;
    editor.classList.remove("sink");
    editor.removeAttribute("aria-hidden");
    td.classList.add("editing");
    page.setEditing(true);
    const stop = new AbortController();
    // The month goes by the cell, not by the field over it.
    editor.anchor = td;
    const month = kind === "date" ? picker(editor, { signal: stop.signal, byHand: true }) : null;
    const finish = (keep, how) => {
      if (edit !== state) return;
      edit = null;
      stop.abort();
      td.classList.remove("editing");
      editor.classList.add("sink");
      editor.setAttribute("aria-hidden", "true");
      for (const p of ["width", "height", "paddingTop", "paddingBottom", "paddingLeft", "paddingRight"]) editor.style[p] = "";
      // One line: what was pasted across lines is one too.
      const typedText = editor.value.replace(/\s*\n\s*/g, " ").trim();
      editor.value = "";
      page.setEditing(false);
      const valid = (kind !== "date" || typedText === "" || DATE.test(typedText)) && (kind !== "number" || typedText === "" || isFinite(Number(typedText)));
      const changed = keep && valid && typedText !== text;
      if (changed) commit(typedText);
      done(changed, how || (keep ? "blur" : "escape"));
    };
    const state = { finish, td };
    edit = state;
    layOver(td);
    if (!unfollow) unfollow = window.databaseFloat.follow(again, editor);
    editor.focus({ preventScroll: true });
    // Its start in sight, the whole value chosen to type over. Typed, the
    // caret stays after what was typed (an input method may be mid-word).
    openedAt = typed ? 0 : performance.now();
    if (!typed) {
      editor.setSelectionRange(0, editor.value.length, "backward");
      editor.scrollTop = 0;
    }
    if (month) month();
  }

  editor.addEventListener("input", () => {
    if (edit) layOver(edit.td);
  });
  // A double click's second press lands on the field its first one opened:
  // the whole value stays chosen, not one word of it.
  const DOUBLE_MS = 500;
  let openedAt = 0;
  editor.addEventListener("mousedown", (e) => {
    if (edit && openedAt && e.button === 0 && performance.now() - openedAt < DOUBLE_MS) e.preventDefault();
  });
  // Ending the edit, the key is spent: the selection's keys (grid.js) don't
  // take it again.
  editor.addEventListener("keydown", (e) => {
    if (!edit || e.isComposing || e.keyCode === 229) return;
    const how = { Escape: "escape", Enter: "enter", Tab: e.shiftKey ? "back" : "tab" }[e.key];
    if (!how) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    edit.finish(how !== "escape", how);
  });
  // Leaving keeps, unless Textus's text menu is open over it.
  editor.addEventListener("blur", () => {
    if (edit && !editor.hasAttribute("data-menu-open")) edit.finish(true, "blur");
  });

  // ------------------------------------------------- outside the table
  /** `holder` (a new card's title, a draft row's) as a field in place,
   *  holding `value`; `commit(text)` on Enter or leaving, Esc drops. */
  function editInline(holder, value, kind, commit) {
    const text = value === undefined || value === null ? "" : String(value);
    const inCell = holder.tagName === "TD";
    const input = el("input", { type: kind, class: inCell ? "cell-field" : "tx-inline-input cell-input", value: text });
    let done = false;
    page.setEditing(true);
    const finish = (keep) => {
      if (done) return;
      done = true;
      page.setEditing(false);
      if (closing === finish) closing = null;
      holder.classList.remove("editing");
      const typed = input.value.trim();
      if (keep && typed !== text) commit(typed);
      page.refresh(true);
    };
    closing = finish;
    window.inlineField(input, finish);
    if (inCell) holder.classList.add("editing");
    holder.replaceChildren(input);
    input.focus();
  }
  /** The edit in place under way, to keep as the page closes. */
  let closing = null;

  /** Keeps what is being typed (the page is closing). */
  const closeEdit = () => {
    if (edit) edit.finish(true, "blur");
    if (closing) closing(true);
  };

  return {
    editor, editCell, editInline, waitOver, away, closeEdit,
    editing: () => !!edit,
    over: () => cell,
  };
};
