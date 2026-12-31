// check and apply for the player's actions (GDD 8, 19.2). Codes are checked in the order of ARCHITECTURE 6.2.
(function (PT) {
  'use strict';
  const R = PT.rules, B = PT.balance, SHOPS = PT.shops;
  const { YOU } = R;
  // refusals the player is never shown, because no button exists for them
  const SILENT = new Set(['phase', 'invalid', 'shut', 'short']);

  const fail = (code, params) => ({ code, params });
  const featureName = f => PT.t('feature.' + f + '.name');
  const needs = (code, f) => fail(code, { feature: featureName(f) });
  // a shop in a town further on may want a newer version than the one you have (GDD 28)
  const wanted = (s, f) => fail('needs', { feature: s.built[f]
    ? PT.t('up.versionOf', { feature: featureName(f), n: R.wants(s) }) : featureName(f) });
  // the card security audit can be answered with a visit, so one is kept back while it waits
  const noVisits = s => {
    if (s.visits < 1) return fail('noVisits');
    return s.visits === 1 && s.card && s.card.id === 'audit' ? fail('answerCard') : null;
  };
  const planOn = (s, i) => s.plans.find(p => p.shop === i && !p.cancel);
  const yours = (s, i) => (s.shops[i] && s.shops[i].owner === YOU ? s.shops[i] : null);

  const CHECK = {
    pitch(s, a) {
      const x = s.shops[a.shop];
      if (!x || x.owner === YOU || x.hero || !SHOPS.WORDS.includes(a.word)) return fail('invalid');
      const t = R.tag(s, x);
      if (t === 'shut') return fail('shut');
      if (t === 'needs') return wanted(s, x.need);
      // half price is offered only where it is the heart that was missing
      if (a.cut ? !R.reach(s, x) : t === 'short') return fail(t === 'short' ? 'short' : 'invalid');
      if (x.greyed.includes(a.word)) return fail('greyed');
      // a locked-in shop is only worth knocking on with the way out in your pocket
      if (R.locked(s, x) && !R.can(s, R.lockFee(s, x))) return fail('noCash');
      // one visit at a time (GDD 6.9)
      return s.sale ? fail('midVisit') : noVisits(s);
    },
    answer(s, a) {
      if (!s.sale || s.sale.answer !== null || (a.choice !== 'a' && a.choice !== 'b')) return fail('invalid');
      const cost = R.askCost(s, a.choice);
      return !cost || R.can(s, cost + R.lockFee(s, s.shops[s.sale.shop])) ? null : fail('noCash');
    },
    close(s, a) {
      if (!s.sale || (a.how !== 'ask' && a.how !== 'later')) return fail('invalid');
      return a.how === 'ask' && s.sale.answer === null ? fail('invalid') : null;
    },
    look(s, a) {
      const x = yours(s, a.shop);
      if (!x) return fail('invalid');
      // a promised visit, or one to clear away free kit, can always be made, however many hearts the shop has
      if (x.vow !== 'people' && x.kit !== s.week && !x.struggle) {
        if (!x.hero && x.hearts >= 3) return fail('full');
        if (!x.hero && x.hearts >= R.cap(s, x)) return needs('needsThird', x.need);
      }
      return noVisits(s);
    },
    addon(s, a) {
      const x = yours(s, a.shop);
      if (!x || x.hero) return fail('invalid');
      if (!R.met(s, x.need)) return wanted(s, x.need);
      return x.addon ? fail('added') : noVisits(s);
    },
    court(s) {
      const h = R.hero(s);
      if (h.owner === YOU) return fail('invalid');
      if (s.week < B.heroFrom) return fail('opensWeek', { n: B.heroFrom });
      if (s.pipWeek === s.week) return fail('visited');
      if (s.pips >= B.courtVisits - 1 && !R.met(s, h.need)) return wanted(s, h.need);
      return noVisits(s);
    },
    match(s, a) {
      if (!planOn(s, a.shop) || !yours(s, a.shop) || !R.simulate(s, false).lost.has(a.shop)) return fail('invalid');
      if (s.matches >= R.matchMax(s)) return fail('matched');
      return R.can(s, R.matchCost(s)) ? null : fail('noCash');
    },
    build(s, a) {
      if (!SHOPS.FEATURES.includes(a.feature)) return fail('invalid');
      if (s.week < B.buildFrom) return fail('opensWeek', { n: B.buildFrom });
      if (s.built[a.feature]) return fail('built');
      if (s.building) return fail('oneBuild');
      return R.can(s, R.buildCost(s)) ? null : fail('noCash');
    },
    hire(s, a) {
      if (!SHOPS.TEAM.includes(a.who) || s.team[a.who]) return fail('invalid');
      if (s.week < B.hireFrom[a.who]) return fail('opensWeek', { n: B.hireFrom[a.who] });
      if ((s.gone[a.who] || 0) > s.week) return fail('backWeek', { n: s.gone[a.who] });
      return R.can(s, R.wageOf(s, a.who)) ? null : fail('noCash');
    },
    letGo(s, a) {
      if (!SHOPS.TEAM.includes(a.who) || !s.team[a.who] || s.leaving[a.who]) return fail('invalid');
      // no hiring someone for one job and letting them go the same week (GDD 8.9)
      return s.hiredNow[a.who] ? fail('newHire') : null;
    },
    fund: s => (R.fundOpen(s) ? null : fail('notOffered')),
    // free to change: it is paid with the wages, not here
    budget(s, a) {
      if (!R.lively(s) || !R.BUDGETS.includes(a.amount)) return fail('invalid');
      if (!R.marketingOpen(s)) return fail('opensWeek', { n: B.brand.from });
      if (R.budget(s) === a.amount) return fail('onBudget');
      return !a.amount || R.can(s, a.amount) ? null : fail('noCash');
    },
    contract(s, a) {
      const no = R.contractRefused(s, a.shop);
      return no ? fail(no, no === 'opensWeek' ? { n: B.contract.from } : undefined) : null;
    },
    welcome: (s, a) => (R.knocking(s, a.shop) ? null : fail('invalid')),
    // money tools go on sale in order, each from its own week (GDD 25)
    product(s, a) {
      const p = R.nextProduct(s), from = B.grow.from[a.p];
      if (!R.lively(s) || !from) return fail('invalid');
      if (R.launched(s).includes(a.p)) return fail('built');
      if (s.week < from) return fail('opensWeek', { n: from });
      if (a.p !== p) return fail('needsFirst', { product: PT.t('product.' + p + '.name') });
      return R.can(s, B.grow.cost[p]) ? null : fail('noCash');
    },
    plan(s, a) {
      const plan = B.grow.plan[a.plan];
      if (!R.lively(s) || !plan) return fail('invalid');
      if (!R.growOpen(s)) return fail('opensWeek', { n: B.grow.from.pay });
      if ((s.plan || 'standard') === a.plan) return fail('onPlan');
      if ((plan.stars || 0) > R.stars(s)) return fail('needStars', { n: plan.stars });
      return s.planWeek === s.week ? fail('priceSet') : null;
    },
    buyout(s, a) {
      if (!R.lively(s) || !s.rivals.includes(a.r)) return fail('invalid');
      if (s.week < B.buyout.from) return fail('opensWeek', { n: B.buyout.from });
      const n = R.count(s, a.r);
      if (!n) return fail('invalid');
      if (n > B.buyout.most) return fail('tooBig', { n: B.buyout.most });
      // nobody lends for a takeover: it is paid from cash
      return s.cash >= R.buyPrice(s, a.r) ? null : fail('noCash');
    },
    upgrade(s, a) {
      const no = R.upRefused(s, a.key);
      if (no) return fail(no, no === 'opensWeek' ? { n: R.upOpens(s, a.key) } : undefined);
      return R.can(s, R.upCost(s, a.key)) ? null : fail('noCash');
    },
    cafe(s) {
      if (s.cafe) return fail('invalid');
      if (s.week < B.cafeFrom) return fail('opensWeek', { n: B.cafeFrom });
      return R.can(s, B.cafeCost) ? null : fail('noCash');
    },
    card(s, a) {
      const o = R.options(s).find(x => x.choice === a.choice);
      if (!o) return fail('invalid');
      const why = R.blocked(s, o);
      return why ? fail(why) : null;
    },
    duel(s, a) {
      const no = R.duelRefused(s, a.shop);
      if (no) return no === 'needs' ? wanted(s, s.shops[a.shop].need) : fail(no);
      if (s.sale) return fail('midVisit');
      // answering a call takes no visit and no money
      const cost = R.duelStake(s, a.shop);
      return cost ? noVisits(s) || (R.can(s, cost) ? null : fail('noCash')) : null;
    },
    tactic: (s, a) => (R.duelRunning(s) && R.tactics.includes(a.choice) ? null : fail('invalid')),
    duelDone: s => (s.duel && s.duel.over ? null : fail('invalid')),
    endWeek: s => (s.card ? fail('answerCard') : s.sale ? fail('midVisit') : null),
    nextWeek: () => null,
    skipHelp: s => (s.run1 && !s.tut.off ? null : fail('invalid')),
  };

  // what a spending action costs, for the amber warning
  const COST = {
    match: s => R.matchCost(s), contract: () => B.contract.cost, build: s => R.buildCost(s), cafe: () => B.cafeCost,
    hire: (s, a) => R.wageOf(s, a.who), upgrade: (s, a) => R.upCost(s, a.key),
    product: (s, a) => B.grow.cost[a.p], buyout: (s, a) => R.buyPrice(s, a.r), answer: (s, a) => R.askCost(s, a.choice),
    duel: (s, a) => R.duelStake(s, a.shop),
    card: (s, a) => -R.options(s).find(x => x.choice === a.choice).cash,
  };

  const refuse = f => ({ ok: false, code: f.code, reason: SILENT.has(f.code) ? '' : PT.t('reason.' + f.code, f.params) });
  function check(s, a) {
    const type = a && a.type;
    if (!Object.prototype.hasOwnProperty.call(CHECK, type)) return refuse(fail('invalid'));
    if (s.phase !== (type === 'nextWeek' ? 'recap' : 'plan')) return refuse(fail('phase'));
    const lock = R.lockOf(s);
    if (lock && lock.type === 'pitch' && type !== 'skipHelp' && !(type === 'pitch' && a.shop === lock.shop)) {
      return refuse(fail(lock.shop === SHOPS.ROSA ? 'rosaFirst' : 'tonyFirst'));
    }
    // a showdown is finished before anything else is done
    if (R.duelRunning(s) && type !== 'tactic' && type !== 'skipHelp') return refuse(fail('midShowdown'));
    const bad = CHECK[type](s, a);
    if (bad) return refuse(bad);
    const spend = COST[type] ? R.spendWarning(s, COST[type](s, a)) : null;
    if (!spend) return { ok: true };
    // overdrawn: how far below nothing this would take you, so the button need not be the bright one
    return spend.overdrawn ? { ok: true, warn: spend.warn, overdrawn: spend.overdrawn } : { ok: true, warn: spend.warn };
  }

  // the owner's yes: each word has its own lines, taken in turn so none is heard twice in a run
  function replyKey(s, word) {
    // made on first use: a saved run without it is still whole
    s.said = s.said || {};
    const n = s.said[word] || 0;
    s.said[word] = n + 1;
    return 'reply.' + word + '.' + (n % SHOPS.REPLIES_PER_WORRY);
  }

  const ACT = {
    pitch(s, a, ev) {
      const x = s.shops[a.shop], lock = R.lockOf(s), guided = !!lock && lock.type === 'pitch';
      s.visits--;
      s.stats.pitches++;
      if (!guided) {
        // far enough ahead and the opening alone does it; it still sets what you owe them
        if (R.sure(s, x)) R.sign(s, x, a, a.word, ev);
        else {
          R.openSale(s, x, a);
          R.emit(ev, 'visit', { shop: x.i });
        }
        return;
      }
      // the two guided pitches are answered at once. Rosa cannot say no if she is the first call of run 1 (GDD 8.2),
      // and her yes is the Never drops line whatever was said
      const sure = a.shop === SHOPS.ROSA && s.stats.pitches === 1;
      if (a.word === x.worry || sure) R.sign(s, x, a, sure ? x.worry : a.word, ev);
      else R.refuse(s, x, a.word, ev);
    },
    answer: (s, a, ev) => R.saleAnswer(s, a.choice, ev),
    close: (s, a, ev) => R.saleClose(s, a.how, ev),
    look(s, a, ev) {
      const x = s.shops[a.shop];
      s.visits--;
      R.emit(ev, 'hearts', { shop: x.i, delta: R.gain(s, x), by: 'look' });
      R.keep(s, x, 'people', ev);
      R.rescue(s, x, ev);
      delete x.kit;
      if (x.hero) s.care = s.week;
    },
    addon(s, a, ev) {
      s.visits--;
      R.addFeature(s, s.shops[a.shop], ev, 'addon');
      R.keep(s, s.shops[a.shop], 'people', ev);
      R.rescue(s, s.shops[a.shop], ev);
      delete s.shops[a.shop].kit;
    },
    // courtVisits visits, one a week; the last needs Bookings
    court(s, a, ev) {
      const h = R.hero(s);
      s.visits--;
      s.pips++;
      s.pipWeek = s.week;
      R.emit(ev, 'pip', { shop: h.i, n: s.pips });
      if (s.pips < B.courtVisits) return;
      R.win(s, h, B.courtHearts[s.difficulty]);
      s.pips = 0;
      s.care = s.week;
      R.emit(ev, 'bigWon', { shop: h.i });
    },
    match(s, a, ev) {
      const p = planOn(s, a.shop), cost = R.matchCost(s);
      s.cash -= cost;
      s.matches++;
      s.stats.matches++;
      p.cancel = true;
      R.emit(ev, 'matched', { shop: a.shop, r: p.r, cost });
    },
    build(s, a, ev) {
      s.cash -= R.buildCost(s);
      s.nBuilt++;
      s.building = { feature: a.feature, ready: s.week + R.buildWeeks(s) };
      R.emit(ev, 'buildStart', { feature: a.feature, ready: s.building.ready });
      if (a.feature === 'offline') for (const x of R.mine(s)) R.keep(s, x, 'drops', ev);
    },
    hire: (s, a, ev) => R.hire(s, a.who, ev),
    letGo: (s, a) => R.letGo(s, a.who),
    fund(s, a, ev) {
      R.fund(s, ev);
      if (s.card && (s.card.id === 'seed' || s.card.id === 'seriesA')) s.card = null;
    },
    cafe(s, a, ev) {
      R.reopenCafe(s, ev);
      s.log.push({ week: s.week, card: 'cafeMap', choice: 'a', shop: null, r: null });
      if (s.card && s.card.id === 'cafe') s.card = null;
    },
    budget: (s, a, ev) => R.setBudget(s, a.amount, ev),
    contract: (s, a, ev) => R.contract(s, a.shop, ev),
    welcome: (s, a, ev) => R.welcome(s, a.shop, ev),
    product: (s, a, ev) => R.product(s, ev),
    plan: (s, a, ev) => R.setPlan(s, a.plan, ev),
    upgrade: (s, a, ev) => R.upgrade(s, a.key, ev),
    buyout: (s, a, ev) => R.buyout(s, a.r, ev),
    duel: (s, a, ev) => R.startDuel(s, a.shop, ev),
    tactic: (s, a, ev) => R.throwTactic(s, a.choice, ev),
    duelDone(s) { delete s.duel; },
    card: (s, a, ev) => R.answer(s, a.choice, ev),
    endWeek: (s, a, ev) => R.endWeek(s, ev),
    nextWeek: (s, a, ev) => R.nextWeek(s, ev),
    skipHelp(s) { s.tut.off = true; },
  };

  // mutate s with an action that check has passed; returns the events
  function execute(s, a) {
    const was = R.board(s), ev = [], cost = COST[a.type] ? COST[a.type](s, a) : 0;
    ACT[a.type](s, a, ev);
    if (a.type !== 'endWeek') R.seenOff(s, ev);
    if (cost > 0 && s.cash < 0) s.stats.overdrawn = true;
    // a rival that has just lost its last shop makes no more moves: its reps go home at once (GDD 8.12)
    s.plans = s.plans.filter(p => R.count(s, p.r) > 0);
    // endWeek announces street and rank changes itself, in order, before payday
    if (a.type !== 'endWeek') R.boardEvents(s, was, ev);
    s.best = Math.max(s.best, R.count(s, YOU));
    if (s.week === 3 && s.phase === 'plan' && s.run1 && !s.tut.off && R.threatened(s).length) s.tut.threat = true;
    s.tut.step = R.stepOf(s);
    return ev;
  }

  Object.assign(R, { check, execute, replyKey });
})(globalThis.PT || (globalThis.PT = {}));
