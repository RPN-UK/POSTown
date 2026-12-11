// ===== POS pricing: the CMO (or you) sets the price; high = fewer leads, low = more leads but more fraud =====
const PRICE_BASE = 39;   // £ per month for a starter POS plan at index 1.0 (illustrative)
SIM.price = 1; SIM.pr = { fraudMTD: 0, fraudTot: 0, vetUntil: 0, changes: 0, last: 0, nextProp: 0, fraudAcc: 0 };
const _is8 = initSim; initSim = function () { _is8(); SIM.price = 1; SIM.pr = { fraudMTD: 0, fraudTot: 0, vetUntil: 0, changes: 0, last: 0, nextProp: SIM.min + 1440 * 4, fraudAcc: 0 }; };
const priceP = () => SIM.price || 1;
const leadMult = p => Math.pow(p || 1, -1.3);
const revMult = p => Math.pow(p || 1, .9);
const fraudDay = p => { const pl = (SIM.kpi && SIM.kpi.platform) || 70, ctl = clamp(1.7 - pl / 55, .5, 1.5), vet = SIM.pr && SIM.min < SIM.pr.vetUntil ? .45 : 1; return p < 1 ? Math.pow(1 - p, 1.4) * 150 * ctl * vet : 0; };   // £k/day
const priceLbl = p => '£' + (PRICE_BASE * p).toFixed(0) + '/mo';
{ const _fr = finRates; finRates = function () { const o = _fr(), m = revMult(priceP()); if (o.hw) o.hw.rev *= m; if (o.rec) o.rec.rev *= m; const pm = Math.pow(priceP(), .4); if (o.pay) o.pay.rev *= pm; if (o.ef) o.ef.rev *= pm; return o; }; }
{ const _om = orgMinute; orgMinute = function () { _om(); if (SIM.over || !SIM.pr || !SIM.fin) return; const p = priceP(), L = leadMult(p);
    SIM.share += (L - 1) * .00007; kpiAdd('pipeline', (L - 1) * .0006);
    if (p > 1.15) kpiAdd('nps', -(p - 1.15) * .0007);
    if (p < .9) { kpiAdd("brand", -(.9 - p) * .0004); kpiAdd("nps", -(.9 - p) * .0012); }
    SIM.pr.fraudAcc += fraudDay(p) / 1440;
    if (Math.floor(SIM.min / 10080) !== SIM.pr.wk) { SIM.pr.wk = Math.floor(SIM.min / 10080); const x = Math.round(SIM.pr.fraudAcc); SIM.pr.fraudAcc = 0; if (x >= 3) { finOneOff('Fraud and chargeback losses', x); SIM.pr.fraudTot += x; SIM.pr.fraudMTD += x; if (x >= 25) emit('conflict', '🕵️', `Fraud and chargebacks cost ${fmtK(x)} this week. Cheap pricing is attracting risky merchants`, [], null); } }
    if (Math.floor(SIM.min / 43200) !== SIM.pr.mo) { SIM.pr.mo = Math.floor(SIM.min / 43200); SIM.pr.fraudMTD = 0; }
    if (SIM.min >= SIM.pr.nextProp) { SIM.pr.nextProp = SIM.min + 1440 * (5 + Math.random() * 4); try { proposePrice(); } catch (e) { console.warn(e); } } }; }
