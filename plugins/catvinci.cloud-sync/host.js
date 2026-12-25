"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);

// development/cloud-sync/src/host.ts
var host_exports = {};
__export(host_exports, {
  activate: () => activate,
  deactivate: () => deactivate
});
module.exports = __toCommonJS(host_exports);

// development/cloud-sync/src/device.ts
var DESKTOP = { phone: false, parallel: 32, maxFileMiB: 128 };
var DEVICES = {
  ios: {
    phone: true,
    parallel: 2,
    maxFileMiB: 32,
    // The app's Documents, on a device and in the simulator.
    container: [
      /^.*\/Containers\/Data\/Application\/[0-9a-f-]{36}\/Documents(?=\/|$)/i,
      "documents:"
    ],
    synced: /\/Mobile Documents\//
  },
  android: {
    phone: true,
    parallel: 2,
    maxFileMiB: 32,
    ownTrash: "Sync trash",
    // Opened without access to all files: no binary writes, no Trash.
    unsupported: [/^content:\/\//, "contentFolder"]
  }
};
var deviceOf = (platform) => platform && Object.hasOwn(DEVICES, platform) && DEVICES[platform] || DESKTOP;
function folderKey(root, platform) {
  const container = deviceOf(platform).container;
  return container ? root.replace(container[0], container[1]) : root;
}
var PHONE_API = [1, 10];
function older(version, than) {
  const parts = (version ?? "0").split(".").map(Number);
  for (let i = 0; i < than.length; i++) {
    const n = parts[i] || 0;
    if (n !== than[i]) return n < than[i];
  }
  return false;
}
function blockedHere(device, root, apiVersion) {
  if (device.phone && older(apiVersion, PHONE_API)) return "needsNewerTextus";
  if (device.unsupported?.[0].test(root)) return device.unsupported[1];
  return null;
}

// development/cloud-sync/src/model.ts
var ID = "catvinci.cloud-sync";
var FORMAT = "textus-cloud-sync/1";
var CHUNK_SIZE = 2 * 1024 * 1024;
var MAX_FILE_SIZE = 128 * 1024 * 1024;
var TRANSFER_BYTES = 32 * 1024 * 1024;
var MAX_MANIFEST_SIZE = 8 * 1024 * 1024;
var MAX_FILES = 2e4;
var HEAD = "v1/head.json";
var LOCK = "v1/lock.json";
var HISTORY = "v1/history.json";
var MAX_HISTORY_SIZE = 8 * 1024 * 1024;
var TRASH_DAYS = 30;
var MAX_TRASH = 2e3;
var PLAIN_DIR = ".textus-sync";
var PLAIN_FORMAT = "textus-cloud-sync/plain-1";
var PLAIN_STATE = `${PLAIN_DIR}/state.json`;
var PLAIN_LOCK = `${PLAIN_DIR}/lock.json`;
var LAYOUTS = ["chunks", "plain"];
var KEEP_DAYS = [30, 90, 365, 0];
var SyncError = class extends Error {
  constructor(code, args = []) {
    super(code);
    this.code = code;
    this.args = args;
    this.name = "SyncError";
  }
};
var encode = (value) => new TextEncoder().encode(JSON.stringify(value));
var snapshotKey = (revision) => `v1/snapshots/${revision}.json`;
var blockKey = (hash3) => `v1/blocks/${hash3.slice(0, 2)}/${hash3}`;
function checkAbort(signal) {
  if (signal?.aborted) throw new SyncError("cancelled");
}
var PARALLEL = [1, 2, 4, 8, 16, 32];
var MAX_FILE_MIB = [8, 16, 32, 64, 128];

// development/cloud-sync/src/config.ts
var S3_SIGN_IN = ["accountS3", "secretS3"];
var S3_PACE = { concurrent: 32, gap: 0, busyWait: 500, busyTries: 4 };
var providers = {
  s3: {
    transport: "s3",
    endpoint: "https://s3.{region}.amazonaws.com",
    create: "conditional",
    fields: ["endpoint", "bucket", "region", "token", "pathStyle"],
    region: "us-east-1",
    signIn: S3_SIGN_IN,
    saveGap: 0,
    parallel: 8,
    plainHttp: true,
    layout: "chunks",
    safeWrite: false,
    pace: S3_PACE
  },
  kodo: {
    transport: "s3",
    endpoint: "https://s3.{region}.qiniucs.com",
    create: "upload",
    fields: ["bucket", "region"],
    regions: {
      "cn-east-1": "up-z0.qiniup.com",
      "cn-east-2": "up-cn-east-2.qiniup.com",
      "cn-north-1": "up-z1.qiniup.com",
      "cn-south-1": "up-z2.qiniup.com",
      "us-north-1": "up-na0.qiniup.com",
      "ap-southeast-1": "up-as0.qiniup.com",
      "ap-southeast-2": "up-ap-southeast-2.qiniup.com",
      "ap-southeast-3": "up-ap-southeast-3.qiniup.com"
    },
    signIn: S3_SIGN_IN,
    saveGap: 0,
    parallel: 8,
    plainHttp: false,
    layout: "chunks",
    safeWrite: false,
    pace: S3_PACE
  },
  webdav: {
    transport: "dav",
    endpoint: "",
    create: "move",
    fields: ["endpoint"],
    signIn: ["accountDav", "secretDav"],
    saveGap: 0,
    parallel: 4,
    plainHttp: true,
    layout: "plain",
    safeWrite: true,
    pace: { concurrent: 8, gap: 0, busyWait: 500, busyTries: 4 }
  },
  nutstore: {
    transport: "dav",
    endpoint: "https://dav.jianguoyun.com/dav",
    create: "move",
    fields: [],
    signIn: ["accountNutstore", "secretNutstore"],
    help: "nutstoreHelp",
    saveGap: 3,
    parallel: 2,
    plainHttp: false,
    layout: "plain",
    safeWrite: false,
    pace: { concurrent: 1, gap: 200, busyWait: 3e4, busyTries: 2 },
    quota: { limit: 550, stopAt: 480, resumeBelow: 150 }
  }
};
var defaults = {
  provider: "s3",
  layout: "chunks",
  endpoint: "",
  region: providers.s3.region,
  bucket: "",
  prefix: "textus/my-workspace",
  pathStyle: true,
  automatic: false,
  interval: 5,
  saveGap: 0,
  exclude: "",
  gitignore: false,
  obsidian: false,
  encrypt: false,
  keepDays: 90,
  parallel: 8,
  maxFileMiB: 128
};
var unencrypted = (endpoint) => /^http:\/\//i.test(endpoint.trim());
var PLAIN_HTTP_FROM = [1, 4, 9];
function plainHttpSupported(appVersion) {
  const core = /^v?(\d+)\.(\d+)\.(\d+)(?![\d.])/.exec(
    String(appVersion ?? "").trim()
  );
  if (!core) return false;
  const parts = core.slice(1).map(Number);
  for (let i = 0; i < 3; i++)
    if (parts[i] !== PLAIN_HTTP_FROM[i]) return parts[i] > PLAIN_HTTP_FROM[i];
  return true;
}
function checkPlainHttp(endpoint, appVersion) {
  if (unencrypted(endpoint) && !plainHttpSupported(appVersion))
    throw new SyncError("plainHttpNeedsNewerTextus");
}
function relativePath(value) {
  return value.length > 0 && value.length <= 1024 && !/[\\\x00-\x1f\x7f:*?"<>|]/.test(value) && value.split("/").every(
    (part) => part !== "" && part !== "." && part !== ".." && !/[. ]$/.test(part) && !/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(part)
  );
}
function normalizeConfig(input, device = deviceOf()) {
  const c = { ...defaults, ...input };
  if (!Object.hasOwn(providers, c.provider))
    throw new SyncError("invalidConfig");
  c.prefix = String(c.prefix).trim().replace(/^\/+|\/+$/g, "");
  if (!relativePath(c.prefix)) throw new SyncError("invalidPrefix");
  const spec = providers[c.provider];
  const shows = (field2) => spec.fields.includes(field2);
  c.region = shows("region") ? String(c.region).trim() || (spec.region ?? "") : "";
  if (spec.regions && !Object.hasOwn(spec.regions, c.region))
    throw new SyncError("regionRequired");
  if (shows("region") && !/^[a-z0-9-]+$/.test(c.region))
    throw new SyncError("invalidConfig");
  c.bucket = shows("bucket") ? String(c.bucket).trim() : "";
  if (shows("bucket") && (!/^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/.test(c.bucket) || c.bucket.includes("..")))
    throw new SyncError("invalidBucket");
  c.endpoint = (shows("endpoint") && String(c.endpoint).trim() || spec.endpoint.replace("{region}", c.region)).replace(/\/+$/, "");
  c.pathStyle = shows("pathStyle") ? c.pathStyle !== false : spec.transport === "s3";
  let url;
  try {
    url = new URL(c.endpoint);
  } catch {
    throw new SyncError("invalidEndpoint");
  }
  const scheme = url.protocol === "https:" || spec.plainHttp && url.protocol === "http:";
  if (!scheme || url.username || url.password || url.search || url.hash)
    throw new SyncError("invalidEndpoint");
  if (url.pathname.split("/").some((p) => {
    try {
      return /[\\\x00-\x1f]/.test(decodeURIComponent(p));
    } catch {
      return true;
    }
  }))
    throw new SyncError("invalidEndpoint");
  c.endpoint = url.toString().replace(/\/+$/, "");
  c.automatic = c.automatic === true;
  c.exclude = String(c.exclude ?? "").slice(0, 2e4);
  c.gitignore = c.gitignore === true;
  c.obsidian = c.obsidian === true;
  c.layout = LAYOUTS.includes(c.layout) ? c.layout : "chunks";
  c.encrypt = c.encrypt === true && c.layout === "chunks";
  c.keepDays = Number(c.keepDays);
  if (!KEEP_DAYS.includes(c.keepDays)) c.keepDays = defaults.keepDays;
  c.keepPending = c.keepPending === true;
  c.interval = Number(c.interval);
  if (!Number.isInteger(c.interval) || c.interval < 1 || c.interval > 1440)
    throw new SyncError("invalidInterval");
  c.saveGap = Number(input.saveGap ?? spec.saveGap);
  if (!Number.isInteger(c.saveGap) || c.saveGap < 0 || c.saveGap > 60)
    throw new SyncError("invalidSaveGap");
  const parallel = Math.min(spec.parallel, device.parallel);
  c.parallel = Number(input.parallel ?? parallel);
  if (!PARALLEL.includes(c.parallel))
    c.parallel = parallel;
  c.maxFileMiB = Number(input.maxFileMiB ?? device.maxFileMiB);
  if (!MAX_FILE_MIB.includes(c.maxFileMiB))
    c.maxFileMiB = device.maxFileMiB;
  return c;
}
function withConnection(saved, connection) {
  if (!saved) return connection;
  if (saved.provider === connection.provider)
    return { ...saved, ...connection };
  const { saveGap: _gap, parallel: _parallel, ...options } = saved;
  return { ...options, ...connection };
}
function identity(c) {
  return JSON.stringify([
    providers[c.provider].transport,
    c.endpoint,
    c.bucket,
    c.region,
    c.pathStyle,
    c.prefix,
    ...c.layout === "plain" ? ["plain"] : []
  ]);
}
var documents = /\.(md|markdown|mdown|mkd|txt|csv|base|canvas)$/i;
var attachments = /\.(png|jpe?g|gif|webp|svg|avif|bmp|ico|heic|pdf|docx?|xlsx?|pptx?|odt|ods|odp|mp3|wav|m4a|ogg|mp4|mov|webm)$/i;
var ignored = /* @__PURE__ */ new Set(["node_modules", "dist", "build", "target", "vendor"]);
var isText = (path) => documents.test(path) || /\.svg$/i.test(path) || isObsidianSetting(path);
var OBSIDIAN_SETTINGS = [
  "app.json",
  "appearance.json",
  "hotkeys.json",
  "bookmarks.json",
  "graph.json",
  "core-plugins.json",
  "types.json"
];
var isObsidianSetting = (path) => path.startsWith(".obsidian/") && OBSIDIAN_SETTINGS.includes(path.slice(".obsidian/".length));
function inScope(path) {
  if (!relativePath(path)) return false;
  if (isObsidianSetting(path)) return true;
  const parts = path.split("/");
  if (parts[0] === ".textus") {
    return /^\.textus\/(agent|style|style\.previous)\.md$/.test(path) || /^\.textus\/(library|memory|skills)\/.+\.md$/i.test(path) && parts.slice(1).every((p) => !p.startsWith("."));
  }
  return parts.every((p) => !p.startsWith(".") && !ignored.has(p.toLowerCase())) && (documents.test(path) || attachments.test(path));
}
function descend(path) {
  return relativePath(path) && path.split("/").every((p) => !p.startsWith(".") && !ignored.has(p.toLowerCase()));
}

// development/cloud-sync/src/messages.ts
async function receive(host, message) {
  if (!message || typeof message !== "object") return;
  const m = message;
  const { api, settings, state } = host;
  try {
    if (m.type === "ready") {
      host.broadcast();
      return;
    }
    if (m.type === "openSettings") {
      await api.layout.openSettings();
      return;
    }
    if (m.type === "openConflict") {
      const path = state.result?.conflicts.find((p) => p === m.path);
      if (path && state.root)
        await api.layout.open(`${state.root.replace(/[/\\]$/, "")}/${path}`);
      return;
    }
    if (m.type === "requestLog") {
      await host.setRequestLog(m.on === true);
      return;
    }
    if (m.type === "copyRequestLog") {
      for (const view of host.views)
        host.send(view, {
          type: "requestLogText",
          text: host.requestLogText()
        });
      return;
    }
    if (m.type === "cancel") {
      host.cancel();
      host.message("cancelling");
      return;
    }
    if (m.type === "options" && m.options && state.root) {
      await settings.saveOptions(state.root, m.options);
      await host.refresh();
      host.message("optionsSaved");
      return;
    }
    if (state.busy) throw new SyncError("busy");
    if (m.type === "disconnect" && state.root) {
      if (!await api.ui.confirm(host.t("confirmDisconnect"), {
        danger: true,
        okLabel: host.t("disconnect")
      }))
        return;
      await settings.forget(state.root);
      await host.refresh();
      host.message("disconnected");
      return;
    }
    if (m.type === "test" && m.config && m.credentials) {
      await host.operation("test", void 0, {
        config: m.config,
        credentials: m.credentials
      });
      return;
    }
    if (m.type === "save" && m.config && m.credentials) {
      const root = await api.files.root();
      if (!root || root !== state.root) throw new SyncError("rootChanged");
      state.busy = true;
      host.broadcast();
      try {
        await settings.save(
          root,
          withConnection(host.saved(), m.config),
          m.credentials
        );
        await host.refresh();
        for (const view of host.views) host.send(view, { type: "saved" });
        host.message("saved");
      } finally {
        host.state.busy = false;
        host.broadcast();
      }
    } else if (m.type === "sync") await host.sync();
    else if (m.type === "test" || m.type === "unlock")
      await host.operation(m.type);
  } catch (error) {
    host.fail(error);
  }
}

// development/cloud-sync/src/status.ts
var units = [
  ["day", 864e5],
  ["hour", 36e5],
  ["minute", 6e4]
];
function statusText(s, now, t, language) {
  if (!s.configured) return null;
  if (s.busy) return t("statusSyncing");
  if (s.error) return t("statusError");
  if (s.result?.conflicts.length) return t("statusConflict");
  if (!s.lastRun) return t("statusNever");
  const age = now - Date.parse(s.lastRun);
  const unit = units.find(([, ms]) => age >= ms);
  if (!unit) return t("statusJustNow");
  const when = new Intl.RelativeTimeFormat(language, { style: "short" }).format(
    -Math.floor(age / unit[1]),
    unit[0]
  );
  return t("statusSynced", when);
}
function fewPerSecond(report, now = Date.now) {
  let shown = "", at = -Infinity;
  return (phase, current, total) => {
    if (phase === shown && current < total && now() - at < 200) return;
    shown = phase;
    at = now();
    report(phase, current, total);
  };
}
function doneText(result, t) {
  const parts = [
    ["doneUploaded", result.uploaded],
    ["doneDownloaded", result.downloaded],
    ["doneRemoved", result.removed],
    ["doneMoved", result.moved],
    ["doneConflicts", result.conflicts.length],
    ["doneDeferred", result.deferred.length],
    ["doneNotTrashed", result.notTrashed.length],
    ["doneTooLarge", result.tooLarge?.length ?? 0]
  ].filter(([, n]) => n > 0).map(([key, n]) => t(key, n));
  return parts.length ? parts.join(t("listSeparator")) : null;
}

// development/cloud-sync/src/status-bar.ts
var StatusBar = class {
  constructor(api, t, state) {
    this.api = api;
    this.t = t;
    this.state = state;
    __publicField(this, "item");
    __publicField(this, "shown", null);
    __publicField(this, "clock");
    this.clock = setInterval(() => this.show(), 3e4);
  }
  show() {
    const state = this.state();
    const text = state ? statusText(state, Date.now(), this.t, this.api.env.language) : null;
    if (!text) {
      this.item?.dispose();
      this.item = void 0;
    } else if (!this.item)
      this.item = this.api.ui.statusItem("status", {
        text,
        tooltip: state.message,
        command: `${ID}.open`
      });
    else if (text !== this.shown)
      this.item.update({ text, tooltip: state.message });
    this.shown = text;
  }
  stop() {
    clearInterval(this.clock);
    this.show();
  }
};

// development/cloud-sync/src/guard.ts
var FEW = 10;
var SHARE = 0.3;
function checkScanned(files, base, local) {
  if (Object.keys(files).length) return;
  const synced = Object.keys(base.files).filter((p) => local.wants(p)).length;
  if (synced > FEW) throw new SyncError("folderEmpty", [synced]);
}
function checkDeletions(actions, local, remote, base, allowed = 0) {
  const kept = new Set(Object.values(local).map((e) => e.hash));
  const gone = actions.filter(
    (a) => a.kind === "deleteRemote" && !kept.has(remote[a.path].hash)
  ).length;
  if (gone > FEW && gone > Object.keys(base).length * SHARE && gone > allowed)
    throw new SyncError("manyDeletions", [gone]);
}
var DeletionQuestion = class {
  constructor() {
    __publicField(this, "declined");
    __publicField(this, "asking", false);
  }
  async ask(count, byHand, confirm) {
    if (this.asking || !byHand && this.declined === count) return null;
    this.asking = true;
    try {
      const yes = await confirm(count);
      this.declined = yes ? void 0 : count;
      return yes;
    } finally {
      this.asking = false;
    }
  }
};

// development/cloud-sync/src/scope.ts
var PIECE = /(^\*\*\/|\/\*\*\/|\/\*\*$|\*+|\?|\[!?\]?[^\]]*\]|\\.)/u;
var char = (c) => ({ k: "char", c, low: c.toLowerCase() });
function stepsOf(part) {
  if (part === "**/") return [{ k: "dirs" }];
  if (part === "/**/") return [char("/"), { k: "dirs" }];
  if (part === "/**") return [char("/"), { k: "all" }];
  if (/^\*+$/.test(part)) return [{ k: "run" }];
  if (part === "?") return [{ k: "one" }];
  if (part.startsWith("\\")) return [char([...part.slice(1)][0])];
  if (part.length > 2 && part.startsWith("[") && part.endsWith("]")) {
    const inner = part.slice(1, -1);
    const not = inner.startsWith("!");
    const body = (not ? inner.slice(1) : inner).replace(/\\/g, "\\\\").replace(/^\]/, "\\]");
    return [
      { k: "class", test: new RegExp(`^[${not ? "^" : ""}${body}]$`, "iu") }
    ];
  }
  return [...part].map(char);
}
function matches(steps, path) {
  const s = [...path];
  const low = s.map((c) => c.toLowerCase());
  const n = s.length;
  let next = new Uint8Array(n + 1);
  next[n] = 1;
  for (let j = steps.length - 1; j >= 0; j--) {
    const step = steps[j];
    const row2 = new Uint8Array(n + 1);
    let after = 0;
    for (let i = n; i >= 0; i--) {
      const ch = s[i];
      const one = i < n && ch !== "/";
      switch (step.k) {
        case "char":
          row2[i] = i < n && low[i] === step.low ? next[i + 1] : 0;
          break;
        case "one":
          row2[i] = one ? next[i + 1] : 0;
          break;
        case "class":
          row2[i] = one && step.test.test(ch) ? next[i + 1] : 0;
          break;
        case "run":
          row2[i] = next[i] || (one ? row2[i + 1] : 0);
          break;
        case "all":
          row2[i] = next[i] || (i < n ? row2[i + 1] : 0);
          break;
        case "dirs":
          after = i < n && (ch === "/" && next[i + 1] || after) ? 1 : 0;
          row2[i] = next[i] || after;
          break;
      }
    }
    next = row2;
  }
  return next[0] === 1;
}
function patternTest(pattern) {
  const anchored = pattern.replace(/\/$/, "").includes("/");
  const steps = pattern.replace(/(^|\/)(?:\*\*\/){2,}/g, "$1**/").replace(/(?:\/\*\*)+(?=\/|$)/g, "/**").replace(/^\//, "").replace(/\/$/, "").split(PIECE).filter(Boolean).flatMap(stepsOf);
  const all = anchored ? steps : [{ k: "dirs" }, ...steps];
  const open = all.filter(
    (st) => st.k === "run" || st.k === "all" || st.k === "dirs"
  );
  if (open.length > 2) return { test: (path) => matches(all, path) };
  const re = new RegExp(`^${all.map(stepSource).join("")}$`, "isu");
  return { test: (path) => re.test(path) };
}
function stepSource(step) {
  switch (step.k) {
    case "char":
      return step.c.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
    case "one":
      return "[^/]";
    case "run":
      return "[^/]*";
    case "all":
      return ".*";
    case "dirs":
      return "(?:.*/)?";
    case "class":
      return `(?=[^/])${step.test.source.slice(1, -1)}`;
  }
}
var RULES_CAP = 4e4;
var RULE_COUNT_CAP = 1e3;
var LINE_CAP = 256;
function readRules(text) {
  return text.slice(0, RULES_CAP).split(/\r?\n/).flatMap((raw) => {
    const line = raw.replace(/(?<!\\)\s+$/, "").replace(/\\ $/, " ");
    if (!line || line.startsWith("#")) return [];
    const negate = line.startsWith("!");
    const pattern = negate ? line.slice(1) : line;
    if (!pattern || pattern === "/" || pattern.length > LINE_CAP) return [];
    try {
      const test = patternTest(pattern);
      return [{ test, negate, dirOnly: pattern.endsWith("/") }];
    } catch {
      return [];
    }
  }).slice(0, RULE_COUNT_CAP);
}
function ruledOut(rules, path, dir) {
  const parts = path.split("/");
  for (let i = 1; i <= parts.length; i++) {
    const at = parts.slice(0, i).join("/");
    const isDir = i < parts.length || dir;
    let out = false;
    for (const rule of rules)
      if ((!rule.dirOnly || isDir) && rule.test.test(at)) out = !rule.negate;
    if (out) return true;
  }
  return false;
}
function scopeOf(config, gitignore = "") {
  const rules = [
    ...config.gitignore ? readRules(gitignore) : [],
    ...readRules(config.exclude)
  ];
  return {
    wants: (path) => inScope(path) && (config.obsidian || !isObsidianSetting(path)) && !ruledOut(rules, path, false),
    enters: (dir) => descend(dir) && !ruledOut(rules, dir, true),
    obsidian: config.obsidian
  };
}
async function readGitignore(files, root) {
  const path = `${root.replace(/[/\\]$/, "")}/.gitignore`;
  try {
    return new TextDecoder().decode(await files.read(path));
  } catch (err) {
    if (await files.stat(path).catch(() => true)) throw err;
    return "";
  }
}

// development/cloud-sync/src/content.ts
async function hash(bytes) {
  const sum = await crypto.subtle.digest("SHA-256", bytes.slice().buffer);
  return Array.from(
    new Uint8Array(sum),
    (b) => b.toString(16).padStart(2, "0")
  ).join("");
}
async function describe(bytes) {
  if (bytes.length > MAX_FILE_SIZE) throw new SyncError("tooLarge");
  const blocks2 = [];
  for (let i = 0; i < bytes.length; i += CHUNK_SIZE) {
    const chunk = bytes.subarray(i, i + CHUNK_SIZE);
    blocks2.push({ hash: await hash(chunk), size: chunk.length });
  }
  return { hash: await hash(bytes), size: bytes.length, blocks: blocks2 };
}
function checkEntry(e) {
  if (!e || !/^[a-f0-9]{64}$/.test(e.hash) || !Number.isSafeInteger(e.size) || e.size < 0 || e.size > MAX_FILE_SIZE || !Array.isArray(e.blocks) || e.blocks.length > Math.ceil(MAX_FILE_SIZE / CHUNK_SIZE))
    throw new Error();
  let total = 0;
  for (const b of e.blocks) {
    if (!b || !/^[a-f0-9]{64}$/.test(b.hash) || !Number.isSafeInteger(b.size) || b.size <= 0 || b.size > CHUNK_SIZE)
      throw new Error();
    total += b.size;
  }
  if (total !== e.size) throw new Error();
}
function parseManifest(raw) {
  try {
    if (raw.length > MAX_MANIFEST_SIZE) throw new Error();
    const value = JSON.parse(
      new TextDecoder("utf-8", { fatal: true }).decode(raw)
    );
    if (value.format !== FORMAT || typeof value.revision !== "string" || typeof value.updatedAt !== "string" || !value.files || Array.isArray(value.files) || value.trash !== void 0 && !Array.isArray(value.trash))
      throw new Error();
    const keys = Object.keys(value.files);
    if (keys.length > MAX_FILES) throw new Error();
    const folded = /* @__PURE__ */ new Set();
    for (const path of keys) {
      const canonical = path.normalize("NFC").toLowerCase();
      if (!inScope(path) || folded.has(canonical)) throw new Error();
      folded.add(canonical);
      checkEntry(value.files[path]);
    }
    for (const t of value.trash ?? []) {
      if (!t || typeof t.path !== "string" || !inScope(t.path) || !Number.isFinite(Date.parse(t.deletedAt)))
        throw new Error();
      checkEntry(t.entry);
    }
    return value;
  } catch {
    throw new SyncError("invalidManifest");
  }
}
function parseBase(raw) {
  if (raw == null) return { format: FORMAT, files: /* @__PURE__ */ Object.create(null) };
  const b = raw;
  if (b.format !== FORMAT || !b.files || Array.isArray(b.files) || b.revision !== void 0 && typeof b.revision !== "string" || [b.files, b.parked ?? {}].some(
    (map) => Array.isArray(map) || Object.entries(map).some(
      ([p, h]) => !inScope(p) || !/^[a-f0-9]{64}$/.test(h)
    )
  ))
    throw new SyncError("invalidBase");
  return b;
}

// development/cloud-sync/src/planner.ts
function plan(local, remote, base) {
  return [
    .../* @__PURE__ */ new Set([
      ...Object.keys(local),
      ...Object.keys(remote),
      ...Object.keys(base)
    ])
  ].sort().map((path) => ({
    path,
    kind: decide(path, local[path]?.hash, remote[path]?.hash, base[path])
  }));
}
function decide(path, l, r, b) {
  return l === r ? l ? "equal" : "forget" : !l ? r === b ? "deleteRemote" : "download" : !r ? l === b ? "deleteLocal" : "upload" : l === b ? "download" : r === b ? "upload" : (
    // Obsidian's settings have no copy to keep: the synced
    // one wins.
    isObsidianSetting(path) ? "download" : "conflict"
  );
}
function moves(actions, local, remote, base) {
  const gone = /* @__PURE__ */ new Map();
  for (const a of actions)
    if (a.kind === "deleteLocal" && !gone.has(local[a.path].hash))
      gone.set(local[a.path].hash, a.path);
  const pairs = /* @__PURE__ */ new Map();
  for (const a of actions) {
    const from = gone.get(remote[a.path]?.hash);
    if (a.kind === "download" && from && !local[a.path] && !base[a.path]) {
      pairs.set(a.path, from);
      gone.delete(remote[a.path].hash);
    }
  }
  return pairs;
}
function conflictPath(path, hash3) {
  const safe = path.replace(/^\.textus\//, "Textus project/");
  const dot = safe.lastIndexOf(".");
  const end = dot > safe.lastIndexOf("/") + 1 ? dot : safe.length;
  return `Sync conflicts/${safe.slice(0, end)} (${hash3.slice(0, 8)})${safe.slice(end)}`;
}
function beside(path, tag) {
  const dot = path.lastIndexOf(".");
  const cut = dot > path.lastIndexOf("/") + 1 ? dot : path.length;
  return `${path.slice(0, cut)} (${tag.slice(0, 8)})${path.slice(cut)}`;
}

// development/cloud-sync/src/reservations.ts
var Reservations = class {
  constructor(storage, root) {
    this.storage = storage;
    __publicField(this, "key");
    __publicField(this, "loaded");
    this.key = hash(new TextEncoder().encode(root)).then((h) => `pending:${h}`);
  }
  all() {
    return this.loaded ?? (this.loaded = this.key.then(async (key) => {
      const raw = await this.storage.get(key);
      const entries = /* @__PURE__ */ Object.create(null);
      if (raw && typeof raw === "object" && !Array.isArray(raw)) {
        for (const [path, marker] of Object.entries(raw)) {
          if (typeof marker === "string" && /^Textus pending download [0-9a-f-]{36}\n$/.test(marker))
            entries[path] = marker;
        }
      }
      return entries;
    }));
  }
  async get(path) {
    return (await this.all())[path];
  }
  async reserve(path) {
    const entries = await this.all();
    const marker = entries[path] ?? `Textus pending download ${crypto.randomUUID()}
`;
    entries[path] = marker;
    await this.storage.set(await this.key, entries);
    return marker;
  }
  async clear(path) {
    const entries = await this.all();
    if (!(path in entries)) return;
    delete entries[path];
    await this.storage.set(await this.key, entries);
  }
  matches(bytes, marker) {
    return bytes.length === marker.length && new TextDecoder().decode(bytes) === marker;
  }
};

// development/cloud-sync/src/scan-cache.ts
var scanKey = async (root) => `scan:${await hash(new TextEncoder().encode(root))}`;
var ScanCache = class {
  constructor(storage, root) {
    this.storage = storage;
    this.root = root;
  }
  async load() {
    const seen = /* @__PURE__ */ new Map();
    try {
      const raw = await this.storage.get(await scanKey(this.root));
      if (raw?.format !== 1 || !raw.files || typeof raw.files !== "object")
        return seen;
      for (const [path, row2] of Object.entries(raw.files)) {
        if (!Array.isArray(row2)) continue;
        const [size, modifiedMs, at, sum, listed] = row2;
        const blocks2 = listed ?? (size ? [{ hash: sum, size }] : []);
        const entry2 = {
          hash: sum,
          size: Array.isArray(blocks2) ? blocks2.reduce((total, b) => total + b?.size, 0) : NaN,
          blocks: blocks2
        };
        try {
          checkEntry(entry2);
        } catch {
          continue;
        }
        if ([size, modifiedMs, at].every(Number.isFinite))
          seen.set(path, { size, modifiedMs, at, entry: entry2 });
      }
    } catch {
    }
    return seen;
  }
  async save(seen) {
    const files = /* @__PURE__ */ Object.create(null);
    for (const [path, { size, modifiedMs, at, entry: entry2 }] of seen) {
      const own = entry2.size === size && entry2.blocks.length === (size ? 1 : 0) && (!size || entry2.blocks[0].hash === entry2.hash);
      files[path] = own ? [size, modifiedMs, at, entry2.hash] : [size, modifiedMs, at, entry2.hash, entry2.blocks];
    }
    await this.storage.set(await scanKey(this.root), { format: 1, files });
  }
};

// development/cloud-sync/src/local.ts
var described = /* @__PURE__ */ new Map();
var SETTLED_MS = 2e3;
var NO_TRASH = /\[noTrash\]$/;
var Workspace = class {
  constructor(api, root, storage, signal, scope = scopeOf({
    exclude: "",
    gitignore: false,
    obsidian: false
  }), limit = MAX_FILE_SIZE) {
    this.api = api;
    this.root = root;
    this.signal = signal;
    this.scope = scope;
    this.limit = limit;
    __publicField(this, "reservations");
    __publicField(this, "cache");
    /** Paths this run trashed or renamed, so their file events start no new sync. */
    __publicField(this, "touched", /* @__PURE__ */ new Set());
    /** Files over `limit` here or in the cloud: left as they are on both. */
    __publicField(this, "large", /* @__PURE__ */ new Set());
    __publicField(this, "ownTrash");
    const platform = api.env?.platform;
    const folder = folderKey(root, platform);
    this.reservations = new Reservations(storage, folder);
    this.cache = new ScanCache(storage, folder);
    this.ownTrash = deviceOf(platform).ownTrash;
  }
  inOwnTrash(path) {
    const trash = this.ownTrash;
    return !!trash && (path === trash || path.startsWith(`${trash}/`));
  }
  wants(path) {
    return this.scope.wants(path) && !this.large.has(path) && !this.inOwnTrash(path);
  }
  /** The folders scan walks into: the person's rules, and Textus's own
   *  project folders. */
  enters(dir) {
    return this.scope.enters(dir) || dir === ".textus" || /^\.textus\/(library|memory|skills)(\/|$)/.test(dir) || this.scope.obsidian && dir === ".obsidian";
  }
  limitRemote(remote) {
    for (const [path, entry2] of Object.entries(remote))
      if (entry2.size > this.limit && this.scope.wants(path))
        this.large.add(path);
  }
  async check() {
    checkAbort(this.signal);
    if (await this.api.files.root() !== this.root)
      throw new SyncError("rootChanged");
  }
  path(relative) {
    if (!inScope(relative)) throw new SyncError("invalidPath");
    return `${this.root.replace(/[/\\]$/, "")}/${relative}`;
  }
  async open(path) {
    const canonical = (p) => p.replace(/\\/g, "/").normalize("NFC");
    return (await this.api.layout.tabs()).some(
      (tab) => tab.path && canonical(tab.path) === canonical(path)
    );
  }
  async readRaw(relative) {
    await this.check();
    const path = this.path(relative);
    const stat = await this.api.files.stat(path);
    if (!stat) return null;
    if (stat.isDir) throw new SyncError("pathIsDirectory", [relative]);
    if (stat.size > MAX_FILE_SIZE) throw new SyncError("tooLarge", [relative]);
    const bytes = await this.api.files.read(path);
    if (bytes.length > MAX_FILE_SIZE)
      throw new SyncError("tooLarge", [relative]);
    return bytes;
  }
  async read(relative) {
    const bytes = await this.readRaw(relative);
    const marker = await this.reservations.get(relative);
    if (bytes && marker) {
      if (this.reservations.matches(bytes, marker)) return null;
      await this.reservations.clear(relative);
    }
    return bytes;
  }
  async createBinary(relative, bytes) {
    const path = this.path(relative);
    const marker = await this.reservations.reserve(relative);
    const existing = await this.readRaw(relative);
    if (!existing) {
      try {
        await this.api.files.create(path, marker);
      } catch {
        const current = await this.readRaw(relative);
        if (!current) throw new SyncError("localWriteError", [relative]);
        if (!this.reservations.matches(current, marker)) {
          await this.reservations.clear(relative);
          return false;
        }
      }
    }
    const reserved = await this.readRaw(relative);
    if (!reserved || !this.reservations.matches(reserved, marker)) {
      await this.reservations.clear(relative);
      return false;
    }
    await this.check();
    if (await this.open(path)) return "deferred";
    try {
      await this.api.files.write(path, bytes);
    } catch {
      throw new SyncError("localWriteError", [relative]);
    }
    return true;
  }
  async scan() {
    const files = /* @__PURE__ */ Object.create(null);
    let visits = 0;
    const known = described.get(this.root) ?? await this.cache.load();
    const seen = /* @__PURE__ */ new Map();
    let read2 = false;
    const add = async (rel, stat) => {
      if (stat && stat.size > this.limit) {
        this.large.add(rel);
        return;
      }
      const was = known.get(rel);
      const at = stat?.modifiedMs;
      if (was && stat && at != null && was.size === stat.size && was.modifiedMs === at && at < was.at - SETTLED_MS && !await this.reservations.get(rel)) {
        files[rel] = was.entry;
        seen.set(rel, was);
        return;
      }
      const bytes = await this.read(rel);
      read2 = true;
      if (!bytes) return;
      files[rel] = await describe(bytes);
      if (stat && at != null)
        seen.set(rel, {
          size: stat.size,
          modifiedMs: at,
          at: Date.now(),
          entry: files[rel]
        });
    };
    const walk = async (relative = "") => {
      await this.check();
      if (++visits > MAX_FILES || relative.split("/").length > 48)
        throw new SyncError("tooManyFiles");
      const dir = relative ? `${this.root}/${relative}` : this.root;
      for (const entry2 of await this.api.files.list(dir)) {
        const rel = relative ? `${relative}/${entry2.name}` : entry2.name;
        if (entry2.isDir) {
          if (this.scope.enters(rel) || /^\.textus\/(library|memory|skills)(\/|$)/.test(rel))
            await walk(rel);
        } else if (this.wants(rel)) {
          if (++visits > MAX_FILES) throw new SyncError("tooManyFiles");
          await add(rel, entry2);
        }
      }
    };
    await walk();
    for (const name of ["agent.md", "style.md", "style.previous.md"]) {
      const rel = `.textus/${name}`;
      const stat = await this.api.files.stat(this.path(rel));
      if (stat) await add(rel, stat);
    }
    if (this.scope.obsidian)
      for (const name of OBSIDIAN_SETTINGS) {
        const rel = `.obsidian/${name}`;
        if (!this.scope.wants(rel)) continue;
        const stat = await this.api.files.stat(this.path(rel));
        if (stat && !stat.isDir) await add(rel, stat);
      }
    for (const name of ["library", "memory", "skills"]) {
      if ((await this.api.files.stat(`${this.root}/.textus/${name}`))?.isDir)
        await walk(`.textus/${name}`);
    }
    described.set(this.root, seen);
    if (read2 || seen.size !== known.size) await this.cache.save(seen);
    return files;
  }
  async holds(relative, expected) {
    const current = await this.read(relative);
    return !!current && await hash(current) === expected;
  }
  async remove(relative, expected) {
    await this.check();
    const path = this.path(relative);
    if (await this.open(path)) return "deferred";
    if (!await this.holds(relative, expected)) return false;
    await this.check();
    this.touched.add(path);
    try {
      await this.api.files.trash(path);
    } catch (error) {
      if (!(NO_TRASH.test(String(error)) && await this.keepAside(relative))) {
        this.touched.delete(path);
        return "refused";
      }
    }
    return true;
  }
  /** Into the device's own trash folder, beside a file already there. */
  async keepAside(relative) {
    if (!this.ownTrash) return false;
    const base = `${this.ownTrash}/${relative}`;
    for (const target of [base, beside(base, crypto.randomUUID())]) {
      const path = `${this.root.replace(/[/\\]$/, "")}/${target}`;
      if (await this.api.files.stat(path)) continue;
      try {
        await this.api.files.rename(this.path(relative), path);
        return true;
      } catch {
      }
    }
    return false;
  }
  async move(from, to, expected) {
    await this.check();
    const source = this.path(from), target = this.path(to);
    if (await this.open(source) || await this.api.files.stat(target) || !await this.holds(from, expected))
      return false;
    await this.check();
    this.touched.add(source);
    try {
      await this.api.files.rename(source, target);
    } catch {
      return false;
    }
    return true;
  }
  async apply(relative, bytes, expected) {
    await this.check();
    const path = this.path(relative);
    if (await this.open(path)) return "deferred";
    const previous = await this.read(relative);
    if ((previous ? await hash(previous) : null) !== expected) return false;
    await this.check();
    if (!previous) {
      if (!isText(relative)) {
        const created = await this.createBinary(relative, bytes);
        if (created !== true) return created;
      } else {
        try {
          const text = new TextDecoder("utf-8", {
            fatal: true,
            ignoreBOM: true
          }).decode(bytes);
          await this.api.files.create(path, text);
        } catch {
          if (await this.api.files.stat(path)) return false;
          throw new SyncError("localWriteError", [relative]);
        }
      }
    } else {
      if (!isText(relative)) return false;
      const decoder = new TextDecoder("utf-8", {
        fatal: true,
        ignoreBOM: true
      });
      const before = decoder.decode(previous), after2 = decoder.decode(bytes);
      let changed = false;
      await this.api.files.process(path, (current) => {
        changed = current === before;
        return changed ? after2 : current;
      });
      if (!changed) return false;
    }
    const after = await this.readRaw(relative);
    if (!after || await hash(after) !== await hash(bytes))
      return "deferred";
    await this.reservations.clear(relative);
    return true;
  }
};

// development/cloud-sync/src/pacer.ts
var MAX_WAIT = 6e4;
var Pacer = class {
  constructor(run, busy, now = () => Date.now()) {
    this.run = run;
    this.busy = busy;
    this.now = now;
    __publicField(this, "timer");
    __publicField(this, "since", null);
    __publicField(this, "last", -Infinity);
    __publicField(this, "pace", null);
    __publicField(this, "paused", false);
  }
  configure(pace) {
    this.pace = pace;
    if (!pace) this.since = null;
    this.arm();
  }
  saved() {
    if (!this.pace) return;
    this.since ?? (this.since = this.now());
    this.arm();
  }
  /** Any sync, manual too, covers the saves made before it. */
  started() {
    this.since = null;
  }
  finished() {
    this.last = this.now();
    this.arm();
  }
  stop() {
    this.configure(null);
  }
  /** Held while Textus is in the background: saves made meanwhile wait
   *  for it to come back. */
  pause(paused) {
    this.paused = paused;
    this.arm();
  }
  arm() {
    clearTimeout(this.timer);
    if (!this.pace || this.paused) return;
    const { settle, gap, every } = this.pace;
    const now = this.now();
    const at = this.since === null ? now + every : Math.max(
      this.last + gap,
      Math.min(now + settle, this.since + MAX_WAIT)
    );
    this.wait(at - now);
  }
  wait(ms) {
    this.timer = setTimeout(() => {
      if (this.busy()) return this.wait(this.pace?.settle ?? 0);
      this.started();
      this.run();
    }, ms);
  }
};

// development/cloud-sync/src/lifecycle.ts
var RETURN_GAP = 2 * 6e4;
var Lifecycle = class {
  constructor(s, state, now = () => Date.now()) {
    this.s = s;
    this.now = now;
    __publicField(this, "last", -Infinity);
    __publicField(this, "due", false);
    /** A sync stopped as Textus left, automatic or not: it goes on. */
    __publicField(this, "cut", false);
    __publicField(this, "away");
    this.away = state === "background";
    if (this.away) s.pause(true);
  }
  opened() {
    this.run();
  }
  changed(state) {
    if (state === "background") {
      if (this.away) return;
      this.away = true;
      this.s.pause(true);
      if (this.s.busy()) {
        this.s.cancel();
        this.cut = true;
      }
    } else if (state === "active" && this.away) {
      this.away = false;
      this.s.pause(false);
      if (this.cut || this.now() - this.last >= RETURN_GAP) this.run();
    }
  }
  /** A sync ended; `ok` when it went through. */
  finished(ok) {
    if (ok) this.last = this.now();
    if (ok && this.away) this.cut = false;
    if (this.due) {
      this.due = false;
      this.run();
    }
  }
  run() {
    if (this.away || !(this.cut || this.s.automatic())) return;
    if (this.s.busy()) this.due = true;
    else {
      this.cut = false;
      this.s.sync();
    }
  }
};

// development/cloud-sync/src/encryption.ts
var ENCRYPTION_FORMAT = "textus-cloud-sync-e2ee/1";
var KDF_ITERATIONS = 6e5;
var MAGIC = new Uint8Array([84, 67, 83, 50]);
var CHECK = new TextEncoder().encode("Textus encrypted workspace key check");
var encoder = new TextEncoder();
var hex = (bytes) => Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
var unhex = (value) => Uint8Array.from(value.match(/../g) ?? [], (part) => parseInt(part, 16));
var header = (m) => ({
  format: m.format,
  repositoryId: m.repositoryId,
  kdf: m.kdf,
  iterations: m.iterations,
  salt: m.salt
});
function validatePassword(password) {
  if (password.length < 12 || password.length > 1024 || !password.trim())
    throw new SyncError("syncPasswordRequired");
}
function parseEncryptionMetadata(raw) {
  try {
    if (raw.length > 8192) throw new Error();
    const m = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(raw));
    if (m?.format === "textus-cloud-sync/1")
      throw new SyncError("legacyRemote");
    if (m?.format !== ENCRYPTION_FORMAT || typeof m.repositoryId !== "string" || !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(m.repositoryId) || m.kdf !== "PBKDF2-SHA256" || m.iterations !== KDF_ITERATIONS || typeof m.salt !== "string" || !/^[0-9a-f]{64}$/.test(m.salt) || typeof m.verifier !== "string" || !new RegExp(`^[0-9a-f]{${(CHECK.length + 32) * 2}}$`).test(m.verifier))
      throw new Error();
    return { ...header(m), verifier: m.verifier };
  } catch (error) {
    if (error instanceof SyncError) throw error;
    throw new SyncError("invalidEncryptionMetadata");
  }
}
var Cipher = class _Cipher {
  constructor(encryptionKey, nameKey, context) {
    this.encryptionKey = encryptionKey;
    this.nameKey = nameKey;
    this.context = context;
  }
  static async derive(password, metadata) {
    validatePassword(password);
    const passwordBytes = encoder.encode(password);
    const material = await crypto.subtle.importKey(
      "raw",
      passwordBytes,
      "PBKDF2",
      false,
      ["deriveBits"]
    );
    passwordBytes.fill(0);
    const master = await crypto.subtle.deriveBits(
      {
        name: "PBKDF2",
        hash: "SHA-256",
        salt: unhex(metadata.salt),
        iterations: KDF_ITERATIONS
      },
      material,
      256
    );
    const root = await crypto.subtle.importKey("raw", master, "HKDF", false, [
      "deriveKey"
    ]);
    new Uint8Array(master).fill(0);
    const derive = (purpose) => ({
      name: "HKDF",
      hash: "SHA-256",
      salt: encoder.encode(metadata.repositoryId),
      info: encoder.encode(`${ENCRYPTION_FORMAT}/${purpose}`)
    });
    const encryptionKey = await crypto.subtle.deriveKey(
      derive("content"),
      root,
      { name: "AES-GCM", length: 256 },
      false,
      ["encrypt", "decrypt"]
    );
    const nameKey = await crypto.subtle.deriveKey(
      derive("names"),
      root,
      { name: "HMAC", hash: "SHA-256", length: 256 },
      false,
      ["sign"]
    );
    return new _Cipher(encryptionKey, nameKey, JSON.stringify(header(metadata)));
  }
  async seal(key, plain) {
    if (plain.length > MAX_MANIFEST_SIZE) throw new SyncError("tooManyFiles");
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const body = new Uint8Array(
      await crypto.subtle.encrypt(
        {
          name: "AES-GCM",
          iv,
          tagLength: 128,
          additionalData: encoder.encode(`${this.context}
${key}`)
        },
        this.encryptionKey,
        plain.slice().buffer
      )
    );
    const result = new Uint8Array(16 + body.length);
    result.set(MAGIC);
    result.set(iv, 4);
    result.set(body, 16);
    return result;
  }
  async open(key, encrypted) {
    try {
      if (encrypted.length < 32 || encrypted.length > MAX_MANIFEST_SIZE + 32 || MAGIC.some((byte, i) => byte !== encrypted[i]))
        throw new Error();
      return new Uint8Array(
        await crypto.subtle.decrypt(
          {
            name: "AES-GCM",
            iv: encrypted.slice(4, 16),
            tagLength: 128,
            additionalData: encoder.encode(`${this.context}
${key}`)
          },
          this.encryptionKey,
          encrypted.slice(16).buffer
        )
      );
    } catch {
      throw new SyncError("encryptedDataInvalid");
    }
  }
  async name(key) {
    return hex(
      new Uint8Array(
        await crypto.subtle.sign("HMAC", this.nameKey, encoder.encode(key))
      )
    );
  }
};
async function newEncryption(password) {
  const h = {
    format: ENCRYPTION_FORMAT,
    repositoryId: crypto.randomUUID(),
    kdf: "PBKDF2-SHA256",
    iterations: KDF_ITERATIONS,
    salt: hex(crypto.getRandomValues(new Uint8Array(32)))
  };
  const cipher = await Cipher.derive(password, h);
  const metadata = {
    ...h,
    verifier: hex(await cipher.seal("key-check", CHECK))
  };
  return { cipher, metadata, fingerprint: await hash(encode(metadata)) };
}
async function unlockEncryption(raw, password, pin) {
  const metadata = parseEncryptionMetadata(raw);
  const fingerprint = await hash(encode(metadata));
  if (pin && pin !== fingerprint) throw new SyncError("encryptionChanged");
  const cipher = await Cipher.derive(password, metadata);
  try {
    const check = await cipher.open("key-check", unhex(metadata.verifier));
    if (check.length !== CHECK.length || CHECK.some((b, i) => b !== check[i]))
      throw new Error();
  } catch {
    throw new SyncError("invalidSyncPassword");
  }
  return { cipher, metadata, fingerprint };
}

// development/cloud-sync/src/settings.ts
var OPTIONS = [
  "automatic",
  "interval",
  "saveGap",
  "keepDays",
  "exclude",
  "gitignore",
  "obsidian",
  "parallel",
  "maxFileMiB"
];
var masked = (account) => account.length > 8 ? `${account.slice(0, 4)}\u2022\u2022\u2022\u2022` : "\u2022\u2022\u2022\u2022";
var Settings = class {
  constructor(ctx, platform, appVersion) {
    this.ctx = ctx;
    this.platform = platform;
    this.appVersion = appVersion;
    __publicField(this, "device");
    __publicField(this, "folder", (root) => folderKey(root, this.platform));
    this.device = deviceOf(platform);
  }
  /** A connection about to be saved or tested: plain http:// only where
   *  this Textus sends it. */
  check(config) {
    checkPlainHttp(config.endpoint, this.appVersion);
  }
  async scope(root) {
    return hash(new TextEncoder().encode(this.folder(root)));
  }
  async load(root) {
    const raw = await this.ctx.storage.global.get(
      `config:${await this.scope(root)}`
    );
    if (!raw) return { ...defaults };
    const saved = raw;
    return normalizeConfig(
      { ...saved, encrypt: saved.encrypt ?? true },
      this.device
    );
  }
  async secretKey(root, config) {
    return `connection:${await hash(new TextEncoder().encode(this.folder(root) + identity(config)))}`;
  }
  async credentials(root, config) {
    const saved = await this.ctx.secrets.get(
      await this.secretKey(root, config)
    );
    if (!saved) throw new SyncError("credentialsRequired");
    try {
      const value = JSON.parse(saved);
      if (!value.account || !value.secret) throw new Error();
      return value;
    } catch {
      throw new SyncError("credentialsRequired");
    }
  }
  /** The sync password, for an encrypted folder only. */
  async password(root, config) {
    if (!config.encrypt) return "";
    const password = (await this.credentials(root, config)).syncPassword ?? "";
    validatePassword(password);
    return password;
  }
  async save(root, input, incoming) {
    const config = normalizeConfig(input, this.device);
    this.check(config);
    const before = await this.load(root).catch(() => null);
    if (!config.keepPending && before) {
      config.keepDays = before.keepDays;
      config.keepPending = before.keepPending;
    }
    await this.ctx.secrets.set(
      await this.secretKey(root, config),
      JSON.stringify(await this.resolve(root, config, incoming))
    );
    await this.ctx.storage.global.set(
      `config:${await this.scope(root)}`,
      config
    );
    return config;
  }
  /** The credentials `incoming` makes for `config`: a field left empty keeps
   *  the one saved for this connection. Checked, not saved. */
  async resolve(root, config, incoming) {
    let previous = { account: "", secret: "" };
    try {
      previous = await this.credentials(root, config);
    } catch {
    }
    const account = String(incoming.account ?? "").trim() || previous.account;
    const secret = String(incoming.secret ?? "") || previous.secret;
    if (!account || !secret) throw new SyncError("credentialsRequired");
    if (account !== previous.account && !incoming.secret)
      throw new SyncError("credentialsRequired");
    const syncPassword = String(incoming.syncPassword ?? "") || previous.syncPassword || "";
    const sessionToken = providers[config.provider].fields.includes("token") ? String(incoming.sessionToken ?? "") || (incoming.secret ? "" : previous.sessionToken) : "";
    if (config.encrypt) {
      validatePassword(syncPassword);
      if ((incoming.syncPassword || incoming.confirmPassword) && incoming.syncPassword !== incoming.confirmPassword)
        throw new SyncError("syncPasswordMismatch");
      if ([account, secret, sessionToken].includes(syncPassword))
        throw new SyncError("syncPasswordSeparate");
    }
    return { account, secret, syncPassword, sessionToken };
  }
  /** The sync options alone, not the connection: saved as they change. */
  async saveOptions(root, options) {
    const picked = Object.fromEntries(
      OPTIONS.filter((k) => k in options).map((k) => [k, options[k]])
    );
    const next = normalizeConfig(
      { ...await this.load(root), ...picked },
      this.device
    );
    if ("keepDays" in options) next.keepPending = true;
    await this.ctx.storage.global.set(`config:${await this.scope(root)}`, next);
    return next;
  }
  /** The folder's connection removed from this device: its keys and its
   *  settings. Nothing in the folder or the cloud changes. */
  /** Disconnect: this folder's keys, settings and sync record (its
   *  baseline, last result, encryption pin and half-sent blocks), so
   *  connecting again is a first sync, which deletes nothing. A lock a
   *  killed run left keeps its note: the next run takes that lock back. */
  async forget(root) {
    const config = await this.load(root);
    const base = await this.baseKey(root, config).catch(() => null);
    if (base)
      for (const key of [
        base,
        `last:${base}`,
        `vault:${base}`,
        `pending:${base}`
      ])
        await this.ctx.storage.global.set(key, null);
    await this.ctx.secrets.delete(await this.secretKey(root, config));
    await this.ctx.storage.global.set(`config:${await this.scope(root)}`, null);
    await this.ctx.storage.global.set(await scanKey(this.folder(root)), null);
  }
  /** The folder's keep setting, as a sync that carried `carried` left it,
   *  taken as this one's; false when one was picked meanwhile (it goes out
   *  with the next sync). */
  async adoptKeep(root, keep, carried) {
    const key = `config:${await this.scope(root)}`;
    const saved = await this.ctx.storage.global.get(key);
    if (!saved || saved.keepPending && saved.keepDays !== carried)
      return false;
    await this.ctx.storage.global.set(key, {
      ...saved,
      keepDays: keep.days,
      keepPending: false
    });
    return true;
  }
  async baseKey(root, config) {
    const { account } = await this.credentials(root, config);
    return `encrypted-base:${await hash(new TextEncoder().encode(this.folder(root) + identity(config) + "\n" + account))}`;
  }
};

// node_modules/aws4fetch/dist/aws4fetch.esm.mjs
/**
 * @license MIT <https://opensource.org/licenses/MIT>
 * @copyright Michael Hart 2024
 */
var encoder2 = new TextEncoder();
var HOST_SERVICES = {
  appstream2: "appstream",
  cloudhsmv2: "cloudhsm",
  email: "ses",
  marketplace: "aws-marketplace",
  mobile: "AWSMobileHubService",
  pinpoint: "mobiletargeting",
  queue: "sqs",
  "git-codecommit": "codecommit",
  "mturk-requester-sandbox": "mturk-requester",
  "personalize-runtime": "personalize"
};
var UNSIGNABLE_HEADERS = /* @__PURE__ */ new Set([
  "authorization",
  "content-type",
  "content-length",
  "user-agent",
  "presigned-expires",
  "expect",
  "x-amzn-trace-id",
  "range",
  "connection"
]);
var AwsV4Signer = class {
  constructor({ method, url, headers, body, accessKeyId, secretAccessKey, sessionToken, service, region, cache, datetime, signQuery, appendSessionToken, allHeaders, singleEncode }) {
    if (url == null) throw new TypeError("url is a required option");
    if (accessKeyId == null) throw new TypeError("accessKeyId is a required option");
    if (secretAccessKey == null) throw new TypeError("secretAccessKey is a required option");
    this.method = method || (body ? "POST" : "GET");
    this.url = new URL(url);
    this.headers = new Headers(headers || {});
    this.body = body;
    this.accessKeyId = accessKeyId;
    this.secretAccessKey = secretAccessKey;
    this.sessionToken = sessionToken;
    let guessedService, guessedRegion;
    if (!service || !region) {
      [guessedService, guessedRegion] = guessServiceRegion(this.url, this.headers);
    }
    this.service = service || guessedService || "";
    this.region = region || guessedRegion || "us-east-1";
    this.cache = cache || /* @__PURE__ */ new Map();
    this.datetime = datetime || (/* @__PURE__ */ new Date()).toISOString().replace(/[:-]|\.\d{3}/g, "");
    this.signQuery = signQuery;
    this.appendSessionToken = appendSessionToken || this.service === "iotdevicegateway";
    this.headers.delete("Host");
    if (this.service === "s3" && !this.signQuery && !this.headers.has("X-Amz-Content-Sha256")) {
      this.headers.set("X-Amz-Content-Sha256", "UNSIGNED-PAYLOAD");
    }
    const params = this.signQuery ? this.url.searchParams : this.headers;
    params.set("X-Amz-Date", this.datetime);
    if (this.sessionToken && !this.appendSessionToken) {
      params.set("X-Amz-Security-Token", this.sessionToken);
    }
    this.signableHeaders = ["host", ...this.headers.keys()].filter((header2) => allHeaders || !UNSIGNABLE_HEADERS.has(header2)).sort();
    this.signedHeaders = this.signableHeaders.join(";");
    this.canonicalHeaders = this.signableHeaders.map((header2) => header2 + ":" + (header2 === "host" ? this.url.host : (this.headers.get(header2) || "").replace(/\s+/g, " "))).join("\n");
    this.credentialString = [this.datetime.slice(0, 8), this.region, this.service, "aws4_request"].join("/");
    if (this.signQuery) {
      if (this.service === "s3" && !params.has("X-Amz-Expires")) {
        params.set("X-Amz-Expires", "86400");
      }
      params.set("X-Amz-Algorithm", "AWS4-HMAC-SHA256");
      params.set("X-Amz-Credential", this.accessKeyId + "/" + this.credentialString);
      params.set("X-Amz-SignedHeaders", this.signedHeaders);
    }
    if (this.service === "s3") {
      try {
        this.encodedPath = decodeURIComponent(this.url.pathname.replace(/\+/g, " "));
      } catch (e) {
        this.encodedPath = this.url.pathname;
      }
    } else {
      this.encodedPath = this.url.pathname.replace(/\/+/g, "/");
    }
    if (!singleEncode) {
      this.encodedPath = encodeURIComponent(this.encodedPath).replace(/%2F/g, "/");
    }
    this.encodedPath = encodeRfc3986(this.encodedPath);
    const seenKeys = /* @__PURE__ */ new Set();
    this.encodedSearch = [...this.url.searchParams].filter(([k]) => {
      if (!k) return false;
      if (this.service === "s3") {
        if (seenKeys.has(k)) return false;
        seenKeys.add(k);
      }
      return true;
    }).map((pair) => pair.map((p) => encodeRfc3986(encodeURIComponent(p)))).sort(([k1, v1], [k2, v2]) => k1 < k2 ? -1 : k1 > k2 ? 1 : v1 < v2 ? -1 : v1 > v2 ? 1 : 0).map((pair) => pair.join("=")).join("&");
  }
  async sign() {
    if (this.signQuery) {
      this.url.searchParams.set("X-Amz-Signature", await this.signature());
      if (this.sessionToken && this.appendSessionToken) {
        this.url.searchParams.set("X-Amz-Security-Token", this.sessionToken);
      }
    } else {
      this.headers.set("Authorization", await this.authHeader());
    }
    return {
      method: this.method,
      url: this.url,
      headers: this.headers,
      body: this.body
    };
  }
  async authHeader() {
    return [
      "AWS4-HMAC-SHA256 Credential=" + this.accessKeyId + "/" + this.credentialString,
      "SignedHeaders=" + this.signedHeaders,
      "Signature=" + await this.signature()
    ].join(", ");
  }
  async signature() {
    const date = this.datetime.slice(0, 8);
    const cacheKey = [this.secretAccessKey, date, this.region, this.service].join();
    let kCredentials = this.cache.get(cacheKey);
    if (!kCredentials) {
      const kDate = await hmac("AWS4" + this.secretAccessKey, date);
      const kRegion = await hmac(kDate, this.region);
      const kService = await hmac(kRegion, this.service);
      kCredentials = await hmac(kService, "aws4_request");
      this.cache.set(cacheKey, kCredentials);
    }
    return buf2hex(await hmac(kCredentials, await this.stringToSign()));
  }
  async stringToSign() {
    return [
      "AWS4-HMAC-SHA256",
      this.datetime,
      this.credentialString,
      buf2hex(await hash2(await this.canonicalString()))
    ].join("\n");
  }
  async canonicalString() {
    return [
      this.method.toUpperCase(),
      this.encodedPath,
      this.encodedSearch,
      this.canonicalHeaders + "\n",
      this.signedHeaders,
      await this.hexBodyHash()
    ].join("\n");
  }
  async hexBodyHash() {
    let hashHeader = this.headers.get("X-Amz-Content-Sha256") || (this.service === "s3" && this.signQuery ? "UNSIGNED-PAYLOAD" : null);
    if (hashHeader == null) {
      if (this.body && typeof this.body !== "string" && !("byteLength" in this.body)) {
        throw new Error("body must be a string, ArrayBuffer or ArrayBufferView, unless you include the X-Amz-Content-Sha256 header");
      }
      hashHeader = buf2hex(await hash2(this.body || ""));
    }
    return hashHeader;
  }
};
async function hmac(key, string) {
  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    typeof key === "string" ? encoder2.encode(key) : key,
    { name: "HMAC", hash: { name: "SHA-256" } },
    false,
    ["sign"]
  );
  return crypto.subtle.sign("HMAC", cryptoKey, encoder2.encode(string));
}
async function hash2(content) {
  return crypto.subtle.digest("SHA-256", typeof content === "string" ? encoder2.encode(content) : content);
}
var HEX_CHARS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9", "a", "b", "c", "d", "e", "f"];
function buf2hex(arrayBuffer) {
  const buffer = new Uint8Array(arrayBuffer);
  let out = "";
  for (let idx = 0; idx < buffer.length; idx++) {
    const n = buffer[idx];
    out += HEX_CHARS[n >>> 4 & 15];
    out += HEX_CHARS[n & 15];
  }
  return out;
}
function encodeRfc3986(urlEncodedStr) {
  return urlEncodedStr.replace(/[!'()*]/g, (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase());
}
function guessServiceRegion(url, headers) {
  const { hostname, pathname } = url;
  if (hostname.endsWith(".on.aws")) {
    const match2 = hostname.match(/^[^.]{1,63}\.lambda-url\.([^.]{1,63})\.on\.aws$/);
    return match2 != null ? ["lambda", match2[1] || ""] : ["", ""];
  }
  if (hostname.endsWith(".r2.cloudflarestorage.com")) {
    return ["s3", "auto"];
  }
  if (hostname.endsWith(".backblazeb2.com")) {
    const match2 = hostname.match(/^(?:[^.]{1,63}\.)?s3\.([^.]{1,63})\.backblazeb2\.com$/);
    return match2 != null ? ["s3", match2[1] || ""] : ["", ""];
  }
  const match = hostname.replace("dualstack.", "").match(/([^.]{1,63})\.(?:([^.]{0,63})\.)?amazonaws\.com(?:\.cn)?$/);
  let service = match && match[1] || "";
  let region = match && match[2];
  if (region === "us-gov") {
    region = "us-gov-west-1";
  } else if (region === "s3" || region === "s3-accelerate") {
    region = "us-east-1";
    service = "s3";
  } else if (service === "iot") {
    if (hostname.startsWith("iot.")) {
      service = "execute-api";
    } else if (hostname.startsWith("data.jobs.iot.")) {
      service = "iot-jobs-data";
    } else {
      service = pathname === "/mqtt" ? "iotdevicegateway" : "iotdata";
    }
  } else if (service === "autoscaling") {
    const targetPrefix = (headers.get("X-Amz-Target") || "").split(".")[0];
    if (targetPrefix === "AnyScaleFrontendService") {
      service = "application-autoscaling";
    } else if (targetPrefix === "AnyScaleScalingPlannerFrontendService") {
      service = "autoscaling-plans";
    }
  } else if (region == null && service.startsWith("s3-")) {
    region = service.slice(3).replace(/^fips-|^external-1/, "");
    service = "s3";
  } else if (service.endsWith("-fips")) {
    service = service.slice(0, -5);
  } else if (region && /-\d$/.test(service) && !/-\d$/.test(region)) {
    [service, region] = [region, service];
  }
  return [HOST_SERVICES[service] || service, region || ""];
}

// development/cloud-sync/src/request-log.ts
var KEPT = 400;
var OWN = /* @__PURE__ */ new Set([
  "v1",
  "v2",
  "blocks",
  "snapshots",
  "probes",
  "pending",
  "tmp",
  "head.json",
  "head.bin",
  "lock.json",
  "history.json",
  "history.bin",
  ".textus-sync",
  "state.json"
]);
var UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/;
function maskPart(part, previous) {
  if (OWN.has(part)) return part;
  const temporary = /^(.*)\.tmp-[0-9a-f-]{36}$/.exec(part);
  if (temporary) return `${maskPart(temporary[1], previous)}.tmp-<uuid>`;
  const uuid = UUID.exec(part);
  if (uuid) return `<uuid>${part.slice(36)}`;
  if (/^[0-9a-f]{64}$/.test(part)) return "<hash>";
  if (previous === "blocks" && /^[0-9a-f]{2}$/.test(part)) return "<xx>";
  const ext = /\.([A-Za-z0-9]{1,8})$/.exec(part)?.[1];
  return ext ? `<name>.${ext.toLowerCase()}` : "<name>";
}
function maskPath(relative) {
  if (!relative) return "<folder>/";
  const parts = relative.split("/");
  const out = parts.map(
    (p, i) => p === "" ? "" : maskPart(safeDecode(p), safeDecode(parts[i - 1] ?? ""))
  );
  return `<folder>/${out.join("/")}`;
}
function safeDecode(part) {
  try {
    return decodeURIComponent(part);
  } catch {
    return part;
  }
}
function reasonOf(body) {
  const match = /<(?:[\w-]+:)?exception>\s*([A-Za-z][\w.]{0,60})\s*</.exec(body) ?? /<Code>\s*([A-Za-z][\w.]{0,60})\s*<\/Code>/.exec(body);
  return match?.[1];
}
var RequestLog = class {
  constructor() {
    __publicField(this, "entries", []);
    __publicField(this, "started", Date.now());
    /** Recorded only while on: the person turns it on to report a problem. */
    __publicField(this, "on", false);
  }
  add(entry2, startedAt) {
    if (!this.on) return;
    this.entries.push({ ...entry2, at: startedAt - this.started });
    if (this.entries.length > KEPT) this.entries.splice(0, KEPT / 4);
  }
  clear() {
    this.entries = [];
    this.started = Date.now();
  }
  get size() {
    return this.entries.length;
  }
  /** The log as text to paste: `about` first (versions, service, layout). */
  text(about) {
    const lines = this.entries.map((e) => {
      const at = `+${(e.at / 1e3).toFixed(3)}s`.padEnd(10);
      const notes = e.notes.length ? ` [${e.notes.join(", ")}]` : "";
      const reason = e.reason ? ` ${e.reason}` : "";
      return `${at} ${e.method.padEnd(8)} ${e.path}${notes} -> ${e.status}${reason} (${e.ms} ms)`;
    });
    return [...about, "", ...lines].join("\n");
  }
};

// development/cloud-sync/src/budget.ts
var WINDOW_MS = 30 * 6e4;
var SAVE_EVERY = 10;
var Budget = class {
  constructor(quota, store, clock = Date.now) {
    this.quota = quota;
    this.store = store;
    this.clock = clock;
    __publicField(this, "times", []);
    __publicField(this, "blockedUntil", 0);
    __publicField(this, "paused");
    __publicField(this, "unsaved", 0);
    __publicField(this, "saving", Promise.resolve());
  }
  async load() {
    const d = await this.store?.load().catch(() => null);
    if (!d || typeof d !== "object") return this;
    if (Array.isArray(d.times))
      this.times = d.times.filter((t) => Number.isFinite(t)).sort((a, b) => a - b).slice(-this.quota.limit);
    if (Number.isFinite(d.blockedUntil)) this.blockedUntil = d.blockedUntil;
    if (Array.isArray(d.paused) && d.paused.length === 2 && d.paused.every(Number.isFinite))
      this.paused = [d.paused[0], d.paused[1]];
    return this;
  }
  /** Requests in the window now. */
  used() {
    const since = this.clock() - WINDOW_MS;
    while (this.times.length && this.times[0] <= since) this.times.shift();
    return this.times.length;
  }
  get isBlocked() {
    return this.clock() < this.blockedUntil;
  }
  /** No transfer should start now. */
  low() {
    return this.isBlocked || this.used() >= this.quota.stopAt;
  }
  /** Before each request: counted, or refused when the budget is spent. */
  take() {
    if (this.isBlocked)
      throw new SyncError("serviceBlocked", [this.resumeAt()]);
    if (this.used() >= this.quota.limit)
      throw new SyncError("requestBudget", [this.resumeAt()]);
    this.times.push(this.clock());
    if (++this.unsaved >= SAVE_EVERY) void this.save();
  }
  /** The service blocked the account anyway: nothing goes till the window
   *  has passed. */
  blocked() {
    this.blockedUntil = this.clock() + WINDOW_MS;
    void this.save();
  }
  /** When a sync may go on: the block's end, else once the window holds
   *  fewer than `resumeBelow` requests. */
  resumeAt() {
    const now = this.clock();
    if (now < this.blockedUntil) return this.blockedUntil;
    const n = this.used();
    const keep = this.quota.resumeBelow;
    return n < keep ? now : this.times[n - keep] + WINDOW_MS + 1e3;
  }
  /** Until when a new sync waits: a pause or block not over yet, or a
   *  budget spent; 0 to go now. */
  waitUntil() {
    if (!this.isBlocked && !this.paused && this.used() < this.quota.stopAt)
      return 0;
    const at = this.resumeAt();
    return at > this.clock() ? at : 0;
  }
  save() {
    if (!this.store) return Promise.resolve();
    this.unsaved = 0;
    const data = { times: [...this.times] };
    if (this.blockedUntil > this.clock()) data.blockedUntil = this.blockedUntil;
    if (this.paused) data.paused = this.paused;
    this.saving = this.saving.then(() => this.store.save(data)).catch(() => {
    });
    return this.saving;
  }
};

// development/cloud-sync/src/http.ts
var pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
var encodePath = (path) => path.split("/").map(encodeURIComponent).join("/");
var REPEATABLE = /* @__PURE__ */ new Set([
  "GET",
  "HEAD",
  "PUT",
  "DELETE",
  "PROPFIND",
  "MKCOL"
]);
var ATTEMPTS = 4;
var LONGEST_WAIT_S = 60;
var NOTED = ["depth", "overwrite", "if-none-match", "if-match"];
var Gate = class {
  constructor(pace, sleep, clock) {
    this.pace = pace;
    this.sleep = sleep;
    this.clock = clock;
    __publicField(this, "active", 0);
    __publicField(this, "waiting", []);
    __publicField(this, "next", 0);
  }
  async enter() {
    while (this.active >= this.pace.concurrent)
      await new Promise((wake) => this.waiting.push(wake));
    this.active++;
    const now = this.clock();
    const at = Math.max(now, this.next);
    this.next = at + this.pace.gap;
    if (at > now) await this.sleep(at - now);
  }
  leave() {
    this.active--;
    this.waiting.shift()?.();
  }
};
var Requester = class {
  constructor(config, credentials, fetch2, sleep = pause, options = {}) {
    this.config = config;
    this.credentials = credentials;
    this.fetch = fetch2;
    this.sleep = sleep;
    /** The server's clock minus ours, from its last answer's Date. */
    __publicField(this, "skew", 0);
    /** Until when every request waits: the server asked to be left. */
    __publicField(this, "quietUntil", 0);
    /** Why requests stopped: still busy after the pace's tries. Nutstore's
     *  block lasts minutes, so the run's other requests (a probe's cleanup,
     *  the lock's release) fail at once rather than each wait it out again
     *  and spend the account's quota. */
    __publicField(this, "gaveUp");
    __publicField(this, "cache", /* @__PURE__ */ new Map());
    __publicField(this, "gate");
    __publicField(this, "pace");
    /** Told when the server asks to wait, in seconds: the status says so. */
    __publicField(this, "onWait");
    __publicField(this, "log");
    /** The remote folder's path on the server, for the log's paths. */
    __publicField(this, "root");
    __publicField(this, "clock");
    __publicField(this, "budget");
    this.pace = { ...providers[config.provider].pace, ...options.pace };
    this.log = options.log;
    this.root = options.root ?? "";
    this.clock = options.clock ?? Date.now;
    this.budget = options.budget;
    this.gate = new Gate(this.pace, sleep, this.clock);
  }
  get s3() {
    return providers[this.config.provider].transport === "s3";
  }
  async headers(method, url, body, extra) {
    if (this.s3) {
      const signed = await new AwsV4Signer({
        url,
        method,
        body: body?.slice().buffer,
        headers: {
          ...extra,
          "x-amz-content-sha256": await hash(body ?? new Uint8Array())
        },
        accessKeyId: this.credentials.account,
        secretAccessKey: this.credentials.secret,
        sessionToken: this.credentials.sessionToken || void 0,
        service: "s3",
        region: this.config.region,
        cache: this.cache
      }).sign();
      return Object.fromEntries(signed.headers.entries());
    }
    const bytes = new TextEncoder().encode(
      `${this.credentials.account}:${this.credentials.secret}`
    );
    return {
      ...extra,
      Authorization: `Basic ${btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join(""))}`
    };
  }
  /** One request, sent again while the server is busy (its pace's tries),
   *  and after no clear answer if `repeat` (not a MOVE, nor the lock's
   *  DELETE: done the first time, a second could take another device's
   *  lock). Still busy after that: the sync stops ("serviceBusy"). */
  async send(method, url, body, extra = {}, {
    repeat = REPEATABLE.has(method),
    unsure,
    signed = true
  } = {}) {
    let busyCount = 0;
    if (this.gaveUp) throw this.gaveUp;
    for (let attempt = 0; ; attempt++) {
      const quiet = this.quietUntil - this.clock();
      if (quiet > 0) await this.sleep(quiet);
      const headers = signed ? await this.headers(method, url, body, extra) : { ...extra };
      try {
        this.budget?.take();
      } catch (error) {
        throw this.gaveUp = error;
      }
      await this.gate.enter();
      const started = Date.now();
      let response;
      try {
        response = await this.fetch(url, { method, body, headers });
      } catch {
        this.note(method, url, extra, "no answer", started);
        if (!repeat || attempt + 1 >= ATTEMPTS)
          throw new SyncError("networkError");
        unsure?.();
        await this.sleep(backoff(500, attempt));
        continue;
      } finally {
        this.gate.leave();
      }
      if (response.status >= 400) response = await buffered(response);
      await this.note(method, url, extra, response, started);
      if (response.status >= 300 && response.status < 400 && url.startsWith("https:") && /^http:/i.test(response.headers["location"] ?? ""))
        throw new SyncError("insecureRedirect");
      const date = Date.parse(response.headers["date"] ?? "");
      if (Number.isFinite(date)) this.skew = date - Date.now();
      const busy = [429, 503].includes(response.status);
      const gateway = [502, 504].includes(response.status);
      if (response.status === 503 && reasonOf(await response.text()) === "BlockedTemporarily") {
        this.budget?.blocked();
        const until = this.budget?.resumeAt() ?? this.clock() + WINDOW_MS;
        throw this.gaveUp = new SyncError("serviceBlocked", [until]);
      }
      if (busy) {
        const asked = retryAfter(response.headers["retry-after"]);
        if (++busyCount >= this.pace.busyTries)
          throw this.gaveUp = new SyncError(
            response.status === 429 ? "rateLimited" : "serviceBusy",
            [response.status]
          );
        if (asked > LONGEST_WAIT_S)
          throw this.gaveUp = new SyncError("rateLimited");
        const wait = Math.max(
          backoff(this.pace.busyWait, busyCount - 1),
          asked * 1e3
        );
        this.quietUntil = Math.max(this.quietUntil, this.clock() + wait);
        this.onWait?.(Math.ceil(wait / 1e3));
        await this.sleep(wait);
        continue;
      }
      if (!gateway || !repeat || attempt + 1 >= ATTEMPTS) return response;
      unsure?.();
      await this.sleep(backoff(500, attempt));
    }
  }
  /** The request in the log, when it is on: never a credential or a name. */
  async note(method, url, extra, response, started) {
    const log = this.log;
    if (!log?.on) return;
    const notes = Object.entries(extra).filter(([k]) => NOTED.includes(k.toLowerCase())).map(([k, v]) => `${k}: ${v}`);
    if (extra.Destination) notes.push(`to ${this.pathOf(extra.Destination)}`);
    let reason;
    if (response !== "no answer" && response.status >= 400)
      reason = reasonOf(await response.text().catch(() => ""));
    log.add(
      {
        method,
        path: this.pathOf(url),
        notes,
        status: response === "no answer" ? response : response.status,
        ms: Date.now() - started,
        reason
      },
      started
    );
  }
  /** A request's path as the log shows it: under the remote folder, by
   *  shape; above it (a parent folder made), by depth only. */
  pathOf(url) {
    let parsed;
    try {
      parsed = new URL(url);
    } catch {
      return "<invalid>";
    }
    const query = parsed.search ? "?list" : "";
    const path = parsed.pathname;
    if (path === this.root || path === `${this.root}/`)
      return `<folder>/${query}`;
    if (this.root && path.startsWith(`${this.root}/`))
      return maskPath(path.slice(this.root.length + 1)) + query;
    const depth = path.split("/").filter(Boolean).length;
    return `<server>/${"<name>/".repeat(Math.max(0, depth - 1))}`;
  }
};
async function buffered(response) {
  const data = await response.bytes().catch(() => new Uint8Array());
  const text = () => new TextDecoder().decode(data);
  return {
    ...response,
    bytes: async () => data,
    text: async () => text(),
    json: async () => JSON.parse(text())
  };
}
function backoff(first, attempt) {
  return first * 2 ** attempt * (0.8 + Math.random() * 0.4);
}
function retryAfter(value) {
  if (!value) return 0;
  const seconds = Number(value);
  if (Number.isFinite(seconds)) return Math.max(0, seconds);
  const at = Date.parse(value);
  return Number.isFinite(at) ? Math.max(0, (at - Date.now()) / 1e3) : 0;
}
function require2(response) {
  if (response.status >= 200 && response.status < 300) return;
  if ([401, 403].includes(response.status))
    throw new SyncError("permissionError", [response.status]);
  if (response.status === 429) throw new SyncError("rateLimited");
  if (response.status === 503) throw new SyncError("serviceBusy", [503]);
  if (response.status === 507) throw new SyncError("quotaError");
  throw new SyncError("httpError", [response.status]);
}

// development/cloud-sync/src/listing.ts
var ENTITIES = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'"
};
function unescapeXml(text) {
  return text.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (all, name) => {
    if (name[0] === "#")
      return String.fromCodePoint(
        name[1].toLowerCase() === "x" ? parseInt(name.slice(2), 16) : Number(name.slice(1))
      );
    return ENTITIES[name] ?? all;
  });
}
function field(xml, tag) {
  const match = new RegExp(
    `<(?:[\\w.-]+:)?${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</(?:[\\w.-]+:)?${tag}>`,
    "i"
  ).exec(xml);
  return match ? unescapeXml(match[1].trim()) : void 0;
}
function blocks(xml, tag) {
  const re = new RegExp(
    `<(?:[\\w.-]+:)?${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</(?:[\\w.-]+:)?${tag}>`,
    "gi"
  );
  return [...xml.matchAll(re)].map((m) => m[1]);
}
function parseMultistatus(xml) {
  return blocks(xml, "response").flatMap((response) => {
    const href = field(response, "href");
    if (!href) return [];
    const ok = blocks(response, "propstat").filter(
      (p) => / 200 /.test(` ${field(p, "status") ?? "HTTP/1.1 200 OK"} `)
    );
    const props = ok.join("\n");
    const folder = /<(?:[\w.-]+:)?collection\s*\/?>/i.test(
      field(props, "resourcetype") ?? ""
    );
    const size = Number(field(props, "getcontentlength") ?? 0);
    return [
      {
        name: href,
        folder,
        size: Number.isFinite(size) ? size : 0,
        etag: field(props, "getetag") || void 0,
        modified: field(props, "getlastmodified") || void 0
      }
    ];
  });
}
function parseObjectList(xml) {
  const items = blocks(xml, "Contents").flatMap((c) => {
    const key = field(c, "Key");
    if (key === void 0) return [];
    return [
      {
        name: key,
        folder: false,
        size: Number(field(c, "Size") ?? 0) || 0,
        etag: field(c, "ETag"),
        modified: field(c, "LastModified")
      }
    ];
  });
  const truncated = field(xml, "IsTruncated") === "true";
  return {
    items,
    next: truncated ? field(xml, "NextContinuationToken") : void 0
  };
}
function nextLink(header2) {
  return header2 ? /<([^>]+)>\s*;\s*rel="?next"?/i.exec(header2)?.[1] ?? null : null;
}
var PROPFIND_BODY = `<?xml version="1.0" encoding="utf-8"?>
<d:propfind xmlns:d="DAV:"><d:prop><d:resourcetype/><d:getcontentlength/><d:getetag/><d:getlastmodified/></d:prop></d:propfind>`;

