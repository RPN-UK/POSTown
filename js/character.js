// ===== Character layer: exec voices and reactions, duels, arcs, rival CEOs, office moments, merchant stories, rituals, Till Tribune =====
const CHR = () => { const b = SIM.biz; return b.chr || (b.chr = { ov: {}, burn: {}, low: {}, star: {}, last: {}, used: {}, passed: {}, wk: 0 }); };
const NM = id => { const a = SIM.byId[id]; return a ? a.name : id; };
const liveA = id => { const a = SIM.byId[id]; return a && !a.gone && !a.leaving ? a : null; };
const everyone = fn => SIM.agents.forEach(a => { if (a && !a.gone && !a.leaving) fn(a); });
const CATCH = { ava: 'Noted, and owned.', raj: 'It works on my machine, spiritually.', mia: 'Who is this for?', dan: 'I’m not saying no, I’m saying show me.', zoe: 'Hear me out.', omar: 'They’re not tickets, they’re people.', helen: 'I’m not the fun police, I’m the sleep police.', jack: 'Ring it!' };
const PRAISE = { ava: 'Owned. Thank you.', raj: 'Finally, someone who listens.', mia: 'Customers will feel that.', dan: 'Good. The numbers agree.', zoe: 'I knew you’d see it!', omar: 'They’ll be so relieved.', helen: 'The team will appreciate that.', jack: 'Let’s go, let’s go!' };
const pk = arr => arr[Math.floor(Math.random() * arr.length)];

// ---- reactions to your decisions
{ const _d = decide; decide = function (id, i) { const d = SIM.decisions.find(x => x.id == id), k = d && DK[d.kind], from = d && k && k.from ? k.from(d.data) : null, n = d && k ? k.opts(d.data).length : 0; _d(id, i);
  try { const a = from && liveA(from); if (!a || !d || d.status !== 'done') return; const C = CHR();
    if (i === 0) { eng(a, 3); say(a, PRAISE[a.id] || 'Thank you.'); remember(a, `The CEO backed my proposal: ${k.title(d.data)}.`, 2, 1); }
    else if (i === n - 1 && n >= 2) { eng(a, -2); say(a, 'Your call.'); remember(a, `The CEO overruled me on: ${k.title(d.data)}.`, 2, -1); const arr = (C.ov[a.id] = (C.ov[a.id] || []).filter(x => SIM.day() - x < 7)); arr.push(SIM.day()); if (arr.length >= 5 && !SIM.decisions.some(x => x.kind === 'poach' && x.status === 'open')) { C.ov[a.id] = []; addDecision('poach', { a: a.id, comp: 'a rival firm', pct: 12 }); toast('😒', `${a.name} feels unheard`, 'A rival has noticed'); } } } catch (e) { } }; }

