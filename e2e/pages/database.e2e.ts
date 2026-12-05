import { expect, test, type Page } from "@playwright/test";
import { open, receive, sent } from "./page";

// catvinci.database's table, as a ```base block's page in a document (or
// a .base file's tab): its cells edited in place, how many rows it shows,
// how wide it asks to be, and how its columns move.

const PLUGIN = "catvinci.database";
const rows = (n: number) =>
  Array.from({ length: n }, (_, i) => ({
    rel: `Tasks/Task ${String(i + 1).padStart(2, "0")}.md`,
    name: `Task ${String(i + 1).padStart(2, "0")}`,
    props: { status: i % 2 ? "Done" : "Doing", owner: "Ana", due: "2026-12-04" },
  }));
const data = (n: number, spec: Record<string, unknown> = {}) => ({
  type: "data",
  data: {
    spec: { view: "table", sort: [], filters: [], widths: {}, limit: null, ...spec },
    index: 0,
    views: [{ name: "Table", type: "table" }],
    folder: "Tasks",
    rows: rows(n),
    columns: ["status", "owner", "due"],
    keys: ["status", "owner", "due"],
    types: { status: "select", owner: "text", due: "date" },
    options: { status: ["Doing", "Done"] },
    groups: [],
    group: null,
  },
});

const errors: string[] = [];
async function table(page: Page, n = 12, options: { inTab?: boolean; api?: "1.13" | "old" } = {}, spec = {}) {
  errors.length = 0;
  page.on("pageerror", (e) => errors.push(String(e)));
  await open(page, PLUGIN, "view.html", options);
  await receive(page, data(n, spec));
  await expect(page.locator(".tx-table tbody tr[data-rel]").first()).toBeVisible();
  // The bar fits itself in the next frame.
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
}
const cellOf = (page: Page, row: number, key: string) =>
  page.locator(".tx-table tbody tr[data-rel]").nth(row).locator(`td[data-key="${key}"]`);
const sets = async (page: Page) => (await sent(page)).filter((m: any) => m.type === "set" || m.type === "renamePage");

test.afterEach(() => expect(errors).toEqual([]));

test("a cell being edited is the field: a square accent ring on the cell, a field with no box, no tooltip", async ({ page }) => {
  await table(page);
  const owner = cellOf(page, 0, "owner");
  await expect(owner).toHaveAttribute("title", "Ana");
  await owner.click();
  const field = owner.locator("input");
  await expect(field).toBeFocused();
  await expect(owner).not.toHaveAttribute("title", /.*/);
  const ring = await owner.evaluate((td) => {
    const s = getComputedStyle(td);
    return [s.outlineStyle, s.outlineWidth, s.outlineColor];
  });
  expect(ring).toEqual(["solid", "2px", "rgb(0, 102, 255)"]);
  const look = await field.evaluate((input) => {
    const s = getComputedStyle(input);
    return [s.borderTopStyle, s.borderTopLeftRadius, s.backgroundColor, input.className];
  });
  expect(look).toEqual(["none", "0px", "rgba(0, 0, 0, 0)", "cell-field"]);
  // The title's cell too, its whole name in the field and no tooltip.
  const title = cellOf(page, 1, "name");
  await title.click();
  await expect(title).not.toHaveAttribute("title", /.*/);
  await expect(title).toHaveClass(/editing/);
});

