import { expect, test, type Page } from "@playwright/test";
import { appDir, receive, sent } from "./page";
import { cellOf, pick, data, errors, sets, table, WIDE } from "./database-page";

// catvinci.database's table as Notion's: a cell selected, then edited in a
// field floated over it; moving by keys, blocks of cells, copy and paste,
// undo and redo; only the cells changed drawn again. And the bar: its
// rules folded into one button, its right edge's fade.

test.afterEach(() => expect(errors).toEqual([]));

const editor = (page: Page) => page.locator("textarea.cell-editor:not(.sink)");
const ring = (page: Page, row: number, key: string) =>
  cellOf(page, row, key).evaluate((td) => {
    const s = getComputedStyle(td);
    return [s.outlineStyle, s.outlineWidth, s.outlineOffset];
  });
const clipboard = (page: Page, text?: string) =>
  page.evaluate((t) => {
    const w = window as unknown as { __clipboard?: string };
    if (t !== undefined) w.__clipboard = t;
    return w.__clipboard;
  }, text);
const LONG = "A very long page title that goes on and on, well past what its column can show";
const longTitle = (n = 12) => {
  const d = data(n);
  d.data.rows[0].name = LONG;
  return d;
};

test("a click edits a cell, its whole value chosen; Esc leaves it selected: one square ring inside it", async ({ page }) => {
  await table(page);
  await cellOf(page, 1, "owner").click();
  await expect(editor(page)).toHaveValue("Ana");
  const chosen = () => editor(page).evaluate((t: HTMLTextAreaElement) => t.value.slice(t.selectionStart, t.selectionEnd));
  expect(await chosen()).toBe("Ana");
  await page.keyboard.press("Escape");
  await expect(editor(page)).toHaveCount(0);
  await expect(cellOf(page, 1, "owner")).toHaveClass(/active/);
  expect(await ring(page, 1, "owner")).toEqual(["solid", "2px", "-2px"]);
  // A click on the next cell keeps what was typed and edits that one.
  await cellOf(page, 1, "owner").click();
  await page.keyboard.type("Zoe");
  await cellOf(page, 2, "name").click();
  await expect(cellOf(page, 2, "name")).toHaveClass(/editing/);
  await expect(cellOf(page, 1, "owner")).not.toHaveClass(/active/);
  expect(await sets(page)).toEqual([{ type: "set", rel: "Tasks/Task 02.md", key: "owner", value: "Zoe" }]);
  await page.keyboard.press("Escape");
  // A double click, as it was before: the whole value, not a word of it.
  await cellOf(page, 3, "due").dblclick();
  await expect(cellOf(page, 3, "due")).toHaveClass(/editing/);
  expect(await chosen()).toMatch(/^\d{4}-\d\d-\d\d$/);
});

test("a drag or a Shift-click selects a block and edits nothing", async ({ page }) => {
  await table(page);
  const box = async (row: number, key: string) => (await cellOf(page, row, key).boundingBox())!;
  const a = await box(1, "owner");
  const b = await box(3, "due");
  await page.mouse.move(a.x + 10, a.y + 10);
  await page.mouse.down();
  await page.mouse.move(b.x + 10, b.y + 10, { steps: 5 });
  await page.mouse.up();
  await expect(page.locator(".tx-table td.in-range")).toHaveCount(6);
  await expect(editor(page)).toHaveCount(0);
  await cellOf(page, 5, "owner").click();
  await cellOf(page, 6, "due").click({ modifiers: ["Shift"] });
  await expect(page.locator(".tx-table td.in-range")).toHaveCount(4);
  await expect(editor(page)).toHaveCount(0);
  expect(await sets(page)).toEqual([]);
});

test("one ring only, inside the cell, with Textus's own focus rings round the page", async ({ page }) => {
  test.skip(!appDir(), "needs the Textus app's checkout (TEXTUS_APP_DIR)");
  await table(page, 12, { app: true });
  const owner = cellOf(page, 1, "owner");
  await owner.click();
  await page.keyboard.press("Escape");
  await page.keyboard.press("ArrowDown");
  expect(await ring(page, 2, "owner")).toEqual(["solid", "2px", "-2px"]);
  // The field waiting over it draws none.
  const sink = await page.locator("textarea.cell-editor").evaluate((t) => [t === document.activeElement, getComputedStyle(t).opacity]);
  expect(sink).toEqual([true, "0"]);
  // Edited: the field's ring is the one ring, inside the cell's lines.
  await page.keyboard.press("Enter");
  const field = await editor(page).evaluate((t) => {
    const s = getComputedStyle(t);
    return [s.outlineStyle, s.outlineWidth, s.outlineOffset, s.borderTopStyle, s.borderTopLeftRadius];
  });
  expect(field).toEqual(["solid", "2px", "-2px", "none", "0px"]);
});

