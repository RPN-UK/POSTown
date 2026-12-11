// ===== Difficulty and a rival that fights back =====
const DIFFS = {
  easy: { n: 'Easy', ic: '🌱', cash: 1.3, push: 1.15, churn: -.1, chaos: .85, round: 1.25, agg: .6, d: 'More cash, calmer market, a gentler rival' },
  normal: { n: 'Normal', ic: '⚖️', cash: 1, push: 1, churn: 0, chaos: 1, round: 1, agg: 1, d: 'The intended game' },
  hard: { n: 'Hard', ic: '🔥', cash: .8, push: .88, churn: .2, chaos: 1.35, round: .8, agg: 1.5, d: 'Less cash, more crises, a ruthless rival' }
};
const DF = () => DIFFS[(SIM.biz && SIM.biz.diff) || 'normal'] || DIFFS.normal;
function setDiff(k) {
  const b = SIM.biz; if (!b || !DIFFS[k]) return; const old = DF().cash; b.diff = k; try { localStorage.setItem('pt_diff', k); } catch (e) { }
  if (SIM.day() <= 2 && !b.diffLocked) SIM.fin.cash = Math.round(SIM.fin.cash * DIFFS[k].cash / old);
  if (b.rv) b.rv.agg = clamp(b.rv.agg, .5, 2) * 1;
}
function diffRow(compact) {
  const cur = (SIM.biz && SIM.biz.diff) || 'normal';
  return `<div class="diffrow" style="margin:6px 0 10px"><div style="font-size:12px;opacity:.8;margin-bottom:4px">Difficulty</div><div style="display:flex;gap:6px;flex-wrap:wrap">${Object.entries(DIFFS).map(([k, D]) => `<button class="btn ${k === cur ? 'on' : ''}" data-diff="${k}" style="min-height:40px;flex:1 1 90px" title="${D.d}">${D.ic} ${D.n}</button>`).join('')}</div><div class="sm" style="opacity:.75;margin-top:4px" data-diffd>${DIFFS[cur].d}</div></div>`;
}
document.addEventListener('click', e => {
  const t = e.target.closest('[data-diff]'); if (!t) return; e.stopPropagation(); setDiff(t.dataset.diff);
  document.querySelectorAll('.diffrow').forEach(r => { r.querySelectorAll('[data-diff]').forEach(x => x.classList.toggle('on', x.dataset.diff === t.dataset.diff)); const d = r.querySelector('[data-diffd]'); if (d) d.textContent = DIFFS[t.dataset.diff].d; });
}, true);
{ const _is = initSim; initSim = function () { _is(); let k = 'normal'; try { k = localStorage.getItem('pt_diff') || 'normal'; } catch (e) { } if (!DIFFS[k]) k = 'normal'; SIM.biz.diff = k; SIM.fin.cash = Math.round(SIM.fin.cash * DIFFS[k].cash); }; }
// the first day is when difficulty can still change the starting purse
{ const _od = orgDaily; orgDaily = function () { _od(); const b = SIM.biz; if (b && SIM.day() > 2) b.diffLocked = true; }; }

