// PT.panels.grow and growDetail: the four numbers, the money tools, your name and the price plan (GDD 25).
(function (PT) {
  'use strict';
  const NS = PT.panels || (PT.panels = {});

  function tile(x, act) {
    const { h, icon, tapped } = PT.ui.kit;
    const cls = x.state === 'built' ? '.on' : x.state === 'locked' ? '.off' : '';
    return h('button.tile' + cls, {
      type: 'button', 'aria-label': x.name + ', ' + x.price, data: { key: 'g:' + x.id }, onClick: tapped(() => act(x.intent)),
    }, [h('span.face', null, icon(x.icon, 22)), h('b', null, x.name), h('span.price', null, x.price)]);
  }

  // the plan you are on is marked, not switched off
  function plan(p, act) {
    const { h, btn } = PT.ui.kit;
    if (!p.selected) return btn(p, act, { cls: 'plan' });
    return h('span.plan.chosen', { role: 'status' }, h('b', null, p.label), h('small', null, p.sub));
  }

  NS.grow = Object.freeze({
    render(el, vm, act) {
      const { h, view, head } = PT.ui.kit;
      el.append(view('grow',
        head({ title: vm.title, close: vm.close }, act),
        h('div.body', null,
          h('dl.stats', null, vm.stats.map(s => h('div.' + s.key, null, h('dt', null, s.label), h('dd', null, s.text)))),
          h('div.tiles4', null, vm.tiles.map(x => tile(x, act))),
          h('div.plans', null, vm.plans.map(p => plan(p, act))),
          vm.note ? h('p.fact', null, vm.note) : null)));
    },
  });

  NS.growDetail = Object.freeze({
    render(el, vm, act) {
      const { h, view, head, icon, btn } = PT.ui.kit;
      el.append(view('hq-detail',
        head({ back: vm.back, title: vm.title, close: vm.close }, act),
        h('div.body', null, h('div.detail', null,
          h('span.detail-art', { 'aria-hidden': 'true' }, icon(vm.icon, 40)),
          h('div.detail-words', null, vm.lines.map((text, i) => h('p' + (i ? '' : '.lead'), null, text))))),
        h('div.foot', null, vm.button ? btn(vm.button, act) : null)));
    },
  });
})(globalThis.PT || (globalThis.PT = {}));