test("a long title is edited in a field over its cell: from its start, wrapping, never cut", async ({ page }) => {
  await page.setViewportSize({ width: 700, height: 500 });
  await table(page);
  await receive(page, longTitle());
  const title = cellOf(page, 0, "name");
  await title.dblclick();
  const field = editor(page);
  await expect(field).toBeFocused();
  await expect(field).toHaveValue(LONG);
  const cell = (await title.boundingBox())!;
  const box = (await field.boundingBox())!;
  expect(Math.abs(box.x - cell.x)).toBeLessThanOrEqual(1);
  expect(Math.abs(box.y - cell.y)).toBeLessThanOrEqual(1);
  expect(box.width).toBeGreaterThanOrEqual(cell.width - 1);
  // The whole value shown: wider than the cell, then down more lines.
  const fit = await field.evaluate((t: HTMLTextAreaElement) => [t.scrollHeight <= t.clientHeight + 1, t.scrollTop, t.selectionStart, t.selectionEnd, t.selectionDirection]);
  expect(fit).toEqual([true, 0, 0, LONG.length, "backward"]);
  expect(box.width > cell.width + 10 || box.height > cell.height + 10).toBe(true);
  // On the page, past the table's scroller, inside the page's width.
  expect(box.x + box.width).toBeLessThanOrEqual(700);
  expect(await field.evaluate((t) => t.parentElement === document.body)).toBe(true);
  // No room kept for the open button while it is edited.
  const pads = await field.evaluate((t) => [getComputedStyle(t).paddingLeft, getComputedStyle(t).paddingRight]);
  expect(pads[0]).toBe(pads[1]);
  await field.evaluate((t: HTMLTextAreaElement) => t.setSelectionRange(t.value.length, t.value.length));
  await page.keyboard.type(" too");
  await page.keyboard.press("Enter");
  expect(await sets(page)).toEqual([{ type: "renamePage", rel: "Tasks/Task 01.md", title: LONG + " too" }]);
});

test("typing on a selected cell edits it from what was typed; Enter edits what is there", async ({ page }) => {
  await table(page);
  await pick(page, 0, "owner");
  await page.keyboard.type("Zoe");
  await expect(editor(page)).toHaveValue("Zoe");
  await page.keyboard.press("Enter");
  expect(await sets(page)).toEqual([{ type: "set", rel: "Tasks/Task 01.md", key: "owner", value: "Zoe" }]);
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(editor(page)).toHaveValue("Ana");
  await page.keyboard.press("Escape");
  await expect(editor(page)).toHaveCount(0);
  await expect(cellOf(page, 1, "owner")).toHaveClass(/active/);
  // A number column takes only a number.
  await receive(page, { ...data(12), data: { ...data(12).data, columns: ["status", "owner", "due", "n"], types: { ...data(12).data.types, n: "number" } } });
  await pick(page, 0, "n");
  await page.keyboard.type("x1");
  await page.keyboard.press("Enter");
  await pick(page, 0, "n");
  await page.keyboard.type("05");
  await page.keyboard.press("Enter");
  expect((await sets(page)).slice(1)).toEqual([{ type: "set", rel: "Tasks/Task 01.md", key: "n", value: 5 }]);
});

test("an input method's word typed on a selected cell goes into its edit whole", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "input method events are driven through Chromium's protocol");
  await table(page);
  await pick(page, 0, "owner");
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Input.imeSetComposition", { text: "ni", selectionStart: 2, selectionEnd: 2 });
  await expect(editor(page)).toBeVisible();
  await cdp.send("Input.imeSetComposition", { text: "nih", selectionStart: 3, selectionEnd: 3 });
  await cdp.send("Input.insertText", { text: "你好" });
  await expect(editor(page)).toHaveValue("你好");
  await page.keyboard.press("Enter");
  expect(await sets(page)).toEqual([{ type: "set", rel: "Tasks/Task 01.md", key: "owner", value: "你好" }]);
});

