// The four people, features, matching and Mum's café (GDD 8.5, 8.9, 8.14, 8.16). Pure.
(function (PT) {
  'use strict';
  const R = PT.rules, B = PT.balance;

  // dearer each time it is bought in a run; Dan halves it. ahead: the price that many matches from now.
  const matchCost = (s, ahead = 0) => R.cheaper(s, (B.matchCost + B.matchStep * (s.stats.matches + ahead))
    * (s.team.dan ? B.matchCostDan / B.matchCost : 1));
  const matchMax = s => (s.team.dan ? B.matchMaxDan : B.matchMax);
  // cost by order of building; Mia takes £500 off and a week
  const buildCost = s => (s.nBuilt < B.buildCost.length
    ? R.cheaper(s, B.buildCost[s.nBuilt] - (s.team.mia ? B.miaOff : 0)) : 0);
  const buildWeeks = s => (s.team.mia ? 1 : B.buildWeeks);
  const jackWeek = s => s.week % B.jackEvery === 0;
  const visitsFor = s => B.visits + (s.team.jack && jackWeek(s) ? 1 : 0) + (R.marketDay(s) ? 1 : 0) + R.upVisits(s);

  const canAddon = (s, x) => x.owner === R.YOU && !x.hero && !!s.built[x.need] && !x.addon;
  function addFeature(s, x, ev, by) {
    x.addon = true;
    const delta = R.gain(s, x);
    R.emit(ev, 'addon', { shop: x.i, feature: x.need });
    R.emit(ev, 'hearts', { shop: x.i, delta, by });
  }
  // at the start of each week Mia adds every waiting feature, free of visits
  function miaRound(s, ev) {
    if (!s.team.mia) return [];
    const list = R.mine(s).filter(x => canAddon(s, x));
    for (const x of list) addFeature(s, x, ev, 'mia');
    return list;
  }

  // the first week's wage is paid at once
  function hire(s, who, ev) {
    s.cash -= R.wageOf(s, who);
    s.team[who] = true;
    s.hiredNow[who] = true;
    if (who === 'jack' && jackWeek(s)) s.visits++;
    R.emit(ev, 'hired', { who });
    if (s.card && s.card.id === 'firsthire') s.card = null;
  }
  // they work to the end of the week and leave after payday
  function letGo(s, who) {
    s.leaving[who] = true;
    s.gone[who] = s.week + B.rehireWeeks;
  }
  function leave(s, ev) {
    for (const who of Object.keys(s.leaving)) {
      delete s.team[who];
      R.emit(ev, 'left', { who });
    }
    s.leaving = {};
    s.hiredNow = {};
  }
  function teamState(s, who) {
    if (s.team[who]) return s.leaving[who] ? 'leaving' : 'hired';
    if (s.week < B.hireFrom[who]) return 'locked';
    return (s.gone[who] || 0) > s.week ? 'gone' : 'open';
  }

  // Omar: a shop this week would take that one heart saves, else one below its limit that is not about to be taken.
  // Fewest hearts, then lowest index. A shop that is lost either way is never mended.
  function mendPick(s) {
    const attacked = s.plans.some(p => !p.cancel && s.shops[p.shop].owner === R.YOU);
    const lost = attacked ? R.simulate(s, false).lost : new Set();
    const low = R.mine(s).filter(x => x.hearts < R.cap(s, x));
    const saves = x => {
      x.hearts++;
      const kept = !R.simulate(s, false).lost.has(x.i);
      x.hearts--;
      return kept;
    };
    let pool = low.filter(x => lost.has(x.i) && saves(x));
    if (!pool.length) pool = low.filter(x => !lost.has(x.i));
    return pool.sort((a, b) => a.hearts - b.hearts || a.i - b.i)[0] || null;
  }
  function mend(s, ev) {
    const x = s.team.omar ? mendPick(s) : null;
    if (!x) return null;
    R.emit(ev, 'hearts', { shop: x.i, delta: R.gain(s, x), by: 'omar' });
    R.keep(s, x, 'people', ev);
    return x.i;
  }

  function reopenCafe(s, ev) {
    s.cash -= B.cafeCost;
    s.cafe = true;
    R.emit(ev, 'cafe', {});
    for (const x of R.mine(s)) R.gainBy(s, x, ev, 'cafe');
  }

  Object.assign(R, {
    matchCost, matchMax, buildCost, buildWeeks, visitsFor, canAddon, addFeature, miaRound, hire, letGo, leave, teamState, mend,
    reopenCafe,
  });
})(globalThis.PT || (globalThis.PT = {}));
