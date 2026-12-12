// ===== Ramp-up, a bigger event deck and a different starting edge every run =====
const S4 = () => { const b = SIM.biz; return b.ramp || (b.ramp = { edge: null, edgeDone: 0, ni: 0 }); };
const dayN = () => (SIM.day ? SIM.day() : 1);

// ---- 1. a gentle first week: nothing pops up for the first days, then it builds
{ const _t = toast; let last = 0; toast = function (ic, t, s, c) { try { const d = dayN(); if (SIM.biz && SIM.biz.build && d <= 6) { const now = performance.now(), gap = d <= 3 ? 16000 : 9000; if (c !== 'big' && now - last < gap) return; if (c === 'big' && now - last < 4000) return; last = now; } } catch (e) { } return _t(ic, t, s, c); }; }
{ const st = document.createElement('style'); st.textContent = 'body.early #ach{display:none!important}'; document.head.appendChild(st); setInterval(() => { try { document.body.classList.toggle('early', !!(SIM.biz && SIM.biz.build && dayN() <= 3)); } catch (e) { } }, 1000); }
// incidents: none before day 6, then rarer until about day 22
{ const _om = orgMinute; orgMinute = function () { const b = SIM.biz; if (b && b.build && b.teamDone) { const d = dayN(), R = S4(); if (d < 6) b.nextInc = Math.max(b.nextInc || 0, 5 * 1440 + 8 * 60); _om(); if (b.nextInc !== R.ni) { if (d < 32 && R.ni) { const k = 1 - Math.max(0, d - 5) / 27; b.nextInc += 1440 * 2.6 * k; } R.ni = b.nextInc; } return; } return _om(); }; }
// decisions from the team: none on days 1-2, one a day until day 6
{ const _ad = addDecision; addDecision = function (kind, data) { try { const b = SIM.biz; if (b && b.build && b.teamDone && !OWN_KINDS.includes(kind)) { const d = dayN(), R = S4(); if (R.dd !== d) { R.dd = d; R.dn = 0; } if (d <= 2) return null; if (d <= 6 && R.dn >= 1) return null; if (d < 15 && SIM.decisions.filter(x => x.status === 'open').length >= 3) return null; const r = _ad(kind, data); if (r) R.dn++; return r; } } catch (e) { } return _ad(kind, data); }; }
// the random event deck stays quiet at first
{ const _se = spawnEvent; spawnEvent = function (opp) { const d = dayN(); if (SIM.biz && SIM.biz.build && d < 5) return null; if (d < 16 && Math.random() < (1 - d / 16) * .55) return null; return _se(opp); }; }

// ---- 2. a different starting edge every run
const EDGES = [
  { id: 'angel', ic: '🪙', n: 'An early angel', t: 'A believer wrote you a cheque before you had a product.', e: '+£300k cash, 4% dilution', run: () => { SIM.fin.cash += 300; SIM.gov.own = +(SIM.gov.own * .96).toFixed(1); } },
  { id: 'brand', ic: '📣', n: 'A name people know', t: 'Your old café-tech blog still gets shared.', e: 'Brand +8', run: () => kpiAdd('brand', 8) },
  { id: 'product', ic: '🛠️', n: 'A product that works', t: 'Your prototype has been in real shops for a year.', e: 'Product +8', run: () => kpiAdd('product', 8) },
  { id: 'pipe', ic: '📞', n: 'A full address book', t: 'Fifteen shop owners promised to take your call.', e: 'Pipeline +8', run: () => kpiAdd('pipeline', 8) },
  { id: 'lean', ic: '🧮', n: 'Born frugal', t: 'You never bought anything you did not need.', e: 'Running costs −£10k a month', run: () => { SIM.fin.saving += 10; } },
  { id: 'crew', ic: '🤝', n: 'A loyal crew', t: 'These people followed you out of their last job.', e: 'Culture +6, engagement +8', run: () => { kpiAdd('culture', 6); SIM.agents.forEach(a => { if (live(a)) eng(a, 8); }); } },
  { id: 'debt', ic: '💳', n: 'A hungry start', t: 'You maxed out a credit card to get here. Everything is tighter, and every win feels bigger.', e: '−£120k cash, Culture +4, Strategy +4', run: () => { SIM.fin.cash -= 120; kpiAdd('culture', 4); kpiAdd('strategy', 4); } }
];