test("Enter keeps, Esc drops, Tab and Shift+Tab keep and go on to the next or the previous cell", async ({ page }) => {
  await table(page);
  await cellOf(page, 0, "owner").click();
  await page.keyboard.type("Ben");
  await page.keyboard.press("Enter");
  expect(await sets(page)).toEqual([{ type: "set", rel: "Tasks/Task 01.md", key: "owner", value: "Ben" }]);
  await expect(cellOf(page, 0, "owner")).toHaveText("Ben");

  await cellOf(page, 1, "owner").click();
  await page.keyboard.type("Zed");
  await page.keyboard.press("Escape");
  expect(await sets(page)).toHaveLength(1);
  await expect(cellOf(page, 1, "owner")).toHaveText("Ana");

  // Tab: kept, and the date beside it is edited next.
  await cellOf(page, 2, "owner").click();
  await page.keyboard.type("Cy");
  await page.keyboard.press("Tab");
  expect((await sets(page)).at(-1)).toEqual({ type: "set", rel: "Tasks/Task 03.md", key: "owner", value: "Cy" });
  await expect(cellOf(page, 2, "due").locator("input")).toBeFocused();
  // Tab from a row's last cell: the next row's title.
  await page.keyboard.press("Tab");
  await expect(cellOf(page, 3, "name").locator("input")).toBeFocused();
  // Shift+Tab: back to the row before's last cell.
  await page.keyboard.press("Shift+Tab");
  await expect(cellOf(page, 2, "due").locator("input")).toBeFocused();
  // Shift+Tab onto a select: it gets the focus, its menu waits for Enter.
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Shift+Tab");
  await expect(cellOf(page, 2, "status")).toBeFocused();
  expect(await sets(page)).toHaveLength(2);
});

test("a date cell's month opens below the cell, not over it, in a short block", async ({ page }) => {
  await table(page, 3);
  // The block is as tall as its rows: the page would be cut at its foot.
  await page.setViewportSize({ width: 900, height: await page.evaluate(() => document.documentElement.scrollHeight) });
  const due = cellOf(page, 2, "due");
  await due.click();
  const pop = page.locator(".date-pop");
  await expect(pop).toBeVisible();
  const cell = (await due.boundingBox())!;
  const month = (await pop.boundingBox())!;
  expect(month.y).toBeGreaterThanOrEqual(cell.y + cell.height);
  await expect(due).toHaveClass(/editing/);
});

test("a date cell's month goes above only where the page can't grow and there's room there", async ({ page }) => {
  await table(page, 30, { inTab: true });
  await page.setViewportSize({ width: 900, height: 600 });
  const due = cellOf(page, 18, "due");
  await due.scrollIntoViewIfNeeded();
  const box = (await due.boundingBox())!;
  await page.evaluate((y) => document.getElementById("body")!.scrollBy(0, y - 560), box.y);
  await due.click();
  const cell = (await due.boundingBox())!;
  const month = (await page.locator(".date-pop").boundingBox())!;
  expect(month.y + month.height).toBeLessThanOrEqual(cell.y);
});

test("a long table in a document shows its first 10 rows and Show N more, which shows the rest", async ({ page }) => {
  await table(page, 64);
  await expect(page.locator(".tx-table tbody tr[data-rel]")).toHaveCount(10);
  const more = page.locator(".show-more");
  await expect(more).toHaveText("Show 54 more");
  await more.click();
  await expect(page.locator(".tx-table tbody tr[data-rel]")).toHaveCount(64);
  await expect(page.locator(".show-more")).toHaveCount(0);
});

test("a view's limit is how many it shows first", async ({ page }) => {
  await table(page, 64, {}, { limit: 20 });
  await expect(page.locator(".tx-table tbody tr[data-rel]")).toHaveCount(20);
  await expect(page.locator(".show-more")).toHaveText("Show 44 more");
});

test("a .base file's tab still shows rows as they are scrolled to, no button", async ({ page }) => {
  await table(page, 64, { inTab: true });
  // 25 at first, and 25 more each time the end comes in sight.
  expect((await page.locator(".tx-table tbody tr[data-rel]").count()) % 25).toBe(0);
  await expect(page.locator(".show-more")).toHaveCount(0);
});

test("a table tells Textus how wide its columns are, and again as a column widens", async ({ page }) => {
  await table(page);
  const widths = async () => (await sent(page)).filter((m: any) => "contentWidth" in m).map((m: any) => m.contentWidth);
  const frame = await page.locator(".tx-table-frame").evaluate((f) => (f as HTMLElement).offsetWidth);
  await expect.poll(widths).toContain(frame);
  await page.locator(".tx-table th[data-key='owner']").evaluate((th) => {
    for (const c of document.querySelectorAll("[data-key='owner']")) (c as HTMLElement).style.width = (c as HTMLElement).style.minWidth = "400px";
    void th;
  });
  await expect.poll(async () => (await widths()).at(-1)).toBeGreaterThan(frame);
});

