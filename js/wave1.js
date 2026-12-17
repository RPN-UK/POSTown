// ===== Wave 1: day-one fixes, a fair board, safe saving, clear numbers, phone readability, juice, share card =====

// ---------- 1. no dead ends on day one ----------
CHAPTERS[0].g[0].h = 'A shop owner is waiting. Pick the right pitch and they join you.';
function ensureDecisions() {
  if (SIM.decisions.some(x => x.status === 'open')) return;
  const J = JNY(), i = (J.nDil++ + 1) % DIL.length; J.lastDil = SIM.day(); addDecision('dilemma', { i });
}
CHAPTERS[1].g[0].go = () => { ensureDecisions(); goTab('inbox'); };
setInterval(() => { try { const b = SIM.biz; if (!b || !b.teamDone || window.QA || PG().n !== 1 || PG().done['1.0'] || stage() < 2 || document.querySelector('.jcard')) return;
  if ((b.seedDec || 0) < SIM.day()) { b.seedDec = SIM.day(); ensureDecisions(); } } catch (e) { } }, 1500);

// ---------- 6. a gentle first hire: three faces, one line each ----------
function gentleHire() {
  const b = SIM.biz; if (hiresN() >= 1) return openHire();
  if (!b.firstCands) b.firstCands = stShuffle(Object.keys(HIRE_ROLES)).slice(0, 3).map(k => makeCandidate(k));
  const M = moment('office', { look: b.firstCands[0].look, name: '' });
  M.say({ kicker: '👋 Your first specialist', title: 'Who joins you?', text: 'Extra hands earn more than they cost. You can hire more later.',
    btns: b.firstCands.map(c => { const T = HIRE_ROLES[c.roleKey]; return { l: `${c.name} · ${T.role}`, h: `${c.notes[0]} · ${T.focus} · £${c.sal}k a year`, run: () => M.close(() => { const r = hireCandidate(c); if (!r.ok) toast('⚠️', 'Could not hire', r.msg, 'bad'); else b.firstCands = null; }) }; })
      .concat([{ l: 'See everyone instead', ghost: 1, run: () => M.close(openHire) }, { l: 'Not now', ghost: 1, run: () => M.close() }]) });
}
CHAPTERS[0].g[1].go = gentleHire; CHAPTERS[0].g[1].h = 'Extra hands earn more than they cost. Pick one of three.'; CHAPTERS[0].g[1].b = 'Meet candidates';

