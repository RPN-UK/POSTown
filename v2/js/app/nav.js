// Moving about: panels and Back, the full screens, and starting or resuming a run
// (docs/ARCHITECTURE.md sections 10 and 11.2, GDD 15).
(function (PT) {
  'use strict';
  const S = PT.session, F = PT.flow, s = S.s;
  const TOWN_PANELS = { shop: 'shop', hq: 'hq', hqDetail: 'hq', cafe: 'cafe', brand: 'brand' };
  const meta = () => PT.save.data().meta;
  let backing = false;

  // step 11 of the help and each first-time line are shown once: noted as their panel is left
  function leaving(from) {
    if (from.name !== 'shop' || !S.run()) return;
    const at = { ...S.ctx(), route: from };
    const panel = PT.vm.panel && !s.ui.result ? PT.vm.panel(at) : null;
    if (panel && panel.coach) PT.save.seen(panel.coach);
    if (meta().seen.needs) return;
    const line = PT.vm.tutorial(at);
    if (line && line.step === 11) PT.save.seen('needs');
  }

  // focus goes back to the building whose panel closed
  function refocus(from) {
    const type = TOWN_PANELS[from.name];
    if (type && !TOWN_PANELS[S.route().name]) s.town.focus(type === 'shop' ? { type, i: from.args.i } : { type });
  }

  function go(name, args = {}) {
    if (s.screen !== 'game') { S.openSheet(name, args); return; }
    const from = S.route(), same = from.name === name && JSON.stringify(from.args || {}) === JSON.stringify(args);
    if (name === 'card') s.ui.parked = false;
    if (!same) {
      leaving(from);
      s.ui.hint = null;
      s.ui.allMoves = false;
      if (!s.playing) s.ui.result = null;
    }
    PT.router.go(name, args);
    S.render();
  }

  function park() {
    s.ui.parked = true;
    S.goHome();
    S.render();
  }

  // Got it, on a result view or a review
  function ack() {
    if (s.screen !== 'game') return;
    const from = S.route();
    if (from.name === 'moment') {
      s.ui.moments = s.ui.moments.slice(1);
      S.goHome();
      S.render();
      return;
    }
    if (from.name === 'review') {
      s.ui.reviewSeen = true;
      S.goHome();
      S.render();
      return;
    }
    // always back to the list: if a rep is heading for the shop just won, it heads the list. Opening the threat by itself
    // put a paid button under the thumb that had just pressed Carry on
    s.ui.result = null;
    leaving(from);
    S.goHome();
    S.render();
    refocus(from);
  }

  // stop an animation for good: the run is already saved
  function cancelPlay() {
    if (!s.playing) return;
    s.token++;
    s.playing = null;
    s.ui.playing = null;
    s.town.skip();
    s.town.resume();
  }

  // back from a menu to the animation that was paused for it
  function resumePlay() {
    const { route } = s.playing;
    PT.router.reset();
    if (route.name !== 'idle') PT.router.go(route.name, route.args);
    PT.ui.renderPanel(S.panelCtx());
    s.town.resume();
  }

  // ---------- Back: Android, Escape, the panel swipe and every Back button ----------
  function backRules() {
    if (PT.overlay.isOpen) { S.closeSheet(); return true; }
    if (s.screen === 'boot' || s.screen === 'welcome') return false;
    if (s.screen === 'guide' && s.ui.guide.page > 0) { guidePage(s.ui.guide.page - 1); return true; }
    if (s.screen !== 'game') { welcome(); return true; }
    const from = S.route();
    if (s.playing) {
      if (!F.MENUS.includes(from.name)) { s.town.skip(); return true; }
      PT.router.back();
      if (F.MENUS.includes(S.route().name)) PT.ui.renderPanel(S.panelCtx());
      else resumePlay();
      return true;
    }
    if (from.name === 'card') park();
    else if (from.name === 'playback') s.town.skip();
    else if (from.name === 'review' || from.name === 'moment' || (from.name === 'shop' && s.ui.result)) ack();
    else if (from.name === 'recap') { if (from.args && from.args.all) go('recap'); }
    else if (from.name === 'idle' && s.ui.allMoves) { s.ui.allMoves = false; S.render(); }
    else if (from.name === 'confirm' && from.args.kind === 'sell') go('card');
    else {
      leaving(from);
      s.ui.hint = null;
      PT.router.back();
      // the town was sold behind the menu: there is no game to go back to, only its ending
      const run = S.run(), done = run && run.phase === 'over' && !run.recap && !run.review;
      if (done && !F.MENUS.includes(S.route().name)) { ending(); return true; }
      if (S.route().name === 'idle') S.goHome();
      S.render();
      refocus(from);
    }
    return true;
  }
  // the router may ask this handler again from inside router.back(): then its own map applies
  function back() {
    if (backing) return false;
    backing = true;
    try { return backRules(); } finally { backing = false; }
  }

  // ---------- full screens ----------
  function switchTo(screen) {
    S.closeSheet();
    s.history = [];
    Object.assign(s.ui, { result: null, hint: null, playing: null, moments: [] });
    s.screen = screen;
    PT.router.reset();
    PT.stage.show(screen, s.town);
  }

  function welcome() {
    cancelPlay();
    switchTo('welcome');
    S.render();
  }

  function enterGame() {
    switchTo('game');
    s.celebrated = false;
    s.town.resize();
    S.goHome();
    S.render();
  }

  function newGameScreen() {
    s.ui.seed = F.clockSeed();
    s.ui.difficulty = F.lastDifficulty(meta());
    s.ui.town = F.lastTown(meta());
    s.ui.draft = draft();
    switchTo('newGame');
    S.render();
  }

  const draft = () => F.laterRun(s.ui.seed, s.ui.difficulty, s.ui.town, F.companyFor(meta(), s.ui.town));
  // straight into the next town with your company (GDD 28)
  function expand() {
    if (unreadable()) return;
    const run = F.expandRun(F.clockSeed(), meta());
    if (!run) return;
    cancelPlay();
    begin(run);
  }

  function ending() {
    let state = S.run();
    if (!state || !state.over) { welcome(); return; }
    if (!state.over.recorded) state = PT.save.finish(state);
    if (!state.over.seen) PT.save.run({ ...state, over: { ...state.over, seen: true } });
    switchTo('ending');
    S.render();
    if (s.celebrated) return;
    s.celebrated = true;
    PT.cues.startPlay(false);
    PT.cues.beat(state.over.ending === 'legend' || state.over.ending === 'independent' ? 'win' : 'runLost', state.over);
  }

  // ---------- starting and resuming ----------
  const unreadable = () => ['broken', 'newer'].includes(PT.save.status());

  function begin(state) {
    Object.assign(s.ui, { parked: false, noticeAt: 0, reviewSeen: false, draft: null });
    s.heard = '';
    PT.cues.reset();
    PT.save.run(state);
    enterGame();
    S.warnIfNotKept();
  }
  const firstRun = () => begin(F.firstRun(F.clockSeed(), meta()));

  // ---------- the picture guide ----------
  // Shown once, before a new player's first week; How to play on the welcome shows it again.
  function guide(from) {
    s.ui.guide = { page: 0, from };
    switchTo('guide');
    S.render();
  }
  function guidePage(page) {
    if (s.screen !== 'guide') return;
    s.ui.guide.page = Math.max(0, page);
    S.render();
  }
  // Next on the last picture, or Skip
  function guideDone() {
    if (s.screen !== 'guide') return;
    const { from } = s.ui.guide;
    PT.save.seen('guide');
    if (from === 'play') firstRun();
    else welcome();
  }
  // a player who has seen it, or played before it existed, goes straight in
  const introduce = () => (meta().seen.guide || meta().seen.tutorial ? firstRun() : guide('play'));

  function play() {
    if (unreadable()) return;
    if (F.unfinished(S.run())) enterGame();
    else if (F.firstEver(meta())) introduce();
    else newGameScreen();
  }

  function restart() {
    if (unreadable()) return;
    cancelPlay();
    S.closeSheet();
    if (F.firstEver(meta())) introduce();
    else newGameScreen();
  }

  function newGame() {
    if (!F.unfinished(S.run())) { restart(); return; }
    go('confirm', { kind: 'newGame' });
  }

  function pickDifficulty(difficulty) {
    if (s.screen !== 'newGame') return;
    s.ui.difficulty = difficulty;
    s.ui.draft = draft();
    S.render();
  }

  // a town still to be opened may be looked at, not started
  function pickTown(town) {
    if (s.screen !== 'newGame') return;
    s.ui.town = town;
    s.ui.draft = draft();
    S.render();
  }

  function start() {
    if (s.screen !== 'newGame' || !s.ui.draft) return;
    if (PT.towns.open(meta(), PT.flags.towns).includes(s.ui.draft.town)) begin(s.ui.draft);
  }

  PT.nav = Object.freeze({
    go, park, ack, back, cancelPlay, welcome, enterGame, newGameScreen, ending, play, restart, newGame, pickDifficulty, pickTown, start,
    expand,
    guide, guidePage, guideDone,
  });
})(globalThis.PT || (globalThis.PT = {}));
