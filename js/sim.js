// ---------- Simulation: the POStown leadership team ----------
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[(Math.random() * a.length) | 0];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fmtT = m => { m = Math.floor(m) % 1440; const h = Math.floor(m / 60), mm = m % 60; return String(h).padStart(2, '0') + ':' + String(mm).padStart(2, '0'); };

const SIM = {
  min: HM(7, 30), speed: 1, paused: false, agents: [], byId: {}, events: [], rumors: [], diaries: [], board: [], lamps: [], nextId: 1,
  kpi: {}, share: SH0, rival: 24.0, shareLog: [], weather: { rain: false, until: 0, wind: 0.5 }, fx: [], links: [], snaps: [], godTasks: [], flags: {}, rels: {}, cat: null,
  comps: [], sprint: null, lastLeague: 0, settings: { omniscient: false, thoughts: true, apiKey: '' }, selected: null, followId: null, meeting: null, cars: [], stock: { bread: 0 }, oven: false, skipping: false
};
SIM.day = () => Math.floor(SIM.min / 1440) + 1;
SIM.tod = () => SIM.min % 1440;

// ---------- Navigation ----------
const NAV = { blocked: [], cost: [], grid: null };
function initNav(grid) {
  NAV.grid = grid;
  for (let y = 0; y < MH; y++) { NAV.blocked.push(new Array(MW).fill(false)); NAV.cost.push(grid[y].map(t => t === 'r' ? 2.6 : t === 'g' ? 1.3 : t === 'k' ? 1.1 : 1)); }
  const blk = (x, y) => { if (x >= 0 && y >= 0 && x < MW && y < MH) NAV.blocked[y][x] = true; };
  BLIST.forEach(b => {
    const dt = doorTile(b);
    for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++) blk(x, y);
    for (let y = b.y + 1; y < b.y + b.h - 1; y++) for (let x = b.x + 1; x < b.x + b.w - 1; x++) NAV.blocked[y][x] = false;
    NAV.blocked[dt.ty][dt.tx] = false;
    b.obst.forEach(([lx, ly]) => blk(b.x + lx, b.y + ly));
  });
  TREES.forEach(([x, y]) => blk(x, y)); LAMPS.forEach(l => blk(l.tx, l.ty)); BENCHES.forEach(b => blk(b.tx, b.ty)); blk(BOARD.tx, BOARD.ty);
}
function findPath(sx, sy, gx, gy) {
  if (sx === gx && sy === gy) return [];
  const key = (x, y) => y * MW + x, open = [{ x: sx, y: sy, g: 0, f: 0 }], came = new Map(), gs = new Map([[key(sx, sy), 0]]), closed = new Set();
  while (open.length) {
    let bi = 0; for (let i = 1; i < open.length; i++) if (open[i].f < open[bi].f) bi = i;
    const cur = open.splice(bi, 1)[0], ck = key(cur.x, cur.y);
    if (closed.has(ck)) continue; closed.add(ck);
    if (cur.x === gx && cur.y === gy) { const path = []; let k = ck; while (k !== key(sx, sy)) { path.push({ tx: k % MW, ty: (k / MW) | 0 }); k = came.get(k); } return path.reverse(); }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx, ny = cur.y + dy; if (nx < 0 || ny < 0 || nx >= MW || ny >= MH) continue;
      if (NAV.blocked[ny][nx] && !(nx === gx && ny === gy)) continue;
      const ng = cur.g + NAV.cost[ny][nx], nk = key(nx, ny);
      if (gs.has(nk) && gs.get(nk) <= ng) continue; gs.set(nk, ng); came.set(nk, ck);
      open.push({ x: nx, y: ny, g: ng, f: ng + (Math.abs(nx - gx) + Math.abs(ny - gy)) * 1.05 });
    }
  }
  return null;
}
function buildingAtTile(tx, ty) { return BLIST.find(b => tx >= b.x && tx < b.x + b.w && ty >= b.y && ty < b.y + b.h) || null; }
const dist = (a, b) => Math.hypot(a.pos.x - b.pos.x, a.pos.y - b.pos.y);

function spotOf(a, b, name) {
  if (Array.isArray(name)) return { tx: name[0], ty: name[1], dir: name[2] || 'd' };
  if (b === 'car') return { tx: a.carSide.tx, ty: a.carSide.ty, dir: 'd' };
  if (b === 'desk') { b = a.def.desk[0]; name = a.def.desk[1]; }
  const B = BUILDINGS[b]; const s = B && B.spots[name]; if (!s) throw new Error('bad spot ' + b + '.' + name);
  return { tx: B.x + s[0], ty: B.y + s[1], dir: s[2] };
}
const deskSpot = a => spotOf(a, 'desk');

// ---------- Agents ----------
// Behaviour dials (0..1), editable in the inspector by the CEO (you): ethic = integrity (bad ↔ good), kind = kindness (mean ↔ kind).
function loadBeh(def) {
  let saved = {}; try { saved = JSON.parse(localStorage.getItem('pt_beh') || '{}'); } catch (e) { }
  return Object.assign({ ethic: .8, kind: .7, comp: (def.traits && def.traits.drive) || .7 }, def.beh || {}, saved[def.id] || {});
}
function saveBeh() { const o = {}; SIM.agents.forEach(a => o[a.id] = { ethic: a.beh.ethic, kind: a.beh.kind, comp: a.beh.comp }); try { localStorage.setItem('pt_beh', JSON.stringify(o)); } catch (e) { } }
const BEH_PRESETS = { 'Saint': { ethic: .98, kind: .98 }, 'Straight but blunt': { ethic: .95, kind: .2 }, 'Charming snake': { ethic: .1, kind: .85 }, 'Villain': { ethic: .05, kind: .05 }, 'Default': null };
const repKpi = a => clamp((SIM.kpi[a.kpiKey] ?? 60) + (a.inflate || 0), 0, 100);
function mkAgent(def) {
  return { beh: loadBeh(def), inflate: 0, strat: null, pts: 0, proj: { i: 0, step: 0 }, projLog: [], fire: 0, rankPrev: 0,
    id: def.id, name: def.name, def, role: def.role, traits: def.traits, kpiKey: def.kpi, pos: { x: 0, y: 0 }, dir: 'd', path: [], v: 0, task: null, queue: [], plan: [], planDay: 0, done: {},
    mood: { stress: 15, anger: 0, sad: 0 }, engage: 62 + Math.random() * 20, money: 0, holding: null, holdUntil: 0, memories: [], reflections: [], blocks: [], stats: { collabs: 0, focus: 0, chats: 0, projects: 0, directives: 0, banter: 0, wins: 0 },
    bubble: null, thought: null, chatCool: 0, thoughtAt: SIM.min + rnd(20, 90), flags: {}, locB: null, knows: new Set(), god: null, anim: 'stand', lastDustAt: 0, sleeping: false, interest: 0, offsite: true, offUntil: 0, hidden: false, engLog: []
  };
}
const REL_SEED = { 'ava-raj': 60, 'ava-mia': 60, 'ava-dan': 55, 'ava-zoe': 55, 'ava-omar': 55, 'ava-helen': 65, 'ava-jack': 55, 'raj-mia': 55, 'raj-dan': 30, 'raj-omar': 45, 'raj-zoe': 20, 'raj-helen': 40, 'raj-jack': 15,
  'mia-dan': 25, 'mia-zoe': 50, 'mia-omar': 55, 'mia-helen': 45, 'mia-jack': 25, 'dan-zoe': 5, 'dan-omar': 35, 'dan-helen': 40, 'dan-jack': 15, 'zoe-omar': 40, 'zoe-helen': 50, 'zoe-jack': 60, 'omar-helen': 55, 'omar-jack': 40, 'helen-jack': 45 };
function rel(a, b) { const k = a.id + '>' + b.id; if (!SIM.rels[k]) { const s = REL_SEED[a.id + '-' + b.id] ?? REL_SEED[b.id + '-' + a.id] ?? 30; SIM.rels[k] = { aff: s + (Math.random() * 8 - 4), trust: s + 20, delta: 0, dt: -9999 }; } return SIM.rels[k]; }
function adjust(a, b, d, trust) { const r = rel(a, b); r.aff = clamp(r.aff + d, -100, 100); if (trust) r.trust = clamp(r.trust + trust, -100, 100); r.delta = d; r.dt = SIM.min; }
function eng(a, d) { a.engage = clamp(a.engage + d, 5, 100); }
function kpiAdd(k, d) { SIM.kpi[k] = clamp((SIM.kpi[k] ?? 60) + d, 5, 100); }

function emit(type, icon, text, ids, pos, extra) {
  const ev = Object.assign({ id: SIM.nextId++, min: SIM.min, type, icon, text, ids: ids || [], x: pos ? pos.x : 0, y: pos ? pos.y : 0 }, extra || {});
  SIM.events.unshift(ev); if (SIM.events.length > 400) SIM.events.pop();
  (ids || []).forEach(i => { const a = SIM.byId[i]; if (a) { const bl = a.blocks[a.blocks.length - 1]; if (bl) bl.notes.push(fmtT(SIM.min) + ' ' + text); } });
  SIM.fx.push({ type: 'event', ev }); return ev;
}
function remember(a, text, imp, valence) { a.memories.unshift({ min: SIM.min, day: SIM.day(), text, imp: imp || 1, val: valence || 0 }); if (a.memories.length > 60) a.memories.pop(); }
function say(a, text, dur, opts) { opts = opts || {}; a.bubble = { id: SIM.nextId++, text, t0: SIM.min, until: SIM.min + (dur || (5 + text.length * 0.22)), kind: opts.kind || 'speech', priv: !!opts.priv, with: opts.with || null }; }
function think(a, text) { a.thought = { id: SIM.nextId++, text, t0: SIM.min, until: SIM.min + 10 + text.length * 0.2 }; }
function emote(a, kind) { SIM.fx.push({ type: 'emote', id: a.id, kind }); }
function mood(a, k, d) { a.mood[k] = clamp((a.mood[k] || 0) + d, 0, 100); }
function moodName(a) { const m = a.mood; if (m.anger > 35) return 'frustrated'; if (m.stress > 45) return 'stressed'; if (m.sad > 30) return 'low'; if (a.engage >= 78) return 'energised'; if (a.engage < 45) return 'drifting'; return 'focused'; }
const MOOD_COL = { frustrated: '#ff4a4a', stressed: '#ffa23a', low: '#5a7aff', energised: '#7be07a', focused: '#9ad8ff', drifting: '#a09cb8' };

function newRumor(text, subject, source, kind, neg) {
  const r = { id: SIM.nextId++, text, subject, kind, neg: !!neg, chain: [source], min: SIM.min, known: new Set([source]) };
  return r; // gossip removed: rumours are no longer stored or spread
}
function tellRumor(r, from, to) {
  if (r.known.has(to.id)) return false; r.known.add(to.id); to.knows.add(r.id); r.chain.push(to.id);
  const subj = SIM.byId[r.subject];
  if (subj && r.neg && subj !== to) { adjust(to, subj, -6, -8); remember(to, `${from.name} said: ${r.text}. I’m reserving judgement about ${subj.name}.`, 3, -1); }
  else { remember(to, `${from.name} mentioned that ${r.text}.`, 2, 0); if (!r.neg) mood(to, 'stress', 3); }
  emit('gossip', '🗣️', `${from.name} told ${to.name}: “${r.text}”`, [from.id, to.id], from.pos, { rumor: r.id });
  return true;
}

// ---------- Role knowledge ----------
const FOCUS_LINES = {
  ava: ['The CEO’s priorities only count once they’re delivered. What’s blocking us?', 'Execution beats ideas — who owns the next action?', 'I want every number on the forecast owned by a name.'],
  raj: ['Payments latency is down — we can handle ten times the merchants.', 'I need more platform engineers or the roadmap slips.', 'Reliability is a feature merchants never forget.'],
  mia: ['Merchants want faster onboarding. That’s our next big bet.', 'I’m cutting the roadmap to the three things that win share.', 'Every feature has to beat what Titan POS ships.'],
  dan: ['Revenue is behind forecast on hardware and recurring. I need the bridge.', 'Every line on the forecast gets a variance and an owner.', 'Performance first: margin and cash conversion, then growth.'],
  zoe: ['Cost per qualified lead is down — the funnel is filling.', 'Demo requests are up week on week. Sales, are you ready for them?', 'More leads at the same spend: that’s the whole game.'],
  omar: ['Churn is concentrated in the first 90 days. That’s fixable.', 'Recurring revenue dropped month on month — I’m calling the at-risk merchants.', 'Every merchant we keep is worth more than a new one.'],
  helen: ['The survey says people want clearer goals. I’ll run a roadshow.', 'Five open roles would change our delivery speed.', 'Engaged teams ship faster. It’s that simple.'],
  jack: ['Hardware sales are well short of forecast. I’m going after the big chains.', 'Gross sales this month: I need every lead Marketing can give me.', 'Give me a better demo and I’ll close the month early.']
};
const WORK_LABELS = {
  ava: ['chasing actions across the leadership team', 'reviewing the operating plan', 'unblocking delivery', 'preparing the CEO’s briefing'],
  raj: ['reviewing platform architecture', 'tuning payments infrastructure', 'planning capacity for 10× growth', 'reading the incident dashboards'],
  mia: ['prioritising the roadmap', 'synthesising merchant research', 'writing a product spec', 'reviewing designs'],
  dan: ['reconciling revenue actuals vs forecast', 'analysing the variance by line', 'modelling margin and cash', 'building the quarterly forecast'],
  zoe: ['building the lead-gen plan', 'optimising cost per lead', 'reviewing campaign conversion', 'approving campaign creative'],
  omar: ['analysing churn cohorts', 'calling at-risk merchants', 'redesigning onboarding to cut churn', 'reviewing retention playbooks'],
  helen: ['reviewing the engagement survey', 'interviewing candidates', 'planning hiring for growth', 'coaching a manager'],
  jack: ['working the monthly sales number', 'preparing a chain-wide proposal', 'calling hot leads', 'forecasting this month’s deals']
};
const WORK_W = { ava: { raj: 1.2, mia: 1.2, dan: 1.5, zoe: 1.2, omar: 1.2, helen: 1.5, jack: 1.3 }, raj: { mia: 3, ava: 1.5, omar: 1.8, dan: 1.2, jack: .6 }, mia: { raj: 3, omar: 2, zoe: 2, jack: 2, dan: 1, ava: 1.2 },
  dan: { ava: 2, zoe: 2, jack: 1.6, helen: 1.6, raj: 1, mia: 1 }, zoe: { jack: 3, mia: 2, omar: 1.5, dan: 1.6, ava: 1.3 }, omar: { mia: 2.5, raj: 2, jack: 2, zoe: 1.5, helen: 1.2 },
  helen: { ava: 2, dan: 1.5, raj: 1.3, mia: 1.3, zoe: 1.3, omar: 1.3, jack: 1.3 }, jack: { zoe: 3, omar: 2, mia: 2, dan: 1.4, ava: 1.5 } };
