// ===== Visible upgrades: building levels you can see, tier-ups that replace the old item, and a readout of what your perks multiply =====
const VZ = { gfx: {}, lv: {}, bld: {}, t: 0 };
const VCOL = [null, 0x3D9BE9, 0xffd24a, 0xfff2b0];   // trim colour per level 2, 3, 4 (index = level - 1)
const VNAME = ['Starter', 'Fitted', 'Premium', 'Landmark'];

function vzBuild(sc, id, lv, building) {
  const bd = BUILDINGS[id]; if (!bd) return; const X = bd.x * TILE, Y = bd.y * TILE, W = bd.w * TILE, H = bd.h * TILE;
  VZ.gfx[id] && VZ.gfx[id].forEach(o => o.destroy()); const objs = VZ.gfx[id] = [];
  const g = sc.add.graphics().setDepth(19990); objs.push(g);
  if (building) { // construction: hatching, hoarding and a banner
    g.fillStyle(0x000000, .22).fillRect(X, Y, W, H); g.lineStyle(3, 0xffb020, .95).strokeRect(X + 2, Y + 2, W - 4, H - 4);
    for (let i = -H; i < W; i += 22) { g.lineStyle(5, 0xffb020, .55); g.beginPath(); g.moveTo(X + Math.max(0, i), Y + Math.max(0, -i)); g.lineTo(X + Math.min(W, i + H), Y + Math.min(H, H - Math.max(0, W - i))); g.strokePath(); }
    const t = sc.add.text(X + W / 2, Y + H / 2, '🏗 UPGRADING…', { font: 'bold 20px sans-serif', color: '#fff', stroke: '#000', strokeThickness: 4 }).setOrigin(.5).setDepth(19995); objs.push(t);
    sc.tweens.add({ targets: [g, t], alpha: { from: 1, to: .55 }, duration: 700, yoyo: true, repeat: -1 }); return; }
  if (lv < 2) return;
  const col = VCOL[lv - 1], th = lv === 2 ? 3 : lv === 3 ? 5 : 6;
  g.lineStyle(th, col, .95).strokeRect(X + th / 2, Y + th / 2, W - th, H - th);
  if (lv >= 3) { g.lineStyle(2, 0xffffff, .7).strokeRect(X + th + 3, Y + th + 3, W - 2 * th - 6, H - 2 * th - 6); g.fillStyle(col, .06).fillRect(X, Y, W, H); }
  // pennants along the front edge: 2 at level 2, 3 at level 3, 5 at level 4
  const n = lv === 2 ? 2 : lv === 3 ? 3 : 5; for (let i = 0; i < n; i++) { const fx = X + 14 + (W - 28) * (n === 1 ? .5 : i / (n - 1)); g.fillStyle(0xdddddd, 1).fillRect(fx, Y - 22, 2, 24); g.fillStyle(col, 1).fillTriangle(fx + 2, Y - 22, fx + 18, Y - 16, fx + 2, Y - 10); }
  const label = lv === 2 ? '★ FITTED' : lv === 3 ? '★★ PREMIUM' : '★★★ LANDMARK';
  const t = sc.add.text(X + W / 2, Y - 30, label, { font: 'bold 13px sans-serif', color: lv === 2 ? '#bfe0ff' : '#ffe9a0', stroke: '#101030', strokeThickness: 4 }).setOrigin(.5).setDepth(19996); objs.push(t);
  if (lv >= 3) sc.tweens.add({ targets: g, alpha: { from: 1, to: lv >= 4 ? .55 : .8 }, duration: lv >= 4 ? 900 : 1500, yoyo: true, repeat: -1 });
  if (lv >= 4) for (let i = 0; i < 4; i++) { const cx = X + 20 + i * ((W - 40) / 3), cy = Y + 8; sc.add.text(cx, cy, '✦', { font: 'bold 16px sans-serif', color: '#fff2b0' }).setOrigin(.5).setDepth(19996).setData('tw', i); objs.push(sc.children.list[sc.children.list.length - 1]); sc.tweens.add({ targets: objs[objs.length - 1], alpha: { from: .2, to: 1 }, duration: 600 + i * 150, yoyo: true, repeat: -1 }); }
}
function vzSync() { const sc = UI.sc; if (!sc || !sc.add || !SIM.biz || !SIM.biz.build) return; let C; try { C = CAMP(); } catch (e) { return; }
  Object.keys(CAMP_B).forEach(id => { const lv = campLv(id), b = !!(C.bld && C.bld[id]); if (VZ.lv[id] !== lv || VZ.bld[id] !== b) { VZ.lv[id] = lv; VZ.bld[id] = b; vzBuild(sc, id, lv, b); } });
  // an upgraded perk replaces the old one on the map
  try { OFFICE.forEach(o => { if (o.req && SIM.office && SIM.office[o.id] && OS[o.id] && OS[o.req] && OS[o.req].visible) OS[o.req].setVisible(false); if (o.req && !(SIM.office && SIM.office[o.id]) && OS[o.req] && !OS[o.req].visible) OS[o.req].setVisible(true); }); } catch (e) { } }
