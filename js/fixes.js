// ===== Review fixes: saved streak, prepay clawback, debt pressure, UI polish, Vale hook, "why" digest, board deadline =====
{ const st = document.createElement('style'); st.textContent = `
#pop .ptl{display:flex;flex-direction:column;gap:3px}#pop .ptl>span:first-child{font-weight:600;font-size:13px}#pop .ptl b{display:block;font:700 14px var(--px);color:#ffd86a}#pop .ptl .btn{margin-top:4px;align-self:flex-start}
#pop .mk-h{border-top:1px solid rgba(255,255,255,.1);margin:14px 0 6px;padding-top:10px;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:#9FC3FF;font-weight:600}#pop .mk-h .sm{text-transform:none;letter-spacing:0;font-weight:400}
#pop .mut,#pop .sm.mut{color:#b4aec9}
body.m #toast{bottom:calc(var(--shh) + 92px);pointer-events:none;max-width:90vw}body.m #tabs{padding-bottom:max(4px,env(safe-area-inset-bottom))}body.m #tabs button{line-height:1.15;min-height:50px}
#pop .btn[disabled]{opacity:.5}`; document.head.appendChild(st); }
{ const _t = document.getElementById('toast'); if (_t) _t.style.pointerEvents = 'none'; }

// ---- saved streak: hold, won, ended etc. ride inside SIM.biz
{ const _as = autosave; autosave = function () { try { if (SIM.biz && SIM.flags) SIM.biz.fs = { hold: SIM.flags.hold || 0, won: SIM.flags.won || 0, ended: SIM.flags.ended || 0, passed: SIM.flags.passed || 0 }; } catch (e) { } return _as.apply(this, arguments); }; }
{ let n = 0; const iv = setInterval(() => { try { if (++n > 40) return clearInterval(iv); const b = SIM.biz; if (b && b.fs && SIM.flags && !SIM._fsDone && SIM.min > 0) { SIM._fsDone = 1; if ((SIM.flags.hold || 0) < b.fs.hold) SIM.flags.hold = b.fs.hold; ['won', 'ended', 'passed'].forEach(k => { if (b.fs[k]) SIM.flags[k] = 1; }); clearInterval(iv); } } catch (e) { } }, 500); }

// ---- focus is refunded when an incident response could not go ahead
{ const _ri = resolveInc; resolveInc = function (i, force) { const b = SIM.biz, J = b && b.jny, inc = b && b.inc, s0 = J ? { p: J.pts, k: J.bank } : null, l0 = inc ? inc.lossF : 0; const r = _ri(i, force); try { if (J && inc && b.inc === inc && s0 && (J.pts < s0.p || J.bank < s0.k)) { J.pts = s0.p; J.bank = s0.k; inc.lossF = l0; } } catch (e) { } return r; }; }

// ---- daily: prepay is taken back from income, heavy debt weighs on investor confidence
{ const _od = orgDaily; orgDaily = function () { _od(); try { const b = SIM.biz; if (!b || !b.build || !b.teamDone) return; const E = ECO();
  if (E.claw && E.claw.left > 0) { const p = Math.min(E.claw.per, E.claw.left); SIM.fin.cash -= p; E.claw.left -= p; if (E.claw.left < .5) { E.claw = null; SIM.fin.ledger.unshift({ min: SIM.min, label: 'Prepaid contracts fully earned out', amt: 0 }); } }
  const L = LN(), lim = loanLimit(); if (L.bal > 0 && L.bal / lim > .85) SIM.gov.conf = Math.max(0, SIM.gov.conf - .3);
  whyDaily(); deadlineTick(); } catch (e) { console.warn('fixes', e); } }; }

// ---- "why did that happen": the factors behind sales, a morning digest and rank-change causes
function whyFactors() { const b = SIM.biz, out = []; ((b && b.mods) || []).forEach(m => { if (m.k === 'push' && SIM.min < m.until) out.push({ l: `${m.icon || ''} ${m.label}`, v: m.v }); });
  try { const s = segMult(); if (Math.abs(s - 1) > .01) out.push({ l: '🎯 Customer segments', v: s }); } catch (e) { } try { const d = DF().push; if (d && Math.abs(d - 1) > .02) out.push({ l: '⚙️ Difficulty setting', v: d }); } catch (e) { } return out; }
