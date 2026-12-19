// Tags in the Stash window: the filter bar, renaming and deleting, and the field used when editing.
(() => {
  const { store, tags, status } = Stash;
  const { $, el, iconButton } = Stash.dom;
  const SHORT = 6; // how many tags to show before "more"
  let picked = [], expanded = false, renaming = false, changed = () => {};

  function toggle(tag) {
    picked = picked.includes(tag) ? picked.filter((t) => t !== tag) : [...picked, tag];
    renaming = false;
    changed();
  }

  // Changes a tag on every bookmark that has it, with undo.
  async function change(from, to) {
    const all = await store.all(), before = all.filter((b) => tags.of(b).includes(from));
    await store.putAll(tags.rename(all, from, to));
    renaming = false;
    picked = to ? [to] : [];
    status.say(to ? `Renamed to #${to}` : `Deleted #${from}`, () => store.putAll(before));
    await Stash.list.load(); // the list must know the new name, or the filter on it is dropped
  }

  function manage(tag, n) {
    if (renaming) {
      const input = el("input", { value: tag, maxLength: 30, required: true });
      input.setAttribute("aria-label", `New name for ${tag}`);
      const cancel = () => { renaming = false; changed(); };
      return el("form", {
        onsubmit: (e) => {
          e.preventDefault();
          const to = tags.normalize(input.value);
          if (!to) return input.focus();
          to === tag ? cancel() : change(tag, to);
        },
        onkeydown: (e) => { if (e.key === "Escape") { e.preventDefault(); cancel(); } },
      }, input, el("button", { className: "main", textContent: "Rename" }), el("button", { className: "text", type: "button", textContent: "Cancel", onclick: cancel }));
    }
    return el("div", {}, el("span", { textContent: `#${tag} is on ${n} bookmark${n === 1 ? "" : "s"}` }),
      iconButton("edit", `Rename #${tag}`, () => { renaming = true; changed(); $("tagTools").querySelector("input").select(); }),
      iconButton("remove", `Delete #${tag} from all bookmarks`, () => change(tag, "")));
  }

  // all: every bookmark. shown: the ones that match right now, so counts and choices narrow as you filter.
  function render(all, shown) {
    const counts = new Map(tags.count(shown));
    const names = [...picked, ...[...counts.keys()].filter((t) => !picked.includes(t))];
    const visible = expanded ? names : names.slice(0, Math.max(SHORT, picked.length));
    const buttons = visible.map((t) => {
      const b = el("button", { className: "tag", textContent: `#${t} ${counts.get(t) || 0}`, onclick: () => toggle(t) });
      b.setAttribute("aria-pressed", picked.includes(t));
      return b;
    });
    if (names.length > SHORT) {
      buttons.push(el("button", { className: "tag more", textContent: expanded ? "Show fewer" : `${names.length - visible.length} more`, onclick: () => { expanded = !expanded; changed(); } }));
    }
    $("tags").hidden = !names.length;
    $("tags").replaceChildren(...buttons);

    const [only, ...others] = picked;
    $("tagTools").hidden = !only || others.length > 0;
    $("tagTools").replaceChildren(...($("tagTools").hidden ? [] : [manage(only, all.filter((b) => tags.of(b).includes(only)).length)]));
  }

  // Tags to filter by. Forgets any that no longer exist.
  function active(all) {
    const known = new Set(all.flatMap(tags.of));
    picked = picked.filter((t) => known.has(t));
    return picked;
  }

  // A text box for a bookmark's tags, offering ones already in use.
  function field(current, all) {
    const known = tags.count(all).map(([t]) => t);
    const input = el("input", { value: current.join(", "), placeholder: "pricing, aws", autocomplete: "off" });
    input.setAttribute("aria-label", "Tags");
    const offers = el("div", { className: "offers" });
    const typing = () => input.value.split(/[\s,#]+/).at(-1);
    function offer() {
      const used = tags.fromList(input.value);
      offers.replaceChildren(...tags.suggest(known, used.includes(typing()) && known.includes(typing()) ? "" : typing(), used).map((t) =>
        el("button", { className: "tag", type: "button", textContent: `#${t}`, onclick: () => {
          const word = typing(), keep = known.includes(word) || !t.startsWith(tags.normalize(word)) ? input.value : input.value.slice(0, input.value.length - word.length);
          input.value = [...tags.fromList(keep), t].join(", ");
          offer();
          input.focus();
        } })));
    }
    input.oninput = offer;
    offer();
    return { node: el("label", {}, "Tags", input, offers), read: () => tags.fromList(input.value) };
  }

  Stash.tagBar = { toggle, active, render, field, onChange: (fn) => { changed = fn; } };
})();
