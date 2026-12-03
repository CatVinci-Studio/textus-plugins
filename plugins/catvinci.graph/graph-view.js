// A force-directed graph on a canvas: nodes pushed apart, links pulling
// together, settling over a few seconds. Drag the background to move, the
// wheel (or a pinch) to zoom, a node to place it; hover lights its links,
// a click opens it (with Ctrl or Cmd, beside the one in front). By touch,
// with no hover, a first tap lights a node's links and a second opens it. It adapts by itself:
// labels as it is zoomed in, arrows when there are few enough links to
// read them, a node's size by its links. The forces are in graph-forces.js.
(function (root) {
  "use strict";

  function cssVar(name, fallback) {
    const value = getComputedStyle(document.documentElement)
      .getPropertyValue(name)
      .trim();
    return value || fallback;
  }

  // The theme's tones, in order, for folders' colours.
  const TONES = ["blue", "green", "orange", "purple", "red", "teal", "yellow", "pink"];

  function createGraphView(canvas, options) {
    const ctx = canvas.getContext("2d");
    let nodes = [];
    let edges = [];
    let byId = new Map();
    let neighbours = new Map();
    let focus = null;
    let hover = null;
    let dragging = null;
    let panning = null;
    let alpha = 0;
    let frame = 0;
    let view = { x: 0, y: 0, k: 1 };
    let size = { w: 0, h: 0, ratio: 1 };
    let colors = {};
    // With colour groups, notes outside them keep the plain colour.
    let grouped = false;

    const probe = document.createElement("span");
    probe.style.cssText = "position:absolute;visibility:hidden;font-size:var(--text-caption)";
    document.body.append(probe);

    function readColors() {
      colors = {
        text: cssVar("--ui-text"),
        muted: cssVar("--ui-muted"),
        line: cssVar("--ui-border"),
        accent: cssVar("--ui-accent"),
        tag: cssVar("--tone-green"),
        node: cssVar("--ui-text"),
        font: cssVar("--font-sans", "sans-serif"),
        // The caption size, so labels grow with the interface's text size.
        label: parseFloat(getComputedStyle(probe).fontSize) || 11,
        tones: TONES.map((name) => cssVar("--tone-" + name)),
      };
    }

    /** Fitted and not moved by hand since: a new size fits it again (the
     *  sidebar's frame gets its width after the first fit). */
    let fitted = false;

    function fit() {
      if (!nodes.length) return;
      const xs = nodes.map((n) => n.x);
      const ys = nodes.map((n) => n.y);
      // The notes spread over the pane, a label's room kept at its edges -
      // a share of a narrow pane: labels keep their size, so a small graph
      // zoomed in reads apart.
      const w = Math.max(...xs) - Math.min(...xs) || 1;
      const h = Math.max(...ys) - Math.min(...ys) || 1;
      const roomX = Math.min(180, size.w * 0.3);
      const roomY = Math.min(80, size.h * 0.2);
      const k = Math.min((size.w - roomX) / w, (size.h - roomY) / h);
      view.k = Math.min(4, Math.max(0.15, k));
      view.x = -(Math.max(...xs) + Math.min(...xs)) / 2;
      view.y = -(Math.max(...ys) + Math.min(...ys)) / 2;
      fitted = true;
      draw();
    }

    function resize() {
      const rect = canvas.getBoundingClientRect();
      const ratio = window.devicePixelRatio || 1;
      const grew = rect.width !== size.w || rect.height !== size.h;
      size = { w: rect.width, h: rect.height, ratio: ratio };
      canvas.width = Math.max(1, Math.round(rect.width * ratio));
      canvas.height = Math.max(1, Math.round(rect.height * ratio));
      if (fitted && grew && size.w > 0) fit();
      else draw();
    }

    function radius(node) {
      return 3.5 + Math.min(9, Math.sqrt(node.degree || 0) * 1.8);
    }

    let shape = "";
    function setData(data, focusId) {
      // The same notes and links (a save, a setting): drawn again, not
      // shaken loose and settled anew.
      const next =
        data.nodes.map((n) => n.id).join("\n") +
        "\0" +
        data.edges.map((e) => e.source + "\n" + e.target).join("\n");
      const same = next === shape;
      shape = next;
      const old = byId;
      byId = new Map();
      nodes = data.nodes.map(function (n, i) {
        const prev = old.get(n.id);
        // Kept where it was; a new one starts near the middle, on a spiral.
        const angle = i * 2.4;
        const r = 30 * Math.sqrt(i + 1);
        const node = Object.assign({}, n, {
          x: prev ? prev.x : Math.cos(angle) * r,
          y: prev ? prev.y : Math.sin(angle) * r,
          vx: 0,
          vy: 0,
          degree: 0,
        });
        byId.set(n.id, node);
        return node;
      });
      neighbours = new Map(nodes.map((n) => [n.id, new Set()]));
      edges = [];
      for (const e of data.edges) {
        const a = byId.get(e.source);
        const b = byId.get(e.target);
        if (!a || !b) continue;
        edges.push({ a: a, b: b, both: !!e.both });
        a.degree++;
        b.degree++;
        neighbours.get(a.id).add(b.id);
        neighbours.get(b.id).add(a.id);
      }
      focus = focusId || null;
      if (dragging) dragging = byId.get(dragging.id) || null;
      if (hover) hover = byId.get(hover.id) || null;
      // Mostly new (the first data, another folder): laid out before it is
      // drawn, so it shows where it ends up rather than unfolding there.
      const fresh = nodes.filter((n) => !old.has(n.id)).length;
      if (same) draw();
      else if (fresh > nodes.length / 2) {
        alpha = 1;
        const until = performance.now() + 150;
        while (alpha > 0.02 && performance.now() < until) step();
        heat(alpha);
      } else heat(1);
    }

    function setFocus(id) {
      focus = id;
      draw();
    }

    function setGroups(on) {
      grouped = on;
      draw();
    }

    function heat(value) {
      alpha = Math.max(alpha, value);
      if (!frame) frame = requestAnimationFrame(tick);
    }

    function step() {
      alpha = root.graphForces(nodes, edges, alpha, dragging);
    }

    function tick() {
      frame = 0;
      // Several small steps a frame at first, so a big graph settles fast.
      const steps = nodes.length > 1500 ? 1 : 2;
      for (let i = 0; i < steps; i++) step();
      draw();
      if (alpha > 0.02 || dragging) frame = requestAnimationFrame(tick);
    }

    function toScreen(n) {
      return {
        x: size.w / 2 + (n.x + view.x) * view.k,
        y: size.h / 2 + (n.y + view.y) * view.k,
      };
    }
    function toWorld(px, py) {
      return {
        x: (px - size.w / 2) / view.k - view.x,
        y: (py - size.h / 2) / view.k - view.y,
      };
    }

    function draw() {
      if (!size.w) return;
      ctx.setTransform(size.ratio, 0, 0, size.ratio, 0, 0);
      // The page's own ground shows through: the sidebar's, or the tab's.
      ctx.clearRect(0, 0, size.w, size.h);
      const lit = hover ? neighbours.get(hover.id) : null;
      const scale = Math.min(1.6, Math.max(0.6, view.k));
      ctx.lineWidth = 1;
      const arrows = edges.length <= 200 && view.k >= 0.7;
      for (const e of edges) {
        const on = hover && (e.a === hover || e.b === hover);
        ctx.strokeStyle = on ? colors.accent : colors.line;
        ctx.fillStyle = ctx.strokeStyle;
        ctx.globalAlpha = hover && !on ? 0.35 : 1;
        const a = toScreen(e.a);
        const b = toScreen(e.b);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        if (arrows) {
          arrow(a, b, radius(e.b) * scale);
          if (e.both) arrow(b, a, radius(e.a) * scale);
        }
      }
      const showLabels = view.k > 0.6 || nodes.length < 60;
      ctx.font =
        Math.round(colors.label * Math.min(1.4, Math.max(0.9, view.k))) +
        "px " +
        colors.font;
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      const labels = [];
      for (const n of nodes) {
        const p = toScreen(n);
        const r = radius(n) * scale;
        if (p.x < -50 || p.y < -50 || p.x > size.w + 50 || p.y > size.h + 50)
          continue;
        const dim = hover && n !== hover && !(lit && lit.has(n.id));
        ctx.globalAlpha = dim ? 0.25 : 1;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        if (n.kind === "missing" && n.id !== focus && n !== hover) {
          // Hollow: the ground under the page shows through, sidebar or tab.
          ctx.globalCompositeOperation = "destination-out";
          ctx.fill();
          ctx.globalCompositeOperation = "source-over";
        }
        ctx.fillStyle =
          n.id === focus || n === hover
            ? colors.accent
            : n.kind === "missing"
              ? "transparent"
              : n.kind === "tag"
                ? colors.tag
                : n.color ||
                  (!grouped && folderColor(n)) ||
                  colors.node;
        ctx.fill();
        if (n.kind === "missing") {
          ctx.strokeStyle = colors.muted;
          ctx.stroke();
        }
        if (showLabels || n === hover || n.id === focus)
          labels.push({ n: n, x: p.x, y: p.y + r + 3, dim: dim });
      }
      drawLabels(labels, lit);
      ctx.globalAlpha = 1;
    }

    // Labels that fit: the one hovered or open and its links' first, then
    // by how many links a note has; one that would cover another drawn
    // already is left out, and comes back as the graph is zoomed in.
    function drawLabels(labels, lit) {
      const rank = (l) =>
        l.n === hover || l.n.id === focus
          ? Infinity
          : (lit && lit.has(l.n.id) ? 1e6 : 0) + (l.n.degree || 0);
      labels.sort((a, b) => rank(b) - rank(a));
      const height = parseInt(ctx.font, 10) + 2;
      const placed = [];
      for (const l of labels) {
        const w = ctx.measureText(l.n.name).width + 6;
        const box = { x: l.x - w / 2, y: l.y, w: w, h: height };
        const always = rank(l) === Infinity;
        if (
          !always &&
          placed.some(
            (o) =>
              box.x < o.x + o.w &&
              o.x < box.x + box.w &&
              box.y < o.y + o.h &&
              o.y < box.y + box.h,
          )
        )
          continue;
        placed.push(box);
        ctx.globalAlpha = l.dim ? 0.25 : 1;
        ctx.fillStyle = l.n.kind === "note" ? colors.text : colors.muted;
        ctx.fillText(l.n.name, l.x, l.y);
      }
    }

    /** An arrowhead at `to`'s edge, on the line from `from`. */
    function arrow(from, to, r) {
      const angle = Math.atan2(to.y - from.y, to.x - from.x);
      const size = 6;
      const tipX = to.x - Math.cos(angle) * (r + 1);
      const tipY = to.y - Math.sin(angle) * (r + 1);
      ctx.beginPath();
      ctx.moveTo(tipX, tipY);
      ctx.lineTo(
        tipX - Math.cos(angle - 0.45) * size,
        tipY - Math.sin(angle - 0.45) * size,
      );
      ctx.lineTo(
        tipX - Math.cos(angle + 0.45) * size,
        tipY - Math.sin(angle + 0.45) * size,
      );
      ctx.closePath();
      ctx.fill();
    }

    // Without groups, a note in a folder takes that folder's colour - its first folder
    // under the open one - so notes on one subject read as a cluster;
    // notes at the top keep the plain colour.
    const folderIndex = new Map();
    function folderColor(n) {
      const slash = n.rel ? n.rel.indexOf("/") : -1;
      if (slash < 0) return null;
      const folder = n.rel.slice(0, slash);
      if (!folderIndex.has(folder)) folderIndex.set(folder, folderIndex.size);
      return colors.tones[folderIndex.get(folder) % TONES.length] || null;
    }

    let touch = false;
    function nodeAt(px, py) {
      let best = null;
      let bestD = Infinity;
      for (const n of nodes) {
        const p = toScreen(n);
        // A fingertip is less exact than a pointer.
        const r = radius(n) * Math.min(1.6, Math.max(0.6, view.k)) + (touch ? 12 : 4);
        const d = (p.x - px) ** 2 + (p.y - py) ** 2;
        if (d < r * r && d < bestD) {
          best = n;
          bestD = d;
        }
      }
      return best;
    }

    function point(e) {
      const rect = canvas.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    }

    // A node dragged, or the view panned, once the press moves (the
    // shared drag: Esc or a cancelled pointer puts it back; a finger at
    // once, the canvas being all graph); a press that doesn't move is a
    // click, which opens a note.
    // A second finger is a pinch, which Textus turns into zooming.
    const fingers = new Set();
    const lift = (e) => fingers.delete(e.pointerId);
    window.addEventListener("pointerup", lift, true);
    window.addEventListener("pointercancel", lift, true);
    canvas.addEventListener("pointerdown", function (e) {
      touch = e.pointerType === "touch";
      if (touch && fingers.add(e.pointerId).size > 1) return;
      const p = point(e);
      const n = nodeAt(p.x, p.y);
      const was = n ? { x: n.x, y: n.y } : { x: view.x, y: view.y };
      root.drag.track(
        e,
        {
          start: function () {
            if (n) {
              dragging = n;
              heat(0.3);
            } else panning = { x: p.x, y: p.y, vx: view.x, vy: view.y };
          },
          move: function (x, y) {
            const at = point({ clientX: x, clientY: y });
            if (dragging) {
              const w = toWorld(at.x, at.y);
              dragging.x = w.x;
              dragging.y = w.y;
              dragging.vx = dragging.vy = 0;
              heat(0.3);
            } else if (panning) {
              fitted = false;
              view.x = panning.vx + (at.x - panning.x) / view.k;
              view.y = panning.vy + (at.y - panning.y) / view.k;
              draw();
            }
          },
          end: function (_x, _y, dropped) {
            if (!dropped && dragging) {
              dragging.x = was.x;
              dragging.y = was.y;
              heat(0.3);
            } else if (!dropped && panning) {
              view.x = was.x;
              view.y = was.y;
              draw();
            }
            dragging = null;
            panning = null;
          },
        },
        { hold: false },
      );
    });
    canvas.addEventListener("pointermove", function (e) {
      if (dragging || panning || e.pointerType === "touch") return;
      const p = point(e);
      const n = nodeAt(p.x, p.y);
      if (n !== hover) {
        hover = n;
        canvas.style.cursor = n ? "pointer" : "grab";
        canvas.title = n ? n.rel || n.name : "";
        draw();
      }
    });
    canvas.addEventListener("click", function (e) {
      const p = point(e);
      const n = nodeAt(p.x, p.y);
      if (touch && n !== hover) {
        hover = n;
        return draw();
      }
      if (n && n.kind === "note") options.onOpen(n.id, e.metaKey || e.ctrlKey);
    });
    canvas.addEventListener(
      "wheel",
      function (e) {
        e.preventDefault();
        const p = point(e);
        // A pinch sends many small steps, a mouse wheel few large ones.
        zoomAt(Math.exp(-Math.max(-12, Math.min(12, e.deltaY)) * 0.01), p.x, p.y);
      },
      { passive: false },
    );
    /** The graph zoomed by `factor` about the point (px, py) of the
     *  canvas, which stays where it is; the middle when none is given. */
    function zoomAt(factor, px, py) {
      if (px == null) {
        px = size.w / 2;
        py = size.h / 2;
      }
      const before = toWorld(px, py);
      fitted = false;
      view.k = Math.min(4, Math.max(0.15, view.k * factor));
      const after = toWorld(px, py);
      view.x += after.x - before.x;
      view.y += after.y - before.y;
      draw();
    }
    canvas.addEventListener("pointerleave", function (e) {
      if (hover && e.pointerType !== "touch") {
        hover = null;
        draw();
      }
    });

    readColors();
    new ResizeObserver(resize).observe(canvas);
    new MutationObserver(function () {
      readColors();
      draw();
    }).observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    const styles = document.getElementById("textus-theme");
    if (styles)
      new MutationObserver(function () {
        readColors();
        draw();
      }).observe(styles, {
        childList: true,
        characterData: true,
        subtree: true,
      });

    return {
      setData: setData,
      setFocus: setFocus,
      setGroups: setGroups,
      zoomToFit: fit,
      zoomBy: (factor) => zoomAt(factor),
      nodeCount: () => nodes.length,
      moving: () => alpha > 0.02,
      edgeCount: () => edges.length,
    };
  }

  root.createGraphView = createGraphView;
})(window);
