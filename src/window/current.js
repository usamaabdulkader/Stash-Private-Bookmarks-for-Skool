// The strip at the top that saves the page open behind the window.
(() => {
  const { store, status } = Stash;
  const { $ } = Stash.dom;
  let page = null, tabId;

  async function find() {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      page = await chrome.tabs.sendMessage(tab.id, { type: "current" });
      tabId = tab.id;
    } catch { page = null; } // not a supported page
    render();
  }

  async function render() {
    const saved = page && !!(await store.get(page.key));
    $("here").hidden = !page;
    if (!page) return;
    $("hereLabel").textContent = `This ${page.type}`;
    $("hereTitle").textContent = page.title;
    $("hereSave").textContent = saved ? "Stashed" : "Stash";
    $("hereSave").classList.toggle("done", saved);
    $("hereSave").title = saved ? "Remove from Stash" : "";
  }

  $("hereSave").onclick = async () => {
    const old = await store.get(page.key);
    if (old) {
      await store.remove(old.key);
      return status.say("Removed", () => store.put(old));
    }
    const ok = await chrome.tabs.sendMessage(tabId, { type: "save", key: page.key }).catch(() => false);
    status.say(ok ? "Stashed" : "Couldn't save. Refresh the page and try again.");
  };
  store.onChange(render);

  Stash.current = { find };
})();
