import { expect, type Page } from "@playwright/test";
import { open, receive, sent } from "./page";

// catvinci.database's table page, as the e2e tests open it: rows of tasks
// with a select, a text and a date column.

const PLUGIN = "catvinci.database";
export const rows = (n: number) =>
  Array.from({ length: n }, (_, i) => ({
    rel: `Tasks/Task ${String(i + 1).padStart(2, "0")}.md`,
    name: `Task ${String(i + 1).padStart(2, "0")}`,
    props: { status: i % 2 ? "Done" : "Doing", owner: "Ana", due: "2026-12-04" },
  }));
export const data = (n: number, spec: Record<string, unknown> = {}) => ({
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

/** Columns of a width each, wider together than the page: tests of a table
 *  that scrolls sideways. */
export const WIDE = { widths: { name: 280, status: 200, owner: 200, due: 200, a: 200, b: 200, c: 200, e: 200 } };

export const errors: string[] = [];
export async function table(page: Page, n = 12, options: { inTab?: boolean; api?: "1.13" | "old"; app?: boolean } = {}, spec = {}) {
  errors.length = 0;
  page.on("pageerror", (e) => errors.push(String(e)));
  await open(page, PLUGIN, "view.html", options);
  await receive(page, data(n, spec));
  await expect(page.locator(".tx-table tbody tr[data-rel]").first()).toBeVisible();
  // The bar fits itself in the next frame.
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
}
export const cellOf = (page: Page, row: number, key: string) =>
  page.locator(".tx-table tbody tr[data-rel]").nth(row).locator(`td[data-key="${key}"]`);
export const sets = async (page: Page) => (await sent(page)).filter((m: any) => m.type === "set" || m.type === "setMany" || m.type === "renamePage");
/** The cell selected, not edited: a click edits it, Esc leaves it so. */
export const pick = async (page: Page, row: number, key: string) => {
  await cellOf(page, row, key).click();
  await page.keyboard.press("Escape");
};
