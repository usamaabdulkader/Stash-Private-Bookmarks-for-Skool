// Checks the promises in the README: local only, no network code, few permissions, readable themes.
const { test } = require("node:test"), assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path");
const { ROOT, load } = require("../load.js");

const files = fs.readdirSync(path.join(ROOT, "src"), { recursive: true }).map((f) => path.join(ROOT, "src", f)).filter((f) => fs.statSync(f).isFile());
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, "manifest.json"), "utf8"));

test("no code that could send data anywhere, or run code from text", () => {
  const banned = /\bfetch\s*\(|XMLHttpRequest|WebSocket|EventSource|sendBeacon|WebTransport|RTCPeer|storage\.sync|\beval\s*\(|new Function|document\.cookie|insertAdjacentHTML|outerHTML/;
  for (const f of files.filter((f) => /\.(js|html)$/.test(f))) assert.doesNotMatch(fs.readFileSync(f, "utf8"), banned, f);
});

test("asks only for storage, and runs only on skool.com", () => {
  assert.deepEqual(manifest.permissions, ["storage"]);
  assert.equal(manifest.host_permissions, undefined);
  assert.deepEqual(manifest.content_scripts.flatMap((c) => c.matches), ["https://www.skool.com/*", "https://skool.com/*"]);
  assert.match(manifest.content_security_policy.extension_pages, /default-src 'none'.*connect-src 'none'/);
});

test("every file the manifest and pages mention exists", () => {
  const html = files.filter((f) => f.endsWith(".html")).flatMap((f) =>
    [...fs.readFileSync(f, "utf8").matchAll(/(?:src|href)="([^"]+)"/g)].map((m) => path.resolve(path.dirname(f), m[1])));
  const listed = [manifest.background.service_worker, manifest.action.default_popup, ...Object.values(manifest.icons), ...Object.values(manifest.action.default_icon),
    ...manifest.content_scripts.flatMap((c) => [...c.js, ...c.css]), ...manifest.web_accessible_resources.flatMap((r) => r.resources)].map((f) => path.join(ROOT, f));
  for (const f of [...html, ...listed]) assert.ok(fs.existsSync(f), f);
});

test("every theme has its icons, and text that is easy to read in light and dark", () => {
  const css = fs.readFileSync(path.join(ROOT, "src/core/themes.css"), "utf8");
  const light = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
  const contrast = (a, b) => { const [hi, lo] = [light(a), light(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };
  for (const name of load(["core/themes.js"]).Stash.themes.names) {
    for (const size of [16, 32, 128]) assert.ok(fs.existsSync(path.join(ROOT, `icons/${name}-${size}.png`)), `${name}-${size}`);
    const blocks = css.split("\n").filter((l) => l.includes(`[data-stash-theme="${name}"]`));
    assert.equal(blocks.length, 2, name);
    for (const block of blocks) {
      const c = Object.fromEntries([...block.matchAll(/--sb-([\w-]+): (#\w{6})/g)].map((m) => [m[1], m[2]]));
      for (const [fg, bg] of [["fg", "bg"], ["fg", "panel"], ["dim", "bg"], ["dim", "panel"], ["on", "accent"], ["tint-fg", "tint"], ["tint-fg", "bg"], ["tint-fg", "panel"]]) {
        assert.ok(contrast(c[fg], c[bg]) >= 4.5, `${name}: ${fg} on ${bg}`);
      }
    }
  }
});
