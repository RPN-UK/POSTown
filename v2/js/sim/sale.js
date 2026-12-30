// The sales visit (GDD 6.9): open with a strength, answer what comes back, then ask for the sale or call again.
// s.sale holds the visit while it is open. Pure: every chance is rolled from the run's own random state.
(function (PT) {
  'use strict';
  const R = PT.rules, B = PT.balance, S = PT.sales, rnd = PT.rng;
  const { YOU, GREY } = R;

  // how the owner is this week: fixed for the week, so it can be read before a visit is spent on them
  function mood(s, i) {
    if (R.marketDay(s)) return 'chatty';
    let h = (s.seed ^ Math.imul(s.week, 0x9E3779B1) ^ Math.imul(i + 1, 0x85EBCA6B)) >>> 0;
    h = Math.imul(h ^ (h >>> 15), 0xC2B2AE35) >>> 0;
    const found = S.MOOD_LIST[((h ^ (h >>> 16)) >>> 0) % S.MOOD_LIST.length];
    return S.RIVAL_MOODS.includes(found) && !R.isRival(s.shops[i].owner) ? 'calm' : found;
  }

  const tradeOf = x => (PT.shops.FOOD.includes(x.trade) ? 'food' : 'retail');
  const fits = (x, q) => (!q.rival || R.isRival(x.owner)) && (!q.kind || q.kind === x.kind)
    && (!q.trade || q.trade === tradeOf(x));
  // their kind's own lines first, then any not yet heard this run; once all are heard, anything but the last one
  function pushback(s, x) {
    const can = Object.keys(S.ASKS).filter(id => fits(x, S.ASKS[id]));
    const fresh = can.filter(id => !(s.used || []).includes(id));
    const own = fresh.filter(id => S.ASKS[id].kind);
    return rnd.pick(s, own.length ? own : fresh.length ? fresh : can.filter(id => id !== s.asked));
  }

  function openSale(s, x, a) {
    const ask = pushback(s, x);
    s.asked = ask;
    s.used = s.used || [];
    if (!s.used.includes(ask)) s.used.push(ask);
    const flip = rnd.next(s) < 0.5;
    s.sale = { shop: x.i, word: a.word, cut: halved(x, a.word, a.cut), ask, flip, mood: mood(s, x.i), answer: null, odds: null };
  }

  const askCost = (s, choice) => {
    const cost = s.sale && S.ASKS[s.sale.ask][choice] && S.ASKS[s.sale.ask][choice].cost;
    return cost ? B[cost] : 0;
  };
  function answerWorth(s, choice) {
    const o = S.ASKS[s.sale.ask][choice];
    const holds = !o.need || (o.need === 'next' ? R.nextDoor(s, YOU, s.sale.shop) : !!s.built[o.need]);
    return holds ? o.d : o.else;
  }
  // to a haggler "Fair price" means half price, whether or not anyone says so
  const halved = (x, word, cut) => !!cut || (x.kind === 'haggler' && word === 'price');
  // what their kind adds to or takes from the chance
  function kindPoints(s, x, cut) {
    const K = B.kind;
    if (x.kind === 'haggler') return cut ? K.haggler.half : K.haggler.full;
    if (x.kind === 'wary') return x.warm ? K.wary.later : K.wary.first;
    if (x.kind === 'hurry') return K.hurry;
    if (x.kind === 'neighbour') return R.nextDoor(s, YOU, x.i) ? K.neighbour.near : K.neighbour.far;
    return 0;
  }
  // so far ahead of them that the opening alone signs the shop
  const sure = (s, x) => x.owner !== YOU && !x.hero
    && R.offer(s, x) - R.loyalty(s, x) >= (x.kind === 'easy' ? B.sure.easy : B.sure.other);
  // calling again warms everyone but someone in a hurry
  const warmUp = x => { if (x.kind !== 'hurry') x.warm = Math.min(B.warmMost, (x.warm || 0) + 1); };

  // the chance of a yes, in per cent, once the pushback has had this answer
  function oddsOf(s, choice) {
    const v = s.sale, x = s.shops[v.shop], P = B.sale;
    const spare = Math.max(0, R.offer(s, x) - R.loyalty(s, x));
    const sum = P.base + P.heart * spare + (v.word === x.worry ? P.right : P.wrong) + S.MOODS[v.mood] + answerWorth(s, choice)
      + P.warm * (x.warm || 0) + P[s.difficulty] + kindPoints(s, x, v.cut) + R.brandOdds(s) + R.planOdds(s) + R.upOdds(s);
    return Math.max(P.least, Math.min(P.most, sum));
  }

  function saleAnswer(s, choice, ev) {
    const v = s.sale;
    s.cash -= askCost(s, choice);
    // what the answer was worth is what the owner's face shows
    const good = answerWorth(s, choice) > 0;
    v.odds = oddsOf(s, choice);
    v.answer = choice;
    R.emit(ev, 'answer', { shop: v.shop, good, odds: v.odds });
  }

  // a yes: the shop is yours, and what you opened with is now owed (GDD 6.8)
  function sign(s, x, a, said, ev) {
    const from = x.owner;
    const cut = halved(x, a.word, a.cut), fee = R.lockFee(s, x);
    if (fee) {
      s.cash -= fee;
      R.emit(ev, 'lockPaid', { shop: x.i, cost: fee });
    }
    R.win(s, x, B.winHearts[s.difficulty]);
    if (cut) x.cut = true;
    R.promise(s, x, said);
    if (R.isRival(from)) s.grudge[from] = x.i;
    s.stats.wins++;
    const reply = R.replyKey(s, said);
    R.emit(ev, 'signed', { shop: x.i, from, word: a.word, reply, ...(cut ? { cut: true } : null) });
    R.retarget(s);
  }

  // a no. The wrong opening shuts the door for longer and suits the rival; the right one only needs another call
  function refuse(s, x, word, ev) {
    const wrong = word !== x.worry;
    s.stats.misses++;
    if (wrong) x.greyed.push(word);
    else warmUp(x);
    x.shutUntil = s.week + (wrong ? B.missShut : B.sayNo)[s.difficulty];
    x.shutBy = 'said';
    R.emit(ev, 'refused', { shop: x.i, word, weeks: x.shutUntil - s.week + 1 });
    if (wrong && x.owner !== GREY && s.difficulty !== 'easy' && x.hearts < 3) {
      x.hearts++;
      R.emit(ev, 'hearts', { shop: x.i, delta: 1, by: 'refused' });
    }
  }

  // how: 'ask' rolls for it; 'later' leaves on good terms and improves the next call
  function saleClose(s, how, ev) {
    const v = s.sale, x = s.shops[v.shop];
    s.sale = null;
    if (how === 'later') {
      warmUp(x);
      x.shutUntil = s.week;
      x.shutBy = 'later';
      R.emit(ev, 'later', { shop: x.i });
    } else if (rnd.next(s) * 100 < v.odds) sign(s, x, v, v.word, ev);
    else refuse(s, x, v.word, ev);
  }

  Object.assign(R, {
    mood, halved, kindPoints, sure, openSale, askCost, answerWorth, oddsOf, saleAnswer, sign, refuse, saleClose,
  });
})(globalThis.PT || (globalThis.PT = {}));
