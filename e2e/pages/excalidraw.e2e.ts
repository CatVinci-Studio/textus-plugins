import { expect, test, type Frame, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";

// catvinci.excalidraw's editor page as Textus shows it: a sandboxed frame
// of the app's page, its scripts from the plugin files' own server with
// the app's policy - so an error in them reaches the window as "Script
// error." only, as in textus-plugins#107. Excalidraw's library failing on
// its first run (a body cut short) is loaded again; failing for good, or
// throwing as the drawing is drawn, the tab says why and nothing is saved.

const root = new URL("../../", import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root));
const libs: Record<string, string> = JSON.parse(read("libs.json").toString());
const FILES = "http://textus-plugin.localhost/catvinci.excalidraw/";
const APP = "http://tauri.localhost/";
const SOURCES = "textus-plugin: http://textus-plugin.localhost";
// frames.ts webviewCsp, as Textus 1.5 sets it.
const CSP = [
  "default-src 'none'",
  `script-src 'unsafe-inline' 'wasm-unsafe-eval' data: blob: ${SOURCES}`,
  `style-src 'unsafe-inline' data: ${SOURCES}`,
  `img-src data: blob: ${SOURCES}`,
  `font-src data: ${SOURCES}`,
  `connect-src data: blob: ${SOURCES}`,
  `worker-src data: blob: ${SOURCES}`,
  "frame-src 'none'",
].join("; ");

/** A file of the package, where the build takes it from (libs.json). */
function file(rel: string): Buffer | null {
  for (const [to, from] of Object.entries(libs)) {
    const [plugin, name] = [to.slice(0, to.indexOf("/")), to.slice(to.indexOf("/") + 1)];
    if (plugin !== "catvinci.excalidraw") continue;
    const source = from.startsWith("./") ? from.slice(2) : `node_modules/${from}`;
    if (name === rel) return read(source);
    if (name.endsWith("/") && rel.startsWith(name)) return read(source + rel.slice(name.length));
  }
  try {
    return read(`plugins/catvinci.excalidraw/${rel}`);
  } catch {
    return null;
  }
}

/** Runs in the frame, before the page's scripts: Textus's page API, what
 *  it is sent and what it logs. */
function apiStub() {
  const w = window as unknown as Record<string, unknown>;
  const sent: { type: string }[] = [];
  const logged: string[] = [];
  const receivers: ((m: unknown) => void)[] = [];
  const strings: Record<string, string> = { failed: "This drawing can't be read: {0}", broken: "Excalidraw couldn't start: {0}" };
  for (const level of ["error", "warn"] as const) {
    const own = console[level];
    console[level] = (...parts: unknown[]) => {
      logged.push(parts.map((p) => (p instanceof Error ? p.message : String(p))).join(" "));
      own.apply(console, parts);
    };
  }
  window.addEventListener("error", (e) => logged.push(e.error ? String(e.error.message) : e.message));
  const api = {
    language: "en",
    view: { zoom: 1, scale: 1, ratio: 1 },
    t: (key: string, ...args: string[]) => (strings[key] ?? key).replace("{0}", args[0] ?? ""),
    postMessage: (m: { type: string }) => sent.push(m),
    onDidReceiveMessage: (fn: (m: unknown) => void) => receivers.push(fn),
    onDidChangeView: () => ({ dispose() {} }),
    onWillClose: () => {},
  };
  w.acquireTextusApi = () => api;
  w.__sent = sent;
  w.__logged = logged;
  w.__receive = (m: unknown) => receivers.forEach((fn) => fn(m));
}

const SCENE = {
  type: "excalidraw",
  elements: [{ id: "r", type: "rectangle", x: 10, y: 10, width: 120, height: 80, angle: 0, strokeColor: "#1e1e1e", backgroundColor: "transparent", fillStyle: "solid", strokeWidth: 2, strokeStyle: "solid", roughness: 1, opacity: 100, groupIds: [], frameId: null, roundness: null, seed: 1, version: 3, versionNonce: 1, isDeleted: false, boundElements: null, updated: 1, link: null, locked: false }],
  appState: { viewBackgroundColor: "#ffffff" },
  files: {},
};

/** The editor's page opened, Excalidraw's library served as `lib` says:
 *  each request in turn the whole of it, or a body cut short. */
