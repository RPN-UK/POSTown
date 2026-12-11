// ---------- Org II: pay & retention, the board, the CEO decision inbox, save/load ----------
const live = a => a && !a.gone && !a.leaving;
const nm = id => { const a = SIM.byId[id]; return a ? `${a.name} (${a.role})` : 'Someone'; };

// ----- pay, promotion, retention -----
const HEAD = { sales_exec: 'Head of Sales', acct_mgr: 'Head of Accounts', mkt_mgr: 'Head of Marketing', eng_lead: 'Head of Engineering', pm: 'Head of Product', fin_analyst: 'Head of Finance Ops', recruiter: 'Head of Talent', ops_mgr: 'Head of Operations' };
const mktOf = a => a.mktSal || (a.mktSal = salaryOf(a) * rnd(.97, 1.1));
function setRole(a) { const b = a.def.hired ? HIRE_ROLES[a.def.roleKey].role : a.def.role, L = a.level || 0; a.role = L === 0 ? b : L === 1 ? 'Senior ' + b : (HEAD[a.def.roleKey] || 'Head of ' + b); }
function flightRisk(a) {
  const paid = salaryOf(a) / mktOf(a), pay = clamp((1 - paid) * 3, 0, 1), unhappy = clamp((55 - a.engage) / 40, 0, 1), str = clamp((a.mood.stress - 30) / 50, 0, 1), star = clamp((perfOf(a).score - 60) / 40, 0, 1);
  return clamp(pay * .45 + unhappy * .3 + str * .1 + star * .15, 0, 1);
}
function giveRaise(a, pct, force) {
  if (!live(a)) return { ok: false, msg: 'They have already left' };
  if (!force && SIM.min - (a.raiseMin ?? -1e9) < 14 * 1440) return { ok: false, msg: `${a.name} had a raise recently — wait about ${Math.ceil(14 - (SIM.min - a.raiseMin) / 1440)} more days` };
  const add = Math.round(salaryOf(a) * pct / 100); a.sal = salaryOf(a) + add; a.raiseMin = SIM.min; a.mktSal = Math.max(mktOf(a), a.sal * .98);
  eng(a, 4 + pct * .4); mood(a, 'stress', -4); remember(a, `The CEO gave me a ${pct}% raise.`, 4, 1);
  emit('kind', '💷', `${a.name} (${a.role}) received a ${pct}% raise (+${fmtK(add)}/yr)`, [a.id], a.pos); return { ok: true };
}
function giveBonus(a, amt) {
  if (!live(a)) return { ok: false, msg: 'They have already left' }; finOneOff(`Bonus — ${a.name}`, amt); eng(a, 5); mood(a, 'stress', -5); remember(a, `The CEO gave me a ${fmtK(amt)} bonus.`, 3, 1);
  emit('kind', '🎁', `${a.name} (${a.role}) was given a ${fmtK(amt)} bonus`, [a.id], a.pos); return { ok: true };
}
function promote(a) {
  if (!live(a)) return { ok: false, msg: 'They have already left' };
  if (!a.def.hired) return { ok: false, msg: `${a.name} is already C-suite — try a raise or bonus` }; if ((a.level || 0) >= 2) return { ok: false, msg: `${a.name} is already at the top of the ladder` };
  const old = a.role; a.level = (a.level || 0) + 1; setRole(a); a.sal = Math.round(salaryOf(a) * 1.15); a.mktSal = Math.max(mktOf(a), a.sal); a.skill = Math.min(1.5, skillOf(a) + .1); a.raiseMin = SIM.min;
  eng(a, 10); mood(a, 'stress', -6); a.pts += 8; remember(a, `I was promoted from ${old} to ${a.role}.`, 5, 1);
  SIM.agents.forEach(o => { if (o !== a && o.kpiKey === a.kpiKey && o.def.hired && perfOf(o).score < perfOf(a).score) { mood(o, 'stress', 3); adjust(o, a, -2); } });
  emit('kind', '⬆️', `${a.name} was promoted from ${old} to ${a.role}`, [a.id], a.pos, { big: true }); return { ok: true };
}

