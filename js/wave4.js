// ===== Wave 4: longer, deeper, and launch polish =====
const quiet = () => moBusy() || !!document.getElementById('rush');

// ---------- 21. ten-day promises to the board ----------
const PROMISES = [
  { id: 'grow', t: () => Math.round(merchants() * 1.12 / 100) * 100, n: v => `Reach ${v.toLocaleString('en-GB')} customers`, now: () => merchants(), ok: v => merchants() >= v },
  { id: 'pay', t: () => +(SIM.biz.pay * 100 + 3).toFixed(1), n: v => `Lift payments attach to ${v}%`, now: () => (SIM.biz.pay * 100).toFixed(1), ok: v => SIM.biz.pay * 100 >= v - .05 || SIM.biz.pay >= CORE.PAYMAX - .001 },
  { id: 'share', t: () => +(SIM.share + 1.5).toFixed(1), n: v => `Reach ${v}% market share`, now: () => SIM.share.toFixed(1), ok: v => SIM.share >= v },
  { id: 'ship', t: () => builtN() + 1, n: () => 'Ship something new from the lab', now: () => builtN(), ok: v => builtN() >= v },
  { id: 'happy', t: () => Math.min(92, Math.round((SIM.kpi.nps ?? 60) + 3)), n: v => `Lift retention score to ${v}`, now: () => Math.round(SIM.kpi.nps ?? 60), ok: v => (SIM.kpi.nps ?? 60) >= v - .5 }
];
const prize = () => Math.max(100, Math.round(Object.values(finRates()).reduce((s, x) => s + x.rev, 0) * .15 / 10) * 10);
function promiseStart(p) { SIM.biz.promise = { id: p.id, v: p.t(), from: SIM.day(), due: SIM.day() + 10 }; }
function promiseOffer() {
  const b = SIM.biz, list = stShuffle(PROMISES.slice()).filter(p => !(p.id === 'pay' && b.pay > CORE.PAYMAX - .03)).slice(0, 3), cash = prize();
  if (window.QA) return promiseStart(list[0]);
  const M = moment('board', {}); M.say({ kicker: '🤝 The next ten days', title: 'What will you promise the board?', text: `Keep your word and you get <b>${fmtK(cash)}</b> and their confidence. Miss it and confidence slips.`,
    btns: list.map(p => ({ l: p.n(p.t()), h: `now ${p.now()}`, run: () => { promiseStart(p); M.close(); } })).concat([{ l: 'No promises this time', ghost: 1, run: () => { b.promiseSkip = SIM.day() + 10; M.close(); } }]) });
}
function promiseTick() {
  const b = SIM.biz; if (!b || !b.teamDone || SIM.over || stage() < 3) return; const P = b.promise;
  if (P) { const K = PROMISES.find(x => x.id === P.id), done = K.ok(P.v); if (!done && SIM.day() < P.due) return; if (!window.QA && quiet()) return; b.promise = null; b.promiseSkip = SIM.day() + 2;
    const cash = prize(); if (done) { SIM.fin.cash += cash; SIM.gov.conf = clamp(SIM.gov.conf + 6, 0, 100); b.kept = (b.kept || 0) + 1; } else SIM.gov.conf = clamp(SIM.gov.conf - 5, 0, 100);
    headline('🤝', done ? `Promise kept: ${K.n(P.v)}` : `Promise missed: ${K.n(P.v)}`, true); if (window.QA) return;
    const M = moment(done ? 'party' : 'board', {}); M.say({ kicker: done ? '✅ Promise kept' : '✖ Promise missed', title: K.n(P.v), text: done ? `The board pays <b>${fmtK(cash)}</b>. ${b.kept} kept so far. A good place to take a break, if you want one.` : 'The board will remember. There is always the next ten days.', btns: [{ l: 'Onwards', run: () => M.close() }] });
    return; }
  if (SIM.day() >= 6 && SIM.day() >= (b.promiseSkip || 0) && (window.QA || !quiet())) { b.promiseSkip = SIM.day() + 10; promiseOffer(); }
}
setInterval(() => { try { promiseTick(); } catch (e) { console.warn('promise', e); } }, 1700);
{ const chip = document.createElement('button'); chip.id = 'promise'; chip.type = 'button'; chip.style.display = 'none'; document.body.appendChild(chip); chip.onclick = () => openPop('board');
  setInterval(() => { try { const P = SIM.biz && SIM.biz.promise, up = document.querySelector('.jcard') || (document.getElementById('pop') || {}).hidden === false; chip.style.display = P && !up ? '' : 'none'; if (!P) return; const K = PROMISES.find(x => x.id === P.id), h = `🤝 ${K.n(P.v)} <b>${K.now()}</b> · ${Math.max(0, P.due - SIM.day())}d`; if (chip._h !== h) { chip.innerHTML = h; chip._h = h; } } catch (e) { } }, 1200); }

