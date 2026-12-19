// The list of supported sites. The rest of Stash only talks to sites through this file.
//
// A site is an object with:
//   id         a short name, such as "skool"
//   keyPrefix  text that keeps its bookmarks apart from other sites', such as "example.com"
//   kinds      { post: ["Post", "Posts"], ... }: what can be saved, one and many
//   parse(url)      -> { type, group, slug, path, url }, or null if the address can't be saved
//   describe(ref)   -> { title, author, groupName } for the page that is open
//   findCards()     -> [{ href, mount(button), describe() }]: the items in a feed, and how to add a button to each
(() => {
  const Stash = (globalThis.Stash ??= {});
  const list = [];

  function add(site) { list.push(site); }

  function find(href) {
    let url;
    try { url = new URL(href); } catch { return null; }
    if (url.protocol !== "https:") return null;
    for (const site of list) {
      const found = site.parse(url);
      if (!found) continue;
      const { path, ...ref } = found;
      return { site, ref: { key: Stash.store.PREFIX + site.keyPrefix + path, ...ref } };
    }
    return null;
  }

  const parse = (href) => find(href)?.ref ?? null;

  // Builds a complete bookmark from what the site can tell us about it.
  function bookmark(ref, details) {
    const { clean, prettify } = Stash.text;
    return {
      ...ref,
      title: (clean(details.title) || prettify(ref.slug)).slice(0, 300),
      groupName: (clean(details.groupName) || prettify(ref.group)).slice(0, 200),
      author: clean(details.author).slice(0, 200),
      note: "",
      tags: [],
      pinned: false,
      savedAt: Date.now(),
    };
  }

  // What can be saved on the page that is open now.
  function here() {
    const found = find(location.href);
    return found && { ref: found.ref, read: () => bookmark(found.ref, found.site.describe(found.ref)) };
  }

  // The items in the feed that is open now.
  function cards() {
    return list.flatMap((site) => site.findCards().map((c) => {
      const ref = parse(c.href);
      return ref && { ref, mount: c.mount, read: () => bookmark(ref, c.describe()) };
    })).filter(Boolean);
  }

  const kinds = () => Object.assign({}, ...list.map((s) => s.kinds));

  Stash.sites = { add, parse, here, cards, kinds };
})();
