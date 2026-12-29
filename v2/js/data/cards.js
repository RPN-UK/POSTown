// Cards (GDD 13): decks in run 1 order and how each card looks. Effects are rules and live in js/sim/cards.js.
// Owner: engine builder. art = card picture, prop = what the named shop carries that week, townWide = banner over the roads.
(function (PT) {
  'use strict';
  const card = (art, prop, townWide) => Object.freeze({ art, prop: prop || null, townWide: !!townWide });
  PT.cards = Object.freeze({
    DECK: Object.freeze({
      payment: Object.freeze(['outage', 'sameday', 'rates', 'fraud', 'weekend', 'reader', 'audit', 'advance']),
      town: Object.freeze(['cafe', 'baker', 'review', 'tribune', 'ships', 'suit', 'market']),
    }),
    // the late town projects, in the order they are first offered; they are not part of the event decks
    PROJECTS: Object.freeze(['refit', 'buyout', 'festival', 'expo']),
    INFO: Object.freeze({
      refit: card('shop', null, true),
      buyout: card('suit', 'balloons'),
      festival: card('cafe', null, true),
      expo: card('newspaper', null, true),
      outage: card('cloud', null, true),
      sameday: card('coin', 'envelope'),
      rates: card('card', null, true),
      fraud: card('card', 'sparks'),
      weekend: card('shop', null, true),
      reader: card('card', 'dark'),
      audit: card('card', null, true),
      advance: card('coin', null, true),
      cafe: card('cafe'),
      baker: card('shop', 'envelope'),
      review: card('newspaper', 'onestar'),
      tribune: card('newspaper', null, true),
      ships: card('van', null, true),
      suit: card('suit'),
      market: card('shop', 'balloons'),
      firsthire: card('shop'),
      seed: card('coin'),
      seriesA: card('coin'),
      envelope: card('envelope'),
      // Brightline's move (docs/design/variety.md): not in a deck, dealt on its own weeks
      poach: card('suit'),
    }),
  });
})(globalThis.PT || (globalThis.PT = {}));