// ---------- 2. a fair board, with a way back ----------
const PLAN_DAYS = 20;
const planTasks = P => [
  { n: `Grow to ${P.cust.toLocaleString('en-GB')} customers`, ok: () => merchants() >= P.cust, v: () => `${merchants().toLocaleString('en-GB')} now` },
  { n: 'Ship a product or hire a specialist', ok: () => builtN() + hiresN() > P.built, v: () => '' },
  { n: 'Make three sales moves (calls, raids, ad bids, pursuits)', ok: () => P.moves >= 3, v: () => `${Math.min(3, P.moves)} of 3` }
];
const improving = S => S.hist.length > 10 && S.v >= S.hist[S.hist.length - 11] + 3;
boardDaily = function () {
  const b = SIM.biz; if (!b || !b.build || !b.teamDone || SIM.over || SIM.flags.ended && !SIM.flags.continued) return;
  const S = BS(), was = bsGrade(S.v)[1], d = SIM.day(); S.v = boardScore(); S.hist.push(S.v); if (S.hist.length > 60) S.hist.shift();
  SIM.gov.conf = clamp(SIM.gov.conf + (S.v - SIM.gov.conf) * .04, 0, 100);
  const g = bsGrade(S.v); if (g[1] !== was && d > 10 && !window.QA) toast('🎩', `Board rating now ${g[1]}`, `${g[2]} · score ${S.v}`, BS_GRADES.indexOf(g) > BS_GRADES.findIndex(x => x[1] === was) ? 'bad' : '');
  const P = S.plan, profitable = SIM.fin.rate.ebitda > 0;
  if (P) {
    const done = planTasks(P).every(t => t.ok());
    if (S.v >= BS_LINE || done) { S.plan = null; S.grace = d + 30; headline('🎩', done ? 'You delivered the rescue plan. The board backs you.' : 'Your score is back above the line. The board stands down.', true); if (!window.QA) toast('🎩', 'The board stands down', done ? 'Rescue plan delivered' : 'Score recovered', 'big'); }
    else if (d >= P.due) { if (profitable && improving(S) && !P.ext) { P.due = d + 10; P.ext = 1; if (!window.QA) toast('🎩', 'Ten more days', 'You are profitable and improving, so the board is giving you longer.', ''); }
      else gameOver('The rescue plan ran out of time, and the board replaced you.'); }
  } else if (d > 45 && S.v < BS_LINE && d > (S.grace || 0) && !(profitable && improving(S))) {
    S.plan = { from: d, due: d + PLAN_DAYS, cust: Math.ceil(merchants() * 1.05 / 100) * 100, built: builtN() + hiresN(), moves: 0, ext: 0, fresh: 1 };
    headline('🎩', 'The board has set you a rescue plan', true);
  }
  S.low = 0;
};
{ const _fo = finOneOff; finOneOff = function (l, a) { const P = SIM.biz && SIM.biz.score && SIM.biz.score.plan; if (P && /^(Quick play|Campaign|Raid their|Outbid their|Poach their|Pursuit)/.test(l)) P.moves++; return _fo.apply(this, arguments); }; }
const planHTML = () => { const S = BS(), P = S.plan; if (!P) return ''; return `<div class="pl-box"><b>🆘 Rescue plan · ${Math.max(0, P.due - SIM.day())} days left</b><div class="sm">Do all three, or lift your score to ${BS_LINE}, and you keep the job.</div>${planTasks(P).map(t => `<div class="sm">${t.ok() ? '✅' : '⬜'} ${t.n} <span class="mut">${t.ok() ? '' : t.v()}</span></div>`).join('')}</div>`; };
POPS.board.html = () => planHTML() + boardHTML();
setInterval(() => { try { const b = SIM.biz; if (!b || !b.teamDone) return; const P = b.score && b.score.plan; document.body.classList.toggle('plan-on', !!P);
  if (!P || !P.fresh || window.QA || moBusy()) return; P.fresh = 0;
  const M = moment('board', {}); M.say({ kicker: '🎩 The board', title: 'Turn it round', text: `Your score is ${BS().v}, below the line of ${BS_LINE}. You have ${PLAN_DAYS} days.`, extra: planHTML(), btns: [{ l: 'I’m on it', run: () => M.close() }, { l: 'See the score', ghost: 1, run: () => M.close(() => openPop('board')) }] }); } catch (e) { console.warn('plan', e); } }, 1200);

// ---------- 3. never lose a minute ----------
function saveNow() {
  try { const w = document.getElementById('welcome'); if (!SIM.biz || !SIM.biz.teamDone || SIM.over || (w && getComputedStyle(w).display !== 'none')) return;
    SIM.biz.recap = { day: SIM.day(), m: merchants(), rank: rankNow(), cash: Math.round(SIM.fin.cash) }; autosave(); } catch (e) { console.warn('autosave', e); }
}
addEventListener('pagehide', saveNow);
document.addEventListener('visibilitychange', () => { if (document.hidden) saveNow(); });
setInterval(saveNow, 30000);
let resumedAt = 0;
{ const _ap = applySave; applySave = function (S) { _ap(S);
  // come back to the same moment, not to the next morning
  SIM.min = S.min; const h = S.min % 1440, night = h < HM(7) || h > HM(19);
  if (night) SIM.agents.forEach((a, i) => { a.offUntil = Math.floor(S.min / 1440) * 1440 + (h < HM(7) ? 0 : 1440) + HM(7, 15) + i * 5; });
  if (S.fin && S.fin.lastDay !== undefined) SIM.fin.lastDay = S.fin.lastDay;
  resumedAt = S.at || 0; }; }
