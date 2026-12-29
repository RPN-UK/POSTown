// The sales visit (GDD 6.9): how the owner is this week, the kinds of owner, and what they push back with once you have
// opened. d is percentage points on the chance of a yes. need: the answer only holds if you own a shop next door
// ('next') or have built that feature; otherwise it is worth `else`. cost names a price in PT.balance.
// rival: only where a rival has the till. kind: only that kind of owner. trade: only 'food' shops or the rest ('retail').
// Owner: engine builder.
(function (PT) {
  'use strict';
  const ask = (a, b, more) => Object.freeze({ a: Object.freeze(a), b: Object.freeze(b), ...more });
  const of = (kind, a, b) => ask(a, b, { kind });
  const food = (a, b) => ask(a, b, { trade: 'food' });
  const retail = (a, b) => ask(a, b, { trade: 'retail' });
  PT.sales = Object.freeze({
    // the list a week's mood is drawn from, so calm and friendly come up most; the last two need a rival's till
    MOOD_LIST: Object.freeze(['calm', 'calm', 'calm', 'chatty', 'chatty', 'busy', 'busy', 'sore', 'tied']),
    MOODS: Object.freeze({ calm: 0, chatty: 10, busy: -10, sore: 15, tied: -10 }),
    RIVAL_MOODS: Object.freeze(['sore', 'tied']),
    // owner kinds; a shop's kind never changes. The big account has none
    KINDS: Object.freeze(['easy', 'haggler', 'wary', 'hurry', 'neighbour']),
    ASKS: Object.freeze({
      switch: ask({ d: 20 }, { d: -10 }),
      fees: ask({ d: 20 }, { d: -15 }),
      net: ask({ d: 25, need: 'offline', else: -20 }, { d: 5 }),
      ref: ask({ d: 25, need: 'next', else: -20 }, { d: 0 }),
      staff: ask({ d: 20 }, { d: -10 }),
      partner: ask({ d: 15 }, { d: -20 }),
      froze: ask({ d: 25 }, { d: -15 }),
      reader: ask({ d: 20 }, { d: -15 }),
      rush: ask({ d: 15 }, { d: -10 }),
      promise: ask({ d: 20, cost: 'trial' }, { d: -5 }),
      contract: ask({ d: 25, cost: 'exitFee' }, { d: -5 }, { rival: true }),
      cheaper: ask({ d: 20 }, { d: -10 }, { rival: true }),
      receipts: ask({ d: 15 }, { d: -10 }),
      support: ask({ d: 20 }, { d: -15 }),
      split: food({ d: 20 }, { d: -10 }),
      tables: food({ d: 25, need: 'bookings', else: -15 }, { d: 5 }),
      menu: food({ d: 20 }, { d: -10 }),
      tips: food({ d: 15 }, { d: -15 }),
      queue: food({ d: 25, need: 'tap', else: -15 }, { d: 5 }),
      returns: retail({ d: 20 }, { d: -10 }),
      stocktake: retail({ d: 25, need: 'stock', else: -15 }, { d: 5 }),
      gifts: retail({ d: 15 }, { d: -10 }),
      labels: retail({ d: 20 }, { d: -15 }),
      season: retail({ d: 20 }, { d: -10 }),
      best: of('haggler', { d: 25 }, { d: -15 }),
      freebie: of('haggler', { d: 25, cost: 'freebie' }, { d: -10 }),
      cousin: of('haggler', { d: 20 }, { d: -20 }),
      years: of('wary', { d: 25 }, { d: -15 }),
      buttons: of('wary', { d: 20 }, { d: -10 }),
      hates: of('wary', { d: 20 }, { d: -20 }),
      seconds: of('hurry', { d: 25 }, { d: -20 }),
      send: of('hurry', { d: 20 }, { d: -10 }),
      meeting: of('hurry', { d: 20 }, { d: -15 }),
      local: of('neighbour', { d: 20 }, { d: -10 }),
      fete: of('neighbour', { d: 25, cost: 'freebie' }, { d: -5 }),
      likes: of('neighbour', { d: 25, need: 'next', else: -20 }, { d: 0 }),
    }),
  });
})(globalThis.PT || (globalThis.PT = {}));
