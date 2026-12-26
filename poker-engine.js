/* Poker (no-limit Texas Hold'em) for two to eight: the rules and the computer
   players, with no screen. Chips are only for keeping score. Cards are 0 to 51,
   as in solitaire-engine.js.

     const g = new Poker({ players: 8, every: 5 });  // the blinds go up every 5 hands
     g.fold(); g.call(); g.raise(60);  // for whoever's turn it is: 60 is the whole bet
     g.nextStreet();                   // once g.phase is "street": turns cards over
     g.nextHand();                     // once g.phase is "done"

   g.phase is "bet", "street", "done" (g.result says who won what), or "over"
   when one player has every chip. House rules: everyone starts with 1,000, the
   smallest chip is 10, and players with no chips left are out. */
(() => {
  "use strict";

  const START = 1000, CHIP = 10;
  const BLINDS = [20, 40, 60, 100, 200, 300, 400, 600, 1000, 2000, 4000]; // the big one; the small one is half
  const suitOf = (card) => Math.floor(card / 13);
  const rankOf = (card) => ((card % 13) + 12) % 13 + 2; // the ace is high: 14
  const chips = (n) => Math.round(n / CHIP) * CHIP;

  // ---------- What a hand is worth ----------
  const KINDS = ["High card", "Pair", "Two pair", "Three of a kind", "Straight", "Flush", "Full house", "Four of a kind", "Straight flush"];
  const KIND = 16 ** 5;
  const counts = new Uint8Array(15), masks = new Uint16Array(4);

  /** The top of the best straight in a set of ranks (one bit each), or 0. */
  function straight(mask) {
    if (mask & (1 << 14)) mask |= 2; // an ace can be low
    for (let top = 14; top > 4; top--) if (((mask >> (top - 4)) & 31) === 31) return top;
    return 0;
  }
  /** A number for the best five of five to seven cards: the higher one wins,
   *  and equal ones share the pot. */
  function score(cards) {
    counts.fill(0);
    masks.fill(0);
    for (const c of cards) {
      const r = rankOf(c);
      counts[r]++;
      masks[suitOf(c)] |= 1 << r;
    }
    const all = masks[0] | masks[1] | masks[2] | masks[3];
    // The kind of hand, then the ranks that decide between two of the same.
    const worth = (kind, first, n, skip = []) => {
      let s = kind, left = 5;
      for (const r of first) { s = s * 16 + r; left--; }
      for (let r = 14; r > 1 && n; r--) if (counts[r] && !skip.includes(r)) { s = s * 16 + r; n--; left--; }
      return s * 16 ** left;
    };
    let flush = 0;
    for (const m of masks) {
      let bits = 0;
      for (let x = m; x; x &= x - 1) bits++;
      if (bits > 4) flush = m;
    }
    if (flush) {
      const top = straight(flush);
      if (top) return worth(8, [top], 0);
    }
    let four = 0, three = 0, pair = 0, second = 0;
    for (let r = 14; r > 1; r--) {
      if (counts[r] === 4) four ||= r;
      else if (counts[r] === 3 && !three) three = r;
      else if (counts[r] > 1) { if (!pair) pair = r; else second ||= r; }
    }
    if (four) return worth(7, [four], 1, [four]);
    if (three && pair) return worth(6, [three, pair], 0);
    if (flush) {
      const ranks = [];
      for (let r = 14; ranks.length < 5; r--) if (flush & (1 << r)) ranks.push(r);
      return worth(5, ranks, 0);
    }
    const top = straight(all);
    if (top) return worth(4, [top], 0);
    if (three) return worth(3, [three], 2, [three]);
    if (second) return worth(2, [pair, second], 1, [pair, second]);
    if (pair) return worth(1, [pair], 3, [pair]);
    return worth(0, [], 5);
  }

  const NAMES = [, , "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "jack", "queen", "king", "ace"];
  const many = (r) => NAMES[r] + (r === 6 ? "es" : "s");
  /** A hand in words, such as "Two pair, kings and fours". Two cards will do. */
  function describe(cards) {
    if (cards.length < 5) {
      const [a, b] = cards.map(rankOf).sort((x, y) => y - x);
      return a === b ? `Pair of ${many(a)}` : `${NAMES[a][0].toUpperCase()}${NAMES[a].slice(1)} high`;
    }
    const s = score(cards), kind = Math.floor(s / KIND);
    const [a, b] = [4, 3].map((n) => Math.floor(s / 16 ** n) % 16);
    if (kind === 8 && a === 14) return "Royal flush";
    return [
      `${NAMES[a][0].toUpperCase()}${NAMES[a].slice(1)} high`, `Pair of ${many(a)}`, `Two pair, ${many(a)} and ${many(b)}`, `Three ${many(a)}`,
      `Straight to the ${NAMES[a]}`, `Flush, ${NAMES[a]} high`, `Full house, ${many(a)} over ${many(b)}`, `Four ${many(a)}`, `Straight flush to the ${NAMES[a]}`,
    ][kind];
  }
  /** The five of these cards that make the hand. */
  function bestFive(cards) {
    const target = score(cards);
    const pick = (from, five) => {
      if (five.length === 5) return score(five) === target ? five : null;
      for (let i = from; i < cards.length; i++) {
        const found = pick(i + 1, [...five, cards[i]]);
        if (found) return found;
      }
      return null;
    };
    return pick(0, []);
  }

  // ---------- The game ----------
  // How each seat plays: how many hands they like, and how often they bet and bluff.
  const STYLES = [[0.5, 0.5], [0.55, 0.55], [0.75, 0.3], [0.3, 0.75], [0.5, 0.45], [0.2, 0.5], [0.8, 0.7], [0.4, 0.35]];

  class Poker {
    constructor({ players = 4, every = 5, random = Math.random } = {}) {
      if (!Number.isInteger(players) || players < 2 || players > 8) throw new RangeError("Poker needs two to eight players");
      Object.assign(this, { players, every, random, round: 0 });
      this.seats = Array.from({ length: players }, (_, i) => i);
      this.chips = this.seats.map(() => START);
      this.place = this.seats.map(() => null); // where each finished, once they're out
      this.button = Math.floor(random() * players);
      this.deal();
    }

    get big() { return BLINDS[Math.min(BLINDS.length - 1, Math.floor(this.round / this.every))]; }
    get small() { return this.big / 2; }
    get pot() { return this.put.reduce((a, b) => a + b, 0); }
    /** Still in this hand. */
    get live() { return this.seats.filter((p) => this.hands[p].length && !this.folded[p]); }
    /** The next seat round the table that passes the test. */
    after(who, test) {
      for (let i = 1; i <= this.players; i++) {
        const p = (who + i) % this.players;
        if (test(p)) return p;
      }
      return null;
    }

    deal(deck) {
      if (!deck) {
        deck = Array.from({ length: 52 }, (_, i) => i);
        for (let i = 51; i > 0; i--) {
          const j = Math.floor(this.random() * (i + 1));
          [deck[i], deck[j]] = [deck[j], deck[i]];
        }
      }
      this.deck = [...deck];
      const zero = () => this.seats.map(() => 0);
      const inGame = this.seats.filter((p) => this.chips[p] > 0);
      Object.assign(this, {
        hands: this.seats.map(() => []), board: [], folded: this.seats.map(() => false),
        put: zero(),               // each player's chips in the pot
        bets: zero(),              // and the part of it from this round of betting
        acted: this.seats.map(() => false),
        did: this.seats.map(() => null), // the last thing each did: { what, to }
        news: null, raises: 0, result: null, open: false, phase: "bet",
      });
      this.before = [...this.chips];
      for (let i = 0; i < 2; i++) for (const p of inGame) this.hands[p].push(this.deck.pop());
      const playing = (p) => this.hands[p].length > 0;
      // With two left, the dealer has the small blind and goes first.
      const first = inGame.length === 2 ? this.button : this.after(this.button, playing);
      const second = this.after(first, playing);
      this.blinds = [first, second];
      this.pay(first, this.small);
      this.pay(second, this.big);
      this.did[first] = { what: "blind", to: this.bets[first] };
      this.did[second] = { what: "blind", to: this.bets[second] };
      this.high = this.step = this.big; // the bet to match, and the least it can go up by
      this.turn = second;
      this.move();
    }

    pay(who, n) {
      n = Math.min(n, this.chips[who]);
      this.chips[who] -= n;
      this.put[who] += n;
      this.bets[who] += n;
    }

    // ---------- What the player whose turn it is can do ----------
    /** What it costs to stay in. Nobody has to match more than the others can. */
    owed(who = this.turn) {
      const others = this.live.filter((p) => p !== who);
      const high = others.some((p) => this.chips[p]) ? this.high : Math.max(...others.map((p) => this.bets[p]));
      return Math.min(this.chips[who], Math.max(0, high - this.bets[who]));
    }
    /** The most they can bet, which is everything. */
    get most() { return this.bets[this.turn] + this.chips[this.turn]; }
    /** The least a raise can be: someone short of it can still bet everything. */
    get least() { return Math.min(this.most, this.high + this.step); }
    get canRaise() {
      const who = this.turn;
      if (this.phase !== "bet" || this.most <= this.high) return false;
      if (!this.live.some((p) => p !== who && this.chips[p])) return false; // nobody could answer it
      // A player who has had a turn needs a full raise from the others first.
      return !this.acted[who] || this.high - this.bets[who] >= this.step;
    }

    fold() {
      if (this.phase !== "bet") return false;
      this.folded[this.turn] = true;
      return this.done("fold");
    }
    /** Matches the bet, or checks if there's nothing to match. */
    call() {
      if (this.phase !== "bet") return false;
      const n = this.owed();
      this.pay(this.turn, n);
      return this.done(!n ? "check" : this.chips[this.turn] ? "call" : "all in");
    }
    /** Bets, or raises, to this much in all for the round. */
    raise(to) {
      if (!this.canRaise || !Number.isInteger(to / CHIP) || to < this.least || to > this.most) return false;
      const up = to - this.high, what = this.high ? "raise" : "bet";
      this.pay(this.turn, to - this.bets[this.turn]);
      this.step = Math.max(this.step, up);
      this.high = to;
      this.raises++;
      return this.done(this.chips[this.turn] ? what : "all in");
    }
    done(what) {
      const who = this.turn;
      this.acted[who] = true;
      this.did[who] = { what, to: this.bets[who] };
      this.news = { who, ...this.did[who] };
      this.move();
      return true;
    }

    /** On to the next player with something to decide, or the end of the round. */
    move() {
      const { live } = this;
      if (live.length === 1) { this.settle(); return; }
      const able = live.filter((p) => this.chips[p]);
      const next = this.after(this.turn, (p) => able.includes(p) && (this.owed(p) > 0 || (!this.acted[p] && able.length > 1)));
      if (next !== null) { this.turn = next; return; }
      this.phase = "street";
      if (able.length < 2) this.open = true; // no more betting: everyone's cards go face up
    }

    /** The next cards in the middle: three, then one, then one. After that,
     *  the hands are compared. */
    nextStreet() {
      if (this.phase !== "street") return false;
      if (this.board.length === 5) { this.settle(); return true; }
      for (let i = this.board.length ? 1 : 3; i > 0; i--) this.board.push(this.deck.pop());
      this.bets.fill(0);
      this.acted.fill(false);
      this.did = this.did.map((d, p) => (this.folded[p] || d?.what === "all in" ? d : null));
      this.high = this.raises = 0;
      this.step = this.big;
      this.news = null;
      if (this.open) return true;
      this.phase = "bet";
      this.turn = this.button;
      this.move();
      return true;
    }

    /** Pays out the pot. Someone who ran out of chips can only win as much
     *  from each player as they put in, so there may be more than one pot. */
    settle() {
      const { live } = this, shown = live.length > 1;
      const won = this.seats.map(() => 0), pots = [];
      // What nobody matched comes back.
      const [a, b] = [...this.put].sort((x, y) => y - x);
      const top = this.put.indexOf(a);
      this.chips[top] += a - b;
      this.put[top] = b;
      const scores = this.seats.map((p) => (shown && live.includes(p) ? score([...this.hands[p], ...this.board]) : 0));
      let from = 0;
      const levels = [...new Set(live.map((p) => this.put[p]))].sort((x, y) => x - y);
      levels.forEach((level, i) => {
        const to = i === levels.length - 1 ? Infinity : level;
        const amount = this.put.reduce((n, x) => n + Math.min(x, to) - Math.min(x, from), 0);
        const rivals = live.filter((p) => this.put[p] >= level);
        from = level;
        if (!amount) return;
        const best = Math.max(...rivals.map((p) => scores[p]));
        // The odd chip goes to the first winner after the dealer.
        const winners = rivals.filter((p) => scores[p] === best)
          .sort((x, y) => ((x - this.button + this.players - 1) % this.players) - ((y - this.button + this.players - 1) % this.players));
        const each = Math.floor(amount / winners.length / CHIP) * CHIP;
        let odd = (amount - each * winners.length) / CHIP;
        winners.forEach((p) => { won[p] += each + (odd-- > 0 ? CHIP : 0); });
        pots.push({ amount, winners });
      });
      won.forEach((n, p) => { this.chips[p] += n; });
      this.result = { won, pots, shown, winners: pots.at(-1).winners };
      if (shown) this.result.winners = [...new Set(pots.flatMap((pot) => pot.winners))];
      // Out of chips means out. Two at once: the one who had more finishes higher.
      const left = this.seats.filter((p) => this.chips[p]).length;
      this.result.out = this.seats.filter((p) => this.before[p] && !this.chips[p]).sort((x, y) => this.before[y] - this.before[x]);
      this.result.out.forEach((p, i) => { this.place[p] = left + i + 1; });
      this.phase = left === 1 ? "over" : "done";
      if (left === 1) this.place[this.winner] = 1;
    }
    get winner() { return this.phase === "over" ? this.chips.findIndex((n) => n > 0) : null; }

    nextHand() {
      if (this.phase !== "done") return false;
      this.round++;
      this.button = this.after(this.button, (p) => this.chips[p] > 0);
      this.deal();
      return true;
    }

    // ---------- What a good player would do (the computer, and hints) ----------
    // It goes by the player's own cards, the ones in the middle and the betting.
    /** How often this hand would win if the others' cards could be anything:
     *  0 to 1, from dealing the rest many times over. */
    odds(who = this.turn, rivals = this.live.length - 1, times = 260) {
      const mine = this.hands[who], known = new Set([...mine, ...this.board]);
      const rest = Array.from({ length: 52 }, (_, i) => i).filter((c) => !known.has(c));
      const more = 5 - this.board.length, need = more + rivals * 2;
      let wins = 0;
      for (let n = 0; n < times; n++) {
        for (let i = 0; i < need; i++) {
          const j = i + Math.floor(this.random() * (rest.length - i));
          [rest[i], rest[j]] = [rest[j], rest[i]];
        }
        const board = [...this.board, ...rest.slice(0, more)], me = score([...mine, ...board]);
        let same = 1;
        for (let r = 0; r < rivals && same; r++) {
          const them = score([...rest.slice(more + r * 2, more + r * 2 + 2), ...board]);
          if (them > me) same = 0;
          else if (them === me) same++;
        }
        if (same) wins += 1 / same;
      }
      return wins / times;
    }

    /** { what: "fold", "call" or "raise", to }. "call" is a check when there's
     *  nothing to match. A hint asks with `plain`: no moods, and no bluffs. */
    choose({ plain = false } = {}) {
      const who = this.turn, owed = this.owed(), { pot, big } = this;
      const [loose, bold] = plain ? [0.5, 0.5] : STYLES[who];
      const mood = () => (plain ? 0.5 : this.random());
      const rivals = this.live.length - 1, risk = owed / (this.chips[who] + this.bets[who]);
      const call = { what: "call" }, pass = owed ? { what: "fold" } : call;
      const up = (to) => {
        if (!this.canRaise) return call;
        to = Math.max(this.least, chips(to));
        return { what: "raise", to: to > this.most * 0.6 ? this.most : to }; // most of the way in is all the way in
      };
      if (!this.board.length) {
        const s = this.odds(who, 1);
        const reraised = Math.max(0, this.raises - 1);
        const good = 0.47 + 0.02 * (rivals - 1) - (loose - 0.5) * 0.12 + reraised * 0.05
          + (this.raises ? 0.03 : 0) + risk * 0.16 - (who === this.blinds[0] || who === this.blinds[1] ? 0.03 : 0);
        const great = good + 0.1 - bold * 0.04;
        if (s > great && this.raises < 3 && mood() < 0.35 + bold * 0.6) return up(this.raises ? this.high * 3 : big * (2.5 + mood()) + (pot - big * 1.5) * 0.5);
        if (s > good) return call;
        // A short stack can't wait for ever: take a stand with anything decent.
        if (this.chips[who] < big * 5 && s > 0.54 && risk < 1) return up(this.most);
        return pass;
      }
      const s = this.odds(who), fair = 1 / (rivals + 1);
      const last = this.board.length === 5;
      if (!owed) {
        const strong = fair + (1 - fair) * 0.3;
        const bluff = !plain && rivals < 3 && this.random() < bold * 0.16;
        if (bluff || (s > strong && mood() < 0.45 + bold * 0.5)) return up(pot * (0.4 + mood() * 0.4));
        return call;
      }
      // Someone who bets usually has something, so a bet makes the hand worth less.
      const worry = Math.min(0.3, 0.08 + (owed / pot) * 0.16 + (this.raises - 1) * 0.06);
      const real = s * (1 - worry), price = owed / (pot + owed);
      if (real > 0.66 + (last ? 0.06 : 0) && this.raises < 4 && mood() < 0.35 + bold * 0.6) return up(this.high + (pot + owed) * (0.5 + mood() * 0.4));
      return real > price + 0.03 - (loose - 0.5) * 0.12 + risk * 0.06 ? call : pass;
    }
    /** Does what choose() says. */
    act({ what, to }) { return what === "raise" ? this.raise(to) : this[what](); }
  }
  Object.assign(Poker, { START, BLINDS, KINDS, score, describe, bestFive, rankOf, suitOf });

  if (typeof module !== "undefined" && module.exports) module.exports = { Poker };
  else globalThis.Poker = Poker;
})();
