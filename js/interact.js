// ===== Map interaction: click any perk or building on the campus to use it =====
// Perks (coffee machine, pool table, sales bell...) and the three buildings become things you can act on.
const IX = () => { const b = SIM.biz; return b.ixn || (b.ixn = { cd: {}, uses: 0 }); };
const ixCd = id => Math.max(0, ((IX().cd[id] || 0) - SIM.min) / 1440);
const ixOn = () => SIM.agents.filter(a => live(a) && !a.offsite);
const ixK = v => '£' + (Math.round(v * 10) / 10) + 'k';
const ixPerk = o => { const bits = []; if (o.eng) bits.push(`engagement +${o.eng}`); if (o.stress) bits.push(`stress ${o.stress}`); if (o.out) bits.push(`output +${Math.round(o.out * 100)}%`); if (o.kpi) Object.entries(o.kpi).forEach(([k, v]) => bits.push(`${k} +${v}`)); if (o.cult) bits.push(`culture +${o.cult}`); return bits.join(' · ') || 'a nice touch'; };

// what each kind of object lets you do. cost in £k, cd in days, run() returns the result line
const IXA = {
  food: o => ({ l: '☕ Round on the house', cost: o.lv >= 3 ? 3 : o.lv >= 2 ? 1.5 : .6, cd: 1, h: 'Everyone on campus: engagement +3, stress −3', run: () => { ixOn().forEach(a => { eng(a, 3); mood(a, 'stress', -3); }); return `You bought a round. ${ixOn().length} people cheered.`; } }),
  rest: o => ({ l: o.id === 'dog' ? '🐕 Take the dog for a walk' : '🧘 Everyone takes a breather', cost: 0, cd: 1.5, h: 'Stress −10 for people on campus, engagement +1', run: () => { ixOn().forEach(a => { mood(a, 'stress', -10); eng(a, 1); }); return o.id === 'dog' ? 'A long loop round the car park. Everybody is calmer.' : 'Ten quiet minutes. The whole floor exhales.'; } }),
  social: o => ({ l: '🎉 Host a social', cost: o.lv >= 2 ? 3 : 1.2, cd: 2, h: 'Engagement +4 and people get to know each other', run: () => { const on = ixOn(); on.forEach(a => eng(a, 4)); for (let i = 0; i < 3 && on.length > 1; i++) { const a = pick(on), b = pick(on.filter(x => x !== a)); if (b) { try { adjust(a, b, 6, 0); adjust(b, a, 6, 0); } catch (e) { } } } kpiAdd('culture', .8); return 'A great evening. New friendships, a few terrible dance moves.'; } }),
  fun: o => ({ l: '🏆 Run a tournament', cost: o.lv >= 2 || o.g === 'big' ? 2.5 : 1, cd: 2, h: 'Engagement +2 for all, +6 for the winner, small chance of a rivalry', run: () => { const on = ixOn(); on.forEach(a => eng(a, 2)); const w = pick(on); if (w) { eng(w, 4); say(w, pick(['Easy.', 'Never in doubt.', 'Rematch? No? Thought so.']), 6); } if (Math.random() < .15 && on.length > 1) { const l = pick(on.filter(x => x !== w)); if (l) { mood(l, 'stress', 8); return `${w ? w.name : 'Someone'} won. ${l.name} is not taking it well.`; } } return `${w ? w.name : 'Someone'} won, to loud applause.`; } }),
  focus: o => ({ l: o.id === 'lab' ? '🧪 Hackathon' : '🎯 Focus sprint', cost: o.id === 'lab' ? 3 : 1, cd: 2, h: o.id === 'lab' ? 'Product +1.5, Platform +0.5, a chance of a breakthrough' : 'Product +0.8, culture +0.4', run: () => { if (o.id === 'lab') { kpiAdd('product', 1.5); kpiAdd('platform', .5); if (Math.random() < .25) { kpiAdd('product', 2); return 'Someone built something brilliant overnight: Product +2 more.'; } return 'A weekend of snacks and prototypes. Two are worth keeping.'; } kpiAdd('product', .8); kpiAdd('culture', .4); return 'A quiet, productive afternoon.'; } }),
  work: o => o.id === 'bell' || o.id === 'bell2' ? ({ l: '🔔 Ring the bell', cost: 0, cd: 1, h: 'Pipeline +1, sales ×1.04 for a day, the floor cheers', run: () => { kpiAdd('pipeline', 1); addMod('push', 1.04, 1, '🔔', 'Bell rung', 'good'); ixOn().forEach(a => eng(a, 1)); return 'DING! A deal is celebrated and the whole floor is buzzing.'; } })
    : o.id === 'screens' || o.id === 'screens2' ? ({ l: '📊 Review the numbers', cost: 0, cd: .5, h: 'Strategy +0.5 and a hint about what to do next', run: () => { kpiAdd('strategy', .5); const h = document.querySelector('#kbar .kn'); return 'The wall lights up. ' + (h ? h.textContent.replace(/\s+/g, ' ').replace(/⭐.*$/, '').trim() : 'Everything looks steady.'); } })
    : o.id === 'hub' ? ({ l: '📞 Call a key customer', cost: 0, cd: 2, h: 'NPS +1.5, Brand +0.5', run: () => { kpiAdd('nps', 1.5); kpiAdd('brand', .5); return 'A merchant tells you what they actually need. It is not what you assumed.'; } })
    : o.id === 'security' || o.id === 'security2' ? ({ l: '🛡️ Run a security drill', cost: 1.5, cd: 3, h: 'Platform +1, fewer incidents for a while', run: () => { kpiAdd('platform', 1); addMod('churn', -.15, 10, '🛡️', 'Drill readiness', 'good'); return 'The drill finds one real gap and closes it.'; } })
    : ({ l: '💼 Working lunch', cost: .8, cd: 1.5, h: 'Pipeline +0.5, culture +0.3', run: () => { kpiAdd('pipeline', .5); kpiAdd('culture', .3); return 'Good ideas over sandwiches.'; } })
};
const ixKind = o => o.use && o.use.k ? o.use.k : (o.use && o.use.kind) || null;

