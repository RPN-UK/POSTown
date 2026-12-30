// The app's own rules, with no page and no storage, so node can test them (docs/ARCHITECTURE.md section 11.2):
// which panel is home, how a new run starts, what a tutorial lock says, and what an action leaves behind.
(function (PT) {
  'use strict';
  // the routes that are menus: they work while an animation runs, and leaving them returns to it
  const MENUS = Object.freeze(['menu', 'settings', 'howto', 'record', 'about', 'confirm']);
  // beats at which the numbers at the top move
  const HUD_BEATS = Object.freeze(['coins', 'rip', 'notes', 'scaffold', 'hire', 'cafe', 'crown', 'bigWon']);

  const unfinished = run => !!run && run.phase !== 'over';
  const firstEver = meta => meta.runs.length === 0;

  // the panel shown when nothing else is open
  function home(run, ui) {
    if (!run) return 'idle';
    if (ui.moments && ui.moments.length && run.phase !== 'over') return 'moment';
    if (run.review && !ui.reviewSeen && run.phase !== 'plan') return 'review';
    if (run.recap) return 'recap';
    if (run.card && !ui.parked && run.phase === 'plan') return 'card';
    return 'idle';
  }

  // Run 1 is always Normal. A player who has skipped or finished the help does not get it again.
  function firstRun(seed, meta) {
    let run = PT.sim.newRun({ seed, difficulty: 'normal', run1: true });
    if (meta.seen.tutorial) {
      const r = PT.sim.apply(run, { type: 'skipHelp' });
      if (r.ok) run = r.state;
    }
    return run;
  }
  const laterRun = (seed, difficulty, town, company) => PT.sim.newRun({ seed, difficulty, run1: false, town, company });
  // your company, if it would open this town next: a run there is an expansion, not a fresh start (GDD 28)
  const companyFor = (meta, town) => (PT.sim.expandTo(meta.company) === town ? meta.company : undefined);
  // the run that expands your company, or null with no company or no town left
  const expandRun = (seed, meta) => {
    const town = PT.sim.expandTo(meta.company);
    return town ? laterRun(seed, meta.company.difficulty || 'normal', town, meta.company) : null;
  };
  // the town last played is chosen already, or the one that winning it opened
  function lastTown(meta) {
    const last = meta.runs[meta.runs.length - 1], order = PT.towns.ORDER, mine = PT.sim.expandTo(meta.company);
    if (mine && PT.towns.open(meta, PT.flags.towns).includes(mine)) return mine;
    const town = (last && last.town) || order[0], open = PT.towns.open(meta, PT.flags.towns);
    const next = order[order.indexOf(town) + 1];
    return last && ['legend', 'independent'].includes(last.ending) && open.includes(next) ? next : town;
  }

  // the difficulty last played is chosen already
  const lastDifficulty = meta => (meta.runs.length ? meta.runs[meta.runs.length - 1].difficulty : 'normal');

  const clockSeed = () => (PT.flags.seed === null ? Date.now() % 2147483647 : PT.flags.seed);

  // the words of a tutorial lock on this target, or null. Asked of the engine so the two can never disagree.
  function locked(run, target) {
    const action = target.type === 'shop' ? { type: 'pitch', shop: target.i, word: 'drops' } : { type: 'cafe' };
    const r = PT.sim.check(run, action);
    return !r.ok && (r.code === 'rosaFirst' || r.code === 'tonyFirst') ? r.reason : null;
  }

  const kind = e => e.type || e.k || '';
  const reachedFirst = events => events.some(e => kind(e) === 'rank' && e.rank === 1);
  // the shop a pitch was about, with what happened; before = the view it was made from, for the hearts that decided it
  // only a guided pitch is a sum of hearts; a visit was a chance, and has no sum to play out
  const result = (action, events, before) => {
    const done = events.find(e => e.type === 'signed' || e.type === 'refused');
    const shop = done ? done.shop : action.shop, at = before && before.pv && before.pv.shops[shop];
    const sum = at && action.type === 'pitch' ? { you: at.yours + (action.cut ? 2 : 1), them: at.theirs, gold: at.gold } : null;
    return { shop, events, sum };
  };
  // the moments worth stopping for, from the run before and after an action (GDD 8.18, 10)
  function moments(was, now, events) {
    if (now.phase === 'over') return [];
    const out = events.filter(e => kind(e) === 'knockout').map(e => ({ k: 'knockout', r: e.r }));
    if (now.cafe && !was.cafe) out.push({ k: 'cafe' });
    if (now.crown > 0 && !was.crown) out.push({ k: 'crown' });
    if (was.crown > 0 && !now.crown) out.push({ k: 'crownLost' });
    return out;
  }

  PT.flow = Object.freeze({
    MENUS, HUD_BEATS, unfinished, firstEver, home, firstRun, laterRun, companyFor, expandRun,
    lastDifficulty, lastTown, clockSeed, locked, kind, reachedFirst,
    result, moments, whole: run => PT.whole(run),
  });
})(globalThis.PT || (globalThis.PT = {}));
