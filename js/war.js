// ===== Rival warfare: they raid your merchants and bid up your ads; you can hit them back =====
const WAR = () => { const b = SIM.biz; return b.war || (b.war = { next: Math.max(5, SIM.day() + 2), attacks: [], cd: {}, lost: 0, won: 0, weak: {}, log: [] }); };
const warM = () => Math.max(1, merchants());
const warCost = (f = 1) => Math.round(Math.max(15, warM() * .003) * f);
// defending costs about what the attack would take from you in a month
const warDefendCost = a => a.kind === 'raid' ? Math.round(Math.max(15, a.rate * a.days * arpuNow().tot / 1000 * 1.2)) : Math.round(Math.max(25, Object.values(finRates()).reduce((s, x) => s + x.rev, 0) * .012));
const warWorth = n => { const v = Math.abs(n) * arpuNow().tot / 1000; return v >= 1000 ? `£${(v / 1000).toFixed(1)}m` : `£${v < 10 ? v.toFixed(1) : Math.round(v)}k`; };
const warComp = id => SIM.comps.find(c => c.id === id);
function warLog(t) { const W = WAR(); W.log.unshift({ d: SIM.day(), t }); if (W.log.length > 8) W.log.pop(); }
// move merchants between you and a rival; positive n = you win them
function warShift(c, n) { n = Math.round(n); if (!n) return 0; if (n < 0) n = -Math.min(-n, Math.round(warM() * .2)); else n = Math.min(n, Math.round(c.share / 100 * SIM.biz.market * .25));
  bonusCust(n / warM()); c.share = Math.max(.5, c.share - n / SIM.biz.market * 100); const W = WAR(); if (n > 0) W.won += n; else W.lost -= n; return n; }

// ---------- pictures ----------
Object.assign(MO_DRAW, {
  raid(c, t, d) { moSky(c, '#2a1030', '#8a3a4a'); moPx(c, 0, 82, MO_W, 18, '#3a2a3a');
    moPx(c, 8, 34, 66, 50, '#e9d9bd'); moPx(c, 6, 28, 70, 7, '#8a6a58'); for (let k = 0; k < 6; k++) moPx(c, 8 + k * 11, 40, 11, 9, k % 2 ? '#fff6e6' : '#2fb8a4'); moTill(c, 28, 56, true, t); moText(c, 'YOURS', 41, 23, '#7be0d0', 9);
    moPx(c, 182, 14, 50, 70, '#1a1224'); for (let r = 0; r < 6; r++) for (let q = 0; q < 3; q++) moPx(c, 188 + q * 15, 22 + r * 10, 8, 5, d.col); moText(c, d.name.toUpperCase().slice(0, 11), 207, 8, d.col, 8);
    for (let i = 0; i < 4; i++) { const x = 176 - ((t * 1.1 + i * 34) % 100); moMan(c, x, 95, { top: d.col, hair: '#15121c' }, t / 6); moPx(c, x - 9, 82, 5, 5, '#3a2230'); }
    for (let i = 0; i < 3; i++) { const a = (t + i * 30) % 90; moMan(c, 70 + a * 1.2, 90 - i, { top: ['#c04a8a', '#e0873a', '#8a5fd0'][i], hair: '#2a1a14' }, t / 8); } },
  bid(c, t, d) { moPx(c, 0, 0, MO_W, MO_H, '#141a30'); moText(c, 'AD AUCTION · "best till near me"', 120, 9, '#C7D6EE', 8);
    const you = 34 + Math.min(16, t / 6), them = 20 + Math.min(52, t / 2.4) + Math.sin(t / 5) * 3; [[56, you, '#2fb8a4', 'YOU'], [156, them, d.col, d.name.toUpperCase().slice(0, 11)]].forEach(([x, h, col, l]) => { moPx(c, x, 82 - h, 30, h, col); moPx(c, x, 82 - h, 30, 3, '#ffffff55'); moText(c, l, x + 15, 90, col, 8); moText(c, '£' + (h / 12).toFixed(1), x + 15, 76 - h, '#fff', 9); });
    if (Math.floor(t / 8) % 2 && them > you) moText(c, 'OUTBID!', 120, 34, '#ff7a7a', 12); },
  strike(c, t, d) { MO_DRAW.raid(c, t, { col: d.col, name: d.name }); moPx(c, 0, 0, MO_W, MO_H, '#0D223Ecc');
    moPx(c, 16, 30, 50, 54, '#1a1224'); moText(c, d.name.toUpperCase().slice(0, 11), 41, 22, d.col, 8); for (let r = 0; r < 5; r++) for (let q = 0; q < 3; q++) moPx(c, 22 + q * 14, 36 + r * 9, 7, 4, d.col);
    moPx(c, 186, 40, 40, 44, '#2fb8a4'); moText(c, 'POStown', 206, 32, '#7be0d0', 8); moTill(c, 197, 56, true, t);
    for (let i = 0; i < 6; i++) { const x = 66 + ((t * 1.3 + i * 21) % 116); moMan(c, x, 96, { top: ['#c04a8a', '#3f8a5a', '#e0873a', '#8a5fd0', '#2f9aa8', '#d8584a'][i], hair: '#2a1a14' }, t / 6); } }
});

