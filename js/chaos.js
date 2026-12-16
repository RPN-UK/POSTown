// ===== Chaos: risk-and-reward campaigns, live incidents, market weather, underperformance, juice =====
const chance = p => Math.random() < p, pClamp = p => clamp(p, .05, .95);
const oddsTag = p => p >= .7 ? '🟢 good odds' : p >= .45 ? '🟡 risky' : '🔴 long shot';
const B_ = () => SIM.biz, day_ = () => SIM.day();

// ---- temporary modifiers (push = sales pull, churn = extra pts a month, arpu = revenue per customer)
function addMod(k, v, days, icon, label, kind) { const b = B_(); b.mods = (b.mods || []).filter(m => m.label !== label && SIM.min < m.until); b.mods.push({ k, v, until: SIM.min + days * 1440, icon, label, kind: kind || ((k === 'churn' ? v <= 0 : v >= 1) ? 'good' : 'bad') }); }
function modF(k) { let f = 1; ((B_() || {}).mods || []).forEach(m => { if (m.k === k && SIM.min < m.until) f *= m.v; }); return k === 'push' ? clamp(f * DF().push, .4, 3.5) : k === 'arpu' ? clamp(f, .75, 1.25) : f; }
function modA(k) { let s = k === 'churn' ? DF().churn : 0; ((B_() || {}).mods || []).forEach(m => { if (m.k === k && SIM.min < m.until) s += m.v; }); return s; }
const shareAdd = pts => shareRaw(() => { SIM.share = Math.max(1, SIM.share + pts); });   // rewards and losses land in full
const bonusCust = frac => shareRaw(() => { SIM.share += merchants() * frac / B_().market * 100; });
const crew = () => teamMorale().f, skillNow = () => clamp(((SIM.kpi.brand ?? 60) + (SIM.kpi.pipeline ?? 60)) / 200 + (crew() - 1) * .25 + prodLv() * .03, .2, .9);

// ---- sound (tiny synth, can be muted)
let SND = true; try { SND = localStorage.getItem('pt_snd') !== '0'; } catch (e) { }
let _ac = null;
function sfx(kind) { if (!SND) return; try { _ac = _ac || new (window.AudioContext || window.webkitAudioContext)(); if (_ac.state === 'suspended') _ac.resume();
  const seq = { alarm: [[440, .12], [330, .12], [440, .12], [330, .12]], win: [[523, .1], [659, .1], [784, .1], [1047, .22]], lose: [[300, .18], [220, .18], [160, .3]], coin: [[988, .06], [1319, .18]], blip: [[660, .06]] }[kind] || []; let t = _ac.currentTime;
  seq.forEach(([f, d]) => { const o = _ac.createOscillator(), g = _ac.createGain(); o.type = kind === 'lose' || kind === 'alarm' ? 'sawtooth' : 'square'; o.frequency.value = f; g.gain.setValueAtTime(.05, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g); g.connect(_ac.destination); o.start(t); o.stop(t + d); t += d; }); } catch (e) { } }

// ---- visual effects over the map
const fxo = document.createElement('div'); fxo.id = 'fxo'; document.body.appendChild(fxo);
function screenFx(kind, ms) { const d = document.createElement('div'); d.className = 'fx fx-' + kind; fxo.appendChild(d); setTimeout(() => d.remove(), ms || 2500); }
function persistFx(kind) { fxo.querySelectorAll('.fxp').forEach(x => x.remove()); if (!kind) return; const d = document.createElement('div'); d.className = 'fx fxp fx-' + kind + 'p'; fxo.appendChild(d); }
function confetti(n, set) { const E = set || ['🎉', '✨', '💷', '🪙', '⭐']; for (let i = 0; i < (n || 30); i++) { const s = document.createElement('span'); s.className = 'cf'; s.textContent = E[i % E.length]; s.style.left = Math.random() * 100 + '%'; s.style.animationDelay = Math.random() * .8 + 's'; s.style.fontSize = 14 + Math.random() * 16 + 'px'; fxo.appendChild(s); setTimeout(() => s.remove(), 3600); } }
function focusB(id) { const bd = BUILDINGS[id]; if (bd && UI.sc) UI.sc.jumpTo((bd.x + bd.w / 2) * TILE, (bd.y + bd.h / 2) * TILE + 30, 1.3); }
function headline(ic, text, big) { emit(big ? 'conflict' : 'work', ic, text, [], null, { big: !!big }); }

