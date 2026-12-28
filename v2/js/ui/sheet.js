// PT.sheet: how to play, settings, record, about and the confirm on the welcome and ending screens, drawn by the
// same panel renderers inside the one sheet (docs/ARCHITECTURE.md section 10).
(function (PT) {
  'use strict';
  let shown = null;

  // open again to redraw: the sheet stays put and only its words change
  function open(name, ctx, act) {
    const args = (ctx.route && ctx.route.args) || {};
    const at = Object.assign({}, ctx, { route: { name, args } });
    const model = Object.assign({}, PT.vm[name](at), { bare: true });
    const same = shown && shown.name === name && shown.host.isConnected;
    let host = same ? shown.host : null, key = null;
    if (host) {
      const active = document.activeElement;
      key = active && host.contains(active) ? active.dataset.key : null;
      PT.dom.clear(host);
    } else {
      host = PT.dom.h('div.sheet-panel');
      // the confirm has its own two answers: a third button under them would only confuse
      PT.overlay.open({ title: model.title, body: host, closeLabel: name === 'confirm' ? null : PT.t('btn.close') });
    }
    PT.panels[name].render(host, model, act);
    if (key) {
      const again = [...host.querySelectorAll('[data-key]')].find(x => x.dataset.key === key);
      if (again) again.focus({ preventScroll: true });
    }
    shown = { name, host };
  }

  PT.sheet = Object.freeze({ open, close() { shown = null; } });
})(globalThis.PT || (globalThis.PT = {}));
