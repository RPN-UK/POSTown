// ?dev=1&state=<name> on localhost: jump to any state (docs/ARCHITECTURE.md section 12). Once a scenario
// loads, the page never writes storage. &safe=1 fakes a notch and a home bar. Also PT.dev.list() / .load(name).
(function (PT) {
  'use strict';
  const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$|\.localhost$/;
  const query = () => (globalThis.location && globalThis.location.search) || '';
  const active = () => !!PT.flags.dev && LOCAL.test((globalThis.location && location.hostname) || '');

  // shops of run 1 by index: rows are Station Road, High Street, Market Row, Mill Lane
  const PANTRY = 0, CRUMB = 1, BOOKS = 3, KETTLE = 4, HOTEL = 5, SPOKE = 7, GREENLEAF = 8, PAWS = 10, FRYDAY = 11;
  const ROSA = 12, TONY = 13, PATEL = 14, BLOOM = 15;
  const CARDS = ['outage', 'sameday', 'rates', 'fraud', 'weekend', 'reader', 'audit', 'advance', 'cafe', 'baker', 'review', 'tribune',
    'ships', 'suit', 'market', 'firsthire', 'seed', 'seriesA', 'envelope', 'outageGood'];
  const ENDINGS = ['legend', 'independent', 'time', 'sold', 'broke', 'board', 'rival'];

  // ---------- making a state ----------
  const newRun = (help = false) => {
    const run = PT.sim.newRun({ seed: 7, difficulty: 'normal', run1: true });
    if (!help) run.tut = { step: 0, off: true };
    return run;
  };
  function own(run, i, hearts = 2, more) {
    Object.assign(run.shops[i], { owner: 'you', hearts, since: run.week, wonWeek: run.week, shutUntil: 0, greyed: [], ...more });
  }
  const give = (run, owner, list, hearts = 2) => list.forEach(i => Object.assign(run.shops[i], { owner, hearts, addon: false }));
  // a quiet week: no plans, no notices, two visits
  function at(week, cash = 3000) {
    const run = newRun();
    Object.assign(run, { week, cash, plans: [], notices: [], card: null, prop: null, visits: 2 });
    return run;
  }
  // Mill Lane: two or three shops of yours
  function mill(week, cash) {
    const run = at(week, cash);
    own(run, ROSA, 2);
    own(run, TONY, 2);
    return run;
  }
  const build = (run, ...features) => {
    for (const f of features) if (!run.built[f]) { run.built[f] = true; run.nBuilt++; }
  };
  const plan = (run, r, shop, more) => run.plans.push({ r, shop, ...more });
  function apply(run, action) {
    const done = PT.sim.apply(run, action);
    if (!done.ok) throw new Error(`dev scenario refused ${action.type}: ${done.reason}`);
    return { run: done.state, events: done.events };
  }
  const step = (run, action) => apply(run, action).run;
  const pitch = (run, shop) => ({ type: 'pitch', shop, word: run.shops[shop].worry });
  const wrong = (run, shop) => ({ type: 'pitch', shop, word: PT.shops.WORDS.find(w => w !== run.shops[shop].worry) });
  // a sales visit with the answer given; a guided pitch has already ended
  const answered = (run, action, choice) => step(step(run, action), { type: 'answer', choice: choice || 'b' });
  // the same played out, with the roll fixed one way
  function sold(run, action, yes) {
    const knock = apply(run, action);
    if (!knock.run.sale) return knock;
    const open = step(knock.run, { type: 'answer', choice: 'b' });
    open.sale.odds = yes ? 100 : 0;
    return apply(open, { type: 'close', how: 'ask' });
  }
  const resulted = (i, done) => shop(i, done.run, { ui: { result: { shop: i, events: done.events } } });

  const shop = (i, state, extra) => ({ state, route: { name: 'shop', args: { i } }, extra });
  const panel = (name, state, args, extra) => ({ state, route: { name, args: args || {} }, extra });
  const home = (state, extra) => ({ state, route: null, extra });

  // ---------- the shop panel, every row of GDD 15.8 ----------
  const readyTown = () => mill(2);
  function threatTown() {
    const run = mill(5);
    build(run, 'offline');
    plan(run, 'titan', ROSA, { grudge: 1 });
    return run;
  }
  const said = () => { const run = readyTown(); return sold(run, wrong(run, PATEL), false).run; };
  // a visit part way through: from week 4 a yes is also a promise
  const visit = () => { const run = mill(5); return { run, knock: pitch(run, PATEL) }; };
  const SHOPS = {
    ready: () => shop(PATEL, readyTown()),
    readyRep: () => { const run = readyTown(); plan(run, 'nimbus', PATEL); return shop(PATEL, run); },
    // week 3: from week 4 a shop one heart short can be had at half price
    short: () => shop(PAWS, mill(3)),
    half: () => shop(PAWS, mill(4)),
    waver: () => {
      const run = mill(5);
      build(run, run.shops[CRUMB].need);
      run.shops[CRUMB].waver = run.week;
      return shop(CRUMB, run);
    },
    needs: () => shop(CRUMB, mill(4)),
    shutSaid: () => shop(PATEL, said()),
    shutLost: () => {
      const run = at(5);
      own(run, PATEL, 1);
      own(run, ROSA, 2);
      plan(run, 'titan', PATEL);
      return shop(PATEL, step(step(run, { type: 'endWeek' }), { type: 'nextWeek' }));
    },
    openAgain: () => {
      const run = said();
      Object.assign(run, { week: run.shops[PATEL].shutUntil + 1, plans: [], visits: 2 });
      build(run, run.shops[PATEL].need);
      return shop(PATEL, run);
    },
    yours: () => { const run = at(3); own(run, ROSA, 1); return shop(ROSA, run); },
    yoursTwo: () => shop(TONY, mill(3)),
    yoursFull: () => { const run = mill(6); build(run, 'bookings'); own(run, TONY, 3, { addon: true }); return shop(TONY, run); },
    yoursAdd: () => { const run = mill(6); build(run, 'bookings'); return shop(TONY, run); },
    yoursClosed: () => { const run = mill(6); own(run, TONY, 1, { shutter: 6 }); return shop(TONY, run); },
    threat: () => shop(ROSA, threatTown()),
    threatLost: () => { const run = at(6); own(run, ROSA, 1); plan(run, 'titan', ROSA, { grudge: 1, cut: 1 });
      return shop(ROSA, run); },
    // their shop next door is one you could win now: take it and the rep goes home
    threatNeighbour: () => {
      const run = at(5);
      own(run, ROSA, 2);
      own(run, PATEL, 2);
      give(run, 'nimbus', [BLOOM], 1);
      plan(run, 'nimbus', PATEL);
      return shop(PATEL, run);
    },
    matched: () => shop(ROSA, step(threatTown(), { type: 'match', shop: ROSA })),
    safe: () => { const run = mill(5); plan(run, 'titan', ROSA); return shop(ROSA, run); },
    bigLocked: () => shop(HOTEL, mill(3)),
    bigCourting: () => { const run = mill(8); build(run, 'bookings'); Object.assign(run, { pips: 1, pipWeek: 7 });
      return shop(HOTEL, run); },
    bigYours: () => { const run = mill(8); own(run, HOTEL, 2); run.care = 7; return shop(HOTEL, run); },
    vowShop: () => { const run = mill(6); own(run, TONY, 3, { vow: 'people', due: 6 }); return shop(TONY, run); },
    vowWon: () => { const run = mill(5); return resulted(PATEL, sold(run, pitch(run, PATEL), true)); },
    saleAsk: () => { const v = visit(); return shop(PATEL, step(v.run, v.knock)); },
    saleClose: () => { const v = visit(); return shop(PATEL, answered(v.run, v.knock)); },
    saleNo: () => { const v = visit(); return resulted(PATEL, sold(v.run, v.knock, false)); },
    saleLater: () => { const v = visit(); return shop(PATEL, step(answered(v.run, v.knock), { type: 'close', how: 'later' })); },
  };

  // ---------- the other panels ----------
  function fiveShops(week, cash) {
    const run = mill(week, cash);
    own(run, PATEL, 2);
    own(run, GREENLEAF, 2);
    own(run, SPOKE, 2);
    return run;
  }
  function busyWeek() {
    const run = fiveShops(8);
    run.team = { jack: true };
    plan(run, 'titan', ROSA, { grudge: 1 });
    plan(run, 'flux', PATEL, { next: 1 });
    return run;
  }
  function lockedTown(cash) {
    const run = fiveShops(9, cash);
    run.shops.forEach((x, i) => { if (x.owner !== 'you' && !x.hero) give(run, run.rivals[i % 3], [i], 3); });
    return run;
  }
  const PANELS = {
    cafeShut: () => panel('cafe', fiveShops(8)),
    cafeOpen: () => { const run = fiveShops(8); run.cafe = true; return panel('cafe', run); },
    hqLocked: () => panel('hq', mill(2)),
    hq: () => { const run = fiveShops(6); run.team = { omar: true }; return panel('hq', run); },
    hqDetail: () => panel('hqDetail', fiveShops(6), { kind: 'person', id: 'jack' }),
    hqFeature: () => panel('hqDetail', fiveShops(6), { kind: 'feature', id: 'offline' }),
    money: () => { const run = fiveShops(9); run.team = { jack: true }; return panel('money', run); },
    race: () => panel('race', fiveShops(8)),
    raceOut: () => { const run = fiveShops(12); give(run, 'you', [PAWS, FRYDAY, PATEL]); return panel('race', run); },
    idle: () => home(busyWeek()),
    idleNoVisits: () => { const run = busyWeek(); run.visits = 0; return home(run); },
    idleVow: () => { const run = fiveShops(8); own(run, TONY, 2, { vow: 'people', due: 8 });
      own(run, PATEL, 2, { vow: 'drops', due: 10 }); return home(run); },
    stuck: () => home(lockedTown(4500)),
    stuckPoor: () => home(lockedTown(-500)),
    playback: () => panel('playback', busyWeek(), {}, {
      ui: { playing: { text: PT.t('play.rep', { rival: PT.vm.name.rival('titan'), shop: PT.vm.name.short(busyWeek(), ROSA) }) } },
    }),
    review: () => { const run = fiveShops(5); return home(step(run, { type: 'endWeek' })); },
    recap: () => {
      const run = at(3);
      own(run, ROSA, 1);
      own(run, TONY, 2);
      plan(run, 'titan', ROSA);
      return home(step(run, { type: 'endWeek' }));
    },
    menu: () => panel('menu', mill(2)),
    settings: () => panel('settings', mill(2)),
    howto: () => panel('howto', mill(2)),
    record: () => panel('record', mill(5), {}, { meta: finishedMeta() }),
    about: () => panel('about', mill(2)),
    confirm: () => panel('confirm', mill(5), { kind: 'restart' }),
    confirmSell: () => panel('confirm', card('envelope'), { kind: 'sell' }),
  };

  // ---------- cards ----------
  function card(id) {
    const run = fiveShops(id === 'firsthire' ? 4 : 8, 4000);
    let dealt = id;
    let on = ['sameday', 'rates', 'reader', 'baker'].includes(id) ? ROSA : null;
    if (id === 'fraud') on = GREENLEAF;
    if (id === 'review') on = TONY;
    if (id === 'market') on = BOOKS;
    if (id === 'suit') plan(run, 'titan', ROSA);
    if (id === 'seriesA') {
      own(run, PAWS, 2);
      own(run, BLOOM, 2);
      own(run, KETTLE, 2);
      Object.assign(run, { week: 11, rounds: 1, share: 80 });
    }
    if (id === 'envelope') Object.assign(run, { envelope: true, crownSeen: run.week - 1, crown: 1 });
    if (id === 'outageGood') {
      dealt = 'outage';
      build(run, 'offline');
    }
    // what the engine adds to these cards when it deals them
    const extra = { ships: { feature: 'bookings', rival: 'titan' }, suit: { rival: 'titan' }, outageGood: { good: true } };
    run.card = { id: dealt, shop: on, ...extra[id] };
    run.prop = { id: dealt, shop: on };
    return run;
  }

  // ---------- endings, reached by the engine's own rules ----------
  const star = (run, list) => give(run, 'you', list, 2);
  function winning(funded) {
    const run = at(14, 6000);
    star(run, [ROSA, TONY, PATEL, BLOOM, GREENLEAF, SPOKE, PAWS, FRYDAY, KETTLE]);
    own(run, HOTEL, 2);
    Object.assign(run, { crown: 3, crownSeen: 11, visits: 0, care: 13 });
    // shops that earn enough to win: busy, sold more, and kept a while
    for (const x of run.shops) if (x.owner === 'you') Object.assign(x, { addon: true, busy: true, wonWeek: 1 });
    run.log = [{ week: 8, card: 'baker', choice: 'a', shop: ROSA, r: null }, { week: 9, card: 'envelope', choice: 'never', shop: null }];
    if (funded) Object.assign(run, { rounds: 1, share: 80 });
    return run;
  }
  const END = {
    legend: () => step(winning(true), { type: 'endWeek' }),
    independent: () => step(winning(false), { type: 'endWeek' }),
    time: () => { const run = mill(26); own(run, PATEL, 2); return step(run, { type: 'endWeek' }); },
    sold: () => step(card('envelope'), { type: 'card', choice: 'sell' }),
    broke: () => {
      const run = at(9, -1900);
      run.team = { jack: true, omar: true };
      return step(run, { type: 'endWeek' });
    },
    board: () => {
      const run = at(10);
      own(run, ROSA, 1);
      run.fails = 1;
      return step(run, { type: 'endWeek' });
    },
    rival: () => {
      const run = at(12);
      give(run, 'titan', [PANTRY, CRUMB, 2, BOOKS, 6, SPOKE, GREENLEAF, HOTEL], 3);
      run.rivalCrown = { titan: 3 };
      return step(run, { type: 'endWeek' });
    },
  };

  // ---------- full screens ----------
  const finishedMeta = () => ({
    stars: { easy: [], normal: ['swift'], hard: [] }, endings: ['independent'],
    runs: [{ week: 15, ending: 'independent', grade: 'A', difficulty: 'normal', shops: 11 }], seen: { tutorial: true },
  });
  const welcome = (state, extra) => ({ state, route: null, extra: { screen: 'welcome', ...extra } });
  const over = (ending, seen) => {
    const run = END[ending]();
    run.over.seen = seen;
    run.over.recorded = true;
    return run;
  };
  const SCREENS = {
    welcomeNew: () => welcome(null, { save: { status: 'new' } }),
    welcomeSaved: () => welcome(busyWeek(), { save: { status: 'ok' } }),
    welcomeUnseen: () => welcome(over('independent', false), { save: { status: 'ok' }, meta: finishedMeta() }),
    welcomeFinished: () => welcome(over('independent', true), { save: { status: 'ok' }, meta: finishedMeta() }),
    welcomeBroken: () => welcome(null, { save: { status: 'broken' } }),
    welcomeBlocked: () => welcome(null, { save: { status: 'blocked' } }),
    newGame: () => ({ state: null, route: null, extra: { screen: 'newGame', meta: finishedMeta() } }),
    guide: () => ({ state: null, route: null, extra: { screen: 'guide' } }),
  };

  // ---------- the help, step by step (GDD 14), played with the real rules ----------
  function helpAt(number) {
    let run = newRun(true), result = null, open = null;
    const play = action => {
      const done = action.type === 'pitch' ? sold(run, action, true) : apply(run, action);
      run = done.run;
      return done.events;
    };
    const upTo = n => number >= n;
    if (number === 2) open = ROSA;
    if (upTo(3)) {
      const events = play(pitch(run, ROSA));
      if (number === 3) { result = { shop: ROSA, events }; open = ROSA; }
    }
    if (number === 5) open = TONY;
    if (upTo(6)) play(pitch(run, TONY));
    if (upTo(7)) play({ type: 'endWeek' });
    if (upTo(8)) play({ type: 'nextWeek' });
    // step 10: one visit went elsewhere, so the newest shop still on one heart is pointed at
    if (number === 10) play({ type: 'look', shop: ROSA });
    if (number === 9 || upTo(11)) play(pitch(run, PATEL));
    if (upTo(11)) play({ type: 'endWeek' });
    if (upTo(13)) play({ type: 'nextWeek' });
    if (number === 14 || upTo(15)) {
      const threat = PT.sim.preview(run).threats.find(t => t.falls);
      if (threat && number === 14) open = threat.shop;
      if (threat && upTo(15)) play({ type: 'look', shop: threat.shop });
    }
    if (number === 16) play({ type: 'endWeek' });
    return { state: run, route: open === null ? null : { name: 'shop', args: { i: open } }, extra: result ? { ui: { result } } : {} };
  }
  const HELP = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 13, 14, 15, 16];

  const names = () => [
    ...Object.keys(SHOPS), ...Object.keys(PANELS), ...CARDS.map(id => 'card:' + id), ...Object.keys(SCREENS),
    ...ENDINGS.map(id => 'ending:' + id), ...HELP.map(n => 'tut' + n),
  ];

  // -> {state, route, extra} or null. Pure apart from the engine.
  function make(name) {
    const [kind, id] = String(name).split(':');
    if (kind === 'card' && CARDS.includes(id)) return home(card(id), { ui: { parked: false } });
    if (kind === 'ending' && ENDINGS.includes(id)) return { state: END[id](), route: null, extra: { screen: 'ending' } };
    const help = /^tut(\d+)$/.exec(name);
    if (help && HELP.includes(+help[1])) return helpAt(+help[1]);
    const made = SHOPS[name] || PANELS[name] || SCREENS[name];
    return made ? made() : null;
  }

  function load(name) {
    if (!active()) return false;
    const found = make(name);
    if (!found) return false;
    PT.save.memoryOnly();
    const extra = found.extra || {};
    if (extra.meta) PT.save.data().meta = JSON.parse(JSON.stringify(extra.meta));
    PT.loop.load(found.state, found.route, extra);
    return true;
  }

  // the scenario named in the address, if dev mode may run
  function requested() {
    if (!active()) return null;
    if (/[?&]safe=1(&|$)/.test(query())) {
      for (const [k, v] of [['--safe-t', '47px'], ['--safe-b', '34px']]) document.documentElement.style.setProperty(k, v);
    }
    const m = /[?&]state=([^&]+)/.exec(query());
    return m ? decodeURIComponent(m[1]) : null;
  }

  PT.dev = Object.freeze({ list: () => (active() ? names() : []), load, make, requested, names });
})(globalThis.PT || (globalThis.PT = {}));
