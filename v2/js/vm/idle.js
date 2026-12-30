// PT.vm.idle: the Next line, the move cards and the dock (GDD 12, 15.2). Pure.
(function (PT) {
  'use strict';
  const NS = PT.vm || (PT.vm = {});
  const B = PT.balance;
  const { t, M, btn, chip, why } = NS.kit;
  const MOVES = 3;

  const { words: noticeWords, list: news, fedUp } = NS.news;

  // more than one shop going is said as a number, with how many can still be kept
  function danger(run, pv, shop) {
    const r = NS.kit.rescue(run, pv);
    if (r.n < 2) return t('next.danger', { shop: NS.name.shop(run, shop) });
    const key = r.saved >= r.n ? 'next.dangerMany' : r.saved ? 'next.dangerShort' : 'next.dangerNone';
    return t(key, { n: r.n, m: r.saved });
  }
  // a rival one week from winning outranks everything else there is to say
  function lastCall(run, pv) {
    const r = run.rivals.find(x => (run.rivalCrown[x] || 0) >= B.crownWeeks - 1 && pv.counts[x] >= B.rivalCrownShops);
    return r ? { text: t('next.lastCall', { rival: NS.name.rival(r) }), tone: 'bad', more: false } : null;
  }

  function goal(run, pv) {
    const n = pv.next;
    if (n.key === 'danger') return { text: danger(run, pv, n.shop), tone: 'bad' };
    if (n.key === 'crown') {
      const text = pv.win.type === 'shops' ? t('next.crown', { goal: pv.goal, n: n.n })
        : t('progress.holding', { n: n.n, weeks: pv.win.weeks });
      return { text, tone: 'good' };
    }
    if (n.key === 'goal') return { text: NS.goal.progress(run, pv.win) + '.', tone: 'ink' };
    if (n.key === 'rivalCrown') return { text: t('next.rivalCrown', { rival: NS.name.rival(n.r) }), tone: 'bad' };
    if (n.key === 'takeStreet') return { text: t('next.takeStreet', { street: NS.name.street(run, n.row) }), tone: 'ink' };
    if (n.key === 'holdWeek') return { text: t('next.holdWeek'), tone: 'good' };
    // with nothing signed yet, "10 more shops to 10" would read as a slip
    const words = n.n >= pv.goal ? t('next.signShops', { goal: pv.goal }) : t('next.moreShops', { n: n.n, goal: pv.goal });
    return { text: words, tone: 'ink' };
  }

  // a refusal first, then the help, then an unread notice, then what to aim at (ARCHITECTURE 8.3)
  function nextLine(ctx) {
    const { run, pv, ui } = ctx;
    if (ui.hint) return { text: ui.hint, tone: 'warn', more: false };
    const tut = NS.tutorial(ctx);
    // 'Grow or guard?' has nothing left to ask once the visits are spent
    if (tut && !(tut.step === 15 && run.visits < 1)) return { text: tut.line, tone: 'you', more: false };
    const fight = NS.rivalry.underWay(run);
    if (fight) return fight;
    const last = lastCall(run, pv);
    if (last) return last;
    // a promise that breaks tonight if nothing is done
    const owed = run.visits > 0 ? owing(run).find(x => x.due <= run.week) : null;
    if (owed && pv.next.key !== 'danger') {
      return { text: t('next.vow', { shop: NS.name.short(run, owed.i) }), tone: 'bad', more: true, shop: owed.i, page: null };
    }
    const sinking = run.visits > 0 ? run.shops.find(x => x.owner === 'you' && x.struggle) : null;
    if (sinking && pv.next.key !== 'danger') {
      const shop = NS.name.short(run, sinking.i);
      return { text: t('next.struggle', { shop }), tone: 'bad', more: true, shop: sinking.i, page: null };
    }
    const called = pv.next.key === 'danger' ? null : NS.rivalry.calledOut(run);
    if (called) return called;
    const list = news(run, pv), at = ui.noticeAt || 0, notice = list[at];
    const words = notice ? noticeWords(run, notice) : null;
    // news about a shop opens it on a tap, and the count beside it moves on to the rest
    const shop = words ? NS.newsShop(ctx) : null;
    if (words) return { text: words, tone: 'ink', more: true, shop, page: list.length > 1 ? at + 1 + '/' + list.length : null };
    // nothing to pitch anywhere: say what stands in the way, or that a build is the way on
    const locked = pv.next.key === 'moreShops' ? stuckWords(run, pv) : null;
    if (locked) {
      const can = !run.building && PT.shops.FEATURES.some(f => PT.sim.check(run, { type: 'build', feature: f }).ok);
      return { text: can ? t('next.unlock') : locked, tone: 'ink', more: false };
    }
    return Object.assign(goal(run, pv), { more: false });
  }

  function move(run, kind, i, mark, more) {
    const shop = NS.name.shop(run, i), what = more ? mark.text + ', ' + more.text : mark.text;
    return {
      kind, shop: i, owner: run.shops[i].owner, ownerLabel: NS.kit.holder(run.shops[i].owner), label: shop, chip: mark,
      extra: more || null, aria: t('move.label', { shop, what }), intent: { type: 'go', name: 'shop', args: { i } },
    };
  }

  // a card set aside waits first in line
  function cardMove(run) {
    const view = PT.sim.cardView(run), title = NS.card({ run }).title, mark = chip(t('move.card'), 'sun');
    return {
      kind: 'card', shop: view.shop, owner: view.shop === null ? null : run.shops[view.shop].owner, label: title, chip: mark,
      aria: t('move.label', { shop: title, what: mark.text }), intent: { type: 'go', name: 'card', args: {} },
    };
  }

  // the next campaign, when it can be paid for
  function brandMove(run) {
    const act = { type: 'campaign' };
    if (!PT.sim.check(run, act).ok) return null;
    const label = t('move.brand'), mark = chip(M(B.brand.costs[run.brand || 0]), 'you');
    return {
      kind: 'brand', shop: 'brand', feature: 'brand', owner: null, label, chip: mark,
      aria: t('move.label', { shop: label, what: mark.text }), intent: { type: 'go', name: 'brand', args: {} },
    };
  }

  function growMove(run) {
    const p = PT.sim.preview(run).grow.products.find(q => !q.live);
    if (!p || run.cash < p.cost + 1000 || !PT.sim.check(run, { type: 'product', p: p.p }).ok) return null;
    const label = t('move.product', { product: t('product.' + p.p + '.name') }), mark = chip(M(p.cost), 'you');
    return {
      kind: 'grow', shop: 'grow', feature: p.p, owner: null, label, chip: mark,
      aria: t('move.label', { shop: label, what: mark.text }), intent: { type: 'go', name: 'growDetail', args: { p: p.p } },
    };
  }

  // said plainly, so it is not taken for a job still to do
  function lost(run, q) {
    const used = PT.sim.check(run, { type: 'match', shop: q.shop }).code === 'matched';
    return move(run, 'lost', q.shop, chip(t(used ? 'move.matchUsed' : 'move.cantSave'), 'quiet'));
  }
  // your weakest shop that a visit could still help
  function careFor(run, taken) {
    const list = run.shops.map((x, i) => i).filter(i => run.shops[i].owner === 'you' && !taken.has(i)
      && PT.sim.check(run, { type: 'look', shop: i }).ok);
    const weakest = list.sort((a, b) => run.shops[a].hearts - run.shops[b].hearts || a - b)[0];
    return weakest === undefined ? null : move(run, 'care', weakest, chip(t('btn.look'), 'you'));
  }
  // the town as a finished build leaves it: the launch takes a heart from rival shops that need the feature
  NS.afterBuild = (run, f) => {
    const after = JSON.parse(JSON.stringify(run));
    after.built[f] = true;
    after.nBuilt++;
    for (const x of after.shops) {
      if (x.need === f && x.owner !== 'you' && x.owner !== 'none' && !x.hero && x.hearts > 1) x.hearts--;
    }
    return after;
  };
  // nothing on the town can be pitched, at full price or half
  const stuck = pv => !pv.shops.some(x => x.tag === 'ready' || x.reach) && pv.shops.some(x => x.tag === 'needs');
  // the shops waiting on a feature
  const waiting = (run, pv, f) => run.shops.filter((x, i) => pv.shops[i].tag === 'needs' && (!f || x.need === f)).length;

  function buildMove(f, mark) {
    const label = t('move.build', { feature: NS.name.feature(f) });
    return {
      kind: 'build', shop: f, feature: f, owner: null, label, chip: mark,
      aria: t('move.label', { shop: label, what: mark.text }),
      intent: { type: 'go', name: 'hqDetail', args: { kind: 'feature', id: f } },
    };
  }
  // the build that would leave the most shops ready to sign. When nothing can be pitched at all, one that opens none
  // yet is still the way on, so the one most shops are waiting for is offered
  function bestBuild(run, pv) {
    const ready = v => v.shops.filter(x => x.tag === 'ready').length, now = ready(pv), locked = stuck(pv);
    let best = null;
    for (const f of PT.shops.FEATURES) {
      if (!PT.sim.check(run, { type: 'build', feature: f }).ok) continue;
      const n = ready(PT.sim.preview(NS.afterBuild(run, f))) - now, held = locked ? waiting(run, pv, f) : 0;
      const score = Math.max(0, n) * 100 + held;
      if (score > 0 && (!best || score > best.score)) best = { f, n, held, score };
    }
    if (!best) return null;
    const words = best.n > 0 ? t('move.opens', { n: best.n }) : t('move.waiting', { n: best.held });
    return buildMove(best.f, chip(words, 'you'));
  }
  // why there is nothing to pitch, when the reason is a feature
  function stuckWords(run, pv) {
    if (!pv.unlocked.hq || !stuck(pv)) return null;
    if (run.building) return t('idle.building', { feature: NS.name.feature(run.building.feature), n: run.building.ready });
    const f = PT.shops.FEATURES.find(x => !run.built[x]);
    return f ? t('idle.save', { n: waiting(run, pv), amount: M(pv.features[f].cost) }) : null;
  }

  // ---------- promises (GDD 6.8) ----------
  const owing = run => run.shops.filter(x => x.owner === 'you' && x.vow === 'people').sort((a, b) => a.due - b.due || a.i - b.i);
  function vowMove(run, x) {
    const soon = x.due <= run.week;
    return move(run, 'vow', x.i, chip(soon ? t('move.vowNow') : t('move.vowBy', { n: x.due }), soon ? 'bad' : 'sun'));
  }
  // the one build that answers every Never drops
  function vowBuild(run) {
    const due = run.shops.filter(x => x.owner === 'you' && x.vow === 'drops').map(x => x.due);
    if (!due.length) return null;
    const first = Math.min(...due);
    return buildMove('offline', chip(t('move.vowBuild', { n: first }), first <= run.week ? 'bad' : 'sun'));
  }

  // shops you can win now, at full or half price, best first: it takes a street, hurts the leader, is busy
  function openings(run, pv, only) {
    const sore = fedUp(run);
    const top = run.rivals.slice().sort((a, b) => pv.counts[b] - pv.counts[a])[0];
    const hurts = i => run.week >= B.offerFrom && run.shops[i].owner === top;
    const worth = i => (sore.has(i) ? 16 : 0) + (pv.shops[i].takesStreet ? 8 : 0) + (hurts(i) ? 4 : 0)
      + (run.shops[i].busy ? 3 : 0) + (run.shops[i].owner !== 'none' ? 2 : 0) + (pv.shops[i].reach ? 0 : 1);
    const list = run.shops.map((x, i) => i)
      .filter(i => (pv.shops[i].tag === 'ready' || pv.shops[i].reach) && (only === null || i === only));
    // one that would be taken back this week whatever you did goes last, and says so
    const taker = new Map(list.map(i => [i,
      only === null && pv.shops[i].repComing ? NS.kit.doomed(run, i, pv.shops[i].reach) : null]));
    const rank = i => (taker.get(i) ? -1 : worth(i));
    return list.sort((a, b) => rank(b) - rank(a) || a - b).map(i => {
      const x = run.shops[i];
      let mark = chip(t('move.ready'), 'quiet');
      if (only === PT.shops.ROSA && run.shops[PT.shops.ROSA].owner !== 'you') mark = chip(t('move.pitchRosa'), 'sun');
      else if (taker.get(i)) mark = chip(t('move.doomed', { rival: NS.name.rival(taker.get(i)) }), 'bad');
      else if (sore.has(i)) mark = chip(t('move.fedUp'), 'sun');
      else if (pv.shops[i].takesStreet) mark = chip(t('move.takesStreet'), 'sun');
      else if (hurts(i)) mark = chip(t('move.hurts', { rival: NS.name.rival(x.owner) }), 'quiet');
      else if (x.busy) mark = chip(t('move.busy', { amount: M(pv.shops[i].fee) }), 'quiet');
      else if (x.owner !== 'none') mark = chip(t('move.fromRival', { rival: NS.name.rival(x.owner) }), 'quiet');
      let half = pv.shops[i].reach ? chip(t('move.half'), 'sun') : null;
      // the badge already says whose it is, so half price takes the place of a chip that only repeats it
      if (half && !sore.has(i) && !pv.shops[i].takesStreet && !hurts(i) && !x.busy && !taker.get(i)) [mark, half] = [half, null];
      return move(run, 'win', i, mark, half);
    });
  }

  function moves(ctx) {
    const { run, pv } = ctx;
    // a visit part way through leads: it has already been spent, and nothing else can be pitched until it ends
    const list = pv.sale ? [move(run, 'visit', pv.sale.shop, chip(t('move.visit'), 'sun'))] : [];
    if (run.card) list.push(cardMove(run));
    list.push(...NS.rivalry.moves(run));
    const falling = NS.kit.atRisk(pv);
    // every shop about to go is listed, however many: the list only grows past three for them
    const room = Math.max(MOVES, list.length + falling.length);
    if (run.visits < 1) {
      const gone = [];
      for (const q of falling) {
        if (why(run, { type: 'match', shop: q.shop })) gone.push(lost(run, q));
        else list.push(move(run, 'match', q.shop, chip(t('move.match', { amount: M(q.matchCost) }), 'bad')));
      }
      // a build costs no visit: a promised one, or the way past a town with nothing left to pitch
      const build = vowBuild(run) || (stuck(pv) && pv.unlocked.hq ? bestBuild(run, pv) : null);
      for (const x of owing(run)) {
        if (x.due <= run.week) gone.push(move(run, 'lost', x.i, chip(t('move.vowLost'), 'bad')));
      }
      const name = run.shops.some(x => x.vacant) ? brandMove(run) : null;
      return [...list, ...[build, name].filter(Boolean), ...gone].slice(0, Math.max(room, list.length + 1));
    }
    const tut = NS.tutorial(ctx), only = tut && tut.lockShop !== null ? tut.lockShop : null;
    const hopeless = [];
    for (const q of falling) {
      // the hotel is worth two: "in danger" says enough
      const words = run.shops[q.shop].hero ? t('move.danger') : t('move.threat', { rival: NS.name.rival(q.r) });
      if (NS.kit.canSave(run, pv, q)) list.push(move(run, 'threat', q.shop, chip(words, 'bad')));
      else hopeless.push(lost(run, q));
    }
    run.shops.forEach((x, i) => {
      if (only === null && x.struggle && x.owner === 'you' && !list.some(m => m.shop === i)) {
        list.push(move(run, 'vow', i, chip(t('move.struggle'), 'bad')));
      }
    });
    const promised = only === null ? owing(run).filter(x => !list.some(m => m.shop === x.i)) : [];
    list.push(...promised.filter(x => x.due <= run.week).map(x => vowMove(run, x)));
    // one of yours wants a visit this week: it has given notice, or free kit is waiting on its counter
    run.shops.forEach((x, i) => {
      const view = pv.shops[i];
      if (only === null && (view.kit || view.moving) && !list.some(m => m.shop === i)) {
        list.push(move(run, 'vow', i, chip(t(view.moving ? 'move.moving' : 'move.kit'), 'bad')));
      }
    });
    const build = only === null ? vowBuild(run) : null;
    if (build) list.push(build);
    // a plot is waiting for someone, and your name decides who they sign with
    const plot = only === null && run.shops.some(x => x.vacant) ? brandMove(run) : null;
    if (plot) list.push(plot);
    const tool = only === null && list.length < MOVES ? growMove(run) || NS.upgradeMove(run, pv) : null;
    if (tool) list.push(tool);
    const dare = only === null && list.length < MOVES ? NS.rivalry.challenge(run, pv) : null;
    if (dare) list.push(dare);
    const jobs = list.length;
    const taken = new Set([...list, ...hopeless].map(m => m.shop));
    if (!pv.sale) list.push(...openings(run, pv, only).filter(m => !taken.has(m.shop)));
    if (only !== null) return list.slice(0, MOVES);
    list.push(...promised.filter(x => x.due > run.week).map(x => vowMove(run, x)));
    promised.forEach(x => taken.add(x.i));
    // nothing to pitch anywhere: the build leads, however many other jobs there are
    const way = !build && stuck(pv) && pv.unlocked.hq ? bestBuild(run, pv) : null;
    if (way) list.splice(jobs, 0, way);
    run.shops.forEach((x, i) => {
      if (pv.shops[i].canAdd && !taken.has(i)) {
        list.push(move(run, 'addon', i, chip(t('move.addon', { feature: NS.name.feature(x.need) }), 'you')));
      }
    });
    const hotel = run.shops.find(x => x.hero);
    if (hotel.owner !== 'you' && run.week >= B.heroFrom && !why(run, { type: 'court' })) {
      list.push(move(run, 'court', hotel.i, chip(t('move.court', { n: run.pips + 1 }), 'gold')));
    }
    // while there is a visit to spend the list is never bare
    if (list.length < 2) {
      const extra = !way && !build && pv.unlocked.hq ? bestBuild(run, pv) : null;
      const more = [careFor(run, new Set(list.map(m => m.shop).concat([...taken]))), extra];
      list.push(...more.filter(Boolean));
    }
    // a shop that cannot be kept is news: it follows the jobs, and nothing else pushes it off the list
    const keep = Math.max(0, MOVES - jobs - hopeless.length);
    return [...list.slice(0, jobs), ...list.slice(jobs, jobs + keep), ...hopeless];
  }

  // note: what End week says under its name when there is no visit left to count
  function dock(ctx, glow, note) {
    const { run, pv } = ctx;
    const open = name => ({ type: 'go', name, args: {} });
    const lock = PT.sim.check(run, { type: 'endWeek' });
    const locked = !lock.ok && (lock.code === 'rosaFirst' || lock.code === 'tonyFirst');
    return {
      hq: pv.unlocked.hq ? btn(t('dock.hq'), open('hq')) : null,
      money: pv.unlocked.money ? btn(t('dock.money'), open('money')) : null,
      grow: pv.unlocked.grow ? btn(t('dock.grow'), open('grow')) : null,
      race: pv.unlocked.race ? btn(t('dock.race'), open('race')) : null,
      end: btn(t('dock.endWeek'), { type: 'endWeek' }, {
        primary: true, why: locked ? lock.reason : null, sub: run.visits > 0 ? t('dock.visitsLeft', { n: run.visits }) : note,
      }),
      glow,
    };
  }

  function board(pv) {
    const b = pv.board;
    if (!b || !b.show) return null;
    const of = ([n, goal], word = String) => t('hud.count', { n: word(n), goal: word(goal) });
    const label = t('aria.board', { n: b.week, shops: of(b.shops), takings: of(b.takings, M), happy: of(b.happy) });
    return { shops: b.shops, takings: b.takings, happy: b.happy, text: t('board.short', { n: b.week }), label };
  }

  // a move card about one shop, for the other view models that add to this list
  NS.moveCard = move;

  NS.idle = function (ctx) {
    const { run, ui } = ctx, tut = NS.tutorial(ctx);
    const total = ctx.pv.weekVisits;
    const list = moves(ctx);
    // a short panel shows two and a tall one three; '+1 more' opens the whole list in place of the dock
    const open = !!ui.allMoves && list.length > 2;
    const hidden = n => (open ? t('moves.less') : list.length > n ? t('recap.more', { n: list.length - n }) : null);
    // step 6 of the help says there are none left itself; beside move cards the words go on End week, to leave them room
    const spent = run.visits < 1 && !(tut && tut.step === 6) ? t('idle.noVisits') : null;
    // a town waiting on a feature is not a quiet one: the Next line says why
    const quiet = stuck(ctx.pv) ? null : t('idle.quiet');
    const empty = list.length ? null : run.visits < 1 ? spent : quiet;
    return {
      next: nextLine(ctx), visits: { left: run.visits, total: Math.max(total, run.visits) }, undo: !!ui.canUndo,
      board: board(ctx.pv), moves: open ? list : list.slice(0, MOVES), undoLabel: t('undo'), empty, open,
      more: list.length > 2 ? { text: hidden(2), tall: hidden(MOVES), intent: { type: 'moreMoves' } } : null,
      dock: dock(ctx, !!tut && tut.ring === 'endWeek', list.length ? spent : null),
    };
  };
})(globalThis.PT || (globalThis.PT = {}));
