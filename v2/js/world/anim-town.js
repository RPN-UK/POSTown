// PT.animTown: how the changing town is shown: your name, a contract, a shop struggling, shutting or opening (GDD 24).
// Same shape as the handlers in anim.js, which takes these in. Pure data.
(function (PT) {
  'use strict';

  PT.animTown = Object.freeze({
    product(e, s, k) {
      k.beat(s, 'cafe');
      k.fx('spark', s + 100, s + 800, { on: 'hq' });
      return [700, 450, 700];
    },
    adopt(e, s, k) {
      const i = e.shop;
      k.set(s + 100, i, { uses: e.n });
      k.fx('pop', s + 100, s + 600, { shop: i });
      return [600, 250, 600];
    },
    buyout(e, s, k) {
      k.beat(s, 'arrive');
      e.shops.forEach((i, n) => {
        k.set(s + 200 + n * 250, i, k.now(i));
        k.fx('pop', s + 200 + n * 250, s + 700 + n * 250, { shop: i });
      });
      k.fx('confetti', s + 300, s + 1900, { shop: e.shops[0], n: 40, seed: 5 });
      return [1100, 900, 1900];
    },
    budget(e, s, k) {
      k.beat(s, 'cafe');
      k.mut(s + 150, { scene: { brand: k.after.brand } });
      k.fx('spark', s + 150, s + 900, { on: 'brand' });
      return [900, 600, 900];
    },
    brandUp(e, s, k) {
      k.mut(s + 150, { scene: { brand: k.after.brand } });
      k.fx('spark', s + 150, s + 900, { on: 'brand' });
      return [700, 500, 700];
    },
    contract(e, s, k) {
      k.set(s + 100, e.shop, k.now(e.shop));
      k.fx('pop', s + 100, s + 600, { shop: e.shop });
      return [600, 250, 600];
    },
    knock(e, s, k) {
      k.set(s + 150, e.shop, k.now(e.shop));
      k.fx('pop', s + 150, s + 700, { shop: e.shop });
      return [600, 300, 600];
    },
    struggle(e, s, k) {
      const i = e.shop;
      k.beat(s, 'fedUp');
      k.set(s + 200, i, { struggle: true });
      return [900, 700, 900];
    },
    shutDown(e, s, k) {
      const i = e.shop;
      k.beat(s, 'closed');
      k.fx('shutter', s, s + 350, { shop: i, from: k.was(i).shutter || 0, to: 1 });
      k.set(s + 700, i, k.now(i));
      return [1000, 700, 1000];
    },
    // a boss arrives, and later one of you goes home happy
    showdown(e, s, k) {
      k.beat(s, 'arrive');
      k.fx('pop', s + 100, s + 700, { shop: e.shop });
      return [600, 300, 700];
    },
    duelOver(e, s, k) {
      k.set(s + 200, e.shop, k.now(e.shop));
      if (e.hit !== null) k.set(s + 500, e.hit, k.now(e.hit));
      if (e.won) k.fx('confetti', s + 200, s + 1600, { shop: e.shop, n: 30, seed: 3 + e.shop });
      else k.fx('pop', s + 200, s + 800, { shop: e.shop });
      return [900, 700, 1600];
    },
    opened(e, s, k) {
      const i = e.shop;
      k.beat(s, 'arrive');
      k.set(s + 250, i, k.now(i));
      k.fx('pop', s + 300, s + 800, { shop: i });
      k.fx('confetti', s + 300, s + 1700, { shop: i, n: 30, seed: 7 + i });
      return [900, 700, 1700];
    },
    rescued(e, s, k) {
      const i = e.shop;
      k.set(s + 100, i, { struggle: false });
      k.fx('pop', s + 100, s + 600, { shop: i });
      return [600, 300, 600];
    },
  });
})(globalThis.PT || (globalThis.PT = {}));
