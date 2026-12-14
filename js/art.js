// ---------- Procedural pixel art (all textures drawn at boot; 1 art-pixel = 2 screen px, tile = 16 art px) ----------
const S = 2;
function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; return { c, g }; }
function R(g, x, y, w, h, col) { g.fillStyle = col; g.fillRect(Math.round(x * S), Math.round(y * S), Math.round(w * S), Math.round(h * S)); }
function rngf(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const f = amt < 0 ? 0 : 255, p = Math.abs(amt);
  r = Math.round((f - r) * p + r); g = Math.round((f - g) * p + g); b = Math.round((f - b) * p + b);
  return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}
function hash(x, y) { let h = x * 374761393 + y * 668265263; h = (h ^ (h >> 13)) * 1274126177; return ((h ^ (h >> 16)) >>> 0) / 4294967296; }

// ---------- Ground ----------
function buildGround(grid) {
  const { c, g } = cv(MW * TILE, MH * TILE);
  const rnd = rngf(11);
  for (let ty = 0; ty < MH; ty++) for (let tx = 0; tx < MW; tx++) {
    const t = grid[ty][tx], ax = tx * 16, ay = ty * 16;
    if (t === 'g') {
      const tone = hash(tx >> 1, ty >> 1);
      const base = tone < .3 ? '#74b04f' : tone < .7 ? '#79b653' : '#80bc58';
      R(g, ax, ay, 16, 16, base);
      for (let i = 0; i < 26; i++) {
        const x = (rnd() * 16) | 0, y = (rnd() * 16) | 0, k = rnd();
        R(g, ax + x, ay + y, 1, 1, k < .55 ? '#69a448' : k < .85 ? '#8cc861' : '#5e9a40');
      }
      for (let i = 0; i < 2; i++) { const x = 1 + ((rnd() * 13) | 0), y = 2 + ((rnd() * 12) | 0); R(g, ax + x, ay + y, 1, 2, '#5a9640'); R(g, ax + x + 1, ay + y + 1, 1, 1, '#5a9640'); }
      if (rnd() < .035) { const x = 2 + ((rnd() * 11) | 0), y = 2 + ((rnd() * 11) | 0); const col = ['#fff3a8', '#ffffff', '#ff9ab0', '#c9a4ff'][(rnd() * 4) | 0]; R(g, ax + x, ay + y, 1, 1, col); R(g, ax + x, ay + y + 1, 1, 1, '#4f8a38'); }
    } else if (t === 's') {
      R(g, ax, ay, 16, 16, '#dccfb4');
      R(g, ax, ay + 7, 16, 1, '#c8baa0'); R(g, ax + 7, ay, 1, 7, '#c8baa0'); R(g, ax + 15, ay + 8, 1, 8, '#c8baa0');
      R(g, ax, ay, 16, 1, '#e8dcc4');
      for (let i = 0; i < 10; i++) R(g, ax + ((rnd() * 16) | 0), ay + ((rnd() * 16) | 0), 1, 1, rnd() < .5 ? '#cfc2a6' : '#e6dac0');
    } else if (t === 'k') {
      R(g, ax, ay, 16, 16, '#5b606d');
      for (let i = 0; i < 20; i++) R(g, ax + ((rnd() * 16) | 0), ay + ((rnd() * 16) | 0), 1, 1, rnd() < .5 ? '#666c7a' : '#4f5461');
      if (grid[ty][tx - 1] !== 'k' || tx % 1 === 0) R(g, ax, ay, 1, 16, 'rgba(235,235,240,.55)');
      if (rnd() < .06) R(g, ax + 4 + ((rnd() * 6) | 0), ay + 6 + ((rnd() * 6) | 0), 4, 2, 'rgba(20,20,26,.35)');
    } else if (t === 'r') {
      R(g, ax, ay, 16, 16, '#4c5262');
      for (let i = 0; i < 18; i++) R(g, ax + ((rnd() * 16) | 0), ay + ((rnd() * 16) | 0), 1, 1, rnd() < .5 ? '#565d6f' : '#434858');
      const c = Math.round(roadCenter(ty));
      if (tx === c && ty !== 10) for (let k = 0; k < 2; k++) R(g, ax + 7, ay + k * 8 + 1, 2, 5, '#e8d27a');
      if (tx === c - 1) R(g, ax, ay, 1, 16, '#9a9ca6'); if (tx === c + 1) R(g, ax + 15, ay, 1, 16, '#9a9ca6');
      if (ty === 10) for (let k = 0; k < 4; k++) R(g, ax + 1, ay + 1 + k * 4, 14, 2, '#e8e8ee');
    } else if (t === 'p' || t === 't') {
      R(g, ax, ay, 16, 16, t === 'p' ? '#cdb98f' : '#d3c196');
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
        const off = (j % 2) * 2; R(g, ax + i * 4 + off, ay + j * 4, 4, 1, '#b9a57c'); R(g, ax + i * 4 + off, ay + j * 4, 1, 4, '#b9a57c');
        if (rnd() < .3) R(g, ax + i * 4 + off + 1, ay + j * 4 + 1, 2, 2, '#dccaa0');
      }
    }
  }
  // flower beds
  FLOWERS.forEach(([fx, fy], k) => {
    const cols = [['#ff7a9a', '#ffd0dc'], ['#ffd24a', '#fff3a8'], ['#b58cff', '#e4d4ff'], ['#ff9a4a', '#ffd0a0']][k % 4];
    for (let i = 0; i < 9; i++) {
      const x = fx * 16 + 2 + ((rnd() * 12) | 0), y = fy * 16 + 4 + ((rnd() * 10) | 0);
      R(g, x, y + 1, 1, 2, '#3f7d38'); R(g, x, y, 1, 1, cols[i % 2]); R(g, x - 1, y, 1, 1, cols[(i + 1) % 2]);
    }
  });
  return c;
}

