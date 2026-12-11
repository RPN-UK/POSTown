// ===== Pop-up screens: Performance, Team, Office, Goals. Close with Esc, click outside or the same key. =====
const POPS = {
  perf: { t: '📊 Performance', key: 'p', subs: [['ov', 'Overview'], ['mk', 'Market'], ['pe', 'People'], ['fi', 'Financials']] },
  team: { t: '🧑‍💼 Team', key: 't', tab: 'org' },
  office: { t: '🏢 Office and campus', key: 'o', tab: 'office' },
  goals: { t: '🎯 Goals and quests', key: 'g', tab: 'goals' },
  rnd: { t: '🔬 R&D Lab', key: 'r', html: () => rndHTML() }
};
const pop = { id: null, sub: 'ov', pinned: false, last: '', paused: false, opener: null };
try { pop.pinned = localStorage.getItem('pt_pop_pin') === '1'; pop.pause = localStorage.getItem('pt_pop_pause') === '1'; } catch (e) { }
{ const st = document.createElement('style'); st.textContent = `#pop{position:fixed;inset:46px 0 0 0;z-index:40;display:flex;align-items:center;justify-content:center}#pop[hidden]{display:none}
#pop .pbd{position:absolute;inset:0;background:rgba(8,6,16,.5)}#pop.pinned .pbd{display:none}#pop.pinned{pointer-events:none;justify-content:flex-end}#pop.pinned .pbox{pointer-events:auto;margin-right:10px;width:min(430px,46vw);height:min(80vh,760px)}
#pop .pbox{position:relative;width:min(1080px,94vw);height:min(86vh,800px);background:#241d38;border:1px solid var(--bd);border-radius:14px;display:flex;flex-direction:column;box-shadow:0 12px 40px rgba(0,0,0,.6);animation:popIn .16s ease-out;color:var(--tx)}
#pop .ph{display:flex;align-items:center;gap:8px;padding:8px 10px;border-bottom:1px solid var(--bd);flex-wrap:wrap}#pop .ph h2{margin:0;font:700 15px var(--px);flex:0 0 auto}#pop .seg{display:flex;gap:4px;flex:1;overflow-x:auto}#pop .seg button{min-height:32px}
#pop .pb{flex:1;overflow:auto;padding:12px}#pop .pgrid{display:grid;grid-template-columns:1fr 1fr;gap:12px}#pop .tiles4{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:8px}
#pop .ptl{background:rgba(255,255,255,.06);border-radius:10px;padding:8px 10px}#pop .ptl small{display:block;color:var(--mut);font-size:11px}#pop .ptl b{font:700 15px var(--px)}#mission span:last-child{display:none}#pop h3{margin:10px 0 4px}
#pdock{position:fixed;right:8px;top:54px;z-index:12;display:flex;flex-direction:column;gap:5px}#pdock button{width:40px;height:40px;border-radius:12px;border:1px solid var(--bd);background:#241d38;color:var(--tx);font-size:18px;cursor:pointer;box-shadow:0 3px 10px rgba(0,0,0,.4)}#pdock button:hover,#pdock button.on{border-color:var(--ac);background:#32284d}
#inc{z-index:45!important}#toast{z-index:46!important}
@keyframes popIn{from{opacity:0;transform:translateY(8px)}}
body.m #pop{inset:0}body.m #pop .pbox{width:100%;height:100%;border-radius:0;padding-bottom:env(safe-area-inset-bottom)}body.m #pop .pgrid{display:block}body.m #pop .tiles4{grid-template-columns:1fr 1fr}body.m #pdock{top:auto;bottom:calc(var(--shh,34vh) + 10px);right:6px;flex-direction:row}body.m #pdock button{width:44px;height:44px}
body.m #pop .seg{order:5;flex:1 0 100%}body.m #pop .ph h2{font-size:13px;flex:1}body.m #pop .ph{position:sticky;top:0;background:#241d38;z-index:2}body.m #pop .pbox .pb{padding:10px}body.m #pop.pinned{justify-content:center}body.m #pop.pinned .pbox{width:100%;margin:0;height:100%}
@media (prefers-reduced-motion:reduce){#pop .pbox{animation:none}}`; document.head.appendChild(st); }
{ const el = document.createElement('div'); el.id = 'pop'; el.hidden = true; el.innerHTML = `<div class="pbd" data-pc></div><section class="pbox" role="dialog" aria-modal="true" aria-labelledby="popT" tabindex="-1"><header class="ph"><h2 id="popT"></h2><div class="seg" id="popSeg"></div><label class="sm mut" style="display:flex;gap:4px;align-items:center;white-space:nowrap" title="Pause the game while this is open"><input type="checkbox" id="popPause"> pause</label><button class="btn sm" id="popPin" title="Pin to the side so the map stays usable" aria-pressed="false">📌</button><button class="btn sm" data-pc aria-label="Close">✕</button></header><div class="pb" id="popBody"></div></section>`; document.body.appendChild(el);
  const dk = document.createElement('div'); dk.id = 'pdock'; dk.innerHTML = Object.entries(POPS).map(([k, P]) => `<button data-pd="${k}" title="${P.t.replace(/^\S+\s/, '')} (${P.key.toUpperCase()})">${P.t.split(' ')[0]}</button>`).join(''); document.body.appendChild(dk); }