// development/cloud-sync/src/folders.ts
var parentOf = (path) => path.slice(0, Math.max(0, path.lastIndexOf("/")));
var FolderMap = class {
  constructor() {
    __publicField(this, "present", /* @__PURE__ */ new Set());
    __publicField(this, "complete", /* @__PURE__ */ new Set());
    __publicField(this, "missing", /* @__PURE__ */ new Set());
  }
  /** `dir` listed: there, and its folders are `children`. */
  listed(dir, children) {
    this.missing.delete(dir);
    this.present.add(dir);
    for (const c of children) this.present.add(dir ? `${dir}/${c}` : c);
    this.complete.add(dir);
  }
  /** `dir` there; `empty`: made here just now, so nothing is in it. */
  there(dir, empty = false) {
    this.missing.delete(dir);
    this.present.add(dir);
    if (empty) this.complete.add(dir);
  }
  /** `dir` listed, and not there. */
  absent(dir) {
    this.gone(dir);
    this.missing.add(dir);
  }
  gone(dir) {
    for (const set of [this.present, this.complete])
      for (const d of [...set])
        if (d === dir || d.startsWith(`${dir}/`)) set.delete(d);
  }
  known(dir) {
    return this.complete.has(dir);
  }
  /** true: there; false: missing; undefined: not known. */
  has(dir) {
    if (this.present.has(dir)) return true;
    if (this.missing.has(dir)) return false;
    if (!dir) return void 0;
    const parent = parentOf(dir);
    if (this.complete.has(parent)) return false;
    return this.has(parent) === false ? false : void 0;
  }
};
async function listFolder(store, dir, each = () => {
}) {
  const root = store.folderUrl();
  let url = dir ? `${root}${encodePath(dir)}/` : root;
  const base = new URL(url);
  const out = { files: /* @__PURE__ */ new Map(), folders: [] };
  while (url) {
    const res = await store.request(
      "PROPFIND",
      url,
      new TextEncoder().encode(PROPFIND_BODY),
      { Depth: "1", "Content-Type": "application/xml; charset=utf-8" }
    );
    if (res.status === 404) {
      store.folders.absent(dir);
      return null;
    }
    require2(res);
    for (const item of parseMultistatus(await res.text())) {
      const name = childName(base, item);
      if (name === null) continue;
      each();
      if (item.folder) out.folders.push(name);
      else out.files.set(name, statOf(item));
    }
    const next = nextLink(res.headers["link"]);
    url = next && new URL(next, url).origin === base.origin ? new URL(next, url).toString() : null;
  }
  store.folders.listed(dir, out.folders);
  return out;
}
function statOf(item) {
  return { size: item.size, tag: tagOf(item.etag, item.size, item.modified) };
}
function tagOf(etag, size, modified) {
  const e = etag?.trim().replace(/^W\//, "").replace(/^"|"$/g, "");
  if (e) return e;
  return modified ? `${size}@${Date.parse(modified) || modified}` : "";
}
function childName(base, item) {
  let path;
  try {
    path = item.name.replace(/^[a-z][a-z0-9+.-]*:\/\/[^/]*/i, "").split("/").map(decodeURIComponent).join("/");
  } catch {
    return null;
  }
  const folder = decodeURIComponent(base.pathname).replace(/\/?$/, "/");
  const rest = path.replace(/\/$/, "");
  if (!`${rest}/`.startsWith(folder) || `${rest}/` === folder) return null;
  const name = rest.slice(folder.length);
  return name && !name.includes("/") ? name : null;
}

// development/cloud-sync/src/kodo.ts
var base64url = (bytes) => {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_");
};
function encodePolicy(policy) {
  return base64url(new TextEncoder().encode(policy));
}
function putPolicy(bucket, key, deadline) {
  return JSON.stringify({
    scope: `${bucket}:${key}`,
    deadline,
    insertOnly: 1
  });
}
async function signEncodedPolicy(secretKey, encodedPolicy) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secretKey),
    { name: "HMAC", hash: "SHA-1" },
    false,
    ["sign"]
  );
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(encodedPolicy)
  );
  return base64url(new Uint8Array(signature));
}
async function uploadToken(accessKey, secretKey, bucket, key, deadline) {
  const encoded = encodePolicy(putPolicy(bucket, key, deadline));
  return `${accessKey}:${await signEncodedPolicy(secretKey, encoded)}:${encoded}`;
}
function multipart(boundary, token, key, bytes) {
  const encoder3 = new TextEncoder();
  const parts = [];
  const field2 = (name, value) => encoder3.encode(
    `--${boundary}\r
Content-Disposition: form-data; name="${name}"\r
\r
${value}\r
`
  );
  parts.push(field2("token", token), field2("key", key));
  parts.push(
    encoder3.encode(
      `--${boundary}\r
Content-Disposition: form-data; name="file"; filename="blob"\r
Content-Type: application/octet-stream\r
\r
`
    ),
    bytes,
    encoder3.encode(`\r
--${boundary}--\r
`)
  );
  const total = parts.reduce((sum, part) => sum + part.length, 0);
  const body = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) {
    body.set(part, offset);
    offset += part.length;
  }
  return body;
}

