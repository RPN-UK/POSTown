// PT.vm.welcome, newGame, ending and share: the full screens (ARCHITECTURE 8.4, GDD 15.14 to 15.16). Pure.
(function (PT) {
  'use strict';
  const NS = PT.vm || (PT.vm = {});
  const { t, M, btn } = NS.kit;
  const LEVELS = ['easy', 'normal', 'hard'], STARS = ['swift', 'grand', 'own'], WON = ['legend', 'independent'];
  const QUOTES = 2;

  const endingTitle = over => t('end.' + over.ending + '.title', { rival: over.rival ? NS.name.rival(over.rival) : '' });
  const gradeText = over => t('ending.grade', { grade: over.grade });
  const earned = (meta, level) => (meta.stars[level] || []);
  const sheet = (label, name) => btn(label, { type: 'sheet', name });

  function welcomeState(ctx) {
    const status = ctx.save.status, run = ctx.run;
    if (status === 'broken' || status === 'newer') return 'unreadable';
    if (status === 'blocked') return 'blocked';
    if (!run) return 'new';
    if (run.phase !== 'over' || !run.over) return 'saved';
    return run.over.seen ? 'finished' : 'unseen';
  }

  // the first line that applies (GDD 15.14)
  function cliff(run, pv) {
    const rep = pv.threats.find(q => q.falls && !q.cancelled);
    if (rep && run.phase === 'plan') {
      return [t('cliff.rep', { rival: NS.name.rival(rep.r), shop: NS.name.short(run, rep.shop) }), rep.r];
    }
    const b = pv.board;
    if (b && b.show && b.shops[0] < b.shops[1]) return [t('cliff.board', { n: b.inWeeks + 1, t: b.shops[1] }), null];
    const shops = pv.win.type === 'shops';
    if (run.crown > 0) {
      const held = { goal: pv.goal, n: run.crown, weeks: pv.win.weeks };
      return [t(shops ? 'cliff.holding' : 'progress.holding', held), null];
    }
    const hotel = run.shops.find(x => x.hero);
    if (hotel.owner !== 'you' && run.pips > 0) {
      return [t('cliff.hotel', { hotel: NS.name.shop(run, hotel.i), n: 3 - run.pips }), null];
    }
    const n = pv.goal - pv.counts.you;
    // where you stand is on the line above already, so this one says what wins
    const aim = () => t('goal.for', { goal: NS.goal.words(pv.win), weeks: pv.win.weeks });
    if (!shops) return [pv.win.met ? t('next.holdWeek') : aim(), null];
    return n > 0 ? [t('cliff.more', { n, goal: pv.goal }), null] : [t('next.holdWeek'), null];
  }

  function progress(ctx, run, pv) {
    const [line, owner] = cliff(run, pv), goal = pv.goal, n = pv.counts.you, shops = pv.win.type === 'shops';
    const bar = NS.goal.slots(pv.win, n, goal), rank = PT.fmt.ordinal(pv.rank);
    return {
      week: run.company ? t('welcome.weekOf', { n: run.week, max: pv.lastWeek }) : t('welcome.week', { n: run.week }),
      place: shops ? t(n > goal ? 'welcome.placeOver' : 'welcome.place', { rank, n, goal })
        : t('welcome.placeGoal', { rank, progress: NS.goal.progress(run, pv.win) }),
      filled: bar.filled, goalN: bar.of,
      stars: earned(ctx.save.meta, run.difficulty).map(id => t('star.' + id)),
      cliff: line, cliffOwner: owner,
    };
  }

  // the next star to chase on the difficulty just played
  function chase(meta, level) {
    const next = STARS.find(id => !earned(meta, level).includes(id));
    return next ? t('star.' + next) + ': ' + t('star.' + next + '.rule') : null;
  }

  function primaryFor(state) {
    const [key, type] = {
      new: ['btn.play', 'play'], blocked: ['btn.play', 'play'], saved: ['btn.continue', 'play'],
      unseen: ['btn.seeEnding', 'seeEnding'], finished: ['btn.again', 'newGame'], unreadable: ['btn.fresh', 'startFresh'],
    }[state];
    return btn(t(key), { type }, { primary: true, tone: 'sun' });
  }

  NS.welcome = function (ctx) {
    const state = welcomeState(ctx), over = ctx.run && ctx.run.over, meta = ctx.save.meta;
    const own = ['saved', 'unseen', 'finished'].includes(state);
    const run = own ? ctx.run : PT.sim.newRun({ seed: 1, difficulty: 'normal', run1: true });
    const pv = own && ctx.pv ? ctx.pv : PT.sim.preview(run);
    const scene = NS.town(Object.assign({}, ctx, { run, pv, route: { name: 'idle', args: {} } }), 'welcome');
    // a first visit sees a street, not a board of signs it cannot read yet: no badges, hearts or tags
    if (state === 'new') scene.plain = true;
    const howto = sheet(t('menu.howto'), 'howto'), settings = sheet(t('menu.settings'), 'settings');
    const secondary = [howto, settings];
    if (state === 'saved') secondary.unshift(btn(t('btn.newGame'), { type: 'newGame' }));
    if (state === 'finished') secondary.unshift(sheet(t('record.title'), 'record'));
    let result = null;
    if (state === 'finished') {
      result = WON.includes(over.ending) ? t('welcome.won', { n: over.week, grade: over.grade })
        : endingTitle(over) + ' · ' + gradeText(over);
    }
    const notice = state === 'unreadable' ? t('welcome.broken') : state === 'blocked' ? t('welcome.blocked')
      : state === 'unseen' ? t('welcome.runOver') : null;
    const on = ctx.save.settings.sound;
    const grow = state === 'finished' ? onward(ctx) : null;
    if (grow) secondary.unshift(btn(t('expand.new'), { type: 'newGame' }));
    return {
      state, scene,
      tagline: state === 'new' ? [t('welcome.tag1'), t('welcome.tag2')] : null,
      goal: pv.win.type === 'shops' ? t('welcome.goal', { goal: pv.goal })
        : t('goal.for', { goal: NS.goal.words(pv.win), weeks: pv.win.weeks }),
      progress: state === 'saved' ? progress(ctx, run, pv) : null,
      result, chase: state === 'finished' ? chase(meta, ctx.run.difficulty) : null, notice,
      primary: grow ? grow.play : primaryFor(state), secondary,
      sound: {
        on, label: t(on ? 'welcome.soundOn' : 'welcome.soundOff'),
        intent: { type: 'set', key: 'sound', value: on ? 'off' : 'on' },
      },
    };
  };

  NS.newGame = function (ctx) {
    const { ui, save } = ctx, level = LEVELS.includes(ui.difficulty) ? ui.difficulty : 'normal';
    const town = PT.towns.INFO[ui.town] ? ui.town : 'high', open = PT.towns.open(save.meta, PT.flags && PT.flags.towns);
    const next = ui.draft || PT.sim.newRun({ seed: ui.seed, difficulty: level, run1: false, town });
    const got = earned(save.meta, level), first = STARS.find(id => !got.includes(id));
    // the town you are about to play, without the signs
    const fresh = Object.assign({}, ctx, { run: next, pv: PT.sim.preview(next), route: { name: 'idle', args: {} } });
    const scene = Object.assign(NS.town(fresh, 'welcome'), { plain: true });
    const win = fresh.pv.win, order = PT.towns.ORDER;
    const locked = open.includes(town) ? null : t('town.locked', { town: t('town.' + order[order.indexOf(town) - 1]) });
    // your company comes to the town it opens next, on the terms of a town further on
    const growing = !!next.company;
    return {
      scene, title: t('newgame.title'),
      towns: order.map(id => ({
        id, label: t('town.short.' + id), name: t('town.' + id), selected: id === town, locked: !open.includes(id),
        intent: { type: 'pickTown', town: id },
      })),
      town: {
        name: t('town.' + town), goal: t('goal.for', { goal: NS.goal.words(win), weeks: win.weeks }),
        // a town still shut says so on the Start button, once
        twist: t('town.twist.' + town),
        carry: growing ? t('expand.by', { n: fresh.pv.lastWeek }) : null,
      },
      difficulties: LEVELS.map(id => ({
        id, label: t('difficulty.' + id), selected: id === level, intent: { type: 'pickDifficulty', difficulty: id },
      })),
      rivals: next.rivals, rivalsText: t('newgame.rivals', { names: next.rivals.map(NS.name.rival).join(', ') }),
      moves: next.rivals.map(r => t('move.name.' + PT.rivals.INFO[r].move)),
      stars: STARS.map(id => ({
        id, label: t('star.' + id), rule: t('star.' + id + '.rule'), got: got.includes(id), next: id === first,
      })),
      start: btn(growing ? t('expand.btn', { town: t('town.' + town) }) : t('btn.start'), { type: 'start' },
        { primary: !locked, tone: locked ? null : 'sun', why: locked }),
      back: btn(t('btn.back'), { type: 'back' }),
    };
  };

  // what the run remembers: the last choices you made
  function quote(run, e) {
    if (e.card === 'funding') return t('quote.funding');
    if (e.card === 'cafeMap') return t('quote.cafeMap');
    if (e.card === 'envelope') return e.choice === 'never' ? t('quote.never') : null;
    const key = 'quote.' + e.card + '.' + e.choice;
    // "stayed shut" is not true if the café was opened later
    if (!PT.strings.has(key) || (e.card === 'cafe' && e.choice === 'b' && run.cafe)) return null;
    const at = e.shop !== null && e.shop !== undefined;
    return t(key, {
      owner: at ? NS.name.owner(run, e.shop) : '', shop: at ? NS.name.short(run, e.shop) : '',
      rival: NS.name.rival(e.r || 'titan'),
    });
  }

  const facts = over => t('ending.facts', { week: over.week, n: over.shops, amount: M(over.stake) });
  const starList = over => STARS.map(id => ({ id, label: t('star.' + id), got: over.stars.includes(id) }));

  function missed(over) {
    return over.missed.map(id => (id === 'swift' ? t('star.swift.missed', { n: over.week }) : t('star.' + id + '.missed')));
  }

  // why a run was lost and what to try next time, from what the run remembers
  function lesson(run, over) {
    if (WON.includes(over.ending) || over.ending === 'sold') return null;
    const lost = run.stats.lost;
    return {
      why: lost ? t('end.why.lost', { n: lost, m: run.stats.matches }) : null, tip: t('end.tip.' + over.ending),
    };
  }

  // out of weeks while in front: said as such, so it does not read as a rival's win
  const stillFirst = over => over.ending === 'time' && over.rank === 1;

  // the button that takes your company to its next town, when this run is part of it (GDD 28)
  function onward(ctx) {
    const { run, save } = ctx, company = save && save.meta.company, next = company && PT.sim.expandTo(company);
    const won = WON.includes(run.over.ending);
    if (!next || !(won || run.company)) return null;
    const label = t(won ? 'expand.btn' : 'expand.again', { town: t('town.' + next) });
    const pay = won && company.company.pays[run.town || 'high'];
    return {
      play: btn(label, { type: 'expand' }, { primary: true, tone: 'sun' }),
      lines: pay ? [t('expand.pays', { town: t('town.' + (run.town || 'high')), amount: M(pay) }), t('expand.carry')] : [],
    };
  }

  NS.ending = function (ctx) {
    const { run, pv } = ctx, over = run.over, learnt = lesson(run, over), grow = onward(ctx);
    if (learnt && stillFirst(over) && run.stats.wins) learnt.why = t('end.time.best', { n: run.stats.wins, m: run.stats.matches });
    return {
      scene: NS.town(ctx, 'ending'), won: WON.includes(over.ending), title: endingTitle(over),
      line: stillFirst(over) ? t(pv.win.type === 'shops' ? 'end.time.first' : 'progress.first', { goal: pv.goal })
        : t('end.' + over.ending + '.line', { rank: PT.fmt.ordinal(over.rank) }),
      grade: gradeText(over),
      stars: starList(over), facts: facts(over), lesson: learnt,
      // one choice of yours, or on a loss the reason and the tip instead
      quotes: learnt ? [] : run.log.map(e => quote(run, e)).filter(Boolean).slice(-QUOTES), missed: missed(over),
      play: grow ? grow.play : btn(t('btn.again'), { type: 'newGame' }, { primary: true, tone: 'sun' }),
      fresh: grow ? btn(t('expand.new'), { type: 'newGame' }) : null, carry: grow ? grow.lines : [],
      share: btn(t('btn.share'), { type: 'share' }), record: sheet(t('record.title'), 'record'),
    };
  };

  NS.share = function (ctx) {
    const { run } = ctx, over = run.over;
    return {
      scene: NS.town(ctx, 'ending'), title: endingTitle(over), grade: gradeText(over), facts: facts(over),
      stars: starList(over).filter(s => s.got).map(s => s.label), stamp: PT.STAMP,
      challenge: t('share.challenge', { rival: NS.name.rival(over.rival || run.rivals[0]) }),
    };
  };
})(globalThis.PT || (globalThis.PT = {}));
