import { describe, hash } from "./content";
import {
  emptyBase,
  type Base,
  type Entry,
  type LocalFiles,
  type ObjectStore,
  type KeepChoice,
  type KeepDays,
} from "./model";
import { synchronize, type Options } from "./engine";

export const bytes = (text: string) => new TextEncoder().encode(text);
export const text = (value: Uint8Array | null | undefined) =>
  value && new TextDecoder().decode(value);
export class MemoryStore implements ObjectStore {
  values = new Map<string, Uint8Array>();
  puts: string[] = [];
  async get(key: string) {
    return this.values.get(key)?.slice() ?? null;
  }
  async has(key: string) {
    return this.values.has(key);
  }
  async put(key: string, value: Uint8Array) {
    this.puts.push(key);
    this.values.set(key, value.slice());
  }
  async create(key: string, value: Uint8Array) {
    if (this.values.has(key)) return false;
    this.values.set(key, value.slice());
    return true;
  }
  async remove(key: string) {
    this.values.delete(key);
  }
}
export class MemoryLocal implements LocalFiles {
  files = new Map<string, Uint8Array>();
  deferred = new Set<string>();
  binary = new Set<string>();
  trashed: [string, Uint8Array][] = [];
  /** A device with no Trash (a phone): every trash is refused. */
  noTrash = false;
  base: Base = emptyBase();
  beforeApply?: () => void;
  /** What this device leaves out, as the user's rules would. */
  leaves = (_path: string) => false;
  wants(path: string) {
    return !this.leaves(path);
  }
  constructor(files: Record<string, string> = {}) {
    for (const [p, t] of Object.entries(files)) this.files.set(p, bytes(t));
  }
  async check() {}
  async scan() {
    const entries: Record<string, Entry> = {};
    for (const [p, value] of this.files)
      if (this.wants(p)) entries[p] = await describe(value);
    return entries;
  }
  async read(path: string) {
    return this.files.get(path)?.slice() ?? null;
  }
  async apply(path: string, value: Uint8Array, expected: string | null) {
    this.beforeApply?.();
    if (this.deferred.has(path)) return "deferred" as const;
    const old = this.files.get(path);
    if (
      (old ? await hash(old) : null) !== expected ||
      (this.binary.has(path) && !!old)
    )
      return false;
    this.files.set(path, value.slice());
    return true;
  }
  async remove(path: string, expected: string) {
    if (this.deferred.has(path)) return "deferred" as const;
    const old = this.files.get(path);
    if (!old || (await hash(old)) !== expected) return false;
    if (this.noTrash) return "refused" as const;
    this.trashed.push([path, old]);
    this.files.delete(path);
    return true;
  }
  async move(from: string, to: string, expected: string) {
    const old = this.files.get(from);
    if (
      this.deferred.has(from) ||
      this.files.has(to) ||
      !old ||
      (await hash(old)) !== expected
    )
      return false;
    this.files.set(to, old);
    this.files.delete(from);
    return true;
  }
  async sync(
    store: ObjectStore,
    signal?: AbortSignal,
    extra: Partial<Options> = {},
  ) {
    return synchronize({
      local: this,
      store,
      base: this.base,
      signal,
      keep: keep(90),
      ...extra,
      saveBase: async (base) => {
        this.base = base;
      },
    });
  }
}

/** A keep setting; `chosen`: just picked on this device. */
export const keep = (days: KeepDays, chosen = false): KeepChoice => ({
  days,
  chosen,
});

/** Textus's files over a folder in memory, `files` by whole path, each
 *  listed with its size and a time that changes with its content; `trash`
 *  as `platform` has it. */
