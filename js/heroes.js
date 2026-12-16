// ===== Hero customers: big named accounts that are hard to win, worth a lot, and easy to lose =====
// mrr is £k a month. need = what they look for, both to sign and to stay.
const HEROES = [
  { id: 'harbour', n: 'Harbour Hotels', ic: '🏨', who: 'Delphine', role: 'Group Director', pct: .02, sites: 90, col: '#3f6fb8', spot: [3, 4], ch: 0, need: { nps: 75, platform: 80 }, bio: 'Twelve seaside hotels. Cannot have a bar queue on a bank holiday.' },
  { id: 'garden', n: 'Greenway Gardens', ic: '🌿', who: 'Ambrose', role: 'Owner', pct: .015, sites: 60, col: '#3f8a5a', spot: [34, 5], ch: 0, need: { product: 72, nps: 75 }, bio: 'Nine garden centres and ninety thousand plant labels.' },
  { id: 'rovers', n: 'Rovers Stadium', ic: '🏟️', who: 'Kwame', role: 'Operations Chief', pct: .03, sites: 110, col: '#d8584a', spot: [5, 20], ch: 1, need: { platform: 88, brand: 80 }, bio: 'Forty kiosks, fifteen minutes at half-time, no second chances.' },
  { id: 'marlowe', n: 'Marlowe’s Store', ic: '🏬', who: 'Vivienne', role: 'Chair', pct: .035, sites: 150, col: '#8a5fd0', spot: [34, 1], ch: 2, need: { product: 85, brand: 82 }, bio: 'A department store older than your grandparents.' },
  { id: 'foodhall', n: 'Fork & Field', ic: '🍜', who: 'Rafa', role: 'Founder', pct: .025, sites: 130, col: '#e0a030', spot: [13, 20], ch: 3, need: { platform: 85, product: 82 }, bio: 'Food halls with thirty traders under one roof and one bill.' },
  { id: 'pharma', n: 'Northside Pharmacy', ic: '💊', who: 'Dr Iyer', role: 'Superintendent', pct: .045, sites: 220, col: '#2f9aa8', spot: [37, 9], ch: 4, need: { platform: 92, nps: 85 }, bio: 'Sixty branches. An error here is not just money.' }
];
let heroBase = 880;   // monthly revenue before hero accounts, £k
HEROES.forEach(h => Object.defineProperty(h, 'mrr', { get: () => Math.max(8, Math.round(heroBase * h.pct)) }));
const HS = () => { const b = SIM.biz; if (!b.heroes) b.heroes = {}; HEROES.forEach(h => { if (!b.heroes[h.id]) b.heroes[h.id] = { stage: 0, won: 0, health: 0, cd: 0, lost: 0 }; }); return b.heroes; };
const heroOpen = h => PG().n >= h.ch;
const heroesWon = () => HEROES.filter(h => HS()[h.id].won);
const heroMRR = () => (SIM.biz && SIM.biz.heroes ? heroesWon().reduce((s, h) => s + h.mrr, 0) : 0);
{ const _fr = finRates; finRates = function () { const o = _fr(); try { heroBase = Object.values(o).reduce((s, x) => s + x.rev, 0); if (o.rec) o.rec.rev += heroMRR(); } catch (e) { } return o; }; }
const kv = k => Math.round(SIM.kpi[k] ?? 60);
const heroUnmet = h => Object.entries(h.need).filter(([k, v]) => kv(k) < v);
const heroOdds = h => clamp(.4 + Object.entries(h.need).reduce((s, [k, v]) => s + (kv(k) - v) / 100, 0), .1, .72);
const HNEED = { nps: 'Service', platform: 'Reliability', product: 'Product', brand: 'Reputation' };
const heroNeeds = h => Object.entries(h.need).map(([k, v]) => `<span class="st-chip ${kv(k) >= v ? 'up' : 'dn'}">${HNEED[k]} ${kv(k)} (needs ${v})</span>`).join('');
const HSTAGE = [{ n: 'Get a meeting', c: 8, ok: (w) => `${w} agrees to a meeting. Now prove it.`, no: (w) => `${w}’s assistant says the diary is “rather full”.` }, { n: 'Run a pilot', c: 25, ok: (w) => `The pilot goes well. ${w} asks for the paperwork.`, no: (w) => `The pilot stumbles. ${w} is polite about it, which is worse.` }, { n: 'Sign the contract', c: 40, ok: (w) => `${w} signs, and shakes your hand for a long time.`, no: (w) => `A rival offers a discount at the last minute. ${w} wants more time.` }];

