// All sound is synthesised: short effects and a very quiet ambience. No music, no files (GDD 17.1).
// Nothing is created before unlock(), which the app calls on the first touch. ?mute=1 forces silence.
(function (PT) {
  'use strict';
  let ctx = null, master = null, white = null, bed = null, enabled = true, wantBed = false;
  const forced = () => !!(PT.flags && PT.flags.mute);

  function buffer() {
    if (white) return white;
    white = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = white.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return white;
  }
  // 5 ms attack, exponential release
  function envelope(t, dur, gain) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    g.connect(master);
    return g;
  }
  function tone(freq, t, dur, { type = 'sine', gain = 0.2, to = 0, low = 0 } = {}) {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    let out = o;
    if (low) {
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass'; f.frequency.value = low;
      o.connect(f); out = f;
    }
    out.connect(envelope(t, dur, gain));
    o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(t, dur, { gain = 0.12, freq = 1500, q = 0.8, to = 0 } = {}) {
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter();
    src.buffer = buffer(); f.type = 'bandpass'; f.Q.value = q;
    f.frequency.setValueAtTime(freq, t);
    if (to) f.frequency.exponentialRampToValueAtTime(to, t + dur);
    src.connect(f); f.connect(envelope(t, dur, gain));
    src.start(t); src.stop(t + dur + 0.02);
  }
  // notes one after another: k is the pitch multiplier
  const run = (t, k, freqs, step, dur, opts) => freqs.forEach((f, i) => tone(f * k, t + i * step, dur, opts));
  const TRI = { type: 'triangle', gain: 0.16 }, SINE = { gain: 0.14 };
  const MOTIF = { jack: [523, 784], omar: [392, 523], mia: [659, 880], dan: [440, 587] };

  const CUES = {
    tap: (t, k) => tone(420 * k, t, 0.04, { type: 'triangle', gain: 0.14, to: 300 * k }),
    coin: (t, k) => run(t, k, [988, 1319], 0.06, 0.06, TRI),
    stamp: t => noise(t, 0.03, { gain: 0.4, freq: 900 }),
    bell: (t, k) => [784, 1568, 2352].forEach((f, i) => tone(f * k, t, 0.7, { gain: 0.13 / (i + 1) })),
    lose: (t, k) => run(t, k, [392, 294], 0.16, 0.24, SINE),
    wrong: (t, k) => run(t, k, [220, 165], 0.14, 0.22, { gain: 0.2 }),
    alarm: (t, k) => run(t, k, [220, 220], 0.18, 0.14, { type: 'square', gain: 0.12, low: 600 }),
    chime: (t, k) => run(t, k, [660, 880], 0.09, 0.2, SINE),
    fanfare: (t, k) => run(t, k, [523, 659, 784, 1047], 0.15, 0.3, TRI),
    short: (t, k) => run(t, k, [523, 784, 1047], 0.1, 0.18, TRI),
    rise: (t, k) => run(t, k, [392, 494, 587, 784], 0.09, 0.16, TRI),
    fall: (t, k) => tone(392 * k, t, 0.9, { gain: 0.14, to: 165 * k }),
    thud: (t, k) => tone(110 * k, t, 0.12, { gain: 0.3 }),
    low: (t, k) => tone(196 * k, t, 0.24, { gain: 0.18 }),
    tick: (t, k) => tone(1600 * k, t + 0.04, 0.03, { type: 'triangle', gain: 0.12 }),
    noise: t => noise(t, 0.25, { gain: 0.14, freq: 1200 }),
    swoosh: t => noise(t, 0.3, { gain: 0.14, freq: 500, to: 2400 }),
    rip: t => noise(t, 0.16, { gain: 0.2, freq: 2600, q: 0.5 }),
    flick: t => noise(t, 0.07, { gain: 0.12, freq: 3200 }),
    hammer: (t, k) => [0, 0.11, 0.22].forEach(d => { noise(t + d, 0.04, { gain: 0.2, freq: 700 }); tone(160 * k, t + d, 0.06, TRI); }),
    blip: (t, k) => tone(520 * k, t, 0.09, { type: 'triangle', gain: 0.12, to: 880 * k }),
    drawer: (t, k) => { noise(t, 0.15, { gain: 0.12, freq: 600 }); run(t + 0.1, k, [1175, 1568], 0.07, 0.12, TRI); },
    crash: t => { noise(t, 0.4, { gain: 0.24, freq: 900, q: 0.4 }); tone(90, t, 0.3, { gain: 0.24 }); },
    motif: (t, k, { who }) => run(t, k, MOTIF[who] || MOTIF.jack, 0.13, 0.2, TRI),
    note: (t, k, { step = 1 }) => tone([523, 659, 784][Math.min(2, Math.max(0, step - 1))] * k, t, 0.3, TRI),
  };

  function startBed() {
    if (!ctx || bed) return;
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = buffer(); src.loop = true; f.type = 'lowpass'; f.frequency.value = 420;
    g.gain.setValueAtTime(0.0001, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.018, ctx.currentTime + 1);
    src.connect(f); f.connect(g); g.connect(master); src.start();
    bed = src;
  }
  const stopBed = () => { if (bed) bed.stop(); bed = null; };
  const onVisibility = () => { if (document.hidden) ctx.suspend(); else if (enabled) ctx.resume(); };

  function unlock() {
    if (forced() || !enabled) return false;
    if (!ctx) {
      const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      const comp = ctx.createDynamicsCompressor();
      comp.connect(ctx.destination);
      master = ctx.createGain(); master.gain.value = 0.9; master.connect(comp);
      document.addEventListener('visibilitychange', onVisibility);
      if (wantBed) startBed();
    }
    if (ctx.state === 'suspended' && !document.hidden) ctx.resume();
    return true;
  }

  PT.audio = Object.freeze({
    names: Object.freeze(Object.keys(CUES)),
    get muted() { return forced() || !enabled; },
    unlock,
    setEnabled(on) {
      enabled = !!on;
      if (!ctx) return;
      if (enabled && !document.hidden) ctx.resume(); else ctx.suspend();
    },
    play(name, { semitones = 0, step, who } = {}) {
      if (!ctx || forced() || !enabled || !CUES[name] || document.hidden) return;
      const k = Math.pow(2, semitones / 12) * (0.97 + Math.random() * 0.06);
      CUES[name](ctx.currentTime + 0.005, k, { step, who });
    },
    ambience(on) {
      wantBed = !!on;
      if (wantBed) startBed(); else stopBed();
    },
  });
})(globalThis.PT || (globalThis.PT = {}));
