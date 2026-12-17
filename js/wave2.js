// ===== Wave 2: a calm screen and a real choice =====

// ---------- 10. one notice queue: big cards are spaced out, the rest wait ----------
const CARD_GAP = 30000;
let lastInput = -1e9, lastCard = -1e9, hadCard = false; const cardQ = [];
['pointerdown', 'keydown'].forEach(t => addEventListener(t, () => { lastInput = performance.now(); }, true));
const byUser = () => performance.now() - lastInput < 1200;
window.cardGap = () => !window.QA && !byUser() && (performance.now() - lastCard < CARD_GAP);
const cardUp = () => !!document.querySelector('.jcard,#ob');
{ const _sc = storyCard; storyCard = function (o) {
  if (window.QA || byUser() || (!document.querySelector('.jcard') && !window.cardGap())) return _sc(o);
  if (!cardQ.some(q => q.title === o.title)) cardQ.push(o); return document.createElement('div'); };
  const chip = document.createElement('button'); chip.id = 'qchip'; chip.type = 'button'; chip.style.display = 'none'; document.body.appendChild(chip);
  const open = () => { const o = cardQ.shift(); if (o) _sc(o); };
  chip.onclick = () => { if (!cardUp()) open(); };
  setInterval(() => { try {
    const up = cardUp(); if (hadCard && !up) lastCard = performance.now(); hadCard = up;
    if (cardQ.length && !up && !SIM.over && performance.now() - lastCard >= CARD_GAP) open();
    const show = cardQ.length && !up; chip.style.display = show ? '' : 'none'; if (show) chip.textContent = `📬 ${cardQ.length} waiting · open`;
  } catch (e) { console.warn('queue', e); } }, 250); }

// ---------- 11. sales calls you can lose ----------
const MO_CLUE = {
  'Rosa’s Café': 'Friday lunch, thirty in the queue. I still think about the last time.', 'Tony’s Barbers': 'I counted last month. Eleven haircuts just to pay for the till.',
  'Patel’s Corner': 'I do my stock count on Sundays with a notebook and a biscuit.', 'The Copper Kettle': 'We’re down in a valley. Some days it’s fine. Some days.',
  'Juno Records': 'I sell online and at the counter. Yesterday I sold the same record twice.', 'Greenleaf Grocers': 'My last supplier wrote twice this year. Both letters began “We’re writing to let you know”.',
  'Fry Day': 'Saturday night, fryers on, and the screen just goes blank.', 'Paws & Co': 'Grooming, food, bookings, gift cards. I have four apps and a headache.',
  'Bloom Room': 'Sunday is the biggest day of my year. It’s Thursday.', 'Spoke & Chain': 'Your lot always have a very nice chatbot, don’t you?',
  'The Pantry': 'My grandson set the old one up. He’s moved to Australia.', 'Scoop Dreams': 'Forecast says thirty degrees on Saturday.'
};
moCall = function (doPlay) {
  const b = SIM.biz; if (!b.leadDeck || !b.leadDeck.length) b.leadDeck = stShuffle(MO_LEADS.map((x, i) => i));
  const L = MO_LEADS[b.leadDeck[b.leadDeck.length - 1]] || MO_LEADS[0], P = PLAYS.find(x => x.id === 'lead');
  const twist = b.leadTwist !== undefined ? b.leadTwist : (b.leadTwist = Math.random() < .14 ? 'chain' : Math.random() < .12 ? 'rival' : ''), first = !moShops().length;
  const clue = MO_CLUE[L.n] || L.q, d = { sign: L.sign, c: L.c, look: L.look, phase: 'ring' }, M = moment('shop', d);
  let asked = false;
  M.say({ kicker: '☎️ Hot lead', title: `${L.who} at ${L.n} is waiting`, text: `${twist === 'chain' ? '<b>⭐ ' + L.who + ' also runs two other shops.</b> ' : twist === 'rival' ? '<b>🦈 A rival is on the other line.</b> ' : ''}Read them right and they join. Read them wrong and they walk. £${P.c}k and 1 Focus.`,
    btns: [{ l: `📞 Call ${L.who}`, run: talk }, { l: 'Not now', ghost: 1, run: m => m.close() }] });
  function pitches() { return stShuffle([L.want].concat(stShuffle(Object.keys(MO_PITCH).filter(k => k !== L.want)).slice(0, 2))).map(k => ({ l: MO_PITCH[k].l, h: MO_PITCH[k].h, run: () => close(k) })); }
  function talk() {
    d.phase = 'talk'; sfx('blip');
    M.say({ kicker: 'On the phone', title: 'Pitch now, or ask first?', who: L.who + ':', quote: 'Hello? You’ve caught me between customers, so be quick.', text: 'Asking shows what worries them. Guessing right first time impresses them more.',
      btns: [{ l: '👂 “What’s the trouble?”', h: 'Hear them out, then pitch', run: () => { asked = true; heard(); } }].concat(pitches()) });
  }
  function heard() { M.say({ kicker: 'Listening', title: 'What do you say?', who: L.who + ':', quote: clue, btns: pitches() }); }
  function close(k) {
    const fit = k === L.want, walk = !fit && !first && Math.random() < (twist === 'rival' ? .85 : .6);
    let n = walk ? 0 : Math.round((fit ? (asked ? 140 : 180) + Math.random() * 50 : 55 + Math.random() * 40) * (twist === 'chain' ? 1.7 : twist === 'rival' && fit ? 1.3 : 1));
    const was = (b.playCd || {}).lead, t0 = toast; moForced = n || .001; toast = () => { }; try { doPlay(); } finally { toast = t0; moForced = 0; }
    if ((b.playCd || {}).lead === was) { M.close(); return doPlay(); }
    b.leadDeck.pop(); delete b.leadTwist;
    if (walk) { d.phase = 'idle'; sfx('lose'); return M.say({ kicker: '✖ They hung up', title: `${L.n} says no`, who: L.who + ':', quote: 'That’s not really my problem, is it? I’ve got a queue.', text: `${asked ? 'They told you what was wrong.' : 'Asking first would have told you what was wrong.'} The answer was <b>${MO_PITCH[L.want].h.toLowerCase()}</b>.`, btns: moEndBtns() }); }
    const shop = moAddShop(L.n, L.c); if (twist === 'chain' && fit) { moAddShop(L.who + '’s No. 2', L.c); moAddShop(L.who + '’s No. 3', L.c); } let mo = 0; try { mo = n * arpuNow().tot / 1000; } catch (e) { }
    d.phase = 'win'; d.n = n; d.t0 = d.t; sfx('win'); confetti(24);
    M.say({ kicker: fit ? (asked ? '⭐ Great pitch' : '🎯 Read them perfectly') : '😐 Signed, just', title: `${L.n} is on POStown`, who: L.who + ':', quote: fit ? L.yes : 'All right, we’ll give it a go.',
      text: `<b>${n} new customers</b> follow${mo ? `, about <b>£${mo.toFixed(1)}k more a month</b>` : ''}.`, btns: moEndBtns({ l: '🗺 See the shop in town', run: m => m.close(() => moShowShop(shop)) }) });
  }
};

