import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { appDir, receive } from "./page";
import { cellOf, data, errors, table } from "./database-page";

// catvinci.database's table at Notion's density, with Textus's own
// stylesheets round it (Interface Size Medium): its sizes, the block's
// fixed scale, and the editor opening on the cell's text where it was.

test.afterEach(() => expect(errors).toEqual([]));

const near = (a: number, b: number, by = 1) => expect(Math.abs(a - b), `${a} ≈ ${b}`).toBeLessThanOrEqual(by);
const rect = (page: Page, selector: string) => page.locator(selector).first().evaluate((n) => n.getBoundingClientRect().toJSON());
const style = (page: Page, selector: string, prop: string) =>
  page.locator(selector).first().evaluate((n, p) => getComputedStyle(n).getPropertyValue(p), prop);

const needsApp = () => test.skip(!appDir(), "needs the Textus app's checkout (TEXTUS_APP_DIR)");

test("Notion's sizes: 14 px text, 33 px rows, a 32 px head, 6/8 px padding, 280 and 200 px columns", async ({ page }) => {
  needsApp();
  await table(page, 6, { app: true });
  const d = data(6);
  d.data.columns = ["status", "owner", "due", "tags"];
  (d.data.types as Record<string, string>).tags = "tags";
  d.data.rows.forEach((r) => ((r.props as Record<string, unknown>).tags = ["a", "b"]));
  await receive(page, d);
  expect(await style(page, ".tx-table td.cell-text", "font-size")).toBe("14px");
  expect(await style(page, ".tx-table td.title", "font-size")).toBe("14px");
  expect(await style(page, ".tx-table th", "font-size")).toBe("14px");
  // Every row as tall, with tags in it or not.
  const rows = await page.locator(".tx-table tbody tr[data-rel]").evaluateAll((trs) => trs.map((tr) => tr.getBoundingClientRect().height));
  for (const h of rows) near(h, 33);
  near((await rect(page, ".tx-table thead tr")).height, 32);
  expect(await style(page, ".tx-table td.cell-text", "padding")).toBe("6px 8px");
  near((await rect(page, ".tx-table th[data-key='name']")).width, 280);
  near((await rect(page, ".tx-table th[data-key='owner']")).width, 200);
  // The head's icons as tall as its text.
  near((await rect(page, ".tx-table th .tx-icon")).height, 14, 0.5);
  // Grid lines are the theme's hairlines.
  expect(await style(page, ".tx-table td.cell-text", "border-bottom-width")).toBe("1px");
});

test("the bar at the same density: tabs, chips and New 28 px tall, their words 14 px", async ({ page }) => {
  needsApp();
  await page.setViewportSize({ width: 1200, height: 500 });
  await table(page, 4, { app: true }, { sort: [{ key: "due", desc: false }], filters: [{ key: "owner", op: "has", value: "An" }] });
  for (const s of ["#rules .tx-chip", "#add", "#views"]) near((await rect(page, s)).height, 28);
  for (const s of ["#rules .tx-chip", "#add", "#views .tx-segment"]) expect(await style(page, s, "font-size")).toBe("14px");
});

test("the base block is drawn at the interface's size and the editor's full width", async () => {
  const manifest = JSON.parse(readFileSync(new URL("../../plugins/catvinci.database/textus-plugin.json", import.meta.url), "utf8"));
  const block = manifest.contributes.codeBlocks.find((b: { language: string }) => b.language === "base");
  expect(block).toMatchObject({ zoom: "fixed", width: "full" });
});

test("the editor opens on the cell's text where it was: same font, same start, same line", async ({ page }) => {
  needsApp();
  await table(page, 6, { app: true });
  for (const [row, key] of [[1, "owner"], [2, "name"], [3, "due"]] as const) {
    const td = cellOf(page, row, key);
    const before = await td.evaluate((cell) => {
      const node = cell.querySelector(".name") || cell;
      const text = [...node.childNodes].find((n) => n.nodeType === 3)!;
      const r = document.createRange();
      r.selectNodeContents(text);
      const box = r.getBoundingClientRect();
      const s = getComputedStyle(node as Element);
      return { left: box.left, mid: box.top + box.height / 2, font: [s.fontFamily, s.fontSize, s.fontWeight].join("|") };
    });
    await td.dblclick();
    const field = page.locator("textarea.cell-editor:not(.sink)");
    const after = await field.evaluate((t: HTMLTextAreaElement) => {
      const s = getComputedStyle(t);
      const box = t.getBoundingClientRect();
      const top = box.top + parseFloat(s.borderTopWidth) + parseFloat(s.paddingTop);
      return { left: box.left + parseFloat(s.borderLeftWidth) + parseFloat(s.paddingLeft), mid: top + parseFloat(s.lineHeight) / 2, font: [s.fontFamily, s.fontSize, s.fontWeight].join("|") };
    });
    expect(after.font).toBe(before.font);
    near(after.left, before.left, 0.5);
    near(after.mid, before.mid, 1);
    await page.keyboard.press("Escape");
  }
});

test("nothing that opens over the table makes the block taller: the page's height stays", async ({ page }) => {
  needsApp();
  await page.setViewportSize({ width: 360, height: 700 });
  const rules = { sort: [{ key: "due", desc: false }], filters: [{ key: "owner", op: "has", value: "An" }, { key: "status", op: "in", value: ["Doing"] }] };
  // As Textus measures a block's page (webview-api.js contentHeight).
  const height = () =>
    page.evaluate(() =>
      Math.max(...[...document.body.children].filter((c) => getComputedStyle(c).position !== "fixed" && getComputedStyle(c).display !== "none").map((c) => c.getBoundingClientRect().bottom)),
    );
  // A short block: the folded rules' bubble reaches past its foot.
  await table(page, 1, { app: true }, rules);
  const short = await height();
  await page.locator("#rules-fold").click();
  await expect(page.locator(".rules-popover")).toBeVisible();
  expect(await height()).toBe(short);
  await page.keyboard.press("Escape");
  // The filter's bubble for a select.
  await page.locator("#rules-fold").click();
  await page.locator(".rules-popover .tx-chip").nth(1).click();
  await expect(page.locator(".filter-popover")).toBeVisible();
  expect(await height()).toBe(short);
  // A date's month where the block has room for it either side.
  await table(page, 12, { app: true }, rules);
  const start = await height();
  await cellOf(page, 6, "due").dblclick();
  await expect(page.locator(".date-pop")).toBeVisible();
  expect(await height()).toBe(start);
});
