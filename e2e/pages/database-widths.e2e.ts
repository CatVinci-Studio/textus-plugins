import { expect, test, type Page } from "@playwright/test";
import { appDir, receive, sent } from "./page";
import { data, errors, table, WIDE } from "./database-page";

// catvinci.database's column widths: a column never dragged is as wide as
// what it holds, within limits, and stays so while the page is open; one
// dragged keeps its width and moves no other's; what the columns leave of
// the block is the table's too, its head and lines going on to the edge.

test.afterEach(() => expect(errors).toEqual([]));

const near = (a: number, b: number) => expect(Math.abs(a - b), `${a} ≈ ${b}`).toBeLessThanOrEqual(1);
const LONG = "A note about this task that goes on well past what one column should ever take of the page";
const widths = (page: Page): Promise<Record<string, number>> =>
  page.evaluate(() => Object.fromEntries([...document.querySelectorAll<HTMLElement>(".tx-table th")].map((th) => [th.dataset.key || th.className, th.offsetWidth])));
const notes = (spec = {}, note = LONG) => {
  const d = data(8, spec);
  // Another base than the one `table` opens with.
  d.data.folder = "Notes";
  d.data.columns = d.data.keys = ["due", "owner", "note"];
  Object.assign(d.data.types, { note: "text" });
  d.data.rows.forEach((r, i) => Object.assign(r.props, { owner: "Someone with a longer name", note: i ? "" : note }));
  return d;
};
const drag = (page: Page, key: string, to: number, done = false) =>
  page.locator(`.tx-table th[data-key="${key}"] .col-resize`).evaluate((h: any, [to, done]) => (done ? h.__resize.done(to) : h.__resize.set(to)), [to, done] as const);

test("a column is as wide as what it holds: a date narrow, a name wider, a long text cut at the most", async ({ page }) => {
  await table(page);
  await receive(page, notes());
  const w = await widths(page);
  expect(w.due).toBeGreaterThan(80);
  expect(w.due).toBeLessThan(w.owner);
  expect(w.owner).toBeLessThan(w.note);
  // Whole: nothing of the values is cut but the long one's.
  const cut = (key: string) => page.locator(`.tx-table td[data-key="${key}"]`).first().evaluate((td) => td.scrollWidth > td.clientWidth);
  expect(await cut("due")).toBe(false);
  expect(await cut("owner")).toBe(false);
  expect(await cut("note")).toBe(true);
});

test("the head and the lines go on to the block's edge, the + after the last column; wider than it, there is no rest", async ({ page }) => {
  test.skip(!appDir(), "needs the Textus app's checkout (TEXTUS_APP_DIR): the frame's lines");
  for (const inTab of [false, true]) {
    await table(page, 6, { inTab, app: true });
    const at = await page.evaluate(() => {
      const box = (s: string) => document.querySelector(s)!.getBoundingClientRect();
      return { body: box("#body").right, frame: box(".tx-table-frame").right, row: box(".tx-table tbody tr").right, last: box(".tx-table th[data-key='due']").right, plus: box(".tx-table th.plus").left, wide: document.getElementById("body")!.scrollWidth - document.getElementById("body")!.clientWidth };
    });
    near(at.frame, at.body);
    near(at.row, at.body);
    near(at.plus, at.last);
    expect(at.wide).toBe(0);
  }
  await page.setViewportSize({ width: 600, height: 500 });
  await receive(page, data(6, WIDE));
  expect((await widths(page)).rest).toBe(0);
});

test("a wider or narrower block changes no column", async ({ page }) => {
  await table(page);
  const { rest, ...before } = await widths(page);
  for (const width of [1300, 500, 340]) {
    await page.setViewportSize({ width, height: 600 });
    const now = await widths(page);
    expect({ ...now, rest: 0 }).toEqual({ ...before, rest: 0 });
  }
  expect(rest).toBeGreaterThan(0);
});

test("dragged, a column alone changes, and is kept; a double click fits it again", async ({ page }) => {
  await table(page);
  await receive(page, notes());
  const before = await widths(page);
  await drag(page, "due", 180);
  const now = await widths(page);
  expect(now.due).toBe(180);
  for (const key of ["name", "owner", "note", "plus"]) expect(now[key]).toBe(before[key]);
  near(now.rest, Math.max(0, before.rest - (180 - before.due)));
  await drag(page, "due", 180, true);
  const specs = async () => (await sent(page)).filter((m: any) => m.type === "spec").map((m: any) => m.spec);
  expect(await specs()).toEqual([{ width: { key: "due", px: 180 } }]);
  await receive(page, notes({ widths: { due: 180 } }));
  expect((await widths(page)).due).toBe(180);
  await page.locator('.tx-table th[data-key="due"] .col-resize').dblclick();
  expect((await specs()).at(-1)).toEqual({ width: { key: "due", px: 0 } });
  await receive(page, notes());
  expect(await widths(page)).toEqual(before);
});

test("a value typed, a row gone or a column added moves no other column; a double click then fits the new value", async ({ page }) => {
  await table(page);
  await receive(page, notes({}, "Short"));
  const before = await widths(page);
  const longer = notes({}, LONG);
  longer.data.rows.pop();
  await receive(page, longer);
  expect(await widths(page)).toEqual(before);
  longer.data.columns = [...longer.data.columns, "status"];
  await receive(page, longer);
  const now = await widths(page);
  for (const key of ["name", "due", "owner", "note"]) expect(now[key]).toBe(before[key]);
  expect(now.status).toBeGreaterThan(0);
  // Never dragged: nothing to write in the base.
  await page.locator('.tx-table th[data-key="note"] .col-resize').dblclick();
  expect((await widths(page)).note).toBeGreaterThan(before.note);
  expect((await sent(page)).filter((m: any) => m.type === "spec")).toEqual([]);
});

test("drawn before its rows came, the columns are fitted once they do", async ({ page }) => {
  await table(page);
  const empty = notes();
  empty.data.folder = "Other";
  empty.data.rows = [];
  await receive(page, empty);
  const before = await widths(page);
  await receive(page, { ...notes(), data: { ...notes().data, folder: "Other" } });
  expect((await widths(page)).owner).toBeGreaterThan(before.owner);
});