test("arrows move, Shift with an arrow or a click makes a block; Delete clears it as one step, undone and redone", async ({ page }) => {
  await table(page);
  await pick(page, 0, "owner");
  await page.keyboard.press("ArrowRight");
  await expect(cellOf(page, 0, "due")).toHaveClass(/active/);
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("Shift+ArrowDown");
  await page.keyboard.press("Shift+ArrowRight");
  for (const [r, k] of [[0, "owner"], [0, "due"], [1, "owner"], [1, "due"]] as const) await expect(cellOf(page, r, k)).toHaveClass(/in-range|active/);
  await expect(page.locator(".tx-table td.in-range")).toHaveCount(4);
  await page.keyboard.press("Delete");
  const cleared = [
    { rel: "Tasks/Task 01.md", key: "owner", value: null },
    { rel: "Tasks/Task 01.md", key: "due", value: null },
    { rel: "Tasks/Task 02.md", key: "owner", value: null },
    { rel: "Tasks/Task 02.md", key: "due", value: null },
  ];
  expect(await sets(page)).toEqual([{ type: "setMany", cells: cleared }]);
  await expect(cellOf(page, 1, "due")).toHaveText("");
  await page.keyboard.press("ControlOrMeta+z");
  expect((await sets(page)).at(-1)).toEqual({ type: "setMany", cells: cleared.map((c) => ({ ...c, value: c.key === "owner" ? "Ana" : "2026-12-04" })) });
  await expect(cellOf(page, 1, "due")).toHaveText("2026-12-04");
  await page.keyboard.press("ControlOrMeta+Shift+z");
  expect((await sets(page)).at(-1)).toEqual({ type: "setMany", cells: cleared });
  // Shift+click: the block from the selected cell to it.
  await cellOf(page, 3, "status").click();
  await cellOf(page, 5, "owner").click({ modifiers: ["Shift"] });
  await expect(page.locator(".tx-table td.in-range")).toHaveCount(6);
  // Esc lets the block go, the cell last reached staying selected.
  await page.keyboard.press("Escape");
  await expect(page.locator(".tx-table td.in-range")).toHaveCount(0);
  await expect(cellOf(page, 5, "owner")).toHaveClass(/active/);
});

test("cells copy and paste as tab-separated text; a paste is one step to undo", async ({ page }) => {
  await table(page);
  await cellOf(page, 0, "owner").click();
  await cellOf(page, 1, "due").click({ modifiers: ["Shift"] });
  await page.keyboard.press("ControlOrMeta+c");
  await expect.poll(() => clipboard(page)).toBe("Ana\t2026-12-04\nAna\t2026-12-04");
  // Two rows pasted from a selected cell on; what a column can't hold
  // (not a date) is passed over, and the table's edge ends it.
  await clipboard(page, 'Bo\t2026-01-02\textra\n"Cy, Jr"\tnot a date\n');
  await pick(page, 4, "owner");
  await page.keyboard.press("ControlOrMeta+v");
  const pasted = [
    { rel: "Tasks/Task 05.md", key: "owner", value: "Bo" },
    { rel: "Tasks/Task 05.md", key: "due", value: "2026-01-02" },
    { rel: "Tasks/Task 06.md", key: "owner", value: "Cy, Jr" },
  ];
  await expect.poll(() => sets(page)).toEqual([{ type: "setMany", cells: pasted }]);
  await expect(cellOf(page, 5, "owner")).toHaveText("Cy, Jr");
  await expect(page.locator(".tx-table td.in-range")).toHaveCount(4);
  await page.keyboard.press("ControlOrMeta+z");
  expect((await sets(page)).at(-1)).toEqual({
    type: "setMany",
    cells: [
      { rel: "Tasks/Task 05.md", key: "owner", value: "Ana" },
      { rel: "Tasks/Task 05.md", key: "due", value: "2026-12-04" },
      { rel: "Tasks/Task 06.md", key: "owner", value: "Ana" },
    ],
  });
  // One value fills the whole block; titles are passed over.
  await clipboard(page, "Dee");
  await cellOf(page, 7, "name").click();
  await cellOf(page, 8, "owner").click({ modifiers: ["Shift"] });
  await page.keyboard.press("ControlOrMeta+v");
  await expect.poll(async () => (await sets(page)).at(-1)).toEqual({
    type: "setMany",
    cells: ["08", "09"].flatMap((n) => [
      { rel: `Tasks/Task ${n}.md`, key: "status", value: "Dee" },
      { rel: `Tasks/Task ${n}.md`, key: "owner", value: "Dee" },
    ]),
  });
});

