// A tab's page that zooms what it shows itself (its manifest's `zoom:
// "page"`, Textus 1.13): Cmd +/- and a pinch over the tab change
// `api.view.zoom`, and `zoomBy(factor)` is told each change as a factor of
// the one before, so the page's own zoom (a canvas's, a PDF's) follows by
// as much. Older Textus has no view and tells nothing; the page's own
// buttons and keys work as before. Each plugin using it lists this as
// lib/page-zoom.js.
(function (root) {
  "use strict";

  function pageZoom(api, zoomBy) {
    if (!api || typeof api.onDidChangeView !== "function") return null;
    var last = (api.view && api.view.zoom) || 1;
    return api.onDidChangeView(function (view) {
      var next = view && view.zoom > 0 ? view.zoom : 1;
      if (next === last) return;
      var factor = next / last;
      last = next;
      zoomBy(factor);
    });
  }

  root.pageZoom = pageZoom;
})(globalThis);
