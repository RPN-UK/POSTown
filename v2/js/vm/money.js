// PT.vm.money: the lines add up exactly to the next End week change (GDD 15.10). Pure.
(function (PT) {
  'use strict';
  const NS = PT.vm || (PT.vm = {});
  const { t, M, D, btn, doBtn } = NS.kit;
  const tone = v => (v > 0 ? 'good' : v < 0 ? 'bad' : 'muted');
  const LINES = [['shops', 'money.shops'], ['extras', 'money.extras'], ['towns', 'money.towns'], ['rent', 'money.rent'],
    ['wages', 'money.wages'], ['ads', 'money.ads']];

  NS.money = function (ctx) {
    const { run, pv } = ctx, lines = pv.money.lines;
    const row = (label, v) => ({ label, text: v ? D(v) : M(0), tone: tone(v) });
    let fund = null;
    if (pv.fund) {
      // what you would hand over is the share you have now less the share you would keep
      const label = t('money.raise', { amount: M(pv.fund.amount), pct: PT.fmt.pct(run.share - pv.fund.share) });
      fund = doBtn(run, { type: 'fund' }, label, { primary: true });
    }
    // a new wage or a shop about to go: the steady week differs from the next payday, so both are shown
    const odd = lines.total !== pv.money.profit;
    const market = run.lively !== false && run.week >= PT.balance.brand.from
      ? btn(t('money.marketing'), { type: 'go', name: 'brand', args: {} }) : null;
    return {
      title: t('money.title', { cash: M(run.cash), pct: PT.fmt.pct(run.share) }),
      // what the company would fetch, and how much of that is your name
      worth: market ? t('money.worth', { amount: M(pv.value.value), brand: M((run.brand || 0) * PT.balance.brand.worth) }) : null,
      market,
      // a line for something this run does not have yet is left out
      rows: LINES.filter(([key]) => lines[key] !== undefined).map(([key, label]) => row(t(label), lines[key])),
      // with a shop about to go or a bonus due, the next payday is not the steady week the HUD shows
      total: row(t(odd ? 'money.next' : 'money.week'), lines.total), steady: odd ? row(t('money.week'), pv.money.profit) : null,
      fund, close: { type: 'back' },
    };
  };
})(globalThis.PT || (globalThis.PT = {}));
