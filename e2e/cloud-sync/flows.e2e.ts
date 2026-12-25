import { expect, test, type Page } from "@playwright/test";
import {
  Remote,
  configure,
  device,
  encryptOn,
  evidence,
  manifest,
  open,
  pickLayout,
  pickProvider,
  sync,
  syncPassword,
} from "./harness";

for (const provider of ["s3", "kodo", "webdav", "nutstore"] as const) {
  test(`${provider}: the packaged plugin saves secrets, connects, and syncs through Textus's sandbox`, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const remote = new Remote();
    await open(page, remote, { "/work/notes/note.md": "# Hello from Textus" });
    const panel = await configure(page, provider);
    await panel.locator("#test-saved").click();
    // Nutstore's requests go one at a time, 200 ms apart.
    await expect(panel.locator("#status")).toContainText("Connection passed", {
      timeout: 30_000,
    });
    await sync(page);
    await evidence(page, `${provider}-sync-success`);
    expect(
      [...remote.files.keys()].some((key) => key.endsWith("/v2/head.bin")),
    ).toBe(true);
    const state = await page.evaluate(() =>
      JSON.stringify(
        (window as unknown as Record<string, unknown>).__devPluginStore,
      ),
    );
    expect(state).not.toContain("fixture-secret");
    expect(state).not.toContain("fixture-account");
    expect(state).not.toContain(syncPassword);
    const remoteBytes = [...remote.files.values()]
      .map((b) => b.toString())
      .join("\n");
    for (const value of [syncPassword, "note.md", "# Hello from Textus"])
      expect(remoteBytes).not.toContain(value);
    expect(
      [...remote.files.values()].map((b) => b.toString()).join("\n"),
    ).not.toContain("fixture-secret");
    await sync(page);
    await expect(panel.locator("#status")).toHaveText("No changes to sync.");
    expect(errors).toEqual([]);
  });
}

test("two Textus devices exchange changes and preserve a concurrent edit as a conflict copy", async ({
  browser,
  baseURL,
}) => {
  const remote = new Remote();
  const a = await device(browser, baseURL!, remote, {
    "/work/notes/note.md": "base",
  });
  const b = await device(browser, baseURL!, remote, {});
  try {
    await configure(a.page, "webdav");
    await configure(b.page, "webdav");
    await sync(a.page);
    await sync(b.page);
    await a.page.evaluate(() => {
      (window as unknown as { __devFs: Record<string, string> }).__devFs[
        "/work/notes/note.md"
      ] = "edit A";
    });
    await b.page.evaluate(() => {
      (window as unknown as { __devFs: Record<string, string> }).__devFs[
        "/work/notes/note.md"
      ] = "edit B";
    });
    await sync(a.page);
    await sync(b.page);
    await evidence(b.page, "conflict-copies");
    await sync(a.page);
    const aFiles = await a.page.evaluate(
      () => (window as unknown as Record<string, unknown>).__devFs,
    );
    const bFiles = await b.page.evaluate(
      () => (window as unknown as Record<string, unknown>).__devFs,
    );
    expect(aFiles).toEqual(bFiles);
    expect(Object.values(aFiles as object).sort()).toEqual([
      "edit A",
      "edit B",
    ]);
  } finally {
    await a.context.close();
    await b.context.close();
  }
});