Object.assign(MO_DRAW, {
  hero(c, t, d) { moSky(c, d.sad ? '#2a1020' : '#24366a', d.sad ? '#6a2a3a' : '#e0b890'); moPx(c, 0, 84, MO_W, 16, '#3a3448');
    moPx(c, 54, 26, 132, 58, '#e9d9bd'); moPx(c, 50, 20, 140, 8, d.c); for (let q = 0; q < 7; q++) for (let r = 0; r < 2; r++) moPx(c, 62 + q * 18, 34 + r * 16, 10, 10, d.won || (q + r + Math.floor(t / 30)) % 3 ? '#ffd86a' : '#4a5a8a');
    moPx(c, 108, 66, 24, 18, '#5a4030'); moText(c, d.name, 120, 13, '#fff', 10); if (d.won) { moPx(c, 190, 30, 2, 40, '#fff'); moPx(c, 192, 30, 22, 14, '#2fb8a4'); moText(c, 'POS', 203, 37, '#fff', 7); }
    moMan(c, 32, 95, { top: d.c, hair: '#9a9aa4' }); if (d.won && !d.sad) for (let i = 0; i < 4; i++) { const y = 60 - ((t + i * 19) % 44); moPx(c, 204 + Math.sin(i * 3 + t / 14) * 14, y, 5, 5, '#ffd24a'); } if (d.sad) moText(c, '…!', 32, 62, '#ff8a7a', 14); }
});
function heroShow(h) {
  if (typeof closePop === 'function') closePop(); const S = HS()[h.id], d = { name: h.n, c: h.col, won: !!S.won, sad: S.won && S.health < 40 }, M = moment('hero', d);
  const value = `Worth <b>£${h.mrr}k a month</b> and ${h.sites} sites.`;
  if (!heroOpen(h)) return M.say({ kicker: '⭐ Hero customer', title: h.n, text: `${h.bio} ${value} They will not take your call until <b>Chapter ${h.ch + 1}</b>.`, btns: [{ l: 'Back to the town', run: m => m.close() }] });
  if (S.won) {
    const full = S.health > 70, fee = Math.max(30, h.mrr); const care = (cost, gain, focus, line) => () => { if (S.cd > SIM.min || full) return; if (cost && SIM.fin.cash < cost + 200) return; if (focus && !spendFocus(focus)) return toast('🎯', 'Out of Focus', 'You get more tomorrow.', 'bad'); if (cost) finOneOff(`Account care: ${h.n}`, cost); S.health = Math.min(100, S.health + gain); S.cd = SIM.min + 2 * 1440; sfx('coin'); d.sad = S.health < 40; M.say({ kicker: 'Looked after', title: h.n, text: `${line} Happiness is now <b>${Math.round(S.health)}</b>.`, btns: [{ l: 'Back to the town', run: m => m.close() }] }); };
    const wait = S.cd > SIM.min ? `again in ${Math.ceil((S.cd - SIM.min) / 1440)}d` : full ? 'they are happy for now' : '';
    return M.say({ kicker: `⭐ Hero customer · ${S.health < 40 ? 'AT RISK' : 'signed'}`, title: h.n, text: `${value} They expect:`, extra: `<div class="st-chips">${heroNeeds(h)}</div><div class="hr-bar"><i style="width:${S.health}%;background:${S.health < 40 ? '#ff7a7a' : S.health < 65 ? '#ffd24a' : '#7be07a'}"></i></div><p class="sm">Happiness ${Math.round(S.health)} / 100. It slips every day, faster if you miss what they expect. At zero they leave.</p>`,
      btns: [{ l: '🤝 Visit them yourself', h: wait || '1 Focus · happiness +20', ghost: !!wait, run: care(0, 20, 1, `You spend an afternoon with ${h.who}.`) }, { l: '🎁 Free upgrade and a dedicated manager', h: wait || `£${fee}k · happiness +30`, ghost: !!wait, run: care(fee, 30, 0, `${h.who} is delighted.`) }, { l: 'Back to the town', ghost: 1, run: m => m.close() }] });
  }
  const st = HSTAGE[S.stage], odds = Math.round(heroOdds(h) * 100), wait = S.cd > SIM.min ? `${h.who} will talk again in ${Math.ceil((S.cd - SIM.min) / 1440)} days.` : '';
  M.say({ kicker: `⭐ Hero customer · step ${S.stage + 1} of 3`, title: `${h.n}: ${st.n.toLowerCase()}`, text: `${h.bio} ${value} ${h.who}, ${h.role}, is looking for:`, extra: `<div class="st-chips">${heroNeeds(h)}</div>${wait ? `<p class="sm">${wait}</p>` : ''}`,
    btns: (wait ? [] : [{ l: `${st.n} · £${st.c}k`, h: `${odds}% chance · 1 Focus. Lift the scores above to improve it`, run: () => { if (SIM.fin.cash < st.c + 200) return toast('⚠️', 'Not enough cash', '', 'bad'); if (!spendFocus(1)) return toast('🎯', 'Out of Focus', 'You get more tomorrow.', 'bad'); finOneOff(`Pursuit: ${h.n}`, st.c);
      const ok = Math.random() < heroOdds(h); if (!ok) { S.cd = SIM.min + 4 * 1440; sfx('blip'); return M.say({ kicker: 'Not this time', title: h.n, text: st.no(h.who), btns: [{ l: 'Back to the town', run: m => m.close() }] }); }
      S.stage++; S.cd = SIM.min + 2 * 1440; if (S.stage < 3) { sfx('coin'); return M.say({ kicker: 'Progress', title: h.n, text: st.ok(h.who), btns: [{ l: 'Back to the town', run: m => m.close() }] }); }
      S.won = 1; S.health = 85; S.lost = 0; bonusCust(h.sites / merchants()); d.won = true; sfx('win'); confetti(60); headline('⭐', `${h.n} signs with POStown`, true); heroDraw(); kpiAdd('brand', 4);
      M.say({ kicker: '⭐ Hero customer signed', title: `${h.n} is yours`, text: `${st.ok(h.who)} <b>£${h.mrr}k more every month</b>, ${h.sites} sites, and every shop in town has heard.`, btns: [{ l: 'Look after them well', run: m => m.close() }] }); } }]).concat([{ l: 'Back to the town', ghost: 1, run: m => m.close() }]) });
}
function heroDaily() {
  const b = SIM.biz; if (!b || !b.build || !b.teamDone || SIM.over) return; const S = HS(), raided = b.war && b.war.attacks.some(a => a.kind !== 'ads');
  heroesWon().forEach(h => { const s = S[h.id]; s.health = Math.max(0, s.health - 2 - 5 * heroUnmet(h).length - (raided ? 2 : 0));
    if (s.health <= 0) { s.won = 0; s.stage = 0; s.lost = 1; s.cd = SIM.min + 14 * 1440; const c = TOP(); warShift(c, -h.sites); kpiAdd('brand', -5); headline('💔', `${h.n} has left for ${c.name}`, true); if (!window.QA) toast('💔', `${h.n} has gone to ${c.name}`, `−£${h.mrr}k a month`, 'bad'); heroDraw(); }
    else if (s.health < 40 && !s.warned) { s.warned = 1; if (!window.QA) toast('⭐', `${h.n} is unhappy`, 'Open Key accounts and look after them', 'bad'); } else if (s.health >= 40) s.warned = 0; });
}
{ const _od = orgDaily; orgDaily = function () { _od(); try { heroDaily(); } catch (e) { console.warn('heroes', e); } }; }

