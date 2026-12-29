// The sales visit (GDD 6.9): open with a strength, answer what comes back, then ask for the sale or call again.
// s.sale holds the visit while it is open. Pure: every chance is rolled from the run's own random state.
(function (PT) {
  'use strict';
  const R = PT.rules, B = PT.balance, S = PT.sales, rnd = PT.rng;
  const { YOU, GREY } = R;

  // how the owner is this week: fixed for the week, so it can be read before a visit is spent on them
  function mood(s, i) {
    let h = (s.seed ^ Math.imul(s.week, 0x9E3779B1) ^ Math.imul(i + 1, 0x85EBCA6B)) >>> 0;
    h = Math.imul(h ^ (h >>> 15), 0xC2B2AE35) >>> 0;
    const found = S.MOOD_LIST[((h ^ (h >>> 16)) >>> 0) % S.MOOD_LIST.length];
    return S.RIVAL_MOODS.includes(found) && !R.isRival(s.shops[i].owner) ? 'calm' : found;
  }

  function openSale(s, x, a) {
    // never the same pushback twice running
    const fits = Object.keys(S.ASKS).filter(id => id !== s.asked && (!S.ASKS[id].rival || R.isRival(x.owner)));
    const ask = rnd.pick(s, fits);
    s.asked = ask;
    const flip = rnd.next(s) < 0.5;
    s.sale = { shop: x.i, word: a.word, cut: !!a.cut, ask, flip, mood: mood(s, x.i), answer: null, odds: null };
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
  // the chance of a yes, in per cent, once the pushback has had this answer
  function oddsOf(s, choice) {
    const v = s.sale, x = s.shops[v.shop], P = B.sale;
    const spare = Math.max(0, R.offer(s, x) - R.loyalty(s, x));
    const sum = P.base + P.heart * spare + (v.word === x.worry ? P.right : P.wrong) + S.MOODS[v.mood] + answerWorth(s, choice)
      + P.warm * (x.warm || 0) + P[s.difficulty];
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
    R.win(s, x, B.winHearts[s.difficulty]);
    if (a.cut) x.cut = true;
    R.promise(s, x, said);
    if (R.isRival(from)) s.grudge[from] = x.i;
    s.stats.wins++;
    const reply = R.replyKey(s, said);
    R.emit(ev, 'signed', { shop: x.i, from, word: a.word, reply, ...(a.cut ? { cut: true } : null) });
    R.retarget(s);
  }

  // a no. The wrong opening shuts the door for longer and suits the rival; the right one only needs another call
  function refuse(s, x, word, ev) {
    const wrong = word !== x.worry;
    s.stats.misses++;
    if (wrong) x.greyed.push(word);
    else x.warm = Math.min(B.warmMost, (x.warm || 0) + 1);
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
      x.warm = Math.min(B.warmMost, (x.warm || 0) + 1);
      x.shutUntil = s.week;
      x.shutBy = 'later';
      R.emit(ev, 'later', { shop: x.i });
    } else if (rnd.next(s) * 100 < v.odds) sign(s, x, v, v.word, ev);
    else refuse(s, x, v.word, ev);
  }

  Object.assign(R, { mood, openSale, askCost, answerWorth, oddsOf, saleAnswer, sign, refuse, saleClose });
})(globalThis.PT || (globalThis.PT = {}));