setInterval(() => { try { vzSync(); } catch (e) { console.warn('vz', e); } }, 700);
// the old item should not be clickable once it is replaced
{ const _f = typeof ixFind === 'function' ? ixFind : null; if (_f) { ixFind = function (x, y) { const r = _f(x, y); if (r && r.type === 'perk' && OS[r.id] && !OS[r.id].visible) return null; return r; }; } }

// ---- what your perks and buildings actually multiply
function multData() { const ex = SIM.agents.filter(a => live(a) && !a.def.hired), n = Math.max(1, ex.length), e = officeEff(), hc = 1 + clamp((SIM.agents.length - 8) * .025, 0, .5);
  const avg = f => ex.reduce((s, a) => s + f(a), 0) / n, camp = avg(a => CAMP_OUT[campLv(a.def.desk[0]) - 1]), mor = avg(a => moraleF(a)), sk = avg(a => (a.skill || 1)), en = avg(a => enabF(a)), eff = avg(a => skillOf(a) * moraleF(a));
  return { n, perk: e.out, camp, mor, sk, en, eff, eng: e.eng, stress: e.stress, kpi: e.kpi, base: avg(a => (a.skill || 1)) }; }
function multHTML() { const M = multData(), pc = v => (v >= 0 ? '+' : '') + Math.round(v * 100) + '%', f = v => '×' + v.toFixed(2);
  const kp = Object.entries(M.kpi || {}).filter(([, v]) => v).map(([k, v]) => `${k} +${v.toFixed(2)}`).join(', ');
  return `<div class="card multcard"><div class="sm"><b>⚙️ What your perks and buildings multiply</b></div>
  <div class="sm mut" style="margin:3px 0 6px">Your executives keep your scores up. Their effective output is skill × enablement × morale. Each row below feeds it.</div>
  <div class="fnrow"><span class="fnl">🧑‍💼 Average executive skill</span><b>${f(M.sk)}</b></div>
  <div class="fnrow"><span class="fnl">🛠 Tools, perks and buildings</span><b>${f(M.en)}</b><span class="mut fnn">perks ${pc(M.perk)} · buildings ${pc(M.camp)} · tools and training the rest</span></div>
  <div class="fnrow"><span class="fnl">🙂 Morale</span><b>${f(M.mor)}</b><span class="mut fnn">happy people work harder; low morale cuts output</span></div>
  <div class="fnrow" style="border-top:1px solid rgba(255,255,255,.25)"><span class="fnl"><b>= Effective output</b></span><b>${f(M.eff)}</b><span class="mut fnn">a baseline hire is ×1.00</span></div>
  <div class="sm mut" style="margin-top:6px">Perks also give engagement ${M.eng >= 0 ? '+' : ''}${M.eng.toFixed(1)}, stress ${M.stress.toFixed(1)}${kp ? ' and ' + kp : ''}. Upgrading a building adds its output bonus to every person who sits in it.</div></div>`; }
{ const b = document.getElementById('tabbody'), _rt = UI.renderTab; UI.renderTab = function () { const r = _rt.apply(this, arguments); try { if (this.tab === 'office' && !b.querySelector('.multcard')) { const d = document.createElement('div'); d.innerHTML = multHTML(); b.insertBefore(d.firstChild, b.firstChild); b.firstChild.style.order = -1; } } catch (e) { } return r; }; }
{ const _eh = engineHTML; engineHTML = function () { let h = _eh(); try { const i = h.indexOf('<div class="mk-h">🧑‍💼'); if (i > 0) h = h.slice(0, i) + `<div class="mk-h">⚙️ What multiplies your people's output</div>` + multHTML() + h.slice(i); } catch (e) { } return h; }; POPS.engine.html = () => engineHTML(); }
{ const st = document.createElement('style'); st.textContent = '.multcard .fnrow{grid-template-columns:1fr auto}.multcard .fnn{grid-column:1/-1}'; document.head.appendChild(st); }
// building bonuses were too small to notice: make them count
CAMP_OUT.splice(0, 4, 0, .06, .12, .2);
