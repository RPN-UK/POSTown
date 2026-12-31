// The town changes: a shop struggles, shuts if nobody helps, and someone new takes the plot. Pure (GDD 24).
// Everything here is picked from the seed and the week, so it never moves the run's random numbers.
(function (PT) {
  'use strict';
  const R = PT.rules, B = PT.balance, C = B.churn, SHOPS = PT.shops;
  const { YOU, GREY } = R;

  function hash(a, b, c) {
    let h = (a ^ Math.imul(b + 1, 0x9E3779B1) ^ Math.imul(c + 1, 0x85EBCA6B)) >>> 0;
    h = Math.imul(h ^ (h >>> 15), 0xC2B2AE35) >>> 0;
    return (h ^ (h >>> 16)) >>> 0;
  }
  const pick = (list, s, salt) => list[hash(s.seed, s.week, salt) % list.length];

  // the big account never goes, nor the two shops the first game's help is about
  const spared = (s, x) => x.hero || (s.run1 && (x.i === SHOPS.ROSA || x.i === SHOPS.TONY));

  // every few weeks one shop starts to struggle: it shuts at the end of next week unless someone helps
  function struggle(s, ev) {
    if (!R.lively(s) || s.week < C.from || s.week > C.last || (s.week - C.from) % C.every) return;
    if (s.shops.some(x => x.vacant || x.struggle)) return;
    const list = s.shops.filter(x => !spared(s, x) && !R.contracted(s, x) && (!s.card || s.card.shop !== x.i));
    if (!list.length) return;
    const x = pick(list, s, 1);
    x.struggle = s.week + 1;
    R.emit(ev, 'struggle', { shop: x.i });
    s.notices.push({ k: 'struggle', shop: x.i });
  }

  // week's end: nobody helped, so the doors shut and the plot stands empty
  function shutDown(s, ev) {
    const gone = [];
    for (const x of s.shops) {
      if (!x.struggle || x.struggle > s.week) continue;
      s.closed = [...(s.closed || []), x.id];
      if (x.owner === YOU) s.stats.lost++;
      R.take(s, x, GREY, 1);
      delete x.struggle;
      delete x.fresh;
      Object.assign(x, { vacant: s.week + C.empty + 1, shutUntil: s.week + C.empty, shutBy: 'gone', busy: false, greyed: [] });
      gone.push(x.i);
      R.emit(ev, 'shutDown', { shop: x.i });
    }
    return gone;
  }

  // who moves in: a shop this run has not met, with its own need, worry and way of buying
  function newcomer(s, x) {
    const used = new Set([...s.shops.map(q => q.id), ...(s.closed || [])]);
    const id = pick(Object.keys(SHOPS.ART).filter(k => k !== SHOPS.HERO && !used.has(k)), s, x.i + 2);
    const worry = pick(SHOPS.WORDS, s, x.i + 3), said = new Set(s.shops.map(q => q.clue));
    const lines = Array.from({ length: SHOPS.CLUES_PER_WORRY }, (_, n) => worry + '.' + n).filter(k => !said.has(k));
    return {
      id, trade: SHOPS.ART[id].trade, worry, clue: pick(lines, s, x.i + 4), need: pick(SHOPS.FEATURES, s, x.i + 5),
      kind: pick(PT.sales.KINDS, s, x.i + 6), busy: hash(s.seed, s.week, x.i + 7) % 4 === 0,
    };
  }

  // the plot fills again. A known name brings them to you; an unknown one leaves them to the leader
  function moveIn(s, ev) {
    for (const x of s.shops) {
      if (!x.vacant || s.week < x.vacant) continue;
      const lead = R.leader(s), to = R.draws(s);
      const owner = to === 'you' ? YOU : to === 'rival' && R.count(s, lead) ? lead : GREY;
      delete x.vacant;
      Object.assign(x, newcomer(s, x), { fresh: s.week, shutUntil: 0, shutBy: null, attacked: 0 });
      if (owner === YOU) R.win(s, x, B.winHearts[s.difficulty]);
      else R.take(s, x, owner, 1);
      R.emit(ev, 'opened', { shop: x.i, owner });
      if (owner === YOU) s.notices.push({ k: 'joined', shop: x.i });
      else if (owner === GREY) s.notices.push({ k: 'opened', shop: x.i });
      else s.notices.push({ k: 'newRival', shop: x.i, r: owner });
    }
  }

  // a visit (or a new owner) keeps a struggling shop open
  function rescue(s, x, ev) {
    if (!x.struggle) return;
    delete x.struggle;
    R.emit(ev, 'rescued', { shop: x.i });
  }

  Object.assign(R, { hash, struggle, shutDown, moveIn, rescue });
})(globalThis.PT || (globalThis.PT = {}));