const popEl = () => document.getElementById('pop'), popBody = () => document.getElementById('popBody');

// render another tab's HTML into the pop-up by lending it the #tabbody id for one synchronous call
let _swap = false;
function swapRender(tab) { const real = document.getElementById('tabbody'), body = popBody(), keep = UI.tab, k0 = UI._k, f0 = UI._force; const inner = document.createElement('div'); body.appendChild(inner);
  _swap = true; real.id = 'tabbody__'; inner.id = 'tabbody'; UI.tab = tab; UI._k = null; UI._force = true;
  try { UI.renderTab(true); } catch (e) { console.warn(e); } finally { inner.id = ''; real.id = 'tabbody'; UI.tab = keep; UI._k = k0; UI._force = f0; _swap = false; }
  const h = inner.innerHTML; inner.remove(); return h; }
const tile = (l, v, s) => `<div class="ptl"><small>${l}</small><b>${v}</b><small>${s || ''}</small></div>`;
function perfHTML(sub) { const F = SIM.fin, rows = allCos(), me = rows.findIndex(r => r.id === 'you'), fl = flows(), c = cashInfo(), a = arpuNow(), H = HST();
  if (sub === 'ov') return `<div class="tiles4">${tile('💷 Cash', fmtK(F.cash) + ' ' + spk(H.slice(-30).map(h => h.cash)), c.months === Infinity ? 'cash positive' : `runway ${c.months.toFixed(1)} months`)}${tile('👥 Customers', merchants().toLocaleString('en-GB') + ' ' + spk(H.slice(-30).map(h => h.cust)), `${fl.net >= 0 ? '▲' : '▼'} ${Math.abs(Math.round(fl.net)).toLocaleString('en-GB')}/day`)}${tile('🏷 ARPU', '£' + a.tot.toFixed(0) + ' ' + spk(H.slice(-30).map(h => h.arpu)), 'per customer a month')}${tile('🏁 Rank', '#' + (me + 1) + ' of ' + rows.length, SIM.share.toFixed(1) + '% share')}</div>${winHTML(false)}
    <div class="pgrid"><div><h3>🗓 This week</h3>${weekHTML()}<h3>🔎 Why it moved</h3>${driversHTML()}<h3>💷 Cash and runway</h3>${cashBlock()}</div><div><h3>🏆 League table</h3>${shareBar()}${leagueHTML()}${SIM.biz.h2h ? h2hHTML(SIM.biz.h2h) : ''}<h3>🧭 Next move</h3>${nextMoveHTML()}</div></div>`;
  if (sub === 'mk') return `${shareBar()}<div class="pgrid"><div><h3>🏆 League table</h3>${leagueHTML()}${SIM.biz.h2h ? h2hHTML(SIM.biz.h2h) : '<div class="sm mut" style="margin-top:6px">Pick a rival above for a head-to-head.</div>'}</div><div><h3>🦈 Rival watch</h3>${rivalLogHTML()}<div class="sm" style="margin-top:6px"><b>${esc(rvName())}</b> ${rvMood()[1]}.</div><h3>📰 Market news</h3>${((SIM.biz.news || []).slice(0, 6).map(n => `<div class="sm">${n.ic} Day ${n.d} · ${esc(n.t)}</div>`).join('')) || '<div class="sm mut">Quiet so far.</div>'}<h3>🏅 Hall of fame</h3>${hallHTML()}<h3>🎭 Who is who</h3>${SIM.comps.map(x => `<div class="sm">${x.icon} <b>${esc(x.name)}</b>: ${esc(TELL[x.id] || x.style)}</div>`).join('')}</div></div>`;
  if (sub === 'pe') return swapRender('perf') + swapRender('kpi');
  return swapRender('fin'); }
function popContent() { const P = POPS[pop.id]; if (pop.id === 'perf') return perfHTML(pop.sub); if (P.html) return P.html(); return swapRender(P.tab); }
function popRefresh(force) { if (!pop.id || popEl().hidden) return; const ae = document.activeElement; if (!force && ae && popBody().contains(ae) && /INPUT|TEXTAREA|SELECT/.test(ae.tagName)) return;
  const P = POPS[pop.id]; document.getElementById('popT').textContent = P.t; document.getElementById('popSeg').innerHTML = P.subs ? P.subs.map(([k, l]) => `<button class="btn sm ${pop.sub === k ? 'on' : ''}" data-ps="${k}">${l}</button>`).join('') : '';
  let h; try { h = popContent(); } catch (e) { console.warn(e); return; } const key = pop.id + pop.sub + h; if (!force && key === pop.last) return; pop.last = key; const b = popBody(), st = b.scrollTop; b.innerHTML = h; b.scrollTop = st; }
