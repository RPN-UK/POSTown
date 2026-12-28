// PT.panels.card: the picture, the question and its answers with what each costs on the button (GDD 15.12).
// The first hire puts Jack and Omar side by side, with Not yet below.
(function (PT) {
  'use strict';
  const NS = PT.panels || (PT.panels = {});

  function option(o, act, side) {
    const { h, btn } = PT.ui.kit;
    const el = btn(o, act, { cls: side ? 'pick' : 'opt' });
    el.dataset.choice = o.choice;
    if (o.chips.length) el.append(h('span.costs', null, o.chips.map(c => h('span.cost.' + c.tone, null, c.text))));
    return el;
  }

  NS.card = Object.freeze({
    render(el, vm, act) {
      const { h, view, picture, iconBtn } = PT.ui.kit;
      const art = vm.faces ? h('span.art.faces', { 'aria-hidden': 'true' }, vm.faces.map(who => PT.world.portrait(who, 'glad', 40)))
        : picture('art', c => (vm.window ? PT.world.drawCutaway(c, vm.window) : PT.world.drawCardArt(c, vm.art)));
      const pair = vm.side ? vm.options.filter(o => o.choice !== 'no') : [];
      const rest = vm.options.filter(o => !pair.includes(o));
      el.append(view('card-panel',
        h('div.body', null, h('div.card-row', null, art,
          h('div.card-words', null, h('h1', null, vm.title), h('p', null, vm.body)),
          iconBtn('close', PT.t('btn.close'), () => act(vm.close), 'close'))),
        h('div.foot', null,
          pair.length ? h('div.row2', null, pair.map(o => option(o, act, true))) : null,
          rest.map(o => option(o, act, false)))));
    },
  });
})(globalThis.PT || (globalThis.PT = {}));