// development/cloud-sync/src/transport.ts
var RemoteStore = class {
  constructor(config, credentials, fetch2, sleep = pause, options = {}) {
    this.config = config;
    this.credentials = credentials;
    __publicField(this, "dirs", /* @__PURE__ */ new Map());
    /** What this run knows of the folders there (WebDAV). */
    __publicField(this, "folders", new FolderMap());
    __publicField(this, "making", /* @__PURE__ */ new Map());
    __publicField(this, "learning", /* @__PURE__ */ new Map());
    __publicField(this, "http");
    __publicField(this, "dav");
    this.dav = providers[config.provider].transport === "dav";
    if (!credentials.account || !credentials.secret || this.dav && credentials.account.includes(":"))
      throw new SyncError("credentialsRequired");
    this.http = new Requester(config, credentials, fetch2, sleep, {
      ...options,
      root: new URL(this.folderUrl()).pathname.replace(/\/$/, "")
    });
  }
  set onWait(listener) {
    this.http.onWait = listener;
  }
  now() {
    return Date.now() + this.http.skew;
  }
  /** The remote folder's address, ending in "/". */
  folderUrl() {
    const c = this.config;
    const url = new URL(c.endpoint);
    const s3 = !this.dav;
    if (s3 && !c.pathStyle) url.hostname = `${c.bucket}.${url.hostname}`;
    url.pathname = url.pathname.replace(/\/$/, "") + "/" + encodePath(s3 && c.pathStyle ? `${c.bucket}/${c.prefix}` : c.prefix) + "/";
    return url.toString();
  }
  target(key) {
    if (!relativePath(key)) throw new SyncError("invalidPath");
    return this.folderUrl() + encodePath(key);
  }
  request(method, url, body, extra = {}, options = {}) {
    return this.http.send(method, url, body, extra, options);
  }
  /** The folders `key` goes in, made from the deepest up: those there
   *  already cost one refused MKCOL at most. */
  async parents(key) {
    if (!this.dav) return;
    const parts = `${this.config.prefix}/${key}`.split("/").slice(0, -1);
    const paths = parts.map(
      (_, i) => parts.slice(0, i + 1).map(encodeURIComponent).join("/") + "/"
    );
    await this.ensure(paths, paths.length - 1);
  }
  ensure(paths, i) {
    const path = paths[i];
    let made = this.dirs.get(path);
    if (!made) {
      const refused2 = () => new SyncError("folderNotCreated", [
        decodeURIComponent(path.slice(0, -1))
      ]);
      made = (async () => {
        if (await this.folder(path)) return;
        if (i === 0) throw refused2();
        await this.ensure(paths, i - 1);
        if (!await this.folder(path)) throw refused2();
      })();
      this.dirs.set(path, made);
      made.catch(() => this.dirs.delete(path));
    }
    return made;
  }
  /** MKCOL: whether the folder is there now. "Already there" is 405;
   *  Nutstore says 409, as for a missing parent, so a 409 is looked at. */
  async folder(path) {
    const url = `${this.config.endpoint}/${path}`;
    const res = await this.request("MKCOL", url);
    if (res.status >= 200 && res.status < 300 || res.status === 405)
      return true;
    if ([401, 403, 429, 507].includes(res.status)) require2(res);
    return this.isFolder(url);
  }
  async isFolder(url) {
    const res = await this.request("PROPFIND", url, void 0, { Depth: "0" });
    return res.status === 207 || res.status === 200;
  }
  async get(key) {
    return (await this.read(key))?.bytes ?? null;
  }
  /** A file's content, and its tag as the answer gives it. */
  async read(key) {
    const res = await this.request("GET", this.target(key));
    if (res.status === 404) return null;
    require2(res);
    const bytes = await res.bytes();
    return {
      bytes,
      tag: tagOf(
        res.headers["etag"],
        bytes.length,
        res.headers["last-modified"]
      )
    };
  }
  async has(key) {
    const res = await this.request("HEAD", this.target(key));
    if (res.status === 404) return false;
    require2(res);
    return true;
  }
  async put(key, bytes) {
    await this.putTagged(key, bytes);
  }
  /** A PUT, its folders made first when they are known to be missing,
   *  else when it says one is; the new tag when the answer names it. */
  async putTagged(key, bytes) {
    const url = this.target(key);
    const dir = parentOf(key);
    if (this.dav && this.folders.has(dir) === false)
      await this.makeFolders(key);
    let res = await this.request("PUT", url, bytes);
    if (this.dav && [404, 409].includes(res.status)) {
      for (let above = dir; above; ) {
        above = parentOf(above);
        if (this.folders.known(above)) break;
        let learnt = this.learning.get(above);
        if (!learnt) {
          learnt = listFolder(this, above).catch(() => null);
          this.learning.set(above, learnt);
        }
        if (await learnt) break;
      }
      await this.makeFolders(key);
      res = await this.request("PUT", url, bytes);
    }
    require2(res);
    if (this.dav) this.folders.there(dir);
    const etag = res.headers["etag"];
    return etag ? tagOf(etag, bytes.length, void 0) : "";
  }
  /** The folders `key` goes in: from the top down where what is there is
   *  known (one MKCOL each), else from the deepest up (parents). */
  async makeFolders(key) {
    const parts = ["", ...parentOf(key).split("/").filter(Boolean)];
    const dirOf = (i2) => parts.slice(1, i2 + 1).join("/");
    let i = parts.length - 1;
    while (i >= 0 && this.folders.has(dirOf(i)) !== true) i--;
    if (i < 0) {
      i = parts.findIndex((_, j) => this.folders.has(dirOf(j)) === false) - 1;
      if (i < -1) return this.parents(key);
    }
    for (let j = i + 1; j < parts.length; j++) {
      const dir = dirOf(j);
      let made = this.making.get(dir);
      if (!made) {
        made = this.mkcol(dir, this.folders.has(dir) === false);
        if (!dir) made = made.then((ok) => ok || this.makeRoot());
        this.making.set(dir, made);
        made.then((ok) => ok || this.making.delete(dir)).catch(() => {
        });
      }
      if (!await made) return this.parents(key);
    }
  }
  /** The remote folder, refused for a missing parent: its parents first
   *  (from the deepest up), then it, as new and empty. */
  async makeRoot() {
    const parts = this.config.prefix.split("/").filter(Boolean);
    if (parts.length < 2) return false;
    const paths = parts.slice(0, -1).map(
      (_, i) => parts.slice(0, i + 1).map(encodeURIComponent).join("/") + "/"
    );
    await this.ensure(paths, paths.length - 1);
    return this.mkcol("", true);
  }
  async mkcol(dir, missing) {
    const res = await this.request(
      "MKCOL",
      dir ? `${this.folderUrl()}${encodePath(dir)}/` : this.folderUrl()
    );
    if ([401, 403, 429, 503, 507].includes(res.status)) require2(res);
    if (res.status >= 200 && res.status < 300 || res.status === 405) {
      this.folders.there(dir, missing && res.status !== 405);
      return true;
    }
    return false;
  }
  async create(key, bytes) {
    const how = providers[this.config.provider].create;
    if (how === "upload") return this.upload(key, bytes);
    if (how === "move") return this.move(key, bytes);
    let resent = false;
    const res = await this.request(
      "PUT",
      this.target(key),
      bytes,
      { "If-None-Match": "*" },
      { unsure: () => resent = true }
    );
    if (res.status === 412) return resent && this.holds(key, bytes);
    require2(res);
    return true;
  }
  /** Whether `key` holds `bytes`: a refused create, sent again, was ours. */
  async holds(key, bytes) {
    const there = await this.get(key);
    return !!there && await hash(there) === await hash(bytes);
  }
  /** Nutstore supports atomic MOVE with Overwrite:F, including its 409
   *  DuplicateName response; a conditional PUT is not portable across DAV
   *  servers. */
  async move(key, bytes) {
    const temporary = `${key}.tmp-${crypto.randomUUID()}`;
    await this.put(temporary, bytes);
    let moved = false;
    try {
      const res = await this.request(
        "MOVE",
        this.target(temporary),
        void 0,
        { Destination: this.target(key), Overwrite: "F" }
      );
      moved = res.status >= 200 && res.status < 300;
      if (res.status === 412 || res.status === 409 && await this.has(key))
        return false;
      require2(res);
      return true;
    } finally {
      if (!moved) await this.remove(temporary).catch(() => {
      });
    }
  }
  /** Qiniu's S3 address writes over a file that is there; its upload host,
   *  with an insert-only token, refuses (614). 400 is the wrong region,
   *  631 a bucket that isn't there. */
  async upload(key, bytes) {
    const { provider, region, bucket } = this.config;
    if (!relativePath(key)) throw new SyncError("invalidPath");
    const name = `${this.config.prefix}/${key}`;
    const token = await uploadToken(
      this.credentials.account,
      this.credentials.secret,
      bucket,
      name,
      Math.floor(this.now() / 1e3) + 3600
    );
    const boundary = `textus${crypto.randomUUID().replace(/-/g, "")}`;
    let resent = false;
    const res = await this.request(
      "POST",
      `https://${providers[provider].regions?.[region]}/`,
      multipart(boundary, token, name, bytes),
      { "Content-Type": `multipart/form-data; boundary=${boundary}` },
      { repeat: true, signed: false, unsure: () => resent = true }
    );
    if (res.status === 614) return resent && this.holds(key, bytes);
    if ([400, 631].includes(res.status)) throw new SyncError("invalidConfig");
    require2(res);
    return true;
  }
  async remove(key) {
    const res = await this.request(
      "DELETE",
      this.target(key),
      void 0,
      {},
      // Done the first time, a second could take another device's lock.
      { repeat: key !== LOCK && key !== PLAIN_LOCK }
    );
    if (res.status !== 404) require2(res);
  }
};
async function testConnection(store, dir = "v1/probes") {
  const key = `${dir}/${crypto.randomUUID()}`;
  const original = crypto.getRandomValues(new Uint8Array(32));
  let created = false;
  try {
    created = await refused(
      "permissionWrite",
      () => store.create(key, original)
    );
    if (!created) throw new SyncError("unsafeServer");
    if (await store.create(key, new Uint8Array([9])))
      throw new SyncError("unsafeServer");
    const read2 = await refused("permissionRead", () => store.get(key));
    if (!read2 || await hash(read2) !== await hash(original))
      throw new SyncError("unsafeServer");
  } finally {
    if (created) await refused("permissionDelete", () => store.remove(key));
  }
}
async function refused(code, run) {
  try {
    return await run();
  } catch (error) {
    if (error instanceof SyncError && error.code === "permissionError" && error.args[0] === 403)
      throw new SyncError(code);
    throw error;
  }
}

