// ===== Clarity layer: every action and metric tied back to customers, ARPU, income and cash =====
// Core numbers: customers in, cash in the bank, income per month, ARPU. Everything else is explained through them.
const KN = { brand: 'Brand', pipeline: 'Pipeline', product: 'Product', platform: 'Platform', nps: 'NPS', culture: 'Culture', strategy: 'Strategy', cash: 'Cash KPI' };
const KWHY = {
  brand: ['Brand', 'More people hear about you, so more new customers arrive each day.'],
  pipeline: ['Pipeline', 'How many leads turn into customers. Also lifts hardware sales.'],
  product: ['Product', 'Makes customers choose you, and lifts software and finance income per customer.'],
  platform: ['Platform', 'Payments reliability: more payments income per customer and fewer outages.'],
  nps: ['NPS (happiness)', 'Happy customers stay (less churn) and recommend you (free new customers).'],
  culture: ['Culture', 'Happier staff. Staff output is multiplied by how engaged they are.'],
  strategy: ['Strategy', 'A scorecard measure only. It does not change customers or income directly.'],
  cash: ['Cash KPI', 'A scorecard measure only. Your real cash is the number in the bank.']
};
const f1 = v => { const a = Math.abs(v), s = v < 0 ? '−' : ''; return a >= 1000 ? s + '£' + (a / 1000).toFixed(2) + 'm' : a >= 10 ? s + '£' + Math.round(a) + 'k' : s + '£' + a.toFixed(1) + 'k'; };
const f1s = v => (v > 0 ? '+' : '') + f1(v);

// ---- the engine in one place (same formulas the game runs each minute)
function engAdds() { const b = SIM.biz, F = SIM.fin, K = SIM.kpi, m = merchants(), sat = Math.max(.3, 1 - SIM.share / CORE.SAT);
  const push = CORE.PUSH * clamp((K.brand ?? 60) / 70, .4, 1.6) * clamp((K.pipeline ?? 60) / 70, .4, 1.6) * mktEff(F.mkt || 1) * leadMult(priceP()) * readiness() * sat * modF('push') * (b.luck || 1);
  const ref = m * CORE.REF * clamp(((K.nps ?? 60) - 35) / 45, 0, 1.5) * sat; return { m, push, ref, add: push + ref }; }
function engCalc() { const A0 = engAdds(), m = A0.m, push = A0.push, ref = A0.ref, lost = m * churnM() / 100 / 30, R = finRates(), rev = Object.values(R).reduce((s, x) => s + x.rev, 0);
  return { m, push, ref, add: push + ref, lost, net: push + ref - lost, rev, hw: R.hw ? R.hw.rev : 0, arpu: arpuNow().tot, arpuAll: m ? (rev - (R.hw ? R.hw.rev : 0)) * 1000 / m : 0, R }; }
function kpiImpact(k, d) { const K = SIM.kpi, v0 = K[k] ?? 60, A = engCalc(); K[k] = clamp(v0 + d, 5, 100); const B = engCalc(); K[k] = v0; const cust = (B.net - A.net) * 30; return { cust, rev: B.rev - A.rev, inc: (B.rev - A.rev) + cust * A.arpu / 1000 }; }
function parseValue(t, cost) { if (!t) return null; let cust = 0, inc = 0, hit = false, m, A = null; const E = () => A || (A = engCalc());
  const kre = /(Brand|Pipeline|Product|Platform|NPS|Culture|Strategy)\s*([+−\-]\s?\d+(?:\.\d+)?)/gi;
  while ((m = kre.exec(t))) { const d = parseFloat(m[2].replace('−', '-').replace(/\s/g, '')); if (!isFinite(d)) continue; const I = kpiImpact(m[1].toLowerCase(), d); cust += I.cust; inc += I.inc; hit = true; }
  if ((m = /sales\s*[×x]\s?(\d+(?:\.\d+)?)\s*for\s*(\d+)\s*days?/i.exec(t))) { const c = E().push * (+m[1] - 1) * +m[2]; cust += c; inc += c * E().arpu / 1000; hit = true; }
  if ((m = /sales\s*([+−\-]\d+)%\s*for\s*(\d+)\s*days?/i.exec(t))) { const p = parseFloat(m[1].replace('−', '-')) / 100, c = E().push * p * +m[2]; cust += c; inc += c * E().arpu / 1000; hit = true; }
  if ((m = /churn\s*[−\-]\s?(\d+(?:\.\d+)?)\s*pts?\s*for\s*(\d+)\s*days?/i.exec(t))) { const c = E().m * +m[1] / 100 / 30 * +m[2]; cust += c; inc += c * E().arpu / 1000; hit = true; }
  if ((m = /up to (\d+) new customers/i.exec(t))) { const c = +m[1] * .6; cust += c; inc += c * E().arpu / 1000; hit = true; }
  if ((m = /ARPU\s*([+−\-]\d+(?:\.\d+)?)%/i.exec(t))) { inc += E().rev * parseFloat(m[1].replace('−', '-')) / 100; hit = true; }
  if (!hit) return null; return { cust, inc, cost, text: valText(cust, inc, cost) }; }
function valText(cust, inc, cost) { if (Math.abs(cust) < .6 && Math.abs(inc) < .4) return 'little direct effect on customers or income (it is a scorecard or morale measure)';
  const bits = []; if (Math.abs(cust) >= .6) bits.push(`${cust > 0 ? '+' : '−'}${Math.round(Math.abs(cust)).toLocaleString('en-GB')} customers`); bits.push(`${f1s(Math.round(inc * 10) / 10)}/mo income`);
  if (cost > 0 && inc > .3) bits.push(`pays back in about ${Math.max(1, Math.round(cost / (inc / 30)))} days`); return bits.join(' · '); }
const costIn = s => { const m = /£(\d+(?:\.\d+)?)k/.exec(s || ''); return m ? +m[1] : 0; };
function annot(h, label) { try { const t = (h || '') + ' ' + (label || ''), v = parseValue(t, costIn(label) || costIn(h)); return v ? (h ? h + ' → ' : '') + '≈ ' + v.text : h; } catch (e) { return h; } }
// decisions: every option shows what it is worth
setTimeout(() => { try { Object.keys(DK).forEach(k => { const o0 = DK[k].opts; if (!o0 || o0.__v) return; DK[k].opts = function (d) { return o0.call(this, d).map(o => Object.assign({}, o, { hint: annot(o.hint, o.label) })); }; DK[k].opts.__v = 1; }); } catch (e) { console.warn('clarity opts', e); } }, 0);

// ---- quick plays: always show what you get, in customers and income
const PLAYVAL = { lead: { cust: 200, note: 'about 200 new customers today' } };
function playsText(P) { let h = P.h || ''; if (P.id === 'lead') h = 'About 80–180 new customers today'; if (P.id === 'sig_jack') h = 'Pipeline +5 and about 80 instant customers'; if (P.id === 'sig_zoe') h = 'Brand +5 and about 120 instant sign-ups';
  let cust = 0, inc = 0, tx = '';
  if (P.id === 'lead' || P.id === 'sig_jack' || P.id === 'sig_zoe') { const A = engCalc(); cust = P.id === 'lead' ? 130 : P.id === 'sig_zoe' ? 120 : 80; inc = cust * A.arpu / 1000; if (P.id !== 'lead') { const I = kpiImpact(P.id === 'sig_zoe' ? 'brand' : 'pipeline', 5); cust += I.cust; inc += I.inc; } tx = valText(cust, inc, P.c); }
  else { const v = parseValue(h, P.c); tx = v ? v.text : 'little direct effect on customers or income'; }
  return { h, tx }; }
function playsHTML() { const b = SIM.biz; b.playCd = b.playCd || {};
  return `<div class="sm" style="margin:8px 0 4px"><b>⚡ Quick plays</b> <span class="mut">cheap, instant. Each line shows what it is worth in customers and income</span></div><div class="plays">${PLAYS.map(P => { const l = (b.playCd[P.id] || 0) - SIM.min, a = P.ex ? SIM.byId[P.ex] : null, empty = P.ex && !(a && live(a)), nmx = a ? P.n.replace(/^[^:]+:/, a.name + ':') : P.n, dis = l > 0 || SIM.fin.cash < P.c + 200 || empty, T = playsText(P);
    return `<button class="btn sm ${dis ? 'is-dis' : ''}" data-qplay="${P.id}" ${dis ? 'aria-disabled="true"' : ''} title="${esc(T.h)}">${P.ic} ${esc(nmx)}<small>${fmtK(P.c)} · ${esc(T.h)}<br><b style="color:#7be07a">≈ ${esc(T.tx)}</b>${l > 0 ? `<br><span style="opacity:.8">⏳ ready in ${Math.ceil(l / 1440)}d</span>` : empty ? '<br>🪑 seat is empty' : ''}</small></button>`; }).join('')}</div>`; }

