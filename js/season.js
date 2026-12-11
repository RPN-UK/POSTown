// ===== Market pop-up: seasonal calendar, customer segments, discount week, success stories, board votes, number pops =====
const MKS = () => { const b = SIM.biz; return b.mk || (b.mk = { focus: null, fUntil: 0, fCd: 0, prep: {}, prepped: 0, disc: 0, discCd: 0, tokens: 0, stories: 0, board: { won: 0, lost: 0 }, boardDay: 0, seen: {} }); };
const SEAS = [
  { id: 'bts', n: 'Back-to-School', ic: '🎒', start: 20, tip: 'New small businesses open for the term. More sign-ups.' },
  { id: 'tax', n: 'Tax Day', ic: '🧾', start: 40, tip: 'Owners are stressed and watching costs. Churn rises unless you staff support.' },
  { id: 'bf', n: 'Black Friday', ic: '🛍️', start: 55, tip: 'Huge trading volume. Great for sales, brutal for uptime if you are not ready.' },
  { id: 'xmas', n: 'Christmas', ic: '🎄', start: 85, tip: 'Hospitality peaks. More sign-ups and higher spend per customer.' }
];
const SEASON_LEN = 8, SEASON_WARN = 5;
const seasonDay = () => ((SIM.day() - 1) % 100) + 1;
function nextSeason() { const c = seasonDay(); let best = null; SEAS.forEach(s => { let d = s.start - c; if (d < -(SEASON_LEN - 1)) d += 100; if (!best || d < best.d) best = { s, d }; }); return best; }
function seasonFx(s, p) {
  const L = `Season: ${s.n}`;
  if (s.id === 'bf') { addMod('push', +(1.12 + .38 * p).toFixed(2), SEASON_LEN, s.ic, L, 'good'); if (p < 1) addMod('churn', +(.4 * (1 - p)).toFixed(2), SEASON_LEN, '🔥', 'Black Friday strain', 'bad'); }
  if (s.id === 'xmas') { addMod('push', +(1.1 + .1 * p).toFixed(2), SEASON_LEN, s.ic, L, 'good'); addMod('arpu', +(1.02 + .03 * p).toFixed(3), SEASON_LEN, '💷', 'Christmas spend', 'good'); }
  if (s.id === 'tax') { addMod('push', 1.06, SEASON_LEN, s.ic, L, 'good'); if (p < 1) addMod('churn', +(.4 * (1 - p)).toFixed(2), SEASON_LEN, '😓', 'Tax-day stress', 'bad'); }
  if (s.id === 'bts') addMod('push', +(1.1 + .15 * p).toFixed(2), SEASON_LEN, s.ic, L, 'good');
}
DK.season = {
  icon: '📅', title: d => `${d.ic} ${d.n} in ${SEASON_WARN} days`,
  body: d => `${d.tip} Prepare now or it hits you cold. A full prep (extra stock, support shifts) gets the whole boost.`,
  opts: d => [{ label: 'Full prep · £40k', hint: 'full boost, no strain', run: () => { if (SIM.fin.cash < 340) return 'Not enough cash headroom.'; finOneOff(`${d.n} prep`, 40); MKS().prep[d.id] = 1; MKS().prepped++; return 'Warehouse stocked, support rota set.'; } },
    { label: 'Light prep · £12k', hint: 'about half the boost', run: () => { if (SIM.fin.cash < 312) return 'Not enough cash headroom.'; finOneOff(`${d.n} prep`, 12); MKS().prep[d.id] = .5; MKS().prepped++; return 'Some extra cover arranged.'; } },
    { label: 'Ignore it', hint: 'small boost, plus strain', run: () => { MKS().prep[d.id] = 0; return 'You carry on as normal.'; } }],
  expire: d => { MKS().prep[d.id] = 0; }
};
const STORY_NAMES = [['Maria’s Bakery', 'doubled lunchtime covers'], ['Tony’s Barbers', 'cut no-shows by half'], ['Leaf & Bean Café', 'cleared queues at the till'], ['Patel Hardware', 'finally trusts its stock counts'], ['Nova Nails', 'fills its diary every week'], ['The Crown Inn', 'serves faster on quiz night']];
DK.story = {
  icon: '📰', title: d => `${d.n} ${d.t}`,
  body: d => `${d.n} has a great story to tell. Publishing it costs £8k, lifts brand, and earns you a case-study token to spend on sales and campaigns.`,
  opts: d => [{ label: 'Publish the case study · £8k', hint: '+3 brand, +1 token', run: () => { if (SIM.fin.cash < 308) return 'Not enough cash headroom.'; finOneOff('Case study', 8); kpiAdd('brand', 3); const m = MKS(); m.tokens = Math.min(5, m.tokens + 1); m.stories++; return 'Published. You now hold a case-study token.'; } },
    { label: 'Keep it quiet', hint: 'no cost', run: () => 'Maybe next time.' }], expire: d => { }
};
const BOARD_P = [
  { id: 'growth', n: 'Growth budget', d: 'Release £350k of reserves to accelerate sales.', ok: () => { SIM.fin.cash += 350; return '£350k released.'; } },
  { id: 'brand', n: 'Brand push', d: 'Sign off a brand campaign. Brand +6 and a sales lift for 10 days.', ok: () => { kpiAdd('brand', 6); addMod('push', 1.1, 10, '📣', 'Board-backed brand push', 'good'); return 'The campaign is a go.'; } },
  { id: 'hires', n: 'Hiring waiver', d: 'Waive agency fees on your next hires.', ok: () => { SIM.gov.freeFees = (SIM.gov.freeFees || 0) + 2; return 'Two free hire fees granted.'; } }
];
DK.board = {
  icon: '🎩', title: d => `Board vote: ${d.n}`,
  body: d => `${d.d} Board confidence is ${Math.round(SIM.gov.conf)}%. Lobby the directors first to improve your odds. Lose the vote and confidence drops.`,
  opts: d => { const odds = c => clamp(.2 + SIM.gov.conf / 100 * .75 + c, .1, .95), pc = x => Math.round(x * 100) + '%';
    const vote = (c, cost) => () => { if (cost) { if (SIM.fin.cash < cost + 300) return 'Not enough cash headroom.'; finOneOff('Board dinners', cost); } const m = MKS(), w = Math.random() < odds(c); if (w) { m.board.won++; SIM.gov.conf = clamp(SIM.gov.conf + 2, 0, 100); return 'Passed. ' + BOARD_P.find(p => p.id === d.id).ok(); } m.board.lost++; SIM.gov.conf = clamp(SIM.gov.conf - 8, 0, 100); return 'The board voted it down. Confidence −8.'; };
    return [{ label: 'Put it to a vote', hint: `about ${pc(odds(0))} to pass`, run: vote(0, 0) }, { label: 'Lobby first · £10k', hint: `about ${pc(odds(.2))} to pass`, run: vote(.2, 10) }, { label: 'Withdraw it', hint: 'no risk, no reward', run: () => 'Withdrawn.' }]; },
  expire: d => { SIM.gov.conf = clamp(SIM.gov.conf - 3, 0, 100); }
};

