// ===== Influence: lead initiatives (uncertain payoff) and enablement (training, tools, coaching) =====
const K_ = (k, v) => kpiAdd(k, v);
const IDEAS = {
  platform: [
    { id: 'replat', t: 'rebuild the settlement engine for instant payouts', pitch: 'Merchants get paid in minutes, not days.', cost: 320, days: 18, p: .6, up: 'platform +12, payments attach +2 pts', ok: s => { K_('platform', 12 * s); SIM.biz.pay += .02 * s; }, bad: () => K_('platform', -5), why: 'The migration caused an outage.' },
    { id: 'fraud', t: 'build a real-time fraud and risk engine', pitch: 'Fewer chargebacks and fewer false declines.', cost: 180, days: 12, p: .7, up: 'platform +5, payments attach +1.2 pts', ok: s => { K_('platform', 5 * s); SIM.biz.pay += .012 * s; }, bad: () => K_('platform', -2), why: 'It blocked too many good payments.' },
    { id: 'region', t: 'move to a multi-region cloud set-up', pitch: 'Better uptime and cheaper hosting.', cost: 240, days: 20, p: .65, up: 'platform +10, tech cost −£15k/month', ok: s => { K_('platform', 10 * s); SIM.fin.saving += 15 * s; }, bad: () => K_('platform', -6), why: 'A failed cut-over took the tills offline.' }],
  product: [
    { id: 'capital', t: 'launch merchant cash advances (POStown Capital)', pitch: 'Lend against card takings, with banking built in.', cost: 400, days: 25, p: .5, up: 'banking attach +3 pts, product +4', ok: s => { SIM.biz.bank += .03 * s; K_('product', 4 * s); }, bad: s => { K_('product', -3); finOneOff('Credit losses on cash advances', 80 * s); }, why: 'Credit losses were higher than modelled.' },
    { id: 'onboard', t: 'rebuild self-serve onboarding', pitch: 'Merchants go live the same day, without a call.', cost: 220, days: 15, p: .65, up: 'product +8, NPS +4, a few more merchants', ok: s => { K_('product', 8 * s); K_('nps', 4 * s); SIM.share += .04 * s; }, bad: () => K_('product', -2), why: 'Merchants found it confusing.' },
    { id: 'market', t: 'open an app marketplace', pitch: 'Partners build on us and merchants stay.', cost: 300, days: 22, p: .5, up: 'product +10, payments attach +0.8 pts, more merchants', ok: s => { K_('product', 10 * s); SIM.biz.pay += .008 * s; SIM.share += .08 * s; }, bad: () => K_('product', -3), why: 'Too few partners signed up.' }],
  brand: [
    { id: 'tv', t: 'run a national TV and social campaign', pitch: 'Put the name on every high street.', cost: 350, days: 14, p: .55, up: 'brand +12, more merchants', ok: s => { K_('brand', 12 * s); SIM.share += .1 * s; }, bad: () => K_('brand', -2), why: 'The campaign flopped.' },
    { id: 'referral', t: 'launch a partner referral programme', pitch: 'Accountants and installers send us leads.', cost: 120, days: 10, p: .7, up: 'pipeline +6, brand +4', ok: s => { K_('pipeline', 6 * s); K_('brand', 4 * s); SIM.share += .04 * s; }, bad: () => K_('pipeline', -1), why: 'Few partners engaged.' },
    { id: 'vertical', t: 'launch a dedicated hospitality offer', pitch: 'A tailored bundle for pubs and restaurants.', cost: 200, days: 16, p: .6, up: 'brand +5, NPS +3, more merchants', ok: s => { K_('brand', 5 * s); K_('nps', 3 * s); SIM.share += .12 * s; }, bad: () => K_('brand', -3), why: 'The message missed the mark.' }],
  pipeline: [
    { id: 'pod', t: 'hire a specialist enterprise sales pod', pitch: 'Go after chains and multi-site groups.', cost: 260, days: 20, p: .55, up: 'pipeline +10, more merchants', ok: s => { K_('pipeline', 10 * s); SIM.share += .08 * s; }, bad: () => { K_('pipeline', -3); K_('culture', -2); }, why: 'The new reps did not gel.' },
    { id: 'channel', t: 'set up a channel partner programme', pitch: 'Resellers sell POStown alongside their services.', cost: 150, days: 14, p: .65, up: 'pipeline +7, more merchants', ok: s => { K_('pipeline', 7 * s); SIM.share += .06 * s; }, bad: () => K_('pipeline', -2), why: 'Partners did not prioritise us.' },
    { id: 'bundle', t: 'bundle pricing with Payments', pitch: 'Cheaper tills when merchants take payments from us.', cost: 80, days: 8, p: .6, up: 'payments attach +1.5 pts, pipeline +4', ok: s => { SIM.biz.pay += .015 * s; K_('pipeline', 4 * s); }, bad: s => { K_('pipeline', -2); finOneOff('Discounts given away', 30 * s); }, why: 'Discounts were given with no uplift.' }],
  nps: [
    { id: 'churn', t: 'run a proactive churn-prevention programme', pitch: 'Call at-risk merchants before they leave.', cost: 140, days: 12, p: .7, up: 'NPS +8, a few more merchants', ok: s => { K_('nps', 8 * s); SIM.share += .03 * s; }, bad: () => K_('nps', -1), why: 'Merchants ignored the outreach.' },
    { id: 'ai', t: 'add 24/7 support with AI assist', pitch: 'Faster answers, fewer tickets.', cost: 230, days: 18, p: .6, up: 'NPS +10, culture +2', ok: s => { K_('nps', 10 * s); K_('culture', 2 * s); }, bad: () => K_('nps', -3), why: 'The bot frustrated merchants.' },
    { id: 'csm', t: 'assign success managers to the top merchants', pitch: 'Named contacts, quarterly reviews and cross-sell.', cost: 180, days: 14, p: .65, up: 'NPS +6, banking attach +0.5 pts', ok: s => { K_('nps', 6 * s); SIM.biz.bank += .005 * s; SIM.share += .03 * s; }, bad: () => K_('nps', -1), why: 'It did not change behaviour.' }],
  cash: [
    { id: 'terms', t: 'renegotiate hardware supplier terms', pitch: 'Longer payment terms free up working capital.', cost: 40, days: 10, p: .6, up: 'releases about £400k of cash', ok: s => { SIM.fin.cash += 400 * s; }, bad: () => K_('pipeline', -1), why: 'Suppliers held firm.' },
    { id: 'collect', t: 'run a late-payment collections drive', pitch: 'Chase overdue invoices and speed up payment.', cost: 30, days: 8, p: .7, up: 'collects about £500k early', ok: s => { const x = Math.min(SIM.fin.ar * .25, 700 * s); SIM.fin.ar -= x; SIM.fin.cash += x; }, bad: () => K_('nps', -1), why: 'Some merchants pushed back.' },
    { id: 'cloud', t: 'renegotiate software and cloud contracts', pitch: 'Consolidate vendors and cut licence costs.', cost: 25, days: 10, p: .7, up: 'tech cost −£20k/month', ok: s => { SIM.fin.saving += 20 * s; K_('cash', 3 * s); }, bad: () => { }, why: 'Savings were smaller than hoped.' }],
  culture: [
    { id: 'mgr', t: 'run a manager development programme', pitch: 'Better managers, better engagement.', cost: 90, days: 16, p: .7, up: 'culture +8, everyone more engaged', ok: s => { K_('culture', 8 * s); SIM.agents.forEach(a => eng(a, 4 * s)); }, bad: () => K_('culture', -1), why: 'Managers saw it as a tick-box.' },
    { id: 'flex', t: 'pilot flexible working and wellbeing', pitch: 'Reduce burnout and attrition.', cost: 70, days: 12, p: .65, up: 'culture +6, calmer team', ok: s => { K_('culture', 6 * s); SIM.agents.forEach(a => { eng(a, 3 * s); mood(a, 'stress', -5 * s); }); }, bad: () => K_('culture', -1), why: 'It disrupted team rhythm.' },
    { id: 'empbrand', t: 'launch an employer-brand campaign', pitch: 'Attract stronger candidates.', cost: 110, days: 14, p: .6, up: 'culture +4, one fee-free hire', ok: s => { K_('culture', 4 * s); SIM.gov.freeFees = (SIM.gov.freeFees || 0) + 1; }, bad: () => { }, why: 'Few applicants responded.' }],
  strategy: [
    { id: 'reset', t: 'reset the operating model', pitch: 'Clearer owners and fewer hand-offs.', cost: 120, days: 16, p: .6, up: 'strategy +10, cash +2', ok: s => { K_('strategy', 10 * s); K_('cash', 2 * s); }, bad: () => { K_('strategy', -3); K_('culture', -1); }, why: 'It caused confusion across teams.' },
    { id: 'cadence', t: 'introduce a weekly business-review cadence', pitch: 'Every KPI gets an owner and a weekly look.', cost: 20, days: 6, p: .8, up: 'strategy +5, every KPI +1', ok: s => { K_('strategy', 5 * s); Object.keys(KPI_DEF).forEach(k => K_(k, 1 * s)); }, bad: () => { }, why: 'People saw it as extra meetings.' },
    { id: 'integ', t: 'bring the partner integration forward', pitch: 'Ship the big integration a quarter early.', cost: 160, days: 18, p: .55, up: 'pipeline +4, platform +4, more merchants', ok: s => { K_('pipeline', 4 * s); K_('platform', 4 * s); SIM.share += .05 * s; }, bad: () => K_('platform', -3), why: 'Rushing it created bugs.' }]
};
const ideaOf = (k, id) => (IDEAS[k] || []).find(i => i.id === id);
function ideaP(a, idea) { return clamp(idea.p + (skillOf(a) - 1) * .6 + ((SIM.kpi[a.kpiKey] ?? 70) - 70) / 500 + (a.engage - 70) / 400, .15, .92); }
SIM.inits = [];
const _is5 = initSim; initSim = function () { _is5(); SIM.inits = []; };
const bump2 = k => { const s = gm().stats; s[k] = (s[k] || 0) + 1; };
DK.idea = { icon: '💡', from: d => d.a, title: d => { const a = SIM.byId[d.a], i = ideaOf(a.kpiKey, d.i); return `${a.name} (${a.role}) proposes to ${i.t}`; },
  body: d => { const a = SIM.byId[d.a], i = ideaOf(a.kpiKey, d.i); return `${i.pitch} Cost ${fmtK(i.cost)} over about ${i.days} days. If it works: ${i.up}. ${a.name} thinks it has a ${d.est}% chance${a.ideaTot ? ` (track record ${a.ideaWin || 0} of ${a.ideaTot})` : ''}. It may not pay off.`; },
  opts: d => { const a = SIM.byId[d.a], i = ideaOf(a.kpiKey, d.i); return [
    { label: `Approve in full · ${fmtK(i.cost)}`, hint: `ready in ~${i.days} days · full payoff if it works`, run: () => startInit(d, 1) },
    { label: `Fund a pilot · ${fmtK(Math.round(i.cost / 2))}`, hint: `ready in ~${Math.round(i.days * .6)} days · half the payoff`, run: () => startInit(d, .5) },
    { label: 'Decline', hint: 'saves cash, disheartens them a little', run: () => { if (live(a)) { eng(a, -2); remember(a, 'My idea was turned down.', 2, -1); } return 'Declined.'; } }]; },
  expire: d => { const a = SIM.byId[d.a]; if (live(a)) eng(a, -2); } };
