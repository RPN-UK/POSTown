// PT.vm.brand: your name in the town, what it does for you and the next campaign (GDD 24). Pure.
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

  NS.brand = function (ctx) {
    const { run } = ctx, stars = run.brand || 0;
    const cost = B.costs[Math.min(stars, B.costs.length - 1)];
    const button = stars >= B.most ? null
      : doBtn(run, { type: 'campaign' }, t('brand.run.' + stars, { amount: M(cost) }), { primary: true });
    // with no name yet, say what one star would do; after that, what yours does now
    const gives = stars ? [
      { icon: 'price', text: t('brand.odds', { n: stars * B.odds }) },
      { icon: 'money', text: t('brand.worth', { amount: M(stars * B.worth) }) },
    ] : [{ icon: 'price', text: t('brand.perStar', { n: B.odds, amount: M(B.worth) }) }];
    return {
      title: t('brand.title'), stars, most: B.most, label: t('brand.stars', { n: stars }),
      effects: [...gives, { icon: 'flag', text: draws(run, stars) }],
      note: stars >= B.most ? t('brand.top') : t('brand.fade'), button, close: { type: 'back' },
    };
  };
})(globalThis.PT || (globalThis.PT = {}));
