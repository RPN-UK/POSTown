// ===== Rival acquisition bids and leaked roadmaps =====
const bidCost = () => clamp(Math.round(merchants() * .012), 60, 400);
const gainPts = g => bonusCust(g / 100 * (SIM.biz.market || MKT0) / Math.max(1, merchants()));
INCS.push(
  { id: 'bid', ic: '🏦', t: 'A rival is bidding for a smaller rival', kind: 'bad', fx: 'storm', b: 'hq', days: 1.6, who: ['dan', 'jack'], w: () => 0,
    start: inc => { const a = ACT(), v = SIM.comps.filter(c => c !== a && c.share > 1.2).sort((x, y) => x.share - y.share)[Math.floor(Math.random() * 3)] || SIM.comps.find(c => c !== a); inc.actor = a.id; inc.victim = v.id; inc.g = +Math.min(v.share * .5, 1.2).toFixed(2); },
    txt: 'A takeover is under way. Whoever wins gets the target\'s merchants.',
    opts: inc => { const a = SIM.comps.find(c => c.id === inc.actor), v = SIM.comps.find(c => c.id === inc.victim), c = bidCost(); if (!a || !v) return [{ l: 'Carry on', c: 0, def: true, run: () => ({ t: 'The bid fell through.', ok: true }) }]; return [
      { l: `💷 Outbid ${a.name}`, c, h: `65% you win half of ${v.name}'s base (+${inc.g.toFixed(1)} pts) · else it goes to them`, run: () => { if (chance(.65)) { v.share = Math.max(.5, v.share - inc.g); gainPts(inc.g); news('🏦', `POStown outbid ${a.name} for ${v.name}`); confetti(24); return { t: `You won ${v.name}'s customers: +${inc.g.toFixed(1)} pts.`, ok: true }; } v.share = Math.max(.5, v.share - inc.g); a.share += inc.g; return { t: `${a.name} won the auction and took ${v.name}.`, ok: false }; } },
      { l: '📣 Poach their customers', c: 25, h: `Win a few merchants (+${(inc.g * .25).toFixed(1)} pts) while they fight`, run: () => { gainPts(inc.g * .25); v.share = Math.max(.5, v.share - inc.g * .25); a.share += inc.g * .5; v.share = Math.max(.5, v.share - inc.g * .5); return { t: 'You took a slice while the two were distracted.', ok: true }; } },
      { l: '🤝 Let it happen', c: 0, h: `${a.name} gains ${inc.g.toFixed(1)} pts and gets bolder`, def: true, run: () => { v.share = Math.max(.5, v.share - inc.g); a.share += inc.g; RV().agg = Math.min(2, RV().agg + .1); news('🏦', `${a.name} acquired ${v.name}`); return { t: `${a.name} swallowed ${v.name}.`, ok: false }; } }]; } },
  { id: 'leak', ic: '📄', t: 'A rival roadmap has leaked', kind: 'good', fx: null, b: 'eng', days: 1.5, who: ['mia', 'raj'], w: () => 0,
    txt: 'Someone forwarded you a rival\'s next product plan. You have a head start if you move now.',
    opts: inc => [
      { l: '🚀 Fast-follow now', c: 60, h: '65% you ship first (+product, sales +15% for 5 days) · else a week of drag', run: () => { if (chance(.65)) { kpiAdd('product', 6); addMod('push', 1.15, 5, '📄', 'Beat them to market'); return { t: 'You shipped first. The rival looks like the copycat.', ok: true }; } addMod('push', .92, 5, '📄', 'Rushed launch'); return { t: 'The rushed launch was buggy. Merchants noticed.', ok: false }; } },
      { l: '🛡 Counter-programme', c: 20, h: 'Brand +4 and sales +5% for 4 days. Safe', run: () => { kpiAdd('brand', 4); addMod('push', 1.05, 4, '🛡', 'Counter-programme'); return { t: 'You blunted their launch with a sharper story.', ok: true }; } },
      { l: '🙈 Ignore it', c: 0, h: 'They launch first: sales −8% for 6 days', def: true, run: () => { addMod('push', .92, 6, '📄', 'Rival launched first'); return { t: 'The rival launched first.', ok: false }; } }] }
);
RIV.push(
  { id: 'bid', w: () => day_() > 18 ? 1 : 0, run() { const D = INCS.find(x => x.id === 'bid'), a = ACT(); D.t = `${a.name} is bidding for a rival`; startInc('bid'); } },
  { id: 'leak', w: () => day_() > 10 ? 1 : .2, run() { const D = INCS.find(x => x.id === 'leak'), n = rvName(); D.t = `${n}'s roadmap has leaked`; D.txt = `Someone sent you ${n}'s next product plan. You have a head start if you move now.`; startInc('leak'); } }
);
Object.assign(PERS.titan, { bid: 1.6, leak: .6 }); Object.assign(PERS.nimbus, { bid: 1.2, leak: .8 }); Object.assign(PERS.orbit, { bid: 2.4, leak: .5 }); Object.assign(PERS.bright, { leak: 1.6 }); Object.assign(PERS.stackr, { leak: 2, bid: .4 }); Object.assign(PERS.flux, { leak: 1.8, bid: .6 }); Object.assign(PERS.pocket, { bid: .5, leak: 1 });
{ const _l = logRival; logRival = function (mv) { if (mv === 'bid' || mv === 'leak') { const rv = RV(); rv.log = rv.log || []; const n = rvName(); rv.log.unshift({ d: SIM.day(), id: rv.actor, t: mv === 'bid' ? `${n} launched a takeover bid` : `${n}'s roadmap leaked to you` }); if (rv.log.length > 8) rv.log.pop(); news(mv === 'bid' ? '🏦' : '📄', rv.log[0].t); return; } return _l(mv); }; }