// ---------- 22. a late game where money has a job ----------
const CENTRE_COST = [4000, 8000, 12000, 18000, 24000];
const centres = () => SIM.biz.centres || 0;
const capacity = () => 25000 + centres() * 15000;
const buyable = () => SIM.comps.filter(c => c.share > .8 && c.share < Math.min(8, SIM.share)).sort((a, z) => z.share - a.share)[0];
const rivalPrice = c => Math.round(c.share / 100 * SIM.biz.market * 1.2 / 100) * 100;
const DISTRICT = 15000;
function buyCentre() { const c = CENTRE_COST[centres()]; if (!c || SIM.fin.cash < c + 500) return false; finOneOff('Support centre', c); SIM.biz.centres = centres() + 1; kpiAdd('nps', 2); headline('🎧', `A new support centre opens: room for ${capacity().toLocaleString('en-GB')} customers`, true); return true; }
function buyRival() { const c = buyable(); if (!c || (SIM.biz.acqDay || 0) > SIM.day()) return false; const price = rivalPrice(c); if (SIM.fin.cash < price + 500) return false; finOneOff(`Acquisition: ${c.name}`, price); SIM.biz.acqDay = SIM.day() + 10; const n = warShift(c, c.share / 100 * SIM.biz.market * .6); c.share = Math.max(.5, c.share * .5); headline('🏢', `You bought ${c.name}: ${n.toLocaleString('en-GB')} merchants join`, true); if (!window.QA) confetti(60); return true; }
function openDistrict() { if (SIM.biz.district || merchants() < 30000 || SIM.fin.cash < DISTRICT + 500) return false; finOneOff('Harbour Quarter office', DISTRICT); SIM.biz.district = 1; addMod('push', 1.12, 999, '⚓', 'Harbour Quarter', 'good'); addMod('arpu', 1.03, 999, '⚓', 'Harbour Quarter pricing', 'good'); headline('⚓', 'POStown opens in the Harbour Quarter', true); if (!window.QA) confetti(60); return true; }
function capacityDaily() {
  const b = SIM.biz; if (!b || !b.build || !b.teamDone || SIM.over) return;
  if (window.QA && merchants() > capacity() * .92) buyCentre();
  if (merchants() > capacity()) { addMod('churn', 1.2, 1.5, '🎧', 'Support is stretched', 'bad'); if (!window.QA && SIM.day() - (b.capWarn || 0) >= 8) { b.capWarn = SIM.day(); toast('🎧', 'Support is stretched', `You can look after ${capacity().toLocaleString('en-GB')} customers well. Open a centre in Growth.`, 'bad'); } }
}
{ const _od = orgDaily; orgDaily = function () { _od(); try { capacityDaily(); } catch (e) { console.warn('capacity', e); } }; }
POPS.expand = { t: '🏗 Expansion', key: 'x', html: () => { const c = buyable(), cost = CENTRE_COST[centres()], used = Math.min(1, merchants() / capacity()), row = (title, text, btn) => `<div class="ex"><b>${title}</b><div class="sm mut">${text}</div>${btn}</div>`;
  const B = (id, price, ok, label) => `<button type="button" class="btn" data-ex="${id}" ${ok && SIM.fin.cash >= price + 500 ? '' : 'disabled'}>${label} · ${fmtK(price)}</button>`;
  return `<p class="sm mut">Where big money goes: room to grow, rivals to buy and a second district.</p>` +
    row('🎧 Support capacity', `${merchants().toLocaleString('en-GB')} of ${capacity().toLocaleString('en-GB')} customers. Go over and churn rises.<div class="hr-bar"><i style="width:${used * 100}%;background:${used > .92 ? '#ff7a7a' : '#7be07a'}"></i></div>`, cost ? B('centre', cost, true, 'Open a support centre') : '<span class="sm">Fully built.</span>') +
    row('🏢 Buy a rival', c ? `${c.name} has ${c.share.toFixed(1)}% of the market. Most of their merchants come with them.` : 'Nobody smaller than you is for sale yet.', c ? B('rival', rivalPrice(c), (SIM.biz.acqDay || 0) <= SIM.day(), `Buy ${c.name}`) : '') +
    row('⚓ Harbour Quarter', SIM.biz.district ? 'Open. +12% sales and a little more per customer.' : 'A second district: +12% sales for good. Needs 30,000 customers.', SIM.biz.district ? '' : B('district', DISTRICT, merchants() >= 30000, 'Open the district')); } };
