// ===== Quality: first-day tour, gentler opening, calmer toasts, accessibility and clearer wording =====
{ const st = document.createElement('style'); st.textContent = `
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}.fx-stormp,.fx-outagep,.fx-fraudp,.fx-storm{animation:none!important}#fxo{display:none}}
:where(button,[tabindex],.chip,.adv,.ev,.person,#xp,#biz,#mbar,summary,select,input):focus-visible{outline:2px solid #7be0d0;outline-offset:2px}
.mut{color:#b7b0d1}.sm{font-size:max(11px,1em)}#tabs button,.role,#mm .mmh{font-size:11px}
#pop .tiles4{grid-template-columns:repeat(auto-fit,minmax(150px,1fr))}#pop .ptl b{overflow-wrap:anywhere}
body.m .chip{min-height:36px;padding:6px 12px}body.m #speed .btn,body.m #bMenu{min-height:44px}
.tour-pulse{outline:3px solid #ffd24a!important;outline-offset:2px;animation:tpulse 1.1s ease-in-out infinite;position:relative;z-index:30}
@keyframes tpulse{50%{outline-color:rgba(255,210,74,.2);box-shadow:0 0 14px rgba(255,210,74,.6)}}
#tour{position:fixed;z-index:14;width:260px;background:rgba(26,21,40,.96);border:1px solid #ffd86a;border-radius:12px;padding:10px 12px;box-shadow:0 8px 24px rgba(0,0,0,.5);font:12px/1.4 "Segoe UI",system-ui,sans-serif;color:#f3ecff}
#tour b.h{font:700 13px var(--px);color:#ffd86a}#tour .st{display:flex;gap:6px;align-items:flex-start;margin:4px 0;opacity:.55}#tour .st.on{opacity:1}#tour .st.d{opacity:.8;text-decoration:line-through;color:#7be07a}
#tour .row2{display:flex;justify-content:space-between;margin-top:6px}#tour button{background:none;border:0;color:#b7b0d1;cursor:pointer;font-size:11px;text-decoration:underline}
body.m #tour{left:8px!important;right:8px;width:auto;top:auto!important;bottom:calc(var(--shh,34vh) + 62px)}
#pdock button{position:relative}body.m #pdock{bottom:calc(var(--shh,34vh) + 56px)}`; document.head.appendChild(st); }
// labels for icon-only buttons
function labelIcons() { document.querySelectorAll('#pdock button').forEach(b => { if (!b.getAttribute('aria-label')) b.setAttribute('aria-label', b.title || 'Open'); }); document.querySelectorAll('#tabs button').forEach(b => { if (!b.getAttribute('aria-label')) b.setAttribute('aria-label', b.title || b.dataset.t); }); }
setInterval(labelIcons, 3000);

// ---- a calmer first two days: no incidents, and quests wait
{ const _od = orgDaily; orgDaily = function () { _od(); try { const b = SIM.biz; if (b && b.build && SIM.day() < 3 && !b.inc) b.nextInc = Math.max(b.nextInc || 0, SIM.min + 1440 * 1.2); } catch (e) { } }; }
{ const _t = toast; toast = function (ic, t, s, c) { try { if (SIM.day && SIM.day() <= 3 && /daily quests|New daily/i.test(t)) return; const box = document.getElementById('ach'); if (box && [...box.children].some(x => x.textContent.includes(t) && !x.classList.contains('out'))) return; if (box) while (box.children.length > 2) box.lastChild.remove(); } catch (e) { } return _t(ic, t, s, c); }; }

// ---- clearer wording and a glossary
{ const _c = custHTML; custHTML = function () { let h = _c(); try { h = h.replace('🏷 ARPU', '🏷 <abbr title="Average revenue per customer per month">ARPU</abbr>').replace('Customers</small>', 'Customers</small>'); } catch (e) { } return h; }; }
window.addEventListener('load', () => { const w = document.getElementById('welcome'), btn = w && w.querySelector('#wgo'); if (btn) btn.insertAdjacentHTML('beforebegin', `<div class="wl-keys" style="margin:0 0 12px;color:#C7D6EE;font-size:12px">Keys: <b>P</b> performance · <b>T</b> team · <b>O</b> office · <b>G</b> goals · <b>R</b> R&amp;D lab · <b>K</b> market &amp; seasons · <b>M</b> mute · <b>Space</b> pause. The buttons down the right edge do the same.</div>`); });

