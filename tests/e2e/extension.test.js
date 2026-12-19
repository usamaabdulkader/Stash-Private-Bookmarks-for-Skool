// Runs the real extension in Chromium, against stand-ins for Skool's pages.
const { test, before, after, beforeEach } = require("node:test"), assert = require("node:assert/strict");
const fs = require("node:fs"), os = require("node:os"), path = require("node:path");
const { chromium } = require("playwright");
const { card, respond } = require("./skool-pages.js");
const ROOT = path.join(__dirname, "../..");
const SKOOL = "https://www.skool.com";

let dir, context, worker, id, skool, errors = [], requests = [];

before(async () => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "stash-"));
  context = await chromium.launchPersistentContext(dir, { channel: "chromium", headless: true, args: [`--disable-extensions-except=${ROOT}`, `--load-extension=${ROOT}`] });
  await context.route(`${SKOOL}/**`, (r) => r.fulfill({ contentType: "text/html; charset=utf-8", headers: { "content-security-policy": "frame-src 'self'" }, body: respond(new URL(r.request().url())) }));
  context.on("request", (r) => requests.push(r.url()));
  worker = context.serviceWorkers()[0] || await context.waitForEvent("serviceworker");
  id = new URL(worker.url()).host;
  skool = await context.newPage();
  skool.on("pageerror", (e) => errors.push(e.message));
});
after(async () => { await context?.close(); fs.rmSync(dir, { recursive: true, force: true }); });
beforeEach(() => worker.evaluate(() => chrome.storage.local.clear()));

const saved = () => worker.evaluate(async () => Object.values(await chrome.storage.local.get(null)));
const shows = (page, selector, text) => page.waitForFunction(([s, t]) => document.querySelector(s)?.textContent === t, [selector, text]);
async function openWindow({ tab = true } = {}) {
  const w = await context.newPage();
  w.on("pageerror", (e) => errors.push(e.message));
  // A test window is a tab itself, so point it at the Skool tab instead.
  if (!tab) await w.addInitScript(() => {
    const all = chrome.tabs.query.bind(chrome.tabs);
    chrome.tabs.query = async () => {
      for (const t of await all({})) if (await chrome.tabs.sendMessage(t.id, { type: "current" }).catch(() => null)) return [t];
      return [];
    };
  });
  await w.goto(`chrome-extension://${id}/src/window/popup.html${tab ? "#tab" : ""}`);
  await w.waitForSelector("html[data-stash-theme]");
  return w;
}
async function stash(...paths) {
  for (const p of paths) {
    await skool.goto(SKOOL + p);
    await skool.click(".sb-fab");
    await shows(skool, ".sb-fab", "Stashed");
  }
}

test("saves a post from the feed, with its title, author and community", async () => {
  await skool.goto(`${SKOOL}/g1`);
  await skool.locator(".sb-card-btn").first().click();
  await skool.waitForSelector('.sb-card-btn[aria-pressed="true"]');
  const [b] = await saved();
  assert.deepEqual([b.key, b.type, b.title, b.author, b.groupName], ["b:/g1/a-post", "post", "How I priced my first project", "Maya P", "Freelance Lab"]);
  assert.equal(await skool.locator(".sb-card-btn").count(), 2);
});

test("adds buttons to posts that load later, and follows address changes", async () => {
  await skool.goto(`${SKOOL}/g1`);
  await skool.waitForSelector(".sb-card-btn");
  await skool.evaluate((html) => document.querySelector("main").insertAdjacentHTML("beforeend", html), card("c-post", "Third", "Di"));
  await skool.waitForFunction(() => document.querySelectorAll(".sb-card-btn").length === 3);
  await skool.evaluate(() => history.pushState({}, "", "/g1/c-post"));
  await shows(skool, ".sb-fab", "Stash post");
  await skool.click(".sb-fab");
  await shows(skool, ".sb-fab", "Stashed");
  assert.equal((await saved())[0].title, "Third"); // the page title still says "Freelance Lab"
});

test("saves posts, lessons, courses and communities from their own pages", async () => {
  await stash("/g1/solo", "/g1/classroom/c1?md=m1", "/g1/classroom/c1?md=m2", "/g1/classroom/c1", "/g1/about");
  const titles = Object.fromEntries((await saved()).map((b) => [b.url.replace(SKOOL, ""), `${b.type}: ${b.title}`]));
  assert.deepEqual(titles, {
    "/g1/solo": "post: Solo post", "/g1/classroom/c1?md=m1": "lesson: Writing a clear offer", "/g1/classroom/c1?md=m2": "lesson: Pricing",
    "/g1/classroom/c1": "course: Offers that sell", "/g1": "community: Freelance Lab",
  });
  for (const p of ["/g1/calendar", "/discovery"]) {
    await skool.goto(SKOOL + p);
    await skool.waitForSelector("html[data-stash-theme]");
    assert.equal(await skool.locator(".sb-fab").count(), 0, p);
  }
});

