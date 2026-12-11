// ---------- DOM UI: panels, feed, inspector, minimap, replay ----------
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// "Ava" -> "Ava (COO)" on first mention, so job titles are always clear
function titled(s) { SIM.agents.forEach(a => { s = s.replace(new RegExp('\\b' + a.name + '\\b(?! \\()'), `${a.name} (${a.role})`); }); return s; }
const roleTag = a => `<span class="role">${esc(a.role)}</span>`;
const CAT_COL = { sleep: '#4a5a9a', work: '#e0a040', social: '#ff7a9a', eat: '#8bd06a', leisure: '#6ab8e8', scheme: '#b05aff', conflict: '#ff5a4a', god: '#ffd24a' };
const EV_TYPES = [['all', 'All'], ['conv', 'Chat'], ['god', 'Directive'], ['conflict', 'Conflict'], ['comp', 'Competitor'], ['kind', 'Kindness'], ['gossip', 'Gossip'], ['work', 'Work'], ['life', 'Life']];
const TABS = [['feed', '📰 Feed'], ['people', '👥 Team'], ['perf', '🏆 Perf'], ['kpi', '🎯 KPIs'], ['diary', '📖 Diary'], ['gossip', '🗣 Gossip'], ['graph', '🕸 Graph'], ['god', '👑 CEO']];

