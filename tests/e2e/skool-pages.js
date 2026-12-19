// Small stand-ins for Skool's pages, with the same links and data Stash relies on.
const card = (slug, title, author) => `<article>
  <div><a href="/@x?g=g1"><span>7</span></a> <a href="/@x?g=g1">${author}</a></div>
  <a href="/g1/${slug}"><div>${title}</div></a>
  <div style="display:flex"><div><button>like</button> 42</div><div><a href="/g1/${slug}?p=ab12">19 comments</a></div></div></article>`;

// Records what the page's own scripts can notice.
const SPY = `<script>window.heard = []; window.clicksOutside = 0;
  for (const t of ["keydown", "input"]) addEventListener(t, (e) => heard.push(t), true);
  document.addEventListener("click", () => clicksOutside++);</script>`;

const page = (title, body, data = {}) => `<!doctype html><title>${title}</title><body>${body}
  <script id="__NEXT_DATA__" type="application/json">${JSON.stringify({ props: { pageProps: { currentGroup: { name: "g1", metadata: { displayName: "Freelance Lab" } }, ...data } } })}</script>${SPY}`;

const ATTACK = "&lt;img src=x onerror=window.hacked=1&gt;";

function respond(url) {
  if (url.pathname === "/g1") return page("Freelance Lab", `<main>${card("a-post", "How I priced my first project", "Maya P")}${card("b-post", `${ATTACK} second`, "Tom R")}</main>`);
  if (url.pathname === "/g1/solo") return page("Solo post · Freelance Lab", "", { postTree: { post: { name: "solo", metadata: { title: "Solo post" }, user: { firstName: "Cy", lastName: "D" } } } });
  if (url.pathname.startsWith("/g1/classroom/")) return page("Offers that sell · Freelance Lab", '<a href="/g1/classroom/c1?md=m1">Writing a clear offer</a>', { course: { children: [{ course: { id: "m2", metadata: { title: "Pricing" } } }] } });
  return page("Other", "");
}

module.exports = { card, respond };
