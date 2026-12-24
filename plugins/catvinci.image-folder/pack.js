// The document and its pictures as one zip: which pictures its Markdown
// shows, where each goes in the zip, and the text with the links that must
// change. Pure functions on "/"-separated paths; a plain script the host
// and the tests read.
(function (root) {
  "use strict";
  var PICTURE = root.imageFolder.PICTURE;

  // Code and comments first, so a link written inside one is left alone.
  var CODE = [
    "^[ \\t>]*(?:(?:[-*+]|\\d+[.)])[ \\t]+)?(`{3,}(?=[^`\\n]*$)|~{3,})[^]*?(?:^[ \\t>]*\\1[`~]*[ \\t]*$|(?![^]))",
    "(?<!`)(`+)(?!`)(?:(?!\\n[ \\t]*\\r?\\n)[^])*?(?<!`)\\2(?!`)",
    "<!--[^]*?-->",
  ].join("|");
  var ANGLED = "<[^<>\\n]*>";
  var PLAIN = "(?:\\\\.|[^\\s()\\\\<]|\\((?:\\\\.|[^\\s()\\\\])*\\))(?:\\\\.|[^\\s()\\\\]|\\((?:\\\\.|[^\\s()\\\\])*\\))*";
  var LINKS = new RegExp(
    [
      "(?:" + CODE + ")",
      // ![[target#part|words]]
      "!\\[\\[([^\\]|#\\n]+)(?:#[^\\]|\\n]*)?(?:\\|([^\\]\\n]*))?\\]\\]",
      // ](target "title")
      "(\\]\\([ \\t]*)(" + ANGLED + "|" + PLAIN + ")(?=[\\s)])",
      // <img src="target">
      "(<img\\b[^>]*?\\ssrc\\s*=\\s*)(\"[^\"]*\"|'[^']*')",
      // [name]: target
      "(^ {0,3}\\[(?!\\^)[^\\]\\n]+\\]:[ \\t]*)(" + ANGLED + "|\\S+)",
    ].join("|"),
    "gim",
  );

  /** What a link's target says: out of its brackets or quotes, escapes read. */
  function read(raw, html) {
    var text = /^[<"']/.test(raw) ? raw.slice(1, -1) : raw;
    if (html) return text.trim().replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");
    return text.replace(/\\([!-/:-@[-`{-~])/g, "$1");
  }

  /** Whether `target` is a picture in a file, not on the web or in the text. */
  function local(target) {
    if (/^(?:[a-z][a-z0-9+.-]+:|\/\/)/i.test(target) && !/^file:/i.test(target)) return false;
    return PICTURE.test(target.replace(/[?#].*$/, "")) || PICTURE.test(target);
  }

  /** Each link of `text` to a picture file through `change({ target, wiki })`,
   *  which gives the path to link to instead, or null to leave it. */
  function eachPicture(text, change) {
    return String(text || "").replace(LINKS, function (all, fence, ticks, wiki, words, inline, to, img, src, def, ref) {
      if (wiki !== undefined) {
        var name = wiki.trim();
        if (!local(name)) return all;
        var path = change({ target: name, wiki: true });
        if (path === null) return all;
        // "300" or "300x200" is a size, written after a "|" in an image.
        var alt = /^\s*\d+(?:\s*x\s*\d+)?\s*$/.test(words || "") ? "|" + words.trim() : (words || "").trim();
        return "![" + alt.replace(/[[\]]/g, "") + "](" + url(path) + ")";
      }
      var lead = inline || img || def;
      if (!lead) return all;
      var raw = to || src || ref;
      var target = read(raw, !!img);
      if (!local(target)) return all;
      var next = change({ target: target, wiki: false });
      if (next === null) return all;
      return lead + (img ? raw[0] + url(next) + raw[0] : url(next));
    });
  }

  /** `path` as a link target: nothing in it ends the link or needs escaping. */
  function url(path) {
    return encodeURI(path).replace(/[()'#?&]/g, function (c) {
      return "%" + c.charCodeAt(0).toString(16).toUpperCase();
    });
  }

  /** The links to picture files in `text`, each once. */
  function pictures(text) {
    var out = [];
    eachPicture(text, function (link) {
      var seen = out.some(function (o) {
        return o.target === link.target && o.wiki === link.wiki;
      });
      if (!seen) out.push(link);
      return null;
    });
    return out;
  }

  /** The files a target may name: as written, and with %20 and the like
   *  read, each also without a ?query or #part. */
  function spellings(target) {
    var plain = target.replace(/^file:\/\/(?:localhost)?/i, "").replace(/^\/([a-z]:)/i, "$1");
    var out = [];
    [plain, plain.replace(/[?#].*$/, "")].forEach(function (form) {
      var decoded = form;
      try {
        decoded = decodeURIComponent(form);
      } catch {
        // A lone "%": the name is as written.
      }
      [decoded, form].forEach(function (f) {
        f = f.replace(/\\/g, "/");
        if (f && out.indexOf(f) < 0) out.push(f);
      });
    });
    return out;
  }

  /** `rel`, written in a document in `dir`, as a full path. */
  function join(dir, rel) {
    var parts = dir.split("/");
    rel.split("/").forEach(function (part) {
      if (part === "..") parts.pop();
      else if (part && part !== ".") parts.push(part);
    });
    return parts.join("/");
  }

  /**
   * Where each file goes in the zip of the document at `doc`: one in the
   * document's folder keeps its place, so its links stay as they are; any
   * other goes in "<name>.assets/". `files` are full paths, `file` → place.
   */
  function places(doc, files) {
    var base = root.imageFolder.dirOf(doc) + "/";
    var assets = root.imageFolder.baseOf(root.imageFolder.assetsOf(doc)) + "/";
    var out = new Map();
    var taken = new Set([root.imageFolder.baseOf(doc).toLowerCase()]);
    var put = function (file, place) {
      out.set(file, place);
      taken.add(place.toLowerCase());
    };
    files.forEach(function (file) {
      if (file.startsWith(base)) put(file, file.slice(base.length));
    });
    files.forEach(function (file) {
      if (out.has(file)) return;
      var name = root.imageFolder.baseOf(file);
      var dot = name.lastIndexOf(".");
      var place = assets + name;
      for (var n = 1; taken.has(place.toLowerCase()); n++)
        place = assets + name.slice(0, dot) + "-" + n + name.slice(dot);
      put(file, place);
    });
    return out;
  }

  /** `text` for the zip: a link changes only when following it as written
   *  from the zip's top wouldn't reach its picture. `found(link)` is the
   *  full path of the link's file, null for none. */
  function relinked(text, found, placeOf) {
    return eachPicture(text, function (link) {
      var file = found(link);
      if (!file) return null;
      var place = placeOf.get(file);
      var stays =
        !link.wiki &&
        spellings(link.target).some(function (s) {
          return !/^(?:\/|[a-z]:)/i.test(s) && s.split("/").indexOf("..") < 0 && join("", s) === "/" + place;
        });
      return stays ? null : place;
    });
  }

  root.imagePack = {
    pictures: pictures,
    spellings: spellings,
    join: join,
    places: places,
    relinked: relinked,
  };
})(globalThis);
