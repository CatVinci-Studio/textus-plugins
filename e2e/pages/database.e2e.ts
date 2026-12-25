import { expect, test, type Page } from "@playwright/test";
import { appDir, receive, sent } from "./page";
import { cellOf, data, errors, sets, table, WIDE } from "./database-page";

// catvinci.database's table, as a ```base block's page in a document (or
// a .base file's tab): its cells edited in place, how many rows it shows,
// how wide it asks to be, and how its columns move.

test.afterEach(() => expect(errors).toEqual([]));

const editor = (page: Page) => page.locator("textarea.cell-editor:not(.sink)");
const box = async (page: Page, selector: string) => (await page.locator(selector).first().boundingBox())!;

test("Enter keeps, Esc drops, Tab and Shift+Tab keep and move the selection on", async ({ page }) => {
  await table(page);
  await cellOf(page, 0, "owner").dblclick();
  await page.keyboard.type("Ben");
  await page.keyboard.press("Enter");
  expect(await sets(page)).toEqual([{ type: "set", rel: "Tasks/Task 01.md", key: "owner", value: "Ben" }]);
  await expect(cellOf(page, 0, "owner")).toHaveText("Ben");
  // Kept, the cell is still the one selected; Enter edits it again.
  await expect(cellOf(page, 0, "owner")).toHaveClass(/active/);
  await expect(editor(page)).toHaveCount(0);

  await cellOf(page, 1, "owner").dblclick();
  await page.keyboard.type("Zed");
  await page.keyboard.press("Escape");
  expect(await sets(page)).toHaveLength(1);
  await expect(cellOf(page, 1, "owner")).toHaveText("Ana");
  await expect(cellOf(page, 1, "owner")).toHaveClass(/active/);

  // Tab: kept, and the date beside it selected.
  await cellOf(page, 2, "owner").dblclick();
  await page.keyboard.type("Cy");
  await page.keyboard.press("Tab");
  expect((await sets(page)).at(-1)).toEqual({ type: "set", rel: "Tasks/Task 03.md", key: "owner", value: "Cy" });
  await expect(cellOf(page, 2, "due")).toHaveClass(/active/);
  // Tab from a row's last cell: the next row's title.
  await page.keyboard.press("Tab");
  await expect(cellOf(page, 3, "name")).toHaveClass(/active/);
  // Shift+Tab: back to the row before's last cell.
  await page.keyboard.press("Shift+Tab");
  await expect(cellOf(page, 2, "due")).toHaveClass(/active/);
  expect(await sets(page)).toHaveLength(2);
});

test("a date cell's month opens below the cell in a short block, the block growing to hold it", async ({ page }) => {
  await table(page, 3);
  // The block is as tall as its rows: the page would be cut at its foot.
  const tall = await page.evaluate(() => Math.ceil(document.body.getBoundingClientRect().bottom));
  await page.setViewportSize({ width: 900, height: tall });
  const due = cellOf(page, 2, "due");
  await due.dblclick();
  const pop = page.locator(".date-pop");
  await expect(pop).toBeVisible();
  const cell = (await due.boundingBox())!;
  const month = (await pop.boundingBox())!;
  expect(month.y).toBeGreaterThanOrEqual(cell.y + cell.height);
  await expect(due).toHaveClass(/editing/);
  // Room under the page for it: Textus makes the block that much taller.
  const grown = await page.evaluate(() => document.body.getBoundingClientRect().bottom);
  expect(grown).toBeGreaterThanOrEqual(month.y + month.height - 1);
  await page.keyboard.press("Escape");
  await expect(page.locator(".float-room")).toHaveCount(0);
});

