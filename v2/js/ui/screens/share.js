// The share picture (GDD 15.16): 1080 x 1350 with the final town, the ending, grade, stars, a challenge and the
// stamp. No personal data; nothing is uploaded. The only place the canvas draws words (GDD 15.1).
(function (PT) {
  'use strict';
  const NS = PT.screens || (PT.screens = {});
  const W = 1080, H = 1350, FILE = 'postown.png';
  const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  const TOWN = { x: 40, y: 210, w: 1000, h: 660 };
  let cached = null; // {key, blob}

  const keyOf = vm => JSON.stringify([vm.title, vm.grade, vm.facts, vm.stars]);

  // text centred at x, made smaller until it fits
  function words(c, text, x, y, size, { bold, color, max = W - 80, align = 'center' } = {}) {
    let px = size;
    do { c.font = `${bold ? 700 : 400} ${px}px ${FONT}`; px -= 2; } while (c.measureText(text).width > max && px > 20);
    c.fillStyle = color;
    c.textAlign = align;
    c.textBaseline = 'alphabetic';
    c.fillText(text, x, y);
  }

  function box(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  function star(c, x, y, r) {
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5, d = i % 2 ? r * 0.45 : r;
      c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
    }
    c.closePath();
    c.fill();
    c.stroke();
  }

  // the game's own sign, as a picture; null where the browser will not draw it
  function sign() {
    return new Promise(resolve => {
      const svg = PT.world.wordmark();
      if (!svg || !svg.childElementCount) { resolve(null); return; }
      svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      svg.setAttribute('width', '520');
      svg.setAttribute('height', '164');
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => resolve(null);
      image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(svg));
    });
  }

  function paint(vm, mark) {
    const { C } = PT.pal, canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const c = canvas.getContext('2d');
    c.fillStyle = C.paper;
    c.fillRect(0, 0, W, H);
    if (mark) c.drawImage(mark, (W - 520) / 2, 24, 520, 164);
    else words(c, 'POStown', W / 2, 150, 120, { bold: true, color: C.you });

    const town = PT.world.snapshot(vm.scene, TOWN.w, TOWN.h);
    c.save();
    box(c, TOWN.x, TOWN.y, TOWN.w, TOWN.h, 36);
    c.fillStyle = C.grass;
    c.fill();
    c.clip();
    if (town && town.width && town.height) c.drawImage(town, TOWN.x, TOWN.y, TOWN.w, TOWN.h);
    c.restore();

    words(c, vm.title, W / 2, 970, 84, { bold: true, color: C.ink });
    const facts = Array.isArray(vm.facts) ? vm.facts.join(' · ') : vm.facts;
    words(c, facts, W / 2, 1034, 40, { color: C.muted });

    // grade and stars side by side, centred
    c.font = `700 40px ${FONT}`;
    const pill = c.measureText(vm.grade).width + 56;
    const list = vm.stars || [];
    const widths = list.map(label => c.measureText(label).width + 66);
    let x = (W - pill - widths.reduce((a, b) => a + b + 24, 0)) / 2;
    c.fillStyle = C.sun;
    box(c, x, 1070, pill, 68, 34);
    c.fill();
    words(c, vm.grade, x + pill / 2, 1118, 40, { bold: true, color: C.ink, max: pill });
    x += pill + 24;
    list.forEach((label, i) => {
      c.fillStyle = C.gold;
      c.strokeStyle = C.ink;
      c.lineWidth = 3;
      star(c, x + 24, 1104, 24);
      words(c, label, x + 58, 1118, 40, { bold: true, color: C.ink, align: 'left', max: widths[i] });
      x += widths[i] + 24;
    });

    words(c, vm.challenge, W / 2, 1232, 60, { bold: true, color: C.you });
    words(c, vm.stamp, W - 40, H - 36, 30, { color: C.muted, align: 'right' });
    return canvas;
  }

  const toBlob = canvas => new Promise((resolve, reject) => {
    canvas.toBlob(blob => (blob ? resolve(blob) : reject(new Error('no picture'))), 'image/png');
  });

  function make(vm) {
    const key = keyOf(vm);
    if (cached && cached.key === key) return Promise.resolve(cached.blob);
    return sign()
      .then(mark => toBlob(paint(vm, mark)).catch(() => toBlob(paint(vm, null))))
      .then(blob => { cached = { key, blob }; return blob; });
  }

  function save(blob) {
    const url = URL.createObjectURL(blob);
    const link = PT.dom.h('a', { href: url, download: FILE });
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }

  // The phone's own share sheet where it takes a picture, else the PNG is saved. The ready picture is used
  // at once, so the share still counts as the player's tap.
  function hand(vm, blob) {
    const file = typeof File === 'function' ? new File([blob], FILE, { type: 'image/png' }) : null;
    if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
      return navigator.share({ files: [file], title: vm.title, text: vm.challenge }).catch(e => {
        if (e && e.name !== 'AbortError') save(blob);
      });
    }
    save(blob);
    return Promise.resolve();
  }

  function send(vm) {
    if (cached && cached.key === keyOf(vm)) return hand(vm, cached.blob);
    return make(vm).then(blob => hand(vm, blob));
  }

  NS.share = Object.freeze({ make, send });
})(globalThis.PT || (globalThis.PT = {}));