test("on an older Textus the table draws as before, asking for no width", async ({ page }) => {
  await table(page, 12, { api: "old" });
  expect((await sent(page)).filter((m: any) => "contentWidth" in m)).toEqual([]);
});

test("a column moves by its grip only; its head opens no drag, its rows none", async ({ page }) => {
  await table(page);
  const head = page.locator(".tx-table th[data-key='owner']");
  const box = (await head.boundingBox())!;
  // Dragged by the head's text: nothing moves.
  await page.mouse.move(box.x + 30, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x - 200, box.y + box.height / 2, { steps: 8 });
  await expect(page.locator(".tx-cell-lifted")).toHaveCount(0);
  await page.mouse.up();
  expect((await sent(page)).filter((m: any) => m.type === "spec")).toEqual([]);
  // A row's cells don't drag either.
  const row = (await cellOf(page, 0, "owner").boundingBox())!;
  await page.mouse.move(row.x + 10, row.y + 5);
  await page.mouse.down();
  await page.mouse.move(row.x + 10, row.y + 200, { steps: 8 });
  await expect(page.locator(".tx-drag-ghost, .tx-cell-lifted")).toHaveCount(0);
  await page.mouse.up();
  await page.keyboard.press("Escape");
  // By its grip: it lifts, and let go before Status it moves there.
  await head.hover();
  const grip = head.locator(".tx-table-grip");
  const g = (await grip.boundingBox())!;
  const status = (await page.locator(".tx-table th[data-key='status']").boundingBox())!;
  await page.mouse.move(g.x + g.width / 2, g.y + g.height / 2);
  await page.mouse.down();
  await page.mouse.move(status.x + 5, g.y + g.height / 2, { steps: 12 });
  await expect(page.locator("th.tx-cell-lifted")).toHaveCount(1);
  await page.mouse.up();
  expect((await sent(page)).filter((m: any) => m.type === "spec")).toEqual([{ type: "spec", spec: { columns: ["owner", "status", "due"] } }]);
});

test("closed while a cell is typed in, what was typed is kept", async ({ page }) => {
  await table(page);
  await cellOf(page, 0, "owner").click();
  await page.keyboard.type("Dee");
  await page.evaluate(() => (window as unknown as { __close: () => void }).__close());
  expect(await sets(page)).toEqual([{ type: "set", rel: "Tasks/Task 01.md", key: "owner", value: "Dee" }]);
});

/** Every item of the bar shown, and its box. */
const barBoxes = (page: Page) =>
  page.evaluate(() =>
    Array.from(document.querySelectorAll<HTMLElement>("#bar #views > *, #bar #end > *"))
      .filter((n) => n.getClientRects().length > 0)
      .map((n) => {
        const r = n.getBoundingClientRect();
        return [n.id || n.className, Math.round(r.left), Math.round(r.right), Math.round(r.top)];
      }),
  );
const scroller = (page: Page, x: number, y = 0) =>
  page.evaluate(([x, y]) => document.getElementById("body")!.scrollTo(x, y), [x, y]);
const pageScrollsSideways = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);

test("a wide table scrolls in its own scroller: the bar never moves and the page never scrolls sideways", async ({ page }) => {
  await page.setViewportSize({ width: 600, height: 500 });
  await table(page);
  const bar = await barBoxes(page);
  const status = (await cellOf(page, 0, "status").boundingBox())!;
  const most = await page.evaluate(() => {
    const body = document.getElementById("body")!;
    return body.scrollWidth - body.clientWidth;
  });
  expect(most).toBeGreaterThan(100);
  const titles = () =>
    Promise.all([".tx-table th[data-key='name']", ".tx-table td.title"].map(async (s) => (await page.locator(s).first().boundingBox())!.x));
  for (const x of [0, most / 3, (2 * most) / 3, most].map(Math.round)) {
    await scroller(page, x);
    expect(await barBoxes(page)).toEqual(bar);
    expect(await pageScrollsSideways(page)).toBe(false);
    // The titles, head and rows, held at the scroller's left edge (within
    // the half of a collapsed border Chromium draws them past it).
    for (const x of await titles()) expect(Math.abs(x)).toBeLessThanOrEqual(0.5);
  }
  await scroller(page, 300);
  expect((await cellOf(page, 0, "status").boundingBox())!.x).toBeCloseTo(status.x - 300, 0);
  for (const item of bar) {
    expect(item[1]).toBeGreaterThanOrEqual(0);
    expect(item[2]).toBeLessThanOrEqual(600);
  }
});