// ---- applying a price change
function setPrice(np, who, quiet) {
  np = clamp(+np.toFixed(2), .6, 1.6); const old = priceP(); if (Math.abs(np - old) < .001) return; SIM.price = np; SIM.pr.changes++; SIM.pr.last = SIM.min; gm().stats.price = (gm().stats.price || 0) + 1;
  const cmo = leadBy('brand'); if (!quiet) emit('god', '🏷️', `${who || 'The CEO'} set the starter plan to ${priceLbl(np)} (was ${priceLbl(old)})`, cmo ? [cmo.id] : [], null, { big: true });
  if (cmo && live(cmo)) { say(cmo, np > old ? 'Higher price: the leads will thin out. Let’s lean on value.' : 'Lower price: expect more leads, and keep an eye on fraud.', 10); if (who === 'CEO' || !who) eng(cmo, -1); }
  // market reaction: a little randomness
  if (np > old && roll(.25)) { kpiAdd('nps', -3); kpiAdd('brand', -1); if (!quiet) emit('conflict', '😬', 'Some merchants pushed back on the price rise', [], null); }
  if (np < old && roll(.25)) { SIM.share += .05; kpiAdd('pipeline', 3); if (!quiet) emit('work', '🎉', 'The price cut drew a surge of enquiries', [], null); }
}
// ---- CMO proposals
const priceAdvice = () => { const s = SIM.share, c = SIM.fin ? SIM.fin.cash : 2000, p = priceP(); const top = Math.max(...SIM.comps.map(x => x.share)); if (c < 700 && p < 1.3) return { d: .1, why: 'cash is tight and we need margin' }; if (s < top - 1 && p > .8 && !(SIM.pr.fraudMTD > 150)) return { d: -.1, why: 'we are behind the leader and need more leads' }; if (SIM.pr.fraudMTD > 150 && p < 1) return { d: .1, why: 'fraud losses are high at this price' }; if (p > 1.2) return { d: -.1, why: 'leads are thin at this price' }; return { d: roll(.5) ? .1 : -.1, why: 'testing the market' }; };
function proposePrice() { const a = leadBy('brand'); if (!a || !live(a) || openDecisions().some(d => d.kind === 'pricing')) return; const adv = priceAdvice(); addDecision('pricing', { a: a.id, d: adv.d, why: adv.why }); }
const pp = d => clamp(priceP() + d, .6, 1.6);
DK.pricing = { icon: '🏷️', from: d => d.a, title: d => `${nm(d.a)} proposes a ${d.d > 0 ? 'price rise' : 'price cut'}`,
  body: d => `Starter plan is ${priceLbl(priceP())}. ${nm(d.a)} wants ${priceLbl(pp(d.d))} because ${d.why}. Higher prices mean more revenue per merchant but fewer leads; lower prices mean more leads but more fraud and thinner margin. If you don’t decide, ${nm(d.a)} will use their own judgement.`,
  opts: d => { const np = pp(d.d), o = priceP(), lm = Math.round((leadMult(np) / leadMult(o) - 1) * 100), rm = Math.round((revMult(np) / revMult(o) - 1) * 100), fr = fraudDay(np) - fraudDay(o);
    return [{ label: `Go to ${priceLbl(np)}`, hint: `leads ${lm > 0 ? '+' : ''}${lm}% · software revenue ${rm > 0 ? '+' : ''}${rm}%${fr > .3 ? ` · fraud +${fmtK(Math.round(fr * 30))}/mo` : ''}`, run: () => { setPrice(np, 'CEO (approved CMO)', true); return `Price now ${priceLbl(np)}.`; } },
      { label: `Go the other way (${priceLbl(pp(-d.d))})`, hint: 'overrule the CMO', run: () => { setPrice(pp(-d.d), 'CEO', true); const a = SIM.byId[d.a]; if (live(a)) eng(a, -2); return `Price now ${priceLbl(priceP())}.`; } },
      { label: 'Hold the price', hint: 'no change', run: () => 'Held.' }]; },
  expire: d => { const a = SIM.byId[d.a]; if (!live(a)) return; const good = roll(.45 + (skillOf(a) - 1) * .5); const dir = good ? d.d : -d.d; setPrice(clamp(pp(dir), .8, 1.25), a.name + " (CMO)"); remember(a, `I changed the price on my own call.`, 3, 0); } };
