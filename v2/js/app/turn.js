// Playing: every change to the run goes through here (docs/ARCHITECTURE.md section 11.2, GDD 8.22, 17).
// Order for an action: check, keep an undo copy, apply, save, then animate.
(function (PT) {
  'use strict';
  const S = PT.session, F = PT.flow, s = S.s;
  const report = e => console.warn(e);

  function refuse(r) {
    PT.audio.play('thud');
    if (!r.reason) return;
    if (r.code === 'rosaFirst' || r.code === 'tonyFirst') {
      s.ui.hint = r.reason;
      PT.ui.renderPanel(S.ctx());
    }
    PT.ui.announce(r.reason);
  }

  // what an action leaves behind besides the run itself
  function noted(type, state) {
    if (type === 'skipHelp') PT.save.seen('tutorial');
    if (type !== 'endWeek' && type !== 'nextWeek') return;
    Object.assign(s.ui, { reviewSeen: false, parked: false, noticeAt: 0, allMoves: false, spot: null });
    if (type === 'nextWeek' && state.run1 && state.week >= 4) PT.save.seen('tutorial');
  }

  function act(action) {
    const state = S.run();
    if (s.screen !== 'game' || !state) return undefined;
    const may = PT.sim.check(state, action);
    if (!may.ok) { refuse(may); return undefined; }
    const before = S.ctx(), sceneBefore = PT.vm.town(before), from = S.route();
    // read before the card is gone, to say afterwards what was chosen
    const said = action.type === 'card' ? PT.vm.cardSaid(before, action.choice) : '';
    const done = PT.sim.apply(state, action);
    if (!done.ok) { refuse(done); return undefined; }
    if (PT.sim.UNDOABLE.includes(action.type)) s.history.push(JSON.stringify(state));
    else s.history = [];
    PT.save.run(done.state); // saved before anything moves
    if (done.state.over && !done.state.over.recorded) PT.save.finish(done.state);
    s.ui.hint = null;
    noted(action.type, done.state);
    S.warnIfNotKept();
    if (action.type === 'skipHelp') {
      S.goHome();
      S.render();
      return undefined;
    }
    return animate(action, done.events, { before, sceneBefore, from, said });
  }

  async function animate(action, events, { before, sceneBefore, from, said }) {
    const type = action.type, week = type === 'endWeek' || type === 'nextWeek', mine = ++s.token;
    // a yes or a no is waited for: the town and the panel stay as they were until the stamp or the shutter
    const answers = events.some(e => e.type === 'signed' || e.type === 'refused') && (type === 'pitch' || type === 'close');
    s.playing = { action, events, before, revealed: false, route: from, answers };
    PT.cues.startPlay(PT.dom.reduced());
    if (week) {
      s.ui.result = null;
      s.ui.playing = { text: PT.t('play.week', { n: type === 'endWeek' ? before.run.week : S.run().week }) };
      PT.router.reset();
      PT.router.go('playback', {});
    } else if (type === 'card' || (type === 'close' && !answers)) S.goHome();
    else if (answers) s.ui.result = null;
    if (!answers) {
      s.playing.route = S.route();
      PT.ui.renderPanel(S.ctx()); // the panel answers at once; the town and the numbers follow
    }
    const after = PT.vm.town(S.ctx());
    try { await s.town.play(events, sceneBefore, after); } catch (e) { report(e); }
    if (mine !== s.token) return; // left for another screen: nothing more to draw
    s.town.resume(); // a menu opened near the end leaves it paused, and nothing else would start it again
    const { after: queued } = s.playing;
    s.playing = null;
    s.ui.playing = null;
    settle(action, events, { before, said, answers });
    if (queued) PT.loop.act(queued);
  }

  // the animation is over: show the state as it now is
  function settle(action, events, { before, said, answers }) {
    const state = S.run(), type = action.type, inMenu = F.MENUS.includes(S.route().name);
    const heard = () => PT.ui.announce([said, PT.vm.announce(events, S.ctx())].filter(Boolean).join(' '));
    s.ui.moments = [...s.ui.moments, ...F.moments(before.run, state, events)];
    if (answers) s.ui.result = F.result(action, events, before);
    else if (!inMenu) {
      // a run ended by a card has no recap: straight to the ending
      if (state.phase === 'over' && !state.recap && !state.review) {
        heard();
        PT.nav.ending();
        return;
      }
      const done = type === 'endWeek' || type === 'nextWeek' || type === 'card' || type === 'duelDone';
      if (done || s.ui.moments.length) S.goHome();
      else if (type === 'duel') PT.router.go('duel', {});
      // someone new on the team: back to the tiles, not onto the button that would let them go
      else if (type === 'hire' && S.route().name === 'hqDetail') PT.nav.back();
    }
    S.render();
    heard();
    if (F.reachedFirst(events)) PT.cues.moment('first');
    // the week's headline lands with a sound of its own, even when the playback was skipped
    if (type === 'endWeek' && S.route().name === 'recap') {
      const news = PT.vm.recap && PT.vm.recap(S.ctx()).banner;
      if (news) PT.cues.moment(news.cheer ? 'goodNews' : 'badNews');
    }
  }

  // The world says a moment is on screen now.
  function beat(name, info) {
    PT.cues.beat(name, info);
    if (name === 'win' || name === 'runLost') s.celebrated = true;
    const p = s.playing;
    if (!p) return;
    const type = p.action.type;
    if (type === 'endWeek' || type === 'nextWeek') {
      const line = PT.vm.beatLine(name, info, S.ctx());
      if (line) {
        s.ui.playing = { text: line };
        if (S.route().name === 'playback') PT.ui.playText(line);
      }
    }
    if (p.answers && (name === 'stamp' || name === 'refuse')) {
      p.revealed = true;
      s.ui.result = F.result(p.action, p.events, p.before);
      if (S.route().name === 'shop') PT.ui.renderPanel(S.ctx());
    }
    if (F.HUD_BEATS.includes(name)) PT.ui.renderHud(S.ctx());
  }

  // a tap on a building
  function tap(target) {
    const state = S.run();
    if (s.screen === 'game' && s.playing) s.town.skip(); // a tap on the town hurries it along too
    if (s.screen !== 'game' || s.playing || !state || state.phase !== 'plan') return;
    const why = F.locked(state, target);
    if (why) {
      PT.audio.play('thud');
      s.ui.hint = why;
      PT.ui.renderPanel(S.ctx());
      PT.ui.announce(why);
      return;
    }
    PT.audio.play('tap');
    if (S.route().name === 'card') s.ui.parked = true;
    s.ui.result = null;
    PT.nav.go(target.type, target.type === 'shop' ? { i: target.i } : {});
  }

  // exactly the state before, random numbers included (GDD 8.22); no animation
  function undo() {
    const state = S.run();
    if (s.screen !== 'game' || !s.history.length || !state || state.phase !== 'plan') return;
    PT.save.run(JSON.parse(s.history.pop()));
    s.ui.result = null;
    s.ui.hint = null;
    S.render();
  }

  // a waiting card or an open visit is shown instead: the week cannot end until it is dealt with
  function endWeek() {
    const state = S.run();
    if (s.screen !== 'game' || !state || state.phase !== 'plan') return undefined;
    if (state.sale && !state.card) {
      PT.audio.play('thud');
      PT.ui.announce(PT.t('reason.midVisit'));
      PT.nav.go('shop', { i: state.sale.shop });
      return undefined;
    }
    if (state.duel && !state.duel.over) {
      PT.audio.play('thud');
      PT.ui.announce(PT.t('reason.midShowdown'));
      PT.nav.go('duel');
      return undefined;
    }
    if (!state.card) return act({ type: 'endWeek' });
    const may = PT.sim.check(state, { type: 'endWeek' });
    if (may.code === 'rosaFirst' || may.code === 'tonyFirst') refuse(may);
    else PT.nav.go('card');
    return undefined;
  }

  PT.turn = Object.freeze({ act, beat, tap, undo, endWeek });
})(globalThis.PT || (globalThis.PT = {}));
