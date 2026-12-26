/* BearCat Cards: the home page. Choose a game and how to play it, make the
   cards and table yours, then play. The games are in games.js, the tables
   they're played on are solitaire.js and versus.js, and how it all looks is
   look.js. */
(() => {
  "use strict";

  const { make, icon, button, choice, load, save } = UI;
  const { GAMES } = Games;
  const $ = (id) => document.getElementById(id);
  const home = $("home");

  let game = GAMES[load("game")] ? load("game") : "klondike";

  // ---------- The games ----------
  const tiles = Object.entries(GAMES).map(([id, g]) => {
    const [first, ...rest] = g.name.split(" "); // a phone has room for one word
    const b = button("game-tile", [Games.thumbnail(id), make("span", "game-name", first, make("span", "more", " " + rest.join(" "))), make("small", "", g.tagline)], () => {
      game = id;
      save("game", id);
      showGame();
    });
    b.dataset.game = id;
    b.setAttribute("aria-label", `${g.name}: ${g.tagline}`);
    return b;
  });
  tiles.forEach((b) => $(GAMES[b.dataset.game].computer ? "versusGames" : "soloGames").append(b));

  /** How many at the poker table, and how many of them are people. */
  function pokerSetup() {
    const setup = make("div", "seat-setup");
    const draw = () => {
      const seats = Games.pokerSeats(), players = seats.length, people = seats.filter((s) => s === "human").length;
      const row = (title, from, to, now, pick) => make("div", "", make("h3", "", title),
        choice(title, Array.from({ length: to - from + 1 }, (_, i) => [i + from, String(i + from)]), now, (n) => {
          pick(n);
          draw();
          setup.querySelector(`[aria-label="${title}"] [aria-pressed="true"]`).focus();
        }));
      const keep = (next) => save("poker-seats", JSON.stringify({ players, people, ...next }));
      setup.replaceChildren(
        row("Players at the table", 2, 8, players, (n) => keep({ players: n, people: Math.min(people, n) })),
        row("People sharing this device", 1, players, people, (n) => keep({ people: n })),
        make("p", "goal", people === players ? "Everyone is a person. Pass the device when it asks." : `${players - people === 1 ? "The computer plays the other seat" : `The computer plays the other ${players - people}`}.${people > 1 ? " Pass the device when it asks." : ""}`));
    };
    draw();
    return setup;
  }

  function showGame() {
    const { name, goal, option } = GAMES[game];
    tiles.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.game === game)));
    $("optionTitle").textContent = option ? option.label : "The goal";
    $("option").replaceChildren(option
      ? choice(option.label, option.choices, Games.optionOf(game), (v) => Games.setOption(game, v))
      : make("p", "goal", goal));
    if (game === "cribbage") {
      let seats = Games.cribbageSeats();
      const setup = make("div", "crib-setup");
      const drawSeats = () => {
        setup.replaceChildren(make("h3", "", "Players"), choice("Number of players", [2, 3, 4].map((n) => [n, String(n)]), seats.length, (n) => {
          seats = Array.from({ length: n }, (_, i) => seats[i] || "computer");
          save("cribbage-seats", JSON.stringify(seats));
          drawSeats();
          setup.querySelector('[aria-pressed="true"]').focus();
        }), ...seats.map((type, i) => make("div", "crib-seat", make("b", "", `Seat ${i + 1}`),
          choice(`Seat ${i + 1} player`, [["human", "Human"], ["computer", "Computer"]], type, (v) => {
            seats[i] = v;
            save("cribbage-seats", JSON.stringify(seats));
          }))), make("p", "goal", seats.length === 4 ? "Teams: seats 1 + 3 against 2 + 4. Humans share this device." : "Each player has their own score. Humans share this device."));
      };
      drawSeats();
      $("option").append(setup);
    }
    if (game === "poker") $("option").append(pokerSetup());
    $("howBtn").setAttribute("aria-label", `How to play ${name}`);
    $("playBtn").textContent = `Play ${name}`;
  }

  // ---------- Cards, table and music ----------
  function showLook() {
    $("lookCards").replaceChildren(...[Look.back(), Look.face(25)].map((side) => make("span", "sample", side)));
    $("lookNow").textContent = Look.summary();
    $("creditBtn").hidden = !Look.creditText();
    $("creditText").textContent = Look.creditText();
  }
  addEventListener("look", showLook);
  $("lookBtn").addEventListener("click", () => Look.open());
  $("creditBtn").prepend(icon("camera"));
  $("creditBtn").addEventListener("click", Look.showCredits);

  // ---------- Playing ----------
  function play() {
    home.inert = true;
    (GAMES[game].computer ? Versus : Solitaire).open({
      game,
      onClose() {
        home.inert = false;
        $("playBtn").focus({ preventScroll: true });
      },
    });
  }
  $("playBtn").addEventListener("click", play);
  home.querySelector("header").append(UI.screenButton("home-screen"));
  $("howBtn").prepend(icon("help"));
  $("howBtn").addEventListener("click", () => Games.howTo(game, [`Play ${GAMES[game].name}`, play]));

  showGame();
  showLook();

  // Offline support once added to the Home Screen.
  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
  }
})();