// ---------- Furniture ----------
function floorPattern(g, b, w, h) {
  const p = b.pal;
  for (let ty = 0; ty < h; ty++) for (let tx = 0; tx < w; tx++) {
    const ax = tx * 16, ay = ty * 16;
    if (b.kind === 'bakery') { for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) R(g, ax + i * 8, ay + j * 8, 8, 8, (i + j) % 2 ? p.floor2 : p.floor); }
    else if (b.kind === 'office') { R(g, ax, ay, 16, 16, (tx + ty) % 2 ? p.floor : p.floor2); R(g, ax, ay, 16, 1, shade(p.floor, -.1)); R(g, ax, ay, 1, 16, shade(p.floor, -.1)); if ((tx * 7 + ty * 3) % 5 === 0) R(g, ax + 5, ay + 5, 2, 1, shade(p.floor, .12)); }
    else if (b.kind === 'shop') { R(g, ax, ay, 16, 16, p.floor); R(g, ax, ay + 15, 16, 1, p.floor2); R(g, ax + 15, ay, 1, 16, p.floor2); R(g, ax + 1, ay + 1, 6, 1, '#e4dfd2'); }
    else { // wood planks
      for (let j = 0; j < 4; j++) { R(g, ax, ay + j * 4, 16, 4, (j + tx + ty) % 2 ? p.floor : p.floor2); R(g, ax, ay + j * 4 + 3, 16, 1, shade(p.floor2, -.12)); R(g, ax + ((j * 5 + tx * 3) % 14) + 1, ay + j * 4, 1, 4, shade(p.floor2, -.12)); }
    }
  }
}
function chairArt(g, x, y, dir, col) {
  const w = col || '#8a5a34';
  if (dir === 'd' || dir === 'u') { R(g, x + 4, y + 5, 8, 7, w); R(g, x + 5, y + 6, 6, 5, shade(w, .2)); R(g, x + 4, y + (dir === 'd' ? 3 : 12), 8, 2, shade(w, -.2)); }
  else { R(g, x + 4, y + 4, 8, 8, w); R(g, x + 5, y + 5, 6, 6, shade(w, .2)); R(g, x + (dir === 'r' ? 3 : 11), y + 3, 2, 10, shade(w, -.2)); }
}
function drawFurn(g, b, f) {
  const [k, lx, ly, n, o] = f; const x = lx * 16, y = ly * 16; n; const len = n || 1; o;
  const opt = o || {};
  switch (k) {
    case 'oven': {
      R(g, x, y, 16 * len, 16, '#7a4636'); R(g, x, y, 16 * len, 3, '#5a3226');
      for (let i = 0; i < len; i++) {
        R(g, x + i * 16 + 2, y + 3, 12, 11, '#8e5242');
        for (let j = 0; j < 4; j++) R(g, x + i * 16 + 2, y + 3 + j * 3, 12, 1, '#6e3a2c');
        R(g, x + i * 16 + 4, y + 6, 8, 7, '#241612'); R(g, x + i * 16 + 5, y + 5, 6, 1, '#241612'); R(g, x + i * 16 + 5, y + 12, 6, 1, '#4a2a20');
      }
      R(g, x + 1, y + 14, 16 * len - 2, 2, '#4a2a20'); break;
    }
    case 'ptable': {
      R(g, x, y + 3, 16 * len, 11, '#b98a58'); R(g, x, y + 3, 16 * len, 2, '#d3a874'); R(g, x, y + 13, 16 * len, 3, '#7a5430');
      R(g, x + 4, y + 6, 6, 4, '#f4eadb'); R(g, x + 5, y + 7, 4, 2, '#e8d4ae'); R(g, x + 18, y + 7, 7, 3, '#f4eadb'); R(g, x + 22, y + 6, 4, 2, '#8a8a92'); break;
    }
    case 'counter': {
      for (let i = 0; i < len; i++) {
        R(g, x + i * 16, y + 2, 16, 11, '#c28850'); R(g, x + i * 16, y + 2, 16, 3, '#dba46a'); R(g, x + i * 16, y + 5, 16, 1, '#a8703c');
        R(g, x + i * 16, y + 13, 16, 3, '#7a4c28'); R(g, x + i * 16, y + 13, 16, 1, '#5c3a1e');
        if (i < len - 1) R(g, x + i * 16 + 15, y + 5, 1, 11, '#a8703c');
      }
      if (opt.till) { const tx = x + 16 + 3; R(g, tx, y - 1, 10, 7, '#6a7078'); R(g, tx + 1, y, 8, 3, '#7fe0a0'); R(g, tx + 1, y + 4, 8, 2, '#4a5058'); }
      if (opt.cups) { for (let i = 0; i < 3; i++) { R(g, x + 4 + i * 14, y + 1, 4, 4, '#f4f0e8'); R(g, x + 8 + i * 14, y + 2, 1, 2, '#f4f0e8'); } }
      break;
    }
    case 'wdesk': {
      const up = opt.up; // up: chair is above the desk (viewer sees desk front)
      R(g, x, y + 3, 16, 11, '#d6c3a0'); R(g, x, y + 3, 16, 2, '#ece0c4'); R(g, x, y + 13, 16, 3, '#8a7656');
      R(g, x + 3, y + (up ? 6 : 1), 10, 7, '#2a2c34'); R(g, x + 4, y + (up ? 7 : 2), 8, 5, '#6aa0d8'); R(g, x + 4, y + (up ? 7 : 2), 8, 1, '#a8d0f0'); R(g, x + 6, y + (up ? 13 : 8), 4, 1, '#2a2c34');
      R(g, x + 1, y + (up ? 8 : 9), 3, 3, '#f4f0e0'); R(g, x + 12, y + (up ? 9 : 10), 2, 2, '#e8c24a');
      chairArt(g, x, up ? y - 16 : y + 16, up ? 'd' : 'u', '#3a4254'); break;
    }
    case 'mtable': {
      R(g, x - 2, y + 2, 16 * len + 4, 12, '#a07a52'); R(g, x - 1, y + 3, 16 * len + 2, 9, '#c29a68'); R(g, x - 1, y + 3, 16 * len + 2, 2, '#d8b480');
      R(g, x + 4, y + 6, 6, 4, '#2a2c34'); R(g, x + 20, y + 6, 6, 4, '#f4f0e0');
      for (let i = 0; i < len; i++) { chairArt(g, x + i * 16, y - 16, 'd', '#3a4254'); chairArt(g, x + i * 16, y + 16, 'u', '#3a4254'); }
      chairArt(g, x + 16 * len, y, 'l', '#3a4254'); break;
    }
    case 'offwall': {
      const wlen = len || 8;
      for (let i = 0; i < wlen; i++) if (i % 3 === 1) { R(g, x + i * 16 + 1, y + 2, 14, 10, '#9fd3e6'); R(g, x + i * 16 + 1, y + 2, 14, 2, '#c8ecf6'); R(g, x + i * 16, y + 1, 16, 1, '#5a6270'); R(g, x + i * 16, y + 12, 16, 1, '#5a6270'); }
      if (opt.hq) { R(g, x + 16 + 2, y + 2, 44, 9, '#f4f4f0'); R(g, x + 16 + 2, y + 2, 44, 1, '#8a8e98'); R(g, x + 16 + 5, y + 4, 14, 1, '#e87a5a'); R(g, x + 16 + 5, y + 6, 22, 1, '#5a7ad8'); R(g, x + 16 + 5, y + 8, 30, 1, '#5aa86a'); R(g, x + 16 + 34, y + 4, 8, 4, '#ffd24a');
        R(g, x + 6 * 16 + 2, y + 2, 30, 10, '#1e2230'); R(g, x + 6 * 16 + 3, y + 3, 28, 8, '#2a4a7a'); for (let i = 0; i < 6; i++) R(g, x + 6 * 16 + 5 + i * 4, y + 9 - i * 1.2, 2, 1 + i * 1.2, '#7be07a'); R(g, x + 6 * 16 + 4, y + 4, 10, 1, '#ffd24a'); }
      break;
    }
    case 'rack': R(g, x + 2, y + 1, 12, 15, '#2a2e38'); for (let i = 0; i < 5; i++) { R(g, x + 3, y + 2 + i * 3, 10, 2, '#3a404e'); R(g, x + 11, y + 2 + i * 3, 1, 1, i % 2 ? '#7be07a' : '#ffa23a'); } break;
    case 'bigscreen': break;
    case 'sack': R(g, x + 3, y + 4, 10, 11, '#d8c49a'); R(g, x + 4, y + 2, 8, 3, '#c9b284'); R(g, x + 6, y + 1, 4, 2, '#8a6a3a'); R(g, x + 3, y + 14, 10, 1, '#a89468'); break;
    case 'plant': R(g, x + 5, y + 9, 6, 6, '#b86a44'); R(g, x + 5, y + 9, 6, 1, '#d98a64'); R(g, x + 3, y + 2, 10, 8, '#4f9a48'); R(g, x + 5, y, 6, 4, '#5fb058'); R(g, x + 6, y + 4, 3, 3, '#7ac86e'); break;
    case 'bakeshelf': {
      for (let i = 0; i < len; i++) { R(g, x + i * 16, y, 16, 16, '#7a5230'); R(g, x + i * 16 + 1, y + 1, 14, 6, '#5a3a22'); R(g, x + i * 16 + 1, y + 9, 14, 6, '#5a3a22'); R(g, x + i * 16, y + 7, 16, 2, '#a07044'); R(g, x + i * 16, y + 15, 16, 1, '#a07044'); }
      break;
    }
    case 'cafewall': {
      R(g, x + 3 * 16 + 4, y + 2, 24, 12, '#2c3a34'); R(g, x + 3 * 16 + 3, y + 1, 26, 1, '#8a5a34'); R(g, x + 3 * 16 + 3, y + 14, 26, 1, '#8a5a34');
      R(g, x + 3 * 16 + 7, y + 4, 8, 1, '#e8e4d4'); R(g, x + 3 * 16 + 7, y + 7, 14, 1, '#e8e4d4'); R(g, x + 3 * 16 + 7, y + 10, 10, 1, '#e8e4d4');
      R(g, x + 16 + 2, y + 5, 12, 2, '#8a5a34'); for (let i = 0; i < 3; i++) R(g, x + 16 + 3 + i * 4, y + 2, 3, 3, '#f4f0e8');
      R(g, x + 5 * 16 + 14, y + 2, 14, 12, '#9fd3e6'); R(g, x + 5 * 16 + 14, y + 2, 14, 1, '#5a3a22'); R(g, x + 5 * 16 + 20, y + 2, 1, 12, '#5a3a22'); R(g, x + 5 * 16 + 14, y + 13, 14, 1, '#5a3a22'); break;
    }
    case 'shopwall': {
      for (let i = 0; i < 3; i++) { R(g, x + 16 + i * 32 + 2, y + 2, 28, 13, '#8a6a44'); R(g, x + 16 + i * 32 + 3, y + 3, 26, 5, '#6a4e30'); R(g, x + 16 + i * 32 + 3, y + 9, 26, 5, '#6a4e30');
        for (let j = 0; j < 5; j++) { R(g, x + 16 + i * 32 + 4 + j * 5, y + 4, 4, 4, ['#e86a5a', '#e8c24a', '#6ab0e8', '#7ac86e', '#d88ae8'][(i + j) % 5]); R(g, x + 16 + i * 32 + 4 + j * 5, y + 10, 4, 4, ['#e8c24a', '#6ab0e8', '#e86a5a', '#d88ae8', '#7ac86e'][(i * 2 + j) % 5]); } }
      break;
    }
    case 'shelf': {
      for (let i = 0; i < len; i++) {
        R(g, x + i * 16, y, 16, 16, '#8a6a44'); R(g, x + i * 16, y, 16, 2, '#a98458'); R(g, x + i * 16, y + 13, 16, 3, '#5a3e24');
        R(g, x + i * 16 + 1, y + 2, 14, 5, '#6a4e30'); R(g, x + i * 16 + 1, y + 8, 14, 5, '#6a4e30');
        for (let j = 0; j < 4; j++) { R(g, x + i * 16 + 2 + j * 3, y + 3, 2, 4, ['#e86a5a', '#e8c24a', '#6ab0e8', '#7ac86e'][(j + i) % 4]); R(g, x + i * 16 + 2 + j * 3, y + 9, 2, 4, ['#6ab0e8', '#d88ae8', '#e8c24a', '#e86a5a'][(j + i) % 4]); }
      } break;
    }
    case 'crate': R(g, x + 1, y + 3, 14, 12, '#a47c48'); R(g, x + 1, y + 3, 14, 2, '#c49a60'); R(g, x + 1, y + 8, 14, 1, '#6e4e2a'); R(g, x + 7, y + 3, 2, 12, '#6e4e2a'); break;
    case 'coffee': R(g, x + 2, y + 2, 12, 12, '#6a7078'); R(g, x + 3, y + 3, 10, 4, '#8a9098'); R(g, x + 4, y + 8, 8, 4, '#2c2c34'); R(g, x + 11, y + 4, 2, 2, '#ff5a4a'); R(g, x + 6, y + 10, 4, 3, '#f4f0e8'); break;
    case 'rtable': {
      R(g, x + 2, y + 3, 12, 11, '#e8e0d0'); R(g, x + 3, y + 2, 10, 1, '#e8e0d0'); R(g, x + 3, y + 14, 10, 1, '#c8c0b0'); R(g, x + 4, y + 4, 8, 8, '#f4ece0');
      R(g, x + 6, y + 6, 4, 4, b.pal.accent); R(g, x + 7, y + 4, 2, 2, '#f4f0e8');
      chairArt(g, x - 16, y, 'r'); chairArt(g, x + 16, y, 'l'); break;
    }
    case 'stable': {
      R(g, x + 2, y + 3, 12, 11, '#b98a58'); R(g, x + 2, y + 3, 12, 2, '#d3a874'); R(g, x + 2, y + 13, 12, 2, '#7a5430'); R(g, x + 6, y + 6, 4, 3, '#f4eadb'); R(g, x + 7, y + 5, 2, 1, '#e86a5a');
      chairArt(g, x + 16, y, 'l'); chairArt(g, x, y - 16, 'd'); break;
    }
    case 'fridge': R(g, x + 2, y + 1, 12, 15, '#e4e8ec'); R(g, x + 2, y + 1, 12, 2, '#f4f8fc'); R(g, x + 2, y + 7, 12, 1, '#a8b0b8'); R(g, x + 11, y + 3, 1, 3, '#7a8088'); R(g, x + 11, y + 9, 1, 4, '#7a8088'); break;
    case 'kcounter': R(g, x, y + 2, 16, 14, '#c8b49a'); R(g, x, y + 2, 16, 3, '#ece0cc'); R(g, x, y + 13, 16, 3, '#8a7458'); R(g, x + 4, y + 4, 8, 5, '#8a98a8'); R(g, x + 5, y + 5, 6, 3, '#aebccc'); R(g, x + 8, y + 2, 1, 3, '#6a7078'); break;
    case 'desk': R(g, x, y + 3, 16, 11, '#a07044'); R(g, x, y + 3, 16, 2, '#c08a58'); R(g, x, y + 13, 16, 3, '#6a4a2a'); R(g, x + 2, y + 5, 7, 5, '#f4f0e0'); R(g, x + 3, y + 6, 5, 1, '#b0a898'); R(g, x + 11, y + 2, 3, 6, '#e8c24a'); R(g, x + 12, y + 8, 1, 3, '#6a7078'); break;
    case 'bed': {
      const col = b.pal.accent;
      R(g, x + 1, y, 14, 32, '#7a5230'); R(g, x + 2, y + 1, 12, 30, '#e8e4dc'); R(g, x + 3, y + 3, 10, 5, '#fcfaf4'); R(g, x + 3, y + 3, 10, 1, '#ffffff');
      R(g, x + 2, y + 10, 12, 20, col); R(g, x + 2, y + 10, 12, 2, shade(col, .25)); R(g, x + 2, y + 28, 12, 2, shade(col, -.2)); R(g, x + 5, y + 14, 6, 1, shade(col, -.15)); R(g, x + 5, y + 18, 6, 1, shade(col, -.15));
      R(g, x + 1, y + 30, 14, 2, '#5a3a22'); break;
    }
    case 'sofa': {
      const col = b.pal.accent;
      R(g, x, y + 1, 32, 14, shade(col, -.25)); R(g, x + 1, y, 30, 4, shade(col, -.35)); R(g, x + 2, y + 4, 13, 9, col); R(g, x + 17, y + 4, 13, 9, col); R(g, x + 2, y + 4, 13, 2, shade(col, .2)); R(g, x + 17, y + 4, 13, 2, shade(col, .2));
      R(g, x, y + 4, 2, 11, shade(col, -.4)); R(g, x + 30, y + 4, 2, 11, shade(col, -.4)); R(g, x + 1, y + 14, 30, 2, '#4a3a2a'); break;
    }
    case 'tv': R(g, x + 2, y + 2, 28, 10, '#2a2c34'); R(g, x + 3, y + 3, 26, 8, '#3a5a8a'); R(g, x + 5, y + 4, 8, 2, '#6a8ab8'); R(g, x + 13, y + 12, 6, 2, '#2a2c34'); R(g, x + 8, y + 14, 16, 2, '#5a4a3a'); break;
    case 'rug': { const col = b.pal.accent; R(g, x + 1, y + 1, 30, 30, shade(col, -.1)); R(g, x + 3, y + 3, 26, 26, shade(col, .35)); R(g, x + 5, y + 5, 22, 22, col); R(g, x + 9, y + 9, 14, 14, shade(col, .35)); R(g, x + 13, y + 13, 6, 6, col); break; }
  }
}