// ---------- their moves ----------
const WAR_KINDS = {
  raid: { ic: '⚔️', days: 6, t: c => `${c.name} is raiding your merchants`,
    x: (c, a) => `Their reps are walking into your shops with a free switch. About <b>${a.rate} merchants a day</b> will leave (${warWorth(a.rate * 6)} a month if it runs all six days).` },
  ads: { ic: '📣', days: 6, t: c => `${c.name} is bidding against your ads`,
    x: () => 'They have pushed the price of every search and leaflet up. Your marketing now wins <b>35% fewer customers</b> for the same money.' },
  price: { ic: '🏷️', days: 8, t: c => `${c.name} has started a price war`,
    x: () => 'Their rates are on a billboard outside your office. <b>Churn is up</b> and sales are slower until you answer.' }
};
function warApply(a) { if (a.kind === 'ads') addMod('push', .65, a.days, '📣', a.name + ' ad bidding', 'bad'); if (a.kind === 'price') { addMod('churn', 3, a.days, '🏷️', a.name + ' price war', 'bad'); addMod('push', .85, a.days, '🏷️', a.name + ' undercutting', 'bad'); } }
function warLift(a) { SIM.biz.mods = (SIM.biz.mods || []).filter(m => !(m.label && m.label.startsWith(a.name + ' ') && ['📣', '🏷️'].includes(m.icon))); }
function warEnd(a, msg) { const W = WAR(); W.attacks = W.attacks.filter(x => x !== a); warLift(a); if (msg) warLog(msg); }
function warStart(c, kind) {
  const W = WAR(), m = warM(), weak = (W.weak[c.id] || 0) > SIM.min ? .5 : 1, a = { id: 'w' + Math.round(SIM.min), comp: c.id, name: c.name, kind, days: WAR_KINDS[kind].days, left: WAR_KINDS[kind].days, taken: 0,
    rate: Math.max(6, Math.round(m * .0032 * DF().agg * weak)), seen: 0 };
  W.attacks.push(a); warApply(a); warLog(`${c.name}: ${kind === 'raid' ? 'started raiding your merchants' : kind === 'ads' ? 'started outbidding your ads' : 'started a price war'}`); headline(WAR_KINDS[kind].ic, WAR_KINDS[kind].t(c), true); return a;
}
function warAnswers(a) {
  const c = warComp(a.comp), C = warDefendCost(a), done = (t, msg) => ({ t, msg });
  if (a.kind === 'raid') return [
    { l: `🛡️ Defend: call every merchant at risk`, c: C, h: a.taken > 1 ? `Stops the raid and wins back ${Math.round(a.taken / 2)} of those gone` : "Stops the raid before it starts", run: () => { warShift(c, a.taken / 2); warEnd(a, `You held off ${c.name}`); return done(`${c.name} go home. Your people got there first.`); } },
    { l: `⚔️ Raid them back`, c: Math.round(C * 1.4), h: `60%: stops it and you take about ${warGain()} of theirs. 40%: it carries on`, run: () => { if (Math.random() < .6) { const n = warShift(c, warGain()); warEnd(a, `Counter-raid on ${c.name}: +${n}`); return done(`It works. ${n} of their merchants are yours.`); } a.rate = Math.round(a.rate * 1.2); return done(`They saw you coming. The raid speeds up.`); } },
    { l: `🙈 Ride it out`, c: 0, h: `Lose about ${a.rate * a.left} more`, run: () => done('You keep your money and watch the door.') }];
  if (a.kind === 'ads') return [
    { l: `💷 Outbid them`, c: C, h: `Ends the squeeze, takes ${Math.round(warGain() * .5)} of theirs and adds 15% to sales for 5 days`, run: () => { warShift(c, warGain() * .5); warEnd(a, `You outbid ${c.name}`); addMod('push', 1.15, 5, '💷', 'Winning the ad auction', 'good'); return done('Your name is back at the top of every search.'); } },
    { l: `🤝 Switch to referrals`, c: 0, h: 'Free: sales down 15% instead of 35%', run: () => { warLift(a); addMod('push', .85, a.left, '📣', a.name + ' ad bidding', 'bad'); a.answered = 1; return done('Slower, but merchants bring their neighbours.'); } },
    { l: `🙈 Keep bidding as you are`, c: 0, h: `Sales −35% for ${a.left} days`, run: () => done('You pay more for less until they run out of patience.') }];
  return [
    { l: `🎁 Reward loyal merchants`, c: C, h: `Ends the price war, NPS +3, and ${Math.round(warGain() * .6)} of theirs hear about it and switch`, run: () => { warShift(c, warGain() * .6); warEnd(a, `You kept merchants loyal against ${c.name}`); kpiAdd('nps', 3); return done('A thank-you credit on every account. Churn settles.'); } },
    { l: `💸 Match their price`, c: 0, h: 'Ends it, but 6% less per customer for 10 days', run: () => { warEnd(a, `You matched ${c.name}’s prices`); addMod('arpu', .94, 10, '💸', 'Matching prices', 'bad'); return done('No one leaves over price this week.'); } },
    { l: `🙈 Hold your price`, c: 0, h: `Higher churn for ${a.left} days`, run: () => done('Some go. The ones who stay paid full price.') }];
}
const warGain = () => Math.round(clamp(warM() * .006, 60, 400));
const warBidNow = () => Math.round(warGain() * .7), warBidMore = () => Math.round(engAdds().push * .4 * 10);
function warShow(a) {
  const c = warComp(a.comp), K = WAR_KINDS[a.kind]; if (!c) return; a.seen = 1;
  const M = moment(a.kind === 'ads' ? 'bid' : 'raid', { col: c.col, name: c.name }), opts = warAnswers(a);
  M.say({ kicker: `${K.ic} Under attack · ${a.left} day${a.left > 1 ? 's' : ''} to run`, title: K.t(c), text: K.x(c, a) + (a.taken ? ` <b>${a.taken} gone so far.</b>` : ''),
    btns: opts.map(o => { const tired = o.c && FOC().avail < 1, poor = (o.c && SIM.fin.cash < o.c + 200) || tired; return { l: o.l, h: `${o.c ? '£' + o.c + 'k · ' : ''}${tired ? 'no Focus left today' : poor ? 'not enough cash' : o.h}${o.c && !poor ? ' · 1 Focus' : ''}`, ghost: !o.c || poor, run: () => { if (poor) return; if (o.c) { finOneOff(`Defence against ${c.name}`, o.c); spendFocus(1); } const r = o.run(); sfx(o.c ? 'coin' : 'blip');
      M.say({ kicker: 'What happened', title: K.t(c), text: r.t, btns: [{ l: 'Back to the town', run: m => m.close() }, { l: `🎯 Hit ${c.name} back`, ghost: 1, run: m => m.close(() => openPop('perf', 'mk')) }] }); } }; }) });
}

