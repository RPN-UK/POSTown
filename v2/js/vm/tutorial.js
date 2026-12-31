// PT.vm.tutorial: the one instruction of run 1 that fits this moment (GDD 14), or null.
// The rules say which step it is (PT.sim.tut); an open shop panel or a result view turns it into the step it shows.
// -> {step, line, shop: i|null (who it is about), ring: i|'endWeek'|null, lockShop: i|null}
(function (PT) {
  'use strict';
  const NS = PT.vm || (PT.vm = {});
  const t = (key, params) => PT.t(key, params);
  const { ROSA, TONY } = PT.shops;

  // while a shop's panel is open, the step that pointed at it says what to do inside
  const INSIDE = { 1: 2, 4: 5, 13: 14 };
  const RINGS = [1, 4, 8, 10, 13];
  const short = (run, i) => NS.name.short(run, i);

  const LINES = {
    1: () => t('tut.1'),
    2: () => t('tut.2'),
    3: ({ run }) => t('tut.3', { shop: short(run, ROSA), amount: PT.fmt.moneyDelta(NS.kit.baseFee(run.shops[ROSA])) }),
    4: ({ run, pv }) => t('tut.4', { shop: short(run, TONY), n: t('num.' + Math.max(1, Math.min(4, pv.shops[TONY].yours))) }),
    5: () => t('tut.5'),
    6: ({ run }) => (run.shops[TONY].shutBy === 'said' ? t('tut.6no') : t('tut.6')),
    7: ({ pv, run }) => t('tut.7', { goal: pv.goal, amount: NS.kit.takingsAim(run.difficulty) }),
    8: ({ run }, i) => (i === null ? t('tut.8grey') : t('tut.8', { shop: short(run, i) })),
    9: ({ run, pv }) => t('tut.9', { street: NS.name.street(run, Math.max(0, pv.streets.indexOf('you'))) }),
    10: () => t('tut.10'),
    11: () => t('tut.11'),
    12: () => t('tut.12', { rival: NS.name.rival('titan') }),
    13: ({ run, pv }, i) => {
      const q = pv.threats.find(x => x.shop === i);
      return t('tut.13', { rival: NS.name.rival(q ? q.r : 'titan'), shop: short(run, i) });
    },
    // only while the button it talks about can be pressed and would save the shop
    14: ({ run, pv }, i) => {
      const can = pv.threats.some(x => x.shop === i && x.falls && !x.cancelled && x.savable) && !pv.shops[i].canAdd;
      return can && PT.sim.check(run, { type: 'look', shop: i }).ok ? t('tut.14') : null;
    },
    15: () => t('tut.15'),
    16: ({ run }) => lesson(run),
  };

  // step 16's words: how the first attack ended
  function lesson(run) {
    const found = run.recap && run.recap.tut;
    if (!found) return null;
    const params = { shop: short(run, found.shop), rival: NS.name.rival(found.r), n: found.n };
    return found.k === 'tut16lost' ? t('tut.16lost', params) : t('tut.16held', params);
  }

  function make(ctx, step, shop, lockShop) {
    const line = LINES[step](ctx, shop);
    if (!line) return null;
    const ring = step === 6 ? 'endWeek' : RINGS.includes(step) && shop !== null ? shop : null;
    return { step, line, shop, ring, lockShop };
  }

  NS.tutorial = function (ctx) {
    const run = ctx && ctx.run;
    if (!run || !run.run1 || run.tut.off || run.phase === 'over') return null;
    const route = ctx.route || {}, open = route.name === 'shop' && route.args ? route.args.i : null;
    // step 3 is the answer to Rosa's pitch
    const result = ctx.ui && ctx.ui.result;
    if (result && open === ROSA && result.shop === ROSA && run.week === 1 && run.shops[ROSA].owner === 'you') {
      return make(ctx, 3, ROSA, null);
    }
    const at = PT.sim.tut(run);
    const lockShop = at && at.lock && at.lock.type === 'pitch' ? at.lock.shop : null;
    // step 11: the first time a loyal shop is opened, in any week
    const seen = ctx.save && ctx.save.meta && ctx.save.meta.seen.needs;
    if (open !== null && !seen && ctx.pv.shops[open].tag === 'needs') return make(ctx, 11, open, lockShop);
    if (!at) return null;
    const inside = open !== null && open === at.shop && INSIDE[at.step];
    return make(ctx, inside || at.step, at.shop, lockShop);
  };
})(globalThis.PT || (globalThis.PT = {}));