// ----- decisions the CEO has to make -----
const DK = {
  poach: { icon: '🦈', from: d => d.a, title: d => `${nm(d.a)} has an offer from ${d.comp}`,
    body: d => { const a = SIM.byId[d.a]; return `${d.comp} is offering ${d.pct}% more. ${a ? `Paid ${Math.round(salaryOf(a) / mktOf(a) * 100)}% of market, engagement ${Math.round(a.engage)}, rank score ${Math.round(perfOf(a).score)}.` : ''}`; },
    opts: d => { const a = SIM.byId[d.a], o = [{ label: `Counter-offer +${d.pct}%`, hint: a ? `+${fmtK(Math.round(salaryOf(a) * d.pct / 100))}/yr` : '', run: () => live(a) ? (giveRaise(a, d.pct, true), 'They stay, relieved.') : 'Too late.' }];
      if (a && a.def.hired && (a.level || 0) < 2) o.push({ label: 'Promote and raise', hint: '+15% pay and a bigger title', run: () => live(a) ? (promote(a), 'They stay with a new title.') : 'Too late.' });
      o.push({ label: 'Let them go', hint: 'no severance, but you lose their output', run: () => { if (live(a)) fireAgent(a, { resign: true, why: `joined ${d.comp}` }); return 'They leave for ' + d.comp + '.'; } }); return o; },
    expire: d => { const a = SIM.byId[d.a]; if (live(a)) fireAgent(a, { resign: true, why: `joined ${d.comp} after no counter-offer` }); } },
  raise: { icon: '💷', from: d => d.a, title: d => `${nm(d.a)} asks for a ${d.pct}% raise`,
    body: d => { const a = SIM.byId[d.a]; return a ? `Paid ${Math.round(salaryOf(a) / mktOf(a) * 100)}% of market rate with a performance score of ${Math.round(perfOf(a).score)}.` : ''; },
    opts: d => [{ label: `Approve +${d.pct}%`, hint: 'engagement up', run: () => { const r = giveRaise(SIM.byId[d.a], d.pct, true); return r.ok ? 'Approved.' : r.msg; } }, { label: 'Decline', hint: 'raises flight risk', run: () => { const a = SIM.byId[d.a]; if (live(a)) { eng(a, -5); mood(a, 'stress', 6); remember(a, 'My raise request was turned down.', 4, -1); } return 'Declined.'; } }],
    expire: d => { const a = SIM.byId[d.a]; if (live(a)) { eng(a, -3); remember(a, 'My raise request was ignored.', 3, -1); } } },
  price: { icon: '🏷️', from: d => live(SIM.byId.jack) ? 'jack' : live(SIM.byId.dan) ? 'dan' : SIM.agents[0].id, title: d => `${SIM.comps.find(c => c.id === d.c).name} ${d.t}: how do we respond?`,
    body: d => 'Matching protects volume but costs margin. Holding keeps margin but may cost deals.',
    opts: d => [{ label: 'Match their pricing', hint: '£90k discount cost · pipeline up', run: () => { finOneOff('Price-match discounts', 90); kpiAdd('pipeline', 6); kpiAdd('cash', -2); SIM.comps.find(c => c.id === d.c).mom -= 2; return 'Matched. Sales is relieved; Finance is not.'; } },
      { label: 'Hold the line', hint: 'protects margin, risks deals', run: () => { kpiAdd('pipeline', -4); SIM.share -= .08; kpiAdd('cash', 1.5); return 'Held. Some deals walked.'; } },
      { label: 'Out-market them', hint: '£40k campaign · brand up', run: () => { finOneOff('Counter-campaign', 40); kpiAdd('brand', 6); return 'Campaign launched.'; } }],
    expire: d => { kpiAdd('pipeline', -3); } },
  dispute: { icon: '⚖️', from: d => live(SIM.byId.helen) ? 'helen' : d.a, title: d => `${nm(d.a)} and ${nm(d.b)} are in open conflict`,
    body: d => 'They have stopped cooperating. Mediate, pick a side, or leave them to it.',
    opts: d => { const a = SIM.byId[d.a], b = SIM.byId[d.b]; return [{ label: 'Mediate in person', hint: 'both calm down', run: () => { if (live(a) && live(b)) { adjust(a, b, 14, 8); adjust(b, a, 14, 8); mood(a, 'stress', -8); mood(b, 'stress', -8); mood(a, 'anger', -10); mood(b, 'anger', -10); } return 'Both feel heard.'; } },
      { label: `Back ${a ? a.name : 'first'}`, hint: 'other loses face', run: () => { if (live(a) && live(b)) { eng(a, 4); eng(b, -5); adjust(b, a, -8); mood(b, 'anger', 8); } return 'You sided with ' + (a ? a.name : '') + '.'; } },
      { label: `Back ${b ? b.name : 'second'}`, hint: 'other loses face', run: () => { if (live(a) && live(b)) { eng(b, 4); eng(a, -5); adjust(a, b, -8); mood(a, 'anger', 8); } return 'You sided with ' + (b ? b.name : '') + '.'; } }]; },
    expire: d => { const a = SIM.byId[d.a], b = SIM.byId[d.b]; if (live(a) && live(b)) { adjust(a, b, -6); adjust(b, a, -6); kpiAdd('culture', -1); } } },
  budget: { icon: '📣', from: d => d.a, title: d => `${nm(d.a)} requests ${fmtK(d.amt)} of extra budget`,
    body: d => `To push ${KPI_DEF[d.kpi].label.toLowerCase()}. They say it will pay back within the quarter.`,
    opts: d => [{ label: `Approve ${fmtK(d.amt)}`, hint: `${KPI_DEF[d.kpi].icon} +5 pts`, run: () => { finOneOff('Approved budget request', d.amt); kpiAdd(d.kpi, 5); const a = SIM.byId[d.a]; if (live(a)) eng(a, 4); return 'Approved.'; } },
      { label: `Approve half (${fmtK(Math.round(d.amt / 2))})`, hint: `${KPI_DEF[d.kpi].icon} +2 pts`, run: () => { finOneOff('Half budget request', Math.round(d.amt / 2)); kpiAdd(d.kpi, 2); return 'A compromise.'; } },
      { label: 'Decline', hint: 'saves cash', run: () => { const a = SIM.byId[d.a]; if (live(a)) { eng(a, -3); mood(a, 'stress', 3); } return 'Declined.'; } }],
    expire: d => { const a = SIM.byId[d.a]; if (live(a)) eng(a, -2); } },
  funding: { icon: '💸', from: d => live(SIM.byId.dan) ? 'dan' : SIM.agents[0].id, title: d => 'Cash is running low',
    body: d => `Cash is ${fmtK(SIM.fin.cash)}. Options: raise money from investors (dilutes your stake), or cut costs hard.`,
    opts: d => [{ label: 'Raise £3m from investors', hint: 'dilutes your stake by 12%', run: () => { const G = SIM.gov; SIM.fin.cash += 3000; G.own = +(G.own * .88).toFixed(1); G.raised++; G.conf = clamp(G.conf - 3, 0, 100); emit('work', '🏦', `Funding round closed: £3.0m raised. Your stake is now ${G.own}%`, [], null, { big: true }); return 'Funding closed.'; } },
      { label: 'Cut marketing 40% for a month', hint: 'saves cash, hurts leads', run: () => { SIM.fin.mkt = .6; return 'Marketing slashed.'; } }, { label: 'Ride it out', hint: 'risky', run: () => { SIM.gov.conf = clamp(SIM.gov.conf - 3, 0, 100); return 'Gambling on a recovery.'; } }],
    expire: d => { SIM.gov.conf = clamp(SIM.gov.conf - 4, 0, 100); } },
  costcut: { icon: '🏛️', from: d => live(SIM.byId.ava) ? 'ava' : SIM.agents[0].id, title: d => 'The board demands cost savings',
    body: d => 'Board confidence is low. They want visible action on costs this month.',
    opts: d => [{ label: 'Let the weakest performer go', hint: 'saves payroll, hurts morale', run: () => { const w = ranking().filter(r => live(r.a)).slice(-1)[0]; if (w) { fireAgent(w.a); SIM.gov.conf = clamp(SIM.gov.conf + 6, 0, 100); return `${w.a.name} was let go.`; } return 'Nobody to cut.'; } },
      { label: 'Cut marketing 25% for a quarter', hint: 'slows lead flow', run: () => { SIM.fin.mkt = .75; SIM.gov.conf = clamp(SIM.gov.conf + 4, 0, 100); return 'Marketing trimmed.'; } },
      { label: 'Push back on the board', hint: 'confidence falls', run: () => { SIM.gov.conf = clamp(SIM.gov.conf - 6, 0, 100); return 'The board is unimpressed.'; } }],
    expire: d => { SIM.gov.conf = clamp(SIM.gov.conf - 5, 0, 100); } },
  growth: { icon: '🌱', from: d => live(SIM.byId.dan) ? 'dan' : SIM.agents[0].id, title: d => 'The board backs a growth push',
    body: d => 'Strong results have bought you some freedom. How do you use it?',
    opts: d => [{ label: 'Hiring push', hint: 'next 2 hires have no agency fee', run: () => { SIM.gov.freeFees = 2; return 'Two fee-free hires banked.'; } },
      { label: '£3k bonus for everyone', hint: 'engagement up', run: () => { SIM.agents.forEach(a => { if (live(a)) { finOneOff(`Team bonus — ${a.name}`, 3); eng(a, 5); } }); return 'The team is delighted.'; } }, { label: 'Bank the goodwill', hint: 'board confidence up', run: () => { SIM.gov.conf = clamp(SIM.gov.conf + 4, 0, 100); return 'Banked.'; } }],
    expire: d => { } }
};
function addDecision(kind, data) {
  if (SIM.decisions.filter(d => d.status === 'open').length >= 6) return null; const k = DK[kind];
  const d = { id: SIM.nextId++, kind, data, min: SIM.min, expires: SIM.min + 3 * 1440, status: 'open' }; SIM.decisions.unshift(d);
  emit('god', '📥', `Decision needed: ${k.title(data)}`, k.from ? [k.from(data)] : [], null, { big: true }); return d;
}
function decide(id, i) {
  const d = SIM.decisions.find(x => x.id == id); if (!d || d.status !== 'open') return; const o = DK[d.kind].opts(d.data)[i]; if (!o) return;
  d.result = o.run() || ''; d.status = 'done'; d.choice = o.label; d.resolved = SIM.min; emit('god', '✅', `You decided: ${DK[d.kind].title(d.data)} → ${o.label}`, DK[d.kind].from ? [DK[d.kind].from(d.data)] : [], null);
}
function expireDecisions() {
  SIM.decisions.forEach(d => { if (d.status === 'open' && SIM.min >= d.expires) { d.status = 'expired'; d.choice = 'No decision made'; try { DK[d.kind].expire(d.data); } catch (e) { } emit('conflict', '⌛', `You didn’t decide in time: ${DK[d.kind].title(d.data)}`, [], null); } });
  if (SIM.decisions.length > 40) SIM.decisions.length = 40;
}
const openDecisions = () => SIM.decisions.filter(d => d.status === 'open');
const _rcm = runCompMove;
runCompMove = function (m) { const r = _rcm(m); if (r && Math.random() < .25 && !openDecisions().some(d => d.kind === 'price')) addDecision('price', { c: m.c, t: m.t }); return r; };