function buildInterior(b) {
  const w = b.w * 16, h = b.h * 16; const { c, g } = cv(w * S, h * S);
  const p = b.pal; const back = b.facing === 's' ? 0 : b.h - 1;
  R(g, 0, 0, w, h, shade(p.wall, -.18));
  // floor area
  const wy0 = b.facing === 's' ? 16 : 16, wy1 = b.facing === 's' ? (b.h - 1) * 16 : (b.h - 1) * 16;
  g.save(); g.beginPath(); g.rect(16 * S, wy0 * S, (w - 32) * S, (wy1 - wy0) * S); g.clip();
  floorPattern(g, b, b.w, b.h); g.restore();
  // rug-like shadows along walls
  R(g, 16, wy0, w - 32, 2, 'rgba(0,0,0,.18)');
  // back wall
  if (b.facing === 's') {
    R(g, 0, 0, w, 16, p.wall); R(g, 0, 0, w, 2, shade(p.wall, -.25)); R(g, 0, 11, w, 5, shade(p.wall, -.12)); R(g, 0, 11, w, 1, shade(p.wall, .25)); R(g, 0, 15, w, 1, 'rgba(0,0,0,.25)');
  } else {
    R(g, 0, (b.h - 1) * 16, w, 16, shade(p.trim, -.1)); R(g, 0, (b.h - 1) * 16, w, 2, shade(p.wall, -.25));
  }
  // side walls
  R(g, 0, 0, 16, h, shade(p.wall, -.15)); R(g, w - 16, 0, 16, h, shade(p.wall, -.15)); R(g, 14, 0, 2, h, 'rgba(0,0,0,.22)'); R(g, w - 16, 0, 2, h, 'rgba(0,0,0,.22)');
  R(g, 0, 0, 1, h, shade(p.trim, -.1)); R(g, w - 1, 0, 1, h, shade(p.trim, -.1));
  // doorway floor
  const dl = b.door * 16, dy = b.facing === 's' ? (b.h - 1) * 16 : 0;
  R(g, dl, dy, 16, 16, p.floor2); R(g, dl + 2, dy + (b.facing === 's' ? 9 : 2), 12, 5, '#7a4a32'); R(g, dl + 3, dy + (b.facing === 's' ? 10 : 3), 10, 3, '#94604a');
  b.furn.forEach(f => drawFurn(g, b, f));
  if (b.kind === 'house') { // pillow/lamp details & wall window on back cap
    R(g, 3 * 16, (b.h - 1) * 16 + 4, 16, 6, shade(p.trim, .2));
  }
  return c;
}

