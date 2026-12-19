// Tags: labels you add to bookmarks, such as "pricing". They are stored without the "#".
(() => {
  const Stash = (globalThis.Stash ??= {});
  const MAX = 20;

  // "#Job Hunt!" -> "job-hunt". Returns "" if nothing usable is left.
  const normalize = (t) => String(t ?? "").normalize("NFC").toLowerCase().trim().replace(/\s+/g, "-")
    .replace(/[^\p{L}\p{M}\p{N}_-]/gu, "").replace(/^-+|-+$/g, "").slice(0, 30);

  const unique = (list) => [...new Set(list.map(normalize).filter(Boolean))].slice(0, MAX);
  const of = (b) => (Array.isArray(b.tags) ? b.tags : []); // bookmarks from older versions have none

  // "pricing, aws" or "#pricing #aws" -> ["pricing", "aws"]
  const fromList = (text) => unique(text.split(/[\s,#]+/));

  // "raise it next time #pricing" -> { note: "raise it next time", tags: ["pricing"] }
  // A tag needs a letter, so "we're #1" stays in the note.
  function fromNote(text) {
    const tags = [];
    const note = text.replace(/(^|\s)#([\p{L}\p{M}\p{N}_-]*\p{L}[\p{L}\p{M}\p{N}_-]*)(?=$|[\s.,;:!?])/gu, (_, before, tag) => { tags.push(tag); return before; });
    return { note: note.replace(/[ \t]{2,}/g, " ").trim(), tags: unique(tags) };
  }

  // [["pricing", 3], ["aws", 1]], most used first
  function count(bookmarks) {
    const n = new Map();
    for (const b of bookmarks) for (const t of of(b)) n.set(t, (n.get(t) || 0) + 1);
    return [...n].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }

  // Tags to offer while typing: ones that start with the word being typed, or the most used.
  function suggest(known, typed, used = [], max = 4) {
    const start = normalize(typed);
    return known.filter((t) => !used.includes(t) && t !== start && t.startsWith(start)).slice(0, max);
  }

  // The bookmarks that change when a tag is renamed, or removed if `to` is empty.
  function rename(bookmarks, from, to) {
    const name = normalize(to);
    return bookmarks.filter((b) => of(b).includes(from))
      .map((b) => ({ ...b, tags: unique(of(b).map((t) => (t === from ? name : t))) }));
  }

  Stash.tags = { normalize, unique, of, fromList, fromNote, count, suggest, rename };
})();
