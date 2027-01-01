// PT.hud: cash and the weekly line, the race bar with the leader's flag, week and Menu (GDD 15.2).
// Drawn from PT.vm.hud. Remembers what it drew last, to roll the cash and pop a new shop into the bar.
(function (PT) {
  'use strict';
  let last = null, built = null;

  function money(el, from, to) {
    PT.dom.countTo(el, from, to, PT.fmt.money);
  }

  function bar(vm) {
    const { h } = PT.dom;
    const slots = vm.slots.map((slot, i) => {
      const cls = ['slot', slot.on && 'on', slot.joined && 'joined-' + slot.joined].filter(Boolean).join('.');
      const el = h('span.' + cls);
      if (vm.flag && vm.flag.at === i) {
        el.classList.add('flag');
        el.style.setProperty('--flag', PT.pal.OWN[vm.flag.owner].c);
        // the leader's shop count beside its emblem; in a countdown, the weeks held of the four, in red
        el.append(h('span.flag-mark' + (vm.flag.end ? '.end' : ''), null, PT.world.badge(vm.flag.owner, 12), vm.flag.pips
          ? h('b.counting', null, vm.flag.pips + '/' + PT.balance.crownWeeks) : h('b', null, String(vm.flag.count))));
      }
      const pin = (vm.pins || []).find(p => p.at === i);
      if (pin) el.append(h('span.flag-mark.pin', null, pin.owners.map(r => PT.world.badge(r, 10)), h('b', null, String(pin.count))));
      if (last && slot.on && i >= last.count) el.classList.add('pop');
      return el;
    });
    const pips = vm.crown
      ? h('span.pips', null, Array.from({ length: vm.weeks }, (_, n) => h('i' + (n < vm.crown ? '.on' : '')))) : null;
    return h('span.bar' + (vm.crown ? '.crown' : ''), { 'aria-hidden': 'true' }, slots, pips);
  }

  // nothing on the bar is ever cut: the coin goes first, then the spare gaps, then the chevron and the rank
  function fit(el, sub) {
    el.classList.remove('tight1', 'tight2', 'tight3');
    for (const step of ['tight1', 'tight2', 'tight3']) {
      if (!(sub.scrollWidth > sub.clientWidth || el.scrollWidth > el.clientWidth)) return;
      el.classList.add(step);
    }
  }

  // a button only once there is somewhere to go
  function part(cls, open, label, onTap, kids) {
    const { h } = PT.dom;
    if (!open) return h('div.' + cls, null, kids);
    return h('button.' + cls, { type: 'button', 'aria-label': label, data: { key: cls }, onClick: PT.ui.kit.tapped(onTap) }, kids);
  }

  function render(el, vm, act) {
    const { h } = PT.dom;
    if (built !== el) { built = el; last = null; }
    const had = el.contains(document.activeElement) ? document.activeElement.dataset.key : null;
    const go = name => () => act({ type: 'go', name, args: {} });
    const amount = h('b.amount', null, vm.cashText);
    const coin = h('span.coin', null, PT.world.icon('coin', 24));
    // your stars sit beside the cash once marketing is open
    const name = vm.stars === null ? null : h('span.brand-chip', { role: 'img', 'aria-label': vm.labels.stars },
      PT.world.icon('star', 12), String(vm.stars));
    const cash = part('cash', vm.moneyOpen, vm.labels.cash + (name ? ', ' + vm.labels.stars : ''), go('money'), [coin,
      h('span.cash-col', null, h('span.cash-line', null, amount, name), h('span.status.' + vm.status.tone, null, vm.status.text))]);
    // the chevron says the bar opens the Race
    const sub = h('span.sub', null, h('b', null, vm.countText), h('span.rank-part', null, ' · ',
      h('span.rank-badge', null, vm.rankText)), ' · ', vm.weekText,
      vm.raceOpen ? h('span.to-race', { 'aria-hidden': 'true' }, ' ›') : null);
    const race = part('race', vm.raceOpen, vm.labels.bar, go('race'), [
      vm.raceOpen ? null : h('span.sr-only', null, vm.labels.bar), bar(vm), sub,
    ]);
    const menu = h('button.icon-btn.menu', {
      type: 'button', 'aria-label': vm.labels.menu, data: { key: 'menu' }, onClick: PT.ui.kit.tapped(go('menu')),
    }, PT.world.icon('menu', 22));
    // the headline numbers a wide screen has room for (css/desk.css)
    const kpis = h('div.kpis', null, vm.kpis.map(k => h('span.kpi.kpi-' + k.id, null, h('span', null, k.label), h('b', null, k.value),
      k.note ? h('small', null, k.note) : null)));
    PT.dom.clear(el);
    el.append(cash, race, kpis, menu);
    fit(el, sub);
    if (last && last.cash !== vm.cash) money(amount, last.cash, vm.cash);
    if (last && vm.rank === 1 && last.rank !== 1) sub.querySelector('.rank-badge').classList.add('bump');
    if (had) { const again = el.querySelector(`[data-key="${had}"]`); if (again) again.focus({ preventScroll: true }); }
    last = { cash: vm.cash, count: vm.count, rank: vm.rank };
  }

  PT.hud = Object.freeze({ render });
})(globalThis.PT || (globalThis.PT = {}));