// ---- 3. staged intro cards and the edge card (added as chapters so they queue politely)
let s4adapted = false;
function adaptRamp() { const b = SIM.biz; if (!b || !b.teamDone || s4adapted) return; s4adapted = true; const R = S4(); if (!R.edge) R.edge = R.legacy ? null : pick(EDGES).id; const E = EDGES.find(x => x.id === R.edge);
  const add = x => { if (!BEATS.some(y => y.id === x.id)) BEATS.push(x); };
  if (E) add({ id: 'edge', d: 2, ok: () => true, ic: E.ic, k: 'Your starting edge', t: E.n, x: () => `${E.t} (${E.e}.)`, o: [{ l: 'Good to know', h: E.e, safe: 1, run: () => { if (!R.edgeDone) { R.edgeDone = 1; E.run(); } return E.e; } }] });
  add({ id: 'ramp1', d: 4, ok: () => true, ic: '🌅', k: 'The first days', t: 'Your first morning', x: () => 'Nothing is on fire yet. Look at the four numbers along the top: customers, revenue per customer, revenue a month and cash. Everything you do moves them. Walk around, click your people, and open the Team tab.', o: [{ l: 'Let us begin', h: 'Quiet days ahead', safe: 1, run: () => '' }] });
  add({ id: 'ramp2', d: 6, ok: () => true, ic: '🎛️', k: 'The first days', t: 'Your first levers', x: () => 'The Business tab has your levers: marketing spend, a few quick plays, and builds that raise what each customer pays. Try one now. Each shows what it should earn back. Trouble starts to arrive next week.', o: [{ l: 'Got it', h: '', safe: 1, run: () => '' }] });
  add({ id: 'ramp3', d: 9, ok: () => true, ic: '📬', k: 'The first days', t: 'Now it gets real', x: () => 'From here you will get crises, chances and requests from your team in the Inbox. Perks you buy appear on the map: click them, or click a building, to use them. Pace yourself: you cannot do everything.', o: [{ l: 'Ready', h: '', safe: 1, run: () => '' }] });
  BEATS.sort((p, q) => p.d - q.d); }
{ const _bt = beatTick; beatTick = function () { try { adaptRamp(); } catch (e) { console.warn('story4', e); } return _bt(); }; }
// old saves in progress: no edge card
{ const _ap = applySave; applySave = function (S) { _ap(S); try { if (SIM.biz && SIM.biz.teamDone && SIM.day() > 6 && !SIM.biz.ramp) SIM.biz.ramp = { edge: null, edgeDone: 1, ni: 0, legacy: 1 }; } catch (e) { } }; }

// ---- 4. a much bigger event deck (crises and chances), weighted by this run's story
const evNew = (id, ic, w, who, t, txt, opp, opts, win, lose, winT, loseT, extra) => EVENTS.push(Object.assign({ id, ic, w, who, t, txt, opp: !!opp, opts, win, lose, winT, loseT, fresh: 1 }, extra || {}));
const KA = kpiAdd;
evNew('supplier', '📦', 1.4, ['cash', 'pipeline'], 'The hardware supplier offers a bulk deal', 'A volume discount on terminals, if you commit to a year of orders.', true,
  [{ l: 'Commit · £60k', h: 'Running costs −£8k a month', c: 60, r: () => { SIM.fin.saving += 8; return 'Locked in a better price.'; } }, { l: 'Negotiate a shorter term', h: '60% a smaller saving, no cost', r: () => { if (Math.random() < .6) { SIM.fin.saving += 4; return 'A half-year deal. Smaller, safer.'; } return 'They would not budge.'; } }],
  () => { SIM.fin.saving += 4; }, () => { }, 'Finance closed a modest deal.', 'The supplier moved on.');
evNew('tradeshow', '🎪', 1.3, ['brand', 'pipeline'], 'You are invited to exhibit at a trade show', 'Thousands of shop owners in one hall for two days.', true,
  [{ l: 'Big stand · £50k', h: 'Brand +5, pipeline +4, sales ×1.1 for 5 days', c: 50, r: () => { KA('brand', 5); KA('pipeline', 4); addMod('push', 1.1, 5, '🎪', 'Trade show', 'good'); return 'The stand is mobbed.'; } }, { l: 'Small table · £15k', h: 'Brand +2, pipeline +1', c: 15, r: () => { KA('brand', 2); KA('pipeline', 1); return 'A steady trickle of leads.'; } }],
  () => { KA('brand', 2); }, () => { }, 'Your team worked the floor well.', 'Nobody found your corner.');
