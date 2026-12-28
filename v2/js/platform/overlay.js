// The one sheet (GDD 19.6): a dialog in #layer, used on the welcome screen only. Never stacked or queued.
// It only draws and closes. Back and Esc are handled by PT.router and the app, which call close().
(function (PT) {
  'use strict';
  let current = null;
  const BEHIND = ['hud', 'town', 'panel', 'screen'];

  function drop() {
    const was = current;
    current = null;
    was.veil.remove();
    for (const el of was.locked) el.inert = false;
    return was;
  }
  function close() {
    if (!current) return;
    const { from, onClose } = drop();
    if (from && from.isConnected && from.focus) from.focus({ preventScroll: true });
    if (onClose) onClose();
  }
  // spec: { title, body: node | node[], closeLabel, onClose }. Opening again replaces the sheet without calling onClose.
  // closeLabel null means no foot button; Esc, Back and the veil still close it.
  function open(spec) {
    const { h } = PT.dom;
    const from = current ? drop().from : document.activeElement;
    const body = h('div.sheet-body', null, spec.body);
    const shut = spec.closeLabel === null ? null
      : h('button.btn.sheet-close', { type: 'button', onClick: close }, spec.closeLabel || 'Close');
    const card = h('section.sheet', { role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'sheet-title', tabindex: '-1' },
      h('header.sheet-head', null, h('h2', { id: 'sheet-title' }, spec.title || '')), body,
      shut ? h('footer.sheet-foot', null, shut) : null);
    const veil = h('div.veil', { onClick: e => { if (e.target === veil) close(); } }, card);
    const locked = BEHIND.map(id => document.getElementById(id)).filter(el => el && !el.inert);
    document.getElementById('layer').appendChild(veil);
    for (const el of locked) el.inert = true;
    PT.dom.guard(veil);
    PT.dom.settle();
    current = { veil, body, from, locked, onClose: spec.onClose };
    card.focus({ preventScroll: true });
    return { el: card, body, close };
  }

  PT.overlay = Object.freeze({
    open, close,
    get isOpen() { return !!current; },
    get body() { return current ? current.body : null; },
  });
})(globalThis.PT || (globalThis.PT = {}));