test("the page can't see a note being typed, and clicks on Stash don't reach it", async () => {
  await skool.goto(`${SKOOL}/g1`);
  await skool.locator(".sb-card-btn").first().click();
  const box = skool.frameLocator(".sb-toast iframe").locator("input");
  await box.click();
  await box.pressSequentially("raise on next quote #Pricing");
  await box.press("Enter");
  await skool.waitForSelector(".sb-toast", { state: "detached" });
  const [b] = await saved();
  assert.deepEqual([b.note, b.tags], ["raise on next quote", ["pricing"]]);
  assert.deepEqual(await skool.evaluate(() => [heard, clicksOutside]), [[], 0]);
});

test("undo works after saving and after removing", async () => {
  await skool.goto(`${SKOOL}/g1`);
  const btn = skool.locator(".sb-card-btn").first();
  await btn.click();
  await skool.waitForSelector(".sb-toast iframe");
  await btn.click(); // while the save card is still open
  await skool.waitForSelector('.sb-card-btn[aria-pressed="false"]');
  await skool.waitForTimeout(300);
  await skool.click('.sb-toast button:text("Undo")');
  await skool.waitForSelector('.sb-card-btn[aria-pressed="true"]');
  await btn.click();
  await btn.click();
  await skool.waitForSelector(".sb-toast iframe");
  await skool.click('.sb-toast button:text("Undo")');
  await skool.waitForFunction(() => !document.querySelector('.sb-card-btn[aria-pressed="true"]'));
  assert.equal((await saved()).length, 0);
});

test("scripts on the page can't press the buttons or reach the extension", async () => {
  await skool.goto(`${SKOOL}/g1`);
  await skool.waitForSelector(".sb-fab");
  await skool.evaluate(() => document.querySelectorAll(".sb-fab, .sb-card-btn").forEach((b) => b.click()));
  await skool.waitForTimeout(300);
  assert.equal((await saved()).length, 0);
  assert.deepEqual(await skool.evaluate(() => [typeof Stash, !!globalThis.chrome?.storage]), ["undefined", false]);
  assert.equal(await skool.evaluate((u) => fetch(u).then(() => true, () => false), `chrome-extension://${id}/src/window/popup.html`), false);
});

test("the window saves the open page, and lists, searches, filters, pins and edits", async () => {
  await stash("/g1/solo", "/g1/classroom/c1?md=m1");
  await skool.goto(`${SKOOL}/g1`);
  const w = await openWindow({ tab: false });
  await shows(w, "#hereTitle", "Freelance Lab");
  await w.click("#hereSave");
  await shows(w, "#hereSave", "Stashed");
  await w.waitForFunction(() => document.querySelectorAll("li").length === 3);

  await w.fill("#q", "clear offer");
  assert.equal(await w.locator("li").count(), 1);
  await w.fill("#q", "");
  await w.click('#chips button:has-text("Posts")');
  assert.equal(await w.locator("li").count(), 1);
  await w.click('#chips button:has-text("All")');

  const solo = w.locator("li", { hasText: "Solo post" });
  await solo.getByLabel("Pin to top").click();
  await shows(w, "h2", "Pinned");
  await solo.getByLabel("Edit").click();
  await w.fill("form input", "Renamed");
  await w.fill("textarea", "check this");
  await w.click("form .main");
  await w.waitForSelector("text=check this");

  await w.locator("li", { hasText: "Renamed" }).getByLabel("Remove").click();
  await w.waitForFunction(() => document.querySelectorAll("li").length === 2);
  await w.click("#undo");
  await shows(w, "h2", "Pinned");
  assert.equal((await saved()).find((b) => b.title === "Renamed").note, "check this");
  await w.close();
});

