// ===== Mobile layout: bottom sheet instead of side panels, compact top bar, touch map =====
(function () {
  const B = document.body, isM = () => innerWidth <= 820 || innerHeight <= 480;
  // top-bar menu: Director / Thoughts / Labels / Realistic / Fit / Settings live in a dropdown
  const top = document.getElementById('top'), menu = document.createElement('button'); menu.id = 'bMenu'; menu.className = 'btn'; menu.textContent = '☰'; menu.style.display = 'none'; menu.title = 'Menu';
  top.appendChild(menu); const extras = top.querySelector('.grp:not(#speed)'), set = document.getElementById('bSet'); if (extras && set) extras.appendChild(set);
  menu.onclick = e => { e.stopPropagation(); top.classList.toggle('mo'); };
  document.addEventListener('click', e => { if (top.classList.contains('mo') && !e.target.closest('#top')) top.classList.remove('mo'); else if (top.classList.contains('mo') && e.target.closest('#top > .grp:not(#speed) .btn')) setTimeout(() => top.classList.remove('mo'), 120); });
  // sheet handle and close button for the selected-person sheet
  const left = document.getElementById('left'), shh = document.createElement('div'); shh.id = 'shh'; shh.innerHTML = '<i></i>'; left.prepend(shh);
  const rc = document.createElement('button'); rc.id = 'rclose'; rc.className = 'btn'; rc.textContent = '✕'; document.body.appendChild(rc);
  let st = 0; const apply = () => { B.classList.remove('sh0', 'sh1', 'sh2'); B.classList.add('sh' + st); if (window.UI && UI.sc) UI.layout(); };
  const setSheet = n => { st = n; apply(); if (n > 0 && window.UI) UI.renderTab(true); };
  shh.onclick = () => { if (shh._d) return; setSheet(st === 0 ? 1 : st === 1 ? 2 : 1); };
  { let y0 = null, s0 = 0; shh.addEventListener('pointerdown', e => { y0 = e.clientY; s0 = st; shh.setPointerCapture && shh.setPointerCapture(e.pointerId); });
    shh.addEventListener('pointerup', e => { if (y0 === null) return; const dy = e.clientY - y0; y0 = null; if (Math.abs(dy) > 24) { shh._d = 1; setSheet(Math.max(0, Math.min(2, s0 + (dy < 0 ? 1 : -1)))); setTimeout(() => { shh._d = 0; }, 50); } });
    shh.addEventListener('pointercancel', () => { y0 = null; }); }
  document.getElementById('tabs').addEventListener('click', e => { if (!B.classList.contains('m')) return; const b = e.target.closest('button'); if (!b) return; if (st === 0) setSheet(1); else if (b.classList.contains('on') && b.dataset.wasOn === '1') setSheet(0); }, true);
  document.getElementById('tabs').addEventListener('pointerdown', e => { const b = e.target.closest('button'); document.querySelectorAll('#tabs button').forEach(x => { x.dataset.wasOn = x.classList.contains('on') ? '1' : '0'; }); }, true);
  rc.onclick = () => { if (window.UI) UI.select(null); };
  // layout override
  const wait = setInterval(() => { if (!(window.UI && UI.layout && UI.sc)) return; clearInterval(wait);
    const _layout = UI.layout; UI.layout = function () {
      const m = isM(); B.classList.toggle('m', m); menu.style.display = m ? 'inline-flex' : 'none'; if (!m) { top.classList.remove('mo'); B.classList.remove('sh0', 'sh1', 'sh2', 'rsel'); return _layout.call(this); }
      if (!/sh[012]/.test(B.className)) B.classList.add('sh' + st);
      const sel = !!SIM.selected; B.classList.toggle('rsel', sel); document.getElementById('right').style.display = sel ? 'block' : 'none';
      const vh = innerHeight, land = innerWidth > innerHeight; let bot = st === 0 ? 68 : Math.round(vh * .46); if (sel) bot = Math.round(vh * .54);
      if (land && (st > 0 || sel)) this.sc.setInsets(0, Math.round(innerWidth * .46), 94, 0); else this.sc.setInsets(0, 0, 94, bot);
      this.pipsChanged(); };
    window.addEventListener('resize', () => UI.layout()); window.addEventListener('orientationchange', () => setTimeout(() => UI.layout(), 250));
    UI.layout(); if (B.classList.contains('m')) { UI.sc.fit(true); }
  }, 200);
})();
