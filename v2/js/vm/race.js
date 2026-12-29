// PT.vm.race: the four companies by shops held, and what the next board review wants (GDD 15.11). Pure.
(function (PT) {
  'use strict';
  const NS = PT.vm || (PT.vm = {});
  const { t, M, holder } = NS.kit;

  NS.race = function (ctx) {
    const { run, pv } = ctx, goal = pv.goal, b = pv.board, shops = pv.win.type === 'shops';
    const rows = pv.ranks.map(x => {
      const you = x.id === 'you';
      return {
        rank: x.rank, id: x.id, name: you ? t('race.you') : NS.name.rival(x.id), label: holder(x.id), count: x.count,
        // where your goal is not a count of shops, the bars measure everyone against the line that wins a rival the town
        goal: you && shops ? goal : PT.balance.rivalCrownShops, of: you ? pv.win.weeks : PT.balance.crownWeeks,
        tag: you ? null : x.out ? t('race.out') : t('rival.' + x.id + '.tag'),
        // what only this rival does, and the answer to it
        habit: you ? null : t('move.rule.' + PT.rivals.INFO[x.id].move, { amount: M(PT.balance.lockFee) }),
        you, out: !!x.out, mood: you ? null : x.mood,
        crown: you ? run.crown : run.rivalCrown[x.id] || 0,
      };
    });
    // each target with where you stand now, so the board is never a surprise
    const board = b ? t('race.board', {
      week: b.week, shops: b.shops.join('/'), takings: b.takings.map(M).join('/'), happy: b.happy.join('/'),
    }) : null;
    const words = NS.goal.words(pv.win);
    const title = shops ? t('race.title', { goal }) : t('goal.for', { goal: words, weeks: pv.win.weeks });
    return { title, rows, board, close: { type: 'back' } };
  };
})(globalThis.PT || (globalThis.PT = {}));