// ---- why a button does nothing
function whyDisabled(b) { const t = (b.textContent || '').replace(/\s+/g, ' ').trim(), cash = SIM.fin ? SIM.fin.cash : 0;
  const cd = /(\d+)d cooldown|back in (\d+)d|again in (\d+)d|cooling down (\d+)d|ready in (\d+)d|resting (\d+)/i.exec(t); if (cd) return `Still cooling down: ready in ${cd[1] || cd[2] || cd[3] || cd[4] || cd[5] || cd[6]} day(s).`;
  if (/seat is empty|vacant/i.test(t)) return 'That seat is empty. Hire someone for it first.';
  const c = costIn(t); if (c && cash < c + 200) return `Not enough cash: it costs ${f1(c)} and the game keeps a £200k safety buffer. You have ${fmtK(Math.round(cash))}.`;
  if (/focus/i.test(t) && typeof FOC === 'function' && FOC().avail < 1) return 'You are out of Focus today. It refills tomorrow.';
  if (/\b(live|focused|already|done|launched|clear)\b/i.test(t)) return 'That is already active.';
  if (/fill all eight/i.test(t)) return 'Fill all eight executive seats before you start.';
  if (/needs|locked|🔒/i.test(t)) return 'A prerequisite is missing: look for the "Needs …" line on the card.';
  return b.title && !/^Not available/.test(b.title) ? b.title : (c ? 'Not available right now.' : 'Not available right now: a requirement is missing or it is on cooldown.'); }
setInterval(() => { try { document.querySelectorAll('#pop button[disabled],#right button[disabled],#left button[disabled]').forEach(b => { b.setAttribute('aria-disabled', 'true'); b.removeAttribute('disabled'); b.classList.add('is-dis'); }); } catch (e) { } }, 350);
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('button.is-dis,button[aria-disabled="true"]'); if (!b) return; e.stopPropagation(); e.preventDefault(); toast('🚫', 'Cannot do that yet', whyDisabled(b), 'bad'); }, true);
{ const st = document.createElement('style'); st.textContent = '.is-dis,button[aria-disabled="true"]{opacity:.5;cursor:not-allowed}.plays small{white-space:normal}'; document.head.appendChild(st); }

// ---- customer service coverage: no support staff means more cancellations
function svcCover() { const t = SIM.min | 0; if (svcCover.c && svcCover.t === t >> 5) return svcCover.c; const by = staffFx().by, units = (by.support || 0) + (by.retention || 0) * 1.2 + (by.onboard || 0) * .8, need = Math.max(1, merchants() / 4000); svcCover.t = t >> 5; return svcCover.c = { units, need, cover: units / need }; }
{ const _c = churnM; churnM = function () { const c = svcCover(); return _c() + Math.max(0, 1 - c.cover) * .5 - Math.min(.1, Math.max(0, c.cover - 1) * .1); }; }

// ---- cost levers: renegotiation of fixed overheads
['wider', 'ga', 'oth'].forEach(k => { const d0 = Object.getOwnPropertyDescriptor(FIN, k), base = d0 && d0.get ? d0.get : (() => d0.value), setv = d0 && d0.get ? null : null; Object.defineProperty(FIN, k, { configurable: true, enumerable: true, get() { const c = SIM.biz && SIM.biz.cuts && SIM.biz.cuts[k]; return base() * (c && SIM.min < c.until ? .88 : 1) + (k === 'oth' && typeof merchants === 'function' && SIM.biz ? Math.max(0, merchants() - 12000) * .004 : 0); }, set(x) { } }); });
const CUTN = { wider: 'Wider business (premises, outsourced services, insurance)', ga: 'General and admin (finance, legal, software)', oth: 'Other running costs' };
let cxArm = null;
function cxAct(a) { const [k, x, y] = a.split(':'), F = SIM.fin, b = SIM.biz;
  if (k === 'mkt') { F.mkt = +x; toast('📣', 'Marketing set', `×${x}: ${f1(FIN.mkt * F.mkt)} a month. ${+x < 1 ? 'Fewer leads, so fewer new customers.' : 'More leads, so more new customers.'}`); }
  if (k === 'rd') { F.rd = +x; toast('🖥', 'Tech and R&D set', `×${x}: ${f1(FIN.tech * F.rd)} a month. ${+x < 1 ? 'Platform reliability slowly erodes.' : 'Platform reliability improves.'}`); }
  if (k === 'tool') { const ag = SIM.byId[x]; if (ag && ag.tools) { delete ag.tools[y]; toast('🧰', 'Subscription cancelled', 'Saves its monthly cost; that person loses the productivity boost.'); } }
  if (k === 'camp') { const C = CAMP(), lv = campLv(x); if (lv <= 1 || C.bld[x]) return; if (cxArm !== a) { cxArm = a; setTimeout(() => { if (cxArm === a) { cxArm = null; popRefresh && popRefresh(true); } }, 4000); return popRefresh && popRefresh(true); } cxArm = null; const refund = Math.round(CAMP_COST[lv - 1] * .4); C[x] = lv - 1; F.cash += refund; F.ledger.unshift({ min: SIM.min, label: 'Sold office upgrade', amt: -refund }); sfx('coin'); toast('🏢', 'Downsized', `Sold for ${f1(refund)}. Running cost and the output boost both fall.`); }
  if (k === 'neg') { const c = b.cuts = b.cuts || {}, cd = b.cutCd = b.cutCd || {}; if ((cd[x] || 0) > SIM.min) return toast('⏳', 'Too soon', 'Suppliers need a rest before you squeeze them again', 'bad'); if (!spendFocus(1)) return toast('🎯', 'Needs 1 Focus', 'Focus refills tomorrow', 'bad'); c[x] = { until: SIM.min + 45 * 1440 }; cd[x] = SIM.min + 20 * 1440; toast('🤝', 'Renegotiated', `${CUTN[x].split(' (')[0]} is 12% cheaper for 45 days`); }
  popRefresh && popRefresh(true); }
{ const _bc = UI.bodyClick; UI.bodyClick = function (e) { const t = e.target.closest('[data-cx]'); if (t) { cxAct(t.dataset.cx); return; } return _bc.call(this, e); }; }

