"use strict";
(() => {
  // development/cloud-sync/src/model.ts
  var CHUNK_SIZE = 2 * 1024 * 1024;
  var MAX_FILE_SIZE = 128 * 1024 * 1024;
  var TRANSFER_BYTES = 32 * 1024 * 1024;
  var MAX_MANIFEST_SIZE = 8 * 1024 * 1024;
  var MAX_HISTORY_SIZE = 8 * 1024 * 1024;
  var PLAIN_DIR = ".textus-sync";
  var PLAIN_STATE = `${PLAIN_DIR}/state.json`;
  var PLAIN_LOCK = `${PLAIN_DIR}/lock.json`;
  var KEEP_DAYS = [30, 90, 365, 0];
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
  var regionLabel = (code, t) => `${t(code)} (${code})`;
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

  // development/cloud-sync/src/setup-code.ts
  var PREFIX = "textus-sync:1:";
  function toBase64Url(text) {
    const bytes = new TextEncoder().encode(text);
    let binary = "";
    for (const b of bytes) binary += String.fromCharCode(b);
    return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function fromBase64Url(text) {
    const binary = atob(text.replace(/-/g, "+").replace(/_/g, "/"));
    return new TextDecoder().decode(
      Uint8Array.from(binary, (c) => c.charCodeAt(0))
    );
  }
  function setupCode(config) {
    const carried = {
      provider: config.provider,
      layout: config.layout,
      endpoint: config.endpoint,
      region: config.region,
      bucket: config.bucket,
      prefix: config.prefix,
      pathStyle: config.pathStyle,
      encrypt: config.encrypt
    };
    return PREFIX + toBase64Url(JSON.stringify(carried));
  }
  function readSetupCode(text) {
    const code = text.trim();
    if (!code.startsWith(PREFIX)) return null;
    let parsed;
    try {
      parsed = JSON.parse(fromBase64Url(code.slice(PREFIX.length)));
    } catch {
      return null;
    }
    if (!parsed || typeof parsed !== "object") return null;
    const p = parsed;
    const field = (key) => typeof p[key] === "string" ? p[key] : "";
    if (!Object.hasOwn(providers, field("provider"))) return null;
    return {
      provider: p.provider,
      // A code from before 0.12 is a folder in Textus's format.
      layout: p.layout === "plain" ? "plain" : "chunks",
      endpoint: field("endpoint"),
      region: field("region"),
      bucket: field("bucket"),
      prefix: field("prefix"),
      pathStyle: p.pathStyle === true,
      encrypt: p.encrypt === true
    };
  }

  // development/cloud-sync/src/panel-results.ts
  function showResult(api2, container, result, limit = 0) {
    container.replaceChildren();
    for (const key of ["conflicts", "deferred", "notTrashed"]) {
      const entries = result?.[key];
      if (!entries?.length) continue;
      const title = document.createElement("h3");
      title.textContent = api2.t(key);
      const list2 = document.createElement(key === "conflicts" ? "div" : "ul");
      if (key === "conflicts") list2.className = "tx-list";
      for (const path of entries) {
        const row = document.createElement(key === "conflicts" ? "button" : "li");
        row.textContent = path;
        if (row instanceof HTMLButtonElement) {
          row.type = "button";
          row.className = "tx-list-row";
          row.onclick = () => api2.postMessage({ type: "openConflict", path });
        }
        list2.append(row);
      }
      container.append(title, list2);
    }
    const large = result?.tooLarge ?? [];
    if (!large.length) return;
    const fold = document.createElement("details");
    fold.className = "tx-disclosure";
    const line = document.createElement("summary");
    line.textContent = api2.t("tooLargeFiles", large.length, limit);
    const list = document.createElement("ul");
    for (const path of large) {
      const row = document.createElement("li");
      row.textContent = path;
      list.append(row);
    }
    fold.append(line, list);
    container.append(fold);
  }

  // development/cloud-sync/src/panel.ts
  var api = acquireTextusApi();
  var element = (id) => document.getElementById(id);
  var input = (id) => element(id);
  var secretFields = [
    "account",
    "secret",
    "token",
    "sync-password",
    "confirm-password"
  ];
  var DEFAULT_PREFIX = "textus/my-workspace";
  function folderPrefix(root) {
    const name = (root.split(/[\\/]/).filter(Boolean).pop() ?? "").replace(/[\x00-\x1f\x7f\\:*?"<>|]/g, "-").replace(/[. ]+$/, "");
    return name ? `textus/${name}` : DEFAULT_PREFIX;
  }
  var state = null;
  var editing = false;
  var typed = false;
  document.documentElement.lang = api.language;
  for (const item of document.querySelectorAll("[data-t]"))
    item.textContent = api.t(item.dataset.t);
  document.querySelector("section.sync-status")?.setAttribute("aria-label", api.t("name"));
  var providerOf = (id) => providers[id] ?? providers.s3;
  function picker(id, values, label, picked, choices = () => values) {
    const button = element(`${id}-pick`);
    button.onclick = async () => {
      const now = input(id).value;
      const chosen = await api.menu(
        choices().map((v) => ({ label: label(v), value: v, checked: v === now })),
        button
      );
      if (typeof chosen !== "string" || chosen === now) return;
      input(id).value = chosen;
      picked(chosen);
    };
  }
  picker(
    "provider",
    Object.keys(providers),
    (p) => api.t(p),
    (p) => {
      input("endpoint").value = "";
      input("region").value = providerOf(p).region ?? "";
      for (const id of secretFields) input(id).value = "";
      if (!state?.configured) input("layout").value = providerOf(p).layout;
      typed = true;
      formToggles();
    }
  );
  var layoutLabel = (v) => api.t(v === "plain" ? "layoutPlain" : "layoutChunks");
  picker("layout", ["plain", "chunks"], layoutLabel, () => {
    typed = true;
    formToggles();
  });
  var regionName = (code) => regionLabel(code, (key) => api.t(key));
  picker(
    "region",
    [],
    regionName,
    () => {
      typed = true;
      formToggles();
    },
    () => Object.keys(providerOf(input("provider").value).regions ?? {})
  );
  var keepLabel = (days) => days === "0" ? api.t("keepForever") : api.t("keepDays", days);
  var minutes = (m) => api.t("minutes", m);
  var delayLabel = (m) => m === "0" ? api.t("delayNone") : minutes(m);
  var OPTION_PICKS = [
    ["interval", [5, 10, 15, 30, 60], minutes],
    ["saveGap", [0, 1, 3, 5, 10], delayLabel],
    ["keepDays", KEEP_DAYS, keepLabel],
    ["parallel", PARALLEL, String],
    ["maxFileMiB", MAX_FILE_MIB, (v) => api.t("sizeMb", v)]
  ];
  var optionLabel = (id, value) => OPTION_PICKS.find(([k]) => k === id)[2](value);
  for (const [id, values, label] of OPTION_PICKS)
    picker(
      id,
      values.map(String),
      label,
      (v) => {
        element(`${id}-name`).textContent = label(v);
        sendOptions();
      },
      () => [.../* @__PURE__ */ new Set([...values.map(Number), Number(input(id).value)])].sort((a, b) => a - b).map(String)
    );
  function formToggles() {
    const provider = input("provider").value;
    const plain = input("layout").value === "plain";
    element("encrypt-field").hidden = plain;
    element("layout-name").textContent = layoutLabel(input("layout").value);
    element("layout-help").textContent = api.t(
      plain ? "layoutPlainHelp" : "layoutChunksHelp"
    );
    const encrypt = input("encrypt").checked && !plain;
    element("password-field").hidden = !encrypt;
    element("confirm-field").hidden = !encrypt;
    element("provider-name").textContent = api.t(provider);
    const spec = providerOf(provider);
    const shows = (field) => spec.fields.includes(field);
    for (const field of ["endpoint", "bucket", "token", "pathStyle"])
      element(`${field}-field`).hidden = !shows(field);
    element("region-row").hidden = !spec.regions;
    element("region-field").hidden = !shows("region") || !!spec.regions;
    const region = input("region").value;
    element("region-name").textContent = region ? regionName(region) : api.t("choose");
    element("s3-more").hidden = [
      ...element("s3-more").querySelectorAll(".tx-row")
    ].every((row) => row.hidden);
    element("provider-help").hidden = !spec.help;
    element("provider-help").textContent = spec.help ? api.t(spec.help) : "";
    const [account, secret] = spec.signIn;
    element("account-label").textContent = api.t(account);
    element("secret-label").textContent = api.t(secret);
    input("endpoint").required = shows("endpoint") && !spec.endpoint;
    input("bucket").required = shows("bucket");
    endpointWarning();
    for (const id of ["account", "secret", "sync-password"]) {
      input(id).placeholder = editing ? api.t("keptIfEmpty") : "";
      input(id).required = !editing && id !== "sync-password";
    }
    input("sync-password").required = !editing && encrypt;
    for (const id of ["password-field", "confirm-field"])
      for (const field of element(id).querySelectorAll("input"))
        field.disabled = element(id).hidden;
  }
  function endpointWarning() {
    element("endpoint-warning").hidden = !state?.plainHttp || element("endpoint-field").hidden || !unencrypted(input("endpoint").value);
  }
  function show() {
    if (!state) return;
    const { config, configured, busy, root } = state;
    const form = !configured || editing;
    element("connected").hidden = form || !root;
    element("connection").hidden = !form || !root;
    for (const id of ["options", "rules"]) element(id).hidden = !configured;
    element("maxFileMiB-field").hidden = !state.phone;
    element("cancel-edit").hidden = !editing;
    element("c-service").textContent = api.t(config.provider);
    element("c-endpoint").textContent = config.endpoint;
    const spec = providerOf(config.provider);
    element("c-endpoint-row").hidden = !spec.fields.includes("endpoint") && !spec.regions;
    element("c-bucket").textContent = config.bucket;
    element("c-bucket-row").hidden = !spec.fields.includes("bucket");
    element("c-account-label").textContent = api.t(spec.signIn[0]);
    element("c-account").textContent = state.account ?? "";
    element("c-prefix").textContent = config.prefix;
    element("c-encrypt").textContent = api.t(
      config.encrypt ? "encryptionOn" : "encryptionOff"
    );
    element("c-layout").textContent = layoutLabel(config.layout);
    element("c-encrypt-row").hidden = config.layout === "plain";
    element("keepDays-field").hidden = config.layout === "plain";
    const log = state.requestLog;
    input("requestLog").checked = !!log?.on;
    element("copyRequestLog").disabled = !log?.size;
    element("fields").disabled = busy || !root;
    for (const id of ["test", "save", "test-saved", "edit", "disconnect"])
      element(id).disabled = busy || !root;
    for (const id of ["sync", "unlock"])
      element(id).disabled = busy || !root || !configured;
    document.body.dataset.ready = String(!!root && configured);
  }
  function fillForm(config, root) {
    const prefix = !state?.configured && root && config.prefix === DEFAULT_PREFIX ? folderPrefix(root) : config.prefix;
    for (const id of [
      "provider",
      "layout",
      "endpoint",
      "region",
      "bucket"
    ])
      input(id).value = String(config[id]);
    input("prefix").value = prefix;
    input("pathStyle").checked = config.pathStyle;
    input("encrypt").checked = config.encrypt;
    for (const id of secretFields) input(id).value = "";
    input("setup-code").value = "";
    element("setup-code-help").textContent = api.t("setupCodeHelp");
    element("setup-code-help").classList.remove("danger-text");
    typed = false;
    formToggles();
  }
  function fillOptions(config) {
    input("automatic").checked = config.automatic;
    for (const [id] of OPTION_PICKS) {
      const value = String(config[id]);
      input(id).value = value;
      element(`${id}-name`).textContent = optionLabel(id, value);
    }
    element("exclude").value = config.exclude;
    input("gitignore").checked = config.gitignore;
    input("obsidian").checked = config.obsidian;
    optionToggles();
  }
  function optionToggles() {
    const automatic = input("automatic").checked;
    element("interval-field").hidden = !automatic;
    element("saveGap-field").hidden = !automatic;
  }
  var pending;
  function sendOptions(wait = 0) {
    clearTimeout(pending);
    pending = setTimeout(() => {
      api.postMessage({
        type: "options",
        options: {
          automatic: input("automatic").checked,
          interval: Number(input("interval").value),
          saveGap: Number(input("saveGap").value),
          keepDays: Number(input("keepDays").value),
          parallel: Number(input("parallel").value),
          maxFileMiB: Number(input("maxFileMiB").value),
          exclude: element("exclude").value,
          gitignore: input("gitignore").checked,
          obsidian: input("obsidian").checked
        }
      });
    }, wait);
  }
  for (const id of ["options", "rules"]) {
    element(id).addEventListener("change", () => {
      optionToggles();
      sendOptions();
    });
    element(id).addEventListener("submit", (e) => e.preventDefault());
  }
  function draft() {
    const layout = input("layout").value;
    const encrypt = input("encrypt").checked && layout !== "plain";
    return {
      config: {
        provider: input("provider").value,
        layout,
        endpoint: input("endpoint").value,
        region: input("region").value,
        bucket: input("bucket").value,
        prefix: input("prefix").value,
        pathStyle: input("pathStyle").checked,
        encrypt
      },
      credentials: {
        account: input("account").value,
        secret: input("secret").value,
        sessionToken: input("token").value,
        syncPassword: encrypt ? input("sync-password").value : "",
        confirmPassword: encrypt ? input("confirm-password").value : ""
      }
    };
  }
  function submit(type) {
    if (state?.busy) return;
    if (!element("connection").reportValidity()) return;
    api.postMessage({ type, ...draft() });
  }
  element("save").onclick = () => submit("save");
  element("test").onclick = () => submit("test");
  element("connection").addEventListener("submit", (e) => e.preventDefault());
  element("connection").addEventListener("input", () => {
    typed = true;
    endpointWarning();
  });
  element("connection").addEventListener("change", () => {
    typed = true;
    formToggles();
  });
  element("connection").addEventListener("keydown", (event) => {
    if (event.key === "Enter" && event.target instanceof HTMLInputElement) {
      event.preventDefault();
      submit("save");
    }
  });
  element("edit").onclick = () => {
    editing = true;
    if (state) fillForm(state.config, state.root);
    show();
    input("account").focus();
  };
  element("cancel-edit").onclick = () => {
    editing = false;
    if (state) fillForm(state.config, state.root);
    show();
  };
  element("test-saved").onclick = () => api.postMessage({ type: "test" });
  element("copy-code").onclick = async () => {
    if (!state) return;
    const out = input("setup-code-out");
    out.value = setupCode(state.config);
    out.select();
    await api.editText(out, "copy");
    element("copy-code").textContent = api.t("setupCodeCopied");
    setTimeout(() => {
      element("copy-code").textContent = api.t("copySetupCode");
    }, 2e3);
  };
  input("setup-code").addEventListener("input", () => {
    const text = input("setup-code").value;
    const carried = readSetupCode(text);
    const help = element("setup-code-help");
    help.textContent = api.t(
      carried ? "setupCodeRead" : text.trim() ? "setupCodeInvalid" : "setupCodeHelp"
    );
    help.classList.toggle("danger-text", !carried && !!text.trim());
    if (!carried) return;
    for (const id of [
      "provider",
      "layout",
      "endpoint",
      "region",
      "bucket",
      "prefix"
    ])
      input(id).value = carried[id];
    input("pathStyle").checked = carried.pathStyle;
    input("encrypt").checked = carried.encrypt;
    typed = true;
    formToggles();
    input("account").focus();
  });
  for (const id of [
    "sync",
    "unlock",
    "cancel",
    "openSettings",
    "disconnect",
    "copyRequestLog"
  ])
    element(id).onclick = () => api.postMessage({ type: id });
  input("requestLog").onchange = () => api.postMessage({ type: "requestLog", on: input("requestLog").checked });
  async function copyLog(text) {
    const out = element("request-log-out");
    out.value = text;
    out.select();
    await api.editText(out, "copy");
    const button = element("copyRequestLog");
    button.textContent = api.t("setupCodeCopied");
    setTimeout(() => {
      button.textContent = api.t("copyRequestLog");
    }, 2e3);
  }
  api["onDidReceiveMessage" in api ? "onDidReceiveMessage" : "onMessage"](
    (value) => {
      const m = value;
      if (m.type === "requestLogText") {
        void copyLog(value.text);
        return;
      }
      if (m.type === "saved") {
        editing = false;
        typed = false;
        api.postMessage({ type: "ready" });
        return;
      }
      if (m.type !== "state") return;
      const first = !state || state.root !== m.root;
      const was = state;
      state = m;
      endpointWarning();
      if (first || !typed && !editing) fillForm(m.config, m.root);
      if (first || was?.configured !== m.configured) editing = false;
      if (document.activeElement?.closest(".options") == null || first)
        fillOptions(m.config);
      element("status").textContent = m.message || api.t("loading");
      element("status").dataset.error = String(m.error);
      element("cancel").hidden = !m.busy;
      const progress = element("progress");
      progress.hidden = !m.busy;
      progress.classList.toggle("is-indeterminate", m.progress == null);
      progress.style.setProperty("--value", String(m.progress ?? 0));
      const summary = element("summary");
      summary.hidden = !m.configured;
      summary.textContent = [
        api.t(m.config.provider),
        m.config.prefix,
        m.config.automatic ? api.t("summaryAuto", m.config.interval) : api.t("summaryManual")
      ].join(" \xB7 ");
      const last = element("last-run");
      last.hidden = !m.lastRun;
      last.textContent = m.lastRun ? `${api.t("lastRun")} \xB7 ${new Date(m.lastRun).toLocaleString(api.language)}` : "";
      showResult(api, element("results"), m.result, m.config.maxFileMiB);
      const note = element("note");
      note.hidden = !m.note;
      note.textContent = m.note ?? "";
      show();
    }
  );
  api.postMessage({ type: "ready" });
})();
