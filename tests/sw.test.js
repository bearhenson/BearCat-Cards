// Offline support: one whole set of files, never a mix. Run with: node --test
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.join(__dirname, "..");
const code = fs.readFileSync(path.join(root, "sw.js"), "utf8");

test("saved files are used even when the site has newer ones", async () => {
  const on = {};
  const saved = { "https://x/index.html": "old page", "https://x/app.js": "old code" };
  vm.runInNewContext(code, {
    self: { addEventListener: (type, f) => { on[type] = f; } },
    caches: { open: async () => ({ match: async (req) => saved[req.url] }) },
    location: { origin: "https://x" }, URL, fetch: async () => "new",
  });
  const get = (url) => new Promise((resolve) => on.fetch({ request: { method: "GET", url }, respondWith: resolve }));
  assert.equal(await get("https://x/index.html"), "old page");
  assert.equal(await get("https://x/app.js"), "old code");
  assert.equal(await get("https://x/not-saved.txt"), "new");
});

test("every script and stylesheet is in the saved set, and every saved file exists", () => {
  const files = vm.runInNewContext(`${code}; FILES`, { self: { addEventListener() {} } });
  for (const f of files) assert.ok(fs.existsSync(path.join(root, f)), f);
  for (const f of fs.readdirSync(root)) if (/\.(js|css)$/.test(f) && f !== "sw.js") assert.ok(files.includes(f), f);
});