let ixHit = null, ixEl = null;
function ixItems() { const out = [];
  try { OFFICE.forEach(o => { const im = OS[o.id]; if (im && SIM.office && SIM.office[o.id]) out.push({ type: 'perk', id: o.id, o, x: im.x - 4, y: im.y - 4, w: im.width + 8, h: im.height + 8 }); }); } catch (e) { }
  try { Object.keys(CAMP_B).forEach(id => { const bd = BUILDINGS[id]; if (bd) out.push({ type: 'bld', id, x: bd.x * TILE, y: bd.y * TILE, w: bd.w * TILE, h: bd.h * TILE }); }); } catch (e) { }
  return out; }
function ixFind(wx, wy) { const items = ixItems(); let best = null; items.forEach(it => { if (wx >= it.x && wx <= it.x + it.w && wy >= it.y && wy <= it.y + it.h) { if (!best || (it.type === 'perk' && best.type === 'bld')) best = it; } }); return best; }

function ixHTML(it) { const IXd = IX();
  if (it.type === 'perk') { const o = it.o, k = ixKind(o) || (o.g === 'work' ? 'work' : o.g === 'fun' ? 'fun' : null), mk = IXA[k], act = mk ? mk(o) : null, up = OFFICE.find(x => x.req === o.id && !(SIM.office && SIM.office[x.id])), lv = o.lv || 1;
    const bad = act && (ixCd(it.id) > 0 ? `Ready in ${Math.ceil(ixCd(it.id))}d` : SIM.fin.cash < act.cost + 200 ? `Needs ${ixK(act.cost)} + £200k buffer` : '');
    return `<div class="ix-h"><span class="ix-i">${o.ic}</span><div><b>${esc(o.n)}</b><div class="ix-s">Tier ${lv} · ${ixPerk(o)}</div></div><button class="ix-x" data-ix="close" aria-label="Close">✕</button></div><div class="ix-d">${esc(o.d || '')}</div>
    ${act ? `<button class="ix-b ${bad ? 'is-dis' : ''}" data-ix="act" ${bad ? 'aria-disabled="true"' : ''}><b>${act.l}</b><span>${act.cost ? ixK(act.cost) + ' · ' : 'free · '}${act.h}</span>${bad ? `<em>${bad}</em>` : ''}</button>` : ''}
    ${up ? `<button class="ix-b alt" data-ix="up:${up.id}"><b>⬆ Upgrade: ${up.ic} ${esc(up.n)}</b><span>${ixK(up.cost)} one-off${up.run ? ' + ' + ixK(up.run) + '/mo' : ''} · ${ixPerk(up)}</span></button>` : ''}`; }
  const id = it.id, lv = campLv(id), nxt = lv < CAMP_N.length ? CAMP_N[lv] : null, staff = campStaff(id), cost = CAMP_COST[lv], busy = CAMP().bld[id];
  const walk = ixCd('walk_' + id) > 0 ? `Back in ${Math.ceil(ixCd('walk_' + id))}d` : '';
  return `<div class="ix-h"><span class="ix-i">${CAMP_B[id][0]}</span><div><b>${CAMP_B[id][1]}</b><div class="ix-s">${CAMP_N[lv - 1]} · ${staff.length} people · output +${Math.round(CAMP_OUT[lv - 1] * 100)}%</div></div><button class="ix-x" data-ix="close" aria-label="Close">✕</button></div>
  <div class="ix-d">${staff.length ? staff.slice(0, 8).map(a => esc(a.name)).join(', ') : 'Nobody is in right now.'}</div>
  <button class="ix-b ${walk ? 'is-dis' : ''}" data-ix="walk" ${walk ? 'aria-disabled="true"' : ''}><b>🚶 Walk the floor</b><span>free · everyone here: engagement +3; you hear what is on their mind</span>${walk ? `<em>${walk}</em>` : ''}</button>
  ${busy ? `<div class="ix-d">🏗 Upgrade in progress…</div>` : nxt ? `<button class="ix-b alt" data-ix="camp"><b>⬆ Upgrade to ${nxt}</b><span>${ixK(cost)} · output +${Math.round(CAMP_OUT[lv] * 100)}%, engagement up, running cost ${ixK(CAMP_RUN[lv])}/mo</span></button>` : '<div class="ix-d">Fully upgraded: a landmark.</div>'}`; }

