// Showdowns: a head to head with a rival's boss over one shop, first to two. Pure (GDD 26).
// Their throws are picked from the seed, the week and the round, so the run's random numbers never move.
(function (PT) {
  'use strict';
  const R = PT.rules, B = PT.balance, D = B.duel;
  const { YOU } = R;
  // a deal beats a demo, a demo beats charm, charm beats a deal (D.beats)
  const TACTICS = Object.freeze(Object.keys(D.beats));
  const counter = a => TACTICS.find(k => D.beats[k] === a);
  const on = s => R.lively(s) && s.week >= D.from;
  const running = s => !!s.duel && !s.duel.over;

  // the record against each rival: [times you have beaten them, times they have beaten you]
  const record = (s, r) => (s.h2h && s.h2h[r]) || [0, 0];
  function mark(s, r, won) {
    const row = record(s, r).slice();
    row[won ? 0 : 1]++;
    s.h2h = Object.assign({}, s.h2h, { [r]: row });
    const foe = won ? null : nemesis(s);
    if (foe) s.foe = foe;
  }
  // every shop that passes between you and a rival, by any route, counts
  function tally(s, from, to) {
    if (!R.lively(s) || from === to) return;
    if (from === YOU && R.isRival(to)) mark(s, to, false);
    if (to === YOU && R.isRival(from)) mark(s, from, true);
  }
  // the rival still standing who has beaten you most, once it is more than luck
  function nemesis(s) {
    if (!R.lively(s)) return null;
    const list = s.rivals.filter(r => R.count(s, r) > 0 && record(s, r)[1] >= D.grudge);
    return list.sort((a, b) => record(s, b)[1] - record(s, a)[1] || R.count(s, b) - R.count(s, a))[0] || null;
  }

  // ---------- being called out ----------
  // a shop of yours with a heart to spare, next to theirs or on a street they are on
  function ground(s, r) {
    const free = R.mine(s).filter(x => !x.hero && !x.struggle && !R.contracted(s, x) && !s.plans.some(p => p.shop === x.i));
    const far = x => (x.hearts > 1 ? 0 : 3) + (R.nextDoor(s, r, x.i) ? 0 : R.onStreet(s, r, R.row(x.i)) ? 1 : 2);
    return free.sort((a, b) => far(a) - far(b) || a.i - b.i)[0] || null;
  }
  function callOut(s, ev) {
    if (!on(s) || s.week > D.last || (s.week - D.from) % D.every || R.mine(s).length < 2) return;
    const r = nemesis(s) || R.leader(s);
    const x = R.count(s, r) ? ground(s, r) : null;
    if (!x) return;
    s.call = { r, shop: x.i };
    R.emit(ev, 'callOut', { shop: x.i, r });
    s.notices.push({ k: 'callOut', shop: x.i, r });
  }
  // the week ends with the call unanswered: the shop takes it as a no-show
  function ducked(s, ev) {
    const c = s.call;
    delete s.call;
    delete s.duel;
    if (!c || s.shops[c.shop].owner !== YOU) return null;
    mark(s, c.r, false);
    R.lose(s, s.shops[c.shop], ev, c.r);
    return c;
  }

  // ---------- starting one ----------
  // answering a call costs nothing: they came to you
  const answering = (s, i) => !!s.call && s.call.shop === i && s.shops[i].owner === YOU;
  const duelStake = (s, i) => (answering(s, i) ? 0 : D.stake);
  // why no showdown can start over this shop, or null
  function duelRefused(s, i) {
    const x = s.shops[i];
    if (!x || !on(s)) return 'invalid';
    if (answering(s, i)) return null;
    if (!R.isRival(x.owner) || x.hero || x.vacant || R.isShut(s, x)) return 'invalid';
    // a shop that wants a feature you have not built cannot be fought for either: build it first
    if (R.tag(s, x) === 'needs') return 'needs';
    return s.duelWeek === s.week ? 'duelled' : null;
  }
  function startDuel(s, i, ev) {
    const x = s.shops[i], defend = answering(s, i), r = defend ? s.call.r : x.owner;
    if (defend) delete s.call;
    else {
      s.visits--;
      s.cash -= D.stake;
      s.duelWeek = s.week;
    }
    s.duel = { shop: i, r, defend, you: 0, them: 0, log: [], over: null };
    R.emit(ev, 'showdown', { shop: i, r });
  }

  // ---------- the throws ----------
  // the shop's feature is already built: a draw is yours
  const duelEdge = (s, i) => !!s.built[s.shops[i].need];
  // the boss leans on a favourite, and reads your last throw
  function theirThrow(s, d, you) {
    const h = R.hash(s.seed, s.week, d.shop * 16 + d.log.length + 41), roll = h % 100;
    const last = d.log.length ? d.log[d.log.length - 1].you : null;
    let pick = TACTICS[(h >>> 8) % 3];
    if (roll < D.tell) pick = D.favourite[d.r];
    else if (last && roll < D.tell + D.read) pick = counter(last);
    // draws cannot go on for ever
    if (pick === you && d.log.length >= D.draws) pick = (h >>> 16) % 2 ? counter(you) : D.beats[you];
    return pick;
  }
  function throwTactic(s, you, ev) {
    const d = s.duel, them = theirThrow(s, d, you);
    const win = you === them ? (duelEdge(s, d.shop) ? 'you' : 'draw') : D.beats[you] === them ? 'you' : 'them';
    d.log.push({ you, them, win });
    if (win !== 'draw') d[win]++;
    R.emit(ev, 'throw', { shop: d.shop, r: d.r, you, them, win });
    if (d.you >= D.wins || d.them >= D.wins) settleDuel(s, d, ev);
  }

  // ---------- what was at stake ----------
  const nearest = (list, i) => {
    const far = x => Math.abs(R.row(x.i) - R.row(i)) * 4 + Math.abs(x.i % 4 - i % 4);
    return list.sort((a, b) => far(a) - far(b) || a.i - b.i)[0] || null;
  };
  // you held them off: a happier shop, a bounty, and the nearest of theirs wobbles
  function held(s, d, x, ev) {
    R.gain(s, x);
    s.cash += D.bounty;
    s.plans = s.plans.filter(p => !(p.r === d.r && p.shop === x.i));
    const weak = nearest(s.shops.filter(q => q.owner === d.r && q.hearts > 1), x.i);
    if (!weak) return;
    weak.hearts--;
    d.hit = weak.i;
  }
  // you did not: a heart, or the shop itself when it was on its last
  function beaten(s, d, x, ev) {
    if (x.hearts > 1) {
      R.lose(s, x, ev, d.r);
      return;
    }
    R.take(s, x, d.r, 1);
    Object.assign(x, { shutUntil: s.week + B.lostShut[s.difficulty], shutBy: 'lost' });
    s.stats.lost++;
  }
  function settleDuel(s, d, ev) {
    const x = s.shops[d.shop], won = d.you > d.them, was = x.owner;
    d.over = won ? 'won' : 'lost';
    if (d.defend) (won ? held : beaten)(s, d, x, ev);
    else if (won) {
      R.win(s, x, B.winHearts[s.difficulty]);
      s.stats.wins++;
      s.grudge[d.r] = x.i;
      R.retarget(s);
    }
    // a shop that changed hands has been counted already
    if (x.owner === was) mark(s, d.r, won);
    R.emit(ev, 'duelOver', { shop: x.i, r: d.r, won, defend: d.defend, hit: d.hit === undefined ? null : d.hit });
  }

  // knocking out the one who has hurt you most pays, once. Never inside End week: its money is told in advance
  function seenOff(s, ev) {
    const r = s.foe;
    if (!r || s.sawOff || R.count(s, r)) return;
    s.sawOff = true;
    s.cash += D.prize;
    R.emit(ev, 'seenOff', { r, amount: D.prize });
    s.notices.push({ k: 'seenOff', r });
  }

  Object.assign(R, {
    record, tally, nemesis, callOut, ducked, duelRefused, duelStake, startDuel, duelEdge, throwTactic, seenOff,
    duelOn: on, duelRunning: running, tactics: TACTICS,
  });
})(globalThis.PT || (globalThis.PT = {}));