// ----- the board -----
function boardReview(S) {
  const G = SIM.gov, F = SIM.fin; const varE = (S.ebitda - S.febitda) / Math.max(100, Math.abs(S.febitda)), sh = SIM.share - (G.lastShare ?? SIM.share); G.lastShare = SIM.share;
  const d = clamp(varE * 25, -14, 10) + clamp(sh * 10, -6, 8) + (F.cash < 1500 ? -8 : F.cash > 6000 ? 3 : 0) + ((SIM.kpi.culture ?? 60) > 70 ? 2 : -1);
  G.conf = clamp(G.conf + d, 0, 100); G.history.unshift({ month: F.month, conf: Math.round(G.conf), d: +d.toFixed(1) }); if (G.history.length > 12) G.history.pop();
  const dan = SIM.byId.dan, ava = SIM.byId.ava, pres = live(dan) && !dan.offsite ? dan : live(ava) && !ava.offsite ? ava : null;
  emit('work', '🏛️', `Board meeting: confidence ${Math.round(G.conf)}% (${d >= 0 ? '+' : ''}${d.toFixed(0)}) after month ${F.month}`, pres ? [pres.id] : [], null, { big: true });
  if (pres) { say(pres, d >= 0 ? 'The board was pleased with the quarter.' : 'The board is not happy with these numbers.', 12); mood(pres, 'stress', d >= 0 ? -5 : 10); }
  SIM.agents.forEach(a => { if (live(a)) eng(a, d >= 0 ? 1 : -1.5); });
  if (G.conf < 40) { G.freeze = SIM.min + 30 * 1440; emit('conflict', '🧊', 'The board has frozen hiring for 30 days', [], null, { big: true }); addDecision('costcut', {}); }
  else if (G.conf > 78) addDecision('growth', {});
}

