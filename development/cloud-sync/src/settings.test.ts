import { expect, it } from "vitest";
import { normalizeConfig } from "./config";
import { scanKey } from "./scan-cache";
import { Settings, masked } from "./settings";

function fixture(platform?: string, version?: string) {
  const global = new Map<string, unknown>(),
    secrets = new Map<string, string>();
  const ctx = {
    storage: {
      global: {
        get: async (k: string) => global.get(k),
        set: async (k: string, v: unknown) => {
          global.set(k, v);
        },
      },
    },
    secrets: {
      get: async (k: string) => secrets.get(k),
      set: async (k: string, v: string) => {
        secrets.set(k, v);
      },
      delete: async (k: string) => {
        secrets.delete(k);
      },
    },
  };
  return {
    global,
    secrets,
    settings: new Settings(
      ctx as unknown as Textus.PluginContext,
      platform,
      version,
    ),
  };
}
const config = normalizeConfig({
  provider: "webdav",
  endpoint: "https://dav.example",
  encrypt: true,
});
const encryption = {
  syncPassword: "test-only long passphrase",
  confirmPassword: "test-only long passphrase",
};
it("keeps credentials out of global config and never exposes them from load", async () => {
  const f = fixture();
  await f.settings.save("/notes", config, {
    ...encryption,
    account: "alice@example.com",
    secret: "test-secret",
  });
  expect(JSON.stringify([...f.global])).not.toContain("test-secret");
  expect(JSON.stringify([...f.global])).not.toContain(encryption.syncPassword);
  expect(await f.settings.password("/notes", config)).toBe(
    encryption.syncPassword,
  );
  expect(JSON.stringify([...f.global])).not.toContain("alice@example.com");
  expect(await f.settings.load("/notes")).toEqual(config);
  expect(f.secrets.size).toBe(1);
});
it("requires fresh credentials when the destination or account changes", async () => {
  const f = fixture();
  await f.settings.save("/notes", config, {
    ...encryption,
    account: "alice",
    secret: "test-secret",
  });
  await expect(
    f.settings.save(
      "/notes",
      { ...config, endpoint: "https://other.example" },
      { account: "", secret: "" },
    ),
  ).rejects.toThrow("credentialsRequired");
  await expect(
    f.settings.save("/notes", config, { account: "bob", secret: "" }),
  ).rejects.toThrow("credentialsRequired");
});
it("keeps connections and baselines isolated by workspace and remote target", async () => {
  const f = fixture();
  for (const [root, c] of [
    ["/notes", config],
    ["/other", config],
    ["/notes", { ...config, prefix: "other" }],
  ] as const)
    await f.settings.save(root, c, {
      account: "alice",
      secret: "test-secret",
      ...encryption,
    });
  expect(await f.settings.baseKey("/notes", config)).not.toBe(
    await f.settings.baseKey("/other", config),
  );
  expect(await f.settings.baseKey("/notes", config)).not.toBe(
    await f.settings.baseKey("/notes", { ...config, prefix: "other" }),
  );
  const firstAccount = await f.settings.baseKey("/notes", config);
  await f.settings.save("/notes", config, {
    account: "bob",
    secret: "different-secret",
  });
  expect(await f.settings.baseKey("/notes", config)).not.toBe(firstAccount);
});
it("requires matching sync passwords before saving anything and preserves them on blank edits", async () => {
  const f = fixture();
  await expect(
    f.settings.save("/notes", config, {
      account: "alice",
      secret: "test-secret",
    }),
  ).rejects.toThrow("syncPasswordRequired");
  await expect(
    f.settings.save("/notes", config, {
      account: "alice",
      secret: "test-secret",
      ...encryption,
      confirmPassword: "different",
    }),
  ).rejects.toThrow("syncPasswordMismatch");
  expect(f.secrets.size).toBe(0);
  expect(f.global.size).toBe(0);
  await f.settings.save("/notes", config, {
    account: "alice",
    secret: "test-secret",
    ...encryption,
  });
  await f.settings.save(
    "/notes",
    { ...config, automatic: true },
    { account: "", secret: "", syncPassword: "", confirmPassword: "" },
  );
  expect(await f.settings.password("/notes", config)).toBe(
    encryption.syncPassword,
  );
});
it("requires adding a sync password to an old connection and uses a separate encrypted baseline", async () => {
  const f = fixture();
  await f.settings.save("/notes", config, {
    account: "alice",
    secret: "test-secret",
    ...encryption,
  });
  const key = [...f.secrets.keys()][0];
  f.secrets.set(
    key,
    JSON.stringify({ account: "alice", secret: "test-secret" }),
  );
  await expect(f.settings.password("/notes", config)).rejects.toThrow(
    "syncPasswordRequired",
  );
  await f.settings.save("/notes", config, {
    account: "",
    secret: "",
    ...encryption,
  });
  expect(await f.settings.password("/notes", config)).toBe(
    encryption.syncPassword,
  );
  expect(await f.settings.baseKey("/notes", config)).toMatch(
    /^encrypted-base:/,
  );
});
it("does not reuse a service credential as the sync password", async () => {
  const f = fixture();
  await expect(
    f.settings.save("/notes", config, {
      account: "alice",
      secret: encryption.syncPassword,
      ...encryption,
    }),
  ).rejects.toThrow("syncPasswordSeparate");
  expect(f.secrets.size).toBe(0);
});
it("needs no sync password without encryption, and reads settings from before 0.5 as encrypted", async () => {
  const f = fixture();
  const plain = { ...config, encrypt: false };
  await f.settings.save("/notes", plain, { account: "alice", secret: "s" });
  expect(await f.settings.password("/notes", plain)).toBe("");
  expect((await f.settings.load("/notes")).encrypt).toBe(false);
  const scope = [...f.global.keys()].find((k) => k.startsWith("config:"))!;
  const { encrypt: _, keepDays: __, ...before } = config;
  f.global.set(scope, before);
  expect(await f.settings.load("/notes")).toMatchObject({
    encrypt: true,
    keepDays: 90,
  });
});
it("saves sync options at once without touching the connection or its keys", async () => {
  const f = fixture();
  await f.settings.save("/notes", config, {
    ...encryption,
    account: "alice",
    secret: "test-secret",
  });
  const secrets = JSON.stringify([...f.secrets]);
  const next = await f.settings.saveOptions("/notes", {
    interval: 30,
    parallel: 2,
    endpoint: "https://elsewhere.example",
  } as never);
  expect(next).toMatchObject({
    interval: 30,
    parallel: 2,
    endpoint: "https://dav.example",
  });
  expect(next.keepPending).toBe(false);
  expect(JSON.stringify([...f.secrets])).toBe(secrets);
  expect(
    (await f.settings.saveOptions("/notes", { keepDays: 90 })).keepPending,
  ).toBe(true);
});
it("tests typed credentials without saving them, keeping a saved key left empty", async () => {
  const f = fixture();
  await f.settings.save("/notes", config, {
    ...encryption,
    account: "alice",
    secret: "test-secret",
  });
  const before = JSON.stringify([...f.secrets]);
  const resolved = await f.settings.resolve("/notes", config, {
    account: "alice",
    secret: "",
  });
  expect(resolved).toMatchObject({ account: "alice", secret: "test-secret" });
  expect(JSON.stringify([...f.secrets])).toBe(before);
  await expect(
    f.settings.resolve("/notes", config, { account: "bob", secret: "" }),
  ).rejects.toMatchObject({ code: "credentialsRequired" }); // A session token only where the service asks for one.
  const typed = { account: "a", secret: "s", sessionToken: "t" };
  const s3 = normalizeConfig({ provider: "s3", bucket: "notes" });
  const kodo = normalizeConfig({
    provider: "kodo",
    region: "cn-east-1",
    bucket: "notes",
  });
  expect((await f.settings.resolve("/notes", s3, typed)).sessionToken).toBe(
    "t",
  );
  expect((await f.settings.resolve("/notes", kodo, typed)).sessionToken).toBe(
    "",
  );
});
it("disconnects by removing this folder's keys and settings only", async () => {
  const f = fixture();
  await f.settings.save("/notes", config, {
    ...encryption,
    account: "alice",
    secret: "a-secret",
  });
  await f.settings.save("/other", config, {
    ...encryption,
    account: "bob",
    secret: "b-secret",
  });
  f.global.set(await scanKey("/notes"), { format: 1, files: {} });
  f.global.set(await scanKey("/other"), { format: 1, files: {} });
  await f.settings.forget("/notes");
  expect(f.secrets.size).toBe(1);
  expect(f.global.get(await scanKey("/notes"))).toBeNull();
  expect(f.global.get(await scanKey("/other"))).not.toBeNull();
  await expect(f.settings.credentials("/other", config)).resolves.toMatchObject(
    { account: "bob" },
  );
  expect((await f.settings.load("/notes")).endpoint).not.toBe(
    "https://dav.example",
  );
});
it("disconnects by forgetting the folder's sync record, so connecting again is a first sync", async () => {
  const f = fixture();
  const keys = { ...encryption, account: "alice", secret: "a-secret" };
  await f.settings.save("/notes", config, keys);
  await f.settings.save("/other", config, { ...keys, account: "bob" });
  const record = async (root: string) => {
    const key = await f.settings.baseKey(root, config);
    return [key, `last:${key}`, `vault:${key}`, `pending:${key}`];
  };
  const notes = await record("/notes");
  const other = await record("/other");
  for (const key of [...notes, ...other]) f.global.set(key, { kept: true });
  await f.settings.forget("/notes");
  for (const key of notes) expect(f.global.get(key), key).toBeNull();
  for (const key of other)
    expect(f.global.get(key), key).toEqual({ kept: true });
});

