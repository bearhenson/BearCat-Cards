/* Hearts for four: the rules and the computer players, with no screen.
   Player 0 is you; 1, 2 and 3 sit to your left, across and to your right.

     const g = new Hearts({ target: 50 });
     g.pass([a, b, c]);        // your three; the others choose theirs
     g.play(card);             // for whoever's turn it is
     g.takeTrick();            // once four cards are down
     g.nextHand();             // once g.result is there

   House rules: pass left, right, across, then keep. The 2 of clubs leads. No
   points on the first trick unless there's nothing else. Taking all 26 gives
   everyone else 26. */
(() => {
  "use strict";

  const QUEEN = 11, TWO = 27; // the queen of spades, the 2 of clubs
  const PASSES = [1, 3, 2, 0]; // how many seats round the cards go
  const suitOf = (card) => Math.floor(card / 13);
  const rankOf = (card) => ((card % 13) + 12) % 13 + 2; // the ace is high: 14
  const pointsOf = (card) => (card === QUEEN ? 13 : suitOf(card) === 1 ? 1 : 0);
  const most = (cards, score) => cards.reduce((a, b) => (score(b) > score(a) ? b : a));

  class Hearts {
    constructor({ target = 50, random = Math.random } = {}) {
      Object.assign(this, { target, random, totals: [0, 0, 0, 0], round: 0 });
      this.deal();
    }

    deal(hands) {
      if (!hands) {
        const deck = Array.from({ length: 52 }, (_, i) => i);
        for (let i = 51; i > 0; i--) {
          const j = Math.floor(this.random() * (i + 1));
          [deck[i], deck[j]] = [deck[j], deck[i]];
        }
        hands = [0, 1, 2, 3].map((p) => deck.slice(p * 13, p * 13 + 13));
      }
      this.hands = hands;
      this.trick = [];           // [{ who, card }], in the order played
      this.won = [[], [], [], []];
      this.broken = false;       // a heart has been played
      this.got = [];             // the cards passed to you
      this.result = null;
      this.phase = this.passTo ? "pass" : "play";
      this.turn = this.starter();
    }

    get passTo() { return PASSES[this.round % 4]; }
    starter() { return this.hands.findIndex((h) => h.includes(TWO)); }
    points(who) { return this.won[who].reduce((n, c) => n + pointsOf(c), 0); }
    get firstTrick() { return this.won.every((w) => !w.length); }
    /** The best place in the game so far, for anyone who has it. */
    get leaders() { const low = Math.min(...this.totals); return [0, 1, 2, 3].filter((p) => this.totals[p] === low); }
    get over() { return !!this.result && Math.max(...this.totals) >= this.target; }

    pass(mine) {
      if (this.phase !== "pass" || new Set(mine).size !== 3 || !mine.every((c) => this.hands[0].includes(c))) return false;
      const going = this.hands.map((h, p) => (p ? this.choosePass(p) : [...mine]));
      this.hands = this.hands.map((h, p) => h.filter((c) => !going[p].includes(c)).concat(going[(p - this.passTo + 4) % 4]));
      this.got = going[(4 - this.passTo) % 4];
      this.phase = "play";
      this.turn = this.starter();
      return true;
    }

    legal(who = this.turn) {
      const hand = this.hands[who];
      if (this.phase !== "play" || this.trick.length === 4) return [];
      if (!this.trick.length) {
        if (this.firstTrick) return [TWO];
        const others = hand.filter((c) => suitOf(c) !== 1);
        return this.broken || !others.length ? [...hand] : others;
      }
      const follow = hand.filter((c) => suitOf(c) === suitOf(this.trick[0].card));
      if (follow.length) return follow;
      const clean = this.firstTrick ? hand.filter((c) => !pointsOf(c)) : hand;
      return clean.length ? clean : [...hand];
    }

    play(card) {
      if (!this.legal().includes(card)) return false;
      this.hands[this.turn] = this.hands[this.turn].filter((c) => c !== card);
      this.trick.push({ who: this.turn, card });
      if (suitOf(card) === 1) this.broken = true;
      this.turn = (this.turn + 1) % 4;
      return true;
    }

    /** Who is winning the trick on the table. */
    get taking() {
      const led = suitOf(this.trick[0].card);
      return most(this.trick.filter((t) => suitOf(t.card) === led), (t) => rankOf(t.card)).who;
    }

    takeTrick() {
      if (this.trick.length < 4) return null;
      const who = this.taking, cards = this.trick.map((t) => t.card);
      this.won[who].push(...cards);
      this.trick = [];
      this.turn = who;
      if (!this.hands[0].length) this.settle();
      return { who, points: cards.reduce((n, c) => n + pointsOf(c), 0), queen: cards.includes(QUEEN) };
    }

    settle() {
      const taken = [0, 1, 2, 3].map((p) => this.points(p));
      const moon = taken.indexOf(26);
      const points = moon < 0 ? taken : taken.map((_, p) => (p === moon ? 0 : 26));
      this.totals = this.totals.map((t, p) => t + points[p]);
      this.result = { points, moon: moon < 0 ? null : moon };
      this.phase = "over";
    }

    nextHand() { this.round++; this.deal(); }

    // ---------- What a good player would do (the computer, and hints) ----------
    // Each one goes by its own cards and what has been played.
    get queenOut() { return !this.won.flat().includes(QUEEN) && !this.trick.some((t) => t.card === QUEEN); }

    /** Someone else who has every point so far, and enough to be shooting the
     *  moon: one heart is worth taking to stop them. */
    shooter(who) {
      const p = [0, 1, 2, 3].find((x) => this.points(x) > 5);
      const alone = p !== undefined && [0, 1, 2, 3].every((x) => x === p || !this.points(x));
      return alone && p !== who ? p : null;
    }

    choosePass(who = 0) {
      const hand = this.hands[who];
      const spades = hand.filter((c) => suitOf(c) === 0);
      const low = spades.filter((c) => c < QUEEN && c > 0).length; // enough low spades keep the queen safe
      const danger = (c) => {
        const s = suitOf(c);
        if (s === 0) return low >= 4 ? 0 : c === QUEEN ? 40 : rankOf(c) > 12 ? 30 : 0;
        const others = hand.filter((x) => suitOf(x) === s).length;
        return rankOf(c) + (s === 1 ? 4 : 0) + (others < 4 ? (4 - others) * 2 : 0);
      };
      return [...hand].sort((a, b) => danger(b) - danger(a)).slice(0, 3);
    }

    choose(who = this.turn) {
      const cards = this.legal(who), hand = this.hands[who];
      if (cards.length === 1) return cards[0];
      const length = (c) => hand.filter((x) => suitOf(x) === suitOf(c)).length;
      const high = (c) => suitOf(c) === 0 && rankOf(c) >= 12 && (this.queenOut || c === QUEEN);

      if (!this.trick.length) { // lead low, and keep the high spades back
        return most(cards, (c) => -rankOf(c) - (high(c) ? 40 : 0) - (suitOf(c) === 1 ? 2 : 0) - length(c) * 0.1);
      }
      const led = suitOf(this.trick[0].card);
      if (suitOf(cards[0]) !== led) { // can't follow: get rid of trouble
        const feeding = this.shooter(who) !== null && this.taking === this.shooter(who); // no hearts for them
        return most(cards, (c) => (feeding && pointsOf(c) ? -200 : 0) + (c === QUEEN ? 100 : high(c) ? 60 : 0) + (suitOf(c) === 1 ? 25 : 0) + rankOf(c) - length(c) * 0.5);
      }
      const top = Math.max(...this.trick.filter((t) => suitOf(t.card) === led).map((t) => rankOf(t.card)));
      const under = cards.filter((c) => rankOf(c) < top);
      const last = this.trick.length === 3;
      const cost = this.trick.reduce((n, t) => n + pointsOf(t.card), 0);
      const safe = cards.filter((c) => c !== QUEEN);
      const shooter = this.shooter(who);
      if (shooter !== null && cost < 13 && (cost || led === 1)) {
        const over = cards.filter((c) => rankOf(c) > top);
        if (over.length && (last || this.taking === shooter)) return most(over, rankOf);
      }
      if (last && !cost && safe.length && !under.includes(QUEEN)) return most(safe, rankOf); // a free trick: use a high card
      if (under.length) return under.includes(QUEEN) ? QUEEN : most(under, rankOf);
      const pick = safe.length ? safe : cards;
      return last ? most(pick, rankOf) : most(pick, (c) => -rankOf(c));
    }
  }
  Object.assign(Hearts, { QUEEN, TWO, suitOf, rankOf, pointsOf });

  if (typeof module !== "undefined" && module.exports) module.exports = { Hearts };
  else globalThis.Hearts = Hearts;
})();
