// A drawing's page: Excalidraw on the whole tab, in Textus's language and
// light or dark as Textus is. Each change is sent to host.js a moment
// after the drawing stops changing, and at once when the tab goes away.
(function () {
  "use strict";
  const api = acquireTextusApi();
  const app = document.getElementById("app");
  const status = document.getElementById("status");

  /** A page that can't start says why, in the tab and in the plugin's log
   *  (whole: a script of the plugin's own files throws to the window as
   *  "Script error." only), and from then on never saves. */
  let broken = false;
  function broke(err) {
    broken = true;
    console.error(err);
    status.textContent = api.t("broken", String((err && err.message) || err));
    status.hidden = false;
    app.hidden = true;
  }

  // Excalidraw's library ran before this and left its kit. On Windows its
  // first run could fail once and leave none, the tab blank (#107): it is
  // loaded again, once, by a request of its own - with CORS, so what a
  // second failure throws reaches the log as it is. A load refused that way
  // (a file served without leave to share it) goes once more without.
  const lib = document.getElementById("excalidraw-lib");
  if (window.ExcalidrawKit) return begin();
  console.warn("Excalidraw's library didn't run; loading it again.");
  load(true);
  function load(shared) {
    const again = document.createElement("script");
    if (shared) again.crossOrigin = "anonymous";
    again.src = /^data:/.test(lib.src) ? lib.src : lib.src + (lib.src.includes("?") ? "&" : "?") + "again=" + (shared ? 1 : 2);
    again.onload = () => (window.ExcalidrawKit ? begin() : broke(new Error("Excalidraw's library didn't run.")));
    again.onerror = () => (shared ? load(false) : broke(new Error("Excalidraw's library couldn't be loaded.")));
    document.body.appendChild(again);
  }

  function begin() {
    try {
      start(window.ExcalidrawKit);
    } catch (err) {
      broke(err);
    }
  }

  /** The editor, on the library's kit. */
  function start(kit) {
    const h = kit.React.createElement;

    // Its own stylesheet as text: one linked would be scaled with Textus's
    // interface, and Excalidraw sizes itself.
    const style = document.createElement("style");
    style.textContent = kit.css;
    document.head.appendChild(style);

    const LANGUAGES = { zh: "zh-CN", "zh-Hant": "zh-TW", ja: "ja-JP", ko: "ko-KR", es: "es-ES", fr: "fr-FR", de: "de-DE", ru: "ru-RU", pt: "pt-BR" };
    const SAVE_AFTER = 600;

    const root = kit.createRoot(app);
    let excalidraw = null;
    let initial = null;
    /** The scene version last shown or sent: Excalidraw also calls onChange
     *  when only the view moves, which isn't saved. */
    let version = -1;
    let timer = 0;
    let latest = null;
    /** The scene version last sent to be saved, or shown from the file. */
    let sent = -1;

    const theme = () => (document.documentElement.dataset.theme === "dark" ? "dark" : "light");

    function save() {
      clearTimeout(timer);
      timer = 0;
      // Never what a drawing that failed to show holds: its file stays as it is.
      if (broken) return;
      // Going away: the scene as Excalidraw holds it now, in case its last
      // change hasn't come through onChange yet.
      if (!latest && excalidraw && kit.getSceneVersion(excalidraw.getSceneElementsIncludingDeleted()) !== sent)
        latest = { elements: excalidraw.getSceneElementsIncludingDeleted(), appState: excalidraw.getAppState(), files: excalidraw.getFiles() };
      if (!latest) return;
      const { elements, appState, files } = latest;
      latest = null;
      sent = kit.getSceneVersion(elements);
      api.postMessage({ type: "save", json: kit.serializeAsJSON(elements, appState, files, "local") });
    }

    function onChange(elements, appState, files) {
      const now = kit.getSceneVersion(elements);
      if (now === version) return;
      version = now;
      latest = { elements: elements, appState: appState, files: files };
      clearTimeout(timer);
      timer = setTimeout(save, SAVE_AFTER);
    }

    /** `state`'s zoom times `factor`, within Excalidraw's own limits, the
     *  point at the middle of the canvas staying where it is. */
    function zoomed(state, factor) {
      const was = (state.zoom && state.zoom.value) || 1;
      const now = Math.min(30, Math.max(0.1, was * factor));
      const cx = (state.width || 0) / 2;
      const cy = (state.height || 0) / 2;
      return {
        zoom: { value: now },
        scrollX: state.scrollX + cx / now - cx / was,
        scrollY: state.scrollY + cy / now - cy / was,
      };
    }

    function onLinkOpen(element, event) {
      const link = element && element.link;
      if (!/^https?:\/\//i.test(String(link))) return;
      event.preventDefault();
      api.postMessage({ type: "link", url: link });
    }

    // A drawing that throws as it is drawn: the tab says why, nothing is saved.
    class Guard extends kit.React.Component {
      static getDerivedStateFromError() {
        return { failed: true };
      }
      componentDidCatch(err) {
        broke(err);
      }
      render() {
        return this.state && this.state.failed ? null : this.props.children;
      }
    }

    function render() {
      if (broken) return;
      root.render(
        h(Guard, null, h(kit.Excalidraw, {
          initialData: initial,
          excalidrawAPI: (a) => (excalidraw = a),
          onChange: onChange,
          onLinkOpen: onLinkOpen,
          theme: theme(),
          langCode: LANGUAGES[api.language] || "en",
          UIOptions: { canvasActions: { loadScene: false, saveToActiveFile: false, export: false, toggleTheme: null } },
        })),
      );
    }

    /** The appState a file keeps that is still the file's: its background
     *  and grid, not where it was last scrolled or which theme it had. */
    function kept(appState) {
      const s = appState || {};
      const out = {};
      for (const key of ["viewBackgroundColor", "gridSize", "gridStep", "gridModeEnabled"]) if (key in s) out[key] = s[key];
      return out;
    }

    function showScene(scene) {
      if (broken) return;
      status.hidden = true;
      app.hidden = false;
      const elements = kit.restoreElements(scene.elements || [], null);
      version = sent = kit.getSceneVersion(elements);
      latest = null;
      clearTimeout(timer);
      if (!excalidraw) {
        initial = { elements: elements, appState: kept(scene.appState), files: scene.files || {}, scrollToContent: true };
        render();
        return;
      }
      excalidraw.updateScene({ elements: elements, appState: kept(scene.appState) });
      const files = Object.values(scene.files || {});
      if (files.length) excalidraw.addFiles(files);
    }

    function dataUrl(bytes, mime) {
      return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.readAsDataURL(new Blob([bytes], { type: mime }));
      });
    }

    async function addPictures(files) {
      const out = [];
      for (const f of files)
        out.push({ id: f.id, mimeType: f.mime, dataURL: await dataUrl(f.bytes, f.mime), created: Date.now() });
      if (excalidraw) excalidraw.addFiles(out);
    }

    new MutationObserver(() => excalidraw && render()).observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    document.addEventListener("visibilitychange", () => document.hidden && save());
    window.addEventListener("pagehide", save);
    // Closed within the save delay: the last stroke still goes (Textus 1.13
    // waits for it; older Textus has only pagehide).
    if (api.onWillClose) api.onWillClose(save);

    // Cmd +/- and a pinch over the tab (zoom: "page") zoom the drawing about
    // the middle of the canvas, as Excalidraw's own zoom buttons do.
    window.pageZoom(api, (factor) => {
      if (!excalidraw) return;
      excalidraw.updateScene({ appState: zoomed(excalidraw.getAppState(), factor) });
    });

    api.onDidReceiveMessage((m) => {
      if (!m) return;
      if (m.type === "scene") showScene(m.scene);
      else if (m.type === "pictures") addPictures(m.files);
      else if (m.type === "failed" || m.type === "error") {
        status.textContent = api.t("failed", m.message);
        status.hidden = false;
        if (m.type === "failed") app.hidden = true;
      }
    });
    api.postMessage({ type: "ready" });
  }
})();