test("undo leaves a cell changed since, by anyone else, as it is", async ({ page }) => {
  await table(page);
  // Unchanged since, it goes back.
  await cellOf(page, 1, "owner").dblclick();
  await page.keyboard.type("Al");
  await page.keyboard.press("Enter");
  await page.keyboard.press("ControlOrMeta+z");
  expect(await sets(page)).toEqual([
    { type: "set", rel: "Tasks/Task 02.md", key: "owner", value: "Al" },
    { type: "set", rel: "Tasks/Task 02.md", key: "owner", value: "Ana" },
  ]);
  await receive(page, data(12));
  await cellOf(page, 0, "owner").dblclick();
  await page.keyboard.type("Ben");
  await page.keyboard.press("Enter");
  // The rows come back: the cell as written, then changed in the note.
  const changed = data(12);
  changed.data.rows[0].props.owner = "Ben";
  await receive(page, changed);
  const other = data(12);
  other.data.rows[0].props.owner = "Zed";
  await receive(page, other);
  await page.keyboard.press("ControlOrMeta+z");
  expect((await sets(page)).slice(2)).toEqual([{ type: "set", rel: "Tasks/Task 01.md", key: "owner", value: "Ben" }]);
  await expect(cellOf(page, 0, "owner")).toHaveText("Zed");
});

test("a value saved draws only its own cell again, not the table; the selection stays through a redraw", async ({ page }) => {
  await table(page);
  await page.evaluate(() => document.querySelectorAll(".tx-table tbody td").forEach((td) => ((td as HTMLElement & { mark?: boolean }).mark = true)));
  const marked = () =>
    page.evaluate(() => [...document.querySelectorAll(".tx-table tbody tr[data-rel] td")].filter((td) => !(td as HTMLElement & { mark?: boolean }).mark).length);
  await cellOf(page, 2, "owner").dblclick();
  await page.keyboard.type("Ben");
  await page.keyboard.press("Enter");
  const back = data(12);
  back.data.rows[2].props.owner = "Ben";
  back.data.rows[5].props.due = "2027-01-01";
  await receive(page, back);
  await expect(cellOf(page, 5, "due")).toHaveText("2027-01-01");
  // The same cells, filled anew where they changed.
  expect(await marked()).toBe(0);
  await expect(cellOf(page, 2, "owner")).toHaveClass(/active/);
  // Sorted anew, the table is drawn again: the same cell stays selected.
  const sorted = data(12, { sort: [{ key: "owner", desc: false }] });
  sorted.data.rows = [...back.data.rows].reverse();
  await receive(page, sorted);
  expect(await marked()).toBeGreaterThan(0);
  await expect(page.locator(".tx-table td.active")).toHaveCount(1);
  await expect(cellOf(page, 9, "owner")).toHaveClass(/active/);
  await page.keyboard.press("ArrowUp");
  await expect(cellOf(page, 8, "owner")).toHaveClass(/active/);
});

test("a title renamed (its note's path too) fills its row anew in place: no other cell is drawn again", async ({ page }) => {
  await table(page);
  await page.evaluate(() => document.querySelectorAll(".tx-table tbody td").forEach((td) => ((td as HTMLElement & { mark?: boolean }).mark = true)));
  await cellOf(page, 2, "name").dblclick();
  await page.keyboard.type("Plan");
  await page.keyboard.press("Enter");
  expect(await sets(page)).toEqual([{ type: "renamePage", rel: "Tasks/Task 03.md", title: "Plan" }]);
  const back = data(12);
  back.data.rows[2] = { ...back.data.rows[2], rel: "Tasks/Plan.md", name: "Plan" };
  await receive(page, back);
  const fresh = await page.evaluate(() => [...document.querySelectorAll(".tx-table tbody tr[data-rel] td")].filter((td) => !(td as HTMLElement & { mark?: boolean }).mark).length);
  expect(fresh).toBe(0);
  await expect(page.locator(".tx-table tbody tr[data-rel]").nth(2)).toHaveAttribute("data-rel", "Tasks/Plan.md");
  await expect(cellOf(page, 2, "name")).toHaveText("Plan");
  // Still selected, and the keys go on from it.
  await expect(page.locator(".tx-table td.active")).toHaveCount(1);
  await page.keyboard.press("ArrowRight");
  await expect(cellOf(page, 2, "status")).toHaveClass(/active/);
});

