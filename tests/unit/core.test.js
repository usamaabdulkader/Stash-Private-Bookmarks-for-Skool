const { test } = require("node:test"), assert = require("node:assert/strict");
const { load, plain } = require("../load.js");

test("prettify turns an address into a title", () => {
  const { prettify } = load(["core/text.js"]).Stash.text;
  assert.equal(prettify("my-first-post"), "My first post");
  assert.equal(prettify("caf%C3%A9-notes"), "Café notes");
  assert.equal(prettify("100%-real"), "100% real"); // not valid encoding, and must not throw
});

test("the store saves, lists and removes bookmarks, and leaves other settings alone", async () => {
  const { Stash: { store }, stored } = load(["core/store.js"], { theme: "ink" });
  await store.put({ key: "b:/g/p", title: "One" });
  assert.deepEqual(plain(await store.all()), [{ key: "b:/g/p", title: "One" }]);
  await store.remove("b:/g/p");
  assert.deepEqual(stored, { theme: "ink" });
});

test("the store reports bookmark changes only", async () => {
  const { store, themes } = load(["core/store.js", "core/themes.js"]).Stash;
  const seen = [];
  store.onChange((c) => seen.push(...c));
  await themes.choose("ink");
  await store.put({ key: "b:/g/p" });
  assert.deepEqual(seen.map((c) => c.key), ["b:/g/p"]);
});

test("an unknown theme falls back to the default", async () => {
  const { themes } = load(["core/themes.js"], { theme: "nope" }).Stash;
  assert.equal(await themes.current(), "peel");
  await themes.choose("forest");
  assert.equal(await themes.current(), "forest");
});
