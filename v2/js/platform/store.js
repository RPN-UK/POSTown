// The one save: key postown2_save_v1 (GDD 18.2, 19.2a). Never another key, never clears storage.
// A newer or broken save is left exactly as it is until the player presses Start fresh.
// Only js/app/save.js writes through this. Pure enough to test in node.
(function (PT) {
  'use strict';
  const KEY = 'postown2_save_v1', SCHEMA = 1;
  const MIGRATIONS = {}; // schema n -> function (save) returning the same save in schema n + 1
  const LEVELS = ['easy', 'normal', 'hard'], PHASES = ['plan', 'recap', 'over'], MOTION = ['auto', 'on', 'off'];
  const storage = () => { try { return globalThis.localStorage || null; } catch (e) { return null; } };
  const blank = () => ({
    schema: SCHEMA,
    settings: { sound: true, vibrate: true, motion: 'auto' },
    meta: { stars: { easy: [], normal: [], hard: [] }, endings: [], runs: [], seen: {} },
    run: null,
  });

  const isObj = x => !!x && typeof x === 'object' && !Array.isArray(x);
  const runOk = r => r === null || (isObj(r) && Number.isInteger(r.week) && Number.isInteger(r.rng) && Number.isFinite(r.cash)
    && PHASES.includes(r.phase) && Array.isArray(r.shops) && r.shops.length === 16 && r.shops.every(isObj));
  function fieldsOk({ settings, meta, run }) {
    if (!isObj(settings) || typeof settings.sound !== 'boolean' || typeof settings.vibrate !== 'boolean') return false;
    if (!MOTION.includes(settings.motion)) return false;
    if (!isObj(meta) || !isObj(meta.seen) || !isObj(meta.stars) || !LEVELS.every(l => Array.isArray(meta.stars[l]))) return false;
    if (meta.towns !== undefined && !Array.isArray(meta.towns)) return false;
    return Array.isArray(meta.endings) && Array.isArray(meta.runs) && meta.runs.every(isObj) && runOk(run);
  }
  // -> { status: 'ok' | 'broken' | 'newer', data when ok }
  function open(data) {
    if (!isObj(data) || !Number.isInteger(data.schema) || data.schema < 1) return { status: 'broken' };
    if (data.schema > SCHEMA) return { status: 'newer' };
    let d = data;
    while (d.schema < SCHEMA) {
      if (!MIGRATIONS[d.schema]) return { status: 'broken' };
      d = MIGRATIONS[d.schema](d);
    }
    return fieldsOk(d) ? { status: 'ok', data: d } : { status: 'broken' };
  }
  function parse(raw) {
    try { return open(JSON.parse(raw)); } catch (e) { return { status: 'broken' }; }
  }

  // -> { status: 'new' | 'ok' | 'broken' | 'newer' | 'blocked', data } ; data is blank unless the status is ok
  function read() {
    const s = storage();
    if (!s) return { status: 'blocked', data: blank() };
    try {
      const raw = s.getItem(KEY);
      if (raw === null) return { status: 'new', data: blank() };
      const found = parse(raw);
      return { status: found.status, data: found.data || blank() };
    } catch (e) { return { status: 'blocked', data: blank() }; }
  }
  // Can this browser keep anything? Uses only our key, and leaves it as it was.
  function probe() {
    const s = storage();
    if (!s) return false;
    try {
      if (s.getItem(KEY) !== null) return true;
      s.setItem(KEY, JSON.stringify(blank()));
      s.removeItem(KEY);
      return true;
    } catch (e) { return false; }
  }
  // false when nothing was written: storage blocked or full, a save we must not touch, or one we could not read back
  function write(save) {
    const s = storage();
    if (!s || open(save).status !== 'ok') return false;
    try {
      const raw = s.getItem(KEY);
      if (raw !== null && parse(raw).status !== 'ok') return false;
      s.setItem(KEY, JSON.stringify(save));
      return true;
    } catch (e) { return false; }
  }
  // The player's choice, and the only way past a save we could not read.
  function startFresh() {
    const s = storage();
    if (!s) return false;
    try { s.setItem(KEY, JSON.stringify(blank())); return true; } catch (e) { return false; }
  }

  PT.store = Object.freeze({ KEY, SCHEMA, blank, check: data => open(data).status, read, probe, write, startFresh });
})(globalThis.PT || (globalThis.PT = {}));
