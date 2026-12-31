// PT.vm.menu and the pages under it: settings, how to play, record, about and the two questions (GDD 15.13, 15.15). Pure.
// settings, howto, record and about also open as sheets on the welcome, where there may be no run.
(function (PT) {
  'use strict';
  const NS = PT.vm || (PT.vm = {});
  const { t, btn } = NS.kit;
  const LEVELS = ['easy', 'normal', 'hard'], STARS = ['swift', 'grand', 'own'], ENDINGS = 7, RUNS = 5;
  const BACK = () => ({ type: 'back' });
  const go = (name, args) => ({ type: 'go', name, args: args || {} });

  NS.menu = function (ctx) {
    const { run } = ctx;
    const item = (id, intent) => ({ id, label: t('menu.' + id), intent });
    const help = !!run && run.run1 && !run.tut.off && run.week <= 3 && run.phase === 'plan';
    return {
      title: t('menu.title'),
      items: [
        item('resume', BACK()), item('howto', go('howto')), item('settings', go('settings')), item('record', go('record')),
        item('home', { type: 'home' }), item('restart', go('confirm', { kind: 'restart' })),
        ...(help ? [item('skipHelp', { type: 'do', action: { type: 'skipHelp' } })] : []),
        item('about', go('about')),
      ],
      close: BACK(),
    };
  };

  function choice(key, label, value, options) {
    return { key, label, value, options: options.map(v => ({ value: v, label: t('settings.' + v) })) };
  }

  NS.settings = function (ctx) {
    const s = ctx.save.settings, ui = ctx.ui;
    const onOff = v => (v ? 'on' : 'off');
    const rows = [choice('sound', t('settings.sound'), onOff(s.sound), ['on', 'off'])];
    // hidden where the device cannot vibrate
    if (ui.canVibrate) rows.push(choice('vibrate', t('settings.vibrate'), onOff(s.vibrate), ['on', 'off']));
    rows.push(choice('motion', t('settings.motion'), s.motion, ['auto', 'on', 'off']));
    let install = null;
    if (ui.install !== 'installed') {
      const prompt = ui.install === 'prompt';
      install = {
        label: t('settings.install'), text: prompt ? null : t('install.manual'),
        button: prompt ? btn(t('install.button'), { type: 'install' }) : null,
      };
    }
    return { title: t('menu.settings'), rows, install, close: BACK() };
  };

  // the signs on the town and in the shop panels, each with what it means (GDD 16)
  const SIGNS = ['heart', 'gold', 'ready', 'cut', 'short', 'need', 'shut', 'rep', 'held'];

  NS.howto = function (ctx) {
    const page = ctx && ctx.route && ctx.route.args && ctx.route.args.page;
    const run = ctx && ctx.run, win = run && run.town && run.town !== 'high' ? PT.sim.preview(run).win : null;
    const goal = PT.balance.crownShops[(run && run.difficulty) || 'normal'], amount = NS.kit.takingsAim(run && run.difficulty);
    const third = win ? t('goal.for', { goal: NS.goal.words(win), weeks: win.weeks }) : t('howto.3', { goal, amount });
    return {
      title: t(page === 'signs' ? 'howto.signs' : 'menu.howto'), page: page === 'signs' ? 'signs' : 'steps',
      steps: [{ art: 'tap', text: t('howto.1') }, { art: 'hearts', text: t('howto.2') },
        { art: 'goal', text: third }],
      signs: SIGNS.map(id => ({ id, text: t('sign.' + id) })), rule: t('howto.rule'),
      more: btn(t('howto.signs'), go('howto', { page: 'signs' })),
      button: btn(t('btn.gotIt'), BACK(), { primary: true }),
      // on the welcome the picture guide can be watched again
      replay: btn(t('guide.replay'), { type: 'guide' }),
    };
  };

  // a run row keeps no rival, so the one in the run just finished names it, else Titan
  function endingName(ctx, row) {
    const over = ctx.run && ctx.run.over;
    const same = over && over.ending === row.ending && over.week === row.week ? over.rival : null;
    return t('end.' + row.ending + '.title', { rival: NS.name.rival(row.rival || same || 'titan') });
  }

  NS.record = function (ctx) {
    const meta = ctx.save.meta;
    const runs = meta.runs.slice(-RUNS).reverse()
      .map(r => t('record.run', { week: r.week, ending: endingName(ctx, r), grade: r.grade }));
    return {
      title: t('record.title'),
      starNames: STARS.map(id => t('star.' + id)),
      stars: LEVELS.map(level => ({
        difficulty: level, label: t('difficulty.' + level), got: STARS.map(id => (meta.stars[level] || []).includes(id)),
      })),
      endings: t('record.endings', { n: Math.min(ENDINGS, meta.endings.length) }), runs,
      empty: runs.length ? null : t('record.none'), close: BACK(),
    };
  };

  NS.about = function () {
    return { title: t('menu.about'), body: t('about.body'), version: t('about.version', { v: PT.VERSION }), close: BACK() };
  };

  NS.confirm = function (ctx) {
    const kind = (ctx.route.args && ctx.route.args.kind) || 'restart';
    if (kind === 'sell') {
      return {
        title: t('btn.sell'), text: t('confirm.sell'),
        keep: btn(t('btn.stay'), BACK(), { primary: true }),
        go: btn(t('btn.sell'), { type: 'do', action: { type: 'card', choice: 'sell' } }),
      };
    }
    return {
      title: t('menu.restart'), text: t('confirm.restart', { n: ctx.run ? ctx.run.week : 1 }),
      keep: btn(t('btn.keep'), BACK(), { primary: true }), go: btn(t('btn.restart'), { type: 'restart' }),
    };
  };
})(globalThis.PT || (globalThis.PT = {}));