// ----- daily and minute hooks -----
function orgDaily() {
  SIM.agents.forEach(a => { a.mktSal = mktOf(a) * 1.0008; });
  const hasOpenFor = id => openDecisions().some(d => d.data && (d.data.a === id || d.data.b === id));
  SIM.agents.slice().forEach(a => {
    if (!live(a)) return; const r = flightRisk(a); a.risk = r;
    if (r > .7 && a.engage < 35 && Math.random() < .2) { fireAgent(a, { resign: true, why: 'burnt out and underpaid' }); return; }
    if (r > .38 && !hasOpenFor(a.id) && Math.random() < r * .5) addDecision('poach', { a: a.id, comp: pick(SIM.comps).name, pct: Math.round(10 + r * 20) });
    else if (salaryOf(a) / mktOf(a) < .92 && perfOf(a).score > 55 && !hasOpenFor(a.id) && Math.random() < .25) addDecision('raise', { a: a.id, pct: 8 + Math.round(Math.random() * 6) });
  });
  const ppl = SIM.agents.filter(live);
  const foes = []; ppl.forEach(a => ppl.forEach(b => { if (a.id < b.id && rel(a, b).aff < -22 && rel(b, a).aff < -22) foes.push([a, b]); }));
  if (foes.length && !openDecisions().some(d => d.kind === 'dispute') && Math.random() < .5) { const [a, b] = pick(foes); addDecision('dispute', { a: a.id, b: b.id }); }
  if (!openDecisions().some(d => d.kind === 'budget') && Math.random() < .3) { const a = pick(ppl.filter(x => ['brand', 'pipeline', 'nps', 'product', 'platform'].includes(x.kpiKey))); if (a) addDecision('budget', { a: a.id, amt: pick([40, 60, 80, 100]), kpi: a.kpiKey }); }
  if (SIM.fin.cash < 600 && (SIM.min - (SIM.flags.lastFund || -1e9)) > 1440 * 10 && !openDecisions().some(d => d.kind === 'funding')) { if (addDecision('funding', {})) SIM.flags.lastFund = SIM.min; }
}
function orgMinute() {
  if (!SIM.gov) return; expireDecisions(); const tod = SIM.tod();
  if (tod >= HM(11) && tod < HM(12) && !SIM.flags['od' + SIM.day()]) { SIM.flags['od' + SIM.day()] = true; orgDaily(); }
}

