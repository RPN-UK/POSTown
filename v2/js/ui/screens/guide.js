// The picture guide (docs/GDD.md section 23): a picture on the street, a few words on a paper card, Next or Skip.
// Swiping does the same. Drawn from PT.vm.guide; the pictures are the town's own art.
(function (PT) {
  'use strict';
  const NS = PT.screens || (PT.screens = {});
  const SWIPE = 48, RESIZE_MS = 120;
  let view = null;

  function shop(data, cls) {
    const canvas = PT.dom.h('canvas.gd-shop' + (cls || ''));
    canvas.shop = data;
    return canvas;
  }
  const paint = v => v.stage.querySelectorAll('canvas').forEach(c => PT.world.drawFront(c, c.shop));

  const ART = {
    // three shops on the street, one of them being tapped
    visit: (h, art) => h('div.gd-row', null, art.shops.map((s, i) => h('div.gd-plot', null, shop(s),
      i === art.tap ? h('span.gd-tap', null, h('i'), h('i'), h('b')) : null))),
    // the owner's trouble, the three answers, and the shop turning your colour
    win: (h, art) => [
      h('p.gd-say', null, art.says),
      h('div.gd-big', null, shop(art.before), shop(art.after, '.gd-after'), h('span.gd-signed', null, art.done)),
      h('div.gd-fixes', null, art.fixes.map(f => h('span.gd-fix' + (f.picked ? '.picked' : ''), null,
        PT.world.icon(f.icon, 20), f.label))),
    ],
    // your shops paying you, a rival looking on, and the shops you need
    hold: (h, art) => [
      h('div.gd-row', null,
        art.shops.map((s, i) => h('div.gd-plot', null, shop(s), h('span.gd-coin', { data: { i } }, art.coin))),
        h('span.gd-rival', null, PT.world.portrait(art.rival, 'smug', 64))),
      h('div.gd-goal', null, PT.world.icon('flag', 22), h('div.gd-slots', null,
        Array.from({ length: art.slots }, (_, i) => h('span.slot.on', { style: { '--i': String(i) } })))),
    ],
  };

  function swipes(v) {
    let from = null;
    v.root.addEventListener('touchstart', e => {
      from = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
    }, { passive: true });
    v.root.addEventListener('touchend', e => {
      if (!from) return;
      const at = e.changedTouches[0], dx = at.clientX - from.x, dy = at.clientY - from.y;
      from = null;
      if (Math.abs(dx) < SWIPE || Math.abs(dy) > Math.abs(dx) / 2) return;
      e.preventDefault();
      // a swipe turns the page; only the button starts the game
      const intent = dx > 0 ? v.vm.back : v.vm.page < v.vm.of - 1 ? v.vm.next.intent : null;
      if (intent) v.act(intent);
    });
    v.root.addEventListener('touchcancel', () => { from = null; });
  }

  function build(el) {
    const { h } = PT.dom;
    const dots = h('ol.gd-dots', { 'aria-hidden': 'true' }), step = h('span.sr-only');
    const top = h('div.gd-top', null, dots, step);
    const stage = h('div.gd-stage', { 'aria-hidden': 'true' });
    const title = h('h1.gd-title'), text = h('p.gd-text'), foot = h('div.gd-foot');
    const words = h('div.gd-words', { 'aria-live': 'polite' }, title, text);
    const root = h('div.gd', null, top, stage, h('section.gd-card', null, words, foot));
    el.append(root);
    const made = { root, top, dots, step, stage, title, text, foot, page: null, vm: null, act: null, timer: null };
    made.resized = () => {
      clearTimeout(made.timer);
      made.timer = setTimeout(() => paint(made), RESIZE_MS);
    };
    addEventListener('resize', made.resized);
    swipes(made);
    return made;
  }

  function render(el, vm, act) {
    if (!view || !view.root.isConnected) {
      NS.guide.leave();
      view = build(el);
    }
    const v = view, { h, button, clear } = PT.dom;
    v.vm = vm;
    v.act = act;
    // drawn once a page, so a resize never starts the picture's movement again
    if (v.page === vm.page) return;
    if (v.page !== null) PT.dom.settle();
    v.page = vm.page;
    v.root.dataset.page = vm.id;
    clear(v.dots).append(...Array.from({ length: vm.of }, (_, i) => h('li' + (i === vm.page ? '.on' : ''))));
    v.step.textContent = vm.step;
    v.top.querySelectorAll('button').forEach(b => b.remove());
    if (vm.skip) v.top.append(button(vm.skip.label, { onTap: () => act(vm.skip.intent), cls: 'gd-skip quiet' }));
    v.title.textContent = vm.title;
    v.text.textContent = vm.text;
    const next = button(vm.next.label, { onTap: () => act(vm.next.intent), primary: true, tone: 'sun', cls: 'gd-next' });
    clear(v.foot).append(next);
    clear(v.stage).append(...[].concat(ART[vm.id](h, vm.art)));
    paint(v);
    next.focus({ preventScroll: true });
  }

  function leave() {
    if (!view) return;
    clearTimeout(view.timer);
    removeEventListener('resize', view.resized);
    view.root.remove();
    view = null;
  }

  NS.guide = Object.freeze({ render, leave });
})(globalThis.PT || (globalThis.PT = {}));
