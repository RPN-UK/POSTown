// ===== Funding that scales, and much more happening in payments =====
// ---------- bigger rounds, and something worth spending them on ----------
ROUNDS.splice(0, ROUNDS.length, [10000, 1500, 'Seed extension'], [15000, 4000, 'Series A'], [25000, 9000, 'Series B'], [40000, 18000, 'Series C'], [60000, 30000, 'Series D']);
{ const _f = fundingOffer; fundingOffer = function (R, RR) { SIM.biz.pendingRound = { n: R[2], amt: RR }; return _f(R, RR); }; }
{ const _sc = storyCard; storyCard = function (o) { if (o.opts) o = Object.assign({}, o, { opts: o.opts.map(x => /^(Lead VC|Friendly angels|Venture debt)/.test(x.l) ? Object.assign({}, x, { run: () => { const r = x.run(); if (SIM.biz.pendingRound) { SIM.biz.deploy = SIM.biz.pendingRound; SIM.biz.pendingRound = null; } return r; } }) : x) }); return _sc(o); }; }
const PAYF = () => SIM.biz.pay;
const payLift = v => { SIM.biz.pay = clamp(SIM.biz.pay + v, .05, CORE.PAYMAX); };
function deployOptions(D) {
  const at = p => Math.round(D.amt * p), small = SIM.comps.slice().sort((a, b) => b.share - a.share)[0];
  const book = Math.max(0, Math.min(Math.round(at(.5) / .4), Math.floor(small.share / 100 * SIM.biz.market * .25)));
  return [
    { l: '📣 National marketing blitz', c: at(.35), h: '+60% sales for 30 days', run: () => { addMod('push', 1.6, 30, '📣', 'Funded blitz', 'good'); kpiAdd('brand', 12); return 'Your name is on buses, podcasts and every beer mat.'; } },
    { l: '💳 All-in on payments', c: at(.3), h: '+8 points of payments attach, lower churn', run: () => { payLift(.08); addMod('churn', -.8, 40, '💳', 'Payments funded', 'good'); return 'Instant settlement, free readers, a proper payments team. Merchants move their card takings to you.'; } },
    { l: '🧑‍💻 Double the engineers', c: at(.3), h: 'Platform +15, product +15', run: () => { kpiAdd('platform', 15); kpiAdd('product', 15); return 'A whole new floor of laptops and very strong opinions.'; } },
    { l: `🏢 Buy ${small.name}’s merchant book`, c: Math.round(book * .4), h: `${book.toLocaleString('en-GB')} merchants, ${warWorth(book)} a month`, run: () => { const n = warShift(small, book); return `${n.toLocaleString('en-GB')} merchants move across.`; } }
  ];
}
function deployShow() {
  const D = SIM.biz.deploy; SIM.biz.deploy = null; if (!D) return; const M = moment('money', {});
  M.say({ kicker: `💰 ${D.n} is in the bank`, title: 'Put the money to work', text: 'Money sitting still wins nothing. Pick one big bet, or keep it for a rainy day.',
    btns: deployOptions(D).map(o => { const poor = SIM.fin.cash < o.c + 500; return { l: o.l, h: `${fmtK(o.c)} · ${poor ? 'not enough cash' : o.h}`, ghost: poor, run: () => { if (poor) return; finOneOff(`${D.n}: ${o.l.replace(/^\S+ /, '')}`, o.c); const t = o.run(); sfx('win'); confetti(30); M.say({ kicker: 'Deployed', title: o.l, text: t, btns: [{ l: 'Back to the town', run: m => m.close() }] }); } }; }).concat([{ l: '🏦 Keep it in the bank', ghost: 1, run: m => m.close() }]) });
}
setInterval(() => { try { if (!window.QA && SIM.biz && SIM.biz.deploy && !moBusy()) deployShow(); } catch (e) { console.warn('deploy', e); } }, 1100);