test("a date cell's month is never cut by the table's scroller: above the cell where there's no room below", async ({ page }) => {
  await table(page, 30, { inTab: true });
  await page.setViewportSize({ width: 900, height: 600 });
  const due = cellOf(page, 18, "due");
  await due.scrollIntoViewIfNeeded();
  const at = (await due.boundingBox())!;
  await page.evaluate((y) => document.getElementById("body")!.scrollBy(0, y - 560), at.y);
  await due.dblclick();
  const cell = (await due.boundingBox())!;
  const month = (await page.locator(".date-pop").boundingBox())!;
  expect(month.y + month.height).toBeLessThanOrEqual(cell.y);
  expect(month.y).toBeGreaterThanOrEqual(0);
  // In sight whole: on the page itself, not in the scroller that cuts.
  expect(await page.locator(".date-pop").evaluate((p) => p.parentElement === document.body && getComputedStyle(p).position)).toBe("fixed");
  // The rows scrolled, it goes with its cell.
  await page.evaluate(() => document.getElementById("body")!.scrollBy(0, -40));
  const now = (await due.boundingBox())!;
  expect(now.y - cell.y).toBeCloseTo(40, 0);
  await expect.poll(async () => Math.round((await page.locator(".date-pop").boundingBox())!.y - month.y)).toBe(40);
});

test("a block held to Textus's height: the month near its foot goes above, whole", async ({ page }) => {
  await table(page, 40);
  await page.evaluate(() => document.documentElement.style.setProperty("--block-max-height", "420px"));
  await page.setViewportSize({ width: 900, height: 420 });
  await page.evaluate(() => document.getElementById("body")!.scrollTo(0, 400));
  const due = cellOf(page, 18, "due");
  const at = (await due.boundingBox())!;
  await page.evaluate((y) => document.getElementById("body")!.scrollBy(0, y - 380), at.y);
  await due.dblclick();
  const month = (await page.locator(".date-pop").boundingBox())!;
  const cell = (await due.boundingBox())!;
  expect(month.y).toBeGreaterThanOrEqual(0);
  expect(month.y + month.height).toBeLessThanOrEqual(cell.y);
});

test("where the month goes: below, above, the page grown, or the side with more room", async ({ page }) => {
  await table(page, 3);
  const side = (room: object) => page.evaluate((r) => (window as any).databaseDateSide(r), room);
  expect(await side({ below: 300, above: 0, tall: 200, grows: false })).toBe("below");
  expect(await side({ below: 10, above: 300, tall: 200, grows: true })).toBe("above");
  expect(await side({ below: 10, above: 50, tall: 200, grows: true })).toBe("grow");
  expect(await side({ below: 50, above: 120, tall: 200, grows: false })).toBe("above");
  expect(await side({ below: 120, above: 50, tall: 200, grows: false })).toBe("below");
});

test("a long table in a document shows every row; one with a limit shows that many, and the rest by Show N more", async ({ page }) => {
  await table(page, 64);
  await expect(page.locator(".tx-table tbody tr[data-rel]")).toHaveCount(64);
  await expect(page.locator(".show-more")).toHaveCount(0);
  await receive(page, data(64, { limit: 10 }));
  await expect(page.locator(".tx-table tbody tr[data-rel]")).toHaveCount(10);
  const more = page.locator(".show-more");
  await expect(more).toHaveText("Show 54 more");
  await more.click();
  await expect(page.locator(".tx-table tbody tr[data-rel]")).toHaveCount(64);
  await expect(page.locator(".show-more")).toHaveCount(0);
});

/** The next menu's choice, and what the last one offered. */
const answer = (page: Page, value: string | null) =>
  page.evaluate((v) => ((window as any).acquireTextusApi().menu = async (items: any[]) => (((window as any).__menu = items), v)), value);
const atMost = (page: Page) =>
  page.evaluate(() => {
    const item = (window as any).__menu.find((i: any) => i.label === "Show at Most");
    return item && item.items.filter((i: any) => i.value).map((i: any) => i.label + (i.checked ? " *" : ""));
  });
const limits = async (page: Page) => (await sent(page)).filter((m: any) => m.type === "spec");
const withLimit = (limit: number | null, view = "table") => {
  const d = data(64, { limit });
  return { ...d, data: { ...d.data, views: [{ index: 0, name: "Table", view, limit }] } };
};

