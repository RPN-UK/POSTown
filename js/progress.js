// ===== One progression: nine chapters, one goal card. Replaces the tour, milestone chain, ladder and daily quests =====
const hiresN = () => SIM.agents.filter(a => a.def.hired && !a.gone && !a.leaving).length;
const builtN = () => RB().n + (SIM.biz.pl || 0) + (SIM.biz.tl || 0);
const building = () => builtN() > 0 || RB().proj.length > 0 || !!(SIM.biz.build && (SIM.biz.build.prod || SIM.biz.build.plat));
const goTab = t => { const b = document.querySelector(`#tabs [data-t=${t}]`); if (b) b.click(); if (document.body.classList.contains('m') && document.body.classList.contains('sh0')) { const h = document.getElementById('shh'); if (h) h.click(); } };
const cashR = n => () => { SIM.fin.cash += n; };
const openLab = () => { openPop('rnd'); setTimeout(() => { popEl().querySelectorAll('*').forEach(e => { if (e.scrollTop) e.scrollTop = 0; }); popEl().scrollTop = 0; const b = popEl().querySelector('[data-rnd^="sel:"]'); if (b) b.scrollIntoView({ block: 'center' }); }, 250); };
const openHire = () => { openPop('team'); setTimeout(() => { const h = [...popEl().querySelectorAll('h3')].find(x => x.textContent.trim() === 'Hire'); if (h) h.scrollIntoView({ block: 'start' }); }, 250); };

// every way to win customers, in one card with working buttons
function showLevers(target) {
  const need = Math.max(0, target - merchants()), net = engCalc().net, lead = PLAYS.find(x => x.id === 'lead'), callWait = ((SIM.biz.playCd || {}).lead || 0) - SIM.min, promoWait = SIM.biz.cd.acq, next = SIM.fin.mkt < 1.19 ? 1.2 : 0;
  const perDay = m => { const was = SIM.fin.mkt; SIM.fin.mkt = m; const v = engCalc().net; SIM.fin.mkt = was; return v; };
  if (typeof closePop === 'function') closePop(); const M = moment('party', {}), again = () => M.close(() => showLevers(target));
  M.say({ kicker: '🧰 Ways to win customers', title: need ? `${need.toLocaleString('en-GB')} to go` : 'Target reached', text: need ? `You are adding about <b>${Math.round(net)} a day</b> without doing anything: roughly ${net > 0 ? Math.ceil(need / net) : 'many'} days. These get you there sooner.` : 'Nothing more to do for this goal.', btns: [
    { l: '📞 Call a shop owner', h: callWait > 0 ? `ready in ${Math.ceil(callWait / 1440)}d` : `£${lead.c}k and 1 Focus · about 150 customers if your pitch fits`, ghost: callWait > 0, run: () => { if (callWait > 0) return; M.close(() => playPlay('lead')); } },
    { l: '🎁 Free-hardware promo', h: promoWait > 0 ? `ready in ${Math.ceil(promoWait)}d` : '£40k · about 130 customers now', ghost: promoWait > 0, run: () => { if (promoWait > 0) return; pullLever('acq'); again(); } }
  ].concat(next ? [{ l: `📣 Spend more on marketing (×${next})`, h: `slow burn: about ${Math.max(0, perDay(next) - net).toFixed(1)} more a day · +£${Math.round(FIN.mkt * (next - SIM.fin.mkt))}k a month`, run: () => { SIM.fin.mkt = next; toast('📣', 'Marketing turned up', `×${next}`); again(); } }] : [])
    .concat([{ l: 'Show where customers come from', ghost: 1, run: () => M.close(() => openPop('engine')) }, { l: 'Back to the town', ghost: 1, run: () => M.close() }]) });
}

