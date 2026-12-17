// ===== Wave 3: the town is the game =====

// ---------- 16. the high street is the scoreboard ----------
const STREET = [[8, 2], [35, 3], [9, 4], [38, 7], [20, 12], [7, 8], [21, 15], [32, 10], [1, 12], [1, 22], [4, 23], [12, 23], [15, 23], [18, 23], [20, 17], [31, 23]];
const ownerCol = id => id === 'you' ? 0x2fb8a4 : parseInt((SIM.comps.find(c => c.id === id) || { col: '#8a8a9a' }).col.slice(1), 16);
const ownerName = id => id === 'you' ? 'POStown' : (SIM.comps.find(c => c.id === id) || { name: 'nobody' }).name;
// share the shops out in proportion, moving as few as possible
function streetOwners() {
  const b = SIM.biz, ids = ['you'].concat(SIM.comps.map(c => c.id)), sh = ids.map(id => id === 'you' ? SIM.share : SIM.comps.find(c => c.id === id).share), tot = sh.reduce((s, x) => s + x, 0) || 1;
  const exact = sh.map(x => x / tot * STREET.length), want = exact.map(Math.floor);
  exact.map((x, i) => [x - want[i], i]).sort((a, z) => z[0] - a[0]).slice(0, STREET.length - want.reduce((s, x) => s + x, 0)).forEach(([, i]) => want[i]++);
  const cur = b.street && b.street.length === STREET.length ? b.street.slice() : null;
  if (!cur) { const all = []; ids.forEach((id, i) => { for (let k = 0; k < want[i]; k++) all.push(id); }); return b.street = stShuffle(all); }
  const have = ids.map(id => cur.filter(x => x === id).length), free = [];
  ids.forEach((id, i) => { for (let k = cur.length - 1; k >= 0 && have[i] > want[i]; k--) if (cur[k] === id && !free.includes(k)) { free.push(k); have[i]--; } });
  ids.forEach((id, i) => { while (have[i] < want[i] && free.length) { cur[free.pop()] = id; have[i]++; } });
  return b.street = cur;
}
let streetG = [], streetSc = null;
function streetPaint(o, id) {
  const g = o.g, col = ownerCol(id), mine = id === 'you'; g.clear();
  g.fillStyle(0x000000, .25).fillEllipse(0, 2, 44, 9); g.fillStyle(mine ? 0xf4e6c8 : 0xc9c3d6).fillRect(-18, -26, 36, 28);
  for (let i = 0; i < 6; i++) g.fillStyle(i % 2 ? 0xfff6e6 : col).fillRect(-21 + i * 7, -30, 7, 9);
  g.fillStyle(col).fillRect(-21, -36, 42, 6); g.fillStyle(mine ? 0xffd86a : 0x5a6a8a).fillRect(-13, -17, 11, 9); g.fillStyle(0x5a4030).fillRect(4, -14, 9, 16);
  if (mine) { g.fillStyle(0xffffff).fillRect(17, -52, 2, 18); g.fillStyle(0x2fb8a4).fillRect(19, -52, 11, 8); }
}
function streetDraw() {
  const sc = typeof UI !== 'undefined' && UI.sc; if (!sc || !sc.add || !SIM.biz || !SIM.biz.teamDone) return;
  if (streetSc !== sc) { streetSc = sc; streetG = []; }
  const own = streetOwners(); let gained = 0, lost = 0;
  STREET.forEach(([tx, ty], i) => {
    let o = streetG[i];
    if (!o) { const x = tx * TILE + 16, y = ty * TILE + 30, g = sc.add.graphics(), box = sc.add.container(x, y, [g]).setDepth(y); box.setSize(44, 44); box.setInteractive(new Phaser.Geom.Rectangle(0, -20, 44, 56), Phaser.Geom.Rectangle.Contains); o = streetG[i] = { box, g, id: null, x, y };
      box.on('pointerup', () => toast('🏘', `This shop uses ${ownerName(o.id)}`, o.id === 'you' ? 'Look after them.' : 'Win share and it will change hands.', '')); }
    if (o.id !== own[i]) {
      const was = o.id; o.id = own[i]; streetPaint(o, o.id);
      if (was !== null && !window.QA) { if (o.id === 'you') gained++; else if (was === 'you') lost++; const c = sc.add.circle(o.x, o.y - 16, 12, ownerCol(o.id), .85).setDepth(99999); sc.tweens.add({ targets: c, scale: 6, alpha: 0, duration: 800, repeat: 1, onComplete: () => c.destroy() }); }
    }
  });
  const n = own.filter(x => x === 'you').length;
  if (gained) headline('🏘', `A shop on the high street switched to you: ${n} of ${STREET.length}`, false); if (lost) headline('🏚', `A high-street shop left you: ${n} of ${STREET.length}`, false);
  const chip = document.getElementById('street'), h = `🏘 High street <b>${n}</b> of ${STREET.length}`; if (chip && chip._h !== h) { chip.innerHTML = h; chip._h = h; }
}
{ const chip = document.createElement('button'); chip.id = 'street'; chip.type = 'button'; chip.style.display = 'none'; document.body.appendChild(chip); chip.onclick = () => { UI.sc.fit(); toast('🏘', 'Your high street', 'Teal shops use you. Win market share to repaint the town.', ''); }; }
setInterval(() => { try { streetDraw(); const c = document.getElementById('street'); if (c) c.style.display = SIM.biz && SIM.biz.teamDone && !document.querySelector('.jcard') && (document.getElementById('pop') || {}).hidden !== false ? '' : 'none'; } catch (e) { console.warn('street', e); } }, 1500);

