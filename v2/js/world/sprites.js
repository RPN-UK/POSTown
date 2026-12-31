// PT.sprites: the shop tile. Static body (plot, walls, roof, sign, window, door) is cached by view.js;
// the live layer (awning, shutter, flag, hanging sign, queue) and the marks are drawn every frame.
// s is a ShopView: {i, owner, hearts, gold, busy, hero, trade, wall, roof, roofC, added, shutter, tag, short, pips}.
(function (PT) {
  'use strict';
  const C = PT.pal.C, OWN = PT.pal.OWN, P = PT.prim, I = PT.icons, H = PT.people, B = PT.buildings, G = PT.glyphs;
  const { box, disc, line, poly, card, ink, lit, shade, tint, mix, clamp, vgrad } = P;
  const STREET = ['stone', 'plaster', 'panel', 'brick'];
  const street = i => STREET[i >> 2] || 'plaster';

  // The plot: the owner's tint and border make the town a scoreboard.
  function lot(c, b, owner, lift) {
    const o = OWN[owner] || OWN.none, none = owner === 'none';
    card(c, b.x, b.y, b.w, b.h, 10, none ? tint(C.neutral, 0.55) : tint(o.c, owner === 'you' ? 0.56 : 0.70), 2.4 + lift);
    const py = b.y + b.h * 0.80;
    box(c, b.x + 2, py, b.w - 4, b.y + b.h - py - 2, 7, C.pave);
    line(c, [b.x + 6, py + 0.5, b.x + b.w - 6, py + 0.5], ink(0.10), 1);
    box(c, b.x + 0.8, b.y + 0.8, b.w - 1.6, b.h - 1.6, 9.4, null, none ? shade(C.line, 0.15) : o.c,
      none ? 1.4 : owner === 'you' ? 2.4 : 1.8);
  }

  function shopWindow(c, g, s, x, y, w, h) {
    const own = OWN[s.owner] || OWN.none, look = H.lookOf(s.id || s.i);
    if (w < 6 || h < 6) return;
    box(c, x - 2, y - 2, w + 4, h + 4, 3, C.paper, ink(0.45), 0.9);
    box(c, x, y, w, h, 1.5, vgrad(c, y, y + h, mix(C.road, C.glass, 0.45), mix(C.dawn, C.sun, 0.35)));
    c.save(); c.beginPath(); P.path(c, x, y, w, h, 1.5); c.clip();
    P.glow(c, x + w * 0.62, y + h * 0.2, h * 0.9, '255,224,138', 0.75);
    const shelf = y + h * 0.44;
    line(c, [x + w * 0.5, shelf, x + w, shelf], ink(0.3), 1);
    const goods = [C.sun, C.paper, C.walls[1], C.walls[2], C.roofs[1]];
    for (let i = 0; i < 4; i++) {
      const gh = h * (0.14 + ((i + s.i) % 3) * 0.05);
      box(c, x + w * (0.55 + i * 0.11), shelf - gh, w * 0.07, gh, 1, goods[(i + s.i) % 5]);
    }
    const r = clamp(h * 0.2, 2.6, 6.4);
    H.keeper(c, x + w * 0.3, y + h * 0.36, r, look, s.glad || (s.hearts >= 2 && s.owner !== 'none') ? 1 : -1);
    box(c, x, y + h * 0.72, w, h * 0.28, 0, mix(C.walls[1], C.ink, 0.22));
    line(c, [x, y + h * 0.72, x + w, y + h * 0.72], lit(0.45), 1);
    const tx = x + w * 0.66, tw = w * 0.27, th = h * 0.36;
    if (s.owner === 'none') {
      // an old rented till and a curled paper receipt
      box(c, tx + 1, y + h * 0.5, tw - 2, h * 0.22, 1, C.neutral, ink(0.6), 0.7);
      line(c, [tx + tw * 0.5, y + h * 0.5, tx + tw * 0.62, y + h * 0.3, tx + tw * 0.3, y + h * 0.24], C.paper, 2.2);
    } else {
      line(c, [tx + tw / 2, y + h * 0.66, tx + tw / 2, y + h * 0.74], C.ink, 1.6);
      box(c, tx, y + h * 0.66 - th, tw, th, 1.2, C.ink);
      box(c, tx + 1.2, y + h * 0.66 - th + 1.2, tw - 2.4, th - 2.4, 0.6, tint(own.c, 0.12));
      if (g.tall) I.emblem(c, s.owner, tx + tw / 2, y + h * 0.66 - th / 2, th * 0.26, C.paper, own.c);
    }
    poly(c, [x + w * 0.10, y, x + w * 0.24, y, x + w * 0.02, y + h, x - w * 0.12, y + h], lit(0.26));
    poly(c, [x + w * 0.30, y, x + w * 0.35, y, x + w * 0.13, y + h, x + w * 0.08, y + h], lit(0.2));
    c.restore();
  }
  function signPlate(c, g, s) {
    const sw = clamp(g.bw * 0.42, 22, 42), sh = clamp(g.signH, 10, 19), cx = g.bx + g.bw / 2, cy = g.signY + g.signH / 2 + 0.5;
    const none = s.owner === 'none', oc = (OWN[s.owner] || OWN.none).c, fy = g.signY - 0.5, fh = g.signH + 1;
    box(c, g.bx + 1.5, fy, g.bw - 3, fh, 2, none ? tint(C.neutral, 0.4) : tint(oc, 0.66), ink(0.3), 0.8);
    line(c, [g.bx + 3, fy + fh - 1.6, g.bx + g.bw - 3, fy + fh - 1.6], none ? C.neutral : oc, 1.4);
    card(c, cx - sw / 2, cy - sh / 2, sw, sh, 5, C.card, 1.2);
    box(c, cx - sw / 2, cy - sh / 2, sw, sh, 5, null, ink(0.4), 0.9);
    G.trade(c, s.trade, cx, cy, Math.min(sh * 0.92, 15));
  }
  function doorway(c, g, s, wall) {
    const x = g.bx, w = g.bw, dx = x + w * 0.70, dw = w * 0.245, dy = g.frontY - 2, dh = g.baseY - dy;
    const door = s.owner === 'none' ? shade(C.neutral, 0.25) : shade(OWN[s.owner].c, 0.18);
    box(c, dx - 1.5, dy - 1.5, dw + 3, dh + 1.5, 3, C.paper, ink(0.45), 0.9);
    box(c, dx, dy, dw, dh, 2, door);
    box(c, dx + 2.2, dy + 2.4, dw - 4.4, dh * 0.44, 1.5, vgrad(c, dy, dy + dh * 0.5, C.glass, mix(C.glass, C.road, 0.4)));
    disc(c, dx + dw - 3, dy + dh * 0.66, 1.2, C.sun);
    box(c, dx - 3, g.baseY - 0.8, dw + 6, 3, 1.2, C.line, ink(0.3), 0.7);
    box(c, x, g.baseY - 2.4, w * 0.68, 2.4, 0, shade(wall, 0.34));
  }
  function frontage(c, g, s) {
    const x = g.bx, w = g.bw, kind = street(s.i);
    if (kind === 'brick' && !g.compact) {
      box(c, x + w * 0.06, g.baseY - 3.2, w * 0.58, 4.4, 1.5, shade(C.roofs[0], 0.18), ink(0.4), 0.7);
      for (let i = 0; i < 7; i++) {
        const fx = x + w * 0.1 + i * w * 0.082;
        disc(c, fx, g.baseY - 3.6 - (i % 2), 2.2, mix(C.grass, C.leaf, 0.6));
        disc(c, fx + 0.4, g.baseY - 4.8 - (i % 2), 1.15, [C.sun, C.paper, C.bad][i % 3]);
      }
    } else if (kind === 'panel' && !g.compact) {
      card(c, x - 2, g.baseY - 3, w * 0.17, 6.5, 1.5, shade(C.walls[0], 0.28), 1);
      for (let i = 0; i < 3; i++) disc(c, x + w * 0.01 + i * w * 0.048, g.baseY - 3.4, 2.1, i % 2 ? C.sun : OWN.nimbus.c);
    } else if (kind === 'stone') {
      box(c, x - 1, g.baseY - 4, 4, 5, 1, C.road); disc(c, x + 1, g.baseY - 6.5, 3.4, C.leaf); disc(c, x, g.baseY - 7.6, 1.5, C.grass);
    }
  }
  // Everything that does not move.
  function shopStatic(c, b, s) {
    if (s.hero) return hotelStatic(c, b, s);
    const g = B.geo(b), kind = street(s.i);
    if (s.vacant) {
      PT.plots.vacant(c, b, s);
      return g;
    }
    let wall = tint(C.walls[s.wall] || C.walls[0], s.wall === 1 ? 0.14 : 0.04);
    if (kind === 'stone') wall = mix(wall, C.neutral, 0.22);
    const x = g.bx, w = g.bw, top = g.wallY, h = g.baseY - g.wallY;
    poly(c, [x + w * 0.2, g.baseY, x + w + g.sd, g.baseY - g.sd * 0.5, x + w + g.sd + 5, g.baseY - 1,
      x + w + g.sd + 5, g.baseY + 3.5, x + 4, g.baseY + 3.5], ink(0.17));
    poly(c, [x + w - 1, top, x + w + g.sd, top + g.sd * 0.6, x + w + g.sd, g.baseY - g.sd * 0.5, x + w - 1, g.baseY],
      shade(wall, 0.3), ink(0.45), 1);
    if (!g.compact) box(c, x + w + g.sd * 0.2, top + h * 0.38, g.sd * 0.55, h * 0.24, 1, shade(C.glass, 0.35), C.paper, 0.8);
    box(c, x, top, w, h, 1.5, vgrad(c, top, g.baseY, tint(wall, 0.08), shade(wall, 0.08)));
    B.wallTexture(c, kind, x, top, w, h);
    box(c, x, top, w, h, 1.5, null, ink(0.45), 1);
    box(c, x, top, w, 2.6, 0, ink(0.16));
    B.roof(c, s.roof, g, C.roofs[s.roofC] || C.roofs[0]);
    box(c, x - 2.5, g.wallY - 0.8, w + 5, 3, 1.2, tint(wall, 0.55), ink(0.4), 0.8);
    if (g.tall) {
      const uh = g.signY - g.upperY - 9, brick = kind === 'brick';
      B.upperWindow(c, x + w * 0.13, g.upperY + 3.5, w * 0.23, uh, s.i % 2 === 0, brick);
      B.upperWindow(c, x + w * 0.64, g.upperY + 3.5, w * 0.23, uh, s.i % 3 === 1, brick);
    }
    signPlate(c, g, s);
    shopWindow(c, g, s, x + w * 0.065, g.frontY, w * 0.565, g.baseY - 3 - g.frontY);
    doorway(c, g, s, wall);
    frontage(c, g, s);
    return g;
  }
  // The big account: more storeys, gold trim, canopy, grand door.
  function hotelStatic(c, b, s) {
    const g = B.geo(b), own = OWN[s.owner] || OWN.titan, x = g.bx - 1, w = g.bw + 2;
    const top = b.y + b.h * (g.compact ? 0.16 : 0.17), h = g.baseY - top, wall = tint(C.walls[0], 0.3);
    const eaves = b.y + b.h * 0.055;
    poly(c, [x + w - 1, top + 1, x + w + g.sd, top + g.sd * 0.7, x + w + g.sd, g.baseY - g.sd * 0.5, x + w - 1, g.baseY],
      shade(wall, 0.26), ink(0.45), 1);
    poly(c, [x + w * 0.2, g.baseY, x + w + g.sd + 5, g.baseY - 2, x + w + g.sd + 5, g.baseY + 3.5, x + 4, g.baseY + 3.5], ink(0.17));
    box(c, x, top, w, h, 1.5, vgrad(c, top, g.baseY, tint(wall, 0.35), shade(wall, 0.05)), ink(0.45), 1);
    poly(c, [x + 8, eaves, x + w - 8, eaves, x + w + 1, top + 1, x - 1, top + 1], C.roofs[1], ink(0.45), 1);
    line(c, [x + 9, eaves + 1, x + w - 9, eaves + 1], C.gold, 2);
    box(c, x - 2, top - 1, w + 4, 3.2, 1, C.gold, shade(C.gold, 0.5), 0.8);
    if (!g.compact) {
      for (let i = -1; i < 2; i++) {
        if (i === 0 && s.owner === 'you') continue;
        B.star(c, x + w / 2 + i * 10, (eaves + top) / 2 + 0.5, i ? 3 : 3.8);
      }
    }
    const rows = g.compact ? 1 : g.tall ? 3 : 2, ry = top + 5, rh = (g.awnY - 4 - ry) / rows;
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < 5; i++) {
        const wx = x + w * (0.07 + i * 0.185);
        box(c, wx, ry + j * rh, w * 0.11, rh - 3, 2.6, (i + j * 2 + s.i) % 3 ? C.glass : C.lamp, C.paper, 1.3);
        line(c, [wx - 1, ry + j * rh + rh - 2.2, wx + w * 0.11 + 1, ry + j * rh + rh - 2.2], shade(C.line, 0.15), 1.4);
      }
    }
    const dy = g.awnY + 2, dh = g.baseY - dy;
    box(c, x + w * 0.08, dy + 4, w * 0.2, dh - 7, 2, mix(C.road, C.lamp, 0.35), C.paper, 1.3);
    box(c, x + w * 0.72, dy + 4, w * 0.2, dh - 7, 2, mix(C.road, C.lamp, 0.35), C.paper, 1.3);
    box(c, x + w * 0.37, dy, w * 0.26, dh, 7, shade(C.roofs[1], 0.45), C.gold, 1.8);
    P.glow(c, x + w * 0.5, dy + dh * 0.6, dh * 0.7, '255,224,138', 0.9);
    line(c, [x + w * 0.5, dy + 3, x + w * 0.5, g.baseY], C.gold, 1.2);
    poly(c, [x + w * 0.38, g.baseY, x + w * 0.62, g.baseY, x + w * 0.66, g.baseY + 5, x + w * 0.34, g.baseY + 5],
      shade(own.c, 0.12));
    return g;
  }

  // The one thing that says who owns the shop. unroll 0..1.2 drives the flip on a sale.
  function awning(c, g, owner, t, phase, unroll) {
    const o = OWN[owner] || OWN.none, x = g.bx - 3.5, w = g.bw + 7, y = g.awnY, h = g.awnH * unroll, n = 6, sw = w / n;
    // a short tile gets shallower scallops, so the keeper still shows
    const sway = t ? Math.sin(t * 1.5 + phase) * 0.7 : 0, drop = sw * (g.compact ? 0.3 : 0.42) * Math.min(1, unroll);
    if (unroll > 0.02) {
      c.beginPath(); B.awningPath(c, x + 2.5, y + 3.5, w, h, n, sway, drop); c.fillStyle = ink(0.22); c.fill();
      c.beginPath(); B.awningPath(c, x, y, w, h, n, sway, drop); c.fillStyle = o.c; c.fill();
      c.save(); c.beginPath(); B.awningPath(c, x, y, w, h, n, sway, drop); c.clip();
      pattern(c, o, x, y, w, h, h + drop, n, sw);
      box(c, x, y, w, h * 0.34, 0, lit(0.16));
      box(c, x, y + h - 1, w, drop + 2, 0, ink(0.10));
      c.restore();
      c.beginPath(); B.awningPath(c, x, y, w, h, n, sway, drop); c.strokeStyle = shade(o.c, 0.4); c.lineWidth = 0.9; c.stroke();
    }
    box(c, x - 0.5, y - 2.2, w + 1, 3.4, 1.7, shade(o.c, 0.32));
  }
  function pattern(c, o, x, y, w, h, full, n, sw) {
    const paper = C.paper;
    if (o.pat === 'stripe') for (let i = 1; i < n; i += 2) box(c, x + i * sw, y - 1, sw, full + 2, 0, paper);
    else if (o.pat === 'band') box(c, x, y + h * 0.5, w, Math.max(1.8, h * 0.3), 0, paper);
    else if (o.pat === 'dots') for (let i = 0; i < n; i++) disc(c, x + (i + 0.5) * sw, y + h * 0.72, Math.max(1.3, sw * 0.19), paper);
    else if (o.pat === 'slash') {
      for (let i = -1; i < n + 1; i++) line(c, [x + i * sw + 1, y + full + 2, x + i * sw + full + 3, y - 2], paper, 2.6);
    } else if (o.pat === 'pin') {
      for (let i = 1; i < n * 3; i++) line(c, [x + i * w / (n * 3), y, x + i * w / (n * 3), y + full], lit(0.75), 0.8);
    } else if (o.pat === 'check') {
      for (let i = 0; i < n * 2; i++) box(c, x + i * sw / 2, y + (i % 2 ? 0 : h * 0.55), sw / 2, h * 0.55, 0, paper);
    } else if (o.pat === 'zig') {
      const z = [x, y + h];
      for (let i = 1; i <= n * 2; i++) z.push(x + i * sw / 2, y + (i % 2 ? h * 0.25 : h));
      line(c, z, paper, 2);
    } else if (o.pat === 'ring') {
      for (let i = 0; i < n; i++) disc(c, x + (i + 0.5) * sw, y + h * 0.66, Math.max(1.6, sw * 0.2), null, paper, 1.2);
    } else for (let i = 1; i < n; i += 2) box(c, x + i * sw, y - 1, sw, full + 2, 0, tint(o.c, 0.45));
  }
  // your shop on its last heart: still open and lit, but the awning hangs crooked and the heart is cracked
  const unhappy = (s, owner, hearts) => owner === 'you' && hearts === 1 && !s.glad && !s.hero;
  function sagging(c, g, sag, draw) {
    if (!sag) { draw(); return; }
    const x = g.bx - 3.5;
    c.save(); c.translate(x, g.awnY); c.transform(1, 4.5 / (g.bw + 7), 0, 1, 0, 0); c.translate(-x, -g.awnY);
    draw();
    c.restore();
  }
  function crack(c, x, y, s) {
    const cx = I.heartSlot(x, s, 0);
    box(c, x, y - s * 0.86, s + 6.2, s * 1.72, s, null, C.bad, 1.5);
    line(c, [cx + s * 0.04, y - s * 0.3, cx - s * 0.14, y - s * 0.02, cx + s * 0.1, y + s * 0.14, cx - s * 0.02, y + s * 0.46],
      C.paper, 1.6);
  }
  // drop 0..1
  function shutter(c, g, drop) {
    const x = g.bx + g.bw * 0.065 - 1, y = g.frontY - 2, w = g.bw * 0.565 + 2;
    const h = (g.baseY - g.frontY) * clamp(drop, 0, 1.1);
    if (h < 2) return;
    box(c, x - 1.5, y - 3, w + 3, 3.6, 1.5, shade(C.neutral, 0.35), ink(0.5), 0.8);
    box(c, x, y, w, h, 1.5, C.neutral, ink(0.5), 0.9);
    for (let i = 3; i < h - 1; i += 3.2) line(c, [x + 1, y + i, x + w - 1, y + i], shade(C.neutral, 0.3), 0.9);
    box(c, x, y + h - 2.2, w, 2.8, 1, C.muted);
    box(c, x + w / 2 - 3, y + h - 1.4, 6, 1.6, 0.8, C.paper);
  }
  // at = x as a fraction of the body; fall 0..1 drops it off the roof when the shop is lost
  function flag(c, g, t, at, fall) {
    const x = g.bx + g.bw * at, y = g.b.y + 2, w = t ? Math.sin(t * 2.6 + x) * 1.4 : 0;
    const fw = clamp(g.b.w * 0.19, 13, 19), fh = fw * 0.62, foot = g.roofY + (g.wallY - g.roofY) * 0.6;
    c.save();
    if (fall) { c.translate(x, foot); c.rotate(fall * 1.7); c.translate(-x, -foot + fall * fall * 16); c.globalAlpha = 1 - fall; }
    line(c, [x + 0.8, y + 1, x + 0.8, foot], ink(0.3), 1.8);
    line(c, [x, y, x, foot], C.ink, 1.6);
    poly(c, [x, y, x + fw * 0.5, y + 1.5 + w * 0.5, x + fw, y + w, x + fw - 1, y + fh + w, x + fw * 0.5, y + fh + 1.5 + w * 0.5,
      x, y + fh], C.you, C.paper, 1);
    I.emblem(c, 'you', x + fw * 0.46, y + fh * 0.56 + w * 0.6, fh * 0.3, C.paper);
    c.restore();
  }
  // A feature you added: a small hanging sign on the right wall, between the owner badge and the tag. Not a fourth mark.
  const bladeAt = b => { const r = clamp(b.h * 0.085, 5.2, 8); return { x: b.x + b.w - r - 1.5, y: b.y + b.h * 0.53, r }; };
  function bladeSign(c, g, feature, t, scale) {
    const m = bladeAt(g.b), k = scale === undefined ? 1 : scale, r = m.r * k;
    if (k <= 0) return;
    const sw = t ? Math.sin(t * 1.8 + m.x) * 0.5 : 0;
    line(c, [g.bx + g.bw, m.y - m.r - 2, m.x + 1, m.y - m.r - 2], C.ink, 1.3);
    card(c, m.x - r + sw, m.y - r, r * 2, r * 2, r * 0.55, C.card, 1.2);
    box(c, m.x - r + sw, m.y - r, r * 2, r * 2, r * 0.55, null, ink(0.3), 0.8);
    I.featureIcon(c, feature, m.x + sw, m.y, r * 0.68, C.you);
  }
  function queue(c, b, s, t) {
    for (let i = 0; i < 2; i++) {
      const hop = t ? Math.max(0, Math.sin(t * 2.6 + s.i + i * 2)) * 0.9 : 0;
      H.person(c, b.x + b.w * (0.665 - i * 0.135), b.y + b.h * 0.985 - hop, clamp(b.h / 140, 0.46, 0.76),
        { coat: [C.roofs[1], C.walls[1], C.roofs[2]][(s.i + i) % 3], skin: C.skin[(s.i + i) % 3], hair: C.hair[(s.i + i * 3) % 4] }, 0);
    }
  }
  // The moving layer. o = {owner, unroll, wipe: {owner, u}, shutter, blade, flagFall, sway}
  function shopLive(c, b, s, t, o) {
    if (s.vacant) return;
    o = o || {};
    const owner = o.owner || s.owner, unroll = o.unroll === undefined ? 1 : o.unroll;
    let g = B.geo(b);
    if (s.hero) {
      g = Object.assign({}, g, { bx: g.bx + g.bw * 0.27, bw: g.bw * 0.46, awnH: g.awnH * 0.8 });
    }
    const phase = s.i * 1.7, at = o.sway === undefined ? t : o.sway;
    const down = o.shutter === undefined ? s.shutter : o.shutter;
    sagging(c, g, unhappy(s, owner, s.hearts) && !down && unroll === 1, () => awning(c, g, owner, at, phase, unroll));
    if (o.wipe && o.wipe.u > 0) {
      c.save(); c.beginPath(); c.rect(g.bx - 5, g.awnY - 4, (g.bw + 12) * o.wipe.u, g.awnH * 2.6 + 8); c.clip();
      awning(c, g, o.wipe.owner, at, phase, unroll);
      c.restore();
    }
    const full = B.geo(b);
    if (s.hero) {
      for (let i = 0; i < 2; i++) {
        const tx = full.bx + full.bw * (0.31 + i * 0.38);
        box(c, tx - 2.4, full.baseY - 3.4, 4.8, 4.4, 1, C.roofs[0]); disc(c, tx, full.baseY - 6, 3.1, C.leaf);
        disc(c, tx - 1, full.baseY - 7, 1.3, C.grass);
      }
    }
    if (down) shutter(c, full, down);
    const at4 = s.hero ? 0.4 : 0.12;
    if (o.flagFall === undefined && owner === 'you') flag(c, full, t, at4);
    else if (o.flagFall < 1) flag(c, full, t, at4, o.flagFall);
    if (s.added) bladeSign(c, full, s.added, t, o.blade);
    if (s.busy) queue(c, b, s, t);
  }

  const markScale = b => clamp(b.h / 82, 0.8, 1.04);
  function tagAt(b, s) {
    const k = markScale(b), dx = s.tag === 'court' ? 15.5 : s.tag === 'short' ? 15 : 11.5;
    return { x: b.x + b.w - dx * k, y: b.y + b.h - 10 * k, k };
  }
  const badgeAt = b => { const r = clamp(b.h * 0.125, 7.8, 11.5); return { x: b.x + b.w - r - 0.5, y: b.y + r + 0.5, r }; };
  // hearts are the game's one unit, so they do not shrink with the other marks: a gold one must be told from a red one
  const heartsAt = b => ({ x: b.x + 1.5, y: b.y + b.h - 8.6, s: clamp(b.w * 0.112, 8.8, 10.8) });
  const bigAt = b => ({ x: b.x + 9, y: b.y + 9 });
  // The three marks, always the same three places: owner top right, hearts bottom left, one tag bottom right.
  // o = {owner, hearts, gold, pop, hideTag, badge (scale), pips}
  function shopMarks(c, b, s, t, o) {
    if (s.vacant) return;
    o = o || {};
    const owner = o.owner || s.owner, m = badgeAt(b), h = heartsAt(b);
    const scale = o.badge === undefined ? 1 : o.badge;
    if (owner !== 'none' && scale > 0) I.badge(c, m.x, m.y, m.r * scale, owner);
    if (s.hero) {
      const two = bigAt(b);
      disc(c, two.x + 0.5, two.y + 1.5, 9.5, ink(0.22)); disc(c, two.x, two.y, 9.5, C.gold, C.paper, 1.6);
      // it counts as two shops: the figure is drawn as a path (no canvas text)
      c.beginPath(); c.arc(two.x, two.y - 1.8, 3, Math.PI * 1.02, Math.PI * 2.22);
      c.lineTo(two.x - 3.1, two.y + 4.4); c.lineTo(two.x + 3.4, two.y + 4.4);
      c.strokeStyle = C.ink; c.lineWidth = 2; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke();
    }
    const hearts = o.hearts === undefined ? s.hearts : o.hearts, gold = o.gold === undefined ? (s.gold ? 1 : 0) : o.gold;
    I.hearts(c, h.x, h.y, hearts, gold, h.s, o.pop);
    if (unhappy(s, owner, hearts) && !gold) crack(c, h.x, h.y, h.s);
    if (s.tag && !o.hideTag) {
      const at = tagAt(b, s), bob = t && (s.tag === 'ready' || s.tag === 'knock') ? Math.sin(t * 2.2 + s.i) * 0.9 : 0;
      c.save(); c.translate(at.x, at.y); c.scale(at.k, at.k);
      I.tag(c, s.tag, 0, 0, bob, o.pips === undefined ? s.pips || 0 : o.pips);
      c.restore();
    }
  }
  // One shop on its plot, filling a canvas of its own: the pictures a new player is shown.
  function front(canvas, s, ratio) {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    const c = canvas.getContext('2d'), b = { x: 3, y: 3, w: w - 6, h: h - 8 };
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    lot(c, b, s.owner, 0);
    shopStatic(c, b, s);
    shopLive(c, b, s, 0, {});
    shopMarks(c, b, s, 0, {});
  }
  PT.sprites = Object.freeze({
    front, lot, shopStatic, shopLive, shopMarks, tagAt, markScale, badgeAt, heartsAt, bladeAt, bigAt, awning, shutter, flag, bladeSign,
  });
})(globalThis.PT || (globalThis.PT = {}));