function ixShow(it, sx, sy) { ixHit = it; if (!ixEl) { ixEl = document.createElement('div'); ixEl.id = 'ixn'; document.body.appendChild(ixEl); ixEl.addEventListener('click', ixClick); }
  ixEl.innerHTML = ixHTML(it); ixEl.style.display = 'block'; const w = Math.min(300, innerWidth - 16), m = document.body.classList.contains('m');
  if (m) { ixEl.style.left = '8px'; ixEl.style.right = '8px'; ixEl.style.top = 'auto'; ixEl.style.bottom = 'calc(var(--shh,92px) + 8px)'; ixEl.style.width = 'auto'; }
  else { ixEl.style.width = w + 'px'; ixEl.style.right = 'auto'; ixEl.style.bottom = 'auto'; ixEl.style.left = Math.max(8, Math.min(innerWidth - w - 8, sx + 14)) + 'px'; ixEl.style.top = Math.max(54, Math.min(innerHeight - 260, sy - 20)) + 'px'; } }
function ixClose() { if (ixEl) ixEl.style.display = 'none'; ixHit = null; }
function ixClick(e) { const b = e.target.closest('[data-ix]'); if (!b || !ixHit) return; const a = b.dataset.ix, it = ixHit; e.stopPropagation();
  if (a === 'close') return ixClose();
  if (b.classList.contains('is-dis')) { toast('⏳', 'Not yet', (b.querySelector('em') || {}).textContent || 'Try again soon', 'bad'); return; }
  if (a === 'act') { const o = it.o, k = ixKind(o) || (o.g === 'work' ? 'work' : o.g === 'fun' ? 'fun' : null), act = IXA[k](o); if (SIM.fin.cash < act.cost + 200) return toast('🚫', 'Not enough cash', 'You need a £200k buffer on top.', 'bad'); if (act.cost) finOneOff(act.l.replace(/^\S+\s/, ''), act.cost); const r = act.run(); IX().cd[it.id] = SIM.min + act.cd * 1440; IX().uses++; addXP(6, 'used a campus perk'); sfx('coin'); ixFx(it); toast(o.ic, o.n, r); ixShow(it, parseFloat(ixEl.style.left), parseFloat(ixEl.style.top) + 20); return; }
  if (a.startsWith('up:')) { const r = buyOffice(a.slice(3)); toast(r.ok ? '⬆' : '🚫', r.ok ? 'Upgrade bought' : 'Cannot upgrade', r.msg || 'It will appear on the map shortly', r.ok ? undefined : 'bad'); ixClose(); return; }
  if (a === 'camp') { const m = campStart(it.id); if (m) toast('🚫', 'Cannot upgrade', m, 'bad'); ixClose(); return; }
  if (a === 'walk') { const on = campStaff(it.id); on.forEach(x => eng(x, 3)); const who = on.length ? pick(on) : null; IX().cd['walk_' + it.id] = SIM.min + 1440 * 1.5; IX().uses++; addXP(5, 'walked the floor'); let line = 'It is quiet.'; if (who) { const m = (who.mem || []).slice(-1)[0]; line = `${who.name} (${who.role}): “${(m && (m.t || m.text)) ? String(m.t || m.text).slice(0, 80) : pick(['We could ship faster if we had fewer meetings.', 'The coffee machine is the real CEO.', 'I think we are onto something.', 'Can we talk about the roadmap?', 'Honestly? Good week.'])}”`; } toast('🚶', 'You walk the floor', line); ixShow(it, parseFloat(ixEl.style.left), parseFloat(ixEl.style.top) + 20); } }
