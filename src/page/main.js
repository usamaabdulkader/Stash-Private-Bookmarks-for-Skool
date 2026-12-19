// Runs on supported sites: adds the buttons, and answers the Stash window.
(() => {
  const { store, sites, button, card, themes } = Stash;
  const saved = new Set();
  const alive = () => !!chrome.runtime?.id; // false after the extension is reloaded or updated
  let pageButton;

  // item: { ref, read() } from Stash.sites
  async function toggle(item) {
    if (!alive()) return card.show("Extension was updated. Refresh this page.");
    const { key } = item.ref;
    try {
      if (saved.has(key)) {
        const old = await store.get(key);
        await store.remove(key);
        card.show("Removed from Stash", { undo: old && (() => store.put(old)) });
      } else {
        await store.put(item.read());
        card.show("Stashed on this computer", { undo: () => store.remove(key), note: key });
      }
    } catch { card.show("Couldn't update your Stash. Refresh and try again."); }
  }

  const buttons = new Map(); // bookmark key -> its button in the feed

  function paintCards() {
    const items = sites.cards(), keys = new Set(items.map((i) => i.ref.key));
    for (const [key, btn] of buttons) if (!btn.isConnected || !keys.has(key)) { btn.remove(); buttons.delete(key); }
    for (const item of items) {
      const { key } = item.ref;
      if (!buttons.has(key)) {
        const btn = button.create("sb-card-btn", () => toggle(sites.cards().find((i) => i.ref.key === key) || item));
        buttons.set(key, btn);
        item.mount(btn);
      }
      button.paint(buttons.get(key), saved.has(key));
    }
  }

  function paintPageButton() {
    const here = sites.here();
    pageButton ??= button.create("sb-fab", () => { const now = sites.here(); if (now) toggle(now); });
    if (!here) return pageButton.remove();
    if (!pageButton.isConnected) document.body.append(pageButton);
    button.paint(pageButton, saved.has(here.ref.key), `Stash ${here.ref.type}`);
  }

  function refresh() { paintCards(); paintPageButton(); }

  let queued = false;
  function refreshSoon() {
    if (queued) return;
    queued = true;
    setTimeout(() => { queued = false; refresh(); }, 250);
  }

  // The Stash window asks which page is open, so it can offer to save it.
  chrome.runtime.onMessage.addListener((m, sender, reply) => {
    if (sender.id !== chrome.runtime.id) return;
    const here = sites.here();
    if (m?.type === "current") return void reply(here && { key: here.ref.key, type: here.ref.type, title: here.read().title });
    if (m?.type === "save" && here?.ref.key === m.key) {
      store.get(m.key).then((old) => old || store.put(here.read())).then(() => reply(true), () => reply(false));
      return true; // the reply comes later
    }
  });

  store.onChange((changes) => {
    for (const { key, now } of changes) now ? saved.add(key) : saved.delete(key);
    refresh();
  });

  themes.follow();
  store.all().then((list) => {
    for (const b of list) saved.add(b.key);
    refresh();
    new MutationObserver(refreshSoon).observe(document.body, { childList: true, subtree: true });
    // Some sites change the address without loading a new page.
    let last = location.href;
    setInterval(() => { if (location.href !== last) { last = location.href; refresh(); } }, 400);
  });
})();