function startInit(d, scale) {
  const a = SIM.byId[d.a], i = ideaOf(a.kpiKey, d.i), cost = Math.round(i.cost * scale), F = SIM.fin;
  if (SIM.inits.filter(x => x.status === 'run').length >= 4) return 'Too many projects in flight: finish some first.';
  if (F.cash - cost < 300) { if (live(a)) eng(a, -2); return 'Not enough cash headroom, so the idea was shelved.'; }
  finInvest(`${a.name}: ${i.t}`, cost); const days = Math.round(i.days * (scale < 1 ? .6 : 1));
  SIM.inits.unshift({ id: SIM.nextId++, a: a.id, i: i.id, k: a.kpiKey, cost, scale, p: ideaP(a, i), start: SIM.min, end: SIM.min + days * 1440, status: 'run' }); if (SIM.inits.length > 24) SIM.inits.pop();
  bump2('ideas'); addXP(20, 'approved initiative'); if (live(a)) { eng(a, 4); remember(a, `The CEO backed my idea to ${i.t}.`, 3, 1); } emit('work', '🚀', `${a.name}'s initiative is under way: ${i.t} (${fmtK(cost)}${scale < 1 ? ', pilot' : ''})`, [a.id], a.pos);
  return 'Funded. Results in about ' + days + ' days.';
}
function resolveInits() {
  SIM.inits.forEach(x => { if (x.status !== 'run' || SIM.min < x.end) return; const a = SIM.byId[x.a], i = ideaOf(x.k, x.i); if (!i) { x.status = 'lost'; return; } const win = Math.random() < x.p; x.status = win ? 'won' : 'lost'; x.result = win ? i.up : i.why; if (a) { a.ideaTot = (a.ideaTot || 0) + 1; if (win) a.ideaWin = (a.ideaWin || 0) + 1; }
    try { win ? i.ok(x.scale) : i.bad(x.scale); } catch (e) { console.warn(e); }
    const nm_ = a ? a.name : 'Someone';
    if (win) { bump2('ideaWins'); addXP(60 * x.scale + 10, 'initiative paid off'); toast('✅', `${nm_}'s initiative paid off`, `${i.t}: ${i.up}`, 'big'); emit('work', '✅', `${nm_}'s initiative paid off: ${i.t} → ${i.up}`, a ? [a.id] : [], a && a.pos, { big: true }); if (live(a)) { eng(a, 6); remember(a, `My initiative worked: ${i.t}.`, 4, 1); } }
    else { toast('📉', `${nm_}'s initiative missed`, `${i.t}: ${i.why}`, 'bad'); emit('conflict', '📉', `${nm_}'s initiative missed: ${i.t}. ${i.why}`, a ? [a.id] : [], a && a.pos, { big: true }); if (live(a)) { eng(a, -4); mood(a, 'stress', 5); remember(a, `My initiative did not work: ${i.t}.`, 4, -1); } } });
}
function proposeIdeas() {
  const open = openDecisions(); if (open.length >= 5 || (SIM.gov && SIM.gov.freeze > SIM.min && false)) return;
  SIM.agents.forEach(a => { if (!live(a) || a.offsite || a.leaving) return; if (a.def.hired && !(a.level >= 1)) return; const list = IDEAS[a.kpiKey]; if (!list) return;
    if (a.ideaAt === undefined) a.ideaAt = SIM.min + (1.5 + Math.random() * 3) * 1440; if (SIM.min < a.ideaAt) return; a.ideaAt = SIM.min + (5 + Math.random() * 5) * 1440;
    if (open.some(d => d.kind === 'idea' && d.data.a === a.id) || SIM.inits.some(x => x.a === a.id && x.status === 'run')) return;
    const seen = a.ideaSeen || (a.ideaSeen = []), fresh = list.filter(i => !seen.includes(i.id)), i = pick(fresh.length ? fresh : list); if (!fresh.length) seen.length = 0; seen.push(i.id);
    const p = ideaP(a, i), est = Math.round(clamp(p + (a.inflate || 0) * .25 + (Math.random() - .4) * .12, .2, .95) * 100); addDecision('idea', { a: a.id, i: i.id, est }); });
}
// ---- Enablement: training, tools and coaching raise output
const ENAB = {
  pipeline: [{ id: 'crm', k: 'tool', n: 'CRM & sales-enablement platform', cost: 25, run: 4, b: .10 }, { id: 'neg', k: 'course', n: 'Enterprise selling & negotiation course', cost: 12, days: 5, b: .08 }, { id: 'intel', k: 'tool', n: 'Sales intelligence data feed', cost: 10, run: 3, b: .06 }],
  brand: [{ id: 'auto', k: 'tool', n: 'Marketing automation suite', cost: 22, run: 4, b: .10 }, { id: 'perf', k: 'course', n: 'Performance-marketing course', cost: 10, days: 5, b: .08 }, { id: 'attr', k: 'tool', n: 'Attribution & analytics', cost: 12, run: 2, b: .06 }],
  platform: [{ id: 'cicd', k: 'tool', n: 'CI/CD & observability stack', cost: 30, run: 5, b: .10 }, { id: 'sre', k: 'course', n: 'Site-reliability engineering course', cost: 14, days: 6, b: .08 }, { id: 'sec', k: 'tool', n: 'Security scanning suite', cost: 12, run: 2, b: .06 }],
  product: [{ id: 'anl', k: 'tool', n: 'Product analytics platform', cost: 20, run: 3, b: .10 }, { id: 'disc', k: 'course', n: 'Product discovery workshop series', cost: 10, days: 4, b: .08 }, { id: 'res', k: 'tool', n: 'Merchant research panel', cost: 10, run: 2, b: .06 }],
  nps: [{ id: 'desk', k: 'tool', n: 'Helpdesk with AI triage', cost: 22, run: 4, b: .10 }, { id: 'cs', k: 'course', n: 'Customer-success leadership course', cost: 10, days: 5, b: .08 }, { id: 'health', k: 'tool', n: 'Merchant health-score tool', cost: 12, run: 2, b: .06 }],
  cash: [{ id: 'fpa', k: 'tool', n: 'FP&A planning tool', cost: 20, run: 3, b: .10 }, { id: 'tre', k: 'course', n: 'Treasury & cash management course', cost: 10, days: 4, b: .08 }, { id: 'bill', k: 'tool', n: 'Automated billing & collections', cost: 14, run: 3, b: .06 }],
  culture: [{ id: 'hris', k: 'tool', n: 'HR platform & engagement surveys', cost: 15, run: 3, b: .10 }, { id: 'coach', k: 'course', n: 'Leadership coaching programme', cost: 12, days: 5, b: .08 }, { id: 'ats', k: 'tool', n: 'Recruiting pipeline tool', cost: 10, run: 2, b: .06 }],
  strategy: [{ id: 'okr', k: 'tool', n: 'OKR & planning platform', cost: 15, run: 3, b: .10 }, { id: 'exec', k: 'course', n: 'Executive operations programme', cost: 14, days: 6, b: .08 }, { id: 'bi', k: 'tool', n: 'Company-wide BI dashboards', cost: 14, run: 3, b: .06 }]
};
const enabOf = a => ENAB[a.kpiKey] || [];
function enabF(a) { let t = 0; (enabOf(a)).forEach(x => { if (x.k === 'tool' && a.tools && a.tools[x.id]) t += x.b; }); return 1 + Math.min(.45, (a.trainBonus || 0) + t) - (a.training ? .3 : 0); }
function toolRunCost() { let s = 0; SIM.agents.forEach(a => enabOf(a).forEach(x => { if (x.k === 'tool' && a.tools && a.tools[x.id]) s += x.run; })); return s; }
function buyEnab(a, id) {
  const x = enabOf(a).find(y => y.id === id); if (!x || !live(a)) return { ok: false, msg: 'Not available' }; if (SIM.fin.cash - x.cost < 300) return { ok: false, msg: 'Not enough cash headroom' };
  if (x.k === 'tool') { if (a.tools && a.tools[id]) return { ok: false, msg: 'Already in place' }; (a.tools || (a.tools = {}))[id] = SIM.min; } else { if (a.training) return { ok: false, msg: `${a.name} is already on a course` }; if ((a.trainBonus || 0) >= .3) return { ok: false, msg: `${a.name} has reached the training ceiling` }; a.training = { id, until: SIM.min + x.days * 1440 }; }
  finOneOff(`${x.k === 'tool' ? 'Tool' : 'Training'} for ${a.name}: ${x.n}`, x.cost); bump2('enable'); addXP(25, 'enablement'); eng(a, 3); remember(a, `The CEO invested in me: ${x.n}.`, 3, 1);
  toast(x.k === 'tool' ? '🛠' : '🎓', `${a.name}: ${x.n}`, x.k === 'tool' ? `Output +${Math.round(x.b * 100)}% · ${fmtK(x.cost)} + ${fmtK(x.run)}/month` : `On a ${x.days}-day course (output −30% meanwhile), then +${Math.round(x.b * 100)}% for good`); emit('life', x.k === 'tool' ? '🛠' : '🎓', `${a.name} gets ${x.n}`, [a.id], a.pos); return { ok: true };
}
function coach(a) { if (!live(a)) return { ok: false, msg: 'Not available' }; if (a.coachAt && SIM.min - a.coachAt < 4 * 1440) return { ok: false, msg: `Coached recently: try again in ${Math.ceil((4 * 1440 - (SIM.min - a.coachAt)) / 1440)} days` }; a.coachAt = SIM.min; eng(a, 6); mood(a, 'stress', -6); if ((a.coachN || 0) < 5) { a.coachN = (a.coachN || 0) + 1; a.trainBonus = (a.trainBonus || 0) + .01; } bump2('enable'); addXP(10, 'coaching'); remember(a, 'The CEO spent time coaching me.', 3, 1); toast('🤝', `Coached ${a.name}`, 'More engaged, a little sharper'); return { ok: true }; }
function enabTick() { SIM.agents.forEach(a => { if (a.training && SIM.min >= a.training.until) { const x = enabOf(a).find(y => y.id === a.training.id); a.trainBonus = (a.trainBonus || 0) + (x ? x.b : .05); a.training = null; toast('🎓', `${a.name} finished training`, `Output now ×${enabF(a).toFixed(2)}`); emit('life', '🎓', `${a.name} completed training and is sharper for it`, [a.id], a.pos); } }); }
const _om7 = orgMinute; orgMinute = function () { _om7(); if (!SIM.fin || SIM.over) return; if (Math.floor(SIM.min / 30) !== SIM._ln) { SIM._ln = Math.floor(SIM.min / 30); try { resolveInits(); proposeIdeas(); enabTick(); } catch (e) { console.warn(e); } } };
// ---- UI
function initsHTML() {
  const L = SIM.inits.slice(0, 6); if (!L.length) return `<h3>🚀 Investments in flight</h3><div class="card sm mut">None yet. Your leads will bring ideas to the 📥 Inbox every few days. Some will pay off and some won’t.</div>`;
  return `<h3>🚀 Investments &amp; initiatives</h3>` + L.map(x => { const a = SIM.byId[x.a], i = ideaOf(x.k, x.i); if (!a || !i) return ''; const left = Math.max(0, Math.ceil((x.end - SIM.min) / 1440)), pct = clamp((SIM.min - x.start) / (x.end - x.start) * 100, 0, 100);
    return `<div class="card"><div class="row"><span style="flex:1" class="sm"><b>${x.status === 'won' ? '✅' : x.status === 'lost' ? '📉' : '⏳'} ${esc(a.name)}: ${esc(i.t)}</b></span><span class="mut sm">${fmtK(x.cost)}${x.scale < 1 ? ' pilot' : ''}</span></div>${x.status === 'run' ? `<div class="bar"><i style="width:${pct}%"></i></div><div class="sm mut">${left} days left · ${Math.round(x.p * 100)}% chance · if it works: ${esc(i.up)}</div>` : `<div class="sm ${x.status === 'won' ? 'good' : 'bad'}">${esc(x.result || '')}</div>`}</div>`; }).join('');
}
function enableHTML() {
  const ranked = SIM.agents.filter(a => live(a) && !a.leaving), open = UI.enOpen;
  return `<h3>🎓 Enablement · make your people better</h3><div class="sm mut" style="margin-bottom:6px">Training and tools multiply how much each person moves their KPI, and how likely their ideas are to pay off. Tools cost a monthly fee; courses take them off the floor for a few days first.</div>` +
    ranked.map(a => { const f = enabF(a), isOpen = open === a.id, items = enabOf(a), tools = items.filter(x => x.k === 'tool' && a.tools && a.tools[x.id]).length;
      const head = `<div class="row" data-enopen="${a.id}" style="cursor:pointer"><img src="${a.def.portrait}" style="width:28px;height:28px"><span style="flex:1"><b>${a.name}</b> ${roleTag(a)}<br><span class="sm mut">${KPI_DEF[a.kpiKey].label} · ${tools} tool${tools === 1 ? '' : 's'}${a.training ? ' · 🎓 on a course' : ''}</span></span><b class="${f > 1.01 ? 'good' : ''}">×${f.toFixed(2)}</b><span class="mut">${isOpen ? '▾' : '▸'}</span></div>`;
      const body = isOpen ? '<div style="margin-top:6px;display:flex;flex-direction:column;gap:4px">' + items.map(x => { const own = x.k === 'tool' && a.tools && a.tools[x.id]; return `<button class="btn sm" style="text-align:left" data-en="${a.id}|${x.id}" ${own ? 'disabled' : ''}>${x.k === 'tool' ? '🛠' : '🎓'} ${esc(x.n)} · ${own ? '✓ in place' : `${fmtK(x.cost)}${x.run ? ' + ' + fmtK(x.run) + '/mo' : ' · ' + x.days + ' days'}`}<br><small class="mut">output +${Math.round(x.b * 100)}%</small></button>`; }).join('') + `<button class="btn sm" style="text-align:left" data-coach="${a.id}">🤝 CEO coaching session · free<br><small class="mut">engagement up, a small permanent gain (cooldown 4 days)</small></button></div>` : '';
      return `<div class="card">${head}${body}</div>`; }).join('');
}
UI.enOpen = null;
{ const _bc = UI.bodyClick; UI.bodyClick = function (e) {
    let t = e.target.closest('[data-en]'); if (t) { const [id, it] = t.dataset.en.split('|'), r = buyEnab(SIM.byId[id], it); if (!r.ok) toast('⚠️', 'Can’t do that', r.msg, 'bad'); this.renderTab(true); return; }
    t = e.target.closest('[data-coach]'); if (t) { const r = coach(SIM.byId[t.dataset.coach]); if (!r.ok) toast('⚠️', 'Can’t do that', r.msg, 'bad'); this.renderTab(true); return; }
    t = e.target.closest('[data-enopen]'); if (t) { this.enOpen = this.enOpen === t.dataset.enopen ? null : t.dataset.enopen; this.renderTab(true); return; }
    return _bc.call(this, e); }; }
