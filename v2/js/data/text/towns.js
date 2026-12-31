// Owner: content. The towns: their names, streets, big accounts and the two shops each adds, and how each town's goal
// and twist are said (docs/design/variety.md). {n} {goal} {weeks} {shop} are filled in by the view models.
(function (PT) {
  'use strict';
  const words = {};
  const put = (prefix, parts, values) => parts.forEach((part, i) => { words[prefix + '.' + part] = values[i]; });

  // id: [full name, short name, owner]
  const SHOPS = {
    shellshack: ['Shell Shack', 'Shell Shack', 'Pip'], bigwhip: ['The Big Whip', 'Big Whip', 'Marco'],
    barrow: ['Barrow & Sons', 'Barrow', 'Ray'], loaf: ['Loaf Story', 'Loaf', 'Ines'],
    inkwell: ['The Inkwell', 'Inkwell', 'Zadie'], chai: ['Chai Society', 'Chai', 'Arjun'],
    megapet: ['MegaPet', 'MegaPet', 'Lorna'], toolbarn: ['Tool Barn', 'Tool Barn', 'Gus'],
  };
  for (const [id, parts] of Object.entries(SHOPS)) put('shop.' + id, ['name', 'short', 'owner'], parts);

  // town: [big account, short name, owner, its clue]
  const BIG = {
    seaside: ['Pier Pavilion', 'Pavilion', 'Marina', 'Coach parties all arrive at once.'],
    market: ['Corn Exchange', 'Exchange', 'Aldo', 'Forty stalls, one queue for the till.'],
    student: ['Union Bar', 'Union', 'Sol', "It's freshers week. Say no more."],
    retail: ['Megastore', 'Megastore', 'Brenda', 'Thirty tills and a returns desk.'],
  };
  for (const [id, [name, short, owner, clue]] of Object.entries(BIG)) {
    put('big.' + id, ['name', 'short', 'owner'], [name, short, owner]);
    words['clue.big.' + id] = clue;
  }

  const STREETS = {
    seaside: ['Promenade', 'Harbour Street', 'Shell Walk', 'Pier Road'],
    market: ['Sheep Street', 'Market Place', 'Cheapside', 'Corn Lane'],
    student: ['College Road', 'Union Street', 'Library Row', 'Digs Lane'],
    retail: ['Unit Way', 'Trolley Road', 'Bay Drive', 'Outlet Walk'],
  };
  for (const [id, names] of Object.entries(STREETS)) names.forEach((name, row) => { words['street.' + id + '.' + row] = name; });

  put('town', ['high', 'seaside', 'market', 'student', 'retail'],
    ['High Street', 'Seaside', 'Market Town', 'Student Quarter', 'Retail Park']);
  put('town.short', ['high', 'seaside', 'market', 'student', 'retail'],
    ['High St', 'Seaside', 'Market', 'Student', 'Retail']);
  put('town.twist', ['high', 'seaside', 'market', 'student', 'retail'], [
    'A plain fight for the shops.', 'Summer pays more. Winter pays less.', 'Every 6th week is market day.',
    'One-heart shops move out.', 'Chains want new features early.',
  ]);

  Object.assign(words, {
    'town.locked': 'Win {town} to open this.',
    // what wins a town
    'goal.shops': 'Hold {n} {n:shop|shops}', 'goal.shopsTake': 'Hold {n} {n:shop|shops} taking {amount} a week',
    'goal.takings': 'Take {n} a week', 'goal.streets': 'Hold {n} {n:street|streets}',
    'goal.happy': '{n} {n:shop|shops} on 2+ hearts', 'goal.retail': 'Megastore and {n} {n:shop|shops}',
    'goal.for': '{goal} for {weeks} weeks.',
    // where you stand
    'progress.shops': '{n} of {goal} shops', 'progress.takings': '{n} of {goal}', 'progress.streets': '{n} of {goal} streets',
    'progress.happy': '{n} of {goal} happy', 'progress.retail': '{n} of {goal} shops',
    'progress.big': '{progress}, then {shop}', 'progress.weekly': '{progress} a week', 'progress.take': '{progress}, {amount} of {goal}',
    'progress.holding': 'Goal met: {n} of {weeks} weeks.',
    'progress.slip': 'The goal slipped. Get it back.',
    'progress.met': 'Goal met!', 'progress.status': 'Goal met: {n} of {weeks}',
    'welcome.placeGoal': '{rank} of 4 · {progress}',
    'progress.first': 'First, but the goal was never held.',
    'progress.bar': '{goal}: {progress}. {rank} of 4, week {week}. {rival} has {m} {m:shop|shops}.',
    'progress.race': 'Your goal: {goal} for {weeks} weeks.',

    // the twists as they happen
    'notice.summer': 'Summer: shops pay half as much again.',
    'notice.winter': 'Winter: takings are a quarter down.',
    'notice.season.over': 'The season is over. Normal takings.',
    'notice.market': 'Market day: an extra visit, and all chatty.',
    'notice.moving': '{shop} is moving out. Mend it this week.',
    'recap.moved': '{shop} moved out.',
    'move.moving': 'Moving out',
    'moving.verdict': 'Moving out. Mend it this week.',
  });
  PT.strings.add(words);
})(globalThis.PT || (globalThis.PT = {}));