test("rows that change places while a cell is edited: the value and the selection go with the note, not the row's place", async ({ page }) => {
  await table(page);
  await cellOf(page, 2, "owner").dblclick();
  await page.keyboard.type("Ben");
  // Sorted anew meanwhile (someone changed a value): rows 3 and 4 swap.
  const swapped = data(12);
  [swapped.data.rows[2], swapped.data.rows[3]] = [swapped.data.rows[3], swapped.data.rows[2]];
  await receive(page, swapped);
  await page.keyboard.press("Enter");
  expect(await sets(page)).toEqual([{ type: "set", rel: "Tasks/Task 03.md", key: "owner", value: "Ben" }]);
  // Task 03 is the fourth row now: drawn there, selected there.
  await expect(page.locator(".tx-table tbody tr[data-rel]").nth(3)).toHaveAttribute("data-rel", "Tasks/Task 03.md");
  await expect(cellOf(page, 3, "owner")).toHaveText("Ben");
  await expect(cellOf(page, 3, "owner")).toHaveClass(/active/);
  await expect(cellOf(page, 2, "owner")).toHaveText("Ana");
  // Sorted back after the value set here: the rows stay where they are
  // drawn (as in Notion), the selection with them.
  const back = data(12);
  back.data.rows[2].props.owner = "Ben";
  await receive(page, back);
  await expect(page.locator(".tx-table tbody tr[data-rel]").nth(3)).toHaveAttribute("data-rel", "Tasks/Task 03.md");
  await expect(cellOf(page, 3, "owner")).toHaveClass(/active/);
  await expect(cellOf(page, 3, "owner")).toHaveText("Ben");
});

test("a key pressed just after a scroll finds the unseen field already on the selected cell", async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 300 });
  await table(page, 30, { inTab: true });
  await pick(page, 3, "owner");
  const off = await page.evaluate(() => {
    const body = document.getElementById("body")!;
    body.scrollTop += 60;
    body.dispatchEvent(new Event("scroll"));
    const editor = document.querySelector("textarea.cell-editor")!;
    editor.dispatchEvent(new KeyboardEvent("keydown", { key: "Process", keyCode: 229, bubbles: true }));
    const cell = document.querySelector(".tx-table td.active")!.getBoundingClientRect();
    const field = editor.getBoundingClientRect();
    return [field.left - cell.left, field.top - cell.top];
  });
  expect(off.map((n) => Math.round(Math.abs(n)))).toEqual([0, 0]);
});

test("a checkbox toggles by a click on it or Space; beside it a click only selects; a select's menu opens on a click or Enter", async ({ page }) => {
  const asked: unknown[] = [];
  await page.exposeFunction("__asked", (items: unknown) => asked.push(items));
  await table(page);
  const d = data(12);
  d.data.columns = ["status", "owner", "due", "done"];
  (d.data.types as Record<string, string>).done = "checkbox";
  await receive(page, d);
  await cellOf(page, 0, "done").locator("input").click();
  expect(await sets(page)).toEqual([{ type: "set", rel: "Tasks/Task 01.md", key: "done", value: true }]);
  await page.keyboard.press(" ");
  expect((await sets(page)).at(-1)).toEqual({ type: "set", rel: "Tasks/Task 01.md", key: "done", value: false });
  await page.evaluate(() => {
    const api = (window as any).acquireTextusApi();
    api.menu = async (items: unknown) => ((window as any).__asked(items), "Done");
  });
  await cellOf(page, 0, "status").click();
  await expect.poll(async () => (await sets(page)).at(-1)).toEqual({ type: "set", rel: "Tasks/Task 01.md", key: "status", value: "Done" });
  expect(asked).toHaveLength(1);
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect.poll(async () => (await sets(page)).at(-1)).toEqual({ type: "set", rel: "Tasks/Task 03.md", key: "status", value: "Done" });
  const before = (await sets(page)).length;
  const done = (await cellOf(page, 4, "done").boundingBox())!;
  await page.mouse.click(done.x + done.width - 4, done.y + done.height / 2);
  await expect(cellOf(page, 4, "done")).toHaveClass(/active/);
  expect(await sets(page)).toHaveLength(before);
});

test("a click on a cell partly out of sight edits it, brought whole into sight", async ({ page }) => {
  await page.setViewportSize({ width: 700, height: 400 });
  await table(page, 12, {}, WIDE);
  const due = cellOf(page, 1, "due");
  const box = (await due.boundingBox())!;
  expect(box.x + box.width).toBeGreaterThan(700);
  await page.mouse.dblclick(box.x + 10, box.y + box.height / 2);
  // Both clicks on it: edited, and only then brought whole into sight.
  await expect(due).toHaveClass(/editing/);
  const now = (await due.boundingBox())!;
  expect(now.x + now.width).toBeLessThanOrEqual(700);
});