// ---------- 12. golden hour, and offices you can see into by day ----------
{ const warm = { 6: [178, 134, 150], 7: [255, 194, 150], 8.5: [255, 230, 200], 10: [255, 250, 238], 16: [255, 236, 208], 17.5: [255, 202, 148] }; AMB.forEach(a => { if (warm[a[0]]) a[1] = warm[a[0]]; }); }
window.openOffices = () => { const h = (SIM.min % 1440) / 60; return h >= 7 && h < 19; };

// ---------- 15. the war room recommends a move ----------
{ const _wa = warAnswers; warAnswers = function (a) { const o = _wa(a), paid = o[0], free = a.kind === 'ads' ? 1 : 2, atRisk = a.kind === 'raid' ? a.rate * a.left * arpuNow().tot / 1000 * 3 : Object.values(finRates()).reduce((s, x) => s + x.rev, 0) * .03;
  const pickI = paid.c && SIM.fin.cash > paid.c + 500 && FOC().avail >= 1 && atRisk > paid.c ? 0 : free; o[pickI] = Object.assign({}, o[pickI], { l: o[pickI].l + '  ★ Recommended' }); return o; }; }
{ const _wr = warRoomHTML; warRoomHTML = function () { let h = _wr(); const top = SIM.comps.slice().sort((a, b) => b.share - a.share)[0]; if (!top) return h;
  const kind = FOC().avail >= 2 && SIM.fin.cash > warCost(WAR_PLAYS.steal.f) * 4 ? 'steal' : 'bid';
  return h.replace('<div class="wr-g">', `<div class="wr-best">★ Best move now: <b>${WAR_PLAYS[kind].n.toLowerCase()}</b> on <b>${esc(top.name)}</b>, the company to beat.</div><div class="wr-g">`).replace(`data-war="${kind}:${top.id}"`, `data-best="1" data-war="${kind}:${top.id}"`); }; }

