// PT.icons: owner emblems and badges, hearts, the one tag per shop (canvas), and the DOM icon set (SVG strings).
// Colour is never the only signal: every owner has an emblem, the gold heart has its own rim shape.
(function (PT) {
  'use strict';
  const C = PT.pal.C, OWN = PT.pal.OWN, P = PT.prim, TAU = P.TAU;
  const { box, disc, poly, line, card, ink, shade, tint } = P;

  function emblem(c, owner, x, y, r, col, hole) {
    if (owner === 'titan') poly(c, [x, y - r, x + r, y + r * 0.74, x - r, y + r * 0.74], col);
    else if (owner === 'nimbus') { disc(c, x, y, r * 0.86, col); disc(c, x, y, r * 0.34, hole || OWN.nimbus.c); }
    else if (owner === 'flux') {
      poly(c, [x + r * 0.28, y - r * 1.05, x - r * 0.68, y + r * 0.18, x - r * 0.04, y + r * 0.18,
        x - r * 0.28, y + r * 1.05, x + r * 0.7, y - r * 0.2, x + r * 0.06, y - r * 0.2], col);
    } else if (owner === 'brightline') poly(c, P.starPoints(x, y, r * 1.08, 5, 0.43), col);
    else if (owner === 'stackr') box(c, x - r * 0.78, y - r * 0.78, r * 1.56, r * 1.56, r * 0.16, col);
    else if (owner === 'pockettill') poly(c, [x, y - r * 1.05, x + r * 0.9, y, x, y + r * 1.05, x - r * 0.9, y], col);
    else if (owner === 'orbit') disc(c, x, y, r * 0.68, null, col, r * 0.42);
    else if (owner === 'you') {
      // a plain pennant: with a block under the flag it read as the letter E at badge size
      line(c, [x - r * 0.48, y - r * 0.92, x - r * 0.48, y + r * 0.98], col, r * 0.3);
      poly(c, [x - r * 0.36, y - r, x + r * 0.96, y - r * 0.38, x - r * 0.36, y + r * 0.26], col);
    }
  }
  function badge(c, x, y, r, owner) {
    disc(c, x + 0.6, y + 1.8, r, ink(0.22));
    disc(c, x, y, r, C.paper);
    disc(c, x, y, r - 1.6, OWN[owner].c);
    emblem(c, owner, x, y + (owner === 'titan' ? 0.5 : 0), (r - 1.6) * 0.66, C.paper, OWN[owner].c);
  }
  function heartPath(c, x, y, s) {
    const w = s / 2;
    c.moveTo(x, y + w * 0.95);
    c.bezierCurveTo(x - w * 1.5, y - w * 0.02, x - w * 0.86, y - w * 1.22, x, y - w * 0.4);
    c.bezierCurveTo(x + w * 0.86, y - w * 1.22, x + w * 1.5, y - w * 0.02, x, y + w * 0.95);
    c.closePath();
  }
  function heart(c, x, y, s, fill, rim) {
    if (s <= 0) return;
    c.beginPath(); heartPath(c, x, y, s); c.fillStyle = fill; c.fill();
    if (rim) { c.lineWidth = 1.2; c.strokeStyle = rim; c.lineJoin = 'round'; c.stroke(); }
    disc(c, x - s * 0.2, y - s * 0.16, s * 0.11, 'rgba(255,255,255,0.75)');
  }
  // The gold heart is a different shape (rimmed, with an inner line), not only a different colour.
  function goldHeart(c, x, y, s) {
    if (s <= 1) return;
    heart(c, x, y, s + 1, C.gold, shade(C.gold, 0.6));
    c.beginPath(); heartPath(c, x, y - 0.1, s * 0.46); c.strokeStyle = C.paper; c.lineWidth = 1; c.stroke();
  }
  // Two halves falling apart: a heart lost. u 0..1
  function brokenHeart(c, x, y, s, u) {
    const a = 1 - u;
    if (a <= 0) return;
    c.save(); c.globalAlpha = Math.min(1, a * 1.6);
    for (const side of [-1, 1]) {
      c.save();
      c.translate(x + side * (1 + u * 9), y + u * u * 22);
      c.rotate(side * u * 1.2);
      c.beginPath(); c.rect(side < 0 ? -s : 0, -s, s, s * 2); c.clip();
      heart(c, 0, 0, s, C.bad, shade(C.bad, 0.4));
      line(c, [0, -s * 0.2, side * -s * 0.12, 0, side * s * 0.08, s * 0.18, 0, s * 0.45], C.paper, 1.2);
      c.restore();
    }
    c.restore();
  }
  // Where heart n (0-based) sits in the pill that starts at x.
  const heartSlot = (x, s, n) => x + 2.5 + (s + 1.2) * (n + 0.5);
  // n red hearts plus an optional gold one (gold = 0..1.25 scale for the pop-on). pop = scale of the newest red heart.
  function hearts(c, x, y, n, gold, s, pop) {
    const total = n + (gold > 0 ? 1 : 0), w = total * (s + 1.2) + 5;
    if (!total) return;
    card(c, x, y - s * 0.86, w, s * 1.72, s, C.card, 1.1);
    for (let i = 0; i < total; i++) {
      const hx = heartSlot(x, s, i);
      if (i < n) heart(c, hx, y + 0.4, s * (i === n - 1 && pop !== undefined ? pop : 1), C.bad);
      else goldHeart(c, hx, y + 0.4, s * P.clamp(gold, 0, 1.25));
    }
  }
  function featureIcon(c, f, x, y, s, col) {
    if (f === 'offline') {
      box(c, x - s * 0.82, y - s * 0.46, s * 1.46, s * 0.92, 1.2, col);
      box(c, x + s * 0.66, y - s * 0.2, s * 0.22, s * 0.4, 0.5, col);
      poly(c, [x + s * 0.05, y - s * 0.38, x - s * 0.36, y + s * 0.08, x - s * 0.06, y + s * 0.08, x - s * 0.2, y + s * 0.38,
        x + s * 0.24, y - s * 0.1, x - s * 0.03, y - s * 0.1], C.sun);
    } else if (f === 'stock') {
      box(c, x - s * 0.76, y - s * 0.02, s * 0.7, s * 0.7, 1, col);
      box(c, x + s * 0.06, y - s * 0.02, s * 0.7, s * 0.7, 1, col);
      box(c, x - s * 0.35, y - s * 0.8, s * 0.7, s * 0.7, 1, col);
    } else if (f === 'bookings') {
      box(c, x - s * 0.72, y - s * 0.62, s * 1.44, s * 1.36, 1.5, col);
      box(c, x - s * 0.52, y - s * 0.18, s * 1.04, s * 0.72, 0.5, C.card);
      box(c, x + s * 0.02, y + s * 0.06, s * 0.34, s * 0.3, 0.5, col);
    } else {
      c.strokeStyle = col; c.lineCap = 'round'; c.lineWidth = s * 0.2;
      for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(x - s * 0.62, y, s * (0.42 + i * 0.4), -0.85, 0.85); c.stroke(); }
      disc(c, x - s * 0.55, y, s * 0.17, col);
    }
  }
  function shieldPath(c, x, y, s) {
    c.moveTo(x, y - s); c.lineTo(x + s * 0.86, y - s * 0.62); c.quadraticCurveTo(x + s * 0.9, y + s * 0.5, x, y + s);
    c.quadraticCurveTo(x - s * 0.9, y + s * 0.5, x - s * 0.86, y - s * 0.62); c.closePath();
  }
  function shield(c, x, y, s) {
    if (s <= 0) return;
    c.beginPath(); shieldPath(c, x + 0.8, y + 1.8, s); c.fillStyle = ink(0.22); c.fill();
    c.beginPath(); shieldPath(c, x, y, s); c.fillStyle = C.you; c.fill(); c.strokeStyle = C.paper; c.lineWidth = 1.8; c.stroke();
    line(c, [x - s * 0.38, y - s * 0.02, x - s * 0.08, y + s * 0.28, x + s * 0.42, y - s * 0.3], C.paper, s * 0.24);
  }
  function padlock(c, x, y) {
    c.beginPath(); c.arc(x, y - 1.5, 2.8, Math.PI, TAU); c.strokeStyle = C.ink; c.lineWidth = 1.6; c.stroke();
    box(c, x - 4, y - 1.5, 8, 6.6, 1.5, C.ink);
    disc(c, x, y + 1.4, 1.1, C.paper);
  }
  // One mark per shop, bottom right. bob in px.
  // kind: ready | cut (half price wins it) | short | locked | need:<feature> | shut | court | held
  function tag(c, kind, x, y, bob, pips) {
    if (kind === 'ready') {
      const yy = y + bob;
      box(c, x - 10, yy - 7, 21, 15, 7, ink(0.22));
      poly(c, [x - 5, yy + 4, x - 8, yy + 10, x + 1, yy + 5], C.sun);
      card(c, x - 11, yy - 9, 21, 15, 7, C.sun, 0);
      box(c, x - 11, yy - 9, 21, 15, 7, null, shade(C.gold, 0.45), 0.9);
      for (let i = -1; i < 2; i++) disc(c, x - 0.5 + i * 4.8, yy - 1.5, 1.6, C.ink);
    } else if (kind === 'cut') {
      // a percent sign: two dots and a stroke, the usual sign for money off
      card(c, x - 10, y - 9.5, 20, 19, 9.5, C.sun, 1.2);
      line(c, [x - 4, y + 4.6, x + 4, y - 4.6], C.ink, 1.8);
      disc(c, x - 3.6, y - 3.2, 2.2, C.ink);
      disc(c, x + 3.6, y + 3.2, 2.2, C.ink);
    } else if (kind === 'short') {
      card(c, x - 14, y - 8.5, 27, 17, 8.5, C.card, 1.2);
      box(c, x - 14, y - 8.5, 27, 17, 8.5, null, ink(0.35), 0.9);
      padlock(c, x - 6.5, y);
    } else if (kind === 'locked') {
      card(c, x - 9.5, y - 9.5, 19, 19, 9.5, C.card, 1.2);
      padlock(c, x, y);
    } else if (kind === 'court') {
      card(c, x - 16, y - 7.5, 30, 15, 7.5, C.card, 1.2);
      for (let i = 0; i < 3; i++) disc(c, x - 9.5 + i * 8.4, y, 3, i < pips ? C.gold : C.line, shade(C.gold, 0.55), 1);
    } else if (kind === 'held') {
      shield(c, x, y - 0.5, 9.5);
    } else if (kind === 'sealed') {
      // under contract: your colour, with a white padlock
      card(c, x - 9.5, y - 9.5, 19, 19, 6, C.you, 1.2);
      c.beginPath(); c.arc(x, y - 1.8, 3, Math.PI, TAU); c.strokeStyle = C.paper; c.lineWidth = 1.7; c.stroke();
      box(c, x - 4.4, y - 1.8, 8.8, 7, 1.5, C.paper);
      disc(c, x, y + 1.4, 1.2, C.you);
    } else if (kind === 'knock') {
      // they are asking to join: a speech bubble in your colour with a plus
      const yy = y + bob;
      poly(c, [x - 5, yy + 4, x - 8, yy + 10, x + 1, yy + 5], C.you);
      card(c, x - 11, yy - 9, 21, 16, 7, C.you, 0);
      line(c, [x - 4.5, yy - 1, x + 3.5, yy - 1], C.paper, 2.4);
      line(c, [x - 0.5, yy - 5, x - 0.5, yy + 3], C.paper, 2.4);
    } else if (kind === 'shut') {
      card(c, x - 9.5, y - 9.5, 19, 19, 6, C.card, 1.2);
      box(c, x - 6.5, y - 6.5, 13, 2.4, 0.8, C.ink);
      for (let i = 1; i < 4; i++) box(c, x - 6, y - 5.5 + i * 3.1, 12, 2.1, 0.5, C.muted);
    } else if (kind && kind.indexOf('need:') === 0) {
      card(c, x - 9.5, y - 9.5, 19, 19, 6, tint(C.sun, 0.7), 1.2);
      box(c, x - 9.5, y - 9.5, 19, 19, 6, null, ink(0.35), 0.9);
      featureIcon(c, kind.slice(5), x, y, 6.6, C.ink);
    }
  }

  // ---- DOM icons: one inline SVG set, 24px grid, 2px stroke ----
  const ICONS = {
    menu: 'M4 7h16M4 12h16M4 17h16', close: 'M6 6l12 12M18 6 6 18', back: 'M15 5l-7 7 7 7',
    hq: 'M4 21V9l8-5 8 5v12zM10 21v-6h4v6M8 11h.01M16 11h.01',
    pay: 'M3 6h18v12H3zM3 10h18M7 15h4', account: 'M3 10l9-6 9 6zM6 10v8M10 10v8M14 10v8M18 10v8M3 21h18',
    lend: 'M3 7h18v10H3zM12 14.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM6 10v4M18 10v4',
    grow: 'M4 20h16M7 20v-6M12 20v-9M17 20V7M5 9l5-4 3 3 6-5M15 3h4v4',
    brand: 'M3 10v4h3l8 5V5l-8 5zM17.5 9a4 4 0 0 1 0 6M8 14.5 9.5 20',
    demo: 'M4 4h16v12H4zM9 20h6M12 16v4M10 7.5l5 2.5-5 2.5z',
    money: 'M15 8.5c-.6-1-1.6-1.5-2.7-1.3-1.5.2-2.3 1.5-2 3 .6 2.8.4 4.6-1.3 6.3h6.5M8.5 12.6h5',
    race: 'M6 21V3M6 4h12l-3 4 3 4H6', end: 'M5 12h14M13 6l6 6-6 6',
    drops: 'M12 3l8 3v5c0 5-3.4 8.4-8 10-4.6-1.6-8-5-8-10V6zM8.5 12l2.5 2.5 4.5-5',
    price: 'M3 11V4a1 1 0 0 1 1-1h7l10 10-8 8zM8 8h.01',
    people: 'M12 12a4.2 4.2 0 1 0 0-8.4 4.2 4.2 0 0 0 0 8.4zM4.5 21c.8-4.6 3.8-6.6 7.5-6.6s6.7 2 7.5 6.6',
    next: 'M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4',
    sound: 'M4 9h4l5-4v14l-5-4H4zM16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11',
    mute: 'M4 9h4l5-4v14l-5-4H4zM16 9.5l5 5M21 9.5l-5 5',
    undo: 'M8 5 4 9l4 4M4 9h10a6 6 0 0 1 0 12h-3', lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3',
    flag: 'M6 21V3M6 4h12l-3 4 3 4H6', help: 'M9 9a3 3 0 1 1 4.6 2.5c-1 .7-1.6 1.3-1.6 2.5M12 18h.01',
    gear: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 3v3M12 18v3M3 12h3M18 12h3'
      + 'M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1',
    offline: 'M3 8h15v8H3zM21 10.5v3M11 9.5 8.5 12h3L9 14.5', stock: 'M4 13h7v7H4zM13 13h7v7h-7zM8.5 4h7v7h-7z',
    bookings: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M14 15h2',
    tap: 'M7 8a6 6 0 0 1 0 8M11 5.5a10 10 0 0 1 0 13M15 3a14 14 0 0 1 0 18M3.5 12h.01',
    plus: 'M12 5v14M5 12h14', star: 'M12 3l2.7 5.6 6.1.8-4.5 4.2 1.2 6-5.5-3-5.5 3 1.2-6L3.2 9.4l6.1-.8z',
    coin: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9z',
    shield: 'M12 3l8 3v5c0 5-3.4 8.4-8 10-4.6-1.6-8-5-8-10V6z',
    share: 'M12 15V3M7.5 7 12 3l4.5 4M5 11v9h14v-9', check: 'M4.5 12.5l5 5 10-11',
  };
  function svg(name, size) {
    const extra = name === 'money' ? '<circle cx="12" cy="12" r="9.5"/>' : '';
    return '<svg class="ico" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" aria-hidden="true" fill="none"'
      + ' stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'
      + extra + '<path d="' + (ICONS[name] || '') + '"/></svg>';
  }
  const MARKS = {
    titan: '<path d="M12 6l6.2 11H5.8z"/>', nimbus: '<circle cx="12" cy="12" r="5.4"/>',
    flux: '<path d="M13.8 4 7.6 13h4l-1.6 7 6.4-9.6h-4z"/>',
    you: '<path d="M7.6 5h2v14h-2zM9.6 5.2 18 9.2l-8.4 4z"/>',
    brightline: '<path d="M12 5.4l1.9 4.2 4.5.5-3.4 3 1 4.5-4-2.3-4 2.3 1-4.5-3.4-3 4.5-.5z"/>',
    stackr: '<path d="M7 7h10v10H7z"/>', pockettill: '<path d="M12 4.8 18 12l-6 7.2L6 12z"/>',
    orbit: '<path d="M12 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12zm0 3.4a2.6 2.6 0 1 1 0 5.2 2.6 2.6 0 0 1 0-5.2z" fill-rule="evenodd"/>',
  };
  function badgeSVG(owner, size) {
    const o = OWN[owner] || OWN.none;
    return '<svg class="badge" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" role="img" aria-label="' + o.name + '">'
      + '<circle cx="12" cy="12" r="11.5" fill="' + o.c + '"/><g fill="' + C.paper + '">' + (MARKS[owner] || '') + '</g></svg>';
  }
  function heartSVG(size, gold) {
    return '<svg class="heart" width="' + size + '" height="' + size + '" viewBox="0 0 16 16" role="img" aria-label="'
      + (gold ? 'Gold heart' : 'Heart') + '"><path d="M8 14.4C1.6 10 .6 6.9 1.6 4.6 2.9 1.6 6.6 1.7 8 4.6c1.4-2.9 5.1-3 6.4 0'
      + ' 1 2.3 0 5.4-6.4 9.8z" fill="' + (gold ? C.gold : C.bad) + '"'
      + (gold ? ' stroke="' + shade(C.gold, 0.6) + '" stroke-width="1.4"' : '') + '/>'
      + (gold ? '<path d="M8 10.6C5.4 8.8 4.9 7.6 5.3 6.6c.6-1.2 2.1-1.1 2.7.1.6-1.2 2.1-1.3 2.7-.1.4 1-.1 2.2-2.7 4z"'
        + ' fill="none" stroke="' + C.paper + '" stroke-width="1"/>' : '') + '</svg>';
  }
  PT.icons = Object.freeze({
    emblem, badge, heart, goldHeart, brokenHeart, hearts, heartSlot, featureIcon, shield, padlock, tag, svg, badgeSVG, heartSVG,
    names: Object.freeze(Object.keys(ICONS)),
  });
})(globalThis.PT || (globalThis.PT = {}));