function whyDaily() { const b = SIM.biz, W = b.why || (b.why = { sh: SIM.share, rk: rankNow(), d: SIM.day() }); if (W.d === SIM.day()) return; const dS = SIM.share - W.sh, rk = rankNow(), f = whyFactors();
  const up = f.filter(x => x.v > 1.01).sort((a, c) => c.v - a.v).slice(0, 2), dn = f.filter(x => x.v < .99).sort((a, c) => a.v - c.v).slice(0, 2), fmt = x => `${x.l} ×${x.v.toFixed(2)}`;
  if (SIM.day() > 2) { const bits = [up.length ? 'Helping: ' + up.map(fmt).join(', ') : '', dn.length ? 'Hurting: ' + dn.map(fmt).join(', ') : ''].filter(Boolean).join(' · ');
    emit('work', '🔎', `Yesterday: share ${dS >= 0 ? '+' : ''}${dS.toFixed(2)} pts (now ${SIM.share.toFixed(1)}%).${bits ? ' ' + bits + '.' : ''}`, [], null, {});
    if (rk !== W.rk) emit('work', rk < W.rk ? '📈' : '📉', `Rank ${rk < W.rk ? 'up' : 'down'}: #${W.rk} → #${rk}.${(rk < W.rk ? up : dn).length ? ' Main reason: ' + (rk < W.rk ? up : dn).map(fmt).join(', ') : ''}`, [], null, { big: true }); }
  W.sh = SIM.share; W.rk = rk; W.d = SIM.day(); }
{ const _mh = marketHTML; marketHTML = function () { const f = whyFactors(), rows = f.length ? f.map(x => `<div class="sm" style="margin:2px 0;display:flex;gap:8px"><span style="flex:1">${x.l}</span><b style="font-variant-numeric:tabular-nums;color:${x.v >= 1 ? '#7be07a' : '#ff8a7a'}">×${x.v.toFixed(2)}</b></div>`).join('') : '<div class="sm mut">Nothing special is acting on your sales right now.</div>';
  return _mh() + `<div class="mk-h">🔎 What is moving your sales <span class="sm mut">every active boost and drag</span></div>${rows}` + deadlineHTML(); }; } POPS.market.html = () => marketHTML();

// ---- Chapter 1 hook: Titan turns up in the café on day 3
BEATS.unshift({ id: 'welcome', d: 3, ok: () => true, ic: '🕴️', k: 'A stranger in the café', t: 'Someone is watching your tills',
  x: () => 'A man in a very good suit has been nursing one coffee for an hour, watching your screens. His lanyard says TITAN POS. “Just a customer,” he says, smiling. Everyone in the café has stopped talking.',
  o: [{ l: 'Give him a demo and a coffee', h: 'Brand +2. He leaves with notes, and Titan learns your name.', run: () => { kpiAdd('brand', 2); SF().spy = 'demo'; headline('🦈', 'Marcus Vale on a new rival: “Cute. Let me know when it scales.”', false); return 'He nods, writes something down and leaves.'; } },
    { l: 'Show him the door', h: 'Culture +2. The team loves it.', safe: 1, run: () => { kpiAdd('culture', 2); SF().spy = 'door'; headline('🦈', 'A Titan rep was escorted out of a café in town. Vale is said to be “amused”.', false); return 'The café applauds.'; } },
    { l: 'Hand him a decoy roadmap', h: '60% Titan wastes effort (sales +8% for 6 days). 40% nothing happens.', run: () => { SF().spy = 'decoy'; if (Math.random() < .6) { addMod('push', 1.08, 6, '🎭', 'Titan chased the decoy', 'good'); return 'Titan spends a week building the wrong thing.'; } return 'He pockets it without a word.'; } }] });
{ const _lb = leftBehind; leftBehind = function () { let h = _lb(); const f = SF(); const s = f.spy === 'decoy' ? 'You fed Titan a decoy roadmap on day three.' : f.spy === 'door' ? 'You showed a Titan rep the door on day three.' : f.spy === 'demo' ? 'You gave Titan’s scout a demo, on day three.' : ''; if (s) h = `<li>${s}</li>` + h; if (f.deadline && f.deadline.done) h += `<li>${f.deadline.done === 2 ? 'You missed Margaret’s deadline and bought yourself ten more days.' : 'You met Margaret’s cash deadline.'}</li>`; return h; }; }

