// Owner: content. Endings, stars, the ending quotes, share and record (GDD 8.18, 8.19, 15.15, 15.16, A.6).
// Keys are listed in docs/ARCHITECTURE.md section 7.
(function (PT) {
  'use strict';
  const words = {};

  // ending: [title, line]
  const ENDINGS = {
    legend: ["The town's till", 'The till never went down.'],
    independent: ['Still yours', 'Mammoth calls it reckless. The bank disagrees.'],
    time: ['Still trading', 'Week 26. You are {rank}.'],
    sold: ['Sold to Mammoth', 'Your tills say Mammoth now.'],
    broke: ['Keys taken', 'The money ran out.'],
    board: ['Keys taken', 'Margaret kept her word.'],
    rival: ["{rival}'s town", 'They held nine. You held your breath.'],
  };
  for (const [id, [title, line]] of Object.entries(ENDINGS)) {
    words['end.' + id + '.title'] = title;
    words['end.' + id + '.line'] = line;
  }

  // What the ending remembers of each card: [you chose A, you chose B]
  const QUOTES = {
    outage: ['You sent the vans out.', 'You rode out the outage.'],
    sameday: ['You paid {owner} that day.', 'You made {owner} wait.'],
    rates: ['You paid the card rates.', 'You passed the rates on.'],
    fraud: ['You went to {shop} yourself.', 'You let the fraud ride.'],
    weekend: ['You staffed the record weekend.', 'You chanced the record weekend.'],
    reader: ['You couriered {owner} a reader.', 'You updated at midnight.'],
    audit: ['You paid the assessors.', 'You audited yourselves.'],
    advance: ['You lent to your shops.', 'You stuck to tills.'],
    baker: ["You let {owner}'s bill go.", 'You made {owner} pay.'],
    cafe: ["You reopened Mum's café.", "Mum's café stayed shut."],
    review: ['You rang the one-star.', 'You let a review blow.'],
    tribune: ['You bought the front page.', 'You gave no comment.'],
    ships: ['You visited every door.', 'You let {rival} ship first.'],
    suit: ['You had a word.', 'You ignored the suit.'],
    market: ['You sponsored the market.', 'You skipped the market.'],
    refit: ['You refitted every shopfront.', 'You kept the old signs.'],
    buyout: ['You bought {shop} outright.', 'You left {shop} for sale.'],
    festival: ['You closed the roads for a festival.', 'You passed on the festival.'],
    expo: ['You took a stand at the trade show.', 'You skipped the trade show.'],
  };
  for (const [id, [a, b]] of Object.entries(QUOTES)) {
    words['quote.' + id + '.a'] = a;
    words['quote.' + id + '.b'] = b;
  }

  Object.assign(words, {
    'quote.funding': 'You sold part of your company.',
    'quote.cafeMap': "You reopened Mum's café.",
    'quote.never': 'You never sold to Mammoth.',
    'end.time.first': 'First, but never {goal} shops for 4 weeks.',
    'end.time.best': 'You signed {n} {n:shop|shops} and matched {m} {m:rep|reps}.',
    'ending.grade': 'Grade {grade}',
    'ending.facts': 'Week {week} · {n} {n:shop|shops} · stake {amount}',
    'star.swift': 'Swift', 'star.grand': 'Grand', 'star.own': 'Own two feet',
    'star.swift.rule': 'Won by week 16', 'star.grand.rule': 'Won holding the big account', 'star.own.rule': 'Won without funding',
    'star.swift.missed': 'Won in week {n}. Swift needs 16.',
    'star.grand.missed': 'Grand needs the big account.',
    'star.own.missed': 'Own two feet needs no funding.',
    'share.challenge': 'Can you beat {rival}?', 'btn.share': 'Share',
    'record.title': 'Record', 'record.endings': '{n} of 7 endings', 'record.run': 'Week {week} · {ending} · Grade {grade}',
    'record.none': 'No runs yet.',
  });
  PT.strings.add(words);
})(globalThis.PT || (globalThis.PT = {}));