function moneyHTML() { const F = SIM.fin, b = SIM.biz, A = engCalc(), R = A.R, rate = F.rate, ox = FIN.oncost;
  const staff = SIM.agents.filter(a => live(a)).map(a => ({ a, c: salaryOf(a) / 12 * ox })).sort((x, y) => y.c - x.c), pay = staff.reduce((s, x) => s + x.c, 0);
  let cogs = 0; Object.keys(R).forEach(k => { cogs += R[k].rev * ((FIN.lines[k] || {}).cogs || 0); });
  const tools = []; SIM.agents.forEach(a => { if (!live(a) || typeof enabOf !== 'function') return; enabOf(a).forEach(x => { if (x.k === 'tool' && a.tools && a.tools[x.id]) tools.push({ a, x }); }); });
  const toolSum = tools.reduce((s, t) => s + t.x.run, 0), camp = typeof campRun === 'function' ? campRun() : 0, techBase = Math.max(0, techCost() - toolSum - camp - devTeamRun()), mk = FIN.mkt * F.mkt;
  const total = cogs + pay + mk + techBase + toolSum + camp + devTeamRun() + FIN.wider + FIN.ga + FIN.oth, ebitda = A.rev - total, pct = v => A.rev ? Math.round(v / A.rev * 100) + '%' : '–';
  const row = (ic, n, v, note, act) => `<div class="sm" style="display:flex;gap:8px;align-items:center;margin:4px 0;flex-wrap:wrap"><span style="flex:1;min-width:150px">${ic} <b>${n}</b>${note ? `<br><span class="mut">${note}</span>` : ''}</span><b style="font-variant-numeric:tabular-nums">${f1(v)}</b><span class="mut" style="width:34px;text-align:right">${pct(v)}</span>${act ? `<span style="display:flex;gap:4px;flex-wrap:wrap">${act}</span>` : ''}</div>`;
  const bt = (cx, label) => `<button class="btn sm" data-cx="${cx}">${label}</button>`;
  const cut = k => { const c = b.cuts && b.cuts[k], cd = b.cutCd && b.cutCd[k]; return c && SIM.min < c.until ? '<span class="mut">renegotiated: −12% for ' + Math.ceil((c.until - SIM.min) / 1440) + 'd</span>' : bt('neg:' + k, cd && cd > SIM.min ? `🤝 Renegotiate (ready in ${Math.ceil((cd - SIM.min) / 1440)}d)` : '🤝 Renegotiate −12% · 1 Focus'); };
  const mkA = [.7, .85, 1, 1.2].map(v => bt('mkt:' + v, (Math.abs(F.mkt - v) < .01 ? '● ' : '') + '×' + v)).join(''), rdA = [.7, .85, 1].map(v => bt('rd:' + v, (Math.abs((F.rd || 1) - v) < .01 ? '● ' : '') + '×' + v)).join('');
  const campRows = typeof CAMP_B === 'object' ? Object.keys(CAMP_B).map(id => { const lv = campLv(id); if (!CAMP_RUN[lv - 1]) return ''; const refund = Math.round(CAMP_COST[lv - 1] * .4), armed = cxArm === 'camp:' + id; return row(CAMP_B[id][0], CAMP_B[id][1] + ' (' + CAMP_N[lv - 1] + ')', CAMP_RUN[lv - 1], 'running cost. Gives your team +' + Math.round(CAMP_OUT[lv - 1] * 100) + '% output', bt('camp:' + id, armed ? `Confirm: sell for ${f1(refund)}` : `Downsize: get ${f1(refund)} back`)); }).join('') : '';
  const toolRows = tools.map(t => row('🧰', t.x.n, t.x.run, `${t.a.name}: +${Math.round(t.x.b * 100)}% output`, bt(`tool:${t.a.id}:${t.x.id}`, 'Cancel'))).join('');
  const staffRows = staff.slice(0, 12).map(s => `<span class="mut" style="margin-right:8px">${esc(s.a.name)} ${f1(s.c)}</span>`).join('') + (staff.length > 12 ? `<span class="mut">+${staff.length - 12} more</span>` : '');
  // why cash moves
  const c0 = F.cfPrev || F.cfm, cin = c0.in || 0, out = (c0.cogs || 0) + (c0.payroll || 0) + (c0.opex || 0) + (c0.invest || 0), led = F.ledger.filter(l => l.min > SIM.min - 1440).slice(0, 6);
  const dly = F.daily; const prevCash = dly.length ? dly[dly.length - 1].cash : F.cash;
  return `<div class="sm mut" style="margin-bottom:6px">Everything you earn and spend, as a monthly run-rate at today's pace. Revenue is the money customers pay you before costs; EBITDA is what is left. Customers × ARPU = <b>${A.m.toLocaleString('en-GB')} × £${Math.round(A.arpu)} = ${f1(A.m * A.arpu / 1000)}</b> of the revenue (software, payments and banking), plus hardware and other income.</div>
  <div class="tiles4"><div class="ptl"><span>Revenue a month</span><b>${f1(A.rev)}</b></div><div class="ptl"><span>All costs a month</span><b style="color:#ff8a7a">${f1(total)}</b></div><div class="ptl"><span>EBITDA a month</span><b style="color:${ebitda >= 0 ? '#7be07a' : '#ff8a7a'}">${f1s(ebitda)}</b></div><div class="ptl"><span>Per day</span><b>${f1s(ebitda / 30)}</b></div></div>
  <div class="mk-h">🧾 Where the revenue goes <span class="sm mut">£ a month · % of revenue</span></div>
  ${row('📦', 'Cost of sales', cogs, 'hardware, payment processing and service delivery. It rises with revenue')}
  ${row('👥', 'Salaries', pay, staffRows, bt('open:team', '👥 Team: release or restructure'))}
  ${row('📣', 'Marketing', mk, 'buys leads, which become customers', mkA)}
  ${row('🖥', 'Tech and R&D', techBase, 'servers, tools and platform engineering', rdA)}
  ${devTeams() ? row("👩‍💻", "Extra dev teams (" + devTeams() + ")", devTeamRun(), "each lets R&D build one more project at a time", bt("open:rnd", "🔬 R&D Lab")) : ""}${toolRows}${campRows}
  ${row('🏬', 'Wider business', FIN.wider, 'premises, outsourced services and insurance', cut('wider'))}
  ${row('📑', 'General and admin', FIN.ga, 'finance, legal and software', cut('ga'))}
  ${row('🧩', 'Other running costs', FIN.oth, compCost() > 1 ? 'includes ' + f1(compCost()) + ' of compliance at your scale' : '', cut('oth'))}
  <div class="mk-h">💵 Why cash can fall while EBITDA is positive</div>
  <div class="sm">Yesterday your cash moved <b style="color:${cin - out >= 0 ? '#7be07a' : '#ff8a7a'}">${f1s(cin - out)}</b>: collected ${f1(cin)}, paid out ${f1(out)} (cost of sales ${f1(c0.cogs || 0)}, salaries ${f1(c0.payroll || 0)}, running costs ${f1(c0.opex || 0)}, one-offs and investments ${f1(c0.invest || 0)}).</div>
  <div class="sm mut" style="margin-top:4px">EBITDA only counts running income and costs. Cash also takes the one-offs (R&D builds, campaigns, fees, legal, rewards), loan repayments and the lag before customers pay you (about 4 days; ${f1(F.ar || 0)} is owed to you right now).</div>
  ${led.length ? `<div class="sm" style="margin-top:6px"><b>Biggest movements in the last day</b></div>${led.map(l => `<div class="sm" style="margin:2px 0">• ${esc(l.label)} <b class="${l.amt > 0 ? 'bad' : 'good'}">${l.amt > 0 ? '−' : '+'}${f1(Math.abs(l.amt))}</b></div>`).join('')}` : '<div class="sm mut" style="margin-top:6px">No one-off movements in the last day.</div>'}`; }

function engineHTML() { const A = engCalc(), F = SIM.fin, K = SIM.kpi, hard = (typeof hardness === 'function' ? hardness() : 1), slide = .0049 * hard * 1440;
  const core = `<div class="tiles4"><div class="ptl"><span>👥 Customers</span><b>${A.m.toLocaleString('en-GB')}</b><span class="sm mut">+${Math.round(A.add)} in, −${Math.round(A.lost)} lost a day (${A.net >= 0 ? '+' : ''}${Math.round(A.net)} net)</span></div><div class="ptl"><span>💳 ARPU</span><b>£${Math.round(A.arpu)}</b><span class="sm mut">per customer a month</span></div><div class="ptl"><span>📈 Revenue</span><b>${f1(A.rev)}</b><span class="sm mut">a month, before costs</span></div><div class="ptl"><span>🏦 Cash</span><b>${fmtK(Math.round(F.cash))}</b><span class="sm mut">EBITDA ${f1s(F.rate.ebitda)}/mo</span></div></div>
  <div class="sm mut" style="margin-top:6px">Customers in per day comes from <b>Brand × Pipeline × Product readiness × your marketing</b> (${Math.round(A.push)} a day) plus referrals from happy customers (${Math.round(A.ref)} a day). Customers lost per day comes from churn (NPS, price, service coverage). Income per customer comes from <b>Product</b> (software and finance) and <b>Platform</b> (payments).</div>`;
  const rows = Object.keys(KWHY).filter(k => k !== 'strategy' && k !== 'cash').map(k => { const v = K[k] ?? 60, up = kpiImpact(k, 5), dn = kpiImpact(k, -5), own = typeof owner === 'function' ? owner(k) : null, direct = Math.abs(up.cust) > .5 || Math.abs(up.rev) > .2;
    return `<div class="card" style="margin:4px 0"><div class="row" style="gap:6px"><b style="flex:1">${KWHY[k][0]} · ${Math.round(v)}</b><span class="sm mut">${own ? esc(own.name) + ' owns it' : '<span class="bad">⚠ nobody owns it</span>'}</span></div><div class="sm mut">${KWHY[k][1]}</div>
      <div class="sm" style="margin-top:3px">${direct ? `<b>+5 points</b> ≈ <span class="good">${valText(up.cust, up.inc, 0)}</span><br><b>−5 points</b> ≈ <span class="bad">${valText(dn.cust, dn.inc, 0)}</span>` : 'No direct effect on the four core numbers.'}</div></div>`; }).join('');
  const execs = SIM.agents.filter(a => live(a) && !a.def.hired);
  const people = execs.map(a => { const k = a.kpiKey, v = K[k] ?? 60, drop = Math.min(v - 5, 10), I = kpiImpact(k, -drop), mf = typeof moraleF === 'function' ? moraleF(a) : 1;
    return `<div class="sm" style="margin:6px 0"><b>${esc(a.name)}</b> <span class="mut">${esc(a.role)} · keeps ${KN[k] || k} at ${Math.round(v)}</span><br>Happiness ${Math.round(a.engage)}% → works at <b>${Math.round(mf * 100)}%</b> of a normal day. Nobody working on it, ${KN[k] || k} would fall about ${Math.round(slide)} points a day: the first 10 points alone ≈ <span class="bad">${valText(I.cust, I.inc, 0)}</span>. If their happiness dropped to 40% they would deliver about ${Math.round(.25 + 1.5 * Math.pow(.4, 1.3) > 0 ? (.25 + 1.5 * Math.pow(.4, 1.3)) * 100 : 0)}% of a normal day.</div>`; }).join('');
  const vacant = Object.keys(KWHY).filter(k => typeof owner === 'function' && !owner(k) && (KWHY[k][1].indexOf('scorecard') < 0)).map(k => { const I = kpiImpact(k, -Math.min((K[k] ?? 60) - 5, 10)); return `<div class="sm" style="margin:6px 0"><span class="bad">⚠ Nobody owns ${KN[k]}.</span> It falls about ${Math.round(slide)} points a day with nobody working on it: the first 10 points alone ≈ <span class="bad">${valText(I.cust, I.inc, 0)}</span>.</div>`; }).join('');
  const f = staffFx(), by = f.by, cov = svcCover(), kept = A.m * f.churn / 100;
  const spec = `<div class="sm">Specialists: ${Object.keys(by).length ? Object.keys(by).map(k => `${by[k]}× ${HIRE_ROLES[k].role}`).join(', ') : 'none hired'}.</div><div class="sm">🛟 Customer-service coverage: <b>${Math.round(Math.min(2, cov.cover) * 100)}%</b> (${cov.units.toFixed(1)} of about ${cov.need.toFixed(1)} support, retention and onboarding people needed for ${A.m.toLocaleString('en-GB')} customers). ${cov.cover < 1 ? `<span class="bad">The gap adds about ${(Math.max(0, 1 - cov.cover) * .5).toFixed(2)} points of churn a month: ≈ ${Math.round(A.m * Math.max(0, 1 - cov.cover) * .5 / 100)} customers lost a month, ≈ ${f1(A.m * Math.max(0, 1 - cov.cover) * .5 / 100 * A.arpu / 1000)}/mo.</span>` : '<span class="good">Fully covered.</span>'}</div><div class="sm">Your specialists remove ${f.churn.toFixed(2)} points of churn a month: ≈ ${Math.round(kept)} customers kept a month. Payments take-up +${(f.pay * 30 * 100).toFixed(1)} pts a month.</div>`;
  return `<div class="mk-h" style="border-top:0;margin-top:0">🎯 The four numbers that matter</div>${core}
  <div class="mk-h">📊 What each score really does <span class="sm mut">measured live on your business</span></div>${rows}
  <div class="mk-h">🧑‍💼 Your people <span class="sm mut">happiness changes how much they get done</span></div>${people || '<div class="sm mut">No executives yet.</div>'}${vacant}
  <div class="mk-h">🧑‍💻 Specialist staff and coverage</div>${spec}`; }

