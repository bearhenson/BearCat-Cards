/* BearCat Cards: the start screen. Choose a deck, see its pictures and who
   took them, then play. The game itself is solitaire.js, and the pictures
   come from pictures.js. */
(() => {
  "use strict";

  const { SIZE, loadSet, link, withUTM, creditLine, mapsURL } = Pictures;

  // Cheerful notes while pictures load, as in Photo Match. The first names
  // where they come from; the rest take turns every few seconds.
  const DECKS = {
    nasa: {
      name: "NASA pictures",
      emoji: "🚀",
      intro: "Space and Earth from NASA's own sites and NASA on Unsplash. Every deck gets a new set.",
      first: "🚀 Calling NASA and Unsplash for space pictures…",
      list: [
        "🛰️ Waving at the space station…",
        "🔭 Pointing NASA's telescopes your way…",
        "🌌 Gathering a galaxy or two…",
        "🪐 Picking up pictures from around Saturn…",
        "🌍 Snapping Earth from a million miles away…",
        "👩‍🚀 Asking the astronauts to say cheese…",
        "📷 Borrowing NASA's best shots from Unsplash…",
        "✨ Polishing the stars…",
      ],
      done: "🎉 Liftoff! 12 space pictures are ready.",
    },
    zen: {
      name: "Zen photos",
      emoji: "🌿",
      intro: "Calm water, greenery and wide views from Unsplash. Every deck gets a new set.",
      first: "🌿 Asking Unsplash for calming nature photos…",
      list: [
        "🏞️ Finding the calmest lake…",
        "🌲 Wandering through a misty forest…",
        "🌊 Waiting for the perfect wave…",
        "💧 Following the waterfall downstream…",
        "🌼 Strolling through a green meadow…",
        "⛰️ Hiking up for the valley view…",
        "📷 Thanking the photographers on Unsplash…",
        "😌 Breathing in… and breathing out…",
      ],
      done: "🎉 Ahh, 12 calming photos are ready.",
    },
  };
  const SLOW_MESSAGE = "🐢 The internet's taking its time. Hang tight, still working on it!";
  const MESSAGE_EVERY = 2600; // ms between messages
  const SLOW_AFTER = 12000;   // ms before the "hang tight" note joins in

  const $ = (id) => document.getElementById(id);
  const start = $("start");
  const thumbs = $("thumbs");
  const status = $("status");
  const playBtn = $("playBtn");
  const deckButtons = [...document.querySelectorAll("#deck button")];
  const drawButtons = [...document.querySelectorAll("#draw button")];
  const reduceMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

  function safeGet(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  }
  function safeSet(key, value) {
    try { localStorage.setItem(key, value); } catch { /* private mode etc. */ }
  }

  let deck = DECKS[safeGet("bearcat-deck")] ? safeGet("bearcat-deck") : "standard";

  // ---------- Getting the next deck's pictures ----------
  const prepared = {}; // deck -> { name, set, failed, loaded, started }

  /** Starts getting this deck's pictures, if they aren't on their way. */
  function prepare(name) {
    if (!prepared[name]) {
      const entry = { name, set: null, failed: false, loaded: [], started: Date.now() };
      prepared[name] = entry;
      loadSet(name, (chosen) => { entry.loaded = [...chosen]; refresh(); })
        .then((set) => { entry.set = set; }, () => { entry.failed = true; })
        .then(() => {
          refresh();
          if (deck === name && !start.inert) $("news").textContent = status.textContent;
        });
    }
    return prepared[name];
  }

  function loadingLine(entry) {
    const m = DECKS[entry.name];
    const t = Date.now() - entry.started;
    const turn = Math.floor(t / MESSAGE_EVERY) - 1;
    const note = turn < 0 ? m.first
      : t > SLOW_AFTER && turn % 2 === 0 ? SLOW_MESSAGE // every other turn once slow
        : m.list[turn % m.list.length];
    const n = entry.loaded.length;
    return n ? `${note} ${n} of ${SIZE} ready.` : note;
  }

  // ---------- The start screen ----------
  function refresh() {
    const standard = deck === "standard";
    document.body.dataset.deck = deck;
    deckButtons.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.deck === deck)));
    drawButtons.forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.draw) === Solitaire.draw)));
    $("standard").hidden = !standard;
    $("pictures").hidden = standard;
    playBtn.textContent = standard ? "Deal the cards" : "Make your deck";
    playBtn.disabled = false;
    if (standard) return;

    const { name, emoji, intro, done } = DECKS[deck];
    const entry = prepare(deck);
    playBtn.disabled = !entry.set;
    showThumbs(entry.failed ? [] : entry.loaded, entry.failed ? 0 : SIZE - entry.loaded.length);
    status.classList.toggle("warn", entry.failed);
    status.textContent = entry.failed
      ? `Couldn't get the ${name}. Check the internet connection, then tap ${emoji} again.`
      : entry.set ? `${done} ${intro}` : loadingLine(entry);
  }

  let shown = [];              // the pictures the thumbnails show

  /** Thumbnails of the pictures, then `waiting` shimmering squares for the ones
   *  still on their way. New ones pop in without redrawing the rest. */
  function showThumbs(set, waiting) {
    $("thumbHint").style.visibility = set.length ? "" : "hidden";
    const growing = shown.every((c, i) => c === set[i]);
    if (growing && shown.length === set.length && thumbs.children.length === set.length + waiting) return;
    if (!growing) thumbs.replaceChildren();
    thumbs.querySelectorAll(".wait").forEach((w) => w.remove());
    set.slice(thumbs.children.length).forEach((c) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "thumb";
      b.setAttribute("aria-label", `${c.photo.title}: see who took it`);
      const img = document.createElement("img");
      img.referrerPolicy = "no-referrer";
      img.alt = "";
      img.src = c.src;
      b.append(img);
      b.addEventListener("click", () => openSpot(b, c));
      thumbs.append(b);
    });
    for (let i = 0; i < waiting; i++) {
      const w = document.createElement("span");
      w.className = "wait";
      thumbs.append(w);
    }
    shown = set;
  }

  deckButtons.forEach((b) => b.addEventListener("click", () => {
    deck = b.dataset.deck;
    safeSet("bearcat-deck", deck);
    if (prepared[deck]?.failed) delete prepared[deck]; // try again
    refresh();
  }));
  drawButtons.forEach((b) => b.addEventListener("click", () => {
    Solitaire.draw = Number(b.dataset.draw);
    refresh();
  }));

  playBtn.addEventListener("click", () => {
    const name = deck;
    const set = name === "standard" ? [] : prepared[name].set;
    delete prepared[name];
    start.inert = true;
    Solitaire.open({
      photos: set.map(({ src, photo }) => ({ src, title: photo.title, credit: creditLine(photo) })),
      theme: name,
      tools: [Ambience.button("sol-round")],
      closeLabel: "Back to start",
      onClose() {
        start.inert = false;
        refresh();
        (playBtn.disabled ? deckButtons.find((b) => b.dataset.deck === deck) : playBtn).focus({ preventScroll: true });
      },
    });
    if (set.length) prepare(name); // the next deck's pictures, in the background
  });

  // ---------- Who took it: a thumbnail grows and flips over to its credits ----------
  // The same lifted card as Photo Match's.
  const spot = $("spot");
  const spotCard = $("spotCard");
  const spotInfo = $("spotInfo");
  let spotTile = null;         // the thumbnail that's lifted out

  /** The back of a lifted tile: a credit like Pale Blue's own. */
  function renderInfo(p) {
    spotInfo.replaceChildren();
    const add = (tag, cls, ...content) => {
      const el = document.createElement(tag);
      if (cls) el.className = cls;
      el.append(...content);
      spotInfo.appendChild(el);
      return el;
    };
    const nasa = p.source === "nasa";
    const cat = p.cat || {};
    const kicker = nasa ? "🚀 NASA"
      : cat.user ? `🚀 ${cat.user.toUpperCase()} on Unsplash`
      : cat.slug?.startsWith("zen-") ? `🌿 Zen · ${cat.title || "Calm"}` : "📷 Unsplash";
    add("div", "kicker", kicker);
    add("h3", "", p.title);
    if (nasa) add("p", "byline", `Image: ${p.name} · `, link(p.via, p.profile));
    else add("p", "byline", "Photo by ", link(p.name, withUTM(p.profile)), " on ", link("Unsplash", withUTM(p.page)));
    if (p.about) add("p", "about", p.about);
    if (p.location) {
      const a = link(p.location.name, mapsURL(p.location));
      a.className = "place";
      a.title = "Open in Google Maps";
      a.prepend("📍 ");
      spotInfo.appendChild(a);
    }

    const pills = nasa ? [
      ["This image at NASA", p.page],
      [`More from ${p.via}`, p.profile],
      ...(p.wiki ? [["Learn more on Wikipedia", `https://en.wikipedia.org/wiki/Special:Search?search=${encodeURIComponent(p.wiki)}`]] : []),
      ...(p.profile !== "https://images.nasa.gov/" ? [["More NASA images", "https://images.nasa.gov/"]] : []),
    ] : [
      ["This photo & related images", withUTM(p.page)],
      [`More by ${p.name}`, withUTM(p.profile)],
      ...(cat.user ? [[`More from ${cat.user.toUpperCase()} on Unsplash`, withUTM(`https://unsplash.com/@${cat.user}`)]]
        : cat.query ? [[`More ${(cat.title || cat.query).toLowerCase()} photos`,
          withUTM(`https://unsplash.com/s/photos/${encodeURIComponent(cat.query.split(/\s+/).join("-"))}`)]] : []),
    ];
    const nav = add("nav", "pills");
    for (const [text, url] of pills) {
      const a = link(text, url);
      a.className = "pill-link";
      nav.appendChild(a);
    }
    add("button", "flip-hint", "↺ Tap to see the photo").type = "button";
  }

  /** A larger Unsplash copy for the lifted tile, the whole photo rather than
   *  the square crop on the cards (shown once it arrives). */
  function largerImage(p) {
    if (!p || p.source === "nasa") return null;
    const sep = p.raw.includes("?") ? "&" : "?";
    return `${p.raw}${sep}w=1200&h=1200&fit=max&q=80&auto=format`;
  }

  /** Where the card starts (and ends): centred on the tile, the tile's size. */
  function fromTile(from, to) {
    const dx = from.left + from.width / 2 - (to.left + to.width / 2);
    const dy = from.top + from.height / 2 - (to.top + to.height / 2);
    return `translate(${dx}px, ${dy}px) scale(${Math.max(from.width / to.width, from.height / to.height)})`;
  }
  function openSpot(tile, c) {
    if (spotTile) return;
    const img = $("spotImg");
    const bg = $("spotBg");
    img.src = bg.src = c.src;
    img.alt = c.photo.title;
    const bigger = largerImage(c.photo);
    if (bigger) {
      const pre = new Image();
      pre.referrerPolicy = "no-referrer";
      pre.onload = () => { if (spotTile === tile) img.src = bg.src = bigger; };
      pre.src = bigger;
    }
    renderInfo(c.photo);
    spotInfo.scrollTop = 0;

    spot.hidden = false;
    start.inert = true;
    spotTile = tile;
    const from = tile.getBoundingClientRect();
    const to = spotCard.getBoundingClientRect();
    tile.style.visibility = "hidden";
    const grow = spotCard.animate([
      { transform: fromTile(from, to) },
      { transform: "none" },
    ], { duration: reduceMotion() ? 0 : 420, easing: "cubic-bezier(.2,.9,.3,1.1)" });
    spot.animate([{ opacity: 0 }, { opacity: 1 }], { duration: reduceMotion() ? 0 : 300 });
    // Then turn it over, as if flipping the picture.
    grow.finished.then(() => setTimeout(() => { if (spotTile === tile) spotCard.classList.add("flipped"); }, 150));
    $("spotClose").focus({ preventScroll: true });
  }

  /** Turns the card back to its photo and puts it back where it came from. */
  async function closeSpot() {
    const tile = spotTile;
    if (!tile) return;
    spotTile = null;
    const flipped = spotCard.classList.contains("flipped");
    spotCard.classList.remove("flipped");
    let anims = [];
    if (!reduceMotion()) {
      if (flipped) await new Promise((r) => setTimeout(r, 450));
      const shrink = spotCard.animate([
        { transform: "none" },
        { transform: fromTile(tile.getBoundingClientRect(), spotCard.getBoundingClientRect()) },
      ], { duration: 320, easing: "ease-in", fill: "forwards" });
      anims = [shrink, spot.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 320, fill: "forwards" })];
      await shrink.finished.catch(() => {});
    }
    spot.hidden = true;
    start.inert = false;
    tile.style.visibility = "";
    // Clear the closing fade and shrink, or they'd keep the next card invisible.
    anims.forEach((a) => a.cancel());
    tile.focus({ preventScroll: true });
  }

  spotCard.addEventListener("click", (e) => {
    if (!e.target.closest("a")) spotCard.classList.toggle("flipped"); // links open in a new tab
  });
  spot.addEventListener("click", (e) => { if (e.target === spot) closeSpot(); });
  $("spotClose").addEventListener("click", closeSpot);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeSpot(); });

  // ---------- Startup ----------
  // Show off the standard deck: an ace, king, queen and jack, one of each suit.
  $("fan").append(...[0, 25, 37, 49].map((card) => {
    const el = document.createElement("div");
    el.className = "fan-card";
    el.append(Solitaire.standardFace(card));
    return el;
  }));
  refresh();
  // Moves the cheerful notes along while pictures load.
  setInterval(() => {
    const entry = prepared[deck];
    if (entry && !entry.set && !entry.failed) refresh();
  }, 500);

  // Offline support once added to the Home Screen.
  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
  }
})();
