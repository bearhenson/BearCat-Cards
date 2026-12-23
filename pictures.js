/* The pictures for a deck: NASA's space pictures and Unsplash's calming
   nature photos (Pale Blue's Zen mode), picked exactly the way Photo Match
   picks them. They come from the photo list that Pale Blue · Web publishes:
   no API keys and no API calls, only the image files, with credit to each
   photographer. Copied from Photo Match's app.js. Any card game can use it:

     const set = await Pictures.loadSet("zen");  // 12 of { src, photo }
     Pictures.creditLine(set[0].photo);          // "Photo by … on Unsplash"
*/
(() => {
  "use strict";

  const MAX_PHOTOS = 12;
  const IMAGE_TIMEOUT = 15000; // ms to wait for one online picture

  // Pale Blue · Web's photo list, rebuilt every 3 hours.
  const CATALOGUE_URL = "https://bearhenson.github.io/pale-blue-web/data/catalogue.json";
  const UTM = "utm_source=nature_frames&utm_medium=referral";

  const SOURCES = {
    nasa: {
      // NASA's own sites, and NASA's account on Unsplash.
      pick: (slug) => slug === "nasa" || slug === "nasa-unsplash",
      // Half of each set from NASA's own sites (Astronomy Picture of the Day,
      // the Image Library, EPIC's whole Earth), half from NASA on Unsplash.
      // NASA's files are bigger and slower, so without this the quicker
      // Unsplash ones would nearly always fill the set first.
      groups: [(p) => p.source === "nasa", (p) => p.source !== "nasa"],
    },
    zen: {
      // Pale Blue's Zen mode: calm lakes, misty forests, ocean shores,
      // waterfalls, green meadows and mountain valleys.
      pick: (slug) => slug.startsWith("zen-"),
      keep: (p) => zenSuits(p.color),
    },
  };

  let cataloguePromise = null;
  const pools = {};            // source -> checked list of pictures
  const recent = new Set();    // ids shown lately, used last

  function shuffle(list) {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }

  function isHTTPS(s, host) {
    try {
      const u = new URL(s);
      return u.protocol === "https:" && host.test(u.hostname);
    } catch { return false; }
  }
  const isUnsplash = (s) => isHTTPS(s, /(^|\.)unsplash\.com$/);
  const isNASA = (s) => isHTTPS(s, /(^|\.)nasa\.gov$/);

  /** Unsplash links get the referral tags Unsplash asks for; NASA's don't. */
  function withUTM(url) {
    if (!isUnsplash(url)) return url;
    return url + (url.includes("?") ? "&" : "?") + UTM;
  }

  /** False for a photo that isn't calming: very dark, or a loud red or
   *  magenta (the same rule as Pale Blue's Zen mode). */
  function zenSuits(hex) {
    const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex || "");
    if (!m) return true;
    const [r, g, b] = m.slice(1).map((x) => parseInt(x, 16) / 255);
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
    const s = max ? d / max : 0;
    if (max < 0.12) return false;
    let hue = 0;
    if (d) hue = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    hue *= 60;
    return !(s > 0.5 && max > 0.3 && (hue < 25 || hue > 290));
  }

  /** The image files to try for a card, smallest suitable first. */
  function cardImages(p) {
    if (p.source === "nasa") {
      const list = [];
      if (p.kind === "apod" && p.fallback) list.push(p.fallback);       // APOD's standard size
      // The Image Library keeps several sizes; the smaller ones load much
      // faster, and the original can be enormous, so it's never used.
      if (p.kind === "library") {
        list.push(p.raw.replace(/~(large|orig)\.jpg$/, "~medium.jpg"), p.raw.replace(/~(large|orig)\.jpg$/, "~small.jpg"));
        if (!/~orig\.jpg$/.test(p.raw)) list.push(p.raw);
        return [...new Set(list)].filter(isNASA);
      }
      list.push(p.raw);
      return [...new Set(list)].filter(isNASA);
    }
    // Unsplash crops a square for us at about card size.
    const sep = p.raw.includes("?") ? "&" : "?";
    return [`${p.raw}${sep}w=480&h=480&fit=crop&crop=entropy&q=75&auto=format`];
  }

  /** Only pictures whose files and links are where they should be. */
  function checkPhoto(p, cat) {
    const str = (s) => (typeof s === "string" ? s.trim() : "");
    if (!p || !str(p.id) || !str(p.raw)) return null;
    const nasa = p.source === "nasa";
    const ok = nasa
      ? [p.raw, p.page, p.profile].every(isNASA)
      : isHTTPS(p.raw, /^images\.unsplash\.com$/) && [p.page, p.profile].every(isUnsplash);
    if (!ok) return null;
    return {
      id: p.id, source: nasa ? "nasa" : "unsplash", kind: str(p.kind),
      raw: p.raw, fallback: str(p.fallback), color: p.color,
      title: str(p.title) || "Untitled", name: str(p.name) || (nasa ? "NASA" : "Unsplash"),
      page: p.page, profile: p.profile, via: str(p.via) || "NASA",
      about: nasa ? str(p.about) : "", wiki: nasa ? str(p.wiki) : "",
      location: checkLocation(p.location), cat, w: p.w, h: p.h,
    };
  }

  function checkLocation(l) {
    if (!l || typeof l.name !== "string" || !l.name.trim()) return null;
    const coords = typeof l.lat === "number" && typeof l.lng === "number";
    return coords ? { name: l.name.trim(), lat: l.lat, lng: l.lng } : { name: l.name.trim() };
  }

  function getCatalogue() {
    if (!cataloguePromise) {
      cataloguePromise = fetch(CATALOGUE_URL, { cache: "no-cache" })
        .then((r) => { if (!r.ok) throw new Error("photo list " + r.status); return r.json(); })
        .catch((e) => { cataloguePromise = null; throw e; });
    }
    return cataloguePromise;
  }

  async function getPool(name) {
    if (pools[name]) return pools[name];
    const cat = await getCatalogue();
    const def = SOURCES[name];
    const seen = new Set();
    const list = [];
    const categories = Array.isArray(cat.categories) ? cat.categories : [];
    for (const [slug, photos] of Object.entries(cat.photos || {})) {
      if (!def.pick(slug) || !Array.isArray(photos)) continue;
      const info = categories.find((c) => c && c.slug === slug) || { slug };
      for (const raw of photos) {
        const p = checkPhoto(raw, info);
        if (p && !seen.has(p.id) && (!def.keep || def.keep(p))) { seen.add(p.id); list.push(p); }
      }
    }
    if (list.length < MAX_PHOTOS) throw new Error("too few pictures");
    pools[name] = list;
    return list;
  }

  /** Resolves with the first file that loads, or rejects. Tiny images are skipped. */
  function loadImage(urls) {
    return urls.reduce((tried, url) => tried.catch(() => new Promise((resolve, reject) => {
      const img = new Image();
      const timer = setTimeout(() => { img.src = ""; reject(new Error("slow")); }, IMAGE_TIMEOUT);
      img.onload = () => {
        clearTimeout(timer);
        if (Math.min(img.naturalWidth, img.naturalHeight) < 200) reject(new Error("too small"));
        else resolve(url);
      };
      img.onerror = () => { clearTimeout(timer); reject(new Error("failed")); };
      img.referrerPolicy = "no-referrer";
      img.src = url;
    })), Promise.reject(new Error("start")));
  }

  /** Twelve pictures for one game, already loaded, so cards flip instantly. */
  async function loadSet(name, onPicture = () => {}) {
    const pool = await getPool(name);
    // A random order, with pictures from recent games at the back.
    const order = shuffle([...pool]).sort((a, b) => recent.has(a.id) - recent.has(b.id));
    const chosen = [];
    const tried = new Set();

    // Adds up to `want` pictures from `list` to the set. Each joins as soon
    // as it arrives; spares still on their way are ignored.
    async function fill(list, want) {
      let got = 0;
      let next = 0;
      list = list.filter((p) => !tried.has(p.id));
      while (got < want && chosen.length < MAX_PHOTOS && next < list.length && next < 60) {
        const batch = list.slice(next, next + want - got + 2);
        next += batch.length;
        batch.forEach((p) => tried.add(p.id));
        await new Promise((resolve) => {
          let left = batch.length;
          batch.forEach((p) => loadImage(cardImages(p))
            .then((src) => {
              if (got < want && chosen.length < MAX_PHOTOS) { got++; chosen.push({ src, photo: p }); onPicture(chosen); }
            }, () => {})
            .then(() => { left--; if (!left || got >= want) resolve(); }));
        });
      }
    }

    const groups = SOURCES[name].groups;
    if (groups) {
      // An equal share from each group, loaded side by side.
      const share = Math.floor(MAX_PHOTOS / groups.length);
      await Promise.all(groups.map((g) => fill(order.filter(g), share)));
    }
    // Then whatever's still missing (say, a group's site was down) from any.
    await fill(order, MAX_PHOTOS - chosen.length);
    if (chosen.length < MAX_PHOTOS) throw new Error("pictures didn't load");
    chosen.forEach((c) => recent.add(c.photo.id));
    // Forget the oldest once most of the pictures have been seen.
    const keep = Math.max(MAX_PHOTOS, pool.length - MAX_PHOTOS * 2);
    while (recent.size > keep) recent.delete(recent.values().next().value);
    return chosen;
  }

  // ---------- Photos to lay the cards on ----------
  /** Up to 12 Unsplash photos, starting with one from each kind of scenery.
   *  Very wide or tall ones are left out: they'd blur when they fill a screen. */
  async function tablePhotos(name) {
    const fits = (p) => p.source === "unsplash" && p.w / p.h > 0.6 && p.w / p.h < 1.9;
    const list = shuffle((await getPool(name)).filter(fits));
    const lead = [...new Map(list.map((p) => [p.cat.slug, p])).values()];
    return [...lead, ...list.filter((p) => !lead.includes(p))].slice(0, 12);
  }

  /** The file for one picture at card size, once it has loaded. */
  const cardFile = (p) => loadImage(cardImages(p));

  /** An Unsplash photo no larger than `size` pixels on its longer side. */
  function sized(p, size) {
    return `${p.raw}${p.raw.includes("?") ? "&" : "?"}w=${size}&h=${size}&fit=max&q=80&auto=format`;
  }

  // ---------- Credits (Unsplash and NASA ask for these) ----------
  function link(text, href) {
    const a = document.createElement("a");
    a.textContent = text;
    a.href = href;
    a.target = "_blank";
    a.rel = "noopener";
    return a;
  }

  /** "Photo by Name on Unsplash", or "Image: Name · NASA …", with their links. */
  function creditLine(p) {
    const frag = document.createDocumentFragment();
    if (p.source === "nasa") {
      frag.append(`Image: ${p.name} · `, link(p.via, p.profile));
    } else {
      frag.append("Photo by ", link(p.name, withUTM(p.profile)), " on ", link("Unsplash", withUTM(p.page)));
    }
    return frag;
  }

  function mapsURL(l) {
    const q = l.lat != null ? `${l.lat.toFixed(6)},${l.lng.toFixed(6)}` : l.name;
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
  }

  const pageOf = (p) => withUTM(p.page);

  const api = { SIZE: MAX_PHOTOS, loadSet, getPool, tablePhotos, cardFile, sized, checkPhoto, link, pageOf, creditLine, mapsURL };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else globalThis.Pictures = api;
})();
