// Brand: what your weekly marketing budget builds, what its stars are worth and what they do. Pure (GDD 24).
// Runs that carry lively: false (the reference model's) have none of this.
(function (PT) {
  'use strict';
  const R = PT.rules, B = PT.balance.brand;
  const { YOU } = R;
  const BUDGETS = Object.freeze(Object.keys(B.spend).map(Number));

  const lively = s => s.lively !== false;
  const stars = s => (lively(s) ? s.brand || 0 : 0);
  // points on every sales visit, and what the name adds to the company's value
  const brandOdds = s => B.odds * stars(s);
  const brandWorth = s => B.worth * stars(s);
  // from a few stars up, people do not want to leave a name like yours
  const brandHold = (s, x) => (x.owner === YOU && stars(s) >= B.guard ? 1 : 0);
  const marketingOpen = s => lively(s) && s.week >= B.from;
  // where a new shop goes: to you, open to anyone, or to the rival out in front
  const draws = s => (stars(s) >= B.join ? 'you' : stars(s) >= B.open ? 'open' : 'rival');

  // what you spend a week, and the points your name has built up (a save from before budgets has only stars)
  const budget = s => (lively(s) ? s.budget || 0 : 0);
  const buzz = s => (s.buzz === undefined ? stars(s) * B.per : s.buzz);
  function setBudget(s, amount, ev) {
    s.budget = amount;
    R.emit(ev, 'budget', { amount });
  }

  // a week of marketing shows as the new one starts: each budget climbs at its own pace, to its own height
  function air(s, ev) {
    if (!lively(s)) return;
    if (s.week === B.from && !s.company) s.notices.push({ k: 'brandOpen' });
    if (s.paused) {
      delete s.paused;
      s.notices.push({ k: 'paused' });
    }
    const [gain, top] = B.spend[budget(s)], was = buzz(s), most = top * B.per, before = stars(s);
    if (!was && gain <= 0) return;
    // above what this budget can hold, a name slips back a point a week
    s.buzz = gain < 0 ? Math.max(0, was + gain) : was <= most ? Math.min(most, was + gain) : was - 1;
    s.brand = Math.floor(s.buzz / B.per);
    if (s.brand > before) {
      R.emit(ev, 'brandUp', { n: s.brand });
      s.notices.push({ k: 'brandUp', n: s.brand });
    } else if (s.brand < before) {
      R.emit(ev, 'faded', { n: s.brand });
      s.notices.push({ k: 'faded' });
    }
  }

  Object.assign(R, {
    BUDGETS, lively, stars, brandOdds, brandWorth, brandHold, marketingOpen, draws, budget, buzz, setBudget, air,
  });
})(globalThis.PT || (globalThis.PT = {}));
