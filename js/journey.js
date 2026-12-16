// ===== Journey layer: Focus points, dilemmas, milestone chain, funding term sheets, shared story card =====
const JNY = () => { const b = SIM.biz; return b.jny || (b.jny = { pts: 5, bank: 0, cap: 5, done: {}, lastDil: 0, nDil: 0, debt: null, negotiated: {} }); };
const rankNow = () => 1 + SIM.comps.filter(c => c.share > SIM.share).length;
const allAgents = fn => SIM.agents.forEach(a => { if (a && !a.gone && !a.leaving) fn(a); });

// ---- shared modal card with choices (pauses the game; bots auto-pick the safe option)
function storyCard(o) { // {ic, kicker, title, text, opts:[{l,h,run,safe}], cont}
  const prev = SIM.paused; const el = document.createElement('div'); UI.setSpeed(0); el.className = 'jcard'; el.style.cssText = 'position:fixed;inset:0;z-index:62;background:rgba(8,6,16,.78);display:flex;align-items:center;justify-content:center;padding:12px';
  const btns = (o.opts || [{ l: o.cont || 'Continue', h: '', run: () => '' }]);
  el.innerHTML = `<div style="background:#0D223E;border:1px solid #ffd86a;border-radius:14px;max-width:480px;width:100%;max-height:92vh;overflow:auto;padding:22px;color:#C7D6EE;font:14px/1.5 Poppins,'Segoe UI',system-ui,sans-serif"><div style="font-size:40px">${o.ic || '📖'}</div><div style="color:#ffd86a;font-size:12px;letter-spacing:.08em;text-transform:uppercase">${o.kicker || ''}</div><h2 style="color:#fff;margin:4px 0 8px;font-size:20px">${o.title}</h2><div style="margin-bottom:14px">${o.text}</div><div style="display:flex;flex-direction:column;gap:8px">${btns.map((b, i) => `<button class="btn ${btns.length === 1 ? 'on' : ''}" data-jc="${i}" style="text-align:left;min-height:44px;padding:8px 12px"><b>${b.l}</b>${b.h ? `<div class="sm" style="opacity:.8;font-weight:400">${b.h}</div>` : ''}</button>`).join('')}</div></div>`;
  document.body.appendChild(el); sfx('blip');
  const pick = i => { const b = btns[i]; if (!b || el.dataset.done) return; el.dataset.done = 1; let r = ''; try { r = b.run() || ''; } catch (e) { console.warn(e); } el.remove(); if (r) toast(o.ic || '📖', o.title, r, 'big'); if (SIM.over || (SIM.flags && SIM.flags.ended && !SIM.flags.continued)) return; if (!prev) UI.setSpeed(UI.lastSpeed || 1); if (o.after) o.after(); };
  el.addEventListener('click', e => { const b = e.target.closest('[data-jc]'); if (b) pick(+b.dataset.jc); });
  if (window.QA) { const s = Math.max(0, btns.findIndex(b => b.safe)); setTimeout(() => pick(s), 400); }
  return el;
}

