// Which screen is up: the game bands or one full screen, the one sheet, and the share preview
// (docs/ARCHITECTURE.md section 3, GDD 15.14). The only part of the loop that touches the page.
(function (PT) {
  'use strict';
  const BANDS = ['hud', 'town', 'panel', 'side'], FULL = ['welcome', 'newGame', 'ending', 'guide'];
  const LEAVE_MS = 450;
  let els = null, current = 'boot', pending = null;

  const report = e => console.warn(e);

  function init(elements) {
    finish();
    els = elements;
    current = 'boot';
    if (els.screen) PT.dom.guard(els.screen);
  }

  // ends the welcome's goodbye at once
  function finish() {
    if (!pending) return;
    const { id, done } = pending;
    pending = null;
    clearTimeout(id);
    done();
  }

  // Play and Continue only take the covering away: the card drops, the HUD and panel slide in, input from 450 ms.
  function reveal() {
    els.screen.classList.add('leaving');
    els.app.classList.add('entering');
    pending = {
      id: setTimeout(finish, LEAVE_MS),
      done: () => {
        els.screen.classList.remove('leaving');
        els.app.classList.remove('entering');
        PT.screens.welcome.leave();
        els.screen.hidden = true;
      },
    };
  }

  function show(name, town) {
    finish();
    const was = current, game = name === 'game';
    current = name;
    if (was !== name) PT.dom.settle();
    els.app.dataset.screen = name;
    for (const key of BANDS) if (els[key]) els[key].inert = !game;
    els.screen.inert = game;
    PT.audio.ambience(game);
    if (!game) {
      town.pause();
      if (FULL.includes(was) && was !== name) PT.screens[was].leave();
      els.screen.hidden = false;
      return;
    }
    town.resume();
    if (was === 'welcome' && !PT.dom.reduced() && !(globalThis.document && document.hidden)) reveal();
    else {
      if (FULL.includes(was)) PT.screens[was].leave();
      els.screen.hidden = true;
    }
  }

  function render(name, ctx, act) {
    PT.screens[name].render(els.screen, PT.vm[name](ctx), act);
  }

  function sheet(spec, ctx, act) {
    PT.sheet.open(spec.name, { ...ctx, route: { name: spec.name, args: spec.args } }, act);
  }

  function closeSheet() {
    if (!PT.overlay.isOpen) return;
    PT.sheet.close();
    PT.overlay.close();
  }

  // the picture, shown in the sheet with the button that hands it on
  function share(vm) {
    return PT.screens.share.make(vm).then(blob => {
      if (!blob || current !== 'ending') return;
      const { h, button } = PT.dom, url = URL.createObjectURL(blob);
      const picture = h('img.share-img', { src: url, alt: vm.title });
      const send = button(PT.t('btn.share'), {
        primary: true, cls: 'share-send', onTap: () => PT.screens.share.send(vm).catch(report),
      });
      PT.overlay.open({
        title: PT.t('btn.share'), body: [picture, send], closeLabel: PT.t('btn.close'), onClose: () => URL.revokeObjectURL(url),
      });
    }).catch(report);
  }

  PT.stage = Object.freeze({ init, show, render, sheet, closeSheet, share });
})(globalThis.PT || (globalThis.PT = {}));
