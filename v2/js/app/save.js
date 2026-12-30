// PT.save: the one writer, over PT.store (docs/ARCHITECTURE.md section 11.1, GDD 18.2).
// Holds the save in memory and writes it after every change. A broken or newer save is never written over
// until Start fresh. Dev scenarios switch storage off for the rest of the page (memoryOnly).
(function (PT) {
  'use strict';
  const RUNS_KEPT = 10, LEVELS = ['easy', 'normal', 'hard'];
  const SHUT = ['broken', 'newer'];
  let data = null, status = 'new', memory = false, failed = false;

  const ensure = () => data || (data = PT.store.blank());

  // false when nothing reached storage
  function write() {
    if (memory) return true;
    if (status === 'blocked' || SHUT.includes(status)) return false;
    failed = !PT.store.write(ensure());
    if (!failed) status = 'ok';
    return !failed;
  }

  function load() {
    failed = false;
    if (memory) {
      data = PT.store.blank();
      status = 'new';
      return { status, data };
    }
    const found = PT.store.read();
    data = found.data;
    status = found.status;
    if (status === 'new' && !PT.store.probe()) status = 'blocked';
    return { status, data };
  }

  // Settings reach the parts that act on them. Never unlocks audio: nothing may sound before a touch.
  function apply(settings) {
    const s = settings || ensure().settings;
    PT.audio.setEnabled(s.sound);
    PT.haptics.enabled = s.vibrate;
    const root = globalThis.document && document.documentElement;
    if (!root || PT.flags.still) return;
    if (s.motion === 'auto') delete root.dataset.motion;
    else root.dataset.motion = s.motion === 'on' ? 'reduce' : 'full';
  }

  const bool = v => v === true || v === 'on';
  const motion = v => (v === true ? 'on' : v === false ? 'off' : ['auto', 'on', 'off'].includes(v) ? v : 'auto');

  function settings(patch) {
    const s = ensure().settings;
    if (patch.sound !== undefined) s.sound = bool(patch.sound);
    if (patch.vibrate !== undefined) s.vibrate = bool(patch.vibrate);
    if (patch.motion !== undefined) s.motion = motion(patch.motion);
    apply(s);
    if (patch.sound !== undefined && s.sound) PT.audio.unlock();
    write();
    return s;
  }

  function run(state) {
    ensure().run = state || null;
    return write();
  }

  function seen(key) {
    if (ensure().meta.seen[key]) return true;
    data.meta.seen[key] = true;
    return write();
  }

  // Records a finished run once: the last 10 runs, endings seen and stars by difficulty.
  function finish(state) {
    if (!state || !state.over || state.over.recorded) return state;
    const { meta } = ensure(), over = state.over;
    const level = LEVELS.includes(state.difficulty) ? state.difficulty : 'normal';
    const town = state.town || 'high';
    const row = { week: over.week, ending: over.ending, grade: over.grade, difficulty: level, shops: over.shops, town };
    meta.runs = [...meta.runs, row].slice(-RUNS_KEPT);
    // a win opens the next town
    const won = ['legend', 'independent'].includes(over.ending);
    if (won && !(meta.towns || []).includes(town)) meta.towns = [...(meta.towns || []), town];
    // your company is the one that has won the most towns (GDD 28)
    if (won) {
      const next = { ...PT.sim.carry(state), difficulty: level }, size = c => Object.keys(c.company.pays).length;
      if (!meta.company || !meta.company.company || size(next) >= size(meta.company)) meta.company = next;
    }
    if (!meta.endings.includes(over.ending)) meta.endings.push(over.ending);
    for (const star of over.stars || []) if (!meta.stars[level].includes(star)) meta.stars[level].push(star);
    const done = { ...state, over: { ...over, recorded: true } };
    data.run = done;
    write();
    return done;
  }

  // The player's choice. Sound and motion choices survive it.
  function startFresh() {
    const kept = ensure().settings;
    data = PT.store.blank();
    data.settings = { ...kept };
    failed = false;
    if (memory) { status = 'new'; return true; }
    if (!PT.store.startFresh()) { status = 'blocked'; return false; }
    status = 'ok';
    return write();
  }

  // Every change is written as it happens, so this only retries a write that failed. Writing again when nothing
  // failed would let an old tab left open put its stale game over a newer one as it closes.
  function flush() {
    if (failed) write();
  }

  // A run the engine cannot read is treated like a broken save: left alone until Start fresh.
  function quarantine() {
    status = 'broken';
    const kept = ensure().settings;
    data = PT.store.blank();
    data.settings = kept;
  }

  PT.save = Object.freeze({
    load, run, settings, seen, finish, startFresh, flush, apply, quarantine,
    data: ensure,
    status: () => status,
    persistent: () => status !== 'blocked' && !failed,
    memoryOnly() { memory = true; },
    memory: () => memory,
  });
})(globalThis.PT || (globalThis.PT = {}));
