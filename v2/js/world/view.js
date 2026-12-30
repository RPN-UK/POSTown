// PT.view: paints one Scene. The ground and each shop's body are painted once and kept; awnings, flags, people and
// marks are drawn on top each time. All drawing is in the camera's logical units.
(function (PT) {
  'use strict';
  const C = PT.pal.C, OWN = PT.pal.OWN, P = PT.prim, S = PT.scenery, K = PT.sprites, A = PT.landmarks;
  const { box, disc, clamp, easeOut, easeInOut, backOut, span, tint, vgrad, lit } = P;
  const MARGIN = 12, WAIT = 2;
  // a row of shops at the shape it is drawn for, and the HQ strip under them
  const ROW_PITCH = 59, HQ_STRIP = 52;

  function canvasOf(w, h) {
    const cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.round(w));
    cv.height = Math.max(1, Math.round(h));
    return cv;
  }
  // morning light and paper grain, only on what has been painted (source-atop) or over everything
  function finish(c, L, x, y, w, h, clip) {
    c.save();
    if (clip) c.globalCompositeOperation = 'source-atop';
    c.fillStyle = PT.wordmark.warmth(c, L.W, L.H, clip ? clip.x : 0, clip ? clip.y : 0);
    c.fillRect(x, y, w, h);
    PT.wordmark.paper(c, x, y, w, h);
    c.restore();
  }

  function make() {
    let L = null, res = 1, ground = null, sky = 0, fade = 0, sprites = new Map(), town = 'high';
    // another town is other ground: draw it again
    function theme(id) {
      if ((id || 'high') === town) return;
      town = id || 'high';
      ground = null;
    }

    function fit(hostW, hostH, dpr, insets, mode) {
      const ins = Object.assign({ top: 0, right: 0, bottom: 0, left: 0 }, insets);
      if (mode !== 'game' && !ins.top) ins.top = Math.round(hostH * 0.13);
      const board = { x: ins.left, y: ins.top, w: Math.max(200, hostW - ins.left - ins.right),
        h: Math.max(200, hostH - ins.top - ins.bottom) };
      // a short town (ending, New game) shows the lower streets at their proper shape and crops the top, not squash four
      const full = 4 * ROW_PITCH + HQ_STRIP, cut = mode === 'ending' || mode === 'strip';
      if (cut && board.h < full) {
        board.y = hostH - ins.bottom - full;
        board.h = full;
      }
      L = PT.camera.layout(hostW, hostH, { box: board, top: mode === 'game' ? 8 : 6 });
      res = dpr * L.z;
      sky = mode === 'game' ? 0 : Math.max(0, L.tiles[0].y - 7);
      // a street cut off by the top edge fades into sky: nothing is left sliced in half
      const whole = cut && L.tiles[0].y < 0 ? L.tiles.find(t => t.y >= 8) : null;
      fade = whole ? whole.y - 3 : 0;
      ground = null;
      sprites = new Map();
      return L;
    }
    function groundLayer() {
      if (ground) return ground;
      ground = canvasOf(L.W * res, L.H * res);
      const c = ground.getContext('2d');
      c.setTransform(res, 0, 0, res, 0, 0);
      S.ground(c, L, sky, town);
      S.streetProps(c, L);
      finish(c, L, 0, sky, L.W, L.H - sky);
      return ground;
    }
    // the body of one shop with its plot, warmed and grained once
    function sprite(shop, lift) {
      const b = L.tiles[shop.i];
      const key = [shop.i, shop.id, shop.vacant, shop.owner, shop.hearts >= 2 || !!shop.glad, shop.trade, shop.wall,
        shop.roof, shop.roofC, shop.hero, lift].join('|');
      let cv = sprites.get(key);
      if (cv) return cv;
      cv = canvasOf((b.w + MARGIN * 2) * res, (b.h + MARGIN * 2) * res);
      const c = cv.getContext('2d'), at = { x: 0, y: 0, w: b.w, h: b.h };
      c.setTransform(res, 0, 0, res, MARGIN * res, MARGIN * res);
      K.lot(c, at, shop.owner, lift);
      K.shopStatic(c, at, shop);
      finish(c, L, -MARGIN, -MARGIN, b.w + MARGIN * 2, b.h + MARGIN * 2, b);
      if (sprites.size > 90) sprites.clear();
      sprites.set(key, cv);
      return cv;
    }

    const rectOf = (shop, o, selected) => {
      const b = L.tiles[shop.i], lift = o.lift !== undefined ? o.lift : selected ? 3 : 0;
      return { x: b.x + (o.dx || 0), y: b.y - lift + (o.dy || 0), w: b.w, h: b.h };
    };
    function drawShop(c, shop, o, t, selected) {
      const b = rectOf(shop, o, selected), shown = o.owner && o.owner !== shop.owner ? Object.assign({}, shop,
        { owner: o.owner }) : shop;
      const cv = sprite(shown, selected ? 2 : 0), m = MARGIN;
      c.save();
      if (o.alpha !== undefined) c.globalAlpha = o.alpha;
      c.drawImage(cv, Math.round((b.x - m) * res) / res, Math.round((b.y - m) * res) / res, b.w + m * 2, b.h + m * 2);
      K.shopLive(c, b, shown, t, o);
      c.restore();
    }

    // ---- what stands on the streets ----
    function holderOf(scene, row) { return scene.winner || scene.streets[row].holder; }
    function bunting(c, scene, bend, t) {
      for (let row = 0; row < 4; row++) {
        const holder = holderOf(scene, row), prog = bend.bunting[row] === undefined ? 1 : bend.bunting[row];
        if (!holder || holder === 'none' || prog <= 0) continue;
        const a = L.tiles[row * 4], z = L.tiles[row * 4 + 3];
        S.bunting(c, a.x - 4, z.x + z.w + 4, a.y - 5, OWN[holder].c, t ? t + row : 0, prog);
      }
    }
    function hqArea(c, scene, bend, t) {
      A.cafe(c, L.cafe, scene.cafe.open, t, bend.cafe.lift);
      A.park(c, L.park, t);
      if (scene.brand && scene.brand.shown) PT.plots.billboard(c, L.park, scene.brand.stars, t);
      const crew = Object.keys(scene.team || {}).filter(who => scene.team[who].on);
      const building = bend.hq.building !== undefined ? Math.max(0.01, bend.hq.building) : scene.hq.building;
      const wave = bend.hq.wave || (scene.winner === 'you' ? 1.5 : 1);
      A.hq(c, L.hq, scene.hq.stage, scene.hq.hired, t, { building, crew, wave });
    }

    // shoppers stroll the pavements and stop at busy shops, and at yours when it is doing well
    function stroller(scene, n, t) {
      const row = n % 4, speed = [10, 9, 8][n % 3], dir = n % 2 ? -1 : 1, spanW = L.W + 40;
      const at = x => (dir > 0 ? x + 20 : L.W + 20 - x);
      const stops = scene.shops.slice(row * 4, row * 4 + 4)
        .filter(s => s.busy || (s.owner === 'you' && s.hearts >= 2))
        .map(s => at(L.tiles[s.i].x + L.tiles[s.i].w * (0.3 + 0.07 * (n % 4)))).sort((a, b) => a - b);
      let tau = (n * 137.7 / speed + t) % (spanW / speed + stops.length * WAIT), d = 0, still = false;
      for (const stop of stops) {
        const walk = (stop - d) / speed;
        if (tau < walk) break;
        tau -= walk;
        d = stop;
        if (tau < WAIT) { still = true; tau = 0; break; }
        tau -= WAIT;
      }
      d += tau * speed;
      return { row, x: dir > 0 ? d - 20 : L.W + 20 - d, still };
    }
    function shoppers(c, scene, t, alpha) {
      const size = clamp(L.th / 100, 0.6, 1) * 0.84;
      c.save(); c.globalAlpha = alpha === undefined ? 1 : alpha;
      for (let n = 0; n < Math.min(6, scene.shoppers || 0); n++) {
        const w = stroller(scene, n, t), road = L.roads[w.row], step = t && !w.still ? Math.sin(t * 8 + n * 2) : 0;
        PT.people.person(c, w.x, road.y + road.h * (n % 2 ? 0.95 : 0.55) - Math.abs(step) * 0.7, size, PT.people.shopper(n), step);
      }
      c.restore();
    }
    function van(c, scene, t) {
      if (!scene.van) return;
      const size = clamp(L.th / 100, 0.62, 1) * 0.92, i = scene.van.shop;
      if (i !== null && i !== undefined) {
        const b = L.tiles[i], road = L.roads[i >> 2];
        S.van(c, b.x + b.w * 0.42, road.y + road.h * 0.9, size, 1, 'you', 0);
        return;
      }
      const road = L.roads[1];
      const x = t ? ((t * 24 + L.W * 0.8) % (L.W + 160)) - 40 : L.W * 0.82;
      S.van(c, x, road.y + road.h * 0.9, size, 1, 'you', t);
    }

    // a rep waiting at a door is that shop's bottom-right mark
    function repSpot(scene, r) {
      const shop = scene.shops[r.shop], b = L.tiles[r.shop], k = K.markScale(b), road = L.roads[r.shop >> 2];
      // while a rep is at the door the tag stands down, except the shield of a shop that holds
      const aside = shop.tag === 'held' ? 27 : 12;
      return { x: b.x + b.w - aside * k, y: b.y + b.h + road.h * 0.32, k, shop,
        alarm: shop.owner === 'you' && shop.tag !== 'held' && !r.cancelled };
    }
    // who is coming: the rival's mark in a speech bubble over the rep's head
    function says(c, x, y, r, owner) {
      P.poly(c, [x - r * 0.45, y + r * 0.7, x + r * 0.05, y + r * 1.6, x + r * 0.45, y + r * 0.7], OWN[owner].c);
      disc(c, x, y, r, C.paper, OWN[owner].c, 1.8);
      PT.icons.emblem(c, owner, x, y, r * 0.62, OWN[owner].c, C.paper);
    }
    function reps(c, scene, t) {
      for (const r of scene.reps || []) {
        const at = repSpot(scene, r), size = clamp(L.th / 58, 1.08, 1.4) * (at.alarm ? 1.1 : 1);
        const bob = t ? Math.abs(Math.sin(t * 2 + r.shop)) * 0.8 : 0;
        c.save();
        if (r.cancelled) c.globalAlpha = 0.55;
        if (at.alarm) {
          const u = t ? (t % 2.4) / 2.4 : 0.35;
          disc(c, at.x, at.y - 10 * size, 11 + u * 7, null, 'rgba(185,50,39,' + (0.75 * (1 - u)).toFixed(3) + ')', 2.4);
        }
        PT.people.rep(c, at.x, at.y - bob, size, r.r, 0);
        says(c, at.x - 3 * size, at.y - 29 * size - bob, 7.6 * size, r.r);
        if (at.alarm) PT.fx.alarm(c, at.x + 10 * size, at.y - 20 * size - bob, 5.6 * Math.max(0.9, size));
        c.restore();
      }
    }
    const repHides = scene => new Set((scene.reps || [])
      .filter(r => scene.shops[r.shop].tag !== 'held').map(r => r.shop));

    function marks(c, scene, f) {
      const hidden = repHides(scene);
      for (const shop of scene.shops) {
        const o = Object.assign({}, f.bend.shops[shop.i], f.intro && f.intro.shops[shop.i]), row = shop.i >> 2;
        if (o.marks === false || scene.plain) continue;
        const gold = f.bend.gold[row] !== undefined && shop.gold ? f.bend.gold[row] : undefined;
        const b = rectOf(shop, o, scene.selected === shop.i);
        K.shopMarks(c, b, shop, f.t, { owner: o.owner, pop: o.pop, gold, badge: o.badge,
          hideTag: o.hideTag || hidden.has(shop.i) });
      }
    }

    function drain(c, scene, f, amount) {
      const to = scene.drain === 'you' ? C.neutral : OWN[scene.drain || 'titan'].c;
      c.save();
      c.globalAlpha = amount;
      c.globalCompositeOperation = 'saturation';
      box(c, 0, 0, L.W, L.H, 0, C.neutral);
      c.globalCompositeOperation = 'multiply';
      box(c, 0, 0, L.W, L.H, 0, tint(to, 0.5));
      c.restore();
      // the winner's shops stay in full colour, tags and all (their numbers are DOM words on top)
      const hidden = repHides(scene);
      for (const shop of scene.shops) {
        if (shop.owner !== scene.drain) continue;
        drawShop(c, shop, {}, f.t, false);
        K.shopMarks(c, L.tiles[shop.i], shop, f.t, { hideTag: hidden.has(shop.i) });
      }
    }

    // f = {t (seconds, 0 = still), bend (from PT.showtime.bends), intro, under(c), over(c)}
    function draw(c, scene, f) {
      const t = f.t, bend = f.bend, sel = scene.selected;
      c.setTransform(res, 0, 0, res, 0, 0);
      c.clearRect(0, 0, L.W, L.H);
      if (sky) S.sky(c, L.W, sky, t || 1.4);
      c.drawImage(groundLayer(), 0, 0, L.W, L.H);
      if (scene.litRow !== null && scene.litRow !== undefined) S.roadGlow(c, L, scene.litRow, t);
      if (f.under) f.under(c);
      for (const shop of scene.shops) {
        const o = Object.assign({}, bend.shops[shop.i], f.intro && f.intro.shops[shop.i]);
        if (sel !== shop.i) drawShop(c, shop, o, t, false);
      }
      if (typeof sel === 'number') {
        const o = bend.shops[sel] || {};
        S.selection(c, rectOf(scene.shops[sel], o, true), t);
        drawShop(c, scene.shops[sel], o, t, true);
      }
      for (const shop of scene.shops) if (shop.prop) PT.props.shop(c, rectOf(shop, {}, sel === shop.i), shop.prop, t);
      for (const shop of scene.shops) if (shop.struggle) PT.plots.struggling(c, rectOf(shop, {}, sel === shop.i), t);
      for (const shop of scene.shops) if (shop.uses) PT.plots.coins(c, rectOf(shop, {}, sel === shop.i), shop.uses);
      for (const shop of scene.shops) if (shop.fight) PT.plots.fight(c, rectOf(shop, {}, sel === shop.i), t);
      bunting(c, scene, f.intro ? { bunting: f.intro.bunting } : bend, t);
      if (scene.banner) PT.props.banner(c, L, scene.banner, t);
      if (sel === 'hq' || sel === 'cafe') S.selection(c, sel === 'hq' ? A.hqRect(L.hq, scene.hq.stage) : L.cafe, t);
      if (sel === 'brand') S.selection(c, PT.plots.billboardRect(L.park, scene.brand.stars), t);
      hqArea(c, scene, f.intro ? { hq: {}, cafe: { lift: f.intro.lift } } : bend, t);
      if (!f.intro || f.intro.walkers > 0) shoppers(c, scene, t, f.intro ? f.intro.walkers : 1);
      marks(c, scene, f);
      reps(c, scene, t);
      if (!bend.van) van(c, scene, t);
      if (scene.ring !== null && scene.ring !== undefined) {
        S.hint(c, scene.ring === 'hq' ? A.hqRect(L.hq, scene.hq.stage) : L.tiles[scene.ring], t);
      }
      for (const p of scene.spots || []) S.spot(c, L.tiles[p.i], p.tone, t);
      const drained = bend.drain !== null ? bend.drain : scene.drain ? 1 : 0;
      if (drained > 0) drain(c, scene, f, drained);
      else if (scene.winner === 'you' && !f.playing) PT.fx.litter(c, L.W, L.H, 61, Math.round(L.W * L.H / 4200));
      if (fade) box(c, 0, 0, L.W, fade, 0, vgrad(c, fade * 0.35, fade, C.sky, lit(0)));
      if (f.over) f.over(c);
    }

    // the welcome: shops drop in row by row, awnings unroll, bunting flies, people arrive
    function entrance(ms) {
      const shops = {}, bunt = {};
      for (let i = 0; i < 16; i++) {
        const row = i >> 2, drop = easeOut(span(ms, row * 90, row * 90 + 300));
        shops[i] = { dy: (drop - 1) * 22, alpha: drop, marks: ms > row * 90 + 340,
          unroll: backOut(span(ms, 250 + row * 60, 620 + row * 60)) };
      }
      for (let row = 0; row < 4; row++) bunt[row] = easeInOut(span(ms, 600 + row * 70, 1000 + row * 70));
      return { shops, bunting: bunt, walkers: span(ms, 900, 1200), lift: span(ms, 700, 1000) };
    }

    return { fit, theme, draw, entrance, get L() { return L; }, get sky() { return sky; } };
  }
  PT.view = Object.freeze({ make, finish });
})(globalThis.PT || (globalThis.PT = {}));