const UI = {
  directorOn: true, labelMode: 'all', tab: 'feed', evFilter: 'all', evAgent: 'all', diaryAgent: 'all', blockSel: null, markers: [], acc: { a: 0, b: 0, c: 0 }, gossipSel: null, godForm: { agent: 'ava', type: 'meet', target: 'raj', note: '', text: '', sid: 'churn', stext: '', sowner: 'auto' }, lastToast: 0, dirty: {},
  init(scene) {
    this.sc = scene; this.insetL = 320;
    $('#loading').style.display = 'none';
    const key = localStorage.getItem('pt_key'); if (key) SIM.settings.apiKey = key;
    // tabs
    $('#tabs').innerHTML = TABS.map(([k, l]) => { const [ic, ...tx] = l.split(' '); return `<button data-t="${k}" class="${k === this.tab ? 'on' : ''}" title="${tx.join(' ')}"><i>${ic}</i>${tx.join(' ')}</button>`; }).join('');
    $('#tabs').onclick = e => { const t = (e.target.closest('button') || {dataset:{}}).dataset.t; if (t) { this.tab = t; document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.t === t)); this.renderTab(true); } };
    // top bar
    $('#speed').onclick = e => { const s = e.target.dataset.s; if (s === undefined) return; this.setSpeed(+s); };
    $('#bDir').onclick = () => this.toggleDirector(); $('#bTh').onclick = () => { SIM.settings.thoughts = !SIM.settings.thoughts; $('#bTh').classList.toggle('on', SIM.settings.thoughts); };
    $('#bLab').onclick = () => { const m = ['all', 'sel', 'off']; this.labelMode = m[(m.indexOf(this.labelMode) + 1) % 3]; $('#bLab').textContent = '🏷 Labels: ' + { all: 'all', sel: 'selected', off: 'names off' }[this.labelMode]; if (this.labelMode === 'sel') $('#bLab').textContent = '🏷 Labels: selected'; };
    $('#bOmni').onclick = () => { SIM.settings.omniscient = !SIM.settings.omniscient; $('#bOmni').classList.toggle('on', SIM.settings.omniscient); $('#bOmni').textContent = SIM.settings.omniscient ? '👂 Omniscient' : '👂 Realistic'; };
    $('#bFit').onclick = () => this.sc.fit(); $('#bSet').onclick = () => { $('#apiKey').value = SIM.settings.apiKey || ''; $('#modal').style.display = 'flex'; };
    $('#setClose').onclick = () => { SIM.settings.apiKey = $('#apiKey').value.trim(); localStorage.setItem('pt_key', SIM.settings.apiKey); $('#modal').style.display = 'none'; };
    // replay
    $('#bRep').onclick = () => this.startReplay(); $('#bLive').onclick = () => this.stopReplay(); $('#bRepP').onclick = () => { if (SIM.replay) SIM.replay.play = !SIM.replay.play; };
    $('#repS').oninput = e => { if (!SIM.replay) return; const r = SIM.replay; r.pos = (+e.target.value / 100) * (SIM.snaps.length - 1); r.play = false; this.setReplayFrame(); };
    // minimap click
    $('#mmc').onclick = e => { const r = e.target.getBoundingClientRect(); this.sc.jumpTo((e.clientX - r.left) / r.width * WW, (e.clientY - r.top) / r.height * WH); };
    $('#right').onclick = e => this.rightClick(e);
    $('#right').oninput = e => { const t = e.target; if (!t.dataset.beh) return; const a = SIM.byId[SIM.selected]; if (!a) return; a.beh[t.dataset.beh] = +t.value / 100; this.behLock = performance.now(); if (t.nextElementSibling) t.nextElementSibling.textContent = t.value; saveBeh(); };
    $('#right').onchange = e => { if (e.target.dataset.beh) { this.behLock = 0; this.renderRight(true); } };
    $('#tabbody').onclick = e => this.bodyClick(e); $('#tabbody').onchange = e => this.bodyChange(e); $('#tabbody').oninput = e => this.bodyInput(e);
    $('#toast').onclick = () => { if (this.toastEv) this.sc.jumpTo(this.toastEv.x, this.toastEv.y, 2); $('#toast').classList.remove('show'); };
    this.layout(); this.renderTab(true); window.addEventListener('resize', () => this.layout());
    this.mmBase = this.buildMinimapBase();
  },
  layout() {
    const r = SIM.selected ? 340 : 0, l = 320; $('#right').style.display = SIM.selected ? 'block' : 'none'; $('#bottom').style.right = r + 'px';
    if (innerWidth <= 1250) { $('#bottom').style.left = '260px'; $('#bottom').style.right = (SIM.selected ? 290 : 0) + 'px'; this.sc.setInsets(260, SIM.selected ? 290 : 0, 46, 40); } else { $('#bottom').style.left = '320px'; this.sc.setInsets(l, r, 46, 40); }
    this.pipsChanged();
  },
  key(e) {
    const k = e.key.toLowerCase();
    if (k === ' ') { e.preventDefault(); this.setSpeed(SIM.paused ? (this.lastSpeed || 1) : 0); } else if (k === '1') this.setSpeed(1); else if (k === '2') this.setSpeed(2); else if (k === '3') this.setSpeed(4);
    else if (k === 'd') this.toggleDirector(); else if (k === 'f') this.sc.fit(); else if (k === 'escape') this.select(null);
    else if (k === '=' || k === '+') this.sc.zoomTarget = Math.min(4, this.sc.zoomTarget * 1.2); else if (k === '-') this.sc.zoomTarget = Math.max(this.sc.fitZ(), this.sc.zoomTarget / 1.2);
  },
  setSpeed(s) { if (s === 0) { SIM.paused = true; } else { SIM.paused = false; SIM.speed = s; this.lastSpeed = s; } document.querySelectorAll('#speed .btn').forEach(b => b.classList.toggle('on', SIM.paused ? b.dataset.s === '0' : (+b.dataset.s === s))); },
  toggleDirector() { this.directorOn = !this.directorOn; $('#bDir').classList.toggle('on', this.directorOn); if (!this.directorOn) $('#caption').classList.remove('show'); },
  select(id) { SIM.selected = id; if (!id) SIM.followId = null; this.blockSel = null; this.layout(); this.renderRight(true); if (id) { this.sc.focus(id, false); } },
  followChanged() { this.renderRight(true); },
  pipsChanged() {
    const rects = this.sc.pipRects(); $('#pips').innerHTML = rects.map(r => `<div class="pipl" style="left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px"><span>${esc(SIM.byId[r.id].name)}</span></div>`).join('');
  },
  onEvent(ev) {
    if (ev.x || ev.y) this.markers.push({ x: ev.x, y: ev.y, min: ev.min, type: ev.type });
    if (this.tab === 'feed') this.dirty.feed = true; if (this.tab === 'gossip') this.dirty.gossip = true;
    if ((ev.big || ev.type === 'conflict' || ev.type === 'god') && performance.now() - this.lastToast > 1800) {
      this.lastToast = performance.now(); this.toastEv = ev; const t = $('#toast'); t.innerHTML = `${ev.icon} ${esc(titled(ev.text))} <span class="mut sm">— click to look</span>`; t.classList.add('show'); clearTimeout(this.toastT); this.toastT = setTimeout(() => t.classList.remove('show'), 5200);
    }
  },
  refreshDiaries() { if (this.tab === 'diary') this.renderTab(true); },

  // ----- per-frame -----
  frame(dt) {
    const sc = this.sc, vm = sc.viewMin(), d = Math.floor(vm / 1440) + 1, h = (vm % 1440) / 60;
    const night = h < 6 || h >= 20, icon = SIM.weather.rain ? '🌧️' : night ? '🌙' : h < 8 ? '🌅' : h > 17.5 ? '🌇' : '☀️';
    $('#clock').innerHTML = `${icon} Day ${d} · ${fmtT(vm)}<small>${SIM.replay ? 'REPLAY' : SIM.paused ? 'paused' : SIM.skipping ? 'overnight…' : SIM.weather.rain ? 'rain' : ''}</small>`;
    { const mx = 40, sh = Math.min(mx, SIM.share), ri = Math.min(mx, SIM.rival); $('#mission').innerHTML = `<span>🎯 #${SIM.rank || "–"} of ${SIM.comps.length + 1} · hold #1: ${Math.floor(SIM.flags.hold || 0)}/30d${SIM.flags.won ? " 🏆" : ""}</span><div class="mb"><i style="width:${sh / mx * 100}%"></i><u style="left:${ri / mx * 100}%" title="${TOP().name}"></u></div><span><b>POStown ${SIM.share.toFixed(1)}%</b> · <em>${TOP().name} ${SIM.rival.toFixed(1)}%</em></span>`; }
    const cap = $('#caption'); const dc = sc.dir.caption; if (this.directorOn && dc && !SIM.followId && !SIM.replay) { cap.textContent = (dc.startsWith("📍") ? "" : "📍 ") + titled(dc); cap.classList.add('show'); } else cap.classList.remove('show');
    this.acc.a += dt; this.acc.b += dt; this.acc.c += dt;
    if (this.acc.a > .16) { this.acc.a = 0; this.drawMinimap(); }
    if (this.acc.b > .45) { this.acc.b = 0; this.renderTab(false); this.renderRight(false); }
    if (this.acc.c > .8) { this.acc.c = 0; if (this.tab === 'graph') this.drawGraph(); }
  },

  // ----- tabs -----
  renderTab(force) {
    const body = $('#tabbody'); const t = this.tab;
    if (t === 'feed') this.renderFeed(force); else if (t === 'people') this.renderPeople(force); else if (t === 'perf') this.renderPerf(force); else if (t === 'kpi') this.renderKpi(force); else if (t === 'diary') this.renderDiary(force); else if (t === 'gossip') this.renderGossip(force); else if (t === 'graph') { if (force || !body.querySelector('#gcv')) { body.innerHTML = this.graphHTML(); } this.drawGraph(); } else if (t === 'god') this.renderGod(force);
  },
  setBody(html, key) { const b = $('#tabbody'); if (this._k === key && !this._force) return; const st = b.scrollTop; b.innerHTML = html; b.scrollTop = st; this._k = key; },
  agentOpts(sel, allOpt) { return (allOpt ? `<option value="all">Everyone</option>` : '') + SIM.agents.map(a => `<option value="${a.id}" ${a.id === sel ? "selected" : ""}>${a.name} — ${a.role}</option>`).join(''); },
  renderFeed(force) {
    const b = $('#tabbody'); const key = 'feed|' + this.evFilter + '|' + this.evAgent + '|' + (SIM.events[0] ? SIM.events[0].id : 0);
    if (!force && this._k === key) return; this._k = key;
    const evs = SIM.events.filter(e => (this.evFilter === 'all' || e.type === this.evFilter) && (this.evAgent === 'all' || e.ids.includes(this.evAgent))).slice(0, 80);
    const st = b.scrollTop;
    b.innerHTML = `<div class="chips">${EV_TYPES.map(([k, l]) => `<span class="chip ${this.evFilter === k ? 'on' : ''}" data-f="${k}">${l}</span>`).join('')}</div><select data-fa="1" style="margin-bottom:8px">${this.agentOpts(this.evAgent, true)}</select>` +
      (evs.length ? evs.map(e => `<div class="ev" data-ev="${e.id}"><div class="i">${e.icon}</div><div class="x">${esc(titled(e.text))}<div class="t">Day ${Math.floor(e.min / 1440) + 1} · ${fmtT(e.min)}${SIM.min - e.min < 60 && SIM.snaps.length > 5 ? ` · <a data-rp="${e.id}" style="color:var(--ac2)">⏪ replay</a>` : ''}</div></div></div>`).join('') : '<p class="mut">Nothing yet — give the office a minute…</p>');
    b.scrollTop = st;
  },
  renderPeople(force) {
    const key = 'people'; const html = SIM.agents.map(a => { const v = this.sc.vs(a); return `<div class="card person" data-sel="${a.id}"><img src="${a.def.portrait}"><div style="flex:1;min-width:0"><div class="n"><span class="dot" style="background:${MOOD_COL[v.mood]}"></span>${a.name} ${roleTag(a)}${a.rank ? ` <span class="mut sm">#${a.rank}</span>` : ''}</div><div class="a">${esc((v.label || '').replace('{left}', '…'))}</div><div class="a">${KPI_DEF[a.kpiKey].icon} ${KPI_DEF[a.kpiKey].label} ${Math.round(SIM.kpi[a.kpiKey] ?? 60)} · ⚡ engagement ${Math.round(a.engage)}</div></div></div>`; }).join('');
    const b = $('#tabbody'); if (b.dataset.k !== 'people' || force || this._h !== html) { const st = b.scrollTop; b.innerHTML = html; b.dataset.k = 'people'; this._h = html; b.scrollTop = st; this._k = null; }
  },
  renderPerf(force) {
    const b = $('#tabbody'), r = ranking(), medal = ['🥇', '🥈', '🥉'];
    const lb = r.map(({ a, p }, i) => { const mv = a.rankPrev && a.rank ? a.rankPrev - a.rank : 0; return `<div class="card person" data-sel="${a.id}"><div style="font:700 15px var(--px);width:28px;text-align:center">${medal[i] || '#' + (i + 1)}</div><img src="${a.def.portrait}" style="width:34px;height:34px"><div style="flex:1;min-width:0"><div class="n">${a.name} ${roleTag(a)} ${mv > 0 ? '<span style="color:#7be07a">▲</span>' : mv < 0 ? '<span style="color:#ff6a6a">▼</span>' : ''}${a.fire > SIM.min ? ' 🔥' : ''}</div><div class="bar" style="margin:3px 0"><i style="left:0;width:${p.score}%;background:${a.def.color}"></i></div><div class="a">KPI ${Math.round(p.parts.kpi)} · delivery ${Math.round(p.parts.delivery)} · teamwork ${Math.round(p.parts.collab)} · integrity ${Math.round(p.parts.integrity)} · 🏅${Math.round(a.pts)}</div></div><div style="font:700 16px var(--px)">${p.score.toFixed(0)}</div></div>`; }).join('');
    const S = SIM.sprint; let sprint;
    if (S) { const d = SIM.agents.map(a => ({ a, d: perfOf(a).score - (S.base[a.id] ?? 0) })).sort((x, y) => y.d - x.d)[0]; sprint = `<div class="card" style="border-color:var(--ac)"><b>🏁 Sprint on</b> — ${Math.max(0, Math.round(S.end - SIM.min))} min left. Leading: <b>${d.a.name}</b> (${d.a.role}) +${d.d.toFixed(1)}</div>`; }
    else sprint = `<div class="row" style="margin-bottom:8px"><button class="btn on" data-sprint="1">🏁 Start a 3-hour sprint</button><span class="sm mut">Everyone races; +40% output, winner gets bragging rights.</span></div>`;
    const seen = new Set(), h2h = Object.entries(RIVALS).filter(([x, y]) => SIM.agents.some(o => o.id === x) && SIM.agents.some(o => o.id === y)).filter(([x, y]) => { const k = [x, y].sort().join(); if (seen.has(k)) return false; seen.add(k); return true; }).map(([x, y]) => { const A = SIM.byId[x], B = SIM.byId[y], sa = perfOf(A).score, sb = perfOf(B).score, t = sa + sb || 1; return `<div class="card"><div class="row"><b style="${sa >= sb ? 'color:#7be07a' : ''}">${A.name}</b><span class="role">${A.role}</span><span style="flex:1;text-align:center" class="sm">${sa.toFixed(0)} <span class="mut">vs</span> ${sb.toFixed(0)}</span><span class="role">${B.role}</span><b style="${sb > sa ? 'color:#7be07a' : ''}">${B.name}</b></div><div class="bar"><i style="left:0;width:${sa / t * 100}%;background:${A.def.color}"></i><i style="right:0;width:${sb / t * 100}%;background:${B.def.color}"></i></div><div class="sm mut" style="margin-top:3px">🗣 ${A.stats.banter + B.stats.banter > 0 ? Math.round((A.stats.banter + B.stats.banter) / 2) + ' exchanges' : 'no banter yet'}</div></div>`; }).join('');
    const mk = [{ n: 'POStown (us)', share: SIM.share, col: '#7be0d0', st: 'the challenger' }].concat(SIM.comps.map(c => ({ n: c.name, share: c.share, col: c.col, st: c.style, log: c.log[0] }))).sort((x, y) => y.share - x.share);
    const market = mk.map((m, i) => `<div class="kbar"><span style="width:104px">#${i + 1} ${m.n}</span><div class="bar"><i style="left:0;width:${m.share / 30 * 100}%;background:${m.col}"></i></div><span style="width:44px">${m.share.toFixed(1)}%</span></div><div class="sm mut" style="margin:-2px 0 4px 0">${m.st}${m.log ? ` · last move: ${esc(m.log.text)}` : ''}</div>`).join('');
    const html = `<h3>Performance leaderboard</h3>${sprint}${lb}<p class="sm mut">Score = KPI attainment 40% · projects &amp; directives delivered 20% · teamwork 12% · integrity 10% · engagement 18%, plus 🏅 points from wins, counters and the daily 17:00 league. 🔥 = competitive streak.</p><h3>Head to head · peer rivals</h3>${h2h}<h3>The market · who is #1</h3>${market}`;
    if (!force && this._ph === html) return; this._ph = html; const st = b.scrollTop; b.innerHTML = html; b.dataset.k = 'perf'; b.scrollTop = st; this._k = null;
  },
  renderKpi(force) {
    const b = $('#tabbody'); const gap = SIM.rival - SIM.share;
    const kp = Object.entries(KPI_DEF).map(([k, d]) => { const o = SIM.agents.find(a => a.kpiKey === k); const v = SIM.kpi[k] ?? 60; return `<div class="kbar" title="${esc(d.src)}"><span>${d.icon} ${d.label}${o ? `<br><small class="mut">${o.name} · ${o.role}</small>` : ''}</span><div class="bar"><i style="left:0;width:${v}%;background:${d.col}"></i></div><span>${Math.round(v)}</span></div>`; }).join('');
    const en = SIM.agents.map(a => `<div class="kbar"><span>${a.name} · ${SHORT[a.id]} <small class="mut">${a.offsite ? 'off-site' : a.locB ? BUILDINGS[a.locB].short : 'outside'}</small></span><div class="bar"><i style="left:0;width:${a.engage}%;background:${a.engage > 75 ? '#7be07a' : a.engage > 48 ? '#ffd24a' : '#ff8a6a'}"></i></div><span>${Math.round(a.engage)}</span></div>`).join('');
    const html = `<div class="card"><div style="font:700 13px var(--px);color:var(--ac)">THE MISSION</div><div class="sm" style="margin:4px 0">You are the CEO. Make POStown the biggest POS platform in the world — set direction in the 👑 CEO tab. Today we are <b>${SIM.share.toFixed(2)}%</b> of the market; ${TOP().name} holds <b>${SIM.rival.toFixed(2)}%</b>. ${gap > 0 ? `Gap to close: ${gap.toFixed(2)} pts.` : 'We have taken the lead!'}</div><div class="sm mut">Every focused hour, good meeting and won deal moves the needle. Conflict, outages and disengagement pull it back.</div></div>
      <h3>Forecast check · ${esc(FORECAST.sheet)}</h3>${FORECAST.lines.map(([n, m, v]) => `<div class="kbar"><span>${n} <small class="mut">${m}</small></span><div class="bar"><i style="left:0;width:${Math.max(3, 100 + v)}%;background:${v < -15 ? '#ff6a6a' : v < -5 ? '#ffa23a' : '#7be07a'}"></i></div><span style="width:44px">${v}%</span></div>`).join('')}<div class="sm mut">${esc(FORECAST.note)} KPI starting points are taken from these lines; “assumed” KPIs have no matching line in the sheet.</div>
      <h3>Company KPIs · % of forecast, owned by each exec</h3>${kp}<h3>Engagement · who is energised</h3>${en}<p class="sm mut">High engagement → more collaboration trips between buildings. Low engagement → coffee runs, walks and breaks.</p>`;
    if (!force && this._kh === html) return; this._kh = html; const st = b.scrollTop; b.innerHTML = html; b.dataset.k = 'kpi'; b.scrollTop = st; this._k = null;
  },
  renderDiary(force) {
    const b = $('#tabbody'); const key = 'diary|' + this.diaryAgent + '|' + SIM.diaries.length + '|' + SIM.diaries.filter(d => d.llm).length; if (!force && this._k === key) return; this._k = key;
    const ds = SIM.diaries.filter(d => this.diaryAgent === 'all' || d.id === this.diaryAgent);
    b.innerHTML = `<select data-da="1" style="margin-bottom:8px">${this.agentOpts(this.diaryAgent, true)}</select>` + (ds.length ? ds.map(d => { const a = SIM.byId[d.id]; return `<div class="card"><div class="person"><img src="${a.def.portrait}" style="width:30px;height:30px"><div><b>${a.name}</b> ${roleTag(a)} <span class="mut sm">Day ${d.day}${d.llm ? ' · ✨ written by Claude' : ''}</span></div></div><div style="margin-top:6px;font-style:italic">“${esc(d.text)}”</div></div>`; }).join('') : '<p class="mut">Each exec writes a diary entry when they leave for the day (around 17:30–19:00). Speed up time (4×) to jump ahead.</p>');
  },
  renderGossip(force) {
    const b = $('#tabbody'); const key = 'gossip|' + SIM.rumors.map(r => r.id + ':' + r.chain.length).join(','); if (!force && this._k === key) return; this._k = key;
    b.innerHTML = SIM.rumors.length ? SIM.rumors.map(r => { const ch = r.chain.map(i => `<span>${SIM.byId[i].name} · ${SHORT[i]}</span>`).join('<em>→</em>'); const all = r.known.size >= 7 ? '<em>→</em><span>whole office</span>' : ''; return `<div class="card" data-r="${r.id}" style="cursor:pointer;${this.gossipSel === r.id ? 'border-color:var(--ac)' : ''}"><div>${r.neg ? '😈' : '💬'} “${esc(r.text)}”</div><div class="chain">${ch}${all}</div><div class="mut sm">known by ${r.known.size}/8 · started ${fmtT(r.min)} · click to show on graph</div></div>`; }).join('') : '<p class="mut">No rumours yet.</p>';
  },
  graphHTML() { return `<canvas id="gcv" width="296" height="296" style="width:100%;border-radius:10px;background:rgba(255,255,255,.04)"></canvas><p class="sm mut">Green = warm relationship, red = hostile. Click a rumour in the Gossip tab to trace its path in gold.</p>`; },
  renderGod(force) {
    const b = $('#tabbody'); const f = this.godForm; const T = GOD_TYPES.find(x => x.id === f.type);
    const key = 'god|' + SIM.godTasks.map(g => g.id + g.status + g.steps.map(s => +s.done).join('')).join(',') + '|' + f.type + f.agent + f.target + '|' + SIM.hr.map(h => h.id + h.status).join(',') + '|' + SIM.strategies.map(s => s.id + s.status + Object.keys(s.responses).length + Math.round(SIM.kpi[s.kpi] ?? 0)).join(','); if (!force && this._k === key) return; this._k = key;
    const HRS = { unreported: '🤫 nobody reported it', reported: '📣 reported to HR', investigating: '🔎 HR investigating', escalated: '🚨 escalated to you', warned: '⚖️ warned', overlooked: '🙈 overlooked', closed: '📁 closed (left the company)' };
    const hrLog = SIM.hr.slice(0, 8).map(h => { const o = SIM.byId[h.who], v = h.victim && SIM.byId[h.victim]; const open = ['unreported', 'reported', 'investigating', 'escalated'].includes(h.status); return `<div class="card"><div>${MIS[h.kind].ic} <b>${o.name}</b> ${roleTag(o)} — ${esc(h.label)}</div><div class="sm mut">${HRS[h.status]} · sev ${h.sev}${v ? ' · affected ' + v.name + ' (' + v.role + ')' : ''} · ${fmtT(h.min)}</div>${open ? `<div class="row" style="margin-top:4px"><button class="btn sm on" data-hr="warn" data-inc="${h.id}">Issue warning</button><button class="btn sm" data-hr="skip" data-inc="${h.id}">Overlook it</button></div>` : ''}</div>`; }).join('');
    const riskCard = `<div class="card"><h3 style="margin-top:0">⚖️ Workplace risk appetite</h3><div class="kbar"><span style="width:60px">Strict</span><input type="range" min="0" max="100" value="${Math.round(SIM.risk * 100)}" data-risk="1" style="flex:1;accent-color:var(--ac)"><span style="width:60px;text-align:right">Wild west</span></div><div class="sm mut">Higher = more crude banter, public put-downs, leaks, expense fiddling and lunchtime drinking. HR (Helen) investigates what gets reported; you decide whether to warn or overlook.</div></div>${hrLog ? '<h3>Conduct log · HR cases</h3>' + hrLog : ''}`;
    const SE = { commit: '✅ backing', resist: '😒 resisting', fake: '🎭 saying yes, not doing' };
    const strats = SIM.strategies.slice(0, 5).map(s => { const o = SIM.byId[s.owner], cur = SIM.kpi[s.kpi] ?? 60, left = Math.max(0, Math.round(s.due - SIM.min)); return `<div class="card"><div><b>${esc(s.text)}</b></div><div class="sm mut">${KPI_DEF[s.kpi].icon} ${KPI_DEF[s.kpi].label}: ${s.start.toFixed(0)} → ${cur.toFixed(0)}% · owner ${o ? o.name : '—'} · ${s.status === 'active' ? `due in ${Math.floor(left / 60)}h ${left % 60}m` : s.status === 'done' ? '🏁 delivered' : '⚠️ missed'}</div><div class="sm" style="margin-top:3px">${Object.entries(s.responses).map(([id, st]) => `<span title="${SE[st]}">${SIM.byId[id].name} ${st === 'commit' ? '✅' : st === 'resist' ? '😒' : '🎭'}</span>`).join(' · ')}</div></div>`; }).join('');
    const stratCard = `<div class="card" style="border-color:var(--ac)"><h3 style="margin-top:0">👑 Strategic directive — from you, the CEO</h3>
      <div class="sm mut" style="margin-bottom:6px">Every exec must respond. Depending on their integrity, kindness and engagement they will back it, push back, or say yes and quietly not do it. Results land after 5 hours.</div>
      <div class="row"><span style="width:56px" class="mut">Goal</span><select data-sid="1">${STRATEGIES.map(s => `<option value="${s.id}" ${f.sid === s.id ? 'selected' : ''}>${s.label}</option>`).join('')}</select></div>
      <div class="row"><span style="width:56px" class="mut">Owner</span><select data-so="1"><option value="auto">Auto — the exec whose KPI it is</option>${SIM.agents.map(a => `<option value="${a.id}" ${f.sowner === a.id ? 'selected' : ''}>${a.name} · ${a.role}</option>`).join('')}</select></div>
      <input type="text" data-g="stext" value="${esc(f.stext)}" placeholder="…or in your own words, e.g. “Win back churned merchants before Q4 ends”">
      <div class="row" style="margin-top:8px"><button class="btn on" data-issue="1">Issue directive</button></div></div>${strats ? '<h3>Directives</h3>' + strats : ''}${riskCard}<h3>Direct one person</h3>`;
    const tasks = SIM.godTasks.slice(0, 8).map(g => { const a = SIM.byId[g.agent], T2 = GOD_TYPES.find(x => x.id === g.type); return `<div class="card"><div><b>${a.name}</b> · ${T2.label}${g.target ? ' → ' + SIM.byId[g.target].name : ''} <span class="mut sm">(${g.status}${g.result ? ': ' + esc(g.result) : ''})</span></div>${g.steps.map(s => `<div class="sm" style="${s.done ? 'color:var(--ac2)' : ''}">${s.done ? '☑' : '☐'} ${esc(s.label)}</div>`).join('')}</div>`; }).join('');
    b.innerHTML = stratCard + `<div class="card"><h3 style="margin-top:0">Give a task</h3>
      <div class="row"><span style="width:56px" class="mut">Who</span><select data-g="agent">${this.agentOpts(f.agent)}</select></div>
      <div class="row"><span style="width:56px" class="mut">Task</span><select data-g="type">${GOD_TYPES.map(t => `<option value="${t.id}" ${t.id === f.type ? 'selected' : ''}>${t.label}</option>`).join('')}</select></div>
      ${T.target ? `<div class="row"><span style="width:56px" class="mut">Target</span><select data-g="target">${this.agentOpts(f.target)}</select></div>` : ''}
      <div class="row"><span style="width:56px" class="mut">Note</span><input type="text" data-g="note" value="${esc(f.note)}" placeholder="optional detail (e.g. ‘is hiding a secret’)"></div>
      <div class="sm mut" style="margin:6px 0">…or type an instruction in plain words:</div>
      <input type="text" data-g="text" value="${esc(f.text)}" placeholder="e.g. Ava, meet Dan about margins">
      <div class="row" style="margin-top:8px"><button class="btn on" data-assign="1">Assign task</button></div></div>
      <h3>Tasks</h3>${tasks || '<p class="mut">No directives yet. Try “Raj, there’s an outage” or “Zoe, launch a campaign”.</p>'}`;
  },
  bodyClick(e) {
    const t = e.target.closest('[data-f],[data-ev],[data-rp],[data-sel],[data-r],[data-assign],[data-issue],[data-sprint],[data-hr]'); if (!t) return;
    if (t.dataset.sprint) { startSprint(); this.renderPerf(true); return; }
    if (t.dataset.hr) { const inc = SIM.hr.find(h => h.id == t.dataset.inc); if (inc) { if (t.dataset.hr === 'warn') applyWarn(inc, true); else overlookIncident(inc); } this._k = null; this.renderGod(true); return; }
    if (t.dataset.issue) { const f = this.godForm; const st = issueStrategy(f.stext.trim(), f.sid, f.sowner === 'auto' ? null : f.sowner); f.stext = ''; this._k = null; this.renderGod(true); const o = SIM.byId[st.owner]; if (o && !o.offsite) this.sc.focus(o.id, false); return; }
    if (t.dataset.rp) { e.stopPropagation(); this.startReplay(SIM.events.find(x => x.id == t.dataset.rp)); return; }
    if (t.dataset.f) { this.evFilter = t.dataset.f; this.renderFeed(true); }
    else if (t.dataset.ev) { const ev = SIM.events.find(x => x.id == t.dataset.ev); if (ev && (ev.x || ev.y)) { this.sc.jumpTo(ev.x, ev.y - 10, 2.2); if (ev.ids[0]) { SIM.selected = ev.ids[0]; this.layout(); this.renderRight(true); } } }
    else if (t.dataset.sel) this.select(t.dataset.sel);
    else if (t.dataset.r) { this.gossipSel = +t.dataset.r; this.renderGossip(true); }
    else if (t.dataset.assign) this.assign();
  },
  bodyChange(e) {
    const t = e.target; if (t.dataset.sid) { this.godForm.sid = t.value; return; } if (t.dataset.so) { this.godForm.sowner = t.value; return; } if (t.dataset.fa) { this.evAgent = t.value; this.renderFeed(true); } else if (t.dataset.da) { this.diaryAgent = t.value; this.renderDiary(true); } else if (t.dataset.g) { this.godForm[t.dataset.g] = t.value; if (t.dataset.g === 'type' || t.dataset.g === 'agent') this.renderGod(true); }
  },
  bodyInput(e) { const t = e.target; if (t.dataset.risk) { SIM.risk = +t.value / 100; try { localStorage.setItem('pt_risk', SIM.risk); } catch (x) { } return; } if (t.dataset.g === 'note' || t.dataset.g === 'text' || t.dataset.g === 'stext') this.godForm[t.dataset.g] = t.value; },
  assign() {
    const f = this.godForm; let { agent, type, target, note } = f;
    if (f.text.trim()) { const p = parseGodText(f.text); type = p.type; if (p.target) target = p.target; const named = SIM.agents.find(a => f.text.toLowerCase().startsWith(a.name.toLowerCase())); if (named) agent = named.id; if (target === agent) target = SIM.agents.find(a => a.id !== agent).id; note = f.text; }
    if (target === agent) target = SIM.agents.find(a => a.id !== agent).id;
    assignGod(agent, type, GOD_TYPES.find(t => t.id === type).target ? target : null, note); f.text = ''; this.renderGod(true); this.sc.focus(agent, false); if (!SIM.followId) this.sc.dir.until = performance.now() + 9000; $('#tabs [data-t=god]').click();
  },

  // ----- inspector -----
  renderRight(force) {
    if (!force && performance.now() - (this.behLock || 0) < 1200) return;
    const el = $('#right'); const id = SIM.selected; if (!id) return; const a = SIM.byId[id]; const sc = this.sc, v = sc.vs(a);
    const tod = SIM.tod(), t = a.task;
    const plan = (a.plan || []).filter(s => s.fn !== 'sleep' || s.s > 0).map(s => { const cur = t && t.step && t.step.id === s.id; const now = cur || (!t?.step && tod >= s.s && tod < s.e && !a.done[s.id]); const done = a.done[s.id] || tod >= s.e; const lbl = s.label.replace('{left}', Math.max(0, s.e - tod)); return `<li class="${now ? 'now' : done ? 'done' : ''}"><span class="tm">${fmtT(s.s)}</span><span>${now ? '▶ ' : ''}${esc(lbl)}</span></li>`; }).join('');
    const rels = SIM.agents.filter(o => o !== a).map(o => ({ o, r: rel(a, o) })).sort((p, q) => Math.abs(q.r.aff) - Math.abs(p.r.aff)).map(({ o, r }) => { const w = Math.abs(r.aff) / 2; const col = r.aff >= 0 ? '#7be07a' : '#ff6a6a'; const ch = SIM.min - r.dt < 240 ? (r.delta > 0 ? `<span style="color:#7be07a">▲${r.delta.toFixed(0)}</span>` : `<span style="color:#ff6a6a">▼${Math.abs(r.delta).toFixed(0)}</span>`) : ''; return `<div class="row"><span style="width:92px">${o.name} <small class="mut">${SHORT[o.id]}</small></span><div class="bar"><i style="left:50%;width:0;background:#fff;opacity:.3;width:1px"></i><i style="${r.aff >= 0 ? 'left:50%' : `left:${50 - w}%`};width:${w}%;background:${col}"></i></div><span style="width:50px;text-align:right" class="sm">${r.aff.toFixed(0)} ${ch}</span></div>`; }).join('');
    const mems = a.memories.slice(0, 6).map(m => `<div class="sm" style="margin:3px 0">• ${esc(m.text)} <span class="mut">${fmtT(m.min)}</span></div>`).join('') || '<div class="mut sm">Nothing memorable yet.</div>';
    const refl = a.reflections.slice(0, 2).map(m => `<div class="sm" style="margin:3px 0">💭 ${esc(m.text)}</div>`).join('');
    const god = a.god ? `<h3>God task</h3><div class="card"><b>${GOD_TYPES.find(x => x.id === a.god.type).label}</b>${a.god.steps.map((s, i) => `<div class="sm" style="${s.done ? 'color:var(--ac2)' : i === a.god.cur ? 'color:var(--ac)' : ''}">${s.done ? '☑' : i === a.god.cur ? '▶' : '☐'} ${esc(s.label)}</div>`).join('')}</div>` : '';
    const kd = KPI_DEF[a.kpiKey], kv = SIM.kpi[a.kpiKey] ?? 60, ec = a.engage > 75 ? '#7be07a' : a.engage > 48 ? '#ffd24a' : '#ff8a6a';
    const inv = `<div class="kbar"><span>⚡ Engagement</span><div class="bar"><i style="left:0;width:${a.engage}%;background:${ec}"></i></div><span>${Math.round(a.engage)}</span></div><div class="kbar"><span>${kd.icon} ${kd.label}</span><div class="bar"><i style="left:0;width:${kv}%;background:${kd.col}"></i></div><span>${Math.round(kv)}</span></div><div class="sm mut">Focus: ${esc(a.def.focus)}${v.holding ? ' · holding a coffee' : ''}</div>`;
    // timeline
    const day0 = Math.floor(SIM.min / 1440) * 1440; const blocks = a.blocks.filter(b => b.e > day0).map((b, i) => ({ b, i }));
    const tl = blocks.map(({ b }, i) => { const l = Math.max(0, (b.s - day0) / 14.4), w = Math.max(.25, (Math.min(b.e, day0 + 1440) - Math.max(b.s, day0)) / 14.4); return `<b data-bk="${a.blocks.indexOf(b)}" title="${esc(b.label)}" style="left:${l}%;width:${w}%;background:${CAT_COL[b.cat] || '#888'}"></b>`; }).join('') + `<u style="left:${(SIM.min - day0) / 14.4}%"></u>`;
    const sb = this.blockSel != null ? a.blocks[this.blockSel] : null;
    const bd = sb ? `<div class="card sm"><b>${fmtT(sb.s)}–${fmtT(sb.e)} · ${esc(sb.label)}</b><div class="mut">${esc(sb.why || '')}</div>${sb.notes.map(n => `<div>• ${esc(n)}</div>`).join('')}</div>` : '<div class="mut sm">Click a block to see what happened.</div>';
    const legend = Object.entries(CAT_COL).map(([k, c]) => `<span><span class="dot" style="background:${c}"></span>${k}</span>`).join(' ');
    const pinned = sc.pips.some(p => p.id === id);
    const html = `<div class="person" style="cursor:default"><img src="${a.def.portrait}" style="width:64px;height:64px"><div><div style="font:700 18px var(--px)">${a.name} <button class="btn sm" data-rename="1" title="Rename" style="padding:0 6px;min-height:0">✏️</button></div><div class="mut">${a.role}</div><div><span class="dot" style="background:${MOOD_COL[v.mood]}"></span>${v.mood} · output ×${moraleF(a).toFixed(1)}</div></div><div style="flex:1"></div><button class="btn sm" data-close="1">✕</button></div>
      <div class="row" style="margin:8px 0"><button class="btn sm ${SIM.followId === id ? 'on' : ''}" data-follow="1">🎯 Follow</button><button class="btn sm ${pinned ? 'on' : ''}" data-pip="1">📺 Pin view</button><button class="btn sm" data-gt="1">✨ Give task</button></div>
      <div class="card"><div style="font-size:14px"><b>${esc((v.label || 'thinking').replace('{left}', t && t.end ? Math.max(0, Math.round(t.end - SIM.min)) : '…'))}</b></div><div class="mut sm" style="margin-top:3px">Why: ${esc(t ? t.why || '—' : '—')}</div></div>
      <div class="sm mut">${esc(a.def.bio)}</div><div style="margin-top:6px">${inv}</div>${god}
      <h3>Performance · rank #${a.rank || '–'} of ${SIM.agents.length}</h3><div class="card"><div class="kbar"><span>🏆 Score</span><div class="bar"><i style="left:0;width:${perfOf(a).score}%;background:${a.def.color}"></i></div><span>${perfOf(a).score.toFixed(0)}</span></div>
        <div class="sm mut">${a.stats.projects} projects delivered · ${a.stats.directives} directives · ${a.stats.wins} wins · ${a.stats.banter} banter exchanges · 🏅 ${Math.round(a.pts)} pts · rival: ${RIVALS[a.id] && SIM.byId[RIVALS[a.id]] ? SIM.byId[RIVALS[a.id]].name + " (" + SIM.byId[RIVALS[a.id]].role + ")" : "none"}</div></div>
      ${(() => { const P = curProject(a); return `<h3>Current project</h3><div class="card"><b>${esc(P.name)}</b><div class="sm mut">${esc(a.role)} · lifts ${KPI_DEF[P.kpi].label} by ~${P.gain}</div>${P.steps.map((s, i) => `<div class="sm" style="${i < a.proj.step ? 'color:var(--ac2)' : i === a.proj.step ? 'color:var(--ac)' : 'opacity:.55'}">${i < a.proj.step ? '☑' : i === a.proj.step ? '▶' : '☐'} ${esc(s[0])}${s[2] ? ' 🤝' : ''}</div>`).join('')}${a.projLog.length ? `<div class="sm mut" style="margin-top:4px">Delivered: ${a.projLog.slice(0, 3).map(p => esc(p.name) + (p.shoddy ? ' (rushed)' : '')).join(' · ')}</div>` : ''}</div>`; })()}
      <h3>Behaviour · you decide who they are</h3><div class="card">
        <div class="kbar"><span>😇 Integrity <small class="mut">${a.beh.ethic < .35 ? 'bad' : a.beh.ethic > .7 ? 'good' : 'mixed'}</small></span><input type="range" min="0" max="100" value="${Math.round(a.beh.ethic * 100)}" data-beh="ethic" style="flex:1;accent-color:var(--ac)"><span>${Math.round(a.beh.ethic * 100)}</span></div>
        <div class="kbar"><span>💗 Kindness <small class="mut">${a.beh.kind < .35 ? 'mean' : a.beh.kind > .7 ? 'kind' : 'mixed'}</small></span><input type="range" min="0" max="100" value="${Math.round(a.beh.kind * 100)}" data-beh="kind" style="flex:1;accent-color:var(--ac)"><span>${Math.round(a.beh.kind * 100)}</span></div>
        <div class="kbar"><span>⚔️ Competitive</span><input type="range" min="0" max="100" value="${Math.round(a.beh.comp * 100)}" data-beh="comp" style="flex:1;accent-color:var(--ac)"><span>${Math.round(a.beh.comp * 100)}</span></div>
        <div class="sm mut">Conduct record: ${a.flags.incidents || 0} case(s)${a.drunk > SIM.min ? ' · 🍺 impaired right now' : ''}</div>
        <div class="row" style="flex-wrap:wrap;margin-top:4px">${Object.keys(BEH_PRESETS).map(p => `<button class="btn sm" data-preset="${p}">${p}</button>`).join('')}</div>
        <div class="sm mut" style="margin-top:4px">Low integrity: inflates reported numbers, takes credit, fakes commitment to your directives — until the CFO audits it. Low kindness: snipes colleagues, spreads malicious rumours, won’t offer support.${a.inflate > 3 ? ` <b style="color:#ff9a6a">Currently overstating by ~${a.inflate.toFixed(0)} pts.</b>` : ''}</div></div>
      <h3>Today’s plan</h3><ul class="plan">${plan}</ul>
      <h3>Life timeline</h3><div class="tl" id="tlbar">${tl}</div><div class="sm mut" style="display:flex;flex-wrap:wrap;gap:6px">${legend}</div>${bd}
      <h3>Relationships</h3>${rels}<h3>Memories</h3>${mems}${refl ? '<h3>Reflections</h3>' + refl : ''}`;
    const sig = html;
    if (!force && this._rh === sig) return; const st = el.scrollTop; el.innerHTML = html; el.scrollTop = st; this._rh = sig;
  },
  rightClick(e) {
    const id = SIM.selected; const t = e.target.closest('[data-close],[data-follow],[data-pip],[data-bk],[data-gt],[data-preset]'); if (!t) return;
    if (t.dataset.preset) { const a = SIM.byId[id], p = BEH_PRESETS[t.dataset.preset] || loadBeh({ id: 'x', beh: a.def.beh }); a.beh.ethic = p.ethic; a.beh.kind = p.kind; saveBeh(); this.behLock = 0; this.renderRight(true); return; }
    if (t.dataset.close) this.select(null); else if (t.dataset.follow) { SIM.followId = SIM.followId === id ? null : id; if (SIM.followId) this.sc.focus(id, true); this.renderRight(true); }
    else if (t.dataset.pip) { this.sc.togglePip(id); this.renderRight(true); } else if (t.dataset.bk) { this.blockSel = +t.dataset.bk; this.renderRight(true); }
    else if (t.dataset.gt) { this.godForm.agent = id; $('#tabs [data-t=god]').click(); }
  },

  // ----- minimap & graph -----
  buildMinimapBase() {
    const c = document.createElement('canvas'); c.width = 304; c.height = 182; const g = c.getContext('2d'); const k = 304 / WW;
    g.fillStyle = '#5f9a48'; g.fillRect(0, 0, 304, 182); const gr = this.sc.grid, tk = TILE * k;
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { const t = gr[y][x]; if (t === 'g') continue; g.fillStyle = t === 'r' ? '#4c5262' : t === 'k' ? '#7b8088' : '#d7c9ac'; g.fillRect(x * tk, y * tk, Math.ceil(tk), Math.ceil(tk)); }
    BLIST.forEach(b => { g.fillStyle = b.pal.roof; g.fillRect(b.x * TILE * k, b.y * TILE * k, b.w * TILE * k, b.h * TILE * k); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect((b.x + b.door) * TILE * k, (b.facing === 's' ? b.y + b.h - 1 : b.y) * TILE * k, TILE * k, TILE * k); });
    g.fillStyle = '#3a7a3a'; TREES.forEach(([x, y]) => { g.beginPath(); g.arc((x + .5) * TILE * k, (y + .5) * TILE * k, 3, 0, 7); g.fill(); });
    return c;
  },
  drawMinimap() {
    const c = $('#mmc'), g = c.getContext('2d'), k = 304 / WW; g.drawImage(this.mmBase, 0, 0);
    this.markers = this.markers.filter(m => SIM.min - m.min < 40);
    this.markers.forEach(m => { const x = m.x * k, y = m.y * k; const p = 1 + Math.sin(performance.now() / 150) * .25; g.fillStyle = m.type === 'theft' || m.type === 'conflict' ? '#ff4a4a' : '#ffd24a'; g.beginPath(); g.arc(x, y - 6, 6 * p, 0, 7); g.fill(); g.fillStyle = '#1a1424'; g.font = 'bold 9px sans-serif'; g.textAlign = 'center'; g.fillText('!', x, y - 3); });
    SIM.agents.forEach(a => { const v = this.sc.vs(a); if (v.off) return; g.fillStyle = '#1a1424'; g.beginPath(); g.arc(v.x * k, (v.y - 10) * k, 4.4, 0, 7); g.fill(); g.fillStyle = a.def.color; g.beginPath(); g.arc(v.x * k, (v.y - 10) * k, 3.4, 0, 7); g.fill(); if (SIM.selected === a.id) { g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.beginPath(); g.arc(v.x * k, (v.y - 10) * k, 6, 0, 7); g.stroke(); } });
    const cam = this.sc.cameras.main, vw = cam.width / cam.zoom, vh = cam.height / cam.zoom; g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 1.5; g.strokeRect(cam.midPoint.x * k - vw * k / 2, cam.midPoint.y * k - vh * k / 2, vw * k, vh * k);
  },
  drawGraph() {
    const c = $('#gcv'); if (!c) return; const g = c.getContext('2d'), W = 296, cx = W / 2, cy = W / 2, R = 108; g.clearRect(0, 0, W, W);
    const pos = {}; SIM.agents.forEach((a, i) => { const ang = i / SIM.agents.length * Math.PI * 2 - Math.PI / 2; pos[a.id] = [cx + Math.cos(ang) * R, cy + Math.sin(ang) * R]; });
    SIM.agents.forEach(a => SIM.agents.forEach(b => { if (a.id >= b.id) return; const v = (rel(a, b).aff + rel(b, a).aff) / 2; if (Math.abs(v) < 8) return; g.strokeStyle = v > 0 ? `rgba(123,224,122,${Math.min(.9, .2 + v / 100)})` : `rgba(255,106,106,${Math.min(.9, .3 - v / 100)})`; g.lineWidth = 1 + Math.abs(v) / 25; g.beginPath(); g.moveTo(...pos[a.id]); g.lineTo(...pos[b.id]); g.stroke(); }));
    const r = SIM.rumors.find(x => x.id === this.gossipSel);
    if (r) { g.strokeStyle = '#ffd24a'; g.lineWidth = 3; g.setLineDash([6, 4]); g.lineDashOffset = -performance.now() / 40; for (let i = 0; i < r.chain.length - 1; i++) { const A = pos[r.chain[i]], B = pos[r.chain[i + 1]]; g.beginPath(); g.moveTo(...A); g.lineTo(...B); g.stroke(); const mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2, ang = Math.atan2(B[1] - A[1], B[0] - A[0]); g.save(); g.setLineDash([]); g.translate(mx, my); g.rotate(ang); g.fillStyle = '#ffd24a'; g.beginPath(); g.moveTo(6, 0); g.lineTo(-4, -5); g.lineTo(-4, 5); g.fill(); g.restore(); } g.setLineDash([]); }
    SIM.agents.forEach(a => { const [x, y] = pos[a.id]; g.fillStyle = a.def.color; g.beginPath(); g.arc(x, y, 17, 0, 7); g.fill(); g.strokeStyle = '#1a1424'; g.lineWidth = 2; g.stroke(); if (r && r.known.has(a.id)) { g.strokeStyle = '#ffd24a'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 21, 0, 7); g.stroke(); } g.fillStyle = '#1a1424'; g.font = 'bold 11px Segoe UI'; g.textAlign = 'center'; g.fillText(a.name, x, y - 1); g.font = '9px Segoe UI'; g.fillText(SHORT[a.id], x, y + 10); });
  },

  // ----- replay -----
  startReplay(ev) {
    if (SIM.snaps.length < 4) return; this.wasPaused = SIM.paused; SIM.paused = true;
    let pos = 0; if (ev) { let best = 0, bd = 1e9; SIM.snaps.forEach((s, i) => { const d = Math.abs(s.min - (ev.min - 3)); if (d < bd) { bd = d; best = i; } }); pos = best; }
    SIM.replay = { pos, play: true, speed: 8 }; this.setReplayFrame(); this.replayUI(true); this.sc.dir.until = 0;
  },
  setReplayFrame() { const r = SIM.replay, n = SIM.snaps.length; r.pos = clamp(r.pos, 0, n - 1); const i = Math.floor(r.pos); r.snapA = SIM.snaps[i]; r.snapB = SIM.snaps[Math.min(n - 1, i + 1)]; r.k = r.pos - i; },
  replayTick(dt) {
    const r = SIM.replay; if (r.play) { r.pos += dt * r.speed; if (r.pos >= SIM.snaps.length - 1) { return this.stopReplay(); } this.setReplayFrame(); }
    $('#repS').value = (r.pos / (SIM.snaps.length - 1)) * 100; const m = this.sc.viewMin(); $('#repT').textContent = `${fmtT(m)} · ${Math.round(SIM.min - m)} min ago`;
  },
  stopReplay() { SIM.replay = null; SIM.paused = this.wasPaused; this.replayUI(false); },
  replayUI(on) { $('#repS').disabled = !on; $('#bRepP').disabled = !on; $('#bLive').disabled = !on; $('#bRep').disabled = on; if (!on) { $('#repS').value = 100; $('#repT').textContent = 'live'; } }
};
window.UI = UI;
