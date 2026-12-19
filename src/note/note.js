// The note box. It runs in its own frame, so the page around it can't see inside.
const { store, tags, themes } = Stash;
const key = decodeURIComponent(location.hash.slice(1));
const form = document.querySelector("form"), input = document.querySelector("input"), offers = document.querySelector("#offers");
let known = [];
themes.follow();

// Offers tags as buttons: the most used, or ones that match a "#" being typed.
function offer() {
  const typing = /(?:^|\s)#([^\s#]*)$/.exec(input.value)?.[1] ?? "";
  const used = tags.fromNote(input.value).tags.filter((t) => t !== tags.normalize(typing) || known.includes(t));
  const list = tags.suggest(known, used.includes(tags.normalize(typing)) ? "" : typing, used);
  offers.replaceChildren(...list.map((t) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = `#${t}`;
    b.addEventListener("click", () => {
      const text = used.includes(tags.normalize(typing)) ? input.value : input.value.replace(/(^|\s)#[^\s#]*$/, "$1");
      input.value = `${text.trim()} #${t} `.trimStart();
      input.focus();
      offer();
    });
    return b;
  }));
  if (!known.length) offers.textContent = "Add #tags to find it by topic later";
}

input.addEventListener("input", offer);
store.all().then((all) => { known = tags.count(all).map(([t]) => t); offer(); });

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const typed = tags.fromNote(input.value);
  if (!typed.note && !typed.tags.length) return input.focus();
  const b = store.isBookmark(key) && await store.get(key);
  if (b) await store.put({ ...b, note: typed.note || b.note, tags: tags.unique([...tags.of(b), ...typed.tags]) });
  const done = document.createElement("p");
  done.textContent = b ? "Saved" : "This bookmark was removed";
  document.body.replaceChildren(done);
});
