// The town (GDD 9). Owner: engine builder. Names and words are in data/text/people.js, keyed by these ids.
(function (PT) {
  'use strict';
  // id: [trade, wall colour 0-3, roof, roof colour 0-2]
  const LOOKS = {
    pantry: ['deli', 3, 'mansard', 1], crumb: ['bakery', 0, 'gable', 1], bells: ['chemist', 2, 'flat', 1],
    books: ['books', 3, 'hip', 2], kettle: ['tearoom', 0, 'gable', 2], hotel: ['hotel', 0, 'flat', 1],
    scoop: ['icecream', 2, 'flat', 0], spoke: ['bikes', 3, 'saw', 1], greenleaf: ['grocer', 0, 'flat', 2],
    juno: ['records', 3, 'hip', 2], paws: ['pet', 2, 'gable', 0], fryday: ['chippy', 0, 'flat', 1],
    rosa: ['cafe', 1, 'gable', 2], tony: ['barber', 3, 'mansard', 1], patel: ['corner', 0, 'gable', 0],
    bloom: ['florist', 2, 'flat', 2], goldencrust: ['bakery', 1, 'hip', 0], marigolds: ['florist', 3, 'gable', 1],
    fixit: ['hardware', 1, 'saw', 2], wonders: ['toys', 2, 'mansard', 0], dailygrind: ['cafe', 0, 'flat', 0],
    snipsnip: ['barber', 2, 'hip', 1], corked: ['wine', 1, 'gable', 1], harbour: ['chippy', 3, 'flat', 2],
    // the shops only one town has (js/data/towns.js)
    shellshack: ['toys', 1, 'gable', 1], bigwhip: ['icecream', 0, 'hip', 2], barrow: ['grocer', 1, 'mansard', 0],
    loaf: ['bakery', 3, 'flat', 1], inkwell: ['books', 1, 'saw', 0], chai: ['cafe', 2, 'hip', 2],
    megapet: ['pet', 0, 'saw', 1], toolbarn: ['hardware', 3, 'gable', 0],
  };
  const ART = {};
  for (const [id, [trade, wall, roof, roofC]] of Object.entries(LOOKS)) ART[id] = Object.freeze({ trade, wall, roof, roofC });

  // Run 1, by shop index (row * 4 + column; row 0 is Station Road): [id, owner, hearts, busy, need, worry]
  const RUN1 = [
    ['pantry', 'titan', 3, false, 'tap', 'people', 'haggler'], ['crumb', 'titan', 3, true, 'offline', 'price', 'wary'],
    ['bells', 'titan', 3, false, 'bookings', 'drops', 'hurry'], ['books', 'none', 1, false, 'tap', 'price', 'easy'],
    ['kettle', 'nimbus', 3, false, 'offline', 'drops', 'neighbour'], ['hotel', 'titan', 3, false, 'bookings', null],
    ['scoop', 'nimbus', 2, true, 'tap', 'people', 'haggler'], ['spoke', 'none', 1, false, 'stock', 'people', 'wary'],
    ['greenleaf', 'none', 1, false, 'stock', 'price', 'hurry'], ['juno', 'none', 1, false, 'stock', 'people', 'easy'],
    ['paws', 'flux', 2, false, 'bookings', 'price', 'neighbour'], ['fryday', 'flux', 3, true, 'offline', 'drops', 'haggler'],
    ['rosa', 'titan', 1, false, 'offline', 'drops', 'easy'], ['tony', 'none', 1, false, 'bookings', 'price', 'easy'],
    ['patel', 'flux', 2, false, 'stock', 'people', 'neighbour'], ['bloom', 'nimbus', 3, true, 'tap', 'drops', 'wary'],
  ].map(([id, owner, hearts, busy, need, worry, kind]) => Object.freeze({ id, owner, hearts, busy, need, worry, kind }));

  PT.shops = Object.freeze({
    FEATURES: Object.freeze(['offline', 'stock', 'bookings', 'tap']),
    WORDS: Object.freeze(['drops', 'price', 'people']),
    STREETS: Object.freeze(['station', 'high', 'market', 'mill']),
    FOOD: Object.freeze(['cafe', 'tearoom', 'chippy', 'deli', 'bakery', 'icecream', 'wine']),
    TEAM: Object.freeze(['jack', 'omar', 'mia', 'dan']),
    ART: Object.freeze(ART),
    RUN1: Object.freeze(RUN1),
    EXTRA: Object.freeze(['goldencrust', 'marigolds', 'fixit', 'wonders', 'dailygrind', 'snipsnip', 'corked', 'harbour']),
    // run 1 scripted plans (GDD 9.1): week -> [[rival, shop index]]. Week 3's leaflet is a rule, not a row here.
    SCRIPT: Object.freeze({ 1: [['titan', 3]], 2: [['nimbus', 7], ['flux', 9]] }),
    HERO: 'hotel', HERO_INDEX: 5, ROSA: 12, TONY: 13, CLUES_PER_WORRY: 12, REPLIES_PER_WORRY: 8,
  });
})(globalThis.PT || (globalThis.PT = {}));
