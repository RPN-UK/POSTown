// PT.vm.keep: contracts, loyal shops, shops that ask to join and the nudge to market, as the shop panel and the
// Next list show them (GDD 24, 29). Pure.
(function (PT) {
  'use strict';
  const NS = PT.vm || (PT.vm = {});
  const B = PT.balance;
  const { t, M, chip, doBtn } = NS.kit;

  const act = i => ({ type: 'contract', shop: i });
  const lockBtn = (run, i) => doBtn(run, act(i), t('btn.lock'),
    { sub: t('btn.lockSub', { amount: M(B.contract.cost), n: B.contract.weeks }) });
  // the button is there when it can be pressed, or when only the money is missing
  const offered = (run, i) => {
    const r = PT.sim.check(run, act(i));
    return r.ok || r.code === 'noCash';
  };

  function onYours(ctx, i, out) {
    const view = ctx.pv.shops[i];
    if (view.sealed) out.lines.push(t('keep.sealed', { n: view.sealed }));
    else if (view.loyal) out.lines.push(t('keep.loyal', { amount: M(B.loyal.fee) }));
    if (offered(ctx.run, i)) out.buttons.push(lockBtn(ctx.run, i));
  }
  // the moment you win them is the moment to get it in writing
  function onResult(ctx, i, out) {
    const view = ctx.pv.shops[i];
    if (view.sealed) out.chips.push(chip(t('keep.sealed', { n: view.sealed }), 'you', 'lock'));
    else if (ctx.run.shops[i].owner === 'you' && offered(ctx.run, i)) {
      // a rep was already on the way: the signature is what sends them home
      if (ctx.run.plans.some(p => p.shop === i && !p.cancel)) out.chips.push(chip(t('keep.sendsHome'), 'sun'));
      out.buttons.push(lockBtn(ctx.run, i));
    }
  }
  // a shop asking to join needs no pitch: one button, no visit
  function knock(ctx, i, out) {
    const { run, pv } = ctx, from = pv.shops[i].knock.from;
    Object.assign(out, {
      kind: 'ready', say: t('knock.say'), subTone: 'you',
      sub: from === null ? t('knock.name') : t('knock.from', { from: NS.name.short(run, from) }),
    });
    out.buttons = [doBtn(run, { type: 'welcome', shop: i }, t('btn.welcome'), { sub: t('btn.welcomeSub'), primary: true })];
    return out;
  }

  // the Next list: someone asking to join, then contracts that have just run out. Neither needs a visit
  function moves(ctx, list) {
    const { run, pv } = ctx, taken = new Set(list.map(m => m.shop)), all = pv.shops.map((v, i) => i);
    const asking = all.filter(i => pv.shops[i].knock && !taken.has(i))
      .map(i => NS.moveCard(run, 'knock', i, chip(t('move.knock'), 'you')));
    const lapsed = all.filter(i => pv.shops[i].lapsed && pv.shops[i].canLock && !taken.has(i)).slice(0, 2)
      .map(i => NS.moveCard(run, 'renew', i, chip(t('move.renew', { amount: M(B.contract.cost) }), 'sun')));
    return [...asking, ...lapsed];
  }
  // a nudge while marketing is off: when a plot is waiting for someone, or in the weeks after it first opens
  function brand(run) {
    const fresh = run.week < B.brand.from + 3 && !run.brand;
    if (run.budget || !(fresh || run.shops.some(x => x.vacant)) || run.cash < 1000) return null;
    if (!PT.sim.check(run, { type: 'budget', amount: 200 }).ok) return null;
    const label = t('move.brand'), mark = chip(t('move.budget'), 'you');
    return {
      kind: 'brand', shop: 'brand', feature: 'brand', owner: null, label, chip: mark,
      aria: t('move.label', { shop: label, what: mark.text }), intent: { type: 'go', name: 'brand', args: {} },
    };
  }

  NS.keep = Object.freeze({ onYours, onResult, knock, moves, brand });
})(globalThis.PT || (globalThis.PT = {}));