test("a view's menu sets how many rows it shows at most, its limit, or takes it away", async ({ page }) => {
  await table(page, 64);
  await receive(page, withLimit(null));
  await answer(page, "limit:25");
  const tab = page.locator('#views [role="tab"]').first();
  await tab.click({ button: "right" });
  expect(await atMost(page)).toEqual(["Show all *", "10", "25", "50", "100"]);
  expect(await limits(page)).toEqual([{ type: "spec", spec: { limit: 25 }, index: 0 }]);
  // One written by hand is offered too.
  await receive(page, withLimit(20));
  await answer(page, "limit:0");
  await tab.click({ button: "right" });
  expect(await atMost(page)).toEqual(["Show all", "10", "20 *", "25", "50", "100"]);
  expect((await limits(page)).at(-1)).toEqual({ type: "spec", spec: { limit: null }, index: 0 });
  // A calendar shows days, not a list.
  await receive(page, withLimit(null, "calendar"));
  await tab.click({ button: "right" });
  expect(await atMost(page)).toBeUndefined();
});

test("in a narrow block the views' menu has the limit too; a tab, which scrolls past it, doesn't", async ({ page }) => {
  await table(page, 64);
  await receive(page, withLimit(null));
  await answer(page, "limit:10");
  await page.evaluate(() => document.getElementById("view-pick")!.click());
  await expect.poll(async () => (await limits(page)).length).toBe(1);
  expect(await limits(page)).toEqual([{ type: "spec", spec: { limit: 10 }, index: 0 }]);
  await table(page, 64, { inTab: true });
  await receive(page, withLimit(null));
  await answer(page, null);
  await page.locator('#views [role="tab"]').first().click({ button: "right" });
  expect(await atMost(page)).toBeUndefined();
});

test("another view renamed: its tab says so at once, the rows the same", async ({ page }) => {
  await table(page, 5);
  const views = (name: string) => {
    const d = data(5);
    return { ...d, data: { ...d.data, views: [{ index: 0, name: "Table", view: "table" }, { index: 1, name, view: "board" }] } };
  };
  await receive(page, views("Board"));
  await receive(page, views("Plan"));
  await expect(page.locator('#views [role="tab"]').nth(1)).toHaveText("Plan");
});

