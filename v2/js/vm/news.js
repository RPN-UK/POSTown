// PT.vm.news: the week's notices as words, newest first, and the shop each is about (GDD 12, A.3). Pure.
(function (PT) {
  'use strict';
  const NS = PT.vm || (PT.vm = {});
  const { t } = NS.kit;

  function noticeWords(run, n) {
    // names the shop as well as the owner, so it can be found
    if (n.k === 'fedUp') {
      const who = { owner: NS.name.owner(run, n.shop), shop: NS.name.short(run, n.shop), rival: NS.name.rival(n.r) };
      return t('notice.fedUpAt', who);
    }
    if (n.k === 'board') return t('notice.board', { week: n.week });
    if (n.k === 'shipped') return t('notice.shipped', { feature: NS.name.feature(n.feature), n: n.n });
    if (n.k === 'ignored') return t('notice.ignored', { hotel: NS.name.shop(run, n.shop) });
    if (n.k === 'mia') return t('notice.mia', { feature: NS.name.feature(n.feature), shop: NS.name.short(run, n.shop) });
    if (n.k === 'jack') return t('notice.jack');
    if (['brandOpen', 'faded', 'paused', 'growOpen', 'buyoutOpen', 'upOpen', 'upTop'].includes(n.k)) return t('notice.' + n.k);
    if (n.k === 'brandUp') return t('notice.brandUp', { n: n.n });
    if (n.k === 'knock' || n.k === 'lapsed') return t('notice.' + n.k, { shop: NS.name.short(run, n.shop) });
    if (n.k === 'arrived') return t('notice.arrived', { amount: PT.fmt.money(n.amount) });
    if (n.k === 'productOpen') return t('notice.productOpen', { product: t('product.' + n.p + '.name') });
    if (n.k === 'badDebt') {
      return t('notice.badDebt', { shop: NS.name.short(run, n.shop), amount: PT.fmt.money(PT.balance.grow.bad) });
    }
    if (n.k === 'struggle') {
      const yours = run.shops[n.shop].owner === 'you';
      return t(yours ? 'notice.struggle.yours' : 'notice.struggle', { shop: NS.name.short(run, n.shop) });
    }
    if (n.k === 'opened' || n.k === 'joined') return t('notice.' + n.k, { shop: NS.name.short(run, n.shop) });
    if (n.k === 'newRival') return t('notice.newRival', { rival: NS.name.rival(n.r), shop: NS.name.short(run, n.shop) });
    if (n.k === 'summer' || n.k === 'winter' || n.k === 'market') return t('notice.' + n.k);
    if (n.k === 'seasonOver') return t('notice.season.over');
    if (n.k === 'moving') return t('notice.moving', { shop: NS.name.short(run, n.shop) });
    if (n.k === 'seenOff') {
      return t('notice.seenOff', { rival: NS.name.rival(n.r), amount: PT.fmt.money(PT.balance.duel.prize) });
    }
    if (n.k === 'kit') return t('notice.kit', { rival: NS.name.rival(n.r), shop: NS.name.short(run, n.shop) });
    if (n.k === 'callOut') return t('notice.callOut', { rival: NS.name.rival(n.r), shop: NS.name.short(run, n.shop) });
    if (n.k === 'copied') return t('notice.copied', { rival: NS.name.rival(n.r), n: n.n });
    return n.k === 'intro' ? t('intro.' + n.week) : null;
  }

  // an owner who has since left that rival is no longer news
  const stale = (run, n) => (n.k === 'fedUp' && run.shops[n.shop].owner !== n.r)
    || (n.k === 'callOut' && !(run.call && run.call.shop === n.shop))
    || (n.k === 'struggle' && !run.shops[n.shop].struggle)
    || (n.k === 'knock' && !(run.knock && run.knock.shop === n.shop && run.shops[n.shop].owner !== 'you'))
    || (n.k === 'lapsed' && !(run.shops[n.shop].owner === 'you' && run.shops[n.shop].contract === run.week - 1));

  // this week's news, newest first to teach: the week before the first review says what the Board bars are
  function news(run, pv) {
    const soon = run.week === 4 && run.phase === 'plan' && pv.board && pv.board.show ? [{ k: 'board', week: pv.board.week }] : [];
    return [...soon, ...run.notices.filter(n => !stale(run, n))];
  }
  // the shop the news on show is about, for the ring on the town and the tap on the line
  const ABOUT_A_SHOP = ['fedUp', 'mia', 'ignored', 'kit', 'moving', 'struggle', 'opened', 'joined', 'newRival', 'badDebt',
    'callOut', 'knock', 'lapsed'];
  NS.newsShop = ctx => {
    const n = news(ctx.run, ctx.pv)[ctx.ui.noticeAt || 0];
    return n && ABOUT_A_SHOP.includes(n.k) ? n.shop : null;
  };
  // shops with an owner fed up enough to move, not yet won
  const fedUp = run => new Set(run.notices.filter(n => n.k === 'fedUp' && !stale(run, n)).map(n => n.shop));

  NS.news = Object.freeze({ words: noticeWords, list: news, fedUp });
})(globalThis.PT || (globalThis.PT = {}));
