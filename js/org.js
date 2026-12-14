// ---------- Org: hiring, firing, roster and the P&L model ----------
// Loaded after sim.js. Wraps a few sim functions (arrive, departFor, planFor, misconduct, initSim, stepKPI) rather than editing them.

// ----- seats, skill, ramp -----
const MEET_SEAT = { ava: 'b7', raj: 'b4', mia: 'b5', dan: 'b1', zoe: 'b6', omar: 'b2', helen: 'b3', jack: 'b8' };
const SEAT_POOL = ['b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7', 'b8', 'sofa1', 'sofa2', 'x1', 'x2', 'idle', 'stand'];
function meetSeat(a) {
  if (a.seatId) return a.seatId; if (MEET_SEAT[a.id]) return a.seatId = MEET_SEAT[a.id];
  const used = new Set(SIM.agents.filter(o => o !== a).map(o => o.seatId || MEET_SEAT[o.id]));
  return a.seatId = SEAT_POOL.find(s => !used.has(s)) || 'idle';
}
let skillOf = a => (a.skill || 1) * (window.enabF ? enabF(a) : 1);
const rampOf = a => a.def.hired ? clamp(.45 + (SIM.min - a.hireMin) / 1440 * .11, .45, 1) : 1;
const salaryOf = a => a.sal || SALARY[a.id] || 100;
const tenureDays = a => Math.max(0, Math.floor((SIM.min - (a.hireMin ?? 0)) / 1440));

// ----- candidates -----
const LOOK_POOL = {
  skin: ['#f4d2b4', '#e8b890', '#e0a27a', '#c68a62', '#a8683f', '#8a5a3a', '#b9774e', '#f0c7a0'],
  hair: ['#17141c', '#2a1a14', '#5a3a22', '#9a9aa4', '#d8c070', '#c0583a', '#e05a9a', '#3a3a8a', '#1a1a1a'],
  hs: ['short', 'long', 'bob', 'bun', 'short'],
  top: [['#2e3a6a', '#222c52'], ['#c04a8a', '#9a3a70'], ['#3f8a5a', '#2f6a44'], ['#6a6f7a', '#555a64'], ['#e0873a', '#b86a28'], ['#2f9aa8', '#257886'], ['#8a5fd0', '#6c46aa'], ['#a83a3a', '#822c2c'], ['#dfe6f2', '#b8c2d4']],
  pants: ['#22222e', '#2c2c3a', '#33384f', '#2a2a34', '#2a3030'],
  ring: ['#ffd24a', '#7ab0ff', '#5fd8c8', '#8fe08a', '#ff7ac0', '#7be07a', '#b896ff', '#ffa860', '#ff9a6a', '#9ad8ff']
};
function makeLook(ring) {
  const t = pick(LOOK_POOL.top), acc = []; if (Math.random() < .3) acc.push('glasses'); if (Math.random() < .4) acc.push('tie');
  return { skin: pick(LOOK_POOL.skin), hair: pick(LOOK_POOL.hair), hs: pick(LOOK_POOL.hs), top: t[0], top2: t[1], pants: pick(LOOK_POOL.pants), acc, tie: pick(['#e8c24a', '#a83a3a', '#ffffff', '#3a5aa8']), ring };
}
function makeCandidate(roleKey) {
  const T = HIRE_ROLES[roleKey], used = new Set(SIM.agents.map(a => a.name).concat(SIM.alumni.map(a => a.name)));
  const name = pick(FIRST_NAMES.filter(n => !used.has(n))) || pick(FIRST_NAMES);
  const skill = +rnd(.55, 1.25).toFixed(2), r = Math.random();
  const ethic = r < .2 ? rnd(.08, .4) : r < .5 ? rnd(.4, .7) : rnd(.7, .98), kind = Math.random() < .22 ? rnd(.1, .4) : rnd(.4, .98);
  const tr = { soc: clamp(T.mood.soc + rnd(-.2, .15), .2, 1), drive: clamp(T.mood.drive + rnd(-.2, .15), .3, 1), calm: rnd(.4, .9), curious: rnd(.4, .9) };
  const beh = { ethic: +ethic.toFixed(2), kind: +kind.toFixed(2), comp: +clamp(tr.drive + rnd(-.15, .15), .1, 1).toFixed(2) };
  const ring = pick(LOOK_POOL.ring), look = makeLook(ring), sal = Math.round(T.sal * (.8 + skill * .4));
  const eS = skill + rnd(-.15, .15), eE = ethic + rnd(-.22, .22), eK = kind + rnd(-.2, .2);
  const notes = [eS > 1.05 ? '⭐ Outstanding track record' : eS > .85 ? '👍 Strong interview' : eS > .68 ? '🙂 Solid, a few gaps' : '🌱 Junior — will need coaching',
    eE < .4 ? '🚩 References were vague; one former colleague hesitated' : eE < .68 ? '🤔 Mixed references on integrity' : '✅ Glowing references on integrity',
    eK < .4 ? '🧊 Described as blunt and abrasive' : eK > .72 ? '💗 Warm and supportive with peers' : '😐 Professional, keeps things neutral'];
  if (beh.comp > .75) notes.push('⚔️ Fiercely competitive');
  return { cid: SIM.nextId++, id: 'h' + Date.now().toString(36).slice(-4) + (SIM.nextId % 100), name, roleKey, look, traits: tr, beh, skill, sal, color: ring, notes,
    bio: `${name} joined as ${T.role}. Focus: ${T.focus}.`, portrait: portraitFor(look) };
}
function searchCandidates(roleKey) { SIM.cands = { roleKey, list: [0, 1, 2].map(() => makeCandidate(roleKey)) }; }

