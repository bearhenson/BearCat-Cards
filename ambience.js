/* The room the cards are played in: the photo they're laid on and the music.
   One panel, opened from the start screen or from a game's top bar. Any game
   can use it:

     toolbar.append(Ambience.button("sol-round"));

   The photo is --table-photo on <body>, which has the class photo-table
   while there is one. */
(() => {
  "use strict";

  const { tablePhotos, sized, checkPhoto, creditLine } = Pictures;
  const $ = (id) => document.getElementById(id);
  const room = $("room");
  const note = $("tableNote");
  const FELT = "Classic felt";

  let photo = null;    // the photo on the table; null is felt
  let offered = null;  // the photos to choose from, once they've been asked for
  let latest = 0;      // goes up with every choice, so a slow photo can't replace a newer one

  /** The saved photo, checked again as if it had just come from the list. */
  function saved() {
    try {
      const p = JSON.parse(localStorage.getItem("bearcat-table"));
      return p && checkPhoto(p, p.cat);
    } catch { return null; }
  }
  function remember() {
    try {
      if (photo) localStorage.setItem("bearcat-table", JSON.stringify(photo));
      else localStorage.removeItem("bearcat-table");
    } catch { /* private mode etc. */ }
  }

  /** Puts a photo (or felt) on the table once it has loaded. False if it couldn't. */
  async function lay(p) {
    const turn = ++latest;
    const src = p && sized(p, 2400);
    if (p) {
      const img = new Image();
      img.src = src;
      try { await img.decode(); } catch { return turn !== latest; }
      if (turn !== latest) return true;
    }
    photo = p;
    document.body.classList.toggle("photo-table", !!p);
    document.body.style.setProperty("--table-photo", p ? `url(${JSON.stringify(src)})` : "none");
    showNow();
    return true;
  }

  function showNow() {
    const m = Music.MIXES[Music.mix];
    $("roomNow").textContent = `${photo ? "Photo table" : FELT} · ${m ? m.name : "No music"}`;
    room.querySelectorAll(".table-pick").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.id === (photo?.id ?? ""))));
    note.replaceChildren(photo ? creditLine(photo) : "");
  }

  function tile(p) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "table-pick";
    b.dataset.id = p?.id ?? "";
    if (p) {
      const img = document.createElement("img");
      img.alt = "";
      img.src = sized(p, 400);
      img.onerror = () => b.remove();
      b.append(img);
      b.setAttribute("aria-label", p.title);
    } else {
      b.textContent = "Felt";
    }
    b.addEventListener("click", async () => {
      if (p) note.textContent = "Laying out your photo…";
      if (await lay(p)) remember();
      else note.textContent = "That photo didn't load. Try again, or pick another.";
    });
    return b;
  }

  /** Felt, the photo in use, then a fresh choice of others. */
  async function offer() {
    const more = $("tablesMore");
    const inUse = photo;
    more.disabled = true;
    const waiting = Array.from({ length: 11 }, () => Object.assign(document.createElement("span"), { className: "wait" }));
    $("tables").replaceChildren(tile(null), ...waiting);
    showNow();
    try {
      offered = await tablePhotos();
      const list = inUse ? [inUse, ...offered.filter((p) => p.id !== inUse.id).slice(0, 10)] : offered;
      $("tables").replaceChildren(tile(null), ...list.map(tile));
      showNow();
    } catch {
      offered = null; // ask again next time
      waiting.forEach((w) => w.remove());
      note.textContent = "Couldn't get the photos. Check the internet connection, then tap More photos.";
    }
    more.disabled = false;
  }

  const mixes = [["off", { name: "No music", about: "just the cards", emoji: "🔇" }], ...Object.entries(Music.MIXES)].map(([id, m]) => {
    const b = document.createElement("button");
    b.type = "button";
    b.append(`${m.emoji} ${m.name}`, Object.assign(document.createElement("small"), { textContent: m.about }));
    b.setAttribute("aria-pressed", String(id === Music.mix));
    b.addEventListener("click", () => {
      Music.choose(id);
      mixes.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      showNow();
    });
    return b;
  });
  $("mixes").append(...mixes);
  $("volume").value = Music.volume;
  $("volume").addEventListener("input", (e) => { Music.volume = Number(e.target.value); });

  function open() {
    room.showModal();
    Solitaire.away = true;
    if (!offered) offer();
  }
  room.addEventListener("close", () => { Solitaire.away = false; });
  room.addEventListener("click", (e) => { if (e.target === room) room.close(); }); // outside the panel
  room.addEventListener("keydown", (e) => e.stopPropagation()); // not the game's keys
  $("roomClose").addEventListener("click", () => room.close());
  $("tablesMore").addEventListener("click", offer);
  $("roomBtn").addEventListener("click", open);

  showNow();
  const last = saved();
  if (last) lay(last); // offline it stays felt, and comes back next time

  globalThis.Ambience = {
    /** A button that opens the panel, for a game's own toolbar. */
    button(cls) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = cls;
      b.textContent = "🎨";
      b.setAttribute("aria-label", "Table and music");
      b.addEventListener("click", open);
      return b;
    },
  };
})();
