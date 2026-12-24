// The rules of TriPeaks, Golf and Spider. Run with: node --test
const test = require("node:test");
const assert = require("node:assert/strict");
const { TriPeaks, Golf, Spider } = require("../solo-engines.js");

const SUIT = { S: 0, H: 1, C: 2, D: 3 };
const RANK = { A: 1, J: 11, Q: 12, K: 13 };
const card = (s) => SUIT[s.at(-1)] * 13 + (RANK[s.slice(0, -1)] || Number(s.slice(0, -1))) - 1;
const cards = (s) => (s ? s.split(" ").map(card) : []);
function seeded(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** Only these cards on the table. */
function position(Game, piles, options) {
  const g = new Game(options);
  for (const name of Object.keys(g.piles)) g.piles[name] = cards(piles[name]);
  g.down.fill(0);
  return g;
}
const count = (g) => Object.values(g.piles).flat().sort((a, b) => a - b);

/** Plays by the hints alone, checking every one is legal. */
function playOut(g, limit) {
  const all = count(g);
  for (let i = 0; i < limit && !g.won; i++) {
    const h = g.hint();
    if (!h) break;
    assert.ok(h.draw ? g.drawCards() : g.move(h.from, h.count, h.to), "a hint is always a legal move");
  }
  assert.deepEqual(count(g), all, "every card, once each");
}

test("TriPeaks: 28 in the peaks with the bottom ten face up, 23 in the stock", () => {
  const g = new TriPeaks({ random: seeded(1) });
  assert.equal(g.left, 28);
  assert.equal(g.piles.stock.length, 23);
  assert.deepEqual(TriPeaks.PLACES.filter((p) => g.isFaceUp(p)), TriPeaks.PLACES.slice(18));
  // Every card below the top row lies on one or two others.
  const lying = TriPeaks.COVERS.flat();
  for (let i = 3; i < 28; i++) assert.ok(lying.filter((x) => x === i).length >= 1, `card ${i}`);
});

test("TriPeaks: one up or down, any suit, and kings meet aces", () => {
  const g = position(TriPeaks, { waste: "KS", p18: "AH", p19: "QD", p20: "JC", p9: "2C" });
  assert.equal(g.canMove("p20", 1, "waste"), false);
  assert.equal(g.canMove("p19", 1, "waste"), true);
  assert.equal(g.isFaceUp("p9", 0), false);
  assert.equal(g.move("p18", 1, "waste"), true);
  assert.equal(g.canMove("p9", 1, "waste"), false, "still under p19");
});

test("TriPeaks: a streak is worth more with each card, and turning one ends it", () => {
  const g = position(TriPeaks, { waste: "5S", stock: "9C", p18: "6H", p20: "7D", p22: "8D", p27: "2S" });
  g.move("p18", 1, "waste"); g.move("p20", 1, "waste");
  assert.equal(g.score, 30);
  g.drawCards();
  g.move("p22", 1, "waste");
  assert.equal(g.score, 40);
  assert.equal(g.stuck, true, "a 2 can't go on an 8 and the stock is empty");
  g.undo();
  assert.equal(g.stuck, false);
});

test("Golf: only the last card of a column plays, and turning the corner is a choice", () => {
  const piles = { waste: "KS", t0: "QH 5C", t1: "AH", t2: "QD" };
  const classic = position(Golf, piles, { corner: false });
  assert.deepEqual(classic.plays(), ["t2"]);
  assert.equal(classic.canPick("t0", 0), false);
  assert.deepEqual(position(Golf, piles, { corner: true }).plays(), ["t1", "t2"]);
  assert.equal(classic.score, 4, "the score is the cards left");
  assert.equal(new Golf().piles.stock.length, 16);
});

test("Spider: 54 dealt with ten face up, and one to four suits", () => {
  for (const suits of [1, 2, 4]) {
    const g = new Spider({ suits, random: seeded(2) });
    assert.deepEqual(Spider.COLUMNS.map((c) => g.piles[c].length), [6, 6, 6, 6, 5, 5, 5, 5, 5, 5]);
    assert.equal(g.piles.stock.length, 50);
    const faces = Array.from({ length: 104 }, (_, c) => g.faceOf(c));
    assert.equal(new Set(faces).size, 13 * suits);
    for (const f of new Set(faces)) assert.equal(faces.filter((x) => x === f).length, 8 / suits);
  }
});

test("Spider: any suit can be built on, but only one suit moves together", () => {
  const g = position(Spider, { t0: "9S 8S", t1: "10H", t2: "9H 8C", t3: "9D" }, { suits: 4 });
  assert.equal(g.canMove("t0", 2, "t1"), true);
  assert.equal(g.canMove("t2", 2, "t1"), false);
  assert.equal(g.canMove("t2", 1, "t3"), true);
  assert.equal(g.canMove("t0", 1, "t4"), true, "anything fits an empty column");
});

test("Spider: king to ace leaves by itself and turns the next card up", () => {
  const g = position(Spider, { t0: "4H KS QS JS 10S 9S 8S 7S 6S 5S 4S 3S 2S", t1: "AS" }, { suits: 4 });
  g.down[0] = 1;
  assert.equal(g.move("t1", 1, "t0"), true);
  assert.equal(g.piles.f0.length, 13);
  assert.deepEqual(g.piles.t0, cards("4H"));
  assert.equal(g.isFaceUp("t0", 0), true);
  g.undo();
  assert.equal(g.piles.t0.length, 13);
});

test("Spider: the stock waits until no column is empty", () => {
  const g = new Spider({ random: seeded(3) });
  g.piles.t1.push(...g.piles.t0.splice(0));
  assert.equal(g.drawCards(), false);
  assert.match(g.blocked, /empty column/);
});

test("Spider: following the hints never leads back to the same table", () => {
  for (const suits of [1, 2, 4]) {
    for (let seed = 0; seed < 60; seed++) {
      const g = new Spider({ suits, random: seeded(seed) });
      const seen = new Set();
      for (let h = g.hint(); h && !g.won; h = g.hint()) {
        const now = JSON.stringify([g.piles, g.down]);
        assert.ok(!seen.has(now), `${suits} suits, deal ${seed}`);
        seen.add(now);
        assert.ok(h.draw ? g.drawCards() : g.move(h.from, h.count, h.to));
      }
    }
  }
});

test("Spider: the hint finishes a suit, even when that empties a column", () => {
  const g = new Spider({ suits: 1, random: seeded(1) });
  for (const name of Spider.COLUMNS) g.piles[name] = [12]; // kings
  g.down.fill(0);
  g.piles.t0 = [12, 11, 10, 9, 8];
  g.piles.t1 = [7, 6, 5, 4, 3, 2, 1, 0];
  assert.deepEqual(g.hint(), { from: "t1", count: 8, to: "t0" });
});

test("the hints play whole games by the rules, undo goes back to the deal, and some are won", () => {
  const kinds = [["TriPeaks", TriPeaks, {}], ["Golf, corner", Golf, { corner: true }], ["Golf", Golf, { corner: false }],
    ["Spider 1", Spider, { suits: 1 }], ["Spider 2", Spider, { suits: 2 }], ["Spider 4", Spider, { suits: 4 }]];
  for (const [name, Game, options] of kinds) {
    let wins = 0;
    for (let seed = 0; seed < 60; seed++) {
      const g = new Game({ ...options, random: seeded(seed) });
      const start = JSON.stringify(g.piles);
      playOut(g, 1500);
      if (g.won) wins++;
      while (g.undo());
      assert.equal(JSON.stringify(g.piles), start);
    }
    console.log(`${name}: the hints alone won ${wins} of 60`);
    if (["TriPeaks", "Golf, corner", "Spider 1"].includes(name)) assert.ok(wins > 0, name);
  }
});