// ---------- your moves ----------
const WAR_PLAYS = {
  steal: { ic: '⚔️', n: 'Raid their merchants', f: 1.2, cd: 5, focus: 2, h: c => `75%: take about ${warGain()} merchants (${warWorth(warGain())} a month). If it fails you get a third, and they raid you.`,
    run: c => { const ok = Math.random() < .75 * ((SIM.kpi.nps ?? 60) < 40 ? .7 : 1); const n = warShift(c, ok ? warGain() * (.85 + Math.random() * .4) : warGain() / 3); if (!ok && !WAR().attacks.some(a => a.comp === c.id)) warStart(c, 'raid'); return { good: ok, t: ok ? `Your team signs ${n} of ${c.name}’s merchants, about ${warWorth(n)} a month.` : `Only ${n} switch, and ${c.name} are furious. They are raiding you back.` }; } },
  bid: { ic: '📣', n: 'Outbid their ads', f: 1, cd: 8, h: () => `Take about ${warBidNow()} of their enquiries now and +40% sales for 10 days: about ${warBidNow() + warBidMore()} customers (${warWorth(warBidNow() + warBidMore())} a month).`,
    run: c => { const n = warBidMore(), now = warShift(c, warBidNow()); addMod('push', 1.4, 10, '🎯', 'Outbidding ' + c.name, 'good'); c.mom = 0; return { good: true, t: `${c.name} drop off the first page. ${now} merchants switch straight away and about ${n} more should follow.` }; } },
  star: { ic: '🌟', n: 'Poach their best seller', f: 1.5, cd: 14, h: c => `65%: ${c.name}’s attacks are half as strong for 20 days, and your sales pipeline +5.`,
    run: c => { if (Math.random() < .65) { WAR().weak[c.id] = SIM.min + 20 * 1440; WAR().attacks.forEach(a => { if (a.comp === c.id) a.rate = Math.round(a.rate / 2); }); kpiAdd('pipeline', 5); return { good: true, t: `Their star walks in on Monday with a very full address book.` }; } return { good: false, t: `They stay, and tell ${c.name} you asked.` }; } }
};
function warStrike(kind, id) {
  const P = WAR_PLAYS[kind], c = warComp(id), W = WAR(), cost = warCost(P.f), key = kind, fp = (P && P.focus) || 1;
  if (!P || !c) return; if ((W.cd[key] || 0) > SIM.min) return toast('⏳', 'Not yet', P.n, 'bad'); if (SIM.fin.cash < cost + 200) return toast('⚠️', 'Not enough cash', `This needs £${cost}k plus a £200k buffer`, 'bad'); if (FOC().avail < fp) return toast('🎯', 'Out of Focus', `This needs ${fp} Focus. You get more tomorrow.`, 'bad');
  if (typeof closePop === 'function') closePop(); const M = moment('strike', { col: c.col, name: c.name });
  M.say({ kicker: `${P.ic} Your move`, title: `${P.n}: ${c.name}`, text: `${P.h(c)} Costs <b>£${cost}k</b> and ${fp} Focus.`, btns: [{ l: `Go · £${cost}k`, run: () => {
    finOneOff(`${P.n}: ${c.name}`, cost); spendFocus(fp); W.cd[key] = SIM.min + P.cd * 1440; W.next = Math.min(W.next, SIM.day() + 3); const b = merchants(), r = P.run(c), d = merchants() - b; warLog(`You: ${P.n.toLowerCase()} on ${c.name}${d ? `, ${d > 0 ? '+' : ''}${d}` : ''}`); sfx(r.good ? 'win' : 'blip'); if (r.good) confetti(24);
    M.say({ kicker: r.good ? '✅ It worked' : '✖ It backfired', title: `${P.n}: ${c.name}`, text: r.t, btns: [{ l: 'Back to the town', run: m => m.close() }] }); } }, { l: 'Not now', ghost: 1, run: m => m.close() }] });
}

