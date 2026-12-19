// Small text helpers.
(() => {
  const Stash = (globalThis.Stash ??= {});

  const clean = (t) => String(t ?? "").replace(/\s+/g, " ").trim();

  // "my-first-post" -> "My first post"
  function prettify(slug) {
    let t = slug;
    try { t = decodeURIComponent(slug); } catch {}
    t = t.replace(/-/g, " ").trim();
    return t.charAt(0).toUpperCase() + t.slice(1);
  }

  Stash.text = { clean, prettify };
})();
