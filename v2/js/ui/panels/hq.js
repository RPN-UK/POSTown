// PT.panels.hq (eight tiles, none of which spends) and PT.panels.hqDetail (GDD 15.9).
(function (PT) {
  'use strict';
  const NS = PT.panels || (PT.panels = {});
  const OFF = ['locked', 'gone', 'leaving'];
  const HELD = ['hired', 'built'];

  function tile(state, key, label, onTap, kids) {
    const { h, tapped } = PT.ui.kit;
    const cls = HELD.includes(state) ? '.on' : OFF.includes(state) ? '.off' : '';
    return h('button.tile' + cls, { type: 'button', 'aria-label': label, data: { key }, onClick: tapped(onTap) }, kids);
  }

  function person(p, act) {
    const { h } = PT.ui.kit;
    return tile(p.state, 'who:' + p.who, [p.name, p.words, p.price].join(', '), () => act(p.intent), [
      h('span.face', { 'aria-hidden': 'true' }, PT.world.portrait(p.who, p.state === 'hired' ? 'glad' : 'smug', 28)),
      h('b', null, p.name), h('span.words', null, p.words), h('span.price', null, p.price),
    ]);
  }

  function feature(f, act) {
    const { h, icon } = PT.ui.kit;
    return tile(f.state, 'f:' + f.f, [f.name, f.price, f.count].filter(Boolean).join(', '), () => act(f.intent), [
      h('span.face', null, icon(f.f, 22)),
      h('b', null, f.name), h('span.price', null, f.price), f.count ? h('span.words.count', null, f.count) : null,
    ]);
  }

  NS.hq = Object.freeze({
    render(el, vm, act) {
      const { h, view, head, picture } = PT.ui.kit;
      el.append(view('hq',
        head({ title: vm.title, sub: vm.sub, close: vm.close }, act),
        vm.locked
          ? h('div.body', null, h('div.card-row', null, picture('art', c => PT.world.drawCardArt(c, 'hq')),
            h('div.card-words', null, h('p.lead', null, vm.locked))))
          : h('div.tiles4', null, vm.people.map(p => person(p, act)), vm.features.map(f => feature(f, act)))));
    },
  });

  NS.hqDetail = Object.freeze({
    render(el, vm, act) {
      const { h, view, head, icon, btn } = PT.ui.kit;
      const art = vm.who ? PT.world.portrait(vm.who, 'glad', 56) : icon(vm.feature, 40);
      el.append(view('hq-detail',
        head({ back: vm.back, title: vm.title, close: vm.close }, act),
        h('div.body', null, h('div.detail', null,
          h('span.detail-art', { 'aria-hidden': 'true' }, art),
          h('div.detail-words', null, vm.lines.map((text, i) => h('p' + (i ? '' : '.lead'), null, text))))),
        h('div.foot', null, vm.button ? btn(vm.button, act) : null)));
    },
  });
})(globalThis.PT || (globalThis.PT = {}));