POPS.money = { t: '💵 Where the money goes', key: 'c', html: () => moneyHTML() };
POPS.engine = { t: '🧭 How your business works', key: 'h', html: () => engineHTML() };
{ const dk = document.getElementById('pdock'); if (dk) { if (!dk.querySelector('[data-pd=money]')) dk.insertAdjacentHTML('beforeend', '<button data-pd="money" title="Where the money goes (C)" aria-label="Where the money goes (C)">💵</button>'); if (!dk.querySelector('[data-pd=engine]')) dk.insertAdjacentHTML('beforeend', '<button data-pd="engine" title="How your business works (H)" aria-label="How your business works (H)">🧭</button>'); } }
{ const _bc = UI.bodyClick; UI.bodyClick = function (e) { const t = e.target.closest('[data-cx^="open:"]'); if (t) { openPop(t.dataset.cx.split(':')[1]); return; } return _bc.call(this, e); }; }

// ---- specialist hires: effects were far too small to ever pay for themselves, so scale them up and show the maths
Object.values(HIRE_ROLES).forEach(T => { const f = T.fx; if (!f || f.__s) return; f.__s = 1; Object.keys(f.kpi || {}).forEach(k => { f.kpi[k] *= 6; }); if (f.churn) f.churn *= 4; if (f.pay) f.pay *= 3; if (f.bank) f.bank *= 3; if (f.innov) f.innov *= 1.5; });
function hireValue(key) { const T = HIRE_ROLES[key], f = T.fx || {}, A = engCalc(), b = SIM.biz, K = SIM.kpi, bits = []; let inc = 0, cust = 0;
  if (f.churn) { const c = A.m * f.churn / 100; cust += c; inc += c * A.arpu / 1000; bits.push(`keeps ${Math.round(c)} customers a month`); }
  if (f.pay) { const p0 = b.pay; b.pay = Math.min(.95, b.pay + f.pay * 30); const B = engCalc(); b.pay = p0; inc += B.rev - A.rev; bits.push(`+${(f.pay * 30 * 100).toFixed(1)} pts of payments take-up a month`); }
  Object.entries(f.kpi || {}).forEach(([k, g]) => { const lift = Math.min(g * 3, 100 - (K[k] ?? 60)), I = kpiImpact(k, lift); cust += I.cust; inc += I.inc; bits.push(`+${g.toFixed(1)} ${KN[k] || k} a day`); });
  if (f.innov) bits.push(`${Math.round(f.innov * 100)}% faster builds`);
  const cost = (T.sal || 60) / 12 * FIN.oncost; return { cost, inc, cust, text: bits.join(', ') }; }
{ const _eh = engineHTML; engineHTML = function () { let h = _eh(); try { const rows = Object.keys(HIRE_ROLES).filter(k => HIRE_ROLES[k].fx).map(k => { const T = HIRE_ROLES[k], v = hireValue(k), net = v.inc - v.cost; return `<div class="sm" style="margin:5px 0;display:flex;gap:8px;flex-wrap:wrap"><span style="flex:1;min-width:150px"><b>${T.role}</b><br><span class="mut">${v.text || 'small effects'}</span></span><span>costs ${f1(v.cost)}/mo</span><span>earns ≈ ${f1(v.inc)}/mo</span><b class="${net >= 0 ? 'good' : 'bad'}">${f1s(net)}</b></div>`; }).join(''); h += `<div class="mk-h">💼 Is the next hire worth it? <span class="sm mut">salary against what they deliver, a month at a time</span></div>${rows}<div class="sm mut">Team tab (T) to hire. Effects grow over their first week and scale with skill and happiness.</div>`; } catch (e) { console.warn(e); } return h; }; POPS.engine.html = () => engineHTML(); }

// ---- make the headline numbers clickable: they open the explanation behind them
document.addEventListener('click', e => { const t = e.target; if (!t.closest) return; let id = null;
  const sp = t.closest('#mbar > span'); if (sp) { const x = sp.textContent; id = /💷/.test(x) ? 'money' : /👥|ARPU/.test(x) ? 'engine' : /Slump|Boom|market|📉|📈/i.test(x) ? 'market' : /⭐/.test(x) ? 'goals' : null; if (!id) return; }
  else if (t.closest('#clock')) id = 'money';
  else { const tl = t.closest('#tabbody .tiles3 .tile'); if (tl) { const x = tl.textContent; id = /Cash/.test(x) ? 'money' : /Customers|per customer|revenue/i.test(x) ? 'engine' : null; } }
  if (!id) return; e.stopPropagation(); e.preventDefault(); if (typeof pop !== 'undefined' && pop && pop.id === id && !popEl().hidden) closePop(); else openPop(id); }, true);
{ const st = document.createElement('style'); st.textContent = '#mbar>span,#clock,#tabbody .tiles3 .tile{cursor:pointer}#mbar>span:hover,#clock:hover{filter:brightness(1.25)}'; document.head.appendChild(st); const c = document.getElementById('clock'); if (c) c.title = 'Click: where the money goes today'; const m = document.getElementById('mbar'); if (m) m.title = 'Click a number to see what drives it'; }