function buildRoof(b) {
  const w = b.w * 16, h = (b.h - 1) * 16; const { c, g } = cv(w * S, h * S);
  const p = b.pal;
  R(g, 0, 0, w, h, p.roof);
  for (let r = 0; r < h / 4; r++) {
    const off = (r % 2) * 4; R(g, 0, r * 4 + 3, w, 1, shade(p.roof, -.22));
    for (let x = -off; x < w; x += 8) { R(g, x + 7, r * 4, 1, 3, shade(p.roof, -.22)); R(g, x, r * 4, 7, 1, shade(p.roof, .12)); }
  }
  const rd = b.facing === 's' ? h / 2 : h / 2 - 0; // ridge
  R(g, 0, rd - 2, w, 4, shade(p.roof, -.28)); R(g, 0, rd - 3, w, 1, shade(p.roof, .25)); R(g, 0, rd + 2, w, 1, shade(p.roof, -.4));
  // edges
  R(g, 0, 0, w, 1, shade(p.roof, -.4)); R(g, 0, 0, 1, h, shade(p.roof, -.4)); R(g, w - 1, 0, 1, h, shade(p.roof, -.4));
  const eave = b.facing === 's' ? h - 3 : 0; R(g, 0, eave, w, 3, shade(p.roof, -.35));
  if (b.facing === 's') R(g, 0, h - 1, w, 1, 'rgba(0,0,0,.35)');
  // chimney
  const cx = w - 26, cy = b.facing === 's' ? 8 : h - 24;
  R(g, cx, cy, 8, 10, '#8a4a3a'); R(g, cx, cy, 8, 2, '#a85a48'); R(g, cx + 1, cy + 3, 6, 1, '#6a3a2c'); R(g, cx + 1, cy + 6, 6, 1, '#6a3a2c'); R(g, cx - 1, cy - 1, 10, 2, '#5a2e24');
  // skylight/ detail
  if (b.kind !== 'house') { R(g, 18, rd + 6, 14, 8, shade(p.roof, .2)); R(g, 19, rd + 7, 12, 6, '#8fc4dc'); R(g, 25, rd + 7, 1, 6, shade(p.roof, -.3)); }
  b.chimney = { x: (cx + 4) * S, y: (b.facing === 's' ? cy : cy) * S };
  return c;
}

function buildFacade(b) {
  const w = b.w * 16; const { c, g } = cv(w * S, 16 * S); const p = b.pal;
  R(g, 0, 0, w, 16, p.wall);
  for (let i = 0; i < w; i += 4) R(g, i, 0, 1, 16, shade(p.wall, -.06));
  R(g, 0, b.facing === 's' ? 0 : 14, w, 2, shade(p.wall, -.18));
  R(g, 0, b.facing === 's' ? 13 : 0, w, 3, p.trim); R(g, 0, b.facing === 's' ? 13 : 0, w, 1, shade(p.trim, .25));
  const dl = b.door * 16;
  const wins = b.kind === 'house' ? [1.1, 5.3] : [1.1, 5.4];
  wins.forEach(wx => {
    const x = wx * 16 + (wx > 3 ? 4 : 0), y = 3;
    R(g, x - 1, y - 1, 24, 10, shade(p.trim, .05)); R(g, x, y, 22, 8, '#8fc7de'); R(g, x, y, 22, 3, '#b5e0ee'); R(g, x + 10, y, 2, 8, p.trim); R(g, x, y + 3, 22, 1, shade(p.trim, .1));
    R(g, x - 1, y + 8, 24, 2, shade(p.trim, -.1));
    if (b.kind === 'house') { R(g, x, y + 9, 22, 3, '#6a4a2a'); for (let i = 0; i < 5; i++) R(g, x + 1 + i * 4, y + 8, 2, 2, ['#ff7a9a', '#ffd24a', '#ff9a4a', '#c9a4ff', '#ff7a9a'][i]); }
  });
  // doorway (open, readable)
  R(g, dl - 1, 1, 18, 15, shade(p.trim, -.1)); R(g, dl + 1, 2, 14, 14, '#2c1c18'); R(g, dl + 1, 2, 14, 2, '#4a3028');
  R(g, dl + 1, 14, 14, 2, '#d8b888');
  R(g, dl - 1, 1, 18, 2, p.trim);
  R(g, dl + 12, 3, 4, 12, '#8a5a3a'); R(g, dl + 13, 8, 1, 2, '#e8c24a'); // door leaf ajar
  // sconce / number
  R(g, dl - 4, 5, 2, 3, '#ffe9a0'); R(g, dl + 18, 5, 2, 3, '#ffe9a0');
  return c;
}
function buildAwning(b) {
  const w = 3 * 16; const { c, g } = cv(w * S, 14 * S); const col = b.pal.accent;
  for (let i = 0; i < 6; i++) { R(g, i * 8, 0, 8, 9, i % 2 ? '#f4f0e8' : col); R(g, i * 8, 0, 8, 1, shade(i % 2 ? '#f4f0e8' : col, -.15)); R(g, i * 8 + 1, 9, 6, 2, i % 2 ? '#f4f0e8' : col); R(g, i * 8 + 2, 11, 4, 1, i % 2 ? '#e0dcd0' : shade(col, -.2)); }
  R(g, 0, 8, w, 1, 'rgba(0,0,0,.2)');
  return c;
}

