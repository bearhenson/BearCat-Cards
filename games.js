/* The games: what each is called, how to play it, and for solitaire how it's
   laid out on any screen. The rules are in the -engine files. Solitaire is
   played on solitaire.js: to add one, write its rules and add it here. The
   games marked `computer` are played on versus.js, which lays them out. */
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
      tagline: "The classic",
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
    gin: {
      name: "Gin Rummy",
      tagline: "Match wits with Cleo",
      computer: true,
      option: { label: "Play to", choices: [[50, "50 points", "shorter"], [100, "100 points", "classic"]] },
      create: (target) => new Gin({ target }),
      stats: [["You", (g) => g.scores[0]], ["Cleo", (g) => g.scores[1]], ["Unmatched", (g, table) => table.unmatched]],
      goal: "Match up your ten cards before Cleo the cat matches hers.",
      steps: [
        { title: "Make sets and runs", text: "Three or four of a kind, or three or more in a row in one suit. Matched cards turn gold.", cards: ["8S", "8H", "8D"] },
        { title: "Take one, let one go", text: "Each turn, take the top card of the deck or the face-up card. Then let go of one you don't need.", cards: ["back", "5C", ">", "KD"] },
        { title: "Knock to end the hand", text: "You can knock when your unmatched cards add up to 10 or less. Face cards count 10, aces 1.", cards: ["4H", "5H", "6H", "2S", "3C"] },
      ],
      tips: [
        "Whoever has less unmatched wins the difference.",
        "Match every card and it's gin: 25 extra points.",
        "When someone knocks, the other player can add loose cards to the knocker's sets and runs.",
        "Knock, and Cleo has the same or less? That's an undercut: Cleo scores the difference and 25 more.",
      ],
      controls: "Tap a card to pick it, then choose Discard, Knock or Gin. Hint is always there to help.",
      picture: [...Array.from({ length: 7 }, (_, i) => [42 + i * 9, 0, 14]), [55, 26, 18], [78, 26, 18, 1], ...Array.from({ length: 7 }, (_, i) => [26 + i * 13, 58, 21, 1])],
    },
    blackjack: {
      name: "Blackjack",
      tagline: "Beat Bruno to 21",
      computer: true,
      create: () => new Blackjack(),
      stats: [["Chips", (g) => g.chips.toLocaleString()], ["Your bet", (g) => g.staked || "–"], ["Goal", () => "1,000"]],
      goal: "Get closer to 21 than Bruno the bear, without going over. Turn 500 chips into 1,000.",
      steps: [
        { title: "Add up your cards", text: "Face cards count 10. An ace counts 1 or 11, whichever suits you.", cards: ["KS", "7H"] },
        { title: "Hit or stand", text: "Hit takes another card. Stand stops. Go over 21 and you lose right away.", cards: ["6D", "5S", "9C"] },
        { title: "Then Bruno plays", text: "He takes cards until he has 17 or more. The closest to 21 wins, and a tie gives your chips back.", cards: ["9D", "back"] },
      ],
      tips: [
        "An ace with a 10 or a face card is a blackjack. It pays one and a half times your bet.",
        "Double: double your bet and take exactly one more card.",
        "Split: make a pair into two hands, with a bet on each.",
        "Chips are just for fun. They're never real money.",
      ],
      controls: "Tap a chip to bet and deal, then use the buttons. Hint tells you what the odds say.",
      picture: [[52, 3, 25, 1], [71, 3, 25], [45, 49, 27, 1], [62, 49, 27, 1], [79, 49, 27, 1]],
    },
    cribbage: {
      name: "Cribbage",
      tagline: "Peg to the finish with friends",
      computer: true,
      option: { label: "Play to", choices: [[61, "61 points", "shorter"], [121, "121 points", "classic"]] },
      create: (target) => new Cribbage({ target, players: cribbageSeats().length }),
      stats: [["You", (g) => g.scores[0]], ["Binx", (g) => g.scores[1]], ["Play to", (g) => g.target]],
      goal: "Race to 61 or 121 points with 2–4 players, any mix of humans and computers on this device. Three play individually; four play as two teams: seats 1 + 3 against 2 + 4.",
      steps: [
        { title: "Keep four cards", text: "With two players, give two of six cards to the crib. With three or four, give one of five. Three-player games add one unseen card from the deck. The dealer owns the crib.", cards: ["4H", "5S", "6D", "JC"] },
        { title: "Play up to 31", text: "Take turns to add a card. Making 15 or 31, a pair or a run scores points. If you can't add a card, the next player who can play goes on.", cards: ["8C", ">", "7H"] },
        { title: "Count your hand", text: "The face-up starter counts as everybody's fifth card. Cards that add up to 15 score 2, a pair 2, and a run 1 for each card.", cards: ["5H", "10S", "JD", "QC"] },
      ],
      tips: [
        "Face cards count 10 and an ace counts 1.",
        "Three of a kind is 6 points, and four of a kind is 12.",
        "Four cards in one suit score 4. Five with the starter score 5, and a crib needs all five.",
        "A jack in the starter's suit is 1 point. If the starter is a jack, the dealer gets 2.",
        "Playing the last card of a count is worth 1 point. Making 31 is worth 2 instead.",
        "Partners share a score and sit in alternating seats. The dealer’s team owns the crib.",
        "Hands count in seat order after the dealer, then the dealer’s crib. First to the target wins immediately.",
      ],
      controls: "Choose your crib cards, then tap Put in the crib. Tap a card to play it. Pass the device when asked; hands stay hidden until the next human is ready. Counting is automatic and Hint can help.",
      picture: [...Array.from({ length: 4 }, (_, i) => [48 + i * 11, 0, 16]), [26, 32, 19, 1], [62, 32, 19, 1], [76, 32, 19, 1], ...Array.from({ length: 4 }, (_, i) => [40 + i * 18, 64, 17, 1])],
    },
    hearts: {
      name: "Hearts",
      tagline: "Dodge every point",
      computer: true,
      option: { label: "Play to", choices: [[50, "50 points", "shorter"], [100, "100 points", "classic"]] },
      create: (target) => new Hearts({ target }),
      stats: [["Your points", (g) => g.totals[0]], ["This hand", (g) => g.points(0)], ["Play to", (g) => g.target]],
      goal: "Finish with the fewest points. You play against Cleo, Bruno and Binx, everyone for themselves.",
      steps: [
        { title: "Pass three cards", text: "Before most hands you give away three cards you don't want, and get three back.", cards: ["KH", "AH", "QS"] },
        { title: "Follow the suit", text: "Play the same suit as the first card if you can. The highest card of that suit takes all four.", cards: ["7C", "JC", "3C", "9D"], mark: 1 },
        { title: "Dodge the points", text: "Each heart you take is 1 point, and the queen of spades is 13.", cards: ["2H", "9H", "QS"] },
      ],
      tips: [
        "No cards in the suit? Play anything: a good time to give someone a heart.",
        "You can't start with a heart until someone has played one.",
        "Shoot the moon: take every heart and the queen of spades, and the others get 26 points each.",
        "The game ends when someone reaches the target. The lowest score wins.",
      ],
      controls: "Tap a card to play it. The cards you can't play yet are darker. Hint is always there to help.",
      picture: [[66, 0, 19, 1], [42, 14, 19, 1], [90, 14, 19, 1], [66, 28, 19, 1], ...Array.from({ length: 8 }, (_, i) => [24 + i * 12, 63, 18, 1])],
    },
    poker: {
      name: "Poker",
      tagline: "Texas Hold’em for up to 8",
      computer: true,
      option: { label: "Blinds go up", choices: [[5, "Every 5 hands", "shorter"], [10, "Every 10 hands", "longer"]] },
      create: (every) => new Poker({ players: pokerSeats().length, every }),
      stats: [["Your chips", (g, table) => g.chips[table.front].toLocaleString()], ["Pot", (g) => g.pot.toLocaleString()], ["Blinds", (g) => `${g.small}/${g.big}`]],
      goal: "Win everyone’s chips. Each hand, the best five cards take the pot, or the last player who hasn’t folded.",
      steps: [
        { title: "Two cards of your own", text: "Only you see them. Make your best five from these and the five that come in the middle.", cards: ["AS", "KS"] },
        { title: "Share five in the middle", text: "Three are turned over, then one, then one more. Everyone can use them.", cards: ["QS", "7H", "2C", "KD", "9S"] },
        { title: "Bet before each turn", text: "Call to match the bet, raise to make it bigger, or fold to give up the hand. If there’s nothing to match, you can check: stay in for free.", cards: ["back", "back", ">", "KH"] },
      ],
      ranks: [
        ["Straight flush", "A straight in one suit", ["5H", "6H", "7H", "8H", "9H"]],
        ["Four of a kind", "", ["9S", "9H", "9C", "9D"]],
        ["Full house", "Three of a kind and a pair", ["KS", "KH", "KD", "4C", "4S"]],
        ["Flush", "Five in one suit", ["2D", "6D", "9D", "JD", "KD"]],
        ["Straight", "Five in a row", ["4S", "5H", "6C", "7D", "8S"]],
        ["Three of a kind", "", ["7S", "7H", "7D"]],
        ["Two pair", "", ["JS", "JH", "3C", "3D"]],
        ["Pair", "", ["10S", "10D"]],
        ["High card", "When nobody has a pair", ["AC"]],
      ],
      tips: [
        "Two players put chips in before the cards are dealt. These are the blinds. They move round the table, and they go up as the game goes on.",
        "If everyone else folds you win the pot, whatever you have. That’s how a bluff works.",
        "Out of chips in the middle of a hand? You’re all in: you stay, and can win as much from each player as you put in.",
        "The same hand is a tie-break: the higher cards win, and if they’re all the same the pot is shared.",
        "Everyone starts with 1,000 chips. They’re just for fun and never real money.",
        "Playing with friends? Pass the device when asked. Your cards stay hidden until you say it’s yours.",
      ],
      controls: "Use the buttons to fold, call or raise. Hint gives your chances and a suggestion.",
      picture: [...Array.from({ length: 5 }, (_, i) => [25 + i * 21, 27, 17, 1]), [30, 0, 12], [38, 0, 12], [66, 0, 12], [74, 0, 12], [102, 0, 12], [110, 0, 12], [52, 60, 20, 1], [78, 60, 20, 1]],
    },
  };

  /** Who sits where at the poker table: the people first, then the computer. */
  function pokerSeats() {
    let players = 4, people = 1;
    try {
      const saved = JSON.parse(UI.load("poker-seats"));
      if (Number.isInteger(saved.players) && saved.players >= 2 && saved.players <= 8) players = saved.players;
      if (Number.isInteger(saved.people) && saved.people >= 1 && saved.people <= players) people = saved.people;
    } catch { /* you and three others */ }
    return Array.from({ length: players }, (_, i) => (i < people ? "human" : "computer"));
  }

  function cribbageSeats() {
    try {
      const seats = JSON.parse(UI.load("cribbage-seats"));
      if (Array.isArray(seats) && [2, 3, 4].includes(seats.length) && seats.every((s) => s === "human" || s === "computer")) return seats;
    } catch { /* use the original two-player setup */ }
    return ["human", "computer"];
  }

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
      ...(g.ranks ? [make("div", "how-ranks", make("h3", "", "Best hand to worst"), make("ol", "", ...g.ranks.map(([name, text, cards]) => {
        const row = make("div", "rank-cards small tiny", ...cards.map(sample));
        row.setAttribute("aria-hidden", "true");
        return make("li", "", row, make("div", "", make("b", "", name), ...(text ? [make("small", "", text)] : [])));
      })))] : []),
      make("div", "how-tips", make("h3", "", "Good to know"), make("ul", "", ...g.tips.map((t) => make("li", "", t)))),
      make("p", "how-controls", icon("hint"), g.controls || "Tap a card to play it, or drag it. Undo and Hint are always there to help."));
    UI.save("known-" + id, "yes");
    let go = false;
    const content = make("div", "panel-scroll", body);
    const p = UI.panel(`How to play ${g.name}`, "how-panel", content, () => { if (go) then[1](); });
    if (then) content.append(make("footer", "panel-foot", button("btn", then[0], () => { go = true; p.close(); })));
  }

  // ---------- A small picture of the game, for choosing it ----------
  function thumbnail(id) {
    const W = 150, H = 88;
    const draw = (shapes) => {
      const el = UI.make("span", "game-pic");
      el.setAttribute("aria-hidden", "true");
      el.innerHTML = `<svg viewBox="-2 -2 ${W + 4} ${H + 4}">${shapes.join("")}</svg>`;
      return el;
    };
    if (GAMES[id].picture) {
      return draw(GAMES[id].picture.map(([x, y, w, up]) => `<rect class="${up ? "up" : "down"}" x="${x}" y="${y}" width="${w}" height="${w * SHAPE}" rx="${w * 0.12}"/>`));
    }
    const g = GAMES[id].create(optionOf(id));
    const room = id === "klondike" || id === "spider" ? 118 : H; // as on an upright screen, with the empty part cut off
    const l = GAMES[id].layout(W, room);
    const rect = ({ x, y }, cls) => `<rect class="${cls}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${l.w.toFixed(1)}" height="${l.h.toFixed(1)}" rx="${(l.w * 0.12).toFixed(1)}"/>`;
    const cards = Object.entries(l.places).map(([name, place]) => {
      const pile = g.piles[name];
      if (!pile.length) return GAMES[id].slots.includes(name) ? rect(place, "slot") : "";
      return spots(g, l, name, room).map((s, i) => rect(s, g.isFaceUp(name, i) ? "up" : "down")).join("");
    });
    return draw(cards);
  }

  globalThis.Games = {
    GAMES, SHAPE, WIDEST, wide, spots, howTo, thumbnail, optionOf, cribbageSeats, pokerSeats,
    setOption: (id, value) => UI.save("option-" + id, String(value)),
    known: (id) => UI.load("known-" + id) === "yes",
  };
})();
