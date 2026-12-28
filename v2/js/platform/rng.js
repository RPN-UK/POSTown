// Seeded random numbers: mulberry32 exactly as GDD 8.21. Pure: runs in the browser and in node.
// The state is a signed 32-bit number on a holder object (the run state), so a reload never re-rolls an outcome.
(function (PT) {
  'use strict';
  const hash = str => {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h | 0;
  };
  function next(holder) {
    holder.rng = (holder.rng + 0x6D2B79F5) | 0;
    const a = holder.rng;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const pick = (holder, list) => list[Math.floor(next(holder) * list.length)];
  function shuffle(holder, list) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(next(holder) * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  // weight: a function item -> number (zero or less means never)
  function weighted(holder, list, weight) {
    const w = list.map(x => Math.max(0, weight(x))), sum = w.reduce((a, b) => a + b, 0);
    if (!sum) return undefined;
    let r = next(holder) * sum;
    for (let i = 0; i < list.length; i++) { r -= w[i]; if (r < 0) return list[i]; }
    return list[list.length - 1];
  }
  PT.rng = Object.freeze({
    seed: s => (typeof s === 'number' ? s | 0 : hash(String(s))),
    next, pick, shuffle, weighted,
    int: (h, lo, hi) => lo + Math.floor(next(h) * (hi - lo + 1)),
    range: (h, lo, hi) => lo + next(h) * (hi - lo),
    chance: (h, p) => next(h) < p,
  });
})(globalThis.PT || (globalThis.PT = {}));