// each goal: n = what to do, h = one line of why/how, ok = done test, b = button label, go = takes you there
const CHAPTERS = [
  { n: 'Open for business', r: '£50k cash', give: cashR(50), g: [
    { n: 'Win your first customers', h: 'A shop owner is waiting. Pick the right pitch and they join you. £20k.', ok: () => Object.keys(SIM.biz.playCd || {}).length > 0, b: 'Call now', go: () => playPlay('lead') },
    { n: 'Hire one specialist', h: 'Extra hands earn more than they cost. Pick one in the Team window.', ok: () => hiresN() >= 1, b: 'Open Team', go: openHire },
    { n: 'Start your first build', h: 'In the lab, press Sign off on a feature, then pick how big to build it.', ok: building, b: 'Open the lab', go: openLab }] },
  { n: 'First regulars', r: '+1 Focus a day', give: () => { JNY().cap++; }, g: [
    { n: 'Answer two decisions', h: 'Your team will ask for calls in the Inbox. They expire.', ok: () => (gm().stats.dec || 0) >= 2, b: 'Open Inbox', go: () => goTab('inbox') },
    { n: 'Reach 8,000 customers', h: 'Call shop owners, run a promo or spend more on marketing.', ok: () => merchants() >= 8000, p: () => `${merchants().toLocaleString('en-GB')} of 8,000`, b: 'Show my levers', go: () => showLevers(8000) },
    { n: 'Ship a product', h: 'Finish a build in the R&D Lab.', ok: () => builtN() >= 1, b: 'Open the lab', go: openLab }] },
  { n: 'On the map', r: '£80k cash', give: cashR(80), g: [
    { n: 'Reach 4.5% market share', h: 'Win faster than you lose. Watch the Customers number.', ok: () => SIM.share >= 4.5, p: () => `${SIM.share.toFixed(1)}% now`, b: 'Where customers come from', go: () => openPop('engine') },
    { n: 'Climb to #4', h: 'Pass the company above you.', ok: () => rankNow() <= 4, p: () => `#${rankNow()} now`, b: 'See the rivals', go: () => openPop('perf', 'mk') },
    { n: 'Have two specialists', h: 'Fill the gaps the top strip points out.', ok: () => hiresN() >= 2, b: 'Open Team', go: openHire }] },
  { n: 'Backed', r: '£60k and a sales boost', give: () => { SIM.fin.cash += 60; addMod('push', 1.04, 12, '🏁', 'Chapter momentum', 'good'); }, g: [
    { n: 'Close your Series A', h: 'Investors arrive at 15,000 customers.', ok: () => (SIM.biz.rounds || 0) >= 2, p: () => `${merchants().toLocaleString('en-GB')} of 15,000`, b: 'Show the numbers', go: () => openPop('engine') },
    { n: 'Ship two products', h: 'Each one lifts revenue per customer.', ok: () => builtN() >= 2, b: 'Open the lab', go: openLab }] },
  { n: 'Contender', r: 'Culture +4', give: () => kpiAdd('culture', 4), g: [
    { n: 'Reach 9% market share', h: 'Keep spend, price and service in balance.', ok: () => SIM.share >= 9, p: () => `${SIM.share.toFixed(1)}% now`, b: 'Where customers come from', go: () => openPop('engine') },
    { n: 'Climb to #3', h: 'Two companies left above you after this.', ok: () => rankNow() <= 3, p: () => `#${rankNow()} now`, b: 'See the rivals', go: () => openPop('perf', 'mk') },
    { n: 'Have four specialists', h: 'A bigger team does more.', ok: () => hiresN() >= 4, b: 'Open Team', go: openHire }] },
  { n: 'The challenger', r: '£150k and a free dev team', give: () => { SIM.fin.cash += 150; const R = RB(); R.teams = (R.teams || 0) + 1; }, g: [
    { n: 'Reach 25,000 customers', h: 'Protect the ones you have: watch churn.', ok: () => merchants() >= 25000, p: () => `${merchants().toLocaleString('en-GB')} now`, b: 'Show the numbers', go: () => openPop('engine') },
    { n: 'Climb to #2', h: 'Only the leader is left.', ok: () => rankNow() <= 2, p: () => `#${rankNow()} now`, b: 'See the rivals', go: () => openPop('perf', 'mk') }] },
  { n: 'Number one', r: '+1 Focus and a sales boost', give: () => { JNY().cap++; addMod('push', 1.05, 10, '👑', 'On top', 'good'); }, g: [
    { n: 'Take the top spot', h: 'Pass the market leader.', ok: () => rankNow() === 1, p: () => `#${rankNow()} now`, b: 'See the rivals', go: () => openPop('perf', 'mk') }] },
  { n: 'Clear water', r: '£100k cash', give: cashR(100), g: [
    { n: 'Lead by 2 points', h: 'That starts the 30-day clock.', ok: () => SIM.share - SIM.rival >= 2, p: () => `lead ${(SIM.share - SIM.rival).toFixed(1)}`, b: 'See the rivals', go: () => openPop('perf', 'mk') }] },
  { n: 'Thirty days', r: 'You win', give: () => { }, g: [
    { n: 'Hold #1 for 30 days', h: 'Keep the 2-point lead.', ok: () => !!SIM.flags.won || (SIM.flags.hold || 0) >= 30, p: () => `day ${Math.floor(SIM.flags.hold || 0)} of 30`, b: 'See the rivals', go: () => openPop('perf', 'mk') }] }
];