// ---------- the daily grind ----------
function warDaily() {
  const b = SIM.biz; if (!b || !b.build || !b.teamDone || SIM.over) return; const W = WAR(), d = SIM.day();
  W.attacks.slice().forEach(a => { const c = warComp(a.comp); if (!c) return warEnd(a);
    if (a.kind === 'raid') { const n = -warShift(c, -a.rate); a.taken += n; if (n) headline('⚔️', `${c.name} took ${n} of your merchants today`, false); }
    if (--a.left <= 0) { warEnd(a, `${c.name} backed off${a.taken ? ` after taking ${a.taken}` : ''}`); if (!window.QA) toast('🕊️', `${c.name} backed off`, a.taken ? `${a.taken} merchants went with them` : 'The squeeze is over', 'bad'); } });
  if (d >= W.next && W.attacks.length < (SIM.share > 12 ? 2 : 1)) {
    const pool = SIM.comps.filter(c => c.share > 1 && !W.attacks.some(a => a.comp === c.id)), wt = pool.map(c => 1 / (.6 + Math.abs(c.share - SIM.share)) + c.share * .02); let r = Math.random() * wt.reduce((s, x) => s + x, 0); const c = pool[wt.findIndex(x => (r -= x) < 0)] || pool[0];
    if (c) { const kinds = ['raid', 'raid', 'ads', 'price'].concat((SIM.fin.mkt || 1) > 1.2 ? ['ads', 'ads', 'ads'] : []).filter(k => k !== W.last), kind = W.last = pick(kinds), a = warStart(c, kind);
      W.next = d + Math.max(3, Math.round((4 + Math.random() * 3) / clamp(DF().agg * (SIM.share >= SIM.rival ? 1.3 : 1), .6, 1.8)));
      if (window.QA) { a.seen = 1; const o = warAnswers(a), paid = o.find(x => x.c); const pickO = paid && SIM.fin.cash > paid.c * 4 + 300 ? paid : o[o.length - 1]; if (pickO.c) finOneOff('Defence', pickO.c); pickO.run(); } } }
}
{ const _od = orgDaily; orgDaily = function () { _od(); try { warDaily(); } catch (e) { console.warn('war', e); } }; }

