// PT.panels.duel: the head to head: the score, the boss, the last throw and three answers (GDD 26).
(function (PT) {
  'use strict';
  const NS = PT.panels || (PT.panels = {});

  // the throws won, out of the two it takes
  function pips(n, of) {
    const { h } = PT.ui.kit;
    return h('span.pips', { role: 'img', 'aria-label': n + '/' + of },
      Array.from({ length: of }, (_, i) => h('i' + (i < n ? '.on' : ''))));
  }

  function versus(vm) {
    const { h, badge } = PT.ui.kit;
    return h('div.versus', null,
      h('span.side.me', null, badge('you', 34), pips(vm.score.you, vm.score.of)),
      h('span.boss', null, h('span.face', { 'aria-hidden': 'true' }, PT.world.portrait(vm.r, vm.mood, 56)),
        h('small', null, vm.boss)),
      h('span.side.them', null, badge(vm.r, 34, vm.label), pips(vm.score.them, vm.score.of)));
  }

  NS.duel = Object.freeze({
    render(el, vm, act) {
      const { h, view, head, badge, btn, icon } = PT.ui.kit;
      const tone = x => h('p.' + x.cls + '.tone-' + x.tone, null, x.text);
      el.append(view('duel.' + vm.kind,
        head({ badge: badge(vm.r, 34, vm.label), title: vm.title, sub: vm.sub, subTone: 'muted', close: vm.close }, act),
        h('div.body', null,
          versus(vm),
          vm.say ? h('p.say', null, '“' + vm.say + '”') : null,
          vm.reveal ? tone(Object.assign({ cls: 'throw' }, vm.reveal)) : null,
          vm.result ? tone(Object.assign({ cls: 'verdict.stamp-like' }, vm.result)) : null,
          h('div.chips', null, [vm.tell, vm.edge].filter(Boolean).map(text => h('span.tip', null, text)))),
        h('div.foot', null, vm.tactics.length
          ? h('div.row3', null, vm.tactics.map(p => {
            const el2 = btn(p, act, { icon: icon(p.icon, 20), cls: 'say3' });
            el2.dataset.tactic = p.word;
            return el2;
          }))
          : h('div.row1', null, vm.buttons.map(b => btn(b, act))))));
    },
  });
})(globalThis.PT || (globalThis.PT = {}));
