import type { Result } from "./model";

/** A list under its title: the conflict copies to open, files left out
 *  for their size folded under a line, the rest as they are. */
export function showResult(
  api: ReturnType<typeof acquireTextusApi>,
  container: HTMLElement,
  result?: Result,
  limit = 0,
) {
  container.replaceChildren();
  for (const key of ["conflicts", "deferred", "notTrashed"] as const) {
    const entries = result?.[key];
    if (!entries?.length) continue;
    const title = document.createElement("h3");
    title.textContent = api.t(key);
    const list = document.createElement(key === "conflicts" ? "div" : "ul");
    if (key === "conflicts") list.className = "tx-list";
    for (const path of entries) {
      const row = document.createElement(key === "conflicts" ? "button" : "li");
      row.textContent = path;
      if (row instanceof HTMLButtonElement) {
        row.type = "button";
        row.className = "tx-list-row";
        row.onclick = () => api.postMessage({ type: "openConflict", path });
      }
      list.append(row);
    }
    container.append(title, list);
  }
  const large = result?.tooLarge ?? [];
  if (!large.length) return;
  const fold = document.createElement("details");
  fold.className = "tx-disclosure";
  const line = document.createElement("summary");
  line.textContent = api.t("tooLargeFiles", large.length, limit);
  const list = document.createElement("ul");
  for (const path of large) {
    const row = document.createElement("li");
    row.textContent = path;
    list.append(row);
  }
  fold.append(line, list);
  container.append(fold);
}
