// The rules of Gin Rummy, Blackjack and Hearts, and whole games played by the
// computer. Run with: node --test
const test = require("node:test");
const assert = require("node:assert/strict");
const { Gin, ginBest, ginLayOff } = require("../gin-engine.js");
const { Blackjack } = require("../blackjack-engine.js");
const { Hearts } = require("../hearts-engine.js");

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
const whole = (list) => assert.deepEqual([...list].sort((a, b) => a - b), Array.from({ length: 52 }, (_, i) => i));

// ---------- Gin Rummy ----------
test("gin: finds the grouping that leaves the least", () => {
  assert.equal(ginBest(cards("7S 7H 7C 4D 5D 6D KS")).dead, 10);
  // The 7 of diamonds is better in the run than in the set.
  assert.equal(ginBest(cards("7D 7H 7C 7S 8D 9D")).dead, 0);
  assert.equal(ginBest(cards("QS KS AS")).dead, 21, "an ace is only low");
});

function ginHand(mine, theirs, extra = "2D") {
  const g = new Gin({ random: seeded(1) });
  g.hands = [[...cards(mine), card(extra)], cards(theirs)];
  g.phase = "discard";
  g.turn = 0;
  return g;
}
const THREE_MELDS = "2S 3S 4S 8H 8C 8D JS JH JC";

test("gin: knocking scores the difference, and the other hand can lay off", () => {
  const g = ginHand(`${THREE_MELDS} 5D`, "5S 8S KH KC KD 9C 9D 9S QH 4C", "QD");
  assert.ok(g.discard(card("QD"), true));
  // 5S goes on the run and 8S on the eights: the queen and 4 are left, 14 less 5.
  assert.equal(g.result.shown[1].dead, 14);
  assert.deepEqual([g.result.winner, g.result.points], [0, 9]);
});

test("gin: gin is worth 25 more and nothing is laid off", () => {
  const g = ginHand("2S 3S 4S 8H 8C 8D JS JH JC JD", "5S 8S KH KC KD 9C 9D 9S QH 4C", "QD");
  g.discard(card("QD"), true);
  assert.ok(g.result.gin);
  assert.equal(g.result.points, 5 + 8 + 10 + 4 + 25);
});

test("gin: an undercut pays the other player", () => {
  const g = ginHand(`${THREE_MELDS} 9D`, "KH KC KD 4H 5H 6H 7C 7D 7H AC", "QD");
  g.discard(card("QD"), true);
  assert.ok(g.result.undercut);
  assert.deepEqual([g.result.winner, g.result.points], [1, 8 + 25]);
});

test("gin: no knocking above 10, and a taken card can't go straight back", () => {
  const g = ginHand("2S 3S 4S 8H 8C 8D KS QH 9C 7D", "5S 8S KH KC KD 9D 9S QS 4C 4H");
  assert.equal(g.discard(card("KS"), true), false);
  g.phase = "draw";
  g.pile = cards("5C");
  g.hands[0].pop();
  g.draw("discard");
  assert.equal(g.discard(card("5C")), false);
  assert.equal(g.discard(card("KS")), true);
});

test("gin: laying off can carry on along a run", () => {
  assert.equal(ginLayOff(cards("6S 5S KD"), [cards("2S 3S 4S")]).dead, 10);
});

test("gin: the computer plays whole games to the end", () => {
  let hands = 0, draws = 0;
  for (let seed = 0; seed < 12; seed++) {
    const g = new Gin({ target: 50, random: seeded(seed) });
    while (g.winner === null) {
      while (!g.over) {
        if (g.phase === "draw") assert.ok(g.draw(g.advice().draw));
        else { const a = g.advice(); assert.ok(g.discard(a.card, a.knock)); }
        whole([...g.stock, ...g.pile, ...g.hands.flat()]);
      }
      hands++;
      if (g.result.winner === null) draws++;
      assert.ok(hands < 500);
      if (g.winner === null) g.nextHand();
    }
  }
  assert.ok(draws < hands / 4, `${draws} of ${hands} hands were draws`);
});

// ---------- Blackjack ----------
/** The deck is dealt from the end: you, dealer, you, dealer, then the rest. */
const deckOf = (s) => cards(s).reverse();
const finish = (g) => { while (g.dealerStep()); return g; };

test("blackjack: aces count 1 or 11", () => {
  const n = (s) => Blackjack.total(cards(s));
  assert.deepEqual(n("AS KH"), { n: 21, soft: true });
  assert.deepEqual(n("AS AH 9C"), { n: 21, soft: true });
  assert.deepEqual(n("AS KH 5C"), { n: 16, soft: false });
});

test("blackjack: pays 3 to 2, and ties with the dealer's", () => {
  const g = new Blackjack();
  g.bet(50, deckOf("AS 9H KS 7D"));
  assert.equal(g.phase, "dealer");
  finish(g);
  assert.equal(g.hands[0].result, "blackjack");
  assert.equal(g.chips, 575);
  g.bet(50, deckOf("AS AH KS KD"));
  finish(g);
  assert.equal(g.hands[0].result, "push");
  assert.equal(g.chips, 575);
});

test("blackjack: bust, dealer bust and doubling", () => {
  const g = new Blackjack();
  g.bet(20, deckOf("KS 9H 6S 7D KD"));
  g.hit();
  finish(g);
  assert.equal(g.hands[0].result, "bust");
  assert.equal(g.dealer.length, 2, "the dealer needn't draw when you're bust");
  assert.equal(g.chips, 480);
  g.bet(20, deckOf("5S 9H 6S 7D 8D KC")); // 19 doubled, dealer 16 then bust
  g.double();
  finish(g);
  assert.equal(g.chips, 520);
});

