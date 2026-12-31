// PT.vm.playback, review and recap: the week ending, the chair's verdict and what happened (GDD 12, 15.12). Pure.
(function (PT) {
  'use strict';
  const NS = PT.vm || (PT.vm = {});
  const { t, M, D, btn, takingsAim } = NS.kit;

  NS.playback = function (ctx) {
    const playing = ctx.ui.playing;
    return {
      text: (playing && playing.text) || t('play.week', { n: ctx.run.week }),
      skip: btn(t('btn.skip'), { type: 'skip' }, { primary: true }),
    };
  };

  // ---------- the big moments: a rival gone, the café back, the countdown begun or broken ----------
  NS.moment = function (ctx) {
    const m = ctx.ui.moments && ctx.ui.moments[0];
    if (!m) return null;
    const goal = ctx.pv.goal, win = ctx.pv.win, rival = m.r ? NS.name.rival(m.r) : '';
    const params = {
      knockout: [{ rival }, { rival }], cafe: [{}, { amount: D(PT.balance.cafeFee) }],
      crown: [{ goal: ctx.pv.counts.you }, { n: win.weeks - ctx.run.crown }], crownLost: [{}, { goal }],
    }[m.k];
    // in the other towns the goal is not a count of shops
    const other = win.type !== 'shops' && m.k === 'crown' ? t('progress.met')
      : null, slip = win.type !== 'shops' && m.k === 'crownLost' ? t('progress.slip') : null;
    return {
      k: m.k, r: m.r || null, title: other || t('moment.' + m.k + '.title', params[0]),
      line: slip || t('moment.' + m.k + '.line', params[1]),
      // the hold is counted out: weeks held of the weeks needed
      steps: m.k === 'crown' ? { done: ctx.run.crown, of: win.weeks } : null,
      cheer: m.k !== 'crownLost',
      button: btn(t('btn.carryOn'), { type: 'ack' }, { primary: true }),
    };
  };

  // ---------- the board review ----------
  function verdict(run, r) {
    // a pass with two of the three targets missed is nothing to be glad about
    const missed = [r.shops, r.takings, r.happy].filter(([have, target]) => have < target).length;
    if (r.pass) return r.letter === 'C' || missed > 1 ? ['margaret.c', 'worried'] : ['margaret.pass', 'glad'];
    return r.strike >= 2 ? ['margaret.fail2', 'furious'] : ['margaret.fail1', 'glum'];
  }

  NS.review = function (ctx) {
    const { run } = ctx, r = run.review;
    const [quote, mood] = verdict(run, r);
    const bar = (label, [have, target], money) => ({
      label, have, target, met: have >= target, text: money ? M(have) + '/' + M(target) : have + '/' + target,
    });
    return {
      title: t('margaret.name'), intro: r.first ? t('margaret.intro') : null, mood, quote: t(quote), letter: r.letter,
      pass: r.pass,
      bars: [bar(t('review.shops'), r.shops), bar(t('review.takings'), r.takings, true), bar(t('review.happy'), r.happy)],
      // nothing to aim at once the run is over
      next: r.next && !run.over ? t('review.next', { week: r.next.week, n: r.next.shops }) : null,
      button: btn(t('btn.carryOn'), { type: 'ack' }, { primary: true }),
    };
  };

  // ---------- the recap ----------
  function line(run, l) {
    const shop = () => NS.name.short(run, l.shop), rival = () => NS.name.rival(l.r);
    const street = () => NS.name.street(run, l.row);
    const make = {
      took: () => [t('recap.took', { rival: rival(), shop: shop() }), 'bad'],
      tookHotel: () => {
        const big = NS.name.short(run, run.shops.findIndex(y => y.hero));
        return [t('recap.tookHotel', { rival: rival(), shop: big }), 'bad'];
      },
      stayed: () => [t('recap.stayed', { shop: shop(), rival: rival() }), 'good'],
      matched: () => [t('recap.matched', { shop: shop() }), 'good'],
      streetYours: () => [t('recap.streetYours', { street: street() }), 'gold'],
      streetBroke: () => [t('recap.streetBroke', { street: street() }), 'bad'],
      streetRival: () => [t('recap.streetRival', { rival: rival(), street: street() }), 'bad'],
      out: () => [t('recap.out', { rival: rival() }), 'good'],
      bonus: () => [t('recap.bonus', { amount: M(l.amount) }), 'good'],
      letDown: () => [t('recap.letDown', { shop: shop() }), 'bad'],
      mended: () => [t('recap.mended', { shop: shop() }), 'good'],
      kit: () => [t('recap.kit', { rival: rival(), shop: shop() }), 'bad'],
      mouth: () => [t('recap.mouth', { rival: rival(), shop: shop() }), 'bad'],
      deal: () => [t('recap.deal', { rival: rival(), shop: shop() }), 'muted'],
      moved: () => [t('recap.moved', { shop: shop() }), 'bad'],
      shutDown: () => [t('recap.shutDown', { shop: shop() }), 'bad'],
      adopted: () => [t('recap.adopted', { n: l.n, amount: M(l.amount) }), 'good'],
      ducked: () => [t('recap.ducked', { rival: rival(), shop: shop() }), 'bad'],
      rent: () => [t('recap.rent', { amount: M(l.amount) }), 'warn'],
      closed: () => [t('recap.closed', { shop: shop() }), 'warn'],
      // in the very first week the help has just named the shop in full (GDD 14, step 7; 21.3)
      signed: () => [t('recap.signed', {
        rival: rival(), shop: run.run1 && run.recap.week === 1 ? NS.name.shop(run, l.shop) : shop(),
      }), 'muted'],
    }[l.k];
    if (!make) return null;
    const [text, tone] = make();
    // why a shop was taken (GDD A.4)
    const chips = (l.chips || []).filter(k => PT.strings.has('threat.' + k)).map(k => t('threat.' + k));
    return { k: l.k, shop: l.shop === undefined ? null : l.shop, row: l.row === undefined ? null : l.row, text, tone, chips };
  }

  // the news big enough for a banner, the gravest first
  const HEADLINE = ['why', 'lastCall', 'out', 'tookHotel', 'took', 'streetBroke', 'streetRival', 'streetYours'];
  // a rival counting out its win is said after every week it counts (GDD 21.13)
  const counting = run => (run.over ? [] : run.rivals.filter(r => run.rivalCrown[r] > 0).map(r => ({
    k: run.rivalCrown[r] >= PT.balance.crownWeeks - 1 ? 'lastCall' : 'count',
    text: t('status.rivalCrown', { rival: NS.name.rival(r), n: run.rivalCrown[r] }), tone: 'bad', chips: [],
  })));

  function teaser(run, x) {
    if (!x) return null;
    if (x.k === 'tut7') {
      const d = run.difficulty;
      return t('tut.7', { goal: PT.balance.crownShops[d], amount: takingsAim(d) });
    }
    if (x.k === 'tut12') return t('tut.12', { rival: NS.name.rival(x.r) });
    if (x.k === 'forecast') return t('card.' + x.card + '.forecast');
    if (x.k === 'jack') return t('teaser.jack');
    if (x.k === 'hotel') return t('teaser.hotel', { shop: NS.name.short(run, run.shops.findIndex(y => y.hero)) });
    return x.k === 'street' ? t('teaser.street', { street: NS.name.street(run, x.row) }) : null;
  }

  // the first attack's lesson takes the place of the line that reports it (GDD 14 step 16)
  function lesson(ctx, lines) {
    const tut = NS.tutorial(ctx);
    if (!tut || tut.step !== 16) return lines;
    const found = ctx.run.recap.tut;
    const at = lines.findIndex(l => l.shop === found.shop && (l.k === 'took' || l.k === 'stayed'));
    const said = { k: 'tut', shop: found.shop, text: tut.line, tone: found.k === 'tut16lost' ? 'bad' : 'good' };
    if (at < 0) return [said, ...lines];
    return lines.map((l, n) => (n === at ? said : l));
  }

  // where the recap's news happened, for the town: every shop named, or only the one a tapped line points at
  NS.recapSpots = function (ctx) {
    const { run, ui } = ctx;
    if (!run || !run.recap) return { shops: [], row: null };
    const lines = run.recap.lines.map(l => line(run, l)).filter(Boolean);
    const named = lines.filter(l => typeof l.shop === 'number' && (ui.spot === null || ui.spot === undefined || ui.spot === l.shop));
    const street = lines.find(l => typeof l.row === 'number');
    return { shops: named.map(l => ({ i: l.shop, tone: l.tone })), row: street ? street.row : null };
  };

  NS.recap = function (ctx) {
    const { run, route } = ctx, recap = run.recap;
    const all = !!(route.args && route.args.all);
    const lines = [...counting(run), ...lesson(ctx, recap.lines.map(l => line(run, l)).filter(Boolean))];
    // a lost run says first why it was lost
    const why = recap.why;
    if (why) {
      const fill = { rival: why.r ? NS.name.rival(why.r) : '', amount: M(why.amount), n: why.n, m: why.m };
      lines.unshift({ k: 'why', text: t(why.key, fill), tone: 'bad' });
    }
    const head = HEADLINE.map(k => lines.find(l => l.k === k)).find(Boolean) || null;
    const place = l => ({
      text: l.text, tone: l.tone, chips: l.chips || [],
      shop: typeof l.shop === 'number' ? l.shop : null, row: typeof l.row === 'number' ? l.row : null,
    });
    return {
      title: t('recap.title', { n: recap.week }),
      cash: { text: recap.cash ? D(recap.cash) : M(0), tone: recap.cash > 0 ? 'good' : recap.cash < 0 ? 'bad' : 'muted' },
      banner: head ? Object.assign(place(head), { k: head.k, cheer: head.tone !== 'bad' }) : null,
      lines: lines.filter(l => l !== head).map(place),
      // the panel keeps back only the lines that do not fit, and says how many
      more: all ? null : { key: 'recap.more', intent: { type: 'go', name: 'recap', args: { all: true } } },
      all, teaser: teaser(run, recap.teaser),
      button: run.phase === 'over' || run.over ? btn(t('btn.seeEnding'), { type: 'seeEnding' }, { primary: true })
        : btn(t('btn.nextWeek'), { type: 'do', action: { type: 'nextWeek' } }, { primary: true }),
    };
  };
})(globalThis.PT || (globalThis.PT = {}));
