/* The games against the computer, on the shared table (table.js): Gin Rummy
   with Cleo the cat, Blackjack with Bruno the bear dealing, Cribbage with Binx
   the bearcat, and Hearts with all three. The rules and the computer's choices
   are in gin-engine.js, blackjack-engine.js, cribbage-engine.js and
   hearts-engine.js.

     Versus.open({ game: "gin", onClose() {} });

   Each game says where its things go on any screen (layOut), where every card
   is right now (places), and what there is to do (todo). */
(() => {
  "use strict";

  const { nameOf } = Klondike;
  const { make, icon, button } = UI;
  const { calm, wait } = Table;
  const { wide, SHAPE, WIDEST } = Games;
  const SUITS = ["spades", "hearts", "clubs", "diamonds"];
  const BIG = 78; // px: from here a card shows its small corner marks (cards.css)
  const upper = (s) => s[0].toUpperCase() + s.slice(1);
  const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
  const short = (card) => `${["A", 2, 3, 4, 5, 6, 7, 8, 9, 10, "J", "Q", "K"][card % 13]}${"♠♥♣♦"[Math.floor(card / 13)]}`;

  const CLEO = { name: "Cleo", card: 24 }, BRUNO = { name: "Bruno", card: 12 }, BINX = { name: "Binx", card: 36 };

  // ---------- Fitting a hand to the screen ----------
  /** How wide the cards of a hand of n can be, so that every rank and suit
   *  shows: in one row, or two on an upright phone. `tallest` gives the widest
   *  card the height allows, for one row or two. */
  function fitHand(W, n, side, tallest) {
    const row = (k, step) => W / (1 + (k - 1) * step);
    const big = Math.min(row(n, 0.56), tallest(1), WIDEST);
    if (big >= BIG) return { w: big, rows: 1 };
    const small = Math.min(row(n, 0.78), tallest(1), BIG - 1);
    if (side || small >= 56) return { w: small, rows: 1 };
    return { w: Math.min(row(Math.ceil(n / 2), 0.78), tallest(2), BIG - 1), rows: 2 };
  }
  const TWO_ROWS = 1.8; // card heights

  /** A row of n cards in the middle of x0 to x1. */
  function rowSpots(n, w, x0, x1, step) {
    const apart = n > 1 ? Math.min(step, (x1 - x0 - w) / (n - 1)) : 0;
    const left = x0 + (x1 - x0 - w - apart * (n - 1)) / 2;
    return Array.from({ length: n }, (_, i) => left + i * apart);
  }

  // ---------- What the three tables share ----------
  class Versus extends Table {
    buildTable() {
      this.stats = this.def.stats.map(([label, value]) => ({ label, value, el: make("b") }));
      this.hintBtn = button("sol-btn", [icon("hint"), "Hint"], () => this.hint());
      this.prompt = make("p", "vs-prompt", make("span"));
      this.prompt.setAttribute("role", "status");
      this.actions = make("div", "vs-actions");
      this.actions.setAttribute("role", "group");
      this.actions.setAttribute("aria-label", "What you can do");
      this.plates = this.seats().map((who) => who && this.plate(who));
      this.felt.classList.add("vs-felt");
      this.felt.append(...this.plates.filter(Boolean).map((p) => p.el), this.prompt, this.actions);
      this.felt.addEventListener("click", (e) => {
        const el = e.target.closest(".sol-card");
        if (el) this.tap(Number(el.dataset.card));
      });
      this.assemble(button("sol-btn", [icon("help"), "Rules"], () => Games.howTo(this.id)), [this.creditBtn], this.hintBtn);
    }

    /** A computer player's face, name, and a line about how they're doing. */
    plate({ name, card }) {
      const note = make("span", "vs-note");
      return { el: make("div", "vs-plate", Cards.portrait(card), make("b", "", name), note), note };
    }
    name(who) { return who ? this.seats()[who].name : "You"; }

    newGame() {
      this.run++;
      this.game = this.def.create(Games.optionOf(this.id));
      this.dressCards();
      this.cards.forEach((el) => { el.classList.remove("held"); el.style.visibility = ""; }); // back from the last win
      this.begin();
    }
    /** Clears away the card in front, and shows the table. */
    fresh() {
      this.cover(false);
      this.quiet();
      this.relayout();
      this.hintBtn.focus({ preventScroll: true });
    }
    menu() { return [["New game", () => this.newGame()]]; }

    /** Waits a moment, and for as long as the game is paused. False if the
     *  game it was waiting for is gone. */
    async beat(ms) {
      const { run } = this;
      for (let left = ms + Math.max(0, (this.ready || 0) - performance.now()); left > 0;) { // once the cards are dealt
        await wait(Math.min(left, 100));
        if (run !== this.run) return false;
        if (this.sheet.hidden && !document.querySelector("dialog[open]") && document.visibilityState === "visible") left -= 100;
      }
      return run === this.run;
    }

    // ---------- Messages: they take the place of the prompt for a moment ----------
    say(text, time = 2400) {
      this.saying = text;
      clearTimeout(this.sayTimer);
      this.sayTimer = setTimeout(() => this.clearHint(), time);
      this.showPrompt();
    }
    quiet() { this.saying = ""; clearTimeout(this.sayTimer); }
    clearHint() {
      this.quiet();
      super.clearHint();
      this.showPrompt();
    }
    showPrompt() {
      const text = this.saying || (this.game ? this.todo() : "");
      if (this.prompt.textContent !== text) this.prompt.firstChild.textContent = text;
      this.prompt.classList.toggle("loud", !!this.saying);
    }

    // ---------- Drawing ----------
    positionBox(el, x, y, w, h) {
      Object.assign(el.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` });
    }
    relayout() {
      if (!this.game) return;
      const W = this.felt.clientWidth, H = this.felt.clientHeight, side = wide(W, H);
      this.felt.classList.add("still"); // no gliding while the screen changes
      const roomy = W >= 700 && H >= 560;
      this.felt.classList.toggle("roomy", roomy);
      this.felt.classList.toggle("side", side);
      this.layout = this.layOut(W, H, side, roomy ? { w: 132, h: 136 } : { w: 92, h: 92 });
      this.sizeCards(this.layout.w);
      this.render();
      void this.felt.offsetWidth;
      this.felt.classList.remove("still");
    }

    render() {
      if (!this.game || !this.layout) return;
      const active = document.activeElement;
      const focused = this.felt.contains(active);
      const places = this.places();
      let sound = "";
      clearTimeout(this.settle);
      this.cards.forEach((el, card) => {
        const p = places.get(card) || { ...this.layout.away, off: true };
        const to = `translate(${p.x}px, ${p.y}px) scale(${p.s || 1})`;
        if (!p.off && el.classList.contains("off")) sound = "deal";
        else if (el.classList.contains("up") !== !!p.up && !p.off) sound ||= "flip";
        else if (el.at !== to) sound ||= "move";
        el.at = to;
        this.put(el, to, p.z || 0, !p.off);
        for (const [cls, on] of Object.entries({ up: p.up, off: p.off, deep: p.deep, dim: p.dim, meld: p.meld, fresh: p.fresh })) el.classList.toggle(cls, !!on);
        el.tabIndex = p.tap ? 0 : -1;
        el.classList.toggle("tap", !!p.tap);
        el.setAttribute("role", p.tap ? "button" : "img");
        if (p.picked === undefined) el.removeAttribute("aria-pressed"); else el.setAttribute("aria-pressed", String(p.picked));
        el.setAttribute("aria-hidden", String(!p.tap && (!p.up || !!p.off)));
        el.setAttribute("aria-label", p.label || (p.up ? Look.label(card) : "Face-down card"));
      });
      this.hear(sound);
      this.settle = setTimeout(() => this.cards.forEach((el) => { el.style.zIndex = el.dataset.z; }), 320);
      this.stats.forEach(({ value, el }) => { el.textContent = value(this.game, this); });
      this.showButtons();
      this.showPrompt();
      this.hintBtn.disabled = !this.canHint;
      this.orderCards([...places].filter(([, spot]) => spot.tap).map(([card]) => this.cards[card]));
      // Whatever had the focus may be gone: carry on from the nearest thing to do.
      if (focused && (!active.isConnected || active.tabIndex < 0)) {
        (this.actions.querySelector("button") || this.felt.querySelector(".sol-card.tap") || this.hintBtn).focus({ preventScroll: true });
      }
    }

    showButtons() {
      const list = this.buttons();
      const key = JSON.stringify(list.map(([cls, label]) => [cls, label]));
      if (key === this.shownButtons) return;
      this.shownButtons = key;
      this.actions.replaceChildren(...list.map(([cls, label, act, name]) => {
        const b = button(`vs-btn ${cls}`, label, act);
        if (name) b.setAttribute("aria-label", name);
        return b;
      }));
    }
    light(cards) { cards.forEach((c) => this.cards[c].classList.add("lit")); }
    shake(card) {
      if (!calm()) this.cards[card].animate([0, -5, 5, -3, 0].map((x) => ({ translate: `${x}px 0` })), { duration: 260 });
    }

    /** Where the cards of your hand lie, in one row or two. */
    handSpots(n, picked = () => false) {
      const { w, h, W, rows, handY } = this.layout;
      const counts = rows === 2 && n > 7 ? [Math.ceil(n / 2), Math.floor(n / 2)] : [n];
      const spots = [];
      counts.forEach((k, r) => {
        const y = handY + (rows - counts.length + r) * h * (TWO_ROWS - 1);
        for (const x of rowSpots(k, w, 0, W, w * (w < BIG ? 1.04 : 0.72))) spots.push({ x, y: y - (picked(spots.length) ? 12 : 0), z: 100 + spots.length });
      });
      return spots;
    }

    /** The end of a whole game: a party if you won. */
    async finale(won, title, content, again = "Play again") {
      if (won) content = [...this.party(), ...content];
      if (won && !calm()) {
        const { W, w } = this.layout;
        this.cards.forEach((el) => el.classList.remove("off", "dim", "meld", "fresh"));
        this.bounceAway(this.run, this.cards.map((_, i) => [i, { x: (W - w) * (0.2 + 0.2 * (i % 4)), y: 0 }]));
        if (!(await this.beat(2600))) return;
      }
      this.showSheet(title, content, [
        ["", again, () => this.newGame()],
        ["quiet", "Choose another game", () => this.close()],
      ]);
    }
  }

  // ---------- Gin Rummy ----------
  class GinTable extends Versus {
    seats() { return [null, CLEO]; }

    layOut(W, H, side, plate) {
      const top = plate.h - 12, say = side ? 0 : 42, acts = side ? 0 : 50, lift = 14;
      const { w, rows } = fitHand(W, 11, side, (r) => (H - top - say - acts - lift - 20) / ((r === 2 ? TWO_ROWS : 1) + 1) / SHAPE);
      const h = w * SHAPE, handY = H - h * (rows === 2 ? TWO_ROWS : 1);
      const room = handY - lift - top - h - say - acts; // to share out above and below
      const y = top + room * 0.45, gap = Math.max(8, w * 0.14);
      this.positionBox(this.plates[1].el, 0, 0, plate.w, top);
      if (side) {
        this.positionBox(this.prompt, 0, y, W / 2 - w - gap * 2, h);
        this.positionBox(this.actions, W / 2 + w + gap * 2, y, W / 2 - w - gap * 2, h);
      } else {
        this.positionBox(this.prompt, 0, y + h + room * 0.2, W, say);
        this.positionBox(this.actions, 0, y + h + room * 0.2 + say, W, acts);
      }
      return { w, h, W, rows, handY, plate, stock: { x: W / 2 - w - gap, y }, pile: { x: W / 2 + gap, y }, away: { x: W / 2 - w - gap, y } };
    }

    begin() {
      this.picked = this.drew = null;
      this.fresh();
      this.flyOut(this.game.hands[0].flatMap((c, i) => [c, this.game.hands[1][i]]), this.layout.stock);
      if (this.game.turn === 1) this.cleo();
    }

    get mine() { return this.game.turn === 0 && !this.game.over; }
    get canHint() { return this.mine; }

    places() {
      const g = this.game, { w, h, W, plate, stock, pile } = this.layout, m = new Map();
      const drawing = this.mine && g.phase === "draw";
      g.stock.forEach((c, i) => m.set(c, { ...stock, z: i, deep: i < g.stock.length - 3, tap: drawing && i === g.stock.length - 1, label: "The deck: draw a card" }));
      g.pile.forEach((c, i) => {
        const last = i === g.pile.length - 1;
        m.set(c, { ...pile, z: i, up: true, deep: i < g.pile.length - 3, tap: drawing && last, label: drawing && last ? `Take the ${nameOf(c)}` : last ? undefined : " " });
      });
      const { melds, loose } = g.arranged(0), melded = melds.flat();
      const hand = [...melded, ...loose];
      this.handSpots(hand.length, (i) => hand[i] === this.picked).forEach((spot, i) => {
        const c = hand[i], tap = this.mine && g.phase === "discard";
        m.set(c, {
          ...spot, up: true, tap, picked: tap ? c === this.picked : undefined, meld: melded.includes(c), fresh: c === this.drew,
          label: Look.label(c) + (melded.includes(c) ? ", matched" : ""),
        });
      });
      // Cleo's cards: face down, then shown in their groups when the hand is over.
      const theirs = g.over ? g.arranged(1) : null;
      const show = theirs ? [...theirs.melds.flat(), ...theirs.loose] : g.hands[1];
      const s = Math.min(0.62, (plate.h - 16) / h), x0 = plate.w + 4;
      rowSpots(show.length, w * s, x0, Math.max(W - x0, x0 + 220) > W ? W : Math.max(W - x0, x0 + 220), w * s * (g.over ? 0.8 : 0.6))
        .forEach((x, i) => m.set(show[i], { x, y: 2, s, z: 40 + i, up: g.over, meld: !!theirs && theirs.melds.flat().includes(show[i]) }));
      return m;
    }

    todo() {
      const g = this.game;
      if (g.over) return "";
      if (g.turn === 1) return "Cleo is thinking…";
      if (g.phase === "draw") return "Your turn: take a card from the deck, or the face-up card";
      if (this.picked !== null) return "";
      return g.hands[0].some((c) => g.canKnock(c)) ? "You can knock! Tap a card to let go of" : "Tap a card to let go of";
    }
    buttons() {
      const g = this.game, c = this.picked;
      if (!this.mine || c === null || g.phase !== "discard") return [];
      const list = [["", `Discard ${short(c)}`, () => this.letGo(false), `Discard the ${nameOf(c)}`]];
      if (g.canKnock(c)) list.push(["main", g.deadAfter(c) ? "Knock" : "Gin!", () => this.letGo(true), g.deadAfter(c) ? `Knock with ${g.deadAfter(c)}` : "Gin!"]);
      return list;
    }
    /** What you'd be left with. */
    get unmatched() { return this.picked === null ? this.game.dead(0) : this.game.deadAfter(this.picked); }

    tap(card) {
      const g = this.game;
      if (!this.mine) return;
      this.clearHint();
      if (g.phase === "draw") {
        const from = card === g.stock.at(-1) ? "stock" : card === g.pile.at(-1) ? "discard" : null;
        if (!from) return;
        g.draw(from);
        this.drew = card;
      } else if (g.canDiscard(card)) {
        this.picked = this.picked === card ? null : card;
      } else if (card === g.taken) {
        this.shake(card);
        this.say("You just picked that one up: let go of another");
      }
      this.render();
    }

    letGo(knock) {
      if (!this.mine || !this.game.discard(this.picked, knock)) return;
      this.picked = this.drew = null;
      this.after();
    }
    after() {
      this.clearHint();
      this.render();
      if (this.game.over) this.handOver();
      else if (this.game.turn === 1) this.cleo();
    }

    async cleo() {
      const g = this.game;
      if (!(await this.beat(900))) return;
      const { draw } = g.advice(), top = g.pile.at(-1);
      g.draw(draw);
      this.render();
      if (draw === "discard") this.say(`Cleo takes the ${nameOf(top)}`);
      if (!(await this.beat(900))) return;
      const { card, knock } = g.advice();
      g.discard(card, knock);
      this.after();
    }

    hint() {
      if (!this.mine) return;
      const g = this.game, a = g.advice();
      this.clearHint();
      if (a.draw) {
        const card = a.draw === "stock" ? g.stock.at(-1) : g.pile.at(-1);
        this.light([card]);
        this.say(a.draw === "stock" ? "The face-up card won't help much: draw from the deck" : `Take the ${nameOf(card)}: it fits your cards`);
      } else {
        this.light([a.card]);
        this.say(a.knock ? `Let go of the ${nameOf(a.card)}, and ${g.deadAfter(a.card) ? "knock" : "it's gin"}!` : `Let go of the ${nameOf(a.card)}`);
      }
    }

    async handOver() {
      const g = this.game, r = g.result, won = r.winner === 0;
      if (r.winner === null) this.say("Only two cards left: nobody wins this hand", 4000);
      else this.say(`${this.name(r.knocker)} ${r.knocker ? (r.gin ? "has gin!" : "knocks") : r.gin ? "have gin!" : "knock"}`, 4000);
      if (!(await this.beat(1900))) return;
      const rows = [0, 1].map((who) => {
        const { melds, loose, dead, laid = [] } = r.shown?.[who] || g.arranged(who);
        const rest = loose.filter((c) => !laid.includes(c));
        const group = (cards, cls) => (cards.length ? [make("span", `vs-group ${cls}`, ...cards.map((c) => make("span", "sample", Cards.face(c))))] : []);
        const cards = make("div", "vs-cards small tiny", ...melds.flatMap((m) => group(m, "meld")), ...group(laid, "laid"), ...group(rest, ""));
        cards.setAttribute("role", "img");
        cards.setAttribute("aria-label", `Matched: ${[...melds.flat(), ...laid].map(nameOf).join(", ") || "none"}. Unmatched: ${rest.map(nameOf).join(", ") || "none"}.`);
        return make("div", "vs-shown", make("h3", "", this.name(who), make("small", "", `${dead} unmatched${laid.length ? `, ${laid.length} laid off` : ""}`)), cards);
      });
      if (won && g.winner === null) Sounds.play("cheer");
      const why = r.gin ? ", with 25 for gin" : r.undercut ? ", with 25 for the undercut" : "";
      const line = r.winner === null ? "Nobody scores. Deal again!" : `${won ? "You score" : "Cleo scores"} ${r.points}${why}.`;
      const scores = make("div", "sol-results", ...[0, 1].map((who) => make("div", "", make("span", "", this.name(who)), make("b", "", String(g.scores[who])))));
      const content = [make("p", "", line), ...rows, scores];
      if (g.winner !== null) { this.finale(won, won ? "You won! 🎉" : "Cleo wins this game", content); return; }
      const title = r.winner === null ? "A draw" : r.undercut ? (won ? "You undercut Cleo!" : "Undercut!") : won ? (r.gin ? "Gin!" : "Your hand!") : r.gin ? "Cleo has gin" : "Cleo's hand";
      this.showSheet(title, content, [
        ["", "Next hand", () => { g.nextHand(); this.begin(); }],
        ["quiet", "Choose another game", () => this.close()],
      ]);
    }
  }

  // ---------- Blackjack ----------
  class BlackjackTable extends Versus {
    seats() { return [null, BRUNO]; }

    layOut(W, H, side, plate) {
      const acts = side ? 54 : 72, say = side ? 26 : 42, tag = 16;
      const w = Math.min(W / 3.6, (H - acts - say - tag * 2 - 16) / 2 / SHAPE, WIDEST), h = w * SHAPE;
      const room = Math.max(0, H - acts - say - tag * 2 - 16 - h * 2);
      const dealerY = room * 0.2, sayY = dealerY + h + tag + 4 + room * 0.15, playerY = sayY + say + 4 + room * 0.15;
      this.positionBox(this.plates[1].el, 0, dealerY, plate.w, plate.h - 12);
      this.positionBox(this.prompt, 0, sayY, W, say);
      this.positionBox(this.actions, 0, Math.min(H - acts, playerY + h + tag + 8 + room * 0.2), W, acts);
      return { w, h, W, dealerY, playerY, dealerX: [plate.w + 4, W >= 500 ? W - plate.w - 4 : W], away: { x: W - w * 0.6, y: -h * 1.6 } };
    }

    buildTable() {
      super.buildTable();
      this.tags = [0, 1, 2].map(() => make("span", "vs-tag")); // the dealer's total, and one for each of your hands
      this.felt.append(...this.tags);
    }
    begin() {
      this.dealt = 0;
      this.result = "";
      this.cheered = false;
      this.fresh();
    }

    get canHint() { return this.playing || this.game.canBet; }
    get playing() { return !!this.game.hand && this.dealt >= 4; }

    places() {
      const g = this.game, { w, W, dealerY, playerY, dealerX } = this.layout, m = new Map();
      const step = w * (w < BIG ? 0.78 : 0.56), { total } = Blackjack;
      const showing = (cards, late) => cards.filter((_, i) => i > 1 || this.dealt > i * 2 + late);
      const tag = (el, text, x, y, cls = "") => {
        el.textContent = text;
        el.hidden = !text;
        el.className = `vs-tag ${cls}`;
        el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
      };
      const h = w * SHAPE;
      const dealer = showing(g.dealer, 1), all = g.shown;
      rowSpots(dealer.length, w, ...dealerX, step).forEach((x, i) => m.set(dealer[i], { x, y: dealerY, z: 20 + i, up: all || i === 0 }));
      tag(this.tags[0], dealer.length ? String(total(all ? dealer : dealer.slice(0, 1)).n) : "", (dealerX[0] + dealerX[1]) / 2, dealerY + h);
      [0, 1].forEach((k) => {
        const hand = g.hands[k];
        if (!hand) { tag(this.tags[k + 1], "", 0, 0); return; }
        const x0 = (W / 2 + 6) * k, x1 = g.hands.length > 1 ? x0 + W / 2 - 6 : W;
        const cards = showing(hand.cards, 0);
        const waiting = this.playing && g.hands.length > 1 && g.at !== k;
        rowSpots(cards.length, w, x0, x1, step).forEach((x, i) => m.set(cards[i], { x, y: playerY, z: 20 + i, up: true, dim: waiting }));
        const { n, soft } = total(cards);
        const ended = g.phase === "bet" && hand.result;
        const words = { bust: "Over 21", lose: "Lost", push: "Tie", win: "Won", blackjack: "Blackjack!" }[ended];
        tag(this.tags[k + 1], !cards.length ? "" : words ? `${n} · ${words}` : soft && n < 21 && this.playing ? `${n - 10} or ${n}` : String(n), (x0 + x1) / 2, playerY + h,
          ["win", "blackjack"].includes(ended) ? "good" : this.playing && !waiting ? "now" : "");
      });
      return m;
    }

    todo() {
      const g = this.game;
      if (this.playing) return g.hands.length > 1 ? `Your ${g.at ? "second" : "first"} hand: another card, or stand?` : "Another card, or stand?";
      if (g.phase !== "bet") return g.phase === "dealer" && this.dealt >= 4 ? "Bruno's turn" : "";
      return this.result ? `${this.result} Your next bet?` : "Choose your bet, and Bruno deals";
    }
    buttons() {
      const g = this.game;
      if (g.phase === "bet") {
        return Blackjack.BETS.filter((n) => n <= g.chips).map((n) => [`chip c${n}`, String(n), () => this.bet(n), `Bet ${n} chips`]);
      }
      if (!this.playing) return [];
      const does = (what) => () => this.act(what);
      return [
        ["main", "Hit", does("hit"), "Hit: take another card"], ["main", "Stand", does("stand"), "Stand: stop here"],
        ...(g.canDouble ? [["", "Double", does("double"), "Double your bet and take one last card"]] : []),
        ...(g.canSplit ? [["", "Split", does("split"), "Split the pair into two hands"]] : []),
      ];
    }
    tap() { /* the buttons do it all */ }

    async bet(n) {
      const g = this.game;
      if (!g.bet(n)) return;
      this.clearHint();
      this.dealt = 0;
      this.render();
      Sounds.play("shuffle");
      if (!(await this.beat(calm() ? 0 : 450))) return;
      while (this.dealt < 4) {
        if (!(await this.beat(calm() ? 100 : 260))) return;
        this.dealt++;
        this.render();
      }
      if (g.phase === "dealer") this.dealer();
    }
    act(what) {
      if (!this.playing || !this.game[what]()) return;
      this.clearHint();
      this.render();
      if (this.game.phase === "dealer") this.dealer();
    }

    async dealer() {
      const g = this.game;
      do {
        this.render();
        if (!(await this.beat(800))) return;
      } while (g.dealerStep());
      this.result = this.outcome();
      if (g.net > 0) Sounds.play("cheer", 0.15);
      this.render();
      if (g.chips >= Blackjack.GOAL && !this.cheered) {
        if (!(await this.beat(1800)) || g.phase !== "bet" || this.cheered) return; // already on the next hand: cheer after it
        this.cheered = true;
        this.showSheet("You made 1,000! 🎉", [...this.party(), make("p", "", `You started with ${Blackjack.START} chips, and now you have ${g.chips.toLocaleString()}.`)], [
          ["", "Keep playing", () => this.resume()],
          ["soft", "New game", () => this.newGame()],
          ["quiet", "Choose another game", () => this.close()],
        ]);
        this.pausing = true;
      } else if (!g.canBet) {
        if (!(await this.beat(1800))) return;
        this.finale(false, "Not enough chips to bet", [make("p", "", "They're only for fun. Bruno has another 500 for you.")], "Start again");
      }
    }

    outcome() {
      const { hands, net } = this.game;
      if (hands.length > 1) return net > 0 ? `You win ${net}!` : net < 0 ? `You lose ${-net}.` : "You come out even.";
      return {
        blackjack: `Blackjack! You win ${net}.`, win: `You win ${net}!`, push: "A tie: your chips come back.",
        lose: "Bruno wins that one.", bust: "Over 21.",
      }[hands[0].result];
    }

    hint() {
      if (!this.canHint) return;
      if (!this.playing) { this.say("Small bets make your chips last longer"); return; }
      const what = this.game.advice();
      this.say({ hit: "The odds say: hit", stand: "The odds say: stand", double: "A good time to double", split: "Split them: two better hands" }[what]);
    }
  }

  // ---------- Hearts ----------
  class HeartsTable extends Versus {
    seats() { return [null, CLEO, BRUNO, BINX]; } // you, then to your left, across, and to your right

    layOut(W, H, side, plate) {
      const say = side ? 28 : 42, lift = 14, tall = side ? 1.3 : 1.66; // the trick's height, in cards
      const { w, rows } = fitHand(W, 13, side, (r) => (H - say - lift - plate.h - 14) / ((r === 2 ? TWO_ROWS : 1) + tall) / SHAPE);
      const h = w * SHAPE, handY = H - h * (rows === 2 ? TWO_ROWS : 1), sayY = handY - lift - say;
      const mid = (plate.h + 4 + sayY - 4) / 2, cx = (W - w) / 2, cy = mid - h / 2;
      // Every card played keeps its rank and suit in sight: the left one tucks
      // under the middle, and the right one stands clear.
      const left = w * (W > 500 ? 1.08 : 0.72), right = w * (W > 500 ? 1.08 : 1.01), tx = cx - (right - left) / 2;
      const dy = Math.min(h * 0.54, (sayY - plate.h - 10 - h) / 2);
      const seats = [{ x: cx, y: H }, { x: 0, y: mid - plate.h / 2 }, { x: (W - plate.w) / 2, y: 0 }, { x: W - plate.w, y: mid - plate.h / 2 }];
      this.plates.forEach((p, who) => { if (p) this.positionBox(p.el, seats[who].x, seats[who].y, plate.w, plate.h); });
      this.positionBox(this.prompt, 0, sayY, W, say);
      this.positionBox(this.actions, plate.w, mid - 30, W - plate.w * 2, 60);
      return {
        w, h, W, rows, handY, plate, seats, away: { x: cx, y: cy },
        trick: [{ x: tx, y: cy + dy, z: 73 }, { x: tx - left, y: cy, z: 71 }, { x: tx, y: cy - dy, z: 70 }, { x: tx + right, y: cy, z: 72 }],
      };
    }

    begin() {
      this.chosen = [];
      this.receiving = false; // while you look at the cards passed to you
      this.fresh();
      this.flyOut(this.game.hands[0].flatMap((c, i) => this.game.hands.map((h) => h[i])), this.layout.away);
      this.playOn();
    }

    get mine() { return !this.receiving && this.game.phase === "play" && this.game.turn === 0 && this.game.trick.length < 4; }
    get canHint() { return this.mine || this.game.phase === "pass"; }

    places() {
      const g = this.game, { w, h, plate, seats, trick } = this.layout, m = new Map();
      const passing = g.phase === "pass", legal = this.mine ? g.legal() : null;
      const hand = [...g.hands[0]].sort((a, b) => [2, 3, 0, 1].indexOf(Hearts.suitOf(a)) - [2, 3, 0, 1].indexOf(Hearts.suitOf(b)) || Hearts.rankOf(a) - Hearts.rankOf(b));
      this.handSpots(hand.length, (i) => this.chosen.includes(hand[i])).forEach((spot, i) => {
        const c = hand[i], can = passing || !!legal?.includes(c);
        m.set(c, { ...spot, up: true, tap: can, dim: !!legal && !can, picked: passing ? this.chosen.includes(c) : undefined });
      });
      // The others' cards peep out behind them, and tricks slide away under them.
      const s = 0.4, fan = (plate.w - 8 - w * s) / 12;
      [1, 2, 3].forEach((who) => {
        const { x, y } = seats[who], cards = g.hands[who];
        const left = x + (plate.w - w * s - fan * (cards.length - 1)) / 2;
        cards.forEach((c, i) => m.set(c, { x: left + i * fan, y, s, z: i }));
      });
      g.won.forEach((cards, who) => cards.forEach((c) => m.set(c, {
        x: who ? seats[who].x + (plate.w - w * s) / 2 : seats[0].x, y: who ? seats[who].y + 10 : seats[0].y - h, s, up: true, off: true,
      })));
      g.trick.forEach(({ who, card }) => m.set(card, { ...trick[who], up: true, label: `${this.name(who)} played the ${nameOf(card)}` }));
      this.plates.forEach((p, who) => {
        if (!p) return;
        const now = g.points(who);
        p.note.replaceChildren(plural(g.totals[who], "point"), ...(now && !g.result ? [make("i", "", `+${now}`)] : []));
        p.el.classList.toggle("now", g.phase === "play" && g.turn === who && g.trick.length < 4);
      });
      return m;
    }

    todo() {
      const g = this.game;
      if (g.phase === "pass") return this.chosen.length < 3 ? `Choose 3 cards to give to ${this.name(g.passTo)}` : "";
      if (this.receiving) return "";
      if (!this.mine) return g.phase === "play" && g.trick.length < 4 ? `${this.name(g.turn)}'s turn` : "";
      if (!g.trick.length) return g.firstTrick ? "Play the 2 of clubs to start" : g.legal().length === g.hands[0].length ? "You lead: play any card" : "You lead: play anything but a heart";
      const led = Hearts.suitOf(g.trick[0].card);
      const legal = g.legal();
      if (Hearts.suitOf(legal[0]) === led) return `Your turn: follow with a ${SUITS[led].slice(0, -1)}`;
      return `No ${SUITS[led]}, so play ${legal.length < g.hands[0].length ? "anything without points" : "what you like"}`;
    }
    buttons() {
      return this.game.phase === "pass" && this.chosen.length === 3 ? [["main", `Pass to ${this.name(this.game.passTo)}`, () => this.give()]] : [];
    }

    tap(card) {
      const g = this.game;
      if (g.phase === "pass" && g.hands[0].includes(card)) {
        this.clearHint();
        if (this.chosen.includes(card)) this.chosen = this.chosen.filter((c) => c !== card);
        else if (this.chosen.length < 3) this.chosen.push(card);
        else this.shake(card);
        this.render();
      } else if (this.mine && g.hands[0].includes(card)) {
        if (!g.legal().includes(card)) { this.shake(card); return; }
        this.clearHint();
        this.playCard(card);
        this.playOn();
      }
    }

    async give() {
      const g = this.game, from = this.name((4 - g.passTo) % 4);
      if (!g.pass(this.chosen)) return;
      this.chosen = [];
      this.receiving = true;
      this.clearHint();
      this.render();
      this.light(g.got);
      this.say(`${from} gave you the ${g.got.map(short).join(", ")}`, 3000);
      if (!(await this.beat(2200))) return;
      this.receiving = false;
      this.playOn();
    }

    playCard(card) {
      const g = this.game, { broken } = g, who = this.name(g.turn);
      g.play(card);
      if (card === Hearts.QUEEN) this.say(`${who} played the queen of spades!`);
      else if (g.broken && !broken) this.say("Hearts can be led from now on");
    }

    /** Plays for the others until it's your turn, and clears full tricks. */
    async playOn() {
      const g = this.game, turn = this.playing = {}; // a quick tap starts this again: only the newest carries on
      const pause = async (ms) => (await this.beat(ms)) && turn === this.playing;
      for (;;) {
        this.render();
        if (g.phase === "over") { this.handOver(); return; }
        if (g.phase === "pass" || this.mine) return;
        if (g.trick.length === 4) {
          if (!(await pause(1100))) return;
          const { who, points } = g.takeTrick();
          if (points) this.say(`${this.name(who)} ${who ? "takes" : "take"} ${plural(points, "point")}`, 1800);
          this.render();
          if (!(await pause(350))) return;
        } else {
          if (!(await pause(650))) return;
          this.playCard(g.choose());
        }
      }
    }

    hint() {
      const g = this.game;
      if (!this.canHint) return;
      this.clearHint();
      if (g.phase === "pass") {
        this.chosen = g.choosePass();
        this.render();
        this.say("These three could bring you points: give them away", 3500);
      } else {
        const card = g.choose();
        this.light([card]);
        this.say(`Try the ${nameOf(card)}`);
      }
    }

    async handOver() {
      const g = this.game, { points, moon } = g.result;
      if (!(await this.beat(900))) return;
      const best = g.leaders, first = best.includes(0);
      const cell = (tag, text) => make(tag, "", text);
      const table = make("table", "vs-scores",
        make("thead", "", make("tr", "", cell("th", "Player"), cell("th", "This hand"), cell("th", "Total"))),
        make("tbody", "", ...[0, 1, 2, 3].sort((a, b) => g.totals[a] - g.totals[b]).map((who) => {
          const row = make("tr", who ? "" : "me", cell("th", this.name(who)), cell("td", `+${points[who]}`), cell("td", String(g.totals[who])));
          row.firstChild.scope = "row";
          return row;
        })));
      if (g.over) {
        const names = best.map((who) => this.name(who)).join(" and ");
        this.finale(first, first ? (best.length > 1 ? "A tie for first! 🎉" : "You won! 🎉") : `${names} ${best.length > 1 ? "win" : "wins"} this game`, [make("p", "", "The lowest score wins."), table]);
        return;
      }
      if (moon === 0 || (moon === null && points[0] === 0)) Sounds.play("cheer");
      const title = moon !== null ? (moon ? `${this.name(moon)} shot the moon!` : "You shot the moon! 🌙") : points[0] === 0 ? "Not a single point!" : `You took ${plural(points[0], "point")}`;
      const line = moon !== null ? "All 26 points in one hand: everyone else gets 26." : `First to ${g.target} ends the game, and the lowest score wins.`;
      this.showSheet(title, [make("p", "", line), table], [
        ["", "Next hand", () => { g.nextHand(); this.begin(); }],
        ["quiet", "Choose another game", () => this.close()],
      ]);
    }
  }

  // ---------- Cribbage ----------
  /** A cribbage board: two lanes each, out along the top and back underneath,
   *  to the last hole on the left. The back peg shows where you came from. */
  class Board {
    constructor(target, tracks) {
      this.half = (target - 1) / 2;
      this.target = target;
      this.tracks = tracks;
      this.el = make("div", "vs-board");
      this.el.setAttribute("aria-hidden", "true"); // the scores are in the bar above
    }
    size(W, H) {
      const { half } = this, groups = Math.floor((half - 1) / 5);
      this.step = (W - 16) / (half + groups * 0.6 + 2.4);
      this.lane = H / (this.tracks * 2 + 1);
      const r = Math.min(this.step * 0.3, this.lane * 0.24), holes = [];
      for (let who = 0; who < this.tracks; who++) for (let n = 1; n < this.target; n++) holes.push(this.hole(who, n));
      const end = this.hole(0, this.target);
      const dot = ({ x, y }, size) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${size.toFixed(1)}"/>`;
      this.el.innerHTML = `<svg viewBox="0 0 ${W} ${H}">${holes.map((h) => dot(h, r)).join("")}<g class="end">${dot(end, r * 1.8)}</g></svg>`;
      this.pegs = Array.from({ length: this.tracks }, (_, i) => i).flatMap((who) => [0, 1].map((front) => {
        const peg = make("i", `peg p${who}${front ? "" : " back"}`);
        peg.style.setProperty("--s", `${Math.max(8, Math.min(13, this.step * 1.35)).toFixed(1)}px`);
        this.el.append(peg);
        return { peg, who, front };
      }));
    }
    /** Where hole n is. 0 is just before the start. */
    hole(who, n) {
      const { half, step, lane } = this, along = (i) => 8 + step * (i + 0.5 + 0.6 * (i && 1 + Math.floor((i - 1) / 5)));
      if (n >= this.target) return { x: along(0), y: lane * (this.tracks + 1.5) };
      const back = n > half;
      return { x: along(back ? this.target - n : n), y: lane * ((back ? this.tracks + 1 : 1) + who) };
    }
    show(g) {
      this.pegs?.forEach(({ peg, who, front }) => {
        const { x, y } = this.hole(who, front ? g.scores[who] : g.before[who]);
        peg.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
      });
    }
  }

  class CribbageTable extends Versus {
    seats() {
      if (!this.players) this.players = Games.cribbageSeats().map((type, i) => ({
        type, name: type === "human" ? `Player ${i + 1}` : ["Computer 1", "Binx", "Bruno", "Cleo"][i],
        card: [CLEO, BINX, BRUNO, CLEO][i].card,
      }));
      return this.players;
    }
    name(who) { return this.players[who].name; }
    scoreName(team) {
      return this.game.players === 4 ? `Team ${team + 1}` : this.name(team);
    }
    get humans() { return this.players.filter((p) => p.type === "human").length; }
    get choosingSeat() { return this.players.findIndex((p, i) => p.type === "human" && !this.game.kept[i]); }
    get actingSeat() { return this.game.phase === "crib" ? this.choosingSeat : this.game.turn; }

    reveal(who) {
      if (this.viewer === who) return true;
      this.viewer = null;
      this.quiet();
      this.render();
      this.showSheet(`Pass to ${this.name(who)}`, [make("p", "", "Keep your hand private. When the device is yours, reveal your cards.")], [
        ["", `Show ${this.name(who)}’s hand`, () => {
          this.viewer = who;
          this.cover(false);
          this.render();
          (this.felt.querySelector(".sol-card.tap") || this.hintBtn).focus({ preventScroll: true });
        }],
        ["quiet", "Choose another game", () => this.close()],
      ]);
      return false;
    }
    hideHand() {
      if (this.humans > 1) {
        this.viewer = null;
        this.clearHint();
        this.felt.classList.add("still");
        this.render();
        void this.felt.offsetWidth;
        this.felt.classList.remove("still");
      }
    }

    buildTable() {
      super.buildTable();
      this.tags = [0, 1].map(() => make("span", "vs-tag")); // the count, and whose crib it is
      this.felt.append(...this.tags);
      this.felt.classList.toggle("crib-multi", this.players.length > 2 || !this.humans);
    }

    newGame() {
      this.board?.el.remove();
      this.board = new Board(Games.optionOf(this.id), this.players.length === 3 ? 3 : 2);
      this.felt.prepend(this.board.el);
      super.newGame();
    }

    layOut(W, H, side, plate) {
      const textSize = parseFloat(getComputedStyle(this.prompt).fontSize), large = textSize > 22;
      this.root.classList.toggle("crib-large", large);
      W = this.felt.clientWidth;
      H = this.felt.clientHeight;
      side = !large && wide(W, H);
      this.felt.classList.toggle("side", side);
      const top = large ? 112 : this.players.length > 2 || !this.humans ? (side ? 54 : W >= 700 ? 144 : 116) : plate.h - 12, say = large ? textSize * 3.6 : side ? 28 : 42, lift = side ? 10 : 14, tag = large ? textSize * 1.4 : 16, padding = side ? 8 : 16;
      // On a phone on its side the board goes beside Binx, and otherwise beneath.
      const boardH = side ? 54 : W >= 700 ? 74 : 52, under = side || large ? 0 : boardH + 10;
      this.board.el.hidden = large;
      const w = Math.min(W / 3.85, (H - top - under - tag - say - lift - padding) / 2 / SHAPE, WIDEST), h = w * SHAPE;
      const boardW = side ? (this.players.length === 2 ? W - plate.w - 150 : W * 0.48) : Math.min(W, 860);
      const room = Math.max(0, H - top - under - tag - say - lift - padding - h * 2);
      const midY = top + under + 6 + room * 0.4, handY = H - h, sayY = handY - lift - say - room * 0.15;
      this.plates.forEach((p, i) => this.positionBox(p.el, i * W / this.players.length, 0, plate.w, top));
      this.positionBox(this.board.el, side ? W - boardW : (W - boardW) / 2, side ? 6 : top + 6, boardW, boardH);
      this.board.size(boardW, boardH);
      this.positionBox(this.prompt, 0, sayY, W, say);
      const s = 0.6, gap = Math.max(10, w * 0.16), pad = Math.max(0, (W - w * 7.2) / 2);
      const line = [pad + w + gap, W - pad - w * s * 1.35 - gap];
      this.positionBox(this.actions, line[0], midY, line[1] - line[0], h);
      return { w, h, W, rows: 1, handY, plate, s, line, midY, deck: { x: pad, y: midY }, crib: { x: W - pad - w * s * 1.35, y: midY + h * (1 - s) / 2 }, away: { x: pad, y: midY } };
    }

    begin() {
      this.chosen = [];
      this.settling = false;
      this.counting = null;
      this.viewer = this.humans === 1 ? this.players.findIndex((p) => p.type === "human") : null;
      this.players.forEach((p, who) => {
        if (p.type === "computer") this.game.toCrib(who, this.game.chooseCrib(who));
      });
      this.fresh();
      this.flyOut(this.game.hands.flat(), this.layout.deck);
      this.stats.forEach(({ el }, i) => {
        this.stats[i].value = (g) => i < g.scores.length ? g.scores[i] : g.target;
        const track = i < this.game.scores.length;
        el.parentElement.firstChild.textContent = track ? this.scoreName(i) : "Play to";
      });
      this.render();
      if (this.game.phase === "crib") this.reveal(this.choosingSeat);
      else this.playOn();
    }

    get mine() { return !this.settling && this.game.phase === "play" && !this.game.full && this.game.turn === this.viewer && this.players[this.viewer]?.type === "human"; }
    get canHint() { return (this.game.phase === "crib" && this.viewer === this.choosingSeat) || this.mine; }
    get cribName() { return `${this.name(this.game.dealer)}’s crib`; }

    places() {
      const g = this.game, { w, h, W, plate, s, line, midY, deck, crib } = this.layout, m = new Map();
      const choosing = g.phase === "crib", showing = ["show", "done", "over"].includes(g.phase);
      const legal = this.mine ? g.legal() : null;
      const byRank = (a, b) => a % 13 - b % 13 || a - b;
      g.deck.forEach((c, i) => m.set(c, { ...deck, z: i, deep: i < g.deck.length - 3 }));
      if (g.starter !== null) m.set(g.starter, { ...deck, z: 60, up: true, label: `The starter: ${nameOf(g.starter)}` });
      const viewer = this.viewer;
      const hand = viewer === null ? [] : [...(showing ? g.kept[viewer] : g.hands[viewer])].sort(byRank);
      this.handSpots(hand.length, (i) => this.chosen.includes(hand[i])).forEach((spot, i) => {
        const c = hand[i], can = (choosing && viewer === this.choosingSeat) || !!legal?.includes(c);
        m.set(c, { ...spot, up: true, tap: can, dim: !!legal && !can, meld: this.counting === viewer, picked: choosing ? this.chosen.includes(c) : undefined });
      });
      const others = this.players.map((_, who) => who).filter((who) => who !== viewer);
      this.plates.forEach((p, who) => { p.el.hidden = who === viewer; });
      others.forEach((who, seat) => {
        const single = others.length === 1, compact = this.felt.classList.contains("side"), large = this.root.classList.contains("crib-large"), slot = (compact && !single ? W * 0.5 : W) / others.length;
        const x = single ? 0 : seat * slot;
        this.positionBox(this.plates[who].el, x, 0, single && !large ? plate.w : slot, large ? 64 : single ? plate.h - 12 : compact ? 26 : 64);
        this.plates[who].note.textContent = g.players === 4 ? `Team ${g.team(who) + 1}` : "";
        this.plates[who].el.classList.toggle("now", g.phase === "play" && !g.full && g.turn === who);
        const theirs = [...(showing ? g.kept[who] : g.hands[who])].sort(showing ? byRank : (a, b) => a - b);
        const ts = large ? 0.35 : single ? Math.min(0.62, (plate.h - 16) / h) : Math.min(0.42, (slot - 12) / (w * 3));
        theirs.forEach((c, i) => m.set(c, { x: single && !large ? plate.w + 4 + i * Math.min(w * ts * (showing ? 0.8 : 0.5), 30 + W * 0.02) : x + (slot - w * ts * (1 + (theirs.length - 1) * 0.42)) / 2 + i * w * ts * 0.42,
          y: large ? 70 : single ? 2 : compact ? 30 : 66, s: ts, z: 40 + i, up: showing, meld: this.counting === who }));
      });
      // The crib, face down until the end; then it takes the middle of the table.
      const open = this.counting === "crib";
      const middle = open ? rowSpots(4, w, line[0], W, w * 0.72) : rowSpots(g.line.length, w, ...line, w * (w < BIG ? 0.7 : 0.56));
      (open ? [...g.crib].sort(byRank) : g.crib).forEach((c, i) => m.set(c, open ? { x: middle[i], y: midY, z: 70 + i, up: true, meld: true } : { x: crib.x + i * w * s * 0.1, y: crib.y, s, z: 30 + i }));
      if (!open) g.line.forEach(({ who, card }, i) => m.set(card, { x: middle[i], y: midY + (who ? -1 : 1) * Math.min(8, h * 0.06), z: 70 + i, up: true, label: `${this.name(who)} played the ${nameOf(card)}` }));

      const put = (el, text, x, y, cls = "") => { el.textContent = text; el.hidden = !text; el.className = `vs-tag ${cls}`; el.style.transform = `translate(${Math.max(el.offsetWidth / 2, Math.min(x, W - el.offsetWidth / 2))}px, ${y}px) translate(-50%, -50%)`; };
      put(this.tags[0], g.phase === "play" && g.line.length ? `Count ${g.total}` : "", (line[0] + line[1]) / 2 - 32, midY + h + 6, g.total === 31 || g.total === 15 ? "good" : "now");
      put(this.tags[1], this.cribName, Math.min(crib.x + w * s * 0.65, W - 54), midY + h + 6);
      this.board.show(g);

      return m;
    }

    todo() {
      const g = this.game, who = this.actingSeat;
      if (g.phase === "crib") return `${this.name(who)}: choose ${g.discards} ${g.discards === 1 ? "card" : "cards"} for ${this.cribName}`;
      if (this.mine) return `${this.name(g.turn)}: ${g.line.length ? `the count is ${g.total}` : "start a new count"}`;
      return g.phase === "play" && !g.full ? `${this.name(g.turn)} is thinking…` : "";
    }
    buttons() {
      const g = this.game;
      return g.phase === "crib" && this.viewer === this.choosingSeat && this.chosen.length === g.discards ? [["main", "Put in the crib", () => this.give()]] : [];
    }

    tap(card) {
      const g = this.game;
      if (!this.sheet.hidden) return;
      if (g.phase === "crib" && this.viewer === this.choosingSeat && g.hands[this.viewer]?.includes(card)) {
        this.clearHint();
        if (this.chosen.includes(card)) this.chosen = this.chosen.filter((c) => c !== card);
        else if (this.chosen.length < g.discards) this.chosen.push(card);
        else this.shake(card);
        this.render();
      } else if (this.mine && g.hands[this.viewer].includes(card)) {
        if (!g.legal().includes(card)) { this.shake(card); this.say("That would go over 31"); return; }
        this.clearHint();
        this.playCard(card);
        this.hideHand();
        this.playOn();
      }
    }

    async give() {
      const g = this.game;
      if (!this.sheet.hidden || this.viewer !== this.choosingSeat || !g.toCrib(this.viewer, this.chosen)) return;
      this.chosen = [];
      this.hideHand();
      this.clearHint();
      if (g.phase === "crib") { this.reveal(this.choosingSeat); return; }
      this.settling = true;
      this.tell();
      this.render();
      if (!(await this.beat(g.news ? 1800 : 900))) return;
      this.settling = false;
      this.playOn();
    }

    /** Says what just scored, and moves the peg. */
    tell() {
      const { news } = this.game;
      if (!news) return;
      Sounds.play("peg", 0.2);
      Sounds.play("peg", 0.32);
      this.say(`${upper(news.why.join(" and "))}: ${news.points} for ${this.name(news.who)}`, 2600);
    }
    playCard(card) {
      const g = this.game, who = g.turn;
      g.play(card);
      if (g.news) this.tell();
      else if (!g.full && g.turn === who && g.hands.some((hand, seat) => seat !== who && hand.length)) this.say(`The others say “go”: ${this.name(who)} plays on`);
    }

    /** Plays computer seats, pauses for each human, then counts the hands. */
    async playOn() {
      const g = this.game;
      for (;;) {
        this.render();
        if (g.phase === "over") { this.handOver(); return; }
        if (g.phase === "show") { this.countHands(); return; }
        if (g.full) {
          if (!(await this.beat(1900))) return;
          g.nextCount();
        } else {
          if (this.players[g.turn].type === "human") { this.reveal(g.turn); return; }
          if (!(await this.beat(g.news ? 1700 : 1000))) return;
          this.playCard(g.choose());
        }
      }
    }

    /** One hand after another, with the pegs moving as they're counted. */
    async countHands() {
      const g = this.game;
      while (g.phase === "show") {
        if (!(await this.beat(700))) return;
        const row = g.showNext();
        this.counting = row.isCrib ? "crib" : row.who;
        this.render();
        this.say(`${row.isCrib ? this.cribName : `${this.name(row.who)}’s hand`}: ${row.total ? plural(row.total, "point") : "nothing this time"}`, 3000);
        if (row.total) { Sounds.play("peg", 0.2); Sounds.play("peg", 0.32); }
        if (!(await this.beat(1900))) return;
      }
      this.handOver();
    }

    hint() {
      const g = this.game;
      if (!this.canHint) return;
      this.clearHint();
      if (g.phase === "crib") {
        this.chosen = g.chooseCrib(this.viewer);
        this.render();
        this.say("Keep the other four: they should score best", 3500);
      } else {
        const card = g.choose(), scores = cribbagePegs([...g.line.map((p) => p.card), card]);
        this.light([card]);
        this.say(`Try the ${nameOf(card)}${scores.length ? `, for ${scores.map(([why]) => why).join(" and ")}` : ""}`);
      }
    }

    async handOver() {
      const g = this.game;
      if (g.phase === "over" && !(await this.beat(1500))) return;
      const rows = g.shown.map(({ who, isCrib, cards, parts, total }) => {
        const face = (c) => make("span", "sample", Cards.face(c));
        const list = make("div", "vs-cards small tiny", make("span", "vs-group", ...[...cards].sort((a, b) => a % 13 - b % 13).map(face)), make("span", "vs-group laid", face(g.starter)));
        list.setAttribute("role", "img");
        list.setAttribute("aria-label", `${cards.map(nameOf).join(", ")}, with the ${nameOf(g.starter)}`);
        return make("div", "vs-shown", make("h3", "", isCrib ? this.cribName : `${this.name(who)}’s hand`, make("small", "", plural(total, "point"))),
          make("div", "vs-counted", list, make("p", "", parts.map(([what, n]) => `${what} ${n}`).join(" · ") || "Nothing this time")));
      });
      const scores = make("div", "sol-results", ...g.scores.map((score, team) => make("div", "", make("span", "", this.scoreName(team)), make("b", "", String(score)))));
      if (g.phase === "over") {
        const won = this.players.some((p, who) => p.type === "human" && g.team(who) === g.winner), skunk = g.target > 100 && g.scores.every((score, team) => team === g.winner || score <= 90);
        this.finale(won, `${this.scoreName(g.winner)} wins${skunk ? " with a skunk! 🦨" : won ? "! 🎉" : " this game"}`, [
          ...(skunk ? [make("p", "", "A skunk is winning by 31 points or more.")] : []), ...rows, scores]);
        return;
      }
      const mine = g.shown.filter((r) => this.players[r.who].type === "human").reduce((n, r) => n + r.total, 0);
      this.showSheet(mine >= 12 ? `${mine} points! 🎉` : "The count", [...rows, scores], [
        ["", "Next hand", () => { g.nextHand(); this.begin(); }],
        ["quiet", "Choose another game", () => this.close()],
      ]);
      if (mine >= 12) Sounds.play("cheer");
    }
  }

  const KINDS = { gin: GinTable, blackjack: BlackjackTable, cribbage: CribbageTable, hearts: HeartsTable };
  const openers = Object.fromEntries(Object.entries(KINDS).map(([id, Kind]) => [id, Table.opener(Kind)]));
  globalThis.Versus = {
    open: (options) => openers[options.game].open(options),
    /** For automated testing only. */
    get visit() { return Object.values(openers).map((o) => o.visit).find(Boolean) || null; },
  };
})();
