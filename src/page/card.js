// The small card shown after saving or removing, with Undo and a box for a note and tags.
(() => {
  const Stash = (globalThis.Stash ??= {});

  // The icon's corner peels up, the bookmark goes under, and the corner closes.
  const PEEL = `<svg class="sb-peel" viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="14" class="sb-peel-top"/>
    <path class="sb-tick" d="M20 33l8 8 16-18" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
    <g class="sb-fold"><path d="M64 18L18 64h32a14 14 0 0 0 14-14z" class="sb-peel-under"/><path class="sb-mark" d="M41 41l12-12v28l-6-5-6 5z" fill="#F9C63F"/>
    <path d="M64 18c-9 4-23 6-31 8-5 1-7 3-8 7-2 9-3 22-7 31z" class="sb-peel-flap"/></g></svg>`;

  let card = null, noteKey = null, timer;

  function close() { clearTimeout(timer); card?.remove(); card = noteKey = null; }

  function closeAfter(ms) {
    clearTimeout(timer);
    timer = setTimeout(() => {
      // Stay open while the pointer is on it or a note is being typed.
      if (card?.matches(":hover") || card?.contains(document.activeElement)) closeAfter(1500);
      else close();
    }, ms);
  }

  // note: the key of a bookmark that a note can be added to.
  function show(text, { undo, note } = {}) {
    close();
    card = document.createElement("div");
    card.className = "sb-toast";
    Stash.button.shield(card);

    const row = document.createElement("div"), message = document.createElement("span");
    row.className = "sb-toast-row";
    if (note) row.innerHTML = PEEL;
    message.setAttribute("role", "status");
    message.textContent = text;
    row.append(message);
    if (undo) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = "Undo";
      btn.addEventListener("click", async (e) => { if (!e.isTrusted) return; close(); try { await undo(); } catch {} });
      row.append(btn);
    }
    card.append(row);

    if (note) {
      // An extension page in a frame, so the site's scripts can't read what is typed.
      const frame = document.createElement("iframe");
      frame.title = "Add a note or tags";
      frame.src = `${chrome.runtime.getURL("src/note/note.html")}#${encodeURIComponent(note)}`;
      card.append(frame);
      noteKey = note;
    }
    document.body.append(card);
    closeAfter(undo ? 7000 : 2600);
  }

  const same = (a, b) => a.note === b.note && String(a.tags ?? "") === String(b.tags ?? "");

  // Closes once the bookmark it is about gets a note or tags, or is removed.
  Stash.store.onChange((changes) => {
    for (const { key, before, now } of changes) {
      if (key !== noteKey || (now && (!before || same(before, now)))) continue;
      const shown = card; // by the time this runs, a newer card may have replaced it
      setTimeout(() => { if (card === shown) close(); }, now ? 900 : 0);
    }
  });

  Stash.card = { show, close };
})();