// ---------- the war room, on the Rivals screen ----------
function warRoomHTML() {
  const W = WAR(), live = W.attacks, list = SIM.comps.slice().filter(c => c.share > .6).sort((a, b) => b.share - a.share);
  return `<div class="wr"><h3>⚔️ War room <span class="sm mut">taken from you ${W.lost.toLocaleString('en-GB')} · taken by you ${W.won.toLocaleString('en-GB')}</span></h3>
  ${live.length ? live.map((a, i) => `<div class="wr-a"><span>${WAR_KINDS[a.kind].ic} <b>${WAR_KINDS[a.kind].t(warComp(a.comp) || a)}</b> · ${a.left}d left${a.taken ? ` · ${a.taken} gone` : ''}</span><button class="btn sm" data-war="answer:${i}">Respond</button></div>`).join('') : '<div class="sm mut">Nobody is attacking you right now. A good time to strike first.</div>'}
  <div class="wr-g">${list.map(c => `<div class="wr-c" style="border-top-color:${c.col}"><b>${c.icon} ${esc(c.name)}</b><span class="sm mut">${c.share.toFixed(1)}% · about ${Math.round(c.share / 100 * SIM.biz.market).toLocaleString('en-GB')} merchants</span>${Object.entries(WAR_PLAYS).map(([k, P]) => { const cd = (W.cd[k] || 0) - SIM.min, cost = warCost(P.f); return `<button class="btn sm" data-war="${k}:${c.id}" title="${esc(P.h(c))}" ${cd > 0 || SIM.fin.cash < cost + 200 ? 'disabled' : ''}>${P.ic} ${P.n}<small>${cd > 0 ? `ready in ${Math.ceil(cd / 1440)}d` : `£${cost}k`}</small></button>`; }).join('')}</div>`).join('')}</div>
  ${W.log.length ? `<div class="sm mut" style="margin-top:6px">${W.log.slice(0, 5).map(x => `Day ${x.d}: ${esc(x.t)}`).join('<br>')}</div>` : ''}</div>`;
}
{ const _ph = perfHTML; perfHTML = function (sub) { const h = _ph(sub); return sub === 'mk' && SIM.biz.teamDone ? warRoomHTML() + h : h; }; }
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-war]'); if (!b || b.disabled) return; e.stopPropagation(); const [k, v] = b.dataset.war.split(':');
  if (k === 'answer') { const a = WAR().attacks[+v]; if (a) { if (typeof closePop === 'function') closePop(); warShow(a); } return; } if (k === 'open') { openPop('perf', 'mk'); return; } warStrike(k, v); }, true);

