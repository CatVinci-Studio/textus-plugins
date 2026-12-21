// A database page's date fields: typed as the note writes them (2026-11-08),
// or picked from a small month under the field (float.js places it).
// view.js makes them; loaded before it.
window.databaseDates = function (page) {
  "use strict";
  const { el, icon, s } = page;
  /** A date as it is written in the note, the way the table shows it: the
   *  system's date field would show it in its own order (11/02/2026). */
  const DATE = /^\d{4}-\d{2}-\d{2}([ T]\d{2}:\d{2}(:\d{2})?)?$/;

  /** The month to show for what the field holds: its own, else this one. */
  function monthOf(text) {
    const d = DATE.test(text) ? new Date(text.slice(0, 10) + "T00:00:00") : new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  }

  /** The small month under `input` while it has the focus. A day picked
   *  goes in (a time typed after the date stays) and is confirmed as Enter
   *  confirms a typed one. `options.signal` ends it on a field that stays
   *  (a table's editor); `options.byHand` opens it only by openMonth. */
  function picker(input, options) {
    const opts = options || {};
    const on = (type, fn) => input.addEventListener(type, fn, opts.signal ? { signal: opts.signal } : undefined);
    let month = monthOf(input.value.trim());
    const pop = el("div", { class: "date-pop", role: "dialog", "aria-label": s("pickDate") });
    // The field keeps the focus: a click here is no leaving it.
    pop.addEventListener("pointerdown", (e) => e.preventDefault());
    pop.addEventListener("mousedown", (e) => e.preventDefault());
    const lang = s("locale");
    function draw() {
      const typed = input.value.trim();
      const chosen = DATE.test(typed) ? typed.slice(0, 10) : "";
      const shift = (n) => {
        month = new Date(month.getFullYear(), month.getMonth() + n, 1);
        draw();
      };
      const head = el("div", { class: "date-pop-head" },
        el("button", { type: "button", class: "tx-icon-button", "aria-label": s("prev"), onclick: () => shift(-1) }, icon("left")),
        el("strong", null, new Intl.DateTimeFormat(lang, { year: "numeric", month: "long" }).format(month)),
        el("button", { type: "button", class: "tx-icon-button", "aria-label": s("next"), onclick: () => shift(1) }, icon("right")));
      // Monday first, as the calendar view; Textus's month.
      const days = window.textus.monthDays(month.getFullYear(), month.getMonth(), { weekStart: 1 });
      const cells = days.slice(0, 7).map((g) =>
        el("span", { class: "date-pop-weekday" }, new Intl.DateTimeFormat(lang, { weekday: "narrow" }).format(new Date(g.date + "T00:00:00"))));
      for (const g of days) {
        const cls = "date-pop-day" + (g.inMonth ? "" : " other") + (g.today ? " today" : "") + (g.date === chosen ? " chosen" : "");
        cells.push(el("button", { type: "button", class: cls, "aria-pressed": String(g.date === chosen), onclick: () => pick(g.date) }, String(g.day)));
      }
      pop.replaceChildren(head, el("div", { class: "date-pop-grid" }, cells));
    }
    function pick(day) {
      const time = /^\d{4}-\d{2}-\d{2}([ T].*)$/.exec(input.value.trim());
      input.value = day + (time ? time[1] : "");
      close();
      input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    }
    // Under the field - under its cell, in a table, never over it - on the
    // page's own screen, so no scroller cuts it: above where there is no
    // room below, and kept in sight as the rows scroll.
    const anchor = () => input.anchor || input.closest("td") || input;
    const place = () => window.databaseFloat.place(pop, anchor(), { gap: 4 });
    let unfollow = null;
    const close = () => {
      pop.remove();
      if (unfollow) unfollow();
      unfollow = null;
    };
    // Typed, the month follows what is typed.
    on("input", () => {
      if (DATE.test(input.value.trim())) month = monthOf(input.value.trim());
      if (pop.isConnected) draw();
    });
    // Opened when the field is made to be edited (not on its focus event,
    // which a page without the window's focus never gets) and on a click.
    const open = () => {
      if (pop.isConnected || !input.isConnected) return;
      draw();
      document.body.append(pop);
      place();
      unfollow = window.databaseFloat.follow(place, pop);
    };
    if (!opts.byHand) on("focus", open);
    on("click", open);
    // Gone with the field: WebKit sends no blur for a field taken out of the page.
    on("blur", close);
    if (opts.signal) opts.signal.addEventListener("abort", close);
    on("keydown", (e) => {
      if (e.isComposing || e.keyCode === 229) return;
      if (e.key === "Enter" || e.key === "Escape") close();
    });
    return open;
  }

  function dateInput(attrs) {
    const input = el("input", { ...attrs, type: "text", placeholder: "YYYY-MM-DD", inputmode: "numeric", spellcheck: "false" });
    input.openMonth = picker(input);
    return input;
  }

  return { DATE, dateInput, picker };
};
