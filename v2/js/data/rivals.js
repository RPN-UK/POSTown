// The seven rivals (GDD 11.5). Owner: engine builder. Words are in data/text/people.js, colours in world/palette.js.
// habit picks the score used to choose a target (GDD 11.5).
(function (PT) {
  'use strict';
  PT.rivals = Object.freeze({
    ORDER: Object.freeze(['titan', 'nimbus', 'flux', 'brightline', 'stackr', 'pockettill', 'orbit']),
    INFO: Object.freeze({
      titan: Object.freeze({ habit: 'weakest' }),
      nimbus: Object.freeze({ habit: 'richest' }),
      flux: Object.freeze({ habit: 'newest' }),
      brightline: Object.freeze({ habit: 'food' }),
      stackr: Object.freeze({ habit: 'unbuilt' }),
      pockettill: Object.freeze({ habit: 'nextDoor' }),
      orbit: Object.freeze({ habit: 'streets' }),
    }),
  });
})(globalThis.PT || (globalThis.PT = {}));
