// The rows just made in a database's view, kept where they were made: after
// the last row shown then, over and above how many the view shows. The host
// says which they are (made-host.js) for as long as they stay. view.js makes
// it; loaded before it.
window.databaseMade = function () {
  "use strict";
  /** Where each was made: how many other rows come before it, by its id and
   *  its list (a board's lane; "" elsewhere). */
  const at = new Map();
  let rels = new Set();
  const relOf = (x) => (typeof x === "string" ? x : x.rel);

  /** `list` (rows, or their paths) with those of `made` in their places,
   *  one seen first now after the first `cap` others. */
  function place(list, made, cap, lane) {
    const others = list.filter((x) => !rels.has(relOf(x)));
    const mine = [];
    for (const m of made) {
      const x = list.find((r) => relOf(r) === m.rel);
      if (!x) continue;
      const key = m.id + "\n" + lane;
      if (!at.has(key)) at.set(key, Math.min(cap, others.length));
      mine.push({ x, before: Math.min(at.get(key), others.length) });
    }
    mine.sort((a, b) => a.before - b.before);
    mine.forEach((m, i) => others.splice(m.before + i, 0, m.x));
    return others;
  }

  /** `data` as it is drawn, its view showing `cap` rows of a list. */
  function arrange(data, cap) {
    const made = data.made || [];
    rels = new Set(made.map((m) => m.rel));
    if (!made.length) at.clear();
    if (!made.length || !data.rows) return data;
    return Object.assign({}, data, {
      rows: place(data.rows, made, cap, ""),
      groups: (data.groups || []).map((g) => Object.assign({}, g, { rels: place(g.rels, made, cap, g.value) })),
    });
  }

  return {
    arrange,
    /** How many of `list` were just made: shown beside the view's own. */
    count: (list) => list.filter((x) => rels.has(relOf(x))).length,
  };
};