test("configuration errors preserve input and Chinese UI fits narrow and dark views", async ({
  page,
}) => {
  const remote = new Remote();
  const panel = await open(
    page,
    remote,
    { "/work/notes/note.md": "# 示例" },
    "zh",
  );
  await pickProvider(page, "nutstore", "zh");
  await pickLayout(page, "chunks", "zh");
  // Nutstore's address is its own: not asked for.
  await expect(panel.locator("#endpoint-field")).toBeHidden();
  await panel.locator("#account").fill("fixture-account");
  await panel.locator("#secret").fill("fixture-secret");
  await encryptOn(panel);
  await panel.locator("#sync-password").fill(syncPassword);
  await panel.locator("#confirm-password").fill(syncPassword);
  await panel.locator("#prefix").fill("textus/笔记");
  // A connection tests as typed, before it is saved, and stays unsaved.
  await panel.locator("#test").click();
  await expect(panel.locator("#status")).toContainText("连接测试通过", {
    timeout: 30_000,
  });
  await expect(panel.locator("#connected")).toBeHidden();
  await expect(panel.locator("#secret")).toHaveValue("fixture-secret");
  await panel.locator("#prefix").fill("../unsafe");
  await panel.locator("#save").click();
  await expect(panel.locator("#status")).toContainText("请输入相对目录");
  await expect(panel.locator("#secret")).toHaveValue("fixture-secret");
  await panel.locator("#prefix").fill("textus/笔记");
  await panel.locator("#save").click();
  await expect(panel.locator("#secret")).toHaveValue("");
  await page.setViewportSize({ width: 560, height: 780 });
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  const width = await panel.locator("body").evaluate((body) => ({
    content: body.scrollWidth,
    view: body.clientWidth,
  }));
  expect(width.content).toBeLessThanOrEqual(width.view);
  await page.screenshot({
    path: `test-results/cloud-sync-${test.info().project.name}-narrow.png`,
    fullPage: true,
  });
  await evidence(page, "chinese-dark-narrow", "#connected");
  remote.failure = 403;
  await panel.locator("#test-saved").click();
  await expect(panel.locator("#status")).toContainText("认证或权限不足");
  await expect(panel.locator("#sync")).toBeEnabled();
  // Disconnecting forgets this folder's connection; the form comes back empty.
  remote.failure = null;
  await panel.locator("#disconnect").click();
  await page.getByRole("dialog").getByRole("button", { name: "断开" }).click();
  await expect(panel.locator("#connection")).toBeVisible();
  await expect(panel.locator("#options")).toBeHidden();
  await expect(panel.locator("#account")).toHaveValue("");
});

test("automatic sync runs on its configured interval and Enter saves through the sandbox bridge", async ({
  page,
}) => {
  const remote = new Remote();
  await open(page, remote, { "/work/notes/note.md": "# Automatic" });
  const panel = await configure(page, "webdav", syncPassword, true);
  await page.clock.install();
  // Options apply as they change, with no save; the interval starts at 5.
  await panel.locator("#automatic").check();
  await page.clock.runFor(10);
  await expect(panel.locator("#status")).toHaveText("Settings saved.");
  await page.clock.fastForward(5 * 60_000 + 10);
  await expect(panel.locator("#status")).toContainText("uploaded 1");
  expect(
    [...remote.files.keys()].some((key) => key.endsWith("/v2/head.bin")),
  ).toBe(true);
});

test("a save syncs a few seconds later and the status bar says how sync stands", async ({
  page,
}) => {
  const remote = new Remote();
  await open(page, remote, { "/work/notes/note.md": "# Saved" });
  const panel = await configure(page, "s3");
  // A plugin with menu commands shows its first item as one button in the bar.
  const status = page.locator('[data-status-plugin="catvinci.cloud-sync"]');
  await expect(status).toHaveText("Not synced yet");
  await panel.locator("#automatic").check();
  await expect(panel.locator("#status")).toHaveText("Settings saved.");
  await sync(page);
  await expect(status).toHaveText("Synced · just now");
  const head = () =>
    remote.files.get(
      [...remote.files.keys()].find((k) => k.endsWith("/v2/head.bin"))!,
    );
  const before = head();
  const probes = remote.paths.filter((p) => p.includes("/probes/")).length;
  await page.locator(".sidebar .tree-row", { hasText: "note.md" }).click();
  await page.locator('[data-active-tab="true"] .ProseMirror').click();
  await page.keyboard.type(" again");
  await page.keyboard.press("ControlOrMeta+s");
  await expect.poll(() => head() !== before, { timeout: 20_000 }).toBe(true);
  await expect(status).toHaveText("Synced · just now");
  expect(remote.paths.filter((p) => p.includes("/probes/")).length).toBe(
    probes,
  );
  remote.failure = 500;
  await status.click();
  await page.getByRole("menuitem", { name: "Sync now" }).click();
  await expect(status).toHaveText("Sync error");
});

