// PT.vm.town: the Scene the world draws (docs/ARCHITECTURE.md 8.2). The only thing the world reads. Pure.
(function (PT) {
  'use strict';
  const NS = PT.vm || (PT.vm = {});
  const B = PT.balance;
  const { t, M, D, baseFee } = NS.kit;
  const WON = ['legend', 'independent'];

  const stage = n => (n >= 12 ? 4 : n >= 9 ? 3 : n >= 6 ? 2 : n >= 3 ? 1 : 0);

  // what a screen reader hears about a shop that is not yours
  function theirState(run, x, view) {
    if (view.tag === 'ready') return t('aria.ready');
    if (view.reach) return t('aria.half');
    if (view.tag === 'short') return t('aria.short', { n: view.short });
    if (view.tag === 'needs') return t('aria.needs', { feature: NS.name.feature(x.need) });
    if (view.tag === 'shut') return t('aria.shut');
    if (view.tag === 'court') return t('aria.court', { n: run.pips });
    return view.tag === 'locked' ? t('aria.locked', { n: B.heroFrom }) : '';
  }

  function shopView(ctx, i, mode) {
    const { run, pv } = ctx, x = run.shops[i], view = pv.shops[i], look = PT.shops.ART[x.id];
    const yours = x.owner === 'you', game = mode === 'game';
    const threat = yours ? pv.threats.find(q => q.shop === i) : null;
    let tag = null;
    if (game && yours) tag = threat && !threat.falls ? 'held' : view.sealed ? 'sealed' : null;
    else if (game) tag = view.tag === 'needs' ? 'need:' + x.need : view.reach ? 'cut' : view.tag;
    // a wavering owner shows the hearts they count for this week
    const hearts = game && view.wavering ? view.theirs : x.hearts;

    const closed = yours ? x.shutter === run.week : view.tag === 'shut' && x.shutBy === 'said';
    const who = yours ? t('aria.yours') : x.owner === 'none' ? t('aria.unsigned')
      : t('aria.rivals', { rival: NS.name.rival(x.owner) });
    let state = '';
    if (game) state = yours ? (threat && threat.falls ? t('aria.attack') : '') : theirState(run, x, view);
    const fed = run.notices.find(n => n.k === 'fedUp' && n.shop === i);
    const prop = run.prop && run.prop.shop === i ? PT.cards.INFO[run.prop.id].prop : null;
    const name = NS.name.shop(run, i), vacant = !!x.vacant, struggle = !!x.struggle;
    if (struggle && game) state += t('aria.struggle');
    if (game && view.sealed) state += t('aria.sealed');
    if (game && view.knock) {
      tag = 'knock';
      state += t('aria.knock');
    }
    if (vacant) tag = null;
    return {
      vacant, struggle, fresh: x.fresh === run.week, uses: x.owner === 'you' ? x.uses || 0 : 0,
      fight: NS.rivalry.fighting(run, i),
      i, id: x.id, name, label: vacant ? t('aria.vacant') : t('aria.shop', { shop: name, who, n: hearts, state }),
      owner: x.owner, hearts, gold: view.gold, busy: x.busy, hero: x.hero,
      trade: look.trade, wall: look.wall, roof: look.roof, roofC: look.roofC,
      need: x.need, added: x.addon ? x.need : null,
      // only a shop that is really shut is shuttered; an unhappy one stays open (js/world/sprites.js says how it looks).
      // A shop won this week is glad: the win is not dressed as a loss
      shutter: closed ? 1 : 0, glad: yours && x.wonWeek === run.week,
      tag, short: tag === 'short' ? view.short : null, pips: x.hero && !yours ? run.pips : 0, prop,
      gain: yours && x.free >= run.week ? t('vow.ask.price', { n: PT.balance.freeWeeks })
        : t('town.weekly', { amount: M(yours ? view.fee : baseFee(x)) }),
      say: fed ? t('notice.fedUp', { owner: NS.name.owner(run, i), rival: NS.name.rival(fed.r) }) : null,
    };
  }

  function team(run) {
    const out = {};
    for (const who of PT.shops.TEAM) {
      out[who] = { on: !!run.team[who], hired: t('team.' + who + '.hired'), fires: t('team.' + who + '.fires') };
    }
    return out;
  }
  function rivals(run, pv) {
    const out = {};
    for (const r of run.rivals) {
      const row = pv.ranks.find(x => x.id === r), say = part => t('rival.' + r + '.' + part);
      out[r] = {
        mood: row ? row.mood : 'smug', send: say('send'), takes: say('takes'), held: say('held'), youTake: say('youTake'),
        out: say('out'),
      };
      if (r === 'titan') out[r].flowers = t('card.envelope.sent');
    }
    return out;
  }

  // your billboard: there once marketing opens (GDD 24)
  function brandOf(run) {
    const stars = run.brand || 0;
    const shown = run.lively !== false && run.week >= B.brand.from;
    const spend = shown && run.budget ? t('town.spend', { amount: M(run.budget) }) : null;
    return { stars, shown, spend, label: t('aria.brand', { n: stars }) };
  }

  // which building stands lit because its panel is open
  function selected(route) {
    if (route.name === 'shop') return route.args.i;
    if (route.name === 'cafe' || route.name === 'brand') return route.name;
    return route.name === 'hq' || route.name === 'hqDetail' ? 'hq' : null;
  }

  NS.town = function (ctx, mode = 'game') {
    const { run, pv } = ctx, game = mode === 'game', over = run.over;
    const done = !!over && (mode === 'ending' || (mode === 'welcome' && over.seen));
    const won = !!over && WON.includes(over.ending);
    const route = (game && ctx.route) || { name: 'idle', args: {} };
    const sel = selected(route);
    const tut = game ? NS.tutorial(ctx) : null;
    const count = pv.counts.you;
    const card = run.prop ? PT.cards.INFO[run.prop.id] : null;
    const news = game && route.name === 'recap' && NS.recapSpots ? NS.recapSpots(ctx) : { shops: [], row: null };
    return {
      mode, week: run.week, town: run.town || 'high', goal: pv.goal, spots: news.shops,
      shops: run.shops.map((x, i) => shopView(ctx, i, mode)),
      streets: pv.streets.map(holder => ({ holder: holder || 'none', gain: t('town.street', { amount: M(B.streetFee) }) })),
      hq: { stage: stage(count), hired: Object.keys(run.team).length, building: !!run.building, label: t('aria.hq') },
      cafe: { open: run.cafe, label: t('aria.cafe') },
      brand: brandOf(run),
      shoppers: Math.min(6, 2 + Math.floor(count / 3)),
      // Omar's van waits beside the shop it is about to mend
      van: run.team.omar ? { shop: game && typeof pv.mend === 'number' ? pv.mend : null } : null,
      reps: mode !== 'ending' && run.phase === 'plan'
        ? run.plans.map(p => ({ shop: p.shop, r: p.r, cancelled: !!p.cancel })) : [],
      selected: sel, ring: tut && typeof tut.ring === 'number' ? tut.ring : game && !tut && route.name === 'idle' ? NS.newsShop(ctx) : null,
      litRow: typeof sel === 'number' ? Math.floor(sel / 4) : news.row,
      banner: card && card.townWide ? card.art : null,
      winner: done && won ? 'you' : null,
      // the welcome stays bright: its card says how the last run went
      // out of weeks but in front: your own shops stay lit
      drain: done && !won && mode === 'ending' ? (over.ending === 'time' && over.rank === 1 ? 'you' : over.rival) : null,
      text: {
        signed: t('town.signed'), hq: t('town.hq'), mums: t('town.mums'), town: t('aria.town'), addon: D(B.addonFee),
        noFee: t('town.noFee'), toLet: t('town.toLet'), fresh: t('town.new'),
      },
      team: team(run), rivals: rivals(run, pv),
    };
  };
})(globalThis.PT || (globalThis.PT = {}));
