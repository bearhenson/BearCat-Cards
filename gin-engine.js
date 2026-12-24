/* Gin Rummy for two: the rules and the computer player, with no screen.
   Player 0 is you and player 1 is the computer. Cards are 0 to 51, as in
   solitaire-engine.js.

     const g = new Gin({ target: 100 });
     g.draw("stock" or "discard");
     g.discard(card);          // or g.discard(card, true) to knock
     g.nextHand();             // once g.result says how the hand went

   House rules: whoever goes first may take the face-up card or draw. Gin and
   an undercut are each worth 25. The hand is a draw when two cards are left. */
(() => {
  "use strict";

  const KNOCK = 10, BONUS = 25;
  const suitOf = (card) => Math.floor(card / 13);
  const rankOf = (card) => (card % 13) + 1;
  const valueOf = (card) => Math.min(10, rankOf(card));
  const sum = (cards) => cards.reduce((n, c) => n + valueOf(c), 0);
  const without = (cards, card) => cards.filter((c) => c !== card);

  /** Every set and run that can be made from these cards. */
  function melds(cards) {
    const has = new Set(cards), found = [];
    for (let r = 0; r < 13; r++) {
      const set = [0, 13, 26, 39].map((s) => s + r).filter((c) => has.has(c));
      if (set.length > 2) found.push(set);
      if (set.length === 4) set.forEach((c) => found.push(without(set, c)));
    }
    for (const start of cards) {
      const run = [start];
      while (rankOf(run.at(-1)) < 13 && has.has(run.at(-1) + 1)) {
        run.push(run.at(-1) + 1);
        if (run.length > 2) found.push([...run]);
      }
    }
    return found;
  }

  /** The way to group the cards that leaves the least over. `cost` says how
   *  much a grouping leaves, for a player who can also lay cards off. */
  function best(cards, cost = (_, loose) => ({ dead: sum(loose) })) {
    const all = melds(cards);
    let top = null;
    const look = (from, chosen, loose) => {
      const now = { melds: chosen, loose, ...cost(chosen, loose) };
      if (!top || now.dead < top.dead) top = now;
      for (let i = from; i < all.length; i++) {
        if (all[i].every((c) => loose.includes(c))) look(i + 1, [...chosen, all[i]], loose.filter((c) => !all[i].includes(c)));
      }
    };
    look(0, [], [...cards].sort((a, b) => rankOf(a) - rankOf(b) || a - b));
    return top;
  }

  /** Lays loose cards off on someone else's melds. */
  function layOff(loose, onto) {
    const table = onto.map((m) => [...m]), laid = [];
    let left = [...loose];
    const isRun = (m) => suitOf(m[0]) === suitOf(m[1]);
    const fits = (c, m) => (isRun(m)
      ? suitOf(c) === suitOf(m[0]) && (c === Math.min(...m) - 1 || c === Math.max(...m) + 1)
      : rankOf(c) === rankOf(m[0]));
    for (let again = true; again;) {
      again = false;
      for (const c of left) {
        const m = table.filter((x) => fits(c, x)).sort((a, b) => isRun(b) - isRun(a))[0]; // a run may take the next card too
        if (!m) continue;
        m.push(c);
        laid.push(c);
        left = without(left, c);
        again = true;
        break;
      }
    }
    return { left, laid, dead: sum(left) };
  }

  class Gin {
    constructor({ target = 100, random = Math.random } = {}) {
      Object.assign(this, { target, random, scores: [0, 0], first: 0 });
      this.deal();
    }

    deal(deck) {
      if (!deck) {
        deck = Array.from({ length: 52 }, (_, i) => i);
        for (let i = 51; i > 0; i--) {
          const j = Math.floor(this.random() * (i + 1));
          [deck[i], deck[j]] = [deck[j], deck[i]];
        }
      }
      this.stock = [...deck];
      this.hands = [this.stock.splice(-10), this.stock.splice(-10)];
      this.pile = [this.stock.pop()];
      this.turn = this.first;
      this.phase = "draw";      // then "discard", and "over" at the end of the hand
      this.taken = null;        // a card just taken from the pile can't go straight back
      this.wanted = [[], []];   // what each player has been seen to take
      this.turns = 0;
      this.result = null;
    }

    get over() { return this.phase === "over"; }
    /** Who has won the whole game, once someone has. */
    get winner() { const i = this.scores.findIndex((s) => s >= this.target); return i < 0 ? null : i; }
    dead(who = this.turn) { return best(this.hands[who]).dead; }
    arranged(who) { return best(this.hands[who]); }

    draw(from) {
      if (this.phase !== "draw") return false;
      const card = from === "stock" ? this.stock.pop() : this.pile.pop();
      this.hands[this.turn].push(card);
      this.taken = from === "stock" ? null : card;
      if (from !== "stock") this.wanted[this.turn].push(card);
      this.phase = "discard";
      return true;
    }

    canDiscard(card) { return this.phase === "discard" && card !== this.taken && this.hands[this.turn].includes(card); }
    /** What would be left over after this discard. */
    deadAfter(card) { return best(without(this.hands[this.turn], card)).dead; }
    canKnock(card) { return this.canDiscard(card) && this.deadAfter(card) <= KNOCK; }

    discard(card, knock = false) {
      if (!this.canDiscard(card) || (knock && !this.canKnock(card))) return false;
      this.hands[this.turn] = without(this.hands[this.turn], card);
      this.pile.push(card);
      this.turns++;
      this.taken = null;
      if (knock) this.settle(this.turn);
      else if (this.stock.length <= 2) { this.phase = "over"; this.result = { winner: null, points: 0 }; }
      else { this.turn = 1 - this.turn; this.phase = "draw"; }
      return true;
    }

    settle(knocker) {
      const other = 1 - knocker, shown = [];
      shown[knocker] = best(this.hands[knocker]);
      const gin = shown[knocker].dead === 0;
      shown[other] = gin ? best(this.hands[other])
        : best(this.hands[other], (_, loose) => layOff(loose, shown[knocker].melds));
      const gap = shown[other].dead - shown[knocker].dead;
      const undercut = !gin && gap <= 0;
      const winner = undercut ? other : knocker;
      const points = gin ? gap + BONUS : undercut ? BONUS - gap : gap;
      this.scores[winner] += points;
      this.result = { knocker, gin, undercut, winner, points, shown };
      this.phase = "over";
    }

    /** Whoever lost goes first. After a draw, the same player does. */
    nextHand() {
      if (this.result.winner !== null) this.first = 1 - this.result.winner;
      this.deal();
    }

    // ---------- What a good player would do (the computer, and hints) ----------
    // It goes by its own hand and what has been seen, never the other hand.
    advice() {
      const hand = this.hands[this.turn];
      if (this.phase === "draw") {
        const top = this.pile.at(-1), now = best(hand).dead;
        const withTop = [...hand, top];
        const after = Math.min(...hand.map((c) => best(without(withTop, c)).dead));
        const useful = melds(withTop).some((m) => m.includes(top));
        return { draw: after < now && (useful || after === 0) ? "discard" : "stock" };
      }
      const theirs = this.wanted[1 - this.turn];
      const near = (a, b) => rankOf(a) === rankOf(b) || (suitOf(a) === suitOf(b) && Math.abs(a - b) <= 2);
      let top = null;
      for (const card of hand.filter((c) => this.canDiscard(c))) {
        const { dead, loose } = best(without(hand, card));
        let hopes = 0;
        loose.forEach((a, i) => loose.slice(i + 1).forEach((b) => { if (near(a, b)) hopes++; }));
        const score = dead - hopes * 2.5 + (theirs.some((c) => near(c, card)) ? 3 : 0);
        if (!top || score < top.score) top = { card, dead, score };
      }
      // Waiting for a better hand costs more the longer the game goes on.
      const low = Math.min(...hand.filter((c) => this.canDiscard(c)).map((c) => this.deadAfter(c)));
      const enough = this.turns < 14 ? KNOCK : this.turns < 20 ? 6 : 3;
      if (low <= enough) {
        const card = hand.filter((c) => this.canDiscard(c) && this.deadAfter(c) === low).sort((a, b) => valueOf(b) - valueOf(a))[0];
        return { card, knock: true };
      }
      return { card: top.card, knock: false };
    }
  }

  const api = { Gin, ginBest: best, ginLayOff: layOff };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else Object.assign(globalThis, api);
})();
