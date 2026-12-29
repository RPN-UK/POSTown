// PT.vm.card: the card to answer: events, funding, the first hire and Titan's envelope (GDD 13, 15.12). Pure.
(function (PT) {
  'use strict';
  const NS = PT.vm || (PT.vm = {});
  const { t, M, btn, chip } = NS.kit;

  function params(run, v) {
    return {
      owner: v.shop === null ? '' : NS.name.owner(run, v.shop),
      shop: v.shop === null ? '' : NS.name.short(run, v.shop),
      rival: v.rival ? NS.name.rival(v.rival) : '',
      feature: v.feature ? NS.name.feature(v.feature) : '',
      amount: v.amount === null ? '' : M(v.amount),
      a: v.stake ? M(v.stake[0]) : '', b: v.stake ? M(v.stake[1]) : '',
      who: v.who ? t('team.' + v.who + '.name') : '',
    };
  }

  // a consequence on the button: cost, hearts, who gains
  function mark(run, c) {
    const amount = c.amount === undefined ? '' : M(Math.abs(c.amount));
    const tone = c.tone || 'quiet';
    if (c.k === 'wage') return chip(t('hq.wage', { amount }), tone);
    return chip(t('chip.' + c.k, { amount, rival: c.r ? NS.name.rival(c.r) : '' }), tone);
  }

  NS.card = function (ctx) {
    const { run } = ctx, v = PT.sim.cardView(run);
    if (!v) return { id: null, art: null, title: '', body: '', options: [], side: false, close: { type: 'park' } };
    const key = v.variant === 'good' ? 'outageGood' : v.id, p = params(run, v);
    // "all yours +1" is promised only while some shop of yours can take it
    const room = !ctx.pv || run.shops.some((x, i) => x.owner === 'you' && x.hearts < ctx.pv.shops[i].cap);
    const shown = o => o.chips.filter(c => (c.k !== 'allUp' || room) && !(c.k === 'shuts' && o.warn));
    const options = v.options.map(o => {
      // selling ends the run, so it is confirmed first
      const intent = o.choice === 'sell' ? { type: 'go', name: 'confirm', args: { kind: 'sell' } }
        : { type: 'do', action: { type: 'card', choice: o.choice } };
      // a first hire takes a week's wage on the spot, so both are on the button
      const wage = v.id === 'firsthire' ? PT.balance.wage[o.choice] : null;
      const now = wage ? [chip(t('chip.now', { amount: M(wage) }), 'bad')] : [];
      return Object.assign(btn(t(o.label, p), intent, {
        why: o.ok ? null : o.reason || null, warn: o.warn, primary: !!o.primary && o.ok,
      }), { choice: o.choice, chips: [...now, ...shown(o).map(c => mark(run, c))] });
    });
    // a card about people shows them: the two on offer, or the owner at their own counter
    const faces = v.id === 'firsthire' ? options.filter(o => o.choice !== 'no').map(o => o.choice)
      : v.id === 'poach' ? [v.who] : null;
    const window = !faces && v.art === 'shop' && v.shop !== null && ctx.pv ? NS.town(ctx).shops[v.shop] : null;
    return {
      id: v.id, art: v.art, faces, window, title: t('card.' + key + '.title', p), body: t('card.' + key + '.body', p), options,
      who: v.who, side: v.id === 'firsthire', close: { type: 'park' },
    };
  };
})(globalThis.PT || (globalThis.PT = {}));
