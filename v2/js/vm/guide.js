// PT.vm.guide: the picture guide a new player sees before the first week (docs/GDD.md section 23): three pictures
// of the real town with a few words each. Pure.
(function (PT) {
  'use strict';
  const NS = PT.vm || (PT.vm = {});
  const { t, M, btn, baseFee, takingsAim } = NS.kit;
  const PAGES = Object.freeze(['visit', 'win', 'hold']);
  // the shops of run 1 that the pictures show: Rosa's (Mammoth's), Tony's (unsigned) and a Nimbus shop
  const { ROSA, TONY } = PT.shops;
  const THIRD = 4, FIXES = ['drops', 'price', 'people'];

  NS.guide = function (ctx) {
    const asked = ctx.ui.guide ? ctx.ui.guide.page : 0, page = Math.max(0, Math.min(PAGES.length - 1, asked | 0));
    const id = PAGES[page], last = page === PAGES.length - 1;
    const run = PT.sim.newRun({ seed: 1, difficulty: 'normal', run1: true }), pv = PT.sim.preview(run);
    const scene = NS.town(Object.assign({}, ctx, { run, pv, route: { name: 'idle', args: {} } }), 'welcome');
    const shop = (i, patch) => Object.assign({}, scene.shops[i], { tag: null, say: null, prop: null }, patch);
    const mine = { owner: 'you', hearts: 2 };
    const art = {
      visit: () => ({ shops: [shop(ROSA), shop(TONY), shop(THIRD)], tap: 1 }),
      win: () => ({
        before: shop(ROSA), after: shop(ROSA, Object.assign({ glad: true }, mine)), says: t('guide.win.says'),
        fixes: FIXES.map((word, i) => ({ icon: word, label: t('pitch.' + word), picked: i === 0 })),
        done: t('town.signed'),
      }),
      hold: () => ({
        shops: [shop(ROSA, mine), shop(TONY, mine)], coin: '+' + M(baseFee(run.shops[ROSA])),
        rival: 'titan', slots: pv.goal,
      }),
    }[id]();
    return {
      id, page, of: PAGES.length, step: t('guide.step', { n: page + 1, of: PAGES.length }),
      title: t('guide.' + id + '.title'),
      text: t('guide.' + id + '.text', { goal: pv.goal, weeks: pv.win.weeks, n: run.visits, amount: takingsAim() }),
      art,
      next: btn(t(last ? 'guide.go' : 'guide.next'), last ? { type: 'guideDone' } : { type: 'guidePage', page: page + 1 },
        { primary: true, tone: 'sun' }),
      skip: last ? null : btn(t('btn.skip'), { type: 'guideDone' }),
      back: page > 0 ? { type: 'guidePage', page: page - 1 } : null,
    };
  };
  NS.guide.PAGES = PAGES.length;
})(globalThis.PT || (globalThis.PT = {}));
