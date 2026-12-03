import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { Budget, WINDOW_MS, type BudgetData } from "./budget";
import { normalizeConfig } from "./config";
import { DavFixture, NUTSTORE_LIMITS } from "./dav-fixture";
import { openPlainStore } from "./plain-store";
import { PlainStore } from "./plain-remote";
import { emptyPlainBase } from "./plain-state";
import { syncPlain } from "./plain-sync";
import { MemoryLocal } from "./test-fixtures";
import { QuotaPauses, pauseText } from "./quota";
import { RemoteStore } from "./transport";
import type { Result } from "./model";

// A quota small enough to meet in a test: the fixture refuses the 46th
// request in half an hour, as Nutstore refuses the 601st.
const QUOTA = { limit: 40, stopAt: 26, resumeBelow: 10 };
const dav = new DavFixture({ ...NUTSTORE_LIMITS, halfHour: 45 });
beforeAll(() => dav.start());
afterAll(() => dav.stop());
beforeEach(() => {
  dav.files.clear();
  dav.folders = new Set(["/dav/", "/dav/我的坚果云/"]);
  dav.log = [];
  dav.now += 3_600_000;
});

function memory() {
  let data: BudgetData | null = null;
  return {
    store: {
      load: async () => structuredClone(data),
      save: async (d: BudgetData) => {
        data = structuredClone(d);
      },
    },
    get data() {
      return data;
    },
  };
}

const store = (budget: Budget, layout: "plain" | "chunks" = "plain") =>
  new RemoteStore(
    normalizeConfig({
      provider: "nutstore",
      prefix: "我的坚果云/Textus 笔记",
      layout,
    }),
    { account: dav.account, secret: dav.password },
    dav.fetch,
    dav.sleep,
    { budget, clock: () => dav.now },
  );

function notes(count: number) {
  const files: Record<string, string> = {};
  for (let i = 0; i < count; i++)
    files[`日记/${String(i).padStart(3, "0")}.md`] = `# Day ${i}`;
  return files;
}

describe("a request budget", () => {
  it("counts requests in the last half hour, kept across restarts", async () => {
    const kept = memory();
    let now = 1_000_000;
    const budget = new Budget(QUOTA, kept.store, () => now);
    for (let i = 0; i < 12; i++) budget.take();
    await budget.save();
    const again = await new Budget(QUOTA, kept.store, () => now).load();
    expect(again.used()).toBe(12);
    now += WINDOW_MS;
    expect(again.used()).toBe(0);
  });

  it("stops transfers near the quota, refuses at it, and says when to go on", () => {
    let now = 0;
    const budget = new Budget(QUOTA, undefined, () => now);
    for (let i = 0; i < QUOTA.stopAt; i++, now += 1000) budget.take();
    expect(budget.low()).toBe(true);
    for (let i = QUOTA.stopAt; i < QUOTA.limit; i++, now += 1000) budget.take();
    expect(() => budget.take()).toThrow("requestBudget");
    // Below 10 in the window once the 31st oldest has left it.
    expect(budget.resumeAt()).toBe(30_000 + WINDOW_MS + 1000);
    now = budget.resumeAt();
    expect(budget.waitUntil()).toBe(0);
    expect(() => budget.take()).not.toThrow();
  });

  it("waits a block out whole, and sends nothing meanwhile", async () => {
    let now = 0;
    const budget = new Budget(QUOTA, undefined, () => now);
    budget.blocked();
    expect(budget.waitUntil()).toBe(WINDOW_MS);
    expect(() => budget.take()).toThrow("serviceBlocked");
    now = WINDOW_MS;
    expect(budget.waitUntil()).toBe(0);
  });
});

