// PT.showtime: paints the effects of a timeline (anim.js) at a given millisecond, and says how they bend the shops
// while they run. Town coordinates are the camera's logical units; the fx canvas uses CSS pixels.
(function (PT) {
  'use strict';
  const C = PT.pal.C, P = PT.prim, I = PT.icons, F = PT.fx, H = PT.people, S = PT.scenery, K = PT.sprites, L4 = PT.landmarks;
  const OWN = PT.pal.OWN, { clamp, easeOut, easeInOut, backOut, span, box, card, ink } = P;

  const live = (plan, ms) => plan.fx.filter(f => ms >= f.t0 && ms < f.t1);
  const door = (L, i) => {
    const b = L.tiles[i], road = L.roads[i >> 2];
    return { x: b.x + b.w * 0.8, y: b.y + b.h + road.h * 0.55 };
  };
  const hqDoor = (L, scene) => {
    const r = L4.hqRect(L.hq, scene.hq.stage);
    return { x: r.x + r.w * 0.8, y: L.hq.y + L.hq.h - 2 };
  };
  const centre = b => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });
  const walkScale = L => clamp(L.th / 100, 0.62, 1) * 1.2;

  // ---------- how a running effect changes the things already in the town ----------
  const BEND = {
    flip(f, ms, o) {
      const before = ms < f.turn;
      o.owner = before ? f.from : f.to;
      o.unroll = before ? 1 - span(ms, f.turn - 150, f.turn) : backOut(span(ms, f.turn, f.turn + 350));
      o.badge = before ? 1 : backOut(span(ms, f.turn + 50, f.turn + 350));
      o.hideTag = true;
    },
    pop(f, ms, o) { o.pop = backOut(span(ms, f.t0, f.t0 + 400)); },
    drop(f, ms, o) { if (ms < f.t0 + 700) o.blade = 0; },
    shake(f, ms, o) { const u = span(ms, f.t0, f.t1); o.dx = Math.sin(u * Math.PI * 6) * 6 * (1 - u); },
    wipe(f, ms, o) {
      o.owner = f.from;
      o.wipe = { owner: f.to, u: easeInOut(span(ms, f.t0, f.t1)) };
      o.hideTag = true;
    },
    flagFall(f, ms, o) { o.flagFall = span(ms, f.t0, f.t1); },
    shutter(f, ms, o) { o.shutter = f.from + (f.to - f.from) * backOut(span(ms, f.t0, f.t1)); },
    repIn(f, ms, o) { o.hideTag = true; },
    walk(f, ms, o) { o.hideTag = true; },
    offer(f, ms, o) { o.hideTag = true; },
    bounce(f, ms, o) { if (ms < f.t0 + 300) o.hideTag = true; },
    burst(f, ms, o) { o.lift = 3 * easeOut(span(ms, f.t0, f.t0 + 250)); },
  };
  function bends(plan, ms) {
    const out = { shops: {}, hq: {}, cafe: {}, bunting: {}, gold: {}, drain: null, van: false };
    for (const f of plan.fx) {
      if (f.kind === 'bunting') out.bunting[f.row] = ms >= f.t1 ? 1 : easeOut(span(ms, f.t0, f.t1));
      else if (f.kind === 'gold') out.gold[f.row] = ms >= f.t1 ? 1 : backOut(span(ms, f.t0, f.t1));
      else if (f.kind === 'drain') out.drain = easeInOut(span(ms, f.t0, f.t1));
    }
    for (const f of live(plan, ms)) {
      if (BEND[f.kind] && f.shop !== undefined) BEND[f.kind](f, ms, out.shops[f.shop] || (out.shops[f.shop] = {}));
      else if (f.kind === 'scaffold') out.hq.building = easeOut(span(ms, f.t0, f.t1));
      else if (f.kind === 'cafeLift') out.cafe.lift = easeInOut(span(ms, f.t0, f.t1));
      else if (f.kind === 'van') out.van = true;
      else if (f.kind === 'signFall') out.hq.signFall = f;
      else if (f.kind === 'crown' || f.kind === 'party') out.hq.wave = 1.7;
    }
    return out;
  }

  // ---------- painted under the shops ----------
  const UNDER = {
    burst(c, x, f, ms) {
      const b = x.L.tiles[f.shop], m = centre(b), u = span(ms, f.t0, f.t1);
      F.burst(c, m.x, m.y, b.w * (0.55 + 0.35 * easeOut(u)), u * 0.9, Math.min(1, (1 - u) * 2));
    },
  };

  // ---------- painted over the marks ----------
  function repWalker(c, x, at, owner, ms, moving) {
    const hop = moving ? Math.abs(Math.sin(ms * 0.018)) * 2.4 : 0;
    H.rep(c, at.x, at.y - hop, walkScale(x.L), owner, moving ? Math.sin(ms * 0.018) : 0);
  }
  const between = (a, b, u) => ({ x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u });
  const OVER = {
    // the launch ring runs over the whole town, shops included
    wave(c, x, f, ms) {
      const L = x.L, from = centre(L.hq), u = easeOut(span(ms, f.t0, f.t1)), far = Math.hypot(L.W, L.H);
      for (const [lag, width] of [[0, 9], [0.12, 4], [0.24, 2]]) {
        F.ring(c, from.x, from.y, far * Math.max(0, u - lag), C.sun, width, (1 - u) * 1.3);
      }
    },
    walk(c, x, f, ms) {
      const from = hqDoor(x.L, x.scene), to = door(x.L, f.shop), returning = f.back !== undefined && ms > f.back;
      const u = returning ? 1 - easeInOut(span(ms, f.back, f.back + 550)) : easeInOut(span(ms, f.t0, f.t0 + 500));
      const moving = returning ? u > 0 : u < 1;
      c.save();
      c.globalAlpha = returning ? 1 - span(ms, f.back + 350, f.back + 550) : 1 - span(ms, f.t0 + 1050, f.t1);
      repWalker(c, x, between(from, to, u), 'you', ms, moving);
      c.restore();
    },
    dots(c, x, f, ms) {
      const at = door(x.L, f.shop);
      F.thinking(c, Math.min(at.x, x.L.W - 20), at.y - 30 * walkScale(x.L) - 10, ms - f.t0);
    },
    tear(c, x, f, ms) {
      const m = K.badgeAt(x.L.tiles[f.shop]), u = span(ms, f.t0 + 150, f.t1);
      for (const side of [-1, 1]) {
        c.save();
        c.translate(m.x + side * u * 16, m.y + u * u * 30); c.rotate(side * u * 1.4); c.globalAlpha = 1 - u;
        c.beginPath(); c.rect(side < 0 ? -m.r - 4 : 0, -m.r - 4, m.r + 4, m.r * 2 + 8); c.clip();
        I.badge(c, 0, 0, m.r * 1.15, f.owner);
        c.restore();
      }
    },
    shield(c, x, f, ms) {
      const b = x.L.tiles[f.shop], u = span(ms, f.t0, f.t1);
      const size = clamp(b.h * 0.26, 12, 26) * backOut(span(ms, f.t0, f.t0 + 260));
      c.save(); c.globalAlpha = 1 - span(u, 0.72, 1);
      I.shield(c, b.x + b.w / 2, b.y + b.h * 0.56 - u * 6, size);
      c.restore();
    },
    drop(c, x, f, ms) {
      const b = x.L.tiles[f.shop], end = K.bladeAt(b), u = span(ms, f.t0, f.t0 + 700);
      if (u >= 1) { F.sparkles(c, end.x, end.y, 18, span(ms, f.t0 + 700, f.t1), 3 + f.shop); return; }
      const fall = span(u, 0, 0.5), bounce = span(u, 0.5, 0.72), slide = easeInOut(span(u, 0.72, 1));
      const rest = { x: b.x + b.w * 0.5, y: b.y + b.h * 0.6 };
      const y = rest.y - (1 - fall * fall) * b.h * 0.9 - Math.sin(bounce * Math.PI) * b.h * 0.14;
      const at = between({ x: rest.x, y }, end, slide), r = clamp(b.h * 0.18, 11, 22) * (1 - slide) + end.r * slide;
      card(c, at.x - r, at.y - r, r * 2, r * 2, r * 0.5, C.card, 3);
      box(c, at.x - r, at.y - r, r * 2, r * 2, r * 0.5, null, ink(0.35), 1);
      I.featureIcon(c, f.feature, at.x, at.y, r * 0.68, C.you);
    },
    offer(c, x, f, ms) {
      const b = x.L.tiles[f.shop], u = span(ms, f.t0 + 350, f.t1);
      c.save(); c.translate(b.x + b.w * 0.7, b.y + b.h * 0.62);
      const k = clamp(b.h / 60, 1, 1.7) * backOut(span(ms, f.t0, f.t0 + 220));
      c.scale(k, k);
      F.offer(c, 0, 0, f.owner, u);
      c.restore();
    },
    repOut(c, x, f, ms) {
      const to = door(x.L, f.shop), u = easeInOut(span(ms, f.t0, f.t1));
      c.save(); c.globalAlpha = 1 - span(u, 0.4, 1);
      repWalker(c, x, { x: to.x + u * 26, y: to.y + u * 6 }, f.owner, ms, true);
      c.restore();
    },
    repIn(c, x, f, ms) {
      const to = door(x.L, f.shop), u = easeInOut(span(ms, f.t0, f.t0 + 750));
      c.save(); c.globalAlpha = span(ms, f.t0, f.t0 + 150);
      repWalker(c, x, between({ x: to.x - 10, y: 8 }, to, u), f.owner, ms, u < 1);
      c.restore();
    },
    bounce(c, x, f, ms) {
      const to = door(x.L, f.shop), u = span(ms, f.t0, f.t1), hit = span(u, 0, 0.3), away = span(u, 0.3, 1);
      const at = { x: to.x - 8 * hit + 40 * away, y: to.y - Math.sin(away * Math.PI) * 26 };
      c.save(); c.globalAlpha = 1 - span(u, 0.65, 1);
      c.translate(at.x, at.y); c.rotate(away * 0.7);
      H.rep(c, 0, 0, walkScale(x.L), f.owner, 0);
      c.restore();
      F.sparkles(c, to.x - 8, to.y - 14, 20, span(u, 0.25, 0.8), 12);
    },
    spark(c, x, f, ms) {
      const L = x.L;
      const at = f.on === 'hq' ? centre(L.hq) : f.on === 'cafe' ? centre(L.cafe) : f.on === 'brand' ? centre(L.park)
        : { x: L.tiles[f.shop].x + L.tiles[f.shop].w - 14, y: L.tiles[f.shop].y + L.tiles[f.shop].h - 12 };
      F.sparkles(c, at.x, at.y, f.on === 'tag' ? 20 : 34, span(ms, f.t0, f.t1), 17 + (f.shop || 0));
    },
    cross(c, x, f, ms) {
      const b = x.L.tiles[f.shop];
      c.save(); c.globalAlpha = 1 - span(ms, f.t1 - 250, f.t1);
      F.cross(c, b.x + b.w / 2, b.y + b.h * 0.45, clamp(b.h * 0.17, 9, 18), span(ms, f.t0 + 100, f.t0 + 380));
      c.restore();
    },
    cloud(c, x, f, ms) {
      const b = x.L.tiles[f.shop], u = span(ms, f.t0, f.t1), size = clamp(b.w * 0.17, 12, 24);
      F.cloud(c, b.x + b.w / 2 + Math.sin(u * 6) * 3, b.y + size * 0.6 + u * 4, size, Math.min(1, u * 5) * (1 - span(u, 0.8, 1)));
    },
    leaflet(c, x, f, ms) {
      const b = x.L.tiles[f.shop], u = span(ms, f.t0, f.t1);
      c.save();
      c.translate(b.x + b.w * 0.5 + Math.sin(u * 9) * 14 * (1 - u), b.y - 14 + u * b.h * 0.66);
      c.rotate(Math.sin(u * 11) * 0.5);
      card(c, -8, -10, 16, 20, 2, C.paper, 2);
      for (let i = 0; i < 3; i++) box(c, -5, -5 + i * 4.5, 10, 1.6, 0.8, C.muted);
      c.restore();
    },
    break(c, x, f, ms) {
      if (f.slot < 0) return;
      const at = K.heartsAt(x.L.tiles[f.shop]);
      I.brokenHeart(c, I.heartSlot(at.x, at.s, f.slot), at.y, at.s * 1.5, span(ms, f.t0, f.t1));
    },
    pulse(c, x, f, ms) {
      const b = x.L.tiles[f.shop], u = span(ms, f.t0, f.t1);
      F.frameRing(c, b, 1 + easeOut(u) * 7, f.up ? C.you : C.bad, 3.4 * (1 - u) + 0.6, 1 - u * 0.7);
    },
    van(c, x, f, ms) {
      const L = x.L, b = L.tiles[f.shop], road = L.roads[f.shop >> 2], u = easeInOut(span(ms, f.t0, f.t0 + 700));
      const to = b.x + b.w * 0.42;
      c.save(); c.globalAlpha = 1 - span(ms, f.t1 - 200, f.t1);
      S.van(c, -30 + (to + 30) * u, road.y + road.h * 0.9, walkScale(L) * 0.82, 1, 'you', u < 1 ? ms / 1000 : 0);
      c.restore();
    },
    walkOut(c, x, f, ms) {
      const L = x.L, from = hqDoor(L, x.scene), u = span(ms, f.t0, f.t1), road = L.roads[3];
      const to = f.leaving ? { x: -20, y: road.y + road.h } : { x: from.x - 46, y: road.y + road.h };
      c.save(); c.globalAlpha = f.leaving ? 1 - span(u, 0.6, 1) : 1 - span(u, 0.8, 1);
      H.staff(c, from.x + (to.x - from.x) * easeInOut(u), from.y + (to.y - from.y) * easeInOut(u)
        - Math.abs(Math.sin(ms * 0.016)) * 2, walkScale(L) * 1.1, f.who, Math.sin(ms * 0.016));
      c.restore();
    },
    crown(c, x, f, ms) {
      const r = L4.hqRect(x.L.hq, x.scene.hq.stage), u = span(ms, f.t0, f.t1);
      const at = { x: r.x + r.w / 2, y: r.y - 18 - (1 - easeOut(span(u, 0, 0.45))) * 30 };
      c.save(); c.globalAlpha = 1 - span(u, 0.82, 1);
      F.crown(c, at.x, at.y, 13 * backOut(span(u, 0, 0.45)));
      F.sparkles(c, at.x, at.y, 30, span(u, 0.35, 0.9), 33);
      c.restore();
    },
    bouquet(c, x, f, ms) {
      const at = hqDoor(x.L, x.scene), u = span(ms, f.t0, f.t1);
      c.save(); c.globalAlpha = 1 - span(u, 0.85, 1);
      F.bouquet(c, at.x - 6, at.y - 22, clamp(x.L.th / 70, 1, 1.5) * backOut(span(u, 0, 0.3)));
      c.restore();
    },
    signFall(c, x, f, ms) {
      const L = x.L, u = span(ms, f.t0, f.t1), r = clamp(L.tw * 0.3, 22, 40), drop = span(u, 0.35, 1);
      c.save();
      c.translate(L.W / 2, L.H * 0.34 + drop * drop * L.H * 0.7);
      c.rotate(Math.sin(span(u, 0, 0.35) * Math.PI * 4) * 0.14 + drop * 1.5);
      I.badge(c, 0, 0, r * backOut(span(u, 0, 0.2)), f.owner);
      P.line(c, [-r * 0.8, -r * 0.5, r * 0.1, -r * 0.05, -r * 0.2, r * 0.3, r * 0.7, r * 0.8], C.paper, 3);
      c.restore();
    },
  };

  function paint(table, c, x, plan, ms) {
    for (const f of live(plan, ms)) if (table[f.kind]) table[f.kind](c, x, f, ms);
  }
  const under = (c, x, plan, ms) => paint(UNDER, c, x, plan, ms);
  const over = (c, x, plan, ms) => paint(OVER, c, x, plan, ms);

  // ---------- flying over the whole app: coins, notes, confetti ----------
  // x.toFx(point) -> fx canvas coordinates; x.cash = the HUD cash figure in those coordinates
  function sky(c, x, plan, ms) {
    const L = x.L, mine = () => x.scene.shops.filter(s => s.owner === 'you').map(s => x.toFx(centre(L.tiles[s.i])));
    for (const f of plan.fx) {
      const age = ms - f.t0;
      if (age < 0 || ms >= f.t1) continue;
      if (f.kind === 'coins') {
        const from = f.fromCash ? x.cash : f.mine ? mine() : x.toFx(centre(L.tiles[f.shop]));
        if (!from || from.length === 0) continue;
        F.coinFlight(c, from, f.to === 'hq' ? x.toFx(centre(L.hq)) : x.cash, age, f.n);
      } else if (f.kind === 'notes') F.noteFlight(c, x.toFx(centre(L.hq)), x.cash, age, 6);
      else if (f.kind === 'confetti') {
        const at = x.toFx(f.row === undefined ? { x: centre(L.tiles[f.shop]).x, y: L.tiles[f.shop].y + 8 }
          : { x: L.W / 2, y: L.tiles[f.row * 4].y });
        F.confetti(c, at.x, at.y, age, f.seed, f.n);
      } else if (f.kind === 'party') {
        for (let i = 0; i < 5; i++) {
          const at = x.toFx({ x: L.W * [0.5, 0.2, 0.8, 0.35, 0.65][i], y: L.H * [0.45, 0.62, 0.35, 0.3, 0.7][i] });
          F.confetti(c, at.x, at.y, age - i * 260, 40 + i, 40);
        }
      }
    }
  }

  // ---------- words ----------
  // DOM labels for this millisecond, in town coordinates: {key, cls, text, x, y, scale, alpha, who, voice, turn}
  function words(x, plan, ms, still) {
    const out = [], L = x.L;
    plan.fx.forEach((f, n) => {
      if (!still && (ms < f.t0 || ms >= f.t1)) return;
      if (f.kind === 'stamp') {
        const b = L.tiles[f.shop], in_ = still ? 1 : easeOut(span(ms, f.t0, f.t0 + 220));
        // over the roof and sign, so the new awning stays in view
        out.push({ key: 'fx' + n, cls: 'signed', text: x.scene.text.signed, x: b.x + b.w / 2, y: b.y + b.h * 0.29,
          scale: 1 + (1 - in_) * 0.9, turn: -9, alpha: still ? 1 : 1 - span(ms, f.t1 - 400, f.t1) });
      } else if (f.kind === 'reward' && f.text) {
        // a shop's pill rises from its roof; a street's rises from the road below the row, so the two never collide
        const road = f.row === undefined ? null : L.roads[f.row], b = road ? null : L.tiles[f.shop];
        // a top-row shop has no sky above it, so its pill sits under the stamp instead of on it
        const cx = road ? L.W / 2 : b.x + b.w / 2, from = road ? road.y + road.h / 2 + 6 : b.y + (f.shop < 4 ? b.h : -6);
        const rise = still ? 14 : easeOut(span(ms, f.t0, f.t0 + 1400)) * 14;
        out.push({ key: 'fx' + n, cls: f.quiet ? 'reward quiet' : 'reward', text: f.text, x: cx, y: from - rise,
          scale: 1, alpha: still ? 1 : Math.min(span(ms, f.t0, f.t0 + 120), 1 - span(ms, f.t1 - 300, f.t1)) });
      } else if (f.kind === 'bubble') {
        out.push({ key: 'fx' + n, cls: 'bubble', text: f.text, who: f.who, voice: f.voice,
          scale: 1, alpha: still ? 1 : Math.min(span(ms, f.t0, f.t0 + 150), 1 - span(ms, f.t1 - 200, f.t1)) });
      }
    });
    return out;
  }
  const colourOf = who => (OWN[who] ? OWN[who].c : PT.pal.TEAM[who] || C.bad);
  PT.showtime = Object.freeze({ bends, under, over, sky, words, colourOf, door, hqDoor, walkScale, live });
})(globalThis.PT || (globalThis.PT = {}));
