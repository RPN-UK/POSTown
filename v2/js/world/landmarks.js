// PT.landmarks: your HQ in five stages, Mum's cafe, and the little green between them.
(function (PT) {
  'use strict';
  const C = PT.pal.C, OWN = PT.pal.OWN, TEAM = PT.pal.TEAM, P = PT.prim, I = PT.icons, H = PT.people, S = PT.scenery;
  const { box, disc, oval, line, poly, card, ink, lit, shade, tint, mix, clamp, vgrad } = P;
  const WIDTH = [0.46, 0.66, 0.74, 0.58, 0.42], HEIGHT = [0.54, 0.66, 0.8, 0.94, 1.04];
  const RISE = 8; // how far above its strip anything on the roof may reach: the road, never the shop behind it

  // Stage 0 kiosk, 1 shopfront, 2 two floors, 3 four floors, 4 tower. Height is by stage, so growth shows even in a
  // 46px strip.
  function hqRect(b, stage) {
    const k = clamp(stage | 0, 0, 4), w = b.w * WIDTH[k], h = b.h * HEIGHT[k];
    return { x: b.x + b.w - w - 8, y: b.y + b.h - 2 - h, w, h };
  }
  // Grows from the ground up as u goes 0..1.
  function scaffold(c, x, top, h, u) {
    const w = 13, from = top + h - h * clamp(u === undefined ? 1 : u, 0, 1);
    for (let i = 0; i < 2; i++) line(c, [x + i * w, from - 3, x + i * w, top + h], C.gold, 2);
    for (let i = 0; i < 3; i++) {
      const y = top + h * i / 3;
      if (y < from - 3) continue;
      box(c, x - 2, y, w + 4, 2.4, 1, C.roofs[0]);
      line(c, [x, y + 2, x + w, y + h / 3], shade(C.gold, 0.3), 1);
    }
  }
  function flagPole(c, x, y, h, t, big, wave) {
    const w = t ? Math.sin(t * 2.6) * 1.6 * (wave || 1) : 0, k = wave || 1;
    const fw = (big ? 17 : 13) * (k > 1 ? 1.25 : 1), fh = (big ? 11 : 9) * (k > 1 ? 1.25 : 1);
    line(c, [x, y, x, y - h], C.ink, 1.7); disc(c, x, y - h - 1, 1.6, C.gold);
    poly(c, [x, y - h, x - fw * 0.5, y - h + 1.5 + w * 0.5, x - fw, y - h + w, x - fw + 1, y - h + fh + w, x - fw * 0.5,
      y - h + fh + 1.5, x, y - h + fh], C.you, C.paper, 1);
    I.emblem(c, 'you', x - fw * 0.46, y - h + fh * 0.56 + w * 0.5, fh * 0.3, C.paper);
  }
  function awningStrip(c, x, ay, w, gh) {
    const n = Math.max(4, Math.round(w / clamp(gh * 0.45, 6, 13))), sw = (w + 4) / n, ah = clamp(gh * 0.14, 2.2, 6);
    box(c, x - 2, ay + ah + 2, w + 4, 2.5, 0, ink(0.18));
    for (let i = 0; i < n; i++) {
      const col = i % 2 ? C.paper : C.you;
      box(c, x - 2 + i * sw, ay, sw + 0.3, ah, 0, col); disc(c, x - 2 + i * sw + sw / 2, ay + ah, sw / 2, col);
    }
    box(c, x - 2.5, ay - 2, w + 5, 3, 1.4, shade(C.you, 0.35));
  }
  // o = {building: 0..1, crew: [team ids in the showroom], wave: flag size}. Lit windows = people hired.
  function hq(c, b, stage, hired, t, o) {
    o = o || {};
    const k = clamp(stage | 0, 0, 4), r = hqRect(b, k), x = r.x, w = r.w, top = r.y + 3, base = b.y + b.h - 2, h = base - top;
    const upper = [0, 1, 2, 3, 5][k], gh = k === 0 ? h : Math.max(h * [1, 0.66, 0.46, 0.32, 0.24][k], 13);
    const gy = base - gh, uh = upper ? (h - gh) / upper : 0;
    poly(c, [x + 6, base, x + w + 9, base - 3, x + w + 13, base + 3.5, x + 8, base + 3.5], ink(0.22));
    if (k >= 2) {
      const ax = x - b.w * 0.17, ah = gh + 2;
      box(c, ax, base - ah, b.w * 0.19, ah, 2, tint(C.walls[0], 0.2), ink(0.5), 1);
      box(c, ax + 4, base - ah + 5, b.w * 0.09, Math.max(2, ah - 9), 1.5, C.glass, C.paper, 1.2);
      box(c, ax - 1.5, base - ah - 2.5, b.w * 0.19 + 3, 4, 1.5, shade(C.you, 0.2), ink(0.45), 0.8);
    }
    poly(c, [x + w - 1, top + 1, x + w + 7, top + 6, x + w + 7, base - 3.5, x + w - 1, base], shade(C.you, 0.42), ink(0.5), 1);
    box(c, x, top, w, h, 2.5, vgrad(c, top, base, tint(C.you, 0.16), shade(C.you, 0.06)), ink(0.55), 1.1);
    const cols = Math.max(2, Math.floor((w - 8) / 14)), cw = (w - 8) / cols;
    let n = 0;
    for (let j = 0; j < upper; j++) {
      for (let i = 0; i < cols; i++) {
        const on = n++ < hired, wy = top + 3 + j * uh, wh = Math.max(3, uh - 3.5);
        if (on) P.glow(c, x + 4 + i * cw + cw / 2, wy + wh / 2, cw, '255,224,138', 0.8);
        box(c, x + 4 + i * cw + 1.4, wy, cw - 2.8, wh, 1.6, on ? C.lamp : C.glass, lit(0.9), 1);
        if (wh > 6) line(c, [x + 4 + i * cw + cw / 2, wy + 1, x + 4 + i * cw + cw / 2, wy + wh - 1], ink(0.25), 0.8);
      }
    }
    showroom(c, x, w, gy, gh, base, hired, o.crew);
    awningStrip(c, x, gy + 1, w, gh);
    box(c, x - 2.5, top - 2.5, w + 5, 4.5, 1.6, C.paper, ink(0.5), 0.9);
    const sx = x + w * 0.34, sky = Math.max(6, top - b.y + RISE), lift = Math.min(10, sky);
    card(c, sx - 9, top - lift, 19, 12.5, 4, C.sun, 1); I.emblem(c, 'you', sx, top - lift + 6.3, 4.3, C.ink);
    flagPole(c, x + w - 3, top + 2, Math.min(clamp(b.h * 0.26, 11, 18), sky), t, k >= 2, o.wave);
    if (k === 4) {
      const tip = Math.min(19, sky + 2), ax = x + w * 0.62;
      poly(c, [x + w * 0.5, top - 2, ax, top - tip * 0.5, x + w * 0.74, top - 2], shade(C.you, 0.2), ink(0.5), 1);
      line(c, [ax, top - tip * 0.5, ax, top - tip + 1], C.ink, 1.4); disc(c, ax, top - tip, 2.2, C.bad);
    }
    if (o.building) scaffold(c, x - 14, top + 3, h - 3, o.building === true ? 1 : o.building);
    S.bush(c, x - 6, base - 3, 3.6); S.bush(c, x + w + 9, base - 2, 3);
  }
  // ground floor: lit showroom with your people in it, glass door
  function showroom(c, x, w, gy, gh, base, hired, crew) {
    const winX = x + 4, winW = w * 0.56, winY = gy + gh * 0.34, winH = Math.max(3, base - winY - 3.5);
    box(c, winX - 1.5, winY - 1.5, winW + 3, winH + 3, 2.5, C.paper, ink(0.45), 0.8);
    box(c, winX, winY, winW, winH, 1.5, vgrad(c, winY, base, C.dawn, C.sun));
    c.save(); c.beginPath(); P.path(c, winX, winY, winW, winH, 1.5); c.clip();
    const head = clamp(winH * 0.22, 2.4, 4.6), count = Math.min(3, 1 + hired);
    for (let i = 0; i < count; i++) {
      const who = i > 0 && crew ? crew[i - 1] : null, look = H.lookFor(i * 2 + 3);
      H.keeper(c, winX + winW * (0.2 + i * 0.29), winY + winH * 0.42, head,
        who ? Object.assign({}, look, { shirt: TEAM[who] }) : look, 1);
    }
    box(c, winX, winY + winH * 0.74, winW, winH * 0.26, 0, mix(C.walls[1], C.ink, 0.22));
    c.restore();
    const dx = x + w * 0.69, dw = w * 0.23;
    box(c, dx - 1.5, winY - 1.5, dw + 3, base - winY + 1.5, 2.5, C.paper, ink(0.45), 0.8);
    box(c, dx, winY, dw, Math.max(1, base - winY - 1), 2, vgrad(c, winY, base, C.glass, mix(C.glass, C.road, 0.4)));
    line(c, [dx + dw / 2, winY + 1, dx + dw / 2, base - 2], C.paper, 1.1);
  }
  // Mum's cafe: shuttered and To Let until you reopen it. lift 0..1 raises the shutter as it opens.
  function cafe(c, b, open, t, lift) {
    const x = b.x + 4, w = b.w * 0.66, base = b.y + b.h - 2, h = b.h * 0.62, top = base - h;
    const up = lift === undefined ? (open ? 1 : 0) : lift;
    const wall = open ? tint(C.walls[1], 0.25) : mix(tint(C.walls[1], 0.3), C.neutral, 0.5);
    poly(c, [x + 6, base, x + w + 9, base - 3, x + w + 12, base + 3, x + 8, base + 3.5], ink(0.2));
    poly(c, [x + w - 1, top, x + w + 6, top + 4, x + w + 6, base - 3, x + w - 1, base], shade(wall, 0.3), ink(0.45), 1);
    box(c, x, top, w, h, 1.5, vgrad(c, top, base, tint(wall, 0.15), wall), ink(0.45), 1);
    poly(c, [x + 5, b.y + 3, x + w - 5, b.y + 3, x + w + 3, top + 2, x - 3, top + 2],
      open ? C.roofs[0] : mix(C.roofs[0], C.neutral, 0.55), ink(0.45), 1);
    for (let i = 1; i < 3; i++) {
      const y = b.y + 3 + i * (top - b.y - 1) / 3;
      line(c, [x + 5 - i * 2.4, y, x + w - 5 + i * 2.4, y], ink(0.14), 1);
    }
    const wx = x + w * 0.08, ww = w * 0.55, wy = top + h * 0.3, wh = base - wy - 3;
    box(c, wx - 1.5, wy - 1.5, ww + 3, wh + 3, 2, C.paper, ink(0.45), 0.8);
    if (open) {
      box(c, wx, wy, ww, wh, 1.5, vgrad(c, wy, wy + wh, C.dawn, C.sun));
      H.keeper(c, wx + ww * 0.3, wy + wh * 0.42, wh * 0.2, { skin: C.skin[0], hair: C.hair[3], shirt: OWN.titan.c, long: true }, 1);
      box(c, wx, wy + wh * 0.72, ww, wh * 0.28, 0, mix(C.walls[1], C.ink, 0.2));
    }
    if (up < 1) {
      const sh = wh * (1 - up);
      box(c, wx, wy, ww, sh, 1.5, shade(C.neutral, 0.1));
      for (let i = 3; i < sh - 1; i += 3) line(c, [wx + 1, wy + i, wx + ww - 1, wy + i], shade(C.neutral, 0.4), 1);
    }
    box(c, x + w * 0.72, wy - 2, w * 0.2, base - wy + 2, 2, shade(wall, open ? 0.45 : 0.35), C.paper, 1);
    const n = 5, sw = (w + 2) / n;
    for (let i = 0; i < n; i++) {
      const col = i % 2 ? C.paper : open ? C.bad : mix(C.bad, C.neutral, 0.62);
      box(c, x - 1 + i * sw, wy - 7, sw + 0.3, 5.4, 0, col); disc(c, x - 1 + i * sw + sw / 2, wy - 1.8, sw * 0.42, col);
    }
    if (open) steam(c, x + w * 0.8, top - 3, t);
    else toLet(c, b, x, w, base, h);
  }
  function steam(c, x, y, t) {
    for (let i = 0; i < 3; i++) {
      const u = t ? (t * 0.4 + i / 3) % 1 : i / 3;
      disc(c, x + Math.sin(u * 7) * 2, y - u * 12, 1.8 + u * 2, lit(0.7 * (1 - u)));
    }
  }
  function toLet(c, b, x, w, base, h) {
    const px = b.x + b.w * 0.86;
    line(c, [px, base + 1, px, base - h * 0.62], C.muted, 2);
    card(c, px - 10, base - h * 0.95, 20, h * 0.4, 2.5, C.paper, 1.2);
    box(c, px - 10, base - h * 0.95, 20, h * 0.13, 2.5, C.bad);
    line(c, [px - 6, base - h * 0.71, px + 6, base - h * 0.71], C.ink, 1.3);
    line(c, [px - 6, base - h * 0.62, px + 3, base - h * 0.62], C.muted, 1.1);
    for (let i = 0; i < 6; i++) {
      line(c, [x + i * w / 5, base + 1, x + i * w / 5 - 2 + (i % 3) * 2, base - 4 - (i % 2) * 2], C.leaf, 1.1);
    }
  }
  // Pond, bench, path and trees. The one big patch of grass, so speech bubbles live here.
  function park(c, p, t) {
    if (p.w < 40) return;
    card(c, p.x, p.y + p.h * 0.18, p.w, p.h * 0.82, 14, mix(C.grass, C.paper, 0.04), 1.2);
    line(c, [p.x + p.w * 0.08, p.y + p.h * 0.95, p.x + p.w * 0.4, p.y + p.h * 0.6, p.x + p.w * 0.95, p.y + p.h * 0.7], C.pave, 6);
    oval(c, p.x + p.w * 0.66, p.y + p.h * 0.45, p.w * 0.17, p.h * 0.14, C.pave);
    oval(c, p.x + p.w * 0.66, p.y + p.h * 0.45, p.w * 0.14, p.h * 0.105, mix(C.glass, C.road, 0.25));
    const ring = t ? (t * 0.45) % 1 : 0.5;
    c.beginPath(); c.ellipse(p.x + p.w * 0.66, p.y + p.h * 0.45, p.w * 0.11 * ring, p.h * 0.08 * ring, 0, 0, P.TAU);
    c.strokeStyle = lit(0.8 * (1 - ring)); c.lineWidth = 1; c.stroke();
    const bx = p.x + p.w * 0.14, by = p.y + p.h * 0.78;
    box(c, bx, by - 5, p.w * 0.2, 2.4, 1, C.roofs[0]); box(c, bx - 1, by - 1.5, p.w * 0.2 + 2, 3, 1, shade(C.walls[1], 0.1));
    line(c, [bx + 2, by + 1, bx + 2, by + 4], C.ink, 1.3);
    line(c, [bx + p.w * 0.2 - 2, by + 1, bx + p.w * 0.2 - 2, by + 4], C.ink, 1.3);
    S.tree(c, p.x + p.w * 0.16, p.y + p.h * 0.26, clamp(p.h * 0.21, 8, 15), t, 1);
    S.tree(c, p.x + p.w * 0.9, p.y + p.h * 0.3, clamp(p.h * 0.23, 9, 16), t, 3);
    S.bush(c, p.x + p.w * 0.48, p.y + p.h * 0.86, clamp(p.h * 0.09, 3, 6));
  }
  PT.landmarks = Object.freeze({ hqRect, hq, scaffold, cafe, park });
})(globalThis.PT || (globalThis.PT = {}));
