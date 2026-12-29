// Small DOM helpers. Text is always set as text (never parsed as HTML); svg() is the one parser, for our own markup only.
// Also the address flags and vibration. Nothing here touches the page while loading.
(function (PT) {
  'use strict';
  const query = (globalThis.location && globalThis.location.search) || '';
  const flag = name => new RegExp('[?&]' + name + '=1(?:&|$)').test(query);
  const seed = /[?&]seed=(-?\d+)/.exec(query);
  PT.flags = Object.freeze({
    mute: flag('mute'), still: flag('still'), dev: flag('dev'), sw: flag('sw'), seed: seed ? +seed[1] | 0 : null,
    // every town open, for testing on this computer
    towns: /[?&]towns=all(?:&|$)/.test(query)
      && /^(localhost|127\.0\.0\.1|\[::1\])$/.test((globalThis.location && location.hostname) || ''),
  });

  function h(tag, props, ...kids) {
    const [name, ...classes] = tag.split('.'), el = document.createElement(name || 'div');
    if (classes.length) el.className = classes.join(' ');
    for (const [k, v] of Object.entries(props || {})) {
      if (v === undefined || v === null || v === false) continue;
      if (k === 'class') el.className = (el.className + ' ' + v).trim();
      else if (k === 'style' && typeof v === 'object') {
        for (const [p, x] of Object.entries(v)) if (p.startsWith('--')) el.style.setProperty(p, x); else el.style[p] = x;
      } else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
      else if (k === 'data') Object.assign(el.dataset, v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    const add = c => {
      if (c === undefined || c === null || c === false) return;
      if (Array.isArray(c)) c.forEach(add); else el.append(c.nodeType ? c : String(c));
    };
    add(kids);
    return el;
  }
  // Turns one of our own SVG strings into an element. Never pass it player text or anything read from storage.
  function svg(markup) {
    const holder = document.createElement('template');
    holder.innerHTML = markup.trim();
    return holder.content.firstElementChild;
  }
  // The app resolves the Less motion setting into <html data-motion="reduce|full">; until then the system decides.
  function reduced() {
    const set = globalThis.document && document.documentElement.dataset.motion;
    if (set) return set === 'reduce';
    return !!globalThis.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  // roll a number from one value to another; format decides how it reads
  function countTo(el, from, to, format, ms = 600) {
    cancelAnimationFrame(el._count);
    if (from === to || reduced() || document.hidden) { el.textContent = format(to); return; }
    const t0 = performance.now();
    const step = now => {
      const k = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - k, 3);
      el.textContent = format(Math.round(from + (to - from) * e));
      if (k < 1) el._count = requestAnimationFrame(step);
    };
    el._count = requestAnimationFrame(step);
  }
  // The one button. why = it cannot be used, and says so inside itself. icon is a node.
  function button(label, { onTap, primary, tone, cls, why, sub, icon, id } = {}) {
    const off = !!why;
    const el = h('button.btn', {
      type: 'button', id, class: [primary && 'primary', tone, cls].filter(Boolean).join(' '),
      'aria-disabled': off ? 'true' : null, data: primary ? { primary: '1' } : {},
    }, icon || null, h('span.btn-text', null, h('span.btn-label', null, label), (why || sub) ? h('small', null, why || sub) : null));
    el.addEventListener('click', e => {
      if (off) {
        if (PT.audio) PT.audio.play('thud');
        // a refusal that can be seen: the button shakes, each time it is tried
        el.classList.remove('shake');
        void el.offsetWidth;
        el.classList.add('shake');
        return;
      }
      if (PT.audio) PT.audio.play('tap');
      if (onTap) onTap(e);
    });
    return el;
  }
  // A screen or panel that has just changed ignores the next tap for a moment, so the second half of a double tap
  // cannot press whatever appeared under the finger. Keys (no click count) and data-quick buttons always answer.
  const SETTLE_MS = 350;
  let settled = 0;
  const settle = () => { settled = performance.now() + SETTLE_MS; };
  function guard(el) {
    el.addEventListener('click', e => {
      if (!e.detail || performance.now() >= settled || e.target.closest('[data-quick]')) return; // Skip and keys answer
      e.stopPropagation();
      e.preventDefault();
    }, true);
  }
  const clear = el => { while (el.firstChild) el.firstChild.remove(); return el; };
  PT.dom = Object.freeze({ h, svg, button, countTo, reduced, clear, settle, guard });

  // Vibration patterns, GDD 17 (milliseconds). Silent where unsupported or switched off.
  const BUZZ = {
    won: [15, 30, 15], wrong: [60], wonRival: [20, 40, 20], street: [30, 30, 60], look: [20], addon: [20], match: [20], court: [30],
    bigWon: [40, 40, 100], hire: [30], build: [15], launch: [10, 40, 10, 40, 10], fund: [30, 30, 30], fedUp: [20], closed: [40],
    rival: [40], held: [40], lose: [80], card: [15], pass: [30], fail: [60], crown: [50, 60, 50], first: [50, 50, 50, 50, 120],
    knockout: [30, 30, 60, 30, 30], win: [50, 50, 50, 50, 120], lost: [100],
  };
  PT.haptics = {
    enabled: true,
    supported: () => !!(globalThis.navigator && navigator.vibrate),
    buzz(name) {
      if (!this.enabled || !BUZZ[name] || !this.supported()) return;
      if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
      navigator.vibrate(BUZZ[name]);
    },
  };
})(globalThis.PT || (globalThis.PT = {}));
