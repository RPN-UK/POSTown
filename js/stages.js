// ===== Staged unlocking: a quiet first day, with more of the game arriving as you go =====
const STAGE_NEW = {
  2: { t: 'Your team and your Inbox', x: 'Meet your people, and answer the decisions they bring you. Each day you also get Focus, your own time to spend.' },
  3: { t: 'Office, R&D Lab and your goals', x: 'Improve where people work and build new products. Stories from around town will start to find you.' },
  4: { t: 'Money and rivals', x: 'The P&L, the market and the war room. From now on rivals can come after your merchants.' },
  5: { t: 'Hero customers and the board', x: 'Big named accounts appear around town, and the board starts keeping score. You now have everything.' }
};
const allOn = () => { try { return localStorage.getItem('pt_all') === '1'; } catch (e) { return false; } };
const stage = () => (window.QA || allOn()) ? 5 : (SIM.biz && SIM.biz.stage) || 1;
// the level you have earned; chapters can bring things forward, but never all at once
function stageEarned() {
  const d = SIM.day(), n = PG().n, called = Object.keys(SIM.biz.playCd || {}).length > 0;
  if (d >= 14 || (n >= 3 && d >= 10)) return 5;
  if (d >= 9 || (n >= 2 && d >= 7)) return 4;
  if (d >= 5 || (n >= 1 && d >= 3)) return 3;
  return called || d >= 2 ? 2 : 1;
}
let stageShown = 0, labelWas = null;
function stageApply() {
  const b = SIM.biz; if (!b || !b.teamDone) return; const d = SIM.day();
  if (b.stage === undefined) { b.stage = d > 3 ? stageEarned() : 1; b.stageDay = d; }
  // one step at a time, one new step a day (the first one follows your first call straight away)
  if (!window.QA && stageEarned() > b.stage && (b.stage === 1 || d > b.stageDay) && !document.querySelector('.jcard')) { b.stage++; b.stageDay = d; stageCard(b.stage); }
  const L = stage();
  // on a phone, give the town the space the hidden sheet would have used
  if (L === 1 && document.body.classList.contains('m') && UI.sc && UI.sc.insets && UI.sc.insets.b) UI.sc.setInsets(0, 0, 94, 0);
  if (L === stageShown) return; stageShown = L;
  [1, 2, 3, 4, 5].forEach(i => document.body.classList.toggle('lv' + i, i === L));
  if (L < 3) { if (labelWas === null) labelWas = UI.labelMode; UI.labelMode = 'sel'; SIM.settings.thoughts = false; } else if (labelWas !== null) { UI.labelMode = labelWas; SIM.settings.thoughts = true; labelWas = null; }
  const tab = document.querySelector(`#tabs [data-t=${UI.tab}]`); if (L > 1 && tab && getComputedStyle(tab).display === 'none') document.querySelector('#tabs [data-t=cust]').click();
  if (L === 2 && !document.body.classList.contains('m')) { const t = document.querySelector('#tabs [data-t=cust]'); if (t) t.click(); }
  UI.layout(); if (typeof heroDraw === 'function') heroDraw();
}
function stageCard(L) {
  const s = STAGE_NEW[L]; if (!s) return; let el = document.getElementById('stcard'); if (!el) { el = document.createElement('div'); el.id = 'stcard'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
  el.innerHTML = `<div class="st-k">🔓 Unlocked</div><b>${s.t}</b><p>${s.x}</p><button data-st="ok">Got it</button>${L < 5 ? '<button data-st="all" class="st-ghost">Show me everything now</button>' : ''}`; el.style.display = 'block'; sfx('coin');
}
function stageAll(on) { try { if (on) localStorage.setItem('pt_all', '1'); else localStorage.removeItem('pt_all'); } catch (e) { } stageShown = 0; const el = document.getElementById('stcard'); if (el) el.style.display = 'none'; const c = document.getElementById('allOn'); if (c) c.checked = on; stageApply(); }
document.addEventListener('click', e => { const t = e.target.closest && e.target.closest('[data-st]'); if (!t) return; if (t.dataset.st === 'all') stageAll(true); else document.getElementById('stcard').style.display = 'none'; }, true);
setInterval(() => { try { stageApply(); } catch (e) { console.warn('stages', e); } }, 500);

// with the side panel closed on day one, the town gets the whole screen
{ const _lay = UI.layout; UI.layout = function () { _lay.apply(this, arguments); if (document.body.classList.contains('lv1') && !document.body.classList.contains('m') && this.sc) this.sc.setInsets(0, SIM.selected ? 340 : 0, 46, 0); }; }
// nothing that needs a locked feature happens early
{ const _st = stTick; stTick = function () { if (stage() < 3) return; return _st.apply(this, arguments); }; }
{ const _wd = warDaily; warDaily = function () { if (SIM.biz && SIM.biz.teamDone && stage() < 4) WAR().next = Math.max(WAR().next, SIM.day() + 2); return _wd.apply(this, arguments); }; }
{ const _od = orgDaily; orgDaily = function () { _od(); try { const b = SIM.biz; if (b && b.build && stage() < 3 && !b.inc) b.nextInc = Math.max(b.nextInc || 0, SIM.min + 1440 * 1.2); } catch (e) { } }; }
{ const _hd = heroDraw; heroDraw = function () { _hd.apply(this, arguments); const on = stage() >= 5; heroGfx.forEach(o => o && o.box.setVisible(on)); }; }

// a switch in Settings for people who want it all
{ const box = document.querySelector('#modal .box'), last = box && box.lastElementChild; if (last) { const row = document.createElement('div'); row.className = 'row'; row.innerHTML = '<label class="sm" style="display:flex;gap:8px;align-items:center;margin-top:10px"><input type="checkbox" id="allOn"> Show every feature from the start</label>'; box.insertBefore(row, last); const c = row.querySelector('input'); c.checked = allOn(); c.onchange = () => stageAll(c.checked); } }

{ const st = document.createElement('style'); st.textContent = `
body.lv1 :is(#left,#pdock,#mm,#fchip,#schip,#bchip,#mission,#caption,#subs,#toast,#bDir,#bFit,#bottom){display:none!important}
body.lv2 :is(#pdock,#mm,#schip,#bchip,#mission,#caption,#subs,#toast,#bDir,#bFit){display:none!important}
body.lv2 #tabbody :is(.card.sec ~ .card.sec,.cfold){display:none!important}
body.lv3 :is(#schip,#bchip,#mission){display:none!important}
body.lv4 #bchip{display:none!important}
body.lv1:not(.m) #kbar{left:50%}body.m.lv1{--shh:0px!important}body.m.lv1 #pdock{display:none!important}body.lv1 #kbar .kt:nth-child(4),body.lv2 #kbar .kt:nth-child(4){display:none!important}
body:is(.lv1,.lv2) #kbar .kn{display:none!important}
body.lv2 #tabs [data-t]:not([data-t=cust]):not([data-t=inbox]):not([data-t=org]){display:none!important}
body.lv3 #tabs [data-t]:is([data-t=fin],[data-t=god],[data-t=feed],[data-t=perf],[data-t=kpi]){display:none!important}
body.lv4 #tabs [data-t=god]{display:none!important}
body:is(.lv2,.lv3) #tabs{display:flex!important}body:is(.lv2,.lv3) #tabs button{flex:1}
body:is(.lv2,.lv3) .fncard{display:none!important}
body.lv3 #pdock button:not([data-pd=perf]):not([data-pd=goals]):not([data-pd=rnd]):not([data-pd=office]){display:none!important}
body.lv4 #pdock button:is([data-pd=vip],[data-pd=board]){display:none!important}
#stcard{position:fixed;z-index:30;left:50%;top:150px;transform:translateX(-50%);width:min(340px,92vw);display:none;background:#0D223E;border:1px solid #ffd86a;border-radius:14px;padding:12px 14px;color:#C7D6EE;font:13px/1.45 Poppins,'Segoe UI',system-ui,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.55);animation:moIn .25s ease-out}
#stcard b{display:block;color:#fff;font-size:15px}#stcard p{margin:4px 0 10px}#stcard .st-k{color:#ffd86a;font-size:11px;text-transform:uppercase;letter-spacing:.08em}
#stcard button{font:inherit;font-weight:600;cursor:pointer;border-radius:9px;min-height:38px;padding:6px 14px;border:1px solid #ffd86a;background:#ffd86a;color:#0D223E;margin-right:8px}#stcard button.st-ghost{background:none;color:#C7D6EE;border-color:rgba(255,255,255,.25)}
body.popopen #stcard{display:none!important}body.m #stcard{top:120px}
@media (prefers-reduced-motion:reduce){#stcard{animation:none}}`; document.head.appendChild(st); }
