// Owner: content. What each rival does that the others do not (docs/design/variety.md): its name, its rule with the
// answer to it, and what is said when it happens. {rival} {shop} {amount} {n} are filled in by the view models.
(function (PT) {
  'use strict';
  PT.strings.add({
    'move.name.cut': 'Price cuts', 'move.name.lock': 'Lock-ins', 'move.name.kit': 'Free kit',
    'move.name.poach': 'Poaching', 'move.name.copy': 'Copycat', 'move.name.mouth': 'Word of mouth',
    'move.name.deal': 'Street deals',
    'move.rule.cut': 'Price cut every 3rd week. Match it.',
    'move.rule.lock': 'Their new shops cost {amount} to win.',
    'move.rule.kit': 'Free kit to your newest. Visit it.',
    'move.rule.poach': 'After your best hire. Pay up.',
    'move.rule.copy': 'Build a feature: their shops gain.',
    'move.rule.mouth': 'Signing next door costs you a heart.',
    'move.rule.deal': 'Two on a street: empty joins free.',

    'lock.chip': 'Locked in {amount}',
    'kit.verdict': "{rival}'s free kit. Visit this week.",
    'move.kit': 'Free kit',
    'notice.kit': '{rival} sent {shop} free kit. Visit this week.',
    'notice.copied': '{rival} copied you: {n} of theirs +1 heart.',
    'recap.kit': "{rival}'s free kit cost {shop} a heart.",
    'recap.mouth': '{rival} talked: {shop} lost a heart.',
    'recap.deal': '{shop} took the {rival} street deal.',
    'coach.locked': 'Locked in: a yes pays the way out.',
  });
})(globalThis.PT || (globalThis.PT = {}));