// ----- desks, cars, roles -----
function freeDesk(pref) {
  const taken = new Set(SIM.agents.map(a => a.def.desk[0] + a.def.desk[1]));
  for (const b of [pref, 'hq', 'sales', 'eng']) for (const k of ['d1', 'd2', 'd3', 'd4', 'd5', 'd6']) { if (BUILDINGS[b].spots[k] && !taken.has(b + k)) return [b, k]; }
  return null;
}
function deskCount() { return SIM.agents.length; }
function deskCapacity() { return BLIST.reduce((s, b) => s + Object.keys(b.spots).filter(k => /^d\d$/.test(k)).length, 0); }
function assignCar(a) {
  const taken = new Set(SIM.cars.map(c => c.tx + ',' + c.ty)); const d = doorOutside(BUILDINGS[a.def.desk[0]]); let best = null, bd = 1e9;
  CAR_SLOTS.forEach(s => { if (taken.has(s[0] + ',' + s[1]) || NAV.blocked[s[1]][s[0]]) return; const dd = Math.abs(s[0] - d.tx) + Math.abs(s[1] - d.ty); if (dd > 1 && dd < bd) { bd = dd; best = s; } });
  if (!best) best = CAR_SLOTS[0];
  a.carSlot = { tx: best[0], ty: best[1] }; SIM.cars.push({ tx: best[0], ty: best[1], col: (Math.random() * 8) | 0, owner: a.id }); NAV.blocked[best[1]][best[0]] = true;
  let side = null; for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const x = best[0] + dx, y = best[1] + dy; if (x >= 0 && y >= 0 && x < MW && y < MH && !NAV.blocked[y][x] && NAV.grid[y][x] !== 'r') { side = { tx: x, ty: y }; break; } }
  a.carSide = side || { tx: best[0], ty: best[1] + 1 };
}
function registerRole(id, T) {
  SHORT[id] = T.short; FOCUS_LINES[id] = T.lines; WORK_LABELS[id] = T.work; PROJECTS[id] = T.projects; RITUALS[id] = Object.assign({}, T.ritual);
  const me = SIM.byId[id]; WORK_W[id] = {};
  SIM.agents.forEach(o => { if (o.id === id) return; WORK_W[id][o.id] = o.id === T.lead ? 3 : o.kpiKey === T.kpi ? 2 : o.def.desk[0] === T.b ? 1.5 : 1; WORK_W[o.id] = WORK_W[o.id] || {}; WORK_W[o.id][id] = o.id === T.lead ? 2.5 : o.kpiKey === T.kpi ? 1.6 : 1.1; });
}