// development/cloud-sync/src/pending.ts
var KEPT2 = 2e4;
var SAVE_EVERY2 = 100;
var markerKey = (id) => `v1/pending/${id}.json`;
function parsePending(value) {
  const p = value;
  if (!p || typeof p.revision !== "string" || !Array.isArray(p.hashes))
    return null;
  return {
    revision: p.revision,
    marker: typeof p.marker === "string" ? p.marker : void 0,
    hashes: p.hashes.filter((h) => typeof h === "string")
  };
}
async function resume(store, revision, saved) {
  const last = parsePending(await saved?.load());
  if (last && last.revision === revision && (revision || last.marker && await store.has(markerKey(last.marker))))
    return last;
  return { revision, hashes: [] };
}
var PendingBlocks = class {
  constructor(store, pending, saved) {
    this.store = store;
    this.pending = pending;
    this.saved = saved;
    __publicField(this, "since", 0);
    __publicField(this, "saving", Promise.resolve());
  }
  get hashes() {
    return this.pending.hashes;
  }
  /** Before a first upload stores anything: its marker on the remote. */
  async begin() {
    if (this.pending.revision || this.pending.marker) return;
    const marker = crypto.randomUUID();
    await this.store.put(markerKey(marker), encode({}));
    this.pending.marker = marker;
  }
  stored(hash3) {
    this.pending.hashes.push(hash3);
    if (++this.since >= SAVE_EVERY2) void this.save();
  }
  /** Kept for the next run: this one stopped before publishing. */
  save() {
    if (!this.saved) return Promise.resolve();
    this.since = 0;
    const { revision, marker, hashes: hashes2 } = this.pending;
    const kept = { revision, marker, hashes: hashes2.slice(-KEPT2) };
    this.saving = this.saving.then(() => this.saved.save(kept)).catch(() => {
    });
    return this.saving;
  }
  /** Published: every block is named by the manifest now. */
  async done() {
    await this.saving;
    await this.saved?.save(null).catch(() => {
    });
    const { marker } = this.pending;
    if (marker) await this.store.remove(markerKey(marker)).catch(() => {
    });
  }
};
var pendingIn = (storage, key) => ({
  load: () => storage.get(`pending:${key}`),
  save: (pending) => storage.set(`pending:${key}`, pending)
});