// ---------- 17. a founder career that outlives each company ----------
const careerGet = () => { try { return JSON.parse(localStorage.getItem('pt_career') || '[]'); } catch (e) { return []; } };
function careerAdd(kind) {
  try { if (window.QA) return; const F = finalScore(), L = careerGet(); L.unshift({ d: new Date().toISOString().slice(0, 10), kind, day: SIM.day(), grade: bsGrade(F.v)[1], score: F.total, share: +SIM.share.toFixed(1), scn: (SIM.biz.scn && SIM.biz.scn.id) || 'classic' }); localStorage.setItem('pt_career', JSON.stringify(L.slice(0, 30))); } catch (e) { console.warn('career', e); }
}
{ const _go = gameOver; gameOver = function (r) { const had = SIM.over; _go.apply(this, arguments); if (!had) careerAdd('lost'); }; }
{ const _er = endRun; endRun = function (k) { const had = SIM.flags.ended; _er.apply(this, arguments); if (!had) careerAdd(k === 'exit' ? 'exit' : 'won'); }; }
function careerShow() {
  const L = careerGet(), best = L.reduce((m, x) => Math.max(m, x.score), 0), wins = L.filter(x => x.kind === 'won'), el = document.createElement('div'); el.id = 'career';
  const done = Object.entries(SCN).map(([k, s]) => `<span class="cr-s ${wins.some(x => x.scn === k) ? 'on' : ''}">${wins.some(x => x.scn === k) ? '✔' : '○'} ${s.n}</span>`).join('');
  el.innerHTML = `<div class="cr-box"><h2>Founder career</h2><p>${L.length} compan${L.length === 1 ? 'y' : 'ies'} · ${wins.length} won · best score ${best.toLocaleString('en-GB')}</p><h3>Stories conquered</h3><div class="cr-row">${done}</div><h3>Past companies</h3>${L.length ? L.slice(0, 8).map(x => `<div class="cr-l"><span>${x.d}</span><span>${x.kind === 'won' ? '🏆 Won' : x.kind === 'exit' ? '🤝 Sold' : '💤 Closed'} day ${x.day}</span><span>${(SCN[x.scn] || {}).n || ''}</span><b>${x.grade} · ${x.score.toLocaleString('en-GB')}</b></div>`).join('') : '<p>None yet. Your first company is waiting.</p>'}<button type="button">Close</button></div>`;
  el.querySelector('button').onclick = () => el.remove(); document.body.appendChild(el);
}
addEventListener('load', () => { const sub = document.querySelector('#welcome .wl-sub'); if (!sub) return;
  const pick = localStorage.getItem('pt_scn') || '', box = document.createElement('div'); box.className = 'cr-mode';
  const extra = document.createElement('div'); extra.className = 'cr-wel'; extra.innerHTML = '<button type="button" id="crBtn">🏛 Founder career</button>';
  box.innerHTML = `<label for="scnPick">Game mode</label><select id="scnPick"><option value="">Surprise me</option>${Object.entries(SCN).map(([k, s]) => `<option value="${k}" ${pick === k ? 'selected' : ''}>${s.n}</option>`).join('')}</select><p id="scnAbout"></p>`;
  sub.prepend(box); sub.querySelector('#wnew').after(extra);
  const sel = box.querySelector('#scnPick'), about = () => { box.querySelector('#scnAbout').textContent = (sel.value ? SCN[sel.value].tag : 'A story is picked for you at random.') + (document.getElementById('wnew').style.display === 'none' ? '' : ' Used when you start a new company.'); };
  about(); sel.onchange = () => { if (sel.value) localStorage.setItem('pt_scn', sel.value); else localStorage.removeItem('pt_scn'); about(); }; extra.querySelector('#crBtn').onclick = careerShow; });

