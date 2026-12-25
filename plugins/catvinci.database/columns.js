// A database table's columns: each as wide as what it holds until its
// width is dragged at its head's right edge, and a column moved by its grip among the others. view.js makes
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

  /** The widths found for the columns never dragged, in the head's own
   *  text size, by column and type: found once, so nothing typed, sorted
   *  or filtered moves a column. */
  const fitted = new Map();
  let fittedFor = "";
  const fitKey = (key) => key + "\n" + (page.data.types[key] || "");
  /** Each column of no width of its own as wide as its name and the values
   *  drawn, within limits. All are measured in one layout, and only when
   *  one is new to the page. */
  function fitColumns() {
    const table = document.querySelector(".tx-table");
    if (!table) return;
    const base = page.data.folder + "\n" + page.data.index;
    if (base !== fittedFor) fitted.clear();
    fittedFor = base;
    const own = page.data.spec.widths || {};
    const heads = [...table.querySelectorAll("th[data-key]")].filter((th) => !own[th.dataset.key]);
    if (heads.some((th) => !fitted.has(fitKey(th.dataset.key)))) {
      const em = parseFloat(getComputedStyle(heads[0]).fontSize);
      table.classList.add("measuring");
      const wide = heads.map((th) => th.offsetWidth);
      table.classList.remove("measuring");
      // Not on screen: measured when it is drawn next.
      if (!wide.every(Boolean)) return;
      heads.forEach((th, i) => {
        const key = fitKey(th.dataset.key);
        if (!fitted.has(key)) fitted.set(key, Math.round(Math.min(MOST * em, Math.max(LEAST * em, wide[i] + 1))) / em);
      });
    }
    for (const th of heads) {
      const width = fitted.get(fitKey(th.dataset.key));
      th.style.width = width + "em";
      // A name longer than the widest column is cut short.
      th.classList.toggle("sized", width > MOST - 0.1);
    }
    // No values to go by yet: found again once there are.
    if (!page.data.rows.length) fitted.clear();
  }
  // 100 and 320 px in 14 px text.
  const LEAST = 100 / 14;
  const MOST = 320 / 14;

  /** The handle at a column head's right edge: dragged, the column's width,
   *  kept in the base (columnSize); a double click, back to what it
   *  holds. */
  function resizer(key) {
    const handle = el("span", { class: "col-resize", "aria-label": s("columnWidth") });
    handle.addEventListener("click", (e) => e.stopPropagation());
    handle.addEventListener("dblclick", (e) => {
      e.stopPropagation();
      fitted.delete(fitKey(key));
      if ((page.data.spec.widths || {})[key]) setSpec({ width: { key: key, px: 0 } });
      else fitColumns();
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

  // ---------------------------------------------------------- frozen
  /** How many columns stay at the left as the rest scroll by, the title
   *  the first: the view's own (frozenColumns), else the title alone. */
  function frozen() {
    const n = page.data.spec.freeze;
    return Math.min(typeof n === "number" ? n : 1, page.data.columns.length + 1);
  }
  /** Whether column `key` is one of them. */
  const isFrozen = (key) => ["name"].concat(page.data.columns).indexOf(key) < frozen();

  /** Each frozen column's place at the left, by the widths the ones before
   *  it are drawn at. A column that would reach past three quarters of the
   *  block scrolls with the rest, or nothing else could be seen. #body
   *  keeps a cell selected by keys out from under them and the head. */
  const sheet = document.createElement("style");
  document.head.append(sheet);
  function placeFrozen() {
    const body = document.getElementById("body");
    const head = document.querySelector(".tx-table thead tr");
    const heads = head ? [...head.children].filter((th) => th.classList.contains("frozen")) : [];
    let rules = "";
    let right = 0;
    for (const [i, th] of heads.entries()) {
      const left = th.offsetLeft - head.firstElementChild.offsetLeft;
      if (i && left + th.offsetWidth > body.clientWidth * 0.75) break;
      rules += ".tx-table tr > .frozen:nth-child(" + (i + 1) + ") { left: " + left + "px; }\n";
      right = left + th.offsetWidth;
    }
    // A block too narrow for them (view.css): nothing stays.
    rules = rules ? "@container not (max-width: 35em) {\n" + rules + "}\n" : "";
    if (sheet.textContent !== rules) sheet.textContent = rules;
    const stays = heads.length && getComputedStyle(heads[0]).left !== "auto";
    body.style.scrollPaddingLeft = stays ? right + "px" : "";
    body.style.scrollPaddingTop = head ? head.offsetHeight + "px" : "";
  }

  return { sizeColumn, fitColumns, resizer, moveColumn, frozen, isFrozen, placeFrozen };
};
