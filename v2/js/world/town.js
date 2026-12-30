// PT.world: mounts the town in a host element and plays what happens in it (docs/ARCHITECTURE.md section 9).
// Timers keep the time, so a play always ends; animation frames only make it smooth.
(function (PT) {
  'use strict';
  const STATIC_MS = 2400, ENTER_MS = 1200;
  // battery: untouched for a while the town idles at 10 frames a second; under a sheet it is only checked on
  const IDLE_MS = 5000, SLOW_MS = 100, COVERED_MS = 500;
  const now = () => performance.now();
  const calm = () => ({ shops: {}, hq: {}, cafe: {}, bunting: {}, gold: {}, drain: null, van: false });
  const ratio = () => Math.min(globalThis.devicePixelRatio || 1, 3);
  const warn = e => console.warn(e);

  function mount(host, opts) {
    const o = opts || {}, mode = o.mode || 'game', view = PT.view.make();
    const h = PT.dom.h, canvas = h('canvas', { role: 'img' }), wordLayer = h('div.labels');
    const hitLayer = mode === 'game' ? h('div.hits') : null, c = canvas.getContext('2d');
    host.classList.add('world');
    host.append(canvas, wordLayer);
    if (hitLayer) host.append(hitLayer);
    const words = PT.labels.words(wordLayer);
    const hits = hitLayer ? PT.labels.buttons(hitLayer, target => { if (o.onTap) o.onTap(target); }) : null;
    const s = { scene: null, show: null, intro: null, insets: null, size: '', paused: false, dead: false, raf: 0, last: 0,
      flown: false, timer: 0, used: now() };
    const still = () => PT.flags.still || (o.reduced ? o.reduced() : PT.dom.reduced());
    const moving = () => !s.dead && !s.paused && !document.hidden && !still();

    // ---------- size ----------
    function fit(force) {
      const w = host.clientWidth, ht = host.clientHeight;
      if (!w || !ht) return false;
      const dpr = ratio(), key = [w, ht, dpr, JSON.stringify(s.insets)].join();
      if (key === s.size && !force) return true;
      s.size = key;
      view.fit(w, ht, dpr, s.insets, mode);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(ht * dpr);
      if (hits) hits.place(PT.camera.targets(view.L));
      words.clear();
      return true;
    }

    // ---------- one picture ----------
    // where the town is on the fx canvas, which covers the whole app
    function placed(scene) {
      const L = view.L, fx = o.fx && o.fx.clientWidth ? o.fx : null;
      if (!fx) return { L, scene, fx: null, toFx: p => p, cash: { x: 22, y: 6 } };
      const a = fx.getBoundingClientRect(), b = host.getBoundingClientRect();
      const toFx = p => ({ x: b.left - a.left + p.x * L.z, y: b.top - a.top + p.y * L.z });
      const at = o.cashPoint && o.cashPoint();
      return { L, scene, fx, toFx, cash: at ? { x: at.x - a.left, y: at.y - a.top } : { x: b.left - a.left + 24, y: 8 } };
    }
    function flying(x, plan, ms) {
      if (!x.fx) {
        if (plan) PT.showtime.sky(c, x, plan, ms);
        return;
      }
      if (!plan && !s.flown) return;
      const dpr = ratio(), w = Math.round(x.fx.clientWidth * dpr), ht = Math.round(x.fx.clientHeight * dpr);
      if (x.fx.width !== w || x.fx.height !== ht) { x.fx.width = w; x.fx.height = ht; }
      const g = x.fx.getContext('2d');
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, x.fx.clientWidth, x.fx.clientHeight);
      if (plan) PT.showtime.sky(g, x, plan, ms);
      s.flown = !!plan;
    }
    function labelled(x, scene, bend, ms) {
      if (s.intro) { words.sync([], {}); return; }
      const L = view.L, z = L.z, text = Math.max(1, Math.min(1.3, z)), list = [];
      const covered = new Set((scene.reps || []).map(r => r.shop));
      for (const shop of scene.shops) {
        if (scene.plain || shop.tag !== 'short' || !shop.short) continue;
        if ((bend.shops[shop.i] || {}).hideTag || covered.has(shop.i)) continue;
        const b = L.tiles[shop.i], lift = scene.selected === shop.i ? 3 : 0;
        const at = PT.sprites.tagAt({ x: b.x, y: b.y - lift, w: b.w, h: b.h }, shop);
        list.push({ key: 'num' + shop.i, cls: 'num', text: String(shop.short), x: (at.x + 6 * at.k) * z, y: at.y * z,
          scale: text * at.k });
      }
      list.push(...PT.plots.words(scene, L, z));
      // the ending's card covers the foot of the town, where these two would be half hidden
      const names = mode === 'ending' ? {} : scene.text || {};
      if (names.hq) {
        const r = PT.landmarks.hqRect(L.hq, scene.hq.stage), annex = scene.hq.stage >= 2 ? L.hq.w * 0.17 : 0;
        list.push({ key: 'hq', cls: 'tagname', text: names.hq, x: (r.x - annex - 17) * z, y: (L.hq.y + L.hq.h - 8) * z,
          scale: text });
      }
      if (names.mums && L.hq.h >= 40) {
        list.push({ key: 'mums', cls: 'tagname', text: names.mums, x: (L.cafe.x + L.cafe.w * 0.36) * z,
          y: (L.cafe.y + 5) * z, scale: text });
      }
      if (s.show) {
        for (const w of PT.showtime.words(x, s.show.plan, ms, s.show.still)) {
          list.push(Object.assign(w, { x: w.x * z, y: w.y * z, scale: (w.scale || 1) * text }));
        }
      }
      words.sync(list, { key: s.size, x: L.park.x * z, w: L.park.w * z, h: L.hq.h * z, hostW: L.hostW, hostH: L.hostH });
    }
    const clock = () => {
      const show = s.show;
      return !show || show.still ? 0 : show.at + (show.running ? now() - show.since : 0);
    };
    function draw() {
      if (s.dead || !s.scene || !fit()) return;
      const show = s.show, playing = !!show && !show.still, ms = clock();
      const scene = playing && !show.done ? show.player.scene(ms) : s.scene;
      const bend = playing ? PT.showtime.bends(show.plan, ms) : calm(), x = placed(scene);
      view.draw(c, scene, {
        t: moving() ? now() / 1000 : 0, bend, playing,
        intro: s.intro ? view.entrance(now() - s.intro.from) : null,
        under: playing ? g => PT.showtime.under(g, x, show.plan, ms) : null,
        over: playing ? g => PT.showtime.over(g, x, show.plan, ms) : null,
      });
      flying(x, playing ? show.plan : null, ms);
      labelled(x, scene, bend, ms);
      if (scene.text && canvas.getAttribute('aria-label') !== scene.text.town) canvas.setAttribute('aria-label', scene.text.town);
    }

    // ---------- frames: every one while something happens, about 30 a second at rest, then slower (see above) ----------
    const busy = () => !!(s.show || s.intro);
    const covered = () => !!document.querySelector('[aria-modal="true"]');
    function frame() {
      s.raf = s.timer = 0;
      if (!moving()) return;
      const t = now();
      if (busy() || (t - s.last >= 32 && !covered())) { s.last = t; draw(); }
      run();
    }
    function run() {
      if (s.raf || s.timer || !moving()) return;
      if (!busy() && covered()) s.timer = setTimeout(frame, COVERED_MS);
      else if (!busy() && now() - s.used > IDLE_MS) s.timer = setTimeout(frame, SLOW_MS);
      else s.raf = requestAnimationFrame(frame);
    }
    function halt() {
      if (s.raf) cancelAnimationFrame(s.raf);
      clearTimeout(s.timer);
      s.raf = s.timer = 0;
    }
    // a touch or a key, or something starting to happen: back to the quicker rate at once
    function wake() {
      s.used = now();
      if (!s.timer) return;
      halt();
      run();
    }

    // ---------- plays ----------
    function beat(b) {
      if (!o.onBeat) return;
      try { o.onBeat(b.name, b.info); } catch (e) { warn(e); }
    }
    function tick() {
      const show = s.show;
      if (!show || show.still) return;
      const ms = clock() + 4;
      show.player.scene(ms);
      for (const b of show.player.beats(ms)) beat(b);
      if (s.show !== show) return; // a beat moved on to something else
      if (!show.done && ms >= show.plan.resolve) { show.done = true; show.resolve(); }
      if (ms >= show.plan.tail) { s.show = null; draw(); return; }
      draw();
      arm();
    }
    function arm() {
      const show = s.show;
      clearTimeout(show.timer);
      if (!show.running) return;
      const ms = clock(), next = show.plan.beats.find(b => b.at > ms);
      const at = Math.min(next ? next.at : Infinity, show.done ? Infinity : show.plan.resolve, show.plan.tail, ms + 250);
      show.timer = setTimeout(tick, Math.max(0, at - ms));
    }
    function endPlay() {
      const show = s.show;
      if (!show) return;
      clearTimeout(show.timer);
      s.show = null;
      if (!show.done) { show.done = true; show.resolve(); }
    }
    function endIntro() {
      const intro = s.intro;
      if (!intro) return;
      clearTimeout(intro.timer);
      s.intro = null;
      intro.resolve();
    }
    // nothing moves: the end state at once, its words for a moment, every beat now
    function atOnce(plan) {
      s.show = { plan, still: true, done: true, timer: setTimeout(() => { s.show = null; draw(); }, STATIC_MS) };
      draw();
      for (const b of plan.beats) beat(b);
      return Promise.resolve();
    }
    function play(events, before, after) {
      endPlay();
      endIntro();
      if (s.dead || !after) return Promise.resolve();
      s.scene = after;
      if (hits) hits.name(after);
      let plan, player;
      try {
        plan = PT.anim.build(events, before, after);
        player = PT.replay.player(plan, before, after);
      } catch (e) {
        warn(e);
        draw();
        return Promise.resolve();
      }
      if (still() || document.hidden) return atOnce(plan);
      return new Promise(resolve => {
        s.show = { plan, player, at: 0, since: now(), running: !s.paused, resolve, done: false, still: false, timer: 0 };
        tick();
        wake();
        run();
      });
    }

    // ---------- the outside world ----------
    function swallow(e) {
      if (!(s.intro || (s.show && !s.show.done))) return;
      e.stopPropagation();
      e.preventDefault();
      town.skip();
    }
    function visibility() {
      if (document.hidden) { town.skip(); halt(); } else { draw(); run(); }
    }
    host.addEventListener('click', swallow, true);
    document.addEventListener('visibilitychange', visibility);
    const INPUT = ['pointerdown', 'keydown'];
    for (const type of INPUT) document.addEventListener(type, wake, true);
    const watcher = globalThis.ResizeObserver ? new ResizeObserver(() => draw()) : null;
    if (watcher) watcher.observe(host);

    const town = {
      setScene(scene) {
        view.theme(scene.town);
        if (s.dead || !scene) return;
        if (s.show && !s.show.done) endPlay();
        s.scene = scene;
        if (hits) hits.name(scene);
        draw();
        run();
      },
      play,
      skip() { endIntro(); endPlay(); draw(); },
      enter() {
        endIntro();
        if (s.dead || !s.scene || still() || document.hidden) { draw(); return Promise.resolve(); }
        return new Promise(resolve => {
          s.intro = { from: now(), resolve, timer: setTimeout(() => { endIntro(); draw(); }, ENTER_MS) };
          draw();
          wake();
          run();
        });
      },
      resize() { endIntro(); endPlay(); fit(true); draw(); run(); },
      layout() {
        fit();
        return view.L ? PT.camera.targets(view.L) : null;
      },
      setInsets(insets) { s.insets = insets; draw(); },
      focus(target) { if (hits) hits.focus(target); },
      pause() {
        s.paused = true;
        halt();
        const show = s.show;
        if (show && !show.still && show.running) { show.at = clock(); show.running = false; clearTimeout(show.timer); }
      },
      resume() {
        s.paused = false;
        const show = s.show;
        if (show && !show.still && !show.running) { show.since = now(); show.running = true; tick(); }
        draw();
        run();
      },
      destroy() {
        endIntro();
        endPlay();
        flying(view.L ? placed(s.scene) : { fx: null }, null, 0);
        s.dead = true;
        halt();
        if (watcher) watcher.disconnect();
        host.removeEventListener('click', swallow, true);
        document.removeEventListener('visibilitychange', visibility);
        for (const type of INPUT) document.removeEventListener(type, wake, true);
        for (const el of [canvas, wordLayer, hitLayer]) if (el) el.remove();
        host.classList.remove('world');
      },
      // for the world's own test page: the picture at a millisecond of a play, without waiting
      seek(events, before, after, ms) {
        endPlay();
        endIntro();
        const plan = PT.anim.build(events, before, after);
        s.scene = after;
        s.show = { plan, player: PT.replay.player(plan, before, after), at: ms, since: 0, running: false, done: false,
          still: false, timer: 0, resolve: () => undefined };
        draw();
        return plan;
      },
      get playing() { return !!s.show && !s.show.done; },
    };
    return Object.freeze(town);
  }

  const icon = (name, size) => PT.dom.svg(PT.icons.svg(name, size || 24));
  const badge = (owner, size) => PT.dom.svg(PT.icons.badgeSVG(owner, size || 24));
  const heart = (size, gold) => PT.dom.svg(PT.icons.heartSVG(size || 16, gold));
  const portrait = (who, mood, size) => PT.dom.svg(PT.portraits.portrait(who, mood, size || 48));
  const wordmark = () => PT.dom.svg(PT.wordmark.markup());
  const grain = () => PT.wordmark.grain();
  const drawCutaway = (canvas, shop) => PT.cutaway.paint(canvas, shop);
  const drawFront = (canvas, shop) => PT.sprites.front(canvas, shop, ratio());

  function drawCardArt(canvas, motif) {
    const w = canvas.clientWidth || 92, dpr = ratio();
    canvas.width = canvas.height = Math.round(w * dpr);
    const c = canvas.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    PT.cardart.draw(c, motif, w);
  }
  // One entry of the key in How to play, drawn exactly as the town draws it. 30 by 30.
  function drawSign(canvas, id) {
    const dpr = ratio(), S = 30;
    canvas.width = canvas.height = Math.round(S * dpr);
    const c = canvas.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (id === 'rep') { PT.people.rep(c, 15, 28, 1.3, 'titan', 0); return; }
    // on a shop the number of hearts missing stands beside the lock: here a heart stands for it
    if (id === 'short') { PT.icons.tag(c, 'short', 15, 15, 0); PT.icons.heart(c, 21, 15.5, 7, PT.pal.C.bad); return; }
    const kind = id === 'need' ? 'need:stock' : id;
    PT.icons.tag(c, kind, 15, id === 'ready' ? 14 : 15, 0);
  }
  // The town alone, for the share picture: laid out like a phone and drawn at the size asked for.
  function snapshot(scene, width, height) {
    const canvas = document.createElement('canvas'), view = PT.view.make(), W = 430, H = Math.round(W * height / width);
    canvas.width = width;
    canvas.height = height;
    view.theme(scene.town);
    view.fit(W, H, width / W, { top: Math.round(H * 0.11) }, 'ending');
    view.draw(canvas.getContext('2d'), scene, { t: 0, bend: calm(), playing: false });
    return canvas;
  }

  PT.world = Object.freeze({
    mount, icon, badge, heart, portrait, wordmark, grain, drawCutaway, drawCardArt, drawSign, snapshot, drawFront,
  });
})(globalThis.PT || (globalThis.PT = {}));
