// ===== Personality: catchphrases, signature moves, rival duels and office rituals =====
const FLAV = {
  ava: { lines: ['Who owns the next action?', 'Process beats panic.', 'Let us put a date on that.', 'Execution eats ideas for breakfast.'], sig: { n: 'Ava: War-room sprint', ic: '🗂', c: 12, cd: 3, h: 'Everyone +output for 3 days', run: () => { addMod('push', 1.12, 3, '🗂', 'War-room sprint'); return 'Ava ran a ruthless stand-up. The whole company is focused.'; } } },
  raj: { lines: ['Have you tried turning it off and on?', 'That is a tech-debt question.', 'Ship it behind a flag.', 'Latency is a feature.'], sig: { n: 'Raj: Midnight refactor', ic: '🌙', c: 10, cd: 4, h: 'Platform +6, small chance of a hiccup', run: () => { kpiAdd('platform', 6); if (Math.random() < .2) { kpiAdd('nps', -2); return 'Platform up, but the refactor broke a login page for an hour.'; } return 'Raj shipped a quiet miracle overnight.'; } } },
  mia: { lines: ['What does the customer actually want?', 'Less is more. Cut it.', 'Let us user-test that.', 'Roadmaps are promises.'], sig: { n: 'Mia: Customer workshop', ic: '🧩', c: 14, cd: 4, h: 'Product +6, NPS +2', run: () => { kpiAdd('product', 6); kpiAdd('nps', 2); return 'Mia sat with five merchants. The roadmap just got sharper.'; } } },
  dan: { lines: ['Show me the unit economics.', 'Cash is oxygen.', 'That is not in the budget.', 'Every pound has a job.'], sig: { n: 'Dan: Surprise audit', ic: '🧮', c: 0, cd: 5, h: 'Finds £15-40k of wasted spend', run: () => { const x = Math.round(15 + Math.random() * 25); SIM.fin.cash += x; emit('life', '🧮', `Dan's audit found ${fmtK(x)} of wasted spend`, ['dan'], SIM.byId.dan.pos); return `Dan found ${fmtK(x)} down the back of the sofa.`; } } },
  zoe: { lines: ['It needs a better story.', 'Brand is what they say when you leave.', 'Make it shareable.', 'Colour! We need more colour.'], sig: { n: 'Zoe: Flash mob', ic: '📣', c: 18, cd: 4, h: 'Brand +5, a burst of sign-ups', run: () => { kpiAdd('brand', 5); const n = Math.round(60 + Math.random() * 120); bonusCust(n / merchants()); confetti(30); return `Zoe's flash mob went viral locally: ${n} sign-ups.`; } } },
  omar: { lines: ['The customer called again.', 'Support is the product.', 'Twelve tickets, one root cause.', 'Be kind and be fast.'], sig: { n: 'Omar: Call-back blitz', ic: '📞', c: 8, cd: 3, h: 'Churn -0.6 pts for 4 days, NPS +2', run: () => { addMod('churn', -.6, 4, '📞', 'Call-back blitz'); kpiAdd('nps', 2); return 'Omar personally phoned the unhappiest merchants.'; } } },
  helen: { lines: ['How is everyone, really?', 'Culture is what we tolerate.', 'Have you taken a break today?', 'Let us talk about workload.'], sig: { n: 'Helen: Team offsite', ic: '🧘', c: 20, cd: 5, h: 'Everyone +6 engagement, less stress', run: () => { SIM.agents.forEach(a => { if (live(a)) { eng(a, 6); mood(a, 'stress', -8); } }); sfx('win'); return 'Helen ran a lovely offsite. Smiles all round.'; } } },
  jack: { lines: ['Always be closing.', 'Pipeline, pipeline, pipeline.', 'Who wants to ring the bell?', 'Quota is a state of mind.'], sig: { n: 'Jack: Closing bell', ic: '🔔', c: 6, cd: 3, h: 'Pipeline +5, a few instant deals', run: () => { kpiAdd('pipeline', 5); const n = Math.round(40 + Math.random() * 80); bonusCust(n / merchants()); sfx('coin'); return `Jack rang the bell: ${n} deals closed.`; } } }
};
const DUELS = [['jack', 'zoe', 'Who brought in more this week?'], ['raj', 'mia', 'Ship fast or ship right?'], ['dan', 'zoe', 'Is the marketing budget too big?'], ['ava', 'raj', 'Roadmap deadline or tech debt?'], ['omar', 'jack', 'Close the deal or keep the customer?']];