const TENSION = { 'dan-zoe': 'Marketing spend vs. efficiency', 'raj-jack': 'Custom deals vs. a stable platform', 'mia-jack': 'Roadmap vs. what the next big prospect wants', 'raj-mia': 'Scope vs. delivery date', 'dan-raj': 'Engineering headcount vs. margin', 'dan-jack': 'Discounting vs. margin' };
function tensionOf(a, b) { return TENSION[a.id + '-' + b.id] || TENSION[b.id + '-' + a.id]; }

// ---------- Chat generation ----------
function makeChat(a, b, topic, ctx) {
  ctx = ctx || {}; const lines = []; let priv = false, effect = () => { };
  const L = (w, t, em) => lines.push({ w, t, em });
  const kl = k => KPI_DEF[k].label.toLowerCase();
  if (topic === 'gossip') {
    const r = ctx.rumor; priv = true;
    L(0, `Quietly, ${b.name} — have you heard?`, 'excl'); L(0, `${r.text}.`); L(1, pick(['Really? Where did that come from?', 'That would change a lot.', 'Hmm. I hadn’t heard that.']), 'quest'); L(0, 'Let’s keep it between us for now.');
    effect = () => { tellRumor(r, a, b); adjust(a, b, 2); adjust(b, a, 2); };
  } else if (topic === 'praise') {
    L(0, pick([`Great work on ${kl(b.kpiKey)}, ${b.name}. It’s noticed.`, `${b.name}, that ${kl(b.kpiKey)} result is exactly what gets us to #1.`, `I want to say thanks — the team is faster because of you, ${b.name}.`]), 'heart'); L(1, pick(['That means a lot — thank you.', 'Thanks! It was a team effort.', 'Appreciate you saying so.']), 'heart'); L(0, 'Keep going. We’re closing the gap on Titan POS.');
    effect = () => { adjust(b, a, 6); adjust(a, b, 3); eng(b, 9); eng(a, 3); kpiAdd('culture', .8); remember(b, `${a.name} recognised my work on ${kl(b.kpiKey)}.`, 3, 1); emit('kind', '👏', `${a.name} recognised ${b.name}’s work`, [a.id, b.id], a.pos); };
  } else if (topic === 'debate') {
    const t = ctx.topic || tensionOf(a, b) || `priorities for ${kl(a.kpiKey)}`;
    L(0, `${b.name}, I’m worried about this: ${t.toLowerCase()}.`, 'quest'); L(1, `I see it differently — ${pick(FOCUS_LINES[b.id]).replace(/\.$/, '').toLowerCase()}.`); L(0, `Fair. But ${pick(FOCUS_LINES[a.id]).replace(/\.$/, '').toLowerCase()}.`, 'excl');
    const win = Math.random() < .62; L(1, win ? 'Okay — a compromise that serves both. Let’s do it.' : 'We’re not aligned. Let’s take it to Ava.', win ? 'spark' : 'anger');
    effect = () => { if (win) { adjust(a, b, 4, 4); adjust(b, a, 4, 4); eng(a, 3); eng(b, 3); kpiAdd(a.kpiKey, 1.2); kpiAdd(b.kpiKey, 1.2); emit('conv', '🤝', `${a.name} and ${b.name} found a compromise: ${t}`, [a.id, b.id], a.pos); }
      else { adjust(a, b, -7, -6); adjust(b, a, -6, -5); mood(a, 'stress', 10); mood(b, 'stress', 10); mood(a, 'anger', 12); eng(a, -4); eng(b, -4); remember(a, `${b.name} and I disagreed about ${t.toLowerCase()}.`, 4, -1); remember(b, `${a.name} pushed back on me: ${t.toLowerCase()}.`, 4, -1); emit('conflict', '⚡', `${a.name} and ${b.name} clashed over: ${t}`, [a.id, b.id], a.pos); } };
  } else if (topic === 'celebrate') {
    L(0, ctx.line || 'We just closed a major chain — they’re moving everything onto POStown!', 'spark'); L(1, 'Brilliant! That’s a real step towards number one.', 'heart'); L(0, 'And Titan POS was in the running.', 'spark');
    effect = () => { adjust(a, b, 5); adjust(b, a, 5); eng(a, 8); eng(b, 6); remember(b, `${a.name} told me about a big win. Felt like momentum.`, 4, 1); };
  } else if (topic === 'escalate') {
    L(0, ctx.line || `Merchants are flagging a problem — ${kl(b.kpiKey)} is what they mention most.`, 'excl'); L(1, 'Understood. I’ll prioritise it this week.', 'sweat'); L(0, 'Thanks. They’re counting on us.');
    effect = () => { adjust(a, b, 3); adjust(b, a, 2); kpiAdd(a.kpiKey, 1.5); kpiAdd(b.kpiKey, 1.5); eng(a, 2); mood(b, 'stress', 5); };
  } else if (topic === 'support') {
    L(0, `You look stretched, ${b.name}. How are you doing?`, 'sweat'); L(1, 'A lot on. Thanks for asking.'); L(0, 'What can I take off your plate?', 'heart');
    effect = () => { adjust(b, a, 6, 5); adjust(a, b, 3); mood(b, 'stress', -14); eng(b, 7); eng(a, 2); remember(b, `${a.name} checked in on me when I was stretched.`, 3, 1); };
  } else if (topic === 'rumorhurt') {
    L(0, `${b.name}, is it true? ${ctx.text}`, 'quest'); L(1, 'That’s not what I said! Where did you hear it?', 'anger'); L(0, 'Sorry, I just wanted to hear it from you.');
    effect = () => { mood(b, 'stress', 10); adjust(b, a, -3); adjust(a, b, 2); };
  } else if (topic === 'banter') { // peer rivalry: friendly → sharp → crude depending on who they are
    const sa = perfOf(a).score, sb = perfOf(b).score, lead = sa >= sb, K = k => KPI_DEF[k].label.toLowerCase();
    const ts = (1 - a.beh.kind) * .5 + SIM.risk * .3 + (1 - a.beh.ethic) * .2 + (lead ? 0 : .1) + Math.random() * .2 - .1;
    const tier = ts > .62 ? 'crude' : ts > .4 ? 'sharp' : 'friendly';
    if (tier === 'friendly') {
      L(0, lead ? pick([`Check the leaderboard, ${b.name} — ${K(a.kpiKey)} is flying.`, `${b.name}, I’ll buy the coffees when you catch up.`, `Is that a gap I see between us, ${b.name}?`]) : pick([`Enjoy the lead while it lasts, ${b.name}.`, `I’m one good week from passing you, ${b.name}.`, `I’m only letting you win for morale, ${b.name}.`]), 'spark');
      L(1, pick(['Bring it on.', 'Coffee’s on you then.', 'Ha! You wish.', 'Noted. Game on.']), 'spark'); L(0, pick(['Race you to the next win.', 'Loser buys lunch.']), 'spark');
    } else if (tier === 'sharp') {
      L(0, pick([`${b.name}, ${K(b.kpiKey)} is the weakest line on the board, and you own it.`, `Less talking, more delivering, ${b.name}.`, `${b.name}, your numbers look like a rounding error.`]), 'anger');
      L(1, pick(['At least mine reconcile.', 'Says the person who needed help last week.', 'Funny — the CEO didn’t say that to me.']), 'anger'); L(0, pick(['Check the leaderboard.', 'We’ll see on Friday.']), 'excl');
    } else {
      L(0, pick([`${b.name}, your ${K(b.kpiKey)} plan is absolute @#%&.`, `Honestly ${b.name}, you’re bloody useless at this. Everyone knows it.`, `Don’t give me that rubbish, ${b.name} — you couldn’t sell water in a desert.`]), 'anger');
      L(1, pick(['Say that again in front of HR.', 'You can’t talk to me like that.', 'Wow. Unbelievable.']), 'anger'); L(0, pick(['Then report me. See if I care.', 'Try keeping up.']), 'anger');
    }
    effect = () => { a.stats.banter++; b.stats.banter++; const ic = { friendly: '🤼', sharp: '😏', crude: '🤬' }[tier];
      if (tier === 'friendly') { adjust(a, b, 2); adjust(b, a, 2); eng(a, 3); eng(b, 3); a.fire = b.fire = SIM.min + 90; emit('conv', ic, `${a.name} (${a.role}) and ${b.name} (${b.role}) traded friendly jibes over the leaderboard`, [a.id, b.id], a.pos); }
      else if (tier === 'sharp') { adjust(a, b, -3); adjust(b, a, -4); mood(b, 'stress', 5); eng(a, 2); b.fire = SIM.min + 120; emit('conv', ic, `${a.name} (${a.role}) needled ${b.name} (${b.role}) about their numbers`, [a.id, b.id], a.pos); }
      else { adjust(b, a, -8, -6); adjust(a, b, -2); mood(b, 'stress', 10); mood(b, 'anger', 6); eng(b, -6); misconduct(a, 'crude', b); } };
  } else if (topic === 'warning') {
    const inc = ctx.inc; const df = inc.defiant = Math.random() > .35 + b.beh.ethic * .6;
    L(0, `${b.name}, I need to talk to you about ${inc.label}.`, 'quest'); L(1, df ? pick(['That’s blown out of proportion.', 'Everyone does it. Why am I being singled out?']) : pick(['You’re right. I apologise.', 'I know. It won’t happen again.']), df ? 'anger' : 'sweat'); L(0, df ? 'This is going to the CEO.' : 'Thank you. This will be noted formally.', df ? 'excl' : 'note');
    effect = () => { if (df) { inc.status = 'escalated'; adjust(b, a, -8, -8); mood(b, 'anger', 12); emit('conflict', '⚖️', `${b.name} (${b.role}) refused to accept HR’s warning — escalated to the CEO`, [a.id, b.id], a.pos, { big: true }); } else applyWarn(inc, false); };
  } else if (topic === 'snipe') { // mean: tears a colleague down
    L(0, pick([`${b.name}, your ${kl(b.kpiKey)} numbers are an embarrassment.`, `Honestly ${b.name}, I don’t know what you do all day.`, `${b.name}, that was sloppy. Again.`]), 'anger'); L(1, pick(['That’s unfair — and you know it.', 'Wow. Okay.', 'I’m doing my best here.']), 'sweat'); L(0, pick(['Then your best isn’t enough.', 'Just fix it.']), 'anger');
    effect = () => { adjust(b, a, -9, -8); adjust(a, b, -2); mood(b, 'stress', 12); mood(b, 'sad', 6); eng(b, -9); eng(a, 1); remember(b, `${a.name} was cruel to me about my work.`, 5, -1); remember(a, `I told ${b.name} what I really think.`, 2, 0); emit('conflict', '💢', `${a.name} snapped at ${b.name} — it stung`, [a.id, b.id], a.pos); };
  } else if (topic === 'credit') { // bad: takes credit
    L(0, `Great news ${b.name} — my ${kl(a.kpiKey)} plan landed.`, 'spark'); L(1, `Your plan? I did most of that work.`, 'quest'); L(0, 'It was a team effort, led by me.', 'spark');
    effect = () => { adjust(b, a, -8, -9); mood(b, 'anger', 12); eng(b, -5); eng(a, 3); a.inflate = Math.min(25, a.inflate + 3); remember(b, `${a.name} took credit for my work.`, 5, -1); emit('conflict', '🎭', `${a.name} took credit for ${b.name}’s work`, [a.id, b.id], a.pos); };
  } else if (topic === 'help') { // good: lends a hand
    L(0, `${b.name}, I can take some of the ${kl(b.kpiKey)} work if it helps.`, 'heart'); L(1, 'That would really help. Thank you.', 'heart'); L(0, 'No problem — we win together.');
    effect = () => { adjust(b, a, 7, 6); adjust(a, b, 3, 2); kpiAdd(b.kpiKey, 2.2); eng(b, 5); eng(a, 3); remember(b, `${a.name} pitched in on ${kl(b.kpiKey)} when I needed it.`, 4, 1); emit('kind', '🤲', `${a.name} helped ${b.name} with ${kl(b.kpiKey)}`, [a.id, b.id], a.pos); };
  } else if (topic === 'strategy') {
    const S = ctx.strat; L(0, `${b.name}, the CEO’s directive: “${S.text}”. What do you need from me?`, 'note'); L(1, `${pick(FOCUS_LINES[b.id])}`); L(0, 'Then let’s make it happen — I’ll back you.', 'spark');
    effect = () => { adjust(a, b, 3, 3); adjust(b, a, 3, 3); kpiAdd(S.kpi, 1.5); eng(a, 2); eng(b, 2); a.stats.collabs++; b.stats.collabs++; };
  } else { // sync
    const topicL = ctx.topic || `${kl(a.kpiKey)}`;
    L(0, `${b.name}, quick sync on ${topicL}. ${pick(FOCUS_LINES[a.id])}`, 'note');
    L(1, `From my side: ${pick(FOCUS_LINES[b.id])}`);
    L(0, pick(['Good — that lines up. Let’s make sure it moves us towards #1.', 'That helps. I’ll adjust my plan.', 'Let’s keep this tight and ship it.']), 'spark');
    effect = () => { adjust(a, b, 3, 2); adjust(b, a, 3, 2); eng(a, 3); eng(b, 3); kpiAdd(a.kpiKey, .7); kpiAdd(b.kpiKey, .7); a.stats.collabs++; b.stats.collabs++; remember(a, `Synced with ${b.name} on ${topicL}. Productive.`, 2, 1); };
  }
  return { lines, priv, effect, topic, rumor: ctx.rumor };
}