// ---- duels: refereeing your execs
const DUELS2 = [
  { a: 'raj', b: 'mia', t: 'Tech debt vs the roadmap', x: (A, B) => `${A} wants a month to pay down tech debt. ${B} has a customer roadmap that cannot wait.`, sa: ['Back the debt payoff', 'Platform +4, sales ×0.95 for 5 days', () => { kpiAdd('platform', 4); addMod('push', .95, 5, '🧰', 'Debt payoff', 'bad'); }], sb: ['Back the roadmap', 'Product +3, platform −3', () => { kpiAdd('product', 3); kpiAdd('platform', -3); }] },
  { a: 'dan', b: 'zoe', t: 'Where is the ROI?', x: (A, B) => `${A} wants to freeze campaign spend until the numbers add up. ${B} says momentum cannot be put in a spreadsheet.`, sa: ['Back the freeze', 'Save £40k, brand −2', () => { SIM.fin.cash += 40; kpiAdd('brand', -2); }], sb: ['Back the campaign', 'Brand +4, spend £30k', () => { finOneOff('Brand campaign', 30); kpiAdd('brand', 4); }] },
  { a: 'helen', b: 'jack', t: 'Burnout vs quota', x: (A, B) => `${A} says the sales team is running on fumes. ${B} says the quarter does not care.`, sa: ['Protect the team', 'Stress down, sales ×0.95 for 4 days', () => { everyone(a => mood(a, 'stress', -8)); addMod('push', .95, 4, '🛌', 'Rest week', 'bad'); }], sb: ['Back the push', 'Sales ×1.1 for 4 days, stress up', () => { everyone(a => mood(a, 'stress', 8)); addMod('push', 1.1, 4, '📣', 'Quota push', 'good'); }] }
];
DK.duel = { icon: '⚔️', title: d => DUELS2[d.i].t, body: d => DUELS2[d.i].x(NM(DUELS2[d.i].a), NM(DUELS2[d.i].b)), from: d => DUELS2[d.i].a,
  opts: d => { const D = DUELS2[d.i], wrap = (s, win, lose) => () => { s[2](); const w = liveA(win), l = liveA(lose); if (w) { eng(w, 4); say(w, 'Thank you.'); } if (l) { eng(l, -4); say(l, 'Understood.'); } return 'You picked a side.'; };
    return [{ label: `${D.sa[0]} (${NM(D.a)})`, hint: D.sa[1], run: wrap(D.sa, D.a, D.b) }, { label: `${D.sb[0]} (${NM(D.b)})`, hint: D.sb[1], run: wrap(D.sb, D.b, D.a) }, { label: 'Tell them to sort it out', hint: 'Both lose a little morale', run: () => { [D.a, D.b].forEach(id => { const a = liveA(id); if (a) eng(a, -2); }); return 'They glare at each other.'; } }]; },
  expire: d => { [DUELS2[d.i].a, DUELS2[d.i].b].forEach(id => { const a = liveA(id); if (a) eng(a, -2); }); } };

// ---- arcs
DK.burn = { icon: '🔥', title: d => `${NM(d.a)} is running on empty`, from: d => d.a, body: d => `Helen quietly flags it: ${NM(d.a)} has been at breaking point for days.`,
  opts: d => [{ label: 'Send them on Helen’s offsite · £15k', hint: 'Stress resets, engagement +8', run: () => { const a = liveA(d.a); if (!a) return ''; if (SIM.fin.cash < 315) return 'Not enough cash headroom.'; finOneOff('Recovery offsite', 15); a.mood.stress = 20; eng(a, 8); say(a, 'I needed that. Thank you.'); return `${a.name} comes back human again.`; } },
    { label: 'Push through', hint: '50% they crack: engagement −12 and lose progress', run: () => { const a = liveA(d.a); if (!a) return ''; if (Math.random() < .5) { eng(a, -12); a.skillXp = Math.max(0, (a.skillXp || 0) - 40); return `${a.name} cracks and needs a week.`; } return 'They hold on, for now.'; } }],
  expire: d => { const a = liveA(d.a); if (a) eng(a, -10); } };
function arcDaily() { const C = CHR();
  SIM.agents.forEach(a => { if (!a || a.gone || a.leaving) return;
    C.burn[a.id] = (a.mood && a.mood.stress > 80) ? (C.burn[a.id] || 0) + 1 : 0; if (C.burn[a.id] === 5 && !SIM.decisions.some(x => x.kind === 'burn' && x.status === 'open')) addDecision('burn', { a: a.id });
    C.low[a.id] = a.engage < 25 ? (C.low[a.id] || 0) + 1 : 0; if (C.low[a.id] >= 10) { C.low[a.id] = 0; remember(a, 'I stopped believing I was heard, so I left quietly.', 4, -1); fireAgent(a, { resign: true, why: 'quietly burned out and left' }); headline('🚪', `${a.name} (${a.role}) has quietly resigned`, true); }
    if ((a.skillXp || 0) >= 90 && !C.star[a.id] && !a.gone) { C.star[a.id] = 1; headline('🌟', `${a.name} is being talked about as a rising star`, true); toast('🌟', `${a.name} is a rising star`, 'One more good project and they level up', 'big'); } }); }