// development/cloud-sync/src/lock.ts
var lockNoteIn = (storage, key) => ({
  load: () => storage.get(`lock:${key}`),
  save: (note) => storage.set(`lock:${key}`, note)
});
var CHECKED_MS = 5e3;
var RENEW_MS = 1e4;
var STALE_MS = 3 * RENEW_MS;
function parseNote(value) {
  const n = value;
  return n && typeof n.id === "string" && typeof n.startedAt === "string" && typeof n.seen === "number" ? { id: n.id, startedAt: n.startedAt, seen: n.seen } : null;
}
var same = (a, b) => !!a && new TextDecoder().decode(a) === new TextDecoder().decode(b);
var pause2 = (ms) => new Promise((done) => setTimeout(done, ms));
var RemoteLock = class {
  constructor(store, note, signal, key = LOCK) {
    this.store = store;
    this.note = note;
    this.signal = signal;
    this.key = key;
    __publicField(this, "owner", {
      id: crypto.randomUUID(),
      startedAt: (/* @__PURE__ */ new Date()).toISOString()
    });
    __publicField(this, "renew");
    __publicField(this, "bytes", () => encode(this.owner));
    __publicField(this, "checkedAt", -Infinity);
  }
  noted() {
    return this.note?.save({ ...this.owner, seen: Date.now() });
  }
  async take() {
    if (!await this.store.create(this.key, this.bytes())) {
      if (!await this.reclaim()) throw new SyncError("locked");
      if (!await this.store.create(this.key, this.bytes()))
        throw new SyncError("locked");
    }
    await this.noted()?.catch(() => {
    });
    this.renew = setInterval(
      () => void this.noted()?.catch(() => {
      }),
      RENEW_MS
    );
  }
  /** The lock this device noted removed, once the note shows its run
   *  stopped: waited for while it was renewed lately, given up on as soon
   *  as it is renewed again (that run lives, in another window). */
  async reclaim() {
    const noted = parseNote(await this.note?.load());
    if (!noted || !same(
      await this.store.get(this.key),
      encode({ id: noted.id, startedAt: noted.startedAt })
    ))
      return false;
    while (Date.now() - noted.seen <= STALE_MS) {
      await pause2(Math.min(RENEW_MS, noted.seen + STALE_MS + 1 - Date.now()));
      checkAbort(this.signal);
      const now = parseNote(await this.note?.load());
      if (now?.id !== noted.id || now.seen !== noted.seen) return false;
    }
    await this.store.remove(this.key);
    return true;
  }
  /** Throws unless the remote lock is still this run's. `recent`: a check
   *  a moment ago stands (only a person's Unlock elsewhere takes the lock,
   *  and a request saved counts on a service with a quota - Nutstore). */
  async check(recent = false) {
    if (recent && Date.now() - this.checkedAt < CHECKED_MS) return;
    this.checkedAt = -Infinity;
    if (!same(await this.store.get(this.key), this.bytes()))
      throw new SyncError("lockLost");
    this.checkedAt = Date.now();
  }
  /** Removed only while it is still this run's; the note stays when that
   *  fails, so the next run takes it back. */
  async release() {
    clearInterval(this.renew);
    await this.check(true);
    await this.store.remove(this.key);
    await this.note?.save(null);
  }
};

// development/cloud-sync/src/pool.ts
var Pool = class {
  constructor(limit, budget) {
    this.limit = limit;
    this.budget = budget;
    __publicField(this, "running", /* @__PURE__ */ new Set());
    __publicField(this, "failure", null);
    __publicField(this, "count", 0);
    __publicField(this, "bytes", 0);
    __publicField(this, "waiting", []);
  }
  check() {
    if (this.failure) throw this.failure.error;
  }
  /** A slot for `size` bytes, if one is free now. */
  tryTake(size) {
    const fits = this.count === 0 || this.count < this.limit && this.bytes + size <= this.budget;
    if (fits) {
      this.count++;
      this.bytes += size;
    }
    return fits;
  }
  /** A slot for `size` bytes, once one is free. */
  async take(size) {
    this.check();
    while (!this.tryTake(size)) {
      await new Promise((wake) => this.waiting.push(wake));
      this.check();
    }
  }
  give(size) {
    this.count--;
    this.bytes -= size;
    const waiting = this.waiting;
    this.waiting = [];
    for (const wake of waiting) wake();
  }
  /** `task` run in a slot taken for `size` bytes, given back when it ends. */
  run(size, task) {
    const run = task().catch((error) => {
      this.failure ?? (this.failure = { error });
    }).finally(() => {
      this.running.delete(run);
      this.give(size);
    });
    this.running.add(run);
  }
  /** Every task done, or the first failure. */
  async drain() {
    await this.settle();
    this.check();
  }
  /** Every started task settled, failed or not: before the lock goes. */
  async settle() {
    while (this.running.size) await Promise.race(this.running);
  }
};

// development/cloud-sync/src/history.ts
var HOUR = 36e5;
var DAY = 24 * HOUR;
var MAX_VERSIONS = 200;
var time = (iso) => iso ? Date.parse(iso) : NaN;
var retiredAt = (v) => time(v.until ?? v.at);
var emptyHistory = () => ({
  format: FORMAT,
  current: /* @__PURE__ */ Object.create(null),
  versions: /* @__PURE__ */ Object.create(null)
});
var checkOrigin = (o) => {
  if (!o || !Number.isFinite(Date.parse(o.at)) || o.device !== void 0 && (typeof o.device !== "string" || o.device.length > 64))
    throw new Error();
};
function parseHistory(raw) {
  try {
    if (raw.length > MAX_HISTORY_SIZE) throw new Error();
    const h = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(raw));
    if (h.format !== FORMAT || !h.current || Array.isArray(h.current) || !h.versions || Array.isArray(h.versions) || h.previous !== void 0 && typeof h.previous !== "string" || h.head !== void 0 && typeof h.head !== "string" || h.keep !== void 0 && (!KEEP_DAYS.includes(h.keep.days) || !Number.isFinite(time(h.keep.at))))
      throw new Error();
    for (const [path, o] of Object.entries(h.current)) {
      if (!inScope(path)) throw new Error();
      checkOrigin(o);
    }
    for (const [path, list] of Object.entries(h.versions)) {
      if (!inScope(path) || !Array.isArray(list)) throw new Error();
      for (const v of list) {
        checkEntry(v);
        checkOrigin(v);
        if (v.until !== void 0 && !Number.isFinite(time(v.until)))
          throw new Error();
      }
    }
    return h;
  } catch {
    throw new SyncError("invalidHistory");
  }
}
function retire(history, remote, next, origin) {
  const current = /* @__PURE__ */ Object.create(null);
  const versions = /* @__PURE__ */ Object.create(null);
  for (const [path, list] of Object.entries(history.versions))
    versions[path] = [...list];
  const was = (path) => history.current[path] ?? { at: remote.updatedAt || origin.at };
  for (const [path, entry2] of Object.entries(next.files))
    current[path] = remote.files[path]?.hash === entry2.hash ? was(path) : origin;
  for (const [path, entry2] of Object.entries(remote.files)) {
    if (next.files[path]?.hash === entry2.hash) continue;
    versions[path] = [
      { ...entry2, ...was(path), until: origin.at },
      ...versions[path] ?? []
    ];
  }
  return { ...history, current, versions };
}
function thin(versions, now, keepDays, cap = MAX_VERSIONS) {
  const dropped = [];
  for (const [path, list] of Object.entries(versions)) {
    const seen = /* @__PURE__ */ new Set();
    const kept = [];
    for (const v of [...list].sort((a, b) => retiredAt(b) - retiredAt(a))) {
      const at = retiredAt(v);
      const age = now - at;
      const bucket = age < DAY ? `h${Math.floor(at / HOUR)}` : `d${Math.floor(at / DAY)}`;
      const expired = keepDays !== 0 && age > keepDays * DAY;
      if (expired || seen.has(bucket) || kept.length >= cap) dropped.push(v);
      else {
        seen.add(bucket);
        kept.push(v);
      }
    }
    if (kept.length) versions[path] = kept;
    else delete versions[path];
  }
  return dropped;
}
function fit(history, limit = MAX_HISTORY_SIZE) {
  let size = encode(history).length;
  if (size <= limit) return [];
  const all = Object.entries(history.versions).flatMap(([path, list]) => list.map((v) => ({ path, v }))).sort((a, b) => retiredAt(a.v) - retiredAt(b.v));
  const dropped = [];
  for (const { path, v } of all) {
    if (size <= limit) break;
    size -= encode(v).length + 1;
    const list = history.versions[path].filter((x) => x !== v);
    if (list.length) history.versions[path] = list;
    else {
      delete history.versions[path];
      size -= encode(path).length + 3;
    }
    dropped.push(v);
  }
  if (encode(history).length > limit) throw new SyncError("tooManyFiles");
  return dropped;
}
var blocksOf = (entries, into) => {
  for (const e of entries) for (const b of e.blocks) into.add(b.hash);
  return into;
};
function unusedBlocks(candidates, next, previous, history) {
  const used = blocksOf(Object.values(next.files), /* @__PURE__ */ new Set());
  blocksOf(Object.values(previous.files), used);
  for (const list of Object.values(history.versions)) blocksOf(list, used);
  blocksOf(
    (next.trash ?? []).map((t) => t.entry),
    used
  );
  return [...blocksOf(candidates, /* @__PURE__ */ new Set())].filter((h) => !used.has(h));
}

