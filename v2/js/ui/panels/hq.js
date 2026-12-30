// PT.panels.hq (two tabs of tiles, none of which spends) and PT.panels.hqDetail (GDD 15.9, 27).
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
  // a dot for each level there is, filled for each you have
  function dots(p) {
    const { h } = PT.ui.kit;
    return h('span.dots', { 'aria-hidden': 'true' }, Array.from({ length: p.max }, (_, i) => h('i' + (i < p.level ? '.on' : ''))));
  }

  function person(p, act) {
    const { h } = PT.ui.kit;
    return tile(p.state, 'who:' + p.who, [p.name, p.words, p.price].join(', '), () => act(p.intent), [
      h('span.face', { 'aria-hidden': 'true' }, PT.world.portrait(p.who, p.state === 'hired' ? 'glad' : 'smug', 28)),
      h('b', null, p.name), h('span.words', null, p.words), h('span.price', null, p.price),
    ]);
  }

  function thing(x, act) {
    const { h, icon } = PT.ui.kit;
    const level = x.pips ? PT.t('up.level', { n: x.pips.level, max: x.pips.max }) : null;
    return tile(x.state, x.key, [x.name, x.price, x.count, level].filter(Boolean).join(', '), () => act(x.intent), [
      h('span.face', null, icon(x.icon, 22)), h('b', null, x.name), h('span.price', null, x.price),
      x.count ? h('span.words.count', null, x.count) : x.pips ? dots(x.pips) : null,
    ]);
  }

  function tab(x, act) {
    const { h, tapped } = PT.ui.kit;
    return h('button.tab' + (x.selected ? '.sel' : ''), {
      type: 'button', 'aria-pressed': String(x.selected), data: { key: 'tab:' + x.id }, onClick: tapped(() => act(x.intent)),
    }, x.label);
  }

  NS.hq = Object.freeze({
    render(el, vm, act) {
      const { h, view, head, picture } = PT.ui.kit;
      el.append(view('hq',
        head({ title: vm.title, sub: vm.sub, close: vm.close }, act),
        vm.locked
          ? h('div.body', null, h('div.card-row', null, picture('art', c => PT.world.drawCardArt(c, 'hq')),
            h('div.card-words', null, h('p.lead', null, vm.locked))))
          : [h('div.tabs', null, vm.tabs.map(x => tab(x, act))),
            h('div.tiles4', null, vm.tiles.map(x => thing(x, act)), vm.people.map(p => person(p, act)))]));
    },
  });

  NS.hqDetail = Object.freeze({
    render(el, vm, act) {
      const { h, view, head, icon, btn } = PT.ui.kit;
      const art = vm.who ? PT.world.portrait(vm.who, 'glad', 56) : icon(vm.feature, 40);
      el.append(view('hq-detail',
        head({ back: vm.back, title: vm.title, close: vm.close }, act),
        h('div.body', null, h('div.detail', null,
          h('span.detail-art', { 'aria-hidden': 'true' }, art, vm.pips ? dots(vm.pips) : null),
          h('div.detail-words', null, vm.lines.map((text, i) => h('p' + (i ? '' : '.lead'), null, text))))),
        h('div.foot', null, vm.button ? btn(vm.button, act) : null)));
    },
  });
})(globalThis.PT || (globalThis.PT = {}));