const PG = () => { const b = SIM.biz; if (!b.prog) b.prog = { n: 0, done: {}, fresh: 0, min: SIM.day() > 2 ? 1 : 0 }; return b.prog; };
const gKey = (c, i) => c + '.' + i;

function progTick() {
  const P = PG(), c = P.n, C = CHAPTERS[c]; if (!C) return;
  if (P.sinceN !== c) { P.sinceN = c; P.since = SIM.day(); }
  C.g.forEach((g, i) => { if (!P.done[gKey(c, i)] && g.ok()) { P.done[gKey(c, i)] = 1; P.flash = 1; sfx('coin'); } });
  if (C.g.every((g, i) => P.done[gKey(c, i)])) {
    C.give(); SIM.gov.conf = clamp(SIM.gov.conf + 5, 0, 100); headline('📖', `Chapter complete: ${C.n}`, true); sfx('win'); confetti(30);
    P.n++; P.fresh = c + 1; P.min = 0;
  }
}
// a save from before this update: tick off what is already true, without paying for it again
function progCatchUp() { const P = PG(); if (P.caught) return; P.caught = 1; if (SIM.day() <= 2) return; while (CHAPTERS[P.n] && CHAPTERS[P.n].g.every(g => g.ok())) P.n++; }

{ const st = document.createElement('style'); st.textContent = `
#coach{position:fixed;z-index:13;right:58px;bottom:80px;width:272px;background:rgba(13,34,62,.97);border:1px solid #ffd86a;border-radius:14px;color:#C7D6EE;font:13px/1.4 Poppins,'Segoe UI',system-ui,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.5)}
#coach button{font:inherit;cursor:pointer;border:0;background:none;color:#C7D6EE}#coach button:focus-visible{outline:3px solid #fff}
#coach .hd{display:flex;gap:8px;align-items:center;width:100%;min-height:40px;padding:6px 12px;text-align:left}
#coach .hd b{flex:1;color:#ffd86a;font-size:12px}#coach .dots{letter-spacing:2px;color:#ffd86a;font-size:11px}
#coach .bd{padding:0 12px 12px}#coach h4{margin:0 0 2px;color:#fff;font-size:15px}#coach p{margin:0 0 10px;font-size:12.5px}
#coach .go{display:block;width:100%;min-height:40px;background:#ffd86a;color:#0D223E;font-weight:700;border-radius:10px}
#coach .skip{display:block;width:100%;margin-top:6px;font-size:11px;text-decoration:underline;color:#9FC3FF;min-height:28px}
#coach .rw{margin-top:6px;font-size:11px;color:#9FC3FF;text-align:center}#coach .rw button{text-decoration:underline;color:#C7D6EE;padding:4px}
#coach.min{width:auto;border-radius:999px;bottom:130px}#coach.min .hd{min-height:36px}
#coach.flash{animation:cflash .9s ease-out 2}@keyframes cflash{40%{box-shadow:0 0 0 6px rgba(255,216,106,.45)}}
body.popopen #coach{display:none}
body.ch-early #kbar .kn{display:none!important}
#xp,#mchip,#tour{display:none!important}
body.m #coach,body.m #coach.min{left:8px;right:8px;width:auto;bottom:calc(var(--shh,92px) + 62px)}body.m #coach.min{right:auto}
body.m #coach p{margin-bottom:6px}
body.m.coach-open #toast,body.m.coach-open #ach{display:none!important}
body.coach-open #owner{visibility:hidden}
@media (orientation:landscape){body.m #coach{left:8px;right:auto;width:46vw;max-width:300px;bottom:58px}body.m #coach.min{width:auto}body.m #coach p,body.m #coach .rw{display:none}body.m #coach h4{margin-bottom:6px;font-size:13px}}`; document.head.appendChild(st); }