// development/cloud-sync/src/publish.ts
async function publish(p) {
  const { store, remote, next } = p;
  const changed = !p.raw || JSON.stringify([next.files, next.trash]) !== JSON.stringify([remote.files, remote.trash ?? []]);
  if (!changed && !p.cleanupDue && !p.keep.chosen) return false;
  const stored = await store.get(HISTORY);
  const before = stored ? parseHistory(stored) : emptyHistory();
  const skipped = before.head && remote.revision && before.head !== remote.revision && before.previous !== remote.revision ? await store.get(snapshotKey(before.head)) : null;
  let history = skipped ? retire(before, parseManifest(skipped), remote, { at: remote.updatedAt }) : structuredClone(before);
  if (changed) history = retire(history, remote, next, p.origin);
  history.keep = p.keep.chosen || !before.keep ? { days: p.keep.days, at: p.origin.at } : before.keep;
  const dropped = thin(
    history.versions,
    Date.parse(p.origin.at),
    history.keep.days
  );
  dropped.push(...fit(history));
  const keepMoved = JSON.stringify(history.keep) !== JSON.stringify(before.keep);
  if (!changed && !skipped && !keepMoved && !dropped.length) {
    await p.onKeep?.(history.keep);
    return false;
  }
  next.revision = crypto.randomUUID();
  next.updatedAt = p.origin.at;
  history.previous = remote.revision || void 0;
  history.head = next.revision;
  const document = encode(next);
  if (document.length > MAX_MANIFEST_SIZE) throw new SyncError("tooManyFiles");
  parseManifest(document);
  await store.put(snapshotKey(next.revision), document);
  await p.ownLock();
  await store.put(HISTORY, encode(history));
  await p.ownLock();
  await store.put(HEAD, document);
  await p.onKeep?.(history.keep);
  const committed = await store.get(HEAD);
  if (!committed || await hash(committed) !== await hash(document))
    throw new SyncError("integrityError");
  await clean(p, before.previous, dropped, history);
  return true;
}
async function clean(p, stale, dropped, history) {
  try {
    const candidates = [...dropped];
    const old = stale && stale !== p.remote.revision ? await p.store.get(snapshotKey(stale)) : null;
    if (old) candidates.push(...Object.values(parseManifest(old).files));
    const unused = unusedBlocks(candidates, p.next, p.remote, history);
    if (!old && !unused.length) return;
    await p.ownLock();
    if (old) await p.store.remove(snapshotKey(stale));
    for (let i = 0; i < unused.length; i++) {
      if (i && i % 50 === 0) await p.ownLock();
      await p.store.remove(blockKey(unused[i]));
    }
  } catch {
  }
}

// development/cloud-sync/src/unchanged.ts
async function unchanged(options, files) {
  const { local, store, base } = options;
  if (!base.revision || options.cleanupDue || options.keep.chosen) return null;
  const parked = base.parked ?? {};
  const ours = Object.entries(files).filter(
    ([path, e]) => local.wants(path) && parked[path] !== e.hash
  );
  if (ours.length !== Object.keys(base.files).length || ours.some(([path, entry2]) => base.files[path] !== entry2.hash))
    return null;
  try {
    const raw = await store.get(HEAD);
    const remote = raw && parseManifest(raw);
    if (!remote || remote.revision !== base.revision) return null;
    local.limitRemote?.(remote.files);
    const theirs = Object.entries(remote.files).filter(([p]) => local.wants(p));
    if (theirs.length !== ours.length || theirs.some(([path, entry2]) => base.files[path] !== entry2.hash))
      return null;
  } catch {
    return null;
  }
  return {
    uploaded: 0,
    downloaded: 0,
    removed: 0,
    moved: 0,
    conflicts: [],
    deferred: [],
    notTrashed: [],
    unchanged: ours.length
  };
}

// development/cloud-sync/src/engine.ts
var TRANSFERS = /* @__PURE__ */ new Set(["download", "conflict", "upload"]);
async function download(store, entry2, signal) {
  const bytes = new Uint8Array(entry2.size);
  let offset = 0;
  for (const block of entry2.blocks) {
    checkAbort(signal);
    const chunk = await store.get(blockKey(block.hash));
    if (!chunk || chunk.length !== block.size || await hash(chunk) !== block.hash)
      throw new SyncError("integrityError");
    bytes.set(chunk, offset);
    offset += chunk.length;
  }
  if (await hash(bytes) !== entry2.hash) throw new SyncError("integrityError");
  return bytes;
}
async function upload(store, entry2, bytes, known, signal, onStored = () => {
}) {
  let offset = 0;
  for (const block of entry2.blocks) {
    checkAbort(signal);
    let stored = known.get(block.hash);
    if (!stored) {
      const hashed = block.hash;
      stored = putBlock(
        store,
        hashed,
        bytes.subarray(offset, offset + block.size)
      ).then(() => onStored(hashed));
      known.set(block.hash, stored);
    }
    await stored;
    offset += block.size;
  }
}
async function putBlock(store, hashed, bytes) {
  await store.put(blockKey(hashed), bytes);
}
async function synchronize(options) {
  const { local, store, signal } = options;
  const progress = options.progress ?? (() => {
  });
  checkAbort(signal);
  await local.check();
  progress("scanning", 0, 0);
  const files = await local.scan();
  checkScanned(files, options.base, local);
  checkAbort(signal);
  const idle = await unchanged(options, files);
  if (idle) return idle;
  checkAbort(signal);
  progress("locking", 0, 0);
  const lock = new RemoteLock(store, options.lockNote, signal);
  await lock.take();
  const ownLock = () => lock.check();
  let completed = false;
  let blocks2;
  const pool = new Pool(options.parallel ?? 4, TRANSFER_BYTES);
  const fetching = /* @__PURE__ */ new Map();
  try {
    await ownLock();
    const raw = await store.get(HEAD);
    const remote = raw ? parseManifest(raw) : {
      format: FORMAT,
      revision: "",
      updatedAt: "",
      files: /* @__PURE__ */ Object.create(null)
    };
    local.limitRemote?.(remote.files);
    for (const path in files) if (!local.wants(path)) delete files[path];
    if (!raw && (Object.keys(options.base.files).length || Object.keys(options.base.parked ?? {}).length))
      throw new SyncError("remoteMissing");
    const now = new Date(store.now?.() ?? Date.now());
    const cutoff = now.getTime() - TRASH_DAYS * 864e5;
    const next = {
      ...remote,
      files: { ...remote.files },
      trash: (remote.trash ?? []).filter(
        (t) => Date.parse(t.deletedAt) > cutoff
      )
    };
    const ours = (from) => Object.fromEntries(
      Object.entries(from).filter(([path]) => local.wants(path))
    );
    const lastSynced = { ...options.base.parked, ...options.base.files };
    const base = {
      format: FORMAT,
      files: Object.fromEntries(
        Object.entries(lastSynced).filter(
          ([path]) => local.wants(path) && (path in options.base.files || path in files)
        )
      )
    };
    const parked = Object.fromEntries(
      Object.entries(lastSynced).filter(([path]) => !local.wants(path))
    );
    if (Object.keys(parked).length) base.parked = parked;
    const known = /* @__PURE__ */ new Map();
    for (const entry2 of Object.values(remote.files))
      for (const block of entry2.blocks)
        known.set(block.hash, Promise.resolve());
    blocks2 = new PendingBlocks(
      store,
      await resume(store, remote.revision, options.pending),
      options.pending
    );
    for (const hashed of blocks2.hashes) known.set(hashed, Promise.resolve());
    let begun;
    const result = {
      uploaded: 0,
      downloaded: 0,
      removed: 0,
      moved: 0,
      conflicts: [],
      deferred: [],
      notTrashed: [],
      unchanged: 0
    };
    const ourBase = { ...base.files };
    const actions = plan(files, ours(remote.files), ourBase);
    checkDeletions(
      actions,
      files,
      remote.files,
      ourBase,
      options.allowDeletions
    );
    const names = new Map(
      Object.keys(remote.files).map((p) => [
        p.normalize("NFC").toLowerCase(),
        p
      ])
    );
    for (const a of actions) {
      const folded = a.path.normalize("NFC").toLowerCase();
      if (names.has(folded) && names.get(folded) !== a.path)
        throw new SyncError("caseCollision");
      names.set(folded, a.path);
    }
    const keepRemote = async (path, entry2, bytes) => {
      const candidate = conflictPath(path, entry2.hash);
      let target = candidate;
      for (let attempt = 0; attempt < 4; attempt++) {
        const existing = await local.read(target);
        const remoteExisting = next.files[target];
        const collision = names.get(target.normalize("NFC").toLowerCase());
        if ((!collision || collision === target) && (!remoteExisting || remoteExisting.hash === entry2.hash) && (existing ? await hash(existing) === entry2.hash : await local.apply(target, bytes, null) === true)) {
          next.files[target] = entry2;
          base.files[target] = entry2.hash;
          names.set(target.normalize("NFC").toLowerCase(), target);
          result.conflicts.push(target);
          return;
        }
        const dot = candidate.lastIndexOf(".");
        target = `${candidate.slice(0, dot)}-${crypto.randomUUID()}${candidate.slice(dot)}`;
      }
      throw new SyncError("localChanged");
    };
    const done = /* @__PURE__ */ new Set();
    for (const [to, from] of moves(actions, files, remote.files, ourBase)) {
      checkAbort(signal);
      await local.check();
      if (!await local.move(from, to, files[from].hash)) continue;
      delete base.files[from];
      base.files[to] = files[from].hash;
      done.add(from).add(to);
      result.moved++;
    }
    let ahead = 0;
    const fetchAhead = (from) => {
      for (ahead = Math.max(ahead, from); ahead < actions.length; ahead++) {
        const { path, kind } = actions[ahead];
        if (done.has(path) || !TRANSFERS.has(kind)) continue;
        if (options.stop?.()) return;
        if (kind !== "download" || files[path]) return;
        if (!pool.tryTake(remote.files[path].size)) return;
        const bytes = download(store, remote.files[path], signal);
        bytes.catch(() => {
        });
        fetching.set(path, bytes);
      }
    };
    const fetched = async (path, entry2) => {
      let bytes = fetching.get(path);
      if (!bytes) {
        await pool.take(entry2.size);
        bytes = download(store, entry2, signal);
        fetching.set(path, bytes);
      }
      try {
        return await bytes;
      } finally {
        fetching.delete(path);
        pool.give(entry2.size);
      }
    };
    let reached = 0, sending = 0;
    let left = actions.filter(
      (a) => TRANSFERS.has(a.kind) && !done.has(a.path)
    ).length;
    const report = () => progress("transferring", reached - sending, actions.length);
    for (let i = 0; i < actions.length; i++) {
      fetchAhead(i);
      checkAbort(signal);
      await local.check();
      const { path, kind } = actions[i];
      reached = i;
      report();
      const l = files[path], r = remote.files[path];
      if (done.has(path)) continue;
      if (TRANSFERS.has(kind)) {
        if (options.stop?.() && !fetching.has(path)) {
          result.paused = [actions.length - left, actions.length];
          break;
        }
        left--;
      }
      if (kind === "equal") {
        base.files[path] = l.hash;
        result.unchanged++;
        continue;
      }
      if (kind === "forget") {
        delete base.files[path];
        continue;
      }
      if (kind === "deleteRemote") {
        delete next.files[path];
        delete base.files[path];
        result.removed++;
        continue;
      }
      if (kind === "deleteLocal") {
        const removed = await local.remove(path, l.hash);
        if (removed === true) {
          delete base.files[path];
          result.removed++;
        } else if (removed === "refused") result.notTrashed.push(path);
        else result.deferred.push(path);
        continue;
      }
      if (kind === "download" || kind === "conflict") {
        const bytes = await fetched(path, r);
        checkAbort(signal);
        const applied = kind === "download" && await local.apply(path, bytes, l?.hash ?? null);
        if (applied === "deferred") {
          result.deferred.push(path);
          continue;
        }
        if (applied === true) {
          base.files[path] = r.hash;
          result.downloaded++;
          continue;
        }
        if (applied === false && kind === "download" && l) {
          const gone = await local.remove(path, l.hash);
          if (gone === "deferred" || gone === "refused") {
            result[gone === "refused" ? "notTrashed" : "deferred"].push(path);
            continue;
          }
          const placed = gone && await local.apply(path, bytes, null);
          if (placed === true) {
            base.files[path] = r.hash;
            result.downloaded++;
            continue;
          }
          if (gone || isObsidianSetting(path)) {
            result.deferred.push(path);
            continue;
          }
        }
        await keepRemote(path, r, bytes);
        if (kind === "download" && !l) {
          result.deferred.push(path);
          continue;
        }
      }
      if (!l) {
        result.deferred.push(path);
        continue;
      }
      await pool.take(l.size);
      const current = await local.read(path);
      if (!current || await hash(current) !== l.hash) {
        pool.give(l.size);
        result.deferred.push(path);
        continue;
      }
      sending++;
      pool.run(l.size, async () => {
        try {
          await (begun ?? (begun = blocks2.begin()));
          await upload(
            store,
            l,
            current,
            known,
            signal,
            (hashed) => blocks2.stored(hashed)
          );
          next.files[path] = l;
          base.files[path] = l.hash;
          result.uploaded++;
        } finally {
          sending--;
          report();
        }
      });
    }
    reached = result.paused ? reached : actions.length;
    await pool.drain();
    checkAbort(signal);
    await local.check();
    await ownLock();
    progress("publishing", actions.length, actions.length);
    next.trash = next.trash.slice(-MAX_TRASH);
    await publish({
      store,
      raw,
      remote,
      next,
      origin: {
        at: new Date(store.now?.() ?? Date.now()).toISOString(),
        device: options.device
      },
      keep: options.keep,
      onKeep: options.onKeep,
      cleanupDue: options.cleanupDue ?? false,
      ownLock: () => lock.check(true)
    });
    await blocks2.done();
    if (!result.deferred.length && !result.notTrashed.length && !result.paused && next.revision)
      base.revision = next.revision;
    await options.saveBase(base);
    completed = true;
    return result;
  } finally {
    await Promise.allSettled([pool.settle(), ...fetching.values()]);
    if (!completed) await blocks2?.save();
    try {
      await lock.release();
    } catch {
      if (completed) throw new SyncError("unlockFailed");
    }
  }
}

// development/cloud-sync/src/history-host.ts
var LABELS = {
  macos: "Mac",
  windows: "Windows",
  linux: "Linux",
  ios: "iOS",
  android: "Android"
};
async function deviceName(ctx, api) {
  const saved = await ctx.storage.global.get("device");
  if (typeof saved === "string") return saved;
  const name = `${LABELS[api.env.platform] ?? api.env.platform} ${crypto.randomUUID().slice(0, 4)}`;
  await ctx.storage.global.set("device", name);
  return name;
}
async function restoreInto(local, store, { path, version }) {
  const bytes = await download(store, version);
  const current = await local.read(path);
  const now = current ? await hash(current) : null;
  const head = await store.get(HEAD);
  const synced = head ? parseManifest(head).files[path]?.hash : void 0;
  if (now === (synced ?? null) && await local.apply(path, bytes, now) === true)
    return;
  for (const tag of [version.hash, crypto.randomUUID()]) {
    if (await local.apply(beside(path, tag), bytes, null) === true) return;
  }
  throw new SyncError("localWriteError", [path]);
}
async function read(store) {
  const head = await store.get(HEAD);
  const stored = await store.get(HISTORY);
  return {
    files: head ? parseManifest(head).files : {},
    history: stored ? parseHistory(stored) : emptyHistory()
  };
}
var row = (v) => ({
  hash: v.hash,
  size: v.size,
  at: v.at,
  until: v.until,
  device: v.device ?? ""
});
function registerHistory(api, source) {
  const relative = (root, path) => path.startsWith(root) ? path.slice(root.length).replace(/^[/\\]/, "") : path;
  async function list(path, menu) {
    const { files, history } = await read((await source.remote()).store);
    if (path)
      return {
        path,
        menu,
        current: files[path] ? { size: files[path].size, ...history.current[path] } : null,
        versions: (history.versions[path] ?? []).map(row)
      };
    const deleted = Object.entries(history.versions).filter(([p]) => !files[p]).map(([p, list2]) => ({ path: p, ...row(list2[0]) })).sort((a, b) => retiredAt(b) - retiredAt(a));
    return { path: null, deleted };
  }
  async function version(path, wanted) {
    const { store } = await source.remote();
    const { history } = await read(store);
    const v = history.versions[path]?.find((x) => x.hash === wanted);
    if (!v) throw new SyncError("versionGone");
    return { store, v };
  }
  async function preview(path, wanted) {
    const { store, v } = await version(path, wanted);
    if (v.size > 512 * 1024) return { binary: true };
    try {
      const text = new TextDecoder("utf-8", { fatal: true }).decode(
        await download(store, v)
      );
      return { text };
    } catch {
      return { binary: true };
    }
  }
  const resolve = (view, state) => {
    const opened = state;
    const path = opened?.path?.replace(/\\/g, "/") ?? null;
    const reply = (m) => void view.postMessage(m).catch(() => {
    });
    view.onDidReceiveMessage(async (raw) => {
      const m = raw;
      try {
        if (m.type === "ready" || m.type === "open")
          reply({
            type: "list",
            // Opened on a file; "open" names another, or none (deleted).
            ...await list(
              m.type === "ready" ? path : m.path ?? null,
              !!opened?.menu
            )
          });
        else if (m.type === "preview" && m.path && m.hash)
          reply({
            type: "preview",
            hash: m.hash,
            ...await preview(m.path, m.hash)
          });
        else if (m.type === "restore" && m.path && m.hash) {
          const { v } = await version(m.path, m.hash);
          const failed = await source.operation("sync", {
            path: m.path,
            version: v
          });
          if (failed) throw new SyncError(failed);
          reply({ type: "restored", path: m.path });
        }
      } catch (e) {
        const code = e instanceof SyncError ? e.code : "unknownError";
        reply({ type: "error", message: api.l10n.t(code) });
      }
    });
    return source.page("history.html").then((html) => {
      view.html = html;
    });
  };
  const offer = api.history;
  const relOf = async (path) => {
    const root = await api.files.root();
    return root ? relative(root.replace(/\\/g, "/"), path.replace(/\\/g, "/")) : null;
  };
  const offered = offer ? [
    offer.registerSource("versions", {
      label: api.l10n.t("name"),
      versions: async (path) => {
        const rel = await relOf(path);
        if (!rel) return [];
        let store;
        try {
          store = (await source.remote()).store;
        } catch (e) {
          if (e instanceof SyncError && e.code === "historyPlain")
            return [];
          throw e;
        }
        const { history } = await read(store);
        return (history.versions[rel] ?? []).map((v) => ({
          id: v.hash,
          at: v.until ?? v.at,
          author: v.device || void 0
        }));
      },
      read: async (path, hash3) => {
        const rel = await relOf(path);
        if (!rel) return null;
        const shown = await preview(rel, hash3);
        return "text" in shown ? shown.text ?? null : null;
      }
    })
  ] : [];
  return [
    ...offered,
    api.views.registerWebview(`${ID}.history`, {
      resolve: (view, context) => resolve(view, context?.state)
    }),
    api.commands.register(`${ID}.history`, async (path) => {
      const root = await api.files.root();
      const menu = typeof path !== "string" && source.phone;
      const file = typeof path === "string" ? path : menu ? (await api.layout.activeTab())?.path : null;
      const inFolder = file && root ? relative(root, file) : null;
      const rel = inFolder !== file ? inFolder : null;
      await api.layout.openView(`${ID}.history`, {
        title: rel ? api.l10n.t("historyOf", rel.split("/").pop()) : api.l10n.t("deletedFiles"),
        state: { path: rel, menu }
      });
    })
  ];
}

// development/cloud-sync/src/plain-state.ts
var emptyPlainBase = () => ({
  format: PLAIN_FORMAT,
  files: /* @__PURE__ */ Object.create(null)
});
var isKnown = (k) => !!k && typeof k.hash === "string" && /^[a-f0-9]{64}$/.test(k.hash) && typeof k.tag === "string" && k.tag.length <= 512;
function knownMap(value) {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new Error();
  const out = /* @__PURE__ */ Object.create(null);
  for (const [path, k] of Object.entries(value)) {
    if (!inScope(path) || !isKnown(k)) throw new Error();
    out[path] = { hash: k.hash, tag: k.tag };
  }
  return out;
}
function parsePlainBase(raw) {
  if (raw == null) return emptyPlainBase();
  try {
    const b = raw;
    if (b.format !== PLAIN_FORMAT) throw new Error();
    const base = { format: PLAIN_FORMAT, files: knownMap(b.files) };
    if (b.parked) base.parked = knownMap(b.parked);
    if (b.unfinished === true) base.unfinished = true;
    return base;
  } catch {
    throw new SyncError("invalidBase");
  }
}
function parsePlainState(raw) {
  if (!raw || raw.length > MAX_MANIFEST_SIZE) return null;
  try {
    const value = JSON.parse(new TextDecoder().decode(raw));
    if (value?.format !== PLAIN_FORMAT) return null;
    return { format: PLAIN_FORMAT, files: knownMap(value.files) };
  } catch {
    return null;
  }
}
var encodeState = (state) => encode(state);

