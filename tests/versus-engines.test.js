// The rules of Gin Rummy, Blackjack, Hearts and Cribbage, and whole games played by the
// computer. Run with: node --test
const test = require("node:test");
const assert = require("node:assert/strict");
const { Gin, ginBest, ginLayOff } = require("../gin-engine.js");
const { Blackjack } = require("../blackjack-engine.js");
const { Hearts } = require("../hearts-engine.js");
const { Cribbage, cribbageCount, cribbagePegs } = require("../cribbage-engine.js");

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

// ---------- Cribbage ----------
test("cribbage: counts hands the way the rules do", () => {
  const total = (hand, starter, crib) => cribbageCount(cards(hand), card(starter), crib).total;
  assert.equal(total("5H 5S 5C JD", "5D"), 29, "the best hand there is");
  assert.equal(total("5H 5S 5C 5D", "JD"), 28);
  assert.equal(total("7H 8S 8C 9D", "6D"), 16, "two runs of four, a pair and three fifteens");
  assert.equal(total("4H 4S 5C 5D", "6D"), 24);
  assert.equal(total("AH AS 2C 3D", "3S"), 16, "four runs of three and two pairs");
  assert.equal(total("QS KS AH 2C", "9D"), 0, "a run doesn't go round the corner");
  assert.equal(total("2H 4H 8H KH", "QS"), 4, "a flush in the hand");
  assert.equal(total("2H 4H 8H KH", "QH"), 5);
  assert.equal(total("2H 4H 8H KH", "QS", true), 0, "a flush in the crib needs all five");
  assert.equal(total("JH 2C 4S 8D", "KH"), 1, "the matching jack");
});

test("cribbage: scores cards as they're played", () => {
  const n = (line) => cribbagePegs(cards(line)).reduce((t, [, p]) => t + p, 0);
  assert.equal(n("7H 8S"), 2);
  assert.equal(n("7H 7S 7D"), 6);
  assert.equal(n("4H 4S 4D 4C"), 12);
  assert.equal(n("5H 3S 4D"), 3, "a run in any order");
  assert.equal(n("4H 5S 6D"), 5, "fifteen and a run");
  assert.equal(n("2H 3S 4D 4C"), 2, "only a pair: the run is broken");
  assert.equal(n("KH QS AD KC"), 2, "thirty-one");
  assert.equal(n("4H 5S KD 6C"), 0);
});

function cribbageHands(mine, theirs, starter = "2D") {
  const g = new Cribbage({ random: seeded(3) });
  Object.assign(g, { hands: [cards(mine), cards(theirs)], kept: [cards(mine), cards(theirs)], starter: card(starter), phase: "play", dealer: 1, turn: 0, news: null });
  return g;
}
test("cribbage: go, thirty-one and the last card", () => {
  const g = cribbageHands("KH QH 2S", "10S 9S 9D");
  for (const c of ["KH", "10S", "QH"]) assert.ok(g.play(card(c)));
  assert.equal(g.total, 30);
  assert.ok(g.full, "nobody has an ace");
  assert.deepEqual([g.scores, g.news.points], [[1, 0], 1]);
  g.nextCount();
  assert.equal(g.turn, 1, "the other player starts the next count");
  g.play(card("9S")); g.play(card("2S")); g.play(card("9D"));
  assert.deepEqual(g.scores, [1, 1], "the last card is worth one");
  g.nextCount();
  assert.equal(g.phase, "show");

  const h = cribbageHands("KH 6H AH 2S", "KS QS 9S");
  for (const c of ["KH", "KS", "6H"]) h.play(card(c));
  assert.equal(h.turn, 0, "nothing fits under 31 for the other player, so you play on");
  h.play(card("AH")); h.play(card("2S"));
  assert.deepEqual([h.total, h.scores[0]], [29, 1]);
});

test("cribbage: the first to the target wins at once, before the other hand is counted", () => {
  const g = cribbageHands("5H 5S 5C JD", "4H 4S 6C 6D", "5D");
  Object.assign(g, { phase: "show", hands: [[], []], given: [cards("KS QS"), cards("9C 10C")], scores: [100, 120] });
  assert.equal(g.showNext().total, 29);
  assert.deepEqual([g.phase, g.winner, g.scores[0]], ["over", 0, 121]);
  assert.equal(g.showNext(), null);
});

test("cribbage: whole games keep every card and every rule", () => {
  let wins = 0, hands = 0;
  for (let seed = 0; seed < 120; seed++) {
    const g = new Cribbage({ target: seed % 2 ? 61 : 121, random: seeded(seed) });
    for (let i = 0; g.phase !== "over"; i++) {
      assert.ok(i < 3000, `game ${seed} never ends`);
      if (g.phase === "crib") { hands++; [0, 1].forEach((who) => assert.ok(g.toCrib(who, g.chooseCrib(who)))); }
      else if (g.phase === "play") {
        whole([...g.deck, g.starter, ...g.crib, ...g.hands.flat(), ...[...g.line, ...g.played].map((p) => p.card)]);
        assert.ok(g.total <= 31);
        if (g.full) assert.ok(g.nextCount()); else assert.ok(g.play(g.choose()));
      } else if (g.phase === "show") {
        const row = g.showNext();
        assert.ok(row.total <= 29 && ![19, 25, 26, 27].includes(row.total), "scores no hand can have");
      } else assert.ok(g.nextHand());
    }
    assert.equal(g.scores.filter((s) => s >= g.target).length, 1);
    wins += g.winner === 0;
  }
  assert.ok(wins > 35 && wins < 85, `an even match: ${wins} of 120`);
});

