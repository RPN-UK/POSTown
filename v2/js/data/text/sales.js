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
  };
  for (const [id, [says, a, b]] of Object.entries(ASKS)) {
    words['ask.' + id] = says;
    words['ans.' + id + '.a'] = a;
    words['ans.' + id + '.b'] = b;
  }

  Object.assign(words, {
    'sale.good.0': "Go on. I'm listening.", 'sale.good.1': "That's more like it.",
    'sale.bad.0': 'Hmm. If you say so.', 'sale.bad.1': 'Not quite what I asked.',
    'mood.chatty': 'Chatty +{n}%', 'mood.busy': 'Rushed −{n}%',
    'mood.sore': 'Annoyed +{n}%', 'mood.tied': 'Renewed −{n}%', 'mood.warm': 'Warmed up +{n}%',
    'sale.opened': 'You opened: {pitch}', 'sale.chance': 'Chance of a yes', 'sale.chanceSaid': '{n}% chance of a yes.',
    'sale.owe.drops': 'A yes means: Offline by week {n}', 'sale.owe.people': 'A yes means: a visit by week {n}',
    'sale.owe.price': 'A yes means: {n} {n:week|weeks} free',
    'sale.missed': 'Right opening. Just not today.', 'sale.back': 'Come back next week.',
    'sale.later': '{shop} will see you next week.',
    'btn.ask': 'Ask for the yes', 'btn.later': 'Call again next week', 'btn.laterSub': '+{n}% when you do',
    'btn.laterSame': 'No harm done',
    'move.visit': 'Finish your visit', 'reason.midVisit': 'Finish your visit first',
  });

  PT.strings.add(words);
})(globalThis.PT || (globalThis.PT = {}));