// ---------- 13. five destinations ----------
const navPx = rows => `<svg viewBox="0 0 8 8" shape-rendering="crispEdges" aria-hidden="true">${rows.map((r, y) => [...r].map((ch, x) => ch === '.' ? '' : `<rect x="${x}" y="${y}" width="1" height="1" fill="${{ t: '#7be0d0', y: '#ffd24a', r: '#ff7a7a', w: '#ffffff', b: '#6ab0ff' }[ch]}"/>`).join('')).join('')}</svg>`;
const NAV_ICONS = {
  biz: ['......y.', '......y.', '....t.y.', '....t.y.', '..b.t.y.', '..b.t.y.', 'b.b.t.y.', 'wwwwwwww'],
  people: ['.ww..yy.', '.ww..yy.', '........', 'tttt.bbb', 'tttt.bbb', 'tttt.bbb', '.t.t..b.', '.t.t..b.'],
  grow: ['...yy...', '..yyyy..', '.yyyyyy.', '...yy...', '...tt...', '...tt...', '.tttttt.', 'tttttttt'],
  market: ['rrrrrrrr', 'rwrwrwrw', '.tttttt.', '.t....t.', '.t.ww.t.', '.t.ww.t.', '.t.ww.t.', 'wwwwwwww'],
  inbox: ['........', 'wwwwwwww', 'ww....ww', 'w.w..w.w', 'w..yy..w', 'w......w', 'wwwwwwww', '........']
};
const HUBS = [
  { id: 'biz', n: 'Business', items: [['tab', 'cust', 'Overview', 1], ['tab', 'fin', 'P&L', 4], ['pop', 'money', 'Where money goes', 4], ['pop', 'engine', 'How it works', 4], ['tab', 'god', 'CEO moves', 5]] },
  { id: 'people', n: 'People', items: [['tab', 'org', 'Team', 2], ['tab', 'office', 'Office', 3]] },
  { id: 'grow', n: 'Growth', items: [['pop', 'rnd', 'R&D Lab', 3], ['pop', 'goals', 'Goals', 3], ['pop', 'vip', 'Key accounts', 5]] },
  { id: 'market', n: 'Market', items: [['pop', 'perf:mk', 'Rivals', 4], ['pop', 'market', 'Seasons', 4], ['pop', 'perf', 'Performance', 3], ['pop', 'board', 'Board score', 5]] },
  { id: 'inbox', n: 'Inbox', items: [['tab', 'inbox', 'Decisions', 2], ['tab', 'feed', 'News', 4]] }
];
let hub = 'biz';
{ const nav = document.createElement('nav'); nav.id = 'nav'; nav.setAttribute('aria-label', 'Main'); const tabs = document.getElementById('tabs'); tabs.parentElement.insertBefore(nav, tabs);
  const open = it => { const [kind, id] = it; if (kind === 'tab') { if (typeof closePop === 'function') closePop(); const t = document.querySelector(`#tabs [data-t=${id}]`); if (t) t.click(); } else { const [p, sub] = id.split(':'); openPop(p, sub || undefined); } };
  const allowed = h => h.items.filter(i => stage() >= i[3]);
  const paint = () => {
    const H = HUBS.find(x => x.id === hub) || HUBS[0], n = (document.querySelector('#tabs [data-t=inbox]') || {}).dataset?.n || '0', vis = HUBS.filter(h => allowed(h).length);
    const html = `<div class="nv-h">${vis.map(h => `<button type="button" data-hub="${h.id}" class="${h.id === hub ? 'on' : ''}">${navPx(NAV_ICONS[h.id])}<span>${h.n}</span>${h.id === 'inbox' && n !== '0' ? `<em>${n}</em>` : ''}</button>`).join('')}</div>${allowed(H).length > 1 ? `<div class="nv-s">${allowed(H).map(i => `<button type="button" data-nv="${i[0]}|${i[1]}" class="${i[0] === 'tab' && UI.tab === i[1] ? 'on' : ''}">${i[2]}</button>`).join('')}</div>` : ''}`;
    if (nav._h !== html) { nav.innerHTML = html; nav._h = html; }
  };
  nav.addEventListener('click', e => {
    const h = e.target.closest('[data-hub]'), s = e.target.closest('[data-nv]');
    if (h) { hub = h.dataset.hub; const first = allowed(HUBS.find(x => x.id === hub))[0]; if (first && first[0] === 'tab') open(first); }
    else if (s) { const [k, id] = s.dataset.nv.split('|'); open([k, id]); } else return;
    if (document.body.classList.contains('m') && document.body.classList.contains('sh0')) { const g = document.getElementById('shh'); if (g) g.click(); }
    paint();
  });
  setInterval(() => { try { if (!SIM.biz || !SIM.biz.teamDone) return; const own = HUBS.find(h => h.items.some(i => i[0] === 'tab' && i[1] === UI.tab)); if (own && own.id !== hub && nav._tab !== UI.tab) hub = own.id; nav._tab = UI.tab; paint(); } catch (e) { console.warn('nav', e); } }, 600); }

