// ===== Board score: how well you are tracking against the plan. It moves board confidence and decides your ending =====
const BS = () => { const b = SIM.biz; return b.score || (b.score = { v: 60, hist: [], low: 0, warned: 0 }); };
const lerpT = (a, z, t) => a + (z - a) * t;
const under = (v, tgt) => clamp(v / Math.max(1e-6, tgt), 0, 1);
// each line: name, weight, today's value, today's target, 0..1 how close, and how to print it
function boardLines() {
  const d = SIM.day(), t = clamp((d - 1) / 100, 0, 1.6), R = finRates(), rev = Object.values(R).reduce((s, x) => s + x.rev, 0), margin = SIM.fin.rate.rev ? SIM.fin.rate.ebitda / SIM.fin.rate.rev : 0, churn = churnM(), m = merchants(), acc = SIM.biz.heroes ? heroesWon().length : 0, accT = clamp((d - 15) / 70, 0, 1) * 3;
  const L = (n, w, v, tg, s, f) => ({ n, w, v, tg, s: clamp(s, 0, 1), f });
  const num = x => Math.round(x).toLocaleString('en-GB'), pc = x => `${(+x).toFixed(1)}%`;
  return [
    L('Customers', 24, m, lerpT(7800, 50000, t), under(m, lerpT(7800, 50000, t)) ** 2, num),
    L('Market share', 23, SIM.share, lerpT(3.8, 24, t), under(SIM.share, lerpT(3.8, 24, t)) ** 2, pc),
    L('Revenue a month', 14, rev, lerpT(1000, 7000, t), under(rev, lerpT(1000, 7000, t)) ** 2, fmtK),
    L('Profit margin', 4, margin * 100, 10, (margin + .15) / .25, pc),
    L('Cash in bank', 4, SIM.fin.cash, 1500, under(SIM.fin.cash, 1500), fmtK),
    L('Payments attach', 12, SIM.biz.pay * 100, Math.min(55, lerpT(32, 55, t)), under(SIM.biz.pay * 100, Math.min(55, lerpT(32, 55, t))), pc),
    L('Retention score', 4, SIM.kpi.nps ?? 60, 80, under(SIM.kpi.nps ?? 60, 80), num),
    L('Monthly churn (lower is better)', 4, churn, 2.2, (6 - churn) / 3.8, pc),
    L('Hero customers', 7, acc, accT, accT < .5 ? 1 : acc / accT, x => (+x).toFixed(accT === x ? 1 : 0)),
    L('Team culture', 4, SIM.kpi.culture ?? 60, 80, under(SIM.kpi.culture ?? 60, 80), num)
  ];
}
const BS_LINE = 52;
const boardScore = () => Math.round(boardLines().reduce((s, l) => s + l.w * l.s, 0));
const BS_GRADES = [[90, 'S', 'Extraordinary'], [80, 'A', 'Ahead of plan'], [68, 'B', 'On track'], [55, 'C', 'Slipping'], [40, 'D', 'Behind'], [0, 'E', 'In danger']];
const bsGrade = v => BS_GRADES.find(g => v >= g[0]);
function boardDaily() {
  const b = SIM.biz; if (!b || !b.build || !b.teamDone || SIM.over || SIM.flags.ended) return; const S = BS(), was = bsGrade(S.v)[1]; S.v = boardScore(); S.hist.push(S.v); if (S.hist.length > 60) S.hist.shift();
  SIM.gov.conf = clamp(SIM.gov.conf + (S.v - SIM.gov.conf) * .04, 0, 100);
  const g = bsGrade(S.v); if (g[1] !== was && SIM.day() > 10 && !window.QA) toast('🎩', `Board rating now ${g[1]}`, `${g[2]} · score ${S.v}`, BS_GRADES.indexOf(g) > BS_GRADES.findIndex(x => x[1] === was) ? 'bad' : '');
  // a board that sees you badly off plan for too long will replace you
  if (SIM.day() > 45 && S.v < BS_LINE) { S.low++; if (S.low === 8 || S.low === 16) { headline('🎩', `The board is losing patience: ${20 - S.low} days to lift your score above ${BS_LINE}`, true); if (!window.QA) toast('🎩', 'The board is losing patience', `Lift your score above ${BS_LINE} within ${20 - S.low} days`, 'bad'); } if (S.low >= 20) gameOver(`Your board score stayed below ${BS_LINE} for twenty days, and the board replaced you.`); }
  else S.low = Math.max(0, S.low - 2);
}
{ const _od = orgDaily; orgDaily = function () { _od(); try { boardDaily(); } catch (e) { console.warn('board', e); } }; }

