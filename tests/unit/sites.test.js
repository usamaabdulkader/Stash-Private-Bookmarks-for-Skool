const { test } = require("node:test"), assert = require("node:assert/strict");
const { load } = require("../load.js");

test("a second site can be added without touching anything else", () => {
  const { sites } = load(["core/text.js", "core/store.js", "sites/sites.js", "sites/skool.js"]).Stash;
  sites.add({
    id: "example", keyPrefix: "example.com", kinds: { talk: ["Talk", "Talks"] },
    parse: (u) => (u.hostname === "example.com" ? { type: "talk", group: "talks", slug: "one", path: u.pathname, url: u.href } : null),
    describe: () => ({}), findCards: () => [],
  });
  assert.equal(sites.parse("https://example.com/one").key, "b:example.com/one");
  assert.equal(sites.parse("https://www.skool.com/g/p").key, "b:/g/p");
  assert.deepEqual(Object.keys(sites.kinds()), ["post", "lesson", "course", "community", "talk"]);
});
