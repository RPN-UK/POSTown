// PT.loop: start-up and the one way anything changes, act(intent) (docs/ARCHITECTURE.md section 11.2).
(function (PT) {
  'use strict';
  const S = PT.session, N = PT.nav, T = PT.turn, F = PT.flow, s = S.s;
  const report = e => console.warn(e);
  let installPrompt = null, townSize = '';

  const HANDLERS = {
    do: i => T.act(i.action),
    go: i => N.go(i.name, i.args || {}),
    back: () => N.back(),
    undo: () => T.undo(),
    skip: () => s.town.skip(),
    park: () => N.park(),
    endWeek: () => T.endWeek(),
    notice: () => { s.ui.noticeAt++; S.render(); },
    moreMoves: () => { s.ui.allMoves = !s.ui.allMoves; S.render(); },
    spot: i => { s.ui.spot = s.ui.spot === i.i ? null : i.i; S.render(); },
    ack: () => N.ack(),
    set: i => { PT.save.settings({ [i.key]: i.value }); S.render(); },
    install: () => install(),
    home: () => N.welcome(),
    play: () => N.play(),
    newGame: () => N.newGame(),
    guide: () => N.guide('welcome'),
    guidePage: i => N.guidePage(i.page),
    guideDone: () => N.guideDone(),
    pickDifficulty: i => N.pickDifficulty(i.difficulty),
    pickTown: i => N.pickTown(i.town),
    start: () => N.start(),
    expand: () => N.expand(),
    restart: () => N.restart(),
    startFresh: () => { PT.save.startFresh(); N.welcome(); },
    seeEnding: () => N.ending(),
    share: () => {
      if (s.screen !== 'ending') return undefined;
      S.closeSheet(); // a sheet closed by its own button must not be redrawn over the picture
      return PT.stage.share(PT.vm.share(S.ctx()));
    },
    sheet: i => S.openSheet(i.name, i.args || {}),
  };

  // While something animates, only the menus answer; anything else skips it (GDD 17).
  function answersDuringPlay(intent) {
    if (intent.type === 'go') return F.MENUS.includes(intent.name);
    if (intent.type === 'back') return PT.overlay.isOpen || F.MENUS.includes(S.route().name);
    return ['set', 'install', 'home', 'restart'].includes(intent.type);
  }

  function act(intent) {
    const handler = intent && HANDLERS[intent.type];
    if (!handler) return undefined;
    if (s.playing) {
      if (!answersDuringPlay(intent)) {
        // Carry on, pressed once the result is up, is kept and done as soon as the playback has wound up
        if (intent.type === 'ack' && s.playing.revealed) s.playing.after = intent;
        s.town.skip();
        return undefined;
      }
      if (intent.type === 'go') s.town.pause();
      if (intent.type === 'home' || intent.type === 'restart') N.cancelPlay();
    }
    return handler(intent);
  }

  // ---------- add to home screen ----------
  function installState() {
    const shown = globalThis.matchMedia && matchMedia('(display-mode: standalone)').matches;
    if (shown || (globalThis.navigator && navigator.standalone)) return 'installed';
    return installPrompt ? 'prompt' : 'manual';
  }
  function install() {
    if (!installPrompt) return undefined;
    const offer = installPrompt;
    installPrompt = null;
    offer.prompt();
    return offer.userChoice.then(choice => {
      s.ui.install = choice && choice.outcome === 'accepted' ? 'installed' : 'manual';
      S.render();
    }).catch(report);
  }
  function installable(event) {
    installPrompt = event;
    s.ui.install = 'prompt';
    S.render();
  }
  function installed() {
    installPrompt = null;
    s.ui.install = 'installed';
    S.render();
  }

  // ---------- start ----------
  // a saved run with a piece missing, or one the engine cannot read, must not stop the game from starting
  function readable() {
    if (!S.run()) return true;
    try {
      if (!F.whole(S.run())) return false;
      // and the views it would open on can be built (a headless test may load only some of them)
      const at = S.ctx(), views = PT.vm || {};
      const needed = ['town', 'hud', ...['card', 'review', 'recap'].filter(name => at.run[name])];
      for (const name of needed) if (views[name]) views[name](at);
      return true;
    } catch (e) {
      report(e);
      return false;
    }
  }

  // A reload, or a tab the phone threw away, goes straight back to the same place. Opening the game shows the welcome.
  function straightBack() {
    if (PT.save.status() !== 'ok' || !S.run()) return false;
    const perf = globalThis.performance;
    const nav = perf && perf.getEntriesByType && perf.getEntriesByType('navigation')[0];
    if (globalThis.document && document.wasDiscarded) return true;
    return !!nav && (nav.type === 'reload' || nav.type === 'back_forward');
  }

  function boot(elements) {
    s.els = { ...elements, app: elements.app || elements.town.parentNode };
    Object.assign(s, { ui: S.freshUi(), history: [], sheet: null, playing: null, override: null, screen: 'boot', heard: '' });
    s.ui.canVibrate = PT.haptics.supported();
    s.ui.install = installState();
    const loaded = PT.save.load();
    PT.save.apply(loaded.data.settings);
    s.saidBlocked = loaded.status === 'blocked'; // the welcome already says so
    s.town = PT.world.mount(s.els.town, {
      mode: 'game', fx: s.els.fx, cashPoint: () => PT.ui.cashPoint(), onTap: T.tap, onBeat: T.beat, reduced: PT.dom.reduced,
    });
    const { hud, panel, side, live } = s.els;
    PT.ui.mount({ hud, panel, side, live }, act);
    PT.router.setBackHandler(N.back);
    PT.router.listen();
    PT.stage.init(s.els);
    if (!readable()) PT.save.quarantine();
    start(straightBack());
  }

  // the same phase as before (GDD 18.2): the panel in play, the last recap still to be read, or the ending
  function start(back) {
    const run = S.run();
    if (!back) N.welcome();
    else if (F.unfinished(run) || (run.recap && run.over && !run.over.seen)) N.enterGame();
    else N.ending();
  }

  // Dev scenarios: put the app in a given state without touching storage (ARCHITECTURE 11.2 and 12).
  // extra: {screen, ui, save, sheet, history}
  function load(state, route, extra = {}) {
    PT.save.memoryOnly();
    N.cancelPlay();
    S.closeSheet();
    s.override = extra.save || null;
    s.ui = { ...S.freshUi(), canVibrate: s.ui.canVibrate, install: s.ui.install, ...extra.ui };
    s.heard = '';
    PT.save.run(state);
    const screen = extra.screen || (state && (route || F.unfinished(state)) ? 'game' : 'welcome');
    if (screen === 'welcome') N.welcome();
    else if (screen === 'newGame') N.newGameScreen();
    else if (screen === 'guide') N.guide('play');
    else if (screen === 'ending') N.ending();
    else {
      N.enterGame();
      Object.assign(s.ui, extra.ui);
      s.history = (extra.history || []).slice();
      if (route) {
        PT.router.reset();
        if (route.name !== 'idle') PT.router.go(route.name, route.args || {});
      }
      S.render();
    }
    if (extra.sheet) S.openSheet(extra.sheet.name, extra.sheet.args || {});
  }

  function resize() {
    if (s.screen === 'boot') return;
    if (s.screen !== 'game') { S.render(); return; }
    const size = `${s.els.town.clientWidth}x${s.els.town.clientHeight}`;
    if (size === townSize) return;
    townSize = size;
    s.town.resize();
    S.render();
  }

  function visibility(hidden) {
    if (s.screen === 'boot') return;
    if (hidden) {
      PT.save.flush();
      s.town.pause();
    } else if (s.screen === 'game' && !(s.playing && F.MENUS.includes(S.route().name))) s.town.resume();
  }

  // Another tab saved the game: take that one up, so this tab never writes an older one over it.
  function elsewhere(key, value) {
    if (s.screen === 'boot' || key !== PT.store.KEY || value === null || PT.save.memory()) return;
    const was = JSON.stringify(S.run());
    PT.save.apply(PT.save.load().data.settings);
    if (!readable()) PT.save.quarantine();
    if (JSON.stringify(S.run()) === was) S.render(); // only a setting changed
    else N.welcome();
  }

  PT.loop = Object.freeze({
    boot, act, load, resize, visibility, installable, installed, elsewhere,
    ctx: () => S.ctx(),
    render: () => S.render(),
    get busy() { return !!s.playing; },
  });
})(globalThis.PT || (globalThis.PT = {}));
