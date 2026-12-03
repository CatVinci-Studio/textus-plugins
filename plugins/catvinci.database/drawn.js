// What a base last drew, kept on this device in the plugin's storage:
// shown at once when the base opens again, while its notes
// are read anew - which on a network drive takes a while. Kept for one
// base and view; another text of the base, or another view, shows nothing.

/* exported lastDrawn */
function lastDrawn(context, target) {
  const place = context.storage.global;
  let h = 2166136261;
  for (const ch of target.key()) h = Math.imul(h ^ ch.codePointAt(0), 16777619) >>> 0;
  const file = "drawn/" + h.toString(36) + ".json";
  return {
    async read(index) {
      try {
        const kept = JSON.parse(await place.readText(file));
        return kept && kept.source === target.source() && kept.index === index ? kept.data : null;
      } catch {
        return null;
      }
    },
    write(index, data) {
      return place.writeText(file, JSON.stringify({ source: target.source(), index, data })).catch(() => {});
    },
  };
}