export function memoryFolder(
  root: string,
  files: Map<string, Uint8Array>,
  platform = "macos",
) {
  const under = (dir: string) =>
    [...files.keys()].filter((p) => p.startsWith(`${dir}/`));
  const time = (p: string) =>
    files.get(p)!.reduce((h, b) => (h * 31 + b) | 0, 7) >>> 0;
  const api = {
    env: { platform },
    layout: { tabs: async () => [] },
    files: {
      root: async () => root,
      list: async (dir: string) => {
        const names = new Map<string, boolean>();
        for (const p of under(dir)) {
          const [name, ...rest] = p.slice(dir.length + 1).split("/");
          names.set(name, rest.length > 0 || !!names.get(name));
        }
        return [...names].map(([name, isDir]) => ({
          name,
          isDir,
          size: isDir ? 0 : files.get(`${dir}/${name}`)!.length,
          modifiedMs: isDir ? 0 : time(`${dir}/${name}`),
        }));
      },
      stat: async (p: string) =>
        files.has(p)
          ? { isDir: false, size: files.get(p)!.length, modifiedMs: time(p) }
          : under(p).length
            ? { isDir: true, size: 0, modifiedMs: 1 }
            : null,
      read: async (p: string) => files.get(p)!.slice(),
      create: async (p: string, t: string) => {
        if (files.has(p)) throw Error("exists");
        files.set(p, bytes(t));
      },
      write: async (p: string, b: Uint8Array) => {
        files.set(p, b.slice());
      },
      process: async (p: string, fn: (t: string) => string) => {
        files.set(p, bytes(fn(text(files.get(p))!)));
      },
      trash: async (p: string) => {
        if (platform === "android")
          throw Error(`${p} can't be moved to the Trash here. [noTrash]`);
        files.delete(p);
      },
      rename: async (from: string, to: string) => {
        if (files.has(to)) throw Error("exists");
        files.set(to, files.get(from)!);
        files.delete(from);
      },
    },
  };
  return api as typeof api & Textus.Api;
}

/** Plugin storage in memory. */
export function memoryStorage() {
  const saved = new Map<string, unknown>();
  return {
    saved,
    get: async (key: string) => structuredClone(saved.get(key)),
    set: async (key: string, value: unknown) => {
      saved.set(key, structuredClone(value));
    },
  };
}

/** A plain folder in memory: files by path, each with a tag that changes
 *  with every write, as an ETag does. `calls` counts what a sync asked. */
export class MemoryPlain extends MemoryStore {
  tags = new Map<string, string>();
  calls: string[] = [];
  private n = 0;
  /** A file written by another app (the service's web app). */
  edit(path: string, value: string | Uint8Array) {
    this.values.set(path, typeof value === "string" ? bytes(value) : value);
    this.tags.set(path, `t${++this.n}`);
  }
  async put(key: string, value: Uint8Array) {
    await super.put(key, value);
    this.tags.set(key, `t${++this.n}`);
  }
  async create(key: string, value: Uint8Array) {
    const made = await super.create(key, value);
    if (made) this.tags.set(key, `t${++this.n}`);
    return made;
  }
  async remove(key: string) {
    this.calls.push(`DELETE ${key}`);
    await super.remove(key);
    this.tags.delete(key);
  }
  async list(enters: (dir: string) => boolean) {
    this.calls.push("LIST");
    const files = new Map<string, { size: number; tag: string }>();
    // Each folder's own entries: its files and the folders in it.
    const children = new Map<string, Set<string>>([["", new Set()]]);
    const add = (dir: string, name: string) =>
      children.set(dir, (children.get(dir) ?? new Set()).add(name));
    for (const [path, value] of this.values) {
      const parts = path.split("/");
      const dirs = parts
        .slice(0, -1)
        .map((_, i) => parts.slice(0, i + 1).join("/"));
      for (let i = 0; i < parts.length; i++)
        add(parts.slice(0, i).join("/"), parts[i]);
      if (parts[0] === ".textus-sync" || !dirs.every(enters)) continue;
      files.set(path, { size: value.length, tag: this.tags.get(path) ?? "" });
    }
    const entries = new Map(
      [...children].map(([dir, names]) => [dir, names.size]),
    );
    return { files, entries };
  }
  async read(path: string) {
    this.calls.push(`GET ${path}`);
    const value = this.values.get(path);
    return value ? { bytes: value.slice(), tag: this.tags.get(path)! } : null;
  }
  async stat(path: string) {
    const value = this.values.get(path);
    return value ? { size: value.length, tag: this.tags.get(path)! } : null;
  }
  async tagsOf(paths: string[]) {
    this.calls.push("TAGS");
    const out = new Map<string, { size: number; tag: string }>();
    for (const p of paths) {
      const stat = await this.stat(p);
      if (stat) out.set(p, stat);
    }
    return out;
  }
  async write(path: string, value: Uint8Array) {
    this.calls.push(`PUT ${path}`);
    await this.put(path, value);
    return this.stat(path);
  }
  async rename(from: string, to: string) {
    this.calls.push(`MOVE ${from} ${to}`);
    const value = this.values.get(from);
    if (!value || this.values.has(to)) return false;
    this.values.set(to, value);
    this.tags.set(to, this.tags.get(from)!);
    this.values.delete(from);
    this.tags.delete(from);
    return true;
  }
  folders: string[] = [];
  async removeFolder(path: string) {
    this.folders.push(path);
  }
}
