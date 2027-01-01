// Numbers and words as the player reads them. British English, whole pounds with separators. Pure.
// Also holds the string table: js/data/text/* fill it, everything else reads it through PT.t (ARCHITECTURE 7).
(function (PT) {
  'use strict';
  const MINUS = '−';
  const group = n => String(Math.abs(Math.round(n))).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const sign = n => (Math.round(n) < 0 ? MINUS : '');
  const plus = n => (Math.round(n) > 0 ? '+' : sign(n));
  const ENDS = ['th', 'st', 'nd', 'rd'];
  PT.VERSION = '2.0.1';
  PT.STAMP = '© 2026 Richard Pell-Nolan · POStown';
  PT.fmt = Object.freeze({
    int: n => sign(n) + group(n),
    money: n => sign(n) + '£' + group(n),
    delta: n => plus(n) + group(n),
    moneyDelta: n => plus(n) + '£' + group(n),
    pct: (n, dp = 0) => n.toFixed(dp) + '%',
    plural: (n, one, many) => `${n} ${n === 1 ? one : (many || one + 's')}`,
    ordinal: n => n + (ENDS[(n % 100 - 20) % 10] || ENDS[n % 100] || ENDS[0]),
  });

  const table = new Map(), missing = new Set();
  // {name} takes params.name. {n:one|many} picks a word by whether params.n is 1. Nothing else.
  const fill = (text, params) => text.replace(/\{(\w+)(?::([^{}|]*)\|([^{}|]*))?\}/g, (all, name, one, many) => {
    if (!params || params[name] === undefined || params[name] === null) return all;
    if (one !== undefined) return Number(params[name]) === 1 ? one : many;
    return String(params[name]);
  });
  PT.strings = Object.freeze({
    add(map) { for (const [key, text] of Object.entries(map)) table.set(key, text); },
    has: key => table.has(key),
    keys: () => [...table.keys()],
    missing: () => [...missing],
  });
  PT.t = (key, params) => {
    if (!table.has(key)) { missing.add(key); return key; }
    const text = fill(table.get(key), params);
    // with a mouse the instructions say click; 'Tap to Pay' and a card's tap stay as they are
    return PT.mouse ? text.replace(/\bTap (?=(?:it|a|one|the|to fight)\b)/g, 'Click ') : text;
  };
})(globalThis.PT || (globalThis.PT = {}));