HUBS.find(h => h.id === 'grow').items.push(['pop', 'expand', 'Expansion', 5]);
document.addEventListener('click', e => { const t = e.target.closest && e.target.closest('[data-ex]'); if (!t || t.disabled) return; e.stopPropagation(); ({ centre: buyCentre, rival: buyRival, district: openDistrict })[t.dataset.ex](); sfx('coin'); popRefresh(true); }, true);

// ---------- 23. a story that remembers ----------
const LEDGER = () => SIM.biz.ledger || (SIM.biz.ledger = []);
const TRAITS = { kind: /waive|donate|help|reward|loyal|care|plan|visit|honest|bursary|refund|look after|stay/i, ruthless: /rules|raid|cut|lawyer|legal|discount|poison|mock|poach|pass it|let (him|them) go/i, bold: /bet|all-in|launch|promise|big|everything|accept|take it|ship/i, careful: /steady|small|partner|wait|later|skip|decline|opt-in|ignore|stall/i };
const trait = t => Object.keys(TRAITS).find(k => TRAITS[k].test(t));
document.addEventListener('click', e => { try {
  const b = e.target.closest && e.target.closest('.jcard button'); if (!b || !SIM.biz || !SIM.biz.teamDone) return; const label = (b.childNodes[0] && b.childNodes[0].textContent || b.textContent).replace(/★ Recommended/, '').trim().slice(0, 60);
  if (/^(Back|Continue|Next|Onwards|Begin|Not |Close|Got|Pick up|Start|See|Meet)/i.test(label)) return; const k = trait(label); if (!k) return; const h = b.closest('.jcard').querySelector('h2');
  LEDGER().push({ d: SIM.day(), c: label, on: h ? h.textContent.slice(0, 60) : '', k }); if (LEDGER().length > 40) LEDGER().shift();
} catch (err) { } }, true);
const dominant = () => { const n = {}; LEDGER().forEach(x => n[x.k] = (n[x.k] || 0) + 1); return Object.keys(n).sort((a, z) => n[z] - n[a])[0] || 'careful'; };
const recall = k => { const x = LEDGER().filter(y => !k || y.k === k)[0]; return x ? `Back on day ${x.d} you chose “${x.c}”.` : 'People have been watching how you run things.'; };
const CALLBACKS = {
  kind: { t: 'A queue at your own door', x: () => `${recall('kind')} Word has travelled. Three traders want to join because of how you treat people.`, o: [{ l: 'Welcome them personally', h: '+180 customers', safe: 1, run: () => { bonusCust(180 / merchants()); return 'They bring friends.'; } }, { l: 'Ask them to tell the paper', h: 'Brand +5', run: () => { kpiAdd('brand', 5); return 'A warm little story runs on Friday.'; } }] },
  ruthless: { t: 'They say you play rough', x: () => `${recall('ruthless')} A trade paper has noticed a pattern, and so has your team.`, o: [{ l: 'Own it', h: '+£200k, happiness −3', safe: 1, run: () => { SIM.fin.cash += 200; kpiAdd('nps', -3); return 'Winning is not a popularity contest.'; } }, { l: 'Make amends · £60k', h: 'Happiness +4, brand +3', run: () => { finOneOff('Making amends', 60); kpiAdd('nps', 4); kpiAdd('brand', 3); return 'It costs money. It works.'; } }] },
  bold: { t: 'Your nerve is catching', x: () => `${recall('bold')} The team have started taking bigger swings of their own.`, o: [{ l: 'Back their idea · £80k', h: 'Product +7', run: () => { finOneOff('Team bet', 80); kpiAdd('product', 7); return 'It is strange, and it sells.'; } }, { l: 'Rein it in', h: 'Platform +5', safe: 1, run: () => { kpiAdd('platform', 5); return 'Fewer surprises for a while.'; } }] },
  careful: { t: 'Slow and steady', x: () => `${recall('careful')} Nothing has caught fire, and your board has noticed.`, o: [{ l: 'Stay the course', h: 'Board confidence +6', safe: 1, run: () => { SIM.gov.conf = clamp(SIM.gov.conf + 6, 0, 100); return 'Dame Margaret almost smiles.'; } }, { l: 'Take one real risk · £100k', h: 'Sales +20% for 10 days', run: () => { finOneOff('One real risk', 100); addMod('push', 1.2, 10, '🎲', 'One real risk', 'good'); return 'Everyone sits up.'; } }] }
};
function setback() {
  const hero = typeof heroesWon === 'function' && heroesWon()[0], best = SIM.agents.filter(a => live(a) && a.def.hired)[0], cost = Math.max(120, Math.round(merchants() * .008));
  const what = hero ? { n: hero.n, lose: () => { const s = HS()[hero.id]; s.health = Math.min(s.health, 25); }, keep: () => { HS()[hero.id].health = 90; }, t: `${hero.n} has a better offer on the table` } : best ? { n: best.name, lose: () => fireAgent(best, { resign: true, why: 'joined a rival' }), keep: () => eng(best, 12), t: `${best.name} has been offered your rival’s top job` } : { n: 'your first shop', lose: () => { const L = moShops(); if (L.length) moRemoveShop(L[0].n); kpiAdd('brand', -5); }, keep: () => kpiAdd('brand', 2), cheap: 1, t: 'Your very first shop is wavering' };
  const fee = what.cheap ? Math.min(150, cost) : cost;
  storyCard({ ic: '🌧', kicker: 'The hard week', title: what.t, text: `This one is personal. ${recall()} Now it matters what you do next.`, opts: [
    { l: `Fight for them · £${fee}k`, h: 'Keep them, and they know you meant it', safe: 1, run: () => { finOneOff('The hard week', fee); what.keep(); return `${what.n} stays.`; } },
    { l: 'Let it happen', h: 'Keep the money. Carry the loss', run: () => { what.lose(); SIM.biz.lostOne = what.n; kpiAdd('culture', -4); return `${what.n} goes. The office is quiet.`; } }] });
}
function memoryDaily() {
  const b = SIM.biz; if (!b || !b.build || !b.teamDone || SIM.over) return; const d = SIM.day(); b.cbSeen = b.cbSeen || {};
  if ((d >= 33 && !b.cbSeen.a) || (d >= 76 && !b.cbSeen.b)) { const key = d >= 76 ? 'b' : 'a'; b.cbSeen[key] = 1; if (key === 'b') b.cbSeen.a = 1; const said = b.cbKey, k = key === 'b' && dominant() === said ? Object.keys(CALLBACKS).find(x => x !== said && LEDGER().some(y => y.k === x)) || (said === 'careful' ? 'bold' : 'careful') : dominant(), C = CALLBACKS[k]; b.cbKey = k; storyCard({ ic: '🧵', kicker: 'It comes back round', title: C.t, text: C.x(), opts: C.o }); }
  else if (d >= 64 && !b.cbSeen.low) { b.cbSeen.low = 1; setback(); }
}
{ const _od = orgDaily; orgDaily = function () { _od(); try { memoryDaily(); } catch (e) { console.warn('memory', e); } }; }
const WHO = { kind: 'a founder people stayed for', ruthless: 'a founder rivals learned to fear', bold: 'a founder who bet big and often', careful: 'a founder who never blinked first' };
function memoryEnding() {
  const L = LEDGER(); if (!L.length) return ''; const first = L[0], last = L[L.length - 1];
  return `<div class="mem"><b>You were ${WHO[dominant()]}.</b><p>It began on day ${first.d}, when you chose “${first.c}”. The last thing anyone remembers is “${last.c}” on day ${last.d}.</p><p>${SIM.biz.lostOne ? `You never quite got over losing ${SIM.biz.lostOne}.` : 'When the hard week came, you held on to what mattered.'} ${SIM.biz.kept ? `You kept ${SIM.biz.kept} promise${SIM.biz.kept > 1 ? 's' : ''} to the board.` : ''}</p></div>`;
}
{ const _rs = runStats; runStats = function () { let h = ''; try { h = memoryEnding(); } catch (e) { } return h + _rs(); }; }

