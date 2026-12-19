const { test } = require("node:test"), assert = require("node:assert/strict");
const { load, plain } = require("../load.js");
const FILES = ["core/text.js", "core/store.js", "core/tags.js", "sites/sites.js", "sites/skool.js", "core/backup.js"];
const { sites, backup } = load(FILES).Stash;

test("recognizes everything that can be saved", () => {
  for (const [path, type, key] of [
    ["/g", "community", "b:/g"],
    ["/g/about", "community", "b:/g"],
    ["/g?c=123", "community", "b:/g"],
    ["/g/my-post", "post", "b:/g/my-post"],
    ["/g/my-post?p=ab12", "post", "b:/g/my-post"],
    ["/g/classroom/c1", "course", "b:/g/classroom/c1"],
    ["/g/classroom/c1?md=m1", "lesson", "b:/g/classroom/c1?md=m1"],
  ]) {
    const ref = sites.parse(`https://www.skool.com${path}`);
    assert.equal(ref?.type, type, path);
    assert.equal(ref.key, key, path);
    assert.ok(ref.url.startsWith("https://www.skool.com/"));
  }
});

test("ignores Skool's own pages, tabs and members", () => {
  for (const path of ["/", "/discovery", "/settings", "/@someone", "/g/classroom", "/g/calendar", "/g/-/members", "/g/post/extra"]) {
    assert.equal(sites.parse(`https://www.skool.com${path}`), null, path);
  }
});

test("refuses every other address", () => {
  for (const url of ["javascript:alert(1)", "data:text/html,x", "http://www.skool.com/a/b", "https://evil.com/a/b",
    "https://skool.com.evil.com/a/b", "https://skool.com@evil.com/a/b", "//evil.com/a/b", "", "not a url"]) {
    assert.equal(sites.parse(url), null, url);
  }
});

test("an export can be imported again without losing anything", () => {
  const b = { ...plain(sites.parse("https://www.skool.com/g/p")), title: "T", groupName: "G", author: "A", note: "N", tags: ["aws", "pricing"], pinned: true, savedAt: 5 };
  assert.deepEqual(plain(backup.read(backup.write([b]))), [b]);
  assert.equal(backup.read(backup.write([b]), new Set([b.key])).length, 0);
});

test("imports exports from version 1, which had no pins or tags", () => {
  const [b] = plain(backup.read(JSON.stringify({ version: 1, bookmarks: [{ url: "https://www.skool.com/g/my-post", title: "T", savedAt: 5 }] })));
  assert.deepEqual([b.key, b.pinned, b.tags, b.note, b.groupName], ["b:/g/my-post", false, [], "", "G"]);
});

test("a damaged or tampered file can't add anything harmful", () => {
  for (const text of ["", "nope", "null", "[]", '{"bookmarks":5}']) assert.equal(backup.read(text), null, text);
  const list = [null, 7, { url: "javascript:alert(1)" }, { url: "https://evil.com/a/b" },
    { url: "https://www.skool.com/__proto__/constructor", title: { a: 1 }, tags: ["<b>Hi</b>", 5, { a: 1 }, "ok", "ok"], savedAt: "x", extra: "dropped" }];
  const found = plain(backup.read(JSON.stringify({ bookmarks: list })));
  assert.equal(found.length, 1);
  assert.equal(typeof found[0].title, "string");
  assert.deepEqual(found[0].tags, ["bhib", "ok"]);
  assert.equal("extra" in found[0], false);
});
