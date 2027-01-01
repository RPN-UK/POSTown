// PT.panels.desk: the extra blocks of the left dashboard. css/desk.css shows them on wide screens only.
(function (PT) {
  'use strict';
  const NS = PT.panels || (PT.panels = {});

  NS.desk = Object.freeze({
    // under the move cards, above the dock
    shops(el, vm, act) {
      const { h, hearts, chip, tapped } = PT.ui.kit;
      const row = s => h('li', null, h('button.own', {
        type: 'button', data: { key: 'own:' + s.i }, onClick: tapped(() => act({ type: 'go', name: 'shop', args: { i: s.i } })),
      }, h('span.own-name', null, s.name), hearts(s.hearts, s.cap, false, 13), h('span.own-pays', null, s.pays),
      s.mark ? chip(s.mark) : null));
      const box = h('div.desk-shops', null, h('h2', null, vm.title),
        vm.none ? h('p.tone-muted', null, vm.none) : h('ul', null, vm.rows.map(row)));
      const dock = el.querySelector('.dock');
      if (dock) dock.before(box);
    },
    render(el, vm) {
      const { h } = PT.ui.kit;
      const row = (r, cls) => [h('span' + cls, null, r.label), h('b.tone-' + r.tone + cls, null, r.text)];
      if (vm.goal) el.append(h('p.desk.desk-goal', null, vm.goal));
      if (vm.money) {
        el.append(h('div.desk.desk-money', null, h('h2', null, vm.money.title),
          h('div.ledger', null, vm.money.rows.map(r => row(r, '')), row(vm.money.total, '.tot'))));
      }
      el.append(h('div.desk.desk-keys', null, h('h2', null, vm.keysTitle),
        h('ul', null, vm.keys.map(k => h('li', null, h('kbd', null, k.key), h('span', null, k.label))))));
    },
  });
})(globalThis.PT || (globalThis.PT = {}));