// ---- segments
const SEG = [
  { id: 'rest', n: 'Restaurants & cafés', ic: '🍽️', w: .5, feats: ['onboard', 'quick', 'split', 'aisup'], need: 'Fast table service, split bills, support' },
  { id: 'ret', n: 'Retail shops', ic: '🛒', w: .3, feats: ['market', 'insight', 'refer', 'aifc'], need: 'Stock insight, loyalty, forecasting' },
  { id: 'sal', n: 'Salons & services', ic: '💈', w: .2, feats: ['trial', 'lend', 'aicop', 'aiup'], need: 'Easy trials, cash-flow finance, copilot' }
];
const segFit = s => { const live = (SIM.biz.rnd && SIM.biz.rnd.live) || {}; return 1 + .06 * s.feats.filter(f => live[f]).length; };
function segMult() { const m = MKS(), f = m.focus && SIM.min < m.fUntil ? m.focus : null; let t = 0; SEG.forEach(s => { t += s.w * segFit(s) * (f ? (f === s.id ? 1.25 : .92) : 1); }); return clamp(t, .88, 1.15); }
{ const _mf = modF; modF = function (k) { const f = _mf(k); if (k === 'push' && SIM.biz && SIM.biz.build) return f * segMult(); return f; }; }

// ---- daily engine
{ const _od = orgDaily; orgDaily = function () { _od(); try { const b = SIM.biz; if (!b || !b.build) return; const m = MKS(), c = seasonDay(), d = SIM.day();
  SEAS.forEach(s => { if (c === ((s.start - SEASON_WARN - 1 + 100) % 100) + 1) { if (d > 3 || s.start - SEASON_WARN > 0) { const key = d + s.id; if (!m.seen[key]) { const sd = addDecision('season', { id: s.id, n: s.n, ic: s.ic, tip: s.tip }); if (sd) { m.seen[key] = 1; sd.expires = SIM.min + (SEASON_WARN + 1) * 1440; toast(s.ic, `${s.n} is coming`, 'Prepare in your Inbox'); } } } }
    if (c === s.start) { seasonFx(s, m.prep[s.id] ?? 0); toast(s.ic, `${s.n} has begun`, (m.prep[s.id] ?? 0) >= 1 ? 'You are ready for it' : (m.prep[s.id] ? 'Partly prepared' : 'You are not prepared')); confetti && m.prep[s.id] >= 1 && confetti(18); } });
  if (m.focus && SIM.min >= m.fUntil) { m.fCd = SIM.min + 3 * 1440; m.focus = null; toast('🎯', 'Segment focus ended', 'Pick another in 3 days'); }
  if (m.disc && SIM.min >= m.disc) { m.disc = 0; addMod('push', .85, 10, '📉', 'Discount hangover', 'bad'); addMod('churn', .6, 30, '🏷', 'Discount-won churn', 'bad'); toast('🏷', 'Discount week over', 'Expect a hangover'); }
  if ((SIM.kpi.nps ?? 60) >= 68 && m.stories < 8 && Math.random() < .08 && !SIM.decisions.some(x => x.kind === 'story' && x.status === 'open') && d > 8) { const s = STORY_NAMES[Math.floor(Math.random() * STORY_NAMES.length)]; addDecision('story', { n: s[0], t: s[1] }); }
  if (d >= 33 && d - m.boardDay >= 30 && !SIM.decisions.some(x => x.kind === 'board' && x.status === 'open')) { m.boardDay = d; const p = BOARD_P[Math.floor(Math.random() * BOARD_P.length)]; addDecision('board', { id: p.id, n: p.n, d: p.d }); toast('🎩', 'The board has a proposal', 'Open your Inbox'); }
} catch (e) { console.warn('season', e); } }; }

