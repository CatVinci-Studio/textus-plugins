import { expect, test, type Page } from "@playwright/test";
import { receive, sent } from "./page";
import { cellOf, data, errors, sets, table } from "./database-page";

// catvinci.database: a row made in a view stays where it was made, at the
// end of the rows shown and beside how many that is, though the view's sort
// puts it last, among those not shown (made.js). The host says which rows
// those are (`made`, made-host.js).

test.afterEach(() => expect(errors).toEqual([]));

const NEW = "Tasks/New.md";
type Made = { id: number; rel: string }[];
/** 51 rows, 10 shown (the view's limit), sorted by due, latest first; `added` have none, so come last. */
const sorted = (added: string[], made: Made, spec: Record<string, unknown> = {}) => {
  const d = data(51, { sort: [{ key: "due", desc: true }], limit: 10, ...spec });
  const props = { status: "Doing", owner: "", due: "" };
  d.data.rows.push(...added.map((rel) => ({ rel, name: rel.slice(6, -3), props: { ...props } })));
  d.data.group = "status" as never;
  d.data.groups = ["Doing", "Done"].map((value) => ({ value, rels: d.data.rows.filter((r) => r.props.status === value).map((r) => r.rel) })) as never;
  return { ...d, data: { ...d.data, made } };
};
const rels = (page: Page, rows = ".tx-table tbody tr[data-rel]") => page.locator(rows).evaluateAll((all) => all.map((r) => (r as HTMLElement).dataset.rel));
/** The kinds of row under the table's rows, from the top. */
const foot = (page: Page) => page.locator(".tx-table tbody tr:not([data-rel])").evaluateAll((all) => all.map((r) => r.className));
const task = (n: number) => `Tasks/Task ${String(n).padStart(2, "0")}.md`;
const first = (n: number) => Array.from({ length: n }, (_, i) => task(i + 1));

test("New and its draft row are after the last row shown, above Show more", async ({ page }) => {
  await table(page);
  await receive(page, sorted([], []));
  expect(await foot(page)).toEqual(["new-row", "more-row"]);
  await page.locator(".new-row .new").click();
  expect(await foot(page)).toEqual(["draft-row", "more-row"]);
  await page.keyboard.type("New");
  await page.keyboard.press("Enter");
  expect((await sent(page)).filter((m: any) => m.type === "add")).toEqual([{ type: "add", folder: "Tasks", props: {}, title: "New" }]);
});

test("a row just made, sorted last for want of a value, stays after the rows shown and is edited there", async ({ page }) => {
  await table(page);
  await receive(page, sorted([], []));
  const made = [{ id: 1, rel: NEW }];
  await receive(page, sorted([NEW], made));
  expect(await rels(page)).toEqual([...first(10), NEW]);
  await expect(page.locator(".show-more")).toHaveText("Show 41 more");
  // The value it sorts by set: sorted first now, it stays where it is.
  await cellOf(page, 10, "due").dblclick();
  await page.locator("textarea.cell-editor").fill("2027-01-01");
  await page.keyboard.press("Enter");
  expect(await sets(page)).toEqual([{ type: "set", rel: NEW, key: "due", value: "2027-01-01" }]);
  const next = sorted([NEW], made);
  next.data.rows.unshift(...next.data.rows.splice(-1));
  next.data.rows[0].props.due = "2027-01-01";
  await receive(page, next);
  expect(await rels(page)).toEqual([...first(10), NEW]);
  await expect(cellOf(page, 10, "due")).toHaveClass(/active/);
  // Another made goes after it.
  await receive(page, sorted(["Tasks/Also.md", NEW], [...made, { id: 2, rel: "Tasks/Also.md" }]));
  expect(await rels(page)).toEqual([...first(10), NEW, "Tasks/Also.md"]);
  await expect(page.locator(".show-more")).toHaveText("Show 41 more");
  // Let go by the host (the view's rules changed): sorted as any row.
  await receive(page, sorted([NEW], [], { sort: [{ key: "due", desc: false }] }));
  expect(await rels(page)).toEqual(first(10));
});

test("a row made where rows were held in place after an edit moves none of them", async ({ page }) => {
  await table(page);
  await receive(page, sorted([], []));
  await cellOf(page, 0, "owner").dblclick();
  await page.locator("textarea.cell-editor").fill("Zed");
  await page.keyboard.press("Enter");
  // The first row sorts last now, then a row is made.
  const next = sorted([NEW], [{ id: 1, rel: NEW }]);
  next.data.rows.push(...next.data.rows.splice(0, 1));
  await receive(page, next);
  expect(await rels(page)).toEqual([...first(10), NEW]);
});

test("Show more shows every row and asks for those just made in their own places", async ({ page }) => {
  await table(page);
  await receive(page, sorted([NEW], [{ id: 1, rel: NEW }]));
  await page.locator(".show-more").click();
  await expect(page.locator(".tx-table tbody tr[data-rel]")).toHaveCount(52);
  expect((await sent(page)).filter((m: any) => m.type === "showAll")).toHaveLength(1);
  await receive(page, sorted([NEW], []));
  expect((await rels(page)).at(-1)).toBe(NEW);
});

test("in a tab it stays where it was made as more rows come by scrolling", async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 400 });
  await table(page, 51, { inTab: true });
  await receive(page, sorted([NEW], [{ id: 1, rel: NEW }], { limit: null }));
  expect(await rels(page)).toEqual([...first(25), NEW]);
  expect(await foot(page)).toEqual(["new-row", "more-row"]);
  await page.evaluate(() => document.getElementById("body")!.scrollTo(0, 1e6));
  await expect.poll(async () => (await rels(page)).length).toBeGreaterThan(26);
  expect((await rels(page)).indexOf(NEW)).toBe(25);
});

for (const [view, rows] of [["board", ".lane[data-value='Doing'] .record"], ["list", ".rows-list li"], ["gallery", ".gallery .tile"]])
  test(`a row just made stays in sight in a ${view} too`, async ({ page }) => {
    await table(page);
    await receive(page, sorted([], [], { view }));
    const before = await rels(page, rows);
    expect(before).toHaveLength(10);
    await receive(page, sorted([NEW], [{ id: 1, rel: NEW }], { view }));
    expect(await rels(page, rows)).toEqual([...before, NEW]);
  });

test("a board's list has New above its Show more", async ({ page }) => {
  await table(page);
  await receive(page, sorted([], [], { view: "board" }));
  const order = await page.locator(".lane[data-value='Doing'] > button").evaluateAll((all) => all.map((b) => b.classList.contains("show-more")));
  expect(order).toEqual([false, true]);
});
