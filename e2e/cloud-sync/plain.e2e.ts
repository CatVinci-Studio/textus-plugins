import { expect, test } from "@playwright/test";
import { Remote, configure, manifest, open, sync } from "./harness";

test("webdav plain files: the folder holds the notes as they are, and another app's edit comes back", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const remote = new Remote();
  await open(page, remote, { "/work/notes/Daily/note.md": "# Hello" });
  // A new WebDAV connection starts in plain files, with no password asked.
  const panel = await configure(page, "webdav", "", false, "plain");
  await expect(panel.locator("#c-layout")).toHaveText(
    manifest.l10n.en.layoutPlain,
  );
  await panel.locator("#test-saved").click();
  await expect(panel.locator("#status")).toContainText("Connection passed");
  await sync(page);
  const key = [...remote.files.keys()].find((k) =>
    k.endsWith("/Daily/note.md"),
  )!;
  expect(remote.files.get(key)?.toString()).toBe("# Hello");
  expect(
    [...remote.files.keys()].some((k) =>
      k.endsWith("/.textus-sync/state.json"),
    ),
  ).toBe(true);
  expect([...remote.files.keys()].some((k) => k.includes("/v1/"))).toBe(false);
  // Nothing changed: a listing, no write.
  remote.methods = [];
  await sync(page);
  await expect(panel.locator("#status")).toHaveText("No changes to sync.");
  expect(remote.methods.filter((m) => m !== "PROPFIND")).toEqual([]);
  // Edited in another app.
  remote.files.set(key, Buffer.from("# Edited on the web"));
  await sync(page);
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          (window as unknown as { __devFs: Record<string, string> }).__devFs[
            "/work/notes/Daily/note.md"
          ],
      ),
    )
    .toBe("# Edited on the web");
  expect(errors).toEqual([]);
});
