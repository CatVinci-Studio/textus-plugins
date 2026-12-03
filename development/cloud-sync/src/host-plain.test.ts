import { afterAll, afterEach, beforeAll, expect, it } from "vitest";
import { DavFixture } from "./dav-fixture";
import { activate, deactivate } from "./host";

// The plugin as Textus runs it, connected to Nutstore (dav-fixture.ts) as
// plain files: the page's messages in, the folder synced, the log copied.
const dav = new DavFixture();
dav.realTime = true;
beforeAll(() => dav.start());
afterAll(() => dav.stop());
afterEach(() => deactivate());

const disposable = () => ({ dispose() {} });
/** The page's messages are answered in the background: waited for. */
async function until(done: () => boolean) {
  for (let i = 0; i < 600 && !done(); i++)
    await new Promise((r) => setTimeout(r, 50));
  expect(done()).toBe(true);
}

it("connects to Nutstore as plain files, syncs, and copies a request log without names", async () => {
  dav.folders.add("/dav/我的坚果云/");
  const files = new Map<string, Uint8Array>([
    ["/notes/日记.md", new TextEncoder().encode("# 今天")],
    ["/notes/sub/b.md", new TextEncoder().encode("b")],
  ]);
  let page: ((m: unknown) => Promise<void> | void) | undefined;
  const posted: {
    type: string;
    text?: string;
    message?: string;
    error?: boolean;
    busy?: boolean;
  }[] = [];
  const view = {
    html: "",
    onDidReceiveMessage: (fn: (m: unknown) => void) => {
      page = fn;
      return disposable();
    },
    onDidDispose: disposable,
    postMessage: async (m: never) => {
      posted.push(m);
    },
  };
  let resolve: ((v: unknown) => Promise<void>) | undefined;
  const under = (dir: string) =>
    [...files.keys()].filter((p) => p.startsWith(`${dir}/`));
  (globalThis as unknown as { textus: unknown }).textus = {
    l10n: { t: (key: string, ...args: unknown[]) => [key, ...args].join(" ") },
    env: {
      language: "en",
      platform: "macos",
      apiVersion: "1.12",
      appVersion: "1.4.11",
    },
    net: { fetch: dav.fetch },
    files: {
      root: async () => "/notes",
      list: async (dir: string) => {
        const names = new Map<string, boolean>();
        for (const p of under(dir)) {
          const [name, ...rest] = p.slice(dir.length + 1).split("/");
          names.set(name, rest.length > 0);
        }
        return [...names].map(([name, isDir]) => ({
          name,
          isDir,
          size: isDir ? 0 : files.get(`${dir}/${name}`)!.length,
          modifiedMs: 1,
        }));
      },
      stat: async (p: string) =>
        files.has(p) ? { isDir: false, size: files.get(p)!.length } : null,
      read: async (p: string) => files.get(p)!.slice(),
      onDidSave: disposable,
      onDidDelete: disposable,
      onDidRename: disposable,
      onDidChangeRoot: disposable,
    },
    commands: { register: disposable },
    ui: { statusItem: () => ({ ...disposable(), update() {} }) },
    views: {
      registerWebview: (id: string, p: { resolve: typeof resolve }) => {
        if (id === "catvinci.cloud-sync.panel") resolve = p.resolve;
        return disposable();
      },
      registerSettingsPage: disposable,
    },
    layout: { tabs: async () => [] },
  };
  const global = new Map<string, unknown>(),
    secrets = new Map<string, string>();
  const ctx = {
    subscriptions: [],
    storage: {
      global: {
        get: async (k: string) => structuredClone(global.get(k)),
        set: async (k: string, v: unknown) =>
          void global.set(k, structuredClone(v)),
      },
    },
    secrets: {
      get: async (k: string) => secrets.get(k),
      set: async (k: string, v: string) => void secrets.set(k, v),
      delete: async (k: string) => void secrets.delete(k),
    },
    log: { warn() {} },
    plugin: { version: "0.12.0", readText: async () => "<body></body>" },
  } as unknown as Textus.PluginContext;
  await activate(ctx);
  await resolve!(view);
  const states = () => posted.filter((m) => m.type === "state");
  page!({ type: "requestLog", on: true });
  page!({
    type: "save",
    config: {
      provider: "nutstore",
      layout: "plain",
      prefix: "我的坚果云/Textus",
    },
    credentials: { account: dav.account, secret: dav.password },
  });
  await until(() => posted.some((m) => m.type === "saved"));
  await until(() => !states().at(-1)!.busy);
  page!({ type: "sync" });
  await until(
    () =>
      /^(done|unchanged)|Error|busy/i.test(states().at(-1)!.message ?? "") &&
      !states().at(-1)!.busy,
  );
  const last = states().at(-1)!;
  expect(last.error).toBe(false);
  expect(last.message).toMatch(/^done/);
  expect(
    dav.files.get("/dav/我的坚果云/Textus/日记.md")?.bytes.toString(),
  ).toBe("# 今天");
  expect(
    dav.files.get("/dav/我的坚果云/Textus/sub/b.md")?.bytes.toString(),
  ).toBe("b");
  expect(dav.blocked).toBe(0);
  page!({ type: "copyRequestLog" });
  await until(() => posted.some((m) => m.type === "requestLogText"));
  const log = posted.find((m) => m.type === "requestLogText")!.text!;
  expect(log).toContain("service: nutstore · layout: plain");
  expect(log).toMatch(/PUT +<folder>\/<name>\/<name>\.md -> 201/);
  expect(log).not.toMatch(
    /日记|坚果云|Textus\/|reader|app-password|Authorization/,
  );
  // Its requests were counted for the account, kept for after a restart.
  const kept = [...global.keys()].find((k) => k.startsWith("budget:"))!;
  const counted = (global.get(kept) as { times: number[] }).times.length;
  expect(counted).toBeGreaterThan(5);
  // Spent (another run, earlier): Sync now says when it goes on, as a
  // status, not an error, and sends nothing.
  global.set(kept, { times: Array(500).fill(Date.now()) });
  deactivate();
  posted.length = 0;
  await activate(ctx);
  await resolve!(view);
  const sent = dav.log.length;
  page!({ type: "sync" });
  await until(() => /^quotaWait /.test(states().at(-1)?.message ?? ""));
  expect(states().at(-1)!.error).toBe(false);
  expect(dav.log.length).toBe(sent);
}, 30_000);
