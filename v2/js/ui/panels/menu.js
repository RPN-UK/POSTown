// PT.panels.menu, settings, howto, record, about and confirm (GDD 15.13, 15.15).
// All but the menu also draw inside the welcome sheet (vm.bare): then there is no head row and no Close.
(function (PT) {
  'use strict';
  const NS = PT.panels || (PT.panels = {});
  const ART = { tap: 'people', goal: 'flag' };

  function page(el, name, vm, act, body, foot, sub, right) {
    const { h, view, head } = PT.ui.kit;
    el.append(view(name,
      vm.bare ? null : head({ title: vm.title, sub, subTone: 'ink', right, close: vm.close }, act),
      h('div.body', null, body),
      foot ? h('div.foot', null, foot) : null));
  }

  NS.menu = Object.freeze({
    render(el, vm, act) {
      const { h, view, btn } = PT.ui.kit;
      el.append(view('menu',
        h('h1.sr-only', null, vm.title),
        h('div.menu-grid', null, vm.items.map(item =>
          btn({ label: item.label, intent: item.intent }, act, { cls: 'item-' + item.id, primary: false })))));
    },
  });

  NS.settings = Object.freeze({
    render(el, vm, act) {
      const { h, btn, tapped } = PT.ui.kit;
      const row = r => h('div.set-row', { role: 'group', 'aria-label': r.label },
        h('span.set-name', null, r.label),
        h('div.seg', null, r.options.map(o => h('button' + (o.value === r.value ? '.on' : ''), {
          type: 'button', 'aria-pressed': o.value === r.value ? 'true' : 'false', data: { key: r.key + ':' + o.value },
          onClick: tapped(() => act({ type: 'set', key: r.key, value: o.value })),
        }, o.label))));
      // In the panel the Install button sits in the head: a fourth row would not fit a short phone without scrolling.
      // On the welcome sheet (no head there) the name and the button share a row.
      const button = vm.install && vm.install.button ? btn(vm.install.button, act) : null;
      const inHead = !vm.bare && !!button;
      const install = vm.install && !inHead ? h('div.install' + (button ? '.with-btn' : ''), null,
        h('p', null, h('b', null, vm.install.label), vm.install.text ? ' ' + vm.install.text : null), button) : null;
      page(el, 'settings', vm, act, [vm.rows.map(row), install], null, null, inHead ? button : null);
    },
  });

  // drawn by the town's own painter, so the key can be matched by eye
  function sign(id) {
    if (id === 'heart' || id === 'gold') return PT.world.heart(22, id === 'gold');
    const canvas = PT.ui.kit.h('canvas.sign');
    PT.world.drawSign(canvas, id);
    return canvas;
  }

  NS.howto = Object.freeze({
    render(el, vm, act) {
      const { h, icon, btn } = PT.ui.kit;
      const art = a => (a === 'hearts' ? PT.world.heart(32, false) : icon(ART[a], 32));
      const steps = h('ol.steps', null, vm.steps.map(s => h('li', null, h('span.step-art', { 'aria-hidden': 'true' }, art(s.art)),
        h('p', null, s.text))));
      const key = h('ul.signs', null, vm.signs.map(s => h('li', null, h('span', { 'aria-hidden': 'true' }, sign(s.id)), s.text)));
      // the sheet scrolls, so it takes both pages at once and Close does the job of Got it
      if (vm.bare) { page(el, 'howto', vm, act, [btn(vm.replay, act), steps, key, h('p.rule', null, vm.rule)], null); return; }
      // in the panel the rule stands under the title, so the key fits without scrolling
      if (vm.page === 'signs') { page(el, 'howto', vm, act, key, btn(vm.button, act), vm.rule); return; }
      page(el, 'howto', vm, act, steps, h('div.row2', null, btn(vm.more, act), btn(vm.button, act)));
    },
  });

  NS.record = Object.freeze({
    render(el, vm, act) {
      const { h, icon } = PT.ui.kit;
      const star = (got, label) => h('span.star' + (got ? '.got' : ''), { role: 'img', 'aria-label': label, data: { got: got ? 1 : 0 } },
        icon('star', 20));
      page(el, 'record', vm, act, [
        h('div.stars', null,
          h('span'), vm.starNames.map(name => h('b', null, name)),
          vm.stars.map(level => [h('span', null, level.label), level.got.map((got, i) => star(got, vm.starNames[i]))])),
        h('p.endings', null, vm.endings),
        vm.runs.length ? h('ul.runs', null, vm.runs.map(r => h('li', null, r))) : h('p.fact', null, vm.empty),
      ]);
    },
  });

  NS.about = Object.freeze({
    render(el, vm, act) {
      const { h } = PT.ui.kit;
      page(el, 'about', vm, act, [h('p', null, vm.body), h('p.fact', null, vm.version)]);
    },
  });

  NS.confirm = Object.freeze({
    render(el, vm, act) {
      const { h, btn } = PT.ui.kit;
      // in the sheet, Close already keeps the run; both buttons still show
      page(el, 'confirm', vm, act, h('p.ask', null, vm.text), h('div.row2', null, btn(vm.keep, act), btn(vm.go, act)));
    },
  });
})(globalThis.PT || (globalThis.PT = {}));