// ---------- Tasks ----------
function startTask(a, t) {
  a.task = Object.assign({ phase: 'go', startMin: SIM.min, prio: 1 }, t);
  a.path = []; a.pathFor = null;
  if (t.spot) { const cur = wt(a.pos.x, a.pos.y); if (cur.tx === t.spot.tx && cur.ty === t.spot.ty) { a.task.phase = 'act'; a.task.arrived = true; } }
  else if (!t.follow) a.task.phase = 'act';
  if (a.task.phase === 'act') beginAct(a);
}
function beginAct(a) {
  const t = a.task; t.phase = 'act'; t.actStart = SIM.min;
  if (t.type === 'goto') return arriveGoto(a, t);
  if (t.spot) { if (!t.noSnap) { const p = tw(t.spot.tx, t.spot.ty); a.pos.x = p.x; a.pos.y = p.y; } a.dir = t.spot.dir || a.dir; }
  if (t.onArrive) t.onArrive(a);
}
function arriveGoto(a, t) {
  t.arrived = true; t.phase = 'act';
  if (t.spot && !t.follow) { const p = tw(t.spot.tx, t.spot.ty); if (!t.noSnap) { a.pos.x = p.x; a.pos.y = p.y; } if (t.spot.dir) a.dir = t.spot.dir; }
  if (t.onEnd && !t.ended) { t.ended = true; t.onEnd(a); }
  t.ended = true; if (t.onArrive) t.onArrive(a);
  if (a.task === t) { a.task = null; a.anim = 'stand'; }
}
function endTask(a) { const t = a.task; if (!t) return; if (t.onEnd && !t.ended) { t.ended = true; t.onEnd(a); } if (t.step) a.done[t.step.id] = true; if (a.task === t) { a.task = null; a.anim = 'stand'; } }
function interrupt(a) { if (a.task) { a.task.ended = true; a.task = null; } a.path = []; }
function queueTasks(a, list, front) { if (front) a.queue.unshift(...list); else a.queue.push(...list); if (a.task && (a.task.prio || 0) < (list[0].prio || 2) && a.task.type !== 'chat') { a.task.ended = true; a.task = null; a.path = []; } }

function planFor(a) {
  const day = SIM.day(); const e = a.engage / 100;
  const leaveAt = Math.round(HM(17, 25) + e * 55 + rnd(0, 40) + (a.id === 'ava' || a.id === 'raj' ? 30 : 0));
  a.flags.leaveAt = leaveAt;
  const lunchSeat = meetSeat(a);
  const steps = [
    { s: HM(9, 30), e: HM(9, 58), kind: 'meeting', mt: 'standup', label: 'in the leadership stand-up', why: 'Daily alignment: where are we on becoming the biggest POS platform in the world?', cat: 'social' },
    { s: HM(12, 30), e: HM(13, 25), kind: 'lunch', label: 'lunch in the HQ kitchen', why: 'Lunch with the team — best place for the unscripted ideas.', cat: 'eat', seat: lunchSeat },
    { s: HM(15, 30), e: HM(16, 8), kind: 'meeting', mt: 'review', label: 'in the weekly KPI review', why: 'Performance review: are our numbers moving us towards #1?', cat: 'social' },
    ...(RITUALS[a.id] ? [Object.assign({ kind: 'ritual', cat: 'work' }, RITUALS[a.id])] : []),
    { s: leaveAt, e: leaveAt + 45, kind: 'leave', label: 'heading home', why: 'End of the working day.', cat: 'leisure' }
  ];
  steps.forEach((s, i) => s.id = `${a.id}-${day}-${i}`);
  return steps;
}
function activeStep(a) { const tod = SIM.tod(); let cur = null; (a.plan || []).forEach(s => { if (s.s <= tod && tod < s.e && !a.done[s.id]) cur = s; }); return cur; }
function stepTask(a, s) {
  const base = Math.floor(SIM.min / 1440) * 1440;
  if (s.kind === 'meeting') {
    return { type: 'step', step: s, spot: spotOf(a, 'hq', meetSeat(a)), anim: 'sit', label: s.label, why: s.why, cat: s.cat, end: base + s.e, prio: 1, noChat: true, bid: 'hq', mt: s.mt, caption: s.mt === 'standup' ? '📍 Leadership stand-up at HQ' : '📍 KPI review at HQ' };
  }
  if (s.kind === 'ritual') return { type: 'step', step: s, spot: deskSpot(a), anim: 'work', label: s.label, why: s.why + ` (${a.role} routine)`, cat: 'work', end: base + s.e, prio: 1, bid: a.def.desk[0], flow: true, onTick: dm => workTick(a, dm), onEnd: () => { a.pts += 1; } };
  if (s.kind === 'lunch') return { type: 'step', step: s, spot: spotOf(a, 'hq', s.seat), anim: 'sit', label: s.label, why: s.why, cat: s.cat, end: base + s.e, prio: 1, bid: 'hq', onTick: dm => { if (Math.random() < dm * .01) emote(a, 'note'); }, onEnd: () => { eng(a, 4); a.mood.stress = Math.max(0, a.mood.stress - 8); if (a.beh.ethic < .55 && Math.random() < (1 - a.beh.ethic) * .5 * SIM.risk * 2) { a.drunk = SIM.min + 160; misconduct(a, 'boozy'); } } };
  return { type: 'step', step: s, spot: spotOf(a, 'car', 'side'), anim: 'stand', label: s.label, why: s.why, cat: 'leisure', end: base + s.e + 60, prio: 1, noChat: true, onArrive: () => departFor(a) };
}
function departFor(a) {
  writeDiary(a);
  a.offsite = true; const nextDay = Math.floor(SIM.min / 1440) + 1; a.offUntil = nextDay * 1440 + Math.round(HM(7, 35) + (1 - a.engage / 100) * 45 + rnd(0, 25));
  a.task = null; a.queue.length = 0; a.path = []; a.chat = null;
  SIM.fx.push({ type: 'drive', id: a.id, out: true }); a.flags.arrived = false;
  emit('life', '🚗', `${a.name} drove home`, [a.id], a.pos);
}
function arrive(a) {
  a.offsite = false; a.hidden = true; a.holdUntilMin = SIM.min + 5; const p = tw(a.carSide.tx, a.carSide.ty); a.pos.x = p.x; a.pos.y = p.y; a.dir = 'd';
  a.plan = planFor(a); a.planDay = SIM.day(); a.flags.arrived = true; a.flags.firstCoffee = false;
  a.mood.stress = Math.max(0, a.mood.stress - 15); a.mood.anger = 0;
  SIM.fx.push({ type: 'drive', id: a.id, out: false }); emit('life', '🚗', `${a.name} arrived at work`, [a.id], a.pos);
  if (a.pendingStrat && a.pendingStrat.status === 'active') { const st = a.pendingStrat; a.pendingStrat = null; setTimeout(() => applyStrategy(a, st), 7000); }
}

// Flexible work: this is where engagement decides what people do and where they go.
function flexTask(a) {
  const e = a.engage / 100, id = a.id;
  if (!a.flags.firstCoffee) { a.flags.firstCoffee = true; return coffeeTask(a, e > .55 ? 'hq' : a.def.desk[0], 'grabbing a first coffee', 'Coffee before the day starts.'); }
  const opts = [
    ['focus', 2.0 + 1.6 * e],
    ['collab', .35 + 3.4 * e * a.traits.soc],
    ['coffee', .35 + 2.6 * (1 - e) + a.mood.stress / 70],
    ['walk', .12 + 1.5 * (1 - e)],
    ['lounge', 1.4 * Math.max(0, .55 - e)]
  ];
  if (a.flags.lastFlex === 'collab') opts[1][1] *= .45; if (a.flags.lastFlex === 'focus') opts[0][1] *= .7; if (a.flags.lastFlex === 'coffee') opts[2][1] *= .3;
  let tot = opts.reduce((s, o) => s + o[1], 0), r = Math.random() * tot, k = 'focus'; for (const [n, w] of opts) { r -= w; if (r <= 0) { k = n; break; } }
  if (k === 'collab') { const b = pickPartner(a); if (b) { a.flags.lastFlex = 'collab'; return collabTask(a, b); } k = 'focus'; }
  a.flags.lastFlex = k;
  if (k === 'coffee') return coffeeTask(a, e > .5 && Math.random() < .6 ? 'hq' : a.def.desk[0], 'getting a coffee', e > .5 ? 'A coffee and a chance to bump into someone useful.' : 'Attention is fading — a coffee break.');
  if (k === 'walk') return walkTask(a);
  if (k === 'lounge') return { type: 'leisure', spot: spotOf(a, a.def.desk[0], a.def.desk[0] === 'hq' ? 'sofa2' : 'lounge'), anim: 'stand', label: 'taking a breather', why: 'Engagement is low — a few minutes away from the screen.', cat: 'leisure', end: SIM.min + rnd(10, 18), prio: 0, bid: a.def.desk[0], onTick: dm => { if (Math.random() < dm * .02) emote(a, 'dots'); }, onEnd: () => eng(a, 1.5) };
  if (Math.random() < .8) { const pt = projectTask(a); if (pt) return pt; }
  const dur = rnd(35, 70), lab = pick(WORK_LABELS[id]);
  return { type: 'leisure', spot: deskSpot(a), anim: Math.random() < .2 ? 'read' : 'work', label: `${lab} ({left} min left)`, why: `${a.def.focus}`, cat: 'work', end: SIM.min + dur, prio: 0, bid: a.def.desk[0], flow: true,
    onTick: dm => workTick(a, dm),
    onEnd: () => { if (dur > 55) remember(a, `A long focused stretch ${lab}. It felt productive.`, 1, 1); } };
}
function coffeeTask(a, bid, label, why) {
  return { type: 'leisure', spot: spotOf(a, bid, 'coffee'), anim: 'stand', label, why, cat: 'social', end: SIM.min + rnd(7, 13), prio: 0, bid, onArrive: () => { emote(a, 'note'); a.holding = 'cup'; a.holdUntil = SIM.min + 25; }, onEnd: () => { eng(a, .8); } };
}
function walkTask(a) {
  const pts = [[9, 10], [20, 10], [26, 11], [14, 16], [25, 15], [10, 8], [17, 21], [30, 15], [6, 10]]; const p = pick(pts);
  const bench = Math.random() < .35 ? BENCHES[(Math.random() * BENCHES.length) | 0] : null;
  if (bench) return { type: 'leisure', spot: { tx: bench.tx, ty: bench.ty, dir: 'd' }, anim: 'sit', label: 'thinking on a bench outside', why: 'Fresh air to unblock a hard problem.', cat: 'leisure', end: SIM.min + rnd(12, 22), prio: 0, onEnd: () => { eng(a, 2.5); kpiAdd(a.kpiKey, .5); } };
  return { type: 'leisure', spot: { tx: p[0], ty: p[1], dir: 'd' }, anim: 'stand', label: 'walking to clear their head', why: 'Needs a change of scene.', cat: 'leisure', end: SIM.min + rnd(4, 9), prio: 0, onEnd: () => eng(a, 1.5) };
}
function pickPartner(a) {
  const cands = SIM.agents.filter(b => b !== a && !b.offsite && !b.chat && b.task && !b.task.noChat);
  if (!cands.length) return null; const w = cands.map(b => ((WORK_W[a.id] && WORK_W[a.id][b.id]) || 1) * (.6 + Math.max(0, rel(a, b).aff) / 70) * (a.flags.lastPartner === b.id ? .3 : 1));
  let r = Math.random() * w.reduce((s, x) => s + x, 0); for (let i = 0; i < cands.length; i++) { r -= w[i]; if (r <= 0) return cands[i]; } return cands[0];
}
// ---------- Conduct: inappropriate behaviour, HR cases, and your call on each ----------
const MIS = {
  crude: { sev: 1, ic: '🤬', label: v => `an inappropriate remark to ${v.name}` },
  humiliate: { sev: 2, ic: '😡', label: v => `publicly humiliating ${v.name} in front of colleagues` },
  leak: { sev: 3, ic: '🕵️', label: () => 'leaking confidential forecast numbers outside the company' },
  expenses: { sev: 2, ic: '🧾', label: () => 'fiddling expenses' },
  boozy: { sev: 2, ic: '🍺', label: () => 'drinking at lunch and coming back impaired' }
};
function misconductRisk(a) { return clamp(((1 - a.beh.ethic) * .6 + (1 - a.beh.kind) * .4 + a.mood.stress / 250 + (a.drunk > SIM.min ? .3 : 0)) * (SIM.risk * 2), 0, 1.6); }
function nearVictim(a) { let best = null, bd = 5 * TILE; SIM.agents.forEach(o => { if (o !== a && !o.offsite && o.locB === a.locB && dist(o, a) < bd) { bd = dist(o, a); best = o; } }); return best; }
function pickMisconduct(a) {
  const v = nearVictim(a), wit = SIM.agents.filter(o => o !== a && o !== v && !o.offsite && o.locB === a.locB && dist(o, a) < 5 * TILE).length;
  const W = [['crude', v ? (1 - a.beh.kind) * 2 + .2 : 0], ['humiliate', v && wit ? (1 - a.beh.kind) * 1.5 : 0], ['leak', (1 - a.beh.ethic) * 1.4], ['expenses', (1 - a.beh.ethic) * 1.1]];
  const tot = W.reduce((s, x) => s + x[1], 0); if (tot <= 0) return null; let r = Math.random() * tot; for (const [k, w] of W) { r -= w; if (r <= 0) return { k, v }; } return null;
}
function misconduct(a, kind, v) {
  const M = MIS[kind]; v = v || nearVictim(a); if ((kind === 'crude' || kind === 'humiliate') && !v) return;
  const wit = SIM.agents.filter(o => o !== a && o !== v && !o.offsite && o.locB === a.locB && dist(o, a) < 5 * TILE);
  const label = M.label(v || {}), inc = { id: SIM.nextId++, who: a.id, victim: v ? v.id : null, kind, sev: M.sev, label, min: SIM.min, status: 'unreported', witnesses: wit.map(w => w.id) };
  SIM.hr.unshift(inc); if (SIM.hr.length > 30) SIM.hr.pop(); a.flags.incidents = (a.flags.incidents || 0) + 1; a.pts -= 2 * M.sev;
  kpiAdd('culture', -1.2 * M.sev);
  if (kind === 'humiliate') { say(a, pick([`${v.name}, that’s the worst work I’ve seen — in front of everyone.`, `Does ${v.name} even read the numbers?`]), 9); adjust(v, a, -10, -8); mood(v, 'sad', 10); mood(v, 'stress', 10); eng(v, -10); remember(v, `${a.name} humiliated me in front of the team.`, 5, -1); }
  else if (kind === 'crude') { adjust(v, a, -4, -4); }
  else if (kind === 'leak') { const c = pick(SIM.comps); c.share += .1; kpiAdd('strategy', -2); remember(a, 'I let confidential numbers slip to a competitor contact.', 4, -1); }
  else if (kind === 'expenses') { kpiAdd('cash', -1); }
  if (kind !== 'crude') emit('conflict', M.ic, `${a.name} (${a.role}) was caught ${label}`, v ? [a.id, v.id] : [a.id], a.pos, { big: M.sev >= 2 });
  else emit('conflict', M.ic, `${a.name} (${a.role}) made ${label}`, [a.id, v.id], a.pos);
  wit.forEach(w => { adjust(w, a, -2.5 * M.sev, -3); if (Math.random() < .3 + w.beh.ethic * .45) report(inc, w); });
  if (inc.status === 'unreported' && v && Math.random() < .35 + (1 - v.beh.kind) * .1) report(inc, v);
  if (inc.status === 'unreported' && (kind === 'leak' || kind === 'expenses')) { const dan = SIM.byId.dan; if (dan !== a && !dan.offsite && Math.random() < .35 + dan.beh.ethic * .3) report(inc, dan); }
  return inc;
}
function report(inc, by) { if (inc.status !== 'unreported') return; inc.status = 'reported'; inc.by = by.id; inc.reportMin = SIM.min; emit('conflict', '📣', `${by.name} (${by.role}) reported a conduct concern to HR`, [by.id], by.pos); }
function applyWarn(inc, byCEO) {
  const off = SIM.byId[inc.who], v = inc.victim && SIM.byId[inc.victim]; inc.status = 'warned';
  off.beh.ethic = clamp(off.beh.ethic + .05, 0, 1); off.beh.kind = clamp(off.beh.kind + .03, 0, 1); saveBeh(); eng(off, -5); mood(off, 'stress', 8); off.pts -= 5; kpiAdd('culture', 1.5);
  if (v) { eng(v, 5); adjust(v, SIM.byId.helen, 4, 4); } remember(off, `I received a formal warning for ${inc.label}.`, 5, -1);
  emit('god', byCEO ? '👑' : '⚖️', `${byCEO ? 'The CEO' : 'HR'} issued ${off.name} (${off.role}) a formal warning for ${inc.label}`, [off.id], off.pos);
}
function overlookIncident(inc) {
  const off = SIM.byId[inc.who], v = inc.victim && SIM.byId[inc.victim]; inc.status = 'overlooked';
  off.beh.ethic = clamp(off.beh.ethic - .04, 0, 1); saveBeh(); kpiAdd('culture', -3); if (v) { eng(v, -6); mood(v, 'sad', 8); } SIM.agents.forEach(o => { if (o !== off) eng(o, -1.5); });
  emit('conflict', '🙈', `The CEO let ${off.name}’s conduct (${inc.label}) pass — the team noticed`, [off.id], off.pos);
}
function handleHR() {
  const helen = SIM.byId.helen;
  SIM.hr.forEach(inc => {
    if (inc.status !== 'reported' || SIM.min - inc.reportMin < 8) return; const off = SIM.byId[inc.who];
    if (inc.who === 'helen' || inc.sev >= 3 && Math.random() < .02) { inc.status = 'escalated'; emit('conflict', '⚖️', `${inc.who === 'helen' ? 'A concern about HR’s own conduct' : 'A serious conduct case'} has gone to the CEO`, [inc.who], off.pos, { big: true }); return; }
    if (helen.offsite || off.offsite || helen.chat || off.chat || (helen.task && (helen.task.prio || 0) >= 2)) return;
    inc.status = 'investigating';
    queueTasks(helen, [collabTask(helen, off, 'warning', { inc, caption: `⚖️ ${helen.name} (HR Director) is speaking to ${off.name} (${off.role}) about conduct`, why: `HR conduct case: ${inc.label}.` })], true);
  });
}

