// ===== Executives: skill stars, swapping and the executive market =====
// Every person has 1-5 stars. Stars set output (skill) and pay. Execs start at 3 stars (the old balance), grow with projects and coaching,
// and can be replaced: sack, search (job board / agency / headhunter), pick from a shortlist, and the new person takes the same seat.
const STAR_MULT = [.72, .86, 1, 1.18, 1.38], STAR_PAY = [.55, .75, 1, 1.4, 1.65];
const EXEC_IDS = ['ava', 'raj', 'mia', 'dan', 'zoe', 'omar', 'helen', 'jack'];
const RIV0 = Object.assign({}, RIVALS);
const starTxt = (s) => "★".repeat(s) + `<span style="opacity:.25">${"★".repeat(5 - s)}</span>`;
function starsOf(a) { if (a.stars) return a.stars; if (!a.def.hired) return 3; let b = 0; STAR_MULT.forEach((m, i) => { if (Math.abs(m - (a.skill || 1)) < Math.abs(STAR_MULT[b] - (a.skill || 1))) b = i; }); return b + 1; }
const baseSalOf = a => a.def.hired ? ((HIRE_ROLES[a.def.roleKey] || {}).sal || 80) : (SALARY[a.id] || 100);
function setStars(a, s, quiet) {
  s = clamp(Math.round(s), 1, 5); const old = a.stars || 3; a.stars = s; a.skill = STAR_MULT[s - 1]; const pay = Math.round(baseSalOf(a) * STAR_PAY[s - 1]);
  if (a.def.hired && !a.stars_set) { a.stars_set = 1; }
  a.sal = s >= old ? Math.max(a.sal || 0, pay) : pay; a.mktSal = Math.max(a.mktSal || 0, a.sal * .98);
  if (!quiet && s !== old) { toast(s > old ? '⭐' : '📉', `${a.name} is now ${s}★`, s > old ? `Output ×${a.skill.toFixed(2)} · pay up to ${fmtK(a.sal)}/yr` : 'Skills slipped. Output and pay come down.', s > old ? 'big' : 'bad'); emit('life', s > old ? '⭐' : '📉', `${a.name} (${a.role}) ${s > old ? 'has grown to' : 'has slipped to'} ${s} stars`, [a.id], a.pos); }
}
const ensureStars = a => { if (!a.def.hired && !a.stars) { a.stars = 3; a.skill = a.skill || 1; } if (a.skillXp === undefined) a.skillXp = 0; };

// ---- growth, coaching and decay
function addSkillXp(a, x) { ensureStars(a); a.skillXp += x; if (a.skillXp >= 100 && starsOf(a) < 5) { a.skillXp = 0; setStars(a, starsOf(a) + 1); } else if (a.skillXp > 100) a.skillXp = 100; }
{ const _adv = advanceProject; advanceProject = function (a, P) { const n0 = a.stats.projects; _adv(a, P); if (a.stats.projects > n0) addSkillXp(a, 6); }; }
function coachExec(a) {
  ensureStars(a); const s = starsOf(a); if (s >= 5) return 'Already at the top of their craft.'; const cost = 6 * (s + 1); if (SIM.fin.cash < cost + 300) return 'Not enough cash headroom.';
  if (SIM.min - (a.xCoach || -1e9) < 5 * 1440) return 'They are still absorbing the last coaching block.';
  finOneOff(`Executive coaching: ${a.name}`, cost); a.xCoach = SIM.min; addSkillXp(a, 38); eng(a, 4); mood(a, 'stress', -3); remember(a, 'The CEO invested in my development.', 4, 1); sfx('coin'); return `${a.name} gained a big chunk of experience.`;
}
{ const _od = orgDaily; orgDaily = function () { _od(); SIM.agents.forEach(a => { if (!live(a)) return; ensureStars(a);
    if (a.engage < 35) a.skillXp -= 1.5; else if (a.engage > 75) a.skillXp += .5;
    if (a.skillXp < 0) { if (starsOf(a) > 1) { a.skillXp = 60; setStars(a, starsOf(a) - 1); } else a.skillXp = 0; } else if (a.skillXp >= 100 && starsOf(a) < 5) addSkillXp(a, 0); }); }; }