function openPop(id, sub) { if (!POPS[id]) return; if (pop.id === id && !popEl().hidden && !sub) return closePop(); const was = !popEl().hidden; pop.id = id; if (sub) pop.sub = sub; else if (id === 'perf' && !was) pop.sub = 'ov'; popEl().hidden = false; popEl().classList.toggle('pinned', pop.pinned); const pin = document.getElementById('popPin'); pin.classList.toggle('on', pop.pinned); pin.setAttribute('aria-pressed', pop.pinned);
  document.getElementById('popPause').checked = !!pop.pause; if (!was) { pop.opener = document.activeElement; if (pop.pause && !SIM.paused && !SIM.over) { UI.setSpeed(0); pop.paused = true; } } document.querySelectorAll('#pdock button').forEach(b => b.classList.toggle('on', b.dataset.pd === id));
  pop.last = ''; popRefresh(true); if (!pop.pinned) popEl().querySelector('.pbox').focus({ preventScroll: true }); sfx('blip'); }
function closePop() { if (popEl().hidden) return; if (pop.autoPin) { pop.autoPin = false; try { pop.pinned = localStorage.getItem('pt_pop_pin') === '1'; } catch (e) { pop.pinned = false; } } popEl().hidden = true; document.querySelectorAll('#pdock button').forEach(b => b.classList.remove('on')); if (pop.paused) { pop.paused = false; if (!SIM.over && !SIM.flags.ended) UI.setSpeed(UI.lastSpeed || 1); } try { pop.opener && pop.opener.focus && pop.opener.focus(); } catch (e) { } pop.id = null; }
document.addEventListener('click', e => {
  const t = e.target; if (t.closest('[data-pc]') && t.closest('#pop')) { closePop(); return; }
  const d = t.closest('[data-pd]'); if (d) { openPop(d.dataset.pd); return; }
  const p = t.closest('[data-pop]'); if (p) { openPop(p.dataset.pop); return; }
  if (t.closest('#popPin')) { pop.pinned = !pop.pinned; try { localStorage.setItem('pt_pop_pin', pop.pinned ? '1' : '0'); } catch (x) { } popEl().classList.toggle('pinned', pop.pinned); document.getElementById('popPin').classList.toggle('on', pop.pinned); return; }
  const s = t.closest('[data-ps]'); if (s) { pop.sub = s.dataset.ps; popRefresh(true); return; }
  if (t.closest('#popBody') && t.closest('[data-sel]') && !pop.pinned) { const el = t.closest('[data-sel]'); closePop(); UI.select(el.dataset.sel); return; }
  if (t.closest('#popBody')) { if (t.closest('[data-h2h]')) { SIM.biz.h2h = SIM.biz.h2h === t.closest('[data-h2h]').dataset.h2h ? null : t.closest('[data-h2h]').dataset.h2h; popRefresh(true); return; } UI.bodyClick(e); setTimeout(() => popRefresh(true), 30); }
}, true);
document.addEventListener('change', e => { if (e.target.id === 'popPause') { pop.pause = e.target.checked; try { localStorage.setItem('pt_pop_pause', pop.pause ? '1' : '0'); } catch (x) { } if (!pop.pause && pop.paused) { pop.paused = false; UI.setSpeed(UI.lastSpeed || 1); } else if (pop.pause && !SIM.paused) { UI.setSpeed(0); pop.paused = true; } return; } if (e.target.closest('#popBody')) { UI.bodyChange(e); setTimeout(() => popRefresh(true), 30); } }, true);
document.addEventListener('input', e => { if (e.target.closest('#popBody')) UI.bodyInput(e); }, true);
window.addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey) return; const tg = e.target; if (tg && /INPUT|TEXTAREA|SELECT/.test(tg.tagName)) return; const k = e.key.toLowerCase();
  if (k === 'escape' && !popEl().hidden) { e.stopPropagation(); e.preventDefault(); closePop(); return; }
  const hit = Object.entries(POPS).find(([id, P]) => P.key === k); if (hit && SIM.biz && SIM.biz.build && !SIM.flags.ended && !document.querySelector("#rcGo,#goNew2,#goOn")) { e.stopPropagation(); e.preventDefault(); openPop(hit[0]); } }, true);
setInterval(() => { try { popRefresh(false); } catch (e) { } }, 700);
// a crisis while a full pop-up is open: pin it aside so the incident and the map stay in view
setInterval(() => { try { if (!(SIM.biz && SIM.biz.inc)) pop.incPinned = 0; if (!popEl().hidden && !pop.pinned && !pop.incPinned && SIM.biz && SIM.biz.inc && !document.body.classList.contains('m')) { pop.incPinned = 1; pop.autoPin = true; pop.pinned = true; popEl().classList.add('pinned'); document.getElementById('popPin').classList.add('on'); toast('⚠️', 'Crisis', 'Pop-up pinned aside so you can respond', 'bad'); } } catch (e) { } }, 900);
{ const _rt = UI.renderTab; UI.renderTab = function (f) { const r = _rt.call(this, f); if (!_swap && !popEl().hidden) setTimeout(() => popRefresh(false), 20); return r; }; }
