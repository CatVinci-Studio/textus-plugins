/**
 * The two listings a plain folder is read by, parsed without a DOM (the
 * host has none): WebDAV's PROPFIND multistatus and S3's ListObjectsV2.
 * Only what change detection needs: a name, whether it is a folder, its
 * size, its ETag and time.
 */

export interface Listed {
  /** The href (WebDAV) or key (S3), still as the server wrote it. */
  name: string;
  folder: boolean;
  size: number;
  etag?: string;
  modified?: string;
}

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
};
export function unescapeXml(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (all, name: string) => {
    if (name[0] === "#")
      return String.fromCodePoint(
        name[1].toLowerCase() === "x"
          ? parseInt(name.slice(2), 16)
          : Number(name.slice(1)),
      );
    return ENTITIES[name] ?? all;
  });
}

/** The text of the first `<tag>` in `xml`, whatever its namespace prefix. */
function field(xml: string, tag: string): string | undefined {
  const match = new RegExp(
    `<(?:[\\w.-]+:)?${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</(?:[\\w.-]+:)?${tag}>`,
    "i",
  ).exec(xml);
  return match ? unescapeXml(match[1].trim()) : undefined;
}

/** Every `<tag>...</tag>` block in `xml`. */
function blocks(xml: string, tag: string): string[] {
  const re = new RegExp(
    `<(?:[\\w.-]+:)?${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</(?:[\\w.-]+:)?${tag}>`,
    "gi",
  );
  return [...xml.matchAll(re)].map((m) => m[1]);
}

/** A PROPFIND answer's entries; a propstat that isn't 200 says nothing. */
export function parseMultistatus(xml: string): Listed[] {
  return blocks(xml, "response").flatMap((response) => {
    const href = field(response, "href");
    if (!href) return [];
    const ok = blocks(response, "propstat").filter((p) =>
      / 200 /.test(` ${field(p, "status") ?? "HTTP/1.1 200 OK"} `),
    );
    const props = ok.join("\n");
    const folder = /<(?:[\w.-]+:)?collection\s*\/?>/i.test(
      field(props, "resourcetype") ?? "",
    );
    const size = Number(field(props, "getcontentlength") ?? 0);
    return [
      {
        name: href,
        folder,
        size: Number.isFinite(size) ? size : 0,
        etag: field(props, "getetag") || undefined,
        modified: field(props, "getlastmodified") || undefined,
      },
    ];
  });
}

/** A ListObjectsV2 page: its objects, and the token for the next one. */
export function parseObjectList(xml: string): {
  items: Listed[];
  next?: string;
} {
  const items = blocks(xml, "Contents").flatMap((c) => {
    const key = field(c, "Key");
    if (key === undefined) return [];
    return [
      {
        name: key,
        folder: false,
        size: Number(field(c, "Size") ?? 0) || 0,
        etag: field(c, "ETag"),
        modified: field(c, "LastModified"),
      },
    ];
  });
  const truncated = field(xml, "IsTruncated") === "true";
  return {
    items,
    next: truncated ? field(xml, "NextContinuationToken") : undefined,
  };
}

/** The next page a Link header names (Nutstore pages long listings). */
export function nextLink(header: string | undefined): string | null {
  return header
    ? (/<([^>]+)>\s*;\s*rel="?next"?/i.exec(header)?.[1] ?? null)
    : null;
}

export const PROPFIND_BODY = `<?xml version="1.0" encoding="utf-8"?>
<d:propfind xmlns:d="DAV:"><d:prop><d:resourcetype/><d:getcontentlength/><d:getetag/><d:getlastmodified/></d:prop></d:propfind>`;