// ---------- 24. seasons you can see, and a head office that grows ----------
const SEASONS = [['Spring', '#f6a8c8', 'rgba(150,230,150,.10)'], ['Summer', '', 'rgba(255,220,120,.08)'], ['Autumn', '#e0873a', 'rgba(230,140,60,.16)'], ['Winter', '#ffffff', 'rgba(150,190,255,.20)']];
const seasonNow = () => SEASONS[Math.floor((SIM.day() - 1) / 22) % 4];
{ const tint = document.createElement('div'); tint.id = 'sztint'; const cv = document.createElement('canvas'); cv.id = 'szfall'; const game = document.getElementById('game'); game.after(tint, cv);
  const c = cv.getContext('2d'), bits = Array.from({ length: 46 }, (_, i) => ({ x: Math.random(), y: Math.random(), v: .4 + Math.random() * .8, p: i })); let last = 0;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const frame = ts => { requestAnimationFrame(frame); if (ts - last < 50 || document.hidden) return; last = ts; if (!SIM.biz || !SIM.biz.teamDone) return; const s = seasonNow(); if (tint._s !== s[0]) { tint._s = s[0]; tint.style.background = s[2]; }
    if (cv.width !== innerWidth || cv.height !== innerHeight) { cv.width = innerWidth; cv.height = innerHeight; } c.clearRect(0, 0, cv.width, cv.height); if (!s[1] || still) return; c.fillStyle = s[1];
    bits.forEach(b => { b.y += b.v * .006; b.x += Math.sin(ts / 900 + b.p) * .0009; if (b.y > 1) { b.y = -.03; b.x = Math.random(); } const n = s[0] === 'Winter' ? 3 : 5; c.fillRect(b.x * cv.width | 0, b.y * cv.height | 0, n, s[0] === 'Winter' ? 3 : 4); }); };
  requestAnimationFrame(frame); }