// redraws are tidied before the screen paints, so nothing flashes in and out
function tidy(root) {
  root.querySelectorAll('button[disabled]').forEach(b => { b.setAttribute('aria-disabled', 'true'); b.removeAttribute('disabled'); b.classList.add('is-dis'); });
  if (root.id === 'left') root.querySelectorAll('#tabbody > button.btn.sm').forEach(b => { if (/Open Performance dashboard|Open the R&D Lab/.test(b.textContent)) b.style.display = 'none'; });
}
['left', 'right', 'pop'].forEach(id => { const el = document.getElementById(id); if (el) new MutationObserver(() => tidy(el)).observe(el, { childList: true, subtree: true }); });

// ---------- 14. one card style: choices look like choices, costs stand out ----------
new MutationObserver(() => document.querySelectorAll('.mo-btns small:not([data-c])').forEach(s => { s.dataset.c = 1; s.innerHTML = s.innerHTML.replace(/(£[\d.,]+[km]?)/g, '<em>$1</em>'); })).observe(document.body, { childList: true, subtree: true });

{ const st = document.createElement('style'); st.textContent = `
.mo-btns:has(.mo-go ~ .mo-go) .mo-go{background:#17305a!important;color:#fff!important;border:1px solid #5b8fd0!important;text-align:left}
.mo-btns:has(.mo-go ~ .mo-go) .mo-go:hover,.mo-btns:has(.mo-go ~ .mo-go) .mo-go:focus-visible{border-color:#ffd86a!important;background:#1d3d70!important}
.mo-btns:has(.mo-go ~ .mo-go) .mo-go small{color:#C7D6EE!important}.mo-btns small em{font-style:normal;font-weight:700;color:#ffd86a}
.mo-btns:not(:has(.mo-go ~ .mo-go)) .mo-go small em{color:inherit}
#ach>*:not(:last-child){display:none!important}
#qchip{position:fixed;z-index:30;right:10px;top:170px;border:1px solid #ffd86a;background:#0D223E;color:#fff;border-radius:999px;padding:6px 14px;min-height:36px;cursor:pointer;font:600 12px 'Segoe UI',system-ui,sans-serif}body.m #qchip{right:8px;top:196px}
.wr-best{margin:8px 0;padding:8px 10px;border-radius:10px;border:1px solid #ffd86a;background:rgba(255,216,106,.12)}
.wr-g{grid-template-columns:1fr!important}.wr-c{flex-direction:row!important;flex-wrap:wrap;align-items:center;border-top:0!important;border-left:3px solid;padding:6px 8px!important}.wr-c>b{min-width:130px}.wr-c>.sm{min-width:190px;flex:1}.wr-c .btn{gap:10px}.wr-c .btn[data-best]{border-color:#ffd86a;background:rgba(255,216,106,.25)}
#tabs,#pdock{display:none!important}
#nav{border-bottom:1px solid var(--bd);padding:4px 4px 0;flex:none}
#nav .nv-h{display:flex;gap:2px}#nav .nv-h button{position:relative;flex:1;display:flex;flex-direction:column;align-items:center;gap:3px;background:none;border:0;border-bottom:3px solid transparent;color:var(--mut);cursor:pointer;padding:6px 0 5px;font:600 11px 'Segoe UI',system-ui,sans-serif;min-height:48px}
#nav .nv-h button.on{color:#fff;border-bottom-color:var(--ac);background:rgba(255,255,255,.06);border-radius:8px 8px 0 0}#nav svg{width:20px;height:20px}
#nav .nv-h em{position:absolute;top:2px;right:8px;font-style:normal;background:#ff6a6a;color:#fff;border-radius:9px;font-size:10px;padding:0 5px}
#nav .nv-s{display:flex;flex-wrap:wrap;gap:4px;padding:6px 2px}#nav .nv-s button{border:1px solid var(--bd);background:rgba(255,255,255,.06);color:var(--tx);border-radius:999px;cursor:pointer;padding:5px 11px;min-height:30px;font:12px 'Segoe UI',system-ui,sans-serif}#nav .nv-s button.on{background:var(--ac);color:#2a2030;border-color:var(--ac);font-weight:600}
body.m #nav .nv-s button{min-height:40px}`; document.head.appendChild(st); }
{ const st = document.createElement('style'); st.textContent = '.fx-stormp,.fx-fraudp,#inc .ih.bad{animation:none!important}#warbar{animation:none!important;box-shadow:0 0 0 2px rgba(255,122,122,.4)}@media (max-width:520px) and (orientation:portrait){body.m #caption{display:none!important}}'; document.head.appendChild(st); }
window.WAVE2 = 1;