// ---- live incidents: real-time, visual, with risky responses
const ownerA = k => { const a = owner(k); return live(a) ? a : null; };
const INCS = [
  { id: 'fraud', ic: '🚨', t: 'Fraud attack on payments', kind: 'bad', fx: 'fraud', b: 'eng', days: 1.3, who: ['raj', 'dan'], w: () => day_() < 4 ? 0 : Math.max(.3, 1 + B_().pay * 3 - platLv() * .2),
    drain: () => 5 * (1 + merchants() / 20000), txt: 'A card-testing ring is hammering merchant terminals. Chargebacks are piling up by the hour.',
    opts: inc => { const raj = ownerA('platform'), p = pClamp(.35 + (SIM.kpi.platform ?? 60) / 200 + platLv() * .07 + (raj ? moraleF(raj) * .08 : 0)); return [
      { l: '🔒 Freeze payouts', c: 20, h: 'Stops it at once. Merchants will grumble.', run: () => { inc.lossF = .3; kpiAdd('nps', -3); addMod('churn', .3, 3, '🔒', 'Payout freeze grumbles'); return { t: 'The ring is locked out. Some merchants are annoyed.', ok: true }; } },
      { l: '🕵️ Fraud sweep (team)', c: 0, h: Math.round(p * 100) + '% clears it · fail costs more', run: () => { if (chance(p)) { inc.lossF = .4; kpiAdd('platform', 3); return { t: 'The team traced and shut down the ring.', ok: true }; } inc.lossF = 1.7; kpiAdd('nps', -4); return { t: 'The sweep missed them. Losses doubled.', ok: false }; } },
      { l: '🙈 Ride it out', c: 0, h: 'Free now, expensive later', def: true, run: () => { inc.lossF = 1.2; return { t: 'It burned itself out, but it hurt.', ok: false }; } }]; } },
  { id: 'outage', ic: '🔌', t: 'Payments outage', kind: 'bad', fx: 'outage', b: 'eng', days: 1, who: ['raj', 'omar'], w: () => day_() < 3 ? 0 : 1.2 + Math.max(0, (60 - (SIM.kpi.platform ?? 60)) / 25) - platLv() * .15,
    drain: () => Math.max(4, SIM.fin.rate.rev / 30 * .5), txt: 'Tills across the estate cannot take cards. Merchants are calling.',
    opts: inc => [{ l: '🛠 War room', c: 30, h: '85% fixed within the hour', run: () => { if (chance(.85)) { inc.lossF = .25; kpiAdd('platform', 6); return { t: 'Service restored fast.', ok: true }; } inc.lossF = .8; return { t: 'The fix took longer than hoped.', ok: false }; } },
      { l: '⚡ Fail over', c: 0, h: platLv() >= 2 ? 'Platform L2 makes this near-instant' : 'Needs Platform level 2', dis: platLv() < 2, run: () => { inc.lossF = .1; return { t: 'Failover kicked in. Most merchants never noticed.', ok: true }; } },
      { l: '⏳ Wait it out', c: 0, h: 'Merchants will remember', def: true, run: () => { inc.lossF = 1.2; kpiAdd('nps', -5); addMod('churn', 1.2, 4, '🔌', 'Outage fallout'); addMod('push', .8, 3, '🔌', 'Outage reputation'); return { t: 'It came back, but trust took a hit.', ok: false }; } }] },
  { id: 'viral', ic: '🔥', t: 'POStown goes viral', kind: 'good', fx: 'win', b: 'sales', days: 1.2, who: ['zoe', 'jack'], w: () => .8 + ((SIM.kpi.brand ?? 60) - 60) / 50,
    txt: 'A café owner’s post about switching to POStown is everywhere. Enquiries are flooding in.',
    opts: inc => { const risky = platLv() < 1; return [
      { l: '💰 Pour fuel on it', c: 40, h: '70% huge surge · 30% bots and backlash', run: () => { if (chance(.7)) { addMod('push', 3, 3, '🔥', 'Viral surge'); kpiAdd('brand', 8); confetti(40); return { t: 'Sign-ups tripled for days.', ok: true }; } kpiAdd('brand', -4); return { t: 'Half of it was bots. Money wasted.', ok: false }; } },
      { l: '📥 Capture the leads', c: 0, h: risky ? '30% the servers fall over' : 'Safe', run: () => { if (risky && chance(.3)) { setTimeout(() => startInc('outage'), 300); return { t: 'The traffic spike knocked the platform over!', ok: false }; } addMod('push', 1.8, 2, '🔥', 'Viral leads'); return { t: 'Steady stream of new merchants.', ok: true }; } },
      { l: '🤷 Let it ride', c: 0, h: 'Small bump', def: true, run: () => { addMod('push', 1.3, 1, '🔥', 'Viral leads'); return { t: 'A modest bump.', ok: true }; } }]; } },
  { id: 'rival', ic: '🦈', t: 'Titan POS slashes prices', kind: 'bad', fx: 'storm', b: 'sales', days: 1.5, who: ['jack', 'zoe'], w: () => .8 + SIM.share / 15,
    txt: 'Titan is advertising hardware at half price. Your pipeline is wobbling.',
    opts: inc => [{ l: '💸 Match the cuts', c: 0, h: 'Revenue per customer −8% for a week', run: () => { addMod('arpu', .92, 7, '💸', 'Matched Titan’s prices'); return { t: 'You held your ground, at a margin cost.', ok: true }; } },
      { l: '📣 Marketing blitz', c: 50, h: '55% holds ground · else sales −30%', run: () => { if (chance(.55)) { kpiAdd('brand', 5); return { t: 'Your campaign out-shouted Titan.', ok: true }; } addMod('push', .7, 4, '🦈', 'Titan price war'); return { t: 'Titan’s price won the week.', ok: false }; } },
      { l: '🧘 Hold price', c: 0, h: 'Sales −25% for 5 days', def: true, run: () => { addMod('push', .75, 5, '🦈', 'Titan price war'); kpiAdd('brand', 2); return { t: 'You kept margin; deals slipped away.', ok: false }; } }] },
  { id: 'chain', ic: '🏆', t: 'National chain wants a pitch', kind: 'good', fx: 'win', b: 'sales', days: 1.5, who: ['jack'], w: () => .9 + ((SIM.kpi.pipeline ?? 60) - 60) / 60,
    txt: 'A 120-site chain is choosing a till supplier this week. Big win, big competition.',
    opts: inc => { const jack = SIM.byId.jack, p = pClamp(.3 + (SIM.kpi.pipeline ?? 60) / 200 + (live(jack) ? moraleF(jack) * .1 : 0)); return [
      { l: '🎯 Best pitch', c: 25, h: Math.round(p * 100) + '% win · lose and the team is gutted', run: () => { if (chance(p)) { bonusCust(.04); addMod('arpu', 1.05, 14, '🏆', 'Chain contract'); confetti(40); return { t: 'You won the chain! A wave of new tills.', ok: true }; } if (live(jack)) { eng(jack, -8); mood(jack, 'stress', 12); } return { t: 'They went with a rival. Jack is gutted.', ok: false }; } },
      { l: '✂️ Underbid', c: 5, h: '75% win · lower revenue for 10 days', run: () => { if (chance(.75)) { bonusCust(.04); addMod('arpu', .95, 10, '✂️', 'Underbid chain'); return { t: 'Won on price. Thin margins.', ok: true }; } return { t: 'Even the discount lost.', ok: false }; } },
      { l: '🚫 Pass', c: 0, h: 'No risk, no reward', def: true, run: () => ({ t: 'You passed.', ok: true }) }]; } },
  { id: 'audit', ic: '🏛', t: 'Regulator audit', kind: 'bad', fx: 'storm', b: 'hq', days: 1.5, who: ['dan', 'ava'], w: () => day_() < 5 ? 0 : .6,
    txt: 'The financial regulator is auditing payments compliance with a week’s notice.',
    opts: inc => [{ l: '🧑‍⚖️ Hire advisers', c: 40, h: 'Safe', run: () => ({ t: 'A clean report.', ok: true }) },
      { l: '📝 Self-certify', c: 0, h: '60% fine · 40% £120k fine + brand hit', run: () => { if (chance(.6)) return { t: 'Passed without drama.', ok: true }; finOneOff('Regulator fine', 120); kpiAdd('brand', -6); return { t: 'You were fined £90k.', ok: false }; } },
      { l: '🙈 Delay', c: 0, h: 'Fine likely', def: true, run: () => { finOneOff('Regulator fine', 60); return { t: 'Late filing: £60k fine.', ok: false }; } }] },
  { id: 'breach', ic: '🛡️', t: 'Possible data breach', kind: 'bad', fx: 'fraud', b: 'eng', days: 1.2, who: ['raj'], w: () => day_() < 6 ? 0 : .5,
    txt: 'Security spotted odd access to merchant records. Disclose now or investigate first?',
    opts: inc => [{ l: '📢 Disclose now', c: 10, h: 'Honest, painful, trusted', run: () => { kpiAdd('nps', -3); kpiAdd('brand', 1); return { t: 'Merchants appreciated the honesty.', ok: true }; } },
      { l: '🤫 Contain quietly', c: 0, h: '50% nothing · 50% it leaks', def: true, run: () => { if (chance(.5)) return { t: 'It was a false alarm.', ok: true }; kpiAdd('brand', -12); addMod('churn', 1, 8, '🛡️', 'Breach leak'); return { t: 'It leaked. The press are not kind.', ok: false }; } },
      { l: '🐛 Bug bounty', c: 45, h: 'Platform +4, safe', run: () => { kpiAdd('platform', 4); return { t: 'Researchers found and fixed the hole.', ok: true }; } }] },
  { id: 'supply', ic: '📦', t: 'Hardware shipment delayed', kind: 'bad', fx: 'storm', b: 'sales', days: 1.2, who: ['jack'], w: () => .7,
    txt: 'A port strike has stranded your next batch of terminals. New sign-ups can’t go live.',
    opts: inc => [{ l: '✈️ Air-freight', c: 35, h: 'Fixes it', run: () => ({ t: 'Terminals arrived by air.', ok: true }) },
      { l: '📞 Apologise & wait', c: 0, h: 'Sales −20% for 4 days', def: true, run: () => { addMod('push', .8, 4, '📦', 'Stock shortage'); return { t: 'Merchants waited, mostly.', ok: false }; } }] },
  { id: 'investor', ic: '🤝', t: 'Investor wants a coffee', kind: 'good', fx: 'win', b: 'hq', days: 1.5, who: ['dan', 'ava'], w: () => day_() < 6 ? 0 : .6,
    txt: 'An angel with deep pockets heard about your growth. A little charm could land a cheque.',
    opts: inc => [{ l: '☕ Take the meeting', c: 0, h: '40% a £300k cheque · else wasted time', run: () => { if (chance(.4)) { SIM.fin.cash += 300; SIM.fin.ledger.unshift({ min: SIM.min, label: 'Angel cheque', amt: -300 }); confetti(30); return { t: 'She wrote a £300k cheque.', ok: true }; } SIM.agents.forEach(a => { if (live(a) && (a.id === 'dan' || a.id === 'ava')) eng(a, -4); }); return { t: 'Polite interest. No cheque, and a wasted day.', ok: false }; } },
      { l: '🚫 Too busy', c: 0, h: 'Nothing happens', def: true, run: () => ({ t: 'You stayed focused.', ok: true }) }] },
  { id: 'burnout', ic: '🥵', t: 'Team burnout warning', kind: 'bad', fx: 'storm', b: 'hq', days: 1.2, who: ['helen'], w: () => .35 + Math.max(0, (68 - teamMorale().e) / 25),
    txt: 'Helen says the team is exhausted. Output is slipping.',
    opts: inc => [{ l: '🏖 Team day off', c: 15, h: 'Morale up, one slow day', run: () => { SIM.agents.forEach(a => { if (live(a)) { eng(a, 10); mood(a, 'stress', -20); } }); addMod('push', .9, 1, '🏖', 'Day off'); return { t: 'Everyone came back brighter.', ok: true }; } },
      { l: '🍕 Pizza and thanks', c: 2, h: 'Small boost', run: () => { SIM.agents.forEach(a => { if (live(a)) { eng(a, 4); mood(a, 'stress', -6); } }); return { t: 'Pizza helped a bit.', ok: true }; } },
      { l: '💪 Push through', c: 0, h: 'Morale drops further', def: true, run: () => { SIM.agents.forEach(a => { if (live(a)) { eng(a, -6); mood(a, 'stress', 10); } }); return { t: 'They pushed through. They won’t forget.', ok: false }; } }] },
  { id: 'hack', ic: '💡', t: 'Hackathon proposed', kind: 'good', fx: 'win', b: 'eng', days: 1.5, who: ['mia', 'raj'], w: () => .6,
    txt: 'Mia and Raj want a 24-hour hackathon. It could ship something great, or fizzle.',
    opts: inc => [{ l: '🚀 Run it', c: 10, h: '70% ships big · 30% fizzles', run: () => { if (chance(.7)) { B_().ax = Math.min(CORE.AXMAX, (B_().ax || 1) + .03); kpiAdd('product', 6); confetti(30); return { t: 'The hackathon shipped a hit feature.', ok: true }; } return { t: 'Fun, but nothing shippable.', ok: false }; } },
      { l: '🙅 Skip', c: 0, h: '', def: true, run: () => ({ t: 'Back to the roadmap.', ok: true }) }] },
  { id: 'storm', ic: '⛈', t: 'Storm knocks out the power', kind: 'bad', fx: 'storm', b: 'hq', days: 1, who: ['ava'], w: () => .6, start: () => { SIM.weather.rain = true; SIM.weather.until = SIM.min + 1440; },
    txt: 'A violent storm has cut power to the offices. Screens are dark.',
    opts: inc => [{ l: '🔋 Fire up generators', c: 15, h: 'Work carries on', run: () => ({ t: 'The generators held.', ok: true }) },
      { l: '🏠 Work from home', c: 0, h: 'Sales −15% for 2 days', def: true, run: () => { addMod('push', .85, 2, '⛈', 'Storm disruption'); return { t: 'Slow, but everyone stayed safe.', ok: false }; } }] }
];
function startInc(id) {
  const b = B_(), D = INCS.find(x => x.id === id); if (!b || !D || b.inc) return; const inc = { id, start: SIM.min, until: SIM.min + D.days * 1440, lost: 0, drain: D.drain ? D.drain() : 0, lossF: 1 }; b.inc = inc; D.start && D.start(inc);
  focusB(D.b || 'hq'); persistFx(D.kind === 'good' ? null : D.fx); if (D.kind === 'good') { screenFx('win', 2500); sfx('win'); } else { sfx('alarm'); }
  (D.who || []).forEach(i => { const a = SIM.byId[i]; if (live(a)) { emote(a, 'excl'); if (D.kind === 'bad') mood(a, 'stress', 10); } }); headline(D.ic, D.t, D.kind === 'bad'); toast(D.ic, D.t, 'Respond in the panel over the map', D.kind === 'bad' ? 'bad' : 'big'); renderInc(true);
}
function resolveInc(i, force) {
  const b = B_(), inc = b && b.inc; if (!inc) return; const D = INCS.find(x => x.id === inc.id); let os = D.opts(inc), o = os[i];
  if (force && (!o || o.dis || (o.c && SIM.fin.cash < o.c + 100))) o = os.find(x => !x.dis && !x.c) || os.find(x => !x.dis) || o;
  if (!o || o.dis) { if (force) { b.inc = null; persistFx(null); renderInc(true); } return; }
  if (!force && o.c && SIM.fin.cash < o.c + 100) { toast("⚠️", "Not enough cash", "Pick a cheaper response", "bad"); return; }
  if (force && o.c && SIM.fin.cash < o.c + 100) o = { ...o, c: 0 };
  if (o.c) finOneOff(D.t + ': ' + o.l.replace(/^\S+\s/, ''), o.c); const r = o.run() || { t: '', ok: true }; const loss = Math.round(inc.lost * inc.lossF); if (loss > 0) finOneOff(D.t + ' losses', loss);
  b.inc = null; b.nextInc = SIM.min + 1440 * (.6 + Math.random() * 1.3) * 1.6 / Math.max(.6, (SIM.chaos || 1.6) * DF().chaos); r.ok ? (b.incOk = (b.incOk || 0) + 1) : (b.incBad = (b.incBad || 0) + 1); persistFx(null); (r.ok ? (sfx('win'), screenFx('win', 1800)) : sfx('lose')); toast(r.ok ? '✅' : '💥', D.t, r.t + (loss > 0 ? ` Losses ${fmtK(loss)}.` : ''), r.ok ? 'big' : 'bad');
  headline(r.ok ? '✅' : '💥', `${D.t}: ${r.t}${loss > 0 ? ' Losses ' + fmtK(loss) + '.' : ''}`, !r.ok); addXP(r.ok ? 40 : 15, r.ok ? 'handled a crisis' : 'survived a crisis'); b.incN = (b.incN || 0) + 1; renderInc(true);
}
function incTick() {
  const b = B_(); if (!b || !b.build || SIM.over) return;
  if (b.inc) { const inc = b.inc, D = INCS.find(x => x.id === inc.id); inc.lost += inc.drain / 1440; if (SIM.min >= inc.until) { const opts = D.opts(inc), i = Math.max(0, opts.findIndex(o => o.def)); resolveInc(i, true); } return; }
  if (b.nextInc === undefined || b.nextInc === null) b.nextInc = SIM.min + 1440 * 1.1;
  if (SIM.min >= b.nextInc) { const W = INCS.map(D => [D, Math.max(0, D.w())]), tot = W.reduce((s, x) => s + x[1], 0); if (tot > 0) { let r = Math.random() * tot, pick = W[0][0]; for (const [D, w] of W) { r -= w; if (r <= 0) { pick = D; break; } } startInc(pick.id); }
    b.nextInc = SIM.min + 1440 * (.35 + Math.random() * .9) * 1.6 / Math.max(.6, (SIM.chaos || 1.6) * DF().chaos); }
}
// incident card over the map
const incEl = document.createElement('div'); incEl.id = 'inc'; document.body.appendChild(incEl);
function renderInc(force) {
  const b = B_(), inc = b && b.inc; if (!inc) { if (incEl._h) { incEl.innerHTML = ''; incEl.style.display = 'none'; incEl._h = ''; } return; } const D = INCS.find(x => x.id === inc.id), left = Math.max(0, inc.until - SIM.min), pct = left / (D.days * 1440) * 100;
  const h = `<div class="ih ${D.kind}"><span class="ii">${D.ic}</span><div style="flex:1"><b>${D.t}</b><div class="sm">${esc(D.txt)}</div></div></div><div class="ib"><i style="width:${pct}%"></i></div>${inc.drain ? `<div class="sm il">Losing about ${fmtK(inc.drain)}/day · so far <b>${fmtK(inc.lost)}</b></div>` : ''}<div class="io">${D.opts(inc).map((o, i) => `<button class="btn ${o.def ? '' : 'on'}" data-io="${i}" ${o.dis ? 'disabled' : ''} title="${esc(o.h || '')}">${o.l}${o.c ? ` · ${fmtK(o.c)}` : ''}<small>${esc(o.h || '')}</small></button>`).join('')}</div>`;
  if (incEl._h !== h || force) { incEl.innerHTML = h; incEl._h = h; incEl.style.display = 'block'; }
}
incEl.onclick = e => { const t = e.target.closest('[data-io]'); if (t) resolveInc(+t.dataset.io); };
setInterval(() => { try { renderInc(); } catch (e) { } }, 600);

