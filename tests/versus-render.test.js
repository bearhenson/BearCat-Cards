const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

test("the opponent table positions the hand and moves only the played card", () => {
  const context = vm.createContext({
    UI: {},
    Klondike: {},
    Games: {},
    Look: { label: String },
    document: {},
    clearTimeout() {},
    setTimeout() {},
  });
  const load = (file) => vm.runInContext(fs.readFileSync(path.join(__dirname, "..", file), "utf8"), context);
  load("table.js");

  // Capture the game prototype without constructing a full browser page.
  context.Table.opener = (Kind) => ({ open: () => Object.create(Kind.prototype) });
  load("versus.js");
  const table = context.Versus.open({ game: "gin" });
  const hearts = context.Versus.open({ game: "hearts" });
  hearts.plates = [null, { el: { style: {} } }, { el: { style: {} } }, { el: { style: {} } }];
  hearts.prompt = { style: {} };
  hearts.actions = { style: {} };
  hearts.layOut(375, 500, false, { w: 70, h: 40 });
  assert.equal(hearts.plates[1].el.style.left, "0px");
  assert.equal(hearts.plates[2].el.style.left, "152.5px");
  assert.equal(hearts.plates[3].el.style.left, "305px");
  for (const plate of hearts.plates.filter(Boolean)) {
    assert.equal(plate.el.style.width, "70px");
    assert.equal(plate.el.style.height, "40px");
  }
  const card = () => ({ style: {}, dataset: {}, classList: new Set(), setAttribute() {}, removeAttribute() {} });
  const [left, right] = [card(), card()];
  for (const el of [left, right]) {
    el.classList.contains = (name) => el.classList.has(name);
    el.classList.toggle = (name, on) => on ? el.classList.add(name) : el.classList.delete(name);
  }
  const places = new Map([
    [0, { x: 40, y: 200, z: 100, up: true, tap: true }],
    [1, { x: 100, y: 200, z: 101, up: true, tap: true }],
  ]);
  Object.assign(table, {
    game: {},
    layout: {},
    cards: [left, right],
    places: () => places,
    felt: { contains: () => false },
    stats: [],
    hintBtn: {},
    hear() {},
    showButtons() {},
    showPrompt() {},
    orderCards() {},
  });

  table.render();
  assert.equal(left.style.transform, "translate(40px, 200px) scale(1)");
  assert.equal(right.style.transform, "translate(100px, 200px) scale(1)");
  left.style.zIndex = left.dataset.z;
  right.style.zIndex = right.dataset.z;

  places.set(0, { x: 140, y: 100, z: 20, up: true });
  table.render();
  assert.equal(left.style.transform, "translate(140px, 100px) scale(1)");
  assert.equal(right.style.transform, "translate(100px, 200px) scale(1)");
  assert.ok(Number(left.style.zIndex) > Number(right.style.zIndex));
  assert.equal(right.style.zIndex, right.dataset.z);
});
