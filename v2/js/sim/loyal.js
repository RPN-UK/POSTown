// Keeping shops (GDD 29): a contract locks one in, one you have kept pays more, and shops ask to join. Pure.
// Which shop asks, and when, comes from the seed and the week, so the run's random numbers never move.
(function (PT) {
  'use strict';
  const R = PT.rules, B = PT.balance, C = B.contract, L = B.loyal, A = B.asks;
  const { YOU } = R;

  // ---------- contracts ----------
  // x.contract: the last week it covers. No rival can take a shop while it runs
  const contracted = (s, x) => R.lively(s) && x.owner === YOU && x.contract >= s.week;
  // a rep already on the doorstep of a shop you have had a while: too late to get a signature
  const repThere = (s, x) => (x.wonWeek !== s.week && s.plans.some(p => p.shop === x.i && !p.cancel))
    || (!!s.call && s.call.shop === x.i);
  function contractRefused(s, i) {
    const x = s.shops[i];
    if (!R.lively(s) || !x || x.owner !== YOU) return 'invalid';
    if (s.week < C.from) return 'opensWeek';
    if (contracted(s, x)) return 'contracted';
    if (repThere(s, x)) return 'repThere';
    return R.can(s, C.cost) ? null : 'noCash';
  }
  function contract(s, i, ev) {
    const x = s.shops[i];
    s.cash -= C.cost;
    x.contract = s.week + C.weeks - 1;
    // signed the week you win them, it sends home a rep who was already on the way
    s.plans = s.plans.filter(p => p.shop !== i);
    R.emit(ev, 'contract', { shop: i, until: x.contract });
  }
  // ran out as last week ended: renewing is a decision for this one
  const lapsed = (s, x) => R.lively(s) && x.owner === YOU && x.contract === s.week - 1;

  // ---------- loyal shops ----------
  // kept a while, a shop pays more (the big account pays enough already)
  const loyalShop = (s, x, week = s.week) => R.lively(s) && x.owner === YOU && !x.hero && week - x.wonWeek >= L.after;
  const stayFee = (s, x, week) => (loyalShop(s, x, week) ? L.fee : 0);

  // ---------- shops that ask to join ----------
  const free = (s, x) => x.owner !== YOU && !x.hero && !x.vacant && x.hearts <= A.hearts && !R.isShut(s, x)
    && R.tag(s, x) !== 'needs';
  // s.knock: {shop, from} for this week only. from: the loyal neighbour who sent them, or null when your name did
  function knock(s, ev) {
    delete s.knock;
    if (!R.lively(s) || s.week < C.from || s.week - (s.knocked || 0) < A.gap) return;
    const open = s.shops.filter(x => free(s, x));
    const kept = x => R.NEAR[x.i].map(i => s.shops[i]).find(y => loyalShop(s, y));
    const friends = open.filter(kept);
    const bring = friends.length ? A.loyal : 0, drawn = open.length ? A.brand[R.stars(s)] : 0;
    const roll = R.hash(s.seed, s.week, 77) % 100;
    if (roll >= bring + drawn) return;
    const list = roll < bring ? friends : open, x = list[R.hash(s.seed, s.week, 78) % list.length];
    s.knock = { shop: x.i, from: roll < bring ? kept(x).i : null };
    s.knocked = s.week;
    R.emit(ev, 'knock', { shop: x.i });
    s.notices.push({ k: 'knock', shop: x.i });
  }
  // still asking: nobody else has signed them since
  const knocking = (s, i) => !!s.knock && s.knock.shop === i && s.shops[i].owner !== YOU && !s.shops[i].vacant;
  // a yes that costs nothing: no visit, no pitch, and any rep on the way turns round
  function welcome(s, i, ev) {
    const x = s.shops[i], from = x.owner;
    delete s.knock;
    R.win(s, x, B.winHearts[s.difficulty]);
    s.plans = s.plans.filter(p => p.shop !== i);
    s.stats.wins++;
    R.emit(ev, 'signed', { shop: i, from });
    R.retarget(s);
  }

  // the new week: say which contracts have just run out
  function lapses(s) {
    for (const x of s.shops) if (lapsed(s, x)) s.notices.push({ k: 'lapsed', shop: x.i });
  }

  Object.assign(R, { contracted, contractRefused, contract, lapsed, lapses, loyalShop, stayFee, knock, knocking, welcome });
})(globalThis.PT || (globalThis.PT = {}));
