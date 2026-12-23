import { describe, expect, it } from "vitest";
import { type Any, page } from "./page-harness";

/** Pages told by Textus 1.13 that they close (onWillClose) or that their
 *  tab's zoom changed (zoom: "page"), and the same pages on an older
 *  Textus, which tells them neither. */

describe("a tab's own zoom (shared/page-zoom.js)", () => {
  it("is told each change of the tab's zoom as a factor of the one before", () => {
    const p = page({ zoom: 1.2, scale: 1, ratio: 2 });
    p.load("shared/page-zoom.js");
    const factors: number[] = [];
    p.context.pageZoom(p.api, (f: number) => factors.push(f));
    p.setView({ zoom: 1.2, scale: 1, ratio: 2 });
    p.setView({ zoom: 1.32, scale: 1, ratio: 2 });
    p.setView({ zoom: 1, scale: 1, ratio: 2 });
    expect(factors).toHaveLength(2);
    expect(factors[0]).toBeCloseTo(1.1);
    expect(factors[1]).toBeCloseTo(1 / 1.32);
  });

  it("does nothing on a Textus without views", () => {
    const p = page(null);
    p.load("shared/page-zoom.js");
    expect(p.context.pageZoom(p.api, () => {})).toBeNull();
  });
});

function board(view: Parameters<typeof page>[0] = undefined) {
  const p = page(view);
  p.context.textus = { drag: { reorder() {} } };
  p.context.drag = { sortable() {} };
  for (const f of ["shared/inline-field.js", "shared/wiki-links.js", "plugins/catvinci.kanban/kanban-markdown.js", "plugins/catvinci.kanban/board-edit.js", "plugins/catvinci.kanban/board.js"])
    p.load(f);
  p.receive({ type: "file", text: "---\nkanban-plugin: board\n---\n\n## Todo\n\n- [ ] Outline\n" });
  const box = p.made.find((n) => n.tagName === "INPUT" && n.type === "checkbox")!;
  box.checked = true;
  box.onchange();
  return p;
}

describe("a Kanban board closed within its save delay", () => {
  it("sends the last change as it closes", () => {
    const p = board();
    expect(p.posted.filter((m: Any) => m.type === "save")).toEqual([]);
    p.close();
    const saves = p.posted.filter((m: Any) => m.type === "save");
    expect(saves).toHaveLength(1);
    expect(saves[0].text).toContain("- [x] Outline");
  });

  it("sends it on pagehide on an older Textus, once", () => {
    const p = board(null);
    p.pagehide();
    p.pagehide();
    expect(p.posted.filter((m: Any) => m.type === "save")).toHaveLength(1);
  });
});

/** Excalidraw's page with a stand-in Excalidraw: the props it was drawn
 *  with, and the API it hands back. */
function drawing() {
  const p = page();
  let props: Any = null;
  const kit: Any = {
    css: "",
    // Excalidraw's props; its guard (an error boundary) stands for what it holds.
    React: { Component: class {}, createElement: (type: unknown, given: Any, child?: Any) => (type === kit.Excalidraw ? given : child) },
    createRoot: () => ({ render: (given: Any) => (props = given) }),
    Excalidraw: {},
    getSceneVersion: (els: Any[]) => els.reduce((n, e) => n + e.version, 0),
    restoreElements: (els: Any[]) => els,
    serializeAsJSON: (els: Any[]) => JSON.stringify(els),
  };
  p.context.ExcalidrawKit = kit;
  p.load("shared/page-zoom.js");
  p.load("plugins/catvinci.excalidraw/editor.js");
  p.receive({ type: "scene", scene: { elements: [{ id: "a", version: 1 }], appState: {} } });
  const scene = { elements: [{ id: "a", version: 1 }] as Any[], appState: { zoom: { value: 1 }, scrollX: 0, scrollY: 0, width: 800, height: 600 } as Any };
  const excalidraw = {
    getSceneElementsIncludingDeleted: () => scene.elements,
    getAppState: () => scene.appState,
    getFiles: () => ({}),
    updateScene: (next: Any) => Object.assign(scene.appState, next.appState),
  };
  props.excalidrawAPI(excalidraw);
  return { p, props, scene };
}

describe("an Excalidraw drawing", () => {
  it("closed within the save delay keeps its last stroke", () => {
    const { p, props } = drawing();
    props.onChange([{ id: "a", version: 1 }, { id: "stroke", version: 1 }], {}, {});
    p.close();
    const saves = p.posted.filter((m: Any) => m.type === "save");
    expect(saves).toHaveLength(1);
    expect(saves[0].json).toContain("stroke");
  });

  it("closed before its last stroke reached onChange sends the scene Excalidraw holds", () => {
    const { p, scene } = drawing();
    scene.elements.push({ id: "late", version: 1 });
    p.close();
    const saves = p.posted.filter((m: Any) => m.type === "save");
    expect(saves).toHaveLength(1);
    expect(saves[0].json).toContain("late");
    // Nothing more to send on the pagehide that follows.
    p.pagehide();
    expect(p.posted.filter((m: Any) => m.type === "save")).toHaveLength(1);
  });

  it("zooms its canvas with the tab's zoom, about the canvas's middle", () => {
    const { p, scene } = drawing();
    p.setView({ zoom: 1.25, scale: 1, ratio: 2 });
    expect(scene.appState.zoom.value).toBeCloseTo(1.25);
    // The scene point at the middle (400, 300) stays there: (p + scroll) × zoom.
    expect((0 + scene.appState.scrollX) * 1.25).toBeCloseTo(400 - 400 * 1.25 + 0);
    const middle = (s: number, half: number) => half / scene.appState.zoom.value - s;
    expect(middle(scene.appState.scrollX, 400)).toBeCloseTo(400);
    expect(middle(scene.appState.scrollY, 300)).toBeCloseTo(300);
    p.setView({ zoom: 1, scale: 1, ratio: 2 });
    expect(scene.appState.zoom.value).toBeCloseTo(1);
    expect(scene.appState.scrollX).toBeCloseTo(0);
  });
});
