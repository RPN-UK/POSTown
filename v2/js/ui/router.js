// PT.router: which panel shows, and Back (docs/ARCHITECTURE.md section 10).
// The app's handler gets Back first. What it does not use follows the map below. One history entry of our own
// traps the phone's Back button; it is pushed after the first touch, as browsers ignore entries made before one.
(function (PT) {
  'use strict';
  // where Back leads: anything not named goes to idle, and idle opens the menu
  const BACK_TO = {
    idle: 'menu', hqDetail: 'hq', growDetail: 'grow', settings: 'menu', howto: 'menu', record: 'menu', about: 'menu', confirm: 'menu',
  };
  let current = { name: 'idle', args: {} };
  let handler = null, listening = false, armed = false, touched = false;
  const listeners = [];

  function trap() {
    const h = globalThis.history;
    if (!listening || !touched || armed || !h || !h.pushState) return;
    h.pushState({ postown: 1 }, '');
    armed = true;
  }

  function set(name, args) {
    current = { name, args };
    listeners.forEach(fn => fn(current));
    trap();
  }

  const go = (name, args = {}) => set(name, args);
  const reset = () => set('idle', {});

  // true when the Back press was used
  function back() {
    if (handler && handler()) return true;
    set(BACK_TO[current.name] || 'idle', {});
    return true;
  }

  function listen() {
    if (listening || !globalThis.addEventListener || !globalThis.history) return;
    listening = true;
    const first = () => { touched = true; trap(); };
    globalThis.addEventListener('pointerdown', first, { capture: true, passive: true });
    globalThis.addEventListener('keydown', first, { capture: true });
    globalThis.addEventListener('popstate', () => {
      armed = false;
      // the handler says no on the welcome screen: our own entry is spent, so go back once more and leave
      if (handler ? handler() : back()) trap();
      else if (globalThis.history.back) globalThis.history.back();
    });
  }

  PT.router = Object.freeze({
    route: () => current, go, back, reset, listen,
    onChange(fn) { listeners.push(fn); },
    setBackHandler(fn) { handler = fn; },
  });
})(globalThis.PT || (globalThis.PT = {}));
