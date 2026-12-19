// Color themes. The colors are in themes.css. To add a theme, add its name here, its colors there, and its icons.
(() => {
  const Stash = (globalThis.Stash ??= {});
  const names = ["peel", "honey", "forest", "ink", "plum", "clay", "mono"];
  const pick = (name) => (names.includes(name) ? name : names[0]);

  const current = async () => pick((await chrome.storage.local.get("theme")).theme);
  const choose = (name) => chrome.storage.local.set({ theme: pick(name) });

  function onChange(fn) {
    chrome.storage.onChanged.addListener((c, area) => { if (area === "local" && c.theme) fn(pick(c.theme.newValue)); });
  }

  // Colors this page, and keeps up when the theme is changed somewhere else.
  async function follow(then = () => {}) {
    const apply = (name) => { document.documentElement.dataset.stashTheme = name; then(name); };
    onChange(apply);
    apply(await current().catch(() => names[0]));
  }

  Stash.themes = { names, pick, current, choose, onChange, follow };
})();
