// Starts the game. The one script that does something at load, and only in a browser.
// Also the events of the page itself: the first touch, keys, hiding, resizing and add to home screen.
(function (PT) {
  'use strict';
  if (!globalThis.document) return;
  const root = document.documentElement, $ = id => document.getElementById(id);
  if (PT.flags.still) root.dataset.motion = 'reduce';

  // http(s) only, so the game also runs from a file. On localhost the worker needs ?sw=1 (nobody tests a stale cache).
  function installable() {
    if (!/^https?:$/.test(location.protocol)) return;
    const link = (rel, href) => document.head.appendChild(PT.dom.h('link', { rel, href }));
    link('manifest', 'manifest.webmanifest');
    link('apple-touch-icon', 'icons/icon-180.png');
    const local = /^(localhost|127\.0\.0\.1|\[::1\])$|\.localhost$/.test(location.hostname);
    if (navigator.serviceWorker && (!local || PT.flags.sw)) {
      navigator.serviceWorker.register('sw.js').catch(e => console.warn(e));
    }
  }

  // ---------- keys: never needed, always extra (GDD 15.18) ----------
  const shown = el => el.offsetParent !== null && !el.closest('[inert]') && el.getAttribute('aria-disabled') !== 'true';
  function press(selector) {
    const scope = PT.overlay.isOpen ? $('layer') : $('app');
    const el = [...scope.querySelectorAll(selector)].find(shown);
    if (el) el.click();
    return !!el;
  }
  // arrows walk the buildings: four to a street, the HQ and café below
  function arrow(key) {
    const hits = [...$('town').querySelectorAll('.hit')];
    const at = hits.indexOf(document.activeElement);
    if (!hits.length || $('town').inert) return false;
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -4, ArrowDown: 4 }[key];
    const next = at < 0 ? 0 : Math.max(0, Math.min(hits.length - 1, at + step));
    hits[next].focus();
    return true;
  }
  // H, M, G and R open what the dock opens, from anywhere in the game, once it is open to you
  const PAGES = { h: 'hq', m: 'money', g: 'grow', r: 'race' };
  function page(name) {
    const { pv } = PT.loop.ctx();
    if (!pv || !pv.unlocked[name]) return false;
    PT.loop.act({ type: 'go', name, args: {} });
    return true;
  }
  function onKey(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    PT.audio.unlock();
    const key = e.key;
    let used = false;
    if (key === 'Escape') used = PT.loop.act({ type: 'back' }) !== false;
    else if (key === 'Enter') used = !e.target.closest('button,a,input') && press('[data-primary]');
    else if (key === '1' || key === '2' || key === '3') used = press(`[data-pitch="${['drops', 'price', 'people'][+key - 1]}"]`);
    else if (key.startsWith('Arrow')) used = arrow(key);
    else if ((key === 'u' || key === 'U') && !PT.overlay.isOpen) PT.loop.act({ type: 'undo' });
    else if ((key === 'e' || key === 'E') && !PT.overlay.isOpen && $('app').dataset.screen === 'game') {
      PT.loop.act({ type: 'endWeek' });
    } else if (PAGES[key.toLowerCase()] && !PT.overlay.isOpen && $('app').dataset.screen === 'game') {
      used = page(PAGES[key.toLowerCase()]);
    }
    if (used) e.preventDefault();
  }

  function listen() {
    // nothing sounds before a touch (GDD 21.22); later touches wake a sound the phone put to sleep
    addEventListener('pointerdown', () => PT.audio.unlock(), { capture: true, passive: true });
    addEventListener('keydown', onKey);
    document.addEventListener('visibilitychange', () => PT.loop.visibility(document.hidden));
    addEventListener('pagehide', () => PT.save.flush());
    addEventListener('storage', e => PT.loop.elsewhere(e.key, e.newValue)); // fired only by other tabs
    let frame = 0;
    const resized = () => {
      cancelAnimationFrame(frame);
      clearTimeout(frame);
      // a hidden page gets no frames
      frame = PT.flags.still || document.hidden ? setTimeout(PT.loop.resize, 60) : requestAnimationFrame(PT.loop.resize);
    };
    addEventListener('resize', resized);
    addEventListener('orientationchange', resized);
    addEventListener('beforeinstallprompt', e => { e.preventDefault(); PT.loop.installable(e); });
    addEventListener('appinstalled', () => PT.loop.installed());
  }

  // mouse or thumb, decided before anything is drawn (css/desk.css asks the same question for the key hints)
  PT.mouse = !!(globalThis.matchMedia && matchMedia('(hover:hover) and (pointer:fine)').matches);
  const grain = PT.world.grain();
  if (grain) root.style.setProperty('--grain', `url("${grain}")`);
  installable();
  listen();
  // testers may jump to any state: dev.js decides whether it is allowed, and switches saving off first
  const scenario = PT.dev.requested();
  if (scenario) PT.save.memoryOnly();
  PT.loop.boot({
    app: $('app'), hud: $('hud'), panel: $('panel'), side: $('side'), town: $('town'), screen: $('screen'), fx: $('fx'),
    live: $('live'),
  });
  if (scenario) PT.dev.load(scenario);
})(globalThis.PT || (globalThis.PT = {}));
