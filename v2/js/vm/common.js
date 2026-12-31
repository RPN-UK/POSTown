// PT.vm: names, announcements, beat lines and the small builders every view model shares (docs/ARCHITECTURE.md 8).
// Pure: testable in node. All words are resolved here, so the renderers only lay them out.
(function (PT) {
  'use strict';
  const NS = PT.vm || (PT.vm = {});
  const t = (key, params) => PT.t(key, params);
  const M = n => PT.fmt.money(n), D = n => PT.fmt.moneyDelta(n);
  const PANELS = ('idle shop cafe brand grow growDetail hq hqDetail money race card playback review recap menu settings howto record '
    + 'about confirm moment duel').split(' ');
  // the big account goes by another name in each town
  const part = (run, i, what) => (run.shops[i].hero && run.town && run.town !== 'high'
    ? t('big.' + run.town + '.' + what) : t('shop.' + run.shops[i].id + '.' + what));

  NS.name = Object.freeze({
    shop: (run, i) => part(run, i, 'name'),
    short: (run, i) => part(run, i, 'short'),
    owner: (run, i) => part(run, i, 'owner'),
    rival: r => t('rival.' + r + '.name'),
    street: (run, row) => t(run.town && run.town !== 'high' ? 'street.' + run.town + '.' + row : 'street.' + row),
    feature: f => t('feature.' + f + '.name'),
  });

  // ---------- what wins this town, and where you stand, in words (PT.sim.preview().win) ----------
  const amount = (win, v) => (win.type === 'takings' ? M(v) : v);
  const heroAt = run => run.shops.findIndex(x => x.hero);
  NS.goal = Object.freeze({
    words: win => (win.take ? t('goal.shopsTake', { n: win.need, amount: M(win.take.need) })
      : t('goal.' + win.type, { n: amount(win, win.need) })),
    bare: win => t('progress.' + win.type, { n: amount(win, win.have), goal: amount(win, win.need) }),
    // the bar that shows it: a slot for each shop, street or happy shop; takings in tenths
    slots(win, count, goal) {
      if (win.type === 'shops' || win.type === 'retail') return { of: goal, filled: Math.min(goal, count) };
      if (win.type === 'takings') return { of: 10, filled: Math.min(10, Math.floor(10 * win.have / win.need)) };
      return { of: win.need, filled: Math.min(win.need, win.have) };
    },
    progress(run, win) {
      const bare = t('progress.' + win.type, { n: amount(win, win.have), goal: amount(win, win.need) });
      // near enough on shops that the takings are what to watch
      const take = win.take;
      if (take && take.have < take.need && win.have >= win.need - 2) {
        return t('progress.weekly', { progress: t('progress.take', { progress: bare, amount: M(take.have), goal: M(take.need) }) });
      }
      // takings are a weekly figure, and the sentence has room to say so
      const words = win.type === 'takings' ? t('progress.weekly', { progress: bare }) : bare;
      // the shops are there and only the big account is missing: name it
      return win.big === false && win.have >= win.need
        ? t('progress.big', { progress: words, shop: NS.name.short(run, heroAt(run)) }) : words;
    },
  });

  // ---------- builders ----------
  // what the High Street asks a week, at this difficulty
  const takingsAim = difficulty => M(PT.balance.win.takings[difficulty || 'normal']);
  const btn = (label, intent, more) =>
    Object.assign({ label, sub: null, why: null, warn: null, primary: false, tone: null, intent }, more);
  const chip = (text, tone, icon) => ({ text, tone: tone || 'quiet', icon: icon || null });
  // the engine's reason why an action cannot be taken now, or null
  function why(run, action) {
    const r = PT.sim.check(run, action);
    return r.ok ? null : r.reason || null;
  }
  // a button for a player action: greyed with the engine's own reason, warned when payday could sink you
  function doBtn(run, action, label, more) {
    const r = PT.sim.check(run, action);
    const out = btn(label, { type: 'do', action },
      Object.assign({ why: r.ok ? null : r.reason || null, warn: (r.ok && r.warn) || null }, more));
    // spending into the red is never the bright choice
    if (r.overdrawn) out.primary = false;
    return out;
  }
  // ---------- threats: what can still be kept this week (GDD 8.9 to 8.11) ----------
  // a visit keeps a threatened shop by caring for it, or by winning the shop next door
  const byVisit = (run, pv, q) => run.visits > 0 && (q.neighbourSaves !== null
    || (q.savable && PT.sim.check(run, { type: pv.shops[q.shop].canAdd ? 'addon' : 'look', shop: q.shop }).ok));
  const canSave = (run, pv, q) => byVisit(run, pv, q) || PT.sim.check(run, { type: 'match', shop: q.shop }).ok;
  // one threat for each shop that would go at the end of this week
  const atRisk = pv => pv.threats.filter((q, n, all) => q.falls && !q.cancelled
    && all.findIndex(x => x.shop === q.shop && x.falls && !x.cancelled) === n);
  // n shops about to go, and how many the visits and matches left can keep between them
  function rescue(run, pv) {
    const falling = atRisk(pv);
    if (!falling.length) return { n: 0, saved: 0 };
    const visits = Math.min(run.visits, falling.filter(q => byVisit(run, pv, q)).length);
    // the second match of a week costs more than the first
    const spare = run.cash - PT.balance.limit, one = falling[0].matchCost, two = one + falling[0].nextMatchCost;
    const afford = spare >= two ? 2 : spare >= one ? 1 : 0;
    const matches = Math.max(0, Math.min((run.team.dan ? 2 : 1) - run.matches, afford));
    return { n: falling.length, saved: visits + Math.min(matches, falling.length - visits) };
  }
  // a pitch that signs a shop no visit or match could then keep: the rival that would take it, or null
  function doomed(run, i, cut) {
    if (!PT.sim.check(run, { type: 'pitch', shop: i, word: run.shops[i].worry, cut }).ok) return null;
    const won = PT.sim.ifSigned(run, i, cut), pv = PT.sim.preview(won);
    const q = pv.threats.find(x => x.shop === i && x.falls && !x.cancelled);
    return q && !canSave(won, pv, q) ? q.r : null;
  }

  // what one of your shops would pay a week before extras
  const baseFee = x => (x.hero ? PT.balance.heroFee
    : (x.busy ? PT.balance.busyFee : PT.balance.fee) * (x.cut ? PT.balance.cutRate : 1));
  // who an owner badge stands for, read aloud
  const holder = o => (o === 'you' || o === 'none' ? t('owner.' + o) : NS.name.rival(o));
  NS.kit = Object.freeze({ t, M, D, btn, chip, why, doBtn, baseFee, takingsAim, holder, canSave, atRisk, rescue, doomed });

  // ---------- what a screen reader hears after something happens ----------
  function street(e, run) {
    const where = NS.name.street(run, e.row);
    if (e.owner === 'you') return t('recap.streetYours', { street: where });
    if (e.was === 'you') return t('recap.streetBroke', { street: where });
    return e.owner === 'none' ? null : t('recap.streetRival', { rival: NS.name.rival(e.owner), street: where });
  }
  const upgraded = k => (PT.shops.FEATURES.includes(k) ? NS.name.feature(k)
    : PT.balance.grow.list.includes(k) ? t('product.' + k + '.name') : t('biz.' + k + '.name'));
  function sentence(e, ctx) {
    const run = ctx.run, short = i => NS.name.short(run, i), rival = r => NS.name.rival(r);
    switch (e.type) {
      case 'signed': {
        const x = run.shops[e.shop];
        return x.free >= run.week ? t('town.signed') + ' ' + t('vow.made.price', { n: PT.balance.freeWeeks, amount: M(baseFee(x)) })
          : t('tut.3', { shop: short(e.shop), amount: D(baseFee(x)) });
      }
      case 'kept': return t('vow.kept', { shop: short(e.shop) });
      case 'visit': return run.sale ? t('ask.' + run.sale.ask, { rival: holder(run.shops[e.shop].owner) }) : null;
      case 'answer': return t('sale.chanceSaid', { n: e.odds });
      case 'later': return t('sale.later', { shop: short(e.shop) });
      case 'letDown': return t('recap.letDown', { shop: short(e.shop) });
      case 'refused': return t('shop.shutSaid', { n: e.weeks });
      case 'lost': return t('recap.took', { rival: rival(e.to), shop: short(e.shop) });
      case 'held': return t('recap.stayed', { shop: short(e.shop), rival: rival(e.from) });
      case 'matched': return t('recap.matched', { shop: short(e.shop) });
      case 'rivalSigned': return t('recap.signed', { rival: rival(e.by), shop: short(e.shop) });
      case 'plan': return e.attack ? t('play.rep', { rival: rival(e.r), shop: short(e.shop) }) : null;
      case 'hearts': return e.by === 'look' && e.delta > 0 ? short(e.shop) + ': ' + t('chip.heartUp') : null;
      case 'addon': return short(e.shop) + ': ' + t('chip.weekly', { amount: D(PT.balance.addonFee) });
      case 'pip': return e.n < 3 ? t('court.' + e.n) : null;
      case 'bigWon': return t('court.3');
      case 'closed': return t('recap.closed', { shop: short(e.shop) });
      case 'street': return street(e, run);
      case 'knockout': return t('recap.out', { rival: rival(e.r) });
      case 'hired': return t('team.' + e.who + '.hired');
      case 'buildStart': return t('hq.ready', { n: e.ready });
      case 'launch': return t('play.launch', { feature: NS.name.feature(e.feature) });
      case 'funded': return t('chip.gain', { amount: M(e.amount) });
      case 'cafe': return t('cafe.open', { amount: D(PT.balance.cafeFee) });
      case 'budget': return t('brand.set', { amount: M(e.amount) });
      case 'contract': return t('keep.sealed', { n: e.until });
      case 'upgrade': return t('event.upgraded', { name: upgraded(e.key), n: e.n });
      case 'product': return t('grow.launched', { product: t('product.' + e.p + '.name') });
      case 'pricing': return t('plan.now', { plan: t('plan.' + e.plan) });
      case 'buyout': return t('grow.bought', { rival: rival(e.r) });
      case 'badDebt': return t('notice.badDebt', { shop: short(e.shop), amount: PT.fmt.money(e.amount) });
      case 'faded': return t('notice.faded');
      case 'struggle': return t(run.shops[e.shop].owner === 'you' ? 'notice.struggle.yours' : 'notice.struggle', { shop: short(e.shop) });
      case 'rescued': return t('struggle.saved', { shop: short(e.shop) });
      case 'shutDown': return t('recap.shutDown', { shop: short(e.shop) });
      case 'opened':
        return e.owner === 'you' ? t('notice.joined', { shop: short(e.shop) }) : e.owner === 'none'
          ? t('notice.opened', { shop: short(e.shop) }) : t('notice.newRival', { rival: rival(e.owner), shop: short(e.shop) });
      case 'fedUp':
        return t('notice.fedUp', { owner: NS.name.owner(run, e.shop), rival: rival(run.shops[e.shop].owner) });
      case 'crown': {
        const win = PT.sim.preview(run).win;
        return win.type === 'shops' ? t('next.crown', { goal: win.need, n: e.n })
          : t('progress.holding', { n: e.n, weeks: win.weeks });
      }
      case 'showdown': return t('duel.at', { shop: short(e.shop) });
      case 'throw': return NS.duel(ctx).reveal.text;
      case 'duelOver': return NS.duel(ctx).result.text;
      case 'callOut': return t('notice.callOut', { rival: rival(e.r), shop: short(e.shop) });
      case 'seenOff': return t('notice.seenOff', { rival: rival(e.r), amount: M(e.amount) });
      case 'movedOut': return t('recap.moved', { shop: short(e.shop) });
      case 'snub': return t('card.envelope.sent');
      case 'over':
        return t('end.' + e.ending + '.title', { rival: run.over && run.over.rival ? rival(run.over.rival) : '' });
      default: return null;
    }
  }
  NS.announce = function (events, ctx) {
    if (!ctx || !ctx.run) return '';
    const said = [];
    for (const e of events || []) {
      const text = sentence(e, ctx);
      if (text && !said.includes(text)) said.push(text);
    }
    return said.slice(0, 4).join(' ');
  };

  // the playback panel's line for a moment in the week, or null to keep the last one
  NS.beatLine = function (name, info, ctx) {
    const run = ctx && ctx.run;
    if (!run || !info) return null;
    const r = name === 'arrive' ? info.r : name === 'lose' ? info.to : name === 'held' ? info.from : null;
    if (r && info.shop !== undefined) return t('play.rep', { rival: NS.name.rival(r), shop: NS.name.short(run, info.shop) });
    if (name === 'coins') return t('play.money');
    if (name === 'launch' && info.feature) return t('play.launch', { feature: NS.name.feature(info.feature) });
    return null;
  };

  // what the answer to a card did, in the words on its button (GDD 18.3)
  NS.cardSaid = (ctx, choice) => {
    const option = ctx && ctx.run && ctx.run.card && NS.card(ctx).options.find(o => o.choice === choice);
    return option ? [option.label, ...option.chips.map(c => c.text)].join(', ') + '.' : '';
  };

  NS.panel = ctx => {
    const name = ctx && ctx.route && ctx.route.name;
    return PANELS.includes(name) && NS[name] ? NS[name](ctx) : null;
  };
})(globalThis.PT || (globalThis.PT = {}));
