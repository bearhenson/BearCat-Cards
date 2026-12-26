/* Cribbage for two to four: the rules and the computer player, with no screen.
   Four players form teams in alternating seats. Cards are 0 to 51, as in
   solitaire-engine.js.

     const g = new Cribbage({ target: 121 });
     g.toCrib(0, [card, card]);  // and the same for player 1: turns over the starter
     g.play(card);               // for whoever's turn it is
     g.nextCount();              // once g.full says nobody can add to this count
     g.showNext();               // in the "show": counts a hand, then the other, then the crib
     g.nextHand();               // once g.phase is "done"

   `g.news` is what just scored: { who, points, why }. The game is over the
   moment someone reaches the target. */
(() => {
  "use strict";

  const suitOf = (card) => Math.floor(card / 13);
  const rankOf = (card) => (card % 13) + 1;
  const valueOf = (card) => Math.min(10, rankOf(card));
  const without = (cards, gone) => cards.filter((c) => !gone.includes(c));
  const sum = (cards) => cards.reduce((n, c) => n + valueOf(c), 0);

  /** Every point in four cards and the starter: [["Fifteens", 4], …]. */
  function count(hand, starter, isCrib = false) {
    const all = [...hand, starter], parts = [];
    const add = (what, n) => { if (n) parts.push([what, n]); };
    let fifteens = 0;
    for (let m = 1; m < 32; m++) if (sum(all.filter((_, i) => m & (1 << i))) === 15) fifteens++;
    add("Fifteens", fifteens * 2);
    const many = Array(15).fill(0);
    all.forEach((c) => { many[rankOf(c)]++; });
    add("Pairs", many.reduce((n, k) => n + k * (k - 1), 0));
    let run = 0;
    for (let r = 1, length = 0, ways = 1; r < 15; r++) {
      if (many[r]) { length++; ways *= many[r]; continue; }
      if (length > 2) run += length * ways;
      length = 0;
      ways = 1;
    }
    add("Runs", run);
    if (hand.every((c) => suitOf(c) === suitOf(hand[0]))) {
      const five = suitOf(starter) === suitOf(hand[0]);
      if (five || !isCrib) add("Flush", five ? 5 : 4);
    }
    add("Matching jack", hand.some((c) => rankOf(c) === 11 && suitOf(c) === suitOf(starter)) ? 1 : 0);
    return { parts, total: parts.reduce((n, [, p]) => n + p, 0) };
  }

  /** What the last card of a count scores as it's played: [[why, points], …]. */
  function pegs(line) {
    const parts = [], total = sum(line), last = rankOf(line.at(-1));
    if (total === 15) parts.push(["fifteen", 2]);
    if (total === 31) parts.push(["thirty-one", 2]);
    let same = 1;
    while (same < line.length && rankOf(line[line.length - 1 - same]) === last) same++;
    if (same > 1) parts.push([["a pair", "three of a kind", "four of a kind"][same - 2], same * (same - 1)]);
    for (let n = line.length; n > 2; n--) {
      const ranks = line.slice(-n).map(rankOf).sort((a, b) => a - b);
      if (ranks.every((r, i) => !i || r === ranks[i - 1] + 1)) { parts.push([`a run of ${n}`, n]); break; }
    }
    return parts;
  }
  const points = (parts) => parts.reduce((n, [, p]) => n + p, 0);

  class Cribbage {
    constructor({ target = 121, players = 2, random = Math.random } = {}) {
      if (![2, 3, 4].includes(players) || ![61, 121].includes(target)) throw new RangeError("Invalid cribbage setup");
      Object.assign(this, { target, players, random, scores: Array(players === 4 ? 2 : players).fill(0), before: Array(players === 4 ? 2 : players).fill(0), dealer: Math.floor(random() * players) });
      this.deal();
    }

    deal() {
      const deck = Array.from({ length: 52 }, (_, i) => i);
      for (let i = 51; i > 0; i--) {
        const j = Math.floor(this.random() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
      }
      this.deck = deck;
      this.hands = Array.from({ length: this.players }, () => deck.splice(this.players === 2 ? -6 : -5));
      this.extra = this.players === 3 ? [deck.pop()] : [];
      this.kept = Array(this.players).fill(null);    // the four cards each player counts at the end
      this.given = Array.from({ length: this.players }, () => []);       // what each put in the crib
      this.starter = null;
      this.line = [];              // the cards in this count, and who played each
      this.played = [];            // from the counts before it
      this.full = false;           // nobody can add to this count
      this.turn = (this.dealer + 1) % this.players;
      this.phase = "crib";         // then "play", "show" and "done"; "over" ends the game
      this.shown = [];
      this.news = null;
    }

    team(who) { return this.players === 4 ? who % 2 : who; }
    get discards() { return this.players === 2 ? 2 : 1; }
    get crib() { return [...this.extra, ...this.given.flat()]; }
    get total() { return sum(this.line.map((p) => p.card)); }
    get winner() { const i = this.scores.findIndex((s) => s >= this.target); return i < 0 ? null : i; }

    score(who, parts) {
      const n = points(parts);
      this.news = n ? { who, points: n, why: parts.map(([w]) => w) } : null;
      if (!n) return;
      const team = this.team(who);
      this.before[team] = this.scores[team]; // where the back peg stands
      this.scores[team] = Math.min(this.target, this.scores[team] + n);
      if (this.winner !== null) this.phase = "over";
    }

    toCrib(who, cards) {
      if (this.phase !== "crib" || !this.hands[who] || this.kept[who] || !Array.isArray(cards) || cards.length !== this.discards || new Set(cards).size !== this.discards || !cards.every((c) => this.hands[who].includes(c))) return false;
      this.given[who] = [...cards];
      this.hands[who] = without(this.hands[who], cards);
      this.kept[who] = [...this.hands[who]];
      if (this.kept.every(Boolean)) {
        this.starter = this.deck.pop();
        this.phase = "play";
        this.score(this.dealer, rankOf(this.starter) === 11 ? [["a jack turned over", 2]] : []);
      }
      return true;
    }

    legal(who = this.turn) {
      if (this.phase !== "play" || this.full) return [];
      return this.hands[who].filter((c) => this.total + valueOf(c) <= 31);
    }

    play(card) {
      const who = this.turn;
      if (!this.legal().includes(card)) return false;
      this.hands[who] = without(this.hands[who], [card]);
      this.line.push({ who, card });
      const parts = pegs(this.line.map((p) => p.card));
      this.full = this.hands.every((_, seat) => !this.legal(seat).length);
      if (this.full && this.total < 31) parts.push([this.hands.some((hand) => hand.length) ? "the last card before 31" : "the last card", 1]);
      this.score(who, parts);
      // Skip seats that cannot add a card to this count.
      if (this.phase === "play" && !this.full) {
        for (let n = 1; n <= this.players; n++) {
          const next = (who + n) % this.players;
          if (this.legal(next).length) { this.turn = next; break; }
        }
      }
      return true;
    }

    nextCount() {
      if (this.phase !== "play" || !this.full) return false;
      const last = this.line.at(-1).who;
      this.played.push(...this.line);
      this.line = [];
      this.full = false;
      this.news = null;
      if (this.hands.every((hand) => !hand.length)) this.phase = "show";
      else {
        for (let n = 1; n <= this.players; n++) {
          const next = (last + n) % this.players;
          if (this.hands[next].length) { this.turn = next; break; }
        }
      }
      return true;
    }

    /** Count clockwise after the dealer, then the dealer and the crib. */
    showNext() {
      if (this.phase !== "show") return null;
      const n = this.shown.length, isCrib = n === this.players;
      const who = isCrib ? this.dealer : (this.dealer + n + 1) % this.players;
      const cards = isCrib ? this.crib : this.kept[who];
      const row = { who, isCrib, cards, ...count(cards, this.starter, isCrib) };
      this.shown.push(row);
      this.score(who, row.parts);
      if (this.phase === "show" && isCrib) this.phase = "done";
      return row;
    }

    nextHand() {
      if (this.phase !== "done") return false;
      this.dealer = (this.dealer + 1) % this.players;
      this.deal();
      return true;
    }

    // ---------- What a good player would do (the computer, and hints) ----------
    // It goes by its own cards and what has been turned up, never the other hand.

    /** Choose discards by expected hand points and their value to the crib. */
    chooseCrib(who) {
      const hand = this.hands[who], mine = this.team(who) === this.team(this.dealer) ? 1 : -1;
      const starters = Array.from({ length: 52 }, (_, i) => i).filter((c) => !hand.includes(c));
      const options = this.discards === 1 ? hand.map((c) => [c]) : hand.flatMap((a, i) => hand.slice(i + 1).map((b) => [a, b]));
      let top = null;
      for (const cards of options) {
        const keep = without(hand, cards);
        const worth = starters.reduce((n, s) => n + count(keep, s).total, 0) / starters.length;
        const gap = cards.length === 2 ? Math.abs(rankOf(cards[0]) - rankOf(cards[1])) : -1;
        const crib = (gap === 0 ? 2 : gap === 1 ? 0.8 : gap === 2 ? 0.4 : 0) + (sum(cards) === 15 ? 2 : 0)
          + cards.filter((c) => valueOf(c) === 5).length * 1.2;
        const score = worth + crib * mine;
        if (!top || score > top.score) top = { cards, score };
      }
      return top.cards;
    }

    /** The card to play: what it pegs, less what the answer to it is likely to. */
    choose() {
      const who = this.turn, line = this.line.map((p) => p.card);
      const seen = [...this.kept[who], ...this.given[who], this.starter, ...line, ...this.played.map((p) => p.card)];
      const unseen = without(Array.from({ length: 52 }, (_, i) => i), seen);
      const theirs = this.hands.reduce((n, hand, seat) => n + (seat === who ? 0 : hand.length), 0);
      let top = null;
      for (const card of this.legal()) {
        const now = [...line, card], total = sum(now);
        const reply = !theirs ? 0 : unseen.reduce((n, c) => n + (total + valueOf(c) <= 31 ? points(pegs([...now, c])) : 0), 0) * (theirs / unseen.length);
        const score = points(pegs(now)) - reply + valueOf(card) * 0.03; // small cards are handy later
        if (!top || score > top.score) top = { card, score };
      }
      return top.card;
    }
  }

  const api = { Cribbage, cribbageCount: count, cribbagePegs: pegs };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else Object.assign(globalThis, api);
})();