// ----- hiring -----
function hireCandidate(c) {
  if (SIM.agents.length >= MAX_STAFF) return { ok: false, msg: `The team is at its ${MAX_STAFF}-person limit` };
  if (SIM.gov && SIM.gov.freeze > SIM.min) return { ok: false, msg: `The board has frozen hiring for ${Math.ceil((SIM.gov.freeze - SIM.min) / 1440)} more days` };
  const T = HIRE_ROLES[c.roleKey], desk = freeDesk(T.b); if (!desk) return { ok: false, msg: 'No free desks' };
  const def = { id: c.id, name: c.name, role: T.role, full: T.full, desk, kpi: T.kpi, beh: c.beh, focus: T.focus, look: c.look, traits: c.traits, color: c.color, bio: c.bio, hired: true, roleKey: c.roleKey };
  registerChar(UI.sc, def);
  const a = mkAgent(def); a.skill = c.skill; a.sal = c.sal; a.hireMin = SIM.min; a.engage = 70 + Math.random() * 10;
  SIM.byId[a.id] = a; SIM.agents.push(a); registerRole(a.id, T); assignCar(a);
  const lead = SIM.byId[T.lead]; REL_SEED[T.lead + '-' + a.id] = 52; SIM.agents.forEach(o => { rel(a, o); rel(o, a); });
  const mates = SIM.agents.filter(o => o !== a && o.def.desk[0] === def.desk[0] && o.kpiKey !== a.kpiKey); const riv = mates.length ? pick(mates) : pick(SIM.agents.filter(o => o !== a)); if (riv) { RIVALS[a.id] = riv.id; if (!RIVALS[riv.id] || SIM.byId[RIVALS[riv.id]].gone) RIVALS[riv.id] = a.id; }
  a.plan = planFor(a); a.planDay = SIM.day(); a.flags.arrived = false;
  const tod = SIM.tod(); a.offsite = true; a.offUntil = tod < HM(15) && tod >= HM(6) ? SIM.min + 8 : (Math.floor(SIM.min / 1440) + 1) * 1440 + HM(7, 50);
  const p = tw(a.carSide.tx, a.carSide.ty); a.pos.x = p.x; a.pos.y = p.y; a.locB = null;
  if (SIM.gov.freeFees > 0) { SIM.gov.freeFees--; } else finOneOff(`Recruitment fee — ${a.name} (${a.role})`, Math.round(a.sal * .15));
  if (lead && !lead.gone && !lead.leaving && lead.id !== a.id) { eng(lead, 2); mood(lead, 'stress', -3); }
  SIM.agents.forEach(o => { if (o !== a && !o.offsite) eng(o, .8); });
  emit('life', '🆕', `${a.name} (${a.role}) accepted the CEO’s offer and joins the ${BUILDINGS[def.desk[0]].short} team`, [a.id], a.pos, { big: true });
  if (SIM.cands) SIM.cands.list = SIM.cands.list.filter(x => x !== c);
  saveBeh(); return { ok: true, a };
}
const _arrive = arrive;
arrive = function (a) {
  _arrive(a);
  if (a.def.hired && !a.flags.welcomed) {
    a.flags.welcomed = true; const T = HIRE_ROLES[a.def.roleKey];
    const w = [SIM.byId[T.lead], SIM.byId.helen].find(o => o && !o.gone && !o.leaving && !o.offsite && o !== a);
    emit('life', '👋', `${a.name} (${a.role}) starts their first day`, [a.id], a.pos);
    if (w) queueTasks(w, [collabTask(w, a, 'sync', { topic: `getting ${a.name} settled in as ${a.role}`, caption: `👋 ${w.name} (${w.role}) is welcoming ${a.name} (${a.role}) on day one`, why: `Welcoming the new ${a.role}.` })], true);
  }
};