{ const el = document.createElement('div'); el.id = 'coach'; el.setAttribute('aria-live', 'polite'); el.style.display = 'none'; document.body.appendChild(el);
  el.addEventListener('click', e => { const t = e.target.closest('button'); if (!t) return; const P = PG(), C = CHAPTERS[P.n];
    if (t.dataset.co === 'min') { P.min = P.min ? 0 : 1; }
    else if (t.dataset.co === 'next') { P.fresh = 0; }
    else if (t.dataset.co === 'skip' && C) { const i = C.g.findIndex((g, k) => !P.done[gKey(P.n, k)]); if (i >= 0) { P.done[gKey(P.n, i)] = 1; P.since = SIM.day(); progTick(); } }
    else if (t.dataset.co === 'all') openPop('goals');
    else if (t.dataset.co === 'go' && C) { const i = C.g.findIndex((g, k) => !P.done[gKey(P.n, k)]); if (i >= 0) C.g[i].go(); if (document.body.classList.contains('m') || P.n >= 2) P.min = 1; }
    paint(); });
  const hidden = () => !SIM.biz || !SIM.biz.build || !SIM.biz.teamDone || SIM.over || (SIM.flags.ended && !SIM.flags.continued) || document.getElementById('ob') || document.querySelector('.jcard') || getComputedStyle(document.getElementById('welcome')).display !== 'none';
  function paint() {
    if (hidden()) { el.style.display = 'none'; document.body.classList.remove('coach-open', 'ch-early'); return; }
    progCatchUp(); progTick();
    const P = PG(), C = CHAPTERS[P.n];
    document.body.classList.toggle('ch-early', P.n < 2);
    if (!C && !P.fresh) { el.style.display = 'none'; document.body.classList.remove('coach-open'); return; }
    el.style.display = '';
    let h;
    if (P.fresh) { const D = CHAPTERS[P.fresh - 1]; h = `<div class="bd" style="padding-top:12px"><h4>✅ Chapter ${P.fresh}: ${D.n}</h4><p>Reward: <b style="color:#ffd86a">${D.r}</b></p><button class="go" data-co="next">${C ? `Next: ${C.n}` : 'Finish'}</button></div>`; }
    else { const done = C.g.filter((g, k) => P.done[gKey(P.n, k)]).length, g = C.g.find((x, k) => !P.done[gKey(P.n, k)]) || C.g[C.g.length - 1];
      h = `<button class="hd" data-co="min" aria-expanded="${!P.min}"><b>Chapter ${P.n + 1} · ${C.n}</b><span class="dots" aria-label="${done} of ${C.g.length} done">${C.g.map((x, k) => P.done[gKey(P.n, k)] ? '●' : '○').join('')}</span><span aria-hidden="true">${P.min ? '▴' : '▾'}</span></button>` +
        (P.min ? '' : `<div class="bd"><h4>${g.n}</h4><p>${g.h}${g.p ? ` <b style="color:#fff">${g.p()}</b>` : ''}</p><button class="go" data-co="go">${g.b}</button>${SIM.day() - (P.since ?? SIM.day()) >= 5 ? '<button class="skip" data-co="skip">Stuck? Skip this goal</button>' : ''}<div class="rw">Chapter reward: ${C.r} · <button data-co="all">all chapters</button></div></div>`); }
    el.classList.toggle('min', !P.fresh && !!P.min); document.body.classList.toggle('coach-open', !!P.fresh || !P.min);
    if (el._h !== h) { el.innerHTML = h; el._h = h; }
    if (P.flash) { P.flash = 0; el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); }
  }
  setInterval(() => { try { paint(); } catch (e) { console.warn('progress', e); } }, 600); }