// ---- rival CEOs
const CEO = { titan: { n: 'Marcus Vale', ic: '🦈' }, nimbus: { n: 'Dev “Rates” Okafor', ic: '💳', taunt: ['“Our fees are lower. Your logo is also smaller.”', '“We are not a competitor, we are a rounding error in your pricing.”'], grace: ['“Okay, that was good. Do not tell my board I said so.”'], panic: ['“Fine. We are cutting fees again. Everybody wins, except my margin.”'] }, flux: { n: 'Priya Laurent', ic: '⚡', taunt: ['“Legacy is a state of mind.”', '“We just raised again. Anyway, how is your roadmap?”'], grace: ['“Congrats. We will see you at the next round.”'], panic: ['“We have unfinished business. Watch this space.”'] } };
function rivalVoice() { const C = CHR(), d = SIM.day(); ['nimbus', 'flux'].forEach(id => { const c = SIM.comps.find(x => x.id === id); if (!c) return; const V = CEO[id];
  if (!C.passed[id] && SIM.share > c.share + .2 && d > 10) { C.passed[id] = 1; headline(V.ic, `${V.n} on being overtaken: ${pk(V.grace)}`, true); toast(V.ic, `${c.name}'s CEO noticed`, pk(V.grace)); return; }
  if (d - (C.last['r' + id] || 0) >= 14 + Math.floor(Math.random() * 6)) { C.last['r' + id] = d; if (SIM.share > c.share) { headline(V.ic, `${V.n}: ${pk(V.panic)}`, false); } else { headline(V.ic, `${V.n} on POStown: ${pk(V.taunt)}`, false); if (Math.random() < .4) kpiAdd('brand', -1); } } }); }