// ---- campaigns: spend to surge, but outcomes are rolled
const CAMPS = [
  { id: 'promo', ic: '📣', n: 'Free-hardware promo', c: 60, d: 3, cd: 5, risk: 'Some sign-ups are low quality and leave again', odds: () => pClamp(.55 + skillNow() * .3), start: () => addMod('push', 1.6, 3, '📣', 'Promo running'),
    end: p => { if (chance(p)) { bonusCust(.02); confetti(20); return { t: 'Great sign-ups. A clean bonus of new merchants.', ok: true }; } kpiAdd('nps', -3); addMod('churn', 1.2, 10, '📣', 'Junk sign-ups leaving'); return { t: 'Many sign-ups were low quality and are already leaving.', ok: false }; } },
  { id: 'blitz', ic: '💸', n: 'Price-cut blitz', c: 60, d: 4, cd: 6, risk: 'Cheap deals attract fraudsters; revenue per customer dips', odds: () => pClamp(.5 + skillNow() * .2), start: () => { addMod('push', 2.3, 4, '💸', 'Price blitz'); addMod('arpu', .9, 11, '💸', 'Discounted deals'); },
    end: p => { if (chance(.25 + B_().pay * .3)) { if (!B_().inc) setTimeout(() => startInc('fraud'), 400); return { t: 'The discounts drew a fraud ring!', ok: false }; } return { t: 'Volume up, margins down, no nasty surprises.', ok: true }; } },
  { id: 'viral', ic: '🎬', n: 'Influencer push', c: 80, d: 3, cd: 6, risk: 'Could go viral, flop or backfire', odds: () => pClamp(.3 + (SIM.kpi.brand ?? 60) / 300 + skillNow() * .15), start: () => addMod('push', 1.15, 3, '🎬', 'Influencers posting'),
    end: p => { const r = Math.random(); if (r < p) { addMod('push', 3.5, 2.5, '🎬', 'Going viral'); kpiAdd('brand', 8); confetti(40); return { t: 'It went viral! Sign-ups are exploding.', ok: true }; } if (r < p + .3) { addMod('push', 1.2, 1, '🎬', 'Mild buzz'); return { t: 'A mild buzz. Nothing special.', ok: true }; } kpiAdd('brand', -8); addMod('churn', .9, 8, '🎬', 'Backlash'); shareRaw(() => { SIM.share -= merchants() * .01 / B_().market * 100; }); return { t: 'The influencer was a disaster. Backlash lost you customers.', ok: false }; } },
  { id: 'reseller', ic: '🤝', n: 'Reseller programme', c: 120, d: 8, cd: 12, risk: 'Slow, steady, low risk', odds: () => pClamp(.8 + skillNow() * .1), start: () => addMod('push', 1.1, 8, '🤝', 'Reseller onboarding'),
    end: p => { if (chance(p)) { addMod('push', 1.35, 20, '🤝', 'Reseller channel'); kpiAdd('nps', 2); return { t: 'A new sales channel is live for weeks.', ok: true }; } finOneOff('Channel dispute', 30); return { t: 'A channel conflict cost you £30k.', ok: false }; } },
  { id: 'chain', ic: '🏆', n: 'Enterprise chain pitch', c: 150, d: 5, cd: 8, risk: 'Win big or lose the lot', odds: () => pClamp(.3 + skillNow() * .4), start: () => { },
    end: p => { if (chance(p)) { bonusCust(.04); addMod('arpu', 1.06, 14, '🏆', 'Chain contract'); confetti(40); return { t: 'You won the chain: a big wave of new tills.', ok: true }; } ['jack', 'zoe'].forEach(i => { const a = SIM.byId[i]; if (live(a)) { eng(a, -6); mood(a, 'stress', 10); } }); return { t: 'They picked a rival. The sales team is gutted.', ok: false }; } }
];
function launchCamp(id) {
  const b = B_(), C = CAMPS.find(x => x.id === id), F = SIM.fin; b.camp = (b.camp || []).filter(x => SIM.min < x.until); b.campCd = b.campCd || {};
  if (b.camp.some(x => x.id === id)) return { ok: false, msg: 'Already running' }; if ((b.campCd[id] || 0) > SIM.min) return { ok: false, msg: `Cooling down for ${Math.ceil(((b.campCd[id] || 0) - SIM.min) / 1440)} more days` }; if (b.camp.length >= 2) return { ok: false, msg: 'Two campaigns at a time is the limit' }; if (F.cash < C.c + 200) return { ok: false, msg: 'Not enough cash headroom' };
  finOneOff('Campaign: ' + C.n, C.c); b.camp.push({ id, start: SIM.min, until: SIM.min + C.d * 1440, p: C.odds() }); b.campCd[id] = SIM.min + C.cd * 1440; C.start(); addXP(15, 'launched a campaign'); sfx('blip'); toast(C.ic, C.n + ' launched', `${C.d} days · ${oddsTag(C.odds())}`); return { ok: true };
}
function campTick() { const b = B_(); if (!b || !b.camp || !b.camp.length) return; b.camp.forEach(x => { if (!x.done && SIM.min >= x.until) { x.done = true; const C = CAMPS.find(c => c.id === x.id), r = C.end(x.p) || { t: '', ok: true };
  toast(r.ok ? '🎉' : '💥', C.n + (r.ok ? ' paid off' : ' backfired'), r.t, r.ok ? 'big' : 'bad'); sfx(r.ok ? 'win' : 'lose'); r.ok ? screenFx('win', 1800) : screenFx('fraud', 1500); headline(r.ok ? '🎉' : '💥', `${C.n}: ${r.t}`, !r.ok); addXP(r.ok ? 35 : 10, 'campaign result'); } }); b.camp = b.camp.filter(x => !x.done); }