// ---------- on the map ----------
// each building is made once and then repainted: deleting and remaking text labels upsets the renderer
let heroGfx = [], heroSc = null;
function heroMake(sc, h) {
  const x = h.spot[0] * TILE + 16, y = h.spot[1] * TILE + 30, g = sc.add.graphics();
  const tx = sc.add.text(0, -58, h.n, { fontFamily: 'Pixelify Sans, monospace', fontSize: '11px', color: '#ffffff', backgroundColor: '#3a2a10', padding: { x: 4, y: 2 } }).setOrigin(.5, 1); tx.setResolution(3);
  const box = sc.add.container(x, y, [g, tx]).setDepth(y); box.setSize(80, 74); box.setInteractive(new Phaser.Geom.Rectangle(0, -40, 80, 80), Phaser.Geom.Rectangle.Contains); box.on('pointerup', () => { if (!moBusy()) heroShow(h); });
  return { box, g, tx, sig: '', tween: null };
}
function heroDraw() {
  const sc = typeof UI !== 'undefined' && UI.sc; if (!sc || !sc.add || !SIM.biz || !SIM.biz.teamDone) return; const S = HS();
  if (heroSc !== sc) { heroSc = sc; heroGfx = []; }
  HEROES.forEach((h, i) => {
    const o = heroGfx[i] || (heroGfx[i] = heroMake(sc, h)), s = S[h.id], open = heroOpen(h), won = !!s.won, risk = won && s.health < 40, sig = won ? (risk ? 'r' : 'w') : open ? 'o' : 'l'; if (o.sig === sig) return; o.sig = sig;
    const g = o.g, col = won || open ? parseInt(h.col.slice(1), 16) : 0x6a6a7a, wall = won ? 0xf4e6c8 : open ? 0xd8d0c0 : 0x9a96a8;
    g.clear(); g.fillStyle(0x000000, .28).fillEllipse(0, 2, 84, 16); g.fillStyle(wall).fillRect(-36, -46, 72, 48); g.fillStyle(col).fillRect(-40, -54, 80, 10);
    for (let r = 0; r < 2; r++) for (let q = 0; q < 4; q++) g.fillStyle(won ? 0xffd86a : 0x5a6a8a).fillRect(-30 + q * 17, -38 + r * 14, 9, 9);
    g.fillStyle(0x5a4030).fillRect(-7, -12, 14, 14); if (won) { g.fillStyle(0xffffff).fillRect(30, -72, 2, 20); g.fillStyle(risk ? 0xff5a5a : 0x2fb8a4).fillRect(32, -72, 14, 9); }
    o.tx.setText(won ? `${risk ? '⚠' : '⭐'} ${h.n}` : open ? `☆ ${h.n} · £${h.mrr}k` : `🔒 ${h.n}`); o.tx.setBackgroundColor(won ? (risk ? '#8a2a2a' : '#1a5a50') : '#3a2a10');
    if (o.tween) { o.tween.stop(); o.tween = null; o.tx.setAlpha(1); } if (risk) o.tween = sc.tweens.add({ targets: o.tx, alpha: .35, duration: 600, yoyo: true, repeat: -1 });
  });
}
setInterval(() => { try { heroDraw(); } catch (e) { console.warn('hero map', e); } }, 1200);