setInterval(() => { try {
  if (!resumedAt || !SIM.biz || !SIM.biz.teamDone || moBusy()) return; const away = Date.now() - resumedAt, r = SIM.biz.recap; resumedAt = 0; if (away < 5 * 60000 || !r) return;
  const open = SIM.decisions.filter(d => d.status === 'open').length, raids = (SIM.biz.war && SIM.biz.war.attacks.length) || 0, C = CHAPTERS[PG().n], next = C && C.g.find((g, i) => !PG().done[gKey(PG().n, i)]);
  const M = moment('party', {}); M.say({ kicker: '📼 Previously in POStown', title: `Day ${r.day}, ${r.m.toLocaleString('en-GB')} customers, #${r.rank}`, text: `${fmtK(r.cash)} in the bank.${raids ? ` <b>${raids} rival attack${raids > 1 ? 's' : ''} under way.</b>` : ''}${open ? ` ${open} decision${open > 1 ? 's' : ''} waiting.` : ''}${next ? ` Next up: <b>${next.n}</b>.` : ''}`,
    btns: [{ l: 'Pick up where I left off', run: () => M.close() }] });
} catch (e) { console.warn('recap', e); } }, 900);
{ const i = document.getElementById('svInfo'); if (i) i.textContent = 'The company saves as you play and when you close the tab, and resumes at the same moment.'; }

// ---------- 4. one runway, and why a number moved ----------
{ const _ci = cashInfo; cashInfo = function () { const c = _ci(); c.months = c.op < 0 ? SIM.fin.cash / -c.op : Infinity; return c; }; }
{ const _fc = funnelCalc; funnelCalc = function () { const c = _fc(), e = SIM.fin.rate.ebitda; c.runway = e < 0 ? SIM.fin.cash / -e : 0; return c; }; }
{ const el = document.createElement('button'); el.id = 'why'; el.type = 'button'; el.style.display = 'none'; document.body.appendChild(el); el.onclick = () => openPop('engine');
  setInterval(() => { try {
    const k = document.getElementById('kbar'), p = document.getElementById('pop'); if (!SIM.biz || !SIM.biz.teamDone || window.QA || !k || document.body.classList.contains('m') || stage() < 2 || (p && !p.hidden) || document.querySelector('.jcard')) { el.style.display = 'none'; return; }
    const A = engCalc(), bits = [`marketing +${Math.round(A.push)}`, `word of mouth +${Math.round(A.ref)}`, `leaving −${Math.round(A.lost)}`];
    const raid = SIM.biz.war && SIM.biz.war.attacks.find(a => a.kind === 'raid'); if (raid) bits.push(`${esc(raid.name)} raid −${raid.rate}`);
    const mod = (SIM.biz.mods || []).filter(m => (m.k === 'push' || m.k === 'churn') && SIM.min < m.until).sort((a, b) => Math.abs(b.k === 'churn' ? b.v : b.v - 1) - Math.abs(a.k === 'churn' ? a.v : a.v - 1))[0];
    if (mod) bits.push(`${mod.kind === 'bad' ? '▼' : '▲'} ${esc(mod.label)}`);
    const h = `<b>Why customers move:</b> ${bits.join(' · ')}`; if (el._h !== h) { el.innerHTML = h; el._h = h; }
    const r = k.getBoundingClientRect(); el.style.display = 'block'; el.style.left = (r.left + r.width / 2) + 'px'; el.style.top = (r.bottom + 4) + 'px';
  } catch (e) { el.style.display = 'none'; } }, 800); }

