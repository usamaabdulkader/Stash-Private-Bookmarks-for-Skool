// Helpers for building the Stash window.
(() => {
  const $ = (id) => document.getElementById(id);
  const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };

  // Fixed drawings only. Nothing from a page or a bookmark ever goes through innerHTML.
  const ICONS = {
    post: '<path d="M4 5h16v11H9l-5 4z"/>',
    lesson: '<circle cx="12" cy="12" r="8.5"/><path d="M10 8.5v7l5.5-3.5z"/>',
    course: '<path d="M12 6.5C9.5 5 7 4.5 4 5v13c3-.5 5.5 0 8 1.5 2.5-1.5 5-2 8-1.5V5c-3-.5-5.5 0-8 1.5zM12 6.5v13"/>',
    community: '<circle cx="9" cy="8.5" r="3.5"/><path d="M3 19c.5-3.5 2.5-5 6-5s5.5 1.5 6 5M15.5 5.5a3.5 3.5 0 0 1 0 6M17.5 14.5c2 .6 3.200 2 3.5 4.5"/>',
    pin: '<path d="M9 4h6l-1 6 3.5 3.5h-11L10 10zM12 13.5V20"/>',
    edit: '<path d="M5 19l1-4L16 5l3 3L9 18z"/>',
    remove: '<path d="M5 7h14M10 7V4.5h4V7M7 7l1 12.5h8L17 7"/>',
    expand: '<path d="M11 5H5v14h14v-6M14 5h5v5M19 5l-8 8"/>',
    more: '<path d="M4 8h9M19 8h1M4 16h1M11 16h9"/><circle cx="16" cy="8" r="2.5"/><circle cx="8" cy="16" r="2.5"/>',
    page: '<path d="M7 4h7l4 4v12H7zM14 4v4h4"/>',
  };
  function icon(name) {
    const t = document.createElement("template");
    t.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${Object.hasOwn(ICONS, name) ? ICONS[name] : ICONS.page}</svg>`;
    return t.content.firstChild;
  }
  function iconButton(name, label, onclick) {
    const b = el("button", { className: "icon", title: label, onclick }, icon(name));
    b.setAttribute("aria-label", label);
    return b;
  }

  Stash.dom = { $, el, icon, iconButton };
})();