// development/cloud-sync/src/plain-store.ts
async function refusePlainFolder(raw) {
  if (await raw.has(PLAIN_STATE)) throw new SyncError("remoteHoldsPlain");
}
async function openPlainStore(raw) {
  const head = await raw.get(HEAD);
  if (!head) await refusePlainFolder(raw);
  let format;
  try {
    format = head && JSON.parse(new TextDecoder().decode(head))?.format;
  } catch {
    format = void 0;
  }
  if (format === ENCRYPTION_FORMAT || await raw.has(ENCRYPTED_HEAD))
    throw new SyncError("remoteEncrypted");
  return raw;
}

// development/cloud-sync/src/encrypted-store.ts
var ENCRYPTED_HEAD = "v2/head.bin";
var EncryptedStore = class {
  constructor(raw, cipher, fingerprint) {
    this.raw = raw;
    this.cipher = cipher;
    this.fingerprint = fingerprint;
  }
  now() {
    return this.raw.now?.() ?? Date.now();
  }
  async verifyDescriptor() {
    const descriptor = await this.raw.get(HEAD);
    if (!descriptor) throw new SyncError("encryptionMetadataMissing");
    if (await hash(encode(parseEncryptionMetadata(descriptor))) !== this.fingerprint)
      throw new SyncError("encryptionChanged");
  }
  async physical(key) {
    if (key === LOCK) return LOCK;
    if (key === HEAD) return ENCRYPTED_HEAD;
    if (key === HISTORY) return "v2/history.bin";
    if (/^v1\/blocks\/[a-f0-9]{2}\/[a-f0-9]{64}$/.test(key)) {
      const id = await this.cipher.name(key);
      return `v2/blocks/${id.slice(0, 2)}/${id}`;
    }
    const snapshot = /^v1\/snapshots\/([0-9a-f-]{36})\.json$/.exec(key);
    if (snapshot) return `v2/snapshots/${snapshot[1]}.bin`;
    const probe = /^v1\/probes\/([0-9a-f-]{36})$/.exec(key);
    if (probe) return `v2/probes/${probe[1]}.bin`;
    const pending = /^v1\/pending\/([0-9a-f-]{36})\.json$/.exec(key);
    if (pending) return `v2/pending/${pending[1]}.bin`;
    throw new SyncError("invalidPath");
  }
  async get(key) {
    if (key === HEAD) await this.verifyDescriptor();
    const raw = await this.raw.get(await this.physical(key));
    return raw && key !== LOCK ? this.cipher.open(key, raw) : raw;
  }
  async has(key) {
    return this.raw.has(await this.physical(key));
  }
  async put(key, value) {
    if (key === LOCK) throw new SyncError("invalidPath");
    if (key === HEAD) await this.verifyDescriptor();
    await this.raw.put(
      await this.physical(key),
      await this.cipher.seal(key, value)
    );
  }
  async create(key, value) {
    return this.raw.create(
      await this.physical(key),
      key === LOCK ? value : await this.cipher.seal(key, value)
    );
  }
  async remove(key) {
    await this.raw.remove(await this.physical(key));
  }
};
async function openEncryptedStore(raw, password, options = {}) {
  validatePassword(password);
  checkAbort(options.signal);
  const existing = await raw.get(HEAD);
  if (existing) {
    const unlocked = await unlockEncryption(existing, password, options.pin);
    checkAbort(options.signal);
    return new EncryptedStore(raw, unlocked.cipher, unlocked.fingerprint);
  }
  if (options.pin || await raw.has(ENCRYPTED_HEAD))
    throw new SyncError("encryptionMetadataMissing");
  await refusePlainFolder(raw);
  await testConnection(raw);
  checkAbort(options.signal);
  const owner = encode({
    id: crypto.randomUUID(),
    startedAt: (/* @__PURE__ */ new Date()).toISOString()
  });
  if (!await raw.create(LOCK, owner)) throw new SyncError("locked");
  const ownLock = async () => {
    const current = await raw.get(LOCK);
    if (!current || current.length !== owner.length || owner.some((b, i) => b !== current[i]))
      throw new SyncError("lockLost");
  };
  let completed = false;
  try {
    await ownLock();
    checkAbort(options.signal);
    const appeared = await raw.get(HEAD);
    const unlocked = appeared ? await unlockEncryption(appeared, password, options.pin) : await newEncryption(password);
    checkAbort(options.signal);
    await ownLock();
    if (!appeared) {
      if (!await raw.create(HEAD, encode(unlocked.metadata)))
        throw new SyncError("lockLost");
      const written = await raw.get(HEAD);
      if (!written) throw new SyncError("encryptionMetadataMissing");
      await unlockEncryption(written, password, unlocked.fingerprint);
    }
    completed = true;
    return new EncryptedStore(raw, unlocked.cipher, unlocked.fingerprint);
  } finally {
    try {
      await ownLock();
      await raw.remove(LOCK);
    } catch {
      if (completed) throw new SyncError("unlockFailed");
    }
  }
}

// development/cloud-sync/src/plain-sync.ts
var entry = (hashed, size) => ({
  hash: hashed,
  size,
  blocks: []
});
var parentOf2 = (path) => path.slice(0, Math.max(0, path.lastIndexOf("/")));
async function syncPlain(o) {
  const { local, remote, signal } = o;
  const progress = o.progress ?? (() => {
  });
  checkAbort(signal);
  await local.check();
  progress("scanning", 0, 0);
  const files = await local.scan();
  const lastSynced = { ...o.base.parked, ...o.base.files };
  checkScanned(files, { format: FORMAT, files: hashes(o.base.files) }, local);
  checkAbort(signal);
  const look = changedHere(o, files, lastSynced) ? null : await survey(o, files, lastSynced, {});
  if (look && Object.keys(lastSynced).length && !look.unknown.size && Object.keys(look.base).length === Object.keys(o.base.files).length && look.actions.every((a) => a.kind === "equal"))
    return {
      uploaded: 0,
      downloaded: 0,
      removed: 0,
      moved: 0,
      conflicts: [],
      deferred: [],
      notTrashed: [],
      unchanged: look.actions.length
    };
  checkAbort(signal);
  progress("locking", 0, 0);
  const lock = new RemoteLock(remote, o.lockNote, signal, PLAIN_LOCK);
  await lock.take();
  let completed = false;
  let finishedSoFar;
  const pool = new Pool(o.parallel ?? 4, TRANSFER_BYTES);
  try {
    const rawState = await remote.get(PLAIN_STATE);
    if (!rawState) {
      if (Object.keys(lastSynced).length && !o.base.unfinished)
        throw new SyncError("remoteMissing");
      if (await remote.has(HEAD) || await remote.has(ENCRYPTED_HEAD))
        throw new SyncError("remoteHoldsChunks");
    }
    const state = parsePlainState(rawState)?.files ?? {};
    const { listing, stats, base, parked, unknown, remoteFiles, actions } = await survey(o, files, lastSynced, state, look?.listing);
    const result = {
      uploaded: 0,
      downloaded: 0,
      removed: 0,
      moved: 0,
      conflicts: [],
      deferred: [],
      notTrashed: [],
      unchanged: 0
    };
    const next = { ...base };
    finishedSoFar = { format: PLAIN_FORMAT, files: next };
    if (Object.keys(parked).length) finishedSoFar.parked = parked;
    if (!rawState) finishedSoFar.unfinished = true;
    const deleted = /* @__PURE__ */ new Set();
    const untagged = /* @__PURE__ */ new Map();
    const record = (path, hashed, tag, size = -1) => {
      next[path] = { hash: hashed, tag };
      if (!tag && size >= 0) untagged.set(path, size);
      else untagged.delete(path);
    };
    const done = /* @__PURE__ */ new Set();
    const gone = /* @__PURE__ */ new Map();
    for (const a of actions)
      if (a.kind === "deleteRemote") gone.set(remoteFiles[a.path].hash, a.path);
    for (const a of actions) {
      const from = files[a.path] && gone.get(files[a.path].hash);
      if (a.kind !== "upload" || !from || stats.has(a.path) || base[a.path])
        continue;
      checkAbort(signal);
      if (!await remote.rename(from, a.path)) continue;
      gone.delete(files[a.path].hash);
      record(a.path, files[a.path].hash, "", files[a.path].size);
      delete next[from];
      deleted.add(from);
      done.add(from).add(a.path);
      result.moved++;
    }
    const upload2 = async (path) => {
      const l = files[path];
      const current = await local.read(path);
      if (!current || await hash(current) !== l.hash) {
        result.deferred.push(path);
        return;
      }
      const stat = await remote.write(path, current);
      record(path, l.hash, stat?.tag ?? "", current.length);
      result.uploaded++;
    };
    const keepRemote = async (path, hashed, bytes) => {
      const candidate = conflictPath(path, hashed);
      let target = candidate;
      for (let attempt = 0; attempt < 4; attempt++) {
        const existing = await local.read(target);
        const there = stats.get(target);
        if ((!there || next[target]?.hash === hashed) && (existing ? await hash(existing) === hashed : await local.apply(target, bytes, null) === true)) {
          const stat = await remote.write(target, bytes);
          record(target, hashed, stat?.tag ?? "", bytes.length);
          result.conflicts.push(target);
          return;
        }
        const dot = candidate.lastIndexOf(".");
        target = `${candidate.slice(0, dot)}-${crypto.randomUUID()}${candidate.slice(dot)}`;
      }
      throw new SyncError("localChanged");
    };
    const fetchAndApply = async (path, planned) => {
      const l = files[path];
      const got = await remote.read(path);
      if (!got) {
        result.deferred.push(path);
        return;
      }
      const hashed = await hash(got.bytes);
      const tag = got.tag || stats.get(path).tag;
      const kind = unknown.has(path) ? decide(path, l?.hash, hashed, base[path]?.hash) : planned;
      if (kind === "equal") {
        record(path, hashed, tag);
        result.unchanged++;
        return;
      }
      if (kind === "upload") return upload2(path);
      if (kind === "download") {
        const applied = await local.apply(path, got.bytes, l?.hash ?? null);
        if (applied === "deferred") {
          result.deferred.push(path);
          return;
        }
        if (applied === true) {
          record(path, hashed, tag);
          result.downloaded++;
          return;
        }
        if (l) {
          const trashed = await local.remove(path, l.hash);
          if (trashed === "deferred" || trashed === "refused") {
            result[trashed === "refused" ? "notTrashed" : "deferred"].push(
              path
            );
            return;
          }
          if (trashed && await local.apply(path, got.bytes, null) === true) {
            record(path, hashed, tag);
            result.downloaded++;
            return;
          }
          if (trashed || isObsidianSetting(path)) {
            result.deferred.push(path);
            return;
          }
        }
      }
      await keepRemote(path, hashed, got.bytes);
      if (!l) result.deferred.push(path);
      else await upload2(path);
    };
    let finished = 0;
    const report = () => progress("transferring", finished, actions.length);
    let left = actions.filter(
      (a) => a.kind !== "equal" && a.kind !== "forget" && !done.has(a.path)
    ).length;
    for (const { path, kind } of actions) {
      checkAbort(signal);
      await local.check();
      report();
      if (done.has(path)) {
        finished++;
        continue;
      }
      const l = files[path];
      if (kind !== "equal" && kind !== "forget") {
        if (o.stop?.()) {
          result.paused = [actions.length - left, actions.length];
          break;
        }
        left--;
      }
      if (kind === "equal") {
        record(path, l.hash, stats.get(path).tag);
        result.unchanged++;
      } else if (kind === "forget") delete next[path];
      else if (kind === "deleteRemote") {
        await remote.remove(path);
        delete next[path];
        deleted.add(path);
        result.removed++;
      } else if (kind === "deleteLocal") {
        const removed = await local.remove(path, l.hash);
        if (removed === true) {
          delete next[path];
          result.removed++;
        } else if (removed === "refused") result.notTrashed.push(path);
        else result.deferred.push(path);
      } else {
        const size = kind === "upload" ? l.size : stats.get(path).size;
        await pool.take(size);
        pool.run(size, async () => {
          try {
            if (kind === "upload") await upload2(path);
            else await fetchAndApply(path, kind);
          } finally {
            finished++;
            report();
          }
        });
        continue;
      }
      finished++;
    }
    await pool.drain();
    checkAbort(signal);
    await local.check();
    progress("publishing", actions.length, actions.length);
    for (const [path, stat] of await remote.tagsOf([...untagged.keys()]))
      if (stat.size === untagged.get(path) && next[path])
        next[path] = { ...next[path], tag: stat.tag };
    const added = Object.keys(next).filter((p) => !listing.files.has(p));
    if (!result.paused)
      await removeEmptied(remote, listing.entries, deleted, added);
    const nextState = {};
    for (const [path, stat] of listing.files) {
      const known = state[path];
      if (known && stat.tag && known.tag === stat.tag) nextState[path] = known;
    }
    for (const path of Object.keys(next))
      if (next[path].tag) nextState[path] = next[path];
    for (const path of deleted) delete nextState[path];
    if (!rawState || JSON.stringify(sorted(nextState)) !== JSON.stringify(sorted(state))) {
      await lock.check();
      await remote.put(
        PLAIN_STATE,
        encodeState({ format: PLAIN_FORMAT, files: sorted(nextState) })
      );
    }
    const saved = { format: PLAIN_FORMAT, files: next };
    if (Object.keys(parked).length) saved.parked = parked;
    await o.saveBase(saved);
    completed = true;
    return result;
  } finally {
    await pool.settle();
    if (!completed && finishedSoFar)
      await o.saveBase(finishedSoFar).catch(() => {
      });
    try {
      await lock.release();
    } catch {
      if (completed) throw new SyncError("unlockFailed");
    }
  }
}
function changedHere(o, files, lastSynced) {
  if (!Object.keys(lastSynced).length || o.base.unfinished) return true;
  const { local } = o;
  for (const path in files)
    if (local.wants(path) && o.base.files[path]?.hash !== files[path].hash)
      return true;
  for (const path in o.base.files)
    if (local.wants(path) && !(path in files)) return true;
  return false;
}
async function survey(o, files, lastSynced, state, listed) {
  const { local, remote, signal } = o;
  const listing = listed ?? await remote.list((dir) => local.enters?.(dir) ?? descend(dir), signal);
  const sizes = {};
  for (const [path, stat] of listing.files)
    if (inScope(path)) sizes[path] = entry("", stat.size);
  local.limitRemote?.(sizes);
  for (const path in files) if (!local.wants(path)) delete files[path];
  const stats = new Map(
    [...listing.files].filter(([p]) => inScope(p) && local.wants(p))
  );
  const base = {};
  const parked = {};
  for (const [path, known] of Object.entries(lastSynced)) {
    if (!local.wants(path)) parked[path] = known;
    else if (path in o.base.files || path in files) base[path] = known;
  }
  const unknown = /* @__PURE__ */ new Set();
  const remoteFiles = {};
  for (const [path, stat] of stats) {
    const seen = [base[path], state[path]].find(
      (k) => k && stat.tag && k.tag === stat.tag
    );
    if (!seen) unknown.add(path);
    remoteFiles[path] = entry(seen?.hash ?? `?${stat.tag}`, stat.size);
  }
  const baseHashes = hashes(base);
  const actions = plan(files, remoteFiles, baseHashes);
  checkDeletions(actions, files, remoteFiles, baseHashes, o.allowDeletions);
  checkCase(actions, [...listing.files.keys()]);
  return { listing, stats, base, parked, unknown, remoteFiles, actions };
}
function hashes(known) {
  return Object.fromEntries(Object.entries(known).map(([p, k]) => [p, k.hash]));
}
function sorted(record) {
  return Object.fromEntries(
    Object.entries(record).sort(([a], [b]) => a < b ? -1 : 1)
  );
}
function checkCase(actions, remotePaths) {
  const names = new Map(
    remotePaths.map((p) => [p.normalize("NFC").toLowerCase(), p])
  );
  for (const a of actions) {
    const folded = a.path.normalize("NFC").toLowerCase();
    if (names.has(folded) && names.get(folded) !== a.path)
      throw new SyncError("caseCollision");
    names.set(folded, a.path);
  }
}
async function removeEmptied(remote, entries, deleted, added) {
  const count = new Map(entries);
  const change = (dir, by) => {
    if (count.has(dir)) count.set(dir, count.get(dir) + by);
  };
  for (const path of added) {
    let dir = parentOf2(path);
    while (dir && !count.has(dir)) dir = parentOf2(dir);
    change(dir, 1);
  }
  for (const path of deleted) change(parentOf2(path), -1);
  const dirs = [...count.keys()].filter(Boolean).sort((a, b) => b.split("/").length - a.split("/").length);
  for (const dir of dirs) {
    if (count.get(dir) > 0 || !entries.get(dir)) continue;
    try {
      await remote.removeFolder(dir);
      change(parentOf2(dir), -1);
    } catch {
    }
  }
}

// development/cloud-sync/src/plain-remote.ts
var PlainStore = class {
  constructor(store) {
    this.store = store;
  }
  now() {
    return this.store.now();
  }
  get(key) {
    return this.store.get(key);
  }
  has(key) {
    return this.store.has(key);
  }
  put(key, bytes) {
    return this.store.put(key, bytes);
  }
  create(key, bytes) {
    return this.store.create(key, bytes);
  }
  remove(key) {
    return this.store.remove(key);
  }
  read(path) {
    return this.store.read(path);
  }
  async list(enters, signal) {
    const listing = { files: /* @__PURE__ */ new Map(), entries: /* @__PURE__ */ new Map() };
    if (this.store.dav) await this.listDav(listing, enters, signal);
    else await this.listS3(listing, enters, signal);
    return listing;
  }
  /** One PROPFIND (Depth: 1) a folder: Nutstore, nginx and others refuse
   *  an infinite depth. Pages its answer names (Link: next) are read too. */
  async listDav(listing, enters, signal) {
    const folders = [""];
    let count = 0;
    while (folders.length) {
      checkAbort(signal);
      const dir = folders.shift();
      const listed = await listFolder(this.store, dir, () => {
        if (++count > MAX_FILES) throw new SyncError("tooManyFiles");
      });
      if (!listed && !dir) return;
      if (!listed) throw new SyncError("httpError", [404]);
      for (const name of listed.folders) {
        const path = dir ? `${dir}/${name}` : name;
        if (path.split("/").length > 48) throw new SyncError("tooManyFiles");
        if (path !== PLAIN_DIR && enters(path)) folders.push(path);
      }
      for (const [name, stat] of listed.files)
        listing.files.set(dir ? `${dir}/${name}` : name, stat);
      listing.entries.set(dir, listed.files.size + listed.folders.length);
    }
  }
  async listS3(listing, enters, signal) {
    const c = this.store.config;
    const url = new URL(this.store.folderUrl());
    const endpointPath = new URL(c.endpoint).pathname.replace(/\/$/, "");
    url.pathname = c.pathStyle ? `${endpointPath}/${encodeURIComponent(c.bucket)}/` : `${endpointPath}/`;
    const prefix = `${c.prefix}/`;
    let token;
    do {
      checkAbort(signal);
      const query = new URLSearchParams({ "list-type": "2", prefix });
      if (token) query.set("continuation-token", token);
      url.search = query.toString();
      const res = await this.store.request("GET", url.toString());
      require2(res);
      const page = parseObjectList(await res.text());
      for (const item of page.items) {
        if (!item.name.startsWith(prefix)) continue;
        const path = item.name.slice(prefix.length);
        if (listing.files.size >= MAX_FILES)
          throw new SyncError("tooManyFiles");
        const parts = path.split("/");
        const dirs = parts.slice(0, -1).map((_, i) => parts.slice(0, i + 1).join("/"));
        if (!path || path.endsWith("/") || dirs[0] === PLAIN_DIR) continue;
        if (dirs.every(enters)) listing.files.set(path, statOf(item));
      }
      token = page.next;
    } while (token);
  }
  async stat(path) {
    if (!this.store.dav) {
      const res2 = await this.store.request("HEAD", this.store.target(path));
      if (res2.status === 404) return null;
      require2(res2);
      return {
        size: Number(res2.headers["content-length"] ?? 0),
        tag: tagOf(res2.headers["etag"], 0, res2.headers["last-modified"])
      };
    }
    const res = await this.store.request(
      "PROPFIND",
      this.store.target(path),
      new TextEncoder().encode(PROPFIND_BODY),
      { Depth: "0", "Content-Type": "application/xml; charset=utf-8" }
    );
    if (res.status === 404) return null;
    require2(res);
    const [item] = parseMultistatus(await res.text());
    return item ? statOf(item) : null;
  }
  async write(path, bytes) {
    const safe = this.store.dav && providers[this.store.config.provider].safeWrite;
    let tag;
    if (safe) {
      const temporary = `${PLAIN_DIR}/tmp/${crypto.randomUUID()}`;
      await this.store.putTagged(temporary, bytes);
      try {
        if (!await this.move(temporary, path, true))
          throw new SyncError("httpError", [409]);
      } catch (error) {
        await this.store.remove(temporary).catch(() => {
        });
        throw error;
      }
      tag = "";
    } else tag = await this.store.putTagged(path, bytes);
    return tag ? { size: bytes.length, tag } : null;
  }
  async tagsOf(paths) {
    const out = /* @__PURE__ */ new Map();
    if (!this.store.dav) {
      for (const path of paths) {
        const stat = await this.stat(path);
        if (stat) out.set(path, stat);
      }
      return out;
    }
    const dirs = /* @__PURE__ */ new Map();
    for (const path of paths)
      dirs.set(parentOf(path), [...dirs.get(parentOf(path)) ?? [], path]);
    for (const [dir, inDir] of dirs) {
      const listed = await listFolder(this.store, dir).catch(() => null);
      for (const path of inDir) {
        const stat = listed?.files.get(path.slice(dir ? dir.length + 1 : 0));
        if (stat?.tag) out.set(path, stat);
      }
    }
    return out;
  }
  /** MOVE `from` to `to`; true once moved. Not overwriting, a `to` there
   *  already is false. Its folders are made when the server says one is
   *  missing. */
  async move(from, to, overwrite) {
    const send = () => this.store.request("MOVE", this.store.target(from), void 0, {
      Destination: this.store.target(to),
      Overwrite: overwrite ? "T" : "F"
    });
    let res = await send();
    if ([404, 409].includes(res.status) && !await this.store.has(from))
      return false;
    if (res.status === 409 && !overwrite && await this.store.has(to))
      return false;
    if (res.status === 409) {
      await this.store.parents(to);
      res = await send();
    }
    if (res.status === 412) return false;
    require2(res);
    return true;
  }
  async rename(from, to) {
    if (!this.store.dav) return false;
    return this.move(from, to, false);
  }
  async removeFolder(path) {
    if (!this.store.dav) return;
    const res = await this.store.request(
      "DELETE",
      `${this.store.target(path)}/`
    );
    if (res.status !== 404) require2(res);
    this.store.folders.gone(path);
  }
};