// ---- market weather and daily luck
const MKTW = [{ id: 'steady', ic: '🌤', n: 'Steady market', w: 3, push: 1, churn: 0, arpu: 1 }, { id: 'boom', ic: '📈', n: 'Boom', w: 1.5, push: 1.3, churn: -.2, arpu: 1 }, { id: 'slump', ic: '📉', n: 'Slump', w: 1.5, push: .75, churn: .4, arpu: 1 },
  { id: 'season', ic: '🎄', n: 'Seasonal rush', w: 1, push: 1.4, churn: 0, arpu: 1.04 }, { id: 'hype', ic: '🧠', n: 'Tech hype', w: 1, push: 1.15, churn: 0, arpu: 1.06 }, { id: 'crack', ic: '🏛', n: 'Regulation crackdown', w: 1, push: .9, churn: .2, arpu: .97 },
  { id: 'war', ic: '⚔️', n: 'Price war', w: 1, push: .8, churn: .3, arpu: 1 }, { id: 'payboom', ic: '💳', n: 'Payments boom', w: 1, push: 1, churn: 0, arpu: 1.08 }];
function weatherRoll() { const b = B_(); if (!b || (b.mw && SIM.min < b.mw.until)) return; const tot = MKTW.reduce((s, x) => s + x.w, 0); let r = Math.random() * tot, m = MKTW[0]; for (const x of MKTW) { r -= x.w; if (r <= 0) { m = x; break; } } const days = 3 + Math.floor(Math.random() * 5);
  b.mods = (b.mods || []).filter(x => !String(x.label).startsWith('Market:')); b.mw = { id: m.id, until: SIM.min + days * 1440 }; if (m.push !== 1) addMod('push', m.push, days, m.ic, 'Market: ' + m.n); if (m.churn) addMod('churn', m.churn, days, m.ic, 'Market: ' + m.n + ' churn'); if (m.arpu !== 1) addMod('arpu', m.arpu, days, m.ic, 'Market: ' + m.n + ' pricing');
  if (m.id !== 'steady') { headline(m.ic, `Market: ${m.n} for about ${days} days`, m.push < 1 || m.churn > 0); toast(m.ic, m.n, `For about ${days} days`, m.push < 1 ? 'bad' : ''); } }