// ---------- 18. Friday night rush: a hands-on till mini-game ----------
function rushPlay() {
  if (document.getElementById('rush')) return; if (typeof closePop === 'function') closePop(); document.querySelectorAll('.jcard').forEach(e => e.remove());
  const prev = SIM.paused; UI.setSpeed(0);
  const platform = SIM.kpi.platform ?? 60, product = SIM.kpi.product ?? 60, serve = clamp(3 - (product - 50) / 60, 1.7, 3.4), glitch = clamp((100 - platform) / 260, .03, .22);
  const el = document.createElement('div'); el.id = 'rush'; el.className = 'jcard';
  el.innerHTML = `<div class="ru-box"><h2>Friday night rush</h2><p class="ru-help">Tap a free till to serve. Tap a frozen till to restart it. Better platform means fewer freezes; better product means faster serving.</p><div class="ru-top"><b id="ruTime">40</b><span id="ruScore">Served 0 · Walked out 0</span></div><div class="ru-q" id="ruQ" aria-live="polite"></div><div class="ru-tills">${[0, 1, 2].map(i => `<button type="button" class="ru-till" data-t="${i}"><span class="ru-face"></span><b>Till ${i + 1}</b><i></i><em>Ready</em></button>`).join('')}</div><div class="ru-foot"><button type="button" id="ruGo">Start</button><button type="button" id="ruOut">Not tonight</button></div></div>`;
  document.body.appendChild(el);
  const tills = [0, 1, 2].map(() => ({ left: 0, frozen: false })), btn = [...el.querySelectorAll('.ru-till')]; let q = 3, served = 0, walked = 0, time = 40, tick = 0, timer = null, over = false;
  const draw = () => {
    el.querySelector('#ruTime').textContent = Math.ceil(time) + 's'; el.querySelector('#ruScore').textContent = `Served ${served} · Walked out ${walked}`;
    el.querySelector('#ruQ').innerHTML = `Queue: ${'<span>🧍</span>'.repeat(q)}${q ? '' : ' empty'}`;
    tills.forEach((t, i) => { const b = btn[i]; b.classList.toggle('busy', t.left > 0 && !t.frozen); b.classList.toggle('froz', t.frozen); b.querySelector('em').textContent = t.frozen ? 'FROZEN, tap!' : t.left > 0 ? 'Serving' : 'Ready'; b.querySelector('i').style.width = t.left > 0 ? (100 - t.left / serve * 100) + '%' : '0'; });
  };
  const end = () => {
    over = true; clearInterval(timer); const good = served >= 34 && walked <= 3, cust = served * 7;
    if (timer) { bonusCust(cust / merchants()); if (good) { kpiAdd('nps', 2); kpiAdd('brand', 2); } else if (walked > 8) kpiAdd('nps', -2); SIM.biz.rushDay = SIM.day(); SIM.biz.rushBest = Math.max(SIM.biz.rushBest || 0, served); }
    el.querySelector('.ru-box').innerHTML = `<h2>${good ? 'What a night' : walked > 8 ? 'Rough night' : 'You got through it'}</h2><p><b>${served}</b> served, <b>${walked}</b> walked out. Your best: ${SIM.biz.rushBest || served}.</p><p>The shop tells its neighbours: <b>+${cust} customers</b>${good ? ', and your reputation rises' : walked > 8 ? ', but the queue hurt your reputation' : ''}.</p><div class="ru-foot"><button type="button" id="ruOut">Back to the town</button></div>`;
    sfx(good ? 'win' : 'blip'); el.querySelector('#ruOut').onclick = shut;
  };
  const shut = () => { clearInterval(timer); el.remove(); if (!prev && !SIM.over) UI.setSpeed(UI.lastSpeed || 1); };
  btn.forEach((b, i) => b.onclick = () => { const t = tills[i]; if (!timer || over) return; if (t.frozen) { t.frozen = false; sfx('blip'); } else if (t.left <= 0 && q > 0) { q--; t.left = serve; } draw(); });
  el.querySelector('#ruOut').onclick = shut;
  el.querySelector('#ruGo').onclick = e => { e.target.remove(); el.querySelector('.ru-help').textContent = 'Keep the queue moving.';
    timer = setInterval(() => { time -= .1; tick++; const gap = time > 25 ? 12 : time > 10 ? 9 : 7; if (tick % gap === 0) { if (q < 9) q++; else walked++; }
      tills.forEach(t => { if (t.left > 0 && !t.frozen) { if (Math.random() < glitch * .1) t.frozen = true; else { t.left -= .1; if (t.left <= 0) { served++; sfx('coin'); } } } });
      draw(); if (time <= 0) end(); }, 100); };
  draw();
}
POPS.rush = { t: '🌙 Friday night rush', key: 'u', html: () => { const wait = 5 - (SIM.day() - (SIM.biz.rushDay || -9)); return `<p>Lend a hand on a shop floor and see your product work. Best so far: <b>${SIM.biz.rushBest || 0}</b> served.</p>${wait > 0 ? `<p class="sm mut">The team can do this again in ${wait} day${wait > 1 ? 's' : ''}.</p>` : '<button type="button" class="btn" data-rush="1">Play tonight’s rush</button>'}`; } };
HUBS.find(h => h.id === 'grow').items.push(['pop', 'rush', 'Friday rush', 3]);
document.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-rush]')) { e.stopPropagation(); rushPlay(); } }, true);
setInterval(() => { try { const b = SIM.biz; if (!b || !b.teamDone || window.QA || stage() < 3 || moBusy()) return; if (b.rushAsk === undefined) b.rushAsk = SIM.day() + 3; if (SIM.day() < b.rushAsk || SIM.day() - (b.rushDay || -9) < 5) return;
  b.rushAsk = SIM.day() + 9 + Math.floor(Math.random() * 4); const s = pick(moShops()) || { n: 'Fry Day', c: '#d8584a' };
  const M = moment('shop', { sign: s.n.toUpperCase().slice(0, 14), c: s.c, look: { top: '#e0873a', hair: '#2a1a14' }, phase: 'ring' });
  M.say({ kicker: '🌙 Friday night', title: `${s.n} is slammed`, text: 'The queue is out of the door. Lend a hand on the tills?', btns: [{ l: 'Roll up your sleeves', run: () => M.close(rushPlay) }, { l: 'Not tonight', ghost: 1, run: () => M.close() }] }); } catch (e) { console.warn('rush', e); } }, 2000);