// ---------- Depth of work: projects, performance, rivalry ----------
function workTick(a, dm) {
  a.stats.focus += dm;
  const sm = a.strat ? (a.strat.stance === 'commit' && a.strat.kpi === a.kpiKey ? 2 : a.strat.stance === 'resist' ? .6 : a.strat.stance === 'fake' ? .4 : 1) : 1;
  kpiAdd(a.kpiKey, .0085 * dm * sm * (1 + Math.max(0, 70 - (SIM.kpi[a.kpiKey] ?? 60)) / 70) * skillOf(a) * rampOf(a) * (a.drunk > SIM.min ? .5 : 1) * (SIM.sprint ? 1.4 : 1) * (a.fire > SIM.min ? 1.25 : 1) * moraleF(a) * (.7 + a.traits.drive * .5) * (.55 + .45 * a.beh.ethic));
  if (a.beh.ethic < .5) a.inflate = Math.min(25, a.inflate + (.5 - a.beh.ethic) * .006 * dm);
  if (a.task && SIM.min - a.task.startMin > 40) eng(a, .02 * dm); if (Math.random() < dm * .008) emote(a, 'spark');
}
function curProject(a) { const L = PROJECTS[a.id]; return L[a.proj.i % L.length]; }
function advanceProject(a, P) {
  a.proj.step++; if (a.proj.step < P.steps.length) return;
  const shoddy = a.beh.ethic < .4 && Math.random() < .5; let gain = P.gain * .85 * skillOf(a) * (shoddy ? .4 : 1) * (SIM.sprint ? 1.3 : 1); if (a.strat && a.strat.stance === 'commit' && a.strat.kpi === P.kpi) gain *= 1.5;
  kpiAdd(P.kpi, gain); a.stats.projects++; a.pts += shoddy ? 4 : 10; if (shoddy) a.inflate = Math.min(25, a.inflate + 3);
  a.projLog.unshift({ name: P.name, min: SIM.min, shoddy }); if (a.projLog.length > 6) a.projLog.pop();
  eng(a, 3); remember(a, `Delivered “${P.name}”${shoddy ? ' — but I cut corners to get it out' : ''}.`, 3, shoddy ? 0 : 1);
  emit('work', shoddy ? '🧱' : '✅', `${a.name} (${a.role}) delivered “${P.name}”${shoddy ? ' (rushed — quality doubtful)' : ''} — ${KPI_DEF[P.kpi].label} +${gain.toFixed(1)}`, [a.id], a.pos);
  a.proj.i++; a.proj.step = 0;
}
function projectTask(a) {
  const P = curProject(a), n = P.steps.length, k = a.proj.step, [label, mins, w] = P.steps[k]; const adv = () => advanceProject(a, P);
  if (w) { const b = SIM.byId[w]; if (!b || b.gone) { adv(); return null; } if (b.offsite || b.chat || (b.task && b.task.noChat)) return null; return collabTask(a, b, 'sync', { topic: `${P.name}: ${label}`, caption: `${a.name} (${a.role}) → ${b.name} (${b.role}) on “${P.name}”`, why: `Project “${P.name}” — step ${k + 1}/${n}: ${label}.`, after: adv }); }
  const dur = mins * rnd(.8, 1.2) / clamp(moraleF(a) * .75 + .25, .7, 1.4);
  const t = { type: 'leisure', spot: deskSpot(a), anim: Math.random() < .2 ? 'read' : 'work', label: `${P.name} · ${label} (${k + 1}/${n}) ({left} min left)`, why: `${a.def.focus}. Project “${P.name}”, step ${k + 1} of ${n}.`, cat: 'work', end: SIM.min + dur, prio: 0, bid: a.def.desk[0], flow: true,
    onTick: dm => workTick(a, dm), onEnd: () => { if (SIM.min >= t.end - 1) adv(); } };
  return t;
}
function perfOf(a) {
  const k = clamp(SIM.kpi[a.kpiKey] ?? 60, 0, 100), del = clamp(a.stats.projects * 22 + a.stats.directives * 20, 0, 100), col = clamp(a.stats.collabs * 10, 0, 100), integ = clamp(100 - a.inflate * 3 - (a.flags.caught || 0) * 25, 0, 100);
  const parts = { kpi: k, delivery: del, collab: col, integrity: integ, engage: a.engage };
  const base = k * .4 + del * .2 + col * .12 + integ * .1 + a.engage * .18;
  return { parts, score: base * .8 + clamp(a.pts, 0, 50) * .4 };
}
const TOP = () => SIM.comps.reduce((m, c) => c.share > m.share ? c : m);
function ranking() { return SIM.agents.map(a => ({ a, p: perfOf(a) })).sort((x, y) => y.p.score - x.p.score); }
function updateRanks() { ranking().forEach((r, i) => { r.a.rankPrev = r.a.rank || i + 1; r.a.rank = i + 1; }); }
function startSprint(mins) {
  if (SIM.sprint) return; const base = {}; SIM.agents.forEach(a => base[a.id] = perfOf(a).score);
  SIM.sprint = { start: SIM.min, end: SIM.min + (mins || 180), base };
  emit('god', '🏁', 'CEO sprint: a 3-hour performance race is on — highest score gain wins', [], HQ_TABLE(), { big: true });
  SIM.agents.forEach(a => { if (!a.offsite) { eng(a, 3 + a.beh.comp * 5); setTimeout(() => { if (!a.offsite && Math.random() < .5) say(a, pick(['Game on.', 'I’m winning this.', 'Let’s see who’s really performing.', 'Heads down.']), 8); }, rnd(300, 2500)); } });
}
function updateSprint() {
  const S = SIM.sprint; if (!S || SIM.min < S.end) return; SIM.sprint = null;
  const gain = SIM.agents.map(a => ({ a, d: perfOf(a).score - (S.base[a.id] ?? 0) })).sort((x, y) => y.d - x.d); const w = gain[0].a, l = gain[gain.length - 1].a;
  w.pts += 15; w.stats.wins++; eng(w, 10); mood(l, 'stress', 8); if (l.beh.comp > .6) l.fire = SIM.min + 120;
  remember(w, 'I won the CEO’s performance sprint.', 4, 1); remember(l, 'I finished last in the CEO’s sprint.', 4, -1);
  emit('work', '🥇', `Sprint over: ${w.name} (${w.role}) wins (+${gain[0].d.toFixed(1)} pts). Last: ${l.name} (${l.role}).`, [w.id, l.id], w.pos, { big: true }); say(w, 'Told you.', 10);
}
function dailyLeague() {
  const r = ranking(); updateRanks(); const w = r[0].a, l = r[r.length - 1].a; w.pts += 12; w.stats.wins++; eng(w, 6); mood(l, 'stress', 5); r.forEach(({ a }, i) => { if (i > 0 && a.beh.comp > .6) a.fire = SIM.min + 120; });
  SIM.agents.forEach(o => { o.pts *= .8; o.stats.projects = Math.round(o.stats.projects * .85); o.stats.directives = Math.round(o.stats.directives * .85); o.stats.collabs = Math.round(o.stats.collabs * .85); });
  emit('work', '🥇', `Day ${SIM.day()} league: ${w.name} (${w.role}) tops the leaderboard (${r[0].p.score.toFixed(0)}). Bottom: ${l.name} (${l.role}).`, [w.id, l.id], w.pos, { big: true });
}
const COMP_SLOTS = () => [HM(10, 40) + ((Math.random() * 60) | 0), HM(13, 45) + ((Math.random() * 60) | 0)];
function scheduleComp() { const d = SIM.day(); if (SIM.flags['cm' + d]) return; const picks = []; const pool = COMP_MOVES.slice(); while (picks.length < 2) picks.push(pool.splice((Math.random() * pool.length) | 0, 1)[0]); SIM.flags['cm' + d] = COMP_SLOTS().map((t, i) => ({ t, m: picks[i], done: false })); }
function runCompMove(m) {
  const comp = SIM.comps.find(c => c.id === m.c), a = SIM.byId[m.pair[0]], b = SIM.byId[m.pair[1]]; if (a.offsite) return false;
  comp.share += .12; comp.mom = Math.min(10, (comp.mom || 0) + 3); Object.entries(m.hit).forEach(([k, d]) => kpiAdd(k, d * (1 + clamp((SIM.share - 18) * .03, 0, .5)))); comp.log.unshift({ min: SIM.min, text: m.t }); if (comp.log.length > 5) comp.log.pop();
  emit('comp', comp.icon, `${comp.name} ${m.t}`, [a.id], a.pos, { big: true }); mood(a, 'stress', 10); emote(a, 'excl');
  if (b.offsite) return true;
  queueTasks(a, [collabTask(a, b, m.topicType, { topic: m.topic, caption: `${comp.icon} ${a.name} (${a.role}) is rallying ${b.name} (${b.role}): ${m.topic}`, why: `${comp.name} ${m.t} — we need a counter.`,
    counter: () => { comp.share -= .09; SIM.share += .02; kpiAdd(a.kpiKey, 1.5); a.pts += 5; b.pts += 3; emit('work', '🛡️', `${a.name} and ${b.name} countered ${comp.name}: ${m.topic}`, [a.id, b.id], a.pos); } })], true);
  return true;
}

function collabTask(a, b, topic, ctx) {
  a.flags.lastPartner = b.id; ctx = ctx || {};
  const t = topic || ((tensionOf(a, b) && Math.random() < .3) ? 'debate' : (Math.random() < .12 ? 'praise' : 'sync'));
  return { type: 'goto', follow: b.id, label: `walking to ${b.name} (${b.role})`, why: ctx.why || `Wants to sync with ${b.name} on ${KPI_DEF[a.kpiKey].label.toLowerCase()}.`, cat: 'social', anim: 'stand', prio: 1, noChat: true,
    caption: ctx.caption || `${a.name} is heading to ${b.name} to discuss ${KPI_DEF[a.kpiKey].label.toLowerCase()}`, onArrive: () => { if (b.offsite) return; a.chatCool = 0; if (!startChat(a, b, t, Object.assign({ force: true }, ctx))) { a.chatCool = SIM.min + 20; return; }
      if (ctx.after || ctx.counter) { const ch = a.chat, eo = ch.effect; ch.effect = () => { eo(); ctx.after && ctx.after(); ctx.counter && ctx.counter(); }; } } };
}

