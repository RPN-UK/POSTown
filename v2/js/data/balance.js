// Every balance number (GDD 19.1). Names and values as tools/model/core.js. Owner: engine builder.
// Change a value only with a fresh bot report.
(function (PT) {
  'use strict';
  PT.balance = Object.freeze({
    crownShops: { easy: 9, normal: 10, hard: 10 }, crownWeeks: 4, rivalCrownShops: 9, lastWeek: 30,
    // the first game's finish (GDD 29): on the High Street the shops must also earn this much a week after rent, and a
    // town with no company behind it is run to week `lastWeek` (`lastWeek` above is the reference model's)
    // `towns`: with shops now locked in, two towns ask for longer when no company is behind you
    win: {
      takings: { easy: 3000, normal: 4000, hard: 4500 }, lastWeek: 26,
      towns: { market: { weeks: 6 }, student: { weeks: 6, happy: { easy: 8, normal: 12, hard: 12 } } },
    },
    startCash: { easy: 3500, normal: 3000, hard: 3000 }, limit: -2000,
    // [from this many shops of yours, this many attacks a week]
    attacks: { easy: [[1, 1], [5, 2], [9, 3]], normal: [[1, 1], [4, 2], [7, 3]], hard: [[1, 2], [4, 3]] },
    bigFrom: { easy: 11, normal: 9, hard: 9 }, hardSell: { easy: 0, normal: 0, hard: 1 },
    missShut: { easy: 0, normal: 3, hard: 4 }, lostShut: { easy: 1, normal: 3, hard: 3 },
    winHearts: { easy: 2, normal: 1, hard: 1 }, dugInHearts: 2, digInWeeks: 3, leaderFrom: 6,
    gateLoyalty: 3, capNoFeature: 2,
    rentBase: 200, rentPer: 100, rentPerBig: 150, rentBigFrom: 5,
    fee: 200, busyFee: 300, heroFee: 900, addonFee: 150, streetFee: 200, cafeFee: 200, advanceFee: 300, ratesFee: 50,
    matchCost: 500, matchCostDan: 250,
    // each match bought in a run makes the next one dearer by this much (half of it with Dan)
    matchStep: 250,
    // from this week: owners waver (that many hearts fewer, that week only) until this many shops can be won, and
    // a shop one heart short can be won at half price for as long as you hold it
    offerFrom: 4, openings: 3, waverBy: 2, cutRate: 0.5,
    // from this week what you say to win a shop is a promise (GDD 6.8): weeks to keep it, and the free weeks of Fair price
    vowFrom: 4, vowWeeks: 4, freeWeeks: 1,
    // the sales visit (GDD 6.9), in points on the chance of a yes: the base, each heart to spare, the right and the wrong
    // opening, each earlier call, and the difficulty
    sale: Object.freeze({ base: 54, heart: 10, right: 42, wrong: -39, warm: 10, easy: 10, normal: 0, hard: -5, least: 5, most: 97 }),
    // weeks shut after a no to the right opening, how many calls can warm an owner up, and what two answers cost
    sayNo: { easy: 0, normal: 1, hard: 1 }, warmMost: 2, exitFee: 300, trial: 200, freebie: 150,
    // owner kinds (docs/design/variety.md), in points on the chance of a yes; sure: hearts to spare that make a yes sure
    kind: Object.freeze({
      haggler: Object.freeze({ full: -15, half: 10 }), wary: Object.freeze({ first: -20, later: 10 }), hurry: 10,
      neighbour: Object.freeze({ near: 15, far: -10 }),
    }),
    sure: Object.freeze({ easy: 1, other: 2 }),
    // rival moves (docs/design/variety.md): from the week they start, how long and how often. dealFrom: shops on a street
    moveFrom: 6, lockWeeks: 5, lockFee: 300, kitEvery: 3, poachEvery: 5, poachPay: 600, dealFrom: 2,
    // the towns (docs/design/variety.md): weeks to hold each town's goal, and its own rule. high uses the crown above
    towns: Object.freeze({
      seaside: Object.freeze({
        weeks: 3, takings: { easy: 3800, normal: 5000, hard: 5500 },
        summer: [[6, 10], [16, 20], [26, 30]], winter: [[11, 15], [21, 25]], up: 1.5, down: 0.75,
      }),
      market: Object.freeze({ weeks: 4, streets: 3, every: 6 }),
      student: Object.freeze({ weeks: 3, happy: { easy: 8, normal: 10, hard: 10 }, from: 6, every: 3 }),
      retail: Object.freeze({ weeks: 3, shops: { easy: 8, normal: 9, hard: 9 }, gate: 2 }),
    }),
    buildCost: [2000, 3000, 4000, 5000], buildWeeks: 2, miaOff: 500,
    wage: { jack: 400, omar: 500, mia: 300, dan: 300 }, hireFrom: { jack: 4, omar: 4, mia: 5, dan: 6 }, rehireWeeks: 4,
    seedPerShop: 500, seriesPerShop: 1000, seedShare: 80, seriesShare: 65,
    // funding (GDD 7): the seed round needs seedShops, or seedLateShops once seedLateWeeks have passed
    seedShops: 5, seedLateShops: 3, seedLateWeeks: 4, seriesShops: 8,
    // rival moves (GDD 8.10): moves in week 1, 2 and from 3 on; no attack in the first quietWeeks; Titan's price cut
    moves: [1, 2, 3], quietWeeks: 2, grudgeFrom: 4, priceCutEvery: 3,
    // your visits a week, and the hearts the big account joins you with (GDD 8.1, 8.15)
    visits: 2, courtHearts: { easy: 2, normal: 2, hard: 1 },
    cafeCost: 2500, cafeFrom: 7, buildFrom: 4, heroFrom: 5, seedFrom: 7, seriesFrom: 9,
    // shops on one street that hold it; visits that win the big account; failed reviews in a row that end the run
    streetSize: 3, courtVisits: 3, strikes: 2,
    // Jack's extra visit comes every jackEvery weeks; matches a week, and with Dan
    jackEvery: 2, matchMax: 1, matchMaxDan: 2,
    // late on: from this week a town project is offered on a free odd week, once you hold this many shops and can
    // pay in full; and while you hold the winning count this many more rival moves a week come with a hard sell
    projectFrom: 11, projectShops: 6, finaleSells: 1,
    reviewPass: 60, bonusA: 1500, bonusB: 750,
    // board score (GDD 8.17): points for shops, takings and happy shops; the letters. A and B also pay a bonus.
    reviewWeights: [50, 30, 20], reviewLetters: { A: 90, B: 75, C: 60, D: 40 },
    // run grade (GDD 8.19): winning, up to speed points (none from speedFrom, all speedWeeks sooner), shops kept
    grade: { won: 60, speed: 25, speedFrom: 25, speedWeeks: 12, kept: 15, A: 90, B: 76 },
    // cards (GDD 13): the first event week, what each button costs or pays, and the weeks shops pay the rates
    card: {
      eventFrom: 6, vendors: 600, sameday: 500, ratesEach: 50, ratesWeeks: 4, fraud: 900, courier: 700, assessors: 900,
      advance: 700, baker: 200, bakerBusy: 300, tribune: 900, market: 900, marketHearts: 1,
      // the town projects (the late card)
      refit: 4000, buyout: 3500, festival: 4000, expo: 3000, projectVisits: 1,
    },
    // brand (GDD 24): from week `from` you set a weekly budget. spend: amount to [points a week, most stars it can reach];
    // `per` points make a star. Each star adds `odds` points to a visit, `worth` to the company and `raise` per cent to
    // funding; from `guard` stars your shops are a heart harder to take. A new shop joins you at `join` stars, opens to
    // anyone at `open`, and below that signs with the leading rival
    brand: {
      from: 5, most: 5, per: 3, odds: 3, worth: 2000, raise: 10, guard: 3, join: 4, open: 2,
      spend: { 0: [-1, 0], 200: [1, 2], 500: [2, 4], 1000: [4, 5] },
    },
    // keeping shops (GDD 29): from week `from` a contract locks one in for `weeks`; one kept `after` weeks pays `fee` more
    contract: { from: 4, cost: 300, weeks: 4 },
    loyal: { after: 4, fee: 50 },
    // shops that ask to join, as the % chance each week: brought by a loyal neighbour, or drawn by your stars (0 to 5);
    // only one held by nobody, or loosely (`hearts` or fewer), and never two inside `gap` weeks
    asks: { loyal: 35, brand: [0, 0, 10, 20, 30, 40], gap: 2, hearts: 2 },
    // shops that struggle: one every `every` weeks from `from` to `last`; the plot stands empty for `empty` week
    churn: { from: 7, every: 4, last: 26, empty: 1 },
    // growing what each customer pays (GDD 25): three money tools in order, a price plan, and buying a rival out
    grow: {
      list: ['pay', 'account', 'lend'], from: { pay: 4, account: 8, lend: 12 }, cost: { pay: 600, account: 1200, lend: 2000 },
      fee: { pay: 40, account: 60, lend: 100 }, hooked: 2, bad: 300, badEvery: 5,
      plan: { value: { fee: -30, odds: 8 }, standard: { fee: 0, odds: 0 }, premium: { fee: 50, odds: -8, stars: 3 } },
    },
    buyout: { from: 14, most: 3, perShop: 2500 },
    // upgrades (GDD 27): paid once, in force at once. from: the business tracks open; top: level 3 of anything opens;
    // worth: what each one adds to the company's value
    up: {
      from: 5, top: 10, worth: 1500,
      feature: { cost: [1200, 2200], pay: 100 },
      tool: { cost: { pay: 900, account: 1500, lend: 2400 }, fee: { pay: 30, account: 40, lend: 60 } },
      sales: { cost: [800, 3000, 2000], odds: 8, visits: 1, hearts: 1 },
      service: { cost: [700, 1500, 2800], weeks: 2, happy: 40, hold: 1 },
      ops: { cost: [900, 1400, 2200], rent: 0.8, price: 0.75, wage: 100 },
    },
    // expanding (GDD 28): a town you have won pays perShop a week for each shop you left there, up to most. Your money
    // stays in that business: you arrive with start. A town further on asks more: shops with gate hearts want your
    // newer version (up to newest), the goal is held a week longer for each town behind you (up to hold), and it must
    // be won by week by[towns behind you]
    expand: { perShop: 25, most: 300, start: 1000, gate: 2, newest: 3, hold: 2, by: [30, 20, 17, 14, 14] },
    // showdowns (GDD 26): from `from` a boss calls you out every `every` weeks; calling one out costs `stake`.
    // Each throw: `tell` % their favourite, `read` % the answer to your last one, else anything.
    duel: {
      from: 6, every: 4, last: 26, stake: 400, bounty: 250, grudge: 2, prize: 1000, wins: 2, draws: 4, tell: 45, read: 35,
      beats: { deal: 'demo', demo: 'charm', charm: 'deal' },
      favourite: {
        titan: 'deal', nimbus: 'demo', flux: 'demo', brightline: 'charm', stackr: 'demo', pockettill: 'charm', orbit: 'deal',
      },
    },
    // value per shop (GDD 7), the Swift star and grade D (GDD 8.19), weeks without Look after (GDD 8.7)
    valuePerShop: 5000, swiftWeek: 16, gradeDShops: 7, neglectWeeks: 3,
    // week: [shops, takings (income less rent), happy shops]
    review: { 5: [5, 300, 3], 10: [7, 500, 4], 15: [8, 600, 4], 20: [8, 700, 5], 25: [9, 800, 5] },
  });
})(globalThis.PT || (globalThis.PT = {}));