test("the page never scrolls sideways, at any width, wide table or narrow", async ({ page }) => {
  for (const columns of [["status"], ["status", "owner", "due"]])
    for (const width of [900, 600, 420, 320]) {
      await page.setViewportSize({ width, height: 500 });
      await table(page, 12, {}, {});
      await receive(page, { ...data(12), data: { ...data(12).data, columns } });
      expect(await pageScrollsSideways(page), `${width}px, ${columns.length} columns`).toBe(false);
    }
});

test("on a phone's narrow block the titles scroll with the rest, or they'd be all there is", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 500 });
  await table(page);
  await scroller(page, 200);
  expect((await page.locator(".tx-table td.title").first().boundingBox())!.x).toBeLessThan(-100);
});

test("the width a table asks for is its columns', whatever the frame's width", async ({ page }) => {
  await table(page, 3);
  const widths = async () => (await sent(page)).filter((m: any) => "contentWidth" in m).map((m: any) => m.contentWidth);
  const frame = await page.locator(".tx-table-frame").evaluate((f) => (f as HTMLElement).offsetWidth);
  for (const width of [900, 700, 380, 1200, 500]) {
    await page.setViewportSize({ width, height: 500 });
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  }
  expect(new Set(await widths())).toEqual(new Set([frame]));
});

test("a wide table's foot, New and Show N more, stays at the left as the columns scroll by", async ({ page }) => {
  await page.setViewportSize({ width: 600, height: 500 });
  await table(page, 30);
  const x = (selector: string) => page.locator(selector).first().evaluate((n) => n.getBoundingClientRect().x);
  const more = await x(".show-more");
  const add = await x(".tx-table tr.new-row .new");
  await scroller(page, 300);
  expect(Math.abs((await x(".show-more")) - more)).toBeLessThanOrEqual(1);
  expect(Math.abs((await x(".tx-table tr.new-row .new")) - add)).toBeLessThanOrEqual(1);
});

test("a block held to Textus's height scrolls its rows under the bar and the table's head", async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 700 });
  await table(page, 64);
  await page.locator(".show-more").click();
  await page.evaluate(() => document.documentElement.style.setProperty("--block-max-height", "400px"));
  const tall = await page.evaluate(() => document.body.getBoundingClientRect().height);
  expect(tall).toBeLessThanOrEqual(400);
  const bar = await barBoxes(page);
  await scroller(page, 0, 600);
  expect(await barBoxes(page)).toEqual(bar);
  const head = (await page.locator(".tx-table th[data-key='name']").boundingBox())!;
  const body = (await page.locator("#body").boundingBox())!;
  expect(head.y).toBeCloseTo(body.y, 0);
});

test("in a .base tab the bar and the table's head stay as the rows scroll by", async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 400 });
  await table(page, 60, { inTab: true });
  const bar = await barBoxes(page);
  await scroller(page, 0, 300);
  await expect.poll(() => page.evaluate(() => document.getElementById("body")!.scrollTop)).toBe(300);
  expect(await barBoxes(page)).toEqual(bar);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  // Rows coming in as they are scrolled to may redraw the head: its place once settled.
  const top = Math.round((await page.locator("#body").boundingBox())!.y);
  await expect.poll(async () => Math.round((await page.locator(".tx-table th[data-key='name']").boundingBox())!.y)).toBe(top);
});
