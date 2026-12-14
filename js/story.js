// ===== THE LONG GAME: four-act story, recurring cast, branching beats, endings, epilogue =====
const STY = () => { const b = SIM.biz; return b.story || (b.story = { fired: {}, f: {}, act: 0, taunt: 0 }); };
const SF = () => STY().f;
const VALE = ['“Small tills, small dreams.”', '“We don’t compete. We set the weather.”', '“Cute. Let me know when it scales.”', '“Churn is just a word for people who leave.”', '“I’ll send flowers to the funeral.”'];
const VALE_GRACE = ['“Well played. Do not get comfortable.”', '“Enjoy the view. It is cold at the top.”'];
const ACTS = [
  { d: 1, ic: '🛠️', k: 'Act 1', t: 'Garage Rules', x: 'You used to fix tills for Titan POS. Then Titan locked your family’s café into a five-year contract with a three-day outage clause. The café folded. Titan’s CEO, Marcus Vale, called it “churn”. Now you have eight executives, a little money and one idea: be the till that never goes down.' },
  { d: 22, ic: '👀', k: 'Act 2', t: 'Spotted', x: 'You are no longer a rumour. Customers are signing, the board is watching, and Titan has noticed. Marcus Vale has a way of introducing himself.' },
  { d: 42, ic: '🕵️', k: 'Act 3', t: 'The Leak', x: 'Titan stops being polite. Roadmaps leak, people get offers, and someone with a very large cheque is looking at your name.' },
  { d: 66, ic: '👑', k: 'Act 4', t: 'Number One', x: 'The finish line is visible. Hold the top spot with a clear lead for thirty days, and everything you built becomes the company you wanted.' }
];
function actCards() { const S = STY(), d = SIM.day(); ACTS.forEach((a, i) => { if (d >= a.d && S.act <= i && !document.querySelector('.jcard')) { S.act = i + 1; storyCard({ ic: a.ic, kicker: a.k, title: a.t, text: a.x, cont: 'Begin' }); } }); }