// ---------- payments stories ----------
Object.assign(STH, { attach: v => payLift(v) });
Object.assign(MO_DRAW, {
  card(c, t) { moSky(c, '#12324a', '#2a6a6a'); moPx(c, 0, 80, MO_W, 20, '#8a5a3a'); moPx(c, 0, 80, MO_W, 3, '#b8855a');
    moPx(c, 70, 24, 40, 60, '#1a1a24'); moPx(c, 74, 30, 32, 20, t % 90 > 45 ? '#7be07a' : '#2fb8a4'); moText(c, t % 90 > 45 ? 'APPROVED' : '£4.20', 90, 40, '#0D223E', 7); for (let r = 0; r < 3; r++) for (let q = 0; q < 3; q++) moPx(c, 78 + q * 9, 56 + r * 8, 6, 5, '#8a86a0');
    const x = t % 90 > 45 ? 126 : 180 - (t % 90) * 1.2; moPx(c, x, 34, 40, 26, '#ffd24a'); moPx(c, x, 40, 40, 5, '#1a1a24'); moPx(c, x + 5, 50, 14, 4, '#fff'); for (let i = 0; i < 3; i++) moPx(c, 114 + i * 5, 40 - i * 4, 2, 12 + i * 8, `rgba(255,255,255,${(Math.floor(t / 8) % 3) === i ? .9 : .25})`);
    moMan(c, 30, 92, { top: '#c04a8a', hair: '#17141c', long: true }); moMan(c, 212, 92, { top: '#2e3a6a', hair: '#9a9aa4' }); }
});
const PY = (id, k, t, x, o, art) => ({ id, art: art || 'card', k: '💳 Payments · ' + k, t, x, o, pay: 1 });
ST_DECK.push(
  PY('tap', 'New tech', 'Tap to pay on a phone', 'Your engineers can turn any phone into a card reader. No hardware at all.', [
    { l: 'Ship it to everyone', h: 'Big build, big reach', c: 40, r: [[3, 'Market traders and dog groomers sign up in droves.', () => { STH.attach(.04); STH.cust(160); }], [1, 'It works on most phones. The others are loud about it.', () => { STH.attach(.02); STH.k('nps', -2); }]] },
    { l: 'Small pilot first', h: 'Careful', c: 10, r: [[1, 'A tidy pilot. Merchants like it.', () => STH.attach(.015), ['tap2', 4, 8]]] },
    { l: 'Not a priority', h: 'Save the money', r: [[1, 'A rival launches it first.', () => { STH.attach(-.015); STH.k('brand', -2); }]] }]),
  PY('outage', 'Crisis', 'The card processor has gone dark', 'Saturday, 12:40. No card payments anywhere. Your phones are melting.', [
    { l: 'Switch to the backup processor', h: 'Costs money, works now', c: 30, r: [[1, 'Nine minutes of pain, then tills ring again.', () => { STH.k('platform', 2); STH.k('nps', 2); }]] },
    { l: 'Turn on offline card mode', h: 'Some risk of bad payments', r: [[2, 'Queues keep moving. Almost every payment clears later.', () => { STH.k('nps', 3); STH.attach(.01); }], [1, 'A chunk of offline payments bounce. You cover them.', () => { STH.pay(45, 'Declined offline payments'); STH.k('nps', 1); }]] },
    { l: 'Wait for them to fix it', h: 'Free, painful', r: [[1, 'Two hours. Merchants remember every minute.', () => { STH.k('nps', -5); STH.attach(-.02); STH.churn(.6, 10, 'Outage fallout'); }]] }], 'storm'),
  PY('fraud', 'Security', 'A fraud ring is testing stolen cards', 'Thousands of tiny payments across your merchants. Chargebacks will follow.', [
    { l: 'Buy proper fraud scoring', h: 'Fix it for good', c: 35, r: [[1, 'The ring moves on to easier targets.', () => { STH.k('platform', 4); STH.conf(2); }]] },
    { l: 'Block everything suspicious', h: 'Blunt tool', r: [[1, 'Fraud stops. So do some real customers.', () => { STH.attach(-.01); STH.k('nps', -2); }]] },
    { l: 'Absorb the chargebacks', h: 'Merchants are grateful', c: 50, r: [[1, 'Merchants tell each other you paid up.', () => { STH.k('nps', 5); STH.attach(.02); }]] }], 'hacker'),
  PY('settle', 'Product', 'Merchants want their money today', 'Next-day settlement is normal. Instant would be a reason to switch.', [
    { l: 'Launch instant settlement', h: 'Funding the float', c: 60, r: [[1, 'Butchers and barbers cheer. Card takings shift to you.', () => { STH.attach(.05); STH.k('nps', 3); }, ['settle2', 5, 9]]] },
    { l: 'Offer it for a small fee', h: 'Earns, less loved', c: 25, r: [[1, 'Plenty pay the fee on a Friday.', () => { STH.attach(.02); STH.cash(60); }]] },
    { l: 'Stay next-day', h: 'No risk', r: [[1, 'Some merchants take their card takings elsewhere.', () => STH.attach(-.02)]] }], 'money'),
  PY('rates', 'Pricing', 'Card scheme fees are going up', 'The networks have raised their charges from next month.', [
    { l: 'Pass it through, clearly explained', h: 'Margin safe', r: [[2, 'Grumbles, then acceptance.', () => STH.price(1.02, 14, 'Fees passed on')], [1, 'A rival advertises a price freeze at your merchants.', () => { STH.attach(-.03); STH.k('nps', -2); }]] },
    { l: 'Freeze your rate for a year', h: 'Expensive loyalty', c: 45, r: [[1, 'The best advert you have ever run.', () => { STH.attach(.04); STH.k('brand', 4); STH.cust(90); }]] },
    { l: 'Blend it into software pricing', h: 'Quiet', r: [[1, 'Few notice. A few very much do.', () => { STH.price(1.015, 14, 'Blended pricing'); STH.k('nps', -1); }]] }], 'money'),
  PY('advance', 'Lending', 'Offer merchants a cash advance?', 'You see their takings every day. You could lend against them.', [
    { l: 'Launch cash advances', h: 'Capital at risk, sticky merchants', c: 80, r: [[3, 'Repayments flow straight from card takings. Very tidy.', () => { STH.cash(130); STH.attach(.03); STH.churn(-.5, 30, 'Advance customers stay'); }], [1, 'A few merchants go under owing you.', () => { STH.pay(40, 'Bad advances'); STH.attach(.01); }]] },
    { l: 'Partner with a lender', h: 'Smaller cut, no risk', c: 10, r: [[1, 'A steady referral fee.', () => { STH.cash(30); STH.attach(.012); }]] },
    { l: 'Stick to tills', h: 'Focus', r: [[1, 'The team stays focused.', () => STH.k('strategy', 2)]] }], 'money'),
  PY('pci', 'Compliance', 'The card security audit is due', 'PCI auditors arrive on Monday. Your documentation is “mostly in people’s heads”.', [
    { l: 'Pull the team off features', h: 'Pass properly', r: [[1, 'A clean pass, and a tired team.', () => { STH.k('platform', 4); STH.k('product', -2); STH.tired(8); }]] },
    { l: 'Bring in assessors', h: 'Buy the pass', c: 30, r: [[1, 'Signed off with time to spare.', () => { STH.k('platform', 2); STH.conf(2); }]] },
    { l: 'Wing it', h: 'Brave', r: [[1, 'Somehow you pass.', () => STH.k('platform', 0)], [1, 'You fail. Fines and a public note.', () => { STH.pay(70, 'PCI fine'); STH.attach(-.03); STH.conf(-6); }]] }], 'board'),
  PY('reader', 'Hardware', 'A firmware bug is freezing card readers', 'Readers lock up mid-payment. A fix exists; rolling it out is the hard bit.', [
    { l: 'Courier replacements today', h: 'Dear but decisive', c: 40, r: [[1, 'Swapped by teatime. Merchants are impressed.', () => { STH.k('nps', 4); STH.attach(.01); }]] },
    { l: 'Push an overnight update', h: 'Cheap, might brick a few', r: [[3, 'Flawless. Nobody even wakes up.', () => STH.k('platform', 3)], [1, 'A few hundred readers do not come back.', () => { STH.attach(-.02); STH.pay(25, 'Bricked readers'); }]] }], 'van'),
  PY('bnpl', 'Partnership', 'A “pay later” firm wants in', 'They will pay you to add their button to every checkout.', [
    { l: 'Switch it on', h: 'Fee income, some eyebrows', r: [[2, 'Basket sizes rise. Merchants like it.', () => { STH.cash(90); STH.attach(.015); }], [1, 'The press calls it debt at the deli counter.', () => { STH.cash(40); STH.k('brand', -5); }]] },
    { l: 'Opt-in only', h: 'Gentler', r: [[1, 'The keen ones take it.', () => { STH.cash(35); STH.attach(.006); }]] },
    { l: 'No thanks', h: 'Brand first', r: [[1, 'Quietly, people approve.', () => STH.k('brand', 2)]] }]),
  PY('blackfriday', 'Volume', 'A record trading weekend is coming', 'Forecast: three times your normal card volume.', [
    { l: 'Load-test and add capacity', h: 'Spend to sleep', c: 25, r: [[1, 'Not one dropped payment. Merchants post their record takings.', () => { STH.k('platform', 3); STH.attach(.02); STH.k('brand', 3); }]] },
    { l: 'Trust the platform', h: 'Fingers crossed', r: [[2, 'It holds, creaking.', () => STH.cash(45)], [1, 'It falls over at peak.', () => { STH.attach(-.03); STH.k('nps', -6); STH.churn(.5, 12, 'Peak failure'); }]] }], 'market'),
  PY('migrate', 'Growth', 'Most merchants still use another card machine', 'They run your till and somebody else’s payments. That is money walking past.', [
    { l: 'Free readers for everyone who switches', h: 'The big push', c: 70, r: [[1, 'The vans are loaded. Attach rate jumps.', () => STH.attach(.07)]] },
    { l: 'Phone them one by one', h: 'Slow and steady', r: [[1, 'Every call that lands, sticks.', () => { STH.attach(.02); STH.tired(6); }]] },
    { l: 'Bundle it with support', h: 'A nudge', c: 15, r: [[1, 'A sensible bump.', () => STH.attach(.028)]] }], 'van'),
  PY('wallet', 'Customers', 'Shoppers want loyalty on their bank card', 'Tap to pay, points added, no app. Your merchants are asking.', [
    { l: 'Build card-linked loyalty', h: 'Payments only', c: 35, r: [[1, 'Only works on your payments. That is the point.', () => { STH.attach(.035); STH.k('product', 3); }]] },
    { l: 'Later', h: 'Roadmap is full', r: [[1, 'It joins the list.', () => STH.k('product', 0)]] }]));