test("a limit set after Show N more was pressed is kept to", async ({ page }) => {
  await table(page, 64, {}, { limit: 25 });
  await page.locator(".show-more").click();
  await expect(page.locator(".tx-table tbody tr[data-rel]")).toHaveCount(64);
  await receive(page, data(64, { limit: 10 }));
  await expect(page.locator(".tx-table tbody tr[data-rel]")).toHaveCount(10);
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

/** `n` rows in a block held to Textus's height, the first column widened. */
async function long(page: Page, n: number, spec = {}) {
  await page.setViewportSize({ width: 900, height: 700 });
  await table(page, 3);
  await page.evaluate(() => document.documentElement.style.setProperty("--block-max-height", "560px"));
  await receive(page, data(n, { widths: { owner: 320 }, ...spec }));
}
const drawnRows = (page: Page) => page.locator(".tx-table tbody tr[data-rel]").count();
const toEnd = (page: Page) => page.evaluate(() => document.getElementById("body")!.scrollTo(0, 1e6));

test("a very long table in a document draws its rows as they are scrolled to, all of them, those drawn left as they are", async ({ page }) => {
  await long(page, 400);
  expect(await drawnRows(page)).toBe(50);
  await expect(page.locator(".show-more")).toHaveCount(0);
  await cellOf(page, 2, "owner").click();
  await page.evaluate(() => ((window as any).__first = document.querySelector(".tx-table tbody tr[data-rel]")));
  await expect.poll(async () => (await toEnd(page), drawnRows(page))).toBe(400);
  const rels = await page.locator(".tx-table tbody tr[data-rel]").evaluateAll((all) => all.map((r) => (r as HTMLElement).dataset.rel));
  expect(rels).toEqual(data(400).data.rows.map((r) => r.rel));
  expect(await page.evaluate(() => (window as any).__first.isConnected)).toBe(true);
  await expect(cellOf(page, 2, "owner")).toHaveClass(/active/);
  // The rows that came are as the others: the column's width, New after them.
  expect(await cellOf(page, 399, "owner").evaluate((td) => td.style.width)).toBe("320px");
  expect(await page.locator(".tx-table tbody tr:not([data-rel])").evaluateAll((all) => all.map((r) => r.className))).toEqual(["new-row"]);
});

test("the end near while a cell is typed in: the next rows come once it is done", async ({ page }) => {
  await long(page, 400);
  // The end 300 px under what shows, then 150: near enough for the next rows
  // (240), the cell edited still in sight.
  const endAt = (px: number) =>
    page.evaluate(async (px) => {
      const body = document.getElementById("body")!;
      body.scrollTop += document.querySelector(".more")!.getBoundingClientRect().top - body.getBoundingClientRect().bottom - px;
      await new Promise((r) => setTimeout(r, 100));
    }, px);
  await endAt(300);
  expect(await drawnRows(page)).toBe(50);
  await cellOf(page, 36, "owner").dblclick();
  await endAt(150);
  await expect(editor(page)).toBeFocused();
  expect(await drawnRows(page)).toBe(50);
  await page.keyboard.press("Escape");
  await expect.poll(() => drawnRows(page)).toBeGreaterThan(50);
});

test("another layout of the view starts from its first rows, however far the table was scrolled", async ({ page }) => {
  await long(page, 400);
  await expect.poll(async () => (await toEnd(page), drawnRows(page))).toBe(400);
  await receive(page, data(400, { view: "list" }));
  expect(await page.locator(".rows-list li").count()).toBeLessThanOrEqual(125);
});

test("Show N more past a limit goes on as the rows are scrolled to", async ({ page }) => {
  await long(page, 400, { limit: 10 });
  expect(await drawnRows(page)).toBe(10);
  await page.locator(".show-more").click();
  expect(await drawnRows(page)).toBe(50);
  await expect.poll(async () => (await toEnd(page), drawnRows(page))).toBe(400);
});

test("a table tells Textus how wide its columns are, and again as a column widens", async ({ page }) => {
  await table(page);
  const widths = async () => (await sent(page)).filter((m: any) => "contentWidth" in m).map((m: any) => m.contentWidth);
  const frame = await page.locator(".tx-table-frame").evaluate((f) => (f as HTMLElement).offsetWidth - f.querySelector<HTMLElement>("th.rest")!.offsetWidth);
  await expect.poll(widths).toContain(frame);
  await page.locator(".tx-table th[data-key='owner']").evaluate((th) => {
    for (const c of document.querySelectorAll("[data-key='owner']")) (c as HTMLElement).style.width = (c as HTMLElement).style.minWidth = "1000px";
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
  await table(page, 12, {}, WIDE);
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
  await table(page, 12, {}, WIDE);
  await scroller(page, 200);
  expect((await page.locator(".tx-table td.title").first().boundingBox())!.x).toBeLessThan(-100);
});

test("the width a table asks for is its columns', whatever the frame's width", async ({ page }) => {
  // With Textus's own table lines where its checkout is there.
  await table(page, 3, { app: !!appDir() });
  const widths = async () => (await sent(page)).filter((m: any) => "contentWidth" in m).map((m: any) => m.contentWidth);
  const frame = await page.locator(".tx-table-frame").evaluate((f) => (f as HTMLElement).offsetWidth - f.querySelector<HTMLElement>("th.rest")!.offsetWidth);
  for (const width of [900, 700, 380, 1200, 500]) {
    await page.setViewportSize({ width, height: 500 });
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  }
  expect(new Set(await widths())).toEqual(new Set([frame]));
});

test("a wide table's foot, New and Show N more, stays at the left as the columns scroll by", async ({ page }) => {
  await page.setViewportSize({ width: 600, height: 500 });
  await table(page, 30, {}, { limit: 10 });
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
