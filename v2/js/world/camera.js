// PT.camera: where everything sits. 4 x 4 shops plus the HQ strip, fitted into any box: no pan, no zoom gesture.
// Painters work in logical units; on large screens the whole town is scaled up by L.z, so proportions never change.
(function (PT) {
  'use strict';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const SIDE = 6, GAP = 6;

  // W, H = host size in CSS pixels. opt = {box: {x, y, w, h} part of the host for the board, top: margin above row 0}
  function layout(W, H, opt) {
    const o = opt || {}, box = o.box || { x: 0, y: 0, w: W, h: H };
    const large = W >= 600 && H >= 520, wide = W > H;
    const big = W >= 640 && H >= 640;
    const z = large ? clamp(Math.min(box.w, box.h) / 540, 1, big ? 1.6 : 1.4) : 1;
    // tile limits in screen pixels (GDD 15): 112 high on a phone, 180 x 160 on a small wide screen, 224 x 196 on a big one
    const maxTw = (big ? 224 : large ? (wide ? 180 : 160) : 140) / z, maxTh = (big ? 196 : large ? (wide ? 160 : 150) : 112) / z;
    const bx = box.x / z, by = box.y / z, bw = box.w / z, bh = box.h / z;
    const top = o.top === undefined ? 8 : o.top;
    const hqH = clamp((bh - top) * 0.15, 46, large ? 92 : 84);
    let pitch = (bh - top - hqH) / 4;
    const road = clamp(pitch * 0.155, 8, large ? 24 : 17);
    const th = clamp(pitch - road, 34, maxTh);
    const tw = Math.min((bw - SIDE * 2 - GAP * 3) / 4, maxTw, Math.max(82, th * 1.62));
    let topY = by + top;
    const roomy = th + road * 1.9;
    if (pitch > roomy) {
      topY += (pitch - roomy) * 4 * 0.45;
      pitch = roomy;
    }
    const x0 = bx + (bw - tw * 4 - GAP * 3) / 2, y0 = topY + (pitch - road - th) / 2;
    const tiles = [], roads = [];
    for (let i = 0; i < 16; i++) tiles.push({ x: x0 + (i % 4) * (tw + GAP), y: y0 + Math.floor(i / 4) * pitch, w: tw, h: th });
    for (let i = 0; i < 4; i++) roads.push({ y: y0 + i * pitch + th + 2, h: clamp(pitch - th - 3.5, 5, 24) });
    const hqY = topY + 4 * pitch, all = tw * 4 + GAP * 3;
    const cafe = { x: x0, y: hqY + 1, w: tw * 1.18, h: hqH - 4 };
    const hq = { x: x0 + all - tw * 1.6, y: hqY + 1, w: tw * 1.6, h: hqH - 4 };
    const park = { x: cafe.x + cafe.w + GAP, y: hqY + 1, w: hq.x - GAP * 2 - cafe.x - cafe.w, h: hqH - 4 };
    return { W: W / z, H: H / z, z, hostW: W, hostH: H, large, tw, th, gap: GAP, x0, pitch, top: topY, hqY, tiles, roads,
      cafe, hq, park, box: { x: bx, y: by, w: bw, h: bh } };
  }
  const scale = (r, z) => ({ x: r.x * z, y: r.y * z, w: r.w * z, h: r.h * z });
  // Tap rectangles in host CSS pixels: shops are their tile; HQ and cafe grow to 44 x 44 without touching a shop.
  function targets(L) {
    const tiles = L.tiles.map(t => scale(t, L.z));
    const floor = tiles[15].y + tiles[15].h + 1;
    const grow = r => {
      const s = scale(r, L.z), w = Math.max(44, s.w), bottom = Math.min(L.hostH, s.y + Math.max(s.h, 44));
      const y = Math.max(floor, Math.min(s.y - 6 * L.z, bottom - 44));
      const x = Math.max(0, Math.min(L.hostW - w, s.x + (s.w - w) / 2));
      return { x, y, w, h: bottom - y };
    };
    return { W: L.hostW, H: L.hostH, tiles, hq: grow(L.hq), cafe: grow(L.cafe), brand: grow(L.park) };
  }
  PT.camera = Object.freeze({ layout, targets, scale });
})(globalThis.PT || (globalThis.PT = {}));
