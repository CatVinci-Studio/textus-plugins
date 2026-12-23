// The rows a database's reader made in the view in front, which it goes on
// showing where they were made - whatever its sort, its filters or how many
// rows it shows - until its rules change, all rows are asked for or the
// page is opened again. As Notion does: a new row has none of the values
// the view sorts and filters by yet, and would be gone as soon as it is
// named. snapshot-host.js draws them, made.js (the page's) places them;
// loaded before host.js.

/* exported madeRows */
function madeRows() {
  let rules = null;
  let list = [];
  let count = 0;
  const drop = (rel) => (list = list.filter((m) => m.rel !== rel));
  return {
    /** The note at `rel` is about to be made: before it is, so that no
     *  drawing has it and doesn't know. */
    add(rel) {
      drop(rel);
      list.push({ id: ++count, rel });
    },
    drop,
    clear: () => (list = []),
    /** A note or folder renamed or moved: the rows in it stay theirs. */
    moved(from, to) {
      if (!from || !to) return;
      const at = (rel) => (rel === from ? to : rel.startsWith(from + "/") ? to + rel.slice(from.length) : rel);
      list = list.map((m) => ({ id: m.id, rel: at(m.rel) }));
    },
    /** The rows made under `now`, what decides the view's rows and their
     *  order: `{ id, rel }` each, none once that has changed. */
    under(now) {
      const text = JSON.stringify(now);
      if (rules !== null && rules !== text) list = [];
      rules = text;
      return list.slice();
    },
  };
}