const BEATS = [
  { id: 'chain', d: 8, ok: () => true, ic: '🏪', k: 'Chapter 1 · First big customer', t: 'Penny’s Chain wants you',
    x: () => 'Four hundred tills, one decision-maker, and a missed call from Marcus Vale on her desk. “He phoned them first,” says Jack. “They called us anyway.”',
    o: [{ l: 'Premium service · £40k', h: 'Gold onboarding. Slower now, stickier later.', run: () => { finOneOff('Premium onboarding', 40); addMod('arpu', 1.06, 14, '🏪', 'Penny’s Chain (gold)', 'good'); addMod('push', 1.05, 14, '🏪', 'Chain reference', 'good'); SF().chain = 'gold'; return 'Signed. A proud logo for the wall.'; } },
      { l: 'Discount to win it', h: 'Cheaper, faster, thinner margins.', safe: 1, run: () => { addMod('arpu', .95, 10, '🏪', 'Penny’s Chain (cheap)', 'bad'); addMod('push', 1.12, 10, '🏪', 'Chain reference', 'good'); SF().chain = 'cheap'; return 'Signed on a discount.'; } },
      { l: 'Pass on them', h: 'Culture +2. They go to Titan.', run: () => { kpiAdd('culture', 2); SF().chain = 'none'; return 'The team respects it. The chain goes elsewhere.'; } }],
    after: () => storyCard({ ic: '🌱', kicker: 'End of Chapter 1', title: 'You are no longer a rumour', text: 'The first big logo is on the wall. Somewhere across town, a phone is ringing in a very nice office.', cont: 'Onwards' }) },
  { id: 'board', d: 24, ok: () => true, ic: '🎩', k: 'Chapter 2 · The board', t: 'Dame Margaret’s ultimatum',
    x: () => `Dame Margaret Okoro, your board chair, taps the table. “Cash by day 60 or I take the keys. I want you to survive, so do not make me regret that.” Board confidence stands at ${Math.round(SIM.gov.conf)}%.`,
    o: [{ l: 'Cut costs', h: 'Saves £60k, culture −5, confidence +6', safe: 1, run: () => { SIM.fin.cash += 60; kpiAdd('culture', -5); SIM.gov.conf = clamp(SIM.gov.conf + 6, 0, 100); SF().cut = 1; SF().maggie = (SF().maggie || 0) + 1; return 'Lean, mean and slightly grumpy.'; } },
      { l: 'Bet the farm · £150k', h: 'Sales ×1.3 for 10 days, confidence −4', run: () => { finOneOff('Growth bet', 150); addMod('push', 1.3, 10, '🎲', 'Growth bet', 'good'); SIM.gov.conf = clamp(SIM.gov.conf - 4, 0, 100); SF().bet = 1; SF().maggie = (SF().maggie || 0) - 1; return 'Margaret says nothing, which is worse.'; } },
      { l: 'Raise a bridge', h: '+£800k, 7% dilution, confidence +3', run: () => { SIM.fin.cash += 800; SIM.gov.own = +(SIM.gov.own * .93).toFixed(1); SIM.gov.conf = clamp(SIM.gov.conf + 3, 0, 100); SF().bridge = 1; SF().maggie = (SF().maggie || 0) + 1; return 'The bridge holds.'; } }] },
  { id: 'offer', d: 30, ok: () => SIM.share > 6, ic: '🦈', k: 'Chapter 2 · The nemesis', t: 'Marcus Vale makes you an offer',
    x: () => `A courier delivers a thick cream envelope. “Come to Titan. Name your price, or watch me bury you.” Marcus Vale signs it with a flourish. ${VALE[0]}`,
    o: [{ l: 'Refuse, publicly', h: 'Brand +6. Vale takes it personally.', run: () => { kpiAdd('brand', 6); SF().defy = 1; SF().maggie = (SF().maggie || 0) + 1; try { PERS.titan.buy *= 1.3; PERS.titan.cut *= 1.2; } catch (e) { } headline('🦈', 'Vale: “Small tills, small dreams.” POStown: “See you at the top.”', true); return 'The press loves it. Titan is furious.'; } },
      { l: 'Counter-ask £2.5m and an exit', h: '35% they pay (confidence −8). 65% he humiliates you (brand −4).', run: () => { if (Math.random() < .35) { SIM.fin.cash += 2500; SIM.gov.conf = clamp(SIM.gov.conf - 8, 0, 100); SF().sellout = 1; return 'Vale pays. The board is horrified, and richer.'; } kpiAdd('brand', -4); return 'Vale laughs in your face.'; } },
      { l: 'Stall for time', h: 'No change. He returns later with a worse offer.', safe: 1, run: () => { SF().stall = 1; return 'You say you will “think about it”.'; } }] },
  { id: 'leak', d: 44, ok: () => true, ic: '🕵️', k: 'Chapter 3 · The leak', t: 'Your roadmap is on a Titan slide',
    x: () => 'Mia stares at the screen. Your unreleased roadmap, in Titan’s pitch deck, with your typo in it. “Someone inside sent it.”',
    o: [{ l: 'Investigate · £30k', h: '70% you find the culprit, otherwise culture −3', run: () => { finOneOff('Internal investigation', 30); if (Math.random() < .7) { SF().mole = Math.random() < .5 ? 'dan' : 'jack'; kpiAdd('culture', 1); return 'You find a name. It stings.'; } kpiAdd('culture', -3); return 'You find nothing. Trust takes a hit.'; } },
      { l: 'Accuse Raj publicly', h: 'Culture −8. 50% it really was him.', run: () => { kpiAdd('culture', -8); SF().accused = 1; const r = SIM.byId.raj; if (r) { eng(r, -20); mood(r, 'anger', 30); } if (Math.random() < .5) SF().mole = 'raj'; return 'Raj stops talking to you.'; } },
      { l: 'Launch early · £60k', h: 'Sales ×1.15 for 5 days, product +4', safe: 1, run: () => { finOneOff('Early launch', 60); addMod('push', 1.15, 5, '🚀', 'Early launch', 'good'); kpiAdd('product', 4); SF().rushed = 1; return 'If it is leaked, ship it.'; } }] },
  { id: 'dan', d: 52, ok: () => { const d = SIM.byId.dan; return live(d) && (SF().mole === 'dan' || (SIM.kpi.culture ?? 60) < 58 || Math.random() < .3); }, ic: '💼', k: 'Chapter 3 · Betrayal', t: 'Dan hands in his notice',
    x: () => 'Dan resigned at 6:02 this morning. He starts at Titan on Monday, and he knows where the money is buried. He will not look you in the eye.',
    o: [{ l: 'Counter-offer', h: 'Start the usual poaching conversation', run: () => { addDecision('poach', { a: 'dan', comp: 'Titan POS', pct: 15 }); SF().dan = 'offered'; return 'You make your case.'; } },
      { l: 'Let him go', h: 'Cash KPI −6', safe: 1, run: () => { const d = SIM.byId.dan; if (live(d)) fireAgent(d, { resign: true, why: 'joined Titan POS' }); kpiAdd('cash', -6); SF().dan = 'gone'; return 'The CFO seat is empty.'; } },
      { l: 'Threaten legal action · £50k', h: 'Confidence +2. 50% he backs down and stays.', run: () => { finOneOff('Legal letters', 50); SIM.gov.conf = clamp(SIM.gov.conf + 2, 0, 100); const d = SIM.byId.dan; if (Math.random() < .5) { SF().dan = 'stayed'; if (d) eng(d, -10); return 'Dan stays, humbled and resentful.'; } if (live(d)) fireAgent(d, { resign: true, why: 'joined Titan POS' }); SF().dan = 'gone'; return 'He goes anyway.'; } }] },
  { id: 'bid', d: 62, ok: () => true, ic: '🏛️', k: 'Chapter 3 · The bid', t: 'Titan launches a hostile bid',
    x: () => { const X = bidValue(); return `Titan offers £${(X / 1000).toFixed(1)}m for the whole company. Marcus Vale says it is “generous”. Dame Margaret is leaning your way, if you earn it. ${VALE[4]}`; },
    o: [{ l: 'Accept the offer', h: 'Ends the game: you are acquired.', run: () => { endRun('exit', bidValue()); return ''; } },
      { l: 'Fight the bid · £120k', h: '60% the board backs you (75% if Margaret trusts you). Otherwise confidence −10.', safe: 1, run: () => { finOneOff('Defence advisers', 120); const p = (SF().maggie || 0) >= 1 ? .75 : .6; if (Math.random() < p) { SIM.gov.conf = clamp(SIM.gov.conf + 8, 0, 100); SF().fought = 1; return 'The board backs you.'; } SIM.gov.conf = clamp(SIM.gov.conf - 10, 0, 100); addMod('push', .8, 6, '🏛️', 'Bid distraction', 'bad'); if (SIM.gov.conf < 28) { setTimeout(() => storyEnding('hostile'), 800); } return 'The board wobbles.'; } },
      { l: 'Poison pill', h: 'Own −15% (diluted), confidence +4', run: () => { SIM.gov.own = +(SIM.gov.own * .85).toFixed(1); SIM.gov.conf = clamp(SIM.gov.conf + 4, 0, 100); SF().pill = 1; return 'Titan walks away, for now.'; } }],
    after: () => storyCard({ ic: '🔥', kicker: 'End of Chapter 3', title: 'You are still standing', text: 'Whatever you chose, the bid has been answered. The last act begins.', cont: 'To the finish' }) },
  { id: 'final', d: 72, ok: () => true, ic: '🏁', k: 'Chapter 4 · The final push', t: 'The finish line is in sight. Everyone is watching.',
    x: () => { const r = rankNow(); return `You are #${r}. ${r === 1 ? 'Hold on.' : 'Catch up.'} Marcus Vale has gone quiet, which is the loudest thing he has ever done.`; },
    o: [{ l: 'All-in · £200k', h: 'Sales ×1.5 for 8 days, 20% chance of a scandal (brand −10)', run: () => { finOneOff('Final push', 200); addMod('push', 1.5, 8, '🔥', 'All-in', 'good'); if (Math.random() < .2) { kpiAdd('brand', -10); SF().scandal = 1; return 'It worked, but not everything was clean.'; } return 'Everything you have, aimed at one thing.'; } },
      { l: 'Steady hands', h: 'NPS +3, churn down for 10 days', safe: 1, run: () => { kpiAdd('nps', 3); addMod('churn', -.4, 10, '🛡️', 'Steady hands', 'good'); return 'Calm, clean, competent.'; } },
      { l: 'Quiet surprise deal', h: '+£300k, platform +3 (needs Dan on side)', run: () => { if (SF().dan === 'gone') return 'There is nobody left who knows the numbers. The deal slips.'; SIM.fin.cash += 300; kpiAdd('platform', 3); return 'A partner steps up.'; } }] }
];
const bidValue = () => clamp(Math.round(merchants() * .9) - (typeof debtNow === 'function' ? Math.round(debtNow()) : 0), 3000, 18000);