function statusChips() { const b = B_(); if (!b || !b.build) return ''; const out = [], mw = b.mw && MKTW.find(x => x.id === b.mw.id), dl = u => Math.max(0, (u - SIM.min) / 1440);
  if (mw) out.push(`<span title="Market conditions change every few days"><em class="${mw.push < 1 ? 'dn' : mw.push > 1 ? 'up' : ''}">${mw.ic} ${mw.n}</em> ${dl(b.mw.until).toFixed(0)}d</span>`);
  (b.mods || []).filter(m => SIM.min < m.until && !String(m.label).startsWith('Market:')).slice(0, 3).forEach(m => out.push(`<span title="${esc(m.label)}"><em class="${m.kind === 'good' ? 'up' : 'dn'}">${m.icon} ${esc(m.label)}</em> ${dl(m.until).toFixed(0)}d</span>`));
  if ((b.luck || 1) > 1.1) out.push('<span><em class="up">🍀 lucky streak</em></span>'); else if ((b.luck || 1) < .92) out.push('<span><em class="dn">🌧 slow patch</em></span>'); return out.join(''); }
function nowHTML() { const b = B_(); if (!b) return ''; const rows = [], dl = u => Math.max(0, (u - SIM.min) / 1440).toFixed(1);
  const mw = b.mw && MKTW.find(x => x.id === b.mw.id); if (mw) rows.push(`<div class="row sm"><span>${mw.ic}</span><b style="flex:1">${mw.n}</b><span class="mut">${dl(b.mw.until)}d</span></div>`);
  (b.mods || []).filter(m => SIM.min < m.until && !String(m.label).startsWith('Market:')).forEach(m => rows.push(`<div class="row sm"><span>${m.icon}</span><span style="flex:1" class="${m.kind === 'good' ? 'up' : 'dn'}">${esc(m.label)}: ${m.k === 'churn' ? (m.v > 0 ? '+' : '') + m.v.toFixed(1) + ' pts churn' : m.k === 'push' ? 'sales ×' + m.v.toFixed(2) : 'revenue ×' + m.v.toFixed(2)}</span><span class="mut">${dl(m.until)}d</span></div>`));
  return rows.length ? `<div class="card now"><div class="sm mut" style="margin-bottom:3px">Happening now</div>${rows.join('')}</div>` : ''; }