// ---- the executive market
const TIERS = { board: { n: 'Job board', ic: '📋', pct: .08, days: 5, odds: [.25, .35, .30, .09, .01], d: 'Cheap and slow. Mostly 2 to 3 stars.' }, agency: { n: 'Agency', ic: '🧑‍💼', pct: .15, days: 3.5, odds: [.05, .20, .40, .28, .07], d: 'Solid shortlist. Often 3 to 4 stars.' }, head: { n: 'Headhunter', ic: '🎯', pct: .25, days: 2, odds: [0, .05, .25, .45, .25], d: 'Fast and expensive. Best odds of 4 to 5 stars.' } };
const vac = () => (SIM.biz.vac = SIM.biz.vac || {});
function baseOf(id) { const b = SIM.biz; b.base = b.base || {}; if (!b.base[id]) { const a = SIM.byId[id]; b.base[id] = { traits: Object.assign({}, a.traits), beh: Object.assign({}, a.beh), ring: a.def.color, orig: a.def.orig || a.name }; } return b.base[id]; }
const openVac = id => { const v = vac(); if (!v[id]) v[id] = { since: SIM.min, tier: null, short: null }; };
{ const _fa = fireAgent; fireAgent = function (a, o) { if (a && !a.def.hired && EXEC_IDS.includes(a.id) && SIM.biz) baseOf(a.id); const r = _fa(a, o); if (r && r.ok && a && !a.def.hired && EXEC_IDS.includes(a.id)) openVac(a.id); return r; }; }
function execCand(id, tier) {
  const T = TIERS[tier], base = baseOf(id), used = new Set(SIM.agents.map(a => a.name).concat(SIM.alumni.map(a => a.name)));
  let r = Math.random(), s = 5, acc = 0; for (let i = 0; i < 5; i++) { acc += T.odds[i]; if (r < acc) { s = i + 1; break; } }
  const name = pick(FIRST_NAMES.filter(n => !used.has(n))) || pick(FIRST_NAMES), look = makeLook(base.ring || pick(LOOK_POOL.ring));
  const tr = {}; Object.entries(base.traits).forEach(([k, v]) => { tr[k] = clamp(v + rnd(-.2, .2), .2, 1); });
  const q = Math.random(), ethic = q < .18 ? rnd(.1, .4) : q < .45 ? rnd(.4, .7) : rnd(.7, .98), kind = Math.random() < .2 ? rnd(.1, .4) : rnd(.4, .98), beh = { ethic: +ethic.toFixed(2), kind: +kind.toFixed(2), comp: +clamp((tr.drive || .6) + rnd(-.15, .15), .1, 1).toFixed(2) };
  const eE = ethic + rnd(-.22, .22), eK = kind + rnd(-.2, .2), seen = clamp(s + (Math.random() < .35 ? (Math.random() < .5 ? -1 : 1) : 0), 1, 5);
  const notes = [eE < .4 ? '🚩 References were vague; one former colleague hesitated' : eE < .68 ? '🤔 Mixed references on integrity' : '✅ Glowing references on integrity', eK < .4 ? '🧊 Described as blunt and abrasive' : eK > .72 ? '💗 Warm and supportive' : '😐 Professional, keeps things neutral'];
  if (beh.comp > .75) notes.push('⚔️ Fiercely competitive');
  return { cid: SIM.nextId++, name, look, traits: tr, beh, color: base.ring, stars: s, seen, ask: Math.round((SALARY[id] || 100) * STAR_PAY[s - 1] * rnd(.95, 1.06)), notes, checked: false, portrait: portraitFor(look) };
}
function startSearch(id, tier) { const v = vac()[id], T = TIERS[tier]; if (!v || v.tier) return 'Search already running.'; const fee = Math.round((SALARY[id] || 100) * T.pct); if (SIM.fin.cash < fee + 300) return 'Not enough cash headroom.';
  finOneOff(`${T.n} search: ${SIM.byId[id].role}`, fee); v.tier = tier; v.ready = SIM.min + T.days * 1440; v.short = null; sfx('blip'); return `${T.n} search started. About ${T.days} days.`; }
