// Keeps the game working offline after it's added to the Home Screen.
// Every file comes from one saved set, so old and new files are never mixed.
// A new version number below makes the browser save a whole new set in the
// background; the game uses it from the next time it's opened.
const CACHE = "bearcat-cards-v15";
const FILES = [
  "./",
  "index.html",
  "styles.css",
  "app.js",
  "solitaire.css",
  "cards.css",
  "cards.js",
  "solitaire-engine.js",
  "solo-engines.js",
  "gin-engine.js",
  "blackjack-engine.js",
  "hearts-engine.js",
  "cribbage-engine.js",
  "poker-engine.js",
  "table.js",
  "solitaire.js",
  "versus.css",
  "versus.js",
  "pictures.js",
  "jazz.js",
  "zen-sound.js",
  "music.js",
  "sounds.js",
  "look.js",
  "my-pictures.js",
  "games.js",
  "ui.js",
  "manifest.webmanifest",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/back.svg",
  "icons/apple-touch-icon.png"
];

self.addEventListener("install", (event) => {
  // "reload" skips the browser's own short-term cache, so the saved copies
  // are the new version's files.
  event.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: "reload" }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("bearcat-cards-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  event.respondWith(caches.open(CACHE)
    .then((cache) => cache.match(req, { ignoreSearch: true }))
    .then((saved) => saved || fetch(req)));
});