function beatTick() { const S = STY(), d = SIM.day(); if (document.querySelector('.jcard') || SIM.over || SIM.flags.ended) return;
  let B = null; for (const b of BEATS) { if (S.fired[b.id] || d < b.d) continue; let ok = false; try { ok = b.ok(); } catch (e) { } if (!ok && d <= b.d + 25) continue; S.fired[b.id] = d; if (!ok && b.id === 'dan') continue; B = b; break; } if (!B) return;
  storyCard({ ic: B.ic, kicker: B.k, title: B.t, text: B.x(), opts: B.o, after: B.after }); }
function valeTick() { const S = STY(), d = SIM.day(); if (d < 14 || d - S.taunt < 13 || document.querySelector('.jcard')) return; if (rankNow() === 1 && !S.passed) { S.passed = 1; headline('🦈', `Vale sends a handwritten card: ${VALE_GRACE[1]}`, true); S.taunt = d; return; } S.taunt = d; const line = VALE[Math.floor(Math.random() * 3)]; headline('🦈', `Marcus Vale on POStown: ${line}`, false); }
{ const _od = orgDaily; orgDaily = function () { _od(); try { const b = SIM.biz; if (!b || !b.build || !b.teamDone) return; actCards(); beatTick(); valeTick(); const S = STY(); if (SF().dan === 'gone' ? false : (SIM.day() === 60 && !S.fired.hero && !SF().dan && live(SIM.byId.dan))) { S.fired.hero = 1; kpiAdd('cash', 4); toast('💼', 'Dan steps up', 'He turned down a call from Titan. +4 cash KPI.'); } } catch (e) { console.warn('story', e); } }; }

