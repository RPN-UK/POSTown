// PT.vm.desk: what a wide screen shows that a phone keeps behind a tap (GDD 15.18). Pure.
(function (PT) {
  'use strict';
  const NS = PT.vm || (PT.vm = {});
  const { t, M } = NS.kit;
  // [what is printed on the key, the words beside it, the page it needs open]
  const KEYS = [['E', 'dock.endWeek'], ['H', 'dock.hq', 'hq'], ['M', 'dock.money', 'money'],
    ['G', 'dock.grow', 'grow'], ['R', 'dock.race', 'race'],
    ['1 2 3', 'desk.say'], ['U', 'desk.undo'], ['Esc', 'btn.back']];

  // the headline numbers along the top. The takings are the figure the town's goal counts, where it has one
  NS.deskKpis = function (run, pv) {
    const goal = pv.win.take || (pv.win.type === 'takings' ? pv.win : null);
    const list = [{
      id: 'takings', label: t('kpi.takings'), value: M(goal ? goal.have : pv.money.income - pv.money.rent),
      note: goal ? t('kpi.goal', { amount: M(goal.need) }) : null,
    }];
    if (pv.unlocked.money) list.push({ id: 'worth', label: t('kpi.worth'), value: M(pv.value.value), note: null });
    if (run.lively !== false && run.week >= PT.balance.brand.from) {
      list.push({ id: 'brand', label: t('kpi.brand'), value: t('kpi.stars', { n: run.brand || 0 }), note: null });
    }
    list.push({ id: 'week', label: t('kpi.week'), value: String(run.week), note: t('kpi.last', { n: pv.lastWeek }) });
    return list;
  };

  // the one thing worth knowing about a shop of yours, worst first
  const markOf = (pv, x, v) => {
    if (pv.threats.some(q => q.shop === x.i && q.falls)) return ['desk.attack', 'bad'];
    if (v.moving) return ['desk.leaving', 'bad'];
    if (v.closed) return ['desk.closed', 'quiet'];
    if (v.sealed) return ['desk.locked', 'you'];
    return v.loyal ? ['desk.loyal', 'gold'] : null;
  };
  // every shop you hold, beside the town: what it pays, how happy it is and what is wrong
  NS.deskShops = function (ctx) {
    const { run, pv } = ctx;
    const rows = run.shops.filter(x => x.owner === 'you').map(x => {
      const v = pv.shops[x.i], mark = markOf(pv, x, v);
      return {
        i: x.i, name: NS.name.short(run, x.i), hearts: x.hearts, cap: v.cap, pays: t('desk.pays', { amount: M(v.fee) }),
        mark: mark ? { text: t(mark[0]), tone: mark[1] } : null,
      };
    });
    return { title: t('desk.shops'), none: rows.length ? null : t('desk.none'), rows };
  };

  // the dashboard down the left: the goal until the Race opens, the week's money unless Money is open, and the keys
  NS.desk = function (ctx) {
    const { pv, route } = ctx;
    const money = pv.unlocked.money && route.name !== 'money' ? NS.money(ctx) : null;
    return {
      goal: pv.unlocked.race ? null : NS.race(ctx).title,
      money: money ? { title: t('money.week'), rows: money.rows, total: money.total } : null,
      keysTitle: t('desk.keys'), keys: KEYS.filter(k => !k[2] || pv.unlocked[k[2]]).map(([key, words]) => ({ key, label: t(words) })),
    };
  };
})(globalThis.PT || (globalThis.PT = {}));
