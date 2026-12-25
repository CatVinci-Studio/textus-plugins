import {
  expect,
  test,
  type Browser,
  type FrameLocator,
  type Page,
} from "@playwright/test";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import JSZip from "jszip";
import { createHash } from "node:crypto";

const plugin = resolve("plugins/catvinci.cloud-sync");
export const syncPassword = "test-only encrypted workspace passphrase";
const current = JSON.parse(
  readFileSync(`${plugin}/textus-plugin.json`, "utf8"),
);
const zip = await JSZip.loadAsync(
  readFileSync(`dist/${current.id}-${current.version}.zip`),
);
export const manifest = JSON.parse(
  await zip.file("textus-plugin.json")!.async("string"),
);
const files = Object.fromEntries(
  await Promise.all(
    Object.values(zip.files)
      .filter((file) => !file.dir)
      .map(async (file) => [file.name, await file.async("string")]),
  ),
);

export async function evidence(page: Page, name: string, focus = "header") {
  if (process.env.CAPTURE_EVIDENCE !== "1") return;
  const browser = test.info().project.name;
  const directory = resolve("docs/cloud-sync/screenshots");
  mkdirSync(directory, { recursive: true });
  writeFileSync(
    resolve(directory, `${browser}-version.txt`),
    `${page.context().browser()!.version()}\n`,
  );
  if (browser !== "webkit") return;
  await page
    .frameLocator(".plugin-webview-frame")
    .locator(focus)
    .evaluate((element) => element.scrollIntoView({ block: "start" }));
  await page.screenshot({ path: resolve(directory, `${name}-${browser}.png`) });
}

