// Owner: content. The card words (GDD 13, A.7). Keys: card.<id>.title .body .a .b .forecast and chip.<kind>
// (docs/ARCHITECTURE.md section 7). Params the card view model passes: {owner} {shop} {rival} {feature} {amount} {a} {b}.
(function (PT) {
  'use strict';
  const words = {};
  const put = (id, parts, values) => parts.forEach((part, i) => { words['card.' + id + '.' + part] = values[i]; });

  // The fifteen event cards: [title, body, button A, button B, forecast]
  const EVENTS = {
    outage: ['Card network down', 'Saturday lunch and nobody can take cards.',
      'Send the vans', 'Ride it out', 'The card network looks shaky.'],
    sameday: ['{owner} wants money today', '“Pay me same day or I\'ll look around.”',
      'Pay today', 'Not yet', 'Shops are talking cash flow.'],
    rates: ['Card rates are rising', 'The card networks want more. Who pays?',
      'We pay', 'Shops pay', 'A card rates letter is due.'],
    fraud: ['Fraud at {shop}', 'Strange card payments all morning.',
      'Go yourself', 'Leave it', 'Odd payments around town.'],
    weekend: ['Record weekend coming', 'Double the trade if someone is on call.',
      'Staff it', 'Chance it', 'A record weekend is coming.'],
    reader: ['{shop}: reader frozen', "It locks mid-payment. {owner} isn't laughing.",
      'Courier one', 'Update tonight', 'A reader firmware warning.'],
    audit: ['Card security audit', "Your notes are in people's heads.",
      'Pay assessors', 'Self-audit', 'Auditors have booked a date.'],
    advance: ['Lend to your shops?', 'Cash advances, repaid through the till.',
      'Lend it', 'Stick to tills', 'A lender wants a chat.'],
    baker: ["{owner} can't pay", 'A bad month ate the savings.',
      'Let it go', 'Insist', "Someone's having a hard month."],
    cafe: ["Mum's café is empty", 'Your name is still under the paint.',
      'Reopen it', 'Not yet', "The sign at Mum's says To Let."],
    review: ['One-star review', '“The till froze and ate my lunch.”',
      'Ring them', 'Let it blow', 'Someone is typing a review.'],
    tribune: ['Till Tribune calls', '“Is POStown the real thing?”',
      'Front page', 'No comment', 'A reporter is sniffing around.'],
    ships: ['{rival} ships {feature}', 'Your shops that need it are looking.',
      'Visit them', 'Carry on', 'A rival is hiding something.'],
    suit: ['A man in a suit', 'An hour on one coffee. Mammoth lanyard.',
      'Have a word', 'Ignore him', 'Maybe: a stranger wants coffee.'],
    market: ['Saturday market', '{owner} has a stall. It takes cash only.',
      'Sponsor it', 'Skip it', 'The market wants a sponsor.'],
  };
  for (const [id, values] of Object.entries(EVENTS)) put(id, ['title', 'body', 'a', 'b', 'forecast'], values);

  // The late town projects: [title, body, button A, button B]
  const PROJECTS = {
    refit: ['A shopfront refit', 'New signs and awnings for every shop.', 'Refit them', 'Not now'],
    buyout: ['{shop} for sale', '{owner} will leave {rival} for the right cheque.', 'Buy it', 'Leave it'],
    festival: ['Street festival?', 'Close the roads. No rep gets through.', 'Put it on', 'Not now'],
    expo: ['A trade show stand', 'Show every owner what a good till does.', 'Book it', 'Stay home'],
  };
  for (const [id, values] of Object.entries(PROJECTS)) put(id, ['title', 'body', 'a', 'b'], values);

  // Special cards (GDD 13.1), and the outage once Offline is built
  put('firsthire', ['title', 'body', 'jack', 'omar', 'no'],
    ['Who joins first?', 'Jack: an extra visit every other week. Omar: +1 heart weekly.',
      'Jack: more visits', 'Omar: mends shops', 'Not yet']);
  for (const round of ['seed', 'seriesA']) {
    put(round, ['title', 'body', 'a', 'b'], ['A cheque on offer',
      '{amount} for part of your company. Your stake: {a} now, {b} after.', 'Take it', 'Not now']);
  }
  put('poach', ['title', 'body', 'a', 'b', 'forecast'], ['{rival} wants {who}',
    '{rival} offered {who} more money. Match it?', 'Keep them', 'Let them go', 'Your team is being bought coffee.']);
  put('envelope', ['title', 'body', 'sell', 'never', 'sent'],
    ['A thick cream envelope', '“Come to Mammoth. Name your price.”', 'Sell up', 'Never', "I'll send flowers."]);
  put('outageGood', ['title', 'body', 'a'], ['Card network down', "Your tills keep ringing. Theirs don't.", 'Nice']);

  // Cost and effect chips on the card buttons
  Object.assign(words, {
    'chip.cost': '−{amount}', 'chip.gain': '+{amount}', 'chip.visit': '1 visit', 'chip.plusVisit': '+1 visit', 'chip.heartUp': '+1 heart',
    'chip.heartUp2': '+2 hearts',
    'chip.heartDown': '−1 heart', 'chip.shuts': 'shuts this week', 'chip.allDown': 'all yours −1 heart', 'chip.allUp': 'all yours +1 heart',
    'chip.rivalsDown': 'rivals −1 heart', 'chip.doubled': 'income doubled', 'chip.advance': '+£300 a week', 'chip.rates': '+£50 a shop',
    'chip.plusShop': '+1 shop', 'chip.boardUp': 'board wants +1', 'chip.now': '{amount} now', 'chip.nothing': 'nothing lost',
    'chip.leaderUp': '{rival} +1 heart', 'chip.repsUp': '{rival} reps +1', 'chip.rivalShop': '{rival} +1 shop',
    'chip.allFull': 'all yours full hearts', 'chip.repsHome': 'reps go home', 'chip.closes': 'shuts this week',
    'chip.stays': 'they stay', 'chip.leaves': 'they leave',
  });
  PT.strings.add(words);
})(globalThis.PT || (globalThis.PT = {}));