function pickTask(a) {
  if (a.offsite) { if (SIM.min >= a.offUntil) arrive(a); return; }
  if (a.holdUntilMin && SIM.min < a.holdUntilMin) return;
  a.hidden = false;
  if (a.queue.length) { startTask(a, a.queue.shift()); return; }
  const day = SIM.day();
  if (a.planDay !== day) { a.plan = planFor(a); a.planDay = day; }
  const s = activeStep(a);
  if (s) { startTask(a, stepTask(a, s)); return; }
  startTask(a, flexTask(a));
}

// ---------- Movement ----------
function advance(a, dt) {
  const t = a.task;
  if (!a.path.length) { a.v = Math.max(0, a.v - dt * 500); return false; }
  const n = a.path[0], tp = tw(n.tx, n.ty), dx = tp.x - a.pos.x, dy = tp.y - a.pos.y, d = Math.hypot(dx, dy);
  const vmax = (t && t.fast) ? 104 : 68; a.v = Math.min(vmax, a.v + dt * 300);
  const sd = a.v * dt;
  if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) a.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'r' : 'l') : (dy > 0 ? 'd' : 'u');
  if (sd >= d) { a.pos.x = tp.x; a.pos.y = tp.y; a.path.shift(); } else { a.pos.x += dx / d * sd; a.pos.y += dy / d * sd; }
  a.lastDustAt += dt; if (a.lastDustAt > 0.24) { a.lastDustAt = 0; SIM.fx.push({ type: 'dust', x: a.pos.x, y: a.pos.y, fast: t && t.fast }); }
  return true;
}
function repath(a, goal) { const s = wt(a.pos.x, a.pos.y); const p = findPath(s.tx, s.ty, goal.tx, goal.ty); a.path = p || []; a.pathFor = goal.tx + ',' + goal.ty; return !!p; }

// ---------- Conversations ----------
function canChat(a) {
  if (a.chat || a.offsite || a.chatCool > SIM.min) return false; const t = a.task;
  if (t && (t.noChat || (t.prio || 0) >= 3 || t.type === 'chat')) return false;
  return true;
}
function startChat(a, b, topic, ctx) {
  if (a.chat || b.chat || b.offsite) return false; ctx = ctx || {};
  if (!ctx.force && !canChat(b)) return false;
  const gen = makeChat(a, b, topic, ctx);
  const chat = { a, b, ...gen, i: 0, nextAt: SIM.min + 2, started: false, id: SIM.nextId++, start: SIM.min };
  a.chat = chat; b.chat = chat; a.chatCool = b.chatCool = SIM.min + rnd(60, 110);
  const holdB = { type: 'chat', label: `chatting with ${a.name}`, why: 'Stopped to talk.', cat: 'social', anim: 'stand', prio: 2, chatWith: a.id, noSnap: true };
  const holdA = { type: 'chat', label: `chatting with ${b.name}`, why: ctx.why || 'Stopped to talk.', cat: 'social', anim: 'stand', prio: 2, chatWith: b.id, noSnap: true, follow: b.id, approach: true };
  if (b.task) b.task.ended = true; b.task = null; b.path = []; startTask(b, holdB); b.task.phase = 'act';
  if (a.task) a.task.ended = true; a.task = null; a.path = []; startTask(a, holdA);
  if (dist(a, b) < 44) { a.task.phase = 'act'; }
  return true;
}
function chatUpdate(ch) {
  const { a, b } = ch; if (!a.task || a.task.type !== 'chat' || !b.task || b.task.type !== 'chat') return endChat(ch, true);
  if (!ch.started) {
    if (dist(a, b) > 44) { if (SIM.min - ch.start > 90) endChat(ch, true); return; }
    ch.started = true; a.path = []; ch.nextAt = SIM.min + 1; a.dir = faceDir(a, b); b.dir = faceDir(b, a); a.stats.chats++; b.stats.chats++;
  }
  if (SIM.min >= ch.nextAt) {
    if (ch.i >= ch.lines.length) return endChat(ch, false);
    const ln = ch.lines[ch.i++]; const sp = ln.w === 0 ? a : b, other = ln.w === 0 ? b : a;
    const gap = 2.5 + ln.t.length * 0.075;
    say(sp, ln.t, gap + 1.5, { priv: ch.priv, with: other.id }); if (ln.em) emote(sp, ln.em);
    a.dir = faceDir(a, b); b.dir = faceDir(b, a); ch.nextAt = SIM.min + gap;
    if (ch.priv) SIM.agents.forEach(o => { if (o !== a && o !== b && !o.offsite && !o.flags['oh' + ch.id] && dist(o, a) < 4.2 * TILE && o.locB === a.locB) {
      o.flags['oh' + ch.id] = 1; const r = ch.rumor; if (r && !r.known.has(o.id)) { tellRumor(r, a, o); emit('gossip', '👂', `${o.name} overheard ${a.name} and ${b.name}`, [o.id], o.pos, { rumor: r.id }); emote(o, 'excl'); } } });
  }
}
function faceDir(a, b) { const dx = b.pos.x - a.pos.x, dy = b.pos.y - a.pos.y; return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'r' : 'l') : (dy > 0 ? 'd' : 'u'); }
function endChat(ch, aborted) {
  const { a, b } = ch; if (a.chat === ch) a.chat = null; if (b.chat === ch) b.chat = null;
  if (!aborted && ch.started) {
    ch.effect();
    if (!['gossip', 'snipe', 'credit', 'help', 'banter', 'warning'].includes(ch.topic)) {
      const lbl = { sync: 'synced up', debate: 'debated priorities', praise: 'recognition', celebrate: 'celebrated a win', escalate: 'escalation', support: 'checked in', rumorhurt: 'a tense chat', strategy: 'aligned on the CEO directive' }[ch.topic] || 'chatted';
      const type = ch.topic === 'debate' ? 'conv' : ch.topic === 'praise' || ch.topic === 'support' ? 'kind' : ch.topic === 'celebrate' ? 'work' : 'conv';
      emit(type, { sync: '💬', debate: '⚖️', praise: '👏', celebrate: '🎉', escalate: '📞', support: '🫶', rumorhurt: '😟' }[ch.topic] || '💬', `${a.name} (${a.role}) and ${b.name} (${b.role}): ${lbl}`, [a.id, b.id], a.pos);
    }
  }
  [a, b].forEach(x => { if (x.task && x.task.type === 'chat') { x.task.ended = true; x.task = null; x.anim = 'stand'; } x.path = []; });
}
function socialTick(a) {
  if (!canChat(a) || (a.locB === null && Math.random() < .5)) return;
  SIM.agents.forEach(b => {
    if (b === a || !canChat(b) || b.locB !== a.locB || dist(a, b) > 4.2 * TILE) return;
    const r = rel(a, b), p = (0.12 + a.traits.soc * .35) * (.55 + Math.max(-20, r.aff) / 100) * (.5 + a.engage / 130);
    if (Math.random() > p) return;
    let topic = 'sync', ctx = {};
    const known = SIM.rumors.filter(x => a.knows.has(x.id) && !x.known.has(b.id) && x.subject !== b.id);
    const ownRumor = SIM.rumors.find(x => x.subject === a.id && b.knows.has(x.id));
    const A = a.beh;
    const isRival = RIVALS[a.id] === b.id || RIVALS[b.id] === a.id;
    if (Math.random() < (isRival ? .45 : .1) * (.4 + A.comp) * (SIM.sprint ? 1.5 : 1)) topic = 'banter';
    else if (A.kind < .4 && r.aff < 45 && Math.random() < (.55 - A.kind) * .8) topic = 'snipe';
    else if (A.ethic < .45 && Math.random() < (.5 - A.ethic) * .9) topic = 'credit';
    else if (A.ethic > .7 && A.kind > .55 && b.mood.stress > 25 && Math.random() < .25) topic = 'help';
    else if (tensionOf(a, b) && Math.random() < .28) topic = 'debate';
    else if (known.length && Math.random() < (.35 + (1 - A.kind) * .4)) { topic = 'gossip'; ctx = { rumor: pick(known) }; }
    else if (b.mood.stress > 38 && r.aff > 20 && A.kind > .35) topic = 'support';
    else if (Math.random() < .2 * (.3 + A.kind) && r.aff > 25) topic = 'praise';
    else if (ownRumor && Math.random() < .6) { startChat(b, a, 'rumorhurt', { text: ownRumor.text + '?' }); return; }
    startChat(a, b, topic, ctx);
  });
}

// ---------- Meetings ----------
const HQ_TABLE = () => tw(BUILDINGS.hq.x + 4, BUILDINGS.hq.y + 3);
function startMeeting(kind) {
  const att = SIM.agents.filter(a => !a.offsite); if (att.length < 3) return;
  SIM.meeting = { kind, att, t0: SIM.min, started: false, i: 0, nextAt: 0, closed: false, done: false, order: [] };
  emit('conv', kind === 'standup' ? '📣' : '📊', kind === 'standup' ? 'Leadership stand-up begins in the HQ boardroom' : 'Weekly KPI review begins in the HQ boardroom', [], HQ_TABLE());
}
function meetingLine(a, kind) {
  const k = repKpi(a), d = KPI_DEF[a.kpiKey];
  if (kind === 'review') { const status = k >= 98 ? 'is on forecast' : k > 85 ? 'is close to forecast' : 'is behind forecast — I need support'; return `${d.icon} ${d.label} ${status} (${Math.round(k)}%). ${pick(FOCUS_LINES[a.id])}`; }
  return `${d.icon} ${d.label}: ${Math.round(k)}% of forecast. ${pick(FOCUS_LINES[a.id])}`;
}
function updateMeeting() {
  const M = SIM.meeting; if (!M) return;
  const present = M.att.filter(a => !a.offsite);
  const here = present.filter(a => a.task && a.task.mt === M.kind && a.task.phase === 'act');
  if (!M.started) {
    if (here.length >= present.length || SIM.min > M.t0 + 22) {
      M.started = true; M.nextAt = SIM.min + 1;
      const ids = ['ava', 'raj', 'mia', 'dan', 'zoe', 'omar', 'helen', 'jack'].concat(SIM.agents.map(a => a.id).filter(i => !['ava', 'raj', 'mia', 'dan', 'zoe', 'omar', 'helen', 'jack'].includes(i)));
      if (M.kind === 'review' && ids.includes('dan')) ids.splice(ids.indexOf('dan'), 1), ids.unshift('dan');
      M.order = ids.map(i => SIM.byId[i]).filter(a => here.includes(a));
    }
    return;
  }
  if (SIM.min < M.nextAt) return;
  if (M.i < M.order.length) {
    const sp = M.order[M.i++];
    if (M.i === 1 && M.kind === 'standup') say(sp, 'Morning, chairing for the CEO. The mission: the biggest POS platform in the world. Where are we against forecast?', 12);
    else if (M.i === 1 && M.kind === 'review') say(sp, `Share is ${SIM.share.toFixed(1)}% against the top rival at ${SIM.rival.toFixed(1)}%. Numbers vs forecast, line by line.`, 13);
    else say(sp, meetingLine(sp, M.kind), 11);
    emote(sp, 'note'); M.nextAt = SIM.min + 11; return;
  }
  if (!M.closed) { M.closed = true; const av = SIM.byId.ava; if (!av.offsite) say(av, pick(['Good. Keep the focus on merchants and we’ll get there.', 'Let’s go win this. Number one is a matter of when.', 'Clear priorities, fast decisions. Thanks, everyone.']), 11); M.nextAt = SIM.min + 9; return; }
  M.done = true; M.att.forEach(a => { if (a.task && a.task.mt === M.kind) a.task.end = SIM.min; eng(a, M.kind === 'standup' ? 2.5 : 1.5); });
  if (M.kind === 'review') { // the CFO audits the numbers: inflated reporting gets caught
    const dan = SIM.byId.dan; M.att.forEach(a => { if (a !== dan && !dan.offsite && a.inflate > 6 && Math.random() < .35 + dan.beh.ethic * .4) {
      adjust(dan, a, -8, -14); adjust(SIM.byId.ava, a, -5, -8); mood(a, 'stress', 14); mood(a, 'anger', 8); eng(a, -6); kpiAdd('strategy', -1.5); a.inflate = 0; a.flags.caught = (a.flags.caught || 0) + 1; remember(dan, `${a.name}’s reported numbers did not reconcile to the ledger.`, 5, -1); remember(a, 'I was caught flattering my numbers in the KPI review.', 5, -1);
      emit('conflict', '🔍', `${dan.name} caught ${a.name} overstating ${KPI_DEF[a.kpiKey].label.toLowerCase()} in the KPI review`, [dan.id, a.id], HQ_TABLE(), { big: true }); } }); }
  kpiAdd('strategy', 2.5); remember(SIM.byId.ava, M.kind === 'standup' ? 'Stand-up went well; everyone is clear on the mission.' : 'The KPI review kept us honest about our numbers.', 2, 1);
  emit('work', M.kind === 'standup' ? '✅' : '📈', M.kind === 'standup' ? 'Leadership stand-up finished — priorities set' : `KPI review finished — share ${SIM.share.toFixed(1)}% vs top rival ${SIM.rival.toFixed(1)}%`, [], HQ_TABLE()); SIM.meeting = null;
}