describe("a first sync bigger than the quota", () => {
  /** Runs a sync again, at the time each pause names, till it is done. */
  async function untilDone(
    budget: Budget,
    run: () => Promise<Result>,
  ): Promise<Result[]> {
    const results: Result[] = [];
    for (let i = 0; i < 10; i++) {
      const wait = budget.waitUntil();
      if (wait) dav.now = wait;
      const result = await run();
      results.push(result);
      if (!result.paused) return results;
      budget.paused = result.paused;
    }
    throw new Error("never finished");
  }

  it("pauses before Nutstore blocks it, and goes on when the window frees (plain files)", async () => {
    const budget = new Budget(QUOTA, undefined, () => dav.now);
    const local = new MemoryLocal(notes(60));
    const base = { v: emptyPlainBase() };
    const results = await untilDone(budget, () =>
      syncPlain({
        local,
        remote: new PlainStore(store(budget)),
        base: base.v,
        saveBase: async (b) => {
          base.v = b;
          budget.paused = undefined;
        },
        parallel: 2,
        stop: () => budget.low(),
      }),
    );
    expect(results.length).toBeGreaterThan(1);
    expect(results[0].paused?.[1]).toBe(60);
    expect(results[0].paused?.[0]).toBeGreaterThan(0);
    expect(dav.blocked).toBe(0);
    expect(Object.keys(base.v.files)).toHaveLength(60);
    // Each file sent once.
    const puts = dav.log.filter(
      (r) => r.method === "PUT" && r.path.includes("日记"),
    );
    expect(puts).toHaveLength(60);
  });

  it("pauses before Nutstore blocks it, and goes on when the window frees (Textus format)", async () => {
    const budget = new Budget(QUOTA, undefined, () => dav.now);
    const local = new MemoryLocal(notes(60));
    const opened = () => openPlainStore(store(budget, "chunks"));
    const results = await untilDone(budget, async () =>
      local.sync(await opened(), undefined, {
        parallel: 2,
        stop: () => budget.low(),
      }),
    );
    expect(results.length).toBeGreaterThan(1);
    expect(dav.blocked).toBe(0);
    expect(Object.keys(local.base.files)).toHaveLength(60);
  });
});

describe("a paused sync", () => {
  it("goes on by itself when the window frees, and says how far it got", async () => {
    vi.useFakeTimers();
    try {
      const storage = new Map<string, unknown>();
      let resumed = 0;
      const pauses = new QuotaPauses(
        {
          get: async (k) => storage.get(k),
          set: async (k, v) => void storage.set(k, v),
        },
        () => resumed++,
      );
      const config = normalizeConfig({ provider: "nutstore" });
      const budget = (await pauses.of(config, "reader@example.com"))!;
      for (let i = 0; i < 480; i++) budget.take();
      await pauses.finished(budget, {
        uploaded: 400,
        downloaded: 0,
        removed: 0,
        moved: 0,
        conflicts: [],
        deferred: [],
        notTrashed: [],
        unchanged: 0,
        paused: [420, 1300],
      });
      // Sync now meanwhile: the wait, not a request.
      expect(() => pauses.check(budget)).toThrow("requestBudget");
      const at = budget.waitUntil();
      expect(at).toBeGreaterThan(Date.now() + 29 * 60_000);
      expect(
        pauseText(
          (k, ...a) => [k, ...a].join(" "),
          "en",
          "requestBudget",
          at,
          budget.paused,
        ),
      ).toMatch(/^quotaPaused 420 1,300 \d\d:\d\d/);
      // After a restart the pause is still known.
      const again = new QuotaPauses(
        { get: async (k) => storage.get(k), set: async () => {} },
        () => {},
      );
      const kept = (await again.of(config, "reader@example.com"))!;
      expect(kept.paused).toEqual([420, 1300]);
      expect(kept.waitUntil()).toBe(at);
      vi.advanceTimersByTime(at - Date.now() + 3_000);
      expect(resumed).toBe(1);
      // Services without a quota have no budget.
      expect(
        await pauses.of(
          normalizeConfig({
            provider: "webdav",
            endpoint: "https://dav.example.com",
          }),
          "a",
        ),
      ).toBeUndefined();
    } finally {
      vi.useRealTimers();
    }
  });
});
