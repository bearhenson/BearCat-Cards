// The rules of poker, and whole games played by the computer. Run with: node --test
const test = require("node:test");
const assert = require("node:assert/strict");
const { Poker } = require("../poker-engine.js");
const { score, describe, bestFive } = Poker;

const RANK = { A: 1, J: 11, Q: 12, K: 13 };
const card = (s) => "SHCD".indexOf(s.at(-1)) * 13 + (RANK[s.slice(0, -1)] || Number(s.slice(0, -1))) - 1;
const cards = (s) => s.split(" ").map(card);
function seeded(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const total = (g) => g.chips.reduce((a, b) => a + b, 0) + (["done", "over"].includes(g.phase) ? 0 : g.pot);

/** A hand with these chips, the dealer in seat 0, and these cards. */
function table(chips, hands, board = "2S 7H 9C JD 3S") {
  const g = new Poker({ players: chips.length, random: seeded(1) });
  g.chips = [...chips];
  g.button = 0;
  const mine = hands.map(cards), used = new Set([...mine.flat(), ...cards(board)]);
  const deck = Array.from({ length: 52 }, (_, i) => i).filter((c) => !used.has(c));
  const seats = chips.map((_, p) => p).filter((p) => chips[p]);
  g.deal([...deck, ...[...seats.map((p) => mine[p][0]), ...seats.map((p) => mine[p][1]), ...cards(board)].reverse()]);
  return g;
}
const finish = (g) => { while (g.phase === "street") g.nextStreet(); };

test("poker: every kind of hand beats the ones below it", () => {
  const order = [
    ["KS QH 9C 7D 5S 3H 2C", "King high"], ["2S 2H 9C 7D 5S KH QC", "Pair of twos"], ["6S 6H 3C 3D 5S KH QC", "Two pair, sixes and threes"],
    ["4S 4H 4C 7D 9S KH QC", "Three fours"], ["AS 2H 3C 4D 5S KH QC", "Straight to the five"], ["10S JH QC KD AS 2H 3C", "Straight to the ace"],
    ["2H 5H 9H JH KH AS AC", "Flush, king high"], ["8S 8H 8C 2D 2S KH QC", "Full house, eights over twos"], ["5S 5H 5C 5D 9S KH QC", "Four fives"],
    ["AD 2D 3D 4D 5D KH KC", "Straight flush to the five"], ["10C JC QC KC AC AS AD", "Royal flush"],
  ];
  const scores = order.map(([h]) => score(cards(h)));
  assert.deepEqual([...scores].sort((a, b) => a - b), scores);
  assert.equal(new Set(scores).size, scores.length);
  for (const [h, name] of order) assert.equal(describe(cards(h)), name);
});

test("poker: kickers decide, and the same five cards are a tie", () => {
  const beats = (a, b) => assert.ok(score(cards(a)) > score(cards(b)), `${a} > ${b}`);
  beats("AS AH KC 7D 5S 3H 2C", "AC AD QC 7D 5S 3H 2C");
  beats("KS KH 4C 4D AS 3H 2C", "KC KD 4C 4D QS 3H 2C");
  beats("9S 9H 9C 5D 5S 2H 3C", "8S 8H 8C AD AS 2H 3C");
  beats("QS QH QC 5D 5S 5H 3C", "QS QH QC 4D 4S 2H 3C"); // two threes make a full house
  beats("6S 7H 8C 9D 10S 2H 2C", "5S 6H 7C 8D 9S AH AC");
  assert.equal(score(cards("10S JH QC KD AS 2H 3C")), score(cards("10S JH QC KD AS 4D 6C")));
  assert.equal(score(cards("KS KH QS QH JS JD AC")), score(cards("KS KH QS QH 2S 2D AD")), "three pairs: the fifth card is the ace");
  assert.deepEqual(new Set(bestFive(cards("2H 5H 9H JH KH AS AC"))), new Set(cards("2H 5H 9H JH KH")));
});

test("poker: scores agree with every five of the seven, tried one by one", () => {
  const random = seeded(9);
  for (let n = 0; n < 400; n++) {
    const deck = Array.from({ length: 52 }, (_, i) => i), seven = [];
    for (let i = 0; i < 7; i++) seven.push(...deck.splice(Math.floor(random() * deck.length), 1));
    let best = 0;
    for (let a = 0; a < 7; a++) for (let b = a + 1; b < 7; b++) best = Math.max(best, score(seven.filter((_, i) => i !== a && i !== b)));
    assert.equal(score(seven), best);
    assert.equal(bestFive(seven).length, 5);
  }
});

test("poker: blinds and turns go round from the dealer", () => {
  const g = table([1000, 1000, 1000, 1000], ["2C 3C", "4C 5C", "6C 7C", "8C 10C"]);
  assert.deepEqual(g.put, [0, 10, 20, 0]);
  assert.equal(g.turn, 3, "after the big blind");
  g.call(); g.call(); g.call();
  assert.equal(g.turn, 2, "the big blind can still raise");
  assert.equal(g.owed(), 0);
  assert.ok(g.canRaise);
  g.call();
  assert.equal(g.phase, "street");
  g.nextStreet();
  assert.equal(g.board.length, 3);
  assert.equal(g.turn, 1, "after the dealer from now on");
  assert.equal(g.pot, 80);
});

test("poker: with two players the dealer has the small blind and goes first, then last", () => {
  const g = table([1000, 1000], ["2C 3C", "4C 5C"]);
  assert.deepEqual(g.put, [10, 20]);
  assert.equal(g.turn, 0);
  g.call(); g.call(); g.nextStreet();
  assert.equal(g.turn, 1);
});

test("poker: raises have a smallest size, and a short all-in doesn't let the first player raise again", () => {
  const g = table([1000, 1000, 1000, 150], ["2C 3C", "4C 5C", "6C 7C", "8C 10C"]);
  g.fold(); // seat 3
  assert.equal(g.raise(30), false, "too small");
  assert.equal(g.raise(45), false, "not whole chips");
  assert.equal(g.raise(1010), false, "more than they have");
  assert.ok(g.raise(100));
  assert.equal(g.least, 180, "100, and the 80 it went up by");
  const h = table([1000, 1000, 1000, 150], ["2C 3C", "4C 5C", "6C 7C", "8C 10C"]);
  h.call(); h.raise(100); h.call(); h.call();
  assert.equal(h.turn, 3);
  assert.ok(h.raise(150));
  assert.equal(h.turn, 0);
  assert.equal(h.owed(), 50);
  assert.equal(h.canRaise, false, "50 more isn't a full raise");
  h.call(); h.call(); h.call();
  assert.equal(h.phase, "street");
});

test("poker: everyone else folding wins the pot without showing", () => {
  const g = table([1000, 1000, 1000], ["2C 3C", "4C 5C", "6C 7C"]);
  g.raise(60); g.fold(); g.fold();
  assert.equal(g.phase, "done");
  assert.equal(g.result.shown, false);
  assert.deepEqual(g.chips, [1030, 990, 980]);
  assert.equal(g.result.won[0], 50, "the unmatched 40 comes back and isn't winnings");
});

test("poker: a short all-in wins only the main pot", () => {
  const g = table([500, 100, 1000], ["KS KH", "AS AH", "QS QH"]);
  g.raise(500);
  g.call();       // seat 1 is in for 100
  g.call();       // seat 2 matches all 500
  assert.ok(g.open, "no more betting");
  finish(g);
  assert.deepEqual(g.result.pots.map((p) => [p.amount, p.winners]), [[300, [1]], [800, [0]]]);
  assert.deepEqual(g.chips, [800, 300, 500]);
});

test("poker: equal hands share, and the odd chip goes to the first after the dealer", () => {
  const g = table([1000, 1000, 1000, 1000], ["AS KS", "2C 3C", "AH KH", "AD KD"], "QC JC 9D 8D 2H");
  g.call(); g.call(); g.fold(); g.call(); // seat 1's small blind stays in
  while (g.phase !== "done") { if (g.phase === "street") g.nextStreet(); else g.call(); }
  assert.deepEqual(g.result.won, [20, 0, 30, 20]);
});

test("poker: a blind bigger than what's left plays for what's left", () => {
  const g = table([1000, 10], ["2C 3C", "4C 5C"]);
  assert.deepEqual(g.put, [10, 10]);
  assert.equal(g.phase, "street", "nothing left to decide");
  finish(g);
  assert.equal(total(g), 1010);
  assert.ok(["over", "done"].includes(g.phase));
});

test("poker: players out of chips finish in order, and the last one left wins", () => {
  const g = table([1000, 200, 100], ["AS AH", "KS KH", "QS QH"]);
  g.raise(1000); g.call(); g.call();
  finish(g);
  assert.equal(g.phase, "over");
  assert.equal(g.winner, 0);
  assert.deepEqual(g.place, [1, 2, 3]);
  assert.equal(g.nextHand(), false);
});

test("poker: whole games with 2 to 8 players keep every chip and every rule", () => {
  for (let seed = 0; seed < 28; seed++) {
    const players = 2 + (seed % 7), g = new Poker({ players, random: seeded(seed) });
    let steps = 0;
    while (g.phase !== "over") {
      assert.ok(++steps < 40000, "it ends");
      assert.equal(total(g), players * 1000);
      assert.ok(g.chips.every((n) => n >= 0 && n % 10 === 0));
      const all = [...g.deck, ...g.board, ...g.hands.flat()];
      assert.equal(new Set(all).size, 52);
      if (g.phase === "bet") {
        assert.ok(g.chips[g.turn] > 0 && !g.folded[g.turn]);
        const move = g.choose();
        assert.ok(!(move.what === "fold" && !g.owed()), "never folds for nothing");
        assert.ok(g.act(move), JSON.stringify(move));
      } else if (g.phase === "street") g.nextStreet();
      else g.nextHand();
    }
    assert.equal(g.chips[g.winner], players * 1000);
    assert.deepEqual([...g.place].sort(), Array.from({ length: players }, (_, i) => i + 1));
  }
});

test("poker: the computer never uses anyone else's cards", () => {
  for (let seed = 0; seed < 40; seed++) {
    const g = new Poker({ players: 5, random: seeded(seed) });
    for (let i = 0; i < seed % 12 && g.phase !== "done"; i++) if (g.phase === "street") g.nextStreet(); else g.call();
    if (g.phase !== "bet") continue;
    g.random = seeded(77);
    const before = g.choose();
    // Swap everything it can't see for other cards.
    const hidden = [...g.deck, ...g.hands.filter((_, p) => p !== g.turn).flat()].reverse();
    g.hands = g.hands.map((h, p) => (p === g.turn ? h : h.map(() => hidden.pop())));
    g.deck = hidden;
    g.random = seeded(77);
    assert.deepEqual(g.choose(), before);
  }
});

test("poker: the computer beats players who call everything", () => {
  let ahead = 0;
  for (let seed = 0; seed < 30; seed++) {
    const g = new Poker({ players: 2, random: seeded(seed + 900) });
    while (g.phase !== "over") {
      if (g.phase === "street") g.nextStreet();
      else if (g.phase === "done") g.nextHand();
      else if (g.turn) g.call();
      else g.act(g.choose());
    }
    if (g.winner === 0) ahead++;
  }
  assert.ok(ahead > 17, `${ahead} of 30`);
});
