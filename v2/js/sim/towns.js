// What makes each town its own (docs/design/variety.md): what wins it, and its one special rule. Pure.
(function (PT) {
  'use strict';
  const R = PT.rules, B = PT.balance;
  const { YOU, GREY } = R;

  const townId = s => s.town || 'high';
  // a town's figures; on your own (no company behind you) the live game asks more of some (balance.win.towns)
  const figures = s => (R.lively(s) && !s.company && B.win.towns[townId(s)]
    ? Object.assign({}, B.towns[townId(s)], B.win.towns[townId(s)]) : B.towns[townId(s)]);
  const weeksToWin = s => (townId(s) === 'high' ? B.crownWeeks : figures(s).weeks) + R.holdMore(s);

  // what wins this town and where you stand: {type, need, have, weeks, big, met}. big: null unless the big account
  // is part of the goal, then whether it is yours
  function winGoal(s) {
    const type = PT.towns.INFO[townId(s)].goal, T = figures(s);
    let need, have, big = null, take = null;
    if (type === 'shops') {
      [need, have] = [B.crownShops[s.difficulty], R.count(s, YOU)];
      // the shops have to earn: a second bar, on what a week brings in after rent
      if (R.lively(s)) take = { need: B.win.takings[s.difficulty], have: Math.max(0, R.boardTakings(s)) };
    } else if (type === 'takings') [need, have] = [T.takings[s.difficulty], Math.max(0, R.boardTakings(s))];
    else if (type === 'streets') [need, have] = [T.streets, [0, 1, 2, 3].filter(row => R.holds(s, YOU, row)).length];
    else if (type === 'happy') [need, have] = [T.happy[s.difficulty], R.happyShops(s)];
    else [need, have, big] = [T.shops[s.difficulty], R.count(s, YOU), R.hero(s).owner === YOU];
    const met = have >= need && big !== false && (!take || take.have >= take.need);
    return Object.assign({ type, need, have, weeks: weeksToWin(s), big, met }, take && { take });
  }

  // Seaside: 'summer', 'winter' or null, and what it does to the week's takings
  const within = (week, spans) => spans.some(([from, to]) => week >= from && week <= to);
  function season(s, week = s.week) {
    if (townId(s) !== 'seaside') return null;
    const T = B.towns.seaside;
    return within(week, T.summer) ? 'summer' : within(week, T.winter) ? 'winter' : null;
  }
  function seasonRate(s, week = s.week) {
    const now = season(s, week), T = B.towns.seaside;
    return now === 'summer' ? T.up : now === 'winter' ? T.down : 1;
  }

  // Market town: market day brings a visit more, and everyone is in a mood to talk
  const marketDay = (s, week = s.week) => townId(s) === 'market' && week % B.towns.market.every === 0;

  // Retail park: chains want their feature sooner
  const gateAt = s => (townId(s) === 'retail' ? B.towns.retail.gate : s.company ? B.expand.gate : B.gateLoyalty);

  // the news of a week that is starting
  function townNews(s) {
    const now = season(s), was = season(s, s.week - 1);
    if (now !== was) s.notices.push({ k: now || 'seasonOver' });
    if (marketDay(s)) s.notices.push({ k: 'market' });
  }

  // Student quarter: every third week a one-heart shop of yours gives notice. Mend it, or it leaves at week's end.
  function givesNotice(s, ev) {
    const T = B.towns.student;
    if (townId(s) !== 'student' || s.week < T.from || s.week % T.every) return;
    const x = R.mine(s).filter(q => !q.hero && q.hearts === 1 && !R.contracted(s, q)).sort((a, b) => a.wonWeek - b.wonWeek || a.i - b.i)[0];
    if (!x) return;
    x.moving = s.week;
    R.emit(ev, 'moving', { shop: x.i });
    s.notices.push({ k: 'moving', shop: x.i });
  }
  function movesOut(s, ev) {
    const gone = [];
    for (const x of s.shops) {
      const due = x.moving === s.week && x.owner === YOU && x.hearts < 2;
      delete x.moving;
      if (!due) continue;
      R.take(s, x, GREY, 1);
      x.greyed = [];
      s.stats.lost++;
      gone.push(x.i);
      R.emit(ev, 'movedOut', { shop: x.i });
    }
    return gone;
  }

  Object.assign(R, { townId, weeksToWin, winGoal, season, seasonRate, marketDay, gateAt, townNews, givesNotice, movesOut });
})(globalThis.PT || (globalThis.PT = {}));