// ----- save / load -----
const SAVE_KEY = 'pt_save_v2', DEFKEYS = ['id', 'name', 'role', 'full', 'desk', 'kpi', 'beh', 'focus', 'look', 'traits', 'color', 'bio', 'hired', 'roleKey'];
window.noSave = false;
function serAgent(a) {
  const d = {}; DEFKEYS.forEach(k => d[k] = a.def[k]);
  return { id: a.id, def: a.def.hired ? d : null, role: a.role, level: a.level || 0, sal: a.sal || null, mktSal: a.mktSal || null, skill: a.skill || null, hireMin: a.hireMin ?? null, beh: a.beh, engage: a.engage, mood: a.mood, inflate: a.inflate, pts: a.pts, stats: a.stats, proj: a.proj, projLog: a.projLog.slice(0, 4), incidents: a.flags.incidents || 0, caught: a.flags.caught || 0, raiseMin: a.raiseMin || null, memories: a.memories.slice(0, 15), seatId: a.seatId || null };
}
function autosave() { if (window.noSave) return false; try { const F = Object.assign({}, SIM.fin); delete F.rate;
  const S = { v: 1, at: Date.now(), min: SIM.min, share: SIM.share, kpi: SIM.kpi, comps: SIM.comps.map(c => ({ id: c.id, share: c.share, mom: c.mom })), fin: F, gov: SIM.gov, decisions: SIM.decisions, alumni: SIM.alumni, nextId: SIM.nextId, risk: SIM.risk, shareLog: SIM.shareLog, agents: SIM.agents.map(serAgent), rels: SIM.rels, rivals: RIVALS, events: SIM.events.slice(0, 60) };
  localStorage.setItem(SAVE_KEY, JSON.stringify(S)); return true; } catch (e) { console.warn('save failed', e); return false; } }
