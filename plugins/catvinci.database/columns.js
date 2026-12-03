// A database table's columns: a column's width dragged at its head's right
// edge, and a column moved by its grip among the others. view.js makes
// them; loaded before it.
window.databaseColumns = function (page) {
  "use strict";
  const { el, s, setSpec, render } = page;

  /** Every cell of column `key` `px` wide, its text cut short to fit. */
  function sizeColumn(frame, key, px) {
    const cells = frame.querySelectorAll('[data-key="' + CSS.escape(key) + '"]');
    for (const c of cells) {
      c.style.width = c.style.minWidth = c.style.maxWidth = px ? px + "px" : "";
      c.classList.toggle("sized", !!px);
    }
  }

  /** The handle at a column head's right edge: dragged, the column's width,
   *  kept in the base (columnSize); a double click, back to where it started. */
  function resizer(key) {
    const handle = el("span", { class: "col-resize", "aria-label": s("columnWidth") });
    handle.addEventListener("click", (e) => e.stopPropagation());
    handle.addEventListener("dblclick", (e) => {
      e.stopPropagation();
      setSpec({ width: { key: key, px: 0 } });
    });
    // Not the column's own drag by its head.
    handle.addEventListener("pointerdown", (e) => e.stopPropagation());
    window.textus.resizeHandle(handle, {
      min: MIN_COLUMN,
      get: () => handle.parentElement.getBoundingClientRect().width,
      set: (px) => sizeColumn(handle.closest(".tx-table-frame"), key, Math.round(px)),
      done: (px) => setSpec({ width: { key: key, px: Math.round(px) } }),
    });
    return handle;
  }
  const MIN_COLUMN = 64;

  /** A column dragged by its grip among the others, as the sidebar's tabs
   *  are: the column itself lifts and follows the pointer, the ones it
   *  passes slide aside; letting go keeps the order in the view. */
  function moveColumn(e, node, key) {
    const frame = node.closest(".tx-table-frame");
    const cells = (k) => frame.querySelectorAll('[data-key="' + CSS.escape(k) + '"]');
    const order = page.data.columns.slice();
    let slots = [];
    let at = order.indexOf(key);
    // A page drawn in a zoomed document: the pointer moves in screen
    // pixels, the cells in the page's.
    let zoom = 1;
    const place = (k, dx, lifted) => {
      for (const c of cells(k)) {
        c.style.transform = dx ? "translateX(" + dx + "px)" : "";
        c.classList.toggle("tx-cell-lifted", lifted);
      }
    };
    drag.track(e, {
      start: () => {
        // Where each column sits before anything moves.
        slots = order.map((k) => {
          const r = cells(k)[0].getBoundingClientRect();
          return { key: k, left: r.left, middle: r.left + r.width / 2, width: r.width };
        });
        zoom = node.getBoundingClientRect().width / node.offsetWidth || 1;
        frame.classList.add("tx-making-room");
      },
      move: (x) => {
        const from = order.indexOf(key);
        const me = slots[from];
        const dx = (x - e.clientX) / zoom;
        const middle = me.middle + x - e.clientX;
        at = from;
        slots.forEach((s, i) => {
          if (i < from && middle < s.middle) at = Math.min(at, i);
          if (i > from && middle > s.middle) at = Math.max(at, i);
        });
        // The others slide aside into the room it leaves, as the sidebar's icons do.
        slots.forEach((s, i) => {
          if (i === from) return place(s.key, dx, true);
          const room = me.width / zoom;
          const shift = i >= at && i < from ? room : i <= at && i > from ? -room : 0;
          place(s.key, shift, false);
        });
      },
      end: (_x, _y, dropped) => {
        frame.classList.remove("tx-making-room");
        for (const k of order) place(k, 0, false);
        const from = order.indexOf(key);
        if (!dropped || at === from) return render();
        const next = order.filter((c) => c !== key);
        next.splice(at, 0, key);
        setSpec({ columns: next });
      },
    });
  }

  return { sizeColumn, resizer, moveColumn };
};