function campHTML() { const b = B_(); const act = (b.camp || []).filter(x => SIM.min < x.until); const cd = b.campCd || {};
  return `<div class="sm" style="margin:8px 0 4px"><b>🎲 Campaigns</b> <span class="mut">spend to surge, but results are rolled</span></div>` + CAMPS.map(C => { const a = act.find(x => x.id === C.id), left = (cd[C.id] || 0) - SIM.min, p = C.odds();
    if (a) return `<div class="camp on"><span class="ci">${C.ic}</span><div style="flex:1"><b>${C.n}</b><div class="bar"><i style="width:${(1 - (a.until - SIM.min) / (C.d * 1440)) * 100}%"></i></div></div><span class="sm mut">${((a.until - SIM.min) / 1440).toFixed(1)}d</span></div>`;
    const dis = left > 0 || SIM.fin.cash < C.c + 200 || act.length >= 2; return `<div class="camp"><span class="ci">${C.ic}</span><div style="flex:1"><b>${C.n}</b><div class="sm mut">${oddsTag(p)} · ${C.d}d · ${esc(C.risk)}</div></div><button class="btn sm" data-camp="${C.id}" ${dis ? 'disabled' : ''}>${left > 0 ? Math.ceil(left / 1440) + 'd' : fmtK(C.c)}</button></div>`; }).join(''); }

// ---- underperformance: spot it, then choose
function watchList() { return SIM.agents.filter(a => live(a) && (a.flags.watch || a.pip)); }
function underAct(kind, a) { if (!live(a)) return 'They are no longer here.'; const D = SIM.day();
  if (kind === 'coach') { finOneOff('Coaching: ' + a.name, 8); a.flags.low = 0; if (chance(.6)) { eng(a, 14); mood(a, 'stress', -10); a.trainBonus = (a.trainBonus || 0) + .02; a.flags.watch = false; remember(a, 'The CEO backed me and I feel back on form.', 4, 1); return `${a.name} responded well and is back on form.`; } eng(a, 4); return `${a.name} appreciated it, but little changed.`; }
  if (kind === 'pip') { a.pip = { until: SIM.min + 10 * 1440 }; a.fire = SIM.min + 10 * 1440; mood(a, 'stress', 10); remember(a, 'I was put on a ten-day improvement plan.', 5, -1); return `${a.name} is on a 10-day improvement plan.`; }
  if (kind === 'break') { eng(a, 9); mood(a, 'stress', -18); a.flags.low = 0; a.flags.watch = false; remember(a, 'I was given lighter duties to recover.', 4, 1); return `${a.name} gets lighter duties to recover.`; }
  if (kind === 'fire') { fireAgent(a, { why: 'underperformance' }); SIM.agents.forEach(o => { if (live(o) && o !== a) { eng(o, -2); mood(o, 'stress', 3); } }); if (chance(.2)) { finOneOff('Tribunal claim', 40); return 'Let go. A tribunal claim cost £40k.'; } return 'Let go. The rest of the team felt it.'; } return ''; }
function pipTick() { SIM.agents.forEach(a => { if (a.pip && SIM.min >= a.pip.until) { a.pip = null; a.flags.watch = false; a.flags.low = 0; const r = Math.random();
  if (r < .55) { eng(a, 15); mood(a, 'stress', -10); a.skill = (a.skill || 1) + .05; toast('📈', `${a.name} turned it around`, 'Improvement plan completed', 'big'); headline('📈', `${a.name} completed their improvement plan and is back on form`); }
  else if (r < .8) { toast('📉', `${a.name} resigned`, 'They left during the improvement plan', 'bad'); fireAgent(a, { resign: true, why: 'resigned during an improvement plan' }); } else { eng(a, -3); a.flags.watch = true; toast('😕', `${a.name} didn’t improve`, 'Decide what next', 'bad'); } } }); }
function watchCheck() { const d = SIM.day(); SIM.agents.forEach(a => { if (!live(a) || a.pip || (a.def.hired && rampOf(a) < .8)) return; const k = SIM.kpi[a.kpiKey] ?? 60, bad = moraleF(a) < .62 || k < 40; a.flags.low = bad ? (a.flags.low || 0) + 1 : 0; if (a.flags.low >= 2) a.flags.watch = true; else if (!bad) a.flags.watch = false; });
  if (d - (SIM.flags.lastUnder || 0) >= 2) { const a = SIM.agents.find(x => live(x) && x.flags.watch && !x.pip && !SIM.decisions.some(q => q.status === 'open' && q.kind === 'under' && q.data.a === x.id)); if (a) { SIM.flags.lastUnder = d; addDecision('under', { a: a.id }); } } }
