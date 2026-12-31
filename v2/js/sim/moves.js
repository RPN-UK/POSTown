// What each rival does that the others do not (docs/design/variety.md), each with an answer to it. Pure.
// Mammoth's price cut is part of its plan (js/sim/rivals.js), Brightline's poaching is dealt as a card
// (js/sim/cards.js) and Stackr's copying happens as your feature ships (js/sim/week.js).
(function (PT) {
  'use strict';
  const R = PT.rules, B = PT.balance;
  const { YOU, GREY } = R;

  // moves begin once the town has settled, and stop when their rival has no shops left
  const moving = (s, r) => s.week >= B.moveFrom && s.rivals.includes(r) && R.count(s, r) > 0;

  // Drizzle: a shop it signs is locked in for a few weeks, and winning it means paying the way out
  const locked = (s, x) => x.owner === 'nimbus' && x.lock >= s.week;
  const lockFee = (s, x) => (locked(s, x) ? B.lockFee : 0);

  // a rival has just signed this shop at week's end. Returns your shops that PocketTill's talk has hurt.
  function signedUp(s, x, r, ev) {
    const hurt = [];
    if (s.week < B.moveFrom) return hurt;
    if (r === 'nimbus' && !x.hero) x.lock = s.week + B.lockWeeks;
    if (r !== 'pockettill') return hurt;
    for (const i of R.NEAR[x.i]) {
      const y = s.shops[i];
      if (y.owner !== YOU || R.contracted(s, y)) continue;
      const hearts = y.hearts, shutter = y.shutter;
      R.lose(s, y, ev, 'mouth');
      if (y.hearts !== hearts || y.shutter !== shutter) hurt.push(i);
    }
    return hurt;
  }

  // Orbit: with two on a street, an unsigned shop there joins them for nothing. One street a week.
  function streetDeal(s, ev) {
    if (!moving(s, 'orbit')) return [];
    for (let row = 0; row < 4; row++) {
      if (R.onStreet(s, 'orbit', row) < B.dealFrom) continue;
      const x = s.shops.slice(row * 4, row * 4 + 4).find(q => q.owner === GREY && !q.hero && !q.vacant);
      if (!x) continue;
      R.take(s, x, 'orbit', 1);
      R.emit(ev, 'rivalSigned', { shop: x.i, by: 'orbit', from: GREY });
      return [{ shop: x.i, r: 'orbit' }];
    }
    return [];
  }

  // Zapwell: every third week free kit lands at your newest shop. Visit it, or it costs a heart at week's end.
  function freeKit(s, ev) {
    if (!moving(s, 'flux') || s.week % B.kitEvery) return;
    const x = R.mine(s).filter(q => !q.hero && !R.contracted(s, q)).sort((a, b) => b.wonWeek - a.wonWeek || b.i - a.i)[0];
    if (!x) return;
    x.kit = s.week;
    R.emit(ev, 'kit', { shop: x.i, r: 'flux' });
    s.notices.push({ k: 'kit', shop: x.i, r: 'flux' });
  }
  function kitCost(s, ev) {
    const hurt = [];
    for (const x of s.shops) {
      if (x.kit === s.week && x.owner === YOU) {
        R.lose(s, x, ev, 'kit');
        hurt.push({ shop: x.i, r: 'flux' });
      }
      delete x.kit;
    }
    return hurt;
  }

  // Brightline: every few weeks it comes for your dearest hire
  const dearestHire = s => PT.shops.TEAM.filter(k => s.team[k] && !s.leaving[k]).sort((a, b) => B.wage[b] - B.wage[a])[0];
  // w: the week asked about, this one or the next
  const poachWeek = (s, w) => w >= B.moveFrom && (w - B.moveFrom) % B.poachEvery === 0 && s.rivals.includes('brightline')
    && R.count(s, 'brightline') > 0 && !!dearestHire(s);

  Object.assign(R, { moving, locked, lockFee, signedUp, streetDeal, freeKit, kitCost, dearestHire, poachWeek });
})(globalThis.PT || (globalThis.PT = {}));
