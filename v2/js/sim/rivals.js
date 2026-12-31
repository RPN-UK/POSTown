// Rival hearts, plans, how they resolve and grudges (GDD 6.5, 8.6, 8.10, 8.11, 9.1). Pure.
// The order of random draws matches tools/model/week.js, so the two can be run side by side.
(function (PT) {
  'use strict';
  const R = PT.rules, B = PT.balance, SHOPS = PT.shops, rnd = PT.rng;
  const { YOU, GREY } = R;
  const EXTRAS = ['big', 'cut', 'grudge', 'watch', 'hard'];

  // their rep, plus next door, plus the chips fixed when the plan was made. 3 at most.
  function rivalOffer(s, p) {
    let v = 1 + (R.nextDoor(s, p.r, p.shop) ? 1 : 0);
    if (s.shops[p.shop].owner === YOU) for (const k of EXTRAS) v += p[k] || 0;
    return Math.min(3, v);
  }
  const wouldWin = (s, p) => !p.cancel && s.shops[p.shop].owner !== p.r && rivalOffer(s, p) >= R.loyalty(s, s.shops[p.shop]);
  const chipsOf = (s, p) => {
    const out = R.nextDoor(s, p.r, p.shop) ? ['next'] : [];
    if (s.shops[p.shop].owner === YOU) for (const k of EXTRAS) if (p[k]) out.push(k);
    return out;
  };
  function planFor(s, r, x) {
    const p = { r, shop: x.i };
    if (x.owner === YOU) {
      if (R.count(s, YOU) >= B.bigFrom[s.difficulty]) p.big = 1;
      if (r === 'titan' && s.week % B.priceCutEvery === 0) p.cut = 1;
    }
    return p;
  }

  // who each rival goes for first, higher first (GDD 11.5)
  function habit(s, r, x) {
    const newest = R.mine(s).reduce((a, q) => (!a || q.wonWeek > a.wonWeek ? q : a), null);
    switch (PT.rivals.INFO[r].habit) {
      case 'weakest': return -x.hearts;
      case 'richest': return (x.hero ? B.heroFee : x.busy ? B.busyFee : B.fee) + (x.addon ? B.addonFee : 0);
      case 'newest': return x.wonWeek;
      case 'food': return (SHOPS.FOOD.includes(x.trade) ? 1000 : 0) + x.wonWeek;
      case 'unbuilt': return (s.built[x.need] ? 0 : 1000) + x.wonWeek;
      case 'nextDoor': return (newest && R.NEAR[newest.i].includes(x.i) ? 1000 : 0) + x.wonWeek;
      case 'streets': return (R.holds(s, YOU, R.row(x.i)) ? 1000 : 0) - x.hearts;
      default: return 0;
    }
  }
  // highest score, ties and near-ties broken at random
  function best(s, list, score) {
    let found = null, top = -Infinity;
    for (const x of list) {
      const q = score(x) + rnd.next(s) * 0.5;
      if (q > top) { top = q; found = x; }
    }
    return found;
  }
  const attacksFor = s => B.attacks[s.difficulty].reduce((a, [from, v]) => (R.count(s, YOU) >= from ? v : a), 0);
  const easyPick = (s, r) => x => (x.owner === GREY ? 2 : 0) + (R.nextDoor(s, r, x.i) ? 1 : 0);
  const takes = (s, x, p) => rivalOffer(s, p) >= R.loyalty(s, x);

  // week 3 of run 1: Titan's leaflet on your weakest Mill Lane shop is that week's one attack
  function leaflet(s, ev) {
    let pool = R.mine(s).filter(x => R.row(x.i) === 3);
    if (!pool.length) pool = R.mine(s);
    const t = pool.sort((a, b) => a.hearts - b.hearts || a.i - b.i)[0];
    if (!t) return null;
    if (t.hearts > 1) R.emit(ev, 'hearts', { shop: t.i, delta: 1 - t.hearts, by: 'leaflet' });
    t.hearts = 1;
    return R.loyalty(s, t) > 1 ? { r: 'titan', shop: t.i, grudge: 1 } : { r: 'titan', shop: t.i };
  }

  function makePlans(s, ev) {
    const L = s.rivals.filter(r => R.count(s, r) > 0);
    if (!L.length) return;
    const w = s.week, moves = B.moves[Math.min(w, B.moves.length) - 1], quiet = w <= B.quietWeeks;
    // the first week with an attack, scripted in run 1
    const first = w === B.quietWeeks + 1;
    const slots = Array.from({ length: moves }, (_, k) => L[(w - 1 + k) % L.length]);
    const taken = new Set();
    const add = p => { s.plans.push(p); taken.add(p.shop); };
    if (s.run1 && quiet) {
      for (const [r, i] of SHOPS.SCRIPT[w]) if (s.shops[i].owner === GREY) add({ r, shop: i });
      if (s.plans.length === slots.length) return;
    }
    let attacks = quiet ? 0 : first ? (R.count(s, YOU) ? 1 : 0) : attacksFor(s);
    let grudger = null;
    if (w >= B.grudgeFrom) {
      grudger = slots.find(r => {
        const g = s.grudge[r];
        if (g === undefined) return false;
        const x = s.shops[g];
        return x.owner === YOU && x.attacked !== w - 1 && !R.contracted(s, x) && takes(s, x, { ...planFor(s, r, x), grudge: 1 });
      }) || null;
    }
    if (grudger) attacks = Math.max(attacks, 1);
    const order = slots.slice();
    if (first) order.sort((a, b) => (b === 'titan') - (a === 'titan'));
    else if (grudger) {
      order.splice(order.indexOf(grudger), 1);
      order.unshift(grudger);
    }
    if (s.run1 && first && attacks > 0 && L.includes('titan')) {
      const p = leaflet(s, ev);
      if (p) {
        add(p);
        attacks = 0;
        order.splice(order.indexOf('titan'), 1);
      }
    }
    // the finale: while you hold the winning count they push harder (the plan carries the hard sell chip)
    let hard = B.hardSell[s.difficulty] + (s.crown > 0 ? B.finaleSells : 0);
    for (const r of order) {
      if (quiet && s.plans.some(p => p.r === r)) continue;
      // a shop under contract is not on anyone's list
      const open = s.shops.filter(x => x.owner !== r && !x.vacant && !taken.has(x.i) && (!x.hero || x.owner === YOU)
        && !R.contracted(s, x));
      let done = false;
      if (attacks > 0) {
        const g = r === grudger ? s.grudge[r] : undefined;
        const form = x => {
          const p = planFor(s, r, x);
          if (x.i === g) p.grudge = 1;
          if (hard > 0) p.hard = 1;
          return p;
        };
        const pool = open.filter(x => x.owner === YOU && x.attacked !== w - 1 && takes(s, x, form(x)));
        const t = pool.find(x => x.i === g) || best(s, pool, x => habit(s, r, x));
        if (t) {
          add(form(t));
          attacks--;
          done = true;
          if (t.i === g) delete s.grudge[r];
          if (hard > 0) hard--;
        }
      }
      if (!done) {
        const t = best(s, open.filter(x => x.owner !== YOU && takes(s, x, { r, shop: x.i })), easyPick(s, r));
        if (t) add({ r, shop: t.i });
      }
    }
    // from week 6 the leading rival makes one extra move on a shop that is not yours
    if (w >= B.leaderFrom) {
      const lead = L.slice().sort((a, b) => R.count(s, b) - R.count(s, a))[0];
      const pool = s.shops.filter(x => x.owner !== lead && x.owner !== YOU && !x.hero && !x.vacant && !taken.has(x.i)
        && takes(s, x, { r: lead, shop: x.i }));
      const t = best(s, pool, easyPick(s, lead));
      if (t) add({ r: lead, shop: t.i, extra: true });
    }
  }
  function rivalPlans(s, ev) {
    s.plans = [];
    makePlans(s, ev);
    for (const p of s.plans) R.emit(ev, 'plan', { shop: p.shop, r: p.r, attack: s.shops[p.shop].owner === YOU });
  }

  // a rival takes a shop at week's end
  function capture(s, p, ev, out) {
    const x = s.shops[p.shop], from = x.owner, yours = from === YOU;
    if (yours) {
      const chips = chipsOf(s, p);
      s.stats.lost++;
      x.shutUntil = s.week + B.lostShut[s.difficulty];
      x.shutBy = 'lost';
      s.advance = false;
      out.lost.push({ shop: x.i, r: p.r, chips, hero: x.hero });
      R.emit(ev, 'lost', { shop: x.i, to: p.r, chips });
      if (x.hero) R.emit(ev, 'bigLost', { shop: x.i, by: p.r });
    } else {
      out.signed.push({ shop: x.i, r: p.r });
      R.emit(ev, 'rivalSigned', { shop: x.i, by: p.r, from });
    }
    R.take(s, x, p.r, B.dugInHearts);
    if (x.hero) s.pips = 0;
    for (const shop of R.signedUp(s, x, p.r, ev)) out.mouth.push({ shop, r: p.r });
  }
  // in shop order: top street first, left to right (GDD 4.3 step 2)
  function resolve(s, ev) {
    const out = { lost: [], held: [], signed: [], matched: [], gone: [], mouth: [], at: {} };
    for (const p of s.plans.slice().sort((a, b) => a.shop - b.shop)) {
      const x = s.shops[p.shop], yours = x.owner === YOU;
      // a rival whose last shop went earlier tonight has nobody to send (GDD 8.12). A match you paid for is still told.
      if (!p.cancel && !R.count(s, p.r)) {
        out.gone.push(x.i);
        continue;
      }
      if (yours) {
        out.at[x.i] = { brings: rivalOffer(s, p), has: R.loyalty(s, x) };
        // talked round is not matched: the shop simply stayed
        if (p.talked) out.held.push({ shop: x.i, r: p.r });
        else if (p.cancel) out.matched.push({ shop: x.i, r: p.r });
        else x.attacked = s.week;
      }
      if (p.cancel || x.owner === p.r) continue;
      if (takes(s, x, p)) capture(s, p, ev, out);
      else if (yours) {
        out.held.push({ shop: x.i, r: p.r });
        R.emit(ev, 'held', { shop: x.i, from: p.r });
      }
    }
    return out;
  }

  // step 3: rival shops under 3 hearts grow one every three weeks
  function digIn(s, ev) {
    for (const x of s.shops) {
      if (!R.isRival(x.owner) || x.hero || x.hearts >= 3 || s.week - x.since < B.digInWeeks) continue;
      x.hearts++;
      x.since = s.week;
      R.emit(ev, 'hearts', { shop: x.i, delta: 1, by: 'digin' });
    }
  }

  // plans on your shops that would win on their own, as things stand
  const falling = s => s.plans.filter(p => s.shops[p.shop].owner === YOU && wouldWin(s, p));
  function savableAlone(s, p) {
    const x = s.shops[p.shop];
    if (x.hearts >= R.cap(s, x)) return false;
    x.hearts++;
    const ok = !wouldWin(s, p);
    x.hearts--;
    return ok;
  }
  // What End week would do to your shops if pressed now, in the real order. omar: false leaves his mend out.
  function simulate(s, omar) {
    const t = R.clone(s);
    const mended = omar ? R.mend(t, null) : null;
    const out = resolve(t, null);
    return { lost: new Set(out.lost.map(l => l.shop)), mended, at: out.at };
  }
  // your shops a rep would take now, lowest index first
  const threatened = s => (s.plans.some(p => !p.cancel && s.shops[p.shop].owner === YOU)
    ? [...simulate(s, true).lost].sort((a, b) => a - b) : []);
  // one more heart would keep it (GDD 8.10)
  function savable(s, i) {
    if (s.shops[i].hearts >= R.cap(s, s.shops[i])) return false;
    const t = R.clone(s);
    t.shops[i].hearts++;
    return !simulate(t, true).lost.has(i);
  }

  Object.assign(R, {
    rivalOffer, wouldWin, chipsOf, habit, rivalPlans, resolve, digIn, falling, savableAlone, simulate, threatened, savable,
  });
})(globalThis.PT || (globalThis.PT = {}));
