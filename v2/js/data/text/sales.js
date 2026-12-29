// Owner: content. The words of a sales visit (GDD 6.9): what owners push back with, your two answers, how they take it,
// their mood, and the screens in between. Spoken lines carry no quotation marks: the panel adds them.
// ans.<ask>.a is the stronger answer; the screen shows the two in either order.
(function (PT) {
  'use strict';
  const words = {};

  // id: [what the owner says, answer a, answer b]
  const ASKS = {
    switch: ['Switching sounds like a week of chaos.', 'We move it all after closing', "It's easy, honestly"],
    fees: ["What's hiding in the small print?", 'Every fee, on one page', 'Nothing. Trust us'],
    net: ['Our internet dies every time it rains.', 'It keeps selling with no signal', "We'll test your line first"],
    ref: ['Who round here actually uses you?', 'Ask next door. Go on', 'Shops all over the country'],
    staff: ['My Saturday staff hate new tills.', "We'll train them on the counter", 'It comes with a manual'],
    partner: ["I'd have to ask my other half.", "Let's all sit down Friday", 'The offer ends today'],
    froze: ['Hang on, till froze. Look at this queue!', 'Roll up your sleeves and help', 'See? You need us'],
    reader: ['My card machine crawls. Is yours quicker?', 'Try ours on the counter', 'Here are the specs'],
    rush: ['Two minutes. Then I open the doors.', 'Just the one thing that matters', 'Open the slideshow'],
    promise: ["And if it's no good after a month?", 'First month on us', 'It will be good'],
    contract: ["I'm tied in until spring.", "We'll pay your exit fee", 'Start when it ends'],
    cheaper: ['{rival} just offered me a discount.', 'Ask what it rises to', "They're rubbish, honestly"],
    receipts: ['Nobody wants a paper receipt anymore.', 'Text or print, they choose', 'Paper is classic'],
    support: ['Who do I ring when it breaks?', 'A named person, all week', "It won't break"],
    split: ['Table four wants the bill split six ways.', 'Split it in two taps', 'Get them to sort it'],
    tables: ['Saturday bookings live in a biro diary.', 'Bookings on the same till', 'Keep the diary, love'],
    menu: ['The specials change every day.', 'Change them on your phone', "We'll send someone round"],
    tips: ['Where do the tips go on your thing?', 'Straight to your staff', 'Into the takings'],
    queue: ['The lunch queue goes out the door.', 'Tap and gone in seconds', 'Queues look popular'],
    returns: ['Returns take my staff ten minutes.', 'Scan the receipt, done', 'Say no returns'],
    stocktake: ['Stocktake eats my whole Sunday.', 'It counts as you sell', 'Buy a better clipboard'],
    gifts: ['Can I sell gift cards on it?', 'Yes, from day one', 'Maybe next year'],
    labels: ['Half my shelves show the wrong price.', 'Change it once, print it', 'Customers will ask'],
    season: ['Christmas is nine weeks of chaos.', "We're in the shop that week", 'Start in January'],
    best: ["What's your very best price?", "Our best, and it's in writing", 'Make me an offer'],
    freebie: ['Throw in the card reader and maybe.', "It's yours, no charge", "Readers aren't free"],
    cousin: ['My cousin pays less than that.', "Show me theirs. We'll see", 'Your cousin is wrong'],
    years: ["I've had that till twenty years.", 'We keep your buttons', 'Time to move on'],
    buttons: ['What if I press the wrong thing?', 'Undo is one big button', "You won't"],
    hates: ['Computers hate me. Honestly.', "Sit down, we'll do one sale", "It's very intuitive"],
    seconds: ["I've got thirty seconds. Go.", 'Faster checkout, one price', 'So, our company history'],
    send: ['Can you just send it over?', "Sent. I'll ring at six", "Let's book an hour"],
    meeting: ['Not another meeting, please.', 'Sign on your phone', "It's only a short one"],
    local: ['Do you even shop round here?', 'Name your baker. Tell them', "We're from head office"],
    fete: ['Will you help with the street fair?', "We'll run a stall", 'Not our thing'],
    likes: ['Who on this street rates you?', 'Ask the shop next door', 'Lots of people'],
  };
  for (const [id, [says, a, b]] of Object.entries(ASKS)) {
    words['ask.' + id] = says;
    words['ans.' + id + '.a'] = a;
    words['ans.' + id + '.b'] = b;
  }

  Object.assign(words, {
    'sale.good.0': "Go on. I'm listening.", 'sale.good.1': "That's more like it.",
    'sale.bad.0': 'Hmm. If you say so.', 'sale.bad.1': 'Not quite what I asked.',
    'mood.chatty': 'Chatty +{n}%', 'mood.busy': 'Busy −{n}%',
    'mood.sore': 'Annoyed +{n}%', 'mood.tied': 'Renewed −{n}%', 'mood.warm': 'Warmed up +{n}%',
    'sale.opened': 'You opened: {pitch}', 'sale.chance': 'Chance of a yes', 'sale.chanceSaid': '{n}% chance of a yes.',
    'sale.owe.drops': 'A yes means: Offline by week {n}', 'sale.owe.people': 'A yes means: a visit by week {n}',
    'sale.owe.price': 'A yes means: {n} {n:week|weeks} free',
    'sale.missed': 'Right opening. Just not today.', 'sale.back': 'Come back next week.',
    'sale.later': '{shop} will see you next week.',
    'btn.ask': 'Ask for the yes', 'btn.later': 'Call again next week', 'btn.laterSub': '+{n}% when you do',
    'btn.laterSame': 'No harm done',
    'move.visit': 'Finish your visit', 'reason.midVisit': 'Finish your visit first',
    // the kinds of owner: a chip on the shop, and one line the first time each turns up
    'kind.easy': 'Easy-going', 'kind.haggler': 'Haggler −{n}%', 'kind.wary.up': 'Wary +{n}%', 'kind.wary.down': 'Wary −{n}%',
    'kind.hurry': 'In a hurry +{n}%', 'kind.neighbour.up': 'Neighbourly +{n}%', 'kind.neighbour.down': 'Neighbourly −{n}%',
    'chip.sure': 'Sure yes', 'btn.halfWord': 'half price', 'btn.laterHurry': "They won't warm to it",
    'coach.haggler': 'Hagglers hear “Fair price” as half price.', 'coach.wary': 'The wary warm up on a second call.',
    'coach.hurry': "In a hurry: a second call won't help.", 'coach.neighbour': 'Neighbourly: get next door first.',
    'coach.easy': 'Easy-going: one heart spare is enough.', 'coach.sure': "You're well ahead. Any opening signs.",
  });

  PT.strings.add(words);
})(globalThis.PT || (globalThis.PT = {}));