function restoreHire(s) {
  const def = s.def; registerChar(UI.sc, def); const a = mkAgent(def); a.hireMin = s.hireMin; SIM.byId[a.id] = a; SIM.agents.push(a); registerRole(a.id, HIRE_ROLES[def.roleKey]); assignCar(a); return a;
}
function applySave(S) {
  const ids = new Set(S.agents.map(s => s.id));
  SIM.agents.slice().forEach(a => { if (!ids.has(a.id)) { a.gone = true; a.offsite = true; a.offUntil = 1e12; SIM.agents = SIM.agents.filter(x => x !== a); } });
  S.agents.forEach(s => { let a = SIM.byId[s.id]; if (!a || a.gone) { if (!s.def) return; a = restoreHire(s); }
    Object.assign(a, { role: s.role, level: s.level, sal: s.sal, mktSal: s.mktSal, skill: s.skill, beh: s.beh, engage: s.engage, mood: s.mood, inflate: s.inflate, pts: s.pts, stats: s.stats, proj: s.proj, projLog: s.projLog, raiseMin: s.raiseMin, memories: s.memories, seatId: s.seatId }); a.flags.incidents = s.incidents; a.flags.caught = s.caught; if (s.hireMin != null) a.hireMin = s.hireMin; });
  const d0 = Math.floor(S.min / 1440); SIM.min = (S.min % 1440 < HM(6) ? d0 : d0 + 1) * 1440 + HM(7, 15);
  SIM.share = S.share; Object.assign(SIM.kpi, S.kpi); S.comps.forEach(c => { const x = SIM.comps.find(y => y.id === c.id); if (x) { x.share = c.share; x.mom = c.mom; } }); SIM.rival = Math.max(...SIM.comps.map(c => c.share));
  SIM.fin = Object.assign(SIM.fin, S.fin); SIM.fin.lastDay = Math.floor(SIM.min / 1440) + 1; SIM.gov = Object.assign(SIM.gov, S.gov); SIM.decisions = S.decisions || []; SIM.alumni = S.alumni || []; SIM.nextId = Math.max(SIM.nextId, S.nextId); SIM.risk = S.risk ?? SIM.risk; SIM.shareLog = S.shareLog || [];
  Object.keys(RIVALS).forEach(k => delete RIVALS[k]); Object.assign(RIVALS, S.rivals || {}); Object.keys(RIVALS).forEach(k => { if (!SIM.byId[k] || SIM.byId[k].gone || !SIM.byId[RIVALS[k]] || SIM.byId[RIVALS[k]].gone) delete RIVALS[k]; });
  SIM.agents.forEach(a => SIM.agents.forEach(b => { if (a !== b) rel(a, b); })); Object.assign(SIM.rels, S.rels || {}); SIM.events = S.events || []; SIM.snaps = []; SIM.strategies = []; SIM.godTasks = []; SIM.meeting = null; SIM.hr = [];
  SIM.agents.forEach((a, i) => { setRole(a); a.offsite = true; a.hidden = false; a.offUntil = SIM.min + 3 + i * 5 + rnd(0, 6); a.task = null; a.queue = []; a.path = []; a.chat = null; a.plan = []; a.planDay = 0; a.done = {}; a.flags.arrived = false; a.flags.firstCoffee = false; const p = tw(a.carSide.tx, a.carSide.ty); a.pos.x = p.x; a.pos.y = p.y; });
  emit('life', '💾', `Welcome back, CEO — resuming company on Day ${SIM.day()} with ${SIM.agents.length} people`, [], null, { big: true });
}
const _uiInit = UI.init;
UI.init = function (scene) { _uiInit.call(this, scene); try { const raw = localStorage.getItem(SAVE_KEY); if (raw) applySave(JSON.parse(raw)); } catch (e) { console.warn('load failed', e); } };

