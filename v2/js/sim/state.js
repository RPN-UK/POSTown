// Shared rules, hearts and new towns (GDD 5, 6, 8.7, 9, 19.2a). Pure: no DOM, clock or Math.random.
// js/sim/* share the plain object PT.rules. Nothing outside js/sim (and the engine's own bots and tests) reads it.
(function (PT) {
  'use strict';
  const R = PT.rules = {};
  const B = PT.balance, SHOPS = PT.shops, rnd = PT.rng;
  const YOU = 'you', GREY = 'none';

  const row = i => Math.floor(i / 4);
  const NEAR = Object.freeze(Array.from({ length: 16 }, (_, i) =>
    Object.freeze([i % 4 > 0 ? i - 1 : -1, i % 4 < 3 ? i + 1 : -1].filter(j => j >= 0))));
  const isRival = o => o !== YOU && o !== GREY;
  const hero = s => s.shops.find(x => x.hero);
  const mine = s => s.shops.filter(x => x.owner === YOU);
  // the big account counts 2 everywhere except when a street is held
  function count(s, o) {
    let n = 0;
    for (const x of s.shops) if (x.owner === o) n += x.hero ? 2 : 1;
    return n;
  }
  function onStreet(s, o, r) {
    let n = 0;
    for (let i = r * 4; i < r * 4 + 4; i++) if (s.shops[i].owner === o) n++;
    return n;
  }
  const holds = (s, o, r) => o !== GREY && onStreet(s, o, r) >= B.streetSize;
  const holder = (s, r) => (holds(s, YOU, r) ? YOU : s.rivals.find(o => holds(s, o, r)) || null);
  const nextDoor = (s, o, i) => NEAR[i].some(j => s.shops[j].owner === o);

  // their hearts: the shop's, plus the gold heart if its owner holds the street. A grey shop always has 1.
  // An owner who is fed up (x.fed is that week) gives no gold heart until the week is over (GDD 6.4).
  const goldHeart = (s, x) => x.owner !== GREY && x.fed !== s.week && holds(s, x.owner, row(x.i));
  const full = (s, x) => (x.owner === GREY ? 1 : x.hearts + (goldHeart(s, x) ? 1 : 0));
  // an owner who wavers this week (x.waver is that week) counts for less until the week is over (GDD 6.6)
  const wavering = (s, x) => x.waver === s.week;
  // (tools they pay for and your upgrades hold a shop of yours, by two hearts at the very most)
  const loyalty = (s, x) => Math.max(1, full(s, x) - (wavering(s, x) ? B.waverBy : 0))
    + Math.min(2, R.hooked(s, x) + R.upHold(s, x) + R.brandHold(s, x));
  const isShut = (s, x) => x.shutUntil >= s.week;
  const offer = (s, x) => 1 + (nextDoor(s, YOU, x.i) ? 1 : 0) + (s.built[x.need] ? 1 : 0);
  // a loyal shop wants its feature. Wavering opens one only once you have shipped something: proof you can.
  const gated = (s, x) => isRival(x.owner) && (s.nBuilt ? loyalty(s, x) : full(s, x)) >= R.gateAt(s) && !R.met(s, x.need);
  // 'shut' | 'needs' | 'ready' | 'short', first match wins (GDD 6.3)
  const tag = (s, x) => (isShut(s, x) ? 'shut' : gated(s, x) ? 'needs' : offer(s, x) >= loyalty(s, x) ? 'ready' : 'short');
  // one heart short of a shop that half price would win (GDD 6.2)
  const reach = (s, x) => s.week >= B.offerFrom && x.owner !== YOU && !x.hero && !isShut(s, x) && !gated(s, x)
    && loyalty(s, x) - offer(s, x) === 1;
  // your shop reaches a third heart only with its feature built (GDD 8.3)
  const cap = (s, x) => (!x.hero && !s.built[x.need] ? B.capNoFeature : 3);
  const weakest = s => mine(s).sort((a, b) => a.hearts - b.hearts || a.i - b.i)[0];
  const theirs = s => s.shops.filter(x => isRival(x.owner) && !x.hero);
  const leader = s => s.rivals.slice().sort((a, b) => count(s, b) - count(s, a))[0];
  // a shop of yours with room for another heart
  const low = s => mine(s).filter(x => x.hearts < cap(s, x));
  const hurt = s => low(s).length > 0;
  // the owner who is fed up this week: the game has just invited you to call, so no card moves them
  const calledOn = (s, x) => s.notices.some(n => n.k === 'fedUp' && n.shop === x.i);
  // who the market card can be about: an unsigned shop, else a one-heart shop of any rival but the leader
  const stalls = s => {
    const open = s.shops.filter(x => x.owner === GREY && !x.vacant), top = leader(s);
    return open.length ? open : theirs(s).filter(x => x.hearts === 1 && x.owner !== top && !calledOn(s, x));
  };
  // what a buyout would name: the leader's shops first, then the least loyal, in shop order
  const forSale = s => {
    const top = leader(s), rank = x => (x.owner === top ? 0 : 1);
    return theirs(s).sort((a, b) => rank(a) - rank(b) || a.hearts - b.hearts || a.i - b.i);
  };
  // a town project is offered only while it would do something worth the money (R.falling is in money.js)
  const WORTH = {
    refit: s => low(s).length >= 3,
    buyout: s => forSale(s).length > 0,
    festival: s => R.falling(s).length >= 2,
    expo: s => theirs(s).filter(x => x.hearts > 1).length >= 3,
  };
  const worth = (s, id) => WORTH[id](s);

  const emit = (ev, type, data) => { if (ev) ev.push({ type, ...data }); };
  // +1 heart up to the limit. Never takes one away. Returns the change.
  function gain(s, x) {
    if (!x || x.hearts >= (x.owner === YOU ? cap(s, x) : 3)) return 0;
    x.hearts++;
    return 1;
  }
  function gainBy(s, x, ev, by) {
    if (gain(s, x)) emit(ev, 'hearts', { shop: x.i, delta: 1, by });
  }
  // Nothing ever takes a shop below 1 heart. Your own 1-heart shop closes for the week instead: no fee.
  function lose(s, x, ev, by) {
    if (!x) return;
    if (x.hearts > 1) {
      x.hearts--;
      emit(ev, 'hearts', { shop: x.i, delta: -1, by });
    } else if (x.owner === YOU && x.shutter !== s.week) {
      x.shutter = s.week;
      s.stats.shutters++;
      emit(ev, 'closed', { shop: x.i });
    }
  }

  // a change of owner, by any route
  function take(s, x, owner, hearts) {
    R.tally(s, x.owner, owner);
    x.owner = owner;
    x.hearts = hearts;
    x.addon = false;
    x.since = s.week + 1;
    x.shutter = 0;
    delete x.fed;
    delete x.waver;
    delete x.cut;
    delete x.vow;
    delete x.due;
    delete x.free;
    delete x.warm;
    delete x.lock;
    delete x.kit;
    delete x.moving;
    // a new till saves a struggling shop, whoever puts it in
    delete x.struggle;
    delete x.uses;
    delete x.contract;
    // a shop that changes hands under an open visit ends it
    if (s.sale && s.sale.shop === x.i) s.sale = null;
  }
  function win(s, x, hearts) {
    take(s, x, YOU, hearts);
    // closers: a new shop starts happier, up to what it can be without its feature
    x.hearts = Math.max(x.hearts, Math.min(cap(s, x), x.hearts + R.upHearts(s)));
    // a wrong word stays greyed until you win the shop, whoever else signs it meanwhile (GDD 8.2)
    x.greyed = [];
    x.wonWeek = s.week;
    x.shutUntil = 0;
    x.shutBy = null;
  }

  // the Offline build is done or on its way, which is all Never drops asks for
  const offlineComing = s => !!s.built.offline || (!!s.building && s.building.feature === 'offline');
  // what you said to win a shop (GDD 6.8): Fair price gives free weeks, the other two ask for something by a date
  function promise(s, x, word) {
    if (s.week < B.vowFrom) return;
    if (word === 'price') x.free = s.week + B.freeWeeks - 1;
    else if (!(word === 'drops' && offlineComing(s))) {
      x.vow = word;
      x.due = s.week + B.vowWeeks + R.upWeeks(s);
    }
  }
  function keep(s, x, word, ev) {
    if (x.vow !== word) return;
    delete x.vow;
    delete x.due;
    emit(ev, 'kept', { shop: x.i, word });
  }

  // what the race looks like now, so that changes can be announced
  const rankOf = s => { const n = count(s, YOU); return 1 + s.rivals.filter(r => count(s, r) >= n).length; };
  const board = s => ({
    streets: [0, 1, 2, 3].map(r => holder(s, r)), alive: s.rivals.filter(r => count(s, r) > 0), rank: rankOf(s),
  });
  function boardEvents(s, was, ev) {
    const now = board(s);
    now.streets.forEach((o, r) => {
      if (o !== was.streets[r]) emit(ev, 'street', { row: r, owner: o || GREY, was: was.streets[r] || GREY });
    });
    for (const r of was.alive) if (!now.alive.includes(r)) emit(ev, 'knockout', { r });
    if (now.rank !== was.rank) emit(ev, 'rank', { rank: now.rank });
  }

  const clone = v => JSON.parse(JSON.stringify(v));

  // ---------- new towns (GDD 9) ----------
  const blank = (seed, difficulty, run1) => ({
    schema: 1, seed, rng: seed, difficulty, run1, town: 'high', week: 1, phase: 'plan',
    cash: B.startCash[difficulty], share: 100, rounds: 0, offered: 0, visits: B.visits, matches: 0,
    shops: [], rivals: [], plans: [], grudge: {}, crown: 0, crownSeen: 0, rivalCrown: {},
    team: {}, hiredNow: {}, leaving: {}, gone: {}, built: {}, nBuilt: 0, building: null,
    pips: 0, pipWeek: 0, care: 0, cafe: false, advance: false, ratesUntil: 0, doubled: 0,
    deck: null, card: null, prop: null, forecast: null, envelope: false,
    fails: 0, reviews: [], review: null, notices: [], recap: null, over: null, best: 0,
    tut: { step: 0, off: false, threat: false }, log: [],
    lively: true, brand: 0, buzz: 0, budget: 0, closed: [],
    stats: { lost: 0, wins: 0, pitches: 0, misses: 0, matches: 0, fedUp: 0, shutters: 0, maxRival: 0, overdrawn: false },
    start: {}, wk: { streets: [], alive: [], signed: [] },
  });
  const shop = (i, a) => ({
    i, id: a.id, owner: a.owner, hearts: a.hearts, busy: a.busy, need: a.need, worry: a.worry, kind: a.kind,
    trade: SHOPS.ART[a.id].trade, hero: a.id === SHOPS.HERO, clue: a.clue, addon: false, since: 1, wonWeek: 0,
    shutUntil: 0, shutBy: null, shutter: 0, attacked: 0, greyed: [],
  });

  function firstTown(s) {
    s.rivals = ['titan', 'nimbus', 'flux'];
    s.shops = SHOPS.RUN1.map((a, i) => shop(i, { ...a, clue: a.id }));
    s.deck = { payment: PT.cards.DECK.payment.slice(), town: PT.cards.DECK.town.slice() };
  }

  // Three of the seven rivals in the town's own layout, shuffled within each street (GDD 9.2, js/data/towns.js).
  function laterTown(s) {
    const [T, b, d] = rnd.shuffle(s, PT.rivals.ORDER.slice());
    const F = SHOPS.FEATURES, W = SHOPS.WORDS;
    s.rivals = [T, b, d];
    const town = PT.towns.INFO[s.town], who = { A: T, B: b, C: d };
    const rows = town.rows.map(line => line.match(/[ABC]\d|\./g).map(c => (c === '.' ? [GREY, 1] : [who[c[0]], +c[1]])));
    const pool = [...SHOPS.RUN1.map(x => x.id).filter(id => id !== SHOPS.HERO), ...SHOPS.EXTRA];
    // a town's own two shops are always in it
    const own = town.extra, others = rnd.shuffle(s, pool).slice(0, 15 - own.length);
    const ids = own.length ? rnd.shuffle(s, [...own, ...others]) : others;
    const heroCol = rnd.chance(s, 0.5) ? 1 : 2;
    const high = rnd.shuffle(s, rows[1]);
    high.splice(heroCol, 0, [who[town.hero], 3, true]);
    const streets = [rows[0], high, rows[2], rows[3]];
    const bigClue = s.town === 'high' ? SHOPS.HERO : 'big.' + s.town;
    // four each of three features and three Bookings: the big account is the fourth
    const needs = rnd.shuffle(s, [...F, ...F, ...F, ...F.filter(f => f !== 'bookings')]);
    const extra = [0, 1, 2].map(() => rnd.pick(s, W));
    const worries = rnd.shuffle(s, [...W, ...W, ...W, ...W, ...extra]);
    const K = PT.sales.KINDS, kinds = rnd.shuffle(s, [...K, ...K, ...K]);
    const lines = Array.from({ length: SHOPS.CLUES_PER_WORRY }, (_, n) => n);
    const clues = {};
    for (const w of W) clues[w] = rnd.shuffle(s, lines);
    let n = 0;
    streets.forEach((slots, r) => {
      const line = r === 1 ? slots : rnd.shuffle(s, slots);
      const busy = rnd.pick(s, [0, 1, 2, 3].filter(c => !line[c][2]));
      line.forEach(([owner, hearts, isHero], c) => {
        let a;
        if (isHero) a = { id: SHOPS.HERO, owner, hearts, busy: false, need: 'bookings', worry: null, clue: bigClue };
        else {
          const worry = worries[n];
          const clue = worry + '.' + clues[worry].pop();
          a = { id: ids[n], owner, hearts, busy: c === busy, need: needs[n], worry, clue, kind: kinds[n] };
          n++;
        }
        s.shops.push(shop(r * 4 + c, a));
      });
    });
    s.deck = {
      payment: rnd.shuffle(s, PT.cards.DECK.payment), town: ['cafe', ...rnd.shuffle(s, PT.cards.DECK.town.filter(id => id !== 'cafe'))],
    };
  }

  // Week 1, rival plans made. run1 false = a later town.
  function newRun(opts) {
    const o = opts || {};
    const difficulty = Object.prototype.hasOwnProperty.call(B.startCash, o.difficulty) ? o.difficulty : 'normal';
    const s = blank(rnd.seed(o.seed === undefined ? 1 : o.seed), difficulty, o.run1 !== false);
    // the first game is always the High Street
    if (!s.run1 && Object.prototype.hasOwnProperty.call(PT.towns.INFO, o.town)) s.town = o.town;
    if (s.run1) firstTown(s); else laterTown(s);
    for (const r of s.rivals) s.start[r] = count(s, r);
    // a company that has won towns arrives with what it built there (GDD 28)
    if (!s.run1 && o.company) R.arrive(s, o.company);
    R.rivalPlans(s, null);
    R.markWeek(s);
    s.tut.step = R.stepOf(s);
    return s;
  }
  function markWeek(s) {
    const now = board(s);
    s.wk = { streets: now.streets, alive: now.alive, signed: [] };
  }

  Object.assign(R, {
    YOU, GREY, NEAR, row, isRival, hero, mine, count, onStreet, holds, holder, nextDoor, loyalty, isShut, offer, gated, tag, cap,
    weakest, emit, gain, gainBy, lose, take, win, rankOf, board, boardEvents, clone, newRun, markWeek, goldHeart,
    theirs, leader, hurt, full, wavering, reach, calledOn, stalls, forSale, worth, offlineComing, promise, keep,
  });
})(globalThis.PT || (globalThis.PT = {}));
