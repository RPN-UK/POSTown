// The ending (GDD 15.16): the final town, what happened, grade and stars, two of your own choices, play again.
// Drawn from PT.vm.ending.
(function (PT) {
  'use strict';
  const NS = PT.screens || (PT.screens = {});
  let view = null;

  // "Grade A" reads as a medal: the letter large, the word small above it
  function medal(grade) {
    const { h } = PT.dom, m = /^(.*?)\s*([A-F])$/.exec(grade);
    return h('p.end-medal', { data: { grade: m ? m[2] : grade } },
      m && m[1] ? h('small', null, m[1]) : null, ' ', h('b', null, m ? m[2] : grade));
  }

  const starRow = list => {
    const { h } = PT.dom;
    return h('ul.end-stars', null, list.map(star =>
      h('li' + (star.got ? '.got' : ''), { 'aria-label': star.label, data: { got: star.got ? '1' : '0' } },
        PT.world.icon('star', 30), h('span', null, star.label))));
  };

  const lines = (cls, list) => (list && list.length
    ? PT.dom.h('ul.' + cls, null, list.map(text => PT.dom.h('li', null, text))) : null);

  function build(el) {
    const { h } = PT.dom;
    const host = h('div.end-town'), card = h('div.end-card');
    const root = h('div.end', null, host, card);
    el.append(root);
    return { root, card, town: NS.town(host, 'ending') };
  }

  function render(el, vm, act) {
    const { h } = PT.dom;
    if (!view || !view.root.isConnected) {
      NS.ending.leave();
      view = build(el);
    }
    const { root, card, town } = view, facts = Array.isArray(vm.facts) ? vm.facts.join(' · ') : vm.facts;
    root.dataset.won = vm.won ? '1' : '0';
    const focused = card.contains(document.activeElement);
    PT.dom.clear(card);
    const play = NS.button(vm.play, act, { cls: 'end-play', primary: true });
    const body = h('div.end-body', null, [
      h('h1', null, vm.title),
      h('p.end-line', null, vm.line),
      h('div.end-score', null, medal(vm.grade), vm.won ? starRow(vm.stars) : null),
      h('p.end-facts', null, facts),
      vm.lesson && vm.lesson.why ? h('p.end-why', null, vm.lesson.why) : null,
      vm.lesson ? h('p.end-tip', null, vm.lesson.tip) : null,
      lines('end-carry', vm.carry),
      lines('end-quotes', vm.quotes),
      lines('end-missed', vm.missed),
    ]);
    // the buttons never scroll away
    const foot = h('div.end-foot', null,
      play,
      h('div.end-row', null,
        vm.fresh ? NS.button(vm.fresh, act) : null,
        NS.button(vm.share, act, { icon: PT.world.icon('share', 18) }),
        NS.button(vm.record, act, { icon: PT.world.icon('star', 18) })));
    card.append(body, foot);
    if (focused) play.focus({ preventScroll: true });
    town.resize();
    town.setScene(vm.scene);
  }

  function leave() {
    if (!view) return;
    view.town.destroy();
    view.root.remove();
    view = null;
  }

  NS.ending = Object.freeze({ render, leave });
})(globalThis.PT || (globalThis.PT = {}));
