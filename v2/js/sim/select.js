// preview, tutorial steps and the public PT.sim (docs/ARCHITECTURE.md section 6). Never random, never changes the state.
(function (PT) {
  'use strict';
  const R = PT.rules, B = PT.balance, SHOPS = PT.shops;
  const { YOU, GREY } = R;
  const PATEL = SHOPS.RUN1.findIndex(x => x.id === 'patel'), RECAP_STEP = [0, 7, 12, 16], ROWS = [0, 1, 2, 3];

  // ---------- tutorial (GDD 14, run 1) ----------
  // Step 10's shop: yours on 1 heart, safe or saved by one more heart. One under attack comes first. Never one that
  // would be lost anyway.
  function fragile(s) {
    const list = R.mine(s).filter(x => x.hearts === 1 && R.savable(s, x.i));
    const attacked = R.threatened(s);
    return list.find(x => attacked.includes(x.i)) || list[0] || null;
  }
  function stepOf(s) {
    if (!s.run1 || s.tut.off || s.phase === 'over' || s.week > 3) return 0;
    if (s.phase === 'recap') return RECAP_STEP[s.week];
    if (s.week === 1) {
      if (s.shops[SHOPS.ROSA].owner !== YOU) return 1;
      if (s.visits < 1) return 6;
      const tony = s.shops[SHOPS.TONY];
      return tony.owner !== YOU && R.tag(s, tony) === 'ready' ? 4 : 0;
    }
    // GDD 14 order: the street next door first, then what is still new once a visit has gone elsewhere
    if (s.week === 2) {
      if (ROWS.some(r => R.holds(s, YOU, r))) return 9;
      if (s.visits < 1) return 0;
      if (s.visits < 2 && fragile(s)) return 10;
      // with a shop about to go and nothing to teach, say nothing: the Next line then names the danger
      return R.threatened(s).length ? 0 : 8;
    }
    if (R.threatened(s).length) return 13;
    return s.tut.threat ? 15 : 0;
  }
  // steps 1, 4 and 6 are the only ones that lock
  function lockOf(s) {
    if (s.week !== 1 || s.phase !== 'plan') return null;
    const step = stepOf(s);
    if (step === 1) return { type: 'pitch', shop: SHOPS.ROSA };
    if (step === 4) return { type: 'pitch', shop: SHOPS.TONY };
    return step === 6 ? { type: 'endWeek' } : null;
  }
  function tutShop(s, step) {
    if (step === 1) return SHOPS.ROSA;
    if (step === 4) return SHOPS.TONY;
    if (step === 8) return s.shops[PATEL].owner !== YOU && R.tag(s, s.shops[PATEL]) === 'ready' ? PATEL : null;
    if (step === 10) return fragile(s).i;
    return step === 13 ? R.threatened(s)[0] : null;
  }
  function tut(s) {
    const step = stepOf(s);
    return step ? { step, shop: tutShop(s, step), lock: lockOf(s) } : null;
  }

  // ---------- preview ----------
  // the rival whose rep would still be coming once the shop was yours; winning it can change who is left to send one
  function repFor(s, x) {
    const plan = s.plans.find(p => p.shop === x.i && !p.cancel);
    if (!plan) return null;
    const t = R.clone(s);
    R.take(t, t.shops[x.i], YOU, 1);
    return R.resolve(t, null).gone.includes(x.i) ? null : plan.r;
  }
  // ahead: 0 in a plan week; 1 once the week has ended, so shut shops are read as of next week
  const plan = s => s.phase === 'plan';
  function shopView(s, x, ahead) {
    const yours = x.owner === YOU, r = R.row(x.i);
    const view = {
      i: x.i, owner: x.owner, tag: null, theirs: R.loyalty(s, x), yours: 0, gold: R.goldHeart(s, x) && !R.wavering(s, x),
      wavering: false, reach: false, cut: !!x.cut,
      short: 0, chips: [], fixes: [], shutWeeks: 0, shutBy: null, repComing: null, takesStreet: false,
      fee: 0, cap: 3, canAdd: false, closed: false,
      lock: R.lockFee(s, x), kit: x.kit === s.week, moving: x.moving === s.week && x.hearts < 2,
      // under contract until this week; lockable now; lapsed last week; pays the loyal extra; asking to join
      sealed: R.contracted(s, x) ? x.contract : 0, canLock: plan(s) && !R.contractRefused(s, x.i), lapsed: R.lapsed(s, x),
      loyal: R.loyalShop(s, x), knock: R.knocking(s, x.i) ? s.knock : null,
    };
    if (yours) {
      Object.assign(view, {
        fee: R.fee(s, x, s.week + ahead), cap: R.cap(s, x), canAdd: R.canAddon(s, x), closed: x.shutter === s.week,
      });
      return view;
    }
    view.repComing = repFor(s, x);
    view.takesStreet = R.onStreet(s, YOU, r) === B.streetSize - 1;
    if (x.hero) {
      view.tag = s.week < B.heroFrom ? 'locked' : 'court';
      return view;
    }
    const shut = x.shutUntil >= s.week + ahead;
    view.yours = R.offer(s, x);
    view.short = Math.max(0, view.theirs - view.yours);
    view.tag = shut ? 'shut' : R.gated(s, x) ? 'needs' : view.short ? 'short' : 'ready';
    Object.assign(view, { wavering: !shut && R.wavering(s, x), reach: !ahead && R.reach(s, x), fee: R.price(x, false) + R.planFee(s) });
    if (!ahead) Object.assign(view, { mood: R.mood(s, x.i), warm: x.warm || 0, kind: x.kind || 'easy', sure: R.sure(s, x) });
    if (view.reach) view.fee = R.price(x, true) + R.planFee(s);
    if (shut) Object.assign(view, { shutWeeks: x.shutUntil - s.week + 1 - ahead, shutBy: x.shutBy });
    const next = R.nextDoor(s, YOU, x.i), built = !!s.built[x.need];
    if (next) view.chips.push('next');
    if (built) view.chips.push('feature');
    if (view.tag === 'short' || view.tag === 'needs') {
      if (!next) view.fixes.push('next');
      if (!built || view.tag === 'needs') view.fixes.push('feature');
      if (view.gold) view.fixes.push('street');
    }
    return view;
  }

  // a shop next door that you could win now and that would send the rep home empty handed
  function neighbourSave(s, i) {
    if (s.visits < 1) return null;
    for (const j of R.NEAR[i]) {
      const y = s.shops[j];
      if (y.owner === YOU || y.hero || R.tag(s, y) !== 'ready') continue;
      const t = R.clone(s);
      R.win(t, t.shops[j], B.winHearts[t.difficulty]);
      if (!R.simulate(t, true).lost.has(i)) return j;
    }
    return null;
  }
  // every plan aimed at a shop of yours. falls is exactly what End week would do now.
  function threatsOf(s, done) {
    const lost = new Set(done.lost.map(l => l.shop));
    const gone = new Set(done.gone);
    const coming = s.plans.filter(p => s.shops[p.shop].owner === YOU && !gone.has(p.shop));
    return coming.sort((a, b) => a.shop - b.shop).map(p => {
      const falls = lost.has(p.shop);
      let nums = { brings: R.rivalOffer(s, p), has: R.loyalty(s, s.shops[p.shop]) };
      // when an earlier move or Omar changes the answer, give the numbers the rep will actually meet
      if (!p.cancel && nums.brings >= nums.has !== falls) nums = done.at[p.shop];
      return {
        shop: p.shop, r: p.r, brings: nums.brings, has: nums.has, falls, savable: falls && R.savable(s, p.shop),
        chips: R.chipsOf(s, p), neighbourSaves: falls ? neighbourSave(s, p.shop) : null, cancelled: !!p.cancel,
        mended: done.mended === p.shop, matchCost: R.matchCost(s), nextMatchCost: R.matchCost(s, 1),
      };
    });
  }

  // a payment as a negative line, never minus nothing
  const out = v => (v ? -v : 0);
  function moneyOf(s, after, done) {
    const plan = s.phase === 'plan', week = plan ? s.week : s.week + 1, parts = R.takingsParts(s, week);
    const income = parts.shops + parts.extras, rent = R.rent(s, week), wages = R.wages(s), towns = R.dividend(s);
    const ads = R.budget(s), profit = income + towns - rent - wages - ads;
    const lines = plan
      ? { shops: done.pay.shops, extras: done.pay.extras + done.bonus, rent: out(done.pay.rent), wages: out(done.pay.wages) }
      : { shops: parts.shops, extras: parts.extras, rent: out(rent), wages: out(wages) };
    if (s.company) lines.towns = plan ? done.pay.towns || 0 : towns;
    if (R.marketingOpen(s)) lines.ads = out(plan ? done.pay.ads : ads);
    lines.total = lines.shops + lines.extras + lines.rent + lines.wages + (lines.towns || 0) + (lines.ads || 0);
    const due = plan ? after.cash - s.cash : profit;
    let warning = null;
    if (s.phase !== 'over') {
      // the bonus is paid after the cash test, so it cannot save you
      if (s.cash + (plan ? due - done.bonus : profit) < B.limit) warning = 'broke';
      else if (s.cash + (plan ? due : profit) + profit < B.limit) warning = 'twoPaydays';
    }
    return { income, rent, wages, profit, due, warning, lines };
  }

  // a rival's countdown: on while it still has its nine, or would again by the week's end
  function countdown(s, after) {
    const r = s.rivals.find(o => s.rivalCrown[o] > 0
      && (R.count(s, o) >= B.rivalCrownShops || after.rivalCrown[o] > s.rivalCrown[o]));
    // last: one more week-end like this ends the run
    return r ? { line: { key: 'rivalCrown', r, n: s.rivalCrown[r] }, last: s.rivalCrown[r] >= B.crownWeeks - 1 } : null;
  }
  function nextLine(s, threats, rival) {
    if (rival && rival.last) return rival.line;
    const falling = threats.filter(t => t.falls);
    if (falling.length) return { key: 'danger', shop: (falling.find(t => s.shops[t.shop].hero) || falling[0]).shop };
    if (s.crown > 0) return { key: 'crown', n: s.crown };
    if (rival) return rival.line;
    const row = R.nearStreet(s);
    if (row !== null) return { key: 'takeStreet', row };
    const win = R.winGoal(s);
    if (win.type !== 'shops') return { key: win.met ? 'holdWeek' : 'goal' };
    const short = win.need - win.have;
    // shops enough but takings short: the goal line says by how much
    return short > 0 ? { key: 'moreShops', n: short } : { key: win.met ? 'holdWeek' : 'goal' };
  }
  // In the order of what leaves you least time: a countdown in its last week outranks everything but going broke
  // at this week-end, and any countdown outranks a strike, which waits weeks for the next review.
  function statusOf(s, money, rival) {
    if (s.week >= R.lastWeek(s)) return { key: 'lastWeek' };
    if (rival && rival.last && money.warning !== 'broke') return rival.line;
    if (money.warning) return { key: money.warning };
    if (rival) return rival.line;
    if (s.fails > 0) return { key: 'strike' };
    // what the next payday will really change your cash by, the same figure as the Money panel
    return s.crown > 0 ? { key: 'holding', n: s.crown } : { key: 'weekly', amount: money.due };
  }

  function boardOf(s, ahead) {
    const week = R.REVIEW_WEEKS.find(w => w >= s.week + ahead);
    if (week === undefined) return null;
    const [shops, takings, happy] = R.targets(s, week);
    return {
      week, inWeeks: week - s.week, show: week - s.week <= 1,
      shops: [R.count(s, YOU), shops], takings: [R.boardTakings(s), takings], happy: [R.happyShops(s), happy],
    };
  }
  function featuresOf(s) {
    const out = {};
    for (const f of SHOPS.FEATURES) {
      out[f] = {
        cost: R.buildCost(s), weeks: R.buildWeeks(s), n: s.shops.filter(x => x.owner !== YOU && !x.vacant && x.need === f).length,
        built: !!s.built[f], ready: s.building && s.building.feature === f ? s.building.ready : null,
      };
    }
    return out;
  }
  function teamOf(s) {
    const out = {};
    for (const who of SHOPS.TEAM) {
      out[who] = {
        wage: R.wageOf(s, who), state: R.teamState(s, who), opens: B.hireFrom[who],
        back: (s.gone[who] || 0) > s.week ? s.gone[who] : null,
      };
    }
    return out;
  }
  function fundView(s) {
    const f = s.phase === 'plan' ? R.fundOpen(s) : null;
    if (!f) return null;
    const stake = [R.stake(R.value(s), s.share), R.stake(R.value(s, s.cash + f.amount), f.share)];
    return { round: f.round, amount: f.amount, share: f.share, stake };
  }

  // the visit that is open, as the screen may see it: no chance is known until the answer is given
  function saleView(s) {
    const v = s.sale;
    if (!v) return null;
    const order = v.flip ? ['b', 'a'] : ['a', 'b'];
    const choices = v.answer ? [] : order.map(choice => ({ choice, cost: R.askCost(s, choice) }));
    const { shop, word, cut, ask, mood, answer, odds } = v;
    return { shop, word, cut, ask, mood, answer, odds, choices, good: answer ? R.answerWorth(s, answer) > 0 : null };
  }
  // the town just after a yes to the right words, for a screen that has to warn before the visit is made
  function ifSigned(state, i, cut) {
    const next = R.clone(state), x = next.shops[i];
    next.visits--;
    R.sign(next, x, { word: x.worry, cut }, x.worry, []);
    return next;
  }

  // the Grow panel: who you serve, what each pays and what can be added (GDD 25)
  function growOf(s, week) {
    const mine = R.mine(s), takings = R.takingsParts(s, week).shops, G = B.grow;
    const products = G.list.map((p, k) => ({
      p, live: R.launched(s).includes(p), next: R.nextProduct(s) === p, cost: G.cost[p], fee: G.fee[p], from: G.from[p],
      users: mine.filter(x => (x.uses || 0) > k).length,
    }));
    return {
      customers: mine.length, revenue: takings, arpu: mine.length ? Math.round(takings / mine.length) : 0,
      share: Math.round((100 * mine.length) / s.shops.length), products, plan: R.pricePlan(s), chosen: s.plan || 'standard',
      brand: R.stars(s), budget: R.budget(s),
    };
  }

  // every upgrade: where it stands, and what the next level costs and is worth today (GDD 27)
  function upsOf(s) {
    const out = {};
    for (const k of [...SHOPS.FEATURES, ...B.grow.list, ...R.tracks]) {
      const level = R.level(s, k), max = R.upTop(k), more = level < max;
      out[k] = { level, max, cost: more ? R.upCost(s, k) : 0, value: more ? R.upValue(s, k) : null };
    }
    return out;
  }

  // everything the screen needs to know in advance. It plays End week on a copy, so it cannot disagree with apply.
  function preview(s) {
    const plan = s.phase === 'plan', ahead = plan ? 0 : 1, h = R.hero(s);
    const after = plan ? R.clone(s) : s;
    const done = plan ? R.endWeek(after, []) : { lost: [], gone: [], at: {}, mended: null, bonus: 0 };
    const threats = threatsOf(s, done), money = moneyOf(s, after, done), rival = countdown(s, after);
    const counts = { you: R.count(s, YOU) };
    for (const r of s.rivals) counts[r] = R.count(s, r);
    const value = R.value(s), win = R.winGoal(s);
    return {
      // goal: the length of the shop race on the bar. win: what wins this town
      goal: win.type === 'retail' ? win.need : R.goal(s), win, counts, rank: R.rankOf(s), ranks: R.ranks(s),
      shops: s.shops.map(x => shopView(s, x, ahead)), threats,
      sale: saleView(s), mend: done.mended, streets: ROWS.map(r => R.holder(s, r)), money, features: featuresOf(s), team: teamOf(s),
      fund: fundView(s), value: { value, stake: R.stake(value, s.share) }, board: boardOf(s, ahead),
      big: {
        shop: h.i, owner: h.owner, hearts: h.hearts, pips: s.pips, locked: s.week < B.heroFrom, opens: B.heroFrom,
        careIn: h.owner === YOU ? s.care + B.neglectWeeks - s.week : null,
      },
      cafe: { open: s.cafe, unlocked: s.week >= B.cafeFrom, cost: B.cafeCost },
      grow: growOf(s, s.week + ahead), ups: upsOf(s), weekVisits: R.visitsFor(s),
      // a town further on: the version shops want there, and the week it must be won by (GDD 28)
      wants: R.wants(s), lastWeek: R.lastWeek(s), towns: R.townsWon(s), townPays: R.townPays(s),
      rivalry: { on: R.duelOn(s), foe: R.nemesis(s), edge: !!s.duel && R.duelEdge(s, s.duel.shop) },
      unlocked: {
        grow: R.growOpen(s), company: !!s.company,
        race: s.week >= 2, money: s.week >= 2, hq: !!s.company || s.week >= B.buildFrom,
        big: s.week >= B.heroFrom, cafe: s.week >= B.cafeFrom,
      },
      next: nextLine(s, threats, rival), status: statusOf(s, money, rival),
    };
  }

  // ---------- the public face ----------
  // never changes the state given to it
  function apply(state, action) {
    const c = R.check(state, action);
    if (!c.ok) return { ok: false, state, events: [], reason: c.reason };
    const next = R.clone(state);
    return { ok: true, state: next, events: R.execute(next, action) };
  }
  // the same, on the state itself, for bots that play thousands of weeks
  const applyInPlace = (state, action) => (R.check(state, action).ok ? R.execute(state, action) : []);

  Object.assign(R, { stepOf, lockOf });
  PT.sim = Object.freeze({
    newRun: R.newRun, check: R.check, apply, applyInPlace, preview, ifSigned, cardView: R.cardView, tut, count: R.count, holds: R.holds,
    UNDOABLE: Object.freeze(['look', 'addon', 'court', 'match', 'build', 'hire', 'letGo', 'fund', 'cafe',
      'budget', 'contract', 'welcome', 'product', 'plan', 'buyout', 'upgrade']),
    nemesis: R.nemesis, carry: R.carry, expandTo: R.expandTo,
  });
})(globalThis.PT || (globalThis.PT = {}));
