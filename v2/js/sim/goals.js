// Crowns, board reviews, endings, grade, stars and rank (GDD 8.17 to 8.19). Pure.
(function (PT) {
  'use strict';
  const R = PT.rules, B = PT.balance;
  const { YOU } = R;
  const REVIEW_WEEKS = Object.freeze(Object.keys(B.review).map(Number).sort((a, b) => a - b));
  const STARS = Object.freeze(['swift', 'grand', 'own']);

  const goal = s => B.crownShops[s.difficulty];
  // each funding round raises the shop target by one, never above what wins
  function targets(s, week) {
    const [shops, takings, happy] = B.review[week];
    return [Math.min(goal(s), shops + s.rounds), takings, happy];
  }
  // your shops with 2+ hearts; the big account counts 2
  const happyShops = s => R.mine(s).filter(x => x.hearts >= 2).reduce((n, x) => n + (x.hero ? 2 : 1), 0);
  const boardTakings = s => R.income(s, true) - R.rent(s);
  function score(s, week) {
    const [t1, t2, t3] = targets(s, week);
    const [w1, w2, w3] = B.reviewWeights;
    return w1 * Math.min(1, R.count(s, YOU) / t1) + w2 * Math.min(1, Math.max(0, boardTakings(s)) / t2)
      + w3 * Math.min(1, happyShops(s) / t3);
  }
  const letter = v => Object.keys(B.reviewLetters).find(k => v >= B.reviewLetters[k]) || 'F';

  // end of weeks 5, 10, 15, 20, 25. True when this is the second fail in a row.
  function review(s, ev) {
    const w = s.week, v = score(s, w), pass = v >= B.reviewPass, [t1, t2, t3] = targets(s, w);
    s.fails = pass ? 0 : s.fails + 1;
    const bonus = !pass ? 0 : v >= B.reviewLetters.A ? B.bonusA : v >= B.reviewLetters.B ? B.bonusB : 0;
    s.cash += bonus;
    const later = REVIEW_WEEKS.find(x => x > w);
    s.review = {
      week: w, score: Math.floor(v), letter: letter(v), pass, strike: s.fails, first: !s.reviews.length,
      shops: [R.count(s, YOU), t1], takings: [boardTakings(s), t2], happy: [happyShops(s), t3], bonus,
      next: later ? { week: later, shops: targets(s, later)[0] } : null,
    };
    s.reviews.push({ week: w, score: s.review.score, letter: s.review.letter, pass });
    R.emit(ev, 'review', {
      week: w, score: s.review.score, letter: s.review.letter, pass, bonus,
      bars: { shops: s.review.shops, takings: s.review.takings, happy: s.review.happy },
    });
    return s.fails >= B.strikes;
  }

  // steps 7 and 8: your weeks at the top, then each rival's. Returns {ending, rival} when the run is decided.
  function crowns(s, ev) {
    // what counts depends on the town; rivals always win the same way
    const won = R.winGoal(s);
    s.crown = won.met ? s.crown + 1 : 0;
    if (s.crown) {
      if (!s.crownSeen) s.crownSeen = s.week;
      R.emit(ev, 'crown', { n: s.crown });
    }
    if (s.crown >= won.weeks) return { ending: 'won', rival: null };
    for (const r of s.rivals) {
      const n = R.count(s, r);
      s.stats.maxRival = Math.max(s.stats.maxRival, n);
      s.rivalCrown[r] = n >= B.rivalCrownShops ? (s.rivalCrown[r] || 0) + 1 : 0;
      if (!s.rivalCrown[r]) continue;
      R.emit(ev, 'rivalCrown', { r, n: s.rivalCrown[r] });
      if (s.rivalCrown[r] >= B.crownWeeks) return { ending: 'rival', rival: r };
    }
    return null;
  }

  const clamp = v => Math.max(0, Math.min(1, v));
  // won: 60, up to 25 for speed, up to 15 for keeping shops. Not won: D if you ever held enough shops, else F.
  function grade(s, won) {
    if (!won) return s.best >= B.gradeDShops ? 'D' : 'F';
    const G = B.grade;
    const v = G.won + Math.round(G.speed * clamp((G.speedFrom - s.week) / G.speedWeeks)) + Math.max(0, G.kept - s.stats.lost);
    return v >= G.A ? 'A' : v >= G.B ? 'B' : 'C';
  }
  const starTest = { swift: s => s.week <= B.swiftWeek, grand: s => R.hero(s).owner === YOU, own: s => s.rounds === 0 };

  // the rival with most shops, ties by run order
  const topRival = s => R.leader(s);

  function endRun(s, ending, rival, ev) {
    const won = ending === 'won';
    const id = won ? (s.rounds > 0 ? 'legend' : 'independent') : ending;
    s.best = Math.max(s.best, R.count(s, YOU));
    const stars = won ? STARS.filter(k => starTest[k](s)) : [];
    s.phase = 'over';
    s.plans = [];
    s.card = null;
    s.prop = null;
    s.forecast = null;
    s.over = {
      ending: id, week: s.week, grade: grade(s, won), stars, missed: won ? STARS.filter(k => !stars.includes(k)) : [],
      rank: R.rankOf(s), shops: R.count(s, YOU), stake: R.stake(R.value(s), s.share),
      rival: won ? null : rival || topRival(s), seen: false,
    };
    R.emit(ev, 'over', { ending: id });
  }

  // worried below half its starting count, furious once your count passes it
  function mood(s, r) {
    const n = R.count(s, r);
    if (R.count(s, YOU) > n && n > 0) return 'furious';
    return n < s.start[r] / 2 ? 'worried' : 'smug';
  }
  // four rows, best first. An equal rival ranks above you until you pass it; rivals tie in run order.
  function ranks(s) {
    const rows = [...s.rivals, YOU].map((id, order) => ({ id, order, count: R.count(s, id) }));
    rows.sort((a, b) => b.count - a.count || a.order - b.order);
    return rows.map((x, i) => ({
      id: x.id, count: x.count, rank: i + 1, out: x.id !== YOU && x.count === 0, mood: x.id === YOU ? 'glad' : mood(s, x.id),
    }));
  }

  Object.assign(R, {
    REVIEW_WEEKS, goal, targets, happyShops, boardTakings, score, review, crowns, grade, endRun, mood, ranks,
  });
})(globalThis.PT || (globalThis.PT = {}));
