import { readFileSync } from "node:fs";
import vm from "node:vm";

/** A plugin page's scripts run in a context of their own, with a page API
 *  that records what the page sends and lets a test play Textus's part:
 *  a message in, the view changing (1.13), the page closing (1.13). A
 *  `view` of null is an older Textus, with none of the 1.13 calls. */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Any = any;

/** An element with what the pages here touch, kept in `made`. */
export class FakeElement {
  tagName: string;
  children: FakeElement[] = [];
  parentNode: FakeElement | null = null;
  style: Record<string, string> = {};
  dataset: Record<string, string> = {};
  attributes: Record<string, string> = {};
  listeners: Record<string, ((e: Any) => void)[]> = {};
  textContent = "";
  className = "";
  hidden = false;
  value = "";
  checked = false;
  type = "";
  [key: string]: Any;
  constructor(tag: string) {
    this.tagName = tag.toUpperCase();
  }
  get classList() {
    const names = () => this.className.split(/\s+/).filter(Boolean);
    return {
      add: (...n: string[]) => (this.className = [...new Set([...names(), ...n])].join(" ")),
      remove: (...n: string[]) => (this.className = names().filter((c) => !n.includes(c)).join(" ")),
      toggle: (n: string, on?: boolean) => {
        const want = on ?? !names().includes(n);
        this.classList[want ? "add" : "remove"](n);
        return want;
      },
      contains: (n: string) => names().includes(n),
    };
  }
  append(...nodes: Any[]) {
    for (const n of nodes) {
      if (n instanceof FakeElement) {
        n.parentNode = this;
        this.children.push(n);
      } else this.textContent += String(n);
    }
  }
  appendChild(n: Any) {
    this.append(n);
    return n;
  }
  replaceChildren(...nodes: Any[]) {
    this.children = [];
    this.textContent = "";
    this.append(...nodes);
  }
  replaceWith(n: Any) {
    const p = this.parentNode;
    if (!p) return;
    p.children[p.children.indexOf(this)] = n;
    n.parentNode = p;
  }
  remove() {
    const p = this.parentNode;
    if (p) p.children.splice(p.children.indexOf(this), 1);
    this.parentNode = null;
  }
  setAttribute(k: string, v: string) {
    this.attributes[k] = String(v);
  }
  getAttribute(k: string) {
    return this.attributes[k] ?? null;
  }
  removeAttribute(k: string) {
    delete this.attributes[k];
  }
  hasAttribute(k: string) {
    return k in this.attributes;
  }
  addEventListener(type: string, fn: (e: Any) => void) {
    (this.listeners[type] ??= []).push(fn);
  }
  removeEventListener() {}
  focus() {}
  select() {}
  scrollIntoView() {}
  querySelector() {
    return null;
  }
  querySelectorAll() {
    return [];
  }
  closest() {
    return null;
  }
  getBoundingClientRect() {
    return { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 };
  }
}

export function page(view: { zoom: number; scale: number; ratio: number } | null = { zoom: 1, scale: 1, ratio: 2 }) {
  const posted: Any[] = [];
  const receivers: ((m: Any) => void)[] = [];
  const viewers: ((v: Any) => void)[] = [];
  const closers: (() => void)[] = [];
  const made: FakeElement[] = [];
  const byId = new Map<string, FakeElement>();
  const windowListeners: Record<string, ((e: Any) => void)[]> = {};
  const documentListeners: Record<string, ((e: Any) => void)[]> = {};
  let current = view;
  const api: Any = {
    language: "en",
    t: (key: string) => key,
    postMessage: (m: Any) => posted.push(m),
    onDidReceiveMessage: (fn: (m: Any) => void) => receivers.push(fn),
    onMessage: (fn: (m: Any) => void) => receivers.push(fn),
    getState: () => null,
    setState: (s: Any) => s,
    menu: async () => null,
    onExport: () => {},
  };
  if (view) {
    Object.defineProperty(api, "view", { get: () => current });
    api.onDidChangeView = (fn: (v: Any) => void) => viewers.push(fn);
    api.onWillClose = (fn: () => void) => closers.push(fn);
    api.setContentWidth = (px: number | null) => posted.push({ contentWidth: px });
  }
  const createElement = (tag: string) => {
    const n = new FakeElement(tag);
    made.push(n);
    return n;
  };
  const document: Any = {
    documentElement: Object.assign(new FakeElement("html"), { dataset: { theme: "light" } }),
    head: new FakeElement("head"),
    body: new FakeElement("body"),
    hidden: false,
    createElement,
    getElementById: (id: string) => {
      if (!byId.has(id)) byId.set(id, createElement("div"));
      return byId.get(id);
    },
    querySelector: () => null,
    querySelectorAll: () => [],
    addEventListener: (type: string, fn: (e: Any) => void) => (documentListeners[type] ??= []).push(fn),
  };
  const context: Any = {
    acquireTextusApi: () => api,
    document,
    console,
    setTimeout,
    clearTimeout,
    MutationObserver: class {
      observe() {}
    },
    ResizeObserver: class {
      observe() {}
    },
    getComputedStyle: () => ({ getPropertyValue: () => "" }),
    devicePixelRatio: 2,
    addEventListener: (type: string, fn: (e: Any) => void) => (windowListeners[type] ??= []).push(fn),
  };
  context.window = context;
  vm.createContext(context);
  return {
    api,
    context,
    posted,
    made,
    byId,
    /** Runs the plugin's or shared script at `path` (from the repo root). */
    load(path: string) {
      vm.runInContext(readFileSync(new URL(`../${path}`, import.meta.url), "utf8"), context, { filename: path });
    },
    receive(message: Any) {
      receivers.forEach((fn) => fn(message));
    },
    setView(next: { zoom: number; scale: number; ratio: number }) {
      current = next;
      viewers.forEach((fn) => fn(next));
    },
    close() {
      closers.forEach((fn) => fn());
    },
    closers,
    pagehide() {
      (windowListeners.pagehide ?? []).forEach((fn) => fn({}));
    },
  };
}
