// PT.vm.hud: cash, the weekly change or warning, the race bar and the week (GDD 15.2). Pure.
(function (PT) {
  'use strict';
  const NS = PT.vm || (PT.vm = {});
  const { t, M, D } = NS.kit;
  const TONES = { lastWeek: 'warn', broke: 'bad', twoPaydays: 'warn', strike: 'warn', rivalCrown: 'bad', holding: 'good' };

  function status(run, pv) {
    let s = pv.status;
    // a rival one week from winning outranks a strike: the run ends before the next review
    const last = run.rivals.find(r => (run.rivalCrown[r] || 0) >= PT.balance.crownWeeks - 1);
    if (last && s.key === 'strike') s = { key: 'rivalCrown', r: last, n: run.rivalCrown[last] };
    // a payday that nets to nothing says both halves, so that £0 does not read as a fault
    const paid = pv.money.lines, got = paid.shops + paid.extras;
    if (s.key === 'weekly' && s.amount === 0 && got > 0) {
      const gone = -(paid.rent + paid.wages);
      return { text: t(paid.wages ? 'status.evenOut' : 'status.evenRent', { in: M(got), out: M(gone) }), tone: 'muted' };
    }
    if (s.key === 'weekly') {
      return { text: t('status.weekly', { amount: D(s.amount) }), tone: s.amount > 0 ? 'good' : s.amount < 0 ? 'bad' : 'muted' };
    }
    // another town's goal is not held for four weeks
    if (s.key === 'holding' && pv.win.type !== 'shops') {
      return { text: t('progress.status', { n: s.n, weeks: pv.win.weeks }), tone: TONES.holding };
    }
    return { text: t('status.' + s.key, { rival: s.r ? NS.name.rival(s.r) : '', n: s.n }), tone: TONES[s.key] };
  }

  // where each of the other rivals stands on your bar; level rivals share one mark
  function pins(run, pv, goal, flag) {
    const marks = [];
    for (const r of run.rivals.filter(x => (!flag || x !== flag.owner) && pv.counts[x] > 0)) {
      const same = marks.find(m => m.count === pv.counts[r]);
      if (same) same.owners.push(r);
      else marks.push({ owners: [r], count: pv.counts[r] });
    }
    // two cells apart, so that no mark sits on another or on the flag: a cell more for each badge a mark shares,
    // one more where the flag hangs leftwards and another where its count is the wider "3/4" of a countdown.
    // A mark with no room left is left off the bar (the Race still lists it): a count half hidden reads as another.
    let limit = flag ? flag.at - (flag.end ? (flag.pips ? 4 : 3) : 2) : goal - 1;
    return marks.sort((a, b) => b.count - a.count).map(m => {
      const at = Math.min(limit - (m.owners.length - 1), m.count - 1);
      if (at < 0) return null;
      limit = at - 2;
      return Object.assign(m, { at });
    }).filter(Boolean);
  }

  // the rival the flag shows: the one holding a crown week, else the one with most shops (ties by run order)
  function leader(run, pv) {
    const alive = run.rivals.filter(r => pv.counts[r] > 0);
    const crown = r => run.rivalCrown[r] || 0;
    return alive.sort((a, b) => crown(b) - crown(a) || pv.counts[b] - pv.counts[a])[0] || null;
  }

  NS.hud = function (ctx) {
    const { run, pv } = ctx;
    if (!run) return null;
    const count = pv.counts.you, win = pv.win;
    // only a bar of shops can carry the rivals: the other goals are measured in something else
    const shops = win.type === 'shops' || win.type === 'retail';
    const bar = NS.goal.slots(win, count, pv.goal), goal = bar.of;
    const slots = Array.from({ length: goal }, (_, i) => ({ on: i < bar.filled, joined: null }));
    // the big account is one joined pair, at the end of your run of slots
    if (shops && run.shops.some(x => x.hero && x.owner === 'you') && count >= 2) {
      const at = Math.min(count, goal) - 2;
      slots[at].joined = 'first';
      slots[at + 1].joined = 'second';
    }
    const top = leader(run, pv);
    const flag = top && shops ? {
      at: Math.max(0, Math.min(goal - 1, pv.counts[top] - 1)), owner: top, pips: run.rivalCrown[top] || 0, count: pv.counts[top],
    } : null;
    // near the end of the bar the mark hangs leftwards, clear of the menu button
    if (flag) flag.end = flag.at >= goal - 2;
    return {
      cash: run.cash, cashText: M(run.cash), status: status(run, pv), goal, slots, flag, kpis: NS.deskKpis(run, pv),
      pins: shops ? pins(run, pv, goal, flag) : [], crown: run.crown, weeks: win.weeks, count: bar.filled,
      countText: win.type !== 'shops' ? NS.goal.bare(win)
        : count > goal ? t('hud.over', { n: count }) : t('hud.count', { n: count, goal }),
      rankText: PT.fmt.ordinal(pv.rank), rank: pv.rank,
      weekText: run.company ? t('hud.weekOf', { n: run.week, max: pv.lastWeek }) : t('hud.week', { n: run.week }),
      // the labels carry the figures the buttons show, so a screen reader hears them too
      labels: {
        cash: t('hud.cash', { amount: M(run.cash), status: status(run, pv).text }),
        stars: t('brand.stars', { n: run.brand || 0 }),
        bar: t(win.type === 'shops' ? 'hud.bar' : 'progress.bar', {
          n: count, goal: win.type === 'shops' ? goal : NS.goal.words(win), progress: NS.goal.bare(win),
          rank: PT.fmt.ordinal(pv.rank), week: run.week,
          rival: NS.name.rival(top || run.rivals[0]), m: top ? pv.counts[top] : 0,
        }),
        menu: t('hud.menu'),
      },
      moneyOpen: pv.unlocked.money, raceOpen: pv.unlocked.race,
      stars: run.lively !== false && run.week >= PT.balance.brand.from ? run.brand || 0 : null,
    };
  };
})(globalThis.PT || (globalThis.PT = {}));