evNew('integration', '🔌', 1.2, ['product', 'platform'], 'An accounting platform wants to integrate', 'Their users would see POStown as a one-click add-on.', true,
  [{ l: 'Build it · £30k', h: 'Product +3, sales ×1.06 for 8 days', c: 30, r: () => { KA('product', 3); addMod('push', 1.06, 8, '🔌', 'Integration', 'good'); return 'Live in two weeks.'; } }, { l: 'Decline', h: 'No cost', r: () => 'You keep the roadmap clean.' }],
  () => { KA('product', 1.5); }, () => { }, 'Engineering shipped it quickly.', 'It stalled in review.');
evNew('thread', '💬', 1.5, ['nps', 'brand'], 'A customer complaint is trending', 'A café owner’s long thread about a bad week with your terminals is being shared.', false,
  [{ l: 'Reply publicly · £5k', h: 'NPS +2, brand +1', c: 5, r: () => { KA('nps', 2); KA('brand', 1); return 'Your reply is generous and specific. It gets shared too.'; } }, { l: 'Refund and call them · £15k', h: 'NPS +4', c: 15, r: () => { KA('nps', 4); return 'The owner posts an update. It is kind.'; } }],
  () => { KA('nps', 2); }, () => { KA('nps', -4); KA('brand', -2); }, 'Support turned it around.', 'It kept spreading for a week.', { fx: () => { KA('nps', -3); } });
evNew('powercut', '🔌', 1.2, ['platform', 'nps'], 'A local power cut takes tills offline', 'A whole district goes dark in the lunch rush. Your terminals fall back to nothing.', false,
  [{ l: 'Ship offline mode · £25k', h: 'Platform +3', c: 25, r: () => { KA('platform', 3); return 'Offline mode is live by evening.'; } }, { l: 'Apologise and wait', h: 'NPS −1', r: () => { KA('nps', -1); return 'People understood. Mostly.'; } }],
  () => { KA('platform', 1); }, () => { KA('nps', -3); }, 'Support handled it calmly.', 'Merchants lost an afternoon of sales.', { fx: () => { KA('nps', -2); } });
evNew('award', '🏆', 1.2, ['brand', 'strategy'], 'You are nominated for an industry award', 'Shortlisted for “Best POS for Small Business”. The entry needs a proper write-up.', true,
  [{ l: 'Enter properly · £10k', h: '50% win: brand +6; otherwise brand +1', c: 10, r: () => { if (Math.random() < .5) { KA('brand', 6); return 'You win. The trophy is oddly heavy.'; } KA('brand', 1); return 'Runner-up. Still a nice photo.'; } }, { l: 'Skip', h: 'No cost', r: () => 'Another year.' }],
  () => { KA('brand', 2); }, () => { }, 'The write-up landed.', 'It never got finished.');
evNew('cardtest', '🕵️', 1.4, ['platform', 'cash'], 'A card-testing attack hits your payments', 'Criminals are trying thousands of stolen card numbers through your cheapest merchants.', false,
  [{ l: 'Block and tighten · £35k', h: 'Platform +4, no losses', c: 35, r: () => { KA('platform', 4); return 'Rules updated within the hour.'; } }, { l: 'Absorb the losses', h: '−£80k', c: 80, r: () => 'Losses absorbed.' }],
  () => { }, () => { pay_(70, 'Fraud losses'); }, 'The fraud team blocked it quickly.', 'Chargebacks piled up.', { fx: () => { KA('platform', -3); } });
evNew('taxslip', '🧾', 1.0, ['cash', 'strategy'], 'A payroll tax error is discovered', 'A mis-filed return means a bill and a letter you did not want.', false,
  [{ l: 'Specialist advisers · £15k', h: 'Fixed cleanly', c: 15, r: () => 'Quietly corrected. No penalty.'}, { l: 'Pay the penalty · £30k', h: 'Closes it quickly', c: 30, r: () => 'Done. Painful, but over.' }],
  () => { }, () => { pay_(30, 'Tax penalty'); }, 'Finance found the fix first.', 'The penalty arrived anyway.');
