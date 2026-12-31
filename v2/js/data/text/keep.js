// Owner: content. Keeping shops (GDD 29) and the weekly marketing budget (GDD 24). {amount} {n} {from} {shop} are
// filled in by the view models.
(function (PT) {
  'use strict';
  PT.strings.add({
    'btn.lock': 'Lock in', 'btn.lockSub': '{amount} · {n} {n:week|weeks}', 'btn.welcome': 'Welcome them',
    'btn.welcomeSub': 'Free · this week only',
    'keep.sealed': 'Locked in to week {n}.', 'keep.sendsHome': 'Sends the rep home', 'keep.loyal': 'Loyal: pays {amount} extra.',
    'reason.contracted': 'Already locked in', 'reason.repThere': 'A rival is already talking', 'reason.onBudget': 'Already set',
    'knock.from': '{from} sent them your way.', 'knock.name': 'Your name brought them.', 'knock.say': 'Can we come over to you?',
    'move.knock': 'Wants to join', 'move.renew': 'Renew {amount}', 'move.budget': 'Set a budget',
    'notice.knock': '{shop} wants to join you.', 'notice.lapsed': "{shop}'s deal is up.",
    'notice.brandUp': 'Your name is growing: {n} {n:star|stars}.', 'notice.paused': 'Cash is tight: marketing paused.',
    'aria.sealed': ', locked in', 'aria.knock': ', wants to join you',
    'brand.off': 'Off', 'brand.upTo': '{n} {n:star|stars}', 'brand.none': 'fades', 'brand.set': 'Marketing: {amount} a week.',
    'brand.spending': '{amount} a week builds to {n} stars.', 'brand.start': 'Spend each week to earn stars.',
    'brand.gives': '+{n}% to sign, {amount} more value', 'brand.soon': '2 stars: shops ask to join',
    'brand.asks': 'Shops ask to join. 3 stars: safer', 'brand.guard': 'Shops ask to join, and are harder to steal',
    'money.ads': 'Marketing', 'money.worth': 'Your company is worth {amount}. Brand: {brand}.', 'money.marketing': 'Marketing',
    'town.spend': '{amount} a week',
  });
})(globalThis.PT || (globalThis.PT = {}));
