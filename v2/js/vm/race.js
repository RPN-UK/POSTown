// PT.vm.race: the four companies by shops held, and what the next board review wants (GDD 15.11). Pure.
(function (PT) {
  'use strict';
  const NS = PT.vm || (PT.vm = {});
  const { t, M, holder } = NS.kit;

  NS.race = function (ctx) {
    const { run, pv } = ctx, goal = pv.goal, b = pv.board;
    const rows = pv.ranks.map(x => {
      const you = x.id === 'you';
      return {
        rank: x.rank, id: x.id, name: you ? t('race.you') : NS.name.rival(x.id), label: holder(x.id), count: x.count, goal,
        tag: you ? null : x.out ? t('race.out') : t('rival.' + x.id + '.tag'),
        habit: you ? null : t('rival.' + x.id + '.habit'), you, out: !!x.out, mood: you ? null : x.mood,
        crown: you ? run.crown : run.rivalCrown[x.id] || 0,
      };
    });
    // each target with where you stand now, so the board is never a surprise
    const board = b ? t('race.board', {
      week: b.week, shops: b.shops.join('/'), takings: b.takings.map(M).join('/'), happy: b.happy.join('/'),
    }) : null;
    return { title: t('race.title', { goal }), rows, board, close: { type: 'back' } };
  };
})(globalThis.PT || (globalThis.PT = {}));
