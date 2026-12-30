// New game (GDD 15.15): who you are up against, the three stars and the next one to chase, how hard, Start.
// Everything you tap sits at the bottom. Drawn from PT.vm.newGame.
(function (PT) {
  'use strict';
  const NS = PT.screens || (PT.screens = {});
  let view = null, town = null;

  // each rival's face with the one thing only they do
  const faces = (rivals, moves) => {
    const { h } = PT.dom;
    return h('div.ng-faces', null, rivals.map((r, n) =>
      h('span.ng-rival', null,
        h('span.ng-face', { style: { '--who': PT.pal.OWN[r].c }, 'aria-hidden': 'true' },
          PT.world.portrait(r, 'smug', 64), PT.world.badge(r, 20)),
        h('small', null, moves[n]))));
  };

  const stars = list => {
    const { h } = PT.dom;
    return h('ul.ng-stars', null, list.map(star =>
      h('li' + (star.got ? '.got' : '') + (star.next ? '.ng-next' : ''), null,
        PT.world.icon('star', 24), h('b', null, star.label), h('span', null, star.rule),
        star.got ? PT.world.icon('check', 18) : null)));
  };

  // the five towns in a row, then what the chosen one asks of you
  function towns(list, act) {
    const { h } = PT.dom;
    return h('div.ng-towns', { role: 'group' }, list.map(town => {
      const el = PT.dom.button(town.label, {
        onTap: () => act(town.intent), cls: town.locked ? 'ng-pin locked' : 'ng-pin',
        icon: town.locked ? PT.world.icon('lock', 13) : null,
      });
      el.setAttribute('aria-label', town.name);
      el.setAttribute('aria-pressed', town.selected ? 'true' : 'false');
      return el;
    }));
  }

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
    const had = active && active.getAttribute('aria-pressed') !== null
      ? (active.closest('.ng-towns') ? 'towns' : 'levels') : active ? 'start' : null;
    // the town stays; everything under it is drawn again
    while (view.children.length > 1) view.lastChild.remove();
    view.append(
      h('h1', null, vm.title),
      h('div.ng-facts', null,
        h('section.ng-about', null, h('b', null, vm.town.goal), h('span', null, vm.town.twist),
          vm.town.carry ? h('span.ng-carry', null, vm.town.carry) : null),
        h('section.ng-rivals', null, faces(vm.rivals, vm.moves), h('p', null, vm.rivalsText)),
        stars(vm.stars)),
      h('div.ng-pick', null,
        towns(vm.towns, act),
        levels(vm.difficulties, act),
        h('div.ng-go', null, NS.button(vm.back, act, { cls: 'ng-back' }),
          NS.button(vm.start, act, { cls: 'ng-start', primary: true }))));
    const again = had === 'start' ? '.ng-start' : '.ng-' + had + ' [aria-pressed="true"]';
    if (had) view.querySelector(again).focus({ preventScroll: true });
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
