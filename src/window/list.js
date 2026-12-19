// The list of bookmarks: searching, filtering, sorting, and the rows themselves.
(() => {
  const { store, sites, status, tags, tagBar } = Stash;
  const { $, el, icon, iconButton } = Stash.dom;
  const KINDS = sites.kinds();
  const kind = (type) => KINDS[type] || ["Page", "Pages"];
  const SORTS = {
    new: (a, b) => b.savedAt - a.savedAt,
    old: (a, b) => a.savedAt - b.savedAt,
    az: (a, b) => a.title.localeCompare(b.title),
  };

  let items = [], type = "", editing = null;

  // Bookmarks that match every word and every tag, of one type (or any), in order.
  function search(list, { text = "", type = "", sort = "new", picked = [] } = {}) {
    const words = text.toLowerCase().split(/\s+/).filter(Boolean);
    return list.filter((b) => {
      const all = `${b.title} ${b.author} ${b.note} ${b.groupName} ${tags.of(b).map((t) => `#${t}`).join(" ")}`.toLowerCase();
      return (!type || b.type === type) && picked.every((t) => tags.of(b).includes(t)) && words.every((w) => all.includes(w));
    }).sort(SORTS[sort]);
  }

  async function remove(b) {
    await store.remove(b.key);
    status.say("Removed", () => store.put(b));
  }

  function row(b) {
    const date = new Date(b.savedAt).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
    const meta = [kind(b.type)[0], b.pinned && b.type !== "community" && b.groupName, b.author, date];
    const body = el("div", { className: "body" },
      el("a", { className: "title", href: b.url, target: "_blank", rel: "noopener", textContent: b.title, title: b.title }),
      el("div", { className: "meta", textContent: meta.filter(Boolean).join(" · ") }));
    if (b.note) body.append(el("p", { className: "note", textContent: b.note }));
    if (tags.of(b).length) {
      body.append(el("div", { className: "rowTags" }, ...tags.of(b).map((t) =>
        el("button", { className: "tag", textContent: `#${t}`, title: `Filter by #${t}`, onclick: () => tagBar.toggle(t) }))));
    }
    const pin = iconButton("pin", b.pinned ? "Unpin" : "Pin to top", () => store.put({ ...b, pinned: !b.pinned }));
    pin.classList.toggle("on", !!b.pinned);
    return el("li", {}, el("div", { className: "kind" }, icon(b.type)), body, el("div", { className: "acts" }, pin,
      iconButton("edit", "Edit", () => { editing = b.key; render(); showEditor(); }),
      iconButton("remove", "Remove", () => remove(b))));
  }

  function editRow(b) {
    const title = el("input", { value: b.title, maxLength: 300, required: true });
    const note = el("textarea", { value: b.note, maxLength: 5000 });
    const labels = tagBar.field(tags.of(b), items);
    const done = () => { editing = null; load(); };
    async function onsubmit(e) {
      e.preventDefault();
      const now = await store.get(b.key) || b;
      editing = null;
      // "#tags" typed into the note count too, but a note that wasn't touched stays as it is.
      const typed = note.value === b.note ? { note: b.note, tags: [] } : tags.fromNote(note.value);
      await store.put({ ...now, title: title.value.trim() || b.title, note: typed.note, tags: tags.unique([...labels.read(), ...typed.tags]) });
      load();
    }
    const onkeydown = (e) => { if (e.key === "Escape") { e.preventDefault(); done(); } };
    return el("li", {}, el("form", { onsubmit, onkeydown }, el("label", {}, "Title", title), el("label", {}, "Note", note), labels.node,
      el("div", { className: "buttons" }, el("button", { className: "main", textContent: "Save" }),
        el("button", { className: "text", type: "button", textContent: "Cancel", onclick: done }))));
  }

  function showEditor() {
    const note = document.querySelector("#list textarea");
    note?.focus({ preventScroll: true });
    note?.closest("li").scrollIntoView({ block: "nearest" });
  }

  function renderChips() {
    const count = (t) => items.filter((b) => b.type === t).length;
    if (type && !count(type)) type = "";
    const chip = (value, label, n) => {
      const c = el("button", { textContent: `${label} ${n}`, onclick: () => { type = value; render(); } });
      c.setAttribute("aria-pressed", type === value);
      return c;
    };
    $("chips").replaceChildren(...(items.length ? [chip("", "All", items.length)] : []),
      ...Object.keys(KINDS).filter(count).map((t) => chip(t, kind(t)[1], count(t))));
  }

  function render() {
    renderChips();
    const shown = search(items, { text: $("q").value, type, sort: $("sort").value, picked: tagBar.active(items) });
    tagBar.render(items, shown);
    const pinned = shown.filter((b) => b.pinned), groups = new Map();
    for (const b of shown) if (!b.pinned) groups.set(b.group, [...(groups.get(b.group) || []), b]);
    const section = (name, list) => el("section", {}, el("h2", { textContent: name }),
      el("ul", {}, ...list.map((b) => (b.key === editing ? editRow(b) : row(b)))));
    $("list").replaceChildren(...(pinned.length ? [section("Pinned", pinned)] : []),
      ...[...groups.values()].map((list) => section(list[0].groupName, list)));

    $("empty").hidden = shown.length > 0;
    $("empty").querySelector("strong").textContent = items.length ? "Nothing matches" : "Nothing stashed yet";
    $("empty").querySelector("p").textContent = items.length ? "Try another word or filter."
      : "Click Stash on a post, lesson or course and it will be tucked away here.";
  }

  async function load() { items = await store.all(); render(); }

  tagBar.onChange(render);
  $("q").oninput = $("sort").onchange = render;
  store.onChange(() => { if (!editing) load(); }); // don't redraw over something that's being typed

  Stash.list = { load, search };
})();