// ---- Focus points
const FOC = () => { const J = JNY(); return { avail: J.pts + J.bank, J }; };
function spendFocus(n) { const J = JNY(); if (J.pts + J.bank < n) return false; let r = n; const t = Math.min(J.pts, r); J.pts -= t; r -= t; J.bank -= r; try { fchipUpdate(); } catch (e) { } return true; }
{ const _pp = playPlay; playPlay = function (id) { const b = B_(); if (b && b.build && FOC().avail < 1) return toast('🎯', 'Out of Focus', 'You get more tomorrow. Unspent Focus banks up to 3.', 'bad'); const was = (b.playCd || {})[id]; _pp(id); if ((b.playCd || {})[id] !== was) spendFocus(1); }; }
function focusGate(name, cost, getFn) { const _f = getFn(); window[name] = function () { const a = arguments; if (SIM.biz && SIM.biz.build && FOC().avail < cost) return `Not enough Focus (needs ${cost}). Rest and it refills tomorrow.`; const c0 = SIM.fin.cash; const r = _f.apply(this, a); if (SIM.fin.cash < c0 - .01) spendFocus(cost); return r; }; }
try { focusGate('coachExec', 2, () => coachExec); } catch (e) { }
try { focusGate('signOff', 2, () => signOff); } catch (e) { }
{ const _ri = resolveInc; resolveInc = function (i, force) { const b = B_(); if (!force && b && b.inc) { if (!spendFocus(1)) { b.inc.lossF *= 1.15; toast('🎯', 'No Focus left', 'You delegated this one. It went a little worse.', 'bad'); } } return _ri(i, force); }; }
{ const _od = orgDaily; orgDaily = function () { _od(); try { const b = SIM.biz; if (!b || !b.build) return; const J = JNY(); J.bank = Math.min(3, J.bank + J.pts); J.pts = J.cap; fchipUpdate(); milestoneTick(); dilemmaTick(); debtTick(); } catch (e) { console.warn('journey', e); } }; }

