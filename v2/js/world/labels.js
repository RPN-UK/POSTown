// PT.labels: the DOM that sits over the canvas. Words (never drawn on the canvas) and the 18 tap buttons.
(function (PT) {
  'use strict';
  const FACE = 20;

  // who is speaking: a boss badge or a face from your team; a shop's own words need neither
  function speaker(who, voice) {
    if (voice === 'rival') return PT.dom.svg(PT.icons.badgeSVG(who, 18));
    if (voice === 'team') return PT.dom.svg(PT.portraits.portrait(who, 'glad', FACE));
    return null;
  }

  // Keeps one element per key, so a label is built once and then only moved.
  function words(layer) {
    const kept = new Map();
    function build(item) {
      const el = PT.dom.h('div', { class: item.cls });
      if (item.cls === 'bubble') {
        const face = speaker(item.who, item.voice);
        if (face) el.append(face);
        el.append(PT.dom.h('span', null, item.text));
        el.style.setProperty('--who', PT.showtime.colourOf(item.who));
        el.classList.add('below');
      } else el.textContent = item.text;
      layer.append(el);
      return el;
    }
    // a bubble lives in the park between the cafe and the HQ, so it never covers a button
    function park(el, room) {
      let widest = Math.max(112, room.w + 8);
      el.style.maxWidth = widest + 'px';
      // a tall quote spreads along the foot of the town rather than climbing over the bottom row of shops
      while (el.offsetHeight > room.h && widest < room.hostW - 8) {
        widest = Math.min(room.hostW - 8, widest + 44);
        el.style.maxWidth = widest + 'px';
      }
      const w = el.offsetWidth, h = el.offsetHeight;
      el.style.left = Math.round(Math.max(4, Math.min(room.hostW - w - 4, room.x + room.w / 2 - w / 2))) + 'px';
      el.style.top = Math.round(Math.max(2, room.hostH - h - 3)) + 'px';
      el.style.setProperty('--tail', Math.round(w / 2 - 7) + 'px');
    }
    // list: [{key, cls, text, x, y (host px), scale, alpha, turn, who, voice}], room = the bubble's place
    function sync(list, room) {
      const seen = new Set();
      for (const item of list) {
        const key = item.key + '|' + item.text;
        seen.add(key);
        let el = kept.get(key);
        const fresh = !el;
        if (fresh) kept.set(key, el = build(item));
        el.style.opacity = item.alpha === undefined || item.alpha >= 1 ? '' : String(Math.max(0, item.alpha));
        if (item.cls === 'bubble') {
          if (fresh || el.dataset.room !== room.key) park(el, room);
          el.dataset.room = room.key;
          continue;
        }
        // a stamp or a money chip over an edge shop is nudged back inside the town
        let left = item.x, top = item.y;
        if (/^(signed|reward)/.test(item.cls) && room.hostW) {
          const half = el.offsetWidth * (item.scale || 1) / 2 + 3, high = el.offsetHeight / 2 + 2;
          left = Math.max(half, Math.min(room.hostW - half, left));
          top = Math.max(high, top);
        }
        el.style.left = left.toFixed(1) + 'px';
        el.style.top = top.toFixed(1) + 'px';
        const turn = item.turn ? ' rotate(' + item.turn + 'deg)' : '';
        const grow = item.scale && item.scale !== 1 ? ' scale(' + item.scale.toFixed(3) + ')' : '';
        el.style.transform = turn || grow ? 'translate(-50%,-50%)' + turn + grow : '';
      }
      for (const [key, el] of kept) if (!seen.has(key)) { el.remove(); kept.delete(key); }
    }
    return { sync, clear() { for (const el of kept.values()) el.remove(); kept.clear(); } };
  }

  // Real buttons laid over the buildings: 16 shops in index order, then HQ, cafe and your billboard (tools/mobile-gate.js).
  function buttons(layer, onTap) {
    const make = (target, i) => {
      const el = PT.dom.h('button.hit', { type: 'button', data: { tap: '1', target } });
      if (i !== undefined) el.dataset.i = String(i);
      el.addEventListener('click', () => onTap(i === undefined ? { type: target } : { type: 'shop', i }));
      layer.append(el);
      return el;
    };
    const shops = Array.from({ length: 16 }, (_, i) => make('shop', i)), hq = make('hq'), cafe = make('cafe');
    const brand = make('brand'), all = [...shops, hq, cafe, brand];
    brand.hidden = true;
    const put = (el, r) => Object.assign(el.style, { left: r.x.toFixed(1) + 'px', top: r.y.toFixed(1) + 'px',
      width: r.w.toFixed(1) + 'px', height: r.h.toFixed(1) + 'px' });
    const name = (el, text) => { if (el.getAttribute('aria-label') !== text) el.setAttribute('aria-label', text); };
    return {
      place(rects) {
        rects.tiles.forEach((r, i) => put(shops[i], r));
        put(hq, rects.hq); put(cafe, rects.cafe); put(brand, rects.brand);
      },
      name(scene) {
        scene.shops.forEach((s, i) => name(shops[i], s.label || s.name));
        name(hq, scene.hq.label); name(cafe, scene.cafe.label);
        brand.hidden = !(scene.brand && scene.brand.shown);
        if (!brand.hidden) name(brand, scene.brand.label);
      },
      focus(target) {
        const named = { hq, cafe, brand };
        const el = !target ? null : target.type === 'shop' ? shops[target.i] : named[target.type];
        if (el) el.focus({ preventScroll: true });
      },
      all,
    };
  }
  PT.labels = Object.freeze({ words, buttons });
})(globalThis.PT || (globalThis.PT = {}));
