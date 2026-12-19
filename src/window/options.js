// The options menu: themes, export and import.
(() => {
  const { store, themes, backup, text, status } = Stash;
  const { $, el, icon } = Stash.dom;
  const inTab = location.hash === "#tab";
  const openTab = () => chrome.tabs.create({ url: `${location.href.split("#")[0]}#tab` });

  $("more").append(icon("more"));
  $("more").onclick = () => { $("menu").hidden = !$("menu").hidden; $("more").setAttribute("aria-expanded", !$("menu").hidden); };
  $("expand").append(icon("expand"));
  $("expand").hidden = inTab;
  $("expand").onclick = openTab;
  document.body.classList.toggle("tab", inTab);

  // ---- Themes ----
  const swatches = themes.names.map((name) => {
    const b = el("button", { className: "swatch", title: text.prettify(name), onclick: () => themes.choose(name) });
    b.setAttribute("role", "radio");
    b.setAttribute("aria-label", text.prettify(name));
    b.dataset.stashTheme = name;
    return b;
  });
  $("themes").append(...swatches);

  function showTheme(now) {
    $("themeName").textContent = text.prettify(now);
    for (const b of swatches) b.setAttribute("aria-checked", b.dataset.stashTheme === now);
    for (const i of document.querySelectorAll(".logo")) i.src = chrome.runtime.getURL(`icons/${now}-128.png`);
  }

  // ---- Backup ----
  $("export").onclick = async () => {
    const url = URL.createObjectURL(new Blob([backup.write(await store.all())], { type: "application/json" }));
    el("a", { href: url, download: `stash-${new Date().toISOString().slice(0, 10)}.json` }).click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  };
  // Choosing a file closes the small window, so importing happens in a full tab.
  $("import").onclick = () => (inTab ? $("file").click() : openTab());
  $("file").onchange = async () => {
    const file = $("file").files[0];
    $("file").value = "";
    if (!file) return;
    const added = backup.read(await file.text(), new Set((await store.all()).map((b) => b.key)));
    if (!added) return status.say("That isn't a Stash export file.");
    await store.putAll(added);
    status.say(`Imported ${added.length} new`);
  };

  Stash.options = { inTab, showTheme };
})();