// ---- actions
function mkAct(a) { const m = MKS(), [k, v] = a.split(':');
  if (k === 'focus') { if (SIM.min < m.fCd || m.focus) return; m.focus = v; m.fUntil = SIM.min + 7 * 1440; sfx('coin'); toast('🎯', 'Segment focus set', SEG.find(s => s.id === v).n + ' for 7 days'); }
  if (k === 'disc') { if (m.disc || SIM.min < m.discCd) return; m.disc = SIM.min + 7 * 1440; m.discCd = SIM.min + 30 * 1440; addMod('push', 1.35, 7, '🏷', 'Discount week', 'good'); addMod('arpu', .9, 7, '💷', 'Discount pricing', 'bad'); toast('🏷', 'Discount week is live', '−10% revenue per customer, +35% sales'); }
  if (k === 'token') { if (m.tokens < 1) return; m.tokens--; if (v === 'push') addMod('push', 1.12, 6, '📰', 'Case-study sales', 'good'); else { kpiAdd('pipeline', 4); addMod('push', 1.05, 10, '🎯', 'Case-study demos', 'good'); } sfx('coin'); toast('📰', 'Case-study token spent', v === 'push' ? '+12% sales for 6 days' : 'Pipeline +4'); } }
{ const _bc = UI.bodyClick; UI.bodyClick = function (e) { const t = e.target.closest('[data-mk]'); if (t) { mkAct(t.dataset.mk); popRefresh && popRefresh(true); return; } return _bc.call(this, e); }; }