evNew('champion', '🌟', 1.4, ['nps', 'brand'], 'A loyal merchant offers to speak for you', 'The owner of a three-shop chain says she will tell anyone who will listen.', true,
  [{ l: 'Film a case study · £8k', h: 'Brand +3, NPS +2, sales ×1.05 for 8 days', c: 8, r: () => { KA('brand', 3); KA('nps', 2); addMod('push', 1.05, 8, '🌟', 'Case study', 'good'); return 'The video does the rounds.'; } }, { l: 'Just say thanks', h: 'Brand +1', r: () => { KA('brand', 1); return 'She tells her neighbours anyway.'; } }],
  () => { KA('brand', 1); }, () => { }, 'Handled gracefully.', 'The moment passed.');
evNew('bankdeal', '🏦', 1.0, ['cash', 'strategy'], 'A bank offers faster settlement terms', 'They will fund merchant payouts sooner, if you move more flow through them.', true,
  [{ l: 'Take the terms', h: '+£120k cash now, £2k a month', r: () => { SIM.fin.cash += 120; SIM.fin.saving -= 2; return 'Cash lands next week.'; } }, { l: 'Decline', h: 'No change', r: () => 'You stay independent.' }],
  () => { SIM.fin.cash += 60; }, () => { }, 'A smaller version of the deal.', 'It lapsed.');
evNew('phish', '🎣', 1.3, ['platform', 'culture'], 'A phishing email fools part of the team', 'Three people clicked a link that was not from the CFO.', false,
  [{ l: 'Run a training day · £15k', h: 'Platform +2, culture +1', c: 15, r: () => { KA('platform', 2); KA('culture', 1); return 'Everyone is suspicious of every email. Good.'; } }, { l: 'Send a reminder', h: 'Free, a bit of risk', r: () => { if (Math.random() < .3) { KA('platform', -3); return 'It happened again, worse.'; } return 'Nothing further happened.'; } }],
  () => { }, () => { KA('platform', -3); pay_(25, 'Incident response'); }, 'Security contained it.', 'Some accounts were reset the hard way.', { fx: () => { KA('platform', -2); } });
evNew('school', '🎒', 1.1, ['pipeline', 'brand'], 'A school district wants tills for its canteens', 'Forty canteens, one decision-maker, a long procurement process.', true,
  [{ l: 'Bid properly · £20k', h: '60% win: +120 customers and brand +2', c: 20, r: () => { if (Math.random() < .6) { bonusCust(.016); KA('brand', 2); return 'You win the contract.'; } return 'You came a close second.'; } }, { l: 'Pass', h: 'No cost', r: () => 'Not for now.' }],
  () => { bonusCust(.006); }, () => { }, 'A smaller contract came through.', 'The tender closed.');
evNew('rivallayoff', '📉', 1.0, ['culture', 'strategy'], 'A rival announces layoffs', 'Strong people are suddenly looking around. Some of them have your name on a list.', true,
  [{ l: 'Open a recruiting push · £20k', h: 'Two free hire fees and culture +1', c: 20, r: () => { SIM.gov.freeFees = (SIM.gov.freeFees || 0) + 2; KA('culture', 1); return 'You hear back from some excellent people.'; } }, { l: 'Ignore it', h: 'No change', r: () => 'You focus on your own team.' }],
  () => { SIM.gov.freeFees = (SIM.gov.freeFees || 0) + 1; }, () => { }, 'Word of mouth did the work.', 'You missed the window.');
evNew('recall', '🔧', 1.1, ['platform', 'cash'], 'A batch of terminals has a fault', 'A supplier problem means one in twelve devices overheats. Merchants are nervous.', false,
  [{ l: 'Replace them all · £80k', h: 'NPS +2, no more worry', c: 80, r: () => { KA('nps', 2); return 'A fleet-wide swap. Painful, trusted.'; } }, { l: 'Replace on request · £25k', h: 'Cheaper, slower to calm', c: 25, r: () => { KA('nps', -1); return 'Only the loudest merchants get new units.'; } }],
  () => { KA('nps', -1); }, () => { KA('nps', -4); pay_(50, 'Warranty claims'); }, 'Contained it with a smart swap programme.', 'Warranty claims piled up.', { fx: () => { KA('platform', -2); } });
evNew('rules', '📜', 1.0, ['strategy', 'cash'], 'New payment rules come into force', 'Regulators have changed the paperwork required to process cards.', false,
  [{ l: 'Comply early · £40k', h: 'No fines, Platform +1', c: 40, r: () => { KA('platform', 1); return 'You are ready a month early.'; } }, { l: 'Wait and see', h: '40% a £90k fine', r: () => { if (Math.random() < .4) { pay_(90, 'Regulatory fine'); return 'A fine arrives. £90k.'; } return 'Nothing happened. This time.'; } }],
  () => { }, () => { pay_(60, 'Regulatory fine'); }, 'Compliance was ahead of the deadline.', 'A fine landed.');