ACH.push(['idea1', '💡', 'Backer', 'Approve your first initiative', g => (g.stats.ideas || 0) >= 1, 60], ['idea_w', '✅', 'It Paid Off', 'Have an initiative succeed', g => (g.stats.ideaWins || 0) >= 1, 100], ['idea_w3', '🎯', 'Good Judgement', 'Have 3 initiatives succeed', g => (g.stats.ideaWins || 0) >= 3, 200],
  ['enab1', '🎓', 'Mentor', 'Invest in enabling someone', g => (g.stats.enable || 0) >= 1, 60], ['enab6', '🛠', 'Toolsmith', 'Make 6 enablement investments', g => (g.stats.enable || 0) >= 6, 160], ['sharp', '⚡', 'Force Multiplier', 'Get anyone to output ×1.25', () => SIM.agents.some(a => enabF(a) >= 1.25), 200],
  ['cash_ok', '🏦', 'Safe Pair of Hands', 'Survive 3 paydays without dropping below £1m', () => SIM.day() >= 85 && SIM.fin.cash > 1000 && (SIM.fin.minCash === undefined || SIM.fin.minCash > 1000), 220]);
QPOOL.push({ id: 'ideaq', t: 'Back an idea from your leads (📥 Inbox)', key: 'ideas', goal: 1, xp: 45 }, { id: 'enabq', t: 'Invest in enabling someone (🏢 Org)', key: 'enable', goal: 1, xp: 40 });
{ const _ad = advice; advice = function () { const out = _ad(), add = (i, t, tab) => out.unshift({ i, t, tab }), F = SIM.fin;
    const w = SIM.agents.filter(a => live(a)).sort((x, y) => (SIM.kpi[x.kpiKey] ?? 60) - (SIM.kpi[y.kpiKey] ?? 60))[0]; if (w && enabF(w) < 1.05 && (SIM.kpi[w.kpiKey] ?? 60) < 80) add('🎓', `${w.name}'s ${KPI_DEF[w.kpiKey].label.toLowerCase()} is only ${Math.round(SIM.kpi[w.kpiKey])}%: enable them with tools or training`, 'org');
    if (F && F.ar !== undefined) { const P = cashProj(); if (P.proj < 1500) add('💷', `Cash heads to ${fmtK(P.proj)} in 30 days: ease spend or fund before payday (${P.dToPay} days)`, 'fin'); }
    return out.slice(0, 5); }; }
// autosave extras
{ const F2 = ['trainBonus', 'tools', 'training', 'ideaWin', 'ideaTot', 'coachAt', 'coachN', 'ideaAt', 'ideaSeen'];
  const _as = autosave; autosave = function () { const ok = _as(); if (ok) try { const S = JSON.parse(localStorage.getItem(SAVE_KEY)); S.inits = SIM.inits; S.ag2 = {}; SIM.agents.forEach(a => { const o = {}; F2.forEach(k => { if (a[k] !== undefined) o[k] = a[k]; }); S.ag2[a.id] = o; }); localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { } return ok; };
  const _ap = applySave; applySave = function (S) { _ap(S); SIM.inits = S.inits || []; Object.entries(S.ag2 || {}).forEach(([id, o]) => { const a = SIM.byId[id]; if (a) Object.assign(a, o); }); }; }
