import { encodePath, require } from "./http";
import {
  PROPFIND_BODY,
  nextLink,
  parseMultistatus,
  type Listed,
} from "./listing";
import type { RemoteStore, Stat } from "./transport";

/** A path's folder ("" for one at the top). */
export const parentOf = (path: string) =>
  path.slice(0, Math.max(0, path.lastIndexOf("/")));

/**
 * What a run knows of a WebDAV folder tree, relative to the remote folder
 * ("" is it): folders seen there, and folders whose subfolders are all
 * known (listed, or made empty here). A file goes into a folder known to
 * be missing with its MKCOLs first, from the top down - not after a PUT
 * refused for it, then MKCOLs refused for theirs (Nutstore's 409s).
 */
export class FolderMap {
  private present = new Set<string>();
  private complete = new Set<string>();
  private missing = new Set<string>();
  /** `dir` listed: there, and its folders are `children`. */
  listed(dir: string, children: string[]) {
    this.missing.delete(dir);
    this.present.add(dir);
    for (const c of children) this.present.add(dir ? `${dir}/${c}` : c);
    this.complete.add(dir);
  }
  /** `dir` there; `empty`: made here just now, so nothing is in it. */
  there(dir: string, empty = false) {
    this.missing.delete(dir);
    this.present.add(dir);
    if (empty) this.complete.add(dir);
  }
  /** `dir` listed, and not there. */
  absent(dir: string) {
    this.gone(dir);
    this.missing.add(dir);
  }
  gone(dir: string) {
    for (const set of [this.present, this.complete])
      for (const d of [...set])
        if (d === dir || d.startsWith(`${dir}/`)) set.delete(d);
  }
  known(dir: string) {
    return this.complete.has(dir);
  }
  /** true: there; false: missing; undefined: not known. */
  has(dir: string): boolean | undefined {
    if (this.present.has(dir)) return true;
    if (this.missing.has(dir)) return false;
    if (!dir) return undefined;
    const parent = parentOf(dir);
    if (this.complete.has(parent)) return false;
    // Under a folder that is missing, missing too.
    return this.has(parent) === false ? false : undefined;
  }
}

/** One folder as a Depth-1 PROPFIND (and the pages it names) lists it. */
export interface FolderListing {
  files: Map<string, Stat>;
  folders: string[];
}

/** `dir` listed by name; null when it isn't there. What it holds is
 *  learnt (FolderMap). `each` hears of each entry as it is read. */
export async function listFolder(
  store: RemoteStore,
  dir: string,
  each: () => void = () => {},
): Promise<FolderListing | null> {
  const root = store.folderUrl();
  let url: string | null = dir ? `${root}${encodePath(dir)}/` : root;
  const base = new URL(url);
  const out: FolderListing = { files: new Map(), folders: [] };
  while (url) {
    const res = await store.request(
      "PROPFIND",
      url,
      new TextEncoder().encode(PROPFIND_BODY),
      { Depth: "1", "Content-Type": "application/xml; charset=utf-8" },
    );
    if (res.status === 404) {
      store.folders.absent(dir);
      return null;
    }
    require(res);
    for (const item of parseMultistatus(await res.text())) {
      const name = childName(base, item);
      if (name === null) continue;
      each();
      if (item.folder) out.folders.push(name);
      else out.files.set(name, statOf(item));
    }
    const next = nextLink(res.headers["link"]);
    url =
      next && new URL(next, url).origin === base.origin
        ? new URL(next, url).toString()
        : null;
  }
  store.folders.listed(dir, out.folders);
  return out;
}

export function statOf(item: Listed): Stat {
  return { size: item.size, tag: tagOf(item.etag, item.size, item.modified) };
}

/** The tag of an answer's headers, as a listing's would be. */
export function tagOf(
  etag: string | undefined,
  size: number,
  modified: string | undefined,
): string {
  const e = etag?.trim().replace(/^W\//, "").replace(/^"|"$/g, "");
  if (e) return e;
  return modified ? `${size}@${Date.parse(modified) || modified}` : "";
}

/** An entry's name in the folder listed at `base`; null for the folder
 *  itself, or for an href that isn't in it. */
function childName(base: URL, item: Listed): string | null {
  // By hand, not as a URL: a server that leaves "#" or "?" unescaped in
  // an href still names the file.
  let path: string;
  try {
    path = item.name
      .replace(/^[a-z][a-z0-9+.-]*:\/\/[^/]*/i, "")
      .split("/")
      .map(decodeURIComponent)
      .join("/");
  } catch {
    return null;
  }
  const folder = decodeURIComponent(base.pathname).replace(/\/?$/, "/");
  const rest = path.replace(/\/$/, "");
  if (!`${rest}/`.startsWith(folder) || `${rest}/` === folder) return null;
  const name = rest.slice(folder.length);
  return name && !name.includes("/") ? name : null;
}