// ---------- Props ----------
function buildTree(v) {
  const { c, g } = cv(26 * S, 34 * S); const rnd = rngf(40 + v);
  const pal = [['#2f6f3a', '#3f8a46', '#58a858', '#7cc874'], ['#3a7a48', '#4f9a56', '#6ab868', '#92d88a'], ['#a8523a', '#cf6a40', '#e8904e', '#f4b868']][v];
  R(g, 11, 22, 4, 11, '#6a4228'); R(g, 11, 22, 1, 11, '#8a5a38'); R(g, 14, 22, 1, 11, '#4a2e1a'); R(g, 9, 31, 8, 2, '#4a2e1a');
  const blobs = [[13, 11, 12], [7, 14, 8], [19, 14, 8], [13, 18, 9], [9, 8, 7], [17, 8, 7]];
  [0, 1, 2, 3].forEach(layer => {
    blobs.forEach(([cx, cy, r]) => {
      const rr = r - layer * 1.2; if (rr < 2) return;
      for (let y = -rr; y <= rr; y++) { const hw = Math.floor(Math.sqrt(rr * rr - y * y)); const off = layer ? -layer * .8 : 0;
        R(g, cx - hw + off * .5, cy + y + off, hw * 2, 1, pal[layer]); }
    });
  });
  for (let i = 0; i < 40; i++) { const x = 3 + ((rnd() * 20) | 0), y = 3 + ((rnd() * 20) | 0); R(g, x, y, 1, 1, pal[(rnd() * 4) | 0]); }
  R(g, 3, 20, 20, 2, 'rgba(0,0,0,.08)');
  return c;
}
function buildLamp() {
  const { c, g } = cv(10 * S, 26 * S);
  R(g, 4, 6, 2, 19, '#2c3a34'); R(g, 4, 6, 1, 19, '#3f5248'); R(g, 2, 23, 6, 3, '#26322c'); R(g, 3, 22, 4, 1, '#3f5248');
  R(g, 2, 1, 6, 6, '#2c3a34'); R(g, 3, 2, 4, 4, '#ffe9a0'); R(g, 3, 2, 4, 1, '#fff6cc'); R(g, 1, 0, 8, 2, '#26322c');
  return c;
}
function buildBench() {
  const { c, g } = cv(18 * S, 14 * S);
  R(g, 1, 0, 16, 5, '#7a5230'); R(g, 1, 0, 16, 1, '#a07044'); R(g, 2, 2, 14, 1, '#5a3a22');
  R(g, 1, 6, 16, 4, '#a47c48'); R(g, 1, 6, 16, 1, '#c49a60'); R(g, 1, 9, 16, 1, '#6e4e2a');
  R(g, 2, 10, 2, 4, '#3a3a40'); R(g, 14, 10, 2, 4, '#3a3a40'); R(g, 0, 0, 1, 11, '#3a3a40'); R(g, 17, 0, 1, 11, '#3a3a40');
  return c;
}
function buildFountain(f) {
  const { c, g } = cv(32 * S, 32 * S);
  R(g, 1, 2, 30, 28, '#a8a49c'); R(g, 2, 1, 28, 1, '#a8a49c'); R(g, 2, 30, 28, 1, '#8a867e'); R(g, 1, 2, 30, 2, '#d0ccc2');
  R(g, 3, 4, 26, 22, '#6cc4e8'); R(g, 4, 5, 24, 20, f ? '#7ad0f0' : '#68c0e4');
  for (let i = 0; i < 8; i++) R(g, 5 + ((i * 7 + (f ? 3 : 0)) % 20), 7 + ((i * 5) % 16), 3, 1, '#c4ecfa');
  R(g, 13, 10, 6, 10, '#bcb8ae'); R(g, 12, 18, 8, 5, '#a8a49c'); R(g, 14, 6 + (f ? 1 : 0), 4, 5, '#e8f8ff'); R(g, 15, 4 + (f ? 1 : 0), 2, 3, '#ffffff');
  R(g, 1, 26, 30, 4, '#8a867e'); R(g, 2, 27, 28, 2, '#a8a49c');
  return c;
}
function buildBoard() {
  const { c, g } = cv(24 * S, 28 * S);
  R(g, 2, 18, 2, 10, '#5a3a22'); R(g, 20, 18, 2, 10, '#5a3a22'); R(g, 0, 2, 24, 18, '#7a5230'); R(g, 1, 3, 22, 16, '#c49a60'); R(g, 1, 3, 22, 1, '#dcb478'); R(g, 0, 0, 24, 3, '#5a3a22');
  R(g, 8, 0, 8, 2, '#e8c24a');
  return c;
}
function buildNote(col) { const { c, g } = cv(6 * S, 7 * S); R(g, 0, 0, 6, 7, col); R(g, 1, 2, 4, 1, 'rgba(0,0,0,.35)'); R(g, 1, 4, 3, 1, 'rgba(0,0,0,.35)'); R(g, 2, 0, 2, 1, '#e44'); return c; }

function softCanvas(size, stops) {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d');
  const gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  stops.forEach(([o, col]) => gr.addColorStop(o, col)); g.fillStyle = gr; g.fillRect(0, 0, size, size); return c;
}

// ---------- Icons ----------
const ICONS = {
  heart: ['.11.11.', '1ee1ee1', '1eeeee1', '.1eee1.', '..1e1..', '...1...'],
  anger: ['1..1.1..', '.1.1.1.1', '..1111..', '1.1111.1', '..1111..', '.1.1.1.1'],
  sweat: ['..11..', '.1ww1.', '.1ww1.', '..11..'],
  excl: ['.11.', '.11.', '.11.', '.11.', '....', '.11.'],
  quest: ['.111.', '1...1', '...1.', '..1..', '.....', '..1..'],
  zzz: ['11111', '...1.', '..1..', '.1...', '11111'],
  note: ['..111', '..1.1', '..1.1', '11.11', '111..'],
  coin: ['.111.', '1yyy1', '1yoy1', '1yyy1', '.111.'],
  spark: ['..1..', '..1..', '11111', '..1..', '..1..'],
  zap: ['..11', '.11.', '1111', '..11', '.11.', '1...'],
  dots: ['.....', '.....', '1.1.1']
};
const ICON_COL = { heart: ['#7a1a2a', '#ff5a7a'], anger: ['#e83a2a'], sweat: ['#3a6ab0', '#8ad0ff'], excl: ['#e8a820'], quest: ['#6a5ad8'], zzz: ['#4a5a9a'], note: ['#6a3ab0'], coin: ['#8a6a10', '#ffd24a', '#ffe98a'], spark: ['#ffe060'], zap: ['#ffd020'], dots: ['#3a3a50'] };
function buildIcon(name) {
  const rows = ICONS[name], w = rows[0].length, h = rows.length; const { c, g } = cv((w + 2) * S, (h + 2) * S); const cols = ICON_COL[name];
  const pixel = (x, y, col) => R(g, x + 1, y + 1, 1, 1, col);
  rows.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch === '.') return;
    // white outline halo
    [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([dx, dy]) => R(g, x + 1 + dx, y + 1 + dy, 1, 1, '#ffffff'));
  }));
  rows.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch === '.') return;
    if (ch === '1') pixel(x, y, cols[0]); else if (ch === 'e') pixel(x, y, cols[1]); else if (ch === 'w') pixel(x, y, cols[1]); else if (ch === 'y') pixel(x, y, cols[1]); else if (ch === 'o') pixel(x, y, cols[2]);
  }));
  return c;
}
function buildItem(kind) {
  const { c, g } = cv(10 * S, 10 * S);
  if (kind === 'cup') { R(g, 2, 3, 5, 5, '#f4f0e8'); R(g, 2, 3, 5, 1, '#d8d0c0'); R(g, 7, 4, 1, 3, '#f4f0e8'); R(g, 3, 4, 3, 1, '#6a3a22'); R(g, 1, 8, 7, 1, '#b8b0a0'); }
  if (kind === 'bread') { R(g, 1, 4, 8, 4, '#c98a48'); R(g, 2, 3, 6, 1, '#d89a58'); R(g, 3, 5, 1, 1, '#f0c888'); R(g, 5, 5, 1, 1, '#f0c888'); R(g, 7, 5, 1, 1, '#f0c888'); R(g, 1, 8, 8, 1, '#8a5a2a'); }
  if (kind === 'bag') { R(g, 2, 3, 6, 6, '#c8a868'); R(g, 2, 3, 6, 1, '#a88848'); R(g, 4, 1, 2, 2, '#8a6a38'); }
  if (kind === 'coins') { R(g, 2, 5, 6, 3, '#ffd24a'); R(g, 2, 5, 6, 1, '#ffe98a'); R(g, 3, 3, 5, 3, '#e8b820'); R(g, 3, 3, 5, 1, '#ffe98a'); R(g, 2, 8, 6, 1, '#8a6a10'); }
  if (kind === 'book') { R(g, 1, 2, 8, 6, '#a84a3a'); R(g, 2, 3, 6, 4, '#f4ecd8'); R(g, 5, 2, 1, 6, '#6a2a22'); }
  if (kind === 'wrench') { R(g, 4, 1, 2, 8, '#8a9098'); R(g, 3, 1, 4, 2, '#b0b8c0'); }
  if (kind === 'sketch') { R(g, 1, 1, 8, 8, '#f4f0e8'); R(g, 2, 2, 6, 6, '#e8e4d4'); R(g, 3, 4, 4, 1, '#6a8ab8'); R(g, 3, 6, 3, 1, '#d86a6a'); }
  return c;
}