// ---------- 19. rival showdowns, and a leader that fights back ----------
function duelDaily() {
  const b = SIM.biz; if (!b || !b.build || !b.teamDone || SIM.over || (!window.QA && stage() < 4)) return; const d = SIM.day(), D = b.duel, top = SIM.comps.slice().sort((a, z) => z.share - a.share)[0];
  if (D) {
    const c = SIM.comps.find(x => x.id === D.id), got = merchants() - D.start;
    if (c && got >= D.target) { b.duel = null; const n = warShift(c, D.target * .4); SIM.fin.cash += 150; kpiAdd('brand', 3); headline('🏆', `You won the showdown with ${c.name}: £150k and ${n} of their merchants`, true); if (!window.QA) { toast('🏆', 'Showdown won', `${c.name} pays up`, 'big'); confetti(40); } }
    else if (d >= D.until || !c) { b.duel = null; if (c) { const n = -warShift(c, -D.target * .4); kpiAdd('brand', -3); headline('⚔️', `${c.name} won the showdown and took ${n} merchants`, true); if (!window.QA) toast('⚔️', 'Showdown lost', `${c.name} took ${n} merchants`, 'bad'); } }
  } else if (d >= (b.duelNext || 22) && !b.duelOffer) {
    const above = SIM.comps.filter(c => c.share > SIM.share).sort((a, z) => a.share - z.share)[0] || top; b.duelNext = d + 16 + Math.floor(Math.random() * 6);
    b.duelOffer = { id: above.id, target: Math.max(200, Math.round(merchants() * .05 / 10) * 10) };
    if (window.QA) { b.duel = { id: above.id, start: merchants(), target: b.duelOffer.target, until: d + 5 }; b.duelOffer = null; }
  }
  // close to the top, the leader stops being polite
  if (top && d > 20 && SIM.share > top.share - 3 && top.share < 30) { top.share += .2; if (!b.fightback) { b.fightback = 1; if (typeof WAR === 'function') WAR().next = Math.min(WAR().next, d + 2); storyCard({ ic: '🔥', kicker: 'The leader fights back', title: `${top.name} has noticed you`, text: 'You are close enough to take the top spot, so they are spending to keep it. Their share will climb and their attacks will come sooner.', cont: 'Bring it on' }); } }
}
{ const _od = orgDaily; orgDaily = function () { _od(); try { duelDaily(); } catch (e) { console.warn('duel', e); } }; }
{ const chip = document.createElement('button'); chip.id = 'duel'; chip.type = 'button'; chip.style.display = 'none'; document.body.appendChild(chip); chip.onclick = () => openPop('perf', 'mk'); }
setInterval(() => { try {
  const b = SIM.biz, chip = document.getElementById('duel'); if (!b || !b.teamDone) return; const D = b.duel, c = D && SIM.comps.find(x => x.id === D.id), up = document.querySelector('.jcard') || (document.getElementById('pop') || {}).hidden === false;
  chip.style.display = c && !up ? '' : 'none'; if (c) { const h = `⚔️ Showdown with ${esc(c.name)}: <b>${Math.max(0, merchants() - D.start)}</b> of ${D.target} · ${Math.max(0, D.until - SIM.day())}d`; if (chip._h !== h) { chip.innerHTML = h; chip._h = h; } }
  const O = b.duelOffer; if (!O || window.QA || moBusy()) return; const r = SIM.comps.find(x => x.id === O.id); if (!r) { b.duelOffer = null; return; }
  const who = (CEO[r.id] && CEO[r.id].n) || `The head of ${r.name}`, M = moment('bid', { col: r.col, name: r.name });
  M.say({ kicker: '⚔️ Showdown', title: `${who} challenges you`, who: who + ':', quote: 'Five days. Show me you can grow, or hand me your merchants.', text: `Add <b>${O.target} customers</b> in 5 days: win £150k and some of theirs. Miss it and they take some of yours.`,
    btns: [{ l: 'Accept the showdown', run: () => { b.duelOffer = null; b.duel = { id: r.id, start: merchants(), target: O.target, until: SIM.day() + 5 }; M.close(); } }, { l: 'Decline', h: 'Brand −2', ghost: 1, run: () => { b.duelOffer = null; kpiAdd('brand', -2); M.close(); } }] });
} catch (e) { console.warn('duel chip', e); } }, 1000);

