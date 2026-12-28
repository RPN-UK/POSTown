// The welcome page (GDD 15.14, ART 7): the town itself, alive, with the shop sign over it and a paper card under
// it. Drawn from PT.vm.welcome. Also PT.screens.button and .town, shared with the other full screens.
(function (PT) {
  'use strict';
  const NS = PT.screens || (PT.screens = {});
  const ENTRANCE_MS = 1300, LATER_MS = 300;
  const ICONS = { howto: 'help', settings: 'gear', record: 'star' };
  let view = null;

  // one Btn from a view model
  function button(btn, act, extra = {}) {
    return PT.dom.button(btn.label, {
      onTap: () => act(btn.intent), primary: btn.primary, tone: btn.tone, why: btn.why, sub: btn.sub, ...extra,
    });
  }

  // a town of its own for a full screen: looked at, never tapped
  function town(host, mode) {
    return PT.world.mount(host, {
      mode, fx: null, cashPoint: () => ({ x: 0, y: 0 }), onTap: () => {}, onBeat: () => {}, reduced: PT.dom.reduced,
    });
  }

  function wordmark() {
    const mark = PT.world.wordmark();
    if (!mark || !mark.childElementCount) return PT.dom.h('div.w-sign', { 'aria-hidden': 'true' }, 'POStown');
    mark.classList.add('wordmark');
    mark.setAttribute('aria-hidden', 'true');
    return mark;
  }

  function build(el) {
    const { h } = PT.dom;
    const host = h('div.w-town'), head = h('div.w-head'), card = h('div.w-card');
    const sound = h('button.icon-btn.w-sound', { type: 'button' }), tag = h('p.w-tag');
    head.append(h('h1.sr-only', null, 'POStown'), wordmark(), tag);
    const root = h('div.w', null, h('div.w-sky', { 'aria-hidden': 'true' }), host, sound, head, card);
    el.append(root);
    const made = { root, head, tag, card, sound, town: town(host, 'welcome'), timer: null, entering: false, intent: null, act: null };
    sound.addEventListener('click', () => { PT.audio.play('tap'); made.act(made.intent); });
    // any tap finishes the entrance
    root.addEventListener('pointerdown', () => settle(made), { passive: true });
    return made;
  }

  function settle(v) {
    if (!v.entering) return;
    v.entering = false;
    clearTimeout(v.timer);
    v.root.classList.remove('enter', 'later');
    v.town.skip();
  }

  // the first visit gets the whole entrance; after that only the card slides up
  function arrive(v, fresh) {
    if (PT.dom.reduced()) {
      // a 150 ms fade over a still town; ?still=1 shows the end state at once
      if (!PT.flags.still) v.root.classList.add('fade');
      return;
    }
    v.entering = true;
    v.root.classList.add(fresh ? 'enter' : 'later');
    v.timer = setTimeout(() => {
      v.entering = false;
      v.root.classList.remove('enter', 'later');
    }, fresh ? ENTRANCE_MS : LATER_MS);
    if (fresh) v.town.enter();
  }

  // ---------- the card ----------
  const slots = (filled, of) => {
    const { h } = PT.dom;
    return h('div.bar.w-bar', { 'aria-hidden': 'true' },
      Array.from({ length: of }, (_, i) => h('span.slot' + (i < filled ? '.on' : ''))));
  };
  const isRival = id => !!id && id !== 'you' && id !== 'none';

  function progress(p) {
    const { h } = PT.dom;
    const stars = p.stars && p.stars.length
      ? h('span.w-stars', null, p.stars.map(label => h('span', null, PT.world.icon('star', 14), label))) : null;
    const face = isRival(p.cliffOwner) ? PT.world.portrait(p.cliffOwner, 'smug', 40) : PT.world.icon('flag', 24);
    return [
      h('div.w-progress', null, h('b', null, p.week), stars),
      h('div.w-place', null, p.place),
      slots(p.filled, p.goalN),
      p.cliff ? h('div.w-cliff', null, face, h('span', null, p.cliff)) : null,
    ];
  }

  function body(vm) {
    const { h } = PT.dom, out = [];
    if (vm.progress) out.push(...progress(vm.progress));
    if (vm.result) out.push(h('p.w-result', null, PT.world.icon('flag', 22), h('b', null, vm.result)));
    if (vm.chase) out.push(h('p.w-chase', null, PT.world.icon('star', 18), h('span', null, vm.chase)));
    if (vm.notice) out.push(h('p.w-notice', { role: 'status' }, vm.notice));
    if (vm.goal && !vm.progress && !vm.result && vm.state !== 'unreadable' && vm.state !== 'unseen') {
      out.push(h('p.w-goal', null, PT.world.icon('flag', 18), vm.goal));
    }
    return out;
  }

  function secondary(list, act) {
    if (!list.length) return null;
    const two = list.length === 2;
    const buttons = list.map(btn => {
      const name = btn.intent && btn.intent.name;
      return button(btn, act, two && ICONS[name] ? { icon: PT.world.icon(ICONS[name], 18) } : {});
    });
    return PT.dom.h('div.w-row' + (list.length === 3 ? '.three' : ''), null, buttons);
  }

  // keep the board clear of the sign and the card, wherever the layout has put them
  function frame(v) {
    const W = v.root.clientWidth, H = v.root.clientHeight;
    if (!W || !H) return;
    const beside = W > H && v.card.offsetLeft > W * 0.3;
    v.town.setInsets(beside ? { top: 8, right: W - v.card.offsetLeft + 4, bottom: 4, left: 0 }
      : { top: v.head.offsetTop + v.head.offsetHeight + 10, right: 0, bottom: H - v.card.offsetTop + 4, left: 0 });
  }

  function render(el, vm, act) {
    const first = !view || !view.root.isConnected;
    if (first) {
      NS.welcome.leave();
      view = build(el);
    }
    const v = view, { h } = PT.dom;
    v.act = act;
    v.intent = vm.sound.intent;
    v.root.dataset.state = vm.state;
    v.sound.replaceChildren(PT.world.icon(vm.sound.on ? 'sound' : 'mute', 22));
    v.sound.setAttribute('aria-label', vm.sound.label);
    PT.dom.clear(v.tag);
    if (vm.tagline) v.tag.append(...vm.tagline.map(line => h('span', null, line)));
    v.tag.hidden = !vm.tagline;
    const focused = v.card.contains(document.activeElement);
    PT.dom.clear(v.card);
    const play = button(vm.primary, act, { cls: 'w-play', primary: true });
    v.card.append(...[...body(vm), play, secondary(vm.secondary, act)].filter(Boolean));
    if (focused) play.focus({ preventScroll: true });
    frame(v);
    v.town.setScene(vm.scene);
    if (first) arrive(v, vm.state === 'new');
  }

  function leave() {
    if (!view) return;
    clearTimeout(view.timer);
    view.town.destroy();
    view.root.remove();
    view = null;
  }

  NS.button = button;
  NS.town = town;
  NS.welcome = Object.freeze({ render, leave });
})(globalThis.PT || (globalThis.PT = {}));