test("blackjack: the dealer stands on a soft 17", () => {
  const g = new Blackjack();
  g.bet(10, deckOf("KS AH 8S 6D 5C"));
  g.stand();
  finish(g);
  assert.equal(g.dealer.length, 2);
  assert.equal(g.hands[0].result, "win");
});

test("blackjack: a split pair plays as two hands; aces get one card each", () => {
  const g = new Blackjack();
  g.bet(100, deckOf("8S 6H 8D KD 3S KC KH 2C"));
  assert.equal(g.advice(), "split");
  g.split();
  assert.deepEqual(g.hands.map((h) => Blackjack.total(h.cards).n), [11, 18]);
  g.hit(); // 21, so on to the second hand
  assert.equal(g.at, 1);
  g.stand();
  finish(g); // the dealer has 16 and draws 2 for 18
  assert.deepEqual(g.hands.map((h) => h.result), ["win", "push"]);
  assert.equal(g.chips, 600);
  g.bet(10, deckOf("AS 6H AD KD KC 5H 2C"));
  g.split();
  assert.equal(g.phase, "dealer");
  finish(g);
  assert.deepEqual(g.hands.map((h) => h.result), ["win", "lose"], "21 from a split isn't a blackjack");
  assert.equal(g.chips, 600);
});

test("blackjack: thousands of hands keep the chips straight, and the hints are sound", () => {
  const g = new Blackjack({ random: seeded(5) });
  let net = 0, staked = 0;
  for (let i = 0; i < 20000; i++) {
    g.chips = 500;
    g.bet(20);
    while (g.phase === "play") assert.ok(g[g.advice()]());
    staked += 20;
    finish(g);
    assert.equal(g.chips, 500 + g.net);
    net += g.net;
  }
  assert.ok(Math.abs(net / staked) < 0.03, `the edge was ${(100 * net / staked).toFixed(2)}%`);
});

// ---------- Hearts ----------
function heartsWith(hands, more = {}) {
  const g = new Hearts({ random: seeded(1) });
  Object.assign(g, { hands: hands.map(cards), phase: "play", trick: [], won: [cards("3C 4C 5C 6C"), [], [], []], broken: false, turn: 0 }, more);
  return g;
}

test("hearts: follow suit, and hearts can't lead until one is played", () => {
  const g = heartsWith(["2H 9D 9C", "3H 4D KC", "4H 5D 8C", "5H 6D 7C"]);
  assert.deepEqual(g.legal(), cards("9D 9C"));
  g.play(card("9D"));
  assert.deepEqual(g.legal(), cards("4D"));
  g.broken = true;
  g.trick = [];
  g.turn = 0;
  assert.ok(g.legal().includes(card("2H")));
});

test("hearts: the 2 of clubs leads, with no points on the first trick", () => {
  const g = heartsWith(["2C 5D", "QS 3H 4D", "3C KD", "4C 6D"], { won: [[], [], [], []] });
  assert.deepEqual(g.legal(), [Hearts.TWO]);
  g.play(Hearts.TWO);
  assert.deepEqual(g.legal(), cards("4D"));
});

test("hearts: the highest card of the suit led takes the trick", () => {
  const g = heartsWith(["9D 2S", "AS 3S", "AD 4S", "QS 5S"]);
  g.hands[1] = cards("AH 3S"); // no diamonds
  [card("9D"), card("AH"), card("AD"), card("QS")].forEach((c) => assert.ok(g.play(c)));
  assert.deepEqual(g.takeTrick(), { who: 2, points: 14, queen: true });
  assert.equal(g.turn, 2);
});

test("hearts: taking everything gives the others 26", () => {
  const g = heartsWith(["", "", "", ""]);
  g.won = [[], Array.from({ length: 52 }, (_, i) => i), [], []];
  g.settle();
  assert.deepEqual(g.result, { points: [26, 0, 26, 26], moon: 1 });
});

test("hearts: three cards go to the left, right, across, and then none", () => {
  const g = new Hearts({ random: seeded(2) });
  for (const to of [1, 3, 2]) {
    const mine = g.choosePass();
    assert.equal(g.pass(mine.slice(0, 2)), false);
    assert.ok(g.pass(mine));
    assert.ok(mine.every((c) => g.hands[to].includes(c)));
    assert.ok(g.got.every((c) => g.hands[0].includes(c)));
    whole(g.hands.flat());
    g.nextHand();
  }
  assert.equal(g.phase, "play");
});

test("hearts: the computer plays whole games, and well", () => {
  let careful = 0, careless = 0;
  for (let seed = 0; seed < 60; seed++) {
    const random = seeded(seed);
    const g = new Hearts({ target: 50, random });
    for (;;) {
      if (g.phase === "pass") assert.ok(g.pass(g.choosePass()));
      while (g.phase === "play") {
        const legal = g.legal();
        // Player 0 plays anything allowed; the others choose.
        assert.ok(g.play(g.turn ? g.choose() : legal[Math.floor(random() * legal.length)]));
        if (g.trick.length === 4) g.takeTrick();
      }
      assert.equal(g.result.points.reduce((a, b) => a + b) % 26, 0);
      if (g.over) break;
      g.nextHand();
    }
    careless += g.totals[0];
    careful += (g.totals[1] + g.totals[2] + g.totals[3]) / 3;
  }
  assert.ok(careful < careless * 0.7, `${careful} against ${careless}`);
});
