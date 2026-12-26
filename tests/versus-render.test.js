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

test("cribbage: changing human seats hides every hand and disables hints until reveal", () => {
  const context = vm.createContext({ UI: { make() { return {}; } }, Klondike: { nameOf: String }, Games: {}, Look: {}, document: {} });
  const load = (file) => vm.runInContext(fs.readFileSync(path.join(__dirname, "..", file), "utf8"), context);
  load("table.js");
  context.Table.opener = (Kind) => ({ open: () => Object.create(Kind.prototype) });
  load("versus.js");
  const table = context.Versus.open({ game: "cribbage" });
  const { Cribbage } = require("../cribbage-engine.js");
  const game = new Cribbage({ players: 4 });
  const element = () => ({ style: {}, classList: { toggle() {}, contains() { return false; } }, offsetWidth: 100 });
  Object.assign(table, {
    game, viewer: 0, chosen: [], settling: false, counting: null,
    players: ["human", "computer", "human", "computer"].map((type, i) => ({ type, name: `Player ${i + 1}` })),
    layout: { w: 70, h: 98, W: 375, rows: 1, handY: 400, plate: { w: 92, h: 92 }, s: 0.6, line: [90, 300], midY: 200, deck: { x: 0, y: 200 }, crib: { x: 310, y: 200 } },
    plates: Array.from({ length: 4 }, () => ({ el: element(), note: {} })),
    felt: { classList: { contains() { return false; } } },
    root: { classList: { contains() { return false; } } },
    tags: [element(), element()], board: { show() {} }, stats: [],
    quiet() {}, render() { this.lastPlaces = this.places(); },
    showSheet(title, content, actions) { this.revealActions = actions; },
    cover() {}, hintBtn: { focus() {} },
  });
  const before = table.places();
  assert.ok(game.hands[0].every((c) => before.get(c).up && before.get(c).tap));
  assert.ok(game.hands[2].every((c) => !before.get(c).up && !before.get(c).tap));
  table.viewer = null;
  assert.equal(table.reveal(2), false);
  assert.equal(table.canHint, false);
  for (const card of game.hands.flat()) assert.ok(!table.lastPlaces.get(card).up && !table.lastPlaces.get(card).tap);
  assert.ok(table.tags[1].style.transform, "the private crib label is positioned");
});

test("cribbage: saved seat choices accept only two to four human or computer players", () => {
  let saved = null;
  const context = vm.createContext({ UI: { load: () => saved } });
  vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "games.js"), "utf8"), context);
  for (const value of [null, "broken", '"human"', '[]', '["human"]', '["human","robot"]', '["human","human","human","human","human"]']) {
    saved = value;
    assert.equal(JSON.stringify(context.Games.cribbageSeats()), '["human","computer"]');
  }
  for (const seats of [["computer", "human"], ["human", "computer", "human"], ["computer", "computer", "computer", "computer"]]) {
    saved = JSON.stringify(seats);
    assert.equal(JSON.stringify(context.Games.cribbageSeats()), saved);
  }
});

test("poker: only the person holding the device sees their cards, until the hands are shown", () => {
  const { Poker } = require("../poker-engine.js");
  const context = vm.createContext({ UI: { make() { return {}; } }, Klondike: { nameOf: String }, Games: {}, Look: {}, document: {}, Poker });
  const load = (file) => vm.runInContext(fs.readFileSync(path.join(__dirname, "..", file), "utf8"), context);
  load("table.js");
  context.Table.opener = (Kind) => ({ open: () => Object.create(Kind.prototype) });
  load("versus.js");
  const table = context.Versus.open({ game: "poker" });
  const el = () => ({ style: { setProperty() {} }, classList: { toggle() {} }, replaceChildren() {}, setAttribute() {}, lastChild: { setAttribute() {} } });
  const game = new Poker({ players: 4, random: () => 0.4 });
  const spot = { x: 0, y: 0, step: 50 };
  Object.assign(table, {
    game, front: 1, viewer: 1,
    players: ["human", "human", "computer", "computer"].map((type, i) => ({ type, name: `Player ${i + 1}` })),
    plates: Array.from({ length: 4 }, () => ({ el: el(), face: {}, title: el(), note: {}, did: el() })),
    layout: { w: 60, W: 375, face: 34, cell: { w: 90, h: 80 }, cells: [spot, spot, spot], board: spot, hand: spot, me: [0, 0, 90, 80], pot: spot },
    mineTag: { firstChild: {} }, potTag: { style: {} },
  });
  const seen = () => game.seats.filter((p) => game.hands[p].some((c) => table.places().get(c)?.up));
  assert.deepEqual(seen(), [1]);
  table.viewer = null;
  assert.deepEqual(seen(), [], "nobody's while the device is passed");
  assert.equal(table.mineTag.firstChild.textContent, "", "and nothing says what the hand makes");
  while (game.phase !== "done") { if (game.phase === "street") game.nextStreet(); else game.call(); }
  assert.deepEqual(seen(), [0, 1, 2, 3]);
});

test("poker: saved seats accept only two to eight players, with at least one person", () => {
  let saved = null;
  const context = vm.createContext({ UI: { load: () => saved } });
  vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "games.js"), "utf8"), context);
  const seats = (value) => { saved = value; return context.Games.pokerSeats().map((s) => s[0]).join(""); };
  for (const bad of [null, "broken", "null", "{}", '{"players":9,"people":0}', '{"players":"8","people":2.5}']) assert.equal(seats(bad), "hccc");
  assert.equal(seats('{"players":8,"people":3}'), "hhhccccc");
  assert.equal(seats('{"players":2,"people":2}'), "hh");
});