test("a wrong sync password leaves both devices unchanged, then the correct password decrypts", async ({
  browser,
  baseURL,
}) => {
  const remote = new Remote();
  const a = await device(browser, baseURL!, remote, {
    "/work/notes/private-name.md": "private document",
  });
  const b = await device(browser, baseURL!, remote, {});
  try {
    await configure(a.page, "webdav");
    await sync(a.page);
    const panel = await configure(
      b.page,
      "webdav",
      "wrong but sufficiently long password",
    );
    const before = [...remote.files].map(([k, v]) => [k, Buffer.from(v)]);
    await panel.locator("#sync").click();
    await expect(panel.locator("#status")).toContainText(
      "sync password is incorrect",
    );
    await expect(panel.locator("#sync")).toBeEnabled();
    await evidence(b.page, "wrong-password");
    expect([...remote.files]).toEqual(before);
    expect(
      await b.page.evaluate(
        () => (window as unknown as Record<string, unknown>).__devFs,
      ),
    ).toEqual({});
    // Editing keeps the saved keys; only the password is typed again.
    await panel.locator("#edit").click();
    await encryptOn(panel);
    await panel.locator("#sync-password").fill(syncPassword);
    await panel.locator("#confirm-password").fill(syncPassword);
    await panel.locator("#save").click();
    await expect(panel.locator("#sync-password")).toHaveValue("");
    await sync(b.page);
    expect(
      await b.page.evaluate(
        () => (window as unknown as Record<string, unknown>).__devFs,
      ),
    ).toEqual({ "/work/notes/private-name.md": "private document" });
  } finally {
    await a.context.close();
    await b.context.close();
  }
});

test("a tampered encrypted manifest never writes local documents", async ({
  browser,
  baseURL,
}) => {
  const remote = new Remote();
  const a = await device(browser, baseURL!, remote, {
    "/work/notes/note.md": "private",
  });
  const b = await device(browser, baseURL!, remote, {});
  try {
    await configure(a.page, "s3");
    await sync(a.page);
    const key = [...remote.files.keys()].find((k) =>
      k.endsWith("/v2/head.bin"),
    )!;
    remote.files.get(key)![20] ^= 1;
    const panel = await configure(b.page, "s3");
    await panel.locator("#sync").click();
    await expect(panel.locator("#status")).toContainText(
      "Encrypted data failed authentication",
    );
    await evidence(b.page, "tamper-rejected");
    expect(
      await b.page.evaluate(
        () => (window as unknown as Record<string, unknown>).__devFs,
      ),
    ).toEqual({});
  } finally {
    await a.context.close();
    await b.context.close();
  }
});

test("password confirmation errors retain input and an old plaintext directory is refused", async ({
  page,
}) => {
  const remote = new Remote();
  const panel = await open(page, remote, { "/work/notes/note.md": "private" });
  await pickProvider(page, "webdav");
  await pickLayout(page, "chunks");
  await panel.locator("#endpoint").fill("https://fixture.invalid/dav");
  await panel.locator("#account").fill("fixture-account");
  await panel.locator("#secret").fill("fixture-secret");
  await encryptOn(panel);
  await panel.locator("#sync-password").fill(syncPassword);
  await panel.locator("#confirm-password").fill("a different password");
  await panel.locator("#save").click();
  await expect(panel.locator("#status")).toContainText(
    "sync passwords do not match",
  );
  await expect(panel.locator("#sync-password")).toHaveValue(syncPassword);
  await panel.locator("#confirm-password").fill(syncPassword);
  await panel.locator("#save").click();
  await expect(panel.locator("#sync-password")).toHaveValue("");
  const old = Buffer.from(
    JSON.stringify({
      format: "textus-cloud-sync/1",
      revision: "old",
      updatedAt: "",
      files: {},
    }),
  );
  remote.files.set("/dav/textus/notes/v1/head.json", old);
  await panel.locator("#sync").click();
  await expect(panel.locator("#status")).toContainText("isn't encrypted");
  expect([...remote.files]).toEqual([["/dav/textus/notes/v1/head.json", old]]);
});

