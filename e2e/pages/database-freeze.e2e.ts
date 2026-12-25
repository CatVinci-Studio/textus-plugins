import { expect, test, type Page } from "@playwright/test";
import { receive, sent } from "./page";
import { cellOf, data, errors, table, WIDE } from "./database-page";

// catvinci.database's frozen columns, as Notion's "Freeze up to column":
// the title alone by default; a column's menu freezes the columns up to it
// or lets them all go, kept in the view (frozenColumns). The frozen ones
// stay at the left as the rest scroll under them, and a cell reached by
// the keys comes out from under them and the head.

test.afterEach(() => expect(errors).toEqual([]));

const KEYS = ["status", "owner", "due", "a", "b", "c", "e"];
const wide = (freeze: number | null, n = 40) => {
  const d = data(n, { freeze, limit: n, ...WIDE });
  d.data.columns = d.data.keys = KEYS;
  Object.assign(d.data.types, { a: "text", b: "text", c: "text", e: "text" });
  d.data.rows.forEach((r) => Object.assign(r.props, { a: "a", b: "b", c: "c", e: "e" }));
  return d;
};
/** Within a pixel: a frozen cell sticks at the edge its border was past. */
const near = (a: number, b: number) => expect(Math.abs(a - b), `${a} ≈ ${b}`).toBeLessThanOrEqual(1);
/** Where each column's head shows, left from #body's left edge. */
const lefts = (page: Page) =>
  page.evaluate(() => {
    const body = document.getElementById("body")!.getBoundingClientRect().left;
    return Object.fromEntries([...document.querySelectorAll(".tx-table thead th[data-key]")].map((th) => [(th as HTMLElement).dataset.key, Math.round(th.getBoundingClientRect().left - body)]));
  });
const scrollBy = (page: Page, x: number) => page.evaluate((x) => document.getElementById("body")!.scrollBy(x, 0), x);
/** The menu of `key`'s head: its items' values, and the one picked. */
async function menu(page: Page, key: string, pick: string | null) {
  await page.evaluate((pick) => {
    const api = (window as any).acquireTextusApi();
    api.menu = async (items: any[]) => (((window as any).__items = items.filter((i) => i && i.value).map((i) => i.value)), pick);
  }, pick);
  await page.locator(`.tx-table th[data-key="${key}"]`).click();
  return page.evaluate(() => (window as any).__items as string[]);
}
const specs = async (page: Page) => (await sent(page)).filter((m: any) => m.type === "spec").map((m: any) => m.spec);

async function scene(page: Page, freeze: number | null) {
  await page.setViewportSize({ width: 1200, height: 600 });
  await table(page, 4, { inTab: true });
  await receive(page, wide(freeze));
}

test("by default the title alone stays at the left as the columns scroll", async ({ page }) => {
  await scene(page, null);
  const at = await lefts(page);
  await scrollBy(page, 300);
  const now = await lefts(page);
  near(now.name, at.name);
  near(now.status, at.status - 300);
  // Its menu lets it go; another column's freezes up to it.
  expect(await menu(page, "name", null)).toContain("unfreeze");
  expect(await menu(page, "owner", "freeze")).toContain("freeze");
  expect(await specs(page)).toEqual([{ freeze: 3 }]);
});

test("frozen up to a column: those columns stay, each beside the one before; unfrozen, none does", async ({ page }) => {
  await scene(page, 3);
  const at = await lefts(page);
  await scrollBy(page, 400);
  const now = await lefts(page);
  for (const k of ["name", "status", "owner"]) near(now[k], at[k]);
  near(now.due, at.due - 400);
  // The cells under them too, not only the head.
  const cell = (await cellOf(page, 5, "owner").boundingBox())!;
  const head = (await page.locator('.tx-table th[data-key="owner"]').boundingBox())!;
  expect(Math.round(cell.x)).toBe(Math.round(head.x));
  // A frozen column's menu lets them go.
  expect(await menu(page, "status", "unfreeze")).toContain("unfreeze");
  expect(await specs(page)).toEqual([{ freeze: 0 }]);
  await receive(page, wide(0));
  await scrollBy(page, -1000);
  const none = await lefts(page);
  await scrollBy(page, 200);
  near((await lefts(page)).name, none.name - 200);
});

test("a cell reached by the arrows comes out from under the frozen columns and the head", async ({ page }) => {
  await scene(page, 2);
  await page.setViewportSize({ width: 900, height: 600 });
  const titleRight = async () => (await page.locator('.tx-table th[data-key="status"]').boundingBox())!;
  await cellOf(page, 20, "c").click();
  await page.evaluate(() => document.getElementById("body")!.scrollBy(10000, 0));
  // Left, cell by cell, to the first column that scrolls: never under the frozen two.
  for (let i = 0; i < 4; i++) await page.keyboard.press("ArrowLeft");
  const frozenRight = (await titleRight()).x + (await titleRight()).width;
  const owner = (await cellOf(page, 20, "owner").boundingBox())!;
  await expect(cellOf(page, 20, "owner")).toHaveClass(/active/);
  expect(owner.x).toBeGreaterThanOrEqual(frozenRight - 1);
  // Up past the top of what shows: the row comes out from under the head.
  const head = (await page.locator('.tx-table th[data-key="owner"]').boundingBox())!;
  await page.evaluate((y) => document.getElementById("body")!.scrollBy(0, y), (await cellOf(page, 20, "owner").boundingBox())!.y - head.y - head.height);
  await page.keyboard.press("ArrowUp");
  const up = (await cellOf(page, 19, "owner").boundingBox())!;
  expect(up.y).toBeGreaterThanOrEqual(head.y + head.height - 1);
});

test("frozen past three quarters of the block, the columns past it scroll with the rest", async ({ page }) => {
  await scene(page, 5);
  await page.setViewportSize({ width: 900, height: 600 });
  // Placed again as the block's width changes.
  await expect.poll(() => page.evaluate(() => document.querySelector(".tx-table td.frozen[data-key='owner']") && getComputedStyle(document.querySelector(".tx-table td.frozen[data-key='owner']")!).left)).toBe("auto");
  const at = await lefts(page);
  await scrollBy(page, 400);
  const now = await lefts(page);
  near(now.status, at.status);
  near(now.owner, at.owner - 400);
});
