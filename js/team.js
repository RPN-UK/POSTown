// ===== New game: choose a leadership team in two taps (ready-made styles, optional customise), then one story card =====
(function () {
  const STYLES = [
    { id: 'lean', tier: 'board', n: 'Lean', d: 'Cheaper people, more cash to spend.' },
    { id: 'bal', tier: 'agency', n: 'Balanced', d: 'A solid team. Best for a first game.' },
    { id: 'star', tier: 'head', n: 'All-stars', d: 'Strong people, high wages.' }
  ];
  const pools = {}, custom = {}; let SEAT = [], style = 'bal', view = 'styles', open = null, el = null, shown = false;

  const st = document.createElement('style'); st.textContent = `
#ob{position:fixed;inset:0;z-index:49;background:rgba(8,14,30,.86);display:flex;align-items:center;justify-content:center;padding:12px}
#ob .card{display:flex;flex-direction:column;width:min(660px,100%);max-height:calc(100vh - 24px);max-height:calc(100dvh - 24px);background:#0D223E;border:1px solid #3D9BE9;border-radius:16px;color:#C7D6EE;font:14px/1.45 Poppins,'Segoe UI',system-ui,sans-serif;margin:0;padding:0}
#ob header{padding:16px 18px 6px}#ob h2{margin:0;color:#fff;font-size:20px;outline:none}#ob header p{margin:2px 0 0;font-size:13px}
#ob .body{padding:8px 18px;overflow:auto;min-height:0}
#ob footer{display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:12px 18px;border-top:1px solid #1d3a61}
#ob button{font:inherit;cursor:pointer;color:#fff;background:#112a49;border:2px solid #2b4a73;border-radius:12px;min-height:44px;padding:8px 14px}
#ob button:focus-visible{outline:3px solid #fff;outline-offset:2px}#ob button:disabled{opacity:.45;cursor:default}
#ob .go{background:#ffd86a;border-color:#ffd86a;color:#0D223E;font-weight:700;font-size:15px;flex:1;min-width:200px}
#ob .link{background:transparent;border-color:transparent;text-decoration:underline;color:#C7D6EE}
#ob .styles{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
#ob .style{text-align:left;display:flex;flex-direction:column;gap:4px;padding:12px}
#ob .style[aria-checked=true]{border-color:#ffd86a;background:#173457}
#ob .style b{font-size:16px}#ob .style small{color:#C7D6EE;font-size:12px;line-height:1.35}#ob .stat{font-size:12px;color:#9FC3FF}
#ob .faces{display:flex;gap:3px;flex-wrap:wrap}#ob .faces img{width:28px;height:28px;border-radius:50%;background:#16304f}
#ob .seg{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-top:12px;font-size:12px}#ob .seg button{min-height:38px;padding:4px 14px;font-size:13px}
#ob .seg button[aria-checked=true]{border-color:#ffd86a;background:#173457}
#ob .seat{display:flex;gap:10px;align-items:center;padding:8px 0;border-bottom:1px solid #1d3a61}#ob .seat img{width:40px;height:40px;border-radius:50%;background:#16304f;flex:none}
#ob .seat .who{flex:1;min-width:0}#ob .seat b{color:#fff}#ob .gold{color:#ffd24a}
#ob .cands{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;padding:8px 0}
#ob .cand{background:#112a49;border-radius:12px;padding:10px;font-size:12px;display:flex;flex-direction:column;gap:6px}#ob .cand img{width:40px;height:40px}#ob .cand button{margin-top:auto}
#ob .cand.on{outline:2px solid #ffd86a}
@media (max-width:620px){#ob{padding:8px}#ob .styles,#ob .cands{grid-template-columns:1fr}#ob .go{order:-1;width:100%}#ob .faces img{width:24px;height:24px}}
@media (max-height:500px){#ob .card{width:min(780px,100%);max-height:calc(100dvh - 12px)}#ob header{padding:8px 14px 2px}#ob header p{display:none}#ob .styles{grid-template-columns:repeat(3,1fr)}#ob footer{padding:8px 14px}#ob .go{order:0;width:auto}#ob .style small.d{display:none}#ob .seg{margin-top:8px}}`;
  document.head.appendChild(st);

  // drafts are built without touching the company; nothing is installed or paid for until Start
  function pool(id, tier) {
    const k = id + tier; if (pools[k]) return pools[k];
    const used = new Set(Object.values(pools).flat().map(c => c.name));
    return pools[k] = [0, 1, 2].map(i => { const c = execCand(id, tier); if (used.has(c.name)) c.name = pick(FIRST_NAMES.filter(n => !used.has(n))) || c.name; used.add(c.name); c.tier = tier; c.stars = c.seen = { board: 1, agency: 2, head: 3 }[tier] + i; c.ask = Math.round((SALARY[id] || 100) * STAR_PAY[c.stars - 1]); return c; });
  }
  const tierOf = s => STYLES.find(x => x.id === s).tier;
  const chosen = (id, s) => custom[id] || pool(id, tierOf(s))[1];
  const feeOf = c => Math.round(c.ask * TIERS[c.tier].pct);
  function sums(s) { let pay = 0, fee = 0, stars = 0; SEAT.forEach(id => { const c = chosen(id, s); pay += c.ask; fee += feeOf(c); stars += c.seen; }); return { pay, fee, stars: stars / SEAT.length, ok: SIM.fin.cash > fee + 200 }; }
  const stars = n => `<span class="gold" role="img" aria-label="${n} of 5 stars">${'★'.repeat(n)}<span style="opacity:.25">${'★'.repeat(5 - n)}</span></span>`;

  function stylesHTML() {
    const cur = (SIM.biz && SIM.biz.diff) || 'normal';
    return `<div class="styles" role="radiogroup" aria-label="Team style">${STYLES.map(s => { const x = sums(s.id);
      return `<button class="style" role="radio" aria-checked="${style === s.id}" data-tm-style="${s.id}" ${x.ok ? '' : 'disabled'}><b>${style === s.id ? '✓ ' : ''}${s.n}</b><small class="d">${s.d}</small><span class="faces" aria-hidden="true">${SEAT.map(id => `<img src="${chosen(id, s.id).portrait}" alt="">`).join('')}</span><span class="stat">${x.stars.toFixed(1)} of 5 stars · pay ${fmtK(Math.round(x.pay))}/yr</span><span class="stat">${x.ok ? `hiring fee ${fmtK(x.fee)}` : 'Not enough cash'}</span></button>`; }).join('')}</div>
    <div class="seg" role="radiogroup" aria-label="Difficulty"><span>Difficulty</span>${Object.entries(DIFFS).map(([k, D]) => `<button role="radio" aria-checked="${k === cur}" data-tm-diff="${k}">${D.n}</button>`).join('')}<span>${DIFFS[cur].d}</span></div>`;
  }
  function customHTML() {
    return SEAT.map(id => { const a = SIM.byId[id], c = chosen(id, style), isOpen = open === id;
      return `<div class="seat"><img src="${c.portrait}" alt=""><div class="who"><div><b>${esc(a.role)}</b> · ${esc(c.name)}</div><div style="font-size:12px">${stars(c.seen)} · ${fmtK(c.ask)}/yr</div></div><button data-tm-open="${id}" aria-expanded="${isOpen}" aria-label="Change ${esc(a.role)}">${isOpen ? 'Close' : 'Change'}</button></div>` +
        (isOpen ? `<div class="cands">${pool(id, tierOf(style)).map(k => `<div class="cand ${k.cid === c.cid ? 'on' : ''}"><img src="${k.portrait}" alt=""><b style="color:#fff">${esc(k.name)}</b><div>${stars(k.seen)}</div><div>${k.notes.map(esc).join('<br>')}</div><div>${fmtK(k.ask)}/yr</div><button data-tm-pick="${id}:${k.cid}">${k.cid === c.cid ? 'Chosen ✓' : 'Choose'}</button></div>`).join('')}</div>` : ''); }).join('');
  }
  function draw(focusSel) {
    const x = sums(style), body = el.querySelector('.body'), y = body ? body.scrollTop : 0, mine = Object.keys(custom).length;
    el.innerHTML = `<div class="card" role="dialog" aria-modal="true" aria-labelledby="obT"><header><h2 id="obT" tabindex="-1">${view === 'styles' ? 'Choose your team' : 'Pick each leader'}</h2><p>${view === 'styles' ? 'Eight leaders run your company. You can replace any of them later.' : 'Stars are your interview impression. More stars, more output, more pay.'}</p></header>
      <div class="body">${view === 'styles' ? stylesHTML() : customHTML()}</div>
      <footer><button class="link" data-tm-view="${view === 'styles' ? 'custom' : 'styles'}">${view === 'styles' ? 'Pick each leader myself' : '← Back'}</button>${view === 'custom' ? `<span style="font-size:12px">Fees ${fmtK(x.fee)} · cash ${fmtK(Math.round(SIM.fin.cash))}</span>` : ''}<button class="go" data-tm-go="1" ${x.ok ? '' : 'disabled'}>Start with ${mine ? 'my' : 'the ' + STYLES.find(s => s.id === style).n} team →</button></footer></div>`;
    el.querySelector('.body').scrollTop = y; const f = focusSel && el.querySelector(focusSel); (f || el.querySelector('#obT')).focus({ preventScroll: true });
  }

  function hireAll() {
    const t = toast, s = sfx, m = emit; toast = function () { }; sfx = function () { }; emit = function () { };
    try {
      SEAT.forEach(id => { const a = SIM.byId[id], c = chosen(id, style), f = feeOf(c); baseOf(id); a.gone = true; a.leaving = false; a.path = []; a.task = null; a.queue.length = 0;
        const r = installExec(id, c); if (r.ok) finOneOff(`Executive search: ${a.role}`, f); else a.gone = false; });
    } finally { toast = t; sfx = s; emit = m; }
  }

  // one card that sets the scene: the story, this run's rival and the starting edge
  function intro() {
    try { adaptStory(); } catch (e) { console.warn(e); }
    try { adaptRamp(); } catch (e) { console.warn(e); }
    const S = STY(); S.act = Math.max(S.act, 1);
    const sc = SIM.biz.scn, N = sc && sc.id !== 'classic' ? SCN[sc.id] : null;
    if (sc) sc.intro = 1;
    const i = BEATS.findIndex(b => b.id === 'scn_intro'); if (i >= 0) BEATS.splice(i, 1);
    const R = S4(), E = EDGES.find(x => x.id === R.edge); if (E && !R.edgeDone) { R.edgeDone = 1; E.run(); }
    storyCard({ ic: N ? '🎲' : '🛠️', kicker: N ? N.n : 'Your story', title: 'Be the till that never goes down',
      text: (N ? esc(N.tag) + ` Your rival to watch: <b>${esc(N.nem)}</b> of ${esc(N.co)}.` : 'Titan POS locked your family’s café into a bad contract, and the café closed. Now you have your own till company.') + (E ? `<div style="margin-top:10px;padding:8px 10px;border-radius:8px;background:rgba(255,216,106,.12)">${E.ic} <b style="color:#ffd86a">Your edge: ${E.n}.</b> ${E.e}.</div>` : ''),
      cont: 'Open for business' });
  }

  function start() {
    if (!sums(style).ok) return;
    hireAll(); el.remove(); el = null; SIM.biz.teamDone = 1; UI.setSpeed(1); intro();
  }

  function savedStarted() { try { const s = JSON.parse(localStorage.getItem('pt_save_v2') || 'null'); return !!(s && s.biz && s.biz.teamDone); } catch (e) { return false; } }
  function openModal() {
    if (savedStarted()) { shown = true; return; } shown = true; UI.setSpeed(0);
    SEAT = SIM.agents.filter(a => !a.def.hired).map(a => a.id);
    el = document.createElement('div'); el.id = 'ob'; document.body.appendChild(el);
    el.addEventListener('keydown', e => e.stopPropagation());
    el.addEventListener('click', e => { const t = e.target.closest('button'); if (!t || t.disabled) return; const d = t.dataset;
      if (d.tmGo) return start();
      if (d.tmStyle) { style = d.tmStyle; Object.keys(custom).forEach(k => delete custom[k]); return draw(`[data-tm-style="${style}"]`); }
      if (d.tmDiff) { setDiff(d.tmDiff); return draw(`[data-tm-diff="${d.tmDiff}"]`); }
      if (d.tmView) { view = d.tmView; open = null; return draw(); }
      if (d.tmOpen) { open = open === d.tmOpen ? null : d.tmOpen; return draw(`[data-tm-open="${d.tmOpen}"]`); }
      if (d.tmPick) { const [id, cid] = d.tmPick.split(':'), c = pool(id, tierOf(style)).find(x => String(x.cid) === cid); if (!c) return; custom[id] = c; open = null; return draw(`[data-tm-open="${id}"]`); } });
    draw();
  }
  const iv = setInterval(() => { try { const w = document.getElementById('welcome'); if (shown || (typeof SIM !== 'undefined' && SIM.min !== undefined && SIM.day() > 1) || (typeof SIM !== 'undefined' && SIM.biz && SIM.biz.teamDone)) return clearInterval(iv); if (typeof UI !== 'undefined' && UI.sc && UI.sc.pips && w && getComputedStyle(w).display === 'none' && SIM.agents && SIM.agents.length && SIM.biz) { clearInterval(iv); openModal(); } } catch (e) { console.warn('team', e); } }, 150);
})();
