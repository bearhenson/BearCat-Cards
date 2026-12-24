// Which pictures may go on a deck. Run with: node --test
const test = require("node:test");
const assert = require("node:assert/strict");
const Pictures = require("../pictures.js");

const unsplash = (id, extra = {}) => ({
  id, raw: `https://images.unsplash.com/${id}`, page: "https://unsplash.com/photos/x",
  profile: "https://unsplash.com/@x", name: "X", title: "T", color: "#6699aa", ...extra,
});
const nasa = (id, extra = {}) => ({
  id, source: "nasa", raw: `https://apod.nasa.gov/${id}.jpg`, page: "https://apod.nasa.gov/",
  profile: "https://apod.nasa.gov/", ...extra,
});
const many = (make, name) => Array.from({ length: 12 }, (_, i) => make(name + i));

test("each source takes only its own categories, and only safe, suitable pictures", async () => {
  globalThis.fetch = async () => ({ ok: true, json: async () => ({ photos: {
    "zen-calm-lake": [...many(unsplash, "z"),
      unsplash("elsewhere", { raw: "https://evil.example/x.jpg" }),
      unsplash("script", { page: "javascript:alert(1)" }),
      unsplash("loud-red", { color: "#ff0000" }),
      unsplash("z0")],
    nasa: [...many(nasa, "n"), nasa("fake", { raw: "https://nasa.gov.evil.example/x.jpg" })],
    "nasa-unsplash": many(unsplash, "u"),
    city: many(unsplash, "c"),
  } }) });
  const ids = async (name) => (await Pictures.getPool(name)).map((p) => p.id);
  assert.deepEqual(await ids("zen"), many((id) => id, "z"));
  assert.deepEqual(await ids("nasa"), [...many((id) => id, "n"), ...many((id) => id, "u")]);
});

test("tables start with one photo of each kind of scenery, none too wide", async () => {
  const size = { w: 3000, h: 2000 };
  delete require.cache[require.resolve("../pictures.js")];
  const Fresh = require("../pictures.js");
  globalThis.fetch = async () => ({ ok: true, json: async () => ({ photos: {
    "zen-calm-lake": [...many((id) => unsplash(id, size), "lake"), unsplash("panorama", { w: 8000, h: 2000 })],
    "zen-waterfall": many((id) => unsplash(id, size), "fall"),
    nasa: many((id) => nasa(id, size), "n"),
    "nasa-unsplash": many((id) => unsplash(id, size), "u"),
  } }) });
  const zen = (await Fresh.tablePhotos("zen")).map((p) => p.id.replace(/\d+/, ""));
  assert.deepEqual(zen.slice(0, 2).sort(), ["fall", "lake"]);
  assert.equal(zen.length, 12);
  assert.ok(!zen.includes("panorama"));
  const space = (await Fresh.tablePhotos("nasa")).map((p) => p.id.replace(/\d+/, ""));
  assert.deepEqual([...new Set(space)], ["u"]); // NASA's own files are too slow to fill a table
});
