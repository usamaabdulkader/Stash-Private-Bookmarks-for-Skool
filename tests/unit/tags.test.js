const { test } = require("node:test"), assert = require("node:assert/strict");
const { load, plain } = require("../load.js");
const { tags } = load(["core/tags.js"]).Stash;

test("tags are tidied so the same one isn't saved twice", () => {
  assert.deepEqual(plain(tags.unique(["#Pricing", "pricing ", "Job Hunt", "!!", "", "caf\u00e9"])), ["pricing", "job-hunt", "caf\u00e9"]);
  assert.deepEqual(plain(tags.fromList("#pricing #aws, devops")), ["pricing", "aws", "devops"]);
});

test("tags are taken out of a note, and the rest is kept", () => {
  for (const [text, note, found] of [
    ["raise it next time #pricing", "raise it next time", ["pricing"]],
    ["#aws #DevOps", "", ["aws", "devops"]],
    ["see #pricing, then call", "see , then call", ["pricing"]],
    ["we're #1 at this", "we're #1 at this", []],
    ["https://x.com/a#part and C#", "https://x.com/a#part and C#", []],
    ["line one\nline two #x", "line one\nline two", ["x"]],
  ]) assert.deepEqual(plain(tags.fromNote(text)), { note, tags: found }, text);
});

test("counts, most used first, including bookmarks from before tags existed", () => {
  assert.deepEqual(plain(tags.count([{ tags: ["b", "a"] }, { tags: ["b"] }, {}])), [["b", 2], ["a", 1]]);
});

test("suggests what is being typed, and not what is already there", () => {
  const known = ["pricing", "proposals", "aws"];
  assert.deepEqual(plain(tags.suggest(known, "pr")), ["pricing", "proposals"]);
  assert.deepEqual(plain(tags.suggest(known, "", ["pricing"])), ["proposals", "aws"]);
});

test("renaming merges with a tag that exists, and deleting touches only its own bookmarks", () => {
  const all = [{ key: 1, tags: ["price", "pricing"] }, { key: 2, tags: ["aws"] }, { key: 3 }];
  assert.deepEqual(plain(tags.rename(all, "price", "Pricing")), [{ key: 1, tags: ["pricing"] }]);
  assert.deepEqual(plain(tags.rename(all, "aws", "")), [{ key: 2, tags: [] }]);
});
