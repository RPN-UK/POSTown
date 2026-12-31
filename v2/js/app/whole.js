// PT.whole(run): is this saved run one the game can show and play (GDD 18.2)? A damaged save that passed only a shape
// check could blank the screen on every reload, so each value is checked against the data tables. Pure.
(function (PT) {
  'use strict';
  const sort = v => (Array.isArray(v) ? 'array' : v === null ? 'null' : typeof v);
  const int = (v, lo = 0, hi = 1e9) => Number.isInteger(v) && v >= lo && v <= hi;
  const num = v => Number.isFinite(v);
  const bool = v => typeof v === 'boolean';
  const str = v => typeof v === 'string';
  const obj = v => sort(v) === 'object';
  const one = (...list) => v => list.includes(v);
  const list = test => v => Array.isArray(v) && v.every(test);
  const maybe = test => v => v === null || test(v);
  const optional = test => v => v === undefined || test(v);
  // an object whose named fields all pass; fields it does not name are left alone
  const shape = rules => v => obj(v) && Object.keys(rules).every(k => rules[k](v[k]));
  const map = (key, value) => v => obj(v) && Object.keys(v).every(k => key(k) && value(v[k]));

  const shopAt = v => int(v, 0, 15);
  const rival = r => PT.rivals.ORDER.includes(r);
  const owner = o => o === 'you' || o === 'none' || rival(o);
  const holder = o => o === null || owner(o);
  const feature = f => PT.shops.FEATURES.includes(f);
  const who = w => PT.shops.TEAM.includes(w);
  const word = w => PT.shops.WORDS.includes(w);
  const cardId = id => str(id) && Object.prototype.hasOwnProperty.call(PT.cards.INFO, id);
  const inDeck = name => id => PT.cards.DECK[name].includes(id);
  const eventCard = id => inDeck('payment')(id) || inDeck('town')(id) || id === 'poach';
  const flags = map(who, bool);

  // cards that are about one shop cannot be shown without it
  const NAMES_SHOP = ['sameday', 'rates', 'fraud', 'reader', 'baker', 'review', 'market'];
  const card = c => shape({ id: cardId, shop: maybe(shopAt), rival: optional(rival), feature: optional(feature) })(c)
    && (!NAMES_SHOP.includes(c.id) || c.shop !== null) && (c.id !== 'ships' || (feature(c.feature) && rival(c.rival)))
    && (c.id !== 'poach' || (who(c.who) && rival(c.rival)));

  // the fields each recap line, notice and teaser is drawn from
  const LINES = {
    took: ['shop', 'r'], tookHotel: ['r'], stayed: ['shop', 'r'], matched: ['shop'], streetYours: ['row'],
    streetBroke: ['row'], streetRival: ['r', 'row'], out: ['r'], bonus: ['amount'], mended: ['shop'], closed: ['shop'],
    signed: ['shop', 'r'], rent: ['amount'], letDown: ['shop'], kit: ['shop', 'r'], mouth: ['shop', 'r'], deal: ['shop', 'r'],
    moved: ['shop'], shutDown: ['shop'], adopted: ['n', 'amount'], ducked: ['shop', 'r'],
  };
  const NOTICES = {
    fedUp: ['shop', 'r'], shipped: ['feature', 'n'], ignored: ['shop'], mia: ['shop', 'feature'], jack: [], intro: ['week'],
    kit: ['shop', 'r'], copied: ['r', 'n'], summer: [], winter: [], seasonOver: [], market: [], moving: ['shop'],
    brandOpen: [], faded: [], brandUp: ['n'], paused: [], lapsed: ['shop'], knock: ['shop'],
    growOpen: [], productOpen: ['p'], buyoutOpen: [], badDebt: ['shop'], struggle: ['shop'], opened: ['shop'], joined: ['shop'],
    newRival: ['shop', 'r'], callOut: ['shop', 'r'], seenOff: ['r'], upOpen: [], upTop: [], arrived: ['n', 'amount'],
  };
  const TEASERS = { tut7: [], tut12: ['r'], forecast: ['card'], jack: [], hotel: [], street: ['row'] };
  const FIELD = {
    shop: shopAt, r: rival, row: v => int(v, 0, 3), amount: num, feature, n: v => int(v), week: v => int(v, 1),
    p: v => PT.balance.grow.list.includes(v),
    card: eventCard,
  };
  const kindOf = table => v => obj(v) && Object.prototype.hasOwnProperty.call(table, v.k)
    && table[v.k].every(f => FIELD[f](v[f]));
  const recapLine = v => kindOf(LINES)(v) && optional(list(str))(v.chips);

  const WHY = ['broke', 'board', 'time', 'rival'].map(k => 'recap.why.' + k);
  const why = shape({ key: one(...WHY), r: maybe(rival), amount: num, n: num, m: num });

  const pair = v => Array.isArray(v) && v.length === 2 && v.every(num);
  const verdict = shape({
    week: v => int(v, 1), score: num, letter: str, pass: bool, strike: v => int(v), shops: pair, takings: pair,
    happy: pair, next: maybe(shape({ week: v => int(v, 1), shops: v => int(v) })),
  });
  const over = shape({
    ending: one('legend', 'independent', 'time', 'sold', 'broke', 'board', 'rival'), week: v => int(v, 1), grade: str,
    stars: list(one('swift', 'grand', 'own')), missed: list(one('swift', 'grand', 'own')), rank: v => int(v, 1),
    shops: v => int(v), stake: num, rival: maybe(rival),
  });

  const shopFits = (x, i) => shape({
    i: v => v === i, id: v => str(v) && Object.prototype.hasOwnProperty.call(PT.shops.ART, v), owner,
    hearts: v => int(v, 1, 3), busy: bool, fed: optional(v => int(v)), need: feature, worry: maybe(word), trade: str, clue: str,
    waver: optional(v => int(v)), cut: optional(bool), vow: optional(one('drops', 'people')), due: optional(v => int(v)),
    free: optional(v => int(v)), warm: optional(v => int(v, 0, 9)), kind: optional(k => PT.sales.KINDS.includes(k)),
    lock: optional(v => int(v)), kit: optional(v => int(v)), moving: optional(v => int(v)),
    struggle: optional(v => int(v, 1)), vacant: optional(v => int(v, 1)), fresh: optional(v => int(v, 1)),
    uses: optional(v => int(v, 0, 3)), contract: optional(v => int(v)),
    hero: v => v === (x.id === PT.shops.HERO),
    addon: bool, since: v => int(v), wonWeek: v => int(v), shutUntil: v => int(v), shutBy: maybe(one('said', 'lost', 'later', 'gone')),
    shutter: v => int(v), attacked: v => int(v), greyed: list(word),
  })(x);

  const askId = id => str(id) && Object.prototype.hasOwnProperty.call(PT.sales.ASKS, id);
  const moodId = m => str(m) && Object.prototype.hasOwnProperty.call(PT.sales.MOODS, m);
  // an open sales visit: its chance is set once the pushback has been answered
  const sale = shape({
    shop: shopAt, word, cut: bool, ask: askId, flip: bool, mood: moodId, answer: maybe(one('a', 'b')),
    odds: maybe(v => int(v, 0, 100)),
  });

  const shopId = v => str(v) && Object.prototype.hasOwnProperty.call(PT.shops.ART, v);
  const tactic = v => str(v) && Object.prototype.hasOwnProperty.call(PT.balance.duel.beats, v);
  const duel = shape({
    shop: shopAt, r: rival, defend: bool, you: v => int(v, 0, 9), them: v => int(v, 0, 9), over: maybe(one('won', 'lost')),
    log: list(shape({ you: tactic, them: tactic, win: one('you', 'them', 'draw') })), hit: optional(shopAt),
  });
  const upKey = k => PT.shops.FEATURES.includes(k) || PT.balance.grow.list.includes(k)
    || ['sales', 'service', 'ops'].includes(k);
  const RUN = {
    // a company that has expanded (GDD 28): what each town behind it pays and what they are worth
    company: optional(shape({ pays: map(t => PT.towns.ORDER.includes(t), v => int(v)), worth: v => int(v) })),
    // upgrades (GDD 27): how many have been bought of each, none until the first
    up: optional(map(upKey, v => int(v, 0, 3))),
    // showdowns (GDD 26): none of these is there until the first one
    duel: optional(duel), call: optional(shape({ r: rival, shop: shopAt })), duelWeek: optional(v => int(v)),
    h2h: optional(map(rival, pair)), foe: optional(rival), sawOff: optional(bool),
    sale: optional(maybe(sale)), asked: optional(askId), used: optional(list(askId)),
    // brand and the changing town (GDD 24): saves from before them have none of these
    lively: optional(bool), brand: optional(v => int(v, 0, 5)), adWeek: optional(v => int(v)), closed: optional(list(shopId)),
    // marketing budgets and keeping shops (GDD 24, 29): older saves have none of these (adWeek is from before them)
    buzz: optional(v => int(v, 0, 20)), budget: optional(v => Object.keys(PT.balance.brand.spend).includes(String(v))),
    paused: optional(bool), knock: optional(shape({ shop: shopAt, from: maybe(shopAt) })), knocked: optional(v => int(v)),
    products: optional(list(v => PT.balance.grow.list.includes(v))), planWeek: optional(v => int(v)),
    plan: optional(v => str(v) && Object.prototype.hasOwnProperty.call(PT.balance.grow.plan, v)),
    schema: v => v === 1, town: optional(t => PT.towns.ORDER.includes(t)), seed: num, rng: v => Number.isInteger(v),
    difficulty: one('easy', 'normal', 'hard'), run1: bool,
    week: v => int(v, 1, 40), phase: one('plan', 'recap', 'over'), cash: num, share: v => int(v, 0, 100),
    rounds: v => int(v), offered: v => int(v), visits: v => int(v, 0, 9), matches: v => int(v),
    shops: v => Array.isArray(v) && v.length === 16 && v.every(shopFits),
    rivals: v => list(rival)(v) && v.length === 3, plans: list(shape({ r: rival, shop: shopAt })),
    grudge: map(rival, shopAt), crown: v => int(v), crownSeen: v => int(v), rivalCrown: map(rival, v => int(v)),
    team: flags, hiredNow: flags, leaving: flags, gone: map(who, v => int(v)), built: map(feature, bool),
    nBuilt: v => int(v, 0, 4), building: maybe(shape({ feature, ready: v => int(v) })), pips: v => int(v, 0, 3),
    pipWeek: v => int(v), care: v => int(v), cafe: bool, advance: bool, ratesUntil: v => int(v), doubled: v => int(v),
    deck: shape({ payment: list(inDeck('payment')), town: list(inDeck('town')) }), card: maybe(card),
    prop: maybe(shape({ id: cardId, shop: maybe(shopAt) })), forecast: maybe(eventCard), envelope: bool,
    fails: v => int(v), reviews: list(obj), review: maybe(verdict), notices: list(kindOf(NOTICES)),
    recap: maybe(shape({ week: v => int(v, 1), cash: num, lines: list(recapLine), teaser: maybe(kindOf(TEASERS)),
      tut: optional(obj), why: optional(why) })),
    over: maybe(over), best: v => int(v), tut: shape({ step: num, off: bool }),
    log: list(shape({ week: num, card: str, shop: optional(maybe(shopAt)), r: optional(maybe(rival)) })),
    stats: v => obj(v) && Object.values(v).every(x => num(x) || bool(x)),
    start: map(rival, v => int(v)), said: optional(map(word, v => int(v))),
    wk: shape({ streets: v => list(holder)(v) && v.length === 4, alive: list(rival),
      signed: list(shape({ shop: shopAt, r: rival })) }),
  };

  // one big account, and the owner of a shop and the maker of a plan must be in this town
  function whole(run) {
    if (!shape(RUN)(run)) return false;
    const here = o => o === 'you' || o === 'none' || run.rivals.includes(o);
    return run.shops.filter(x => x.hero).length === 1 && run.shops.every(x => here(x.owner))
      && run.plans.every(p => run.rivals.includes(p.r))
      && [run.duel, run.call].every(q => !q || run.rivals.includes(q.r));
  }

  PT.whole = whole;
})(globalThis.PT || (globalThis.PT = {}));
