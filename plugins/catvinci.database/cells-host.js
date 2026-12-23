// Cells a database's page set, written to its notes' front matter: each
// note once, however many of its cells changed (a paste, cells cleared, an
// undo), every note tried even when one fails. host.js uses it; loaded
// before it.

/* exported writeCells */
/** `cells` ({ rel, key, value }) under `root`; an empty value takes the
 *  property away. `join` makes a note's path. */
async function writeCells(files, join, root, cells) {
  const byNote = new Map();
  for (const c of cells || []) {
    if (!c || typeof c.rel !== "string" || typeof c.key !== "string") continue;
    if (!byNote.has(c.rel)) byNote.set(c.rel, []);
    byNote.get(c.rel).push(c);
  }
  const empty = (v) => v === null || v === undefined || v === "" || (Array.isArray(v) && !v.length);
  const failed = [];
  for (const [rel, changes] of byNote) {
    try {
      await files.frontmatter.update(join(root, rel), (fm) => {
        for (const c of changes) {
          if (empty(c.value)) delete fm[c.key];
          else fm[c.key] = c.value;
        }
      });
    } catch (err) {
      failed.push(err);
    }
  }
  if (failed.length) throw failed[0];
}