// ---- headline strip: cash and revenue up front, large
{ const old = document.getElementById('mbar'); if (old) old.style.display = 'none';
  const k = document.createElement('div'); k.id = 'kbar'; document.body.appendChild(k);
  const st = document.createElement('style'); st.textContent = `#kbar{position:fixed;left:62%;transform:translateX(-50%);top:46px;z-index:9;display:flex;gap:6px;align-items:stretch;max-width:60vw;padding:5px;border-radius:10px;background:rgba(13,18,30,.9);border:1px solid var(--bd)}
#kbar .kt{display:flex;flex-direction:column;justify-content:center;min-width:92px;padding:3px 10px;border-radius:7px;background:rgba(255,255,255,.05);cursor:pointer;line-height:1.15}
#kbar .kt:hover{background:rgba(255,255,255,.12)}#kbar .kt.big{background:rgba(123,224,122,.1);min-width:118px}#kbar .kt.bad{background:rgba(255,122,122,.12)}
#kbar .kl{font:600 9px var(--px);color:var(--mut);text-transform:uppercase;letter-spacing:.04em}#kbar .kv{font:700 19px 'Poppins','Segoe UI',system-ui,sans-serif;color:#fff;font-variant-numeric:tabular-nums}
#kbar .kd{font:600 10px var(--px);color:var(--mut)}#kbar .up{color:#7be07a}#kbar .dn{color:#ff7a7a}#kbar{flex-wrap:wrap}#kbar .kn{flex-basis:100%;font:600 11px var(--px);color:#d7e3ff;padding:2px 6px 1px}
body.m #kbar{left:0;right:0;transform:none;top:68px;max-width:100vw;border-radius:0;overflow-x:auto;padding:3px 6px}body.m #kbar .kv{font-size:15px}body.m #kbar .kt{min-width:78px;padding:2px 7px}
@media(max-width:1200px){#kbar .kt{min-width:80px}#kbar .kv{font-size:16px}}@media(max-width:1100px){#kbar .ks{display:none}}`; document.head.appendChild(st);
  const cls = v => v >= 0 ? 'up' : 'dn', arr = v => v >= 0 ? '▲' : '▼';
  let nsC = { t: 0, h: '' };
  function nextStep(c) { const F = SIM.fin, b = SIM.biz; try {
    const vac = SIM.agents.filter(a => !a.def.hired && !live(a)); if (vac.length) return `👤 Fill your empty <b>${esc(vac[0].role)}</b> seat (Team tab): nobody is keeping ${KN[vac[0].kpiKey] || 'a score'} up`;
    if ((c.runway && c.runway < 3) || F.cash < 350) return '🚨 <b>Cash is the problem.</b> Open "Where the money goes" (C) to cut costs, or draw the credit facility in the P&amp;L tab';
    const RBx = RB(), free = slots() - RBx.proj.length; if (free > 0 && b.teamDone && SIM.day() > 3) return `🔬 <b>${free} dev team${free > 1 ? 's are' : ' is'} idle.</b> Start a build in the R&amp;D Lab (R): new products raise revenue per customer`;
    let best = null; Object.keys(HIRE_ROLES).filter(k => HIRE_ROLES[k].fx).forEach(k => { const v = hireValue(k), net = v.inc - v.cost; if (net > 4 && F.cash > 600 && !(SIM.agents.some(a => a.def && a.def.roleKey === k && live(a)))) { if (!best || net > best.net) best = { k, net, v }; } });
    const pl = PLAYS.filter(P => ((b.playCd || {})[P.id] || 0) <= SIM.min && F.cash > P.c + 200 && !(P.ex && !live(SIM.byId[P.ex]))).map(P => { const t = parseValue(P.h, P.c) || (P.id === 'lead' ? { inc: 130 * c.A.arpu / 1000, text: 'about 130 customers' } : null); return t ? { P, inc: t.inc, text: t.text } : null; }).filter(Boolean).sort((x, y) => (y.inc / y.P.c) - (x.inc / x.P.c))[0];
    if (pl && pl.inc / pl.P.c > .4) return `⚡ <b>${esc(pl.P.n.replace(/^[^:]+: /, ''))}</b> is ready: ${fmtK(pl.P.c)} → ${pl.text}`;
    if (best) return `🧑‍💻 Hire a <b>${HIRE_ROLES[best.k].role}</b> (Team tab): costs ${f1(best.v.cost)}/mo, earns about ${f1(best.v.inc)}/mo`;
    return '✅ Steady: keep your scores up and watch the rivals (V)'; } catch (e) { return ''; } }
  setInterval(() => { try { if (!SIM.biz || !SIM.fin || !SIM.fin.rate || !SIM.biz.build) return; const c = funnelCalc(), F = SIM.fin, A = c.A, eb = F.rate.ebitda, R = ROUNDS[SIM.biz.rounds || 0], tone = c.runway && c.runway < 3 ? 'bad' : '';
    if (SIM.min - nsC.t > 3000) { nsC = { t: SIM.min, h: nextStep(c) }; }
    const h = `<div class="kt big ${tone}" data-go="money" title="Cash in the bank. Click for where it goes"><span class="kl">💷 Cash in bank</span><span class="kv">${fmtK(Math.round(F.cash))}</span><span class="kd"><span class="${cls(c.cash30)}">${arr(c.cash30)} ${f1(Math.abs(c.cash30))} in ${c.days}d</span>${c.runway && c.runway < 99 ? ` · <span class="dn">${c.runway.toFixed(1)} mo left</span>` : ''}</span></div>
<div class="kt big" data-go="engine" title="Money coming in each month before costs. Click for the full funnel"><span class="kl">📈 Revenue / month</span><span class="kv">${f1(A.rev)}</span><span class="kd"><span class="${cls(eb)}">${f1s(Math.round(eb))}/mo profit</span></span></div>
<div class="kt" data-go="engine" title="Customers and net change a day. Click to see what drives it"><span class="kl">👥 Customers</span><span class="kv">${A.m.toLocaleString('en-GB')}</span><span class="kd"><span class="${cls(A.net)}">${arr(A.net)} ${Math.abs(Math.round(A.net))} a day</span></span></div>
<div class="kt" data-go="engine" title="Recurring revenue per customer a month (hardware is a one-off sale, shown separately)"><span class="kl">🏷 ARPU / month</span><span class="kv">£${Math.round(A.arpuAll)}</span><span class="kd">recurring per customer</span></div>
<div class="kn">${nsC.h}${R ? `<span class="mut"> · ⭐ ${R[2]} at ${(R[0] / 1000)}k customers</span>` : ''}</div>`;
    if (k._h !== h) { k.innerHTML = h; k._h = h; } } catch (e) { } }, 700);
  k.addEventListener('click', e => { const t = e.target.closest('.kt'); if (!t) return; const id = t.dataset.go; if (typeof pop !== 'undefined' && pop && pop.id === id && !popEl().hidden) closePop(); else openPop(id); }); }

// ---- simplify: the four core numbers live in ONE place (top strip); remove the copies
{ const st = document.createElement('style'); st.textContent = '#biz,#mbar,#tabbody>.tiles3,#kbar .ks,#pdock [data-pd=team],#pdock [data-pd=office],#pdock [data-pd=perf],#pdock [data-pd=rnd]{display:none!important}';
  document.head.appendChild(st);
  // the two big "open dashboard" buttons duplicate the dock and tabs
  setInterval(() => { document.querySelectorAll('#tabbody > button.btn.sm').forEach(b => { if (/Open Performance dashboard|Open the R&D Lab/.test(b.textContent)) b.style.display = 'none'; }); }, 800); }

// ---- tab tidy: remove sections that repeat something shown elsewhere, cap long lists
{ let open = false, busy = false; const b = document.getElementById('tabbody');
  const secOf = re => { const h = [...b.querySelectorAll(':scope > h3')].find(x => re.test(x.textContent)); if (!h) return null; const els = [h]; let n = h.nextElementSibling; while (n && n.tagName !== 'H3') { els.push(n); n = n.nextElementSibling; } return els; };
  const hide = els => els && els.forEach(e => { e.style.display = 'none'; });
  const cap = (els, n, skip) => { if (!els) return; const items = els.slice(skip || 1); items.forEach((e, i) => { e.style.display = i >= n ? 'none' : ''; }); };
  function tidy() { if (busy || !b) return; busy = true; obs.disconnect(); try { const t = UI.tab;
    if (t === 'fin') hide(secOf(/GROWTH ENGINE/i));
    if (t === 'goals') { cap(secOf(/RECENT XP/i), 3); [...b.querySelectorAll(':scope > .adv')].forEach((e, i) => { e.style.display = i >= 3 ? 'none' : ''; }); }
    if (t === 'perf') { hide(secOf(/THE MARKET/i)); hide(secOf(/HEAD TO HEAD/i)); }
    if (t === 'kpi') hide(secOf(/ENGAGEMENT/i));
    if (t === 'god') cap(secOf(/CONDUCT LOG/i), 3);
    if (t === 'cust' && !b.querySelector('.fncard')) { const d = document.createElement('div'); d.className = 'card fncard'; d.innerHTML = '<div class="sm"><b>🔻 How a £ flows</b> <span class="mut">marketing to cash (click Customers above for detail)</span></div>' + funnelHTML(); b.insertBefore(d, b.firstChild); }
    if (t === 'cust') { const c = b.querySelector('.card.now'); if (c) { const rows = [...c.querySelectorAll(':scope > .row')]; rows.forEach((r, i) => { r.style.display = (i >= 3 && !open) ? 'none' : ''; }); let m = c.querySelector('.nowmore'); if (rows.length > 3) { if (!m) { m = document.createElement('div'); m.className = 'nowmore sm mut'; m.style.cssText = 'cursor:pointer;margin-top:3px'; m.onclick = () => { open = !open; tidy(); }; c.appendChild(m); } m.textContent = open ? '▲ show less' : `▼ ${rows.length - 3} more effects running`; } else if (m) m.remove(); } }
  } catch (e) { console.warn('tidy', e); } obs.observe(b, { childList: true, subtree: true }); busy = false; }
  const obs = new MutationObserver(() => tidy()); if (b) { obs.observe(b, { childList: true, subtree: true }); tidy(); } }

// ---- more dev teams: R&D parallel projects can be bought, each at an escalating price plus a running cost
const TEAM_COST = [150, 250, 400, 600, 850, 1150], TEAM_RUN = 10;
const devTeams = () => (SIM.biz && SIM.biz.rnd && SIM.biz.rnd.teams) || 0, devTeamRun = () => devTeams() * TEAM_RUN;
{ const _t = toolRunCost; toolRunCost = function () { return _t() + devTeamRun(); }; }
{ const _a = cxAct; cxAct = function (a) { if (a === 'devteam') { const n = devTeams(), c = TEAM_COST[n]; if (c === undefined) return; if (SIM.fin.cash < c + 200) return toast('🚫', 'Not enough cash', `A new dev team costs ${f1(c)} plus the £200k safety buffer. You have ${fmtK(Math.round(SIM.fin.cash))}.`, 'bad'); RB().teams = n + 1; finOneOff('New dev team', c); sfx && sfx('coin'); toast('👩‍💻', 'New dev team', `You can now run ${slots()} projects at once. Running cost +${f1(TEAM_RUN)}/mo.`); popRefresh && popRefresh(true); return; } return _a(a); }; }
{ const _r = rndHTML; rndHTML = function () { let h = _r(); try { const n = devTeams(), c = TEAM_COST[n], hint = 'Each team builds one project at a time. More teams means more features sooner, but each adds ' + f1(TEAM_RUN) + ' a month in running cost.';
  h = `<div class="card" style="margin:6px 0"><b>👩‍💻 Dev teams: ${slots()} building at once</b> <span class="mut">(${n} bought)</span><div class="sm mut">${hint}</div>${c === undefined ? '<div class="sm good">You have every dev team you can run.</div>' : `<button class="btn sm" data-cx="devteam" style="margin-top:4px">➕ Build team ${slots() + 1} · ${f1(c)} one-off + ${f1(TEAM_RUN)}/mo</button>`}</div>` + h; } catch (e) { console.warn(e); } return h; }; POPS.rnd && (POPS.rnd.html = () => rndHTML()); }

