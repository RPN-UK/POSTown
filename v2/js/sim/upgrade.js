// Upgrades (GDD 27): features and money tools gain levels, and the business has three tracks of its own. Paid once, in
// force at once. Pure. Runs that carry lively: false (the reference model's) have none of this.
(function (PT) {
  'use strict';
  const R = PT.rules, B = PT.balance, U = B.up;
  const { YOU } = R;
  const TRACKS = Object.freeze(['sales', 'service', 'ops']);
  const isFeature = k => PT.shops.FEATURES.includes(k);
  const isTool = k => B.grow.list.includes(k);
  const isKey = k => TRACKS.includes(k) || isFeature(k) || isTool(k);

  const bought = (s, k) => (R.lively(s) && s.up && s.up[k]) || 0;
  // its level now, 0 = not there yet: a feature or a tool is level 1 once built or launched
  function level(s, k) {
    if (isFeature(k)) return s.built[k] ? 1 + bought(s, k) : 0;
    if (isTool(k)) return R.launched(s).includes(k) ? 1 + bought(s, k) : 0;
    return bought(s, k);
  }
  const top = k => (isTool(k) ? 2 : 3);
  const has = (s, k, n) => level(s, k) >= n;
  // the week the next level of it goes on sale
  // (a company that has done it before need not wait)
  const opens = (s, k) => (s.company ? 1 : level(s, k) >= 2 ? U.top : U.from);

  // ---------- what they cost ----------
  // bulk buying: builds, matches and upgrades come cheaper
  const cheaper = (s, amount) => (has(s, 'ops', 2) ? Math.round((amount * U.ops.price) / 50) * 50 : amount);
  function cost(s, k) {
    const n = level(s, k);
    if (n >= top(k)) return 0;
    if (isFeature(k)) return cheaper(s, U.feature.cost[Math.max(0, n - 1)]);
    if (isTool(k)) return cheaper(s, U.tool.cost[k]);
    return cheaper(s, U[k].cost[n]);
  }
  // why it cannot be bought, money aside, or null
  function refused(s, k) {
    if (!R.lively(s) || !isKey(k)) return 'invalid';
    if (!level(s, k) && isFeature(k)) return 'buildFirst';
    if (!level(s, k) && isTool(k)) return 'launchFirst';
    if (level(s, k) >= top(k)) return 'topLevel';
    // the business is not upgraded round an empty product
    if (!isFeature(k) && !s.nBuilt) return 'featureFirst';
    return s.week < opens(s, k) ? 'opensWeek' : null;
  }

  // ---------- what they do ----------
  // a week's extra from one shop: an upgraded feature it wants, and happy customers
  const fee = (s, x) => (has(s, x.need, 2) ? U.feature.pay : 0)
    + (x.owner === YOU && x.hearts >= 3 && has(s, 'service', 2) ? U.service.happy : 0);
  const toolFee = (s, p) => (bought(s, p) ? U.tool.fee[p] : 0);
  // account managers, and a best-in-town feature, each make your shop one heart harder to take
  const hold = (s, x) => (x.owner !== YOU ? 0
    : (has(s, 'service', 3) ? U.service.hold : 0) + (has(s, x.need, 3) ? 1 : 0));
  const odds = s => (has(s, 'sales', 1) ? U.sales.odds : 0);
  const extraVisits = s => (has(s, 'sales', 2) ? U.sales.visits : 0);
  const extraHearts = s => (has(s, 'sales', 3) ? U.sales.hearts : 0);
  const extraWeeks = s => (has(s, 'service', 1) ? U.service.weeks : 0);
  const rentShare = s => (has(s, 'ops', 1) ? U.ops.rent : 1);
  const wageOf = (s, who) => B.wage[who] - (has(s, 'ops', 3) ? U.ops.wage : 0);
  const worth = s => U.worth * Object.values((R.lively(s) && s.up) || {}).reduce((n, v) => n + v, 0);

  // best in town: their shops that want it take notice, as they did when it first shipped
  const shaken = (s, f) => s.shops.filter(x => x.need === f && R.isRival(x.owner) && !x.hero && x.hearts > 1);

  // what the next level would be worth today, for the screen that sells it
  function value(s, k) {
    const n = level(s, k) + 1, mine = R.mine(s);
    if (isFeature(k)) {
      const using = mine.filter(x => x.need === k).length;
      return n === 2 ? { shops: using, weekly: using * U.feature.pay } : { shops: using, theirs: shaken(s, k).length };
    }
    if (isTool(k)) {
      const users = mine.filter(x => (x.uses || 0) > B.grow.list.indexOf(k)).length;
      return { shops: users, weekly: users * U.tool.fee[k] };
    }
    if (k === 'service' && n === 2) {
      const happy = mine.filter(x => x.hearts >= 3).length;
      return { shops: happy, weekly: happy * U.service.happy };
    }
    if (k === 'ops' && n === 1) return { weekly: R.rent(s, s.week + 1) - Math.round(R.rent(s, s.week + 1) * U.ops.rent) };
    if (k === 'ops' && n === 3) return { weekly: Object.keys(s.team).length * U.ops.wage };
    return {};
  }

  function upgrade(s, k, ev) {
    s.cash -= cost(s, k);
    s.up = { ...s.up, [k]: bought(s, k) + 1 };
    const n = level(s, k), down = isFeature(k) && n === 3 ? shaken(s, k) : [];
    for (const x of down) x.hearts--;
    // a visit you have just paid for is yours this week, and promises already made get the extra time
    if (k === 'sales' && n === 2) s.visits += U.sales.visits;
    if (k === 'service' && n === 1) for (const x of R.mine(s)) if (x.due) x.due += U.service.weeks;
    R.emit(ev, 'upgrade', { key: k, n });
    for (const x of down) R.emit(ev, 'hearts', { shop: x.i, delta: -1, by: 'upgrade' });
  }
  // the new week: say once that upgrades, and later the top level, have opened
  function news(s) {
    if (!R.lively(s) || s.company) return;
    if (s.week === U.from) s.notices.push({ k: 'upOpen' });
    if (s.week === U.top) s.notices.push({ k: 'upTop' });
  }

  Object.assign(R, {
    level, upTop: top, upOpens: opens, upCost: cost, upRefused: refused, upFee: fee, upToolFee: toolFee, upHold: hold,
    upOdds: odds, upVisits: extraVisits, upHearts: extraHearts, upWeeks: extraWeeks, upRent: rentShare, wageOf,
    upWorth: worth, upValue: value, upgrade, upNews: news, cheaper, tracks: TRACKS,
  });
})(globalThis.PT || (globalThis.PT = {}));