const TOWER = [19, 21];
let towerG = null, towerSc = null, towerSig = '';
function towerDraw() {
  const sc = typeof UI !== 'undefined' && UI.sc; if (!sc || !sc.add || !SIM.biz || !SIM.biz.teamDone) return;
  if (towerSc !== sc) { towerSc = sc; towerG = sc.add.graphics(); towerG.setPosition(TOWER[0] * TILE + 16, TOWER[1] * TILE + 30).setDepth(TOWER[1] * TILE + 30); towerSig = ''; }
  const floors = clamp(1 + Math.floor(merchants() / 7000), 1, 9), sig = floors + ':' + (SIM.biz.district ? 1 : 0) + centres(); if (sig === towerSig) return; const grew = towerSig && floors > +towerSig.split(':')[0]; towerSig = sig;
  const g = towerG, top = -floors * 14; g.clear(); g.fillStyle(0x000000, .3).fillEllipse(0, 2, 78, 14); g.fillStyle(0x2a3a6a).fillRect(-28, top, 56, -top);
  for (let f = 0; f < floors; f++) for (let q = 0; q < 4; q++) g.fillStyle((f * 3 + q) % 5 ? 0xffd86a : 0x5a6a8a).fillRect(-23 + q * 13, top + 4 + f * 14, 8, 8);
  g.fillStyle(0x2fb8a4).fillRect(-32, top - 8, 64, 8); if (floors >= 4) { g.fillStyle(0xffffff).fillRect(-1, top - 30, 3, 22); g.fillStyle(0x2fb8a4).fillRect(2, top - 30, 18, 11); } if (floors >= 7) g.fillStyle(0xffd24a).fillRect(-5, top - 38, 11, 9);
  for (let i = 0; i < centres(); i++) g.fillStyle(0x7be0d0).fillRect(-40 - i * 7, -12, 5, 12); if (SIM.biz.district) g.fillStyle(0x6ab0ff).fillRect(32, -30, 16, 30);
  if (grew && !window.QA) { headline('🏗', 'Your head office grew another floor', false); const fx = sc.add.circle(TOWER[0] * TILE + 16, TOWER[1] * TILE + 30 + top, 12, 0xffd24a, .85).setDepth(99999); sc.tweens.add({ targets: fx, scale: 6, alpha: 0, duration: 900, onComplete: () => fx.destroy() }); }
}
setInterval(() => { try { towerDraw(); } catch (e) { console.warn('tower', e); } }, 2000);