// ---- dilemmas: two good options that spend different resources
const DIL = [
  { t: 'Ship the Black Friday promo early?', x: 'Zoe says the window is now. Raj says the system will creak.', o: [
    { l: 'Ship it now', h: '+12% sales for 6 days, team stress up, a 20% chance of an outage', run: () => { addMod('push', 1.12, 6, '🚀', 'Early promo', 'good'); allAgents(a => mood(a, 'stress', 12)); if (Math.random() < .2) { addMod('churn', .4, 4, '🔌', 'Promo wobble', 'bad'); return 'It worked, mostly. Some tills wobbled.'; } return 'Clean launch.'; } },
    { l: 'Wait and polish', h: 'Product +2, no risk, no boost', run: () => { kpiAdd('product', 2); return 'Raj breathes out.'; } }] },
  { t: 'A flashy launch party (£50k)', x: 'Zoe wants a party that gets the town talking. Dan wants the money in the bank.', o: [
    { l: 'Throw the party · £50k', h: 'Brand +6, Dan is unimpressed', run: () => { if (SIM.fin.cash < 350) return 'Not enough cash headroom.'; finOneOff('Launch party', 50); kpiAdd('brand', 6); const d = SIM.byId.dan; if (d) eng(d, -6); const z = SIM.byId.zoe; if (z) eng(z, 4); return 'The town talks.'; } },
    { l: 'Keep the cash', h: 'Zoe sulks, culture −1', run: () => { const z = SIM.byId.zoe; if (z) eng(z, -6); kpiAdd('culture', -1); const d = SIM.byId.dan; if (d) eng(d, 3); return 'Dan nods. Zoe does not.'; } }] },
  { t: 'Support backlog is piling up', x: 'Omar warns that tickets are two days deep.', o: [
    { l: 'Hire contractors · £30k', h: 'NPS +4, no strain', run: () => { if (SIM.fin.cash < 330) return 'Not enough cash headroom.'; finOneOff('Contract support', 30); kpiAdd('nps', 4); return 'The queue clears.'; } },
    { l: 'Ask the team for a weekend push', h: 'NPS +3, stress up, morale down', run: () => { kpiAdd('nps', 3); allAgents(a => { mood(a, 'stress', 10); eng(a, -3); }); return 'They do it, grudgingly. Helen is not thrilled.'; } }] },
  { t: 'Raj wants a refactor month', x: 'The platform is creaking. Mia has a roadmap queue.', o: [
    { l: 'Approve the refactor', h: 'Platform +5, sales ×0.92 for 6 days', run: () => { kpiAdd('platform', 5); addMod('push', .92, 6, '🧰', 'Refactor month', 'bad'); return 'Raj looks ten years younger.'; } },
    { l: 'Keep shipping features', h: 'Sales ×1.1 for 6 days, platform −3', run: () => { kpiAdd('platform', -3); addMod('push', 1.1, 6, '✨', 'Feature sprint', 'good'); const r = SIM.byId.raj; if (r) eng(r, -4); return 'Mia is delighted. Raj sighs.'; } }] },
  { t: 'A journalist wants an interview', x: 'The Till Tribune would like thirty minutes with a founder.', o: [
    { l: 'Zoe fronts it', h: 'Brand +4, a 25% chance of a gaffe', run: () => { if (Math.random() < .25) { kpiAdd('brand', -5); return 'A quote goes badly viral.'; } kpiAdd('brand', 4); return 'A glowing piece.'; } },
    { l: 'Decline politely', h: 'No risk, Zoe is disappointed', run: () => { const z = SIM.byId.zoe; if (z) eng(z, -3); return 'Quiet week.'; } }] },
  { t: 'A merchant wants a custom feature', x: 'A big café group will stay if you build it. Nobody else wants it.', o: [
    { l: 'Build it · £20k', h: 'NPS +3, platform −2', run: () => { if (SIM.fin.cash < 320) return 'Not enough cash headroom.'; finOneOff('Custom build', 20); kpiAdd('nps', 3); kpiAdd('platform', -2); return 'They renew with a grin.'; } },
    { l: 'Politely say no', h: 'Slightly more churn for 5 days', run: () => { addMod('churn', .3, 5, '👋', 'Lost a custom deal', 'bad'); return 'They leave amicably.'; } }] },
  { t: 'A rival engineer is available', x: 'A senior payments engineer is leaving a competitor and has called you.', o: [
    { l: 'Make an offer · £60k', h: 'Platform +4, culture −2 (insiders resent it)', run: () => { if (SIM.fin.cash < 360) return 'Not enough cash headroom.'; finOneOff('Signing bonus', 60); kpiAdd('platform', 4); kpiAdd('culture', -2); return 'A coup, and a few raised eyebrows.'; } },
    { l: 'Grow your own', h: 'Culture +2', run: () => { kpiAdd('culture', 2); return 'The team feels trusted.'; } }] },
  { t: 'What does the board pack lead with?', x: 'Growth or profit? Dame Margaret reads the first page only.', o: [
    { l: 'Lead with growth', h: 'Sales ×1.08 for 5 days, confidence −2', run: () => { addMod('push', 1.08, 5, '📈', 'Growth story', 'good'); SIM.gov.conf = clamp(SIM.gov.conf - 2, 0, 100); return 'Bold. Margaret raises an eyebrow.'; } },
    { l: 'Lead with profit', h: 'Confidence +4, sales ×0.95 for 5 days', run: () => { SIM.gov.conf = clamp(SIM.gov.conf + 4, 0, 100); addMod('push', .95, 5, '🧮', 'Prudence', 'bad'); return 'Margaret approves.'; } }] }
];
function dilemmaTick() { const J = JNY(), d = SIM.day(); if (d < 4 || d - J.lastDil < 7 + (J.nDil % 3) || SIM.decisions.some(x => x.kind === 'dilemma' && x.status === 'open') || document.querySelector('.jcard')) return; J.lastDil = d; const i = (J.nDil++ + Math.floor(Math.random() * 3)) % DIL.length; { const dd = addDecision('dilemma', { i }); if (dd) dd.expires = SIM.min + 3 * 1440; } toast('⚖️', 'A tough call', 'Check your Inbox'); }
DK.dilemma = { icon: '⚖️', title: d => DIL[d.i].t, body: d => DIL[d.i].x, opts: d => DIL[d.i].o.map(o => ({ label: o.l, hint: o.h, run: o.run })), expire: d => { } };

