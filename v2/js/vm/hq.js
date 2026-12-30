// PT.vm.hq (two tabs: the product and the business, GDD 27) and PT.vm.hqDetail (one of them; only there is money
// spent). Pure.
(function (PT) {
  'use strict';
  const NS = PT.vm || (PT.vm = {});
  const B = PT.balance;
  const { t, M, btn, doBtn } = NS.kit;
  const BACK = () => ({ type: 'back' });
  const HOME = () => ({ type: 'go', name: 'idle', args: {} });
  const JOKES = 4;
  const TABS = ['product', 'biz'], TRACKS = ['sales', 'service', 'ops'];
  const detail = (kind, id) => ({ type: 'go', name: 'hqDetail', args: { kind, id } });
  const pips = u => ({ level: u.level, max: u.max });

  // ---------- upgrades (GDD 27) ----------
  const upName = k => (B.grow.list.includes(k) ? t('product.' + k + '.name')
    : TRACKS.includes(k) ? t('biz.' + k + '.name') : NS.name.feature(k));
  // what level n of it does
  const says = (k, n) => (TRACKS.includes(k) ? t('biz.' + k + '.' + n)
    : t('up.' + (B.grow.list.includes(k) ? k : 'feature') + '.' + n));
  // what the next level is worth today, in words
  function worth(ctx, k) {
    const { run, pv } = ctx, u = pv.ups[k], n = u.level + 1, v = u.value || {};
    if (v.weekly > 0) {
      if (k === 'ops') return [t('up.saves', { amount: M(v.weekly) }), back(u.cost, v.weekly)];
      return [t('up.weekly', { amount: M(v.weekly), n: v.shops }), back(u.cost, v.weekly)];
    }
    if (v.theirs > 0) return [t('up.theirs', { n: v.theirs })];
    if (k === 'sales') {
      if (n === 1) return [t('up.odds', { n: B.up.sales.odds })];
      if (n === 2) return [t('up.visits', { n: pv.weekVisits + B.up.sales.visits, m: pv.weekVisits })];
      return [t('up.hearts', { n: B.winHearts[run.difficulty] + B.up.sales.hearts })];
    }
    if (k === 'service' && n === 1) return [t('up.weeks', { n: B.vowWeeks + B.up.service.weeks, m: B.vowWeeks })];
    const mine = run.shops.filter(x => x.owner === 'you' && (k === 'service' || x.need === k)).length;
    if ((k === 'service' && n === 3) || (v.theirs === 0 && mine)) return [t('up.holds', { n: mine })];
    if (k === 'ops' && n === 2) return [t('up.cheaper')];
    return [];
  }
  // how long until a weekly gain has paid for itself
  const back = (cost, weekly) => t('up.payback', { n: Math.ceil(cost / weekly) });
  // the lines and the button for the next level of anything that has one
  NS.upgrade = function (ctx, k) {
    const { run, pv } = ctx, u = pv.ups[k];
    const at = t('up.level', { n: u.level, max: u.max });
    if (u.level >= u.max) return { lines: [says(k, u.max), t('up.top')], button: null, pips: pips(u) };
    const lines = [says(k, u.level + 1), ...worth(ctx, k).slice(0, 2), ...(u.level ? [at] : [])];
    const button = doBtn(run, { type: 'upgrade', key: k }, t('up.btn', { amount: M(u.cost) }), { primary: true });
    return { lines, button, pips: pips(u) };
  };
  // the best upgrade to suggest: one a shop is waiting on, else the quickest to pay back out of spare cash
  NS.upgradeMove = function (run, pv) {
    if (!pv.ups) return null;
    const waiting = k => run.shops.filter((x, i) => x.need === k && run.built[k] && pv.shops[i].tag === 'needs').length;
    const can = Object.keys(pv.ups).filter(k => pv.ups[k].cost && PT.sim.check(run, { type: 'upgrade', key: k }).ok
      && (waiting(k) || run.cash >= pv.ups[k].cost + 1500));
    const score = k => waiting(k) * 10 + ((pv.ups[k].value && pv.ups[k].value.weekly) || 0) / pv.ups[k].cost;
    const k = can.sort((a, b) => score(b) - score(a))[0];
    if (!k) return null;
    const label = t('move.upgrade', { name: upName(k) }), mark = NS.kit.chip(M(pv.ups[k].cost), 'you');
    const tool = B.grow.list.includes(k);
    return {
      kind: 'grow', shop: 'up', feature: TRACKS.includes(k) ? 'grow' : k, owner: null, label, chip: mark,
      aria: t('move.label', { shop: label, what: mark.text }),
      intent: tool ? { type: 'go', name: 'growDetail', args: { p: k, from: 'hq' } }
        : detail(TRACKS.includes(k) ? 'biz' : 'feature', k),
    };
  };

  // ---------- the tiles ----------
  // what a person's tile says under their name: the wage, or why not
  function personPrice(m) {
    if (m.state === 'hired') return t('hq.hired');
    if (m.state === 'leaving') return t('hq.leaving');
    if (m.state === 'locked') return t('hq.opens', { n: m.opens });
    // short enough for a tile; the detail button says it in full
    if (m.state === 'gone') return t('hq.back', { n: m.back });
    return t('hq.wage', { amount: M(m.wage) });
  }
  const upPrice = u => (u.level >= u.max ? t('up.top') : M(u.cost));

  function featureTile(pv, f) {
    const x = pv.features[f], u = pv.ups[f];
    let state = 'open', price = M(x.cost);
    if (x.built) [state, price] = ['built', upPrice(u)];
    else if (x.ready !== null) [state, price] = ['building', t('hq.due', { n: x.ready })];
    return {
      key: 'f:' + f, icon: f, name: NS.name.feature(f), price, state, pips: pips(u),
      count: x.built || x.ready !== null ? null : t('hq.shops', { n: x.n }), intent: detail('feature', f),
    };
  }
  function toolTile(run, pv, x) {
    const u = pv.ups[x.p], early = !x.live && run.week < x.from;
    return {
      key: 't:' + x.p, icon: x.p, name: t('product.' + x.p + '.name'), pips: pips(u), count: null,
      price: x.live ? upPrice(u) : early ? t('hq.opens', { n: x.from }) : x.next ? M(x.cost) : t('grow.later'),
      state: x.live ? 'built' : x.next && !early ? 'open' : 'locked',
      intent: { type: 'go', name: 'growDetail', args: { p: x.p, from: 'hq' } },
    };
  }
  function trackTile(pv, k) {
    const u = pv.ups[k];
    return {
      key: 'b:' + k, icon: { sales: 'grow', service: 'shield', ops: 'gear' }[k], name: t('biz.' + k + '.name'),
      price: upPrice(u), state: u.level ? 'built' : 'open', pips: pips(u), count: null, intent: detail('biz', k),
    };
  }
  const brandTile = pv => ({
    key: 'b:brand', icon: 'brand', name: t('grow.brand'), price: t('brand.stars', { n: pv.grow.brand }),
    state: pv.grow.brand ? 'built' : 'open', pips: null, count: null, intent: { type: 'go', name: 'brand', args: {} },
  });

  NS.hq = function (ctx) {
    const { run, pv } = ctx, asked = ctx.route.args && ctx.route.args.tab;
    const tab = TABS.includes(asked) ? asked : TABS[0];
    const out = { title: t('hq.title'), sub: null, locked: null, tabs: [], tiles: [], people: [], close: BACK() };
    if (!pv.unlocked.hq) {
      out.locked = t('hq.locked', { n: B.buildFrom });
      return out;
    }
    out.sub = t('hq.joke.' + (run.week % JOKES));
    out.tabs = TABS.map(id => ({
      id, label: t('hq.tab.' + id), selected: id === tab, intent: { type: 'go', name: 'hq', args: { tab: id } },
    }));
    if (tab === 'product') {
      out.tiles = [...PT.shops.FEATURES.map(f => featureTile(pv, f)), ...pv.grow.products.map(x => toolTile(run, pv, x))];
      return out;
    }
    out.tiles = [...TRACKS.map(k => trackTile(pv, k)), brandTile(pv)];
    out.people = PT.shops.TEAM.map(who => ({
      who, name: t('team.' + who + '.name'), words: t('team.' + who + '.words'), price: personPrice(pv.team[who]),
      state: pv.team[who].state, intent: detail('person', who),
    }));
    return out;
  };

  function person(ctx, who) {
    const { run, pv } = ctx, m = pv.team[who], name = t('team.' + who + '.name');
    let button = null;
    if (m.state === 'hired') button = doBtn(run, { type: 'letGo', who }, t('btn.letGo', { name }));
    else if (m.state !== 'leaving') button = doBtn(run, { type: 'hire', who }, t('btn.hire', { name }), { primary: true });
    const lines = [t('team.' + who + '.rule'), t('hq.price', { now: M(m.wage), amount: M(m.wage) })];
    if (m.state === 'leaving') lines.push(t('hq.leaving'));
    return { title: t('hq.person', { name, role: t('team.' + who + '.role') }), who, lines, button, pips: null };
  }

  function feature(ctx, f) {
    const { run, pv } = ctx, x = pv.features[f], name = NS.name.feature(f);
    const title = t('feature.' + f + '.long');
    if (x.built) return Object.assign({ title, feature: f }, NS.upgrade(ctx, f));
    const lines = [t('feature.' + f + '.says')];
    let button = null;
    if (x.ready !== null) button = btn(t('btn.buildNow', { feature: name }), BACK(), { why: t('hq.ready', { n: x.ready }) });
    else {
      lines.push(t('hq.shops', { n: x.n }), t('hq.takes', { n: x.weeks }));
      if (run.rivals.includes('stackr') && pv.counts.stackr) lines.push(t('move.rule.copy'));
      button = doBtn(run, { type: 'build', feature: f }, t('btn.buildNow', { feature: name }), { sub: M(x.cost), primary: true });
    }
    return { title, feature: f, lines, button, pips: pips(pv.ups[f]) };
  }

  NS.hqDetail = function (ctx) {
    const { kind, id } = ctx.route.args;
    const out = kind === 'person' ? person(ctx, id)
      : kind === 'biz' ? Object.assign({ title: t('biz.' + id + '.name'), feature: { sales: 'grow', service: 'shield',
        ops: 'gear' }[id] }, NS.upgrade(ctx, id))
        : feature(ctx, id);
    const tab = kind === 'feature' ? 'product' : 'biz';
    return Object.assign(out, { close: HOME(), back: { type: 'go', name: 'hq', args: { tab } } });
  };
})(globalThis.PT || (globalThis.PT = {}));