// ---------- Company incidents (they pull people across buildings) ----------
const INCIDENTS = ['outage', 'bigdeal', 'escalation', 'campaign', 'hiring', 'budget'];
function runIncident(kind) {
  const A = id => SIM.byId[id], on = id => !A(id).offsite;
  const act = (a, label, why, ms, caption, onEnd, cat) => ({ type: 'act', label, why, cat: cat || 'work', anim: 'work', spot: deskSpot(a), end: SIM.min + ms, prio: 2, noChat: true, bid: a.def.desk[0], caption, onEnd });
  if (kind === 'outage') {
    if (!on('raj')) return false; const raj = A('raj'), omar = A('omar'); kpiAdd('platform', -12);
    emit('conflict', '🚨', 'Payments platform degraded — merchants are affected', ['raj', 'omar'], raj.pos, { big: true });
    mood(raj, 'stress', 30); eng(raj, -4); emote(raj, 'excl');
    queueTasks(raj, [act(raj, 'leading the incident response ({left} min left)', 'Merchants cannot take payments — fix it fast.', 45, `🚨 ${raj.name} is leading the outage response`, () => { kpiAdd('platform', 20); eng(raj, 7); mood(raj, 'stress', -12); remember(raj, 'We restored payments. The team pulled together.', 5, 1); emit('work', '✅', 'Payments restored — Raj’s team fixed the incident', ['raj'], raj.pos); }, 'incident')], true);
    if (on('omar')) queueTasks(omar, [act(omar, 'calling affected merchants ({left} min left)', 'Merchants need to hear from us before they hear it elsewhere.', 40, `📞 ${omar.name} is calling affected merchants`, () => { kpiAdd('nps', 3); remember(omar, 'Called merchants during the outage. They appreciated the honesty.', 4, 1); }, 'incident')], true);
    if (on('mia')) queueTasks(A('mia'), [collabTask(A('mia'), raj, 'escalate', { line: 'Merchants are asking for an ETA. What do you need from product?', caption: `${A('mia').name} is checking in on the outage`, why: 'Merchants need an ETA.' })]);
    return true;
  }
  if (kind === 'bigdeal') {
    if (!on('jack')) return false; const jack = A('jack'), ava = on('ava') ? A('ava') : A('zoe');
    emit('work', '🔔', `${jack.name} is closing a major chain deal`, ['jack'], jack.pos, { big: true });
    queueTasks(jack, [act(jack, 'closing a major chain deal ({left} min left)', 'The chain is ready to sign — beat Titan POS.', 25, `🔔 ${jack.name} is closing a major deal`, () => { kpiAdd('pipeline', 12); SIM.share += .05; eng(jack, 8); emote(jack, 'spark'); emit('work', '🏆', `${jack.name} won a major chain — POStown share +0.12%`, ['jack'], jack.pos, { big: true }); }), collabTask(jack, ava, 'celebrate', { caption: `🎉 ${jack.name} is sharing the win with ${ava.name}`, why: 'Big win to share with the CEO.' })], true);
    return true;
  }
  if (kind === 'escalation') {
    if (!on('omar')) return false; const omar = A('omar'), tgt = on('mia') ? A('mia') : A('raj'); kpiAdd('nps', -5); mood(omar, 'stress', 14);
    emit('conv', '📞', `${omar.name} is escalating merchant feedback to ${tgt.name}`, ['omar', tgt.id], omar.pos);
    queueTasks(omar, [collabTask(omar, tgt, 'escalate', { caption: `📞 ${omar.name} is escalating merchant feedback`, why: 'Merchants flagged a recurring issue — needs product attention.' })], true); return true;
  }
  if (kind === 'campaign') {
    if (!on('zoe')) return false; const zoe = A('zoe'), ava = on('ava') ? A('ava') : A('jack');
    queueTasks(zoe, [act(zoe, 'launching a global campaign ({left} min left)', 'The campaign goes live — more demos, more merchants.', 30, `📣 ${zoe.name} is launching a global campaign`, () => { kpiAdd('brand', 11); kpiAdd('pipeline', 4); SIM.share += .04; eng(zoe, 7); emote(zoe, 'spark'); emit('work', '📣', `${zoe.name} launched a global campaign — brand reach up`, ['zoe'], zoe.pos, { big: true }); }), collabTask(zoe, ava, 'sync', { topic: 'the campaign launch', caption: `${zoe.name} is briefing ${ava.name} on the launch` })], true); return true;
  }
  if (kind === 'hiring') {
    if (!on('helen')) return false; const helen = A('helen'), dan = on('dan') ? A('dan') : A('ava');
    queueTasks(helen, [collabTask(helen, dan, 'debate', { topic: 'headcount for growth vs. margin', caption: `${helen.name} is making the case for hiring`, why: 'Hiring needs budget sign-off.' })], true); return true;
  }
  if (kind === 'budget') {
    if (!on('dan') || !on('zoe')) return false; const dan = A('dan'), zoe = A('zoe');
    queueTasks(dan, [collabTask(dan, zoe, 'debate', { topic: 'marketing spend vs. efficiency', caption: `📍 ${dan.name} is challenging ${zoe.name} on marketing spend`, why: 'Wants to see the return on campaign spend.' })], true); return true;
  }
  return false;
}
function scheduleIncidents() {
  const day = SIM.day(); if (SIM.flags['inc' + day]) return;
  SIM.flags['inc' + day] = [HM(10, 15) + ((Math.random() * 60) | 0), HM(13, 40) + ((Math.random() * 60) | 0), HM(11, 30) + ((Math.random() * 40) | 0)].map((t, i) => ({ t, kind: day === 1 && i === 0 ? 'budget' : pick(INCIDENTS), done: false }));
}

// ---------- Diaries ----------
function writeDiary(a) {
  if (a.flags.diaryDay === SIM.day()) return; a.flags.diaryDay = SIM.day();
  const d = SIM.day(), today = a.memories.filter(m => m.day === d).sort((x, y) => y.imp - x.imp).slice(0, 3), mo = moodName(a), k = Math.round(SIM.kpi[a.kpiKey] ?? 60), kd = KPI_DEF[a.kpiKey];
  const open = { energised: 'I’m buzzing after today.', focused: 'A steady, focused day.', stressed: 'My head is still at the office.', frustrated: 'Today got under my skin.', low: 'I’m flat tonight.', drifting: 'I struggled to stay engaged today.' }[mo];
  let ent = `${open} As ${a.role}, my job is ${a.def.focus.toLowerCase()}. ${kd.label} stands at ${k}. ` + today.map(m => m.text).join(' ');
  if (!today.length) ent += ' Nothing dramatic — just steady work towards our goal.';
  ent += ` POStown is at ${SIM.share.toFixed(1)}% and the top rival at ${SIM.rival.toFixed(1)}%. I’ll keep pushing.`;
  const rr = reflect(a); if (rr) ent += ' ' + rr;
  const entry = { day: d, id: a.id, text: ent, min: SIM.min, llm: false }; SIM.diaries.unshift(entry);
  emit('life', '📖', `${a.name} wrote a diary entry`, [a.id], a.pos);
  llmDiary(a, entry, today);
}
function reflect(a) {
  let best = null, bd = 0; SIM.agents.forEach(b => { if (b === a) return; const r = rel(a, b); if (SIM.min - r.dt < 600 && Math.abs(r.delta) > bd) { bd = Math.abs(r.delta); best = [b, r]; } });
  if (!best) return ''; const [b, r] = best; const t = r.delta > 0 ? `I think ${b.name} and I are working better together.` : `Something is tense between me and ${b.name}.`;
  a.reflections.unshift({ min: SIM.min, text: t }); if (a.reflections.length > 6) a.reflections.pop(); return t;
}
async function llmDiary(a, entry, today) {
  const key = SIM.settings.apiKey; if (!key) return;
  try {
    const prompt = `You are ${a.name}, ${a.def.role} at POStown, a company aiming to become the biggest POS platform in the world. ${a.def.bio} Your focus: ${a.def.focus}. Write a short first-person diary entry (3-5 sentences, specific, human, no title) about your working day. Engagement: ${Math.round(a.engage)}/100. Key metric (${KPI_DEF[a.kpiKey].label}): ${Math.round(SIM.kpi[a.kpiKey] ?? 60)}. Market share: POStown ${SIM.share.toFixed(1)}% vs rival ${SIM.rival.toFixed(1)}%. Notable moments: ${today.map(m => m.text).join(' | ') || 'a steady day'}.`;
    const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
      body: JSON.stringify({ model: 'claude-haiku-5-5', max_tokens: 200, messages: [{ role: 'user', content: prompt }] }) });
    const j = await r.json(); const txt = j.content && j.content[0] && j.content[0].text; if (txt) { entry.text = txt.trim(); entry.llm = true; SIM.fx.push({ type: 'diary' }); }
  } catch (e) { console.warn('LLM diary failed', e); }
}
function thoughtFor(a) {
  const mo = moodName(a), pool = [];
  const base = { ava: ['Are we moving fast enough to be #1?', 'The market is bigger than we think.'], raj: ['Can the platform take 10× volume?', 'Tech debt is a tax on growth.'], mia: ['Which feature actually wins merchants?', 'Do we say no more often?'],
    dan: ['Are we growing efficiently?', 'What’s our margin if Titan cuts prices?'], zoe: ['What’s our big moment this quarter?', 'Brand is a long game — but let’s sprint.'], omar: ['Which merchant is about to churn?', 'Onboarding is where we win or lose.'],
    helen: ['Who on the team needs a check-in?', 'Culture is the strategy that scales.'], jack: ['Who can I close this week?', 'Titan POS is going after my accounts.'] };
  pool.push(...(base[a.id] || FOCUS_LINES[a.id] || []));
  if (mo === 'drifting') pool.push('Hard to focus today…', 'Is this still the most important thing?'); if (mo === 'energised') pool.push('Momentum feels real right now.'); if (mo === 'stressed') pool.push('Too many fires today.');
  if ((SIM.kpi[a.kpiKey] ?? 60) < 50) pool.push(`${KPI_DEF[a.kpiKey].label} is slipping. I need to act.`);
  if (SIM.weather.rain) pool.push('Rain again — good day for deep work.');
  return pick(pool);
}

// ---------- God tasks (executive directives) ----------
const GOD_TYPES = [
  { id: 'meet', label: 'Ask someone to meet a colleague', target: true },
  { id: 'deep', label: 'Protect 90 minutes of deep focus', target: false },
  { id: 'recognise', label: 'Have someone recognise a colleague', target: true },
  { id: 'incident', label: 'Trigger a platform outage (Raj leads)', target: false, fixed: 'raj', inc: 'outage' },
  { id: 'bigdeal', label: 'Land a big deal (Jack)', target: false, fixed: 'jack', inc: 'bigdeal' },
  { id: 'campaign', label: 'Launch a global campaign (Zoe)', target: false, fixed: 'zoe', inc: 'campaign' },
  { id: 'allhands', label: 'Call an all-hands at HQ', target: false },
  { id: 'rumor', label: 'Start an office rumour about someone', target: true }
];
function parseGodText(txt) {
  const t = txt.toLowerCase(); const tgts = SIM.agents.filter(x => t.includes(x.name.toLowerCase()));
  let type = 'meet'; if (/outage|incident|down|crash/.test(t)) type = 'incident'; else if (/campaign|launch|marketing/.test(t)) type = 'campaign'; else if (/deal|win|close|contract/.test(t)) type = 'bigdeal'; else if (/recogni|praise|thank/.test(t)) type = 'recognise'; else if (/all.?hands|everyone|whole team/.test(t)) type = 'allhands'; else if (/focus|deep/.test(t)) type = 'deep'; else if (/rumou?r|gossip/.test(t)) type = 'rumor';
  return { type, target: tgts[1] ? tgts[1].id : (tgts[0] ? tgts[0].id : null) };
}
function assignGod(agentId, type, targetId, note) {
  const T = GOD_TYPES.find(x => x.id === type); if (T.fixed) agentId = T.fixed;
  const a = SIM.byId[agentId], tgt = targetId ? SIM.byId[targetId] : null; if (!a) return;
  const gt = { id: SIM.nextId++, agent: a.id, type, target: tgt && T.target ? tgt.id : null, note: note || '', min: SIM.min, steps: [], cur: 0, status: 'active' }; a.god = gt; SIM.godTasks.unshift(gt);
  const stp = l => { gt.steps.push({ label: l, done: false }); };
  const advanceStep = i => { gt.steps[i].done = true; gt.cur = Math.min(i + 1, gt.steps.length - 1); };
  const fin = (ok, txt) => { gt.status = ok ? 'done' : 'failed'; gt.result = txt; emit('god', '✨', `Directive — ${txt}`, [a.id].concat(gt.target ? [gt.target] : []), a.pos); a.god = null; };
  emit('god', '✨', `${a.name} was given a directive: ${T.label}${gt.target ? ' → ' + tgt.name : ''}`, [a.id], a.pos);
  if (a.offsite) { stp('Waiting for them to arrive on site'); gt.watch = () => { if (!a.offsite) { gt.watch = null; a.god = null; SIM.godTasks = SIM.godTasks.filter(g => g !== gt); assignGod(agentId, type, targetId, note); } }; return; }
  const base = { noChat: true, prio: 3, cat: 'god', why: `Directive: “${T.label}${tgt ? ' (' + tgt.name + ')' : ''}”${note ? ' — ' + note : ''}` };
  interrupt(a); a.queue.length = 0;
  if (type === 'deep') {
    stp('Go to desk and switch off notifications'); stp('90 minutes of deep work');
    queueTasks(a, [Object.assign({}, base, { type: 'act', label: 'in deep focus on ' + KPI_DEF[a.kpiKey].label.toLowerCase() + ' ({left} min left)', spot: deskSpot(a), anim: 'work', end: SIM.min + 90, caption: `${a.name} is in deep focus`, onArrive: () => advanceStep(0), onTick: dm => { kpiAdd(a.kpiKey, .02 * dm); eng(a, .05 * dm); }, onEnd: () => { advanceStep(1); fin(true, `${a.name} finished 90 minutes of deep work`); emote(a, 'spark'); } })], true);
  } else if (type === 'meet' || type === 'recognise') {
    if (!tgt || tgt === a) return fin(false, 'needs a different colleague'); stp(`Find ${tgt.name}`); stp(type === 'meet' ? 'Hold the conversation' : 'Recognise their work');
    queueTasks(a, [Object.assign({}, base, { type: 'goto', follow: tgt.id, label: `heading to ${tgt.name} (${tgt.role})`, anim: 'stand', fast: true, caption: `${a.name} is going to ${type === 'meet' ? 'meet' : 'thank'} ${tgt.name}`, onEnd: () => advanceStep(0),
      onArrive: () => { a.chatCool = 0; tgt.chatCool = 0; const ok = startChat(a, tgt, type === 'meet' ? 'sync' : 'praise', { force: true, topic: note || undefined }); if (!ok) return fin(false, `${a.name} couldn’t reach ${tgt.name}`); const ch = a.chat, eo = ch.effect; ch.effect = () => { eo(); advanceStep(1); fin(true, `${a.name} ${type === 'meet' ? 'met' : 'recognised'} ${tgt.name}`); }; } })], true);
  } else if (type === 'rumor') {
    if (!tgt) return fin(false, 'no target'); const li = SIM.agents.filter(x => x !== a && x !== tgt && !x.offsite).sort((p, q) => rel(a, q).aff - rel(a, p).aff)[0]; if (!li) return fin(false, 'nobody to tell');
    stp(`Find ${li.name}`); stp(`Share the rumour about ${tgt.name}`);
    const r = newRumor(note && note.length > 3 ? `${tgt.name} ${note.replace(/^that\s+/i, '')}` : pick([`${tgt.name} is about to leave the company`, `${tgt.name} is lobbying behind the scenes`, `${tgt.name} disagrees with the CEO’s plan`]), tgt.id, a.id, 'custom', true);
    queueTasks(a, [Object.assign({}, base, { type: 'goto', follow: li.id, label: `looking for ${li.name} for a quiet word`, anim: 'stand', caption: `${a.name} is about to spread a rumour about ${tgt.name}`, onEnd: () => advanceStep(0), onArrive: () => { a.chatCool = 0; li.chatCool = 0; const ok = startChat(a, li, 'gossip', { rumor: r, force: true }); if (!ok) return fin(false, 'could not reach a listener'); const ch = a.chat, eo = ch.effect; ch.effect = () => { eo(); advanceStep(1); fin(true, `${a.name} spread a rumour about ${tgt.name}`); }; } })], true);
  } else if (type === 'allhands') {
    stp('Gather at HQ'); stp('All-hands briefing'); const seats = ['b4', 'b5', 'b6', 'b1', 'b2', 'b3', 'b7', 'b8'];
    SIM.agents.filter(x => !x.offsite).forEach(x => { interrupt(x); x.queue.length = 0; queueTasks(x, [{ type: 'act', label: 'at the all-hands briefing', why: 'All-hands: the mission and the numbers.', cat: 'god', anim: 'stand', spot: spotOf(x, 'hq', seats[CHARS.findIndex(c => c.id === x.id)]), end: SIM.min + 40, prio: 3, noChat: true, bid: 'hq', caption: '📍 All-hands at HQ', onArrive: () => { if (x.id === 'ava') { advanceStep(0); say(x, 'Everyone: our mission is to be the biggest POS platform in the world. Here’s how we get there.', 14); } }, onEnd: () => { eng(x, 5); if (x.id === 'ava') { advanceStep(1); fin(true, 'all-hands: the team is aligned'); kpiAdd('strategy', 6); kpiAdd('culture', 3); } } }], true); });
    if (a.offsite || !SIM.agents.some(x => x.id === 'ava' && !x.offsite)) { gt.steps[0].done = true; gt.steps[1].done = true; fin(true, 'all-hands held'); }
  } else { if (!runIncident(T.inc)) return fin(false, 'not available right now'); stp('Respond'); gt.watch = () => { if (SIM.min - gt.min > 60) { gt.steps[0].done = true; fin(true, `${T.label.replace(/\(.*\)/, '').trim()} played out`); gt.watch = null; } }; }
}