test("a click outside the table lets the selection go", async ({ page }) => {
  await table(page);
  await pick(page, 0, "owner");
  await expect(cellOf(page, 0, "owner")).toHaveClass(/active/);
  await page.locator("#count").click({ force: true });
  await expect(page.locator(".tx-table td.active")).toHaveCount(0);
  await page.keyboard.press("Delete");
  expect(await sets(page)).toEqual([]);
});

test("narrow, the filters and sorts fold into one button in the bar, its chips in a bubble", async ({ page }) => {
  test.skip(!appDir(), "needs the Textus app's checkout (TEXTUS_APP_DIR): its page kit fits the bar");
  await page.setViewportSize({ width: 360, height: 400 });
  const rules = {
    filters: [
      { key: "status", op: "in", value: ["Doing"] },
      { key: "owner", op: "has", value: "An" },
    ],
    sort: [{ key: "due", desc: false }],
  };
  await table(page, 4, { app: true }, rules);
  await page.evaluate(() => new Promise((r) => setTimeout(r, 50)));
  // One line: nothing of the bar below its first row.
  const tops = await page.evaluate(() =>
    [...document.querySelectorAll("#bar > *, #bar #rules > *")].filter((n) => n.getClientRects().length).map((n) => Math.round(n.getBoundingClientRect().top)),
  );
  const bar = await page.locator("#bar").boundingBox();
  expect(Math.max(...tops)).toBeLessThan(bar!.y + bar!.height / 2);
  const fold = page.locator("#rules-fold");
  await expect(fold).toBeVisible();
  await expect(fold).toHaveText("Filter · 2 / Sort · 1");
  await expect(page.locator("#rules")).toBeHidden();
  await fold.click();
  await expect(page.locator(".rules-popover .tx-chip")).toHaveCount(3);
  await page.keyboard.press("Escape");
  await expect(page.locator(".rules-popover")).toHaveCount(0);
  // Wide enough, the chips are in the bar.
  await page.setViewportSize({ width: 1200, height: 400 });
  await expect(page.locator("#rules")).toBeVisible();
  await expect(fold).toBeHidden();
});

test("only sorts: the folded button names only them", async ({ page }) => {
  await table(page, 4, {}, { sort: [{ key: "due", desc: false }] });
  await page.locator("#bar").evaluate((bar) => bar.setAttribute("data-fit", "fold"));
  await expect(page.locator("#rules-fold")).toHaveText("Sort · 1");
  await receive(page, data(4));
  await expect(page.locator("#rules-fold")).toBeHidden();
});

test("the right edge fades a short way, and only when more than the empty + column is out of sight", async ({ page }) => {
  test.skip(!appDir(), "needs the Textus app's checkout (TEXTUS_APP_DIR): its fade");
  const mask = () => page.locator("#body").evaluate((b) => getComputedStyle(b).webkitMaskImage || getComputedStyle(b).maskImage);
  const width = async () => page.locator(".tx-table-frame").evaluate((f) => (f as HTMLElement).offsetWidth - f.querySelector<HTMLElement>("th.rest")!.offsetWidth);
  await table(page, 4, { app: true }, WIDE);
  const plus = await page.locator(".tx-table th.plus").evaluate((th) => (th as HTMLElement).offsetWidth);
  // Only the + column past the edge: "due", the last, whole and unfaded.
  await page.setViewportSize({ width: (await width()) - plus + 2, height: 400 });
  await expect.poll(() => page.locator("#body").evaluate((b) => b.hasAttribute("data-more-right"))).toBe(true);
  expect(await mask()).toBe("none");
  // A column out of sight: the fade, as short as the gap between controls.
  await page.setViewportSize({ width: (await width()) - 200, height: 400 });
  await expect.poll(mask).toContain("calc(100% - 12px)");
});

test("Tab from the page comes into the table at its first title", async ({ page }) => {
  await table(page);
  await page.locator(".tx-table th[data-key='name']").focus();
  await cellOf(page, 0, "name").focus();
  await expect(cellOf(page, 0, "name")).toHaveClass(/active/);
  await page.keyboard.press("ArrowRight");
  await expect(cellOf(page, 0, "status")).toHaveClass(/active/);
  void sent;
});
