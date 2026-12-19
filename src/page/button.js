// The Stash buttons shown on a site's pages.
(() => {
  const Stash = (globalThis.Stash ??= {});
  const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3.5h12a1 1 0 0 1 1 1V21l-7-4.6L5 21V4.5a1 1 0 0 1 1-1z"/></svg>';

  // Keeps clicks on Stash from closing something the site has opened on top of the page.
  function shield(node) {
    for (const t of ["pointerdown", "mousedown", "mouseup", "click"]) node.addEventListener(t, (e) => e.stopPropagation());
  }

  function create(className, onClick) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = className;
    btn.dataset.stash = "";
    btn.innerHTML = `${ICON}<span></span>`;
    shield(btn);
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      if (e.isTrusted) onClick(); // ignore clicks faked by scripts on the page
    });
    return btn;
  }

  // Only touches the page when something changed, because every change triggers another check.
  function paint(btn, saved, text = "Stash") {
    const label = saved ? "Remove from Stash" : "Stash", shown = saved ? "Stashed" : text;
    if (btn.getAttribute("aria-pressed") !== String(saved)) btn.setAttribute("aria-pressed", saved);
    if (btn.title !== label) { btn.title = label; btn.setAttribute("aria-label", label); }
    if (btn.lastChild.textContent !== shown) btn.lastChild.textContent = shown;
  }

  Stash.button = { create, paint, shield };
})();