DK.under = { icon: '📉', from: d => d.a, title: d => `${nm(d.a)} is underperforming`,
  body: d => { const a = SIM.byId[d.a]; return a ? `Output ×${moraleF(a).toFixed(2)}, ${KPI_DEF[a.kpiKey].label} ${Math.round(SIM.kpi[a.kpiKey] ?? 60)}, mood ${moodName(a)}. Their slump is dragging their area down.` : ''; },
  opts: d => { const a = SIM.byId[d.a]; return [{ label: 'Coach them', hint: '£8k · 60% gets them back on form', run: () => underAct('coach', a) }, { label: 'Improvement plan', hint: '10 days: 55% turn around · 25% resign', run: () => underAct('pip', a) },
    { label: 'Lighter duties', hint: 'Recover: morale up, no cost', run: () => underAct('break', a) }, { label: 'Let them go', hint: 'Severance, team shaken, 20% tribunal', run: () => underAct('fire', a) }]; },
  expire: d => { const a = SIM.byId[d.a]; if (live(a)) { eng(a, -4); SIM.agents.forEach(o => { if (live(o) && o !== a) eng(o, -1); }); } } };
function watchHTML() { const L = watchList(); if (!L.length) return ''; return `<h3>⚠️ Needs attention</h3>` + L.map(a => `<div class="card" style="border-color:#ff9a7a"><div class="person" data-sel="${a.id}" style="cursor:pointer;padding:0"><img src="${a.def.portrait}" style="width:36px;height:36px"><div style="flex:1;min-width:0"><div class="n"><a data-sel="${a.id}" style="cursor:pointer">${esc(a.name)}</a> ${roleTag(a)}</div><div class="a">${a.pip ? '📝 improvement plan · ' + ((a.pip.until - SIM.min) / 1440).toFixed(0) + 'd left' : 'Output ×' + moraleF(a).toFixed(2) + ' · ' + KPI_DEF[a.kpiKey].label + ' ' + Math.round(SIM.kpi[a.kpiKey] ?? 60) + ' · ' + moodName(a)}</div></div></div>
    <div class="row" style="flex-wrap:wrap;gap:5px;margin-top:6px"><button class="btn sm" data-wl="coach" data-id="${a.id}">🎓 Coach · £8k</button>${a.pip ? '' : `<button class="btn sm" data-wl="pip" data-id="${a.id}">📝 Plan</button>`}<button class="btn sm" data-wl="break" data-id="${a.id}">🏖 Lighter duties</button><button class="btn sm" data-fire="${a.id}">🔥 Fire</button></div></div>`).join(''); }

// ---- hooks
{ const _om = orgMinute; orgMinute = function () { _om(); try { incTick(); campTick(); } catch (e) { console.warn(e); } }; }
{ const _od = orgDaily; orgDaily = function () { _od(); const b = B_(); if (!b || !b.build) return; try { weatherRoll(); b.luck = clamp((b.luck || 1) * .6 + (.78 + Math.random() * .5) * .4, .8, 1.25); watchCheck(); pipTick(); } catch (e) { console.warn(e); } }; }
{ const _bc = UI.bodyClick; UI.bodyClick = function (e) { let t = e.target.closest('[data-camp]'); if (t) { const r = launchCamp(t.dataset.camp); if (!r.ok) toast('⚠️', 'Can’t do that yet', r.msg, 'bad'); this.renderTab(true); return; }
  t = e.target.closest('[data-wl]'); if (t) { const a = SIM.byId[t.dataset.id], r = underAct(t.dataset.wl, a); toast('📋', a ? a.name : '', r); this.renderTab(true); return; } return _bc.call(this, e); }; }
// mute toggle in the menu
{ const g = document.querySelector('#top .grp:not(#speed)'); if (g) { const bt = document.createElement('button'); bt.className = 'btn'; bt.id = 'bSnd'; bt.textContent = SND ? '🔊 Sound' : '🔇 Muted'; bt.onclick = () => { SND = !SND; try { localStorage.setItem('pt_snd', SND ? '1' : '0'); } catch (e) { } bt.textContent = SND ? '🔊 Sound' : '🔇 Muted'; if (SND) sfx('blip'); }; g.appendChild(bt); } }

// ---- legendary one-in-a-while events
INCS.push(
  { id: 'unicorn', ic: '🦄', t: 'A giant wants to buy you', kind: 'good', fx: 'win', b: 'hq', days: 2, who: ['ava', 'dan'], w: () => day_() < 20 || SIM.share < 12 ? 0 : .35,
    txt: 'A global payments giant has made an offer. Sell, or hold out for more?',
    opts: inc => { const val = Math.round(merchants() * (typeof arpuNow === 'function' ? arpuNow() : 90) * 12 * 3 / 1000) ; return [
      { l: '🤝 Counter for more money', c: 0, h: '50% £2m investment · 50% they walk', run: () => { if (chance(.5)) { SIM.fin.cash += 2000; SIM.fin.ledger.unshift({ min: SIM.min, label: 'Strategic investment', amt: -2000 }); confetti(50); return { t: 'They invested £2m for a stake and a partnership.', ok: true }; } kpiAdd('brand', -2); return { t: 'They walked away.', ok: false }; } },
      { l: '💰 Sell the company', c: 0, h: 'Ends the game with an exit score', run: () => { setTimeout(() => endRun('exit', val), 200); return { t: 'You took the deal.', ok: true }; } },
      { l: '🙅 No thanks', c: 0, h: 'Keep building', def: true, run: () => { kpiAdd('brand', 2); return { t: 'You stayed independent.', ok: true }; } }]; } },
  { id: 'govt', ic: '🏛', t: 'Government contract tender', kind: 'good', fx: 'win', b: 'sales', days: 1.5, who: ['jack', 'ava'], w: () => day_() < 12 ? 0 : .3,
    txt: 'A public-sector framework deal is out to tender. Paperwork-heavy, but it pays for years.',
    opts: inc => { const p = pClamp(.3 + skillNow() * .5); return [
      { l: '📑 Bid properly', c: 40, h: Math.round(p * 100) + '% win · permanent revenue lift', run: () => { if (chance(p)) { B_().ax = Math.min(CORE.AXMAX, (B_().ax || 1) + .06); bonusCust(.02); confetti(40); return { t: 'You won the framework. Revenue per customer is up for good.', ok: true }; } return { t: 'A rival took it.', ok: false }; } },
      { l: '🚫 Skip', c: 0, h: '', def: true, run: () => ({ t: 'Skipped.', ok: true }) }]; } },
  { id: 'rivalfail', ic: '💥', t: 'A rival collapses', kind: 'good', fx: 'win', b: 'sales', days: 1.5, who: ['jack', 'zoe'], w: () => day_() < 15 ? 0 : .3,
    txt: 'One of your rivals has run out of cash. Their merchants are up for grabs.',
    opts: inc => [{ l: '🏃 Grab their customers', c: 50, h: '70% a big haul · 30% slow trickle', run: () => { const C = SIM.comps.filter(c => c.share > 2).sort((a, b) => a.share - b.share)[0]; if (chance(.7)) { const t = Math.min(C ? C.share * .5 : 1, 2.5); if (C) C.share -= t; shareRaw(() => { SIM.share += t * .7; }); confetti(40); return { t: `You took about ${t.toFixed(1)} points of their market.`, ok: true }; } addMod('push', 1.4, 3, '💥', 'Rival fallout'); return { t: 'Customers drifted over slowly.', ok: true }; } },
      { l: '😎 Watch', c: 0, h: '', def: true, run: () => { addMod('push', 1.2, 2, '💥', 'Rival fallout'); return { t: 'A few merchants came over.', ok: true }; } }] }
);

