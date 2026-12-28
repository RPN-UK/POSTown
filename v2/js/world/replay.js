// PT.replay: walks a timeline (anim.js) and keeps the town on show: what has changed by now and which beats are due.
(function (PT) {
  'use strict';
  const clone = v => JSON.parse(JSON.stringify(v));

  // one change to the town on show; returns the scene to show (a new one when it settles)
  function apply(scene, m, after) {
    if (m.settle) return clone(after);
    if (m.set) Object.assign(scene.shops[m.shop], m.set);
    else if (m.hearts !== undefined) {
      const shop = scene.shops[m.shop];
      shop.hearts = Math.max(1, Math.min(3, shop.hearts + m.hearts));
    }
    if (m.street !== undefined) scene.streets[m.street].holder = m.holder;
    if (m.hq) Object.assign(scene.hq, m.hq);
    if (m.van !== undefined) scene.van = m.van;
    if (m.cafe) Object.assign(scene.cafe, m.cafe);
    if (m.scene) Object.assign(scene, m.scene);
    if (m.rep) {
      const shop = m.rep.add ? m.rep.add.shop : m.rep.drop;
      scene.reps = (scene.reps || []).filter(r => r.shop !== shop);
      if (m.rep.add) scene.reps.push(Object.assign({}, m.rep.add));
    }
    return scene;
  }

  // The town on show at a moment. Call with rising ms.
  function player(plan, before, after) {
    let scene = clone(before), next = 0, beat = 0;
    return {
      scene(ms) {
        while (next < plan.muts.length && plan.muts[next].at <= ms) scene = apply(scene, plan.muts[next++], after);
        return scene;
      },
      beats(ms) {
        const from = beat;
        while (beat < plan.beats.length && plan.beats[beat].at <= ms) beat++;
        return plan.beats.slice(from, beat);
      },
    };
  }

  PT.replay = Object.freeze({ clone, apply, player });
})(globalThis.PT || (globalThis.PT = {}));
