// PT.anim: turns the events of one action into a timeline: what changes when, what is drawn when, which beats
// fire (docs/ARCHITECTURE.md section 9). Pure data, no page and no canvas, so it is tested in Node.
// plan = {muts: [{at, ...}], fx: [{kind, t0, t1, ...}], beats: [{at, name, info}], resolve, tail} in milliseconds.
(function (PT) {
  'use strict';
  const LIMIT = 6000, BUBBLE_MS = 2500;
  const WON = ['legend', 'independent'];
  const rival = id => !!id && id !== 'none' && id !== 'you';
  const rowOf = i => i >> 2;

  function writer(before, after) {
    const plan = { muts: [], fx: [], beats: [] };
    const k = {
      plan, before, after,
      was: i => before.shops[i], now: i => after.shops[i],
      fx(kind, t0, t1, data) { plan.fx.push(Object.assign({ kind, t0, t1 }, data)); },
      mut(at, data) { plan.muts.push(Object.assign({ at }, data)); },
      set(at, shop, set) { plan.muts.push({ at, shop, set }); },
      beat(at, name, info) { plan.beats.push({ at, name, info: info || k.event }); },
      bubble(at, who, text, voice) { if (text) k.fx('bubble', at, at + BUBBLE_MS, { who, text, voice }); },
      says(at, r, line) {
        const lines = (after.rivals || {})[r] || (before.rivals || {})[r];
        if (lines) k.bubble(at, r, lines[line], 'rival');
      },
      team(at, who, line) {
        const t = (after.team || {})[who] || (before.team || {})[who];
        if (t) k.bubble(at, who, t[line], 'team');
      },
    };
    return k;
  }

  // what a shop looks like once it has changed hands, part way through a moment
  const taken = (a, owner) => ({ owner, hearts: a.hearts, gold: false, tag: null, short: null, shutter: 0, added: a.added,
    busy: a.busy });

  // Each returns [ready, next, gone]: when it can count as seen, when the next moment may start, when it has left.
  const ON = {
    signed(e, s, k) {
      const i = e.shop, a = k.now(i), quick = !e.word;
      const turn = s + (quick ? 150 : 1050), stamp = s + (quick ? 150 : 1200), coins = s + (quick ? 300 : 1300);
      const end = s + (quick ? 2600 : 3400);
      if (!quick) {
        k.beat(s, 'walk'); k.beat(s + 500, 'dots');
        k.fx('walk', s, s + 1350, { shop: i });
        k.fx('dots', s + 500, s + 950, { shop: i });
      }
      k.beat(turn, 'flip'); k.beat(stamp, 'stamp');
      k.fx('flip', turn - 150, turn + 350, { shop: i, turn, from: k.was(i).owner, to: 'you' });
      k.set(turn, i, taken(a, 'you'));
      if (rival(e.from)) {
        k.beat(stamp + 50, 'wonRival');
        k.fx('tear', turn - 100, turn + 650, { shop: i, owner: e.from });
        k.says(stamp + 50, e.from, 'youTake');
      }
      k.beat(coins, 'coins');
      k.fx('stamp', stamp, end, { shop: i });
      k.fx('coins', coins, coins + 1100, { shop: i, to: 'cash', n: 8 });
      k.fx('reward', stamp + 150, end, { shop: i, text: a.gain });
      k.fx('pop', turn + 100, turn + 600, { shop: i });
      k.fx('confetti', quick ? s + 700 : s + 1950, (quick ? s + 700 : s + 1950) + 1600, { shop: i, n: 44, seed: 4 + i });
      return quick ? [1300, 900, 2600] : [2600, 1900, 3400];
    },
    visit(e, s, k) {
      k.beat(s, 'walk');
      k.fx('walk', s, s + 1300, { shop: e.shop });
      return [600, 400, 1300];
    },
    refused(e, s, k) {
      const i = e.shop;
      k.beat(s, 'walk'); k.beat(s + 500, 'dots'); k.beat(s + 950, 'refuse');
      k.fx('walk', s, s + 1800, { shop: i, back: s + 1250 });
      k.fx('dots', s + 500, s + 950, { shop: i });
      k.fx('shutter', s + 950, s + 1250, { shop: i, from: k.was(i).shutter || 0, to: 1 });
      k.fx('cross', s + 950, s + 1800, { shop: i });
      k.set(s + 1250, i, { shutter: 1, tag: k.now(i).tag });
      return [1800, 1100, 1800];
    },
    hearts(e, s, k) {
      const i = e.shop, at = s + (e.by === 'look' ? 250 : e.by === 'omar' ? 600 : 100);
      if (e.by === 'look') {
        k.beat(s, 'look');
        k.fx('shield', at, at + 650, { shop: i });
      }
      if (e.by === 'omar') {
        k.beat(s, 'van');
        k.fx('van', s, s + 1100, { shop: i });
        k.team(s + 150, 'omar', 'fires');
      }
      if (e.by === 'mia') k.team(s, 'mia', 'fires');
      if (e.delta > 0) k.fx('pop', at, at + 500, { shop: i });
      else if (e.delta < 0) {
        k.fx('break', at, at + 800, { shop: i, slot: k.was(i).hearts - 1 });
        if (e.by === 'rival' || e.by === 'leaflet') k.fx('leaflet', s, at + 300, { shop: i });
      }
      k.mut(at, { shop: i, hearts: e.delta });
      return e.by === 'look' ? [900, 750, 900] : e.by === 'omar' ? [1100, 800, 1100] : [500, 150, 900];
    },
    addon(e, s, k) {
      const i = e.shop;
      k.beat(s, 'addon');
      k.fx('drop', s, s + 900, { shop: i, feature: e.feature });
      k.set(s + 700, i, { added: e.feature, tag: k.now(i).tag });
      k.fx('reward', s + 450, s + 2200, { shop: i, text: k.after.text.addon });
      return [900, 600, 2200];
    },
    matched(e, s, k) {
      const i = e.shop;
      k.beat(s, 'rip');
      k.fx('offer', s, s + 900, { shop: i, owner: e.r });
      k.fx('repOut', s + 350, s + 900, { shop: i, owner: e.r });
      k.mut(s, { rep: { drop: i } });
      k.set(s + 600, i, { tag: k.now(i).tag });
      if (((k.after.team || {}).dan || {}).on) k.team(s + 200, 'dan', 'fires');
      return [900, 600, 900];
    },
    pip(e, s, k) {
      k.beat(s, 'pip');
      k.set(s + 150, e.shop, { pips: e.n });
      k.fx('spark', s + 150, s + 800, { shop: e.shop, on: 'tag' });
      return [900, 600, 900];
    },
    bigWon(e, s, k) {
      const i = e.shop;
      k.beat(s, 'bigWon');
      k.fx('burst', s, s + 1500, { shop: i });
      k.fx('flip', s + 100, s + 600, { shop: i, turn: s + 250, from: k.was(i).owner, to: 'you' });
      k.set(s + 250, i, taken(k.now(i), 'you'));
      k.fx('confetti', s + 300, s + 1900, { shop: i, n: 60, seed: 9 });
      k.fx('stamp', s + 500, s + 2600, { shop: i });
      k.fx('reward', s + 650, s + 2600, { shop: i, text: k.now(i).gain });
      return [1500, 1100, 2600];
    },
    bigLost(e, s, k) {
      const i = e.shop;
      k.fx('wipe', s, s + 600, { shop: i, from: k.was(i).owner, to: e.by });
      k.set(s + 600, i, taken(k.now(i), e.by));
      return [700, 400, 700];
    },
    lost(e, s, k) {
      const i = e.shop, a = k.now(i);
      k.beat(s, 'lose');
      k.fx('wipe', s, s + 600, { shop: i, from: k.was(i).owner, to: e.to });
      k.fx('shake', s, s + 200, { shop: i });
      if (k.was(i).owner === 'you') k.fx('flagFall', s, s + 600, { shop: i });
      k.mut(s + 200, { rep: { drop: i } });
      k.set(s + 600, i, Object.assign(taken(a, e.to), { tag: a.tag, shutter: a.shutter }));
      k.says(s + 300, e.to, 'takes');
      return [900, 900, 900];
    },
    held(e, s, k) {
      const i = e.shop;
      k.beat(s, 'held');
      k.mut(s, { rep: { drop: i } });
      k.fx('bounce', s, s + 750, { shop: i, owner: e.from });
      k.fx('shield', s + 150, s + 900, { shop: i });
      k.set(s + 200, i, { tag: k.now(i).tag });
      k.says(s + 250, e.from, 'held');
      return [900, 700, 900];
    },
    rivalSigned(e, s, k) {
      const i = e.shop, a = k.now(i);
      k.beat(s, 'flip');
      k.fx('flip', s, s + 500, { shop: i, turn: s + 150, from: k.was(i).owner, to: e.by });
      k.set(s + 150, i, Object.assign(taken(a, e.by), { tag: a.tag, shutter: a.shutter }));
      return [700, 400, 700];
    },
    street(e, s, k) {
      const row = e.row;
      k.beat(s, 'street');
      k.mut(s, { street: row, holder: e.owner });
      if (e.owner === 'none') return [500, 300, 500];
      k.fx('bunting', s, s + 700, { row });
      for (let i = row * 4; i < row * 4 + 4; i++) k.set(s + 300, i, { gold: k.now(i).gold });
      k.fx('gold', s + 300, s + 750, { row });
      if (e.owner !== 'you') return [1000, 600, 1000];
      k.fx('reward', s + 200, s + 2200, { row, text: k.after.streets[row].gain });
      k.fx('confetti', s + 350, s + 1950, { row, n: 34, seed: 21 + row });
      return [1000, 600, 2200];
    },
    hired(e, s, k) {
      k.beat(s, 'hire');
      k.fx('walkOut', s, s + 1100, { who: e.who });
      k.mut(s + 300, { hq: { hired: k.after.hq.hired }, van: k.after.van });
      k.fx('spark', s + 300, s + 900, { on: 'hq' });
      k.team(s + 150, e.who, 'hired');
      return [1100, 700, 1100];
    },
    left(e, s, k) {
      k.fx('walkOut', s, s + 700, { who: e.who, leaving: true });
      k.mut(s + 200, { hq: { hired: k.after.hq.hired }, van: k.after.van });
      return [700, 300, 700];
    },
    buildStart(e, s, k) {
      k.beat(s, 'scaffold');
      k.mut(s, { hq: { building: true, label: k.after.hq.label } });
      k.fx('scaffold', s, s + 900, {});
      return [900, 500, 900];
    },
    launch(e, s, k) {
      k.beat(s, 'launch');
      k.mut(s, { hq: { building: false, label: k.after.hq.label } });
      k.fx('wave', s, s + 1200, {});
      // the ring leaves the HQ (bottom right), so nearer shops change first
      const hit = (e.up || []).map(i => [i, true]).concat((e.down || []).map(i => [i, false]));
      const far = i => Math.hypot((i % 4) - 2.7, rowOf(i) - 4);
      const most = Math.max(1, ...hit.map(h => far(h[0])));
      for (const [i, up] of hit.sort((a, b) => far(a[0]) - far(b[0]))) {
        const at = s + 150 + 850 * far(i) / most;
        k.beat(at, 'pulse', Object.assign({}, e, { shop: i }));
        k.fx('pulse', at, at + 350, { shop: i, up });
        if (up) k.fx('pop', at, at + 450, { shop: i });
        else k.fx('break', at, at + 700, { shop: i, slot: k.was(i).hearts - 1 });
        k.set(at, i, { hearts: k.now(i).hearts, added: k.now(i).added });
      }
      return [1500, 1200, 1500];
    },
    funded(e, s, k) {
      k.beat(s, 'notes');
      k.fx('notes', s, s + 1200, {});
      return [1100, 700, 1200];
    },
    cafe(e, s, k) {
      k.beat(s, 'cafe');
      k.fx('cafeLift', s, s + 700, {});
      k.mut(s, { cafe: { open: true, label: k.after.cafe.label } });
      k.fx('spark', s + 500, s + 1100, { on: 'cafe' });
      return [1100, 700, 1100];
    },
    money(e, s, k) {
      k.beat(s, 'coins');
      if (e.fees > 0) k.fx('coins', s, s + 1000, { to: 'cash', mine: true, n: 7 });
      if ((e.rent || 0) + (e.wages || 0) + (e.ads || 0) > 0) k.fx('coins', s + 200, s + 1200, { to: 'hq', fromCash: true, n: 3 });
      return [900, 600, 1200];
    },
    plan(e, s, k) {
      const i = e.shop;
      k.beat(s, 'arrive');
      k.fx('repIn', s, s + 800, { shop: i, owner: e.r });
      k.mut(s + 800, { rep: { add: { shop: i, r: e.r, cancelled: false } } });
      k.set(s + 800, i, { tag: k.now(i).tag });
      k.says(s + 300, e.r, 'send');
      return [900, 350, 900];
    },
    fedUp(e, s, k) {
      const i = e.shop;
      k.beat(s, 'fedUp');
      k.fx('cloud', s, s + 1100, { shop: i });
      k.bubble(s + 200, 'shop' + i, k.now(i).say || k.was(i).say, 'shop');
      return [1100, 800, 1100];
    },
    closed(e, s, k) {
      const i = e.shop;
      k.beat(s, 'closed');
      k.fx('shutter', s, s + 350, { shop: i, from: k.was(i).shutter || 0, to: 1 });
      k.set(s + 350, i, { shutter: 1, tag: k.now(i).tag });
      k.fx('reward', s + 250, s + 1800, { shop: i, text: k.after.text.noFee, quiet: true });
      return [900, 500, 1800];
    },
    knockout(e, s, k) {
      k.beat(s, 'knockout');
      k.fx('signFall', s, s + 1200, { owner: e.r });
      k.says(s + 200, e.r, 'out');
      return [1200, 900, 1200];
    },
    crown(e, s, k) {
      k.beat(s, 'crown');
      k.fx('crown', s, s + 900, {});
      return [800, 400, 900];
    },
    snub(e, s, k) {
      k.beat(s, 'flowers');
      k.fx('bouquet', s, s + 1600, {});
      k.says(s + 200, 'titan', 'flowers');
      return [1500, 1000, 1600];
    },
    ...PT.animTown,
    over(e, s, k) {
      const won = WON.includes(e.ending);
      k.beat(s, won ? 'win' : 'runLost');
      if (won) {
        k.mut(s, { scene: { winner: 'you' } });
        for (let row = 0; row < 4; row++) k.fx('bunting', s + row * 150, s + row * 150 + 700, { row });
        k.fx('party', s, s + 2400, {});
      } else {
        k.mut(s, { scene: { drain: k.after.drain } });
        k.fx('drain', s, s + 1800, {});
      }
      return [1800, 1800, won ? 2400 : 1800];
    },
  };

  // one bubble at a time: a later one waits a moment, then takes over
  function queueBubbles(fx) {
    const bubbles = fx.filter(f => f.kind === 'bubble').sort((a, b) => a.t0 - b.t0);
    for (let i = 1; i < bubbles.length; i++) {
      const prev = bubbles[i - 1], next = bubbles[i];
      if (next.t0 < prev.t0 + 1200) { next.t0 = prev.t0 + 1200; next.t1 = next.t0 + BUBBLE_MS; }
      prev.t1 = Math.min(prev.t1, next.t0);
    }
    return bubbles;
  }

  function squeeze(plan, k) {
    const at = v => Math.round(v * k);
    for (const m of plan.muts) m.at = at(m.at);
    for (const b of plan.beats) b.at = at(b.at);
    for (const f of plan.fx) {
      f.t0 = at(f.t0);
      f.t1 = f.kind === 'bubble' ? f.t1 : at(f.t1);
      if (f.turn !== undefined) f.turn = at(f.turn);
      if (typeof f.back === 'number') f.back = at(f.back);
    }
    plan.resolve = at(plan.resolve);
    plan.tail = at(plan.tail);
  }

  function build(events, before, after) {
    const k = writer(before, after), plan = k.plan;
    let cursor = 0, resolve = 0, tail = 0, settle = 0;
    for (const e of events || []) {
      if (!ON[e.type]) continue;
      k.event = e;
      const [ready, next, gone] = ON[e.type](e, cursor, k);
      resolve = Math.max(resolve, cursor + ready);
      tail = Math.max(tail, cursor + gone);
      settle = Math.max(settle, cursor + next);
      cursor += next;
    }
    // a rep that walks in during this play is not there at the start
    for (const e of events || []) if (e.type === 'plan') plan.muts.push({ at: 0, rep: { drop: e.shop }, first: true });
    for (const b of queueBubbles(plan.fx)) tail = Math.max(tail, Math.min(b.t1, LIMIT + 1500));
    for (const m of plan.muts) settle = Math.max(settle, m.at);
    plan.muts.push({ at: settle, settle: true });
    plan.muts.sort((a, b) => (b.first ? 1 : 0) - (a.first ? 1 : 0) || a.at - b.at);
    plan.beats.sort((a, b) => a.at - b.at);
    plan.resolve = Math.max(resolve, settle);
    plan.tail = Math.max(tail, plan.resolve);
    if (plan.resolve > LIMIT) squeeze(plan, LIMIT / plan.resolve);
    return plan;
  }

  PT.anim = Object.freeze({ build, limit: LIMIT, types: Object.freeze(Object.keys(ON)) });
})(globalThis.PT || (globalThis.PT = {}));