interface Request {
  url: string;
  method: string;
  headers: Record<string, string>;
  body?: string;
  bodyBase64?: boolean;
}
export class Remote {
  files = new Map<string, Buffer>();
  failure: number | null = null;
  /** Each request waits for it while set. */
  held: Promise<void> | null = null;
  methods: string[] = [];
  paths: string[] = [];
  /** A Depth 1 PROPFIND answer: the path and what is directly in it. */
  listing(path: string) {
    const entry = (href: string, data?: Buffer) =>
      `<d:response><d:href>${encodeURI(href)}</d:href><d:propstat><d:prop>${
        data
          ? `<d:resourcetype/><d:getcontentlength>${data.length}</d:getcontentlength><d:getetag>"${createHash("sha1").update(data).digest("hex")}"</d:getetag>`
          : "<d:resourcetype><d:collection/></d:resourcetype>"
      }</d:prop><d:status>HTTP/1.1 200 OK</d:status></d:propstat></d:response>`;
    const file = this.files.get(path);
    if (file)
      return `<d:multistatus xmlns:d="DAV:">${entry(path, file)}</d:multistatus>`;
    const dir = path.endsWith("/") ? path : `${path}/`;
    const children = new Map<string, Buffer | undefined>();
    for (const [key, data] of this.files) {
      if (!key.startsWith(dir)) continue;
      const [name, ...deeper] = key.slice(dir.length).split("/");
      children.set(
        dir + name + (deeper.length ? "/" : ""),
        deeper.length ? undefined : data,
      );
    }
    return `<d:multistatus xmlns:d="DAV:">${entry(dir)}${[...children]
      .map(([href, data]) => entry(href, data))
      .join("")}</d:multistatus>`;
  }
  async request(req: Request) {
    const path = new URL(req.url).pathname,
      method = req.method;
    await this.held;
    this.methods.push(method);
    this.paths.push(path);
    const headers = Object.fromEntries(
      Object.entries(req.headers).map(([k, v]) => [k.toLowerCase(), v]),
    );
    const body = Buffer.from(
      req.body ?? "",
      req.bodyBase64 ? "base64" : "utf8",
    );
    const response = (status: number, data: Buffer = Buffer.alloc(0)) => ({
      status,
      headers: {},
      body: data.toString("base64"),
    });
    if (this.failure) return response(this.failure);
    // Kodo's upload host: an insert-only form, refused where a file is.
    if (method === "POST" && new URL(req.url).hostname.startsWith("up-")) {
      const form = body.toString("latin1");
      const key = form.split('name="key"\r\n\r\n')[1]?.split("\r\n")[0];
      const boundary = form.slice(0, form.indexOf("\r\n"));
      const from =
        form.indexOf("\r\n\r\n", form.indexOf('filename="blob"')) + 4;
      if (!key) return response(400);
      // Its S3 address, by path: /bucket/key.
      const stored = `/test-bucket/${key}`;
      if (this.files.has(stored)) return response(614);
      this.files.set(
        stored,
        body.subarray(from, form.lastIndexOf(`\r\n${boundary}--`)),
      );
      return response(200);
    }
    // Every folder already exists, as MKCOL's 405 says.
    if (method === "MKCOL") return response(405);
    if (method === "PROPFIND")
      return response(207, Buffer.from(this.listing(path)));
    if (method === "GET" || method === "HEAD")
      return response(
        this.files.has(path) ? 200 : 404,
        method === "GET" ? this.files.get(path) : undefined,
      );
    if (method === "PUT") {
      if (headers["if-none-match"] === "*" && this.files.has(path))
        return response(412);
      this.files.set(path, body);
      return response(201);
    }
    if (method === "MOVE") {
      const destination = new URL(headers.destination).pathname;
      if (headers.overwrite === "F" && this.files.has(destination))
        return response(409);
      this.files.set(destination, this.files.get(path)!);
      this.files.delete(path);
      return response(201);
    }
    if (method === "DELETE") {
      this.files.delete(path);
      return response(204);
    }
    return response(405);
  }
}
export async function emit(page: Page, name: string, payload?: string) {
  await page.evaluate(
    ({ name, payload }) => {
      const w = window as unknown as {
        __devEmitTauriEvent: (name: string, payload?: string) => void;
      };
      w.__devEmitTauriEvent(name, payload);
    },
    { name, payload },
  );
}
export async function open(
  page: Page,
  remote: Remote,
  initial: Record<string, string>,
  language = "en",
  plugin = manifest,
) {
  await page.addInitScript(
    ({ manifest, files, initial, language }) => {
      if (window.top !== window) return;
      const w = window as unknown as Record<string, unknown>;
      w.__devPlugins = [
        {
          id: manifest.id,
          dir: `/plugins/${manifest.id}`,
          manifest: JSON.stringify(manifest),
          dev: false,
          files,
        },
      ];
      w.__devPluginState = {
        allOn: true,
        plugins: {
          [manifest.id]: { enabled: true, granted: manifest.permissions },
        },
      };
      w.__devFs = initial;
      w.__devPickFolder = "/work/notes";
      localStorage.setItem(
        "catvinci-settings",
        JSON.stringify({
          language,
          languageChosen: true,
          onboardingShown: true,
        }),
      );
    },
    { manifest: plugin, files, initial, language },
  );
  await page.exposeFunction("fixtureCloudRequest", (request: Request) =>
    remote.request(request),
  );
  await page.goto("/");
  await page.locator('[data-active-tab="true"] .ProseMirror').waitFor();
  await page.evaluate(() => {
    const w = window as unknown as {
      __TAURI_INTERNALS__: {
        invoke: (
          name: string,
          args?: Record<string, unknown>,
        ) => Promise<unknown>;
      };
      fixtureCloudRequest: (request: unknown) => Promise<unknown>;
    };
    const original = w.__TAURI_INTERNALS__.invoke;
    w.__TAURI_INTERNALS__.invoke = (name, args) =>
      name === "plugin_http"
        ? w.fixtureCloudRequest(args?.request)
        : original(name, args);
  });
  // A phone opens folders by the system's picker, not the app's menu.
  if (plugin === manifest) await emit(page, "menu-open-folder");
  else await emit(page, "menu-open-recent-folder", "/work/notes");
  await expect(page.locator(".sidebar .tree-root-label")).toHaveText("notes");
  await emit(page, "menu-plugin-command", `${manifest.id}.open`);
  const panel = page.frameLocator(".plugin-webview-frame");
  await expect(panel.locator("#provider-pick")).toBeEnabled();
  return panel;
}

