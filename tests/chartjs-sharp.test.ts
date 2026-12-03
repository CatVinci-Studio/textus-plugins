import { describe, expect, it } from "vitest";
import { type Any, FakeElement, page } from "./page-harness";

/** catvinci.chartjs/draw.js with a stand-in Chart.js: the ratio its canvas
 *  is backed at, in a zoomed document, and its height at a larger text. */

function chartPage(view: Parameters<typeof page>[0], textScale = 1) {
  const p = page(view);
  const made: Any[] = [];
  let block: Any = null;
  p.context.Chart = class {
    static defaults = { font: {} };
    config: Any;
    constructor(canvas: Any, config: Any) {
      this.config = config;
      made.push({ canvas, config });
    }
    destroy() {}
  };
  p.context.chartColors = () => ({ muted: "#666", grid: "#ddd", bg: "#fff", tones: ["#00f"] });
  p.context.parseLoose = (s: string) => JSON.parse(s);
  p.context.drawChartBlock = (chart: Any) => (block = chart);
  p.context.getComputedStyle = () => ({
    getPropertyValue: (name: string) => (name === "--ui-text-scale" ? String(textScale) : ""),
  });
  p.load("plugins/catvinci.chartjs/draw.js");
  const el = Object.assign(new FakeElement("div"), { clientWidth: 500 });
  block.draw(el, '{"type":"bar","data":{"datasets":[{"data":[1,2]}]}}', {}, false);
  return { p, made };
}

describe("a Chart.js chart", () => {
  it("is backed at the screen's pixels for the document's zoom, and again as it zooms", () => {
    const { p, made } = chartPage({ zoom: 1.6, scale: 1, ratio: 3.2 });
    expect(made.at(-1).config.options.devicePixelRatio).toBe(3.2);
    p.setView({ zoom: 2, scale: 1, ratio: 4 });
    expect(made).toHaveLength(2);
    expect(made.at(-1).config.options.devicePixelRatio).toBe(4);
  });

  it("on an older Textus is backed at the screen's ratio times the page's own zoom", () => {
    const { made } = chartPage(null);
    // The stand-in window's devicePixelRatio is 2, its root not zoomed.
    expect(made.at(-1).config.options.devicePixelRatio).toBe(2);
  });

  it("grows its default height with the text, as ECharts' does", () => {
    const { made } = chartPage({ zoom: 1, scale: 1.5, ratio: 2 }, 1.5);
    expect(made.at(-1).canvas.height).toBe(450);
  });
});
