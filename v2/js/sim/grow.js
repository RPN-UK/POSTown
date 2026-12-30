// Growing what each customer pays (card payments, a business account, lending, the price plan) and buying a rival
// out. Pure (GDD 25). Runs that carry lively: false (the reference model's) have none of this.
(function (PT) {
  'use strict';
  const R = PT.rules, B = PT.balance, G = B.grow, O = B.buyout;
  const { YOU } = R;

  const growOpen = s => R.lively(s) && s.week >= G.from.pay;
  // the money tools you have launched, in ladder order; a customer with x.uses = n has the first n of them
  const launched = s => (R.lively(s) ? s.products || [] : []);
  const nextProduct = s => G.list[launched(s).length] || null;
  // what a customer's tools add to their week
  const extra = (s, x) => launched(s).slice(0, x.uses || 0).reduce((n, p) => n + G.fee[p] + R.upToolFee(s, p), 0);
  // two tools or more and they are hooked: they hold as if they had one more heart. An upgraded account needs one
  const hooked = (s, x) => (R.lively(s) && x.owner === YOU
    && x.uses >= (R.level(s, 'account') > 1 ? 1 : G.hooked) ? 1 : 0);

  // the price plan in force: Premium is charged only while your name is good enough to carry it
  function plan(s) {
    const p = (R.lively(s) && s.plan) || 'standard';
    return (G.plan[p].stars || 0) > R.stars(s) ? 'standard' : p;
  }
  const planFee = s => G.plan[plan(s)].fee;
  const planOdds = s => G.plan[plan(s)].odds;

  // the happiest customer ready for this tool takes it up
  function adopt(s, k, ev) {
    const ready = R.mine(s).filter(y => (y.uses || 0) === k && y.hearts >= 2).sort((a, b) => b.hearts - a.hearts || a.i - b.i);
    const x = ready[0];
    if (!x) return false;
    x.uses = k + 1;
    R.emit(ev, 'adopt', { shop: x.i, n: x.uses });
    return true;
  }
  function product(s, ev) {
    const p = nextProduct(s);
    s.cash -= G.cost[p];
    s.products = [...launched(s), p];
    R.emit(ev, 'product', { p });
    adopt(s, s.products.length - 1, ev);
  }
  // before payday: one more customer takes up each tool. Later tools first, so nobody takes two in a week
  function growWeek(s, ev) {
    let n = 0;
    for (let k = launched(s).length - 1; k >= 0; k--) {
      // upgraded payments sign two up a week
      const times = G.list[k] === 'pay' && R.level(s, 'pay') > 1 ? 2 : 1;
      for (let i = 0; i < times; i++) if (adopt(s, k, ev)) n++;
    }
    return n;
  }
  // the new week: what has just opened, and a lender now and then is not repaid
  function growNews(s, ev) {
    if (!R.lively(s)) return;
    if (s.week === G.from.pay && !launched(s).length) s.notices.push({ k: 'growOpen' });
    else for (const p of G.list) {
      if (s.week === G.from[p] && !launched(s).includes(p)) s.notices.push({ k: 'productOpen', p });
    }
    if (s.week === O.from) s.notices.push({ k: 'buyoutOpen' });
    // upgraded lending picks its borrowers: no more bad debt
    if (s.week % G.badEvery || !launched(s).includes('lend') || R.level(s, 'lend') > 1) return;
    const borrowers = R.mine(s).filter(x => x.uses >= G.list.length);
    if (!borrowers.length) return;
    const x = borrowers[R.hash(s.seed, s.week, 11) % borrowers.length];
    s.cash -= G.bad;
    R.emit(ev, 'badDebt', { shop: x.i, amount: G.bad });
    s.notices.push({ k: 'badDebt', shop: x.i });
  }

  function setPlan(s, id, ev) {
    s.plan = id;
    s.planWeek = s.week;
    R.emit(ev, 'pricing', { plan: id });
  }

  // a rival down to a few shops can be bought: everything they hold comes to you
  const buyPrice = (s, r) => O.perShop * R.count(s, r);
  function buyout(s, r, ev) {
    const theirs = s.shops.filter(x => x.owner === r);
    s.cash -= buyPrice(s, r);
    for (const x of theirs) R.win(s, x, B.winHearts[s.difficulty]);
    s.plans = s.plans.filter(p => p.r !== r);
    R.emit(ev, 'buyout', { r, shops: theirs.map(x => x.i) });
  }

  Object.assign(R, {
    growOpen, launched, nextProduct, extra, hooked, pricePlan: plan, planFee, planOdds, product, growWeek, growNews, setPlan,
    buyPrice, buyout,
  });
})(globalThis.PT || (globalThis.PT = {}));