// development/cloud-sync/src/run.ts
async function openRemote(o) {
  const { ctx, settings, tested, root, config, store, test, signal } = o;
  const key = await settings.baseKey(root, config);
  const pin = await ctx.storage.global.get(`vault:${key}`);
  if (pin != null && (typeof pin !== "string" || !/^[a-f0-9]{64}$/.test(pin)))
    throw new SyncError("invalidBase");
  let opened;
  if (config.layout === "plain") {
    const plain = new PlainStore(store);
    if (test || !tested.has(key))
      await testConnection(plain, `${PLAIN_DIR}/probes`);
    tested.add(key);
    checkAbort(signal);
    return { key, opened: plain, plain };
  }
  if (config.encrypt) {
    o.unlocking();
    const encrypted = await openEncryptedStore(
      store,
      await settings.password(root, config),
      { pin, signal }
    );
    await ctx.storage.global.set(`vault:${key}`, encrypted.fingerprint);
    opened = encrypted;
  } else opened = await openPlainStore(store);
  if (test || !tested.has(key)) await testConnection(opened);
  tested.add(key);
  checkAbort(signal);
  return { key, opened };
}
function runPlain(run, remote) {
  const storage = run.ctx.storage.global;
  return (async () => syncPlain({
    local: run.workspace,
    remote,
    base: parsePlainBase(await storage.get(run.key)),
    saveBase: (next) => storage.set(run.key, next),
    signal: run.signal,
    progress: run.progress,
    parallel: run.config.parallel,
    lockNote: lockNoteIn(storage, run.key),
    allowDeletions: run.allowDeletions,
    stop: run.stop
  }))();
}
async function runChunks(run, opened, restore) {
  const { ctx, config, root, key } = run;
  const storage = ctx.storage.global;
  const base = parseBase(await storage.get(key));
  if (restore) await restoreInto(run.workspace, opened, restore);
  const cleaned = `cleaned:${key}`;
  const cleanupDue = Date.now() - Number(await storage.get(cleaned) ?? 0) > 864e5;
  const result = await synchronize({
    store: opened,
    local: run.workspace,
    keep: { days: config.keepDays, chosen: config.keepPending === true },
    // The folder's setting, once published, is this device's too.
    onKeep: async (keep) => {
      if (keep.days === config.keepDays && !config.keepPending) return;
      if (await run.settings.adoptKeep(root, keep, config.keepDays))
        run.adoptedKeep(keep.days);
    },
    device: run.device,
    cleanupDue,
    parallel: config.parallel,
    base,
    signal: run.signal,
    saveBase: (next) => storage.set(key, next),
    pending: pendingIn(storage, key),
    lockNote: lockNoteIn(storage, key),
    allowDeletions: run.allowDeletions,
    progress: run.progress,
    stop: run.stop
  });
  if (cleanupDue) await storage.set(cleaned, Date.now());
  return result;
}

// development/cloud-sync/src/quota.ts
var QUOTA_CODES = ["requestBudget", "serviceBlocked"];
var QuotaPauses = class {
  constructor(storage, resume2, now = Date.now) {
    this.storage = storage;
    this.resume = resume2;
    this.now = now;
    __publicField(this, "budgets", /* @__PURE__ */ new Map());
    __publicField(this, "timer");
  }
  /** The account's budget; none where its service has no quota. */
  async of(config, account) {
    const { quota } = providers[config.provider];
    if (!quota || !account) return void 0;
    const id = await hash(
      encode([config.provider, config.endpoint, account.toLowerCase()])
    );
    const key = `budget:${id.slice(0, 32)}`;
    let budget = this.budgets.get(key);
    if (!budget) {
      budget = new Budget(quota, {
        load: () => this.storage.get(key),
        save: (data) => this.storage.set(key, data)
      }).load();
      this.budgets.set(key, budget);
    }
    return budget;
  }
  /** Throws, and has the sync go on later, while the budget says wait. */
  check(budget) {
    const at = budget?.waitUntil();
    if (!budget || !at) return;
    this.schedule(at);
    throw new SyncError(budget.isBlocked ? "serviceBlocked" : "requestBudget", [
      at
    ]);
  }
  /** A run's end: a pause kept, and its sync goes on when it may. */
  async finished(budget, result) {
    if (!budget) return;
    budget.paused = result.paused;
    await budget.save();
    if (result.paused) this.schedule(budget.resumeAt());
  }
  /** A refusal for the quota (QUOTA_CODES) mid-run: goes on later too. */
  stopped(error) {
    const at = Number(error.args[0]);
    if (QUOTA_CODES.includes(error.code) && Number.isFinite(at))
      this.schedule(at);
  }
  schedule(at) {
    clearTimeout(this.timer);
    this.timer = setTimeout(
      () => this.resume(),
      Math.max(1e3, at - this.now() + 2e3)
    );
  }
  stop() {
    clearTimeout(this.timer);
  }
};
function pauseText(t, language, code, at, paused) {
  let time2;
  try {
    time2 = new Date(at).toLocaleTimeString(language, {
      hour: "2-digit",
      minute: "2-digit"
    });
  } catch {
    time2 = new Date(at).toISOString().slice(11, 16);
  }
  const n = (v) => {
    try {
      return v.toLocaleString(language);
    } catch {
      return String(v);
    }
  };
  if (code === "serviceBlocked") return t("quotaBlocked", time2);
  return paused ? t("quotaPaused", n(paused[0]), n(paused[1]), time2) : t("quotaWait", time2);
}

// development/cloud-sync/src/connection.ts
async function testDraft(config, credentials, fetch2, signal, budget) {
  const store = new RemoteStore(config, credentials, fetch2, void 0, {
    budget
  });
  if (config.layout === "plain") {
    if (!await store.has(PLAIN_STATE) && (await store.has(HEAD) || await store.has(ENCRYPTED_HEAD)))
      throw new SyncError("remoteHoldsChunks");
    await testConnection(new PlainStore(store), `${PLAIN_DIR}/probes`);
    return;
  }
  await testConnection(
    config.encrypt ? await openEncryptedStore(store, credentials.syncPassword ?? "", {
      signal
    }) : await openPlainStore(store)
  );
}
async function testTyped(o) {
  if (!o.root) throw new SyncError("noFolder");
  const config = normalizeConfig(
    withConnection(o.saved, o.draft.config),
    o.settings.device
  );
  o.settings.check(config);
  const keys = await o.settings.resolve(o.root, config, o.draft.credentials);
  const budget = await o.quota.of(config, keys.account);
  o.quota.check(budget);
  await testDraft(config, keys, o.fetch, o.signal, budget);
}
async function recoverLock(store, {
  language,
  confirm,
  signal,
  key = LOCK
}) {
  const raw = await store.get(key);
  if (!raw) return "noLock";
  let at = "\u2014";
  try {
    const parsed = JSON.parse(new TextDecoder().decode(raw));
    if (typeof parsed.startedAt === "string" && Number.isFinite(Date.parse(parsed.startedAt)))
      at = new Date(parsed.startedAt).toLocaleString(language);
  } catch {
  }
  if (!await confirm(at)) return null;
  checkAbort(signal);
  const current = await store.get(key);
  if (!current || new TextDecoder().decode(raw) !== new TextDecoder().decode(current))
    throw new SyncError("lockLost");
  await store.remove(key);
  return "unlocked";
}

// development/cloud-sync/src/host.ts
var Controller = class {
  constructor(ctx, api) {
    this.ctx = ctx;
    this.api = api;
    __publicField(this, "settings");
    __publicField(this, "views", /* @__PURE__ */ new Set());
    __publicField(this, "pacer", new Pacer(
      () => void this.sync(false),
      () => this.state.busy
    ));
    __publicField(this, "deletions", new DeletionQuestion());
    __publicField(this, "bar");
    /** On a phone: when it syncs, as Textus comes and goes. */
    __publicField(this, "lifecycle");
    /** Stores whose exclusive create was proven this session. */
    __publicField(this, "tested", /* @__PURE__ */ new Set());
    __publicField(this, "abort");
    /** The latest run's workspace; its own trash and rename events arrive late. */
    __publicField(this, "workspace");
    /** This session's requests, while the person has the log on. */
    __publicField(this, "log", new RequestLog());
    /** A service said it is busy (503) and the sync gave up: automatic
     *  syncs wait till then, so they don't keep it busy. */
    __publicField(this, "busyUntil", 0);
    /** Nutstore's quota: syncs paused near it go on when it frees. */
    __publicField(this, "quota");
    __publicField(this, "budget");
    /** The status while the quota holds syncs back (quota.ts). */
    __publicField(this, "waitLine", (code, at) => pauseText(this.t, this.api.env.language, code, at, this.budget?.paused));
    __publicField(this, "disposed", false);
    __publicField(this, "state", {
      root: null,
      config: { ...defaults },
      configured: false,
      busy: false,
      message: "",
      error: false,
      progress: null
    });
    __publicField(this, "t", (key, ...args) => this.api.l10n.t(key, ...args));
    __publicField(this, "stopped");
    __publicField(this, "saved", () => this.state.configured ? this.state.config : null);
    __publicField(this, "blocked", (root) => blockedHere(this.settings.device, root, this.api.env.apiVersion));
    __publicField(this, "page", (name) => this.ctx.plugin.readText(name));
    this.settings = new Settings(ctx, api.env.platform, api.env.appVersion);
    this.quota = new QuotaPauses(ctx.storage.global, () => {
      void this.sync(false, 0, true);
    });
  }
  send(view, message) {
    void view.postMessage(message).catch(() => this.views.delete(view));
  }
  broadcast() {
    this.state.requestLog = { on: this.log.on, size: this.log.size };
    for (const view of this.views)
      this.send(view, { type: "state", ...this.state });
    this.bar?.show();
  }
  message(key, error = false, ...args) {
    this.show(this.t(key, ...args), error);
  }
  show(text, error = false) {
    this.state.message = text;
    this.state.error = error;
    this.broadcast();
  }
  fail(error) {
    const e = error instanceof SyncError ? error : new SyncError("unknownError");
    this.stopped = e;
    if (QUOTA_CODES.includes(e.code)) {
      this.quota.stopped(e);
      this.show(this.waitLine(e.code, Number(e.args[0])));
      return e.code;
    }
    if (e.code === "cancelled" && this.lifecycle?.away)
      this.message("pausedAway");
    else this.message(e.code, true, ...e.args);
    this.ctx.log.warn(e.code);
    if (e.code === "serviceBusy" || e.code === "rateLimited")
      this.busyUntil = Date.now() + BUSY_PAUSE_MS;
    return e.code;
  }
  /** A sync; one stopped before deleting many files from the cloud asks
   *  the person, and runs again with what they agreed to. */
  async sync(byHand = true, allowDeletions = 0, resumed = false) {
    if (!byHand && !resumed && Date.now() < this.busyUntil) {
      this.pacer.finished();
      return "serviceBusy";
    }
    const code = await this.operation(
      "sync",
      void 0,
      void 0,
      allowDeletions
    );
    if (code !== "manyDeletions" || this.disposed) return code;
    const count = Number(this.stopped?.args[0]);
    const yes = await this.deletions.ask(
      count,
      byHand,
      (n) => this.api.ui.confirm(this.t("confirmDeletions", n), {
        danger: true,
        okLabel: this.t("deleteInCloud")
      })
    );
    if (yes) return this.sync(byHand, count);
    if (yes === false) this.message("deletionsKept");
    return code;
  }
  async refresh() {
    const root = await this.api.files.root();
    const config = root ? await this.settings.load(root) : { ...defaults };
    let configured = false;
    let account;
    let waiting;
    if (root)
      try {
        const raw = (await this.settings.credentials(root, config)).account;
        account = masked(raw);
        await this.settings.password(root, config);
        configured = true;
        this.budget = await this.quota.of(config, raw);
        const at = this.budget?.waitUntil();
        if (at) waiting = this.waitLine("requestBudget", at);
        if (at) this.quota.schedule(at);
      } catch {
      }
    this.state = {
      root,
      config,
      configured,
      busy: this.state.busy,
      message: waiting ?? this.t(!root ? "noFolder" : configured ? "ready" : "notConfigured"),
      error: false,
      progress: null,
      account: configured ? account : void 0,
      phone: this.settings.device.phone,
      plainHttp: plainHttpSupported(this.api.env.appVersion)
    };
    const { synced } = this.settings.device;
    const blocked = root && this.blocked(root);
    if (blocked) {
      this.state.message = this.t(blocked);
      this.state.error = true;
    } else if (root && synced?.test(root))
      this.state.note = this.t("icloudFolder");
    if (root && configured) {
      const key = await this.settings.baseKey(root, config);
      const last = await this.ctx.storage.global.get(`last:${key}`);
      if (last && typeof last.at === "string") {
        this.state.lastRun = last.at;
        this.state.result = last.result;
      }
    }
    this.broadcast();
    this.pacer.configure(
      !this.disposed && config.automatic && configured && root ? {
        settle: 5e3,
        gap: config.saveGap * 6e4,
        every: config.interval * 6e4
      } : null
    );
  }
  /** On or off on this device, kept between sessions; off empties it. */
  async setRequestLog(on) {
    this.log.on = on;
    if (!on) this.log.clear();
    await this.ctx.storage.global.set("requestLog", on);
    this.state.requestLog = { on, size: this.log.size };
    this.broadcast();
  }
  requestLogText() {
    const c = this.state.config;
    return this.log.text([
      `Textus Cloud Sync ${this.ctx.plugin.version ?? ""} request log`,
      `Textus ${this.api.env.appVersion ?? "?"} \xB7 ${this.api.env.platform}`,
      `service: ${c.provider} \xB7 layout: ${c.layout} \xB7 encrypted: ${c.encrypt} \xB7 transfers: ${c.parallel}`
    ]);
  }
  async store() {
    const root = await this.api.files.root();
    if (!root) throw new SyncError("noFolder");
    if (root !== this.state.root) throw new SyncError("rootChanged");
    const blocked = this.blocked(root);
    if (blocked) throw new SyncError(blocked);
    const config = await this.settings.load(root);
    const credentials = await this.settings.credentials(root, config);
    const budget = await this.quota.of(config, credentials.account);
    this.budget = budget;
    this.quota.check(budget);
    const store = new RemoteStore(
      config,
      credentials,
      this.api.net.fetch,
      void 0,
      { log: this.log, budget }
    );
    store.onWait = (seconds) => this.message("waiting", false, Math.ceil(seconds));
    return { root, config, store, budget };
  }
  /** The remote folder, opened plain or encrypted as the folder is set up. */
  open(root, config, store, { test = false, quiet = false } = {}) {
    return openRemote({
      ctx: this.ctx,
      settings: this.settings,
      tested: this.tested,
      root,
      config,
      store,
      test,
      signal: this.abort?.signal,
      unlocking: () => quiet || this.message("unlockingEncryption")
    });
  }
  get phone() {
    return this.settings.device.phone;
  }
  /** The remote folder as the history page reads it. */
  async remote() {
    const { root, config, store } = await this.store();
    if (config.layout === "plain") throw new SyncError("historyPlain");
    return {
      root,
      store: (await this.open(root, config, store, { quiet: true })).opened
    };
  }
  /** Runs one operation; resolves to its error's code, null when it went well. */
  async operation(kind, restore, draft, allowDeletions = 0) {
    if (this.state.busy || this.disposed) return "busy";
    this.state.busy = true;
    this.state.progress = null;
    this.stopped = void 0;
    this.abort = new AbortController();
    this.message(kind === "sync" ? "scanning" : "testing");
    try {
      if (draft) {
        await testTyped({
          settings: this.settings,
          quota: this.quota,
          root: this.state.root,
          saved: this.saved(),
          draft,
          fetch: this.api.net.fetch,
          signal: this.abort?.signal
        });
        this.message("tested");
        return null;
      }
      const { root, config, store, budget } = await this.store();
      if (kind === "unlock") {
        const said = await recoverLock(store, {
          language: this.api.env.language,
          confirm: (at2) => this.api.ui.confirm(this.t("confirmUnlock", at2), {
            danger: true,
            okLabel: this.t("unlock")
          }),
          signal: this.abort?.signal,
          key: config.layout === "plain" ? PLAIN_LOCK : void 0
        });
        if (said) this.message(said);
        return null;
      }
      const { key, opened, plain } = await this.open(root, config, store, {
        test: kind === "test"
      });
      if (kind === "test") {
        this.message("tested");
        return null;
      }
      this.pacer.started();
      const gitignore = config.gitignore ? await readGitignore(this.api.files, root) : "";
      this.workspace = new Workspace(
        this.api,
        root,
        this.ctx.storage.global,
        this.abort.signal,
        scopeOf(config, gitignore),
        config.maxFileMiB * 1024 * 1024
      );
      const run = {
        ctx: this.ctx,
        settings: this.settings,
        root,
        config,
        key,
        workspace: this.workspace,
        signal: this.abort.signal,
        device: await deviceName(this.ctx, this.api),
        allowDeletions,
        stop: budget && (() => budget.low()),
        progress: fewPerSecond((phase, current, total) => {
          this.state.progress = total ? current / total : null;
          this.message(phase, false, current, total);
        }),
        adoptedKeep: (days) => {
          if (this.state.root === root)
            this.state.config = {
              ...this.state.config,
              keepDays: days,
              keepPending: false
            };
        }
      };
      const result = plain ? await runPlain(run, plain) : await runChunks(run, opened, restore);
      result.tooLarge = [...this.workspace.large].sort();
      await this.quota.finished(budget, result);
      const at = (/* @__PURE__ */ new Date()).toISOString();
      await this.ctx.storage.global.set(`last:${key}`, { at, result });
      if (await this.api.files.root() !== root) {
        await this.refresh();
        return null;
      }
      this.state.result = result;
      this.state.lastRun = at;
      const done = doneText(result, this.t);
      if (result.paused)
        this.show(this.waitLine("requestBudget", budget.resumeAt()));
      else if (done) this.message("done", false, done);
      else this.message("unchanged");
      return null;
    } catch (error) {
      return this.fail(error);
    } finally {
      this.state.busy = false;
      this.state.progress = null;
      this.abort = void 0;
      this.broadcast();
      this.pacer.finished();
      if (kind === "sync") this.lifecycle?.finished(!this.stopped);
    }
  }
  cancel() {
    this.abort?.abort();
  }
  /** One page over one state; in the sidebar (`compact`) only the
   *  status and Sync now, the connection being set up on the plugin's own
   *  page - a sidebar keeps to what is used at a glance. On the plugin's
   *  page (`settings`) its groups line up with the page's own. */
  async resolve(view, place) {
    this.views.add(view);
    view.onDidReceiveMessage((m) => {
      void receive(this, m);
    });
    view.onDidDispose(() => this.views.delete(view));
    const html = await this.ctx.plugin.readText("panel.html");
    view.html = place ? html.replace("<body>", `<body data-place="${place}">`) : html;
  }
  changed(path) {
    if (!this.workspace?.touched.has(path)) this.pacer.saved();
  }
  async start() {
    const { api, ctx } = this;
    ctx.subscriptions.push(
      api.commands.register(
        `${ID}.open`,
        () => api.layout.openView(`${ID}.panel`)
      ),
      api.commands.register(`${ID}.sync`, () => this.sync()),
      // The tab, the sidebar and Settings show one page over one state.
      api.views.registerWebview(`${ID}.panel`, {
        resolve: (view) => this.resolve(view)
      }),
      api.views.registerWebview(`${ID}.sidebar`, {
        resolve: (view) => this.resolve(view, "sidebar")
      }),
      api.views.registerSettingsPage({
        resolve: (view) => this.resolve(view, "settings")
      }),
      ...registerHistory(api, this),
      api.files.onDidSave(() => this.pacer.saved()),
      api.files.onDidDelete(({ path }) => this.changed(path)),
      api.files.onDidRename(({ from }) => this.changed(from)),
      api.files.onDidChangeRoot(({ path }) => {
        if (path === this.state.root) return;
        this.abort?.abort();
        void this.refresh().then(() => this.lifecycle?.opened()).catch((e) => this.fail(e));
      }),
      { dispose: () => this.stop() }
    );
    if (this.settings.device.phone) {
      this.lifecycle = new Lifecycle(
        {
          automatic: () => this.state.configured && this.state.config.automatic,
          busy: () => this.state.busy,
          sync: () => void this.sync(false),
          cancel: () => this.cancel(),
          pause: (paused) => this.pacer.pause(paused)
        },
        api.app.state
      );
      ctx.subscriptions.push(
        api.app.onDidChangeState((state) => this.lifecycle?.changed(state))
      );
    }
    this.bar = new StatusBar(
      api,
      this.t,
      () => this.disposed || this.settings.device.phone ? null : this.state
    );
    this.log.on = await ctx.storage.global.get("requestLog") === true;
    await this.refresh();
    this.lifecycle?.opened();
  }
  stop() {
    this.disposed = true;
    this.quota.stop();
    this.pacer.stop();
    this.abort?.abort();
    this.bar?.stop();
  }
};
var BUSY_PAUSE_MS = 5 * 6e4;
var controller;
function activate(ctx) {
  controller = new Controller(ctx, textus);
  return controller.start();
}
function deactivate() {
  controller?.stop();
}