test("tags: one click on the save card, filter, rename, undo and delete", async () => {
  const tagged = (slug, tags) => ({ [`b:/g1/${slug}`]: { key: `b:/g1/${slug}`, type: "post", group: "g1", slug, url: `${SKOOL}/g1/${slug}`, groupName: "Freelance Lab", title: slug, author: "", note: "", savedAt: 1, ...(tags && { tags }) } });
  await worker.evaluate((d) => chrome.storage.local.set(d), { ...tagged("one", ["price", "aws"]), ...tagged("two", ["price"]), ...tagged("old") });
  await skool.goto(`${SKOOL}/g1`);
  await skool.locator(".sb-card-btn").first().click();
  const box = skool.frameLocator(".sb-toast iframe");
  await box.locator("input").pressSequentially("#a");
  assert.deepEqual(await box.locator("#offers button").allTextContents(), ["#aws"]);
  await box.locator("#offers button").click();
  assert.equal(await box.locator("input").inputValue(), "#aws ");
  await box.locator("form button").click();
  await skool.waitForSelector(".sb-toast", { state: "detached" }); // a tag alone closes the card too
  assert.deepEqual((await saved()).find((b) => b.slug === "a-post").tags, ["aws"]);

  const w = await openWindow();
  const rows = (n) => w.waitForFunction((n) => document.querySelectorAll("li").length === n, n);
  await rows(4);
  await w.click('#tags .tag:has-text("#aws")');
  await rows(2);
  await w.click('#tags .tag:has-text("#price")');
  await rows(1); // both tags
  await w.click('#tags .tag:has-text("#aws")');
  await rows(2);
  await w.getByLabel("Rename #price").click();
  await w.fill("#tagTools input", "Pricing");
  await w.click("#tagTools .main");
  await w.waitForSelector('#tags .tag[aria-pressed="true"]:has-text("#pricing 2")');
  await w.getByLabel("Delete #pricing from all bookmarks").click();
  await rows(4);
  assert.equal((await saved()).some((b) => b.tags?.includes("pricing")), false);
  await w.click("#undo");
  await w.waitForSelector('#tags .tag:has-text("#pricing 2")');

  await w.locator("li", { hasText: "old" }).getByLabel("Edit").click();
  await w.fill('form [aria-label="Tags"]', "new one, pr");
  await w.click('.offers .tag:has-text("#pricing")');
  await w.click("form .main");
  await w.waitForSelector('#tags .tag:has-text("#pricing 3")');
  assert.deepEqual((await saved()).find((b) => b.slug === "old").tags, ["new", "one", "pricing"]);
  await w.fill("#q", "#pricing");
  await rows(3);
  await w.close();
});

test("exports, and imports only safe bookmarks", async () => {
  await stash("/g1/solo", "/g1");
  await skool.locator(".sb-card-btn").nth(1).click(); // a title that looks like code
  await skool.waitForFunction(() => document.querySelectorAll('.sb-card-btn[aria-pressed="true"]').length === 1);
  const w = await openWindow();
  await w.click("#more");
  const [download] = await Promise.all([w.waitForEvent("download"), w.click("#export")]);
  const file = path.join(dir, "export.json");
  await download.saveAs(file);
  const data = JSON.parse(fs.readFileSync(file));
  assert.equal(data.bookmarks.length, 3);
  data.bookmarks.push({ url: "javascript:alert(1)", title: "bad" }, { url: "https://evil.com/a/b", title: "bad" });
  fs.writeFileSync(file, JSON.stringify(data));
  await worker.evaluate(() => chrome.storage.local.clear());
  await w.setInputFiles("#file", file);
  await w.waitForFunction(() => document.querySelectorAll("li").length === 3);
  assert.equal(await w.locator("li", { hasText: "bad" }).count(), 0);
  assert.ok(await w.evaluate(() => !window.hacked && !document.querySelector("li img") && [...document.querySelectorAll("li a")].every((a) => a.href.startsWith("https://www.skool.com/"))));
  assert.equal(await skool.evaluate(() => window.hacked), undefined);
  await w.close();
});

test("a theme applies everywhere, and the toolbar icon can use it", async () => {
  await skool.goto(`${SKOOL}/g1`);
  const w = await openWindow();
  await w.click("#more");
  for (const name of ["honey", "forest", "ink", "plum", "clay", "mono", "peel"]) {
    await w.click(`.swatch[data-stash-theme=${name}]`);
    await w.waitForSelector(`html[data-stash-theme=${name}]`);
    await skool.waitForSelector(`html[data-stash-theme=${name}]`, { state: "attached" });
    assert.match(await w.locator(".logo").first().getAttribute("src"), new RegExp(`icons/${name}-128`));
    await worker.evaluate((n) => paintIcon(n), name); // throws if Chrome can't load the icon
  }
  await w.close();
});

test("shows bookmarks saved by version 1", async () => {
  await worker.evaluate(() => chrome.storage.local.set({ "b:/g1/a-post": { key: "b:/g1/a-post", type: "post", group: "g1", slug: "a-post", url: "https://www.skool.com/g1/a-post", groupName: "Freelance Lab", title: "Old one", author: "Maya P", note: "", savedAt: 1765000000000 } }));
  await skool.goto(`${SKOOL}/g1`);
  await skool.waitForSelector('.sb-card-btn[aria-pressed="true"]');
  const w = await openWindow();
  await w.waitForSelector("text=Old one");
  await w.close();
});

test("nothing was sent anywhere, and nothing went wrong along the way", async () => {
  const w = await openWindow();
  assert.equal(await w.evaluate(() => fetch("https://www.skool.com/leak").then(() => true, () => false)), false);
  await w.close();
  // "invalid" is what Chrome records when it blocks a page from opening the extension's files.
  const own = [`chrome-extension://${id}/`, "chrome-extension://invalid/", `${SKOOL}/`, "blob:"];
  assert.deepEqual(requests.filter((u) => !own.some((o) => u.startsWith(o))), []);
  assert.deepEqual(errors, []);
});
