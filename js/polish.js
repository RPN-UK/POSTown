// ===== Visual polish: traffic-light KPIs, danger buttons, toast placement, tab sync, mobile HUD =====
{ const st = document.createElement('style'); st.textContent = `.btn.dgr{background:#ff7a7a;color:#2a1018;border-color:#ff7a7a;font-weight:600}
#ach{right:58px!important}body.has-inc #ach{top:auto!important;bottom:76px}#mission{overflow:hidden}#mission span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.kbar .tl-dot{display:inline-block;width:7px;height:7px;border-radius:50%;margin-right:4px;vertical-align:middle}
.wtk .rg{flex:0 0 34px}`; document.head.appendChild(st); }
// traffic-light the KPI bars: hue shows status, not identity
function trafficKpi() { const b = document.getElementById('tabbody'); if (!b) return; b.querySelectorAll('.kbar[title]').forEach(r => { const i = r.querySelector('.bar i'); if (!i || r.dataset.tl) return; const v = parseFloat(i.style.width); if (isNaN(v)) return; const col = v >= 75 ? '#7be07a' : v >= 55 ? '#ffd24a' : '#ff7a7a'; r.dataset.tl = '1'; i.style.background = col; const sp = r.querySelector('span'); if (sp) sp.insertAdjacentHTML('afterbegin', `<i class="tl-dot" style="background:${col}"></i>`); }); }
{ const _k = UI.renderKpi; UI.renderKpi = function (f) { _k.call(this, f); try { trafficKpi(); } catch (e) { } }; }
// keep the highlighted tab in step with the content, and flag open incidents for layout
{ const _r = UI.renderTab; UI.renderTab = function (f) { const r = _r.call(this, f); try { if (!_swap) document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.t === this.tab)); } catch (e) { } return r; }; }
setInterval(() => { try { document.body.classList.toggle('has-inc', !!(SIM.biz && SIM.biz.inc)); } catch (e) { } }, 500);

// ---- sound: a reliable mute (button or M), and no machine-gun beeps
const _sfxAt = {};
{ const _s = sfx; sfx = function (k) { if (!SND) return; const n = performance.now(); if (n - (_sfxAt[k] || 0) < 600 || n - (_sfxAt._any || 0) < 150) return; _sfxAt[k] = _sfxAt._any = n; _s(k); }; }
function setSnd(v) { SND = v; try { localStorage.setItem('pt_snd', v ? '1' : '0'); } catch (e) { } const b = document.getElementById('bSnd'); if (b) b.textContent = v ? '🔊 Sound' : '🔇 Muted'; try { if (_ac) { v ? _ac.resume() : _ac.suspend(); } } catch (e) { } }
document.addEventListener('click', e => { const b = e.target.closest('#bSnd'); if (b) { e.stopImmediatePropagation(); e.preventDefault(); setSnd(!SND); if (SND) sfx('blip'); } }, true);
window.addEventListener('keydown', e => { if (e.key && e.key.toLowerCase() === 'm' && !e.ctrlKey && !e.metaKey && !/INPUT|TEXTAREA|SELECT/.test((e.target || {}).tagName || '')) { setSnd(!SND); toast(SND ? '🔊' : '🔇', SND ? 'Sound on' : 'Muted', 'Press M to toggle'); } }, true);
if (!SND) setSnd(false);
// ---- hard mute: nothing can make noise while SND is false
try { const _st = OscillatorNode.prototype.start; OscillatorNode.prototype.start = function (t) { if (!SND) return; return _st.call(this, t); };
  const _sb = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function () { if (!SND) return; return _sb.apply(this, arguments); }; } catch (e) { }
{ const _ss = setSnd; setSnd = function (v) { _ss(v); try { if (!v && _ac) { _ac.close(); _ac = null; } } catch (e) { } }; }
document.addEventListener('visibilitychange', () => { try { if (!SND && _ac) { _ac.close(); _ac = null; } } catch (e) { } });
if (!SND) setSnd(false);