// ---------- 7. wins you can see with the sound off ----------
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
function custTile() { return document.querySelector('#kbar .kt:nth-child(3)'); }
function burst(n) {
  const t = custTile(); if (!t || !t.offsetWidth) return; const r = t.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
  t.classList.remove('kt-up', 'kt-down'); void t.offsetWidth; t.classList.add(n > 0 ? 'kt-up' : 'kt-down');
  const tag = document.createElement('div'); tag.className = 'jz-tag ' + (n > 0 ? 'up' : 'dn'); tag.textContent = `${n > 0 ? '+' : ''}${n.toLocaleString('en-GB')} customers`; tag.style.left = x + 'px'; tag.style.top = (r.bottom + 6) + 'px'; document.body.appendChild(tag); setTimeout(() => tag.remove(), 2200);
  if (n <= 0 || calm()) return;
  for (let i = 0; i < Math.min(16, 6 + Math.round(n / 40)); i++) { const c = document.createElement('i'); c.className = 'jz-coin'; document.body.appendChild(c);
    const sx = innerWidth / 2 + rnd(-90, 90), sy = innerHeight * .55 + rnd(-50, 50);
    c.animate([{ transform: `translate(${sx}px,${sy}px) scale(1.3)`, opacity: 0 }, { opacity: 1, offset: .12 }, { transform: `translate(${x}px,${y}px) scale(.6)`, opacity: .9 }], { duration: 650 + i * 45, delay: i * 25, easing: 'cubic-bezier(.45,0,.55,1)', fill: 'both' }).onfinish = () => c.remove(); }
}
let lastM = null, owed = 0, shopsSeen = null;
setInterval(() => { try {
  if (!SIM.biz || !SIM.biz.teamDone || window.QA) { lastM = null; return; }
  const m = merchants(); if (lastM !== null && Math.abs(m - lastM) >= 40) owed += m - lastM; lastM = m;
  if (document.querySelector('.jcard')) return;
  if (owed) { burst(owed); owed = 0; }
  const L = moShops(); if (shopsSeen !== null && L.length > shopsSeen && UI.sc && UI.sc.add) L.slice(shopsSeen).forEach(s => { const p = moShopXY(s), c = UI.sc.add.circle(p.x, p.y - 20, 14, 0xffd24a, .85).setDepth(99999); UI.sc.tweens.add({ targets: c, scale: 7, alpha: 0, duration: 900, repeat: 1, onComplete: () => c.destroy() }); });
  shopsSeen = L.length;
} catch (e) { console.warn('juice', e); } }, 300);