// ---- the first-day tour
const TSTEPS = [
  { id: 'hire', t: 'Make your first hire', h: 'Open Team (T) and hire someone to back up your execs.', sel: '#pdock [data-pd=team]', ok: () => SIM.agents.some(a => a.def.hired) },
  { id: 'mkt', t: 'Turn up marketing', h: 'Business tab: try ×1.3 to win more customers (costs more).', sel: '[data-cmkt="1.3"]', ok: () => SIM.fin.mkt > 1.05 },
  { id: 'build', t: 'Start a product build', h: 'Business tab, step 2: a build costs cash and time but sells more.', sel: '[data-up="prod"]', ok: () => !!(SIM.biz.build && (SIM.biz.build.prod || SIM.biz.build.plat)) || (SIM.biz.pl || 0) > 0 },
  { id: 'play', t: 'Use a quick play', h: 'Hot lead (£10k) is instant. Plays have a cooldown.', sel: '[data-qplay=lead]', ok: () => Object.keys((SIM.biz.playCd) || {}).length > 0 },
  { id: 'perf', t: 'Open Performance (P)', h: 'See where you rank. Your goal: pass the company above you.', sel: '#pdock [data-pd=perf]', ok: () => !!(SIM.biz.tour && SIM.biz.tour.sawPerf) },
  { id: 'mkt2', t: 'Open Market & Seasons (K)', h: 'Segments, the calendar, discounts and your milestone chain.', sel: '#pdock [data-pd=market]', ok: () => !!(SIM.biz.tour && SIM.biz.tour.sawMkt) },
  { id: 'rnd2', t: 'Visit the R&D Lab (R)', h: 'Sign off a feature to grow sales. Features cost cash and Focus.', sel: '#pdock [data-pd=rnd]', ok: () => !!(SIM.biz.tour && SIM.biz.tour.sawRnd) },
  { id: 'inbox', t: 'Answer a decision', h: 'Decisions in the Inbox expire. Open it when it shows a badge.', sel: '#tabs [data-t=inbox]', ok: () => (gm().stats.dec || 0) >= 1 }
];
const TR = () => { const b = SIM.biz; return b.tour || (b.tour = { done: {}, skip: false, sawPerf: false }); };
{ const _op = openPop; openPop = function (id, sub) { try { if (SIM.biz) { if (id === 'perf') TR().sawPerf = true; if (id === 'market') TR().sawMkt = true; if (id === 'rnd') TR().sawRnd = true; } } catch (e) { } return _op(id, sub); }; }
function tourTick() { const b = SIM.biz; if (!b || !b.build) return; const T = TR(); let card = document.getElementById('tour'); document.querySelectorAll('.tour-pulse').forEach(e => e.classList.remove('tour-pulse'));
  if (T.skip || T.complete || SIM.day() > 9) { if (card) card.remove(); return; } if (document.getElementById('welcome') && getComputedStyle(document.getElementById('welcome')).display !== 'none') return; if (document.querySelector('[data-tm-go]')) return;
  TSTEPS.forEach(s => { if (!T.done[s.id] && s.ok()) { T.done[s.id] = 1; addXP(30, 'tour: ' + s.t); toast('✅', s.t, '+30 XP'); sfx('coin'); } });
  const cur = TSTEPS.find(s => !T.done[s.id]); if (!cur) { T.complete = 1; addXP(150, 'completed the tour'); toast('🎓', 'Tour complete', '+150 XP. You know your way around.', 'big'); confetti(30); if (card) card.remove(); return; }
  if (!card) { card = document.createElement('div'); card.id = 'tour'; document.body.appendChild(card); card.addEventListener('click', e => { if (e.target.dataset.skip) { T.skip = true; card.remove(); } }); }
  const lw = document.getElementById('left'); card.style.left = (lw && !document.body.classList.contains('m') ? lw.getBoundingClientRect().right + 12 : 8) + 'px'; card.style.top = '96px';
  const html = `<b class="h">🎓 First days · ${Object.keys(T.done).length}/${TSTEPS.length}</b>${TSTEPS.map(s => `<div class="st ${T.done[s.id] ? 'd' : s.id === cur.id ? 'on' : ''}"><span>${T.done[s.id] ? '✓' : s.id === cur.id ? '▶' : '○'}</span><span>${s.t}${s.id === cur.id ? `<div class="sm mut">${s.h}</div>` : ''}</span></div>`).join('')}<div class="row2"><button data-skip="1">Skip tour</button><span class="sm mut">+30 XP each</span></div>`;
  if (card.dataset.k !== html) { card.innerHTML = html; card.dataset.k = html; }
  const el = document.querySelector(cur.sel); if (el) el.classList.add('tour-pulse'); }
setInterval(() => { try { tourTick(); } catch (e) { } }, 900);

// ---- every "new game" route: stop autosave, wipe the save, and land straight on the executive picker
function hardReset() { window.noSave = true; try { autosave = () => false; SIM.over = true; } catch (e) { } try { localStorage.removeItem(SAVE_KEY); localStorage.removeItem('pt_save_v1'); } catch (e) { } }
document.addEventListener('click', e => { const b = e.target.closest('#goNew,#goNew2,#svNew'); if (!b) return; if (b.id === 'svNew' && !b.dataset.sure) return; hardReset(); }, true);

// ---- game pace: a day passes ~4x faster than before (1x ~ 3 real minutes per day). Set localStorage pt_pace to tune (1 = original).
const PACE = (() => { try { const v = parseFloat(localStorage.getItem('pt_pace')); return v > 0 ? clamp(v, 1, 8) : 4; } catch (e) { return 4; } })();
{ const _us = updateSim; updateSim = function (dt) { if (window.QA || PACE <= 1 || SIM.paused || SIM.replay) return _us(dt); const keep = SIM.speed || 1, total = keep * PACE, n = clamp(Math.ceil(total * dt * 2 * (SIM.skipping ? 10 : 1)), 1, 14), per = total / n; SIM.speed = per; try { for (let i = 0; i < n; i++) { _us(dt); if (SIM.paused || SIM.replay) break; } } finally { SIM.speed = keep; } }; }