// progress counts even when the screen is not redrawing
{ const _od = orgDaily; orgDaily = function () { _od(); try { const b = SIM.biz; if (b && b.build && b.teamDone && !SIM.over) { progCatchUp(); progTick(); } } catch (e) { console.warn('progress', e); } }; }

// ---- retire the overlapping systems (XP and honours still accumulate quietly, so old saves keep working)
milestoneTick = function () { };
milestoneHTML = function () { return ''; };
ladderCheck = function () { };
addXP = function (n, why) { const g = gm(); g.xp += n; g.log.unshift({ min: SIM.min, n, why }); if (g.log.length > 14) g.log.pop(); while (g.lvl < LEVELS.length * 3 && g.xp >= xpFor(g.lvl + 1)) g.lvl++; };
questTick = function () {
  const g = gm(); g.quests = [];
  ACH.forEach(([id, , , , fn]) => { if (!g.ach[id] && fn(g)) g.ach[id] = SIM.min; });
  if (g.rank != null && SIM.rank !== g.rank && SIM.day() > 1) toast(SIM.rank < g.rank ? '📈' : '📉', SIM.rank < g.rank ? `Up to #${SIM.rank}!` : `Slipped to #${SIM.rank}`, SIM.rank < g.rank ? 'You overtook a rival' : `${TOP().name} is pulling ahead`, SIM.rank < g.rank ? '' : 'bad');
  g.rank = SIM.rank;
};
UI.renderGoals = function (force) {
  const g = gm(), P = PG();
  const html = `<h3>📖 Chapters ${Math.min(P.n, CHAPTERS.length)}/${CHAPTERS.length}</h3>${CHAPTERS.map((C, c) => c < P.n ? `<div class="sm" style="margin:3px 0;opacity:.65">✅ ${c + 1}. ${C.n}</div>` : c === P.n ? `<div class="card"><b>▶ ${c + 1}. ${C.n}</b>${C.g.map((x, k) => `<div class="sm" style="margin-top:4px">${P.done[gKey(c, k)] ? '✓' : '○'} ${x.n} ${!P.done[gKey(c, k)] && x.p ? `<span class="mut">· ${x.p()}</span>` : ''}</div>`).join('')}<div class="sm mut" style="margin-top:6px">Reward: ${C.r}</div></div>` : `<div class="sm mut" style="margin:3px 0">○ ${c + 1}. ${C.n}</div>`).join('')}
  <details style="margin-top:10px"><summary>🏅 Honours ${Object.keys(g.ach).length}/${ACH.length}</summary><div class="ach-grid">${ACH.map(([id, ic, nm, ds]) => `<div class="ag ${g.ach[id] ? 'on' : ''}" title="${esc(nm + ': ' + ds)}"><i>${g.ach[id] ? ic : '🔒'}</i><b>${nm}</b><span class="sm mut">${ds}</span></div>`).join('')}</div></details>`;
  const b = document.getElementById('tabbody'); if (!force && b.dataset.k === html) return; const open = b.querySelector('details') && b.querySelector('details').open, st = b.scrollTop; b.innerHTML = html; b.dataset.k = html; if (open) b.querySelector('details').open = true; b.scrollTop = st; this._k = null;
};