test("cribbage: the computer beats someone playing any card, and never uses your hand", () => {
  let wins = 0;
  for (let seed = 0; seed < 100; seed++) {
    const random = seeded(seed + 500), g = new Cribbage({ random });
    while (g.phase !== "over") {
      if (g.phase === "crib") { g.toCrib(0, g.hands[0].slice(0, 2)); g.toCrib(1, g.chooseCrib(1)); }
      else if (g.phase === "play") {
        if (g.full) { g.nextCount(); continue; }
        if (g.turn) {
          const card = g.choose(), real = g.hands[0];
          g.hands[0] = real.map(() => -1); // the same choice without seeing them
          assert.equal(g.choose(), card);
          g.hands[0] = real;
          g.play(card);
        } else g.play(g.legal()[0]);
      } else if (g.phase === "show") g.showNext(); else g.nextHand();
    }
    wins += g.winner;
  }
  assert.ok(wins >= 85, `${wins} of 100`);
});

test("cribbage: three and four players deal, count in order and finish whole games", () => {
  for (const players of [3, 4]) for (let seed = 0; seed < 40; seed++) {
    const g = new Cribbage({ players, target: seed % 2 ? 61 : 121, random: seeded(seed) });
    assert.equal(g.scores.length, players === 4 ? 2 : 3);
    for (let i = 0; g.phase !== "over"; i++) {
      assert.ok(i < 4000, "the game finishes");
      if (g.phase === "crib") {
        assert.ok(g.hands.every((h) => h.length === 5));
        assert.equal(g.extra.length, players === 3 ? 1 : 0);
        assert.equal(g.toCrib(-1, [0]), false);
        assert.equal(g.toCrib(0, g.hands[0].slice(0, 2)), false);
        for (let who = 0; who < players; who++) {
          const choice = g.chooseCrib(who);
          const real = g.hands.map((h) => [...h]);
          g.hands = g.hands.map((h, seat) => seat === who ? h : h.map(() => -1));
          assert.deepEqual(g.chooseCrib(who), choice, "discard choices do not inspect other hands");
          g.hands = real;
          assert.ok(g.toCrib(who, choice));
          assert.equal(g.toCrib(who, choice), false);
        }
        assert.equal(g.crib.length, 4);
        assert.ok(g.kept.every((h) => h.length === 4));
        assert.equal(g.turn, (g.dealer + 1) % players);
      } else if (g.phase === "play") {
        whole([...g.deck, g.starter, ...g.crib, ...g.hands.flat(), ...g.line.map((p) => p.card), ...g.played.map((p) => p.card)]);
        if (g.full) assert.ok(g.nextCount());
        else {
          const who = g.turn, choice = g.choose(), real = g.hands;
          g.hands = real.map((h, seat) => seat === who ? h : h.map(() => -1));
          assert.equal(g.choose(), choice, "play choices do not inspect other hands or partner cards");
          g.hands = real;
          assert.ok(g.play(choice));
          assert.ok(g.total <= 31);
        }
      } else if (g.phase === "show") {
        const n = g.shown.length, row = g.showNext();
        assert.equal(row.who, n === players ? g.dealer : (g.dealer + n + 1) % players);
        assert.equal(row.isCrib, n === players);
      } else {
        const dealer = g.dealer;
        assert.ok(g.nextHand());
        assert.equal(g.dealer, (dealer + 1) % players);
      }
    }
    assert.equal(g.scores.filter((n) => n === g.target).length, 1);
  }
});

test("cribbage: partnerships share both pegs and win immediately from either seat", () => {
  const g = new Cribbage({ players: 4, target: 61, random: seeded(7) });
  g.score(0, [["points", 20]]);
  g.score(2, [["points", 10]]);
  assert.deepEqual(g.scores, [30, 0]);
  assert.deepEqual(g.before, [20, 0]);
  g.score(3, [["points", 60]]);
  g.score(1, [["points", 2]]);
  assert.equal(g.winner, 1);
  assert.equal(g.phase, "over");
  assert.equal(g.toCrib(0, g.hands[0].slice(0, 1)), false);
});

test("cribbage: a multiplayer count skips go and empty hands, then restarts after the last player", () => {
  const g = new Cribbage({ players: 3, random: seeded(4) });
  Object.assign(g, { phase: "play", turn: 0, hands: [cards("KH AH"), cards("QS 2S"), cards("JC 3C")] });
  for (const c of ["KH", "QS", "JC", "AH"]) assert.ok(g.play(card(c)));
  assert.equal(g.total, 31);
  assert.equal(g.news.points, 2);
  assert.ok(g.full);
  g.nextCount();
  assert.equal(g.turn, 1);
  g.play(card("2S")); g.play(card("3C"));
  assert.ok(g.full);
  assert.equal(g.news.points, 1);
  g.nextCount();
  assert.equal(g.phase, "show");
});