/** The service picked from the page's menu, drawn by Textus over it. */
export async function pickProvider(
  page: Page,
  provider: "s3" | "kodo" | "webdav" | "nutstore",
  language = "en",
) {
  const strings = (manifest as { l10n: Record<string, Record<string, string>> })
    .l10n[language];
  const label = { [provider]: strings[provider] };
  await page
    .frameLocator(".plugin-webview-frame")
    .locator("#provider-pick")
    .click();
  await page
    .getByRole("menuitemradio", { name: label[provider] })
    .or(page.getByRole("menuitem", { name: label[provider] }))
    .first()
    .click();
  // The pick clears the sign-in fields as it lands: type after it.
  await expect(
    page.frameLocator(".plugin-webview-frame").locator("#provider-name"),
  ).toHaveText(label[provider]);
}
/** The cloud folder's format: Textus's (encryptable) or the files as they are. */
export async function pickLayout(
  page: Page,
  layout: "chunks" | "plain",
  language = "en",
) {
  const strings = (manifest as { l10n: Record<string, Record<string, string>> })
    .l10n[language];
  const label = strings[layout === "plain" ? "layoutPlain" : "layoutChunks"];
  const panel = page.frameLocator(".plugin-webview-frame");
  if ((await panel.locator("#layout-name").textContent()) === label) return;
  await panel.locator("#layout-pick").click();
  await page
    .getByRole("menuitemradio", { name: label })
    .or(page.getByRole("menuitem", { name: label }))
    .first()
    .click();
  await expect(panel.locator("#layout-name")).toHaveText(label);
}
/** Encryption is a switch, off for a new connection: the password fields
 *  show once it is on. */
export async function encryptOn(panel: FrameLocator) {
  const on = panel.locator("#encrypt");
  if ((await on.isVisible()) && !(await on.isChecked())) await on.check();
}
export async function configure(
  page: Page,
  provider: "s3" | "kodo" | "webdav" | "nutstore",
  password = syncPassword,
  enter = false,
  layout: "chunks" | "plain" = "chunks",
) {
  const panel = page.frameLocator(".plugin-webview-frame");
  await pickProvider(page, provider);
  if (provider === "s3" || provider === "webdav")
    await panel.locator("#endpoint").fill("https://fixture.invalid/dav");
  if (provider === "s3" || provider === "kodo")
    await panel.locator("#bucket").fill("test-bucket");
  if (provider === "kodo") {
    // Its address comes from the region, picked from Textus's menu.
    await expect(panel.locator("#endpoint")).toBeHidden();
    await expect(panel.locator("#s3-more")).toBeHidden();
    await panel.locator("#region-pick").click();
    await page
      .getByRole("menuitemradio", { name: "cn-south-1" })
      .or(page.getByRole("menuitem", { name: "cn-south-1" }))
      .first()
      .click();
    await expect(panel.locator("#region-name")).toHaveText(
      "South China – Guangdong (cn-south-1)",
    );
  }
  await panel.locator("#account").fill("fixture-account");
  await panel.locator("#secret").fill("fixture-secret");
  await pickLayout(page, layout);
  if (layout === "chunks") {
    await encryptOn(panel);
    await panel.locator("#sync-password").fill(password);
    await panel.locator("#confirm-password").fill(password);
  }
  if (enter) await panel.locator("#confirm-password").press("Enter");
  else await panel.locator("#save").click();
  // Saved, the connection is a card: the account shown only by its start.
  await expect(panel.locator("#connected")).toBeVisible();
  await expect(panel.locator("#c-account")).toHaveText("fixt••••");
  await expect(panel.locator("#secret")).toHaveValue("");
  await expect(panel.locator("#sync-password")).toHaveValue("");
  await expect(panel.locator("#confirm-password")).toHaveValue("");
  await expect(panel.locator("#sync")).toBeEnabled();
  return panel;
}
export async function sync(page: Page) {
  const panel = page.frameLocator(".plugin-webview-frame");
  await panel.locator("#sync").click();
  await expect(panel.locator("#status")).toContainText(
    /Synced|No changes|同步完成|所有文件已同步/,
    // Nutstore's requests go one at a time, 200 ms apart.
    { timeout: 30_000 },
  );
  await expect(panel.locator("#sync")).toBeEnabled();
}
export async function device(
  browser: Browser,
  baseURL: string,
  remote: Remote,
  docs: Record<string, string>,
) {
  const context = await browser.newContext({
    baseURL,
    viewport: { width: 1180, height: 820 },
  });
  const page = await context.newPage();
  await open(page, remote, docs);
  return { context, page };
}
