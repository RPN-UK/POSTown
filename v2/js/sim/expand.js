// Expanding to a new town (GDD 28): your company comes with you, and every town you have won keeps paying you. Pure.
// A run made this way carries company {pays: {town: a week}, worth: what those towns are worth}.
(function (PT) {
  'use strict';
  const R = PT.rules, B = PT.balance, X = B.expand;

  const towns = s => (s.company ? Object.keys(s.company.pays).length : 0);
  // what the towns you have already won send you each week
  const dividend = s => (s.company ? Object.values(s.company.pays).reduce((a, b) => a + b, 0) : 0);
  // what this town will send once you move on
  const payFrom = s => Math.min(X.most, X.perShop * R.count(s, R.YOU));

  // what a town further on asks of you: shops that expect a newer version, a longer hold and less time
  const wants = s => Math.min(X.newest, 1 + towns(s));
  // does your product satisfy a shop that wants this feature? In your first town, built is enough
  const met = (s, f) => !!s.built[f] && (!s.company || R.level(s, f) >= wants(s));
  const holdMore = s => Math.min(X.hold, towns(s));
  const lastWeek = s => (s.company ? X.by[towns(s)] : R.lively(s) ? B.win.lastWeek : B.lastWeek);

  // your company as it stands at the end of a town you have won: what the next one starts with. Your team stays
  // behind to run this one, which is what earns its weekly payment
  function carry(s) {
    const was = s.company || { pays: {}, worth: 0 };
    return {
      company: {
        pays: { ...was.pays, [s.town]: payFrom(s) },
        worth: was.worth + B.valuePerShop * R.count(s, R.YOU),
      },
      built: { ...s.built }, up: { ...(s.up || {}) }, products: [...(s.products || [])], brand: R.stars(s),
    };
  }

  // the first week in the new town (called by newRun, before the rivals plan anything)
  function arrive(s, c) {
    s.company = { pays: { ...c.company.pays }, worth: c.company.worth };
    s.built = { ...c.built };
    s.nBuilt = Object.keys(s.built).filter(f => s.built[f]).length;
    if (Object.keys(c.up).length) s.up = { ...c.up };
    if (c.products.length) s.products = [...c.products];
    // a name travels, but not all of it
    s.brand = Math.max(0, c.brand - 1);
    s.buzz = s.brand * B.brand.per;
    // the money stays in the business you leave: this is the budget to open here
    s.cash = X.start + B.startCash[s.difficulty] - B.startCash.normal;
    s.visits = R.visitsFor(s);
    s.notices.push({ k: 'arrived', n: towns(s), amount: dividend(s) });
  }

  // the town a company would open next: the first it has not won, or null
  const expandTo = c => (c && c.company ? PT.towns.ORDER.find(t => !(t in c.company.pays)) || null : null);

  Object.assign(R, { expandTo, townsWon: towns, dividend, townPays: payFrom, carry, arrive, wants, met, holdMore, lastWeek });
})(globalThis.PT || (globalThis.PT = {}));