// ---- pop-up
function marketHTML() { const m = MKS(), ns = nextSeason(), fOn = m.focus && SIM.min < m.fUntil, fLeft = Math.ceil((m.fUntil - SIM.min) / 1440), cdLeft = Math.ceil((m.fCd - SIM.min) / 1440);
  const dLeft = m.disc ? Math.ceil((m.disc - SIM.min) / 1440) : 0, dcd = Math.ceil((m.discCd - SIM.min) / 1440);
  const calendar = SEAS.map(s => { const x = nextSeason(), c = seasonDay(); let d = s.start - c; if (d < -(SEASON_LEN - 1)) d += 100; const act = d <= 0 && d > -SEASON_LEN, pr = m.prep[s.id]; return `<div class="ptl"><span>${s.ic} ${s.n}</span><b>${act ? 'LIVE' : 'in ' + d + 'd'}</b><span class="sm mut">${d <= SEASON_WARN && !act && pr === undefined ? '⚠ Prepare now' : pr === 1 ? '✅ Full prep' : pr === .5 ? '🟡 Light prep' : s.tip.split('.')[0]}</span></div>`; }).join('');
  const segs = SEG.map(s => { const fit = segFit(s), on = fOn && m.focus === s.id, n = s.feats.filter(f => ((SIM.biz.rnd || {}).live || {})[f]).length; return `<div class="ptl" style="${on ? 'outline:2px solid #ffd24a' : ''}"><span>${s.ic} ${s.n} · ${Math.round(s.w * 100)}% of market</span><b>${fit.toFixed(2)}× fit</b><div class="sm mut">${s.need}. ${n}/4 R&amp;D features live.</div><button class="btn sm" data-mk="focus:${s.id}" ${fOn || cdLeft > 0 ? 'disabled' : ''}>${on ? `Focused · ${fLeft}d left` : 'Focus 7 days'}</button></div>`; }).join('');
  return `<div class="sm mut" style="margin-bottom:6px">Your market: three kinds of customer, a calendar of big dates, and levers to pull. Sales multiplier from segments now <b>×${segMult().toFixed(2)}</b>.</div>
<div class="mk-h">📅 Calendar <span class="sm mut">next: ${ns.s.n} in ${Math.max(0, ns.d)} days</span></div><div class="tiles4">${calendar}</div>
<div class="mk-h">🎯 Customer segments <span class="sm mut">${fOn ? '' : cdLeft > 0 ? `focus cooling down ${cdLeft}d` : 'pick one to focus: +25% there, −8% elsewhere'}</span></div><div class="tiles4">${segs}</div>
<div class="mk-h">🏷 Discount week</div><div class="sm mut" style="margin:4px 0">+35% sales for 7 days at −10% revenue per customer. Afterwards: a sales hangover (−15% for 10 days) and discount-won customers who churn more. Use it for a specific moment, not as a habit.</div>
<button class="btn" data-mk="disc:1" ${m.disc || dcd > 0 ? 'disabled' : ''}>${m.disc ? `Live · ${dLeft}d left` : dcd > 0 ? `Cooling down ${dcd}d` : 'Run a discount week'}</button>
<div class="mk-h">📰 Case-study tokens: ${m.tokens}/5 <span class="sm mut">${m.stories} published · earned when customers are happy (NPS 68+)</span></div><div style="margin-top:4px"><button class="btn sm" data-mk="token:push" ${m.tokens < 1 ? 'disabled' : ''}>Spend: +12% sales 6 days</button> <button class="btn sm" data-mk="token:demo" ${m.tokens < 1 ? 'disabled' : ''}>Spend: sales demos</button></div></div>
<div class="mk-h">🎩 Board</div><div class="sm mut"><span class="sm mut">confidence ${Math.round(SIM.gov.conf)}% · votes won ${m.board.won}, lost ${m.board.lost}. A proposal arrives each month in your Inbox.</span></div>`; }
POPS.market = { t: '🌍 Market & Seasons', key: 'k', html: () => marketHTML() };
{ const dk = document.getElementById('pdock'); if (dk && !dk.querySelector('[data-pd=market]')) { dk.insertAdjacentHTML('beforeend', '<button data-pd="market" title="Market and Seasons (K)" aria-label="Market and Seasons (K)">🌍</button>'); } }
document.addEventListener('click', e => { const b = e.target.closest('#pdock [data-pd=market]'); if (b) { e.stopPropagation(); if (pop && pop.id === 'market' && !popEl().hidden) closePop(); else openPop('market'); } }, true);