// ---- endings and epilogue
function leftBehind() { const f = SF(), L = [];
  L.push(f.chain === 'gold' ? 'Penny’s Chain became your showcase customer.' : f.chain === 'cheap' ? 'Penny’s Chain signed on a discount and never quite forgave the price.' : 'You turned down Penny’s Chain. They went to Titan.');
  if (f.cut) L.push('You cut costs when Margaret asked, and the team remembers.'); if (f.bet) L.push('You bet the farm at the board, and nobody forgot it.'); if (f.bridge) L.push('You raised a bridge and kept the company alive.');
  L.push(f.defy ? 'You defied Marcus Vale in public.' : f.sellout ? 'You took Marcus Vale’s money, in a manner of speaking.' : 'You let Vale wait.');
  if (f.accused) L.push('You accused Raj of the leak. He has not forgotten.'); if (f.mole) L.push(`The leak was traced to ${f.mole}.`);
  if (f.dan === 'gone') L.push('Dan took his talents to Titan.'); else if (f.dan === 'stayed') L.push('Dan stayed, humbled.'); else if (f.dan === 'offered') L.push('You talked Dan into staying.');
  if (f.fought) L.push('You fought Titan’s hostile bid and the board stood with you.'); if (f.pill) L.push('You swallowed a poison pill to keep Titan out.'); if (f.scandal) L.push('A scandal clouded the finish.');
  L.push(`You kept ${SIM.gov.own}% of the company.`); return L.map(x => `<li>${x}</li>`).join(''); }
function endingOf(kind, val) { const c = SIM.gov.conf; if (kind === 'exit') return { n: 'Acquired', ic: '🦄', t: SF().sellout ? 'You sold to Titan at a very good price. Marcus Vale mispronounces your name at the party.' : 'Titan owns the café now, and you own a house.' };
  if (kind === 'hostile') return { n: 'Hostile takeover', ic: '🏚️', t: 'The board sided with Titan. Marcus Vale sits in your chair, and the café is a Titan POS franchise.' };
  if (SF().scandal && (SIM.kpi.brand ?? 60) < 40) return { n: 'Scandal and victory', ic: '🎭', t: 'You reached number one, but the headlines ask how.' };
  return c >= 55 ? { n: 'IPO and legend', ic: '🔔', t: 'You rang the bell. Marcus Vale’s name is on a plaque in your lobby, under “competitors we outlasted”.' } : { n: 'Legend, narrowly', ic: '🏆', t: 'The board never fully trusted you, but the numbers did. The till never went down.' }; }
function addEpilogue(kind, val) { try { const e = endingOf(kind, val), box = document.body.lastElementChild && document.body.lastElementChild.firstElementChild; if (!box) return; const h = box.querySelector('h2'); if (h) h.textContent = e.n; const em = box.querySelector('div'); if (em) em.textContent = e.ic; const p = box.querySelector('p'); if (p) { if (kind === 'keys' || kind === 'hostile') p.style.display = 'none'; p.insertAdjacentHTML('afterend', `<p style="margin:0 0 8px;color:#fff">${e.t}</p><div class="sm" style="margin:6px 0 8px"><b>What you left behind</b><ul style="margin:4px 0 0 16px;padding:0">${leftBehind()}</ul></div>`); } } catch (x) { console.warn(x); } }
{ const _er = endRun; endRun = function (k, v) { const had = SIM.flags.ended; _er(k, v); if (!had) addEpilogue(k, v); }; }
function storyEnding(kind) { if (SIM.over || SIM.flags.ended) return; const e = endingOf(kind); SIM.flags.ended = 1; gameOver && gameOver(e.t); setTimeout(() => addEpilogue(kind), 100); }
setInterval(() => { try { const b = SIM.biz; if (b && b.build && b.teamDone && !SIM.over && !document.querySelector('[data-tm-go]')) actCards(); } catch (e) { } }, 1500);