// ----- firing -----
function severanceFor(a) { return Math.round(salaryOf(a) * ((a.flags.incidents || 0) >= 2 ? .08 : .25)); }
function fireAgent(a, opts) {
  opts = opts || {};
  if (!a || a.leaving || a.gone) return { ok: false };
  if (SIM.agents.filter(x => !x.leaving).length <= 3) return { ok: false, msg: 'Keep at least three people on the team' };
  const rk = ranking().findIndex(r => r.a === a) + 1, n = SIM.agents.length, top = rk <= 3, bottom = rk >= n - 1, conduct = (a.flags.incidents || 0) >= 2 || a.beh.ethic < .35;
  a.leaving = true; a.fireReason = opts.resign ? 'resigned' : conduct ? 'conduct' : bottom ? 'performance' : top ? 'top performer' : 'restructure';
  const sev = opts.resign ? 0 : severanceFor(a); if (sev) finOneOff(`Severance — ${a.name} (${a.role})`, sev);
  if (opts.resign) emit('conflict', '📤', `${a.name} (${a.role}) resigned${opts.why ? ' — ' + opts.why : ''}`, [a.id], a.pos, { big: true }); else emit('god', '🔥', `The CEO let ${a.name} (${a.role}) go${conduct ? ' over conduct' : bottom ? ' over performance' : top ? ' — despite a top-3 performance rank' : ''} · severance £${sev}k`, [a.id], a.pos, { big: true });
  // the team reacts
  SIM.agents.forEach(o => {
    if (o === a) return; const aff = rel(o, a).aff; mood(o, 'stress', top ? 10 : bottom ? 3 : 6);
    if (aff > 40) { mood(o, 'sad', 8 + (aff - 40) / 6); eng(o, -4); adjust(o, a, 0, 0); remember(o, `The CEO fired ${a.name}, who I rated.`, 4, -1); }
    else if (aff < -10 || conduct) { eng(o, 1.5); remember(o, `${a.name} was let go. It was probably overdue.`, 2, 0); }
    else remember(o, `${a.name} was let go. I’m wondering who is next.`, 3, -1);
    if (top) eng(o, -2);
  });
  kpiAdd('culture', opts.resign ? (top ? -2.5 : -1) : top ? -3.5 : conduct ? 2 : bottom ? -.5 : -1.8);
  const friend = SIM.agents.filter(o => o !== a && !o.offsite).sort((p, q) => rel(q, a).aff - rel(p, a).aff)[0];
  if (friend) { const r = newRumor(pick(['More layoffs are coming', 'The CEO is cutting the team', 'Nobody is safe this quarter']), null, friend.id, 'layoff', true); emit('gossip', '😰', `Word spreads about ${a.name}’s exit: “${r.text}”`, [friend.id], friend.pos, { rumor: r.id }); }
  // goodbye
  if (!a.offsite) { const line = a.beh.kind < .35 ? pick(['You’ll regret this.', 'Fine. Good luck without me.']) : a.beh.ethic < .4 ? pick(['I know where the bodies are buried.', 'This isn’t over.']) : pick(['Thanks for the chance. Good luck.', 'I’ll miss this team.']); say(a, line, 12); emote(a, a.beh.kind < .35 ? 'anger' : 'sweat'); mood(a, 'sad', 20); }
  // clear work and send them to the car
  if (a.chat) endChat(a.chat, true); a.queue.length = 0; if (a.task) { a.task.ended = true; a.task = null; } a.path = []; a.god = null; SIM.godTasks = SIM.godTasks.filter(g => g.agent !== a.id);
  a.plan = [exitStep(a)]; a.planDay = SIM.day(); a.done = {};
  if (SIM.meeting) SIM.meeting.att = SIM.meeting.att.filter(x => x !== a);
  if (a.offsite) finishExit(a);
  return { ok: true };
}
function exitStep(a) { return { s: 0, e: 1440, kind: 'leave', id: a.id + '-exit', label: 'packing up and leaving for good', why: 'Their employment has ended.', cat: 'leisure' }; }
function finishExit(a) {
  if (a.gone) return; const wasOn = !a.offsite;
  a.gone = true; a.offsite = true; a.offUntil = 1e12; a.path = []; a.task = null; a.queue.length = 0; if (a.chat) endChat(a.chat, true);
  if (wasOn) SIM.fx.push({ type: 'drive', id: a.id, out: true });
  SIM.agents = SIM.agents.filter(x => x !== a);
  SIM.alumni.unshift({ id: a.id, name: a.name, role: a.role, color: a.def.color, portrait: a.def.portrait, day: SIM.day(), reason: a.fireReason || 'left', sal: salaryOf(a), score: Math.round(perfOf(a).score), hired: !!a.def.hired });
  if (SIM.selected === a.id) UI.select(null); if (SIM.followId === a.id) SIM.followId = null;
  if (UI.sc.pips.some(p => p.id === a.id)) UI.sc.togglePip(a.id);
  Object.keys(RIVALS).forEach(k => { if (k === a.id) delete RIVALS[k]; else if (RIVALS[k] === a.id) { const alt = SIM.agents.filter(o => o.id !== k && o.def.desk[0] === (SIM.byId[k] && SIM.byId[k].def.desk[0]))[0] || SIM.agents.find(o => o.id !== k); if (alt) RIVALS[k] = alt.id; else delete RIVALS[k]; } });
  if (a.beh.ethic < .4 && Math.random() < .6) { const c = pick(SIM.comps); c.share += .08; kpiAdd('strategy', -2); emit('conflict', '🕵️', `${a.name} (${a.role}) is rumoured to have taken confidential plans to ${c.name}`, [a.id], null, { big: true }); }
  emit('life', '🚗', `${a.name} (${a.role}) left the building for the last time`, [a.id], a.pos);
}
const _depart = departFor;
departFor = function (a) { if (a.leaving) return finishExit(a); _depart(a); };
const _planFor = planFor;
planFor = function (a) { if (a.leaving) return [exitStep(a)]; return _planFor(a); };
const _hrh = handleHR;
handleHR = function () {
  SIM.hr.forEach(h => { if (['unreported', 'reported', 'investigating', 'escalated'].includes(h.status) && SIM.byId[h.who].gone) { h.status = 'closed'; } });
  const hr = SIM.byId.helen; if (hr && hr.gone) SIM.hr.forEach(h => { if (h.status === 'reported' && SIM.min - h.reportMin > 30) { h.status = 'escalated'; emit('conflict', '⚖️', `With no HR Director, a conduct case lands on the CEO’s desk`, [h.who], null); } });
  _hrh();
};
const _mis = misconduct;
misconduct = function (a, kind, v) { if (a.misCd && SIM.min < a.misCd) return null; const inc = _mis(a, kind, v); if (inc) a.misCd = SIM.min + 7 * 1440; if (inc && inc.sev >= 2) finOneOff(`Legal & HR costs — ${a.name}`, 4 * inc.sev); return inc; };

