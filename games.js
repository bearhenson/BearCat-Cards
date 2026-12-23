/* The games: what each is called, how it's laid out on any screen, and how to
   play it. The rules are in solitaire-engine.js and solo-engines.js, and the
   table they're played on is solitaire.js. To add a game that plays on this
   table, write its rules and add it here. */
(() => {
  "use strict";

  const SHAPE = 1.4;   // a card's height for its width
  const WIDEST = 130;  // px
  const names = (letter, n) => Array.from({ length: n }, (_, i) => letter + i);
  const gapFor = (W) => Math.max(W < 200 ? 1 : 3, Math.min(14, W * 0.012));

  /** Where column i starts, with `cols` of them centred across W. */
  function across(W, cols, w, most = 0.22) {
    const spread = Math.min(w * most, (W - w * cols) / (cols - 1));
    const left = (W - w * cols - spread * (cols - 1)) / 2;
    return (i) => left + i * (w + spread);
  }
  const wide = (W, H) => H < 480 && W > H * 1.3; // a phone on its side

  // Each layout takes the space there is and gives the card width, where every
  // pile goes, and how far face-up cards fan down a column (in card heights).
  function klondike(W, H) {
    const gap = gapFor(W), side = wide(W, H), cols = side ? 9 : 7;
    const w = Math.min((W - gap * (cols - 1)) / cols, (side ? (H - gap * 3) / 4 : H / 4.2) / SHAPE, WIDEST);
    const h = w * SHAPE, at = across(W, cols, w), places = {};
    const top = h + Math.max(gap * 1.5, h * 0.16);
    places.stock = { x: at(0), y: 0 };
    places.waste = side ? { x: at(0), y: h + gap } : { x: at(1), y: 0 };
    names("t", 7).forEach((n, c) => { places[n] = side ? { x: at(c + 1), y: 0 } : { x: at(c), y: top }; });
    names("f", 4).forEach((n, s) => { places[n] = side ? { x: at(8), y: s * (h + gap) } : { x: at(3 + s), y: 0 }; });
    return { w, h, places, fan: Math.min(0.42, Math.max(0.28, (H / h) * 0.045)), waste: side ? { x: 0, y: 0.27 } : { x: 0.36, y: 0 } };
  }

  /** TriPeaks and Golf put the stock under the cards, or beside them when
   *  that leaves room for bigger ones. */
  function beside(under, side) { return side.w > under.w * 1.05 ? side : under; }

  function tripeaks(W, H) {
    const gap = gapFor(W);
    const lap = 1.15; // cards may cover a little of the one to their left
    const build = (w, across, isSide) => {
      const h = w * SHAPE;
      const step = Math.min(w * 1.07, (across - w) / 9);
      const rows = Math.min(0.78, (H / h - (isSide ? 1 : 2.3)) / 3);
      const height = h * (1 + rows * 3) + (isSide ? 0 : h * 1.3);
      const all = step * 9 + w + (isSide ? w * 1.4 : 0);
      const left = (W - all) / 2, top = Math.max(0, (H - height) * 0.4);
      const places = {};
      names("p", 28).forEach((n, i) => {
        const row = i < 3 ? 0 : i < 9 ? 1 : i < 18 ? 2 : 3;
        const col = row === 0 ? 3 * i + 1.5 : row === 1 ? 3 * Math.floor((i - 3) / 2) + ((i - 3) % 2) + 1 : row === 2 ? i - 9 + 0.5 : i - 18;
        places[n] = { x: left + col * step, y: top + row * rows * h };
      });
      if (isSide) {
        const x = left + all - w, y = Math.max(0, (H - h * 2 - gap * 2) / 2);
        places.stock = { x, y };
        places.waste = { x, y: y + h + gap * 2 };
      } else {
        const y = top + height - h;
        places.stock = { x: W / 2 - w - gap, y };
        places.waste = { x: W / 2 + gap, y };
      }
      return { w, h, places };
    };
    const tight = 1 + 9 / lap;
    return beside(
      build(Math.min(W / tight, H / 3.6 / SHAPE, WIDEST), W, false),
      (() => { const w = Math.min(W / (tight + 1.4), H / 2.35 / SHAPE, WIDEST); return build(w, W - w * 1.4, true); })(),
    );
  }

  function golf(W, H) {
    const gap = gapFor(W);
    const build = (w, isSide) => {
      const h = w * SHAPE, at = across(W, isSide ? 8 : 7, w);
      const fan = Math.min(0.5, (H / h - (isSide ? 1 : 2.3)) / 4);
      const height = h * (1 + fan * 4) + (isSide ? 0 : h * 1.3);
      const top = Math.max(0, (H - height) * 0.4), places = {};
      names("t", 7).forEach((n, c) => { places[n] = { x: at(c), y: top }; });
      if (isSide) {
        const y = Math.max(0, (H - h * 2 - gap * 2) / 2);
        places.stock = { x: at(7), y };
        places.waste = { x: at(7), y: y + h + gap * 2 };
      } else {
        const y = top + height - h;
        places.stock = { x: W / 2 - w - gap, y };
        places.waste = { x: W / 2 + gap, y };
      }
      return { w, h, places, fan };
    };
    return beside(
      build(Math.min((W - gap * 6) / 7, H / 3.5 / SHAPE, WIDEST), false),
      build(Math.min((W - gap * 7) / 8, H / 2.15 / SHAPE, WIDEST), true),
    );
  }

  function spider(W, H) {
    const gap = gapFor(W), side = wide(W, H), cols = side ? 11 : 10;
    const w = Math.min((W - gap * (cols - 1)) / cols, H / (side ? 3 : 4.6) / SHAPE, WIDEST);
    const h = w * SHAPE, at = across(W, cols, w), places = {};
    places.stock = { x: at(0), y: 0 };
    names("t", 10).forEach((n, c) => { places[n] = side ? { x: at(c + 1), y: 0 } : { x: at(c), y: h * 1.2 }; });
    const step = side ? Math.min(h * 0.2, (H - h * 2.7) / 7) : w * 0.4;
    names("f", 8).forEach((n, i) => { places[n] = side ? { x: at(0), y: H - h - (7 - i) * step } : { x: at(9) - (7 - i) * step, y: 0 }; });
    return { w, h, places, fan: Math.min(0.42, Math.max(0.3, (H / h) * 0.035)), stock: side ? { x: 0, y: 0.09 } : { x: 0.14, y: 0 } };
  }

  /** Where the cards of a pile sit, from the bottom up. */
  function spots(game, layout, name, H) {
    const { w, h, places, fan } = layout;
    const { x, y } = places[name];
    const pile = game.piles[name];
    if (name === "waste" && layout.waste) {
      const shown = Math.min(3, pile.length); // the last three lie side by side
      return pile.map((_, i) => {
        const step = Math.max(0, i - (pile.length - shown));
        return { x: x + step * layout.waste.x * w, y: y + step * layout.waste.y * h };
      });
    }
    if (name === "stock" && layout.stock) { // one step for each row still to deal
      return pile.map((_, i) => ({ x: x + Math.floor(i / 10) * layout.stock.x * w, y: y + Math.floor(i / 10) * layout.stock.y * h }));
    }
    if (name[0] !== "t") return pile.map(() => ({ x, y }));
    // Columns fan down. When they'd run off the bottom the face-down cards
    // close up first, then all of them.
    const hidden = Math.min(game.down[name[1]] || 0, Math.max(0, pile.length - 1));
    const open = Math.max(0, pile.length - 1 - hidden);
    const room = H - y - h - 2;
    let down = 0.14 * h, up = (w < 50 ? Math.max(fan, 0.4) : fan) * h;
    if (hidden * down + open * up > room) down = 0.07 * h;
    const squeeze = Math.min(1, room / (hidden * down + open * up || 1));
    return pile.map((_, i) => ({ x, y: y + (Math.min(i, hidden) * down + Math.max(0, i - hidden) * up) * squeeze }));
  }

  const SCORE = ["Score", (g) => g.score], MOVES = ["Moves", (g) => g.moves];
  const streak = (g) => (g.streak >= 3 ? `${g.streak} in a row!` : "");

  const GAMES = {
    klondike: {
      name: "Klondike",
      tagline: "The timeless classic",
      option: { label: "Turn over", choices: [[1, "1 card", "easier"], [3, "3 cards", "harder"]] },
      again: true, // the stock can be gone through more than once
      create: (draw) => new Klondike({ draw }),
      layout: klondike,
      slots: ["stock", ...names("f", 4), ...names("t", 7)],
      stats: [SCORE, MOVES],
      drawHint: (g) => (g.piles.stock.length ? "Turn over the next card" : "Go through the cards again"),
      goal: "Move every card up to the four piles, one for each suit, from ace to king.",
      steps: [
        { title: "Build down the columns", text: "Put a card on one that's one higher and the other color.", cards: ["8S", ">", "9H"] },
        { title: "Send the suits up", text: "Aces start the four piles. Then add the 2, the 3 and so on, in the same suit.", cards: ["AH", "2H", "3H"] },
        { title: "Turn over more cards", text: "Stuck? Tap the face-down pile for new cards. You can go through it as often as you like.", cards: ["back", ">", "5C"] },
      ],
      tips: ["Only a king can go in an empty column.", "Uncover the face-down cards first: that's where the game is won."],
    },
    tripeaks: {
      name: "TriPeaks",
      tagline: "Fast, lucky streaks",
      create: () => new TriPeaks(),
      layout: tripeaks,
      slots: ["stock", "waste"],
      stats: [SCORE, ["Streak", (g) => g.streak]],
      cheer: (g) => (g.streak && g.state.peak ? "Peak cleared! +150" : streak(g)),
      drawHint: () => "Turn over a new card",
      goal: "Clear all three peaks before the cards run out.",
      steps: [
        { title: "Go one up or down", text: "Tap any face-up card that's one higher or one lower than your card. Suits don't matter.", cards: ["6H", "7S", "8D"], mark: 1 },
        { title: "Go round the corner", text: "A king and an ace are next to each other too.", cards: ["KC", "AD", "2S"], mark: 1 },
        { title: "Keep the streak going", text: "Each card in a row scores 10 more than the last: 10, 20, 30… Turning over a new card starts again.", cards: ["4S", "5H", "6C", "5D"] },
      ],
      tips: ["Clear a card off both sides and the one beneath turns over.", "Each peak is worth 150. So is saving cards: every one left at the end is worth 50."],
    },
    golf: {
      name: "Golf",
      tagline: "Five quick minutes",
      option: { label: "Kings and aces", choices: [["corner", "Connect", "easier"], ["stop", "Stop there", "harder"]] },
      create: (rule) => new Golf({ corner: rule === "corner" }),
      layout: golf,
      slots: ["stock", "waste"],
      stats: [["Cards left", (g) => g.left], ["Streak", (g) => g.streak]],
      cheer: streak,
      drawHint: () => "Turn over a new card",
      goal: "Clear the seven columns. Like real golf, a low score is best: it's the number of cards left.",
      steps: [
        { title: "Go one up or down", text: "Take the bottom card of any column if it's one higher or one lower than your card. Suits don't matter.", cards: ["9C", "10H", "JS"], mark: 1 },
        { title: "Only the bottom card plays", text: "Take it, and the one above it is next.", cards: ["QD", "4S", "8H"], column: true },
        { title: "Turn over a new card", text: "Nothing fits? Tap the face-down pile. There are 16 cards, and you go through them once.", cards: ["back", ">", "3D"] },
      ],
      tips: ["Easier: a king and an ace go next to each other. Harder: they don't.", "Look for long runs before you tap: 5, 6, 7, 6, 5 clears five cards."],
    },
    spider: {
      name: "Spider",
      tagline: "A clever puzzle",
      option: { label: "Suits", choices: [[1, "1 suit", "easier"], [2, "2 suits", "medium"], [4, "4 suits", "hard"]] },
      create: (suits) => new Spider({ suits }),
      layout: spider,
      slots: ["stock", ...names("t", 10)],
      stats: [SCORE, ["Suits done", (g) => `${g.runs} of 8`]],
      cheer: (g, before) => (g.runs > before ? `A whole suit! ${g.runs} of 8` : ""),
      drawHint: () => "Deal a new row of cards",
      goal: "Line up all eight suits, each from king down to ace. A finished suit leaves the table by itself.",
      steps: [
        { title: "Build down", text: "Put any card on one that's one higher. The suit can be different.", cards: ["6S", ">", "7H"] },
        { title: "Match suits to move them together", text: "Cards in a row in the same suit move as one. Mixed suits don't.", cards: ["9S", "8S", "7S"], column: true },
        { title: "Deal a new row", text: "Tap the face-down pile to put one more card on every column. You can do that five times.", cards: ["back", ">", "KS", "4S", "9S"] },
      ],
      tips: ["Anything can go in an empty column, so clear one early.", "Fill every empty column before you deal a new row."],
    },
  };

  const optionOf = (id) => {
    const { option } = GAMES[id];
    return option && (option.choices.find(([v]) => String(v) === UI.load("option-" + id)) || option.choices[0])[0];
  };

  // ---------- How to play ----------
  const CODES = { A: 0, J: 10, Q: 11, K: 12 };
  function sample(code) {
    if (code === ">") return UI.make("span", "how-arrow", UI.icon("next"));
    const rank = CODES[code.slice(0, -1)] ?? Number(code.slice(0, -1)) - 1;
    const card = code === "back" ? Look.back() : Cards.face("SHCD".indexOf(code.at(-1)) * 13 + rank);
    return UI.make("span", "how-card", card);
  }
  /** Opens the instructions. `then` is a button's label and what it does. */
  function howTo(id, then) {
    const { make, button, icon } = UI;
    const g = GAMES[id];
    const steps = make("ol", "how-steps", ...g.steps.map((s) => {
      const cards = make("div", `how-cards small${s.column ? " column" : ""}`, ...s.cards.map(sample));
      cards.setAttribute("aria-hidden", "true"); // the words say it all
      if (s.mark !== undefined) cards.children[s.mark].classList.add("mark");
      return make("li", "", cards, make("div", "", make("h3", "", s.title), make("p", "", s.text)));
    }));
    const body = make("div", "panel-body how",
      make("p", "how-goal", make("b", "", "The goal "), g.goal), steps,
      make("div", "how-tips", make("h3", "", "Good to know"), make("ul", "", ...g.tips.map((t) => make("li", "", t)))),
      make("p", "how-controls", icon("hint"), "Tap a card to play it, or drag it. Undo and Hint are always there to help."));
    UI.save("known-" + id, "yes");
    let go = false;
    const content = make("div", "panel-scroll", body);
    const p = UI.panel(`How to play ${g.name}`, "how-panel", content, () => { if (go) then[1](); });
    if (then) content.append(make("footer", "panel-foot", button("btn", then[0], () => { go = true; p.close(); })));
  }

  // ---------- A small picture of the game, for choosing it ----------
  function thumbnail(id) {
    const W = 150, H = 88, g = GAMES[id].create(optionOf(id));
    const room = id === "klondike" || id === "spider" ? 118 : H; // as on an upright screen, with the empty part cut off
    const l = GAMES[id].layout(W, room);
    const rect = ({ x, y }, cls) => `<rect class="${cls}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${l.w.toFixed(1)}" height="${l.h.toFixed(1)}" rx="${(l.w * 0.12).toFixed(1)}"/>`;
    const cards = Object.entries(l.places).map(([name, place]) => {
      const pile = g.piles[name];
      if (!pile.length) return GAMES[id].slots.includes(name) ? rect(place, "slot") : "";
      return spots(g, l, name, room).map((s, i) => rect(s, g.isFaceUp(name, i) ? "up" : "down")).join("");
    });
    const el = UI.make("span", "game-pic");
    el.setAttribute("aria-hidden", "true");
    el.innerHTML = `<svg viewBox="-2 -2 ${W + 4} ${H + 4}">${cards.join("")}</svg>`;
    return el;
  }

  globalThis.Games = {
    GAMES, spots, howTo, thumbnail, optionOf,
    setOption: (id, value) => UI.save("option-" + id, String(value)),
    known: (id) => UI.load("known-" + id) === "yes",
  };
})();