// ---- Margaret's deadline is real: net cash £800k by day 60, one ten-day extension, then the board takes the keys
const DL_CASH = 800;
function netCash() { return SIM.fin.cash - (typeof debtNow === 'function' ? debtNow() : 0); }
function deadlineHTML() { const D = SIM.biz.story && SIM.biz.story.f.deadline; if (!D) return ''; const d = SIM.day(), tgt = D.ext ? 70 : 60, left = tgt - d, net = Math.round(netCash());
  return `<div class="mk-h">🎩 Margaret’s deadline <span class="sm mut">net cash after debt</span></div><div class="sm">${D.done ? 'Done: you met it.' : `Need <b>${fmtK(DL_CASH)}</b> by day ${tgt}${D.ext ? ' (last chance)' : ''}. You have <b style="color:${net >= DL_CASH ? '#7be07a' : '#ff8a7a'}">${fmtK(net)}</b>. ${left > 0 ? left + ' days left.' : 'Today.'}`}</div>`; }
function deadlineTick() { const S = STY(), f = S.f, d = SIM.day(); if (!S.fired.board) return; if (!f.deadline) f.deadline = { ext: 0, done: 0 }; const D = f.deadline; if (D.done || SIM.over || SIM.flags.ended) return; const net = netCash();
  if (!D.ext && d >= 45 && d < 60 && net >= DL_CASH) { D.done = 1; SIM.gov.conf = clamp(SIM.gov.conf + 3, 0, 100); toast('🎩', 'Margaret nods', `Deadline met early: ${fmtK(Math.round(net))} net cash. Confidence +3`, 'big'); try { addXP(100, 'Beat the deadline'); } catch (e) { } return; }
  if (D.ext ? false : d >= 60) { if (net >= DL_CASH) { D.done = 1; SIM.gov.conf = clamp(SIM.gov.conf + 3, 0, 100); toast('🎩', 'Margaret nods', `Deadline met: ${fmtK(Math.round(net))} net cash. Confidence +3`, 'big'); try { addXP(100, 'Beat the deadline'); } catch (e) { } return; }
    D.ext = 1; SIM.gov.conf = clamp(SIM.gov.conf - 8, 0, 100); storyCard({ ic: '🎩', kicker: 'Chapter 3 · The deadline', title: 'Margaret gives you ten more days', text: `“I asked for ${fmtK(DL_CASH)} in cash by now. You have ${fmtK(Math.round(net))} after debt. Ten days. Then I take the keys.” Confidence drops 8 points.`, opts: [{ l: 'Understood', h: 'Get net cash above ' + fmtK(DL_CASH) + ' by day 70: sell, prepay, repay debt, or cut costs.', safe: 1, run: () => '' }] }); return; }
  if (D.ext && net >= DL_CASH) { D.done = 2; SIM.gov.conf = clamp(SIM.gov.conf + 2, 0, 100); toast('🎩', 'Just in time', 'Margaret lowers her pen.', 'big'); return; }
  if (D.ext && d >= 70) { storyEnding('keys'); return; }
  if (!D.ext && (d === 45 || d === 55) && net < DL_CASH * 1.4) { headline('🎩', `Margaret’s deadline: ${fmtK(DL_CASH)} net cash by day 60. You have ${fmtK(Math.round(net))}.`, true); }
  if (!D.ext && d === 58 && net < DL_CASH) toast('🎩', 'Two days to the deadline', `Net cash ${fmtK(Math.round(net))}, need ${fmtK(DL_CASH)}`, 'bad'); }
{ const _eo = endingOf; endingOf = function (kind, val) { if (kind === 'keys') return { n: 'The board takes the keys', ic: '🗝️', t: 'Dame Margaret kept her word. The board installed an interim CEO on Monday, and your badge stopped working at lunch.' }; return _eo(kind, val); }; }

// "Find them" on someone who has not turned up yet: show their desk and say when they arrive (the car park was empty)
{ const _fc = TownScene.prototype.focus; TownScene.prototype.focus = function (id, follow) { const a = SIM.byId[id];
  if (a && (a.offsite || a.hidden) && !a.gone && a.def && a.def.desk) { try { const B = BUILDINGS[a.def.desk[0]], s = B.spots[a.def.desk[1]], p = tw(B.x + s[0], B.y + s[1]); SIM.followId = null; this.jumpTo(p.x, p.y - 20, Math.max(this.zoomTarget, 2));
    const fresh = a.flags && !a.flags.arrived; toast(fresh ? '🚗' : '🏢', fresh ? `${a.name} is on the way in` : `${a.name} is out of the office`, (a.offUntil > SIM.min ? `${fresh ? 'Arrives' : 'Back'} about ${fmtT(a.offUntil)} · ` : '') + 'this is their desk'); return; } catch (e) { } }
  return _fc.apply(this, arguments); }; }