// ---------- the alarm on screen, and showing new attacks ----------
{ const el = document.createElement('button'); el.id = 'warbar'; el.type = 'button'; el.style.display = 'none'; document.body.appendChild(el);
  el.onclick = () => { const a = SIM.biz.war && SIM.biz.war.attacks[0]; if (a) warShow(a); };
  setInterval(() => { try {
    if (!SIM.biz || !SIM.biz.teamDone || window.QA) { el.style.display = 'none'; return; } const W = WAR(), a = W.attacks[0], p = document.getElementById('pop'), popOpen = p && !p.hidden;
    if (!a || moBusy() || popOpen) { el.style.display = 'none'; } else { const h = `${WAR_KINDS[a.kind].ic} <b>${esc(a.name)}</b> ${a.kind === 'raid' ? `taking ${a.rate}/day` : a.kind === 'ads' ? 'outbidding your ads' : 'price war'} · ${a.left}d${W.attacks.length > 1 ? ` · +${W.attacks.length - 1} more` : ''} <u>Respond</u>`; if (el._h !== h) { el.innerHTML = h; el._h = h; } el.style.display = ''; }
    const fresh = W.attacks.find(x => !x.seen); if (fresh && !moBusy() && !popOpen) warShow(fresh);
  } catch (e) { console.warn('war', e); } }, 800); }

{ const st = document.createElement('style'); st.textContent = `
#warbar{position:fixed;z-index:11;left:58%;transform:translateX(-50%);bottom:48px;max-width:min(430px,44vw);min-height:36px;padding:6px 14px;border-radius:999px;border:1px solid #ff7a7a;background:rgba(74,18,30,.95);color:#ffe3e3;font:13px/1.3 Poppins,'Segoe UI',system-ui,sans-serif;cursor:pointer;animation:warp 1.6s ease-in-out infinite}#warbar u{margin-left:6px;color:#ffd86a}
@keyframes warp{50%{box-shadow:0 0 0 5px rgba(255,122,122,.25)}}
body.m #warbar{left:8px;right:8px;transform:none;max-width:none;bottom:auto;top:100px}
.wr{margin-bottom:12px}.wr h3{margin-top:0}.wr-a{display:flex;gap:8px;align-items:center;justify-content:space-between;background:rgba(255,122,122,.14);border:1px solid rgba(255,122,122,.5);border-radius:10px;padding:8px 10px;margin-bottom:6px}
.wr-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:8px;margin-top:8px}.wr-c{background:rgba(255,255,255,.05);border-radius:10px;border-top:3px solid;padding:8px;display:flex;flex-direction:column;gap:5px}.wr-c .btn{display:flex;justify-content:space-between;gap:6px;text-align:left}.wr-c .btn small{color:#ffd86a}
@media (prefers-reduced-motion:reduce){#warbar{animation:none}}`; document.head.appendChild(st); }

// ---------- unit economics: paid story choices must buy something you can measure ----------
const UE_EXTRA = {
  'Premium service · £40k': { cust: 450 }, 'Discount to win it': { cust: 450 }, 'Donate · £20k': { cust: 80 }, 'Support in kind · £8k': { cust: 30 }, 'Fund an offsite · £25k': { churn: -.8 },
  'Refund and apologise · £60k': { churn: -.8 }, 'Negotiate half · £30k': { churn: -.4 }, 'Retention bonuses · £40k': { churn: -.8 }, 'Retention bonuses · £60k': { churn: -1 }, 'Give a retention bonus · £50k': { churn: -.8 },
  'Throw the party · £50k': { cust: 220 }, 'Build it · £20k': { cust: 130 }, 'Offer her a bursary · £15k': { cust: 50 }
};
function ueWrap(o) { const x = UE_EXTRA[o.l]; if (!x || o._ue) return o; const _r = o.run, h = o.h || o.hint || '';
  const extra = x.cust ? `+${x.cust} customers (about ${warWorth(x.cust)} a month)` : `churn −${Math.abs(x.churn)} pts for 30 days`;
  return Object.assign({}, o, { _ue: 1, h: `${h.replace(/\.$/, '')}. ${extra}`, run: () => { const r = _r(); try { if (!/^Not enough/.test(r || '')) { if (x.cust) bonusCust(x.cust / warM()); else addMod('churn', x.churn, 30, '🤝', 'Goodwill', 'good'); } } catch (e) { } return r; } }); }
{ const _sc = storyCard; storyCard = function (o) { if (o.opts) o = Object.assign({}, o, { opts: o.opts.map(ueWrap), text: (o.text || '').replace('Forty shops', 'Four hundred tills') }); return _sc(o); }; }
DIL.forEach(d => d.o.forEach((o, i) => { d.o[i] = ueWrap(o); }));