// ---------- 8. a picture of your run to share ----------
function shareCanvas(kind, line) {
  const c = document.createElement('canvas'); c.width = 1200; c.height = 630; const x = c.getContext('2d'), F = finalScore(), g = bsGrade(F.v), px = (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
  const sky = x.createLinearGradient(0, 0, 0, 630); sky.addColorStop(0, '#120f2c'); sky.addColorStop(1, kind === 'lost' ? '#4a2030' : '#2a5a6a'); x.fillStyle = sky; x.fillRect(0, 0, 1200, 630);
  for (let i = 0; i < 90; i++) px((i * 397) % 1200, (i * 131) % 260, 4, 4, '#ffffff55');
  const lit = clamp(SIM.share / 30, .05, 1);
  for (let i = 0; i < 11; i++) { const bx = 20 + i * 108, h = 90 + ((i * 73) % 130); px(bx, 520 - h, 88, h, i % 2 ? '#2a2f5a' : '#33406e'); for (let r = 0; r < Math.floor(h / 30) - 1; r++) for (let q = 0; q < 3; q++) px(bx + 12 + q * 25, 534 - h + r * 28, 12, 14, ((i * 7 + r * 3 + q) % 10) / 10 < lit ? '#7be0d0' : '#141732'); }
  px(0, 520, 1200, 110, '#1c1a30'); for (let i = 0; i < 16; i++) px(i * 80 + 10, 560, 40, 6, '#ffd24a88');
  const T = (s, a, b, size, col, al = 'left') => { x.font = `700 ${size}px 'Pixelify Sans', monospace`; x.textAlign = al; x.fillStyle = col; x.fillText(s, a, b); };
  T('POStown', 50, 76, 54, '#7be0d0'); T(kind === 'won' ? 'Number one.' : kind === 'exit' ? 'Sold up.' : 'The till went quiet.', 50, 156, 62, '#ffffff'); T((line || '').slice(0, 74), 50, 200, 26, '#C7D6EE');
  [['DAY', SIM.day()], ['CUSTOMERS', merchants().toLocaleString('en-GB')], ['MARKET SHARE', SIM.share.toFixed(1) + '%'], ['SCORE', F.total.toLocaleString('en-GB')]].forEach(([l, v], i) => { const bx = 50 + i * 230; px(bx, 236, 214, 92, '#0d223ecc'); T(l, bx + 16, 264, 18, '#9FC3FF'); T(String(v), bx + 16, 308, 36, '#ffffff'); });
  px(1010, 40, 140, 140, '#0d223e'); T(g[1], 1080, 140, 96, F.v >= 68 ? '#7be07a' : F.v >= 40 ? '#ffd24a' : '#ff8a7a', 'center'); T('BOARD GRADE', 1080, 170, 15, '#9FC3FF', 'center');
  T('© 2026 Richard Pell-Nolan · POStown', 1176, 612, 18, '#ffffff99', 'right'); return c;
}
function shareShow(kind, line) {
  const c = shareCanvas(kind, line), el = document.createElement('div'); el.id = 'shr';
  el.innerHTML = '<div class="shr-box"><div class="shr-row"><button type="button" data-shr="copy">Copy image</button><button type="button" data-shr="save">Save image</button><button type="button" data-shr="close">Close</button></div><div class="sm" id="shrMsg"></div></div>';
  c.style.cssText = 'width:100%;height:auto;border-radius:10px;display:block'; el.firstElementChild.prepend(c); document.body.appendChild(el);
  el.onclick = e => { const b = e.target.closest('[data-shr]'); if (!b) return; const msg = el.querySelector('#shrMsg'), a = b.dataset.shr; if (a === 'close') return el.remove();
    c.toBlob(async blob => { if (a === 'copy') { try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]); msg.textContent = 'Copied. Paste it anywhere.'; } catch (err) { msg.textContent = 'Copying is blocked here. Use Save image.'; } }
      else { const u = URL.createObjectURL(blob), l = document.createElement('a'); l.href = u; l.download = 'postown-run.png'; l.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); msg.textContent = 'Saved as postown-run.png'; } }); };
}
function addShare(kind, line) {
  setTimeout(() => { const over = [...document.body.children].reverse().find(e => e.style && e.style.zIndex === '70' && e.id !== 'shr'); if (!over || over.querySelector('.shr-go')) return; const box = over.firstElementChild;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'shr-go'; b.textContent = '📸 Share your run'; b.onclick = () => shareShow(kind, line); box.appendChild(b); }, 250);
}
{ const _go = gameOver; gameOver = function (r) { const had = SIM.over; _go.apply(this, arguments); if (had) return;
  // a board sacking gets its own ending, not the out-of-cash one
  if (!/overdraft|Cash stayed/.test(r || '')) { const h = [...document.querySelectorAll('body > div h2')].filter(x => /ran out of cash/.test(x.textContent)).pop();
    if (h) { h.textContent = 'The board replaced you'; const p = h.nextElementSibling; if (p) { p.textContent = r; const t = p.nextElementSibling; if (t && t.classList.contains('sm')) t.textContent = 'Next time, press B to see what the board is measuring.'; } } }
  addShare('lost', r); }; }
{ const _er = endRun; endRun = function (k) { const had = SIM.flags.ended; _er.apply(this, arguments); if (!had) addShare(k === 'exit' ? 'exit' : 'won', k === 'exit' ? 'You sold the company.' : 'Thirty days at the top of the high street.'); }; }