it("shows an account's start only", () => {
  expect(masked("alice@example.com")).toBe("alic••••");
  expect(masked("short")).toBe("••••");
});
it("keeps a history choice picked while a sync ran over what that sync found", async () => {
  const f = fixture();
  await f.settings.save("/notes", config, {
    ...encryption,
    account: "alice",
    secret: "test-secret",
  });
  const carried = (await f.settings.load("/notes")).keepDays;
  await f.settings.saveOptions("/notes", { keepDays: 30 });
  expect(
    await f.settings.adoptKeep(
      "/notes",
      { days: 365, at: "" } as never,
      carried,
    ),
  ).toBe(false);
  expect(await f.settings.load("/notes")).toMatchObject({
    keepDays: 30,
    keepPending: true,
  });
  expect(await f.settings.adoptKeep("/notes", { days: 30, at: "" }, 30)).toBe(
    true,
  );
  expect((await f.settings.load("/notes")).keepPending).toBe(false);
});

const container = (id: string) =>
  `/private/var/mobile/Containers/Data/Application/${id}/Documents/Notes`;
it("finds an iPhone folder's connection, keys and sync state after an app update moves it", async () => {
  const f = fixture("ios");
  const before = container("87908D58-57AB-434B-9CF1-80D9BDD2224A");
  const after = container("C4147BE8-97E4-4D69-862F-188ABE7EF348");
  await f.settings.save(before, config, {
    ...encryption,
    account: "alice@example.com",
    secret: "test-secret",
  });
  expect(await f.settings.load(after)).toEqual(await f.settings.load(before));
  expect((await f.settings.credentials(after, config)).secret).toBe(
    "test-secret",
  );
  expect(await f.settings.baseKey(after, config)).toBe(
    await f.settings.baseKey(before, config),
  );
  // On a computer a path is its own key, whatever it looks like.
  const mac = fixture("macos");
  await mac.settings.save(before, config, {
    ...encryption,
    account: "alice@example.com",
    secret: "test-secret",
  });
  await expect(mac.settings.credentials(after, config)).rejects.toThrow(
    "credentialsRequired",
  );
});
it("starts a phone's connection with fewer transfers at once and a smaller largest file", async () => {
  const typed = {
    provider: "s3" as const,
    endpoint: "https://s3.example",
    bucket: "notes",
  };
  const keys = { account: "alice@example.com", secret: "test-secret" };
  const phone = fixture("android");
  expect(await phone.settings.save("/n", typed, keys)).toMatchObject({
    parallel: 2,
    maxFileMiB: 32,
  });
  expect(
    await phone.settings.saveOptions("/n", { maxFileMiB: 128, parallel: 8 }),
  ).toMatchObject({ parallel: 8, maxFileMiB: 128 });
  expect(await fixture().settings.save("/n", typed, keys)).toMatchObject({
    parallel: 8,
    maxFileMiB: 128,
  });
});

it("saves a plain http:// address only on a Textus that sends it", async () => {
  const http = normalizeConfig({
    provider: "webdav",
    endpoint: "http://192.168.1.20:5005/dav",
  });
  const keys = { account: "alice", secret: "test-secret" };
  for (const version of ["1.4.8", undefined, "dev"]) {
    const f = fixture(undefined, version);
    await expect(f.settings.save("/notes", http, keys)).rejects.toThrow(
      "plainHttpNeedsNewerTextus",
    );
    expect(f.global.size).toBe(0);
    expect(f.secrets.size).toBe(0);
  }
  for (const version of ["1.4.9", "1.4.9-rc.1"]) {
    const { settings } = fixture(undefined, version);
    expect((await settings.save("/notes", http, keys)).endpoint).toBe(
      "http://192.168.1.20:5005/dav",
    );
  }
  await fixture(undefined, "1.4.8").settings.save("/notes", config, {
    ...encryption,
    ...keys,
  });
});
