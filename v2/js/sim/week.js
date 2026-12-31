// End week and Next week, in the order of GDD 4, with the recap and the start-of-week notices (GDD 12). Pure.
(function (PT) {
  'use strict';
  const R = PT.rules, B = PT.balance;
  const { YOU } = R;

  // the recap's lines, stored in the order of GDD 12
  function recapLines(s, done) {
    const took = [], saved = [], streets = [], outs = [], big = [], others = [];
    for (const l of done.lost) {
      if (l.hero) big.push({ k: 'tookHotel', shop: l.shop, r: l.r, chips: l.chips });
      else took.push({ k: 'took', shop: l.shop, r: l.r, chips: l.chips, n: s.shops[l.shop].shutUntil - s.week });
    }
    for (const h of done.held) saved.push({ k: 'stayed', shop: h.shop, r: h.r });
    for (const i of done.letDown) took.push({ k: 'letDown', shop: i });
    for (const m of done.kit) took.push({ k: 'kit', shop: m.shop, r: m.r });
    for (const m of done.mouth) took.push({ k: 'mouth', shop: m.shop, r: m.r });
    for (const d of done.deal) others.push({ k: 'deal', shop: d.shop, r: d.r });
    for (const i of done.movedOut) took.push({ k: 'moved', shop: i });
    for (const i of done.shutDown) took.push({ k: 'shutDown', shop: i });
    if (done.ducked) took.push({ k: 'ducked', shop: done.ducked.shop, r: done.ducked.r });
    const customers = R.count(s, YOU);
    if (done.grew && customers) {
      others.push({ k: 'adopted', n: done.grew, amount: Math.round(R.takingsParts(s).shops / customers) });
    }
    for (const m of done.matched) saved.push({ k: 'matched', shop: m.shop, r: m.r });
    for (let row = 0; row < 4; row++) {
      const was = s.wk.streets[row], now = R.holder(s, row);
      if (was === now) continue;
      if (now === YOU) streets.push({ k: 'streetYours', row });
      if (was === YOU) streets.push({ k: 'streetBroke', row });
      if (now && now !== YOU) others.push({ k: 'streetRival', r: now, row });
    }
    for (const r of s.wk.alive) if (!R.count(s, r)) outs.push({ k: 'out', r });
    const bonus = s.review && s.review.bonus ? [{ k: 'bonus', amount: s.review.bonus }] : [];
    const mended = done.mended === null ? [] : [{ k: 'mended', shop: done.mended }];
    const closed = R.mine(s).filter(x => x.shutter === s.week).map(x => ({ k: 'closed', shop: x.i }));
    const signed = [...s.wk.signed, ...done.signed].map(x => ({ k: 'signed', r: x.r, shop: x.shop }));
    // rent starts at the second payday: say so once, first, before the cash moves
    const rent = s.week === 1 ? [{ k: 'rent', key: 'recap.rent', amount: R.rent(s, 2) }] : [];
    return [...rent, ...took, ...saved, ...streets, ...outs, ...big, ...bonus, ...mended, ...closed, ...signed, ...others];
  }

  // a week in which nothing changed hands still says where the race stands: who holds which street
  function standing(s) {
    const lines = [];
    for (let row = 0; row < 4; row++) {
      const o = R.holder(s, row);
      if (o) lines.push(o === YOU ? { k: 'streetYours', row } : { k: 'streetRival', r: o, row });
    }
    return lines;
  }
  // why a lost run ended, for its last recap: the string key and what fills it
  const LOST = ['broke', 'board', 'time', 'rival'];
  function why(ended) {
    return {
      key: 'recap.why.' + ended.ending, r: ended.rival || null, amount: B.limit, n: B.rivalCrownShops, m: B.crownWeeks,
    };
  }

  // one more shop would take this street: the first with a shop ready to pitch, else the first
  function nearStreet(s) {
    const rows = [0, 1, 2, 3].filter(r => R.onStreet(s, YOU, r) === B.streetSize - 1);
    const open = r => s.shops.slice(r * 4, r * 4 + 4).some(x => x.owner !== YOU && !x.hero && R.tag(s, x) === 'ready');
    const found = rows.find(open);
    return found !== undefined ? found : rows.length ? rows[0] : null;
  }
  // first that applies: tutorial, forecast, Jack, hotel, nearest street
  function teaser(s) {
    if (s.run1 && !s.tut.off && s.week === 1) return { k: 'tut7' };
    if (s.run1 && !s.tut.off && s.week === 2) return { k: 'tut12', r: 'titan' };
    if (s.forecast) return { k: 'forecast', card: s.forecast };
    if (s.week === 3 && !s.team.jack) return { k: 'jack' };
    if (s.week === B.heroFrom - 1 && R.hero(s).owner !== YOU) return { k: 'hotel', shop: R.hero(s).i };
    const row = nearStreet(s);
    return row === null ? null : { k: 'street', row };
  }
  // the words for tutorial step 16, when the week 3 attack has been answered one way or the other
  function lesson(s, done) {
    if (!s.run1 || s.tut.off || s.week !== 3) return null;
    const lost = done.lost[0], held = done.held[0] || done.matched[0];
    if (lost) return { k: 'tut16lost', shop: lost.shop, r: lost.r, n: s.shops[lost.shop].shutUntil - s.week };
    return held ? { k: 'tut16held', shop: held.shop, r: held.r } : null;
  }

  // a promise not kept by the end of its week loses you the shop: it goes back to nobody and is shut to you, as after a loss
  function settle(s, ev) {
    const gone = [];
    for (const x of R.mine(s)) {
      if (!x.vow || s.week < x.due) continue;
      R.emit(ev, 'letDown', { shop: x.i, word: x.vow });
      R.take(s, x, 'none', 1);
      x.greyed = [];
      x.shutUntil = s.week + B.lostShut[s.difficulty];
      x.shutBy = 'said';
      s.stats.lost++;
      s.advance = false;
      gone.push(x.i);
    }
    return gone;
  }

  // GDD 4.3. Returns what happened, which preview reads from a copy of the state.
  function endWeek(s, ev) {
    const was = R.board(s), before = s.cash;
    const mended = R.mend(s, ev);
    const moves = R.resolve(s, ev);
    const deal = R.streetDeal(s, ev), kit = R.kitCost(s, ev), movedOut = R.movesOut(s, ev), shutDown = R.shutDown(s, ev);
    const ducked = R.ducked(s, ev);
    R.boardEvents(s, was, ev);
    R.digIn(s, ev);
    for (const x of s.shops) delete x.waver;
    const letDown = settle(s, ev);
    const grew = R.growWeek(s, ev);
    const pay = R.payday(s, ev);
    R.leave(s, ev);
    let ended = null;
    s.review = null;
    if (s.cash < B.limit) ended = { ending: 'broke', rival: null };
    else ended = R.crowns(s, ev);
    if (!ended && B.review[s.week] && R.review(s, ev)) ended = { ending: 'board', rival: null };
    if (!ended && s.week >= R.lastWeek(s)) ended = { ending: 'time', rival: null };
    if (!ended) {
      s.forecast = R.forecastId(s);
      if (s.forecast) R.emit(ev, 'forecast', { id: s.forecast });
    }
    const done = { ...moves, deal, kit, movedOut, shutDown, mended, letDown, grew, ducked };
    const lines = recapLines(s, done);
    if (!lines.some(l => l.k !== 'rent')) lines.push(...standing(s));
    s.recap = { week: s.week, cash: s.cash - before, lines, teaser: ended ? null : teaser(s) };
    if (ended && LOST.includes(ended.ending)) s.recap.why = why(ended);
    const tut = ended ? null : lesson(s, done);
    if (tut) s.recap.tut = tut;
    s.plans = [];
    s.prop = null;
    if (ended) R.endRun(s, ended.ending, ended.rival, ev);
    else s.phase = 'recap';
    return { ...done, pay, bonus: s.review ? s.review.bonus : 0 };
  }

  // a finished build ships: your shops that need it gain a heart, theirs lose one
  function launch(s, ev) {
    if (!s.building || s.building.ready > s.week) return;
    const f = s.building.feature, up = [], down = [], copied = [];
    s.built[f] = true;
    s.building = null;
    for (const x of s.shops) {
      if (x.need !== f) continue;
      if (x.owner === YOU) {
        if (R.gain(s, x)) up.push(x.i);
      } else if (x.owner === 'stackr' && !x.hero) {
        // Stackr ships the same thing: its shops gain from your idea
        if (x.hearts < 3) {
          x.hearts++;
          copied.push(x.i);
        }
      } else if (R.isRival(x.owner) && !x.hero && x.hearts > 1) {
        x.hearts--;
        down.push(x.i);
      }
    }
    R.emit(ev, 'launch', { feature: f, up, down });
    for (const i of up) R.emit(ev, 'hearts', { shop: i, delta: 1, by: 'launch' });
    for (const i of down) R.emit(ev, 'hearts', { shop: i, delta: -1, by: 'launch' });
    for (const i of copied) R.emit(ev, 'hearts', { shop: i, delta: 1, by: 'copy' });
    s.notices.push({ k: 'shipped', feature: f, n: up.length + down.length });
    if (copied.length) s.notices.push({ k: 'copied', r: 'stackr', n: copied.length });
  }
  // the big account loses a heart each time it waits too long for Look after. On 1 heart it closes for the week (GDD 8.7).
  function neglect(s, ev) {
    const h = R.hero(s);
    if (h.owner !== YOU || s.week - s.care < B.neglectWeeks) return;
    R.lose(s, h, ev, 'neglect');
    s.care = s.week;
    s.notices.push({ k: 'ignored', shop: h.i });
  }
  // if no shop will listen as a week starts, one rival shop drops to 1 heart. Once. Never a loop.
  // If the street's gold heart would still keep it out of reach, that does not count this week either (GDD 6.4).
  // Not before your first new feature while you have the cash for it: then building is the way in, and nobody is named.
  function fedUp(s, ev) {
    const free = x => x.owner !== YOU && !x.hero && !R.isShut(s, x);
    if (s.shops.some(x => free(x) && R.tag(s, x) === 'ready')) return;
    const opens = x => (R.offer(s, x) >= 1 + (R.holds(s, x.owner, R.row(x.i)) ? 1 : 0) ? 0 : 1);
    const gap = x => R.loyalty(s, x) - R.offer(s, x);
    // a shop with a heart to lose first; else one that only its street keeps loyal
    const theirs = s.shops.filter(x => free(x) && R.isRival(x.owner));
    const t = theirs.sort((a, b) => (a.hearts > 1 ? 0 : 1) - (b.hearts > 1 ? 0 : 1)
      || opens(a) - opens(b) || gap(a) - gap(b) || a.i - b.i)[0];
    if (!t) return;
    const was = t.hearts;
    t.hearts = 1;
    const ready = R.tag(s, t) === 'ready';
    t.hearts = was;
    if (!ready && !s.nBuilt && s.week >= B.buildFrom && s.cash >= R.buildCost(s)) return;
    if (was > 1) R.emit(ev, 'hearts', { shop: t.i, delta: 1 - was, by: 'fedUp' });
    t.hearts = 1;
    if (!ready) t.fed = s.week;
    s.stats.fedUp++;
    R.emit(ev, 'fedUp', { shop: t.i });
    s.notices.push({ k: 'fedUp', shop: t.i, r: t.owner });
  }

  // Owners waver so that there is more than one call worth making: one that would take you a street, one of the
  // leader's, a busy one, then whoever is closest. This week only (GDD 6.6). Never random.
  function offers(s) {
    if (s.week < B.offerFrom) return;
    const free = x => x.owner !== YOU && !x.hero && !R.isShut(s, x);
    const open = x => free(x) && (R.tag(s, x) === 'ready' || R.reach(s, x));
    const lead = R.leader(s);
    const kinds = [x => R.onStreet(s, YOU, R.row(x.i)) === B.streetSize - 1, x => x.owner === lead, x => x.busy];
    const any = () => true;
    for (const kind of [...kinds, any, any, any]) {
      const now = s.shops.filter(open);
      if (now.length >= B.openings) return;
      if (kind !== any && now.some(kind)) continue;
      // how short you would still be if this owner wavered; null if that would not open the shop
      const gap = x => {
        x.waver = s.week;
        const v = open(x) ? R.loyalty(s, x) - R.offer(s, x) : null;
        delete x.waver;
        return v;
      };
      const pool = s.shops.filter(x => free(x) && R.isRival(x.owner) && !R.wavering(s, x) && !open(x) && kind(x))
        .map(x => ({ x, v: gap(x) })).filter(c => c.v !== null).sort((a, b) => a.v - b.v || a.x.i - b.x.i);
      if (pool.length) pool[0].x.waver = s.week;
    }
  }

  // GDD 4.1
  function nextWeek(s, ev) {
    s.week++;
    s.phase = 'plan';
    s.recap = null;
    s.review = null;
    s.notices = [];
    s.tut.threat = false;
    R.townNews(s);
    launch(s, ev);
    neglect(s, ev);
    s.visits = R.visitsFor(s);
    s.matches = 0;
    R.air(s, ev);
    R.lapses(s);
    R.moveIn(s, ev);
    // Jack's extra visit is news the first time only; after that the visit count says it
    if (s.visits > B.visits && !s.jackSaid) {
      s.jackSaid = true;
      s.notices.push({ k: 'jack' });
    }
    for (const x of R.miaRound(s, ev)) s.notices.push({ k: 'mia', shop: x.i, feature: x.need });
    fedUp(s, ev);
    offers(s);
    R.markWeek(s);
    R.rivalPlans(s, ev);
    R.freeKit(s, ev);
    R.givesNotice(s, ev);
    R.deal(s, ev);
    R.struggle(s, ev);
    R.callOut(s, ev);
    R.knock(s, ev);
    R.growNews(s, ev);
    R.upNews(s);
    // one line each, once, as each new thing appears in run 1 (GDD 10). Money and its rent line come in week 2.
    if (s.run1 && !s.tut.off && s.week === 2) s.notices.push({ k: 'intro', week: 3 }, { k: 'intro', week: 2 });
    else if (s.run1 && !s.tut.off && s.week >= 4 && s.week <= 7) s.notices.push({ k: 'intro', week: s.week });
  }

  Object.assign(R, { endWeek, nextWeek, fedUp, nearStreet });
})(globalThis.PT || (globalThis.PT = {}));
