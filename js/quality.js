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


// ---- every "new game" route: stop autosave, wipe the save, and land straight on the executive picker
function hardReset() { window.noSave = true; try { autosave = () => false; SIM.over = true; } catch (e) { } try { localStorage.removeItem(SAVE_KEY); localStorage.removeItem('pt_save_v1'); } catch (e) { } }
document.addEventListener('click', e => { const b = e.target.closest('#goNew,#goNew2,#svNew'); if (!b) return; if (b.id === 'svNew' && !b.dataset.sure) return; hardReset(); }, true);

// ---- game pace: a day passes ~2x faster than the original (1x ~ 6 real minutes per day). Walking speed follows this, so keep it modest. Set localStorage pt_pace to tune (1 = original).
const PACE = (() => { try { const v = parseFloat(localStorage.getItem('pt_pace')); return v > 0 ? clamp(v, 1, 8) : 2; } catch (e) { return 2; } })();
{ const _us = updateSim; updateSim = function (dt) { if (window.QA || PACE <= 1 || SIM.paused || SIM.replay) return _us(dt); const keep = SIM.speed || 1, total = keep * PACE, n = clamp(Math.ceil(total * dt * 2 * (SIM.skipping ? 10 : 1)), 1, 14), per = total / n; SIM.speed = per; try { for (let i = 0; i < n; i++) { _us(dt); if (SIM.paused || SIM.replay) break; } } finally { SIM.speed = keep; } }; }
