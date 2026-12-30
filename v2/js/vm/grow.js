// PT.vm.grow and PT.vm.growDetail: customers, what each pays, the money tools and the price plan (GDD 25). Pure.
(function (PT) {
  'use strict';
  const NS = PT.vm || (PT.vm = {});
  const B = PT.balance;
  const { t, M, D, btn, doBtn } = NS.kit;
  const PLANS = ['value', 'standard', 'premium'];
  const BACK = () => ({ type: 'back' });
  const go = (name, args = {}) => ({ type: 'go', name, args });
  const name = p => t('product.' + p + '.name');

  // what a tool's tile says under its name
  function state(x, week) {
    if (x.live) return t('grow.users', { n: x.users });
    if (week < x.from) return t('hq.opens', { n: x.from });
    return x.next ? M(x.cost) : t('grow.later');
  }

  NS.grow = function (ctx) {
    const { run, pv } = ctx, g = pv.grow;
    const stat = (key, text) => ({ key, label: t('grow.' + key), text });
    const tiles = g.products.map(x => ({
      id: x.p, icon: x.p, name: name(x.p), price: state(x, run.week), state: x.live ? 'built' : x.next ? 'open' : 'locked',
      intent: go('growDetail', { p: x.p }),
    }));
    tiles.push({
      id: 'brand', icon: 'brand', name: t('grow.brand'), price: t('brand.stars', { n: g.brand }),
      state: g.brand ? 'built' : 'open', intent: go('brand'),
    });
    const plans = PLANS.map(id => {
      const label = t('plan.' + id), extra = B.grow.plan[id].fee;
      const sub = extra ? D(extra) : t('plan.same'), selected = g.chosen === id;
      if (selected) return { id, selected, label, sub };
      return Object.assign(doBtn(run, { type: 'plan', plan: id }, label, { sub }), { id, selected });
    });
    // what a plan other than the usual one does, or why it is not being charged
    const note = g.chosen !== g.plan ? t('plan.paused') : g.chosen === 'standard' ? null : t('plan.' + g.chosen + '.says');
    return {
      title: t('grow.title'),
      stats: [
        stat('customers', String(g.customers)), stat('arpu', M(g.arpu)), stat('revenue', M(g.revenue)),
        stat('share', PT.fmt.pct(g.share)),
      ],
      tiles, plans, note, close: BACK(),
    };
  };

  NS.growDetail = function (ctx) {
    const { run, pv } = ctx, p = ctx.route.args.p, x = pv.grow.products.find(q => q.p === p);
    const lines = [t('product.' + p + '.says'), t('grow.perCustomer', { amount: M(x.fee) })];
    let button = null;
    // reached from HQ, Back returns there
    const home = ctx.route.args.from === 'hq' ? go('hq', { tab: 'product' }) : go('grow');
    if (x.live) {
      const up = NS.upgrade(ctx, p);
      return { title: name(p), icon: p, lines: [...up.lines, t('grow.users', { n: x.users })], button: up.button,
        back: home, close: go('idle') };
    }
    if (x.next || run.week < x.from) {
      button = doBtn(run, { type: 'product', p }, t('btn.launch', { amount: M(x.cost) }), { primary: true });
    } else button = btn(t('btn.launch', { amount: M(x.cost) }), BACK(), { why: t('grow.later') });
    return { title: name(p), icon: p, lines, button, back: home, close: go('idle') };
  };
})(globalThis.PT || (globalThis.PT = {}));
