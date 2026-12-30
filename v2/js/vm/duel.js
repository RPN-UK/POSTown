// PT.vm.duel: the head to head with a rival's boss (GDD 26). Pure.
(function (PT) {
  'use strict';
  const NS = PT.vm || (PT.vm = {});
  const { t, M, btn, chip, doBtn } = NS.kit;
  const ICON = { deal: 'price', demo: 'demo', charm: 'people' };
  const word = k => t('duel.' + k);

  // the throw just made, in words
  function reveal(last) {
    if (!last) return null;
    const same = last.you === last.them;
    const key = same ? (last.win === 'you' ? 'edge' : 'draw') : last.win;
    return { text: t('duel.round.' + key, { you: word(last.you), them: word(last.them) }),
      tone: last.win === 'them' ? 'bad' : last.win === 'you' ? 'you' : 'quiet' };
  }

  // what winning or losing did
  function result(run, d) {
    if (!d.over) return null;
    const shop = NS.name.short(run, d.shop), amount = M(PT.balance.duel.bounty);
    let key = d.over + (d.defend ? '.defend' : '.attack');
    // a shop on its last heart goes over to them
    if (key === 'lost.defend' && run.shops[d.shop].owner !== 'you') key = 'lost.gone';
    return { text: t('duel.' + key, { shop, amount }), tone: d.over === 'won' ? 'you' : 'bad' };
  }

  // how the boss looks: pleased with themselves unless you are ahead
  function mood(d) {
    if (d.over) return d.over === 'won' ? 'glum' : 'smug';
    return d.you > d.them ? 'worried' : 'smug';
  }
  // what the boss says: the send-off, a jibe when they take a throw, and the last word
  function line(r, d) {
    const say = k => t('rival.' + r + '.' + k), last = d.log[d.log.length - 1];
    if (d.over) return say(d.over === 'won' ? 'youTake' : 'takes');
    if (!last) return say('send');
    return last.win === 'them' ? say('held') : null;
  }

  NS.duel = function (ctx) {
    const { run, pv } = ctx, d = run.duel;
    if (!d) return null;
    const D = PT.balance.duel, r = d.r;
    return {
      kind: d.over || 'live', r, label: NS.kit.holder(r), title: NS.name.rival(r),
      sub: t('duel.at', { shop: NS.name.short(run, d.shop) }), close: { type: 'back' },
      boss: t('rival.' + r + '.boss'), mood: mood(d), say: line(r, d),
      score: { you: d.you, them: d.them, of: D.wins },
      reveal: reveal(d.log[d.log.length - 1]),
      tell: d.over ? null : t('duel.favourite', { tactic: word(D.favourite[r]) }),
      edge: !d.over && pv.rivalry.edge ? t('duel.edge') : null,
      result: result(run, d),
      tactics: d.over ? [] : Object.keys(D.beats).map(k => Object.assign(
        doBtn(run, { type: 'tactic', choice: k }, word(k), { sub: t('duel.beats', { tactic: word(D.beats[k]) }) }),
        { word: k, icon: ICON[k] })),
      buttons: d.over ? [btn(t('btn.carryOn'), { type: 'do', action: { type: 'duelDone' } }, { primary: true })] : [],
    };
  };

  // ---------- what the other screens show of it ----------
  // the button on a shop: fight a call-out, call a rival out, or go back to the one under way
  function onShop(run, i) {
    const d = run.duel, x = run.shops[i];
    if (d && !d.over && d.shop === i) {
      return btn(t('btn.duelBack'), { type: 'go', name: 'duel', args: {} }, { primary: true });
    }
    const action = { type: 'duel', shop: i };
    if (run.call && run.call.shop === i && x.owner === 'you') {
      return doBtn(run, action, t('btn.fight'), { sub: t('btn.fightSub'), primary: true });
    }
    // where no fight can be had at all, no button: a shop wanting a feature offers to build it instead
    if (['invalid', 'needs'].includes(PT.sim.check(run, action).code)) return null;
    return doBtn(run, action, t('btn.duel', { amount: M(PT.balance.duel.stake) }), { sub: t('btn.duelSub') });
  }
  const calledAt = (run, i) => !!run.call && run.call.shop === i && run.shops[i].owner === 'you';
  const fighting = (run, i) => calledAt(run, i) || (!!run.duel && !run.duel.over && run.duel.shop === i);

  // the Next line while a showdown is under way, and while a boss is waiting for an answer
  const nextLine = (run, key, i, params) => ({ text: t(key, params), tone: 'bad', more: true, shop: i, page: null });
  const underWay = run => (run.duel && !run.duel.over
    ? nextLine(run, 'next.duel', run.duel.shop, { shop: NS.name.short(run, run.duel.shop) }) : null);
  function calledOut(run) {
    const c = run.call;
    if (!c) return null;
    return nextLine(run, 'next.callOut', c.shop, { rival: NS.name.rival(c.r) });
  }
  // the move cards for the same two
  function moves(run) {
    const d = run.duel;
    if (d && !d.over) {
      const out = NS.moveCard(run, 'duel', d.shop, chip(t('move.duel'), 'bad'));
      return [Object.assign(out, { intent: { type: 'go', name: 'duel', args: {} } })];
    }
    const c = run.call;
    if (!c || run.shops[c.shop].owner !== 'you') return [];
    return [NS.moveCard(run, 'vow', c.shop, chip(t('move.callOut'), 'bad'))];
  }
  // a rival's shop that no pitch can reach, most of all the nemesis's: call them out over it
  function challenge(run, pv) {
    const stake = PT.balance.duel.stake;
    if (!pv.rivalry.on || run.call || run.cash < stake + 800) return null;
    const open = run.shops.map((x, i) => i).filter(i => pv.shops[i].tag === 'needs' || pv.shops[i].tag === 'short')
      .filter(i => PT.sim.check(run, { type: 'duel', shop: i }).ok);
    const rank = i => (run.shops[i].owner === pv.rivalry.foe ? 0 : 1);
    const i = open.sort((a, b) => rank(a) - rank(b) || a - b)[0];
    if (i === undefined) return null;
    return NS.moveCard(run, 'duel', i, chip(t('move.challenge'), 'sun'), chip(M(stake), 'quiet'));
  }

  NS.rivalry = Object.freeze({ onShop, calledAt, fighting, underWay, calledOut, moves, challenge });
})(globalThis.PT || (globalThis.PT = {}));