ST_NEXT.push(
  PY('tap2', 'Follow-up', 'The pilot traders want it now', 'Word has spread from the pilot. There is a queue.', [
    { l: 'Roll it out', h: 'Go', c: 25, r: [[1, 'A very good week for card takings.', () => { STH.attach(.035); STH.cust(130); }]] },
    { l: 'Keep it limited', h: 'Stay careful', r: [[1, 'Exclusive. Also smaller.', () => STH.attach(.008)]] }]),
  PY('settle2', 'Follow-up', 'A big chain wants instant settlement too', '{s} and its sister sites will move all their card takings if you can cope with the float.', [
    { l: 'Fund the float', h: 'Cash now, income later', c: 50, r: [[1, 'The takings arrive, every day, through you.', () => { STH.attach(.035); STH.cust(150); STH.shop('{s}'); }]] },
    { l: 'Too rich for us', h: 'Pass', r: [[1, 'They stay with their bank.', () => STH.conf(-1)]] }]));
// show the payments effect in the results, and make every other story a payments one
{ const _ss = stShot; stShot = function () { return Object.assign(_ss(), { pay: SIM.biz.pay }); };
  const _sc = stChips; stChips = function (a, b) { const h = _sc(a, b), d = Math.round((b.pay - a.pay) * 1000) / 10; if (!d) return h; const chip = `<span class="st-chip ${d > 0 ? 'up' : 'dn'}">Payments attach ${d > 0 ? '+' : ''}${d} pts</span>`; return h ? h.replace('<div class="st-chips">', '<div class="st-chips">' + chip) : `<div class="st-chips">${chip}</div>`; }; }
