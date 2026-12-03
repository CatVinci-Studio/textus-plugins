import { readFileSync } from "node:fs";
import type { Page } from "@playwright/test";

/** A plugin's page as Textus would show it, its `textus-resource:` files
 *  inlined (lib/ from libs.json), with a stand-in page API: what the page
 *  sends is in `window.__sent`, `window.__receive(message)` plays a message
 *  in, `window.__close()` closes it. `api` "1.13" has view, setContentWidth
 *  and onWillClose; "old" has none of them. */

const root = new URL("../../", import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), "utf8");
const libs: Record<string, string> = JSON.parse(read("libs.json"));

function file(plugin: string, name: string) {
  const lib = libs[`${plugin}/${name}`];
  return read(lib ? lib.replace(/^\.\//, "") : `plugins/${plugin}/${name}`);
}

export function html(plugin: string, page: string, options: { inTab?: boolean; api?: "1.13" | "old" } = {}) {
  const manifest = JSON.parse(read(`plugins/${plugin}/textus-plugin.json`));
  const strings = manifest.l10n?.en ?? {};
  let out = read(`plugins/${plugin}/${page}`)
    .replace(/<link rel="stylesheet" href="textus-resource:([^"]+)" \/>/g, (_m, name) => `<style>${file(plugin, name)}</style>`)
    .replace(/<script src="textus-resource:([^"]+)"><\/script>/g, (_m, name) => `<script>${file(plugin, name).replace(/<\/script/g, "<\\/script")}</script>`);
  if (options.inTab) out = out.replace("<body>", '<body class="in-tab">');
  const stub = `<script>(${apiStub.toString()})(${JSON.stringify(strings)}, ${JSON.stringify(options.api ?? "1.13")});</script>`;
  return out.replace("<head>", `<head>${stub}<style>:root{--ui-accent:rgb(0, 102, 255);--ui-text:rgb(20, 20, 20);--space-1:4px;--space-2:8px;--control-height:28px;--control-height-sm:24px}.tx-table{border-collapse:collapse}.tx-table td,.tx-table th{border:1px solid #ddd;padding:0 8px}.tx-table-grip{display:inline-block;width:12px;height:8px}</style>`);
}

/** Runs in the page, before its scripts. */
function apiStub(strings: Record<string, string>, version: string) {
  const w = window as unknown as Record<string, unknown>;
  const sent: unknown[] = [];
  const receivers: ((m: unknown) => void)[] = [];
  const closers: (() => void)[] = [];
  let state: unknown = null;
  const api: Record<string, unknown> = {
    language: "en",
    t: (key: string) => strings[key] ?? key,
    postMessage: (m: unknown) => sent.push(m),
    onMessage: (fn: (m: unknown) => void) => receivers.push(fn),
    onDidReceiveMessage: (fn: (m: unknown) => void) => receivers.push(fn),
    getState: () => state,
    setState: (s: unknown) => (state = s),
    menu: async () => null,
    textItems: async () => [],
    onExport: () => {},
  };
  if (version === "1.13") {
    api.view = { zoom: 1, scale: 1, ratio: 1 };
    api.onDidChangeView = () => ({ dispose() {} });
    api.onWillClose = (fn: () => void) => closers.push(fn);
    api.setContentWidth = (px: number | null) => sent.push({ contentWidth: px });
  }
  w.acquireTextusApi = () => api;
  w.__sent = sent;
  w.__receive = (m: unknown) => receivers.forEach((fn) => fn(m));
  w.__close = () => closers.forEach((fn) => fn());
  // Monday first, six weeks.
  const monthDays = (year: number, month: number) => {
    const first = new Date(year, month, 1);
    const start = new Date(year, month, 1 - ((first.getDay() + 6) % 7));
    const today = new Date().toISOString().slice(0, 10);
    return Array.from({ length: 42 }, (_, i) => {
      const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      return { date: iso, day: d.getDate(), inMonth: d.getMonth() === month, today: iso === today };
    });
  };
  w.textus = { monthDays, resizeHandle() {}, drag: { reorder() {} } };
}

export async function open(page: Page, plugin: string, file: string, options?: Parameters<typeof html>[2]) {
  await page.setContent(html(plugin, file, options));
}

export const sent = (page: Page) => page.evaluate(() => (window as unknown as { __sent: unknown[] }).__sent.slice());
export const receive = (page: Page, message: unknown) =>
  page.evaluate((m) => (window as unknown as { __receive: (m: unknown) => void }).__receive(m), message);