// ---------- 9. tidy-up for visitors ----------
try { localStorage.removeItem('pt_key'); } catch (e) { }
addEventListener('load', () => { const sub = document.querySelector('#welcome .wl-sub'); if (sub && !sub.querySelector('.wl-note')) sub.insertAdjacentHTML('beforeend', '<span class="mut wl-note">All companies, people and figures are invented. Your game stays in this browser: no account, no tracking.</span><a class="wl-note" href="https://github.com/RPN-UK/POSTown/issues" target="_blank" rel="noopener">Send feedback</a>'); });

// ---------- 5. readable on a phone, and styles for the above ----------
{ const st = document.createElement('style'); st.textContent = `
body.m :is(.sm,small,.mut,.st-k,.ft,.dv,.role,.kbar){font-size:12px!important}
body.m #tabs button{font-size:12px!important}
html body.m #kbar .kl,html body.m #kbar .kd{font-size:12px!important;white-space:nowrap}
@media (max-width:520px) and (orientation:portrait){html body.m #kbar{display:grid!important;grid-template-columns:1fr 1fr!important}body.m.lv1 #kbar .kt:nth-child(3),body.m.lv2 #kbar .kt:nth-child(3){grid-column:1/-1}}
@media (max-width:520px) and (orientation:portrait){html body.m #bchip{top:188px}}
body.m #pdock{flex-wrap:wrap;max-width:calc(100vw - 16px);justify-content:flex-end}
.pl-box{border:1px solid #ff7a7a;background:rgba(255,122,122,.12);border-radius:10px;padding:10px;margin-bottom:10px;text-align:left}.pl-box b{color:#fff}
body.plan-on #bchip{border-color:#ff7a7a;background:#5a1824}body.plan-on #bchip::after{content:' · rescue plan'}
#why{position:fixed;z-index:9;transform:translateX(-50%);max-width:min(640px,60vw);border:1px solid var(--bd);border-radius:999px;background:rgba(13,18,30,.9);color:#C7D6EE;font:12px/1.4 'Segoe UI',system-ui,sans-serif;padding:3px 12px;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}body.lv1 #why{display:none!important}
.kt-up{animation:ktup 1s ease-out}.kt-down{animation:ktdn 1s ease-out}@keyframes ktup{30%{background:rgba(123,224,122,.55);transform:scale(1.12)}}@keyframes ktdn{20%,60%{background:rgba(255,122,122,.55)}40%{transform:translateX(-4px)}}
.jz-tag{position:fixed;z-index:48;transform:translateX(-50%);pointer-events:none;font:700 14px var(--px);padding:2px 10px;border-radius:999px;background:#0D223E;animation:jzt 2.2s ease-out forwards;white-space:nowrap}.jz-tag.up{color:#9cf09a;border:1px solid #7be07a}.jz-tag.dn{color:#ffab9e;border:1px solid #ff7a7a}@keyframes jzt{0%{opacity:0;margin-top:14px}12%,80%{opacity:1;margin-top:0}100%{opacity:0}}
.jz-coin{position:fixed;left:-6px;top:-6px;z-index:70;width:12px;height:12px;background:#ffd24a;border:2px solid #b8892f;border-radius:50%;pointer-events:none}
#shr{position:fixed;inset:0;z-index:80;background:rgba(8,6,16,.88);display:flex;align-items:center;justify-content:center;padding:12px}.shr-box{width:min(760px,100%)}.shr-row{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;justify-content:center}#shr button,.shr-go{font:600 14px 'Segoe UI',system-ui,sans-serif;cursor:pointer;border-radius:9px;min-height:44px;padding:8px 16px;border:1px solid #ffd86a;background:#ffd86a;color:#0D223E}.shr-go{width:100%;margin-top:10px}#shrMsg{text-align:center;color:#C7D6EE;margin-top:6px}
.wl-note{font-size:11px;max-width:320px;text-align:center;color:#8d86a8}a.wl-note{text-decoration:underline;color:#b9b2d6}
@media (prefers-reduced-motion:reduce){.kt-up,.kt-down,.jz-tag{animation-duration:.01s}}`; document.head.appendChild(st); }