// ---- the rival: a mood, a clock and a bag of tricks
const RV = () => { const b = SIM.biz; if (!b.rv) b.rv = { agg: 1, next: SIM.min + 1440 * 6, n: 0 }; return b.rv; };
const ACT = () => { const a = SIM.biz && SIM.biz.rv && SIM.biz.rv.actor; return (a && SIM.comps.find(c => c.id === a)) || TOP(); };
const rvName = () => ACT().name;
const rvMood = () => { const a = RV().agg * DF().agg; return a < .8 ? ['😴', 'is quiet'] : a < 1.3 ? ['🧐', 'is watching you'] : a < 1.8 ? ['😠', 'is on the attack'] : ['🔥', 'is gunning for you']; };
function rvNextGap() { const a = clamp(RV().agg * DF().agg, .5, 2.4); return 1440 * (7 + Math.random() * 4) / a; }
const RIV = [
  { id: 'cut', w: () => 1.4, run() { const D = INCS.find(x => x.id === 'rival'), n = rvName(); D.t = n + ' slashes prices'; D.txt = n + ' is advertising hardware at half price. Your pipeline is wobbling.'; startInc('rival'); } },
  { id: 'poach', w: () => SIM.agents.filter(a => live(a)).length > 4 ? 1 : 0, run() { startInc('poach'); } },
  { id: 'launch', w: () => day_() > 12 ? 1.1 : .3, run() { startInc('launch'); } },
  { id: 'buy', w: () => 1, run() { const s = SIM.comps.filter(c => c !== ACT() && c.share > 1.5).sort((a, b) => a.share - b.share)[0]; if (!s) return RIV[0].run(); const g = Math.min(s.share * .45, 1.8); s.share -= g; ACT().share += g; RV().agg += .12; headline('🦈', `${rvName()} bought out part of ${s.name} and gained ${g.toFixed(1)} points of market`, true); toast('🦈', `${rvName()} acquires customers`, `Up ${g.toFixed(1)} points. They are getting bigger.`, 'bad'); sfx('lose'); } },
  { id: 'ads', w: () => 1, run() { const n = rvName(); addMod('push', .88, 6, '📺', n + ' ad blitz'); kpiAdd('brand', -3); headline('📺', `${n} is flooding the airwaves. Your leads are slower for a week`, true); toast('📺', n + ' ad blitz', 'Sales −12% for 6 days', 'bad'); } },
  { id: 'stumble', w: () => 1.2, run() { const n = rvName(); addMod('push', 1.25, 4, '🍿', n + ' stumbles'); headline('🍿', `${n} suffered a very public outage. Merchants are looking around`, false); toast('🍿', n + ' stumbles', 'Their outage is your opening: sales up for 4 days', 'big'); sfx('win'); } }
];
function rivalMove() { const rv = RV(); const W = RIV.map(m => [m, Math.max(0, m.w())]), tot = W.reduce((s, x) => s + x[1], 0); if (!tot || (SIM.biz.inc && 1)) { rv.next = SIM.min + 1440 * 1.2; return; } let r = Math.random() * tot, pick = W[0][0]; for (const [m, w] of W) { r -= w; if (r <= 0) { pick = m; break; } } rv.actor = pickActor(pick.id); rv.n++; rv.last = pick.id; pick.run(); logRival(pick.id); rv.next = SIM.min + rvNextGap(); }
function rivalDaily() { const b = SIM.biz; if (!b || !b.build || SIM.over) return; const rv = RV(); const rank = 1 + SIM.comps.filter(c => c.share > SIM.share).length, lead = SIM.share - SIM.rival;
  // the better you do, the harder the leader pushes back; far behind, it relaxes
  if (rank === 1) rv.agg += lead >= 2 ? .07 : .04; else if (rank >= 4) rv.agg -= .04; else rv.agg += (SIM.share - SIM.rival) > -6 ? .02 : -.01; rv.agg = clamp(rv.agg, .5, 2);
  if (day_() >= 5 && SIM.min >= rv.next) rivalMove(); }
{ const _od = orgDaily; orgDaily = function () { _od(); try { rivalDaily(); } catch (e) { console.warn(e); } }; }

