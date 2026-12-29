// Canvas colours (ART.md section 2). Owner: world. With css/app.css the only place for hex colours.
// Lifted from docs/design/art-final.html.
(function (PT) {
  'use strict';
  const C = {
    ink: '#24202E', paper: '#FFF8EC', card: '#FFFDF7', muted: '#625B70', line: '#D9CFBD', grass: '#8FCB6B',
    pave: '#E8DFCC', road: '#5A5F73', you: '#00796B', sun: '#FFC53D', gold: '#E8B33B', good: '#1E7A45',
    bad: '#B93227', warn: '#8A5300', neutral: '#B7AFA0', glass: '#BFE3EE', lamp: '#FFE08A',
    walls: ['#F6E7C8', '#C8775A', '#BFD3C1', '#C5CFE0'], roofs: ['#A5503B', '#5E6C8F', '#6E7F5C'],
    skin: ['#F2C9A5', '#C98B66', '#8A5A3C'], hair: ['#2E2420', '#8A5A2B', '#D9B26F', '#9A9AA3'],
    leaf: '#3F7F52', sky: '#BFE3EE', dawn: '#FFE9C2',
    // the ground of each town (js/data/towns.js): grass, sand, cobbles, campus lawn, tarmac
    ground: { high: '#8FCB6B', seaside: '#F0D999', market: '#CDB99A', student: '#A8CF8E', retail: '#B9C0CC' },
  };
  // owner: colour AND awning pattern AND emblem, so it survives greyscale
  const OWN = {
    you: { c: C.you, pat: 'stripe', name: 'You' },
    titan: { c: '#C0364A', pat: 'band', name: 'Mammoth' },
    nimbus: { c: '#F08C1A', pat: 'dots', name: 'Drizzle' },
    flux: { c: '#B8347C', pat: 'slash', name: 'Zapwell' },
    brightline: { c: '#6F4FA8', pat: 'pin', name: 'Brightline' },
    stackr: { c: '#2A63BF', pat: 'check', name: 'Stackr' },
    pockettill: { c: '#5E7A1F', pat: 'zig', name: 'PocketTill' },
    orbit: { c: '#8A5A3B', pat: 'ring', name: 'Orbit' },
    none: { c: C.neutral, pat: 'faded', name: 'Unsigned' },
  };
  const TEAM = { jack: '#D9661F', mia: '#0E8FA8', omar: '#3D8B40', dan: '#4A5578' };
  PT.pal = Object.freeze({ C, OWN, TEAM });
})(globalThis.PT || (globalThis.PT = {}));
