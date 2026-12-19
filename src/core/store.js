// Saves bookmarks in this browser. The only file that reads or writes them.
(() => {
  const Stash = (globalThis.Stash ??= {});
  const PREFIX = "b:";
  const isBookmark = (key) => key.startsWith(PREFIX);

  // Each bookmark has its own storage key, so saves from two tabs can't overwrite each other.
  async function all() {
    const data = await chrome.storage.local.get(null);
    return Object.entries(data).filter(([k]) => isBookmark(k)).map(([, b]) => b);
  }
  const get = async (key) => (await chrome.storage.local.get(key))[key];
  const put = (b) => chrome.storage.local.set({ [b.key]: b });
  const putAll = (list) => chrome.storage.local.set(Object.fromEntries(list.map((b) => [b.key, b])));
  const remove = (key) => chrome.storage.local.remove(key);

  // Calls fn with [{ key, before, now }] whenever bookmarks change, in any tab.
  function onChange(fn) {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== "local") return;
      const list = Object.entries(changes).filter(([k]) => isBookmark(k))
        .map(([key, c]) => ({ key, before: c.oldValue, now: c.newValue }));
      if (list.length) fn(list);
    });
  }

  Stash.store = { PREFIX, isBookmark, all, get, put, putAll, remove, onChange };
})();
