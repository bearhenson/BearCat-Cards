/* The table under every game: the bars, the cards, messages, the pause card
   and the keyboard. Solitaire (solitaire.js) and the games against the computer
   (versus.js) are built on it. Each one says what's on its table (buildTable),
   starts a game (newGame), and draws it (relayout and render). */
(() => {
  "use strict";

  const { make, icon, button, iconButton } = UI;
  const SHUFFLE_TIME = 500, DEAL_TIME = 700; // ms, the second for all the cards to set off

  class Table {
    constructor({ game, onClose }) {
      this.id = game;
      this.def = Games.GAMES[game];
      this.onClose = onClose;
      this.game = null;
      this.run = 0;         // goes up to call off anything playing by itself
      this.cards = [];
      this.listeners = new AbortController();
      this.signal = this.listeners.signal;

      this.felt = make("div", "sol-felt");
      this.toast = make("p", "sol-toast");
      this.toast.setAttribute("role", "status");
      this.creditBtn = button("sol-credit", [icon("camera"), make("span")], () => Look.showCredits());
      this.sheet = make("div", "sol-sheet");
      this.sheet.hidden = true;
      this.root = make("div", "solitaire");
      this.root.setAttribute("role", "dialog");
      this.root.setAttribute("aria-modal", "true");
      this.root.setAttribute("aria-label", this.def.name);
      this.buildTable();
      this.root.append(this.table, this.sheet);
      document.body.append(this.root);

      const on = (target, type, fn) => target.addEventListener(type, fn, { signal: this.signal });
      on(window, "resize", () => this.relayout());
      on(document, "keydown", (e) => this.key(e));
      on(document, "visibilitychange", () => this.keepTime());
      on(window, "panel", () => this.keepTime());
      on(window, "look", () => { this.dressCards(); this.render(); });
      this.newGame();
      if (!Games.known(this.id)) Games.howTo(this.id, ["Let's play", () => {}]);
    }

    close() {
      this.run++;
      this.listeners.abort();
      this.root.remove();
      this.onClose();
    }

    keepTime() { /* for games with a clock */ }

    // ---------- The table ----------
    /** The bar above, the felt, and the bar below with something on each side. */
    assemble(left, middle, right) {
      this.pauseBtn = iconButton("sol-round", "pause", "Pause: new game, how to play or another game", () => this.showMenu());
      const more = button("sol-round sol-more", "More", () => this.showMore());
      more.setAttribute("aria-haspopup", "dialog");
      this.table = make("div", "sol-table",
        make("header", "sol-bar", this.pauseBtn,
          ...this.stats.map(({ label, el }) => make("div", "sol-stat", make("span", "", label), el)),
          UI.screenButton("sol-round sol-extra", this.signal),
          iconButton("sol-round sol-extra", "look", "Cards, table and sound", () => Look.open("table")),
          more),
        this.felt, this.toast,
        make("footer", "sol-bar sol-foot", left, make("div", "sol-middle", ...middle), right));
    }

    showMore() {
      const controls = new AbortController();
      const screen = UI.screenButton("btn soft sol-more-screen", controls.signal);
      const action = (label, run) => button("btn soft", label, () => {
        panel.close();
        run();
      });
      const look = action("Cards, table and sound", () => Look.open("table"));
      const credits = action("Photo credits", () => Look.showCredits());
      credits.hidden = this.creditBtn.hidden;
      const panel = UI.panel("More options", "",
        make("div", "panel-scroll", make("div", "panel-body sol-more-actions", screen, look, credits)),
        () => controls.abort());
    }

    /** Put playable cards in pile or hand order for Tab and screen readers. */
    orderCards(cards) {
      const active = document.activeElement;
      let next = null;
      for (let i = cards.length - 1; i >= 0; i--) {
        const card = cards[i];
        if (card.nextElementSibling !== next) {
          if (this.felt.moveBefore) this.felt.moveBefore(card, next);
          else this.felt.insertBefore(card, next);
        }
        next = card;
      }
      if (cards.includes(active) && document.activeElement !== active) active.focus({ preventScroll: true });
    }

    get size() { return 52; }
    faceOf(card) { return card; }

    /** One element for every card in the game, with its two sides on. */
    dressCards() {
      while (this.cards.length < this.size) {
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

    sizeCards(w) {
      this.felt.style.setProperty("--w", w + "px");
      this.felt.classList.toggle("small", w < 78);
      this.felt.classList.toggle("tiny", w < 50);
    }

    /** Shuffles, then the cards fly out one after another to where they lie. */
    flyOut(cards, { x, y }) {
      Sounds.play("shuffle");
      if (Table.calm()) return;
      this.ready = performance.now() + SHUFFLE_TIME + DEAL_TIME + 320;
      cards.forEach((card, n) => {
        const delay = SHUFFLE_TIME + (n * DEAL_TIME) / cards.length;
        if (cards.length < 30 || n % 2) Sounds.play("deal", delay / 1000);
        const el = this.cards[card];
        el.animate([{ transform: `translate(${x}px, ${y}px)` }, { transform: el.style.transform }],
          { duration: 320, delay, easing: "cubic-bezier(.2,.8,.3,1)", fill: "backwards" });
      });
    }

    /** Sends a card to its place. Cards on the move pass over the ones that
     *  aren't, and stay there until the table settles. */
    put(el, to, z, lift = true) {
      const from = el.style.transform, flying = Number(el.style.zIndex) > Number(el.dataset.z);
      el.style.transform = to;
      el.dataset.z = z;
      // Not compared with `to`: the browser rounds what it's given.
      el.style.zIndex = z + (lift && (flying || el.style.transform !== from) ? 150 : 0);
    }

    /** What a render sounds like. `el.at` is where a card was last drawn. */
    hear(sound) {
      if (sound && !this.felt.classList.contains("still")) Sounds.play(sound);
    }

    // ---------- Messages ----------
    clearHint() {
      clearTimeout(this.hintTimer);
      this.felt.querySelectorAll(".lit").forEach((el) => el.classList.remove("lit"));
      this.toast.classList.remove("shown");
    }

    say(text, time = 2200) {
      this.toast.textContent = text;
      this.toast.classList.add("shown");
      clearTimeout(this.hintTimer);
      this.hintTimer = setTimeout(() => this.clearHint(), time);
    }

    // ---------- Winning ----------
    /** A fanfare and confetti. Gives back the top of the winner's card: the
     *  three friends cheering, and how many wins that makes. */
    party() {
      Sounds.play("win");
      this.confetti();
      const wins = (Number(UI.load("wins-" + this.id)) || 0) + 1;
      UI.save("wins-" + this.id, String(wins));
      const friends = make("div", "sol-friends", ...[24, 12, 36].map(Cards.portrait));
      friends.setAttribute("aria-hidden", "true");
      return [friends, make("p", "", wins === 1 ? `Your first win at ${this.def.name}!` : `That's ${wins} wins at ${this.def.name}!`)];
    }

    /** Three bursts from the bottom corners, fluttering down over everything. */
    confetti() {
      if (Table.calm()) return;
      const { run } = this, W = this.root.clientWidth, H = this.root.clientHeight, sharp = Math.min(2, devicePixelRatio);
      const canvas = make("canvas", "sol-confetti");
      canvas.setAttribute("aria-hidden", "true");
      canvas.width = W * sharp;
      canvas.height = H * sharp;
      this.root.append(canvas);
      const pen = canvas.getContext("2d");
      const colors = ["#EDB94A", "#C4304C", "#7FD6F5", "#8CC4B5", "#FFFBF2", "#B99BE8"];
      const bits = Array.from({ length: 180 }, (_, i) => {
        const left = i % 2, up = Math.sqrt(H) * (0.75 + Math.random() * 0.75);
        return {
          wait: (i % 3) * 40, x: left ? 0 : W, y: H, vx: (left ? 1 : -1) * Math.random() * W * 0.021, vy: -up,
          size: 6 + Math.random() * 7, turn: Math.random() * 6, spin: (Math.random() - 0.5) * 0.3, color: colors[Math.floor(Math.random() * colors.length)], round: i % 5 === 0,
        };
      });
      let last = performance.now();
      const frame = (now) => {
        const dt = Math.min(40, now - last) / 16.7;
        last = now;
        const flying = bits.filter((b) => b.y <= H + 20);
        if (run !== this.run || !flying.length) { canvas.remove(); return; }
        pen.setTransform(sharp, 0, 0, sharp, 0, 0);
        pen.clearRect(0, 0, W, H);
        for (const b of flying) {
          if ((b.wait -= dt) > 0) continue;
          b.vy = Math.min(2.6, b.vy + 0.42 * dt); // paper soon falls no faster
          b.vx *= 0.985 ** dt;
          b.turn += b.spin * dt;
          b.x += (b.vx + Math.sin(b.turn * 2) * 0.8) * dt;
          b.y += b.vy * dt;
          pen.setTransform(sharp, 0, 0, sharp, b.x * sharp, b.y * sharp);
          pen.rotate(b.turn);
          pen.scale(1, Math.cos(b.turn * 3));
          pen.fillStyle = b.color;
          pen.beginPath();
          if (b.round) pen.arc(0, 0, b.size / 2, 0, 7); else pen.rect(-b.size / 2, -b.size / 3, b.size, b.size * 0.66);
          pen.fill();
        }
        requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    }

    /** The cards leap off the table and bounce away. */
    /** `waiting` is the cards to throw, in order: [card, { x, y }]. */
    bounceAway(run, waiting) {
      clearTimeout(this.settle);
      const { w, h } = this.layout;
      const floor = this.felt.clientHeight - h;
      const wide = this.felt.clientWidth;
      const flying = [];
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

    // ---------- The pause and result cards ----------
    /** Puts a card in front, or away. The table behind can't be used meanwhile. */
    cover(on) {
      this.sheet.hidden = !on;
      this.table.inert = on;
    }

    showSheet(title, content, actions) {
      const heading = make("h2", "", title);
      const buttons = actions.map(([cls, label, act]) => button(`btn ${cls}`, label, act));
      this.pausing = false;
      this.sheet.replaceChildren(make("div", "sol-sheet-card", make("div", "", heading, ...content), make("div", "sol-sheet-actions", ...buttons)));
      this.cover(true);
      this.keepTime();
      buttons[0].focus({ preventScroll: true });
    }

    showMenu() {
      this.beforePause = document.activeElement;
      this.clearHint();
      this.showSheet("Paused", [], [
        ["", "Keep playing", () => this.resume()],
        ["soft", "How to play", () => Games.howTo(this.id)],
        ...this.menu().map((item) => ["soft", ...item]),
        ["quiet", "Choose another game", () => this.close()],
      ]);
      this.pausing = true;
    }
    /** Esc puts the pause card away, but not a result that needs an answer. */
    get canResume() { return this.pausing; }

    resume() {
      this.cover(false);
      this.keepTime();
      const target = this.beforePause;
      this.beforePause = null;
      const canRestore = target && this.table.contains(target) && target.tabIndex >= 0 &&
        !target.matches(":disabled") && target.getClientRects().length;
      (canRestore ? target : this.pauseBtn).focus({ preventScroll: true });
    }

    key(e) {
      if (e.altKey || document.querySelector("dialog[open]")) return;
      if (e.key === "Escape") {
        if (this.sheet.hidden) this.showMenu();
        else if (this.canResume) this.resume();
        return;
      }
      if (!this.sheet.hidden) return;
      const key = e.key.toLowerCase(), meta = e.metaKey || e.ctrlKey;
      const card = e.target.closest?.(".sol-card");
      if (card && !meta && (key === "enter" || key === " ")) { e.preventDefault(); this.tap(Number(card.dataset.card)); }
      else if (key === "h" && !meta) this.hint();
      else if (this.shortcut(key, meta)) e.preventDefault();
    }
    shortcut() { return false; }

    static calm() { return matchMedia("(prefers-reduced-motion: reduce)").matches; }
    static wait(ms) { return new Promise((resolve) => setTimeout(resolve, ms)); }

    /** What a page needs to put a kind of table up, one at a time. */
    static opener(Kind) {
      let visit = null;
      return {
        open({ game, onClose = () => {} }) {
          if (!visit) visit = new Kind({ game, onClose: () => { visit = null; onClose(); } });
        },
        /** For automated testing only. */
        get visit() { return visit; },
      };
    }
  }

  globalThis.Table = Table;
})();
