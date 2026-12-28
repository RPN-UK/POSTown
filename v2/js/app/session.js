// What the running app remembers, and how it is drawn (docs/ARCHITECTURE.md sections 8 and 11.2).
// The run itself lives in PT.save; everything here is forgotten on reload.
(function (PT) {
  'use strict';
  const freshUi = () => ({
    result: null, parked: false, noticeAt: 0, allMoves: false, spot: null, moments: [], hint: null, reviewSeen: false,
    playing: null, draft: null, difficulty: 'normal', seed: 0, install: 'manual', canVibrate: false,
  });

  const s = {
    els: null, town: null, screen: 'boot', ui: freshUi(), history: [], sheet: null, playing: null, token: 0,
    override: null, heard: '', celebrated: false, saidBlocked: false,
  };

  const run = () => PT.save.data().run;
  const route = () => PT.router.route();
  const act = intent => PT.loop.act(intent);

  function ctx() {
    const data = PT.save.data(), state = data.run;
    return {
      run: state,
      pv: state ? PT.sim.preview(state) : null,
      route: route(),
      save: { status: PT.save.status(), settings: data.settings, meta: data.meta, ...s.override },
      ui: { ...s.ui, canUndo: s.history.length > 0 && !!state && state.phase === 'plan' },
    };
  }

  // the pitch view keeps showing the town as it was until the answer is seen
  function panelCtx() {
    const p = s.playing;
    if (p && p.action.type === 'pitch' && !p.revealed && route().name === 'shop') return { ...p.before, route: route() };
    return ctx();
  }

  // a card, a review or a big moment is heard the first time it shows
  function appeared() {
    const state = run(), name = route().name;
    if (!state || !['card', 'review', 'moment'].includes(name)) return;
    const m = name === 'moment' && s.ui.moments[0];
    const key = `${state.seed}:${state.week}:${name}:${m ? m.k + (m.r || '') : ''}`;
    if (key === s.heard) return;
    s.heard = key;
    if (m) PT.cues.moment(m.k);
    else PT.cues.moment(name === 'card' ? 'card' : state.review && state.review.pass ? 'pass' : 'fail');
  }

  // While something is animating only the panel is redrawn: the town and the numbers move with the beats.
  function render() {
    if (s.screen === 'boot') return;
    if (s.screen !== 'game') PT.stage.render(s.screen, ctx(), act);
    else if (s.playing) PT.ui.renderPanel(panelCtx());
    else {
      s.town.setScene(PT.vm.town(ctx()));
      PT.ui.render(ctx());
      appeared();
    }
    if (!s.sheet) return;
    if (PT.overlay.isOpen) PT.stage.sheet(s.sheet, ctx(), act);
    else s.sheet = null;
  }

  // the router's idle is the app's home route: a review, a recap, a waiting card, or idle
  function goHome() {
    const name = PT.flow.home(run(), s.ui);
    PT.router.reset();
    if (name !== 'idle') PT.router.go(name, {});
  }

  function openSheet(name, args = {}) {
    s.sheet = { name, args };
    PT.stage.sheet(s.sheet, ctx(), act);
  }
  function closeSheet() {
    s.sheet = null;
    PT.stage.closeSheet();
  }

  // storage full or refused part way through: say so once
  function warnIfNotKept() {
    if (s.saidBlocked || PT.save.persistent()) return;
    s.saidBlocked = true;
    s.ui.hint = PT.t('welcome.blocked');
    PT.ui.announce(s.ui.hint);
  }

  PT.session = Object.freeze({
    s, freshUi, run, route, act, ctx, panelCtx, appeared, render, goHome, openSheet, closeSheet, warnIfNotKept,
  });
})(globalThis.PT || (globalThis.PT = {}));