// ---- balance fixes from the four-agent review
// credit line is a real liability; cash-windfall events are one-shot
{ const cl = EVENTS.find(e => e.id === 'creditline'), iv = EVENTS.find(e => e.id === 'investor');
  if (cl) { const take = () => { const b = SIM.biz; SIM.fin.cash += 1500; b.xdebt = b.xdebt || { left: 0, per: 0, acc: 0 }; b.xdebt.left += 1725; b.xdebt.per = b.xdebt.left / 90; cl.w = 0; return 'Facility drawn. You repay £1.73m over the next 90 days.'; };
    cl.opts[0] = { l: 'Take the facility', h: '+£1.5m now, repay £1.73m over 90 days', r: take }; cl.win = take; cl.txt = 'Draw £1.5m now and repay £1.73m (15% interest) over 90 days.'; }
  if (iv) { const o = iv.opts[0], r0 = o.r; o.r = function () { iv.w = 0; return r0.apply(this, arguments); }; const w0 = iv.win; iv.win = function () { iv.w = 0; return w0.apply(this, arguments); }; } }
{ const _d = debtNow; debtNow = function () { const x = SIM.biz && SIM.biz.xdebt, E = typeof ECO === 'function' ? ECO() : null; return _d() + (x ? x.left : 0) + (E && E.claw ? E.claw.left : 0); }; }
{ const _o = orgDaily; orgDaily = function () { _o(); try { const x = SIM.biz && SIM.biz.xdebt; if (x && x.left > .5) { const p = Math.min(x.per, x.left); SIM.fin.cash -= p; x.left -= p; x.acc = (x.acc || 0) + p; if (x.acc >= x.per * 7 - .01 || x.left <= .5) { SIM.fin.ledger.unshift({ min: SIM.min, label: 'Credit line repayment', amt: Math.round(x.acc) }); x.acc = 0; } } } catch (e) { } }; }
// customer-granting plays share one cooldown pool (3 days)
{ const _p = playPlay; playPlay = function (id) { const b = SIM.biz, before = Object.assign({}, b.playCd || {}); const r = _p.apply(this, arguments); try { if (['lead', 'sig_jack', 'sig_zoe'].includes(id) && (b.playCd || {})[id] !== before[id]) ['lead', 'sig_jack', 'sig_zoe'].forEach(o => { if (o !== id) b.playCd[o] = Math.max(b.playCd[o] || 0, SIM.min + 3 * 1440); }); } catch (e) { } return r; }; }

// ---- the funnel: one panel from marketing to cash, every stage reconciled
function funnelCalc() { const A = engCalc(), F = SIM.fin, r = F.rate, d = F.daily || [], last = d[d.length - 1], ago = d[Math.max(0, d.length - 31)];
  const cogs = r.rev - r.gp, gm = r.rev ? r.gp / r.rev : 0, cash30 = ago ? F.cash - ago.cash : 0, since = SIM.min - 30 * 1440;
  const oneoff = F.ledger.filter(l => l.min > since && l.amt > 0 && !/^Credit line repayment|repay/i.test(l.label)).reduce((s, l) => s + l.amt, 0), inflow = F.ledger.filter(l => l.min > since && l.amt < 0).reduce((s, l) => s - l.amt, 0);
  const cac = A.add > 0 ? r.mk * 1000 / (A.add * 30) : 0, pay = A.arpuAll * gm ? cac / (A.arpuAll * gm / 30) : 0, days = Math.min(30, d.length);
  const monthly = days > 3 ? cash30 * 30 / days : 0, runway = monthly < 0 ? F.cash / (-monthly) : 0;
  return { A, F, r, cogs, gm, cash30, oneoff, inflow, cac, pay, days, monthly, runway }; }
function funnelHTML() { const c = funnelCalc(), A = c.A, r = c.r, row = (ic, a, v, note, cls) => `<div class="sm fnrow"><span class="fnl">${ic} ${a}</span><b class="${cls || ''}">${v}</b><span class="mut fnn">${note || ''}</span></div>`;
  const cl = v => v >= 0 ? 'good' : 'bad', arrow = v => (v >= 0 ? '▲ ' : '▼ ');
  return `<div class="fnl-wrap">
  ${row('📣', '1 · Marketing spend', f1(r.mk) + '/mo', `${f1(r.mk / 30)} a day buys leads. Cost per new customer ≈ <b>£${Math.round(c.cac)}</b>`)}
  ${row('🙋', '2 · New customers', '+' + Math.round(A.add) + ' a day', `${Math.round(A.push)} from sales and marketing, ${Math.round(A.ref)} from referrals`, 'good')}
  ${row('👥', '3 · Customers', A.m.toLocaleString('en-GB'), `lose ${Math.round(A.lost)} a day, so <b class="${cl(A.net)}">${A.net >= 0 ? '+' : '−'}${Math.abs(Math.round(A.net))} a day</b> net`)}
  ${row('✖️', '4 · Recurring revenue per customer', '£' + Math.round(A.arpuAll) + '/mo', `software, payments and banking £${Math.round(A.arpu)}, other recurring lines £${Math.round(A.arpuAll - A.arpu)}`)}
  ${row('📈', '5 · Revenue', f1(A.rev) + '/mo', `${A.m.toLocaleString('en-GB')} × £${Math.round(A.arpuAll)} = ${f1(A.m * A.arpuAll / 1000)} recurring, plus ${f1(A.hw)} of hardware: a one-off sale of about £${HW_UNIT} to each new customer`)}
  ${row('➖', '6 · Costs', f1(A.rev - r.ebitda) + '/mo', `cost of sales ${f1(c.cogs)} · salaries and running costs ${f1(r.opex)} · of which marketing ${f1(r.mk)}`)}
  ${row('🟰', '7 · Profit before one-offs', f1s(Math.round(r.ebitda)) + '/mo', `${Math.round(c.gm * 100)}% of each £ is left after cost of sales. A new customer repays their acquisition cost in about <b>${Math.max(1, Math.round(c.pay))} days</b>`, cl(r.ebitda))}
  ${row('🧾', '8 · One-offs, last 30 days', '−' + f1(Math.round(c.oneoff)), `builds, fees, incidents, rewards${c.inflow ? ` · money in: ${f1(Math.round(c.inflow))}` : ''}`, c.oneoff > 0 ? 'bad' : '')}
  ${row('🏦', '9 · Cash in the bank', fmtK(Math.round(c.F.cash)), `${arrow(c.cash30)}${f1(Math.abs(c.cash30))} over the last ${c.days} days${c.runway && c.runway < 99 ? ` · <b class="bad">${(c.runway).toFixed(1)} months of cash left</b>` : ''}`, cl(c.cash30))}</div>`; }
{ const st = document.createElement('style'); st.textContent = '.fnrow{display:grid;grid-template-columns:minmax(120px,1.2fr) minmax(70px,.7fr) 2fr;gap:6px;align-items:baseline;padding:3px 0;border-bottom:1px solid rgba(255,255,255,.06)}.fnrow b{font-variant-numeric:tabular-nums;text-align:right}.fnrow .fnn{font-size:11px}.fnl{white-space:nowrap}@media(max-width:600px){.fnrow{grid-template-columns:1fr auto}.fnrow .fnn{grid-column:1/-1}}.fncard .fnrow{grid-template-columns:1fr auto;row-gap:0}.fncard .fnrow .fnn{grid-column:1/-1;padding-bottom:2px}.fncard .fnl{white-space:normal}'; document.head.appendChild(st); }
// funnel goes first in the engine pop-up and on the Business tab
{ const _eh2 = engineHTML; engineHTML = function () { let h = _eh2(); try { const i = h.indexOf('<div class="mk-h">📊'); h = `<div class="mk-h" style="border-top:0;margin-top:0">🔻 How a £ flows: marketing to cash</div>${funnelHTML()}` + (i > 0 ? h.slice(i) : h); } catch (e) { console.warn(e); } return h; }; POPS.engine.html = () => engineHTML(); }
setInterval(() => { try { const d = document.querySelector('#tabbody .fncard'); if (d && SIM.biz && SIM.biz.build) { const h = '<div class="sm"><b>🔻 How a £ flows</b> <span class="mut">marketing to cash (click Customers above for detail)</span></div>' + funnelHTML(); if (d._h !== h) { d.innerHTML = h; d._h = h; } } } catch (e) { } }, 2000);

// ---- marketing has a real cost curve: reaching a bigger market costs more, and extra spend has sharply diminishing returns
{ const base = FIN.mkt; Object.defineProperty(FIN, 'mkt', { configurable: true, enumerable: true, get() { const m = (typeof merchants === 'function' && SIM.biz) ? merchants() : 0; return base * (1 + Math.min(.8, m / 40000)); }, set(x) { } }); }
function mktMarginal() { const F = SIM.fin, A = engCalc(), m0 = F.mkt; F.mkt = m0 * 1.1; const B = engCalc(); F.mkt = m0; const extra = (B.add - A.add) * 30, cost = FIN.mkt * m0 * .1; return { extra, cost, per: extra > .5 ? cost * 1000 / extra : 0 }; }
{ const _fh = funnelHTML; funnelHTML = function () { let h = _fh(); try { const g = mktMarginal(); h = h.replace('Cost per new customer', `Each extra 10% of spend buys about ${Math.round(g.extra)} more a month at <b>£${Math.round(g.per)}</b> each. Average cost per new customer`); } catch (e) { } return h; }; }
{ const _mh = moneyHTML; moneyHTML = function () { let h = _mh(); try { const g = mktMarginal(); h = h.replace('buys leads, which become customers', `+10% spend ≈ +${Math.round(g.extra)} customers a month, £${Math.round(g.per)} each`); } catch (e) { } return h; }; POPS.money.html = () => moneyHTML(); }

