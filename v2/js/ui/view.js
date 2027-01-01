// PT.ui: HUD, panel, docked race table and live region together (docs/ARCHITECTURE.md section 10), and
// PT.ui.kit, the pieces every panel is built from. Loads after the panels: they use the kit only when drawing.
(function (PT) {
  'use strict';
  const h = (...args) => PT.dom.h(...args);
  const SWIPE = 56, ENTER_MS = 260, RESIZE_MS = 90;
  let els = null, act = null, lastCtx = null, lastKey = '', lastKeys = '', enterTimer = 0, resizeTimer = 0;

  // ---------- the kit ----------
  const icon = (name, size = 20) => PT.world.icon(name, size);
  const badge = (owner, size = 34, label) => {
    const el = PT.world.badge(owner || 'none', size);
    if (label) el.setAttribute('aria-label', label);
    return el;
  };
  const tapped = fn => () => { if (PT.audio) PT.audio.play('tap'); fn(); };
  const keyOf = model => model.intent.type + ':' + (model.intent.name || (model.intent.action && model.intent.action.type)
    || model.intent.key || '') + ':' + model.label;

  // one Btn from a view model; a payday warning sits under its label
  function btn(model, send, more) {
    const el = PT.dom.button(model.label, Object.assign({
      primary: model.primary, tone: model.tone, why: model.why, sub: model.sub, onTap: () => send(model.intent),
    }, more));
    el.dataset.key = keyOf(model);
    if (model.warn && !model.why) el.querySelector('.btn-text').append(h('small.warn-line', null, model.warn));
    return el;
  }

  const iconBtn = (name, label, fn, key) =>
    h('button.icon-btn', { type: 'button', 'aria-label': label, data: { key: key || name }, onClick: tapped(fn) }, icon(name, 22));

  const chip = c => h('span.chip.' + c.tone, null, c.icon ? icon(c.icon, 14) : null, c.text);

  // n full hearts out of `of`; the gold one is one of them and comes last. Read aloud as the number.
  function hearts(n, of, gold, size = 16) {
    const red = gold ? n - 1 : n, slots = gold ? of - 1 : of, list = [];
    for (let i = 0; i < Math.max(slots, red); i++) {
      const one = PT.world.heart(size, false);
      one.setAttribute('aria-hidden', 'true');
      if (i >= red) one.classList.add('empty');
      list.push(one);
    }
    if (gold) {
      const one = PT.world.heart(size + 1, true);
      one.setAttribute('aria-hidden', 'true');
      list.push(one);
    }
    return h('span.hearts', null, list, h('span.sr-only', null, PT.t('aria.hearts', { n })));
  }

  // badge, title and second line, then anything at the right, then Close
  function head(parts, send) {
    return h('div.head', null,
      parts.back ? iconBtn('back', PT.t('btn.back'), () => send(parts.back), 'back') : null,
      parts.badge || null,
      h('div.mid', null, h('h1', null, parts.title),
        parts.sub ? h('p.tone-' + (parts.subTone || 'muted'), null, parts.sub) : null),
      parts.right || null,
      parts.close ? iconBtn('close', PT.t('btn.close'), () => send(parts.close), 'close') : null);
  }

  const view = (name, ...kids) => h('div.view.' + name, null, kids);

  // a picture that is drawn once it has a size, and again when the size changes
  function picture(cls, draw) {
    const c = h('canvas.' + cls, { 'aria-hidden': 'true' });
    c.paint = () => { if (c.clientWidth > 0) draw(c); };
    return c;
  }
  const paint = root => root.querySelectorAll('canvas').forEach(c => c.paint && c.paint());

  const kit = Object.freeze({ h, icon, badge, btn, iconBtn, chip, hearts, head, view, picture, tapped });

  // ---------- the panel ----------
  // what had focus and how far it had scrolled, so a redraw of the same panel changes nothing under the thumb
  function remember(el) {
    const active = document.activeElement;
    const body = el.querySelector('.body');
    return {
      key: active && el.contains(active) ? active.dataset.key || '' : null,
      top: el.scrollTop, inner: body ? body.scrollTop : 0,
    };
  }
  function restore(el, kept) {
    el.scrollTop = kept.top;
    const body = el.querySelector('.body');
    if (body) body.scrollTop = kept.inner;
    if (kept.key === null) return;
    const again = [...el.querySelectorAll('[data-key]')].find(x => x.dataset.key === kept.key);
    (again || el).focus({ preventScroll: true });
  }

  function renderPanel(ctx) {
    if (!els) return;
    const model = PT.vm.panel(ctx), name = ctx.route.name, el = els.panel;
    if (!model || !PT.panels[name]) return;
    const key = name + JSON.stringify(ctx.route.args || {});
    const changed = key !== lastKey, kept = changed ? null : remember(el);
    lastCtx = ctx;
    PT.dom.clear(el);
    el.dataset.panel = name;
    if (changed) {
      el.classList.add('enter');
      clearTimeout(enterTimer);
      enterTimer = setTimeout(() => el.classList.remove('enter'), ENTER_MS);
    }
    PT.panels[name].render(el, model, act);
    // on a wide screen the home panel has room for your shops as well (css/desk.css)
    if (name === 'idle') PT.panels.desk.shops(el, PT.vm.deskShops(ctx), act);
    paint(el);
    // new buttons, in a new panel or in this one, wait out a double tap
    const keys = [...el.querySelectorAll('[data-key]')].map(x => x.dataset.key).join('|');
    if (changed || keys !== lastKeys) PT.dom.settle();
    lastKeys = keys;
    if (!changed) restore(el, kept);
    else {
      el.scrollTop = 0;
      // not on the first draw: nothing has been opened yet
      if (lastKey) el.focus({ preventScroll: true });
    }
    lastKey = key;
  }

  function renderHud(ctx) {
    if (!els) return;
    const model = PT.vm.hud(ctx);
    if (model) PT.hud.render(els.hud, model, act);
  }

  // the Race table docked under the panel on tall wide screens (GDD 15.18); CSS decides whether it shows
  function renderSide(ctx) {
    const el = els.side;
    if (!el) return;
    PT.dom.clear(el);
    const on = !!(ctx.run && ctx.pv);
    el.hidden = !(on && ctx.pv.unlocked.race && ctx.route.name !== 'race');
    if (!el.hidden) PT.panels.race.render(el, Object.assign({}, PT.vm.race(ctx), { close: null }), act);
    // the desktop dashboard's own blocks: css/desk.css shows them, and the column, on wide screens only
    if (on) PT.panels.desk.render(el, PT.vm.desk(ctx));
  }

  // swipe down on the panel is Back, from anything but idle
  function swipes(el) {
    let start = null;
    el.addEventListener('touchstart', e => {
      const box = e.target.closest && e.target.closest('.body');
      const top = (box ? box.scrollTop : 0) + el.scrollTop, at = e.touches[0];
      start = e.touches.length === 1 && top <= 0 ? { x: at.clientX, y: at.clientY } : null;
    }, { passive: true });
    el.addEventListener('touchend', e => {
      if (!start) return;
      const at = e.changedTouches[0], dy = at.clientY - start.y, dx = at.clientX - start.x;
      start = null;
      if (dy < SWIPE || Math.abs(dx) > dy / 2 || !lastCtx || lastCtx.route.name === 'idle') return;
      e.preventDefault();
      act({ type: 'back' });
    });
    el.addEventListener('touchcancel', () => { start = null; });
  }

  function mount(parts, send) {
    els = parts;
    act = send;
    lastKey = '';
    els.panel.setAttribute('tabindex', '-1');
    PT.dom.guard(els.panel);
    swipes(els.panel);
    addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => { paint(els.panel); if (els.side) paint(els.side); }, RESIZE_MS);
    });
  }

  PT.ui = Object.freeze({
    kit, mount, renderHud, renderPanel,
    render(ctx) {
      if (!els) return;
      renderHud(ctx);
      renderPanel(ctx);
      renderSide(ctx);
    },
    playText(text) {
      const el = els && els.panel.querySelector('.play-text');
      if (el) el.textContent = text;
    },
    announce(text) {
      if (!els || !els.live || !text) return;
      els.live.textContent = '';
      els.live.textContent = text;
    },
    cashPoint() {
      const coin = els && els.hud.querySelector('.coin');
      if (!coin) return { x: 0, y: 0 };
      const box = coin.getBoundingClientRect();
      return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
    },
    focusPanel() { if (els) els.panel.focus({ preventScroll: true }); },
  });
})(globalThis.PT || (globalThis.PT = {}));
