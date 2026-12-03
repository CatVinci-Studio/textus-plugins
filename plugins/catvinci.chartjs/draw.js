// A Chart.js configuration drawn on a canvas, backed at the screen's
// pixels for the document's zoom so it stays sharp; an export draws it
// again in the page's colours, on white for paper.
var current = null;
/** What it was last drawn from, to draw again at a new zoom. */
var shown = null;

/** The page's text scale (document zoom, Interface Text Size). */
function textScale() {
  return parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--ui-text-scale")) || 1;
}

/** Screen pixels per page pixel: Textus 1.13 tells it (view.ratio); before
 *  it, the screen's own ratio times the zoom the page's root is drawn at. */
function screenRatio() {
  var view = acquireTextusApi().view;
  if (view && view.ratio > 0) return view.ratio;
  return (window.devicePixelRatio || 1) * (parseFloat(document.documentElement.style.zoom) || 1);
}

// Chart.js routes ticks, grid and legend to its global defaults, so the
// appearance and the theme's font and text scale are set there.
function setDefaults(c) {
  var css = getComputedStyle(document.documentElement);
  var family = css.getPropertyValue("--font-sans").trim();
  var scale = textScale();
  Chart.defaults.color = c.muted;
  Chart.defaults.borderColor = c.grid;
  if (family) Chart.defaults.font.family = family;
  Chart.defaults.font.size = 12 * scale;
}

function make(canvas, config, dark, ratio) {
  var c = chartColors(dark);
  setDefaults(c);
  // Series without colours of their own take the theme's tones, in order.
  var pie = /^(pie|doughnut|polarArea)$/;
  ((config.data && config.data.datasets) || []).forEach(function (d, i) {
    var round = pie.test(d.type || config.type);
    var tone = c.tones[i % c.tones.length];
    if (d.backgroundColor === undefined) d.backgroundColor = round ? c.tones : tone;
    if (d.borderColor === undefined) d.borderColor = round ? c.bg : tone;
  });
  return new Chart(
    canvas,
    Object.assign({}, config, {
      options: Object.assign(
        // Not responsive, Chart.js backs the canvas at 1 unless told.
        { animation: false, responsive: false, devicePixelRatio: ratio },
        config.options,
      ),
    }),
  );
}

function canvasFor(el, meta) {
  var canvas = document.createElement("canvas");
  canvas.width = el.clientWidth || 600;
  // An explicit height= is pixels; the default grows with the text.
  canvas.height = Number(meta.height) || Math.round(300 * textScale());
  return canvas;
}

drawChartBlock({
  draw: function draw(el, source, meta, dark) {
    if (current) current.destroy();
    var canvas = canvasFor(el, meta);
    el.replaceChildren(canvas);
    shown = { el: el, source: source, meta: meta, dark: dark, ratio: screenRatio(), draw: draw };
    current = make(canvas, parseLoose(source), dark, shown.ratio);
  },
  picture: function (el, source, meta, dark) {
    var canvas = canvasFor(el, meta);
    var chart;
    try {
      chart = make(canvas, parseLoose(source), dark, 1);
    } finally {
      // The chart on screen keeps the page's own appearance.
      setDefaults(chartColors(document.documentElement.dataset.theme === "dark"));
    }
    var out = document.createElement("canvas");
    out.width = canvas.width;
    out.height = canvas.height;
    var ctx = out.getContext("2d");
    ctx.fillStyle = chartColors(dark).bg;
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(canvas, 0, 0);
    chart.destroy();
    return out.toDataURL("image/png");
  },
});

// Zoomed: backed again at the new ratio, at once (before Textus measures
// the block); an older Textus sets the page's root zoom itself.
function sharpen() {
  if (!shown || screenRatio() === shown.ratio) return;
  shown.draw(shown.el, shown.source, shown.meta, shown.dark);
}
if (acquireTextusApi().onDidChangeView) acquireTextusApi().onDidChangeView(sharpen);
else new MutationObserver(sharpen).observe(document.documentElement, { attributes: true, attributeFilter: ["style"] });
