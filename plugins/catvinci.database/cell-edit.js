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

  /** The field laid over `td`: its type and inner margins, the text where
   *  the cell has it; wider than the cell for a longer value, up to the
   *  page's width, then wrapping and growing down. The title's room for
   *  its open button isn't kept while it is edited. */
  function layOver(td) {
    const style = getComputedStyle(td);
    for (const p of ["fontFamily", "fontSize", "fontWeight", "lineHeight", "letterSpacing"]) editor.style[p] = style[p];
    const side = style.paddingLeft;
    editor.style.paddingLeft = editor.style.paddingRight = side;
    const line = parseFloat(style.lineHeight) || parseFloat(style.fontSize) * 1.5;
    const pad = Math.max(0, (td.offsetHeight - line) / 2);
    editor.style.paddingTop = editor.style.paddingBottom = pad + "px";
    const zoom = window.databaseFloat.zoomOf(td);
    const room = window.innerWidth / zoom;
    const most = Math.max(td.offsetWidth, Math.min(room, parseFloat(style.fontSize) * 32));
    const want = textWidth(editor.value) + 2 * parseFloat(side) + parseFloat(style.fontSize);
    editor.style.width = Math.min(most, Math.max(td.offsetWidth, want)) + "px";
    editor.style.height = "auto";
    editor.style.maxHeight = window.innerHeight / zoom + "px";
    editor.style.height = Math.max(td.offsetHeight, editor.scrollHeight) + "px";
    window.databaseFloat.place(editor, td, { cover: true });
  }
  const again = () => {
    if (!cell || !cell.isConnected) return;
    // Scrolled out of the table's sight: the field goes out of it too.
    const body = document.getElementById("body").getBoundingClientRect();
    const at = cell.getBoundingClientRect();
    editor.style.visibility = at.bottom < body.top || at.top > body.bottom ? "hidden" : "";
    layOver(cell);
  };

  /** The field over `td`, unseen, holding the keys while it is selected. */
  function waitOver(td) {
    if (edit) return;
    cell = td;
    editor.classList.add("sink");
    editor.value = "";
    layOver(td);
    if (!unfollow) unfollow = window.databaseFloat.follow(again);
    editor.focus({ preventScroll: true });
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
    if (!unfollow) unfollow = window.databaseFloat.follow(again);
    editor.focus({ preventScroll: true });
    // Its start in sight, the whole value chosen to type over. Typed, the
    // caret stays after what was typed (an input method may be mid-word).
    if (!typed) {
      editor.setSelectionRange(0, editor.value.length, "backward");
      editor.scrollTop = 0;
    }
    if (month) month();
  }

  editor.addEventListener("input", () => {
    if (edit) layOver(edit.td);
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