// ----- finance -----
const LEAD_FC = Object.values(SALARY).reduce((s, v) => s + v, 0) / 12 * FIN.oncost;
const fmtK = v => { const s = v < 0 ? '−' : ''; v = Math.abs(v); return s + (v >= 1000 ? '£' + (v / 1000).toFixed(2) + 'm' : '£' + Math.round(v) + 'k'); };
const fmtKs = v => (v > 0 ? '+' : '') + fmtK(v);
function finAcc() { const z = () => Object.fromEntries(Object.keys(FIN.lines).map(k => [k, 0])); return { rev: z(), fc: z(), kEff: z(), sEff: z(), lead: 0, leadFc: 0, mkt: 0, mktFc: 0, tech: 0, wider: 0, ga: 0, oth: 0, one: 0 }; }
function finInit() { SIM.fin = { month: 1, mStart: SIM.min, acc: finAcc(), hist: [], daily: [], cash: FIN.cash0, mkt: 1, ledger: [], lastDay: SIM.day(), rate: { rev: 0, gp: 0, opex: 0, ebitda: 0 }, low: false }; finTick(); }
function finOneOff(label, amt) { const F = SIM.fin; if (!F) return; F.acc.one += amt; F.cash -= amt; F.ledger.unshift({ min: SIM.min, label, amt }); if (F.ledger.length > 40) F.ledger.pop(); }
function finRates() {
  const sf = SIM.share / SH0, out = {};
  for (const [k, L] of Object.entries(FIN.lines)) { const K = clamp(SIM.kpi[L.kpi] ?? 60, 0, 120) / 100; out[k] = { fc: L.fc, rev: L.fc * K * sf, kEff: L.fc * (K - 1), sEff: L.fc * K * (sf - 1), K, sf }; }
  return out;
}
function finSum(A) {
  let rev = 0, fcRev = 0, cogs = 0, fcCogs = 0, kGp = {}, sGp = 0;
  for (const [k, L] of Object.entries(FIN.lines)) { rev += A.rev[k]; fcRev += A.fc[k]; cogs += A.rev[k] * L.cogs; fcCogs += A.fc[k] * L.cogs; kGp[k] = A.kEff[k] * (1 - L.cogs); sGp += A.sEff[k] * (1 - L.cogs); }
  const gp = rev - cogs, fgp = fcRev - fcCogs, opex = A.lead + A.mkt + A.tech + A.wider + A.ga + A.oth + A.one, fopex = A.leadFc + A.mktFc + A.tech + A.wider + A.ga + A.oth;
  const bridge = Object.entries(FIN.lines).map(([k, L]) => ({ label: L.label + ' (volume)', v: kGp[k], col: L.col })).concat([{ label: 'Market share vs plan', v: sGp, col: '#7be0d0' }, { label: 'Leadership payroll', v: -(A.lead - A.leadFc), col: '#b896ff' }, { label: 'Marketing spend', v: -(A.mkt - A.mktFc), col: '#ff7ac0' }, { label: 'One-offs: hiring, severance, legal', v: -A.one, col: '#ff8a6a' }]);
  return { rev, fcRev, cogs, fcCogs, gp, fgp, opex, fopex, ebitda: gp - opex, febitda: fgp - fopex, bridge };
}
function finTick() {
  const F = SIM.fin; if (!F) return; const f = 1 / FIN.month, R = finRates(), A = F.acc; let rev = 0, cg = 0;
  for (const k of Object.keys(FIN.lines)) { A.rev[k] += R[k].rev * f; A.fc[k] += R[k].fc * f; A.kEff[k] += R[k].kEff * f; A.sEff[k] += R[k].sEff * f; rev += R[k].rev; cg += R[k].rev * FIN.lines[k].cogs; }
  const lead = SIM.agents.reduce((s, a) => s + salaryOf(a), 0) / 12 * FIN.oncost, mk = FIN.mkt * F.mkt;
  A.lead += lead * f; A.leadFc += LEAD_FC * f; A.mkt += mk * f; A.mktFc += FIN.mkt * f; A.tech += techCost() * f; A.wider += FIN.wider * f; A.ga += FIN.ga * f; A.oth += FIN.oth * f;
  const opex = lead + mk + techCost() + FIN.wider + FIN.ga + FIN.oth; F.rate = { rev, gp: rev - cg, opex, ebitda: rev - cg - opex, R, lead, mk }; cashStep(F, rev * f, cg * f, (lead + FIN.wider) * f, (mk + techCost() + FIN.ga + FIN.oth) * f);
  // levers and cross-links between the drivers
  kpiAdd('brand', (F.mkt - 1) * .001); kpiAdd('pipeline', ((SIM.kpi.brand ?? 70) - 70) * .00004); kpiAdd('nps', ((SIM.kpi.product ?? 70) - 70) * .00003 + ((SIM.kpi.culture ?? 60) - 60) * .00002);
  if (SIM.day() !== F.lastDay) { F.lastDay = SIM.day(); if (window.autosave) autosave(); F.daily.push({ d: SIM.day() - 1, rev, fc: Object.values(FIN.lines).reduce((s, L) => s + L.fc, 0), ebitda: F.rate.ebitda, cash: F.cash }); if (F.daily.length > 90) F.daily.shift(); }
  F.month = Math.floor((SIM.day() - 1) / 30) + 1; F.pn = F.pn || 1;
  if (SIM.min - F.mStart >= FIN.period) { const S = finSum(A); F.hist.unshift({ month: F.pn, ...S }); if (F.hist.length > 60) F.hist.pop(); emit('work', S.ebitda >= S.febitda ? '📗' : '📕', `Day ${F.pn} summary: earned ${fmtK(S.rev)}, spent ${fmtK(S.rev - S.ebitda)}, EBITDA ${fmtKs(S.ebitda)} (forecast ${fmtKs(S.febitda)}). Cash ${fmtK(F.cash)}`, [], null, { big: false }); if (F.pn % 30 === 0) { const S30 = { ebitda: 0, febitda: 0, rev: 0, fcRev: 0 }; F.hist.slice(0, 30).forEach(h => { S30.ebitda += h.ebitda; S30.febitda += h.febitda; S30.rev += h.rev; S30.fcRev += h.fcRev; }); boardReview(S30); } F.pn++; F.mStart = SIM.min; F.acc = finAcc(); }
  // only worry when money is really short: under £500k, or under three months left while losing money
  const short = F.cash < 500 || (F.rate.ebitda < 0 && F.cash < 1200 && F.cash / -F.rate.ebitda < 3);
  if (short && !F.low) { F.low = true; emit('conflict', '💸', `Cash is down to ${fmtK(F.cash)} — the CFO is worried about runway`, ['dan'], null, { big: true }); } else if (!short && F.cash > 900) F.low = false;
}
const _stepKPI = SIM.stepKPI;
SIM.stepKPI = function () { _stepKPI(); finTick(); orgMinute(); };
const _initSim = initSim;
initSim = function () { SIM.alumni = []; SIM.cands = null; SIM.decisions = []; SIM.gov = { conf: 62, own: 100, raised: 0, freeze: 0, freeFees: 0, history: [], lastShare: 19 }; _initSim(); finInit(); };
