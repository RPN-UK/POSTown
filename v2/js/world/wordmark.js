// PT.wordmark: the POStown shop sign (an SVG string, built from the palette) and the paper grain tile.
(function (PT) {
  'use strict';
  const C = PT.pal.C, TITAN = PT.pal.OWN.titan.c, P = PT.prim;
  const p = (d, fill, extra) => '<path d="' + d + '" fill="' + fill + '"' + (extra || '') + '/>';
  const POS = 'M17 47V14h11a9.5 9.5 0 0 1 0 19H17M58 14a15 16.5 0 1 0 .1 0M103 18c-3-3-7-4-11-4-6 0-10.5 3.500-10.5 8.5'
    + ' 0 12 23 6 23 16.5 0 5-5 8.5-12 8.500-5 0-9-1.500-12-4.500';
  const TOWN = 'M120 19v21c0 4.500 2.500 7 8 7M114 27h13M147 26a10.500 10.500 0 1 0 .1 0M165 27l6 20 8-15 8 15 6-20'
    + 'M206 47V27M206 33c2-4.500 6-7 10-7 6 0 9 4 9 10v11';

  function markup() {
    const letters = (d, col, extra) => p(d, 'none', ' stroke="' + col + '"' + (extra || ''));
    return '<svg class="wordmark" viewBox="0 0 260 84" role="img" aria-label="POStown">'
      + '<rect x="3" y="12" width="254" height="69" rx="17" fill="' + C.ink + '" opacity=".22"/>'
      + '<rect x="3" y="10" width="254" height="69" rx="17" fill="' + C.you + '" stroke="' + C.paper + '" stroke-width="3"/>'
      + p('M18 4h224l8 17H10z', C.paper)
      + p('M41 4h28l1 17H38zM97 4h28v17H97zM153 4h28l1 17h-29zM209 4h28l5 17h-30z', TITAN)
      + p('M10 21a14 9 0 0 0 28 0zM66 21a15.500 9 0 0 0 31 0zM125 21a14 9 0 0 0 28 0zM182 21a15 9 0 0 0 30 0z', C.paper)
      + p('M38 21a14 9 0 0 0 28 0zM97 21a14 9 0 0 0 28 0zM153 21a14.500 9 0 0 0 29 0zM212 21a15 9 0 0 0 30 0z', TITAN)
      + '<g fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="8"><g transform="translate(9,19)">'
      + '<g opacity=".25" transform="translate(0,3)">' + letters(POS, C.ink) + letters(TOWN, C.ink) + '</g>'
      + letters(POS, C.sun) + letters(TOWN, C.paper) + '</g></g></svg>';
  }

  // A 160px tile of flecks, laid over the town and (through --grain) over the app's surfaces.
  let tile = null;
  function grainTile() {
    if (tile || !globalThis.document) return tile;
    tile = document.createElement('canvas');
    tile.width = tile.height = 160;
    const x = tile.getContext('2d'), r = P.rng(7);
    for (let i = 0; i < 1500; i++) {
      x.fillStyle = r() < 0.5 ? P.ink(0.045) : 'rgba(255,255,255,0.16)';
      x.fillRect(r() * 160, r() * 160, 1, 1 + (r() < 0.12));
    }
    return tile;
  }
  function grain() {
    const t = grainTile();
    return t ? t.toDataURL('image/png') : '';
  }
  // Morning light from the top left, a little dusk bottom right, then the paper grain.
  // Under source-atop it warms a sprite without painting round it.
  function warmth(c, w, h, x, y) {
    const g = c.createLinearGradient(-(x || 0), -(y || 0), w - (x || 0), h - (y || 0));
    g.addColorStop(0, 'rgba(255,224,138,0.17)'); g.addColorStop(0.55, 'rgba(255,224,138,0)');
    g.addColorStop(1, 'rgba(58,40,100,0.09)');
    return g;
  }
  function paper(c, x, y, w, h) {
    const t = grainTile();
    if (!t) return;
    c.fillStyle = c.createPattern(t, 'repeat');
    c.fillRect(x, y, w, h);
  }
  PT.wordmark = Object.freeze({ markup, grain, warmth, paper });
})(globalThis.PT || (globalThis.PT = {}));
