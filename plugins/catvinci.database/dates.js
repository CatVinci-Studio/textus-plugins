// A database page's date fields: typed as the note writes them (2026-11-08),
// or picked from a small month under the field. view.js makes them;
// loaded before it.
/** Where a date field's month goes: below its cell, unless the page can't
 *  grow to hold it there (`grows` false) and there is no room in sight
 *  below (`below`) but there is above (`above`), for a month `tall` px. */
window.databaseDateSide = function (room) {
  "use strict";
  if (room.grows || room.below >= room.tall || room.above < room.tall) return "below";
  return "above";
};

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
   *  confirms a typed one. */
  function picker(input) {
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
      pop.remove();
      input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    }
    // Under the field - under its cell, in a table, never over it - in the
    // scroller that holds the field, so it scrolls with it and a block's
    // page grows to hold it. By layout offsets, not the screen's: in a
    // zoomed document WebKit's screen rectangles are zoomed and the month
    // would land out of sight.
    function place(holder, grows) {
      const anchor = input.closest("td") || input;
      let left = 0;
      let top = anchor.offsetHeight;
      for (let el = anchor; el && el !== holder; el = el.offsetParent) {
        left += el.offsetLeft;
        top += el.offsetTop;
      }
      pop.style.left = Math.max(0, left) + "px";
      const box = anchor.getBoundingClientRect();
      const zoom = box.height / anchor.offsetHeight || 1;
      const end = holder === document.body ? window.innerHeight : holder.getBoundingClientRect().bottom;
      const where = window.databaseDateSide({
        grows: grows,
        below: (end - box.bottom) / zoom,
        above: top - anchor.offsetHeight,
        tall: pop.offsetHeight + 8,
      });
      pop.style.top = (where === "below" ? top + 4 : top - anchor.offsetHeight - pop.offsetHeight - 4) + "px";
    }
    // Typed, the month follows what is typed.
    input.addEventListener("input", () => {
      if (DATE.test(input.value.trim())) month = monthOf(input.value.trim());
      draw();
    });
    // Opened when the field is made to be edited (not on its focus event,
    // which a page without the window's focus never gets) and on a click.
    const open = () => {
      if (pop.isConnected || !input.isConnected) return;
      // A block whose rows are all in sight grows to hold the month; a tab,
      // or a block held to Textus's height, scrolls instead.
      const holder = input.closest("#body") || document.body;
      const grows = !document.body.classList.contains("in-tab") && holder.scrollHeight <= holder.clientHeight + 1;
      draw();
      holder.append(pop);
      place(holder, grows);
    };
    input.openMonth = open;
    input.addEventListener("focus", open);
    input.addEventListener("click", open);
    // Gone with the field: WebKit sends no blur for a field taken out of the page.
    input.addEventListener("blur", () => pop.remove());
    input.addEventListener("keydown", (e) => {
      if (e.isComposing || e.keyCode === 229) return;
      if (e.key === "Enter" || e.key === "Escape") pop.remove();
    });
  }

  function dateInput(attrs) {
    const input = el("input", { ...attrs, type: "text", placeholder: "YYYY-MM-DD", inputmode: "numeric", spellcheck: "false" });
    picker(input);
    return input;
  }

  return { DATE, dateInput };
};
