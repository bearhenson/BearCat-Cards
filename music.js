/* Background music: Rattle's jazz (jazz.js) mixed with the calming sounds of
   Pale Blue's Zen mode (zen-sound.js). Everything is made in the browser as
   it plays, so there are no music files and it works offline.

     Music.choose("rainy");   // call it from a tap; "off" stops
     Music.volume = 0.5;      // 0 to 1
*/
(() => {
  "use strict";

  // jazz: a Rattle track and its speed here, a little slower than in Rattle.
  // zen: up to two Pale Blue sounds, and how loud each one is (0 to 1).
  const MIXES = {
    rainy: { name: "Rainy Lounge", about: "slow jazz, gentle rain", emoji: "🌧️", jazz: ["lounge", 72], zen: { rain: 0.4 } },
    seaside: { name: "Seaside Bossa", about: "guitar, flute, waves", emoji: "🌊", jazz: ["bossa", 104], zen: { ocean: 0.45 } },
    garden: { name: "Garden Lo‑fi", about: "mellow beats, birdsong", emoji: "🌿", zen: { lofi: 0.65, birds: 0.5 } },
    morning: { name: "Morning Bebop", about: "lively jazz, birdsong", emoji: "🎷", jazz: ["bebop", 132], zen: { birds: 0.38 } },
    still: { name: "Still Water", about: "soft tones, slow waves", emoji: "🧘", zen: { tones: 0.55, ocean: 0.4 } },
  };

  function load(key) { try { return localStorage.getItem("bearcat-" + key); } catch { return null; } }
  function save(key, value) { try { localStorage.setItem("bearcat-" + key, value); } catch { /* private mode etc. */ } }

  let mix = Object.hasOwn(MIXES, load("music") ?? "") ? load("music") : "off";
  let volume = load("volume") === null ? 0.6 : Math.min(1, Math.max(0, Number(load("volume")) || 0));
  let ctx = null, master = null, layers = null, playing = null, resting = 0;

  function setUp() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    // iPhone and iPad: play even when the ring switch is on silent.
    try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch { /* older Safari */ }
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = volume;
    master.connect(ctx.destination);
    // Two players for the Zen sounds.
    layers = (ctx.audioWorklet ? ctx.audioWorklet.addModule("zen-sound.js").then(() => [0, 1].map(() => {
      const node = new AudioWorkletNode(ctx, "zen-sound", { numberOfInputs: 0, outputChannelCount: [2] });
      node.connect(master);
      return node;
    })) : Promise.reject(new Error("no worklet"))).catch(plainLayers).catch(() => []);
    return true;
  }

  /** The same two players for a page that isn't https or localhost (a phone
   *  trying the game over Wi-Fi), where browsers leave worklets out. */
  async function plainLayers() {
    const code = await (await fetch("zen-sound.js")).text();
    let Zen;
    new Function("AudioWorkletProcessor", "registerProcessor", "sampleRate", code)(class { port = {}; }, (_, Kind) => { Zen = Kind; }, ctx.sampleRate);
    return [0, 1].map(() => {
      const zen = new Zen(), node = ctx.createScriptProcessor(4096, 1, 2);
      node.onaudioprocess = ({ outputBuffer: out }) => zen.process(null, [[out.getChannelData(0), out.getChannelData(1)]]);
      node.connect(master);
      return { node, port: { postMessage: (data) => zen.port.onmessage({ data }) } };
    });
  }

  /** Makes what's playing match what's wanted: nothing while the page is hidden. */
  async function sync() {
    const want = document.hidden || mix === "off" ? null : mix;
    if (!want && !playing) return;
    if (want && !ctx && !setUp()) return;
    clearTimeout(resting);
    if (want && ctx.state !== "running") ctx.resume().catch(() => {});
    if (want === playing) return;
    playing = want;
    const { jazz, zen = {} } = MIXES[want] || {};
    if (jazz) Jazz.play(ctx, master, ...jazz);
    else Jazz.stop();
    if (!want) resting = setTimeout(() => ctx.suspend(), document.hidden ? 0 : 2000); // after the fade
    const nodes = await layers;
    if (playing !== want) return; // changed again meanwhile
    const sounds = Object.entries(zen);
    nodes.forEach((node, i) => node.port.postMessage(sounds[i] ? { sound: sounds[i][0], volume: sounds[i][1] } : { volume: 0 }));
  }

  // Browsers only start sound after a tap, click or key, so music remembered
  // from last time waits for the first one.
  for (const type of ["pointerup", "click", "keydown"]) addEventListener(type, () => sync(), true);
  document.addEventListener("visibilitychange", () => sync());

  globalThis.Music = {
    MIXES,
    get mix() { return mix; },
    choose(id) { mix = id; save("music", id); sync(); },
    get volume() { return volume; },
    set volume(v) {
      volume = v;
      save("volume", String(v));
      master?.gain.setTargetAtTime(v, ctx.currentTime, 0.05);
    },
  };
})();
