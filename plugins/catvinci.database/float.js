// What floats over a database page by a cell or a field - a date's month,
// a cell's editor - placed on the page's own screen (position: fixed), so
// no scroller holding the cell cuts it: below its anchor, above it where
// there's no room below, and kept inside the page. A block whose page can
// grow is made taller for one that fits neither way. view.js and dates.js
// use it; loaded before them.
/** Where something `tall` px goes by its anchor: "below" or "above" where
 *  it fits (`below`, `above`: the room on each side), else "grow" where the
 *  page can grow (`grows`), else the side with more room. */
window.databaseDateSide = function (room) {
  "use strict";
  if (room.below >= room.tall) return "below";
  if (room.above >= room.tall) return "above";
  if (room.grows) return "grow";
  return room.above > room.below ? "above" : "below";
};

window.databaseFloat = (function () {
  "use strict";
  /** Screen px per page px: a block's root is zoomed (CSS zoom), and
   *  WebKit gives the zoomed rectangles while a fixed box is placed in the
   *  page's own px. */
  function zoomOf(node) {
    const box = node.getBoundingClientRect();
    return (node.offsetHeight && box.height / node.offsetHeight) || 1;
  }

  /** A block in a document grows to hold its page; a tab, or a block held
   *  to Textus's height with its rows scrolling, doesn't. */
  function grows() {
    if (document.body.classList.contains("in-tab")) return false;
    const body = document.getElementById("body");
    return !body || body.scrollHeight <= body.clientHeight + 1;
  }

  /** The room the page is made to grow by, gone with what needed it. */
  let room = null;
  function makeRoom(px) {
    if (!room) room = document.createElement("div");
    room.className = "float-room";
    room.style.height = Math.ceil(px) + "px";
    if (!room.isConnected) document.body.append(room);
  }
  function freeRoom() {
    if (room) room.remove();
  }

  /** `node` (fixed, in the page's body) placed by `anchor`: under it with
   *  `gap` between, or over it; `cover` lays it on the anchor itself (a
   *  cell's editor). Left-aligned with it, moved in to stay in sight. */
  function place(node, anchor, options) {
    const opts = options || {};
    const zoom = zoomOf(anchor);
    const at = anchor.getBoundingClientRect();
    const gap = (opts.gap || 0) * zoom;
    const tall = node.offsetHeight * zoom;
    const wide = node.offsetWidth * zoom;
    const height = window.innerHeight;
    const width = window.innerWidth;
    let top;
    if (opts.cover) top = Math.max(0, Math.min(at.top, height - tall));
    else {
      const side = window.databaseDateSide({ below: height - at.bottom - gap, above: at.top - gap, tall, grows: grows() });
      top = side === "above" ? at.top - gap - tall : at.bottom + gap;
      if (side === "grow") makeRoom((top + tall - height) / zoom);
      else top = Math.max(0, Math.min(top, height - tall));
    }
    const left = Math.max(0, Math.min(at.left, width - wide));
    node.style.left = left / zoom + "px";
    node.style.top = top / zoom + "px";
  }

  /** Calls `again` while `node` is up as anything under it scrolls or the
   *  page resizes; the function returned stops it. */
  function follow(again) {
    const on = () => again();
    document.addEventListener("scroll", on, true);
    window.addEventListener("resize", on);
    return () => {
      document.removeEventListener("scroll", on, true);
      window.removeEventListener("resize", on);
      freeRoom();
    };
  }

  return { place, follow, zoomOf };
})();
