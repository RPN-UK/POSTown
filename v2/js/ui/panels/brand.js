// PT.panels.brand: your stars, what they do, and what you spend on them each week (GDD 24).
(function (PT) {
  'use strict';
  const NS = PT.panels || (PT.panels = {});

  NS.brand = Object.freeze({
    render(el, vm, act) {
      const { h, view, head, icon, btn } = PT.ui.kit;
      // the budget you are on is marked, not switched off
      const budget = p => (p.selected ? h('span.plan.chosen', { role: 'status' }, h('b', null, p.label), h('small', null, p.sub))
        : btn(p, act, { cls: 'plan' }));
      const stars = Array.from({ length: vm.most }, (_, i) => h('i' + (i < vm.stars ? '.on' : ''), null, icon('star', 30)));
      el.append(view('brand',
        head({ title: vm.title, close: vm.close }, act),
        h('div.body', null,
          h('div.stars5', { role: 'img', 'aria-label': vm.label }, stars),
          h('ul.gives', null, vm.effects.map(e => h('li', null, icon(e.icon, 18), h('span', null, e.text)))),
          h('p.fact', null, vm.note)),
        h('div.foot', null, h('div.plans', null, vm.budgets.map(budget)))));
    },
  });
})(globalThis.PT || (globalThis.PT = {}));