// signature moves appear as quick plays, usable only while that exec is in post
Object.entries(FLAV).forEach(([id, F]) => PLAYS.push(Object.assign({ id: 'sig_' + id, ex: id }, F.sig)));
{ const _pp = playPlay; playPlay = function (id) { const P = PLAYS.find(x => x.id === id); if (P && P.ex) { const a = SIM.byId[P.ex]; if (!a || !live(a)) return toast('🪑', 'Seat is empty', 'Hire a successor first', 'bad'); const n0 = a.engage; _pp(id); if (a.engage === n0) eng(a, 1); return; } return _pp(id); }; }
{ const _ph = playsHTML; playsHTML = function () { let h = _ph(); return h; }; }

// ---- chatter: catchphrases, with the odd parrot
let _nextQ = 0;
{ const _om = orgMinute; orgMinute = function () { _om(); try { if (SIM.min < _nextQ || SIM.over) return; const tod = SIM.tod(); if (tod < HM(9) || tod > HM(17)) return; _nextQ = SIM.min + 70 + Math.random() * 110;
  const cand = SIM.agents.filter(a => live(a) && !a.offsite && !a.bubble && FLAV[a.id]); if (!cand.length) return; const a = pick(cand);
  say(a, pick(FLAV[a.id].lines), 7);
  if (Math.random() < .3) { const o = SIM.agents.filter(x => x !== a && live(x) && !x.offsite && !x.bubble && FLAV[x.id]); if (o.length) { const p = pick(o); setTimeout(() => { if (!p.bubble) say(p, `"${pick(FLAV[a.id].lines)}" ...as ${a.name} always says.`, 7); }, 600); eng(p, .5); } } } catch (e) { } }; }

// ---- daily rituals: rival duels, pizza Friday, birthdays
{ const _od = orgDaily; orgDaily = function () { _od(); try {
  const d = SIM.day(), b = SIM.biz; if (!b || !b.build) return;
  if (d % 7 === 5) { const n = SIM.agents.filter(a => live(a)).length; if (n && SIM.fin.cash > 400) { finOneOff('Pizza Friday', Math.max(1, n * .06)); SIM.agents.forEach(a => { if (live(a)) { eng(a, 1.5); mood(a, 'stress', -2); } }); headline('🍕', 'Pizza Friday: the whole office is in a good mood'); } }
  if (d % 3 === 0 && Math.random() < .6) { const duel = pick(DUELS), A = SIM.byId[duel[0]], B2 = SIM.byId[duel[1]]; if (A && B2 && live(A) && live(B2)) {
    const ka = (SIM.kpi[A.kpiKey] || 60) * (A.skill || 1), kb = (SIM.kpi[B2.kpiKey] || 60) * (B2.skill || 1), w = ka >= kb ? A : B2, l = w === A ? B2 : A;
    eng(w, 2); mood(l, 'stress', 2); eng(l, -.5); headline('🥊', `${A.name} vs ${B2.name}: "${duel[2]}" ${w.name} won the argument`); if (!A.offsite && !A.bubble) say(A, duel[2], 7);
    if (!B2.offsite && !B2.bubble) setTimeout(() => { if (!B2.bubble) say(B2, w === B2 ? 'Facts beat volume.' : 'Fine. This time.', 6); }, 500); } }
  const bd = SIM.agents.filter(a => live(a)); if (bd.length && d % 11 === 4) { const a = pick(bd); SIM.agents.forEach(o => { if (live(o)) eng(o, .8); }); eng(a, 3); headline('🎂', `It is ${a.name}'s birthday. Cake in the kitchen!`); confetti(14, ['🎂', '🎈', '🎉']); }
 } catch (e) { console.warn(e); } }; }
