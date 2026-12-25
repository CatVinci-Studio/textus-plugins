// The rows' scrolling kept in the block: a swipe that scrolls them ends with
// them, its momentum too, and doesn't go on to pull the document along. One
// begun with the rows at rest at their top or end scrolls the document, so
// the pointer over a table never stops the reading. view.js makes it for
// #body; loaded before it.
window.databaseScrollHold = function (body) {
  "use strict";
  // A swipe's steps, its momentum's too, come closer together than this.
  const REST_MS = 200;
  let timer = 0;
  const hold = (on) => {
    const now = on ? "contain" : "";
    if (body.style.overscrollBehaviorY !== now) body.style.overscrollBehaviorY = now;
  };
  const rest = () => {
    timer = 0;
    const end = body.scrollHeight - body.clientHeight;
    hold(body.scrollTop > 0 && body.scrollTop < end - 1);
  };
  const later = () => {
    clearTimeout(timer);
    timer = setTimeout(rest, REST_MS);
  };
  let top = body.scrollTop;
  body.addEventListener(
    "scroll",
    () => {
      // Sideways alone, nothing to hold.
      if (body.scrollTop === top) return;
      top = body.scrollTop;
      hold(true);
      later();
    },
    { passive: true },
  );
  // Past the end the rows don't move, but the swipe is still on.
  body.addEventListener("wheel", () => timer && later(), { passive: true });
};
