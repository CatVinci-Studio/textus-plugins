// A database table's undo and redo: each change made in the view - a cell
// typed in, cells cleared or pasted - kept as a step of cells, each with
// its value before and after. A step undone sets back only the cells that
// still hold what it set: one changed since, in the note or by anyone
// else, is left as it is. view.js makes it; loaded before it.
window.databaseHistory = function (page) {
  "use strict";
  const done = [];
  const undone = [];
  /** Steps kept, the oldest let go past it. */
  const MOST = 100;
  const same = (a, b) => JSON.stringify(a === undefined ? null : a) === JSON.stringify(b === undefined ? null : b);
  /** A cell's value as the page has it now, in a box; null if its row is gone. */
  function now(rel, key) {
    const row = page.data.rows.find((r) => r.rel === rel);
    return row ? { value: row.props[key] } : null;
  }
  /** The step just written and which of its values it wrote, to take the
   *  values the notes hold once they come back ("05" saved as 5). */
  let written = null;

  /** `cells` ({ rel, key, value }) set, as one step. */
  function change(cells) {
    const step = [];
    for (const c of cells) {
      const at = now(c.rel, c.key);
      if (at && !same(at.value, c.value)) step.push({ rel: c.rel, key: c.key, before: at.value, after: c.value });
    }
    if (!step.length) return;
    page.setCells(step.map((c) => ({ rel: c.rel, key: c.key, value: c.after })));
    done.push(step);
    if (done.length > MOST) done.shift();
    undone.length = 0;
    written = { step, side: "after" };
  }

  /** The last step of `from` set back (`back`) or again, onto `to`: only
   *  its cells still as it left them. A step with none left is dropped. */
  function move(from, to, back) {
    while (from.length) {
      const step = from.pop().filter((c) => {
        const at = now(c.rel, c.key);
        return at && same(at.value, back ? c.after : c.before);
      });
      if (!step.length) continue;
      page.setCells(step.map((c) => ({ rel: c.rel, key: c.key, value: back ? (c.before === undefined ? null : c.before) : c.after })));
      to.push(step);
      written = { step, side: back ? "before" : "after" };
      return true;
    }
    return false;
  }

  /** The rows came back: the step just written takes their values. */
  function settle() {
    if (!written) return;
    for (const c of written.step) {
      const at = now(c.rel, c.key);
      if (at) c[written.side] = at.value;
    }
    written = null;
  }

  function clear() {
    done.length = 0;
    undone.length = 0;
    written = null;
  }

  return {
    change,
    undo: () => move(done, undone, true),
    redo: () => move(undone, done, false),
    settle,
    clear,
  };
};
