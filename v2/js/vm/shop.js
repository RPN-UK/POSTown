// PT.vm.shop (every state of GDD 15.8) and PT.vm.cafe. Pure.
// -> {kind, shop: ShopView, badge, title, sub, subTone, say, hearts, verdict, lines, chips, pips, pitches, buttons, close}
(function (PT) {
  'use strict';
  const NS = PT.vm || (PT.vm = {});
  const B = PT.balance;
  const { t, M, D, btn, chip, why, doBtn } = NS.kit;
  const BACK = () => ({ type: 'back' });
  // these heads are one line: the street adds nothing about a shop you know (GDD 15.5 to 15.7)
  const OWN_HEAD = ['yours', 'big', 'threat'];

  // hint, then the tutorial line, then the rep on the way, then the street (GDD 15.3)
  function subLine(ctx, i, repComing, street = true) {
    const { run, ui } = ctx;
    if (ui.hint) return { sub: ui.hint, subTone: 'warn' };
    const tut = NS.tutorial(ctx);
    if (tut && tut.shop === i) return { sub: tut.line, subTone: 'you' };
    if (repComing) return { sub: t('shop.repComing', { rival: NS.name.rival(repComing) }), subTone: 'bad' };
    return { sub: street ? NS.name.street(run, Math.floor(i / 4)) : null, subTone: 'muted' };
  }

  function base(ctx, i, kind) {
    const { run } = ctx, x = run.shops[i];
    return Object.assign({
      kind, shop: NS.town(ctx).shops[i], badge: x.owner, badgeLabel: NS.kit.holder(x.owner),
      title: t('shop.title', { shop: NS.name.shop(run, i), owner: NS.name.owner(run, i) }),
      say: null, hearts: null, verdict: null, lines: [], chips: [], pips: null, pitches: null, buttons: [], close: BACK(),
    }, subLine(ctx, i, null, !OWN_HEAD.includes(kind)));
  }

  // what the owner of your shop says, or the clue of one that is not yours
  const bark = x => t('bark.' + x.hearts + '.' + (x.i % 2));
  const clue = x => (x.greyed.length ? t('blunt.' + x.worry) : t('clue.' + x.clue));
  const feeChip = v => chip(t('chip.weekly', { amount: D(v) }), 'you');

  // ---------- yours ----------
  // Add shows instead of Look after when the shop's need is built and not yet added (GDD 8.4)
  function care(ctx, i, more) {
    const { run, pv } = ctx, x = run.shops[i];
    if (pv.shops[i].canAdd) {
      return doBtn(run, { type: 'addon', shop: i }, t('btn.add', { feature: NS.name.feature(x.need) }),
        Object.assign({ sub: t('btn.addSub', { amount: D(B.addonFee) }) }, more));
    }
    // the full big account may still be looked after: it resets the neglect clock (GDD 8.3)
    const sub = t(x.struggle ? 'btn.keepOpenSub' : x.vow === 'people' ? 'btn.keepSub'
      : x.hero && x.hearts >= 3 ? 'btn.resetSub' : 'btn.lookSub');
    return doBtn(run, { type: 'look', shop: i }, t('btn.look'), Object.assign({ sub }, more));
  }

  function yours(ctx, i) {
    const { run, pv } = ctx, x = run.shops[i], view = pv.shops[i];
    const out = base(ctx, i, x.hero ? 'big' : 'yours');
    out.say = x.hero && x.wonWeek === run.week ? t('court.3') : bark(x);
    // a free week's line still says what the shop will pay
    const free = x.free >= run.week, amount = M(free ? view.fee + NS.kit.baseFee(x) : view.fee);
    out.lines.push(x.addon || x.hero ? t('chip.weekly', { amount }) : t('shop.fee', { amount, feature: t('feature.' + x.need + '.long') }));
    if (x.cut) out.lines.push(t('shop.half'));
    // the rule, and once the clock is running, how long is left on it
    if (x.hero) out.lines.push(t('big.yours'));
    if (x.hero && pv.big.careIn < B.neglectWeeks) out.lines.push(t('big.careIn', { n: Math.max(1, pv.big.careIn) }));
    if (view.canAdd) out.lines.push(t('shop.readyFor', { feature: NS.name.feature(x.need) }));
    if (free) out.lines.push(t('vow.free', { n: x.free + 1 }));
    // what else they pay for: left out while a warning needs the room
    if (x.uses && !x.struggle) {
      const first = t('product.' + B.grow.list[0] + '.name');
      out.lines.push(x.uses >= B.grow.hooked ? t('grow.hooked') : t('grow.uses', { list: first }));
    }
    if (x.struggle) out.verdict = { text: t('struggle.yours'), tone: 'bad' };
    else if (view.closed) out.verdict = { text: t('shop.closed'), tone: 'bad' };
    else if (view.moving) out.verdict = { text: t('moving.verdict'), tone: 'bad' };
    else if (view.kit) out.verdict = { text: t('kit.verdict', { rival: NS.name.rival('flux') }), tone: 'bad' };
    else if (x.vow) out.verdict = { text: t('vow.due.' + x.vow, { n: x.due }), tone: x.due <= run.week ? 'bad' : 'quiet' };
    out.buttons = [care(ctx, i, { primary: true })];
    NS.keep.onYours(ctx, i, out);
    // a boss at the door comes first
    if (NS.rivalry.fighting(run, i)) {
      // the challenge takes the place of the fee line: it is the only thing to decide here
      if (NS.rivalry.calledAt(run, i)) {
        out.verdict = { text: t('duel.called', { rival: NS.name.rival(run.call.r) }), tone: 'bad' };
        out.lines = [];
      }
      out.buttons = [NS.rivalry.onShop(run, i), ...[care(ctx, i)].filter(b => !b.why)];
    }
    return out;
  }

  // ---------- threatened ----------
  function threat(ctx, i) {
    const { run, pv } = ctx;
    const list = pv.threats.filter(q => q.shop === i);
    const q = list.find(x => x.falls && !x.cancelled) || list.find(x => !x.cancelled) || list[0];
    const out = base(ctx, i, 'threat');
    out.rival = q.r;
    out.brings = null;
    const fine = q.cancelled || !q.falls;
    if (fine) out.shop = Object.assign({}, out.shop, { glad: true });
    if (q.cancelled) out.verdict = { text: t('threat.matched'), tone: 'you', icon: 'check' };
    else if (!q.falls) out.verdict = { text: t('threat.safe', { n: q.has }), tone: 'you', icon: 'shield' };
    else {
      out.brings = t('threat.brings', { rival: NS.name.rival(q.r), n: q.brings, m: q.has });
      // level hearts go to the rival: said, not left to be found out
      out.verdict = { text: t(q.brings === q.has ? 'threat.tie' : 'threat.lose'), tone: 'bad' };
      // a rep never brings more than 3, so two reasons account for any number
      // where an earlier visit breaks the street first, the gold heart the town still shows will not be there: say so
      const gold = pv.shops[i].gold && q.has < run.shops[i].hearts + 1;
      const reasons = (gold ? ['goldFirst'] : []).concat(q.chips.filter(k => PT.strings.has('threat.' + k)));
      out.chips = reasons.slice(0, 2).map(k => chip(t('threat.' + k), 'quiet'));
      out.lines.push(...advice(ctx, i, q));
      countUp(ctx, out);
    }
    const look = care(ctx, i, { primary: fine || q.savable });
    // where no heart can help, that is the reason given, whatever else stands in the way
    if (!fine && !q.savable) look.why = t('threat.noHelp');
    out.buttons = [look];
    if (!fine) {
      out.buttons.push(doBtn(run, { type: 'match', shop: i }, t('btn.match'),
        { sub: t('btn.matchSub', { amount: M(q.matchCost), next: M(q.nextMatchCost) }), primary: !(q.savable && !look.why) }));
    }
    return out;
  }

  // the rule that applies, never advising a match that cannot be made
  function advice(ctx, i, q) {
    const { run, pv } = ctx;
    if (!NS.kit.canSave(run, pv, q)) return [t('threat.nothing')];
    const near = q.neighbourSaves === null || run.visits < 1 ? null : NS.name.short(run, q.neighbourSaves);
    if (q.savable) return near ? [t('threat.neighbour', { shop: near })] : [];
    if (why(run, { type: 'match', shop: i })) return [t('threat.hopeless'), t('threat.winOnly', { shop: near })];
    return [t('threat.hopeless'), near ? t('threat.matchOrWin', { shop: near }) : t('threat.onlyMatch')];
  }

  // more shops going than can be kept: said at the top, before anything is spent
  function countUp(ctx, out) {
    const r = NS.kit.rescue(ctx.run, ctx.pv);
    if (r.n < 2 || r.saved >= r.n || ctx.ui.hint || NS.tutorial(ctx)) return;
    Object.assign(out, { sub: t(r.saved ? 'threat.count' : 'threat.countNone', { n: r.n, m: r.saved }), subTone: 'bad' });
  }

  // ---------- the big account ----------
  // the answer to this week's visit, or what still stands in the way (GDD 9.4); before that, the clue
  function courted(run, x) {
    if (run.pips === 2 && !run.built[x.need]) return t('court.blocked');
    if (run.pips === 2 && run.company && !PT.sim.check(run, { type: 'court' }).ok) {
      return PT.sim.check(run, { type: 'court' }).reason;
    }
    return run.pips > 0 && run.pipWeek === run.week ? t('court.' + run.pips) : clue(x);
  }

  function big(ctx, i) {
    const { run } = ctx, x = run.shops[i];
    const out = base(ctx, i, 'big');
    out.say = courted(run, x);
    if (run.week < B.heroFrom) out.verdict = { text: t('big.locked', { n: B.heroFrom }), tone: 'quiet', icon: 'lock' };
    else {
      out.pips = { n: run.pips, label: t('big.courting'), worth: t('big.worth') };
      out.lines.push(t('big.weekly', { amount: M(B.heroFee), feature: NS.name.feature(x.need) }));
    }
    out.buttons = [doBtn(run, { type: 'court' }, t('btn.court'), { sub: t('btn.visit'), primary: true })];
    return out;
  }

  // ---------- not yours ----------
  function buildBtn(ctx, f) {
    const { run, pv } = ctx;
    // once it is paid for, the button stops quoting a price
    const x = pv.features[f], building = x.ready !== null, feature = NS.name.feature(f);
    const out = doBtn(run, { type: 'build', feature: f },
      building ? t('btn.building', { feature }) : t('btn.build', { feature, amount: M(x.cost) }), { primary: true });
    if (building) out.why = t('hq.ready', { n: x.ready });
    return out;
  }

  // what a loyal shop is waiting for: the feature, or a newer version of the one you have (GDD 28)
  const waiting = (ctx, f) => (ctx.run.built[f]
    ? t('shop.newer', { feature: NS.name.feature(f), n: ctx.pv.wants }) : t('shop.needs', { feature: NS.name.feature(f) }));
  const newerBtn = (ctx, f) => doBtn(ctx.run, { type: 'upgrade', key: f },
    t('up.btn', { amount: M(ctx.pv.ups[f].cost) }), { primary: true });

  // only what would raise your hearts or lower theirs
  function fixes(view, x) {
    const words = {
      next: () => t('fix.next'), street: () => t('fix.street'),
      // (built already: it is a newer one they are after)
      feature: () => t(view.chips.includes('feature') ? 'fix.newer' : 'fix.feature', { feature: NS.name.feature(x.need) }),
    };
    return view.fixes.map(k => chip(words[k](), 'quiet'));
  }

  // the first time a sign turns up, the header's second line says what it means, unless something else is there
  function coach(ctx, i, view) {
    const seen = ctx.save && ctx.save.meta.seen;
    if (!seen || ctx.ui.hint || view.repComing || NS.tutorial(ctx)) return null;
    const open = view.tag === 'ready' || view.reach;
    const keys = [open && view.lock && 'coach.locked', view.gold && 'coach.gold', view.reach && 'coach.half',
      view.wavering && 'coach.waver',
      view.tag === 'short' && 'coach.short', open && view.sure && 'coach.sure', open && view.kind && 'coach.' + view.kind];
    return keys.find(key => key && !seen[key]) || null;
  }

  function other(ctx, i) {
    const { run, pv } = ctx, x = run.shops[i], view = pv.shops[i];
    const out = base(ctx, i, view.tag);
    if (view.knock) return NS.keep.knock(ctx, i, out);
    if (view.tag === 'shut') {
      const n = view.shutWeeks;
      const text = view.shutBy === 'later' ? t('sale.back') : view.shutBy === 'lost' && x.owner !== 'none'
        ? t('shop.shutLost', { rival: NS.name.rival(x.owner), n }) : t('shop.shutSaid', { n });
      out.verdict = { text, tone: view.shutBy === 'later' ? 'quiet' : 'bad', icon: 'lock' };
      return out;
    }
    Object.assign(out, subLine(ctx, i, view.repComing));
    out.say = clue(x);
    // on a shop you can win, the heart the right words would add is drawn as a ghost; half price is a heart of its own
    const open = view.tag === 'ready' || view.reach;
    out.hearts = {
      them: view.theirs, gold: view.gold, you: view.yours + (view.reach ? 1 : 0), plus: open ? t('shop.rightWords') : null,
    };
    const sign = coach(ctx, i, view);
    if (sign) Object.assign(out, { coach: sign, sub: t(sign), subTone: 'you' });
    if (open) {
      const quiet = !ctx.ui.hint && !NS.tutorial(ctx);
      const taker = view.repComing && quiet ? NS.kit.doomed(run, i, view.reach) : null;
      if (taker) Object.assign(out, { sub: t('shop.repTakes', { rival: NS.name.rival(taker) }), subTone: 'bad' });
      else if (quiet && !sign && !view.repComing && (view.reach || view.wavering)) {
        Object.assign(out, { sub: t(view.reach ? 'shop.halfSub' : 'shop.wavering'), subTone: 'you' });
      }
      out.kind = 'ready';
      // the price is what a half price call turns on, so it is the one thing said beside the hearts
      if (view.lock) out.chips.push(chip(t('lock.chip', { amount: M(view.lock) }), 'bad'));
      if (view.reach) out.chips.push(chip(t('chip.half', { amount: M(view.fee) }), 'sun'));
      else {
        if (view.chips.includes('next')) out.chips.push(chip(t('chip.next'), 'you', 'next'));
        if (view.chips.includes('feature')) out.chips.push(chip(NS.name.feature(x.need), 'you', x.need));
      }
      out.chips.push(...NS.sales.moodChips(run, x, view));
      // one visit at a time: the way back to the open one stands where the three openings would
      const busy = pv.sale ? pv.sale.shop : null;
      if (busy === null) out.pitches = NS.sales.pitches(run, i, view.reach);
      else {
        out.buttons = [btn(t('move.visit'), { type: 'go', name: 'shop', args: { i: busy } },
          { primary: true, sub: NS.name.shop(run, busy) })];
      }
      return out;
    }
    out.verdict = view.tag === 'needs'
      ? { text: waiting(ctx, x.need), tone: 'bad', icon: x.need }
      : { text: t('shop.short', { n: view.short }), tone: 'bad', icon: 'lock' };
    out.chips = fixes(view, x);
    if (!run.built[x.need]) out.buttons = [buildBtn(ctx, x.need)];
    else if (view.tag === 'needs') out.buttons = [newerBtn(ctx, x.need)];
    // where no pitch can get in, the boss can be called out
    const dare = pv.rivalry.on && x.owner !== 'none' ? NS.rivalry.onShop(run, i) : null;
    if (dare) out.buttons.push(Object.assign(dare, { primary: !out.buttons.length || !!dare.primary }));
    return out;
  }

  // ---------- the answer to a pitch ----------
  function result(ctx, i) {
    const { run } = ctx, x = run.shops[i], events = ctx.ui.result.events;
    const out = base(ctx, i, 'result');
    const signed = events.find(e => e.type === 'signed'), refused = events.find(e => e.type === 'refused');
    if (signed) {
      out.shop = Object.assign({}, out.shop, { glad: true });
      const rosa = run.run1 && run.week === 1 && i === PT.shops.ROSA;
      out.say = rosa ? t('reply.rosa') : t(signed.reply || 'reply.' + signed.word + '.' + (i % 2));
      out.verdict = { text: t('town.signed'), tone: 'you', icon: 'check' };
      // the sum that won it is played out before the stamp lands
      out.sum = ctx.ui.result.sum || null;
      // what was said is now owed, or given away
      if (x.free >= run.week) out.chips.push(chip(t('vow.made.price', { n: B.freeWeeks, amount: M(NS.kit.baseFee(x)) }), 'sun'));
      else out.chips.push(feeChip(ctx.pv.shops[i].fee));
      if (signed.cut) out.chips.push(chip(t('chip.halfDone'), 'sun'));
      // where the street was, so that a third chip never pushes one off a small phone
      if (x.vow) Object.assign(out, { sub: t('vow.made.' + x.vow, { n: x.due }), subTone: 'bad' });
      if (events.some(e => e.type === 'street' && e.owner === 'you')) {
        out.chips.push(chip(t('chip.street', { amount: D(B.streetFee) }), 'sun'));
      }
    } else if (refused) {
      out.say = t('reply.lost');
      out.verdict = { text: t('shop.shutSaid', { n: refused.weeks }), tone: 'bad', icon: 'lock' };
      // a wrong word teaches the right one, under the name where the street was; a right one was only unlucky
      if (refused.word === x.worry) {
        Object.assign(out, { sub: t('sale.missed'), subTone: 'muted' });
        if (x.warm) out.chips.push(chip(t('mood.warm', { n: B.sale.warm * x.warm }), 'you'));
      } else {
        Object.assign(out, { sub: t('result.wanted', { owner: NS.name.owner(run, i), pitch: t('pitch.' + x.worry) }), subTone: 'bad' });
      }
      if (events.some(e => e.type === 'hearts' && e.by === 'refused')) {
        out.chips.push(chip(t('chip.leaderUp', { rival: NS.name.rival(x.owner) }), 'bad'));
      }
    }
    out.buttons = [btn(t('btn.carryOn'), { type: 'ack' }, { primary: true })];
    if (signed) NS.keep.onResult(ctx, i, out);
    return out;
  }

  // ---------- an empty plot (GDD 24) ----------
  function empty(ctx, i) {
    const { run } = ctx, out = base(ctx, i, 'vacant'), stars = run.brand || 0, B2 = B.brand;
    const to = stars >= B2.join ? t('vacant.you') : stars >= B2.open ? t('vacant.open') : null;
    const counts = run.rivals.map(r => [r, PT.sim.count(run, r)]).filter(c => c[1] > 0).sort((a, b) => b[1] - a[1]);
    Object.assign(out, { title: t('vacant.title'), badgeLabel: t('aria.vacant') });
    out.verdict = { text: t('vacant.soon'), tone: 'quiet', icon: 'lock' };
    out.lines.push(to || (counts.length ? t('vacant.rival', { rival: NS.name.rival(counts[0][0]) }) : t('vacant.open')));
    if (run.lively !== false && run.week >= B2.from && stars < B2.most) {
      out.buttons = [btn(t('vacant.market'), { type: 'go', name: 'brand', args: {} }, { primary: true })];
    }
    return out;
  }

  NS.shop = function (ctx) {
    const { run, pv, route, ui } = ctx, i = route.args.i, x = run.shops[i];
    if (ui.result && ui.result.shop === i) return result(ctx, i);
    if (pv.sale && pv.sale.shop === i) return NS.sales.visit(ctx, i, base);
    if (x.vacant) return empty(ctx, i);
    if (x.owner === 'you') return pv.threats.some(q => q.shop === i) ? threat(ctx, i) : yours(ctx, i);
    const out = x.hero ? big(ctx, i) : other(ctx, i);
    // a struggling shop says what saves it
    if (x.struggle && !ui.hint && !NS.tutorial(ctx)) Object.assign(out, { sub: t('struggle.theirs'), subTone: 'bad' });
    return out;
  };

  NS.cafe = function (ctx) {
    const { run } = ctx;
    return {
      title: t('cafe.title'), open: run.cafe,
      say: run.cafe ? t('cafe.open', { amount: D(B.cafeFee) }) : t('cafe.shut', { amount: M(B.cafeFee) }),
      buttons: run.cafe ? []
        : [doBtn(run, { type: 'cafe' }, t('btn.reopen', { amount: M(B.cafeCost) }), { primary: true })],
      close: BACK(),
    };
  };
})(globalThis.PT || (globalThis.PT = {}));
