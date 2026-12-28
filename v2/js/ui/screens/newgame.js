// New game (GDD 15.15): who you are up against, the three stars and the next one to chase, how hard, Start.
// Everything you tap sits at the bottom. Drawn from PT.vm.newGame.
(function (PT) {
  'use strict';
  const NS = PT.screens || (PT.screens = {});
  let view = null, town = null;

  const faces = rivals => {
    const { h } = PT.dom;
    return h('div.ng-faces', { 'aria-hidden': 'true' }, rivals.map(r =>
      h('span.ng-face', { style: { '--who': PT.pal.OWN[r].c } }, PT.world.portrait(r, 'smug', 64), PT.world.badge(r, 20))));
  };

  const stars = list => {
    const { h } = PT.dom;
    return h('ul.ng-stars', null, list.map(star =>
      h('li' + (star.got ? '.got' : '') + (star.next ? '.ng-next' : ''), null,
        PT.world.icon('star', 24), h('b', null, star.label), h('span', null, star.rule),
        star.got ? PT.world.icon('check', 18) : null)));
  };

  function levels(list, act) {
    const { h } = PT.dom;
    return h('div.ng-levels', { role: 'group' }, list.map(level => {
      const el = PT.dom.button(level.label, { onTap: () => act(level.intent), cls: 'ng-level' });
      el.setAttribute('aria-pressed', level.selected ? 'true' : 'false');
      return el;
    }));
  }

  function render(el, vm, act) {
    const { h } = PT.dom;
    if (!view || !view.isConnected) {
      NS.newGame.leave();
      const host = h('div.ng-town');
      view = h('div.ng', null, host);
      el.append(view);
      town = NS.town(host, 'strip');
    }
    const active = view.contains(document.activeElement) ? document.activeElement : null;
    const had = active && active.getAttribute('aria-pressed') !== null ? 'level' : active ? 'start' : null;
    // the town stays; everything under it is drawn again
    while (view.children.length > 1) view.lastChild.remove();
    view.append(
      h('h1', null, vm.title),
      h('div.ng-facts', null,
        h('section.ng-rivals', null, faces(vm.rivals), h('p', null, vm.rivalsText)),
        stars(vm.stars)),
      h('div.ng-pick', null,
        levels(vm.difficulties, act),
        h('div.ng-go', null, NS.button(vm.back, act, { cls: 'ng-back' }),
          NS.button(vm.start, act, { cls: 'ng-start', primary: true }))));
    if (had) view.querySelector(had === 'level' ? '[aria-pressed="true"]' : '.ng-start').focus({ preventScroll: true });
    town.resize();
    town.setScene(vm.scene);
  }

  function leave() {
    if (town) town.destroy();
    if (view) view.remove();
    view = town = null;
  }

  NS.newGame = Object.freeze({ render, leave });
})(globalThis.PT || (globalThis.PT = {}));