function ixFx(it) { try { const sc = UI.sc, cx = it.x + it.w / 2, cy = it.y + 4; for (let i = 0; i < 8; i++) sc.spawnPart('spark', cx + rnd(-8, 8), cy + rnd(-6, 6), rnd(-24, 24), rnd(-50, -10), .8, .8, 21000); confetti && confetti(14); } catch (e) { } }

// hook the scene: hover cursor + tooltip, click to open
function ixAttach() { const sc = UI.sc; if (!sc || !sc.input || sc.__ix) return; sc.__ix = 1; const cam = sc.cameras.main; let tip = document.createElement('div'); tip.id = 'ixtip'; document.body.appendChild(tip);
  sc.input.on('pointermove', p => { if (p.isDown || !SIM.biz || !SIM.biz.build) { tip.style.display = 'none'; return; } const w = cam.getWorldPoint(p.x, p.y), it = ixFind(w.x, w.y), cv = sc.game.canvas; const onAgent = SIM.agents.some(a => { const v = sc.vs(a); return !v.off && Math.hypot(v.x - w.x, v.y - 22 - w.y) < 24; });
    if (it && !onAgent) { cv.style.cursor = 'pointer'; tip.textContent = '👆 ' + (it.type === 'perk' ? it.o.n : CAMP_B[it.id][1]) + ': click to use'; tip.style.display = 'block'; tip.style.left = (p.x + 16) + 'px'; tip.style.top = (p.y + 52) + 'px'; } else { cv.style.cursor = ''; tip.style.display = 'none'; } });
  const _cw = sc.clickWorld.bind(sc); sc.clickWorld = function (p) { const w = cam.getWorldPoint(p.x, p.y), before = SIM.selected; _cw(p); if (!SIM.selected) { const it = ixFind(w.x, w.y); if (it) { ixShow(it, p.x, p.y + 46); return; } } ixClose(); }; }
setInterval(() => { try { ixAttach(); if (ixEl && ixEl.style.display === 'block' && ixHit) { const keep = ixEl.style.left, top = ixEl.style.top; if (ixEl._h !== undefined) { } } } catch (e) { } }, 600);
document.addEventListener('keydown', e => { if (e.key === 'Escape') ixClose(); });
{ const st = document.createElement('style'); st.textContent = `#ixn{position:fixed;z-index:42;display:none;background:rgba(18,14,32,.97);border:1px solid #7be0d0;border-radius:12px;padding:10px;box-shadow:0 10px 30px rgba(0,0,0,.6);font:13px/1.35 'Segoe UI',system-ui,sans-serif;color:#f3ecff}
#ixn .ix-h{display:flex;gap:8px;align-items:center}#ixn .ix-i{font-size:28px}#ixn .ix-s{font-size:11px;color:#a99fc4}#ixn .ix-x{margin-left:auto;background:none;border:0;color:#a99fc4;font-size:16px;cursor:pointer;min-width:32px;min-height:32px}
#ixn .ix-d{margin:8px 0;font-size:12px;color:#c9c2e0}#ixn .ix-b{display:block;width:100%;text-align:left;margin-top:6px;padding:8px 10px;border-radius:9px;border:1px solid rgba(123,224,208,.5);background:rgba(123,224,208,.12);color:#fff;cursor:pointer;font:inherit}#ixn .ix-b b{display:block}#ixn .ix-b span{display:block;font-size:11px;color:#b9d8d2;margin-top:2px}#ixn .ix-b em{display:block;font-size:11px;color:#ff9a8a;font-style:normal;margin-top:2px}
#ixn .ix-b.alt{border-color:rgba(255,207,106,.5);background:rgba(255,207,106,.1)}#ixn .ix-b.alt span{color:#e6d6a8}#ixn .ix-b:hover{filter:brightness(1.15)}
#ixtip{position:fixed;z-index:41;display:none;pointer-events:none;background:rgba(18,14,32,.92);border:1px solid #7be0d0;border-radius:8px;padding:3px 8px;font:600 11px 'Segoe UI',system-ui,sans-serif;color:#fff}`; document.head.appendChild(st); }
