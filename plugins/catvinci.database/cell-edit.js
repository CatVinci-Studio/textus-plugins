// A database table's cells edited in place: the cell itself is the field,
// a square ring on its grid lines (.editing); Enter or leaving keeps, Esc
// drops, Tab and Shift+Tab keep and go on to the next or the previous
// cell. view.js makes it; loaded before it.
window.databaseCellEdit = function (page) {
  "use strict";
  const { el, render, isFormula, DATE, dateInput } = page;

  /** `td` as a field holding `value`; `commit(text)` on Enter, Tab or
   *  leaving, Esc drops it. A table's cell is the field itself: a square
   *  ring on its grid lines, the text where it was (.editing). */
  function editInline(td, value, kind, commit) {
    const text = value === undefined || value === null ? "" : String(value);
    const inCell = td.tagName === "TD";
    const cls = inCell ? "cell-field" : "tx-inline-input cell-input";
    const input = kind === "date" ? dateInput({ class: cls, value: text }) : el("input", { type: kind, class: cls, value: text });
    let done = false;
    // What the cell showed, back as it was when nothing changed: the table
    // isn't drawn anew under a click on the next cell.
    const was = { children: [...td.childNodes], title: td.getAttribute("title"), row: !!td.closest("tr[data-rel]") };
    page.setEditing(true);
    const finish = (keep) => {
      if (done) return;
      done = true;
      page.setEditing(false);
      if (closing === finish) closing = null;
      td.classList.remove("editing");
      const typed = input.value.trim();
      // Not a date: the cell keeps what it had.
      const valid = kind !== "date" || typed === "" || DATE.test(typed);
      const changed = keep && valid && typed !== String(value ?? "");
      if (changed) {
        commit(typed);
        // What was typed, until the rows come back with it.
        if (inCell && !page.isStale()) td.replaceChildren(typed);
      }
      if (page.isStale() || (!changed && !(inCell && was.row))) render();
      else if (!changed) {
        td.replaceChildren(...was.children);
        if (was.title !== null) td.setAttribute("title", was.title);
      }
    };
    closing = finish;
    // Tab and Shift+Tab: kept, and on to the next or the previous cell.
    if (inCell)
      input.addEventListener("keydown", (e) => {
        if (e.key !== "Tab" || e.isComposing) return;
        const at = cellOf(td);
        e.preventDefault();
        finish(true);
        if (at) toCell(at, e.shiftKey ? -1 : 1);
      });
    window.inlineField(input, finish);
    if (inCell) {
      // The whole value is in the field: no tooltip over it.
      td.removeAttribute("title");
      td.classList.add("editing");
    }
    td.replaceChildren(input);
    input.focus();
    if (kind === "text" || kind === "date") input.select();
    if (input.openMonth) input.openMonth();
  }

  /** The edit under way, to keep as the page closes. */
  let closing = null;
  /** A cell's row and column, to find it again after the table is drawn anew. */
  function cellOf(td) {
    const tr = td.closest("tr[data-rel]");
    return tr ? { rel: tr.dataset.rel, key: td.dataset.key } : null;
  }
  /** The cell `step` cells on from `at`, row by row: edited if it is typed
   *  in, else given the focus (a select, a box, a formula). */
  function toCell(at, step) {
    const cells = [...document.querySelectorAll(".tx-table tbody tr[data-rel] td[data-key]")];
    const i = cells.findIndex((c) => c.dataset.key === at.key && c.closest("tr").dataset.rel === at.rel);
    const next = i < 0 ? null : cells[i + step];
    if (!next) return;
    next.focus();
    if (next.matches(".title, .cell-text, .cell-number, .cell-date, .cell-url") && !isFormula(next.dataset.key)) next.click();
  }

  /** Keeps what is being typed (the page is closing). */
  const closeEdit = () => closing && closing(true);

  return { editInline, closeEdit };
};