// ---------- CEO strategic directives (you are the CEO) ----------
const STRATEGIES = [
  { id: 'churn', label: 'Cut churn and win back recurring revenue', kpi: 'nps', words: /churn|retention|retain|recurring|cancel/ },
  { id: 'sales', label: 'Close the gross sales gap to forecast', kpi: 'pipeline', words: /sales|hardware|sell|revenue gap|close/ },
  { id: 'leads', label: 'Double qualified lead generation', kpi: 'brand', words: /lead|marketing|campaign|demand|funnel/ },
  { id: 'perf', label: 'Tighten performance: margin and variance to forecast', kpi: 'cash', words: /margin|cost|variance|forecast|cash|perform|number/ },
  { id: 'product', label: 'Ship the embedded finance roadmap faster', kpi: 'product', words: /product|roadmap|ship|embedded|finance|launch/ },
  { id: 'platform', label: 'Make payments bulletproof at 10× volume', kpi: 'platform', words: /payment|platform|reliab|uptime|scale/ },
  { id: 'people', label: 'Reset culture and hiring for growth', kpi: 'culture', words: /culture|people|hire|hiring|team|morale/ },
  { id: 'exec', label: 'Tighten execution across the business', kpi: 'strategy', words: /execut|deliver|plan|priorit/ }
];
function parseStrategy(text) { const t = (text || '').toLowerCase(); return STRATEGIES.find(s => s.words.test(t)) || STRATEGIES[7]; }
function issueStrategy(text, strategyId, ownerId) {
  const S0 = STRATEGIES.find(s => s.id === strategyId) || parseStrategy(text); const custom = text && text.trim() && text.trim() !== S0.label;
  const st = { id: SIM.nextId++, text: custom ? text.trim() : S0.label, kpi: S0.kpi, min: SIM.min, due: SIM.min + 200, start: SIM.kpi[S0.kpi] ?? 60, status: 'active', responses: {}, owner: ownerId || (SIM.agents.find(a => a.kpiKey === S0.kpi) || {}).id };
  SIM.strategies.unshift(st); const owner = SIM.byId[st.owner];
  emit('god', '👑', `CEO directive: “${st.text}” — owner ${owner ? owner.name + ' (' + owner.role + ')' : 'everyone'}`, owner ? [owner.id] : [], owner && !owner.offsite ? owner.pos : null, { big: true });
  SIM.agents.forEach(a => applyStrategy(a, st));
  return st;
}
function applyStrategy(a, st) {
  if (a.offsite) { a.pendingStrat = st; return; }
  const isOwner = a.id === st.owner, relevant = isOwner || (WORK_W[a.id] && (WORK_W[a.id][st.owner] || 0) >= 1.5);
  const B = a.beh; const p = B.ethic * .5 + a.engage / 100 * .3 + (isOwner ? .25 : B.kind * .2);
  let stance = 'commit';
  if (B.ethic < .35 && Math.random() < .75) stance = 'fake';
  else if (p < .5 && Math.random() < .8) stance = (B.ethic < .5 ? 'fake' : 'resist');
  else if (!isOwner && B.kind < .3 && Math.random() < .5) stance = 'resist';
  a.strat = { id: st.id, kpi: st.kpi, stance, until: st.due }; st.responses[a.id] = stance;
  const KL = KPI_DEF[st.kpi].label.toLowerCase();
  const lines = { commit: isOwner ? [`Understood. I own this — ${KL} is my number.`, `On it. I’ll bring a plan to the next review.`] : [`Backing it. I’ll help ${SIM.byId[st.owner].name} wherever I can.`, 'Makes sense. Tell me what you need.'],
    resist: ['Another priority? We were already stretched.', 'With respect, this will cost us elsewhere.'], fake: ['Absolutely, great call — consider it done.', 'Love it. Already in motion.'] };
  setTimeout(() => { if (!a.offsite) { say(a, pick(lines[stance]), 12); emote(a, stance === 'commit' ? 'spark' : stance === 'resist' ? 'sweat' : 'note'); } }, rnd(200, 1500));
  if (stance === 'resist') { mood(a, 'stress', 8); eng(a, -3); } else if (stance === 'commit') eng(a, isOwner ? 5 : 2);
  else a.inflate = Math.min(25, a.inflate + 4);
  remember(a, `The CEO set a directive: “${st.text}”. I chose to ${stance === 'commit' ? 'back it' : stance === 'resist' ? 'push back' : 'say yes but not really commit'}.`, 4, stance === 'commit' ? 1 : -1);
  if (stance === 'commit' && isOwner) {
    queueTasks(a, [{ type: 'act', label: `driving the CEO’s directive: ${st.text} ({left} min left)`, why: `CEO directive — “${st.text}”. Owner: me.`, cat: 'god', anim: 'work', spot: deskSpot(a), end: SIM.min + 70, prio: 3, noChat: true, bid: a.def.desk[0], caption: `👑 ${a.name} is driving the CEO’s directive: ${st.text}`, onTick: dm => kpiAdd(st.kpi, .02 * dm) }], true);
  } else if (stance === 'commit' && relevant && st.owner && st.owner !== a.id) {
    const o = SIM.byId[st.owner]; if (o && !o.offsite) queueTasks(a, [collabTask(a, o, 'strategy', { strat: st, caption: `👑 ${a.name} is backing ${o.name} on the CEO’s directive`, why: `Supporting the CEO directive: “${st.text}”.` })], true);
  }
}
function updateStrategies() {
  SIM.strategies.forEach(st => {
    if (st.status !== 'active' || SIM.min < st.due) return;
    const cur = SIM.kpi[st.kpi] ?? 60, d = cur - st.start, ok = d >= 1.5; st.status = ok ? 'done' : 'missed'; st.delta = d;
    const owner = SIM.byId[st.owner]; SIM.agents.forEach(a => { if (a.strat && a.strat.id === st.id) a.strat = null; });
    if (owner) { eng(owner, ok ? 8 : -6); mood(owner, 'stress', ok ? -8 : 12); remember(owner, ok ? `We delivered on the CEO’s directive: ${st.text}.` : `We fell short on the CEO’s directive: ${st.text}.`, 5, ok ? 1 : -1); }
    kpiAdd('strategy', ok ? 3 : -3); if (ok) SIM.agents.forEach(a => { if (st.responses[a.id] === 'commit') { a.stats.directives++; a.pts += a.id === st.owner ? 15 : 5; } });
    emit(ok ? 'work' : 'conflict', ok ? '🏁' : '⚠️', `Directive ${ok ? 'delivered' : 'missed'}: “${st.text}” — ${KPI_DEF[st.kpi].label} ${d >= 0 ? '+' : ''}${d.toFixed(1)} pts`, owner ? [owner.id] : [], owner && !owner.offsite ? owner.pos : null, { big: true });
  });
}

// ---------- Systems ----------
function minuteTick(a) {
  if (a === SIM.agents[0]) { SIM.stepKPI(); handleHR(); if (Math.floor(SIM.min) % 30 === 0) updateRanks(); }
  const m = a.mood; m.anger = Math.max(0, m.anger - .25); m.stress = Math.max(0, m.stress - .09); m.sad = Math.max(0, m.sad - .1);
  const tod = SIM.tod(); if (!a.offsite) {
    const target = 52 + (SIM.kpi.culture ?? 60) * .25 + (SIM.weather.rain ? -2 : 0); a.engage += (target - a.engage) * .0035; if (tod > HM(18, 30)) eng(a, -.03); if (m.stress > 40) eng(a, -.02);
    if (a.task && a.task.cat === 'work' && a.task.flow) eng(a, .015);
    if (a.engage < 38 && Math.random() < .002) think(a, 'I’m not feeling it today…');
    a.stepNow = activeStep(a);
    // mean characters occasionally start malicious rumours about people they dislike
    if (a.beh.kind < .35 && Math.random() < .0016 * (1 - a.beh.kind)) { const foe = SIM.agents.filter(o => o !== a).sort((p, q) => rel(a, p).aff - rel(a, q).aff)[0]; if (foe) { const r = newRumor(pick([`${foe.name} is padding their numbers`, `${foe.name} is job-hunting`, `${foe.name} is coasting`]), foe.id, a.id, 'malice', true); emit('gossip', '😈', `${a.name} started a rumour about ${foe.name}`, [a.id], a.pos, { rumor: r.id }); } }
    if (a.beh.ethic > .7 && a.inflate > 0) a.inflate = Math.max(0, a.inflate - .02);
    // inappropriate behaviour: the worse their dials and the higher the CEO's risk appetite, the likelier it is
    if (!a.chat && a.task && a.task.type !== 'chat') { const mr = misconductRisk(a); if (Math.random() < mr * mr * .0022) { const pm = pickMisconduct(a); if (pm) misconduct(a, pm.k, pm.v); } }
  }
  const t = a.task, label = a.offsite ? 'off-site' : t ? t.label.replace(/\s*\(.*\)/, '') : 'idle', cat = a.offsite ? 'sleep' : t ? (t.cat || 'leisure') : 'leisure';
  if (SIM.min % 20 < 1 && !a.offsite) { a.engLog.push([SIM.min, a.engage]); if (a.engLog.length > 120) a.engLog.shift(); }
  const last = a.blocks[a.blocks.length - 1]; const key = cat + '|' + label;
  if (!last || last.key !== key) { if (last) last.e = SIM.min; a.blocks.push({ key, s: SIM.min, e: SIM.min, cat, label, why: t ? t.why : '', notes: [] }); if (a.blocks.length > 220) a.blocks.shift(); } else last.e = SIM.min;
}
// The mission is a real contest: KPIs decay harder as months pass and as we grow, share is zero-sum, and rivals hit back.
let DIFF = 1; try { DIFF = +localStorage.getItem("pt_diff") || 1; } catch (e) { }
const hardness = () => DIFF * (1 + .033 * ((SIM.fin ? SIM.fin.month : 1) - 1) + Math.max(0, SIM.share - 21) * .05);
SIM.stepKPI = function () {
  const hard = hardness(); Object.keys(KPI_DEF).forEach(k => { SIM.kpi[k] = clamp((SIM.kpi[k] ?? 60) - .0049 * hard, 5, 100); });
  const avg = Object.values(SIM.kpi).reduce((s, v) => s + v, 0) / Object.keys(KPI_DEF).length; SIM.avg = avg;
  const onsite = SIM.agents.filter(a => !a.offsite).length;
  const dv = avg - 84, g = dv * (dv > 0 ? .000028 : .000008) * (.4 + Math.min(onsite, 10) / 8) * Math.max(.15, 1 - SIM.share / 42);
  SIM.share = Math.max(1, SIM.share + g * .2);
  const sumC = SIM.comps.reduce((s, c) => s + c.share, 0) || 1;
  SIM.comps.forEach(c => { if (c.base === undefined) c.base = c.share; c.share += (c.base * (1 + .0015 * DIFF * SIM.day()) - c.share) * .00004; c.mom = (c.mom || 0) * .9995; if (g > 0) c.share -= g * .55 * c.share / sumC; const threat = clamp(SIM.share - c.share + 6, 0, 20); c.share = Math.max(3, c.share + .000006 + c.mom * .000002 + threat * .0000012 + (c.share > SIM.share ? .000004 : 0) + (SIM.share > c.share ? (SIM.share - c.share) * (SIM.share - SIM.rival > 3 ? .0000022 : .0000015) : 0)); });
  { const tot = SIM.share + SIM.comps.reduce((s, c) => s + c.share, 0); if (tot > 96) { const f = 96 / tot; SIM.comps.forEach(c => c.share *= f); SIM.share *= f; } }
  SIM.rival = Math.max(...SIM.comps.map(c => c.share)); SIM.rank = 1 + SIM.comps.filter(c => c.share > SIM.share).length;
  // #1 only counts once it is held: 30 days with a clear lead
  const lead = SIM.share - SIM.rival, F = SIM.flags;
  if (lead >= 2) F.hold = (F.hold || 0) + 1 / 1440; else if (lead < 0) { if ((F.hold || 0) > 1) emit('conflict', '📉', `POStown lost the #1 position — the ${Math.floor(F.hold)}-day streak is broken`, [], null, { big: true }); F.hold = 0; } else F.hold = Math.max(0, (F.hold || 0) - .5 / 1440);
  if (lead > 0 && !F.passed) { F.passed = true; emit('work', '🥇', 'POStown has overtaken the leading rival — now hold #1 with a clear lead for 30 days to win', [], null, { big: true }); }
  if (F.hold >= 30 && !F.won) { F.won = true; emit('work', '🏆', 'MISSION COMPLETE: POStown has held #1 for 30 days — the biggest POS platform in the world!', [], null, { big: true }); }
  if (SIM.min % 60 < 1) SIM.shareLog.push([SIM.min, SIM.share]); if (SIM.shareLog.length > 400) SIM.shareLog.shift();
};
function updateWeather() {
  const w = SIM.weather, d = SIM.day();
  if (!w.rain && ((d === 1 && SIM.min >= HM(15, 30) && !SIM.flags.rain1) || (d > 1 && Math.random() < .0016 && SIM.tod() > HM(7) && SIM.tod() < HM(20)))) { w.rain = true; w.until = SIM.min + rnd(50, 110); SIM.flags.rain1 = true; emit('life', '🌧️', 'Rain starts to fall over the business park', [], null); }
  else if (w.rain && SIM.min > w.until) { w.rain = false; emit('life', '🌤️', 'The rain stops', [], null); }
  w.wind = .5 + .5 * Math.sin(SIM.min / 90) + (w.rain ? .6 : 0);
}

