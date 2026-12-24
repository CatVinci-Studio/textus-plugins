import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { loadPlugin } from "../../tests/plugin-host";

// catvinci.desk-pet's page, as its host draws it, at the size Textus floats
// it: still while nothing happens, and one pose whole at every moment as she
// changes (Textus#964: she grew and shrank for ever, and faded away halfway
// from one pose to the next).

const PLUGIN = new URL("../../plugins/catvinci.desk-pet/", import.meta.url);

async function pet(page: Page) {
  const view = { html: "" };
  loadPlugin("catvinci.desk-pet", {
    app: { state: "active" },
    settings: { get: async () => false },
    ai: { state: async () => ({ state: "idle", model: null }) },
    layout: { panels: async () => ({ ai: { open: true } }), floatingViews: async () => [] },
    views: {
      registerWebview: (_id: string, v: { resolve: (w: unknown) => Promise<void> }) =>
        v.resolve(Object.assign(view, { postMessage() {}, onDidDispose() {}, onDidReceiveMessage() {} })),
    },
  });
  await expect.poll(() => view.html).toContain("<img");
  await page.setViewportSize({ width: 180, height: 200 });
  // Textus's own lengths for what the page's animations are timed by.
  const stub = `<style>:root{--text-caption:11px;--text-secondary:13px;--space-2:8px;--space-4:16px;--dur-fast:120ms;--dur-base:200ms;--ease-standard:ease}</style>
<script>window.acquireTextusApi=()=>({onDidReceiveMessage:(f)=>{window.__receive=f},postMessage(){}});</script>`;
  await page.setContent(
    view.html
      .replace("<head>", `<head>${stub}`)
      .replace(/textus-resource:([^"]+)/g, (_m, file) => `data:image/webp;base64,${readFileSync(new URL(file, PLUGIN)).toString("base64")}`),
  );
  await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode())));
}
/** After `message`, what each frame shows for `ms`: how opaque each picture
 *  in sight is, and the shown one's height. */
const frames = (page: Page, message: object, ms: number) =>
  page.evaluate(
    async ({ message, ms }) => {
      (window as unknown as { __receive: (m: object) => void }).__receive(message);
      const seen: { shown: number[]; height: number }[] = [];
      const end = performance.now() + ms;
      while (performance.now() < end) {
        const shown = [...document.images].map((i) => Number(getComputedStyle(i).opacity)).filter((o) => o > 0);
        seen.push({ shown, height: document.querySelector("img.on")!.getBoundingClientRect().height });
        await new Promise((r) => requestAnimationFrame(r));
      }
      return seen;
    },
    { message, ms },
  );
const running = (page: Page) => page.evaluate(() => document.getAnimations().length);

test("she keeps her size while nothing happens, and nothing is animated", async ({ page }) => {
  await pet(page);
  const seen = await frames(page, { pose: "daydream" }, 1200);
  expect(new Set(seen.slice(1).map((f) => f.height)).size).toBe(1);
  expect(await running(page)).toBe(0);
});

test("a pose gives way to the next with one of them whole in every frame", async ({ page }) => {
  await pet(page);
  await frames(page, { pose: "writing" }, 300);
  const seen = await frames(page, { pose: "happy" }, 300);
  expect(seen.length).toBeGreaterThan(3);
  for (const f of seen) expect(f.shown).toEqual([1]);
});

test("a hop plays once and leaves her still", async ({ page }) => {
  await pet(page);
  await frames(page, { pose: "happy", hop: true }, 50);
  expect(await running(page)).toBe(1);
  await expect.poll(() => running(page)).toBe(0);
});

test("told to breathe and fade, she does, and holds still while Textus is away", async ({ page }) => {
  await pet(page);
  const heights = new Set((await frames(page, { breathe: true, fade: true }, 1200)).map((f) => f.height));
  expect(heights.size).toBeGreaterThan(5);
  const seen = await frames(page, { pose: "happy" }, 300);
  expect(seen.some((f) => f.shown.some((o) => o < 1))).toBe(true);
  const still = await frames(page, { paused: true }, 300);
  expect(new Set(still.slice(1).map((f) => f.height)).size).toBe(1);
  await frames(page, { paused: false, breathe: false, fade: false }, 50);
  expect(await running(page)).toBe(0);
});

test("shown a pose with no word of a hop, as a page just loaded is, she doesn't hop", async ({ page }) => {
  await pet(page);
  await frames(page, { pose: "daydream" }, 50);
  expect(await page.locator("img.hop").count()).toBe(0);
});
