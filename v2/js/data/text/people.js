// Owner: content. Shops, owners, streets, features, rivals, team and the chair (GDD 5, 8.9, 9, 11, A.1).
// Keys are listed in docs/ARCHITECTURE.md section 7. Spoken lines carry no quotation marks: the panel adds them.
(function (PT) {
  'use strict';
  const words = {};
  const put = (prefix, parts, values) => parts.forEach((part, i) => { words[prefix + '.' + part] = values[i]; });

  // id: [full name, short name, owner, run 1 clue]. The last eight only turn up in later towns, so need no clue of their own.
  const SHOPS = {
    rosa: ["Rosa's Café", "Rosa's", 'Rosa', 'My till froze Saturday with a queue outside.'],
    tony: ["Tony's Barbers", "Tony's", 'Tony', 'Eleven haircuts a week just pay the till.'],
    patel: ["Patel's Corner", "Patel's", 'Priti', "It beeps on Sundays. I've nobody to ask."],
    bloom: ['Bloom Room', 'Bloom', 'Femi', "Nice helpline. Till died on Mother's Day."],
    greenleaf: ['Greenleaf Grocers', 'Greenleaf', 'Owen', 'Works all day. My margins do not.'],
    juno: ['Juno Records', 'Juno', 'Marlon', 'Cheap enough. Same hold music since Tuesday.'],
    paws: ['Paws & Co', 'Paws', 'Kit', "More fees on Monday's statement. Again."],
    fryday: ['Fry Day', 'Fry Day', 'Sana', 'Fees I can stomach. A dead Friday night, no.'],
    kettle: ['The Copper Kettle', 'Kettle', 'Bea', 'Lovely man on the phone. Shame about the signal.'],
    hotel: ['Grand Hotel', 'Hotel', 'Delphine', 'One breakfast queue, two hundred rooms.'],
    scoop: ['Scoop Dreams', 'Scoop', 'Lotte', 'A freeze I can live with. Being ignored, no.'],
    spoke: ['Spoke & Chain', 'Spoke', 'Greta', 'Free setup. Then two hours with a chatbot.'],
    pantry: ['The Pantry', 'Pantry', 'Hamish', "Cheap is lovely. Who helps when I'm stuck?"],
    crumb: ['Crumb & Co', 'Crumb', 'Sam', 'Lovely helpline. They charged me to leave!'],
    bells: ["Bell's Chemist", "Bell's", 'Nadia', 'Cheap enough. Switched off mid-payment twice.'],
    books: ['Station Books', 'Books', 'Ivy', 'Year one was cheap. Then year two.'],
    goldencrust: ['The Golden Crust', 'Golden Crust', 'Mo'],
    marigolds: ["Marigold's", "Marigold's", 'Ade'],
    fixit: ['Fix-It Phil', 'Fix-It', 'Phil'],
    wonders: ['Little Wonders', 'Wonders', 'Jess'],
    dailygrind: ['The Daily Grind', 'Daily Grind', 'Luca'],
    snipsnip: ['Snip Snip', 'Snip Snip', 'Dee'],
    corked: ['Corked', 'Corked', 'Noor'],
    harbour: ['Harbour Chippy', 'Harbour', 'Col'],
  };
  for (const [id, [name, short, owner, clue]] of Object.entries(SHOPS)) {
    put('shop.' + id, ['name', 'short', 'owner'], [name, short, owner]);
    if (clue) words['clue.' + id] = clue;
  }

  // Later towns (GDD 11.3): twelve clues a worry. A clue never uses a word from its own button. Most weigh two things,
  // one of them a red herring, so the owner has to be read, not skimmed.
  const CLUES = {
    drops: ['Nice man answers. Card machine still sulks at lunch.', 'Fees are fine. Dying at Friday lunch, no.',
      "We're in a valley. Cost isn't what cuts out.", 'Nice support. Shame it dies mid-payment.',
      'Cheap till. One freeze cost me Saturday.', 'A notepad by the till, for when it sulks.',
      "Helpline's lovely. I should know, I ring Fridays.", "I'd pay double not to reboot on Saturdays.",
      "The bill's small. The queue when it sulks isn't.", 'They answer fast. Good, because it keeps crashing.',
      'Rain on the roof, and the card reader quits.', 'I turn it off and on, smiling.'],
    price: ['Eleven sales a week just pay the till.', 'Stays up all week. The statement ruins Monday.',
      'Five-year contract. I read every line.', 'Lovely rep. Rings often, usually after an increase.',
      "I'd rather pay staff than software.", 'Great help desk. Not so great leaving fee.',
      'Every penny counts and this eats pennies.', 'Year one was cheap. Then year two.',
      'Rock solid till. I wince at every statement.', "Works perfectly. My accountant's crying anyway.",
      'Quick to answer. Quicker to send an invoice.', 'It froze once. The monthly charge has not.'],
    people: ['Cheap deal. Then two hours with a chatbot.', 'Works fine until I have a question. Then silence.',
      "My grandson set it up. He's in Australia.", 'It froze. Fine. Nobody picked up. Not fine.',
      "I'd pay extra just to hear a voice.", 'Rates are good. The hold music, less so.',
      'If it beeps on Sunday, who answers?', "I'm ticket 4,012. I have a name.",
      'Fixed itself eventually. Still no reply to my email.', "It's cheap because nobody sits at the desk.",
      'Press one. Press two. I pressed the wall.', 'Solid till. The manual is all I have.'],
  };
  for (const [worry, lines] of Object.entries(CLUES)) lines.forEach((line, i) => { words['clue.' + worry + '.' + i] = line; });

  // What owners say (GDD 11.2 to 11.4, 9.4). bark.<hearts>.<n> is one of your own shops.
  Object.assign(words, {
    'reply.lost': "Not my problem, is it? I've a queue.", 'reply.rosa': "If it really stays up, I'm in.",
    'blunt.drops': "Just tell me it won't fall over.", 'blunt.price': 'Just tell me what it costs.',
    'blunt.people': 'Just tell me a person answers.',
    'bark.3.0': "Wouldn't dream of leaving.", 'bark.3.1': 'My nephew loves the screen.',
    'bark.2.0': "Till's been grand, thanks.", 'bark.2.1': 'Queue moved fast today.',
    'bark.1.0': 'Someone popped in with a leaflet.', 'bark.1.1': 'Not sure, to be honest.',
    'court.1': "We'll see.", 'court.2': 'Better. Once more.', 'court.3': "Very well. It's yours.",
    'court.blocked': 'No Bookings, no deal.',
    'owner.you': 'You', 'owner.none': 'Unsigned',
    'street.0': 'Station Road', 'street.1': 'High Street', 'street.2': 'Market Row', 'street.3': 'Mill Lane',
  });

  // an owner saying yes. The first two of each are GDD 11.2; no line is heard twice until all eight have been.
  const REPLIES = {
    drops: ["If it really stays up, I'm in.", 'Fridays are safe with you, then.', 'No more notepad. Sign me up.',
      'Saturdays without a reboot? Yes please.', 'Right. My queue thanks you.', 'Sold. The valley awaits.',
      'Deal. The old one can sulk.', 'Plug it in before I change my mind.'],
    price: ['No lock-in? Send it over.', 'A price that stays put. Go on.', 'My accountant may smile. Deal.',
      'No leaving fee? Where do I sign?', 'Fine print that short? Go on.', 'That leaves wages for staff. Yes.',
      'Year two costs the same? Done.', "I checked your sums. I'm in."],
    people: ['A human. What a thought.', 'Even Sundays? Right then.', "You picked up. That's a first.",
      'A name, not a ticket. Go on.', 'My grandson can stay in Australia.', 'No hold music? Sold.',
      "Someone to ask. That'll do me.", "Ring me yourself and it's yours."],
  };
  for (const [worry, lines] of Object.entries(REPLIES)) lines.forEach((line, i) => { words['reply.' + worry + '.' + i] = line; });

  // feature: [name, long name, what it says]
  const FEATURES = {
    offline: ['Offline', 'Offline mode', 'Sells with no signal.'],
    stock: ['Stock', 'Stock count', 'Counts stock by itself.'],
    bookings: ['Bookings', 'Bookings', 'Takes tables and slots.'],
    tap: ['Tap to Pay', 'Tap to Pay', 'Phones become readers.'],
  };
  for (const [id, values] of Object.entries(FEATURES)) put('feature.' + id, ['name', 'long', 'says'], values);

  // rival: [name, full name, boss, habit, short tag, sends a rep, takes yours, you held, you take theirs, knocked out]
  const RIVALS = {
    titan: ['Mammoth', 'Mammoth Tills', 'Marcus Vale', 'weakest first; price cut every 3rd week', 'weakest',
      'Small tills, small dreams.', 'Churn. Just people leaving.', 'Cute. Tell me when it scales.',
      "Well played. Don't get comfortable.", "It's cold up there. Enjoy."],
    nimbus: ['Drizzle', 'Drizzle Pay', 'Dev “Rates” Okafor', 'goes for your richest', 'richest',
      'Lower fees. Bigger logo.', 'Everybody wins. Except my margin.', "Fine. We're cutting fees again.",
      'Okay, that was good.', 'My board wants a word.'],
    flux: ['Zapwell', 'Zapwell', 'Zara Quill', 'goes for your newest', 'newest',
      'Move fast and be cheap.', 'You were only renting them.', 'Profit is a bedtime story.',
      'See you next funding round.', "We're pivoting. To lunch."],
    brightline: ['Brightline', 'Brightline', 'Celeste Moreau', 'goes for your food shops', 'food',
      'Table for one? Yours.', 'We do hospitality properly.', 'Full house. Another night.',
      'Lovely. The bill, please.', "Last orders, I'm afraid."],
    stackr: ['Stackr', 'Stackr', 'Jonno Pike', "goes for what you can't build", 'gaps',
      'Shipped it. Fixing it now.', 'Version two beats version you.', 'Bug. Definitely a bug.',
      'Rolling back. One minute.', '404. Company not found.'],
    pockettill: ['PocketTill', 'PocketTill', 'Bex Farrow', 'goes next to your newest', 'next door',
      'Free! Terms in tiny print.', 'Free wins. Nearly always.', 'Read the small print, then.',
      'Have a sticker anyway.', 'Turns out free costs money.'],
    orbit: ['Orbit', 'Orbit Retail', 'Gerald Frost', 'goes for your streets', 'streets',
      'Forty reps and a minibus.', 'Another one for the wall.', 'The minibus will return.',
      'Good pitch, youngster.', 'Selling the minibus.'],
  };
  const LINES = ['name', 'full', 'boss', 'habit', 'tag', 'send', 'takes', 'held', 'youTake', 'out'];
  for (const [id, values] of Object.entries(RIVALS)) put('rival.' + id, LINES, values);

  // team: [name, job, tile words, rule, when hired, when the rule fires] (GDD 8.14, 11.6)
  const TEAM = {
    jack: ['Jack', 'sales', 'more visits', 'A third visit every other week.', 'Ring it! Where first?', 'Extra visit. Go!'],
    mia: ['Mia', 'product', 'fast builds', 'Builds take 1 week, £500 less. Adds features free.',
      'Who is this for?', "Shipped. They'll feel that."],
    omar: ['Omar', 'support', 'mends shops', 'Gives one shop +1 heart every week.',
      "They're people, not tickets.", "Van's there. Sorted."],
    dan: ['Dan', 'money', 'cheap match', 'Match costs £250 and works twice a week.',
      "I'm not saying no. Show me.", "Half price. You're welcome."],
  };
  for (const [id, values] of Object.entries(TEAM)) put('team.' + id, ['name', 'role', 'words', 'rule', 'hired', 'fires'], values);

  // Dame Margaret (GDD 11.7)
  put('margaret', ['name', 'intro', 'pass', 'c', 'fail1', 'fail2'],
    ['Dame Margaret Okoro', 'Margaret Okoro. I chair your board.', "Good. I'll tell the board.",
      'Scraping through. Keep going.', 'One more miss and I take the keys.', 'I did warn you. Keys, please.']);
  PT.strings.add(words);
})(globalThis.PT || (globalThis.PT = {}));
