// The seven rivals (GDD 11.5). Owner: engine builder. Words are in data/text/people.js, colours in world/palette.js.
// habit picks the score used to choose a target (GDD 11.5). move is what only that rival does (js/sim/moves.js).
(function (PT) {
  'use strict';
  PT.rivals = Object.freeze({
    ORDER: Object.freeze(['titan', 'nimbus', 'flux', 'brightline', 'stackr', 'pockettill', 'orbit']),
    INFO: Object.freeze({
      titan: Object.freeze({ habit: 'weakest', move: 'cut' }),
      nimbus: Object.freeze({ habit: 'richest', move: 'lock' }),
      flux: Object.freeze({ habit: 'newest', move: 'kit' }),
      brightline: Object.freeze({ habit: 'food', move: 'poach' }),
      stackr: Object.freeze({ habit: 'unbuilt', move: 'copy' }),
      pockettill: Object.freeze({ habit: 'nextDoor', move: 'mouth' }),
      orbit: Object.freeze({ habit: 'streets', move: 'deal' }),
    }),
  });
})(globalThis.PT || (globalThis.PT = {}));