// ---------- 25. music made in code (off until you ask) and key art ----------
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16], TUNE = [0, 2, 4, 2, 5, 4, 2, 1, 0, 3, 5, 7, 6, 4, 3, 2], BASS = [0, 0, -5, -5, -3, -3, -7, -7];
function tone(ctx, out, f, at, len, type, vol) { if (!SND) return; const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + .02); g.gain.exponentialRampToValueAtTime(.001, at + len); o.connect(g); g.connect(out); o.start(at); o.stop(at + len + .02); }
function playBar(ctx, out, bar, at) { const root = BASS[bar % BASS.length], hz = n => 220 * Math.pow(2, n / 12); tone(ctx, out, hz(root - 12), at, 1.6, 'triangle', .5);
  for (let i = 0; i < 8; i++) if ((i + bar) % 3 !== 2) tone(ctx, out, hz(SCALE[TUNE[(bar * 4 + i) % TUNE.length]]), at + i * .22, .2, 'square', .12); }
let music = null;
function musicSet(on) {
  try { localStorage.setItem('pt_music', on ? '1' : '0'); } catch (e) { }
  if (!on) { if (music) { clearInterval(music.t); music.ctx.close(); music = null; } return; }
  if (music) return; const ctx = new (window.AudioContext || window.webkitAudioContext)(), out = ctx.createGain(); out.gain.value = .09; out.connect(ctx.destination);
  const M = music = { ctx, bar: 0, next: ctx.currentTime + .1 }; M.t = setInterval(() => { if (document.hidden) return; if (M.next < ctx.currentTime) M.next = ctx.currentTime + .05; while (M.next < ctx.currentTime + 1) { playBar(ctx, out, M.bar++, M.next); M.next += 1.76; } }, 250);
}
const musicOn = () => { try { return localStorage.getItem('pt_music') === '1'; } catch (e) { return false; } };
addEventListener('pointerdown', () => { if (musicOn() && !music) musicSet(true); }, { once: true });
{ const box = document.querySelector('#modal .box'), last = box && box.lastElementChild; if (last) { const row = document.createElement('div'); row.className = 'row'; row.innerHTML = '<label class="sm" style="display:flex;gap:8px;align-items:center;margin-top:10px"><input type="checkbox" id="musicOn"> Music (plays when Sound is on)</label>'; box.insertBefore(row, last); const c = row.querySelector('input'); c.checked = musicOn(); c.onchange = () => musicSet(c.checked); } }
function keyArt() {
  const cv = document.createElement('canvas'); cv.width = 1280; cv.height = 720; const x = cv.getContext('2d'), R = (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
  const sky = x.createLinearGradient(0, 0, 0, 720); sky.addColorStop(0, '#141034'); sky.addColorStop(.6, '#7a3a6a'); sky.addColorStop(1, '#f0a060'); x.fillStyle = sky; x.fillRect(0, 0, 1280, 720);
  for (let i = 0; i < 110; i++) R((i * 397) % 1280, (i * 131) % 300, 4, 4, '#ffffff66'); R(1040, 90, 90, 90, '#ffe9a8');
  [[40, 250, '#3a2f5a'], [210, 330, '#2c3a66'], [980, 300, '#5a2a3a'], [1140, 380, '#3a2f5a']].forEach(([bx, h, col]) => { R(bx, 560 - h, 130, h, col); for (let r = 0; r < h / 40 - 1; r++) for (let q = 0; q < 3; q++) R(bx + 18 + q * 36, 578 - h + r * 38, 20, 22, (r + q) % 3 ? '#ffd86a' : '#141732'); });
  R(400, 300, 480, 260, '#f4e6c8'); R(380, 270, 520, 34, '#1a5a50'); for (let i = 0; i < 12; i++) R(400 + i * 40, 304, 40, 44, i % 2 ? '#fff6e6' : '#2fb8a4');
  R(450, 380, 250, 150, '#bfe8ff'); R(470, 470, 210, 60, '#b8855a'); R(590, 420, 70, 46, '#1a1a24'); R(598, 428, 54, 28, '#7be0d0'); R(520, 430, 36, 40, '#2a1a14'); R(512, 466, 52, 40, '#c04a8a'); R(760, 390, 80, 170, '#5a4030');
  R(0, 560, 1280, 160, '#1c1a30'); for (let i = 0; i < 16; i++) R(i * 86 + 14, 630, 44, 7, '#ffd24a88');
  for (let i = 0; i < 7; i++) { const px2 = 150 + i * 160 + (i % 2) * 20, col = ['#c04a8a', '#3f8a5a', '#e0873a', '#8a5fd0', '#2f9aa8', '#d8584a', '#6a6f7a'][i]; R(px2, 600, 34, 46, col); R(px2 + 5, 576, 24, 24, '#f0c8a0'); R(px2 + 5, 572, 24, 8, '#2a1a14'); R(px2 + 6, 646, 8, 18, '#111'); R(px2 + 20, 646, 8, 18, '#111'); }
  x.textAlign = 'center'; x.font = "700 130px 'Pixelify Sans', monospace"; x.fillStyle = '#0d0a20'; x.fillText('POStown', 646, 176); x.fillStyle = '#ffffff'; x.fillText('POStown', 640, 170); x.font = "700 34px 'Pixelify Sans', monospace"; x.fillStyle = '#ffd86a'; x.fillText('Win the high street, one till at a time', 640, 226);
  x.textAlign = 'right'; x.font = "700 18px 'Pixelify Sans', monospace"; x.fillStyle = '#ffffff99'; x.fillText('© 2026 Richard Pell-Nolan · POStown', 1262, 704); return cv;
}
function keyArtShow() {
  const cv = keyArt(), el = document.createElement('div'); el.id = 'shr'; el.innerHTML = '<div class="shr-box"><div class="shr-row"><button type="button" data-k="save">Save image</button><button type="button" data-k="close">Close</button></div></div>';
  cv.style.cssText = 'width:100%;height:auto;border-radius:10px;display:block'; el.firstElementChild.prepend(cv); document.body.appendChild(el);
  el.onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; if (b.dataset.k === 'close') return el.remove(); cv.toBlob(blob => { const u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = 'postown-key-art.png'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); }); };
}
addEventListener('load', () => { const box = document.querySelector('#welcome .cr-wel'); if (!box) return; const b = document.createElement('button'); b.type = 'button'; b.textContent = '🖼 Key art'; b.onclick = keyArtShow; box.appendChild(b); });

{ const st = document.createElement('style'); st.textContent = `
#sztint{position:fixed;inset:0;pointer-events:none;mix-blend-mode:soft-light;z-index:0}#szfall{position:fixed;inset:0;pointer-events:none;z-index:1;opacity:.8}
#promise{position:fixed;z-index:11;right:10px;top:130px;border:1px solid #ffd86a;background:rgba(13,18,30,.92);color:#C7D6EE;border-radius:999px;padding:5px 13px;min-height:32px;cursor:pointer;font:12px 'Segoe UI',system-ui,sans-serif;max-width:min(360px,80vw)}#promise b{color:#ffd86a}body.m #promise{top:268px;right:8px}
.ex{background:rgba(255,255,255,.05);border:1px solid var(--bd);border-radius:10px;padding:10px;margin-bottom:8px}.ex .btn{margin-top:8px;min-height:40px}.ex .btn:disabled{opacity:.45}
.mem{margin:10px 0;text-align:left;border-left:3px solid #ffd86a;padding:2px 0 2px 10px;color:#C7D6EE;font-size:13px}.mem b{color:#fff}.mem p{margin:6px 0}`; document.head.appendChild(st); }
window.WAVE4 = 1;
