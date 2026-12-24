/* How everything looks and sounds: the card backs and faces, the table and the
   music. One panel with a live preview, opened from the home page or a game,
   and the credits for every photo in use.

     Look.face(12), Look.back()   // a card's two sides, as the player likes them
     Look.open("table")           // the panel: "backs", "faces", "table" or "music"
     Look.showCredits()           // who took the photos

   The window gets a "look" event after every change. The table is
   --table-photo on <body> with the class photo-table, or data-felt. */
(() => {
  "use strict";

  const { make, icon, button, choice, panel, load, save } = UI;
  const { loadSet, tablePhotos, cardFile, sized, checkPhoto, creditLine, pageOf, link, mapsURL } = Pictures;

  const FELTS = { green: "Forest felt", midnight: "Midnight felt", wine: "Wine felt" };
  const SOURCES = [["zen", "Nature"], ["nasa", "Space"], ["mine", "My pictures"]];
  // The back every new player starts with, from Pale Blue's photo list.
  const LAKE = {
    id: "gj-Jl6dIIV4", source: "unsplash", title: "Silhouette of tree", name: "Sami Matias Breilin",
    raw: "https://images.unsplash.com/photo-1568961716174-027b23752e7c?ixid=M3wxMTYwNjkxfDB8MXxyYW5kb218fHx8fHx8fHwxNzk3ODQ5ODgxfA&ixlib=rb-4.1.0",
    page: "https://unsplash.com/photos/silhouette-of-tree-gj-Jl6dIIV4", profile: "https://unsplash.com/@samimatias",
    w: 5339, h: 3557, cat: { slug: "zen-calm-lake", title: "Calm lake" },
  };

  let back = null;            // the photo on the backs; null is the BearCat back
  let table = null;           // the photo on the table; null is felt
  let felt = "green";
  let picked = false;         // a back was chosen, so one still loading from last time is too late
  let faces = ["court", "every"].includes(load("faces")) ? load("faces") : "none";
  let set = [];               // the photos on the faces
  let on = [];                // which of them is on each face
  let turn = 0;               // goes up with every table chosen, so a slow photo can't replace a newer one

  const familyOf = (p) => (p.source === "mine" ? "mine" : p.cat?.slug?.startsWith("zen-") ? "zen" : "nasa");
  const changed = () => dispatchEvent(new Event("look"));

  // ---------- Remembering ----------
  const pack = (p) => (p.source === "mine" ? { id: p.id, source: "mine" } : { ...p, src: undefined });
  /** A saved photo, checked again as if it had just come from the list. */
  function unpack(p) {
    if (p?.source === "mine") return MyPictures.list.find((m) => m.id === p.id) || null;
    return p ? checkPhoto(p, p.cat) : null;
  }
  function saved(key) { try { return JSON.parse(load(key)); } catch { return null; } }
  const withFile = async (p) => (p.src ? p : { ...p, src: await cardFile(p) });
  const keep = (p) => { if (p.source !== "mine") MyPictures.keep(p); };

  async function restore() {
    felt = FELTS[load("felt")] ? load("felt") : "green";
    showTable();
    await MyPictures.ready;
    const wasTable = unpack(saved("table"));
    if (wasTable) { keep(wasTable); lay(wasTable, false); }
    const wasBack = load("back") === null ? checkPhoto(LAKE, LAKE.cat) : unpack(saved("back"));
    if (wasBack && load("back") !== null) keep(wasBack);
    // Offline these stay as they are, and come back next time.
    if (wasBack) withFile(wasBack).then((p) => { if (!picked) { back = p; changed(); } }, () => {});
    if (faces !== "none") {
      const { photos = [], places = [] } = saved("face-photos") || {};
      const list = await Promise.all(photos.map((p) => { p = unpack(p); return p && withFile(p).catch(() => null); }));
      if (!set.length && list.length && list.every(Boolean)) { set = list; on = places; changed(); }
      else if (!set.length && list.some(Boolean)) putOnFaces(list.filter(Boolean), false);
    }
  }

  // ---------- Changing things ----------
  function setBack(p) { picked = true; back = p; if (p) keep(p); save("back", JSON.stringify(p && pack(p))); changed(); }

  function showTable() {
    document.body.dataset.felt = felt;
    document.body.classList.toggle("photo-table", !!table);
    document.body.style.setProperty("--table-photo", table ? `url(${JSON.stringify(tableFile(table))})` : "none");
  }
  // Only Unsplash makes any size we ask for.
  const tableFile = (p) => (p.source === "unsplash" ? sized(p, 2400) : p.src);
  /** Puts a photo on the table once it has loaded. False if it couldn't. */
  async function lay(p, chosen = true) {
    const mine = ++turn;
    const img = new Image();
    try {
      if (p.source === "nasa") p = await withFile(p);
      img.src = tableFile(p);
      await img.decode();
    } catch { return mine !== turn; }
    if (mine !== turn) return true;
    table = p;
    if (chosen) { keep(p); save("table", JSON.stringify(pack(p))); }
    showTable();
    changed();
    return true;
  }
  function setFelt(name) {
    turn++;
    table = null;
    felt = name;
    save("felt", name);
    save("table", "null");
    showTable();
    changed();
  }

  const isCourt = (face) => Cards.rankOf(face) > 10;
  /** Spreads the photos evenly, the picture cards first so they get them all. */
  function mix() {
    const order = set.map((_, i) => i).sort(() => Math.random() - 0.5);
    const cards = Array.from({ length: 52 }, (_, i) => i);
    on = [];
    [...cards.filter(isCourt), ...cards.filter((c) => !isCourt(c))].forEach((c, i) => { on[c] = order[i % order.length]; });
  }
  const keepFaces = () => save("face-photos", JSON.stringify({ photos: set.map(pack), places: on }));
  function putOnFaces(list, keep = true) {
    set = list.slice(0, 24);
    mix();
    if (keep) keepFaces();
    changed();
  }
  const photoOn = (face) => (faces === "every" || (faces === "court" && isCourt(face)) ? set[on[face]] : undefined);

  // ---------- Photos to choose from ----------
  const offers = {}; // "card zen", "table nasa"… -> { list, waiting, failed }
  function offer(kind, source, fresh = false) {
    const key = `${kind} ${source}`;
    if (offers[key] && !fresh) return offers[key];
    const o = offers[key] = { list: [], waiting: 12, failed: false };
    const arrive = (list, waiting) => { o.list = list; o.waiting = waiting; dispatchEvent(new Event("offer")); };
    const cards = (chosen) => chosen.map(({ src, photo }) => ({ ...photo, src }));
    o.ready = (kind === "table"
      ? tablePhotos(source).then((list) => arrive(list, 0))
      : loadSet(source, (chosen) => arrive(cards(chosen), 12 - chosen.length)).then((chosen) => arrive(cards(chosen), 0))
    ).catch(() => { o.failed = true; arrive(o.list, 0); });
    return o;
  }

  /** Gets the card-size file of a photo in My pictures; the grid shows it once it's here. */
  function bring(p) {
    if (p.src || p.coming || p.lost) return;
    p.coming = true;
    withFile(p).then(({ src }) => { p.src = src; }, () => { p.lost = true; })
      .then(() => { p.coming = false; dispatchEvent(new Event("offer")); });
  }
  const lookAgain = () => MyPictures.list.forEach((p) => { p.lost = false; });

  const failed = (kind, source) => !!offers[`${kind} ${source}`]?.failed; // worth another try

  /** The three places photos come from, as a row of buttons. */
  const sources = (current, pick) => choice("Where the pictures come from", SOURCES, current, pick);

  /** Adds the player's own pictures; `then` gets the new ones. */
  function adder(say, then) {
    const input = make("input", "sr-only");
    input.type = "file";
    input.accept = "image/*";
    input.multiple = true;
    input.addEventListener("change", async () => {
      say("Getting your pictures ready…");
      const { added, unread, full, kept } = await MyPictures.add([...input.files]);
      input.value = "";
      if (added.length) then(added);
      const notes = [];
      if (unread) notes.push(unread === 1 ? "One file couldn't be opened as a picture. A JPEG or PNG will work." : `${unread} files couldn't be opened as pictures. JPEGs and PNGs will work.`);
      if (full) notes.push(`There's room for ${MyPictures.MOST} pictures. Remove one to add another.`);
      if (!kept) notes.push("This browser can't save pictures, so they'll be here until you close it.");
      if (notes.length || !added.length) say(notes.join(" "));
    });
    return make("label", "tile add", icon("plus"), "Add your own", input);
  }

  const ABOUT_MINE = "Every picture you choose is kept here to use again. Your own never leave this device.";

  function note(cls) {
    const el = make("p", cls);
    el.setAttribute("role", "status");
    return el;
  }

  /** The grid of things to choose from, for the backs or the table. */
  function picker(kind) {
    const isTable = kind === "table";
    const chosen = () => (isTable ? table : back);
    let source = chosen() ? familyOf(chosen()) : "zen";
    lookAgain();
    const grid = make("div", `tiles ${kind}`);
    grid.setAttribute("role", "group");
    grid.setAttribute("aria-label", isTable ? "Table" : "Card back");
    const caption = note("caption");
    const more = button("pill", [icon("shuffle"), "More photos"], () => { offer(kind, source, true); draw(); });
    let message = "";
    const say = (text) => { message = text; draw(); };

    const tile = (content, label, pressed, pick) => {
      const b = button("tile", content, () => { message = ""; pick(); });
      b.setAttribute("aria-label", label);
      b.setAttribute("aria-pressed", String(pressed));
      return b;
    };
    async function use(p) {
      if (!isTable) { setBack(p); return; }
      say("Laying out your photo…");
      say(await lay(p) ? "" : "That photo didn't load. Try again, or pick another.");
    }
    function draw() {
      const focus = [...grid.children].indexOf(document.activeElement);
      const now = chosen();
      const tiles = isTable
        ? Object.entries(FELTS).map(([id, name]) => tile(make("span", `felt ${id}`), name, !now && felt === id, () => setFelt(id)))
        : [tile(Cards.back(), "BearCat paw", !now, () => setBack(null))];
      let list, waiting = 0, lost = false;
      if (source === "mine") {
        list = MyPictures.list.filter((p) => !p.lost);
        lost = list.length < MyPictures.list.length;
        tiles.push(adder(say, ([p]) => { message = ""; use(p); }));
      } else {
        ({ list, waiting, failed: lost } = offer(kind, source));
        if (now && familyOf(now) === source) list = [now, ...list.filter((p) => p.id !== now.id)];
        list = list.slice(0, isTable ? 12 : 11); // full rows, with the built-in ones
      }
      for (const p of list) {
        if (!p.src && !(isTable && p.source === "unsplash")) {
          bring(p);
          tiles.push(make("span", "tile wait"));
          continue;
        }
        const img = make("img");
        img.alt = "";
        img.referrerPolicy = "no-referrer";
        img.loading = "lazy";
        img.src = isTable && p.source === "unsplash" ? sized(p, 400) : p.src;
        const face = isTable ? img : Cards.back(p.src);
        const nth = p.source === "mine" ? ` ${MyPictures.list.indexOf(p) + 1}` : "";
        const b = tile(face, p.title + nth, p.id === now?.id, () => use(p));
        img.onerror = () => { if (isTable) b.remove(); };
        tiles.push(b);
      }
      for (let i = 0; i < waiting; i++) tiles.push(make("span", "tile wait"));
      grid.replaceChildren(...tiles);
      if (focus >= 0) grid.children[focus]?.focus();
      more.hidden = source === "mine";
      more.disabled = waiting > 0;

      if (message) caption.replaceChildren(message);
      else if (lost) caption.replaceChildren(source === "mine" ? "Some of your photos need an internet connection. They'll be back." : "Couldn't get the photos. Check the internet connection, then tap More photos.");
      else if (now && source === "mine") {
        caption.replaceChildren(now.source === "mine" ? "Your picture, kept only on this device. " : creditLine(now), " ", button("text-btn", "Remove it", () => remove(now)));
      } else if (now?.source === "mine") caption.replaceChildren("Your picture, kept only on this device.");
      else if (now) caption.replaceChildren(creditLine(now), ...(MyPictures.list.some((p) => p.id === now.id) ? [" · Kept in My pictures"] : []));
      else if (source === "mine") caption.replaceChildren(ABOUT_MINE);
      else caption.replaceChildren(isTable ? FELTS[felt] : "The BearCat paw");
    }
    draw();
    return { draw, parts: [make("div", "row", sources(source, (s) => { source = s; message = ""; lookAgain(); if (failed(kind, s)) offer(kind, s, true); draw(); }), more), grid, caption] };
  }

  async function remove(p) {
    await MyPictures.remove(p.id);
    if (back?.id === p.id) setBack(null);
    if (table?.id === p.id) setFelt(felt);
    if (set.some((x) => x.id === p.id)) {
      const left = set.filter((x) => x.id !== p.id);
      if (!left.length) { faces = "none"; save("faces", faces); }
      putOnFaces(left);
    }
    changed();
  }

  /** Classic faces, or photos on some or all of them. */
  function facePicker() {
    const theirs = () => (!set.length ? "zen" : set.every((p) => MyPictures.list.some((m) => m.id === p.id)) ? "mine" : familyOf(set[0]));
    let source = theirs();
    const about = note("caption");
    const cards = make("div", "face-cards small");
    let message = "";
    const say = (text) => { message = text; draw(); };
    async function fill(fresh) {
      message = "";
      if (source === "mine") {
        const list = (await Promise.all(MyPictures.list.slice(0, 24).map((p) => withFile(p).catch(() => null)))).filter(Boolean);
        if (source !== "mine") return;
        if (list.length) putOnFaces(list); else draw();
        return;
      }
      const from = source, o = offer("card", source, fresh || failed("card", source));
      draw();
      await o.ready;
      if (from === source && faces !== "none" && !o.failed) putOnFaces(o.list);
      else draw();
    }
    const mixer = button("pill", [icon("shuffle"), "Mix"], () => { mix(); keepFaces(); changed(); });
    const more = button("pill", [icon("plus"), "More photos"], () => fill(true));
    const from = make("div", "row", sources(source, (s) => { source = s; fill(false); }), make("div", "pills", mixer, more));
    function draw() {
      const photos = faces !== "none";
      from.hidden = cards.hidden = !photos;
      more.hidden = source === "mine";
      about.hidden = !photos;
      if (!photos) return;
      const o = source === "mine" ? null : offers["card " + source];
      const loading = o && o.waiting > 0;
      const ours = set.length && theirs() === source;
      mixer.disabled = more.disabled = !!loading;
      const focus = [...cards.children].indexOf(document.activeElement);
      const tiles = source === "mine" ? [adder(say, () => fill(false))] : [];
      if (loading) tiles.push(...Array.from({ length: 12 }, () => make("span", "tile wait")));
      else if (ours) {
        for (let face = 51; face >= 0; face--) {
          const p = photoOn(face);
          if (!p) continue;
          const b = button("face-card", Look.face(face), () => { on[face] = (on[face] + 1) % set.length; keepFaces(); changed(); });
          b.setAttribute("aria-label", `${Look.label(face)}. Change its picture`);
          tiles.push(b);
        }
      }
      cards.replaceChildren(...tiles);
      if (focus >= 0) cards.children[focus]?.focus();
      about.textContent = message || (loading ? `Finding photos… ${12 - o.waiting} of 12`
        : o?.failed ? "Couldn't get the photos. Check the internet connection, then tap More photos."
          : ours ? "Tap a card to change its picture." : ABOUT_MINE);
    }
    const which = choice("Card faces", [["none", "Classic", "drawn"], ["court", "J, Q, K", "photos"], ["every", "Every card", "photos"]], faces, (v) => {
      faces = v;
      save("faces", v);
      if (v !== "none" && !set.length) fill(false);
      changed();
    });
    draw();
    return { draw, parts: [which, from, about, cards] };
  }

  // ---------- The panel ----------
  function sampleCards(ids) {
    return ids.map((id) => make("div", "sample", id === "back" ? Look.back() : Look.face(id)));
  }
  function musicTab() {
    const mixes = make("div", "mixes");
    mixes.setAttribute("role", "group");
    mixes.setAttribute("aria-label", "Music");
    for (const [id, m] of [["off", { name: "No music", about: "just the cards", emoji: "🔇" }], ...Object.entries(Music.MIXES)]) {
      const emoji = make("span", "emoji", m.emoji);
      emoji.setAttribute("aria-hidden", "true");
      const b = button("", [emoji, make("span", "", m.name, make("small", "", m.about))], () => {
        Music.choose(id);
        [...mixes.children].forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
        changed();
      });
      b.setAttribute("aria-pressed", String(id === Music.mix));
      mixes.append(b);
    }
    const slider = make("input");
    Object.assign(slider, { type: "range", min: 0, max: 1, step: 0.05, value: Music.volume });
    slider.addEventListener("input", () => { Music.volume = Number(slider.value); });
    const sounds = choice("Card sounds", [["on", "On", ""], ["off", "Off", ""]], Sounds.on ? "on" : "off", (v) => {
      Sounds.on = v === "on";
      Sounds.play("shuffle");
    });
    return [make("div", "sounds", make("h3", "", "Card sounds"), sounds), make("h3", "", "Music"), mixes, make("label", "volume", "Music volume ", slider)];
  }

  function open(tab = "backs") {
    const preview = make("div", "look-preview");
    preview.setAttribute("aria-hidden", "true");
    const body = make("div", "panel-body");
    const scroll = make("div", "panel-scroll", body);
    let live = [];
    const section = ({ draw, parts }) => { live.push(draw); return make("section", "", ...parts); };
    const showPreview = () => preview.replaceChildren(...sampleCards(["back", 0, 25, 50, 36]));
    const show = (name) => {
      live = [];
      preview.hidden = name === "music";
      body.replaceChildren(...(name === "backs" ? [section(picker("card"))] : name === "faces" ? [section(facePicker())]
        : name === "table" ? [section(picker("table"))] : musicTab()));
      scroll.scrollTop = 0;
    };
    const redraw = () => { showPreview(); live.forEach((draw) => draw()); };
    addEventListener("look", redraw);
    addEventListener("offer", redraw);
    showPreview();
    show(tab);
    const tabs = choice("What to change", [["backs", "Backs"], ["faces", "Faces"], ["table", "Table"], ["music", "Sound"]], tab, show);
    tabs.classList.add("tabs");
    panel("Make it yours", "look-panel", make("div", "look", make("div", "look-top", tabs, preview), scroll), () => {
      removeEventListener("look", redraw);
      removeEventListener("offer", redraw);
    });
  }

  // ---------- Credits ----------
  /** The photos in use: [where, photos], leaving out drawn cards and felt. */
  function used() {
    const onFaces = [...new Set(Array.from({ length: 52 }, (_, f) => photoOn(f)).filter(Boolean))];
    return [["On the table", table ? [table] : []], ["On the card backs", back ? [back] : []], ["On the card faces", onFaces]]
      .filter(([, list]) => list.length);
  }
  /** "Photos by Ansel +3", or nothing when none need a credit. */
  function creditText() {
    const names = [...new Set(used().flatMap(([, list]) => list).filter((p) => p.source !== "mine").map((p) => p.name))];
    if (!names.length) return "";
    return names.length === 1 ? `Photo by ${names[0]}` : `Photos by ${names[0]} +${names.length - 1}`;
  }
  function showCredits() {
    const row = (p) => {
      const img = make("img");
      img.alt = "";
      img.referrerPolicy = "no-referrer";
      img.src = p.src || sized(p, 400);
      const text = make("div");
      if (p.source === "mine") text.append(make("b", "", p.title), make("span", "", "Kept only on this device"));
      else {
        text.append(make("b", "", link(p.title, pageOf(p))), make("span", "", creditLine(p)));
        if (p.location) text.append(make("span", "", link(p.location.name, mapsURL(p.location))));
      }
      return make("li", "", img, text);
    };
    panel("Photo credits", "credits-panel", make("div", "panel-scroll", make("div", "panel-body",
      make("p", "caption", "Thank you to the people who took these pictures. Tap a name to see more of their work."),
      ...used().map(([where, list]) => make("section", "", make("h3", "", where), make("ul", "credits", ...list.map(row)))))));
  }

  globalThis.Look = {
    face: (id) => Cards.face(id, photoOn(id)?.src),
    back: () => Cards.back(back?.src),
    /** What a screen reader calls a card. */
    label: (id) => Klondike.nameOf(id) + (photoOn(id) ? `, ${photoOn(id).title}` : ""),
    open, showCredits, creditText,
    summary: () => [back ? "Photo backs" : "BearCat backs", table ? "photo table" : FELTS[felt].toLowerCase(),
      Music.MIXES[Music.mix]?.name || "no music"].join(" · "),
  };
  restore();
})();