function stDraw(S) {
  const payTurn = S.count % 2 === 0, key = payTurn ? 'pdeck' : 'deck';
  if (!S[key] || !S[key].length) S[key] = stShuffle(ST_DECK.filter(c => !!c.pay === payTurn).map(c => c.id));
  const id = S[key].pop(); return ST_DECK.find(c => c.id === id);
}

{ const _dt = debtTick; debtTick = function () { const d = JNY().debt; if (d && !d.long && d.per > 0 && d.left > 800) { d.long = 1; d.per = Math.round(d.left / 120 * 10) / 10; } return _dt.apply(this, arguments); }; }
{ const _sc = storyCard; storyCard = function (o) { if (o.opts) o = Object.assign({}, o, { opts: o.opts.map(x => /^Venture debt/.test(x.l) ? Object.assign({}, x, { h: 'No dilution, but you repay 115% (over 30 days, or 120 for a large loan)' }) : x) }); return _sc(o); }; }

// ---------- a product that stops shipping starts to age ----------
function ageDaily() {
  const b = SIM.biz; if (!b || !b.build || !b.teamDone || SIM.over) return; const d = SIM.day(), n = builtN();
  if (n !== b.relN || b.relDay === undefined) { b.relN = n; b.relDay = d; }
  if (d <= 45 || d - b.relDay <= 20) return;
  if ((SIM.kpi.product ?? 60) > 45) kpiAdd('product', -.6); if ((SIM.kpi.platform ?? 60) > 45) kpiAdd('platform', -.5);
  addMod('churn', .6, 1.5, '🕸️', 'Product is ageing', 'bad');
  if (!window.QA && (d - (b.ageWarn || 0)) >= 12) { b.ageWarn = d; toast('🕸️', 'Your product is ageing', 'Nothing has shipped for weeks. Churn is up: build something in the R&D Lab.', 'bad'); }
}
{ const _od = orgDaily; orgDaily = function () { _od(); try { ageDaily(); } catch (e) { console.warn('ageing', e); } }; }
