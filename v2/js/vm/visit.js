// PT.vm.sales: the call itself (GDD 6.9): the three openings, what their owner is like, and the visit that is open. Pure.
(function (PT) {
  'use strict';
  const NS = PT.vm || (PT.vm = {});
  const B = PT.balance;
  const { t, D, chip, why, doBtn } = NS.kit;

  // the three ways to open. half: the shop is one heart short, so each goes with the half price offer
  function pitches(run, i, half) {
    const x = run.shops[i];
    return PT.shops.WORDS.map(word => {
      const action = Object.assign({ type: 'pitch', shop: i, word }, half ? { cut: true } : null);
      return {
        word, label: t('pitch.' + word), sub: !half && x.kind === 'haggler' && word === 'price' ? t('btn.halfWord') : null,
        why: x.greyed.includes(word) ? t('reason.greyed') : why(run, action),
        intent: { type: 'do', action },
      };
    });
  }

  // what a yes would oblige you to do (GDD 6.8); Never drops asks for nothing once Offline is on its way
  function owes(run, word) {
    if (run.week < B.vowFrom) return null;
    if (word === 'drops' && (run.built.offline || (run.building && run.building.feature === 'offline'))) return null;
    return t('sale.owe.' + word, { n: word === 'price' ? B.freeWeeks : run.week + B.vowWeeks });
  }

  // what their kind is worth today, in the words of its chip
  function kindChip(run, x, view) {
    const K = B.kind, kind = view.kind;
    if (kind === 'easy') return chip(t('kind.easy'), 'quiet');
    const n = kind === 'haggler' ? (view.reach ? K.haggler.half : K.haggler.full) : PT.rules.kindPoints(run, x, false);
    const name = kind === 'wary' || kind === 'neighbour' ? kind + (n > 0 ? '.up' : '.down') : kind;
    const text = kind === 'haggler' && n > 0 ? null : t('kind.' + name, { n: Math.abs(n) });
    return text ? chip(text, n > 0 ? 'you' : 'bad') : null;
  }

  // how the owner is this week, and whether an earlier call warmed them to you
  function moodChips(run, x, view) {
    // well ahead, nothing else changes the answer
    if (view.sure) return [chip(t('chip.sure'), 'sun')];
    const out = [kindChip(run, x, view)].filter(Boolean), points = PT.sales.MOODS[view.mood];
    if (points) {
      out.push(chip(t('mood.' + view.mood, { n: Math.abs(points), rival: NS.kit.holder(x.owner) }), points > 0 ? 'you' : 'bad'));
    }
    if (view.warm) out.push(chip(t('mood.warm', { n: B.sale.warm * view.warm }), 'you'));
    return out;
  }

  // ---------- the visit that is open (GDD 6.9): the pushback, then the ask ----------
  // base: the head every shop panel starts with (js/vm/shop.js)
  function visit(ctx, i, base) {
    const { run, pv } = ctx, x = run.shops[i], v = pv.sale;
    const out = base(ctx, i, v.answer ? 'close' : 'ask');
    Object.assign(out, { sub: t('sale.opened', { pitch: t('pitch.' + v.word) }), subTone: 'muted' });
    if (!v.answer) {
      out.say = t('ask.' + v.ask, { rival: NS.kit.holder(x.owner) });
      out.buttons = v.choices.map(c => doBtn(run, { type: 'answer', choice: c.choice }, t('ans.' + v.ask + '.' + c.choice),
        c.cost ? { sub: D(-c.cost) } : null));
      return out;
    }
    out.say = t('sale.' + (v.good ? 'good' : 'bad') + '.' + (i % 2));
    const owed = owes(run, v.word), seen = ctx.save && ctx.save.meta.seen;
    out.chance = { n: v.odds, label: t('sale.chance'), tone: v.odds >= 60 ? 'you' : v.odds >= 35 ? 'warn' : 'bad', owe: owed };
    // the first time a yes carries a promise, say that it is one to keep
    if (owed && seen && !seen['coach.vow'] && !ctx.ui.hint) {
      Object.assign(out, { coach: 'coach.vow', sub: t('coach.vow'), subTone: 'you' });
    }
    const later = x.kind === 'hurry' ? t('btn.laterHurry')
      : (x.warm || 0) < B.warmMost ? t('btn.laterSub', { n: B.sale.warm }) : t('btn.laterSame');
    out.buttons = [
      doBtn(run, { type: 'close', how: 'ask' }, t('btn.ask'), { primary: true }),
      doBtn(run, { type: 'close', how: 'later' }, t('btn.later'), { sub: later }),
    ];
    return out;
  }

  NS.sales = Object.freeze({ pitches, moodChips, visit });
})(globalThis.PT || (globalThis.PT = {}));
