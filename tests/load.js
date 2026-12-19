// Loads extension files the way Chrome does, in order and into one shared scope, with a stand-in for chrome.storage.
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const ROOT = path.join(__dirname, "..");

function fakeStorage(data = {}) {
  const listeners = [];
  const copy = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
  const emit = (changes) => listeners.forEach((fn) => fn(changes, "local"));
  const local = {
    async get(key) { return copy(key === null ? data : key in data ? { [key]: data[key] } : {}); },
    async set(values) {
      const changes = {};
      for (const [k, v] of Object.entries(values)) { changes[k] = { oldValue: copy(data[k]), newValue: copy(v) }; data[k] = copy(v); }
      emit(changes);
    },
    async remove(key) { const oldValue = data[key]; delete data[key]; emit({ [key]: { oldValue } }); },
  };
  return { data, chrome: { storage: { local, onChanged: { addListener: (fn) => listeners.push(fn) } } } };
}

function load(files, data) {
  const { data: stored, chrome } = fakeStorage(data);
  const scope = vm.createContext({ chrome, URL, console });
  for (const f of files) vm.runInContext(fs.readFileSync(path.join(ROOT, "src", f), "utf8"), scope, { filename: f });
  return { Stash: scope.Stash, stored };
}

// Values made inside the scope have their own prototypes, so compare plain copies.
const plain = (v) => JSON.parse(JSON.stringify(v));

module.exports = { ROOT, load, plain };
