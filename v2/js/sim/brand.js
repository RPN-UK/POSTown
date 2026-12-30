// Brand: the stars your marketing buys, what they are worth, and how they fade. Pure (GDD 24).
// Runs that carry lively: false (the reference model's) have none of this.
(function (PT) {
  'use strict';
  const R = PT.rules, B = PT.balance.brand;

  const lively = s => s.lively !== false;
  const stars = s => (lively(s) ? s.brand || 0 : 0);
  // points on every sales visit, and what the name adds to the company's value
  const brandOdds = s => B.odds * stars(s);
  const brandWorth = s => B.worth * stars(s);
  const marketingOpen = s => lively(s) && s.week >= B.from;
  // what the next star costs
  const campaignCost = s => B.costs[Math.min(stars(s), B.costs.length - 1)];
  // where a new shop goes: to you, open to anyone, or to the rival out in front
  const draws = s => (stars(s) >= B.join ? 'you' : stars(s) >= B.open ? 'open' : 'rival');

  function campaign(s, ev) {
    s.cash -= campaignCost(s);
    s.brand = stars(s) + 1;
    s.adWeek = s.week;
    R.emit(ev, 'campaign', { n: s.brand });
  }

  // a star goes after every run of quiet weeks: people forget
  function fade(s, ev) {
    if (!lively(s)) return;
    if (s.week === B.from && !s.company) s.notices.push({ k: 'brandOpen' });
    if (!stars(s) || s.week - (s.adWeek || 0) < B.quiet) return;
    s.brand--;
    s.adWeek = s.week;
    R.emit(ev, 'faded', { n: s.brand });
    s.notices.push({ k: 'faded' });
  }

  Object.assign(R, { lively, stars, brandOdds, brandWorth, marketingOpen, campaignCost, draws, campaign, fade });
})(globalThis.PT || (globalThis.PT = {}));