// ---------- Characters ----------
function drawChar(g, ox, oy, L, dir, pose, f) {
  const P = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(ox + Math.round(x * S), oy + Math.round((y + 3) * S), Math.round(w * S), Math.round(h * S)); };
  const sk = L.skin, hr = L.hair, shoe = '#2e2430';
  const dk = shade(sk, -.14), hd = shade(hr, -.25), hl = shade(hr, .25), t2 = L.top2;
  const acc = L.acc || [];
  const side = dir === 'r' || dir === 'l';
  const walking = pose === 'walk';
  const bob = walking && (f === 1 || f === 3) ? -1 : 0;
  const sit = pose === 'sit' || pose === 'read';
  const ly = sit ? 3 : 0; // vertical lowering when sitting
  const by = bob + ly;
  // legs
  if (!sit) {
    if (!side) {
      const lo = walking ? (f === 1 ? 1 : f === 3 ? -1 : 0) : 0;
      P(5, 15 + (lo > 0 ? -1 : 0) + bob * 0, 3, 3 + (lo > 0 ? 1 : 0), L.pants); P(8, 15 + (lo < 0 ? -1 : 0), 3, 3 + (lo < 0 ? 1 : 0), L.pants);
      P(5, 15, 3, 1, shade(L.pants, -.2)); P(8, 15, 3, 1, shade(L.pants, -.2));
      P(5, 18 - (lo > 0 ? 1 : 0), 3, 2, shoe); P(8, 18 - (lo < 0 ? 1 : 0), 3, 2, shoe);
      if (!walking) { P(7, 16, 2, 2, shade(L.pants, -.25)); }
    } else {
      const sw = walking ? [0, 2, 0, -2][f] : 0;
      P(6 - sw / 2, 15, 3, 3, shade(L.pants, -.15)); P(6 - sw / 2, 18, 3 + (sw < 0 ? 0 : 1), 2, shoe);
      P(7 + sw / 2, 15, 3, 3, L.pants); P(7 + sw / 2, 18, 4, 2, shoe);
    }
  } else {
    if (!side) { P(5, 14 + ly - 3 + 3, 3, 2, L.pants); P(8, 14 + ly - 3 + 3, 3, 2, L.pants); P(5, 17, 3, 2, shoe); P(8, 17, 3, 2, shoe); }
    else { P(6, 14 + ly - 3 + 3, 5, 2, L.pants); P(dir === 'r' ? 10 : 5, 16, 3, 3, shoe); }
  }
  // torso
  const tx = side ? 5 : 4, tw = side ? 6 : 8;
  P(tx, 8 + by, tw, 7, L.top); P(tx, 8 + by, tw, 1, shade(L.top, .22)); P(tx, 14 + by, tw, 1, t2);
  if (acc.includes('apron')) { P(tx + 1, 10 + by, tw - 2, 5, '#f4f0e8'); P(tx + 1, 10 + by, tw - 2, 1, '#ffffff'); P(tx + 1, 14 + by, tw - 2, 1, '#d8d0c0'); if (!side) { P(tx + 1, 8 + by, 1, 2, '#f4f0e8'); P(tx + tw - 2, 8 + by, 1, 2, '#f4f0e8'); } }
  if (acc.includes('vest') && dir !== 'u') { P(tx, 8 + by, 2, 7, shade(L.top, -.25)); if (!side) P(tx + tw - 2, 8 + by, 2, 7, shade(L.top, -.25)); P(tx + 2, 8 + by, tw - 4, 7, '#f0ead8'); }
  if (acc.includes('tool')) { P(tx, 13 + by, tw, 1, '#7a5230'); if (dir === 'd' || side) P(tx + 1, 13 + by, 2, 2, '#9a7040'); }
  if (acc.includes('tie') && dir === 'd') { P(7, 8 + by, 2, 1, '#f4f4f0'); P(7, 9 + by, 2, 5, L.tie); P(7, 9 + by, 2, 1, shade(L.tie, .3)); }
  if (acc.includes('scarf')) { P(tx, 8 + by, tw, 2, L.scarf); if (dir === 'd') P(tx + 1, 10 + by, 2, 3, L.scarf); }
  if (acc.includes('glasses')) { /* drawn with face */ }
  // arms
  const work = pose === 'work' || pose === 'sweep';
  const armSw = walking ? [0, 1, 0, -1][f] : 0;
  const aOff = work ? (f % 2 ? -2 : 0) : 0;
  if (!side) {
    if (work) { P(2, 9 + by, 2, 3, L.top); P(12, 9 + by, 2, 3, L.top); P(3 + 0, 11 + by + aOff, 3, 2, sk); P(10, 11 + by + (aOff ? 0 : -2), 3, 2, sk); }
    else if (pose === 'read') { P(2, 9 + by, 2, 3, L.top); P(12, 9 + by, 2, 3, L.top); P(3, 12 + by, 3, 2, sk); P(10, 12 + by, 3, 2, sk); }
    else { P(2, 9 + by - armSw, 2, 3, L.top); P(12, 9 + by + armSw, 2, 3, L.top); P(2, 12 + by - armSw, 2, 2, sk); P(12, 12 + by + armSw, 2, 2, sk); }
  } else {
    const fw = work ? (f % 2 ? 2 : 3) : armSw;
    const ax = dir === 'r' ? 7 + fw : 7 - fw;
    P(ax, 9 + by, 3, 3, L.top); P(ax + (dir === 'r' ? 1 : 0), 12 + by, 2, 2, sk);
  }
  // head
  const hx = 5, hy = 1 + bob + (sit ? ly : 0);
  P(hx, hy, 6, 7, sk); P(hx, hy + 5, 6, 2, sk);
  P(hx + 1, hy + 7, 4, 1, dk); // neck shade
  if (dir === 'd') {
    P(hx + 1, hy + 4, 1, 1, '#2b2230'); P(hx + 4, hy + 4, 1, 1, '#2b2230'); P(hx + 1, hy + 5, 1, 1, '#f0a0a0'); P(hx + 4, hy + 5, 1, 1, '#f0a0a0');
    P(hx + 2, hy + 6, 2, 1, '#b86a6a');
    if (acc.includes('glasses')) { P(hx, hy + 3, 3, 3, '#8a7a5a'); P(hx + 3, hy + 3, 3, 3, '#8a7a5a'); P(hx + 1, hy + 4, 1, 1, '#2b2230'); P(hx + 4, hy + 4, 1, 1, '#2b2230'); P(hx + 3, hy + 4, 0.0, 0, '#000'); }
  } else if (side) {
    const ex = dir === 'r' ? hx + 4 : hx + 1;
    P(ex, hy + 4, 1, 1, '#2b2230'); P(dir === 'r' ? hx + 5 : hx, hy + 5, 1, 1, dk);
    if (acc.includes('glasses')) P(dir === 'r' ? hx + 3 : hx, hy + 3, 3, 3, '#8a7a5a');
  }
  // hair
  const hs = L.hs;
  if (hs !== 'bald') {
    if (dir === 'u') { P(hx - 1, hy - 1, 8, 8, hr); P(hx, hy - 2, 6, 1, hr); P(hx + 1, hy + 4, 4, 1, hd); P(hx + 2, hy - 1, 2, 1, hl); }
    else {
      P(hx - 1, hy - 1, 8, 3, hr); P(hx, hy - 2, 6, 1, hr); P(hx + 1, hy - 1, 3, 1, hl);
      if (dir === 'd') { P(hx - 1, hy + 2, 1, 3, hr); P(hx + 6, hy + 2, 1, 3, hr); P(hx, hy + 2, 2, 1, hr); P(hx + 4, hy + 2, 2, 1, hr); }
      else { P(dir === 'r' ? hx - 1 : hx + 4, hy + 2, 3, 4, hr); }
    }
    if (hs === 'long') { if (dir === 'u') P(hx - 1, hy + 6, 8, 5, hr); else if (dir === 'd') { P(hx - 1, hy + 4, 1, 7, hr); P(hx + 6, hy + 4, 1, 7, hr); } else P(dir === 'r' ? hx - 1 : hx + 4, hy + 5, 3, 7, hr); }
    if (hs === 'bob') { if (dir === 'u') P(hx - 1, hy + 6, 8, 2, hr); else if (dir === 'd') { P(hx - 1, hy + 3, 1, 5, hr); P(hx + 6, hy + 3, 1, 5, hr); } else P(dir === 'r' ? hx - 1 : hx + 4, hy + 4, 3, 4, hr); }
    if (hs === 'bun') { P(hx + 2, hy - 3, 3, 2, hr); P(hx + 2, hy - 3, 3, 1, hl); }
  }
  if (acc.includes('cap')) {
    P(hx - 1, hy - 1, 8, 3, L.cap); P(hx, hy - 2, 6, 1, L.cap); P(hx + 1, hy - 1, 3, 1, shade(L.cap, .25));
    if (dir === 'd') P(hx, hy + 2, 6, 1, shade(L.cap, -.25)); else if (side) P(dir === 'r' ? hx + 5 : hx - 2, hy + 1, 3, 1, shade(L.cap, -.25));
  }
  if (acc.includes('chef')) { P(hx - 1, hy - 3, 8, 3, '#fbfaf6'); P(hx, hy - 5, 6, 3, '#ffffff'); P(hx + 1, hy - 6, 4, 1, '#ffffff'); P(hx - 1, hy - 1, 8, 1, '#d8d4c8'); }
  // props
  if (pose === 'read') { P(5, 11 + by, 6, 3, '#a84a3a'); P(6, 11 + by, 4, 2, '#f4ecd8'); P(8, 11 + by, 1, 3, '#6a2a22'); }
  if (pose === 'sweep') {
    const sx = side ? (dir === 'r' ? 11 : 3) : 11; const sw2 = f % 2 ? 1 : 0;
    P(sx + (dir === 'r' ? sw2 : -sw2), 10 + by, 1, 9, '#8a6a3a'); P(sx - 1 + (dir === 'r' ? sw2 : -sw2), 18, 3, 2, '#d8b858');
  }
}
function buildCharAtlas(look) {
  const poses = [['stand', 1], ['walk', 4], ['work', 2], ['sit', 1], ['read', 1], ['sweep', 2]];
  const cols = 11, dirs = ['d', 'u', 'r', 'l'];
  const { c, g } = cv(cols * 16 * S, 5 * 24 * S); const frames = {};
  dirs.forEach((dir, row) => {
    let col = 0;
    poses.forEach(([pose, n]) => {
      for (let f = 0; f < n; f++) {
        const ox = col * 16 * S, oy = row * 24 * S;
        if (dir === 'l') {
          const t = cv(16 * S, 24 * S); drawChar(t.g, 0, 0, look, 'r', pose, f);
          g.save(); g.translate(ox + 16 * S, oy); g.scale(-1, 1); g.drawImage(t.c, 0, 0); g.restore();
        } else drawChar(g, ox, oy, look, dir, pose, f);
        frames[`${pose}_${dir}_${f}`] = [ox, oy]; col++;
      }
    });
  });
  // sleeping figure (vertical bed pose)
  const sx = 0, sy = 4 * 24 * S; frames['sleep_d_0'] = [sx, sy];
  const P = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(sx + x * S, sy + y * S, w * S, h * S); };
  P(4, 1, 8, 5, '#fcfaf4');
  P(5, 2, 6, 6, look.skin); P(4, 1, 8, 3, look.hair); P(4, 3, 1, 4, look.hair); P(11, 3, 1, 4, look.hair); P(6, 5, 1, 1, '#2b2230'); P(9, 5, 1, 1, '#2b2230');
  P(3, 8, 10, 15, look.top); P(3, 8, 10, 2, shade(look.top, .3)); P(3, 21, 10, 2, shade(look.top, -.25)); P(6, 12, 4, 1, shade(look.top, -.15)); P(6, 16, 4, 1, shade(look.top, -.15));
  P(1, 9, 2, 5, look.skin);
  return { canvas: c, frames };
}
function buildCat() {
  const { c, g } = cv(16 * S * 4, 12 * S); const fr = {};
  const body = '#dd8d3c', dk = '#b46a24', wh = '#f4ece0';
  const draw = (ox, k) => {
    const P = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect((ox + x) * S, y * S, w * S, h * S); };
    if (k === 'sleep') { P(2, 6, 12, 5, body); P(3, 5, 10, 2, body); P(2, 8, 4, 3, dk); P(11, 7, 3, 3, wh); P(4, 6, 1, 1, '#2a2020'); return; }
    if (k === 'sit') { P(5, 3, 7, 8, body); P(6, 1, 5, 4, body); P(6, 0, 1, 2, dk); P(10, 0, 1, 2, dk); P(7, 3, 1, 1, '#2a2020'); P(9, 3, 1, 1, '#2a2020'); P(6, 9, 5, 2, wh); P(11, 7, 3, 4, body); P(13, 6, 1, 3, dk); P(7, 10, 1, 1, wh); return; }
    const l = k === 'w1' ? 1 : 0;
    P(2, 4, 10, 4, body); P(11, 2, 4, 4, body); P(11, 1, 1, 2, dk); P(14, 1, 1, 2, dk); P(14, 3, 1, 1, '#2a2020'); P(0, 3 - l, 3, 1, dk); P(1, 2 - l, 1, 2, dk);
    P(3, 8, 2, 3, body); P(5, 8 + l, 2, 3 - l, wh); P(9, 8 - l * 0, 2, 3, wh); P(11, 8, 2, 3 - l, body); P(4, 5, 6, 1, dk);
  };
  ['w0', 'w1', 'sit', 'sleep'].forEach((k, i) => { draw(i * 16, k); fr[k] = [i * 16 * S, 0, 16 * S, 12 * S]; });
  return { canvas: c, frames: fr };
}
function buildBird() {
  const { c, g } = cv(10 * S * 2, 6 * S); const fr = {};
  [0, 1].forEach(i => { const P = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect((i * 10 + x) * S, y * S, w * S, h * S); };
    P(3, 2, 4, 2, '#3a3a46'); P(7, 2, 1, 1, '#e8a830'); if (i) { P(1, 0, 3, 1, '#2a2a34'); P(6, 0, 3, 1, '#2a2a34'); P(2, 1, 2, 1, '#2a2a34'); } else { P(1, 4, 3, 1, '#2a2a34'); P(6, 4, 3, 1, '#2a2a34'); P(2, 3, 2, 1, '#2a2a34'); } fr['b' + i] = [i * 10 * S, 0, 10 * S, 6 * S]; });
  return { canvas: c, frames: fr };
}