// ---- two new rival incidents, and a better "match their prices" response that reads the rival's mood
INCS.push(
  { id: 'poach', ic: '🕴️', t: 'A rival is poaching your people', kind: 'bad', fx: 'storm', b: 'hq', days: 1.2, who: ['helen', 'ava'], w: () => 0,
    start: inc => { const L = SIM.agents.filter(a => live(a) && !a.fire).sort((x, y) => perfOf(y).score - perfOf(x).score); const a = L[Math.floor(Math.random() * Math.min(3, L.length))]; inc.who = a ? a.id : null; },
    txt: 'A recruiter from the big rival has made an offer to one of your best people.',
    opts: inc => { const a = SIM.byId[inc.who]; const n = a ? a.name : 'They'; return [
      { l: `💷 Counter-offer ${n}`, c: 12, h: '80% they stay with a raise', run: () => { if (!live(a)) return { t: 'They already left.', ok: false }; giveRaise(a, 12, true); if (chance(.8)) { eng(a, 10); remember(a, 'The CEO fought to keep me.', 5, 1); return { t: `${n} stayed and is delighted.`, ok: true }; } fireAgent(a, { resign: true, why: 'joined a rival' }); return { t: `${n} took the rival’s offer anyway.`, ok: false }; } },
      { l: `⭐ Promise a promotion`, c: 0, h: '55% stay · fail and the team stews', run: () => { if (!live(a)) return { t: 'They already left.', ok: false }; if (chance(.55)) { eng(a, 6); return { t: `${n} stays on the promise of a bigger role.`, ok: true }; } fireAgent(a, { resign: true, why: 'joined a rival' }); SIM.agents.forEach(o => { if (live(o)) eng(o, -2); }); return { t: `${n} left and the team is unsettled.`, ok: false }; } },
      { l: '🚪 Let them go', c: 0, h: 'They leave, others notice', def: true, run: () => { if (live(a)) { fireAgent(a, { resign: true, why: 'joined a rival' }); SIM.agents.forEach(o => { if (live(o)) eng(o, -3); }); } return { t: `${n} left for the rival.`, ok: false }; } }]; } },
  { id: 'launch', ic: '🛰', t: 'Rival launches a rival product', kind: 'bad', fx: 'storm', b: 'eng', days: 1.5, who: ['mia', 'raj'], w: () => 0,
    txt: 'Your biggest rival just launched a flashy new feature. Merchants are asking if you have one.',
    opts: inc => [{ l: '🚀 Fast-follow', c: 70, h: '70% you match it · fail and a week of drag', run: () => { if (chance(.7)) { kpiAdd('product', 5); return { t: 'Your team shipped a match in days.', ok: true }; } addMod('push', .85, 7, '🛰', 'Rival feature gap'); return { t: 'You could not match it in time.', ok: false }; } },
      { l: '💸 Win on price', c: 0, h: 'Revenue per customer −5% for a week', run: () => { addMod('arpu', .95, 7, '💸', 'Price response'); return { t: 'You neutralised it on price.', ok: true }; } },
      { l: '🙈 Ignore it', c: 0, h: 'Sales −15% for 8 days', def: true, run: () => { addMod('push', .85, 8, '🛰', 'Rival feature gap'); return { t: 'Merchants noticed the gap.', ok: false }; } }] }
);
{ const D = INCS.find(x => x.id === 'rival');
  D.opts = inc => { const m = RV().agg * DF().agg, p = pClamp(.72 - m * .13 + ((SIM.kpi.brand ?? 60) - 60) / 300); return [
    { l: '💸 Match the cuts', c: 0, h: 'Revenue per customer −8% for a week', run: () => { addMod('arpu', .92, 7, '💸', 'Matched ' + rvName() + '’s prices'); return { t: 'You held your ground, at a margin cost.', ok: true }; } },
    { l: '📣 Marketing blitz', c: 50, h: Math.round(p * 100) + '% holds ground · else sales −30%', run: () => { if (chance(p)) { kpiAdd('brand', 5); RV().agg = Math.max(.5, RV().agg - .1); return { t: `Your campaign out-shouted ${rvName()}. They backed off.`, ok: true }; } addMod('push', .7, 4, '🦈', rvName() + ' price war'); return { t: `${rvName()}’s price won the week.`, ok: false }; } },
    { l: '🧘 Hold price', c: 0, h: 'Sales −25% for 5 days', def: true, run: () => { addMod('push', .75, 5, '🦈', rvName() + ' price war'); kpiAdd('brand', 2); return { t: 'You kept margin; deals slipped away.', ok: false }; } }]; }; }

// ---- show the rival's mood in "Happening now" and in the Business goal card
{ const _nh = nowHTML; nowHTML = function () { const b = SIM.biz; if (!b || !b.build) return _nh(); const [ic, t] = rvMood(), row = `<div class="row sm"><span>${ic}</span><b style="flex:1">${esc(rvName())} ${t}</b><span class="mut">rival</span></div>`; const h = _nh();
  return h ? h.replace('<div class="sm mut" style="margin-bottom:3px">Happening now</div>', '<div class="sm mut" style="margin-bottom:3px">Happening now</div>' + row) : `<div class="card now"><div class="sm mut" style="margin-bottom:3px">Happening now</div>${row}</div>`; }; }

// ---- difficulty picker in the welcome and team screens
window.addEventListener("load", () => { const w = document.getElementById("welcome"), btn = w && w.querySelector("#wgo"); if (btn) btn.insertAdjacentHTML("beforebegin", `<div style="margin:0 0 12px;color:#C7D6EE">${diffRow()}</div>`); });
