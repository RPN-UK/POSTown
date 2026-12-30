// PT.panels.shop (every state of GDD 15.8) and PT.panels.cafe.
// head, then a body that may scroll, then the buttons, which never move.
(function (PT) {
  'use strict';
  const NS = PT.panels || (PT.panels = {});

  function scene(vm, beside) {
    const { h, picture } = PT.ui.kit;
    return h('div.scene', null, h('div.cut-box', null, picture('cut', c => PT.world.drawCutaway(c, vm.shop))), beside);
  }
  const say = text => (text ? PT.ui.kit.h('p.say', null, '“' + text + '”') : null);

  function verdict(v, cls) {
    if (!v) return null;
    const { h, icon } = PT.ui.kit;
    return h('p.verdict.tone-' + v.tone + (cls ? '.' + cls : ''), null, v.icon ? icon(v.icon, 18) : null, h('span', null, v.text));
  }

  function meters(vm) {
    if (!vm.hearts) return [];
    const { h, hearts } = PT.ui.kit, t = vm.hearts;
    const extra = t.plus ? [h('i.plus-heart', { 'aria-hidden': 'true' }, PT.world.heart(16, false)), h('small', null, t.plus)] : null;
    return [
      h('span.hz', null, PT.t('shop.them') + ' ', hearts(t.them, t.them, t.gold)),
      h('span.hz', null, PT.t('shop.you') + ' ', hearts(t.you, t.you, false), extra),
    ];
  }

  // your hearts and theirs either side of the stamp: yours count out first, then theirs, then the stamp lands
  function stamp(vm) {
    const stamped = verdict(vm.verdict, 'stamp-like');
    if (!vm.sum) return stamped;
    const { h, hearts } = PT.ui.kit, s = vm.sum;
    return h('div.chips.sum', null, h('span.hz', null, PT.t('shop.you') + ' ', hearts(s.you, s.you, false)), stamped,
      h('span.hz', null, PT.t('shop.them') + ' ', hearts(s.them, s.them, s.gold)));
  }

  const chipRow = (kids, cls) => (kids.length ? PT.ui.kit.h('div.chips' + (cls || ''), null, kids) : null);
  const lines = list => list.map(text => PT.ui.kit.h('p.fact', null, text));

  function pitches(vm, act) {
    const { h, icon, btn } = PT.ui.kit;
    return h('div.row3', null, vm.pitches.map(p => {
      const el = btn(p, act, { icon: icon(p.word, 20), cls: 'say3' });
      el.dataset.pitch = p.word;
      return el;
    }));
  }

  // side by side, a warning goes across the whole row underneath: inside half a button it ran to three lines
  function buttons(vm, act) {
    const { h, btn } = PT.ui.kit;
    if (!vm.buttons.length) return null;
    if (vm.buttons.length < 2) return h('div.row1', null, vm.buttons.map(b => btn(b, act)));
    const warned = vm.buttons.filter(b => b.warn && !b.why).map(b => b.warn);
    return [
      h('div.row2', null, vm.buttons.map(b => btn(Object.assign({}, b, { warn: null }), act))),
      warned.length ? h('p.foot-warn', null, warned[0]) : null,
    ];
  }

  // the chance of a yes, as a number and a bar
  function chance(vm) {
    if (!vm.chance) return null;
    const { h } = PT.ui.kit, c = vm.chance;
    return h('div.chance.tone-' + c.tone, null, h('b', null, c.n + '%'), h('span', null, c.label),
      h('u', { 'aria-hidden': 'true' }, h('i', { style: { '--fill': c.n / 100 } })), c.owe ? h('em', null, c.owe) : null);
  }

  // what each kind shows between the head and the buttons
  const BODY = {
    ask: vm => [scene(vm, say(vm.say))],
    close: vm => [scene(vm, say(vm.say)), chance(vm)],
    ready: vm => [scene(vm, say(vm.say)), chipRow([...meters(vm), ...vm.chips.map(PT.ui.kit.chip)])],
    short: vm => [scene(vm, say(vm.say)), chipRow([...meters(vm), verdict(vm.verdict)]), chipRow(vm.chips.map(PT.ui.kit.chip), '.fixes')],
    needs: vm => [scene(vm, say(vm.say)), chipRow(meters(vm)), verdict(vm.verdict), chipRow(vm.chips.map(PT.ui.kit.chip), '.fixes')],
    shut: vm => [scene(vm, verdict(vm.verdict, 'card-like'))],
    vacant: vm => {
      const { h, picture } = PT.ui.kit;
      const art = picture('plot-art', c => PT.world.drawFront(c, vm.shop));
      return [h('div.scene', null, h('div.cut-box', null, art), verdict(vm.verdict, 'card-like')), lines(vm.lines)];
    },
    yours: vm => [scene(vm, say(vm.say)), verdict(vm.verdict), lines(vm.lines)],
    big: vm => [scene(vm, say(vm.say)), pips(vm), verdict(vm.verdict), lines(vm.lines)],
    result: vm => [scene(vm, say(vm.say)), stamp(vm), chipRow(vm.chips.map(PT.ui.kit.chip), '.centre')],
    threat: vm => {
      const { h, badge, chip, picture } = PT.ui.kit;
      // no danger left: the window comes back, with the good news beside it
      if (vm.verdict.tone !== 'bad') return [scene(vm, verdict(vm.verdict, 'card-like')), lines(vm.lines)];
      // a window into the shop at stake, in whatever height a tall panel has to spare
      const peek = picture('peek-art', c => { if (c.clientHeight >= 36) PT.world.drawCutaway(c, vm.shop); });
      // the rule sits straight under the verdict, above the reasons, so it is never the part that is cut off
      return [
        h('div.peek', null, peek),
        vm.brings ? h('div.brings', null, badge(vm.rival, 24), h('p', null, vm.brings)) : null,
        h('div.doom', null, verdict(vm.verdict, 'loud'), vm.lines.length ? h('p.fact', null, vm.lines.join(' ')) : null),
        chipRow(vm.chips.map(chip), '.fixes'),
      ];
    },
  };

  function foot(vm, act) {
    if (vm.pitches) return pitches(vm, act);
    // two answers are read one above the other
    if (vm.kind === 'ask') return PT.ui.kit.h('div.row1.stack', null, vm.buttons.map(b => PT.ui.kit.btn(b, act)));
    return buttons(vm, act);
  }

  function pips(vm) {
    if (!vm.pips) return null;
    const { h, chip } = PT.ui.kit;
    return h('div.chips', null, h('span.courting', null, vm.pips.label),
      h('span.pips', { role: 'img', 'aria-label': PT.t('aria.pips', { n: vm.pips.n }) },
        [1, 2, 3].map(n => h('i' + (n <= vm.pips.n ? '.on' : '')))),
      h('span.spacer'), chip({ text: vm.pips.worth, tone: 'gold', icon: null }));
  }

  NS.shop = Object.freeze({
    render(el, vm, act) {
      const { h, view, head, badge, hearts } = PT.ui.kit;
      const mine = vm.shop.owner === 'you' && vm.kind !== 'ready';
      el.append(view('shop.' + vm.kind,
        head({
          badge: badge(vm.badge, 34, vm.badgeLabel), title: vm.title, sub: vm.sub, subTone: vm.subTone, close: vm.close,
          right: mine ? hearts(vm.shop.hearts, 3, false, 16) : null,
        }, act),
        h('div.body', null, BODY[vm.kind](vm)),
        h('div.foot', null, foot(vm, act))));
    },
  });

  NS.cafe = Object.freeze({
    render(el, vm, act) {
      const { h, view, head, picture, btn } = PT.ui.kit;
      const art = picture('art', c => PT.world.drawCardArt(c, vm.open ? 'cafeOpen' : 'cafe'));
      el.append(view('cafe',
        head({ title: vm.title, close: vm.close }, act),
        h('div.body', null, h('div.card-row', null, art, h('div.card-words', null, h('p.lead', null, vm.say)))),
        h('div.foot', null, vm.buttons.map(b => btn(b, act)))));
    },
  });
})(globalThis.PT || (globalThis.PT = {}));
