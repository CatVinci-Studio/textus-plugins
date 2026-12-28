import { expect, test, type Page } from "@playwright/test";
import { receive } from "./page";
import { cellOf, data, errors, WIDE } from "./database-page";
import { table } from "./database-page";

// catvinci.database's table, scrolled down and sideways in a block held to
// Textus's height: a value changed in any way - typed, picked from the
// month or the select's menu, pasted, cleared, undone - leaves the table
// where it was scrolled, and the selection on the note it was on, even when
// the view sorts by what was changed (the row stays in place, as in
// Notion, until the view's rules change).

test.afterEach(() => expect(errors).toEqual([]));

const N = 300;
const EXTRA = ["a", "b", "c", "e"];
type Row = { rel: string; name: string; props: Record<string, unknown> };

/** The host's side: the notes, sorted as the view says, sent back after
 *  each change the page asks for. */
async function scene(page: Page, sort: { key: string; desc: boolean }[], filters: unknown[] = []) {
  await page.setViewportSize({ width: 900, height: 700 });
  const spec = { sort, filters, limit: N, ...WIDE };
  await table(page, 5, {}, spec);
  await page.evaluate(() => document.documentElement.style.setProperty("--block-max-height", "420px"));
  const notes: Row[] = data(N).data.rows.map((r, i) => ({ ...r, props: { ...r.props, owner: "N" + String(i).padStart(3, "0"), ...Object.fromEntries(EXTRA.map((k) => [k, k])) } }));
  const send = async () => {
    const d = data(N, spec);
    // The columns changed far to the right, seen once scrolled there.
    d.data.columns = d.data.keys = [...EXTRA, "owner", "due", "status"];
    Object.assign(d.data.types, Object.fromEntries(EXTRA.map((k) => [k, "text"])));
    // The one filter these tests set: owners with an N.
    const rows = notes.filter((r) => !filters.length || String(r.props.owner).includes("N")).map((r) => ({ ...r, props: { ...r.props } }));
    for (const s of sort) rows.sort((x, y) => String(x.props[s.key] ?? "").localeCompare(String(y.props[s.key] ?? "")) * (s.desc ? -1 : 1));
    d.data.rows = rows;
    await receive(page, d);
  };
  await send();
  // The page asks; the host writes the notes and sends the rows back.
  const answer = async () => {
    const asked = await page.evaluate(() => (window as any).__sent.splice(0));
    for (const m of asked) {
      const cells = m.type === "set" ? [m] : m.type === "setMany" ? m.cells : [];
      for (const c of cells) notes.find((r) => r.rel === c.rel)!.props[c.key] = c.value;
    }
    await send();
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  };
  await page.evaluate(() => document.getElementById("body")!.scrollTo(800, 3000));
  const where = () =>
    page.evaluate(() => {
      const body = document.getElementById("body")!;
      const td = document.querySelector(".tx-table td.active") as HTMLElement | null;
      const tr = td && td.closest("tr");
      return { x: body.scrollLeft, y: body.scrollTop, rel: tr && tr.getAttribute("data-rel"), key: td && td.dataset.key, row: tr ? [...tr.parentElement!.children].indexOf(tr) : -1 };
    });
  /** A click on the cell where it shows, its edit left: only selected. */
  const pick = async (row: number, key: string) => {
    const box = (await cellOf(page, row, key).boundingBox())!;
    await page.mouse.click(box.x + 20, box.y + box.height / 2);
    await page.keyboard.press("Escape");
  };
  return { answer, where, pick };
}

for (const sorted of [false, true]) {
  test(`a value changed in a scrolled table keeps the scroll and the selection${sorted ? ", sorted by what changed" : ""}`, async ({ page }) => {
    const { answer, where, pick } = await scene(page, sorted ? [{ key: "owner", desc: false }] : []);
    await pick(100, "owner");
    const at = await where();
    expect(at.rel).toBe("Tasks/Task 101.md");
    expect([at.x, at.y]).toEqual([800, 3000]);
    const stays = async (what: string) => {
      await answer();
      const now = await where();
      expect(now, what).toEqual(at);
    };
    // Typed: "Zed" sorts last; Enter keeps the cell selected.
    await page.keyboard.type("Zed");
    await page.keyboard.press("Enter");
    await stays("typed");
    // Cleared: an empty value sorts first.
    await page.keyboard.press("Delete");
    await stays("cleared");
    // Undone.
    await page.keyboard.press("ControlOrMeta+z");
    await stays("undone");
    // Pasted.
    await page.evaluate(() => ((window as any).__clipboard = "Aaa"));
    await page.keyboard.press("ControlOrMeta+v");
    await stays("pasted");
    // The select's menu, and the month: the selection moves there by a
    // click, the table stays put.
    await page.evaluate(() => ((window as any).acquireTextusApi().menu = async () => "Done"));
    await pick(100, "status");
    const statusAt = await where();
    await page.keyboard.press("Enter");
    await answer();
    expect(await where(), "picked from the menu").toEqual(statusAt);
    await pick(100, "due");
    const dueAt = await where();
    await page.keyboard.press("Enter");
    await page.locator(".date-pop-day:not(.other)").nth(9).click();
    await page.keyboard.press("Enter");
    await answer();
    expect(await where(), "picked from the month").toEqual(dueAt);
  });
}

test("a value that takes its row out of the view's filter: the table drawn again stays where it was scrolled, the selection on the row now there", async ({ page }) => {
  const { answer, where, pick } = await scene(page, [], [{ key: "owner", op: "has", value: "N" }]);
  await pick(100, "owner");
  const at = await where();
  await page.keyboard.type("Zed");
  await page.keyboard.press("Enter");
  await answer();
  expect(await where()).toEqual({ ...at, rel: "Tasks/Task 102.md" });
});

test("a swipe that scrolls the rows is held in them to its end; at rest at the top or end the next one is the document's", async ({ page }) => {
  await scene(page, []);
  const body = page.locator("#body");
  const held = () => body.evaluate((b) => getComputedStyle(b).overscrollBehaviorY);
  const to = (y: number) => body.evaluate((b, y) => b.scrollTo(b.scrollLeft, y < 0 ? b.scrollHeight : y), y);
  // The scene is left scrolled part of the way: from the top.
  await to(0);
  await expect.poll(held).toBe("auto");
  await to(200);
  await expect.poll(held).toBe("contain");
  // Between its ends it stays so.
  await page.waitForTimeout(400);
  expect(await held()).toBe("contain");
  // Arrived at the end, the momentum's steps still come: held till they stop.
  await to(-1);
  const during = await body.evaluate(async (b) => {
    const seen: string[] = [];
    for (let i = 0; i < 12; i++) {
      b.dispatchEvent(new WheelEvent("wheel", { deltaY: 10, bubbles: true }));
      await new Promise((done) => setTimeout(done, 50));
      seen.push(getComputedStyle(b).overscrollBehaviorY);
    }
    return seen;
  });
  expect([...new Set(during)]).toEqual(["contain"]);
  await expect.poll(held).toBe("auto");
  await to(0);
  await expect.poll(held).toBe("auto");
});
