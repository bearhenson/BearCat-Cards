/* The sounds of the cards: shuffling, dealing, turning, landing and winning.
   Made as they play, like the music, so there are no sound files.

     Sounds.play("shuffle");  // "deal", "flip", "move", "peg", "cheer" or "win"
     Sounds.on = false;       // remembered
*/
(() => {
  "use strict";

  let on = UI.load("sounds") !== "off";
  let ctx = null, out = null, noise = null, last = 0;

  function audio() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!on || !AC || document.hidden) return null;
    if (!ctx) {
      ctx = new AC();
      out = ctx.createDynamicsCompressor(); // a pile of cards at once stays gentle
      out.connect(ctx.destination);
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (ctx.state !== "running") ctx.resume().catch(() => {});
    return ctx;
  }

  /** Swells to `peak` and dies away. */
  function envelope(t, peak, attack, length) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + length);
    g.connect(out);
    return g;
  }
  /** Paper: a short breath of noise around one pitch. */
  function paper(t, freq, peak, length, attack = 0.003, to = freq) {
    const src = ctx.createBufferSource(), filter = ctx.createBiquadFilter();
    src.buffer = noise;
    filter.type = "bandpass";
    filter.Q.value = 0.8;
    filter.frequency.setValueAtTime(freq, t);
    filter.frequency.exponentialRampToValueAtTime(to, t + length);
    src.connect(filter).connect(envelope(t, peak, attack, length));
    src.start(t, Math.random() * 0.5, length + 0.02);
  }
  function tone(t, freq, peak, length, type = "sine", to = freq) {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    o.frequency.exponentialRampToValueAtTime(to, t + length);
    o.connect(envelope(t, peak, 0.006, length));
    o.start(t);
    o.stop(t + length + 0.02);
  }
  const bell = (t, freq, peak, length) => { tone(t, freq, peak, length); tone(t, freq * 2.01, peak * 0.25, length * 0.5); };
  const vary = (n) => n * (0.88 + Math.random() * 0.24); // no two cards sound the same

  const SOUNDS = {
    // Two halves riffled together, faster and faster, then squared up.
    shuffle(t) {
      for (let i = 0; i < 26; i++) paper(t + 0.36 * Math.sqrt(i / 26), vary(2600), 0.1 + 0.12 * Math.random(), 0.028);
      paper(t + 0.36, 900, 0.22, 0.13, 0.05, 2600);
      tone(t + 0.47, 170, 0.22, 0.06, "sine", 90);
    },
    deal(t) { paper(t, vary(3400), 0.26, 0.055, 0.008, 1700); },
    flip(t) { paper(t, vary(1500), 0.24, 0.07, 0.02, 4200); paper(t + 0.07, vary(2600), 0.42, 0.035); },
    move(t) { paper(t, vary(1300), 0.13, 0.12, 0.04, 2300); paper(t + 0.11, vary(1900), 0.4, 0.04); tone(t + 0.11, vary(150), 0.2, 0.06, "sine", 80); },
    peg(t) { tone(t, vary(820), 0.22, 0.06, "triangle", 420); paper(t, 2200, 0.2, 0.02); },
    cheer(t) { [659, 880, 1319].forEach((f, i) => bell(t + i * 0.08, f, 0.13, 0.5)); },
    // A little fanfare, a big chord, and sparkles over the top.
    win(t) {
      [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(t + [0, 0.13, 0.26, 0.39, 0.6, 0.73][i], f, 0.16, 0.26, "triangle"));
      [262, 523, 659, 784, 1047, 1319].forEach((f) => tone(t + 0.9, f, 0.1, 1.9, "triangle"));
      for (let i = 0; i < 16; i++) bell(t + 1 + i * 0.1 + Math.random() * 0.05, [1047, 1319, 1568, 2093, 2637][Math.floor(Math.random() * 5)], 0.05, 0.6);
    },
  };

  globalThis.Sounds = {
    get on() { return on; },
    set on(v) { on = v; UI.save("sounds", v ? "on" : "off"); },
    play(name, delay = 0) {
      if (!audio()) return;
      const t = ctx.currentTime + delay;
      if (name === "move" && t - last < 0.05) return; // cards landing together are one sound
      if (name === "move") last = t;
      SOUNDS[name](t);
    },
  };
})();
