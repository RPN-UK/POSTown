// PT.vm.hq (four people, four features, GDD 15.9) and PT.vm.hqDetail (one of them; only there is money spent). Pure.
(function (PT) {
  'use strict';
  const NS = PT.vm || (PT.vm = {});
  const B = PT.balance;
  const { t, M, btn, doBtn } = NS.kit;
  const BACK = () => ({ type: 'back' });
  const HOME = () => ({ type: 'go', name: 'idle', args: {} });
  const JOKES = 4;
  const detail = (kind, id) => ({ type: 'go', name: 'hqDetail', args: { kind, id } });

  // what a person's tile says under their name: the wage, or why not
  function personPrice(m) {
    if (m.state === 'hired') return t('hq.hired');
    if (m.state === 'leaving') return t('hq.leaving');
    if (m.state === 'locked') return t('hq.opens', { n: m.opens });
    // short enough for a tile; the detail button says it in full
    if (m.state === 'gone') return t('hq.back', { n: m.back });
    return t('hq.wage', { amount: M(m.wage) });
  }

  function featureTile(pv, f) {
    const x = pv.features[f];
    let state = 'open', price = M(x.cost);
    if (x.built) [state, price] = ['built', t('hq.built')];
    else if (x.ready !== null) [state, price] = ['building', t('hq.due', { n: x.ready })];
    return {
      f, name: NS.name.feature(f), price, state, count: x.built || x.ready !== null ? null : t('hq.shops', { n: x.n }),
      intent: detail('feature', f),
    };
  }

  NS.hq = function (ctx) {
    const { run, pv } = ctx;
    const out = { title: t('hq.title'), sub: null, locked: null, people: [], features: [], close: BACK() };
    if (!pv.unlocked.hq) {
      out.locked = t('hq.locked', { n: B.buildFrom });
      return out;
    }
    out.sub = t('hq.joke.' + (run.week % JOKES));
    out.people = PT.shops.TEAM.map(who => ({
      who, name: t('team.' + who + '.name'), words: t('team.' + who + '.words'), price: personPrice(pv.team[who]),
      state: pv.team[who].state, intent: detail('person', who),
    }));
    out.features = PT.shops.FEATURES.map(f => featureTile(pv, f));
    return out;
  };

  function person(ctx, who) {
    const { run, pv } = ctx, m = pv.team[who], name = t('team.' + who + '.name');
    let button = null;
    if (m.state === 'hired') button = doBtn(run, { type: 'letGo', who }, t('btn.letGo', { name }));
    else if (m.state !== 'leaving') button = doBtn(run, { type: 'hire', who }, t('btn.hire', { name }), { primary: true });
    const lines = [t('team.' + who + '.rule'), t('hq.price', { now: M(m.wage), amount: M(m.wage) })];
    if (m.state === 'leaving') lines.push(t('hq.leaving'));
    return { title: t('hq.person', { name, role: t('team.' + who + '.role') }), who, lines, button };
  }

  function feature(ctx, f) {
    const { run, pv } = ctx, x = pv.features[f], name = NS.name.feature(f);
    const lines = [t('feature.' + f + '.says')];
    let button = null;
    if (x.built) lines.push(t('hq.built'));
    else if (x.ready !== null) button = btn(t('btn.buildNow', { feature: name }), BACK(), { why: t('hq.ready', { n: x.ready }) });
    else {
      lines.push(t('hq.shops', { n: x.n }), t('hq.takes', { n: x.weeks }));
      if (run.rivals.includes('stackr') && pv.counts.stackr) lines.push(t('move.rule.copy'));
      button = doBtn(run, { type: 'build', feature: f }, t('btn.buildNow', { feature: name }), { sub: M(x.cost), primary: true });
    }
    return { title: t('feature.' + f + '.long'), feature: f, lines, button };
  }

  NS.hqDetail = function (ctx) {
    const { kind, id } = ctx.route.args;
    const out = kind === 'person' ? person(ctx, id) : feature(ctx, id);
    return Object.assign(out, { close: HOME(), back: BACK() });
  };
})(globalThis.PT || (globalThis.PT = {}));
