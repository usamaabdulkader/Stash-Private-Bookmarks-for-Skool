// Everything Stash knows about skool.com. If Skool changes its pages, this is the file to fix.
(() => {
  const { clean, prettify } = Stash.text;
  const ORIGIN = "https://www.skool.com";

  // First part of an address that is one of Skool's own pages, not a community.
  const RESERVED = new Set(["discovery", "community", "signup", "login", "settings", "legal",
    "chat", "games", "pricing", "affiliate", "affiliates", "careers", "search", "notifications"]);
  // Second part of an address that is a tab of a community, not a post.
  const TABS = new Set(["classroom", "calendar", "about", "members", "map", "leaderboards", "-", "settings", "plans"]);

  function parse(url) {
    if (!/^(www\.)?skool\.com$/.test(url.hostname)) return null;
    const [group, second, third, ...more] = url.pathname.split("/").filter(Boolean);
    if (!group || group.startsWith("@") || RESERVED.has(group) || more.length) return null;
    const make = (type, path, slug) => ({ type, group, slug, path, url: ORIGIN + path });

    if (!second || (second === "about" && !third)) return make("community", `/${group}`, group);
    if (second === "classroom" && third) {
      const path = `/${group}/classroom/${third}`, lesson = url.searchParams.get("md");
      return lesson ? make("lesson", `${path}?md=${encodeURIComponent(lesson)}`, lesson) : make("course", path, third);
    }
    return third || TABS.has(second) ? null : make("post", `/${group}/${second}`, second);
  }

  // ---- Reading pages. Skool's class names change on every release, so this uses links only. ----

  // The data Skool puts in the page. It describes the first page loaded, so it can be out of date.
  function pageData() {
    try { return JSON.parse(document.getElementById("__NEXT_DATA__").textContent).props.pageProps || {}; }
    catch { return {}; }
  }

  // Every post in a feed has a link to its comments that ends in "?p=...".
  const postLinks = (root) => [...root.querySelectorAll('a[href*="?p="]')].filter((a) => parse(new URL(a.href))?.type === "post");

  // The largest element that still holds only this one post.
  function cardOf(link) {
    let n = link;
    while (n.parentElement && n.parentElement !== document.body &&
           postLinks(n.parentElement).every((a) => a.pathname === link.pathname)) n = n.parentElement;
    return n;
  }

  // The row with the like button and comment count.
  function actionRow(link, card) {
    let n = link.parentElement;
    while (n && n !== card && !n.querySelector("button:not([data-stash])")) n = n.parentElement;
    return n || card;
  }

  function groupName(group) {
    const g = pageData().currentGroup;
    return (g?.name === group && clean(g.metadata?.displayName)) || prettify(group);
  }

  function readCard(link) {
    const card = cardOf(link);
    const title = [...card.querySelectorAll("a[href]")].find((a) => a.pathname === link.pathname && !a.search && clean(a.textContent));
    // Skip the avatar link, whose only text is the member's level.
    const author = [...card.querySelectorAll('a[href^="/@"]')].map((a) => clean(a.innerText)).find((t) => /[^\d\s]/.test(t));
    return { title: title?.textContent, author, groupName: groupName(link.pathname.split("/")[1]) };
  }

  function findCards() {
    const first = new Map();
    for (const link of postLinks(document)) if (!first.has(link.pathname)) first.set(link.pathname, link);
    return [...first.values()].map((link) => ({
      href: link.href,
      mount: (button) => actionRow(link, cardOf(link)).append(button),
      describe: () => readCard(link),
    }));
  }

  function lessonTitle(node, id) {
    if (!node || typeof node !== "object") return "";
    if (node.id === id && node.metadata?.title) return node.metadata.title;
    for (const v of Object.values(node)) {
      const hit = lessonTitle(v, id);
      if (hit) return hit;
    }
    return "";
  }

  function describePost(ref) {
    // A post opened from the feed leaves the page title unchanged, so look for its card first.
    const link = postLinks(document).find((a) => parse(new URL(a.href)).url === ref.url);
    const card = link ? readCard(link) : {};
    const post = pageData().postTree?.post;
    const loaded = post?.name === ref.slug ? post : {};
    return {
      title: clean(card.title) || loaded.metadata?.title,
      author: card.author || [loaded.user?.firstName, loaded.user?.lastName].filter(Boolean).join(" "),
    };
  }

  function describeClassroom(ref) {
    const [heading, ...rest] = clean(document.title).replace(/^\(\d+\)\s*/, "").split(" · ");
    let title = "";
    if (ref.type === "lesson") {
      const link = [...document.querySelectorAll(`a[href*="md=${CSS.escape(ref.slug)}"]`)].find((a) => clean(a.textContent));
      title = clean(link?.textContent) || clean(lessonTitle(pageData(), ref.slug));
    }
    return { title: title || (rest.length ? heading : "") || `Untitled ${ref.type}` };
  }

  function describe(ref) {
    const name = groupName(ref.group);
    const details = ref.type === "community" ? { title: name } : ref.type === "post" ? describePost(ref) : describeClassroom(ref);
    return { ...details, groupName: name };
  }

  Stash.sites.add({
    id: "skool",
    keyPrefix: "", // the first site, so its bookmarks were saved without one
    kinds: { post: ["Post", "Posts"], lesson: ["Lesson", "Lessons"], course: ["Course", "Courses"], community: ["Community", "Communities"] },
    parse, describe, findCards,
  });
})();
