// PT.panels.money: the ledger that adds up to the next End week, and Raise when it is offered (GDD 15.10).
(function (PT) {
  'use strict';
  const NS = PT.panels || (PT.panels = {});

  NS.money = Object.freeze({
    render(el, vm, act) {
      const { h, view, head, btn } = PT.ui.kit;
      const row = (r, cls) => [h('span' + cls, null, r.label), h('b.tone-' + r.tone + cls, null, r.text)];
      el.append(view('money',
        head({ title: vm.title, close: vm.close }, act),
        h('div.body', null, h('div.ledger', null, vm.rows.map(r => row(r, '')), row(vm.total, '.tot'),
          vm.steady ? row(vm.steady, '.steady') : null), vm.worth ? h('p.fact.worth', null, vm.worth) : null),
        vm.fund || vm.market ? h('div.foot', null, h('div.' + (vm.fund && vm.market ? 'row2' : 'row1'), null,
          vm.fund ? btn(vm.fund, act) : null, vm.market ? btn(vm.market, act) : null)) : null));
    },
  });
})(globalThis.PT || (globalThis.PT = {}));