// ---- milestone chain
const MILES = [
  { id: 'm1', n: 'Reach 4% market share', ok: () => SIM.share >= 4, p: () => `${SIM.share.toFixed(1)}% of 4%`, r: '£80k cash', go: () => { SIM.fin.cash += 80; } },
  { id: 'm2', n: 'Make your first staff hire', ok: () => SIM.agents.some(a => a.def.hired), p: () => 'Team tab (T)', r: '+1 Focus point a day', go: () => { JNY().cap++; } },
  { id: 'm3', n: 'Climb to rank #4', ok: () => rankNow() <= 4, p: () => `rank #${rankNow()}`, r: '£100k cash', go: () => { SIM.fin.cash += 100; } },
  { id: 'm4', n: 'Close your Series A', ok: () => (SIM.biz.rounds || 0) >= 2, p: () => `${merchants().toLocaleString('en-GB')} of 15,000 customers`, r: 'Sales ×1.04 for 12 days', go: () => addMod('push', 1.04, 12, '🏁', 'Milestone momentum', 'good') },
  { id: 'm5', n: 'Reach rank #2', ok: () => rankNow() <= 2, p: () => `rank #${rankNow()}`, r: '£150k cash and +1 Focus cap', go: () => { SIM.fin.cash += 150; JNY().cap++; } },
  { id: 'm6', n: 'Build a 12-person company', ok: () => SIM.agents.filter(a => !a.gone).length >= 12, p: () => `${SIM.agents.filter(a => !a.gone).length} of 12 people`, r: 'Culture +4', go: () => kpiAdd('culture', 4) },
  { id: 'm7', n: 'Take the number one spot', ok: () => rankNow() === 1, p: () => `rank #${rankNow()}`, r: 'Sales ×1.05 for 10 days', go: () => addMod('push', 1.05, 10, '👑', 'On top', 'good') }
];
const nextMile = () => MILES.find(m => !JNY().done[m.id]);
function milestoneTick() { const J = JNY(); MILES.forEach(m => { if (!J.done[m.id] && m.ok()) { J.done[m.id] = SIM.day(); try { m.go(); } catch (e) { } toast('🏁', `Milestone: ${m.n}`, `Reward: ${m.r}`, 'big'); confetti(24); sfx('win'); addXP(60, 'milestone'); headline('🏁', `Milestone reached: ${m.n}`, true); } }); }
function milestoneHTML() { const J = JNY(); return `<div style="margin-top:10px"><b>🏁 Milestone chain</b> <span class="sm mut">${Object.keys(J.done).length}/${MILES.length}</span><div style="margin-top:4px">${MILES.map(m => `<div class="sm" style="margin:2px 0;${J.done[m.id] ? 'opacity:.6;text-decoration:line-through' : m === nextMile() ? 'color:#ffd86a' : 'opacity:.7'}">${J.done[m.id] ? '✓' : m === nextMile() ? '▶' : '○'} ${m.n} <span class="mut">${J.done[m.id] ? '' : '· ' + m.p() + ' · ' + m.r}</span></div>`).join('')}</div></div>`; }
{ const _mh = marketHTML; marketHTML = function () { return _mh() + milestoneHTML(); }; }
// (pop-up uses POPS.market.html which calls marketHTML)
POPS.market.html = () => marketHTML();

