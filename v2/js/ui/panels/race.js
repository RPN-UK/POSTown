// PT.panels.race: who holds how many, and the next board review (GDD 15.11). Also the docked table (no Close).
(function (PT) {
  'use strict';
  const NS = PT.panels || (PT.panels = {});

  // a rival's habit is read on its row, under its name and bar
  function row(r) {
    const { h, badge } = PT.ui.kit;
    const fill = h('u', { style: { '--fill': Math.min(1, r.count / r.goal), '--own': PT.pal.OWN[r.id].c } });
    return h('li' + (r.you ? '.me' : '') + (r.out ? '.out' : ''), null,
      h('span.place', null, String(r.rank)), badge(r.id, 22, r.label),
      h('span.who', null,
        h('span.line', null, h('span.n', null, r.name), h('i', { 'aria-hidden': 'true' }, fill),
          h('b', null, String(r.count)), h('em', null, [r.out ? r.tag : null, r.crown ? r.crown + '/' + r.of : null])),
        r.habit && !r.out ? h('span.habit', null, r.habit) : null,
        r.score && !r.out ? h('span.h2h' + (r.score.foe ? '.foe' : ''), null, r.score.text) : null));
  }

  NS.race = Object.freeze({
    render(el, vm, act) {
      const { h, view, head, btn } = PT.ui.kit;
      el.append(view('race' + (vm.buy ? '.sale' : ''),
        head({ title: vm.title, close: vm.close }, act),
        h('ol.rank', null, vm.rows.map(row)),
        vm.buy ? btn(vm.buy, act, { cls: 'buyout' }) : null,
        vm.board ? h('p.board-line', null, vm.board) : null));
    },
  });
})(globalThis.PT || (globalThis.PT = {}));