// ---- price lever: what +10% / -10% does to new customers, churn and revenue (finite difference on the live engine)
function priceWhatIf(d) { const p0 = SIM.price || 1, A = engCalc(), ch0 = churnM(); SIM.price = clamp(p0 + d, .6, 1.6); const B = engCalc(), ch1 = churnM(); SIM.price = p0; const dCust = (B.net - A.net) * 90, inc = (B.rev - A.rev) + dCust * B.arpu / 1000; return { dRev: B.rev - A.rev, dAdd: B.add - A.add, dChurn: ch1 - ch0, dCust, inc, price: priceLbl(clamp(p0 + d, .6, 1.6)) }; }
{ const _fh2 = funnelHTML; funnelHTML = function () { let h = _fh2(); try { const u = priceWhatIf(.1), dn = priceWhatIf(-.1), line = (w, lbl) => `${lbl} to ${w.price}: revenue ${f1s(Math.round(w.dRev))}/mo now, ${w.dAdd >= 0 ? '+' : '−'}${Math.abs(Math.round(w.dAdd))} new customers a day, churn ${w.dChurn >= 0 ? '+' : '−'}${Math.abs(w.dChurn).toFixed(2)} pts, so about <b class="${w.inc >= 0 ? 'good' : 'bad'}">${f1s(Math.round(w.inc))}/mo</b> after 3 months`;
  h += `<div class="sm" style="margin-top:6px"><b>💲 Price lever</b> (starter plan ${priceLbl(priceP())}, P&amp;L tab)<br><span class="mut">${line(u, 'Raise')}<br>${line(dn, 'Cut')}</span></div>`; } catch (e) { } return h; }; }

// ---- hardware is a one-off sale per new customer (not a monthly line on the whole base)
const HW_UNIT = 150;
{ const _frh = finRates; finRates = function () { const o = _frh(); try { const h = o.hw; if (h && SIM.biz && SIM.fin && SIM.biz.build) { const K = clamp((SIM.kpi.pipeline ?? 60) / 80, .7, 1.15), adds = engAdds().add; h.rev = adds * 30 * HW_UNIT * K / 1000; h.sEff = h.rev - h.fc - h.kEff; } } catch (e) { } return o; }; }

// ---- late-game cash sinks: compliance cost at scale (in "Other running costs") and recurring scale-up decisions that make you choose
OWN_KINDS.push('scale');
{ const SC = [
  { id: 'hub', ic: '🌍', t: 'Open a regional hub', body: 'A new region would open up more merchants, but it needs offices, local hires and a lot of cash up front.', pay: .45, floor: 150,
    yes: () => { SIM.biz.market *= 1.04; kpiAdd('brand', 3); SIM.fin.saving -= 8; return 'Hub open. The market you can reach is 4% bigger. Running cost +£8k/mo.'; }, yesH: 'market +4% (about 8,000 more reachable merchants), Brand +3, +£8k/mo running cost',
    no: () => { const c = SIM.comps[0]; if (c) c.share += .15; return 'Titan moved into the region instead.'; }, noH: 'Titan takes the region (+0.15 pts for them)' },
  { id: 'risk', ic: '🛡️', t: 'Fund a compliance and risk programme', body: 'You are big enough to attract regulators and fraudsters. A proper programme is not cheap, but a fine would cost more.', pay: .3, floor: 100,
    yes: () => { addMod('churn', -.5, 40, '🛡️', 'Risk programme'); kpiAdd('platform', 4); return 'Programme running: fewer cancellations for 40 days, Platform +4.'; }, yesH: 'Churn −0.5 pts for 40 days, Platform +4',
    no: (c, rev) => { if (Math.random() < .35) { finOneOff('Regulatory fine', Math.round(.4 * rev)); return `A regulator fined you ${f1(Math.round(.4 * rev))}.`; } return 'Nothing happened this time.'; }, noH: '35% chance of a fine worth 40% of a month’s revenue' },
  { id: 'war', ic: '🥊', t: 'A rival starts a price war', body: 'A competitor is slashing prices to poach your merchants. You can fight back with a brand blitz, or hold your nerve.', pay: .5, floor: 150,
    yes: () => { kpiAdd('brand', 6); addMod('push', 1.15, 20, '🥊', 'Brand blitz'); return 'Blitz launched: Brand up, more sign-ups for 20 days.'; }, yesH: 'Brand +6, sales ×1.15 for 20 days',
    no: () => { bonusCust(-.02); kpiAdd('nps', -3); return 'You lost about 2% of your merchants and NPS slipped.'; }, noH: 'lose about 2% of customers, NPS −3' },
  { id: 'plat', ic: '🏗️', t: 'Rebuild the platform for scale', body: 'Your platform is creaking at this size. A rebuild costs money now and a bit more to run, but it lifts reliability and product.', pay: .35, floor: 120,
    yes: () => { kpiAdd('platform', 6); kpiAdd('product', 4); SIM.fin.saving -= 6; return 'Rebuild shipped: Platform +6, Product +4, running cost +£6k/mo.'; }, yesH: 'Platform +6, Product +4, +£6k/mo running cost',
    no: () => { kpiAdd('platform', -3); return 'Technical debt bit: Platform −3.'; }, noH: 'Platform −3' }];
  const costOf = (s, rev) => Math.max(s.floor, Math.round(s.pay * rev));
  DK.scale = { icon: '📈', title: d => SC[d.i].t, body: d => SC[d.i].body + ` It would cost ${f1(d.c)}.`,
    opts: d => { const s = SC[d.i]; return [{ label: `Fund it · ${f1(d.c)}`, hint: s.yesH + (s.id === 'hub' ? ` → ≈ +${Math.round(merchants() * .04).toLocaleString('en-GB')} customers, ≈ +${f1(d.rev * .04 - 8)}/mo, pays back in about ${Math.round(d.c / Math.max(.1, (d.rev * .04 - 8) / 30))} days` : ''), run: () => { if (SIM.fin.cash < d.c + 200) return `Not enough cash: you need ${f1(d.c)} plus the £200k buffer.`; finOneOff(s.t, d.c); return s.yes(d.c, d.rev); } }, { label: 'Pass', hint: s.noH, run: () => s.no(d.c, d.rev) }]; },
    expire: d => { try { SC[d.i].no(d.c, d.rev); } catch (e) { } } }; DK.scale.opts.__v = 1;
  { const _o = orgDaily; orgDaily = function () { _o(); try { const b = SIM.biz; if (!b || !b.build || SIM.over || SIM.day() < 30 || SIM.min < (b.scaleNext || 0)) return; const A = engCalc(), idx = [0, 1, 2, 3].filter(i => i !== b.scaleLast), i = idx[Math.floor(Math.random() * idx.length)], c = costOf(SC[i], A.rev);
      if (SIM.fin.cash < c + 500 || openDecisions().some(d => d.kind === 'scale')) return; if (addDecision('scale', { i, c, rev: A.rev })) { b.scaleNext = SIM.min + (9 + Math.random() * 5) * 1440; b.scaleLast = i; } } catch (e) { console.warn(e); } }; } }
const compCost = () => (typeof merchants === 'function' && SIM.biz ? Math.max(0, merchants() - 12000) * .004 : 0);

// ---- menu simplification: only what earns its place
{ const st = document.createElement('style'); st.textContent = '#bTh,#bLab,#bOmni,#bottom,#bMore,#more{display:none!important}#tabs{grid-template-columns:repeat(7,1fr)!important}#tabs button[data-t=feed]{order:9}#tabs button{font-size:9px!important}#tabs button i{font-size:14px}.fncard,.cfold{user-select:none}.cfold{cursor:pointer;margin:6px 0 2px;padding:5px 8px;border-radius:8px;background:rgba(255,255,255,.06);font:600 12px var(--px)}.cfold:hover{background:rgba(255,255,255,.12)}';
  document.head.appendChild(st);
  // settings: the AI-diary key is not needed
  const box = document.querySelector('#modal .box'); if (box) { const p = box.querySelector('p.sm.mut'); if (p) p.style.display = 'none'; const k = box.querySelector('#apiKey'); if (k) k.style.display = 'none'; const h = box.querySelector('h3'); if (h && /Settings/.test(h.textContent)) h.textContent = 'Settings'; const inf = box.querySelector('#svInfo'); if (inf) inf.textContent = 'The company autosaves at the start of every day and resumes on the next morning.'; } }