function boardHTML() {
  const L = boardLines(), v = boardScore(), g = bsGrade(v), H = BS().hist;
  const spark = H.length > 1 ? `<svg viewBox="0 0 200 40" width="100%" height="40" preserveAspectRatio="none"><polyline fill="none" stroke="#7be0d0" stroke-width="2" points="${H.map((x, i) => `${(i / (H.length - 1) * 200).toFixed(1)},${(38 - x * .36).toFixed(1)}`).join(' ')}"/></svg>` : '';
  return `<div class="bd-top"><div class="bd-g g${SIM.day() < 10 ? 'B' : g[1]}">${SIM.day() < 10 ? '–' : g[1]}</div><div style="flex:1"><b style="font-size:20px">${v} / 100</b> · ${SIM.day() < 10 ? 'Too early to grade' : g[2]}<div class="sm mut">Measured against where the board wants you to be on day ${SIM.day()}. It moves board confidence, decides your ending, and below ${BS_LINE} for 20 days (after day 45) costs you the job.</div>${spark}</div></div>
  ${L.map(l => `<div class="bd-l"><span>${l.n}</span><div class="bd-bar"><i style="width:${l.s * 100}%;background:${l.s >= .9 ? '#7be07a' : l.s >= .65 ? '#ffd24a' : '#ff7a7a'}"></i></div><span class="sm">${l.f(l.v)} <span class="mut">/ ${l.f(l.tg)}</span></span><b>${Math.round(l.w * l.s)}<small>/${l.w}</small></b></div>`).join('')}`;
}
POPS.board = { t: '🎩 Board score', key: 'b', html: boardHTML };
{ const dk = document.getElementById('pdock'); if (dk && !dk.querySelector('[data-pd=board]')) dk.insertAdjacentHTML('beforeend', '<button data-pd="board" title="Board score (B)" aria-label="Board score (B)">🎩</button>'); }
{ const el = document.createElement('button'); el.id = 'bchip'; el.type = 'button'; el.style.display = 'none'; document.body.appendChild(el); el.onclick = () => openPop('board');
  setInterval(() => { try { if (!SIM.biz || !SIM.biz.teamDone) { el.style.display = 'none'; return; } const v = boardScore(), g = bsGrade(v), h = SIM.day() < 10 ? `🎩 Board ${v}` : `🎩 Board <b class="g${g[1]}">${g[1]}</b> ${v}`; if (el._h !== h) { el.innerHTML = h; el._h = h; } el.style.display = ''; } catch (e) { console.warn('board chip', e); } }, 1500); }

// ---------- the ending: a final ranking against the other founders ----------
function finalScore() { const v = boardScore(), acc = heroesWon().length, speed = SIM.flags.won ? clamp(Math.round((200 - SIM.day()) / 4), 0, 30) : 0, own = Math.round(SIM.gov.own / 10); return { v, acc, speed, own, total: v * 8 + acc * 40 + speed * 4 + own * 8 + (SIM.flags.won ? 200 : 0) }; }
const BOARD_PEERS = [['Marcus Vale, Titan POS', 1150], ['Zara Quill, Flux', 980], ['Dev Okafor, Nimbus Pay', 860], ['Priya Nand, Brightline', 740], ['Sam Ortiz, Stackr', 610], ['Jo Fenn, PocketTill', 470]];
function finalHTML() {
  const F = finalScore(), g = bsGrade(F.v), rows = BOARD_PEERS.concat([['You', F.total]]).sort((a, b) => b[1] - a[1]), rank = rows.findIndex(r => r[0] === 'You') + 1;
  return `<div style="margin:12px 0;text-align:left;border:1px solid rgba(255,216,106,.5);border-radius:12px;padding:10px 12px"><div class="bd-top"><div class="bd-g g${g[1]}">${g[1]}</div><div><b style="font-size:18px;color:#fff">Final score ${F.total.toLocaleString('en-GB')}</b><div class="sm">Founder ranking: #${rank} of ${rows.length}</div></div></div>
  <div class="sm" style="margin:6px 0">Board score ${F.v} × 8 · ${F.acc} hero customers × 40 · ownership ${F.own} × 8${SIM.flags.won ? ` · won +200 · speed ${F.speed} × 4` : ''}</div>${rows.map((r, i) => `<div class="sm" style="${r[0] === 'You' ? 'color:#ffd86a;font-weight:700' : ''}">${i + 1}. ${r[0]} — ${r[1].toLocaleString('en-GB')}</div>`).join('')}</div>`;
}
{ const _rs = runStats; runStats = function () { let h = ''; try { h = finalHTML(); } catch (e) { console.warn('final', e); } return h + _rs(); }; }

{ const st = document.createElement('style'); st.textContent = `
#bchip{position:fixed;bottom:8px;left:calc(50% + 72px);z-index:11;background:rgba(26,21,40,.92);border:1px solid #ffd86a;border-radius:999px;padding:3px 12px;font:11px "Segoe UI",system-ui,sans-serif;color:#f3ecff;cursor:pointer;white-space:nowrap}body.m #bchip{left:auto;right:8px;bottom:auto;top:130px;z-index:9}
.bd-top{display:flex;gap:12px;align-items:center;margin-bottom:8px}.bd-g{width:54px;height:54px;border-radius:14px;display:flex;align-items:center;justify-content:center;font:700 30px var(--px);background:rgba(255,255,255,.08);flex:none}
body.m #owner{bottom:calc(var(--shh,92px) + 104px)!important}
.gS,.gA{color:#7be07a}.gB{color:#9fe0d0}.gC{color:#ffd24a}.gD,.gE{color:#ff8a7a}
.bd-l{display:grid;grid-template-columns:minmax(110px,1.3fr) 1fr minmax(96px,1fr) 46px;gap:8px;align-items:center;padding:5px 0;border-bottom:1px solid rgba(255,255,255,.07)}.bd-bar{height:8px;border-radius:4px;background:rgba(255,255,255,.1);overflow:hidden}.bd-bar i{display:block;height:100%}.bd-l b{text-align:right}.bd-l small{opacity:.6}`; document.head.appendChild(st); }