function installExec(id, c) {
  const a = SIM.byId[id]; if (!a) return { ok: false }; if (!a.gone) return { ok: false, msg: 'The previous executive is still clearing their desk.' }; const base = baseOf(id);
  a.def.orig = a.def.orig || base.orig; a.name = a.def.name = c.name; a.def.look = c.look; a.def.traits = a.traits = c.traits; a.def.beh = a.beh = c.beh; a.def.swapped = true; a.def.bio = `${c.name} took over as ${a.role}.`; registerChar(UI.sc, a.def);
  Object.keys(SIM.rels).forEach(k => { const [x, y] = k.split('>'); if (x === id || y === id) delete SIM.rels[k]; });
  a.gone = false; a.leaving = false; a.fireReason = null; a.pip = null; a.flags = {}; a.engage = 70 + Math.random() * 10; a.mood = { stress: 12, anger: 0, sad: 0 }; a.memories = []; a.reflections = []; a.stats = { collabs: 0, focus: 0, chats: 0, projects: 0, directives: 0, banter: 0, wins: 0 }; a.inflate = 0;
  a.queue = []; a.task = null; a.path = []; a.god = null; a.chat = null; a.bubble = null; a.thought = null; a.hireMin = SIM.min; a.raiseMin = undefined; a.rankPrev = 0; a.skillXp = 0; a.xCoach = undefined; a.stars = 0; a.mktSal = 0; setStars(a, c.stars, true); a.sal = Math.round(c.ask);
  if (!SIM.agents.includes(a)) SIM.agents.push(a);
  if (RIV0[id] && SIM.byId[RIV0[id]] && live(SIM.byId[RIV0[id]])) RIVALS[id] = RIV0[id]; Object.keys(RIV0).forEach(k => { if (RIV0[k] === id && !RIVALS[k] && live(SIM.byId[k])) RIVALS[k] = id; });
  a.plan = planFor(a); a.planDay = SIM.day(); a.done = {}; a.flags.arrived = false; const tod = SIM.tod(); a.offsite = true; a.offUntil = tod < HM(15) && tod >= HM(6) ? SIM.min + 8 : (Math.floor(SIM.min / 1440) + 1) * 1440 + HM(7, 50);
  if (a.carSide) { const p = tw(a.carSide.tx, a.carSide.ty); a.pos.x = p.x; a.pos.y = p.y; } a.locB = null; saveBeh(); delete vac()[id]; SIM.agents.forEach(o => { if (o !== a && live(o)) eng(o, .8); });
  emit('life', '🆕', `${a.name} (${a.role}, ${c.stars}★) takes over from the previous ${a.role}`, [a.id], a.pos, { big: true }); toast('🆕', `${a.name} is your new ${a.role}`, `${c.stars}★ · ${fmtK(a.sal)}/yr`, 'big'); sfx('win'); return { ok: true };
}
function execMinute() { const V = SIM.biz && SIM.biz.vac; if (!V) return; Object.entries(V).forEach(([id, v]) => { const a = SIM.byId[id]; if (!a) return; if (a.gone || a.leaving) kpiAdd(a.kpiKey, -.0012);
  if (v.tier && !v.short && SIM.min >= v.ready) { v.short = [0, 1, 2].map(() => execCand(id, v.tier)); if (v.tier === 'head' && !v.short.some(c => c.stars >= 4)) { const c = v.short[0]; c.stars = 4; c.seen = 4; c.ask = Math.round((SALARY[id] || 100) * STAR_PAY[3]); }
    toast('📨', `Shortlist ready: ${a.role}`, 'Three candidates are waiting in the Team tab', 'big'); sfx('win'); } }); }
{ const _om = orgMinute; orgMinute = function () { _om(); try { execMinute(); } catch (e) { console.warn(e); } }; }
{ const _is = initSim; initSim = function () { _is(); SIM.agents.forEach(a => ensureStars(a)); }; }