// ---- calendar chip
{ const st = document.createElement('style'); st.textContent = `#schip{position:fixed;left:50%;bottom:8px;transform:translateX(-50%);z-index:11;background:rgba(26,21,40,.9);border:1px solid rgba(255,255,255,.15);border-radius:999px;padding:3px 12px;font:11px "Segoe UI",system-ui,sans-serif;color:#f3ecff;cursor:pointer;white-space:nowrap}#schip.hot{border-color:#ffd24a;color:#ffd24a}body.m #schip{display:none}
.numpop{position:fixed;z-index:80;pointer-events:none;font:700 14px var(--px,monospace);color:#7be07a;text-shadow:0 1px 2px #000;animation:npop .9s ease-out forwards}.numpop.bad{color:#ff8a7a}@keyframes npop{from{opacity:1;transform:translateY(0)}to{opacity:0;transform:translateY(-26px)}}`; document.head.appendChild(st);
  const chip = document.createElement('div'); chip.id = 'schip'; chip.addEventListener('click', () => openPop('market')); document.body.appendChild(chip);
  setInterval(() => { try { if (!SIM.biz || !SIM.biz.build) { chip.style.display = 'none'; return; } chip.style.display = ''; const n = nextSeason(), act = n.d <= 0; chip.className = act || n.d <= SEASON_WARN ? 'hot' : ''; chip.textContent = act ? `${n.s.ic} ${n.s.n} is live` : `${n.s.ic} ${n.s.n} in ${n.d}d`; } catch (e) { } }, 1000); }

// ---- number pops
function numPop(el, text, bad) { try { if (!el) return; const r = el.getBoundingClientRect(); if (!r.width) return; const d = document.createElement('div'); d.className = 'numpop' + (bad ? ' bad' : ''); d.textContent = text; d.style.left = (r.left + r.width / 2 - 20) + 'px'; d.style.top = (r.top + 4) + 'px'; document.body.appendChild(d); setTimeout(() => d.remove(), 950); } catch (e) { } }
{ const _x = addXP; addXP = function (n, why) { const r = _x(n, why); if (n >= 10) numPop(document.getElementById('xp'), '+' + n + ' XP'); return r; }; }
{ const _f = finOneOff; finOneOff = function (l, a) { const r = _f(l, a); if (Math.abs(a) >= 5) numPop(document.getElementById('biz'), (a > 0 ? '−£' : '+£') + Math.abs(Math.round(a)) + 'k', a > 0); return r; }; }
ACH.push(['seas1', '🎄', 'Festive Operator', 'Fully prepare for a seasonal peak', () => SIM.biz && SIM.biz.mk && Object.values(SIM.biz.mk.prep).some(v => v === 1), 90], ['board3', '🎩', 'Boardroom Brawler', 'Win 3 board votes', () => SIM.biz && SIM.biz.mk && SIM.biz.mk.board.won >= 3, 120], ['story3', '📰', 'Storyteller', 'Publish 3 customer case studies', () => SIM.biz && SIM.biz.mk && SIM.biz.mk.stories >= 3, 100]);