// ---------- the Key accounts screen ----------
const heroHTML = () => `<div class="sm mut" style="margin-bottom:8px">Big names, big money: <b>£${heroMRR()}k a month</b> from hero customers. They are hard to win and they leave if you neglect them. You can also click their buildings in town.</div><div class="wr-g">${HEROES.map(h => { const s = HS()[h.id]; return `<div class="wr-c" style="border-top-color:${h.col}"><b>${h.ic} ${h.n}</b><span class="sm mut">£${h.mrr}k/mo · ${h.sites} sites</span><span class="sm">${s.won ? `Signed · happiness ${Math.round(s.health)}${s.health < 40 ? ' ⚠' : ''}` : !heroOpen(h) ? `Locked until Chapter ${h.ch + 1}` : s.lost ? 'Left you. Win them back' : `Step ${s.stage + 1} of 3`}</span><button class="btn sm" data-hero="${h.id}">${s.won ? 'Look after' : heroOpen(h) ? 'Pursue' : 'Details'}</button></div>`; }).join('')}</div>`;
POPS.vip = { t: '⭐ Key accounts', key: 'j', html: heroHTML };
{ const dk = document.getElementById('pdock'); if (dk && !dk.querySelector('[data-pd=vip]')) dk.insertAdjacentHTML('beforeend', '<button data-pd="vip" title="Key accounts (J)" aria-label="Key accounts (J)">⭐</button>'); }
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-hero]'); if (!b) return; e.stopPropagation(); const h = HEROES.find(x => x.id === b.dataset.hero); if (h) heroShow(h); }, true);
{ const st = document.createElement('style'); st.textContent = '.hr-bar{height:10px;border-radius:5px;background:rgba(255,255,255,.12);overflow:hidden;margin:4px 0}.hr-bar i{display:block;height:100%}'; document.head.appendChild(st); }
