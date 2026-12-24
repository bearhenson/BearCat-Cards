/* Blackjack against the dealer: the rules, with no screen. Chips are only for
   keeping score.

     const g = new Blackjack();
     g.bet(20);                              // deals the cards
     g.hit(); g.stand(); g.double(); g.split();
     while (g.dealerStep()) { }              // the dealer's cards, one by one

   House rules: one deck, shuffled for every hand. The dealer stands on every
   17. A blackjack pays 3 to 2. Double on any two cards, split a pair once, and
   split aces get one card each. No insurance. */
(() => {
  "use strict";

  const START = 500, GOAL = 1000, BETS = [10, 20, 50, 100];
  const rankOf = (card) => (card % 13) + 1;

  /** The best total, and whether an ace is counting as 11 in it. */
  function total(cards) {
    const n = cards.reduce((t, c) => t + Math.min(10, rankOf(c)), 0);
    const soft = n <= 11 && cards.some((c) => rankOf(c) === 1);
    return { n: soft ? n + 10 : n, soft };
  }

  class Blackjack {
    constructor({ random = Math.random } = {}) {
      Object.assign(this, { random, chips: START, hands: [], dealer: [], at: 0, phase: "bet", net: 0 });
      // phase: "bet", "play" (your hands), "dealer", and back to "bet"
    }

    get canBet() { return this.phase === "bet" && this.chips >= BETS[0]; }
    get hand() { return this.phase === "play" ? this.hands[this.at] : null; }
    get staked() { return this.hands.reduce((n, h) => n + h.bet, 0); }

    bet(amount, deck) {
      if (this.phase !== "bet" || !BETS.includes(amount) || amount > this.chips) return false;
      if (!deck) {
        deck = Array.from({ length: 52 }, (_, i) => i);
        for (let i = 51; i > 0; i--) {
          const j = Math.floor(this.random() * (i + 1));
          [deck[i], deck[j]] = [deck[j], deck[i]];
        }
      }
      this.deck = [...deck];
      this.chips -= amount;
      this.at = 0;
      this.net = 0;
      const mine = [this.deck.pop()];
      this.dealer = [this.deck.pop()];
      mine.push(this.deck.pop());
      this.dealer.push(this.deck.pop()); // the second one stays face down
      this.hands = [{ cards: mine, bet: amount, done: false }];
      this.phase = "play";
      if (total(mine).n === 21 || total(this.dealer).n === 21) this.phase = "dealer";
      return true;
    }

    /** Nobody's cards are face down any more. */
    get shown() { return this.phase === "dealer" || (this.phase === "bet" && this.dealer.length > 0); }

    get canHit() { return !!this.hand; }
    get canDouble() { return !!this.hand && this.hand.cards.length === 2 && this.chips >= this.hand.bet; }
    get canSplit() {
      return !!this.hand && this.hands.length === 1 && this.hand.cards.length === 2
        && rankOf(this.hand.cards[0]) === rankOf(this.hand.cards[1]) && this.chips >= this.hand.bet;
    }

    hit() {
      if (!this.canHit) return false;
      const h = this.hand;
      h.cards.push(this.deck.pop());
      if (total(h.cards).n >= 21) this.next();
      return true;
    }
    stand() {
      if (!this.hand) return false;
      this.next();
      return true;
    }
    double() {
      if (!this.canDouble) return false;
      const h = this.hand;
      this.chips -= h.bet;
      h.bet *= 2;
      h.cards.push(this.deck.pop());
      this.next();
      return true;
    }
    split() {
      if (!this.canSplit) return false;
      const [a, b] = this.hand.cards, { bet } = this.hand, aces = rankOf(a) === 1;
      this.chips -= bet;
      this.hands = [a, b].map((c) => ({ cards: [c, this.deck.pop()], bet, done: false, split: true }));
      if (aces) this.hands.forEach((h) => { h.done = true; });
      this.at = -1;
      this.next();
      return true;
    }
    /** On to the next hand that can still be played, or to the dealer. */
    next() {
      if (this.at >= 0) this.hands[this.at].done = true;
      do this.at++;
      while (this.at < this.hands.length && (this.hands[this.at].done || total(this.hands[this.at].cards).n === 21));
      if (this.at >= this.hands.length) this.phase = "dealer";
    }

    /** One card for the dealer. False when the dealer has finished, and by
     *  then the bets are paid. */
    dealerStep() {
      if (this.phase !== "dealer") return false;
      const waiting = this.hands.some((h) => total(h.cards).n <= 21) && !this.hands.some((h) => this.natural(h));
      if (waiting && total(this.dealer).n < 17) { this.dealer.push(this.deck.pop()); return true; }
      this.settle();
      return false;
    }

    natural(hand) { return !hand.split && hand.cards.length === 2 && total(hand.cards).n === 21; }

    settle() {
      const d = total(this.dealer).n, dealt = this.dealer.length === 2 && d === 21;
      for (const h of this.hands) {
        const n = total(h.cards).n;
        const back = this.natural(h) ? (dealt ? 1 : 2.5)
          : n > 21 || dealt ? 0
          : d > 21 || n > d ? 2 : n === d ? 1 : 0;
        h.result = n > 21 ? "bust" : back === 2.5 ? "blackjack" : back === 2 ? "win" : back === 1 ? "push" : "lose";
        this.chips += h.bet * back;
        this.net += h.bet * (back - 1);
      }
      this.phase = "bet";
    }

    /** What the odds favour, against the dealer's face-up card. */
    advice() {
      const { cards } = this.hand, { n, soft } = total(cards);
      const d = Math.min(10, rankOf(this.dealer[0])) === 1 ? 11 : Math.min(10, rankOf(this.dealer[0]));
      const within = (a, b) => d >= a && d <= b;
      if (this.canSplit) {
        const r = Math.min(10, rankOf(cards[0]));
        const yes = { 1: true, 2: within(2, 7), 3: within(2, 7), 4: within(5, 6), 5: false, 6: within(2, 6), 7: within(2, 7), 8: true, 9: within(2, 9) && d !== 7, 10: false }[r];
        if (yes) return "split";
      }
      if (this.canDouble) {
        if (!soft && ((n === 11 && d < 11) || (n === 10 && d < 10) || (n === 9 && within(3, 6)))) return "double";
        if (soft && ((n >= 17 && n <= 18 && within(3, 6)) || (n >= 15 && n <= 16 && within(4, 6)) || (n >= 13 && n <= 14 && within(5, 6)))) return "double";
      }
      if (soft) return n >= 19 || (n === 18 && d < 9) ? "stand" : "hit";
      return n >= 17 || (n >= 13 && d < 7) || (n === 12 && within(4, 6)) ? "stand" : "hit";
    }
  }
  Object.assign(Blackjack, { START, GOAL, BETS, total });

  if (typeof module !== "undefined" && module.exports) module.exports = { Blackjack };
  else globalThis.Blackjack = Blackjack;
})();
