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
  /** Screen px per page px: a block's root may be zoomed (CSS zoom), and
   *  WebKit gives the zoomed rectangles while a fixed box is placed in the
   *  page's own px. Read off the page's root, whose width is large enough
   *  that rounding its offsetWidth doesn't show; within half a percent of
   *  1 it is 1 (a block at a fixed scale). */
  function zoomOf() {
    const root = document.documentElement;
    const ratio = (root.offsetWidth && root.getBoundingClientRect().width / root.offsetWidth) || 1;
    return Math.abs(ratio - 1) < 0.005 ? 1 : ratio;
  }

  /** A block in a document grows to hold its page; a tab, or a block held
   *  to Textus's height with its rows scrolling, doesn't. */
  function grows() {
    if (document.body.classList.contains("in-tab")) return false;
    const body = document.getElementById("body");
    return !body || body.scrollHeight <= body.clientHeight + 1;
  }

  /** The room the page is made to grow by, and what it was made for: gone
   *  with that, not with something else closing meanwhile. */
  let room = null;
  let roomFor = null;
  function makeRoom(px, owner) {
    roomFor = owner;
    if (!room) room = document.createElement("div");
    room.className = "float-room";
    room.style.height = Math.ceil(px) + "px";
    if (!room.isConnected) document.body.append(room);
  }
  function freeRoom(owner) {
    if (room && (!owner || owner === roomFor)) room.remove();
  }

  /** `node` (fixed, in the page's body) placed by `anchor`: under it with
   *  `gap` between, or over it; `cover` lays it on the anchor itself (a
   *  cell's editor). Left-aligned with it, moved in to stay in sight. By
   *  a transform, which lays nothing out; `size` ({ wide, tall }, page px)
   *  spares reading the node's own when it is known. Gives the side it
   *  went on, "below" or "above". */
  function place(node, anchor, options) {
    const opts = options || {};
    const zoom = zoomOf(anchor);
    const at = anchor.getBoundingClientRect();
    const gap = (opts.gap || 0) * zoom;
    const tall = (opts.size ? opts.size.tall : node.offsetHeight) * zoom;
    const wide = (opts.size ? opts.size.wide : node.offsetWidth) * zoom;
    const height = window.innerHeight;
    const width = window.innerWidth;
    let top;
    let side = "below";
    if (opts.cover) top = Math.max(0, Math.min(at.top, height - tall));
    else {
      side = window.databaseDateSide({ below: height - at.bottom - gap, above: at.top - gap, tall, grows: grows() });
      top = side === "above" ? at.top - gap - tall : at.bottom + gap;
      if (side === "grow") makeRoom((top + tall - height) / zoom, node);
      else top = Math.max(0, Math.min(top, height - tall));
    }
    const left = Math.max(0, Math.min(at.left, width - wide));
    node.style.transform = "translate(" + left / zoom + "px, " + top / zoom + "px)";
    return side === "above" ? "above" : "below";
  }

  /** Calls `again` while `node` is up as anything under it scrolls or the
   *  page resizes, once a frame however many scroll events it brings; the
   *  function returned stops it, giving back the room made for `owner`. */
  function follow(again, owner) {
    let asked = 0;
    const on = () => {
      if (!asked) asked = requestAnimationFrame(() => ((asked = 0), again()));
    };
    document.addEventListener("scroll", on, true);
    window.addEventListener("resize", on);
    return () => {
      document.removeEventListener("scroll", on, true);
      window.removeEventListener("resize", on);
      if (asked) cancelAnimationFrame(asked);
      freeRoom(owner);
    };
  }

  /** `node` placed by `anchor` (as place) and kept there as the page
   *  scrolls or resizes, until the function returned is called: then the
   *  room the page was made to grow by for it goes too. Gives the side it
   *  first went on. An anchor taken out of the page leaves it where it is. */
  function hold(node, anchor, options) {
    const side = place(node, anchor, options);
    const stop = follow(() => anchor.isConnected && node.isConnected && place(node, anchor, options), node);
    return { side, stop };
  }

  return { place, follow, hold, zoomOf };
})();
