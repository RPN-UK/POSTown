// The sales visit (GDD 6.9): how the owner is this week, and what they push back with once you have opened.
// d is percentage points on the chance of a yes. need: the answer only holds if you own a shop next door ('next') or
// have built that feature; otherwise it is worth `else`. cost names a price in PT.balance. Owner: engine builder.
(function (PT) {
  'use strict';
  const ask = (a, b, rival) => Object.freeze({ a: Object.freeze(a), b: Object.freeze(b), rival: !!rival });
  PT.sales = Object.freeze({
    // the list a week's mood is drawn from, so calm and friendly come up most; the last two need a rival's till
    MOOD_LIST: Object.freeze(['calm', 'calm', 'calm', 'chatty', 'chatty', 'busy', 'busy', 'sore', 'tied']),
    MOODS: Object.freeze({ calm: 0, chatty: 10, busy: -10, sore: 15, tied: -10 }),
    RIVAL_MOODS: Object.freeze(['sore', 'tied']),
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
      contract: ask({ d: 25, cost: 'exitFee' }, { d: -5 }, true),
      cheaper: ask({ d: 20 }, { d: -10 }, true),
    }),
  });
})(globalThis.PT || (globalThis.PT = {}));