// ---- fraud and undercut events (more likely at the extremes)
EVENTS.push(
  { id: 'fraudring', ic: '🕵️', who: ['platform', 'cash'], t: 'A fraud ring is exploiting the cheap price', txt: 'Fake merchants signed up on the low-cost plan and are running stolen cards through the terminals.', get w() { return priceP() < .9 ? 1 + (.9 - priceP()) * 14 : 0; }, fx: () => { pay_(60, 'Fraud losses'); kpiAdd('nps', -2); },
    opts: [{ l: 'Tighten merchant vetting', h: '£40k · fraud halves for 3 weeks, fewer sign-ups', c: 40, r: () => { SIM.pr.vetUntil = SIM.min + 21 * 1440; SIM.share -= .04; return 'Vetting tightened.'; } }, { l: 'Raise the price floor', h: 'price +10%', r: () => { setPrice(priceP() + .1, 'CEO', true); return 'Price floor raised.'; } }, { l: 'Absorb it', h: '−£120k', c: 120, r: () => 'Losses absorbed.' }],
    win: () => { SIM.pr.vetUntil = SIM.min + 14 * 1440; }, lose: () => pay_(120, 'More fraud losses'), winT: 'Risk team shut the ring down.', loseT: 'The ring kept going for weeks.' },
  { id: 'undercut', ic: '🪓', who: ['brand', 'pipeline'], t: 'A rival undercuts your price in the market', txt: 'Merchants are quoting a competitor’s cheaper plan back at your reps.', get w() { return priceP() > 1.1 ? 1 + (priceP() - 1.1) * 8 : 0; }, fx: () => kpiAdd('pipeline', -3),
    opts: [{ l: 'Match them', h: 'price −10%', r: () => { setPrice(priceP() - .1, 'CEO', true); return 'You matched the price.'; } }, { l: 'Sell on value instead', h: '£30k · brand +4', c: 30, r: () => { kpiAdd('brand', 4); return 'The value story held.'; } }, { l: 'Ignore it', h: 'free, pipeline suffers', r: () => { kpiAdd('pipeline', -3); return 'Leads dipped.'; } }],
    win: () => kpiAdd('brand', 3), lose: () => kpiAdd('pipeline', -4), winT: 'Sales held the line on value.', loseT: 'Deals were lost on price.' }
);
// ---- UI: pricing panel in P&L
function pricingHTML() {
  const p = priceP(), L = Math.round((leadMult(p) - 1) * 100), R = Math.round((revMult(p) - 1) * 100), fr = fraudDay(p), cmo = leadBy('brand'), vet = SIM.min < SIM.pr.vetUntil;
  const risk = fr > 12 ? 'High' : fr > 4 ? 'Elevated' : fr > .5 ? 'Low' : 'Minimal';
  return `<h3>🏷️ POS pricing</h3><div class="card"><div class="kbar"><span style="width:92px">Starter plan</span><input type="range" min="60" max="160" step="5" value="${Math.round(p * 100)}" data-price="1" style="flex:1;accent-color:var(--ac)"><span style="width:90px;text-align:right" id="prl">${priceLbl(p)}</span></div>
    <div class="tiles" style="margin-top:6px"><div class="tile"><small>Leads</small><b id="prL">${L > 0 ? '+' : ''}${L}%</b></div><div class="tile"><small>Software revenue</small><b id="prR">${R > 0 ? '+' : ''}${R}%</b></div><div class="tile"><small>Fraud risk</small><b id="prF">${risk}</b></div><div class="tile"><small>Fraud losses MTD</small><b>${fmtK(SIM.pr.fraudMTD)}</b></div></div>
    <div class="sm mut" style="margin-top:6px">${cmo ? `${cmo.name} (CMO) proposes price moves in your 📥 Inbox, and will act on their own if you don’t answer. You can also set it here.` : ''} Higher price: more revenue per merchant, fewer leads, NPS pressure above £${(PRICE_BASE * 1.15).toFixed(0)}. Lower price: more leads, but fraud and chargebacks rise below £${(PRICE_BASE * .9).toFixed(0)}, and brand suffers.${vet ? ' <b>Tighter vetting is active.</b>' : ''}</div></div>`;
}
{ const _sh = spendHTML; spendHTML = function () { return pricingHTML() + _sh(); }; }
{ const _bi = UI.bodyInput; UI.bodyInput = function (e) { const t = e.target; if (t.dataset.price) { const np = +t.value / 100; this.finLock = performance.now(); const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; }; set('prl', priceLbl(np)); const L = Math.round((leadMult(np) - 1) * 100), R = Math.round((revMult(np) - 1) * 100), fr = fraudDay(np); set('prL', (L > 0 ? '+' : '') + L + '%'); set('prR', (R > 0 ? '+' : '') + R + '%'); set('prF', fr > 12 ? 'High' : fr > 4 ? 'Elevated' : fr > .5 ? 'Low' : 'Minimal'); return; } return _bi.call(this, e); };
  const _bch = UI.bodyChange; UI.bodyChange = function (e) { if (e.target.dataset.price) { setPrice(+e.target.value / 100, 'CEO'); this.finLock = 0; this.renderTab(true); return; } return _bch.call(this, e); }; }
ACH.push(['price3', '🏷️', 'Price Setter', 'Change the POS price 3 times', g => (g.stats.price || 0) >= 3, 80], ['price8', '📊', 'Pricing Strategist', 'Change the POS price 8 times', g => (g.stats.price || 0) >= 8, 160]);
QPOOL.push({ id: 'priceq', t: 'Review POS pricing (💰 P&L)', key: 'price', goal: 1, xp: 35 });
{ const _ad = advice; advice = function () { const out = _ad(), p = priceP(); if (p < .8 && SIM.pr.fraudMTD > 100) out.unshift({ i: '🕵️', t: 'Fraud is eating margin at this low price. Raise it or tighten vetting', tab: 'fin' }); else if (p > 1.3) out.unshift({ i: '🏷️', t: 'The price is high: leads will be thin. Check the pipeline', tab: 'fin' }); return out.slice(0, 5); }; }
{ const _as = autosave; autosave = function () { const ok = _as(); if (ok) try { const S = JSON.parse(localStorage.getItem(SAVE_KEY)); S.price = SIM.price; S.pr = SIM.pr; localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { } return ok; };
  const _ap = applySave; applySave = function (S) { _ap(S); SIM.price = S.price || 1; SIM.pr = Object.assign({ fraudMTD: 0, fraudTot: 0, vetUntil: 0, changes: 0, last: 0, nextProp: SIM.min + 1440 * 4, fraudAcc: 0 }, S.pr || {}); }; }
