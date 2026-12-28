// PT.panels.playback, review and recap: the week ending, the chair and what happened (GDD 15.12).
(function (PT) {
  'use strict';
  const NS = PT.panels || (PT.panels = {});

  NS.playback = Object.freeze({
    render(el, vm, act) {
      const { h, view, btn } = PT.ui.kit;
      // a tap anywhere here skips; the small link says so
      const all = view('playback',
        h('div.body', null, h('p.play-text', null, vm.text)),
        h('div.foot', null, btn(vm.skip, act, { primary: false, cls: 'skip-link' })));
      all.dataset.quick = '1';
      all.addEventListener('click', e => { if (!e.target.closest('button')) act(vm.skip.intent); });
      el.append(all);
    },
  });

  NS.moment = Object.freeze({
    render(el, vm, act) {
      const { h, view, btn, icon, picture } = PT.ui.kit;
      const art = vm.k === 'knockout' ? PT.world.portrait(vm.r, 'glum', 88)
        : vm.k === 'cafe' ? picture('art', c => PT.world.drawCardArt(c, 'cafeOpen'))
          : icon(vm.k === 'crown' ? 'star' : 'flag', 56);
      // paper scraps over the good news, and the hold counted out in steps
      const scraps = vm.cheer ? h('span.scraps', { 'aria-hidden': 'true' },
        Array.from({ length: 18 }, (_, i) => h('i', { style: { '--i': i, '--j': (i * 7) % 18 } }))) : null;
      const steps = vm.steps ? h('span.steps4', { 'aria-hidden': 'true' },
        Array.from({ length: vm.steps.of }, (_, i) => h('i' + (i < vm.steps.done ? '.on' : '')))) : null;
      el.append(view('moment.m-' + vm.k,
        h('div.body', null, scraps,
          h('span.moment-art', { 'aria-hidden': 'true' }, art),
          h('h1', null, vm.title), h('p', null, vm.line), steps),
        h('div.foot', null, btn(vm.button, act))));
    },
  });

  function bar(b) {
    const { h } = PT.ui.kit;
    return h('div.score' + (b.met ? '.met' : ''), null, h('span', null, b.label), h('b', null, b.text),
      h('i', { 'aria-hidden': 'true' }, h('u', { style: { '--fill': Math.max(0, Math.min(1, b.have / b.target)) } })));
  }

  NS.review = Object.freeze({
    render(el, vm, act) {
      const { h, view, btn } = PT.ui.kit;
      el.append(view('review',
        h('div.body', null,
          h('div.chair', null,
            h('span.face', { 'aria-hidden': 'true' }, PT.world.portrait('margaret', vm.mood, 48)),
            h('div.chair-words', null,
              h('h1.sr-only', null, vm.title),
              vm.intro ? h('p.intro', null, vm.intro) : null,
              h('p.quote', null, '“' + vm.quote + '”')),
            h('b.grade.' + (vm.pass ? 'pass' : 'fail'), null, vm.letter)),
          vm.bars.map(bar),
          vm.next ? h('p.fact', null, vm.next) : null),
        h('div.foot', null, btn(vm.button, act))));
    },
  });

  // the week's biggest news across the panel, with paper scraps when it is good
  function banner(b, find) {
    if (!b) return null;
    const { h, icon } = PT.ui.kit;
    const click = find(b);
    const scraps = b.cheer ? h('span.scraps', { 'aria-hidden': 'true' },
      Array.from({ length: 14 }, (_, i) => h('i', { style: { '--i': i, '--j': (i * 7) % 14 } }))) : null;
    return h((click ? 'button' : 'div') + '.banner.tone-' + b.tone, click ? { type: 'button', onClick: click } : null,
      scraps, h('span.banner-icon', { 'aria-hidden': 'true' }, icon(b.cheer ? 'star' : 'flag', 28)),
      h('span.banner-text', null, b.text, b.chips.map(c => h('span.tag', null, c))));
  }

  // lines that do not fit are put away from the foot up, and counted beside the title
  function fit(body, list, more) {
    let hidden = 0;
    const spare = body.querySelector('.banner') ? 0 : 1;
    while (body.scrollHeight > body.clientHeight && hidden < list.children.length - spare) {
      list.children[list.children.length - 1 - hidden].hidden = true;
      hidden++;
      more.hidden = false;
      more.textContent = PT.t(more.dataset.words, { n: hidden });
    }
  }

  NS.recap = Object.freeze({
    render(el, vm, act) {
      const { h, view, btn, tapped } = PT.ui.kit;
      const more = vm.more ? h('button.more', {
        type: 'button', hidden: true, data: { key: 'more', words: vm.more.key }, onClick: tapped(() => act(vm.more.intent)),
      }) : null;
      // a tap on a line that names a shop rings that shop alone; a second tap rings them all again
      const find = l => (l.shop === null ? null : tapped(() => act({ type: 'spot', i: l.shop })));
      const list = h('ul.happened', null, vm.lines.map((l, n) => h('li.tone-' + l.tone, { style: { '--i': n }, onClick: find(l) },
        l.text, l.chips.map(c => h('span.tag', null, c)))));
      const body = h('div.body', null, banner(vm.banner, find), list, vm.teaser ? h('p.teaser', null, vm.teaser) : null);
      el.append(view('recap',
        h('div.recap-head', null, h('h1', null, vm.title), more,
          h('span.recap-cash.tone-' + vm.cash.tone, null, vm.cash.text)),
        body,
        h('div.foot', null, btn(vm.button, act))));
      if (more) fit(body, list, more);
      // the lines rise one by one only once they are measured: a line still on its way up would read as overflow
      list.classList.add('in');
    },
  });
})(globalThis.PT || (globalThis.PT = {}));