// ---- saving: stars, xp and swapped identities
{ const _as = autosave; autosave = function () { const ok = _as(); if (ok) try { const S = JSON.parse(localStorage.getItem(SAVE_KEY)); S.sk = {}; S.sw = {}; SIM.agents.forEach(a => { S.sk[a.id] = { st: a.stars || 0, xp: a.skillXp || 0 }; if (a.def.swapped && !a.def.hired) S.sw[a.id] = { look: a.def.look, traits: a.def.traits, beh: a.beh, bio: a.def.bio, orig: a.def.orig, name: a.name }; }); localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { } return ok; }; }
function applySwaps(sw) { const go = () => { if (!UI.sc) return false; Object.entries(sw || {}).forEach(([id, d]) => { const a = SIM.byId[id]; if (!a || a.gone) return; a.name = a.def.name = d.name || a.name; a.beh = a.def.beh = d.beh || a.beh; a.def.look = d.look; a.def.traits = a.traits = d.traits; a.def.bio = d.bio; a.def.orig = d.orig || a.def.orig; a.def.swapped = true; registerChar(UI.sc, a.def);
    const i = SIM.agents.indexOf(a); if (i >= 0) { SIM.agents.splice(i, 1); setTimeout(() => { if (!SIM.agents.includes(a)) SIM.agents.splice(Math.min(i, SIM.agents.length), 0, a); }, 160); } }); return true; };
  if (!go()) { const iv = setInterval(() => { if (go()) clearInterval(iv); }, 300); } }
{ const _ap = applySave; applySave = function (S) { _ap(S); try { const saved = new Set((S.agents || []).map(x => x.id || (x.def && x.def.id))); Object.keys((SIM.biz && SIM.biz.vac) || {}).forEach(id => { const a = SIM.byId[id]; if (!a) return; if (saved.has(id)) { delete SIM.biz.vac[id]; } else { a.gone = true; const i = SIM.agents.indexOf(a); if (i >= 0) SIM.agents.splice(i, 1); } }); } catch (e) { console.warn(e); } SIM.agents.forEach(a => { const k = (S.sk || {})[a.id]; if (k) { a.stars = k.st || a.stars; a.skillXp = k.xp || 0; } ensureStars(a); if (a.stars && !a.def.hired) a.skill = STAR_MULT[a.stars - 1]; }); if (S.sw && Object.keys(S.sw).length) applySwaps(S.sw); }; }

// ---- the Team tab: executive briefing
let repArm = null;
function candCard(id, c) { const sal = fmtK(c.ask), base = SALARY[id] || 100, seen = c.checked ? c.stars : c.seen;
  return `<div class="card" style="margin:4px 0"><div class="person" style="cursor:default;padding:0"><img src="${c.portrait}" style="width:40px;height:40px"><div style="flex:1;min-width:0"><div class="n"><b>${esc(c.name)}</b> <span style="color:#ffd24a">${starTxt(seen)}</span>${c.checked ? ' <span class="sm up">verified</span>' : ' <span class="sm mut">(interview impression)</span>'}</div><div class="sm mut">Output ×${STAR_MULT[seen - 1].toFixed(2)} · asks ${sal}/yr (${Math.round(c.ask / base * 100)}% of the going rate)</div></div></div>
    <div class="sm mut" style="margin:4px 0">${c.notes.map(esc).join('<br>')}</div><div class="row" style="gap:6px;flex-wrap:wrap"><button class="btn on sm" data-x="hire" data-id="${id}" data-c="${c.cid}">✅ Hire ${esc(c.name)}</button>${c.checked ? '' : `<button class="btn sm" data-x="ref" data-id="${id}" data-c="${c.cid}">🔎 Reference check · £3k</button>`}</div></div>`; }
function vacCard(id) { const a = SIM.byId[id], v = vac()[id] || { tier: null }, left = v.tier && !v.short ? Math.max(0, (v.ready - SIM.min) / 1440) : 0;
  const head = `<div class="row" style="gap:8px;align-items:center"><img src="${a.def.portrait}" style="width:34px;height:34px;opacity:.5;filter:grayscale(1)"><div style="flex:1"><b>${esc(a.role)}: vacant</b><div class="sm dn">${esc(KPI_DEF[a.kpiKey].label)} is slipping without a leader</div></div></div>`;
  let body; if (!a.gone) body = '<div class="sm mut" style="margin-top:4px">Clearing their desk. The search can start straight away.</div>'; else body = '';
  if (!v.tier) body += `<div class="sm mut" style="margin:6px 0 4px">Start a search:</div><div style="display:flex;flex-direction:column;gap:4px">${Object.entries(TIERS).map(([k, T]) => `<button class="btn sm" style="text-align:left;white-space:normal" data-x="search" data-id="${id}" data-tier="${k}">${T.ic} ${T.n} · ${fmtK(Math.round((SALARY[id] || 100) * T.pct))} · ${T.days} days<br><span class="sm mut">${T.d}</span></button>`).join('')}</div>`;
  else if (!v.short) body += `<div class="sm" style="margin-top:6px">${TIERS[v.tier].ic} ${TIERS[v.tier].n} searching… about ${left.toFixed(1)} days left</div><div class="bar"><i style="width:${(1 - left / TIERS[v.tier].days) * 100}%"></i></div>`;
  else body += v.short.map(c => candCard(id, c)).join('');
  return `<div class="card" style="border-color:#ff9a7a">${head}${body}</div>`; }
function execCardHTML(a) { const s = starsOf(a), pay = salaryOf(a), K = Math.round(SIM.kpi[a.kpiKey] ?? 60), armed = repArm && repArm.id === a.id && Date.now() < repArm.t, sev = severanceFor(a), xp = Math.round(a.skillXp || 0), costU = (STAR_PAY[s - 1] / STAR_MULT[s - 1]);
  return `<div class="card" style="margin:4px 0"><div class="person" data-sel="${a.id}" style="cursor:pointer;padding:0"><img src="${a.def.portrait}" style="width:38px;height:38px"><div style="flex:1;min-width:0"><div class="n"><b>${esc(a.name)}</b> <span class="sm mut">${esc(a.role)}</span> <span style="color:#ffd24a">${starTxt(s)}</span></div><div class="a">${KPI_DEF[a.kpiKey].icon} ${esc(KPI_DEF[a.kpiKey].label)} ${K} · #${Math.max(1, 1 + ranking().findIndex(r => r.a === a))} · score ${perfOf(a).score.toFixed(0)} · ⚡${Math.round(a.engage)}</div><div class="a">${fmtK(pay)}/yr · output ×${(a.skill || 1).toFixed(2)}</div></div></div>${a.leaving ? "" : `<div class="row" style="margin-top:4px;flex-wrap:wrap">${payRow(a)}</div>`}
    <div class="bar" title="Experience towards the next star" style="margin:4px 0"><i style="width:${s >= 5 ? 100 : xp}%;background:#ffd24a"></i></div><div class="sm mut">${s >= 5 ? "Master of their craft" : `${xp}/100 XP to ${s + 1}★`} · ${costU.toFixed(2)}× pay per output</div>
    <div class="row" style="gap:6px;flex-wrap:wrap;margin-top:5px"><button class="btn sm" data-x="coach" data-id="${a.id}" ${s >= 5 ? 'disabled' : ''}>🎓 Coach · ${fmtK(6 * (s + 1))}</button><button class="btn sm ${armed ? 'dgr' : ''}" data-x="replace" data-id="${a.id}">${armed ? `⚠️ Confirm: let ${esc(a.name)} go · ${fmtK(sev)}` : '🔁 Replace'}</button>${armed ? `<button class="btn sm" data-x="cancel" data-id="${a.id}">Keep</button>` : ''}</div></div>`; }
function execHTML() { const b = SIM.biz; if (!b || !b.build) return ''; const V = vac();
  const cards = EXEC_IDS.map(id => { const a = SIM.byId[id]; if (!a) return ''; if (V[id] || a.gone) { if (!V[id]) openVac(id); return vacCard(id); } return execCardHTML(a); }).join('');
  return `<h3>🧑‍💼 Executive team</h3><div class="sm mut" style="margin-bottom:4px">More stars mean more output and higher pay. Coach to grow someone, or replace them and choose a better (or cheaper) successor.</div>${cards}`; }
{ const _bc = UI.bodyClick; UI.bodyClick = function (e) { const t = e.target.closest('[data-x]'); if (!t) return _bc.call(this, e); const id = t.dataset.id, k = t.dataset.x, a = SIM.byId[id]; let msg = '';
  if (k === 'cancel') { repArm = null; } else if (k === 'coach') msg = coachExec(a);
  else if (k === 'replace') { if (repArm && repArm.id === id && Date.now() < repArm.t) { repArm = null; const r = fireAgent(a, {}); msg = r && r.ok ? `${a.name} is leaving. Start a search for a successor.` : (r && r.msg) || 'Cannot do that.'; } else { repArm = { id, t: Date.now() + 5000 }; setTimeout(() => { if (UI.tab === 'org') UI.renderTab(true); }, 5100); } }
  else if (k === 'search') msg = startSearch(id, t.dataset.tier);
  else if (k === 'ref') { const v = vac()[id], c = v && v.short && v.short.find(x => x.cid == t.dataset.c); if (c && SIM.fin.cash > 400) { finOneOff('Reference check', 3); c.checked = true; c.seen = c.stars; msg = `${c.name} is ${c.stars} stars.`; } }
  else if (k === 'hire') { const v = vac()[id], c = v && v.short && v.short.find(x => x.cid == t.dataset.c); if (c) { const r = installExec(id, c); if (!r.ok) msg = r.msg || ''; } }
  if (msg) toast('🧑‍💼', a ? a.role : 'Executives', msg); this.renderTab(true); }; }
// ---- the CFO now matters: tighter costs and bigger funding rounds with a better CFO
const cfoCost = () => { const d = SIM.byId && SIM.byId.dan; return d && !d.gone ? 1 - .06 * ((d.skill || 1) - 1) : 1.06; };
const cfoRound = () => { const d = SIM.byId && SIM.byId.dan; return d && !d.gone ? 1 + .08 * ((d.skill || 1) - 1) : .92; };