test("the connection card fits a narrow panel in German, the longest words", async ({
  page,
}) => {
  const panel = await open(
    page,
    new Remote(),
    { "/work/notes/a.md": "x" },
    "de",
  );
  await pickProvider(page, "webdav", "de");
  await panel.locator("#endpoint").fill("https://fixture.invalid/dav");
  await panel.locator("#account").fill("fixture-account");
  await panel.locator("#secret").fill("fixture-secret");
  await panel.locator("#save").click();
  await expect(panel.locator("#connected")).toBeVisible();
  await page.setViewportSize({ width: 560, height: 780 });
  // Measured once the panel has settled at its new width.
  await expect
    .poll(() =>
      panel
        .locator("body")
        .evaluate((body) => body.scrollWidth - body.clientWidth),
    )
    .toBeLessThanOrEqual(0);
});

/** As on an iPhone, with the plugin offered there (its manifest says so
 *  from the release that opens it to phones). */
const PHONE = {
  userAgent:
    "Mozilla/5.0 (iPhone; CPU OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148",
  viewport: { width: 390, height: 844 },
  hasTouch: true,
};
const onPhones = { ...manifest, platforms: ["desktop", "ios"] };
/** The app hidden or shown, as when the user leaves it and comes back. */
const setVisible = (page: Page, visible: boolean) =>
  page.evaluate((visible) => {
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      get: () => (visible ? "visible" : "hidden"),
    });
    document.dispatchEvent(new Event("visibilitychange"));
  }, visible);

test("on a phone, a sync stops as Textus leaves and goes on, unasked, when it is back", async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({ baseURL, ...PHONE });
  const page = await context.newPage();
  try {
    const remote = new Remote();
    await open(
      page,
      remote,
      { "/work/notes/note.md": "# Phone" },
      "en",
      onPhones,
    );
    const panel = await configure(page, "webdav");
    await panel.locator("#automatic").check();
    await expect(panel.locator("#status")).toHaveText("Settings saved.");
    let release = () => {};
    remote.held = new Promise((done) => (release = done));
    await panel.locator("#sync").click();
    await expect(panel.locator("#cancel")).toBeVisible();
    await setVisible(page, false);
    remote.held = null;
    release();
    await expect(panel.locator("#status")).toHaveText(
      "Paused while Textus is in the background; it goes on when you come back.",
    );
    expect(
      [...remote.files.keys()].some((key) => key.endsWith("/v2/head.bin")),
    ).toBe(false);
    await setVisible(page, true);
    await expect(panel.locator("#status")).toContainText("uploaded 1");
    expect(
      [...remote.files.keys()].some((key) => key.endsWith("/v2/head.bin")),
    ).toBe(true);
  } finally {
    await context.close();
  }
});

test("on a phone, the page is one column, offers the largest file, and opens a conflict copy from its list", async ({
  browser,
  baseURL,
}) => {
  const remote = new Remote();
  const desk = await device(browser, baseURL!, remote, {
    "/work/notes/note.md": "base",
  });
  const context = await browser.newContext({ baseURL, ...PHONE });
  const page = await context.newPage();
  try {
    const panel = await open(page, remote, {}, "en", onPhones);
    // One field a line, as wide as the page, and nothing wider.
    const field = (await panel.locator("#account").boundingBox())!;
    const form = (await panel.locator("#fields").boundingBox())!;
    expect(field.width).toBeGreaterThan(form.width * 0.8);
    const [content, view] = await panel
      .locator("body")
      .evaluate((body) => [body.scrollWidth, body.clientWidth]);
    expect(content).toBeLessThanOrEqual(view);
    await configure(page, "webdav");
    await expect(panel.locator("#maxFileMiB-name")).toHaveText("32 MB");
    await configure(desk.page, "webdav");
    await sync(desk.page);
    await sync(page);
    for (const [p, text] of [
      [desk.page, "edit on the computer"],
      [page, "edit on the phone"],
    ] as const)
      await p.evaluate((text) => {
        (window as unknown as { __devFs: Record<string, string> }).__devFs[
          "/work/notes/note.md"
        ] = text;
      }, text);
    await sync(desk.page);
    await sync(page);
    const copy = panel.locator("#results .tx-list-row");
    await expect(copy).toHaveText(/^Sync conflicts\/note \(\w{8}\)\.md$/);
    await copy.click();
    await expect(
      page.locator('[data-active-tab="true"] .ProseMirror'),
    ).toHaveText("edit on the computer");
  } finally {
    await context.close();
    await desk.context.close();
  }
});