{ const st = document.createElement('style'); st.textContent = `
body:not(.m) #kbar{left:calc(50% + 160px);width:max-content;max-width:calc(100vw - 344px);flex-wrap:wrap;justify-content:center}body:not(.m) #kbar .kt{min-width:0;flex:0 1 auto;padding:3px 7px}body:not(.m) #kbar .kt.big{min-width:0}body.lv1:not(.m) #kbar{left:50%}
#street,#duel{position:fixed;z-index:11;right:10px;border:1px solid var(--bd);background:rgba(13,18,30,.92);color:#C7D6EE;border-radius:999px;padding:5px 13px;min-height:32px;cursor:pointer;font:12px 'Segoe UI',system-ui,sans-serif}#street{top:54px}#street b,#duel b{color:#7be0d0}#duel{top:92px;border-color:#ff7a7a}
body.lv1 #street{left:10px;right:auto}body.m #street{top:auto;bottom:calc(var(--shh,92px) + 8px);right:8px}body.m #duel{top:232px;right:8px}body.m.coach-open #street{display:none!important}
.cr-wel{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;align-items:center}.cr-mode{width:min(360px,100%);box-sizing:border-box;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.14);border-radius:12px;padding:10px 12px;display:flex;flex-direction:column;gap:6px}.cr-mode label{color:#fff;font-weight:600;font-size:12.5px}.cr-mode p{margin:0;font-size:12px;line-height:1.45;color:#b8b0d4}.cr-mode select{width:100%;background:#241d38;color:#fff;border:1px solid rgba(255,255,255,.3);border-radius:8px;min-height:40px;padding:4px 8px;font:inherit}
#career{position:fixed;inset:0;z-index:80;background:rgba(8,6,16,.9);display:flex;align-items:safe center;justify-content:center;overflow:auto;padding:12px}.cr-box{background:#0D223E;border:1px solid #ffd86a;border-radius:14px;padding:18px;width:min(560px,100%);color:#C7D6EE;font:13px/1.5 'Segoe UI',system-ui,sans-serif}.cr-box h2,.cr-box h3{color:#fff;margin:8px 0}.cr-row{display:flex;flex-wrap:wrap;gap:6px}.cr-s{border:1px solid rgba(255,255,255,.2);border-radius:999px;padding:3px 10px}.cr-s.on{border-color:#ffd86a;color:#ffd86a}.cr-l{display:grid;grid-template-columns:90px 1fr 1fr auto;gap:8px;padding:4px 0;border-bottom:1px solid rgba(255,255,255,.08)}.cr-box button{margin-top:12px;width:100%;min-height:42px;border:0;border-radius:9px;background:#ffd86a;color:#0D223E;font-weight:700;cursor:pointer}
#rush{position:fixed;inset:0;z-index:64;background:rgba(8,6,16,.88);display:flex;align-items:safe center;justify-content:center;overflow:auto;padding:12px}.ru-box{background:#0D223E;border:1px solid #ffd86a;border-radius:14px;padding:18px;width:min(520px,100%);color:#C7D6EE;font:14px/1.45 'Segoe UI',system-ui,sans-serif;text-align:center}.ru-box h2{color:#fff;margin:0 0 6px}.ru-top{display:flex;justify-content:space-between;align-items:center;margin:8px 0}.ru-top b{font:700 26px var(--px);color:#ffd86a}
.ru-q{min-height:34px;background:#17305a;border-radius:10px;padding:6px 10px;font-size:18px;text-align:left}.ru-tills{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:10px 0}.ru-till{min-height:120px;border-radius:12px;border:2px solid #5b8fd0;background:#17305a;color:#fff;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;touch-action:manipulation}.ru-till i{display:block;height:6px;background:#7be07a;border-radius:3px;align-self:flex-start;margin:0 8px;max-width:calc(100% - 16px)}.ru-till em{font-style:normal;font-size:12px}.ru-till.busy{border-color:#7be07a}.ru-till.froz{border-color:#ff7a7a;background:#5a1824;animation:ruz .5s infinite}@keyframes ruz{50%{transform:translateX(3px)}}
.ru-face{width:34px;height:26px;border-radius:5px;background:#0d223e;border:3px solid #9FC3FF}.ru-till.froz .ru-face{background:#ff7a7a}.ru-foot{display:flex;gap:8px;justify-content:center;margin-top:8px}.ru-foot button{min-height:44px;padding:8px 20px;border-radius:9px;border:1px solid #ffd86a;background:#ffd86a;color:#0D223E;font-weight:700;cursor:pointer}.ru-foot #ruOut{background:none;color:#C7D6EE}
@media (prefers-reduced-motion:reduce){.ru-till.froz{animation:none}}`; document.head.appendChild(st); }
window.WAVE3 = 1;