evNew('heatwave', '☀️', 1.2, ['pipeline', 'cash'], 'A heatwave sends people to cafés and bars', 'Hospitality merchants are slammed. They want more tills, now.', true,
  [{ l: 'Rush-ship stock · £15k', h: 'Sales ×1.2 for 6 days', c: 15, r: () => { addMod('push', 1.2, 6, '☀️', 'Heatwave demand', 'good'); return 'Stock reaches the south coast by Friday.'; } }, { l: 'Business as usual', h: 'Sales ×1.05 for 4 days', r: () => { addMod('push', 1.05, 4, '☀️', 'Heatwave demand', 'good'); return 'You pick up what falls into your lap.'; } }],
  () => { addMod('push', 1.05, 4, '☀️', 'Heatwave demand', 'good'); }, () => { }, 'A decent bump anyway.', 'The wave passed.');
evNew('review', '📝', 1.2, ['culture', 'brand'], 'A former employee posts a harsh review', 'It is public, specific, and not entirely wrong.', false,
  [{ l: 'Respond honestly · £3k', h: 'Culture +1, brand +1', c: 3, r: () => { KA('culture', 1); KA('brand', 1); return 'People respect the tone more than the review.'; } }, { l: 'Say nothing', h: 'Culture −2', r: () => { KA('culture', -2); return 'The silence says something too.'; } }],
  () => { KA('culture', 1); }, () => { KA('culture', -3); }, 'The reply defused it.', 'It became the top search result.', { fx: () => { KA('culture', -2); } });
evNew('flashmob', '🛍️', 1.0, ['brand', 'pipeline'], 'A shopping festival adds your name to the poster', 'The high-street association wants you as a headline sponsor.', true,
  [{ l: 'Sponsor · £35k', h: 'Brand +4, sales ×1.15 for 6 days', c: 35, r: () => { KA('brand', 4); addMod('push', 1.15, 6, '🛍️', 'Festival', 'good'); return 'Your logo is everywhere for a week.'; } }, { l: 'Support in kind · £8k', h: 'Brand +1', c: 8, r: () => { KA('brand', 1); return 'A discreet banner and a free demo stand.'; } }],
  () => { KA('brand', 1); }, () => { }, 'A modest presence.', 'It passed without a mention.');
// a two-part story: the supplier saga
evNew('supplier2', '🚚', 0, ['cash', 'platform'], 'The supplier misses a delivery', 'The bulk order you committed to is late, and merchants are asking where their units are.', false,
  [{ l: 'Air-freight the rush · £30k', h: 'NPS +1', c: 30, r: () => { KA('nps', 1); return 'Units land in time. Expensive, appreciated.'; } }, { l: 'Claim the penalty clause', h: '+£20k, NPS −2', r: () => { SIM.fin.cash += 20; KA('nps', -2); return 'You collect. Merchants wait.'; } }],
  () => { }, () => { KA('nps', -3); }, 'Logistics improvised.', 'Deliveries slipped.');
Object.defineProperty(EVENTS[EVENTS.length - 1], 'w', { configurable: true, enumerable: true, get() { return SF().supplierSaga ? 3 : 0; } });
{ const e = EVENTS.find(x => x.id === 'supplier'); const r = e.opts[0].r; e.opts[0].r = function () { SF().supplierSaga = 1; return r(); }; }

// per-run story bias: some runs lean into certain kinds of trouble
const EV_BIAS = { disruptor: { thread: 2, flashmob: 1.8, award: 1.6, tradeshow: 1.5, undercut: 2 }, regulator: { rules: 3, cardtest: 2, phish: 2, taxslip: 2, powercut: 1.5 }, talent: { review: 2.5, rivallayoff: 3, phish: 1.3, champion: 1.5 }, bubble: { bankdeal: 3, supplier: 1.8, heatwave: 1.5, school: 1.4 } };
{ const _pe = pickEvent; pickEvent = function (opp) { const s = (typeof S3 === 'function' && S3()) ? S3().id : 'classic', B = EV_BIAS[s] || {}; EVENTS.forEach(e => { const d = Object.getOwnPropertyDescriptor(e, 'w'); if (d && 'value' in d) { if (e.__w === undefined) e.__w = e.w; e.w = e.__w * (B[e.id] || 1); } }); return _pe(opp); }; }