// ---- funding rounds with term sheets
function fundingOffer(R, RR) { const J = JNY(), key = R[2];
  const mk = (neg) => { const bump = neg ? 1.1 : 1; return [
    { l: `Lead VC · ${fmtK(Math.round(RR * 1.15 * bump))}`, h: '18% dilution, a board seat (confidence +4), and their network (+10% sales for 20 days)', run: () => { SIM.fin.cash += Math.round(RR * 1.15 * bump); SIM.gov.own = +(SIM.gov.own * .84).toFixed(1); SIM.gov.conf = clamp(SIM.gov.conf + 4, 0, 100); addMod('push', 1.1, 20, '🤝', 'VC network', 'good'); return `Signed with the lead VC. You now own ${SIM.gov.own}%.`; } },
    { l: `Friendly angels · ${fmtK(Math.round(RR * .8 * bump))}`, h: '8% dilution, no strings attached', run: () => { SIM.fin.cash += Math.round(RR * .8 * bump); SIM.gov.own = +(SIM.gov.own * .92).toFixed(1); return `Angels sign. You own ${SIM.gov.own}%.`; } },
    { l: `Venture debt · ${fmtK(Math.round(RR * 1.3 * bump))}`, h: 'No dilution, but you repay 115% over 30 days', run: () => { const amt = Math.round(RR * 1.3 * bump); SIM.fin.cash += amt; JNY().debt = { left: Math.round(amt * 1.15), per: Math.round(amt * 1.15 / 30 * 10) / 10 }; return 'Debt drawn. Daily repayments start tomorrow.'; } }]; };
  const draw = (neg) => { const opts = mk(neg).map(o => Object.assign(o, { safe: o.l.startsWith('Friendly') }));
    if (!neg && !J.negotiated[key] && FOC().avail >= 3) opts.push({ l: 'Negotiate harder (3 Focus)', h: '50% chance of +10% cash on every offer, 50% the investors cool off', run: () => { if (!spendFocus(3)) { toast('🎯', 'Not enough Focus', 'Needs 3', 'bad'); return ''; } J.negotiated[key] = 1; const win = Math.random() < .5; setTimeout(() => draw(win), 50); return win ? 'They blink. Better terms.' : 'No movement. Same terms.'; } });
    storyCard({ ic: '💰', kicker: R[2], title: `${R[2]}: choose your investors`, text: `You reached ${R[0].toLocaleString('en-GB')} customers and three term sheets are on the table. You own ${SIM.gov.own}% of the company.`, opts }); };
  addXP(150, R[2]); headline('💰', `${R[2]} round: investors circle`, true); sfx('win'); confetti(40); draw(false); return true; }
function debtTick() { const J = JNY(); if (!J.debt) return; const p = Math.min(J.debt.per, J.debt.left); SIM.fin.cash -= p; J.debt.left -= p; SIM.fin.ledger.unshift({ min: SIM.min, label: 'Venture debt repayment', amt: p }); if (J.debt.left <= .5) { J.debt = null; toast('✅', 'Venture debt repaid', 'You are free of it.'); } }

// ---- chips: Focus and next milestone
{ const st = document.createElement('style'); st.textContent = `#fchip,#mchip{position:fixed;bottom:8px;z-index:11;background:rgba(26,21,40,.9);border:1px solid rgba(255,255,255,.15);border-radius:999px;padding:3px 12px;font:11px "Segoe UI",system-ui,sans-serif;color:#f3ecff;cursor:pointer;white-space:nowrap}#fchip{left:calc(50% - 200px)}#mchip{left:calc(50% + 130px);max-width:280px;overflow:hidden;text-overflow:ellipsis}#fchip.low{border-color:#ff8a7a;color:#ff8a7a}body.m #fchip,body.m #mchip{display:none}`; document.head.appendChild(st);
  const f = document.createElement('div'); f.id = 'fchip'; f.title = 'Focus: your own time. Quick plays cost 1, responding to an incident 1, coaching 2, R&D sign-off 2. Refills daily; unspent Focus banks up to 3.'; document.body.appendChild(f); f.onclick = () => openPop('market');
  const m = document.createElement('div'); m.id = 'mchip'; document.body.appendChild(m); m.onclick = () => openPop('market');
  window.fchipUpdate = () => { try { if (!SIM.biz || !SIM.biz.build) { f.style.display = m.style.display = 'none'; return; } f.style.display = m.style.display = ''; const J = JNY(); f.textContent = `🎯 Focus ${J.pts}${J.bank ? ' +' + J.bank + ' banked' : ''}`; f.className = J.pts + J.bank < 1 ? 'low' : ''; const n = nextMile(); m.textContent = n ? `🏁 ${n.n}` : '🏁 All milestones done'; } catch (e) { } };
  setInterval(fchipUpdate, 1000); }
ACH.push(['mile7', '🏁', 'On the Chain', 'Complete all seven milestones', () => SIM.biz && SIM.biz.jny && Object.keys(SIM.biz.jny.done).length >= 7, 150]);
