// Which card a week deals, what each button costs and does (GDD 13). One list of options serves check, apply and the view.
(function (PT) {
  'use strict';
  const R = PT.rules, B = PT.balance, C = B.card, rnd = PT.rng;
  const { YOU, theirs, leader, hurt, calledOn, stalls, forSale } = R;
  const TONE = {
    cost: 'quiet', gain: 'good', visit: 'quiet', wage: 'quiet', heartUp: 'good', heartUp2: 'good', heartDown: 'bad', shuts: 'bad',
    closes: 'bad', allDown: 'bad', allUp: 'good', allFull: 'good', rivalsDown: 'good', doubled: 'good', advance: 'good',
    rates: 'good', plusShop: 'good', boardUp: 'bad', nothing: 'good', repsHome: 'good', leaderUp: 'bad', repsUp: 'bad',
    rivalShop: 'bad', plusVisit: 'good', stays: 'good', leaves: 'bad',
  };

  const isEventWeek = w => w >= C.eventFrom && w % 2 === 0;
  const deckFor = (s, w) => (w % 4 === 2 ? s.deck.payment : s.deck.town);
  const value = x => (x.hero ? B.heroFee : x.busy ? B.busyFee : B.fee);
  const dearest = s => R.mine(s).sort((a, b) => value(b) - value(a) || a.i - b.i)[0];
  const needing = (s, f) => R.mine(s).filter(x => x.need === f);
  // the unbuilt feature most of your shops need
  const wanted = s => PT.shops.FEATURES.filter(f => !s.built[f]).sort((a, b) => needing(s, b).length - needing(s, a).length)[0];

  // guess: at forecast time the rivals have not planned yet, so the man in a suit is only a maybe
  function eligible(s, id, week, guess) {
    if (!R.mine(s).length) return false;
    // the front page only helps a shop that has a heart to gain
    if (id === 'tribune') return hurt(s);
    if (id === 'cafe') return !s.cafe && week >= B.cafeFrom;
    if (id === 'ships') return PT.shops.FEATURES.some(f => !s.built[f] && needing(s, f).length > 0);
    if (id === 'suit') {
      return guess ? R.count(s, 'titan') > 0 : s.plans.some(p => p.r === 'titan' && s.shops[p.shop].owner === YOU);
    }
    if (id === 'market') return stalls(s).length > 0;
    return true;
  }
  // next week's event, for the recap. No randomness: the deck order is already set.
  function forecastId(s) {
    const w = s.week + 1;
    if (R.poachWeek(s, w)) return 'poach';
    return isEventWeek(w) ? deckFor(s, w).find(id => eligible(s, id, w, true)) || null : null;
  }

  // 'which shop a card names' is chosen when it is dealt
  function eventCard(s, id) {
    const card = { id, shop: null };
    if (id === 'sameday' || id === 'rates' || id === 'reader' || id === 'baker') card.shop = rnd.pick(s, R.mine(s)).i;
    else if (id === 'fraud') card.shop = dearest(s).i;
    else if (id === 'review') card.shop = R.weakest(s).i;
    else if (id === 'market') card.shop = rnd.pick(s, stalls(s)).i;
    else if (id === 'buyout') Object.assign(card, { shop: forSale(s)[0].i, rival: forSale(s)[0].owner });
    else if (id === 'ships') Object.assign(card, { feature: wanted(s), rival: leader(s) });
    else if (id === 'suit') card.rival = 'titan';
    else if (id === 'outage' && s.built.offline) card.good = true;
    return card;
  }

  // the next project you can pay for in full; each goes to the back of the queue once it has been offered
  function project(s) {
    if (R.count(s, YOU) < B.projectShops) return null;
    const queue = s.projects || PT.cards.PROJECTS;
    const id = queue.find(k => s.cash >= C[k] && R.worth(s, k));
    if (!id) return null;
    s.projects = [...queue.filter(k => k !== id), id];
    return eventCard(s, id);
  }

  // at most one card a week: envelope, first hire, event, funding, town project
  function deal(s, ev) {
    const w = s.week, offer = R.fundOffer(s);
    // each offer is a card once, on an odd week; after that it waits in Money
    const fresh = !!offer && s.offered <= s.rounds;
    let card = null;
    if (w % 2 === 1 && offer) s.offered = s.rounds + 1;
    if (s.crownSeen && !s.envelope && w === s.crownSeen + 1 && R.count(s, 'titan') > 0) {
      s.envelope = true;
      card = { id: 'envelope', shop: null, rival: 'titan' };
    } else if (w === B.hireFrom.jack && !Object.keys(s.team).length) {
      card = { id: 'firsthire', shop: null };
    } else if (R.poachWeek(s, w)) {
      card = { id: 'poach', shop: null, rival: 'brightline', who: R.dearestHire(s) };
    } else if (isEventWeek(w)) {
      const deck = deckFor(s, w), k = deck.findIndex(id => eligible(s, id, w));
      if (k >= 0) card = eventCard(s, deck.splice(k, 1)[0]);
    } else if (w % 2 === 1 && fresh) {
      card = { id: offer.round, shop: null };
    } else if (w % 2 === 1 && w >= B.projectFrom) {
      card = project(s);
    }
    s.card = card;
    s.prop = card ? { id: card.id, shop: card.shop } : null;
    s.forecast = null;
    if (card) R.emit(ev, 'card', { id: card.id, shop: card.shop });
  }

  // the shop a market or buyout card names may be won before it is answered
  function retarget(s) {
    const c = s.card;
    if (!c || (c.id !== 'market' && c.id !== 'buyout')) return;
    const list = c.id === 'market' ? stalls(s) : forSale(s);
    if (list.some(x => x.i === c.shop)) return;
    if (list.length) c.shop = c.id === 'market' ? rnd.pick(s, list).i : list[0].i;
    if (list.length && c.id === 'buyout') c.rival = list[0].owner;
    s.card = list.length ? c : null;
    s.prop = list.length ? { id: c.id, shop: c.shop } : null;
  }

  // ---------- the buttons ----------
  const chip = (k, extra) => ({ k, ...extra, tone: TONE[k] });
  // cash is signed, hits are your shops that lose a heart, free means always available
  function option(choice, cash, visits, chips, hits, free) {
    const unhappy = (hits || []).filter(x => x.hearts === 1).map(x => x.i);
    const list = chips.slice();
    if (cash < 0 && choice !== 'jack' && choice !== 'omar') list.unshift(chip('cost', { amount: -cash }));
    if (cash > 0) list.unshift(chip('gain', { amount: cash }));
    if (visits) list.splice(cash ? 1 : 0, 0, chip('visit'));
    if (unhappy.length) {
      // 'shuts' takes the place of the heart only when no other shop hit really loses one
      const others = hits.some(x => x.hearts > 1);
      const at = others ? -1 : list.findIndex(c => c.k === 'heartDown' || c.k === 'allDown');
      if (at >= 0) list[at] = chip('shuts'); else list.push(chip('shuts'));
    }
    return { choice, cash, visits, chips: list, unhappy, free: !!free };
  }
  const down = () => [chip('heartDown')];
  const up = (s, x) => [chip(x.hearts < R.cap(s, x) ? 'heartUp' : 'nothing')];
  // these two fill the shop to its limit, which can be two hearts at once
  const toFull = (s, x) => (R.cap(s, x) - x.hearts > 1 ? [chip('heartUp2')] : up(s, x));
  const lift = s => (hurt(s) ? [chip('allUp')] : []);
  // a chip is shown only where the effect has a target
  const dented = list => list.some(x => x.hearts > 1);
  const offlineTheirs = s => theirs(s).filter(y => y.need === 'offline');
  const cheered = s => {
    const top = leader(s);
    // not the owner who is fed up this week: the papers cannot win them back before you have called
    return theirs(s).filter(y => y.owner === top && !calledOn(s, y));
  };
  const titanPlans = s => s.plans.filter(p => p.r === 'titan' && !p.cancel && s.shops[p.shop].owner === YOU);
  const louder = s => titanPlans(s).some(p => !p.watch && R.rivalOffer(s, p) < 3);
  // a funding round raises the target of any review still to come that is below what wins
  const raises = s => R.REVIEW_WEEKS.some(w => w >= s.week && R.targets(s, w)[0] < R.goal(s));

  const A = (cash, visits, chips) => option('a', cash, visits, chips);
  const Bn = (cash, visits, chips, hits) => option('b', cash, visits, chips, hits, true);
  // idle: a paid answer that would change nothing, so it cannot be bought
  const paid = (cash, visits, chips, idle) => ({ ...A(cash, visits, chips), idle: !!idle });
  const leaderGains = s => cheered(s).some(y => y.hearts < 3);
  const OPTIONS = {
    outage: s => [A(-C.vendors, 0, [chip('nothing')]), Bn(0, 0, [chip('allDown')], R.mine(s))],
    sameday: (s, c, x) => [A(s.built.tap ? 0 : -C.sameday, 0, toFull(s, x)), Bn(0, 0, down(), [x])],
    rates: (s, c, x) => [
      A(-C.ratesEach * R.count(s, YOU), 0, dented(theirs(s)) ? [chip('rivalsDown')] : []),
      Bn(0, 0, [chip('rates'), ...down()], [x]),
    ],
    fraud: (s, c, x) => [A(0, 1, up(s, x)), Bn(-C.fraud, 0, down(), [x])],
    weekend: s => [A(0, 1, [chip('doubled')]), Bn(0, 0, down(), R.mine(s).length ? [R.weakest(s)] : [])],
    reader: (s, c, x) => [
      paid(-C.courier, 0, up(s, x), s.team.mia && x.hearts >= R.cap(s, x)),
      s.team.mia ? Bn(0, 0, [chip('nothing')]) : Bn(0, 0, down(), [x]),
    ],
    audit: () => [A(-C.assessors, 0, [chip('nothing')]), Bn(0, 1, [])],
    advance: () => [A(-C.advance, 0, [chip('advance')]), Bn(0, 0, [])],
    baker: (s, c, x) => [A(x.busy ? -C.bakerBusy : -C.baker, 0, toFull(s, x)), Bn(C.baker, 0, down(), [x])],
    cafe: s => [A(-B.cafeCost, 0, lift(s)), Bn(0, 0, [])],
    review: (s, c, x) => [A(0, 1, up(s, x)), Bn(0, 0, down(), [x])],
    tribune: s => [
      paid(-C.tribune, 0, lift(s), !hurt(s) && !leaderGains(s)),
      Bn(0, 0, [leaderGains(s) ? chip('leaderUp', { r: leader(s) }) : chip('nothing')]),
    ],
    // a town project takes your time as well as your money
    refit: s => [paid(-C.refit, C.projectVisits, [chip('allFull')], !hurt(s)), Bn(0, 0, [])],
    buyout: () => [A(-C.buyout, C.projectVisits, [chip('plusShop')]), Bn(0, 0, [])],
    festival: s => [paid(-C.festival, C.projectVisits, [chip('repsHome')], !R.falling(s).length), Bn(0, 0, [])],
    // the stand brings owners to you: the one project that gives time back instead of taking it
    expo: s => [paid(-C.expo, 0, [chip('plusVisit'), chip('rivalsDown')], !dented(theirs(s))), Bn(0, 0, [])],
    ships: (s, c) => [A(0, 1, [chip('nothing')]), Bn(0, 0, down(), needing(s, c.feature))],
    // matched before answering, Titan has nothing left to talk about: either answer is free
    suit: s => [
      A(0, titanPlans(s).length ? 1 : 0, [chip('nothing')]),
      Bn(0, 0, [louder(s) ? chip('repsUp', { r: 'titan' }) : chip('nothing')]),
    ],
    market: s => [A(-C.market, 1, [chip('plusShop')]), Bn(0, 0, [chip('rivalShop', { r: leader(s) })])],
    poach: () => [A(-B.poachPay, 0, [chip('stays')]), Bn(0, 0, [chip('leaves')])],
    firsthire: () => [
      option('jack', -B.wage.jack, 0, [chip('wage', { amount: B.wage.jack })]),
      option('omar', -B.wage.omar, 0, [chip('wage', { amount: B.wage.omar })]),
      option('no', 0, 0, [], null, true),
    ],
    funding: s => [option('a', R.fundOffer(s).amount, 0, raises(s) ? [chip('boardUp')] : [], null, true), Bn(0, 0, [])],
    envelope: () => [option('sell', 0, 0, [], null, true), option('never', 0, 0, [], null, true)],
  };
  const kindOf = c => (c.id === 'seed' || c.id === 'seriesA' ? 'funding' : c.id);
  function options(s) {
    const c = s.card;
    if (!c) return [];
    if (c.good && c.id === 'outage') {
      return [option('a', 0, 0, [chip(dented(offlineTheirs(s)) ? 'rivalsDown' : 'nothing')], null, true)];
    }
    if (kindOf(c) === 'funding' && !R.fundOffer(s)) return [Bn(0, 0, [])];
    return OPTIONS[kindOf(c)](s, c, c.shop === null ? null : s.shops[c.shop]);
  }
  // why this button cannot be pressed, or null
  function blocked(s, o) {
    if (o.idle) return 'noEffect';
    if (o.free) return null;
    if (o.cash < 0 && !R.can(s, -o.cash)) return 'noCash';
    return o.visits > s.visits ? 'noVisits' : null;
  }

  // ---------- what each answer does ----------
  const each = (s, list, fn, ev) => { for (const x of list) fn(s, x, ev, 'card'); };
  function fill(s, x, ev) {
    const top = R.cap(s, x);
    if (x.hearts >= top) return;
    R.emit(ev, 'hearts', { shop: x.i, delta: top - x.hearts, by: 'card' });
    x.hearts = top;
  }
  // the market or a buyout: the shop goes to you or to the leader. A rival you take it from remembers it.
  function giveShop(s, x, owner, hearts, ev) {
    const from = x.owner;
    if (owner === YOU) {
      R.win(s, x, hearts);
      if (R.isRival(from)) s.grudge[from] = x.i;
      R.emit(ev, 'signed', { shop: x.i, from, word: null });
      return;
    }
    R.take(s, x, owner, hearts);
    x.wonWeek = s.week;
    s.wk.signed.push({ shop: x.i, r: owner });
    R.emit(ev, 'rivalSigned', { shop: x.i, by: owner, from });
  }
  // talked round or shut out, not matched: the recap says the shop stayed
  function sendHome(s, plans, ev) {
    for (const p of plans) {
      p.cancel = true;
      p.talked = true;
      R.emit(ev, 'matched', { shop: p.shop, r: p.r, cost: 0 });
    }
  }
  const comingFor = s => s.plans.filter(p => !p.cancel && s.shops[p.shop].owner === YOU);
  const EFFECT = {
    outage(s, c, x, yes, ev) {
      if (c.good) each(s, offlineTheirs(s), R.lose, ev);
      else if (!yes) each(s, R.mine(s), R.lose, ev);
    },
    sameday(s, c, x, yes, ev) { if (yes) fill(s, x, ev); else R.lose(s, x, ev, 'card'); },
    baker(s, c, x, yes, ev) { if (yes) fill(s, x, ev); else R.lose(s, x, ev, 'card'); },
    rates(s, c, x, yes, ev) {
      if (yes) each(s, theirs(s), R.lose, ev);
      else {
        s.ratesUntil = s.week + C.ratesWeeks - 1;
        R.lose(s, x, ev, 'card');
      }
    },
    fraud(s, c, x, yes, ev) { if (yes) R.gainBy(s, x, ev, 'card'); else R.lose(s, x, ev, 'card'); },
    review(s, c, x, yes, ev) { if (yes) R.gainBy(s, x, ev, 'card'); else R.lose(s, x, ev, 'card'); },
    weekend(s, c, x, yes, ev) { if (yes) s.doubled = s.week; else R.lose(s, R.weakest(s), ev, 'card'); },
    reader(s, c, x, yes, ev) { if (yes) R.gainBy(s, x, ev, 'card'); else if (!s.team.mia) R.lose(s, x, ev, 'card'); },
    audit() {},
    advance(s, c, x, yes) { if (yes) s.advance = true; },
    tribune(s, c, x, yes, ev) {
      if (yes) each(s, R.mine(s), R.gainBy, ev);
      else each(s, cheered(s), R.gainBy, ev);
    },
    ships(s, c, x, yes, ev) { if (!yes) each(s, needing(s, c.feature), R.lose, ev); },
    suit(s, c, x, yes, ev) {
      if (yes) sendHome(s, titanPlans(s), ev);
      else for (const p of titanPlans(s)) p.watch = 1;
    },
    market(s, c, x, yes, ev) {
      giveShop(s, x, yes ? YOU : leader(s), yes ? C.marketHearts : B.dugInHearts, ev);
    },
    refit(s, c, x, yes, ev) { if (yes) each(s, R.mine(s), fill, ev); },
    buyout(s, c, x, yes, ev) { if (yes) giveShop(s, x, YOU, B.winHearts[s.difficulty], ev); },
    festival(s, c, x, yes, ev) { if (yes) sendHome(s, comingFor(s), ev); },
    expo(s, c, x, yes, ev) { if (yes) { each(s, theirs(s), R.lose, ev); s.visits++; } },
    poach(s, c, x, yes) { if (!yes) R.letGo(s, c.who); },
  };

  const logged = (s, c, choice) => {
    const r = (c.id === 'market' && choice === 'b') || c.id === 'tribune' ? leader(s) : c.rival || null;
    s.log.push({ week: s.week, card: c.id, choice, shop: c.shop, r });
  };
  function answer(s, choice, ev) {
    const c = s.card, o = options(s).find(x => x.choice === choice), yes = choice === 'a';
    s.card = null;
    if (c.id === 'firsthire') {
      if (choice !== 'no') R.hire(s, choice, ev);
    } else if (kindOf(c) === 'funding') {
      if (yes) R.fund(s, ev);
    } else if (c.id === 'envelope') {
      s.log.push({ week: s.week, card: c.id, choice, shop: null, r: 'titan' });
      if (choice === 'sell') R.endRun(s, 'sold', 'titan', ev);
      else R.emit(ev, 'snub', { r: 'titan' });
    } else {
      if (!c.good) logged(s, c, choice);
      s.visits = Math.max(0, s.visits - o.visits);
      if (c.id === 'cafe' && yes) R.reopenCafe(s, ev);
      else {
        s.cash += o.cash;
        if (c.id !== 'cafe') EFFECT[c.id](s, c, c.shop === null ? null : s.shops[c.shop], yes, ev);
      }
    }
  }

  // ---------- the view ----------
  const primary = (c, choice, ok) => {
    if (c.id === 'envelope') return choice === 'never';
    if (c.id === 'firsthire') return ok && choice !== 'no';
    return choice === 'a' ? ok : false;
  };
  function cardView(s) {
    const c = s.card;
    if (!c) return null;
    const list = options(s), kind = kindOf(c), offer = kind === 'funding' ? R.fundOffer(s) : null;
    const open = list.filter(o => !blocked(s, o));
    const view = {
      id: c.id, variant: c.good ? 'good' : null, shop: c.shop,
      rival: c.rival || (c.id === 'tribune' || c.id === 'market' ? leader(s) : null),
      feature: c.feature || (c.good ? 'offline' : null), amount: null, stake: null,
      who: c.id === 'poach' ? c.who : c.id === 'reader' && s.team.mia ? 'mia' : null, art: PT.cards.INFO[c.id].art,
    };
    if (offer) {
      view.amount = offer.amount;
      view.stake = [R.stake(R.value(s), s.share), R.stake(R.value(s, s.cash + offer.amount), offer.share)];
    } else if (list.length && list[0].cash < 0) view.amount = -list[0].cash;
    view.options = list.map(o => {
      const why = blocked(s, o), spend = !why && o.cash < 0 ? R.spendWarning(s, -o.cash) : null;
      // a button that leaves you overdrawn is never the bright one
      const bright = !(spend && spend.overdrawn) && (primary(c, o.choice, !why) || (open.length === 1 && open[0] === o));
      return {
        choice: o.choice, ok: !why, reason: why ? PT.t('reason.' + why) : '', ...warned(s, o, spend),
        label: 'card.' + (c.good && c.id === 'outage' ? 'outageGood' : c.id) + '.' + o.choice,
        primary: bright, cash: o.cash, visits: o.visits,
      };
    });
    return view;
  }
  // One line of warning under a button: payday danger first, then who shuts, then the overdraft. A button that
  // warns of payday keeps its chip for the shutting, under its own name so that the view does not drop it.
  function warned(s, o, spend) {
    const warn = spend ? spend.warn : null, n = o.unhappy.length;
    if (!n) return { warn, chips: o.chips };
    if (spend && spend.danger) return { warn, chips: o.chips.map(x => (x.k === 'shuts' ? chip('closes') : x)) };
    const shop = () => PT.t('shop.' + s.shops[o.unhappy[0]].id + '.name');
    return { warn: n > 1 ? PT.t('warn.unhappyMany', { n }) : PT.t('warn.unhappy', { shop: shop() }), chips: o.chips };
  }

  Object.assign(R, {
    forecastId, deal, retarget, options, blocked, answer, cardView,
  });
})(globalThis.PT || (globalThis.PT = {}));