// ---- quick plays: cheap tactical levers with cooldowns
const PLAYS = [
  { id: 'lead', ic: '☎️', n: 'Hot lead: call now', c: 20, cd: 3, h: 'About 80-180 new customers today', run: () => { const n = Math.round(80 + Math.random() * 100); bonusCust(n / merchants()); sfx('coin'); screenFx('win', 1200); return `Closed ${n} new customers.`; } },
  { id: 'keep', ic: '🛟', n: 'Retention push', c: 15, cd: 4, h: 'Churn −2.5 pts for 6 days', run: () => { addMod('churn', -2.5, 6, '🛟', 'Retention push'); return 'Churn is down for the next 6 days.'; } },
  { id: 'fix', ic: '🛠', n: 'Bug-fix sprint', c: 20, cd: 5, h: 'Platform +5, fewer outages', run: () => { kpiAdd('platform', 5); return 'The engineers cleared the backlog.'; } }
];
function playPlay(id) { const b = B_(), P = PLAYS.find(x => x.id === id); b.playCd = b.playCd || {}; if ((b.playCd[id] || 0) > SIM.min) return toast('⏳', 'Cooling down', P.n, 'bad'); if (SIM.fin.cash < P.c + 200) return toast('⚠️', 'Not enough cash', '', 'bad');
  finOneOff('Quick play: ' + P.n, P.c); b.playCd[id] = SIM.min + P.cd * 1440; const t = P.run(); toast(P.ic, P.n, t, 'big'); addXP(8, 'quick play'); }
function playsHTML() { const b = B_(); b.playCd = b.playCd || {};
  return `<div class="sm" style="margin:8px 0 4px"><b>⚡ Quick plays</b> <span class="mut">cheap, instant, short cooldown</span></div><div class="plays">${PLAYS.map(P => { const l = (b.playCd[P.id] || 0) - SIM.min, dis = l > 0 || SIM.fin.cash < P.c + 200; return `<button class="btn sm" data-qplay="${P.id}" ${dis ? 'disabled' : ''} title="${esc(P.h)}">${P.ic} ${P.n}<small>${l > 0 ? Math.ceil(l / 1440) + 'd cooldown' : fmtK(P.c) + ' · ' + P.h}</small></button>`; }).join('')}</div>`; }
{ const _cH = campHTML; campHTML = function () { return _cH() + playsHTML(); }; }
{ const _bc2 = UI.bodyClick; UI.bodyClick = function (e) { const t = e.target.closest('[data-qplay]'); if (t) { playPlay(t.dataset.qplay); this.renderTab(true); return; } return _bc2.call(this, e); }; }

// ---- end of run: win and exit summary, plus extra lines on game over
function runStats() { const b = B_() || {}, g = SIM.gm || {}; return `<p class="sm" style="margin:0 0 14px;color:#9FC3FF">Day <b style="color:#fff">${SIM.day()}</b> · <b style="color:#fff">${merchants().toLocaleString('en-GB')}</b> merchants · ${SIM.share.toFixed(1)}% share · crises won ${b.incOk || 0}, lost ${b.incBad || 0} · ${Object.keys(g.ach || {}).length} achievements</p>`; }
function endRun(kind, val) { if (SIM.flags.ended) return; SIM.flags.ended = 1; SIM.paused = true; sfx('win'); confetti(80);
  const el = document.createElement('div'); el.style.cssText = 'position:fixed;inset:0;z-index:70;background:rgba(13,34,62,.94);display:flex;align-items:safe center;justify-content:center;padding:12px;overflow:auto'; const exit = kind === 'exit';
  el.innerHTML = `<div style="background:#0D223E;border:1px solid #ffd86a;border-radius:14px;max-width:440px;width:100%;padding:24px;color:#C7D6EE;font:14px/1.5 Poppins,'Segoe UI',system-ui,sans-serif"><div style="font-size:44px">${exit ? '🦄' : '🏆'}</div><h2 style="color:#fff;margin:6px 0">${exit ? 'You sold POStown' : 'You are the biggest POS platform in the world!'}</h2><p style="margin:0 0 8px">${exit ? `A £${(val / 1000).toFixed(1)}m exit. A great run.` : 'You held the number one spot for 30 days with a clear lead.'}</p>${runStats()}<div style="display:flex;gap:8px;flex-wrap:wrap">${exit ? '' : '<button id="goOn" class="btn on" style="min-height:44px">Keep playing</button>'}<button id="goNew2" class="btn" style="min-height:44px">New company</button></div></div>`;
  document.body.appendChild(el); const go = el.querySelector('#goOn'); if (go) go.onclick = () => { el.remove(); SIM.flags.continued = 1; SIM.paused = false; }; el.querySelector('#goNew2').onclick = () => { try { localStorage.removeItem(SAVE_KEY); } catch (e) { } window.noSave = true; location.reload(); };
  if (exit) { SIM.over = true; window.noSave = true; try { localStorage.removeItem(SAVE_KEY); } catch (e) { } } }
{ const _od2 = orgDaily; orgDaily = function () { _od2(); if (SIM.flags && SIM.flags.won && !SIM.flags.ended && !SIM.over) endRun('win'); }; }
{ const _go = gameOver; gameOver = function (r) { const had = SIM.over; _go(r); if (!had) { const p = [...document.querySelectorAll('body > div p.sm')].pop(); if (p) p.insertAdjacentHTML('afterend', runStats()); } }; }

// ---- incident card: tap the header to fold it; shake the map on bad news
incEl.addEventListener('click', e => { if (e.target.closest('.ih')) incEl.classList.toggle('c'); });
{ const _si = startInc; startInc = function (id) { incEl.classList.remove('c'); _si(id); const b = B_(), D = INCS.find(x => x.id === id); if (b && b.inc && D && D.kind === 'bad') { const c = document.querySelector('canvas'); const t = c && c.parentElement; if (t) { t.classList.remove('shake'); void t.offsetWidth; t.classList.add('shake'); setTimeout(() => t.classList.remove('shake'), 400); } } }; }
