import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/** The plugins whose tab draws something to zoom (a drawing, a canvas, a
 *  graph, a PDF, a picture) take Cmd +/- and a pinch over it (Textus 1.13,
 *  zoom: "page") and hand them to their own zoom through lib/page-zoom.js. */

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const libs = JSON.parse(read("libs.json"));
const TABS: [string, string, string, string][] = [
  // plugin, its tab's manifest list and id, its page, the script zooming
  ["catvinci.excalidraw", "customEditors", "editor.html", "editor.js"],
  ["catvinci.canvas", "customEditors", "view.html", "view.js"],
  ["catvinci.graph", "views", "global.html", "page.js"],
  ["catvinci.pdf-viewer", "customEditors", "view.html", "view.js"],
  ["catvinci.image-viewer", "customEditors", "view.html", "view.js"],
];

describe.each(TABS)("%s's tab", (id, list, html, script) => {
  it("asks to be told the tab's zoom and zooms its own view by it", () => {
    const manifest = JSON.parse(read(`plugins/${id}/textus-plugin.json`));
    expect(manifest.contributes[list].map((t: { zoom?: string }) => t.zoom)).toContain("page");
    expect(libs[`${id}/lib/page-zoom.js`]).toBe("./shared/page-zoom.js");
    const page = read(`plugins/${id}/${html}`);
    const lib = page.indexOf("textus-resource:lib/page-zoom.js");
    expect(lib).toBeGreaterThan(-1);
    expect(lib).toBeLessThan(page.indexOf(`textus-resource:${script}`));
    expect(read(`plugins/${id}/${script}`)).toMatch(/window\.pageZoom\(api, /);
  });
});