async function editor(page: Page, lib: (n: number, whole: Buffer) => Buffer): Promise<{ frame: Frame; asked: () => number }> {
  let asked = 0;
  await page.route(`${FILES}**`, (route) => {
    const rel = new URL(route.request().url()).pathname.replace("/catvinci.excalidraw/", "");
    const body = file(rel);
    const headers = { "access-control-allow-origin": "*", "content-type": rel.endsWith(".js") ? "text/javascript" : rel.endsWith(".woff2") ? "font/woff2" : "application/octet-stream" };
    if (!body) return route.fulfill({ status: 404, headers, body: "" });
    route.fulfill({ status: 200, headers, body: rel === "lib/excalidraw.js" ? lib(++asked, body) : body });
  });
  const html = read("plugins/catvinci.excalidraw/editor.html")
    .toString()
    .replaceAll("textus-resource:", FILES)
    .replace("<head>", `<head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${CSP}"><script>(${apiStub.toString()})();</script>`);
  const srcdoc = html.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
  await page.route(APP, (route) => route.fulfill({ contentType: "text/html", body: `<!doctype html><iframe sandbox="allow-scripts" style="width:880px;height:640px;border:0" srcdoc="${srcdoc}"></iframe>` }));
  await page.goto(APP);
  const frame = page.frames()[1];
  await frame.waitForLoadState("load");
  return { frame, asked: () => asked };
}

const sent = (frame: Frame) => frame.evaluate(() => (window as unknown as { __sent: { type: string }[] }).__sent.map((m) => m.type));
const logged = (frame: Frame) => frame.evaluate(() => (window as unknown as { __logged: string[] }).__logged.slice());
const scene = (frame: Frame) => frame.evaluate((s) => (window as unknown as { __receive: (m: unknown) => void }).__receive({ type: "scene", scene: s }), SCENE);
/** The tab going away: what is unsaved is sent then. */
const leave = (frame: Frame) => frame.evaluate(() => window.dispatchEvent(new Event("pagehide")));
/** The first part of the library only, as a download cut short: it doesn't parse. */
const cut = (whole: Buffer) => whole.subarray(0, 200000);

test("the library whole the first time: the drawing shows, the library asked for once", async ({ page }) => {
  const { frame, asked } = await editor(page, (_n, whole) => whole);
  await expect.poll(() => sent(frame)).toEqual(["ready"]);
  await scene(frame);
  await expect(frame.locator(".excalidraw canvas").first()).toBeVisible();
  await expect(frame.locator("#status")).toBeHidden();
  expect(asked()).toBe(1);
});

test("the library failing on its first run only: loaded again, the drawing shows (textus-plugins#107)", async ({ page }) => {
  const { frame, asked } = await editor(page, (n, whole) => (n === 1 ? cut(whole) : whole));
  await expect.poll(() => sent(frame)).toEqual(["ready"]);
  await scene(frame);
  await expect(frame.locator(".excalidraw canvas").first()).toBeVisible();
  await expect(frame.locator("#status")).toBeHidden();
  expect(asked()).toBe(2);
  expect(await logged(frame)).toContain("Excalidraw's library didn't run; loading it again.");
});

test("the library failing every time: the tab says so, what it threw is logged whole, nothing is saved", async ({ page }) => {
  const { frame } = await editor(page, (_n, whole) => cut(whole));
  await expect(frame.locator("#status")).toHaveText("Excalidraw couldn't start: Excalidraw's library didn't run.");
  // The second run's own error, not the window's "Script error.".
  await expect.poll(async () => (await logged(frame)).some((l) => /SyntaxError|Unexpected|Unterminated|end of (input|script)/i.test(l))).toBe(true);
  await leave(frame);
  expect(await sent(frame)).toEqual([]);
});

test("a drawing that throws as it is drawn: the tab says why, and leaving saves nothing over the file", async ({ page }) => {
  const { frame } = await editor(page, (_n, whole) => Buffer.concat([whole, Buffer.from('\n;globalThis.ExcalidrawKit.Excalidraw = function () { throw new Error("Drawn wrong."); };')]));
  await expect.poll(() => sent(frame)).toEqual(["ready"]);
  await scene(frame);
  await expect(frame.locator("#status")).toHaveText("Excalidraw couldn't start: Drawn wrong.");
  await leave(frame);
  expect(await sent(frame)).toEqual(["ready"]);
});
