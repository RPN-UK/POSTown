// PT.panels.idle: the Next line with the board bars and Undo, the move cards and the dock (GDD 15.2).
(function (PT) {
  'use strict';
  const NS = PT.panels || (PT.panels = {});

  // a right-pointing chevron: this opens something
  function chevron(size) {
    const el = PT.ui.kit.icon('back', size);
    el.classList.add('chev');
    return el;
  }

  // the three things the chair will count, as small bars
  function board(b, act) {
    const { h, tapped } = PT.ui.kit;
    const bar = ([have, target]) => h('i', null, h('u' + (have >= target ? '.met' : ''), {
      style: { '--fill': Math.max(0, Math.min(1, have / target)) },
    }));
    return h('button.board-chip', {
      type: 'button', 'aria-label': b.label, data: { key: 'board' },
      onClick: tapped(() => act({ type: 'go', name: 'race', args: {} })),
    }, h('span', null, b.text), bar(b.shops), bar(b.takings), bar(b.happy));
  }

  function next(vm, act) {
    const { h, icon, tapped, iconBtn } = PT.ui.kit, n = vm.next;
    const about = typeof n.shop === 'number';
    const tap = about ? { type: 'go', name: 'shop', args: { i: n.shop } } : { type: 'notice' };
    const text = n.more
      ? h('button.next-text', { type: 'button', data: { key: about ? 'news' : 'notice' }, onClick: tapped(() => act(tap)) },
        // a chevron only where something opens; other news is ticked off
        h('span', null, n.text), about ? chevron(16) : h('span.tick', { 'aria-hidden': 'true' }, icon('check', 16)))
      : h('p.next-text', null, h('span', null, n.text));
    // news that opens a shop keeps its own count button to move on
    const turn = about ? h('button.more-news', {
      type: 'button', 'aria-label': PT.t('aria.nextNews'), data: { key: 'notice' },
      onClick: tapped(() => act({ type: 'notice' })),
    }, n.page || h('span.tick', null, icon('check', 18))) : null;
    // a short panel counts what is past its two rows, a tall one what is past its three
    const more = vm.more ? h('button.more-moves' + (vm.more.tall ? '.tall' : ''), {
      type: 'button', data: { key: 'moreMoves' }, onClick: tapped(() => act(vm.more.intent)),
    }, h('span.short-n', null, vm.more.text), vm.more.tall ? h('span.tall-n', null, vm.more.tall) : null) : null;
    return h('div.next.tone-' + n.tone, null, text, turn, more,
      vm.board ? board(vm.board, act) : null,
      vm.undo ? iconBtn('undo', vm.undoLabel, () => act({ type: 'undo' }), 'undo') : null);
  }

  function move(m, act) {
    const { h, icon, badge, chip, tapped } = PT.ui.kit;
    return h('button.move.m-' + m.kind, {
      type: 'button', 'aria-label': m.aria, data: { key: 'move:' + m.kind + ':' + m.shop },
      onClick: tapped(() => act(m.intent)),
    }, m.owner ? badge(m.owner, 28, m.ownerLabel) : h('span.move-mark', null, icon(m.feature || 'help', 20)),
      h('span.name', null, m.label), m.extra ? chip(m.extra) : null, chip(m.chip), m.kind === 'lost' ? null : chevron(14));
  }

  // this week's visits, one dot each: the third is Jack's (GDD 8.14)
  function dots(v) {
    const { h } = PT.ui.kit;
    return h('span.visit-dots', { 'aria-hidden': 'true' },
      Array.from({ length: v.total }, (_, i) => h('i' + (i < v.left ? '.on' : '') + (i === 2 ? '.jack' : ''))));
  }

  function dock(d, visits, act) {
    const { h, icon, btn } = PT.ui.kit;
    // data-kbd: the key that does the same, printed on the button where there is a keyboard
    const small = (model, name, key) => {
      if (!model) return null;
      const el = btn(model, act, { icon: icon(name, 20), cls: 'mini dock-' + name });
      el.dataset.kbd = key;
      return el;
    };
    const end = btn(d.end, act, { icon: icon('end', 20), cls: 'endweek' + (d.glow ? ' glow' : '') });
    // the dots sit under the words that count them; a locked button says why instead
    if (!d.end.why) end.querySelector('.btn-text').append(dots(visits));
    end.dataset.kbd = 'E';
    return h('div.dock' + (d.grow ? '.four' : ''), null,
      small(d.hq, 'hq', 'H'), small(d.money, 'money', 'M'), small(d.grow, 'grow', 'G'), small(d.race, 'race', 'R'), end);
  }

  NS.idle = Object.freeze({
    render(el, vm, act) {
      const { h, view } = PT.ui.kit;
      el.append(view('idle' + (vm.open ? '.open' : ''),
        next(vm, act),
        h('div.moves', null, vm.empty ? h('p.none', null, vm.empty) : null, vm.moves.map(m => move(m, act))),
        vm.open ? null : dock(vm.dock, vm.visits, act)));
    },
  });
})(globalThis.PT || (globalThis.PT = {}));
