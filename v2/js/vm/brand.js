// PT.vm.brand: your name in the town, what it does for you and what you spend on it each week (GDD 24). Pure.
(function (PT) {
  'use strict';
  const NS = PT.vm || (PT.vm = {});
  const B = PT.balance.brand;
  const { t, M, doBtn } = NS.kit;

  // where a new shop would go with this many stars
  const draws = (run, stars) => {
    if (stars >= B.join) return t('brand.draw.you');
    if (stars >= B.open) return t('brand.draw.open');
    const counts = run.rivals.map(r => [r, PT.sim.count(run, r)]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]);
    return counts.length ? t('brand.draw.rival', { rival: NS.name.rival(counts[0][0]) }) : t('brand.draw.open');
  };

  // Off, £200, £500, £1,000: the one you are on is marked
  function budgets(run) {
    const now = run.budget || 0;
    return Object.keys(B.spend).map(Number).sort((a, b) => a - b).map(amount => {
      const top = B.spend[amount][1], label = amount ? M(amount) : t('brand.off');
      const sub = top ? t('brand.upTo', { n: top }) : t('brand.none');
      if (amount === now) return { id: amount, selected: true, label, sub };
      return Object.assign(doBtn(run, { type: 'budget', amount }, label, { sub }), { id: amount, selected: false });
    });
  }

  NS.brand = function (ctx) {
    const { run } = ctx, stars = run.brand || 0, now = run.budget || 0;
    // with no name yet, say what one star would do; after that, what yours does now
    const worth = stars ? { icon: 'money', text: t('brand.gives', { n: stars * B.odds, amount: M(stars * B.worth) }) }
      : { icon: 'money', text: t('brand.perStar', { n: B.odds, amount: M(B.worth) }) };
    const pull = stars >= B.guard ? t('brand.guard') : stars >= B.open ? t('brand.asks') : t('brand.soon');
    const note = now ? t('brand.spending', { amount: M(now), n: B.spend[now][1] }) : t(stars ? 'brand.fade' : 'brand.start');
    return {
      title: t('brand.title'), stars, most: B.most, label: t('brand.stars', { n: stars }),
      effects: [worth, { icon: 'people', text: pull }, { icon: 'flag', text: draws(run, stars) }],
      note: stars >= B.most ? t('brand.top') : note, budgets: budgets(run), close: { type: 'back' },
    };
  };
})(globalThis.PT || (globalThis.PT = {}));