// ---- office moments (20) and merchant stories (10)
const COOL = [
  [`${'raj'} and ${'mia'} argue about the colour of a button.`, () => { const r = liveA('raj'), m = liveA('mia'); if (r) mood(r, 'stress', 3); if (m) mood(m, 'stress', 3); }],
  ['Omar brings homemade flapjacks. The whole office goes quiet and happy.', () => everyone(a => eng(a, 2))], ['The office plant has been named “Churn”. It is thriving.', () => { }],
  ['Zoe’s “viral” post gets four likes, one of them from her mother.', () => { const z = liveA('zoe'); if (z) mood(z, 'sad', 4); }], ['Dan finds £5 in a coat pocket and declares it “unbudgeted upside”.', () => { }],
  ['Jack’s sales bell has been stolen. Everyone is a suspect.', () => everyone(a => eng(a, 1))], ['Ava labels the fridge. Compliance is 80% and rising.', () => kpiAdd('culture', 1)],
  ['Helen catches someone working at 11pm and sends them home with soup.', () => everyone(a => mood(a, 'stress', -2))], ['Raj’s cat appears on a video call. Productivity drops, morale soars.', () => everyone(a => eng(a, 1))],
  ['The printer jams. Again. Nobody remembers who owns it.', () => kpiAdd('platform', -1)], ['Omar remembers a merchant’s birthday and sends a card. It goes down very well.', () => kpiAdd('nps', 1)],
  ['A new starter gets lost looking for the kitchen. Six people give directions.', () => { }], ['Quiz night: Dan wins, Zoe disputes the scoring for forty minutes.', () => everyone(a => eng(a, 1))],
  ['Mia reads out a customer message that made her cry. The room is silent.', () => { const m = liveA('mia'); if (m) remember(m, 'A customer thanked us. It meant everything.', 3, 1); }], ['Jack and Zoe split a pizza after a bet neither will explain.', () => { }],
  ['A rival logo appears on a mug in the kitchen. Jack hides it in a bin.', () => { const j = liveA('jack'); if (j) mood(j, 'anger', 3); }], ['Ava’s calendar clashes with everyone’s. She apologises in four time zones.', () => { }],
  ['Someone says “circle back” in a meeting and is fined £1. The jar is now £14.', () => { }], ['A veteran quietly shows a junior how to run a customer call.', () => { const a = SIM.agents.find(x => x.def.hired && !x.gone); if (a && typeof addSkillXp === 'function') addSkillXp(a, 4); }],
  ['Someone eats alone at their desk for the third day running. Helen notices.', () => { const h = liveA('helen'); if (h) say(h, 'I’m going to check in on them.'); }]
];
const VIGN = [
  { t: 'A baker’s till dies on Saturday morning', x: 'The queue is out the door and the baker is on the phone, close to tears.', o: [['Send a courier with a spare till · £3k', 'NPS +3', () => { finOneOff('Courier', 3); kpiAdd('nps', 3); return 'She sends you a loaf.'; }], ['Walk her through it by phone', 'NPS −1', () => { kpiAdd('nps', -1); return 'It works, eventually.'; }]] },
  { t: 'A café wants a feature for free', x: 'It is small. It is also exactly what two other cafés asked for.', o: [['Build it', 'Product −1, NPS +3', () => { kpiAdd('product', -1); kpiAdd('nps', 3); return 'Three cafés cheer.'; }], ['Say no, kindly', 'A touch more churn for 4 days', () => { addMod('churn', .25, 4, '☕', 'Café feature refusal', 'bad'); return 'They understand. Mostly.'; }]] },
  { t: 'A bar owner suspects staff of voiding sales', x: 'Tips are quietly vanishing. He wants proof.', o: [['Add audit controls · £5k', 'NPS +2, culture +1', () => { finOneOff('Audit controls', 5); kpiAdd('nps', 2); kpiAdd('culture', 1); return 'Trust is rebuilt, on both sides of the bar.'; }], ['Mention it is not your problem', 'No cost, no goodwill', () => 'He finds another way.']] },
  { t: 'A florist cannot afford the fee', x: 'Valentine’s was brutal. She has been with you from the start.', o: [['Give her a discount', 'ARPU down a touch, NPS +2', () => { addMod('arpu', .99, 20, '💐', 'Florist discount', 'bad'); kpiAdd('nps', 2); return 'She cries a little and tells everyone.'; }], ['Hold the line', 'A little more churn', () => { addMod('churn', .2, 6, '💐', 'Florist leaves', 'bad'); return 'She leaves, politely.'; }]] },
  { t: 'A shop chain wants a custom integration', x: 'It is a big renewal. It is also a lot of work for one customer.', o: [['Build it · platform −3', 'Sales ×1.06 for 10 days', () => { kpiAdd('platform', -3); addMod('push', 1.06, 10, '🔌', 'Chain renewal', 'good'); return 'They renew with a flourish.'; }], ['Decline', 'No change', () => 'They look elsewhere.']] },
  { t: 'A pop-up goes viral and crashes the system', x: 'Four thousand people, one till.', o: [['Scale up, fast · £8k', 'NPS +3, brand +2', () => { finOneOff('Emergency scale-up', 8); kpiAdd('nps', 3); kpiAdd('brand', 2); return 'It holds. They are legends.'; }], ['Apologise and wait it out', 'Brand −2', () => { kpiAdd('brand', -2); return 'The internet is unkind for a day.'; }]] },
  { t: 'A shy shopkeeper asks for a human', x: 'She does not want a chatbot. She wants to hear a voice.', o: [['Omar calls her himself', 'NPS +4', () => { kpiAdd('nps', 4); const o = liveA('omar'); if (o) { eng(o, 3); say(o, 'It was the best call of my week.'); } return 'She tells her whole street.'; }], ['Send the help article', 'NPS −1', () => { kpiAdd('nps', -1); return 'She does not reply.'; }]] },
  { t: 'A rival offers your merchant 30% off', x: 'He loves you, but he loves a discount more.', o: [['Match the offer', 'ARPU slips, he stays', () => { addMod('arpu', .99, 15, '🏷', 'Matched rival offer', 'bad'); return 'He stays, grinning.'; }], ['Hold the price', 'A little churn', () => { addMod('churn', .2, 5, '🏷', 'Lost to a discount', 'bad'); return 'He leaves, sheepishly.'; }]] },
  { t: 'A gift-shop owner sends you cakes', x: 'A note says: “Thank you for never going down on Christmas Eve.”', o: [['Share it publicly', 'Brand +2', () => { kpiAdd('brand', 2); return 'It spreads across the town.'; }], ['Share with the team', 'Culture +2, everyone eats cake', () => { kpiAdd('culture', 2); everyone(a => eng(a, 2)); return 'The best Friday of the quarter.'; }]] },
  { t: 'A tailor’s lifelong shop is closing', x: 'He has used your till for ten years. His final bill arrives today.', o: [['Waive the final bill', 'NPS +1, everyone remembers it', () => { kpiAdd('nps', 1); everyone(a => remember(a, 'We waived a closing shop’s final bill. It felt right.', 3, 1)); return 'He frames the receipt.'; }], ['Send it as normal', 'No change', () => 'The bill is paid in full.']] }
];
DK.vign = { icon: '🏪', title: d => VIGN[d.i].t, body: d => VIGN[d.i].x, opts: d => VIGN[d.i].o.map(o => ({ label: o[0], hint: o[1], run: o[2] })), expire: d => { } };

