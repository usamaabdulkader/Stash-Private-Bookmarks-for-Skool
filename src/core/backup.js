// Turns bookmarks into an export file and back.
(() => {
  const Stash = (globalThis.Stash ??= {});
  const str = (v, max) => (typeof v === "string" ? v.slice(0, max) : "");

  const write = (bookmarks) => JSON.stringify({ version: 1, bookmarks }, null, 2);

  // Returns the bookmarks in a file that aren't in `have`, or null if it isn't an export file.
  // Each one is rebuilt from its address, so only links to supported sites get in.
  function read(text, have = new Set()) {
    let list;
    try { list = JSON.parse(text).bookmarks; } catch {}
    if (!Array.isArray(list)) return null;
    const found = new Map();
    for (const b of list) {
      const ref = Stash.sites.parse(str(b?.url, 2000));
      if (!ref || have.has(ref.key)) continue;
      found.set(ref.key, {
        ...ref,
        title: str(b.title, 300) || Stash.text.prettify(ref.slug),
        groupName: str(b.groupName, 200) || Stash.text.prettify(ref.group),
        author: str(b.author, 200),
        note: str(b.note, 5000),
        tags: Array.isArray(b.tags) ? Stash.tags.unique(b.tags.filter((t) => typeof t === "string")) : [],
        pinned: b.pinned === true,
        savedAt: Number.isFinite(b.savedAt) ? b.savedAt : Date.now(),
      });
    }
    return [...found.values()];
  }

  Stash.backup = { write, read };
})();
