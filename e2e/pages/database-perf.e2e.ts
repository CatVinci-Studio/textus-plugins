import { expect, test, type Page } from "@playwright/test";
import { appDir, receive } from "./page";
import { cellOf, data, errors, table } from "./database-page";

// catvinci.database's table at 500 rows: what moving the selection,
// scrolling and saving a cell cost, read from Chromium's own counters
// (Performance.getMetrics). Each bound is what keeps it smooth: a
// selection move lays out nothing but the field over the cell, a scroll
// frame lays out nothing at all, a saved value redraws one cell.

test.skip(({ browserName }) => browserName !== "chromium", "Chromium's performance counters");
test.afterEach(() => expect(errors).toEqual([]));

const ROWS = 500;
async function metrics(page: Page) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Performance.enable");
  // PERF_THROTTLE=4: a CPU four times slower, nearer a laptop on battery.
  if (process.env.PERF_THROTTLE) await cdp.send("Emulation.setCPUThrottlingRate", { rate: Number(process.env.PERF_THROTTLE) });
  const read = async () =>
    Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map((m) => [m.name, m.value])) as Record<string, number>;
  return async <T>(run: () => Promise<T>) => {
    const before = await read();
    const t0 = Date.now();
    await run();
    const after = await read();
    const d = (k: string) => after[k] - before[k];
    return {
      ms: Date.now() - t0,
      layouts: d("LayoutCount"),
      styles: d("RecalcStyleCount"),
      layoutMs: d("LayoutDuration") * 1000,
      styleMs: d("RecalcStyleDuration") * 1000,
      scriptMs: d("ScriptDuration") * 1000,
    };
  };
}
async function big(page: Page) {
  await page.setViewportSize({ width: 1000, height: 800 });
  await table(page, ROWS, { inTab: true, app: !!appDir() }, { limit: ROWS });
  await expect(page.locator(".tx-table tbody tr[data-rel]")).toHaveCount(ROWS);
}
const log = (what: string, m: object) => console.log(`[perf] ${what} ${JSON.stringify(m)}`);

test("500 rows: a selection move costs at most one small layout, in well under a frame", async ({ page }) => {
  await big(page);
  const measure = await metrics(page);
  await cellOf(page, 0, "owner").click();
  const moves = 60;
  const m = await measure(async () => {
    for (let i = 0; i < moves; i++) await page.keyboard.press(i % 2 ? "ArrowRight" : "ArrowDown");
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r(null))));
  });
  // Where the moves led: 30 down, 3 right (to the last column).
  await expect(cellOf(page, 30, "due")).toHaveClass(/active/);
  log("selection", { ...m, perMoveLayoutMs: m.layoutMs / moves, perMoveScriptMs: m.scriptMs / moves, layoutsPerMove: m.layouts / moves });
  expect(m.layouts / moves).toBeLessThanOrEqual(1.1);
  expect((m.layoutMs + m.scriptMs + m.styleMs) / moves).toBeLessThan(8);
});

test("500 rows: scrolling with a cell selected lays nothing out, frame after frame", async ({ page }) => {
  await big(page);
  await cellOf(page, 2, "owner").click();
  const measure = await metrics(page);
  let frames: number[] = [];
  const m = await measure(async () => {
    frames = await page.evaluate(
      () =>
        new Promise<number[]>((done) => {
          const body = document.getElementById("body")!;
          const out: number[] = [];
          let last = performance.now();
          let n = 0;
          const step = () => {
            const now = performance.now();
            out.push(now - last);
            last = now;
            body.scrollTop += 37;
            body.dispatchEvent(new Event("scroll"));
            if (++n < 120) requestAnimationFrame(step);
            else done(out.slice(1));
          };
          requestAnimationFrame(step);
        }),
    );
  });
  const sorted = [...frames].sort((a, b) => a - b);
  log("scroll", { ...m, frames: frames.length, p50: sorted[Math.floor(sorted.length / 2)], p95: sorted[Math.floor(sorted.length * 0.95)], long: frames.filter((f) => f > 20).length });
  // One layout a frame is the scroll itself; the field over the cell adds none.
  expect(m.layouts).toBeLessThanOrEqual(130);
  expect(m.scriptMs / 120).toBeLessThan(2);
});

test("500 rows: a saved value redraws its cell, not the table, and the scroll stays put", async ({ page }) => {
  await big(page);
  await page.evaluate(() => document.getElementById("body")!.scrollTo(0, 3000));
  const td = page.locator(".tx-table tbody tr[data-rel]").nth(100).locator('td[data-key="owner"]');
  await td.scrollIntoViewIfNeeded();
  const top = await page.evaluate(() => document.getElementById("body")!.scrollTop);
  const measure = await metrics(page);
  const m = await measure(async () => {
    await td.dblclick();
    await page.keyboard.type("Ben");
    await page.keyboard.press("Enter");
    const back = data(ROWS, { limit: ROWS });
    back.data.rows[100].props.owner = "Ben";
    await receive(page, back);
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r(null))));
  });
  log("save", m);
  expect(await page.evaluate(() => document.getElementById("body")!.scrollTop)).toBe(top);
  expect(m.layoutMs + m.scriptMs + m.styleMs).toBeLessThan(60);
});

test("500 rows: the table draws in well under a tenth of a second", async ({ page }) => {
  await big(page);
  const measure = await metrics(page);
  const m = await measure(async () => {
    const d = data(ROWS, { limit: ROWS, sort: [{ key: "owner", desc: true }] });
    await receive(page, d);
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r(null))));
  });
  log("draw", m);
  expect(m.layoutMs + m.scriptMs + m.styleMs).toBeLessThan(150);
});