function initCars() {
  const taken = new Set(); const slotKey = s => s[0] + ',' + s[1];
  SIM.agents.forEach((a, i) => {
    const d = doorOutside(BUILDINGS[a.def.desk[0]]); let best = null, bd = 1e9;
    CAR_SLOTS.forEach(s => { if (taken.has(slotKey(s))) return; const dd = Math.abs(s[0] - d.tx) + Math.abs(s[1] - d.ty); const k = dd + ((s[0] * 7 + s[1] * 3 + i * 5) % 4) * .6; if (k < bd && dd > 1) { bd = k; best = s; } });
    taken.add(slotKey(best)); a.carSlot = { tx: best[0], ty: best[1] };
    SIM.cars.push({ tx: best[0], ty: best[1], col: i, owner: a.id });
    NAV.blocked[best[1]][best[0]] = true;
  });
  const rnd2 = (() => { let s = 7; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; })();
  CAR_SLOTS.forEach(s => { if (taken.has(slotKey(s)) || rnd2() > .62) return; SIM.cars.push({ tx: s[0], ty: s[1], col: (rnd2() * 8) | 0, owner: null }); NAV.blocked[s[1]][s[0]] = true; });
  SIM.agents.forEach(a => { const c = a.carSlot; let side = null; for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const x = c.tx + dx, y = c.ty + dy; if (x >= 0 && y >= 0 && x < MW && y < MH && !NAV.blocked[y][x] && NAV.grid[y][x] !== 'r') { side = { tx: x, ty: y }; break; } } a.carSide = side || { tx: c.tx, ty: c.ty + 1 }; });
}
function initSim() {
  SIM.lamps = LAMPS.map(l => ({ ...l, broken: false }));
  CHARS.forEach(d => { const a = mkAgent(d); SIM.agents.push(a); SIM.byId[a.id] = a; });
  initCars();
  Object.keys(KPI_DEF).forEach(k => SIM.kpi[k] = KPI_DEF[k].start + rnd(-1.5, 1.5)); SIM.strategies = [];
  SIM.hr = []; SIM.risk = +(localStorage.getItem('pt_risk') ?? .6);
  SIM.comps = COMPS.map(c => ({ ...c, mom: 0, log: [] })); SIM.rival = Math.max(...SIM.comps.map(c => c.share));
  SIM.agents.forEach(a => { SIM.agents.forEach(b => { if (a !== b) rel(a, b); }); });
  newRumor('Titan POS is trying to poach our sales team', null, 'jack', 'seed', true);
  newRumor('The board may approve a major acquisition', null, 'dan', 'seed', false);
  newRumor('A hiring freeze could land next quarter', null, 'helen', 'seed', true);
  SIM.agents.forEach((a, i) => {
    const early = ['ava', 'raj', 'helen', 'mia'].includes(a.id);
    a.plan = planFor(a); a.planDay = 1; a.flags.arrived = early;
    const p = tw(a.carSide.tx, a.carSide.ty); a.pos.x = p.x; a.pos.y = p.y;
    if (early) { a.offsite = false; const sp = deskSpot(a); const q = tw(sp.tx, sp.ty); a.pos.x = q.x; a.pos.y = q.y; a.dir = sp.dir; a.flags.firstCoffee = true; }
    else { a.offsite = true; a.offUntil = SIM.min + 4 + i * 6 + rnd(0, 8); }
  });
  SIM.cat = { x: 0, y: 0, path: [], state: 'sit', until: 0, dir: 'r' }; const p0 = tw(8, 10); SIM.cat.x = p0.x; SIM.cat.y = p0.y;
  SIM.agents.forEach(a => { const t = wt(a.pos.x, a.pos.y); a.locB = (buildingAtTile(t.tx, t.ty) || {}).id || null; });
}

function updateSim(dtReal) {
  if (SIM.paused || SIM.replay) return;
  const everyoneOff = SIM.agents.every(a => a.offsite); SIM.skipping = everyoneOff && SIM.agents.some(a => a.offUntil > SIM.min + 30);
  const dt = dtReal * SIM.speed * (SIM.skipping ? 10 : 1), dm = dt * 2, prevMin = Math.floor(SIM.min);
  SIM.min += dm;
  scheduleIncidents(); const tod = SIM.tod();
  (SIM.flags['inc' + SIM.day()] || []).forEach(i => { if (!i.done && tod >= i.t && tod < HM(17)) { i.done = runIncident(i.kind); if (!i.done && tod > i.t + 60) i.done = true; } });
  [['standup', HM(9, 30)], ['review', HM(15, 30)]].forEach(([k, t]) => { if (tod >= t && tod < t + 20 && !SIM.flags['mt' + k + SIM.day()]) { SIM.flags['mt' + k + SIM.day()] = true; startMeeting(k); } });
  SIM.agents.forEach(a => updateAgent(a, dt, dm));
  updateMeeting(); updateStrategies(); updateSprint();
  scheduleComp(); (SIM.flags['cm' + SIM.day()] || []).forEach(c => { if (!c.done && tod >= c.t && tod < HM(17)) { c.done = runCompMove(c.m); if (!c.done && tod > c.t + 60) c.done = true; } });
  if (tod >= HM(17) && tod < HM(17, 30) && !SIM.flags['lg' + SIM.day()]) { SIM.flags['lg' + SIM.day()] = true; dailyLeague(); }
  SIM.links = []; SIM.agents.forEach(a => { if (a.chat && a.chat.a === a && a.chat.started) SIM.links.push({ a: a.id, b: a.chat.b.id, kind: 'chat' }); else if (a.task && a.task.follow && (a.task.cat === 'god' || a.task.cat === 'incident')) SIM.links.push({ a: a.id, b: a.task.follow, kind: 'follow' }); });
  if (Math.floor(SIM.min) !== prevMin) { SIM.agents.forEach(minuteTick); updateWeather(); snapshot(); SIM.godTasks.forEach(g => g.watch && g.status === 'active' && g.watch()); }
  updateCat(dt);
}
function updateAgent(a, dt, dm) {
  if (a.offsite) { if (SIM.min >= a.offUntil) arrive(a); return; }
  const tl = wt(a.pos.x, a.pos.y); const bb = buildingAtTile(tl.tx, tl.ty); a.locB = bb ? bb.id : null;
  if (a.bubble && SIM.min > a.bubble.until) a.bubble = null;
  if (a.thought && SIM.min > a.thought.until) a.thought = null;
  if (SIM.min > a.thoughtAt) { a.thoughtAt = SIM.min + rnd(60, 140); if (!a.bubble && !a.chat) think(a, thoughtFor(a)); }
  if (a.chat && a.stepNow && a.stepNow.kind === 'meeting' && !a.done[a.stepNow.id]) endChat(a.chat, true);
  if (a.chat && a.chat.a === a) chatUpdate(a.chat);
  if (a.holding && SIM.min > a.holdUntil) a.holding = null;
  a.socialClock = (a.socialClock || 0) + dm; if (a.socialClock > 3) { a.socialClock = 0; socialTick(a); }
  if (!a.task) { pickTask(a); }
  const t = a.task; if (!t) return;
  if (t.ended) { a.task = null; return; }
  if (a.queue.length && (a.queue[0].prio || 2) > (t.prio || 0) && t.type !== 'chat') { a.task = null; a.path = []; return; }
  if ((t.prio || 0) === 0 && a.stepNow && !a.done[a.stepNow.id]) { endTask(a); a.path = []; return; }
  if (t.phase === 'go') {
    let goal = t.spot;
    if (t.follow) { const o = SIM.byId[t.follow]; if (!o || o.offsite) { t.follow = null; return endTask(a); } const ot = wt(o.pos.x, o.pos.y); goal = { tx: ot.tx, ty: ot.ty }; const dd = dist(a, o); if (dd < (t.approach ? 40 : 58)) { a.path = []; a.dir = faceDir(a, o); if (t.type === 'goto') return arriveGoto(a, t); t.phase = 'act'; t.arrived = true; return; } }
    if (goal && (a.pathFor !== goal.tx + ',' + goal.ty || (t.follow && !a.path.length))) repath(a, goal);
    if (t.follow && a.path.length > 1 && Math.random() < dt * 1.5) { const o = SIM.byId[t.follow]; const ot = wt(o.pos.x, o.pos.y); if (a.pathFor !== ot.tx + ',' + ot.ty) repath(a, ot); }
    a.anim = 'walk'; advance(a, dt);
    if (!a.path.length && !t.follow) {
      const c = wt(a.pos.x, a.pos.y);
      if (goal && (c.tx !== goal.tx || c.ty !== goal.ty)) { const p = tw(goal.tx, goal.ty); a.pos.x = p.x; a.pos.y = p.y; }
      if (t.type === 'goto') return arriveGoto(a, t);
      t.arrived = true; beginAct(a);
    }
    return;
  }
  a.v = 0; a.anim = t.anim || 'stand';
  if (t.type === 'chat') { if (t.follow && a.chat && dist(a, SIM.byId[t.follow]) > 60 && !a.chat.started) { t.phase = 'go'; } return; }
  if (t.onTick) t.onTick(dm);
  if (a.task !== t) return;
  if (SIM.min >= t.end && t.type !== 'goto') endTask(a);
}
function updateCat(dt) {
  const c = SIM.cat; if (!c) return;
  if (c.path.length) { const n = c.path[0], tp = tw(n.tx, n.ty), dx = tp.x - c.x, dy = tp.y - c.y, d = Math.hypot(dx, dy), sd = 30 * dt; c.dir = dx > 0 ? 'r' : 'l'; if (sd >= d) { c.x = tp.x; c.y = tp.y; c.path.shift(); if (!c.path.length) { c.state = Math.random() < .5 ? 'sit' : 'sleep'; c.until = SIM.min + rnd(40, 120); } } else { c.x += dx / d * sd; c.y += dy / d * sd; } c.state = c.path.length ? 'walk' : c.state; }
  else if (SIM.min > c.until) { const s = wt(c.x, c.y); const tx = clamp(s.tx + ((Math.random() * 12) | 0) - 6, 1, 38), ty = pick([10, 9, 8, 15, 16, 10]); if (!NAV.blocked[ty][tx]) { const p = findPath(s.tx, s.ty, tx, ty); if (p && p.length) c.path = p; else c.until = SIM.min + 20; } else c.until = SIM.min + 5; }
}
function snapshot() {
  const s = { min: SIM.min, a: {} }; SIM.agents.forEach(a => { s.a[a.id] = { x: a.pos.x, y: a.pos.y, dir: a.dir, anim: a.anim, moving: a.path.length > 0, label: taskLabel(a), bubble: a.bubble ? { text: a.bubble.text, kind: a.bubble.kind, priv: a.bubble.priv, id: a.bubble.id } : null, locB: a.locB, sleeping: false, holding: a.holding, off: a.offsite || a.hidden }; });
  s.cat = { x: SIM.cat.x, y: SIM.cat.y, state: SIM.cat.state, dir: SIM.cat.dir }; SIM.snaps.push(s); if (SIM.snaps.length > 130) SIM.snaps.shift();
}
function taskLabel(a) { if (a.offsite) return 'off-site'; const t = a.task; if (!t) return 'thinking'; if (t.type === 'chat') return a.chat && a.chat.started ? `talking with ${(a.chat.a === a ? a.chat.b : a.chat.a).name}` : (t.follow ? `walking over to ${SIM.byId[t.follow].name}` : t.label); return t.label.replace('{left}', Math.max(0, Math.round(t.end - SIM.min))); }
function interestOf(a) {
  const t = a.task; let s = 0.3; if (a.offsite || !t) return s;
  if (a.chat && a.chat.started) s = { debate: 7, celebrate: 8, escalate: 6, gossip: 6, praise: 4, support: 4, rumorhurt: 6, sync: 3 }[a.chat.topic] || 2.5;
  if (t.cat === 'incident') s = Math.max(s, 9); if (t.cat === 'god') s = Math.max(s, 7); if (t.mt) s = Math.max(s, 2.5); if (t.follow) s = Math.max(s, 3.5); if (t.caption) s += 2; if (a.mood.stress > 40) s += 1.5; if (SIM.meeting && SIM.meeting.started && a.bubble) s += 3;
  return s;
}