// ----- live diary: running first-person log through the day -----
const cap1 = s => s.charAt(0).toUpperCase() + s.slice(1);
function liveDiary(a, text, kind, imp, val) {
  if (!SIM.diaries) return; const icon = kind === 'checkin' ? '🕒' : val > 0 ? '🙂' : val < 0 ? '😟' : '📝';
  SIM.diaries.unshift({ kind: 'live', day: SIM.day(), id: a.id, text, min: SIM.min, imp: imp || 1, val: val || 0, icon }); if (SIM.diaries.length > 240) SIM.diaries.length = 700;
}
const _remember = remember;
remember = function (a, text, imp, valence) { _remember(a, text, imp, valence); if (a && !a.gone && (imp || 1) >= 2 && (imp >= 4 || SIM.min - (a.lastLiveEv || -999) >= 18)) { a.lastLiveEv = SIM.min; liveDiary(a, text, 'event', imp, valence); } };
function diaryCheckins() {
  SIM.agents.forEach((a, i) => {
    if (a.offsite || a.leaving || SIM.min - (a.lastCheckin ?? (a.lastCheckin = SIM.min - 60 + i * 9)) < 105) return; a.lastCheckin = SIM.min;
    const t = a.task; const act = t ? t.label.replace(/\s*\(\{left\}.*?\)/, '').replace(/\s*\(\d+ min left\)/, '') : 'between tasks'; const k = Math.round(SIM.kpi[a.kpiKey] ?? 60);
    liveDiary(a, `${cap1(act)}. ${t && t.why ? t.why + ' ' : ''}Feeling ${moodName(a)}, energy ${Math.round(a.engage)}/100. ${KPI_DEF[a.kpiKey].label}: ${k}%.`, 'checkin', 1, 0);
  });
}
const _orgMinute = orgMinute;
orgMinute = function () { _orgMinute(); if (SIM.diaries) diaryCheckins(); };

// ----- live speech log (so conversations are readable even when bubbles are off-screen) -----
SIM.speech = [];
const _say = say;
say = function (a, text, dur, opts) { _say(a, text, dur, opts); if (a && (!(opts && opts.priv) || SIM.settings.omniscient)) { SIM.speech.unshift({ id: a.id, text, t: performance.now(), min: SIM.min, with: opts && opts.with }); if (SIM.speech.length > 40) SIM.speech.length = 40; } };

// ----- rivals fight back: periodic surges, harder the closer we get -----
const SURGES = ['raised a major funding round and is expanding aggressively', 'launched a bundled hardware-plus-payments offer', 'signed an exclusive deal with a national retail chain', 'hired a star sales team and went after our accounts', 'cut payment rates to near zero to win share'];
function compSurge() {
  const near = SIM.comps.slice().sort((a, b) => Math.abs(a.share - SIM.share) - Math.abs(b.share - SIM.share)), c = Math.random() < .6 ? near[0] : pick(SIM.comps), k = 1 + clamp((SIM.share - 18) * .03, 0, .5);
  c.share += .3 * k; c.mom = Math.min(10, (c.mom || 0) + 4); const ks = Object.keys(KPI_DEF).filter(x => x !== 'culture'); [pick(ks), pick(ks)].forEach(x => kpiAdd(x, -2 * k));
  const t = pick(SURGES); c.log.unshift({ min: SIM.min, text: t }); if (c.log.length > 5) c.log.pop();
  emit('comp', c.icon, `${c.name} ${t}`, [], null, { big: true });
}
const _orgDaily = orgDaily; orgDaily = function () { _orgDaily(); if (SIM.day() % 8 === 0) compSurge(); };
