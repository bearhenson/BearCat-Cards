/* The table every game is played on: dealing, taps, drags, hints, the clock and
   winning. The rules come from an engine, and each game's layout and words from
   games.js; the cards are drawn by look.js. It started as Photo Match's
   solitaire.

     Solitaire.open({ game: "spider", onClose() {} });
*/
(() => {
  "use strict";

  const { nameOf } = Klondike;
  const { make, icon, button, iconButton } = UI;
  const { GAMES, spots } = Games;
  const DRAG_FROM = 6;       // px a finger moves before a tap becomes a drag
  const HINT_TIME = 2200;    // ms a hint stays lit
  const FINISH_STEP = 110;   // ms between cards when the game finishes itself
  const DEAL_TIME = 700;     // ms for all the cards to set off

  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  function fmt(ms) {
    const s = Math.floor(ms / 1000);
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  }

  // ---------- One visit to the table ----------
  class Visit {
    constructor({ game, onClose }) {
      this.id = game;
      this.def = GAMES[game];
      this.onClose = onClose;
      this.game = null;
      this.elapsed = 0;     // ms played, not counting time away
      this.since = 0;       // when the clock last started, 0 while stopped
      this.run = 0;         // goes up to call off anything playing by itself

      this.root = make("div", "solitaire");
      this.root.setAttribute("role", "dialog");
      this.root.setAttribute("aria-modal", "true");
      this.root.setAttribute("aria-label", this.def.name);
      this.buildTable();
      this.sheet = make("div", "sol-sheet");
      this.sheet.hidden = true;
      this.root.append(this.table, this.sheet);
      document.body.append(this.root);

      this.listeners = new AbortController();
      const on = (target, type, fn) => target.addEventListener(type, fn, { signal: this.listeners.signal });
      on(window, "resize", () => this.relayout());
      on(document, "keydown", (e) => this.key(e));
      on(document, "visibilitychange", () => this.keepTime());
      on(window, "panel", () => this.keepTime());
      on(window, "look", () => { this.dressCards(); this.render(); });
      this.ticker = setInterval(() => this.showTime(), 500);
      this.newGame();
      if (!Games.known(this.id)) Games.howTo(this.id, ["Let's play", () => {}]);
    }

    close() {
      this.run++;
      this.listeners.abort();
      clearInterval(this.ticker);
      this.root.remove();
      this.onClose();
    }

    // ---------- The table ----------
    buildTable() {
      this.stats = [...this.def.stats, ["Time", () => fmt(this.elapsed + (this.since ? Date.now() - this.since : 0))]]
        .map(([label, value]) => ({ label, value, el: make("b") }));
      this.undoBtn = button("sol-btn", [icon("undo"), "Undo"], () => this.undo());
      this.hintBtn = button("sol-btn", [icon("hint"), "Hint"], () => this.hint());
      this.finishBtn = button("sol-btn main", [icon("finish"), "Finish"], () => this.finish());
      this.creditBtn = button("sol-credit", [icon("camera"), make("span")], () => Look.showCredits());

      this.felt = make("div", "sol-felt");
      this.slots = {};
      for (const name of this.def.slots) {
        const slot = make(name === "stock" ? "button" : "div", `sol-slot ${name === "stock" ? name : ""}`);
        if (name[0] === "f") slot.append(Cards.suitMark(Number(name[1])));
        if (name === "stock") {
          slot.type = "button";
          slot.append("↻");
          slot.addEventListener("click", () => this.turn());
        }
        this.slots[name] = slot;
        this.felt.append(slot);
      }
      this.cards = [];
      this.felt.addEventListener("pointerdown", (e) => this.press(e));
      this.felt.addEventListener("click", (e) => {
        const el = e.target.closest(".sol-card");
        if (el && !this.dragged) this.tap(Number(el.dataset.card));
      });

      this.toast = make("p", "sol-toast");
      this.toast.setAttribute("role", "status");
      this.table = make("div", "sol-table",
        make("header", "sol-bar", iconButton("sol-round", "pause", "Pause: new deal, how to play or another game", () => this.showMenu()),
          ...this.stats.map(({ label, el }) => make("div", "sol-stat", make("span", "", label), el)),
          iconButton("sol-round", "look", "Cards, table and music", () => Look.open("table"))),
        this.felt, this.toast,
        make("footer", "sol-bar sol-foot", this.undoBtn, make("div", "sol-middle", this.finishBtn, this.creditBtn), this.hintBtn));
    }

    /** One element for every card in the game, with its two sides on. */
    dressCards() {
      while (this.cards.length < this.game.deal.length) {
        const el = make("div", "sol-card", make("div", "sol-inner"));
        el.dataset.card = this.cards.length;
        el.setAttribute("role", "button");
        this.cards.push(el);
        this.felt.append(el);
      }
      this.cards.forEach((el, card) => el.firstChild.replaceChildren(Look.face(this.faceOf(card)), Look.back()));
      const credit = Look.creditText();
      this.creditBtn.hidden = !credit;
      this.creditBtn.lastChild.textContent = credit;
      this.creditBtn.setAttribute("aria-label", `${credit}: photo credits`);
    }
    faceOf(card) { return this.game.faceOf ? this.game.faceOf(card) : card; }
    nameOf(card) { return nameOf(this.faceOf(card)); }

    newGame() {
      this.run++;
      this.game = this.def.create(Games.optionOf(this.id));
      this.dressCards();
      this.startDeal();
    }

    restart() {
      this.run++;
      this.game.restart();
      this.startDeal();
    }

    /** Shows a fresh deal: the cards fly out from the stock to their columns. */
    startDeal() {
      this.elapsed = 0;
      this.since = 0;
      this.finishing = false;
      this.clearHint();
      this.cards.forEach((el) => { el.classList.remove("held"); el.style.visibility = ""; }); // back from the last win
      this.showTable();
      if (calm()) return;
      const { x, y } = this.layout.places.stock;
      const dealt = Object.entries(this.game.piles).filter(([name]) => name !== "stock")
        .flatMap(([, pile]) => pile.map((card, row) => ({ card, row }))).sort((a, b) => a.row - b.row);
      dealt.forEach(({ card }, n) => {
        const el = this.cards[card];
        el.animate([{ transform: `translate(${x}px, ${y}px)` }, { transform: el.style.transform }],
          { duration: 320, delay: (n * DEAL_TIME) / dealt.length, easing: "cubic-bezier(.2,.8,.3,1)", fill: "backwards" });
      });
    }

    showTable() {
      this.sheet.hidden = true;
      this.relayout();
      this.keepTime();
      this.hintBtn.focus({ preventScroll: true });
    }

    // ---------- Where everything goes ----------
    measure() {
      const W = this.felt.clientWidth;
      this.H = this.felt.clientHeight;
      this.layout = this.def.layout(W, this.H);
      const { w } = this.layout;
      this.felt.style.setProperty("--w", w + "px");
      this.felt.classList.toggle("small", w < 78);
      this.felt.classList.toggle("tiny", w < 50);
    }
    spots(name) { return spots(this.game, this.layout, name, this.H); }

    relayout() {
      if (!this.game) return;
      this.felt.classList.add("still"); // no gliding while the screen changes
      this.measure();
      for (const [name, slot] of Object.entries(this.slots)) {
        slot.style.transform = `translate(${this.layout.places[name].x}px, ${this.layout.places[name].y}px)`;
      }
      this.render();
      void this.felt.offsetWidth;
      this.felt.classList.remove("still");
    }

    /** Whether the card at i can be played, with any that lie on it. */
    canPick(name, i) {
      const g = this.game;
      if (g.canPick) return g.canPick(name, i);
      return name !== "stock" && g.isFaceUp(name, i) && (name[0] === "t" || i === g.piles[name].length - 1);
    }

    render() {
      const g = this.game;
      clearTimeout(this.settle);
      Object.entries(g.piles).forEach(([name, pile]) => {
        const spots = this.spots(name);
        const under = name[0] === "p" ? Number(name.slice(1)) : 0; // lower rows of the peaks lie on top
        pile.forEach((card, i) => {
          const el = this.cards[card];
          const up = g.isFaceUp(name, i);
          const last = i === pile.length - 1;
          const to = `translate(${spots[i].x}px, ${spots[i].y}px)`;
          // Cards on the move pass over the ones that aren't.
          el.dataset.z = under + i + 1;
          el.style.zIndex = under + i + 1 + (el.style.transform !== to ? 150 : 0);
          el.style.transform = to;
          el.classList.toggle("up", up);
          const next = spots[i + 1];
          el.classList.toggle("deep", !!next && i < pile.length - 3 && next.x === spots[i].x && next.y === spots[i].y);
          el.tabIndex = this.canPick(name, i) || (name === "stock" && last) ? 0 : -1;
          el.setAttribute("aria-hidden", String(el.tabIndex < 0 && !(name === "waste" && last)));
          el.setAttribute("aria-label", up ? Look.label(this.faceOf(card)) : this.def.drawHint(g));
        });
      });
      this.settle = setTimeout(() => this.cards.forEach((el) => { el.style.zIndex = el.dataset.z; }), 320);

      const again = !!this.def.again && !g.piles.stock.length && g.piles.waste.length > 0;
      this.slots.stock.classList.toggle("again", again);
      this.slots.stock.disabled = !again;
      this.slots.stock.setAttribute("aria-label", again ? "Go through the cards again" : "No cards left to turn over");
      this.undoBtn.disabled = !g.canUndo || this.finishing || g.won;
      this.hintBtn.disabled = this.finishing || g.won;
      this.finishBtn.hidden = this.finishing || !g.finishPlan();
      this.stats.forEach(({ value, el }) => { el.textContent = value(g); });
    }

    // ---------- Playing ----------
    get busy() { return this.finishing || !this.game || this.game.won; }

    /** After any move: draw it, keep the clock, and see if that's the game. */
    played() {
      this.clearHint();
      if (this.game.won) { this.render(); this.keepTime(); this.celebrate(); return; }
      this.startClock();
      this.render();
      const cheer = this.def.cheer?.(this.game, this.runs);
      this.runs = this.game.runs;
      if (cheer) this.say(cheer, 1400);
      if (this.game.stuck) this.outOfMoves();
    }

    turn() {
      if (this.busy) return;
      if (this.game.drawCards()) this.played();
      else if (this.game.blocked) this.say(this.game.blocked, 3500);
    }

    undo() {
      if (!this.busy && this.game.undo()) { this.clearHint(); this.runs = this.game.runs; this.render(); }
    }

    /** The pile a card is in, and how many cards would move with it. */
    find(card) {
      for (const [name, pile] of Object.entries(this.game.piles)) {
        const i = pile.indexOf(card);
        if (i >= 0) return { name, i, count: pile.length - i };
      }
    }

    /** A tap sends a card to the best place it can go. */
    tap(card) {
      if (this.busy) return;
      const { name, i, count } = this.find(card);
      if (name === "stock") { this.turn(); return; }
      if (!this.game.isFaceUp(name, i) || name[0] === "f") return;
      if (name === "waste" && !this.canPick(name, i)) return;
      // A king already at the head of its column has nowhere better to be.
      const to = this.canPick(name, i) && this.game.destinations(name, count)
        .find((t) => !(i === 0 && name[0] === "t" && t[0] === "t" && !this.game.piles[t].length));
      if (to) {
        this.game.move(name, count, to);
        this.played();
      } else if (!calm()) {
        const shake = [0, -5, 5, -3, 0].map((x) => ({ translate: `${x}px 0` }));
        this.game.piles[name].slice(i).forEach((c) => this.cards[c].animate(shake, { duration: 260 }));
      }
    }

    /** A press might be a tap or the start of a drag. */
    press(e) {
      this.dragged = false;
      const el = e.target.closest(".sol-card");
      if (!el || this.busy || this.held || e.button !== 0 || !e.isPrimary) return;
      const { name, i, count } = this.find(Number(el.dataset.card));
      if (!this.canPick(name, i)) return;
      const cards = this.game.piles[name].slice(i).map((c) => this.cards[c]);
      const spots = this.spots(name).slice(i);
      this.held = true;
      const following = new AbortController();
      const on = (type, fn) => window.addEventListener(type, fn, { signal: following.signal });

      const drop = (ev, cancelled) => {
        following.abort();
        this.held = false;
        if (!this.dragged) return;
        cards.forEach((c) => c.classList.remove("held"));
        const to = !cancelled && !this.busy
          && this.dropPile(name, count, spots[0].x + ev.clientX - e.clientX, spots[0].y + ev.clientY - e.clientY);
        if (to && this.game.move(name, count, to)) this.played();
        else this.render(); // back where it came from
      };
      on("pointermove", (ev) => {
        if (ev.pointerId !== e.pointerId) return;
        const dx = ev.clientX - e.clientX, dy = ev.clientY - e.clientY;
        if (!this.dragged) {
          if (Math.hypot(dx, dy) < DRAG_FROM) return;
          this.dragged = true;
          clearTimeout(this.settle);
          this.clearHint();
          cards.forEach((c) => c.classList.add("held"));
        }
        cards.forEach((c, k) => {
          c.style.zIndex = 300 + k;
          c.style.transform = `translate(${spots[k].x + dx}px, ${spots[k].y + dy}px)`;
        });
      });
      on("pointerup", (ev) => { if (ev.pointerId === e.pointerId) drop(ev, false); });
      on("pointercancel", (ev) => { if (ev.pointerId === e.pointerId) drop(ev, true); });
    }

    /** The pile a dragged card covers most, out of those it may go on. */
    dropPile(from, count, x, y) {
      let best = null, most = 0;
      for (const to of this.game.destinations(from, count)) {
        const spots = this.spots(to);
        const last = spots[spots.length - 1] || this.layout.places[to];
        // Anywhere down a column counts, not only its last card.
        const { w, h, places } = this.layout;
        const top = places[to].y, bottom = last.y + h * 1.4;
        const across = Math.min(x, last.x) + w - Math.max(x, last.x);
        const down = Math.min(y + h, bottom) - Math.max(y, top);
        const area = across > 0 && down > 0 ? across * down : 0;
        if (area > most) { most = area; best = to; }
      }
      return best;
    }

    // ---------- Help ----------
    clearHint() {
      clearTimeout(this.hintTimer);
      this.felt.querySelectorAll(".lit").forEach((el) => el.classList.remove("lit"));
      this.toast.classList.remove("shown");
    }

    say(text, time = HINT_TIME) {
      this.toast.textContent = text;
      this.toast.classList.add("shown");
      clearTimeout(this.hintTimer);
      this.hintTimer = setTimeout(() => this.clearHint(), time);
    }

    hint() {
      if (this.busy) return;
      this.clearHint();
      const h = this.game.hint();
      const { piles } = this.game;
      const top = (name) => (piles[name].length ? this.cards[piles[name].at(-1)] : this.slots[name]);
      if (!h) {
        this.say("I can't find a helpful move. Try undoing a few, or pause for a new deal.", 4500);
        return;
      }
      if (h.draw) {
        top("stock").classList.add("lit");
        this.say(this.def.drawHint(this.game));
        return;
      }
      const moving = piles[h.from].slice(-h.count);
      moving.forEach((c) => this.cards[c].classList.add("lit"));
      top(h.to).classList.add("lit");
      const name = this.nameOf(moving[0]);
      const onto = piles[h.to].at(-1);
      this.say(h.to === "waste" ? `Play the ${name}`
        : `Move the ${name} ${h.to[0] === "f" ? "up to its pile" : onto === undefined ? "to the empty column" : `onto the ${this.nameOf(onto)}`}`);
    }

    /** Plays out a game that's as good as won. */
    async finish() {
      const steps = !this.busy && this.game.finishPlan();
      if (!steps) return;
      const run = ++this.run;
      this.clearHint();
      this.finishing = true;
      for (const step of steps) {
        if (step.draw) this.game.drawCards();
        else this.game.move(step.from, step.count, step.to);
        this.render();
        await wait(step.draw ? FINISH_STEP / 2 : FINISH_STEP);
        if (run !== this.run) return;
      }
      this.finishing = false;
      this.played();
    }

    // ---------- Winning, and running out of moves ----------
    results() {
      return make("div", "sol-results", ...this.stats.map(({ label, value }) => make("div", "", make("span", "", label), make("b", "", String(value(this.game))))));
    }

    /** The cards leap off their piles and bounce away, then the score. */
    async celebrate() {
      const run = ++this.run;
      if (!calm()) {
        await wait(350);
        if (run !== this.run) return;
        this.bounceAway(run);
        await wait(2600);
        if (run !== this.run) return;
      }
      this.showSheet("You won! 🎉", [this.results()], [
        ["", "Deal again", () => this.newGame()],
        ["quiet", "Choose another game", () => this.close()],
      ]);
    }

    async outOfMoves() {
      const run = ++this.run, moves = this.game.moves;
      await wait(calm() ? 0 : 900); // time to see the last card land
      if (run !== this.run || !this.game.stuck || this.game.moves !== moves || !this.sheet.hidden) return;
      const { left } = this.game;
      this.showSheet(left && left < 6 ? "So close!" : "No more moves", [
        make("p", "", left ? `${left} ${left === 1 ? "card" : "cards"} left on the table.` : "Every deal is different. Undo a few moves, or try a new one."), this.results(),
      ], [
        ["", "New deal", () => this.newGame()],
        ["soft", "Undo the last move", () => { this.resume(); this.undo(); }],
        ["soft", "Try this deal again", () => this.restart()],
        ["quiet", "Choose another game", () => this.close()],
      ]);
    }

    bounceAway(run) {
      clearTimeout(this.settle);
      const { w, h, places } = this.layout;
      const floor = this.felt.clientHeight - h;
      const wide = this.felt.clientWidth;
      const flying = [];
      const waiting = [];
      for (let i = 51; i >= 0; i--) { // the finished piles, a card from each in turn
        for (const [name, pile] of Object.entries(this.game.piles)) if (pile.length > i) waiting.push([pile[i], places[name]]);
      }
      const every = Math.min(85, 4000 / waiting.length);
      const scale = h / 130;
      let last = performance.now(), next = last, z = 200;
      const frame = (now) => {
        if (run !== this.run) return;
        const dt = Math.min(40, now - last) / 16.7;
        last = now;
        if (waiting.length && now >= next) {
          next = now + every;
          const [card, { x, y }] = waiting.shift();
          const el = this.cards[card];
          el.classList.add("held");
          el.style.zIndex = z++;
          const way = Math.random() < x / wide ? -1 : 1;
          flying.push({ el, x, y, vx: way * (2 + Math.random() * 5) * scale, vy: -Math.random() * 6 * scale });
        }
        for (const c of [...flying]) {
          c.vy += 0.75 * scale * dt;
          c.x += c.vx * dt;
          c.y += c.vy * dt;
          if (c.y > floor) { c.y = floor; c.vy *= -0.8; }
          c.el.style.transform = `translate(${c.x}px, ${c.y}px)`;
          if (c.x < -w * 2 || c.x > wide + w) {
            c.el.style.visibility = "hidden";
            flying.splice(flying.indexOf(c), 1);
          }
        }
        if (waiting.length || flying.length) requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    }

    // ---------- The pause and win cards ----------
    showSheet(title, content, actions) {
      const heading = make("h2", "", title);
      const buttons = actions.map(([cls, label, act]) => button(`btn ${cls}`, label, act));
      this.sheet.replaceChildren(make("div", "sol-sheet-card", make("div", "", heading, ...content), make("div", "sol-sheet-actions", ...buttons)));
      this.sheet.hidden = false;
      this.keepTime();
      buttons[0].focus({ preventScroll: true });
    }

    showMenu() {
      if (this.game.won) { this.close(); return; }
      this.clearHint();
      if (this.finishing) { this.finishing = false; this.run++; this.render(); }
      this.showSheet("Paused", [], [
        ["", "Keep playing", () => this.resume()],
        ["soft", "How to play", () => Games.howTo(this.id)],
        ["soft", "New deal", () => this.newGame()],
        ["soft", "Start this deal again", () => this.restart()],
        ["quiet", "Choose another game", () => this.close()],
      ]);
    }

    resume() {
      this.sheet.hidden = true;
      this.keepTime();
      this.hintBtn.focus({ preventScroll: true });
    }

    key(e) {
      if (e.altKey || document.querySelector("dialog[open]")) return;
      if (e.key === "Escape") {
        if (this.sheet.hidden) this.showMenu();
        else if (!this.game.won) this.resume();
        return;
      }
      if (!this.sheet.hidden) return;
      const key = e.key.toLowerCase();
      if (key === "z" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); this.undo(); return; }
      if (e.metaKey || e.ctrlKey) return;
      const card = e.target.closest?.(".sol-card");
      if (card && (key === "enter" || key === " ")) { e.preventDefault(); this.tap(Number(card.dataset.card)); }
      else if (key === "d") this.turn();
      else if (key === "u") this.undo();
      else if (key === "h") this.hint();
    }

    // ---------- The clock: starts with the first move, stops when you're away ----------
    startClock() {
      if (!this.since) this.since = Date.now();
    }

    keepTime() {
      const running = this.game && this.game.moves > 0 && !this.game.won
        && this.sheet.hidden && !document.querySelector("dialog[open]") && document.visibilityState === "visible";
      if (this.since) { this.elapsed += Date.now() - this.since; this.since = 0; }
      if (running) this.since = Date.now();
      this.showTime();
    }

    showTime() {
      const { value, el } = this.stats.at(-1);
      el.textContent = value();
    }
  }

  let visit = null;
  globalThis.Solitaire = {
    open({ game, onClose = () => {} }) {
      if (!visit) visit = new Visit({ game, onClose: () => { visit = null; onClose(); } });
    },
    /** For automated testing only. */
    get visit() { return visit; },
  };
})();
