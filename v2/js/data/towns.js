// The five towns (docs/design/variety.md). Owner: engine builder. The numbers that decide them are in balance.js.
// rows: A, B and C are the three rivals drawn for the town, the digit their hearts, '.' an unsigned shop. The second
// row also holds the big account, which belongs to the rival named in `hero`. extra: the two shops only this town has.
(function (PT) {
  'use strict';
  const town = (goal, hero, extra, ...rows) => Object.freeze({
    goal, hero, extra: Object.freeze(extra), rows: Object.freeze(rows),
  });
  const ORDER = Object.freeze(['high', 'seaside', 'market', 'student', 'retail']);
  const WINS = ['legend', 'independent'];
  // the towns a player may start: the first, and each one after a town already won. all: the test address flag
  function open(meta, all) {
    if (all) return ORDER;
    const won = new Set(meta.towns || []);
    // saves from before the towns: every win there was had been on the High Street
    if ((meta.endings || []).some(e => WINS.includes(e))) won.add(ORDER[0]);
    const list = [ORDER[0]];
    for (let i = 1; i < ORDER.length && won.has(ORDER[i - 1]); i++) list.push(ORDER[i]);
    return list;
  }

  PT.towns = Object.freeze({
    // winning one opens the next
    ORDER, open,
    INFO: Object.freeze({
      high: town('shops', 'A', [], 'A3 A3 A3 .', 'B3 B2 .', '. . C2 C3', 'A1 B3 C2 .'),
      seaside: town('takings', 'A', ['shellshack', 'bigwhip'], 'A3 A3 . .', 'B3 B2 .', '. C3 C2 .', 'B2 A2 C2 .'),
      market: town('streets', 'A', ['barrow', 'loaf'], 'A3 A3 A2 .', 'B3 B3 .', 'C3 C3 . .', 'A2 B2 C2 .'),
      student: town('happy', 'A', ['inkwell', 'chai'], 'A2 A2 A1 .', 'B2 B1 .', '. C2 C1 .', 'A1 B2 C2 .'),
      retail: town('retail', 'B', ['megapet', 'toolbarn'], 'A3 A3 A3 .', 'B3 B3 .', '. . C2 C3', '. B2 C3 .'),
    }),
  });
})(globalThis.PT || (globalThis.PT = {}));