// ---- Till Tribune and rituals
function tribune() { const d = SIM.day(), C = CHR(), r = rankNow(), lines = [];
  if (r === 1) lines.push(['“Local challenger sits at number one; Titan ‘unbothered’ (Titan seen checking phone).”', 1]); else if (r <= 3) lines.push([`“POStown climbs to #${r}. The chair at Titan creaks.”`, 1]); else lines.push([`“POStown, currently #${r}, ‘still learning’, according to a spokesperson who is also the CEO.”`, 0]);
  lines.push(['“Merchant of the Month: a bakery with three tills and one cat.”', 1]); lines.push(['“Flux raises another round and installs a ping-pong table.”', 0]); lines.push([`“Cash & Carry podcast: why ${SIM.share > 10 ? 'everyone is suddenly talking about' : 'nobody is talking about'} POStown.”`, SIM.share > 10 ? 1 : 0]);
  const [t, pos] = pk(lines); news('📰', `Till Tribune (Penny Ledger): ${t}`); headline('📰', `Till Tribune: ${t}`, false); if (pos) addMod('push', 1.04, 2, '📰', 'Good press', 'good'); else kpiAdd('brand', -1); }
function ritualsDaily() { const d = SIM.day(), C = CHR();
  if (d % 7 === 5 && C.last.bell !== d) { C.last.bell = d; const j = liveA('jack'); if (SIM.share >= (C.wk || 0)) { everyone(a => eng(a, 2)); if (j) say(j, 'Ring it!'); toast('🔔', 'Friday Bell', 'Jack rings it. Everyone cheers.'); } C.wk = SIM.share; }
  if (d % 7 === 1 && d > 1 && C.last.mon !== d) { C.last.mon = d; kpiAdd('nps', 1); const o = liveA('omar'); toast('🗣️', 'Merchant Monday', `${o ? o.name : 'Omar'} reads out a customer story to the whole company.`); } }

// ---- the daily driver
{ const _od = orgDaily; orgDaily = function () { _od(); try { const b = SIM.biz; if (!b || !b.build || !b.teamDone) return; const C = CHR(), d = SIM.day(), open = k => SIM.decisions.some(x => x.kind === k && x.status === 'open');
  arcDaily(); ritualsDaily();
  everyone(a => { if (CATCH[a.id] && Math.random() < .12 && !a.bubble) say(a, CATCH[a.id]); });
  if (d >= 7 && d - (C.last.duel || 0) >= 9 && !open('duel')) { const i = Math.floor(Math.random() * DUELS2.length); if (liveA(DUELS2[i].a) && liveA(DUELS2[i].b)) { C.last.duel = d; const dd = addDecision('duel', { i }); if (dd) dd.expires = SIM.min + 3 * 1440; } }
  if (d >= 5 && d - (C.last.vign || 0) >= 8 && !open('vign')) { C.last.vign = d; const i = Math.floor(Math.random() * VIGN.length), dd = addDecision('vign', { i }); if (dd) dd.expires = SIM.min + 3 * 1440; }
  if (d - (C.last.cooler || 0) >= 1 && Math.random() < .6) { C.last.cooler = d; let i = Math.floor(Math.random() * COOL.length), tries = 0; while (C.used[i] && d - C.used[i] < 20 && tries++ < 8) i = Math.floor(Math.random() * COOL.length); C.used[i] = d; const [t, fx] = COOL[i]; const txt = t.replace(/^raj/, NM('raj')).replace(/ mia /, ' ' + NM('mia') + ' '); emit('life', '☕', txt, [], null); try { fx(); } catch (e) { } }
  if (d >= 10) rivalVoice(); if (d >= 6 && d - (C.last.trib || 0) >= 6) { C.last.trib = d; tribune(); }
} catch (e) { console.warn('character', e); } }; }
