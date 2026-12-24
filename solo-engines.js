/* TriPeaks, Golf and Spider: the rules only, with no screen. They answer the
   same calls as Klondike in solitaire-engine.js, so solitaire.js can put any
   of them on its table:

     piles, isFaceUp(pile, i), canPick(pile, i), destinations(pile, count),
     move(from, count, to), drawCards(), undo(), restart(), hint(), won, stuck

   Cards are numbers. faceOf(card) is the face it shows, 0 to 51 as in
   Klondike (Spider plays with two decks, so faces repeat). */
(() => {
  "use strict";

  const suitOf = (face) => Math.floor(face / 13);
  const rankOf = (face) => (face % 13) + 1;
  const topOf = (pile) => pile[pile.length - 1];

  /** What the three games share: a shuffled deal, and undo. */
  class Solo {
    constructor({ size = 52, deck = null, random = Math.random, ...options } = {}) {
      Object.assign(this, options);
      this.deal = deck ? [...deck] : Array.from({ length: size }, (_, i) => i);
      if (!deck) {
        for (let i = size - 1; i > 0; i--) {
          const j = Math.floor(random() * (i + 1));
          [this.deal[i], this.deal[j]] = [this.deal[j], this.deal[i]];
        }
      }
      this.restart();
    }

    restart() {
      this.state = { piles: {}, down: [], moves: 0, score: 0, streak: 0 };
      this.history = [];
      this.layOut([...this.deal]);
    }

    get piles() { return this.state.piles; }
    get down() { return this.state.down; }
    get moves() { return this.state.moves; }
    get score() { return this.state.score; }
    get streak() { return this.state.streak; } // cards played without turning one
    get canUndo() { return this.history.length > 0; }

    faceOf(card) { return card; }
    remember() { this.history.push(structuredClone(this.state)); }
    undo() {
      if (!this.history.length) return false;
      this.state = this.history.pop();
      return true;
    }
    canMove(from, count, to) { return this.destinations(from, count).includes(to); }
    finishPlan() { return null; }
  }

  // ---------- TriPeaks and Golf: play one rank up or down ----------
  class UpDown extends Solo {
    get won() { return this.left === 0; }
    get stuck() { return !this.won && !this.piles.stock.length && !this.plays().length; }
    get left() { return this.tableau.reduce((n, name) => n + this.piles[name].length, 0); }

    /** One rank apart. `corner`: kings and aces are next to each other too. */
    fits(card) {
      const gap = Math.abs(rankOf(card) - rankOf(topOf(this.piles.waste)));
      return gap === 1 || (this.corner && gap === 12);
    }
    canPick(name, i) {
      if (name === "stock" || name === "waste") return false;
      return i === this.piles[name].length - 1 && this.isFaceUp(name, i);
    }
    plays() {
      return this.tableau.filter((name) => {
        const i = this.piles[name].length - 1;
        return i >= 0 && this.canPick(name, i) && this.fits(this.piles[name][i]);
      });
    }
    destinations(from, count) {
      return count === 1 && this.plays().includes(from) ? ["waste"] : [];
    }

    drawCards() {
      if (!this.piles.stock.length) return false;
      this.remember();
      this.piles.waste.push(this.piles.stock.pop());
      this.state.moves++;
      this.state.streak = 0;
      return true;
    }
    move(from, count, to) {
      if (!this.canMove(from, count, to)) return false;
      this.remember();
      this.piles.waste.push(this.piles[from].pop());
      this.state.moves++;
      this.state.streak++;
      this.played(from);
      return true;
    }

    /** The play that starts the longest run of cards it can find. */
    hint() {
      let looks = 3000; // enough to be a good guess without a pause
      const longest = () => {
        let best = 0;
        for (const name of this.plays()) {
          if (looks-- <= 0) break;
          this.piles.waste.push(this.piles[name].pop());
          best = Math.max(best, 1 + longest());
          this.piles[name].push(this.piles.waste.pop());
        }
        return best;
      };
      let pick = null, most = 0;
      for (const name of this.plays()) {
        this.piles.waste.push(this.piles[name].pop());
        const run = 1 + longest();
        this.piles[name].push(this.piles.waste.pop());
        if (run > most) { most = run; pick = name; }
      }
      if (pick) return { from: pick, count: 1, to: "waste" };
      return this.piles.stock.length ? { draw: true } : null;
    }
  }

  /** Three overlapping peaks, p0 to p27 from the top row down, one card each.
   *  A card turns face up once nothing lies on it. */
  class TriPeaks extends UpDown {
    constructor(options) { super({ corner: true, ...options }); }

    get tableau() { return TriPeaks.PLACES; }
    layOut(cards) {
      for (const name of this.tableau) this.piles[name] = [cards.shift()];
      this.piles.waste = [cards.shift()];
      this.piles.stock = cards.reverse();
    }
    isFaceUp(name) {
      if (name === "stock") return false;
      return name === "waste" || TriPeaks.COVERS[name.slice(1)].every((p) => !this.piles["p" + p].length);
    }
    /** Each card in a streak is worth 10 more than the last. */
    played(from) {
      this.state.score += this.streak * 10;
      this.state.peak = Number(from.slice(1)) < 3; // for the cheer
      if (this.state.peak) this.state.score += 150;
      if (this.won) this.state.score += this.piles.stock.length * 50;
    }
  }
  TriPeaks.PLACES = Array.from({ length: 28 }, (_, i) => "p" + i);
  /** The two cards that lie on each one. */
  TriPeaks.COVERS = Array.from({ length: 28 }, (_, i) => {
    if (i < 3) return [3 + 2 * i, 4 + 2 * i];
    if (i < 9) { const first = 9 + 3 * Math.floor((i - 3) / 2) + ((i - 3) % 2); return [first, first + 1]; }
    return i < 18 ? [i + 9, i + 10] : [];
  });

  /** Seven columns of five, all face up. The score is the cards left. */
  class Golf extends UpDown {
    get tableau() { return Golf.COLUMNS; }
    layOut(cards) {
      for (const name of this.tableau) this.piles[name] = cards.splice(0, 5);
      this.piles.waste = [cards.shift()];
      this.piles.stock = cards.reverse();
    }
    get score() { return this.left; }
    isFaceUp(name) { return name !== "stock"; }
    played() {}
  }
  Golf.COLUMNS = Array.from({ length: 7 }, (_, c) => "t" + c);

  // ---------- Spider ----------
  /** Ten columns from two decks of 1, 2 or 4 suits. A whole suit from king to
   *  ace leaves the table by itself, for f0 to f7. */
  class Spider extends Solo {
    constructor({ suits = 1, ...options } = {}) { super({ size: 104, suits, ...options }); }

    faceOf(card) {
      const suit = { 1: [0], 2: [0, 1], 4: [0, 1, 2, 3] }[this.suits];
      return suit[Math.floor(card / 13) % suit.length] * 13 + (card % 13);
    }
    rank(card) { return rankOf(card); } // 13 to a suit, whatever the face
    suit(card) { return suitOf(this.faceOf(card)); }

    layOut(cards) {
      Spider.COLUMNS.forEach((name, c) => {
        this.piles[name] = cards.splice(0, c < 4 ? 6 : 5);
        this.down[c] = this.piles[name].length - 1;
      });
      for (let f = 0; f < 8; f++) this.piles["f" + f] = [];
      this.piles.stock = cards.reverse();
      this.state.score = 500;
    }
    get runs() { return Array.from({ length: 8 }, (_, f) => f).filter((f) => this.piles["f" + f].length).length; }
    get won() { return this.runs === 8; }
    get stuck() {
      return !this.won && !this.piles.stock.length
        && !Spider.COLUMNS.some((name) => this.piles[name].some((_, i, pile) => this.destinations(name, pile.length - i).length));
    }

    isFaceUp(name, i) { return name[0] === "t" ? i >= this.down[name[1]] : name !== "stock"; }

    /** Cards move together when they run down in one suit. */
    canPick(name, i) {
      const pile = this.piles[name];
      if (name[0] !== "t" || i < 0 || i >= pile.length || !this.isFaceUp(name, i)) return false;
      return pile.slice(i + 1).every((card, k) => this.follows(card, pile[i + k]) && this.suit(card) === this.suit(pile[i + k]));
    }
    follows(card, onto) { return this.rank(card) === this.rank(onto) - 1; }
    /** Where the run at the end of a column starts. */
    runStart(name) {
      let i = this.piles[name].length - 1;
      while (i > 0 && this.canPick(name, i - 1)) i--;
      return i;
    }

    /** Onto the same suit first, then another suit, then an empty column. */
    destinations(from, count) {
      const start = this.piles[from].length - count;
      if (!this.canPick(from, start)) return [];
      const card = this.piles[from][start];
      const worth = (to) => {
        const onto = topOf(this.piles[to]);
        return onto === undefined ? 1 : !this.follows(card, onto) ? 0 : this.suit(card) === this.suit(onto) ? 3 : 2;
      };
      return Spider.COLUMNS.filter((to) => to !== from && worth(to)).sort((a, b) => worth(b) - worth(a));
    }

    move(from, count, to) {
      if (!this.canMove(from, count, to)) return false;
      this.remember();
      this.piles[to].push(...this.piles[from].splice(-count));
      this.state.moves++;
      this.state.score = Math.max(0, this.score - 1);
      this.turnUp(from);
      this.collect(to);
      return true;
    }
    turnUp(name) {
      const left = this.piles[name].length;
      if (left && this.down[name[1]] === left) this.down[name[1]]--;
    }
    collect(name) {
      const pile = this.piles[name];
      const start = pile.length - 13;
      if (start < 0 || this.rank(pile[start]) !== 13 || !this.canPick(name, start)) return;
      this.piles["f" + this.runs] = pile.splice(start);
      this.state.score += 100;
      this.turnUp(name);
    }

    /** Why the stock can't be dealt, if it can't. */
    get blocked() {
      if (!this.piles.stock.length) return "There are no cards left to deal.";
      const columns = Spider.COLUMNS.map((name) => this.piles[name].length);
      const enough = columns.reduce((a, b) => a + b) >= columns.length;
      return enough && columns.includes(0) ? "Put a card in every empty column first, then deal." : "";
    }
    /** One more card on every column. */
    drawCards() {
      if (this.blocked) return false;
      this.remember();
      for (const name of Spider.COLUMNS) this.piles[name].push(this.piles.stock.pop());
      this.state.moves++;
      Spider.COLUMNS.forEach((name) => this.collect(name));
      return true;
    }

    /** A move that joins cards up, turns one over or clears a column. */
    hint() {
      const moves = [];
      // Columns whose last run lies on a face-down card.
      const covering = Spider.COLUMNS.filter((name) => { const i = this.runStart(name); return i > 0 && !this.isFaceUp(name, i - 1); });
      for (const from of Spider.COLUMNS) {
        const pile = this.piles[from];
        if (!pile.length) continue;
        const start = this.runStart(from);
        const under = start > 0 && this.isFaceUp(from, start - 1) ? pile[start - 1] : null;
        const settled = under !== null && this.follows(pile[start], under); // already in order, in another suit
        for (const to of this.destinations(from, pile.length - start)) {
          const onto = topOf(this.piles[to]);
          const same = onto !== undefined && this.suit(onto) === this.suit(pile[start]);
          const frees = start === 0 || !this.isFaceUp(from, start - 1);
          if (onto === undefined ? !(frees && start > 0) : settled && !same) continue;
          // An empty column has to be filled again before the next deal, so
          // clear one only to turn a card over or finish a suit. Otherwise
          // hints go in circles.
          const finishes = same && this.rank(topOf(pile)) === 1 && this.rank(this.piles[to][this.runStart(to)]) === 13;
          if (start === 0 && this.piles.stock.length && !finishes && !covering.some((name) => same || name !== to)) continue;
          moves.push({ from, count: pile.length - start, to, worth: (onto === undefined ? 0 : same ? 4 : 1) + (frees ? 2 : 0) });
        }
      }
      const best = moves.sort((a, b) => b.worth - a.worth)[0];
      if (best) return { from: best.from, count: best.count, to: best.to };
      if (!this.piles.stock.length) return null;
      if (!this.blocked) return { draw: true };
      // Fill the empty column, so the stock can be dealt.
      const to = Spider.COLUMNS.find((name) => !this.piles[name].length);
      const from = Spider.COLUMNS.find((name) => this.runStart(name) > 0)
        || Spider.COLUMNS.find((name) => this.piles[name].length > 1);
      const start = this.runStart(from);
      return { from, count: start ? this.piles[from].length - start : 1, to };
    }
  }
  Spider.COLUMNS = Array.from({ length: 10 }, (_, c) => "t" + c);

  const api = { TriPeaks, Golf, Spider };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else Object.assign(globalThis, api);
})();
