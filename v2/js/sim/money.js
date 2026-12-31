// Income, rent, wages, profit, value and funding offers (GDD 7). Pure.
(function (PT) {
  'use strict';
  const R = PT.rules, B = PT.balance;

  // what one of your shops pays in a normal week
  const price = (x, cut) => (x.busy ? B.busyFee : B.fee) * (cut ? B.cutRate : 1);
  // (x.free is the last week a Fair price shop pays nothing)
  // the price plan and the money tools a customer has taken up are on top (GDD 25)
  const fee = (s, x, week) => (x.hero ? B.heroFee : x.free >= week ? 0 : price(x, x.cut) + R.planFee(s)) + R.extra(s, x)
    + (x.addon ? B.addonFee : 0) + (s.ratesUntil >= week ? B.ratesFee : 0) + R.upFee(s, x) + R.stayFee(s, x, week);

  // fees from shops, then streets, café and advances. A shop closed that week pays nothing.
  function takingsParts(s, week = s.week) {
    let shops = 0, extras = 0;
    for (const x of s.shops) if (x.owner === R.YOU && x.shutter !== week) shops += fee(s, x, week);
    for (let r = 0; r < 4; r++) if (R.holds(s, R.YOU, r)) extras += B.streetFee;
    if (s.cafe) extras += B.cafeFee;
    if (s.advance) extras += B.advanceFee;
    // at the seaside the season moves the takings
    const rate = R.seasonRate(s, week);
    return { shops: Math.round(shops * rate), extras: Math.round(extras * rate) };
  }
  // plain leaves out the record weekend
  function income(s, plain) {
    const { shops, extras } = takingsParts(s);
    return (shops + extras) * (!plain && s.doubled === s.week ? 2 : 1);
  }
  // week 1 is free. The big account is one shop for rent.
  function rent(s, week = s.week) {
    if (week === 1) return 0;
    const n = R.mine(s).length;
    const full = B.rentBase + B.rentPer * Math.min(n, B.rentBigFrom) + B.rentPerBig * Math.max(0, n - B.rentBigFrom);
    return Math.round(full * R.upRent(s));
  }
  // due: the wage paid at hire this week is not charged again
  const wages = (s, due) => Object.keys(s.team).reduce((n, k) => n + (due && s.hiredNow[k] ? 0 : R.wageOf(s, k)), 0);
  // (the towns you have won pay on top, and are no part of this town's takings)
  const profit = s => income(s, true) + R.dividend(s) - rent(s) - wages(s) - R.budget(s);
  const can = (s, cost) => s.cash - cost >= B.limit;
  const sinks = (s, cost) => s.cash - cost + profit(s) < B.limit;
  // the amber words under a button that spends: payday danger, else the overdraft it leaves. The limit is
  // explained until spending has once taken you under.
  function spendWarning(s, cost) {
    const overdrawn = Math.max(0, cost - s.cash), danger = cost > 0 && sinks(s, cost);
    if (!(cost > 0) || (!overdrawn && !danger)) return null;
    const key = s.stats.overdrawn ? 'warn.overdrawn' : 'warn.limit';
    const words = { amount: PT.fmt.money(overdrawn), limit: PT.fmt.money(B.limit) };
    return { warn: PT.t(danger ? 'warn.sink' : key, words), overdrawn, danger };
  }

  // step 4 of End week (GDD 4.3)
  function payday(s, ev) {
    const times = s.doubled === s.week ? 2 : 1;
    const parts = takingsParts(s);
    const pay = { shops: parts.shops * times, extras: parts.extras * times, rent: rent(s), wages: wages(s, true) };
    if (s.company) pay.towns = R.dividend(s);
    const net = pay.shops + pay.extras + (pay.towns || 0) - pay.rent - pay.wages;
    // marketing never ends a run on its own: with no room for it, it stops and says so
    if (R.budget(s) && s.cash + net - R.budget(s) < B.limit) {
      s.budget = 0;
      s.paused = true;
    }
    if (R.budget(s)) pay.ads = R.budget(s);
    s.cash += net - (pay.ads || 0);
    const fees = pay.shops + pay.extras + (pay.towns || 0);
    R.emit(ev, 'money', Object.assign({ fees, rent: pay.rent, wages: pay.wages }, pay.ads ? { ads: pay.ads } : null));
    return pay;
  }

  const value = (s, cash = s.cash) => B.valuePerShop * R.count(s, R.YOU) + Math.max(0, cash) + R.brandWorth(s)
    + R.upWorth(s) + (s.company ? s.company.worth : 0);
  const stake = (worth, share) => Math.round(worth * share / 100);

  // the round you qualify for now, or null. The amount uses the shop count at the moment you accept.
  function fundOffer(s) {
    const n = R.count(s, R.YOU), name = 100 + B.brand.raise * R.stars(s);
    const late = s.week >= B.seedFrom + B.seedLateWeeks && n >= B.seedLateShops;
    if (s.rounds === 0 && ((s.week >= B.seedFrom && n >= B.seedShops) || late)) {
      return { round: 'seed', amount: Math.round(B.seedPerShop * n * name / 100), share: B.seedShare };
    }
    if (s.rounds === 1 && s.week >= B.seriesFrom && n >= B.seriesShops) {
      return { round: 'seriesA', amount: Math.round(B.seriesPerShop * n * name / 100), share: B.seriesShare };
    }
    return null;
  }
  // offered as a card on an odd week first, then it stays in Money
  const fundOpen = s => (s.offered > s.rounds ? fundOffer(s) : null);

  function fund(s, ev) {
    const f = fundOffer(s);
    // a damaged save can name a round that is not on offer
    if (!f) return;
    s.cash += f.amount;
    s.share = f.share;
    s.rounds++;
    s.log.push({ week: s.week, card: 'funding', choice: 'a', shop: null, r: null });
    R.emit(ev, 'funded', { amount: f.amount, share: f.share });
  }

  Object.assign(R, {
    price, fee, takingsParts, income, rent, wages, profit, can, sinks, spendWarning, payday, value, stake, fundOffer, fundOpen, fund,
  });
})(globalThis.PT || (globalThis.PT = {}));