// shorter quick-play buttons: name, cost and what it is worth (the explanation lives in the tooltip)
{ const _ph = playsHTML; playsHTML = function () { let h = _ph(); try { h = h.replace(/<small>(£[^<]*?) · [^<]*?<br><b style="color:#7be07a">≈ ([^<]*)<\/b>/g, '<small>$1 · <b style="color:#7be07a">≈ $2</b>'); } catch (e) { } return h; }; }
// Business tab: campaigns and quick plays fold away behind one click each
{ const b = document.getElementById('tabbody'); let campOpen = false, playOpen = false;
  const fold = (id, label, open, set) => { let f = b.querySelector('.cfold.' + id); if (!f) { f = document.createElement('div'); f.className = 'cfold ' + id; f.onclick = () => { set(!open); if (typeof UI !== 'undefined') UI.renderTab(true); }; } f.textContent = (open ? '▾ ' : '▸ ') + label; f.onclick = () => { set(!open); UI.renderTab(true); }; return f; };
  const _rt = UI.renderTab; UI.renderTab = function (f) { const r = _rt.apply(this, arguments); try { if (this.tab !== 'cust') return r; const c = b.querySelector('.card.sec'); if (!c || c.querySelector('.cfold')) return r; const kids = [...c.children], ci = kids.findIndex(k => /Campaigns/.test(k.textContent) && k.classList.contains('sm')), pi = kids.findIndex(k => /Quick plays/.test(k.textContent) && k.classList.contains('sm'));
      if (ci > 0) { const camps = kids.slice(ci, pi > 0 ? pi : kids.length), n = camps.filter(k => k.classList.contains('camp')).length, fd = fold('fc', `🎲 Campaigns (${n}): bigger gambles`, campOpen, v => { campOpen = v; }); camps.forEach(k => { k.style.display = campOpen ? '' : 'none'; }); c.insertBefore(fd, camps[0]); }
      if (pi > 0) { const pl = kids.slice(pi), n = pl.filter(k => k.classList.contains('plays')).length ? kids[pi + 1].querySelectorAll('button').length : 0, fd = fold('fp', `⚡ Quick plays (${n}): cheap, instant`, playOpen, v => { playOpen = v; }); pl.forEach(k => { k.style.display = playOpen ? '' : 'none'; }); c.insertBefore(fd, pl[0]); }
    } catch (e) { console.warn('fold', e); } return r; }; }
// hide low-value sections elsewhere
{ const b = document.getElementById('tabbody'), _t = UI.renderTab; UI.renderTab = function (f) { const r = _t.apply(this, arguments); try { const hideH = re => { [...b.querySelectorAll(':scope > h3')].filter(h => re.test(h.textContent)).forEach(h => { h.style.display = 'none'; let n = h.nextElementSibling; while (n && n.tagName !== 'H3') { n.style.display = 'none'; n = n.nextElementSibling; } }); };
  if (this.tab === 'fin') hideH(/TODAY SO FAR/i); if (this.tab === 'god') hideH(/DIRECT ONE PERSON|^TASKS/i); } catch (e) { } return r; }; }
{ const st = document.createElement('style'); st.textContent = '.fncard .fnrow .fnn{display:none}.fncard .fnl-wrap .fnrow:nth-child(1) .fnn,.fncard .fnl-wrap .fnrow:nth-child(3) .fnn,.fncard .fnl-wrap .fnrow:nth-child(7) .fnn,.fncard .fnl-wrap .fnrow:nth-child(9) .fnn{display:block}.fncard > .sm:not(:first-child){display:none}'; document.head.appendChild(st); }

// ---- most important first: reorder blocks on each tab (flex column + order), hide repeats and explainer text
{ const b = document.getElementById('tabbody'); let busy = false;
  const kids = () => [...b.children];
  const groups = () => { const out = []; let cur = null; kids().forEach(e => { if (e.tagName === 'H3') { cur = { h: e.textContent, els: [e] }; out.push(cur); } else if (cur) cur.els.push(e); else out.push({ h: '', els: [e] }); }); return out; };
  const setO = (els, n) => els.forEach(e => { e.style.order = n; });
  function arrange() { if (busy) return; busy = true; obs.disconnect(); try { const t = UI.tab; b.style.display = 'flex'; b.style.flexDirection = 'column'; kids().forEach(e => { e.style.order = 50; });
    if (t === 'cust') { const rules = [[/How a £ flows/, 0], [/pts (behind|ahead)|^\s*\d+\s*🎯|You are/, 1], [/^#\d+ of \d+/, 2], [/Win customers/, 3], [/Keep customers/, 4], [/Earn more/, 5], [/Build more/, 6], [/Your people/, 7], [/Happening now/, 8]];
      kids().forEach(e => { const x = e.innerText.slice(0, 80); const r = rules.find(([re]) => re.test(x)); if (r) e.style.order = r[1]; }); }
    if (t === 'fin') { groups().forEach(g => { const h = g.h; let o = 50; if (!h) { o = /Day \d+ ·/.test(g.els[0].innerText) && g.els.length === 1 ? 0 : 0; } else if (/CASH/i.test(h)) o = 1; else if (/SPEND/i.test(h)) o = 2; else if (/PRICING/i.test(h)) o = 3; else if (/INVESTMENTS/i.test(h)) { o = 60; g.els.forEach(e => { e.style.display = 'none'; }); } setO(g.els, o); }); const first = kids().find(e => e.classList.contains('sm') && /daily figures/.test(e.innerText)); if (first) first.style.display = 'none'; }
    if (t === 'inbox') { groups().forEach(g => { if (/RECENT DECISIONS/i.test(g.h)) g.els.forEach((e, i) => { if (i > 3) e.style.display = 'none'; }); }); const intro = kids().find(e => e.classList.contains('sm') && /brings you the calls/.test(e.innerText)); if (intro) intro.style.display = 'none'; }
    if (t === 'god') { kids().forEach(e => { const x = e.innerText.slice(0, 60); e.style.order = /CEO PLAYBOOK/i.test(x) ? 0 : /STRATEGIC DIRECTIVE/i.test(x) ? 2 : /RISK APPETITE/i.test(x) ? 3 : 1; }); }
    if (t === 'office') { kids().forEach(e => { if (e.classList.contains('sm') && e.classList.contains('mut') && e.tagName !== 'H3') e.style.display = 'none'; }); }
  } catch (e) { console.warn('arrange', e); } obs.observe(b, { childList: true }); busy = false; }
  const obs = new MutationObserver(() => arrange()); obs.observe(b, { childList: true }); arrange();
  const _tt = UI.renderTab; UI.renderTab = function () { const r = _tt.apply(this, arguments); try { arrange(); } catch (e) { } return r; }; }

// ---- notices never cover an open pop-up: they shrink and move to the right edge while one is open
{ const st = document.createElement('style'); st.textContent = 'body.popopen #caption,body.popopen #tour{display:none!important}body.popopen #toast{left:auto!important;right:58px;top:54px!important;transform:none!important;max-width:min(260px,26vw);font-size:11px;padding:5px 9px}body.popopen #inc{left:auto!important;right:58px;top:104px!important;transform:none!important;width:min(260px,26vw);padding:6px 8px;cursor:pointer}body.popopen #inc .io,body.popopen #inc .il,body.popopen #inc .sm,body.popopen #inc .ib{display:none!important}body.popopen #ach{right:58px;width:min(240px,24vw)}body.m.popopen #toast{display:none!important}';
  document.head.appendChild(st);
  setInterval(() => { try { const p = document.getElementById('pop'), open = !!p && !p.hidden && getComputedStyle(p).display !== 'none'; document.body.classList.toggle('popopen', open); } catch (e) { } }, 250);
  document.addEventListener('click', e => { if (document.body.classList.contains('popopen') && e.target.closest && e.target.closest('#inc')) { e.stopPropagation(); closePop(); } }, true); }

// ---- mobile polish: compact headline strip, no tour card over the map, taller bottom tab bar
{ const st = document.createElement('style'); st.textContent = `
body.m{--shh:92px}
body.m #kbar{display:grid;grid-template-columns:repeat(4,1fr);gap:3px;padding:3px;left:0;right:0;top:68px;max-width:100vw;transform:none;border-radius:0;border-width:0 0 1px 0;overflow:hidden}
body.m #kbar .kt{min-width:0!important;padding:2px 4px;border-radius:6px}
body.m #kbar .kv{font-size:13px}body.m #kbar .kl{font-size:7.5px;letter-spacing:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}body.m #kbar .kd{font-size:8.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
body.m #kbar .kn{grid-column:1/-1;flex-basis:auto;font-size:10px;padding:1px 4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
body.m #tour{display:none!important}
body.m #shh{height:26px}
body.m #tabs button{min-height:52px;padding-bottom:6px}
body.m #fchip,body.m #mchip,body.m #schip{display:none}
body.m #caption{top:128px}body.m #toast{top:auto;bottom:calc(var(--shh) + 8px)}body.m #inc{top:132px}
`; document.head.appendChild(st); }
{ const st = document.createElement('style'); st.textContent = 'body.m #toast{bottom:calc(var(--shh) + 66px)!important;top:auto!important;left:8px!important;right:8px!important;transform:none!important;max-width:none!important;width:auto}body.m #ach{left:8px!important;right:8px!important;width:auto!important;bottom:calc(var(--shh) + 124px)!important;top:auto!important}body.m #ach .at:nth-child(n+2){display:none}'; document.head.appendChild(st); }
{ const st = document.createElement('style'); st.textContent = '@media (orientation:landscape){body.m.sh1 #kbar,body.m.sh2 #kbar,body.m.rsel #kbar{right:46vw}body.m #pdock{left:8px!important;right:auto!important;bottom:8px!important;top:auto!important}body.m.sh0 #pdock{bottom:calc(var(--shh) + 8px)!important}body.m #kbar .kv{font-size:12px}body.m #toast{left:8px!important;right:auto!important;width:48vw!important;bottom:60px!important}}'; document.head.appendChild(st); }