// ---------- Register everything with Phaser ----------
function registerArt(scene, grid) {
  const T = scene.textures;
  const add = (key, canvas, linear) => { if (T.exists(key)) T.remove(key); const t = T.addCanvas(key, canvas); if (linear) t.setFilter(Phaser.Textures.FilterMode.LINEAR); return t; };
  add('ground', buildGround(grid));
  BLIST.forEach(b => { add('int_' + b.id, buildInterior(b)); add('roof_' + b.id, buildRoofHip(b)); add('fac_' + b.id, buildFacadeOffice(b)); add('awn_' + b.id, buildCanopy(b)); });
  CAR_COLS.forEach((c, i) => add('car' + i, buildCar(c)));
  [0, 1, 2].forEach(v => add('tree' + v, buildTree(v)));
  add('lamp', buildLamp()); add('bench', buildBench()); add('fount0', buildFountain(0)); add('fount1', buildFountain(1)); add('board', buildBoard());
  ['#f4f0a8', '#ffc8c8', '#c8e8ff', '#d8ffc8'].forEach((c, i) => add('note' + i, buildNote(c)));
  Object.keys(ICONS).forEach(k => add('em_' + k, buildIcon(k)));
  ['cup', 'bread', 'bag', 'coins', 'book', 'wrench', 'sketch'].forEach(k => add('it_' + k, buildItem(k)));
  add('glow', softCanvas(128, [[0, 'rgba(255,255,255,1)'], [.35, 'rgba(255,255,255,.55)'], [1, 'rgba(255,255,255,0)']]), true);
  add('shadow', softCanvas(64, [[0, 'rgba(0,0,0,.55)'], [.6, 'rgba(0,0,0,.35)'], [1, 'rgba(0,0,0,0)']]), true);
  add('cloud', softCanvas(256, [[0, 'rgba(10,20,40,.9)'], [.5, 'rgba(10,20,40,.5)'], [1, 'rgba(10,20,40,0)']]), true);
  add('puff', softCanvas(32, [[0, 'rgba(255,255,255,.9)'], [.6, 'rgba(255,255,255,.4)'], [1, 'rgba(255,255,255,0)']]), true);
  add('ring', (() => { const c = document.createElement('canvas'); c.width = 96; c.height = 48; const g = c.getContext('2d'); const gr = g.createRadialGradient(48, 24, 6, 48, 24, 24); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.7, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.save(); g.scale(1, .5); g.translate(0, 24); g.fillStyle = gr; g.beginPath(); g.arc(48, 24, 24, 0, 7); g.fill(); g.restore(); return c; })(), true);
  add('dust', (() => { const { c, g } = cv(6 * S, 6 * S); R(g, 1, 1, 4, 4, 'rgba(230,220,200,.9)'); R(g, 0, 2, 6, 2, 'rgba(230,220,200,.6)'); return c; })());
  add('spark', (() => { const { c, g } = cv(4 * S, 4 * S); R(g, 1, 0, 2, 4, '#fff6a0'); R(g, 0, 1, 4, 2, '#ffd040'); return c; })());
  add('smoke', softCanvas(32, [[0, 'rgba(200,200,205,.75)'], [.6, 'rgba(190,190,198,.35)'], [1, 'rgba(180,180,190,0)']]), true);
  add('puddle', (() => { const c = document.createElement('canvas'); c.width = 96; c.height = 32; const g = c.getContext('2d'); g.fillStyle = 'rgba(140,175,215,.55)'; g.beginPath(); g.ellipse(48, 16, 44, 12, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(220,240,255,.55)'; g.beginPath(); g.ellipse(40, 12, 22, 4, 0, 0, 7); g.fill(); return c; })(), true);
  // characters
  CHARS.forEach(ch => {
    const a = buildCharAtlas(ch.look); const t = add('char_' + ch.id, a.canvas);
    Object.entries(a.frames).forEach(([n, [x, y]]) => t.add(n, 0, x, y, 32, 48));
    ch.portrait = (() => { const p = cv(64, 64); p.g.imageSmoothingEnabled = false; const fx = a.frames['stand_d_0']; p.g.drawImage(a.canvas, fx[0], fx[1] + 2, 32, 30, 0, 2, 64, 60); return p.c.toDataURL(); })();
  });
  const cat = buildCat(); const ct = add('cat', cat.canvas); Object.entries(cat.frames).forEach(([n, [x, y, w, h]]) => ct.add(n, 0, x, y, w, h));
  const bd = buildBird(); const bt = add('bird', bd.canvas); Object.entries(bd.frames).forEach(([n, [x, y, w, h]]) => bt.add(n, 0, x, y, w, h));
}

// ---------- Office-park specific art ----------
function buildRoofHip(b) {
  const w = b.w * 16, h = (b.h - 1) * 16; const { c, g } = cv(w * S, h * S); const p = b.pal; const rnd = rngf(b.x * 31 + b.y);
  const W = w * S, H = h * S, cx = W / 2, cy = H / 2;
  const facets = [[[0, 0], [W, 0], [cx, cy], p.roof, .10], [[W, 0], [W, H], [cx, cy], p.roof, -.22], [[W, H], [0, H], [cx, cy], p.roof, -.08], [[0, H], [0, 0], [cx, cy], p.roof, -.30]];
  facets.forEach(([a, bb, cc, col, sh]) => { g.fillStyle = shade(col, sh); g.beginPath(); g.moveTo(...a); g.lineTo(...bb); g.lineTo(...cc); g.closePath(); g.fill(); });
  // slate texture
  g.save(); g.globalAlpha = .55;
  for (let i = 0; i < 520; i++) { const x = rnd() * W, y = rnd() * H; g.fillStyle = rnd() < .5 ? 'rgba(255,255,255,.10)' : 'rgba(0,0,0,.14)'; g.fillRect(Math.round(x / 2) * 2, Math.round(y / 2) * 2, 4, 2); } g.restore();
  for (let i = 1; i < 9; i++) { g.strokeStyle = 'rgba(0,0,0,.10)'; g.lineWidth = 2; const k = i / 9; g.beginPath(); g.moveTo(cx * k, cy * k); g.lineTo(W - cx * k, cy * k); g.lineTo(W - cx * k, H - cy * k); g.lineTo(cx * k, H - cy * k); g.closePath(); g.stroke(); }
  g.strokeStyle = shade(p.roof, -.45); g.lineWidth = 3; [[0, 0], [W, 0], [W, H], [0, H]].forEach(([x, y]) => { g.beginPath(); g.moveTo(x, y); g.lineTo(cx, cy); g.stroke(); });
  g.strokeStyle = shade(p.roof, .3); g.lineWidth = 1; [[0, 0], [W, 0]].forEach(([x, y]) => { g.beginPath(); g.moveTo(x, y + 1); g.lineTo(cx, cy + 1); g.stroke(); });
  R(g, 0, 0, w, 1, shade(p.roof, -.45)); R(g, 0, 0, 1, h, shade(p.roof, -.45)); R(g, w - 1, 0, 1, h, shade(p.roof, -.45)); R(g, 0, h - 2, w, 2, shade(p.roof, -.45));
  // rooftop AC unit
  R(g, cx / S - 6, cy / S - 5, 12, 8, '#9aa0a8'); R(g, cx / S - 6, cy / S - 5, 12, 2, '#c0c6ce'); R(g, cx / S - 4, cy / S - 2, 8, 4, '#6a7078'); R(g, cx / S - 3, cy / S - 1, 6, 1, '#4a5058');
  b.chimney = { x: cx, y: cy };
  return c;
}
function buildFacadeOffice(b) {
  const w = b.w * 16; const { c, g } = cv(w * S, 16 * S); const p = b.pal;
  R(g, 0, 0, w, 16, p.wall); for (let i = 0; i < w; i += 8) R(g, i, 0, 1, 16, shade(p.wall, -.05));
  R(g, 0, b.facing === 's' ? 13 : 0, w, 3, p.trim); R(g, 0, b.facing === 's' ? 13 : 0, w, 1, shade(p.trim, .25));
  const dl = b.door * 16;
  const win = x => { R(g, x - 1, 2, 24, 11, shade(p.trim, .1)); R(g, x, 3, 22, 9, '#7fb4d0'); R(g, x, 3, 22, 3, '#a8d4e8'); R(g, x + 7, 3, 1, 9, p.trim); R(g, x + 14, 3, 1, 9, p.trim); R(g, x + 3, 9, 4, 1, '#c8ecf6'); };
  for (let x = 6; x + 22 < dl - 4; x += 27) win(x);
  for (let x = dl + 24; x + 22 < w - 4; x += 27) win(x);
  R(g, dl - 1, 1, 18, 15, shade(p.trim, -.1)); R(g, dl + 1, 2, 14, 14, '#2c3440'); R(g, dl + 1, 2, 14, 2, '#46566a'); R(g, dl + 1, 14, 14, 2, '#c8c4b8');
  R(g, dl + 3, 4, 4, 10, '#8fc4dc'); R(g, dl + 9, 4, 4, 10, '#8fc4dc'); R(g, dl + 7, 4, 2, 10, '#2c3440');
  R(g, dl - 1, 1, 18, 2, p.accent);
  return c;
}
function buildCanopy(b) {
  const { c, g } = cv(4 * 16 * S, 12 * S); R(g, 0, 0, 64, 8, '#3a4254'); R(g, 0, 0, 64, 2, '#4a5468'); R(g, 0, 6, 64, 2, b.pal.accent); R(g, 0, 8, 64, 1, 'rgba(0,0,0,.25)'); R(g, 3, 8, 2, 3, '#2a303c'); R(g, 59, 8, 2, 3, '#2a303c'); return c;
}
function buildCar(col) {
  const { c, g } = cv(11 * S, 22 * S); const d = shade(col, -.3), l = shade(col, .25);
  R(g, 0, 2, 11, 18, '#14161c'); R(g, 1, 0, 9, 22, '#14161c'); R(g, 1, 1, 9, 20, col); R(g, 1, 1, 9, 2, l); R(g, 2, 4, 7, 4, '#7fb0d0'); R(g, 2, 4, 7, 1, '#b8dcee'); R(g, 2, 9, 7, 7, shade(col, .12)); R(g, 3, 10, 5, 5, col); R(g, 2, 16, 7, 3, '#6aa0c0'); R(g, 1, 1, 2, 2, '#fff2b0'); R(g, 8, 1, 2, 2, '#fff2b0'); R(g, 1, 20, 2, 1, '#e44'); R(g, 8, 20, 2, 1, '#e44'); R(g, 1, 8, 1, 10, d); R(g, 9, 8, 1, 10, d);
  return c;
}

// ---------- Runtime characters (new hires) ----------
function portraitFromAtlas(a) { const p = cv(64, 64); p.g.imageSmoothingEnabled = false; const fx = a.frames['stand_d_0']; p.g.drawImage(a.canvas, fx[0], fx[1] + 2, 32, 30, 0, 2, 64, 60); return p.c.toDataURL(); }
function portraitFor(look) { return portraitFromAtlas(buildCharAtlas(look)); }
function registerChar(scene, ch) {
  const a = buildCharAtlas(ch.look), T = scene.textures; const key = 'char_' + ch.id;
  // sprites already on the map must be re-pointed at the new texture, or their old frame disappears under them
  const using = scene.children ? scene.children.list.filter(o => o.texture && o.texture.key === key) : []; if (T.exists(key)) T.remove(key);
  const t = T.addCanvas(key, a.canvas); Object.entries(a.frames).forEach(([n, [x, y]]) => t.add(n, 0, x, y, 32, 48));
  using.forEach(o => o.setTexture(key, 'stand_d_0'));
  ch.portrait = portraitFromAtlas(a);
}
