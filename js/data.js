// ---------- Static world data: a three-building business park ----------
const TILE = 32, MW = 40, MH = 24;
const DV = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] };
const HM = (h, m = 0) => h * 60 + m;

// Local coords (lx,ly) are tiles inside the footprint. facing 's' = door on bottom row, 'n' = door on top row.
const DESK_B = [['wdesk', 2, 2], ['wdesk', 4, 2], ['wdesk', 6, 2], ['wdesk', 2, 5], ['wdesk', 4, 5], ['wdesk', 6, 5]];
const DESK_SPOTS = { d1: [2, 3, 'u'], d2: [4, 3, 'u'], d3: [6, 3, 'u'], d4: [2, 4, 'd'], d5: [4, 4, 'd'], d6: [6, 4, 'd'],
  d7: [7, 3, 'u'], d8: [1, 4, 'd'], v1: [3, 3, 'l'], v2: [5, 3, 'l'], v3: [7, 3, 'l'], v4: [3, 4, 'l'], v5: [5, 4, 'l'], v6: [7, 4, 'l'], coffee: [1, 2, 'u'], stand: [5, 1, 'd'], idle: [4, 1, 'd'], lounge: [1, 3, 'r'] };
const BUILDINGS = {
  hq: {
    id: 'hq', name: 'Customer & Support HQ', short: 'Customer & Support', kind: 'office', x: 11, y: 1, w: 10, h: 7, facing: 's', door: 4, sign: 'CUSTOMER & SUPPORT',
    pal: { roof: '#6d747e', wall: '#e4e0d6', trim: '#4a5260', floor: '#8a95a8', floor2: '#7d889c', accent: '#2f9aa8' },
    obst: [[1,1],[2,2],[3,2],[4,2],[6,2],[8,2],[6,5],[8,5],[8,1],[1,5],[2,5],[3,5],[5,5]],
    spots: { d1: [6,3,'u'], d2: [8,3,'u'], d3: [6,4,'d'], d4: [8,4,'d'], v1: [7,3,'l'], v2: [7,3,'r'], v3: [7,4,'l'], v4: [7,4,'r'],
      b1: [2,1,'d'], b2: [3,1,'d'], b3: [4,1,'d'], b4: [2,3,'u'], b5: [3,3,'u'], b6: [4,3,'u'], b7: [5,2,'l'], b8: [5,3,'l'],
      d5: [3,4,'d'], d6: [5,4,'d'], coffee: [1,2,'u'], sofa1: [1,5,'u'], sofa2: [2,5,'u'], idle: [4,4,'d'], stand: [5,4,'d'], x1: [2,4,'u'], x2: [3,4,'u'] },
    furn: [['coffee',1,1],['mtable',2,2,3],['wdesk',6,2],['wdesk',8,2],['wdesk',6,5,0,{up:1}],['wdesk',8,5,0,{up:1}],['wdesk',3,5,0,{up:1}],['wdesk',5,5,0,{up:1}],['plant',8,1],['sofa',1,5,2],['offwall',0,0,10,{hq:1}],['rug',2,3,0,{}]]
  },
  eng: {
    id: 'eng', name: 'Tech & Product', short: 'Tech & Product', kind: 'office', x: 22, y: 16, w: 9, h: 7, facing: 'n', door: 4, sign: 'TECH & PRODUCT',
    pal: { roof: '#6f777f', wall: '#dfe3e2', trim: '#3d4a6a', floor: '#8795ad', floor2: '#7a89a2', accent: '#6c8fe0' },
    obst: [[1,1],[2,2],[4,2],[6,2],[2,5],[4,5],[6,5],[7,5],[7,1],[7,2],[1,5]],
    spots: Object.assign({}, DESK_SPOTS),
    furn: [['coffee',1,1],['wdesk',2,2],['wdesk',4,2],['wdesk',6,2],['wdesk',2,5,0,{up:1}],['wdesk',4,5,0,{up:1}],['wdesk',6,5,0,{up:1}],['rack',7,5],['plant',7,1],['wdesk',7,2],['wdesk',1,5,0,{up:1}]]
  },
  sales: {
    id: 'sales', name: 'Sales & Marketing', short: 'Sales & Marketing', kind: 'office', x: 3, y: 11, w: 9, h: 7, facing: 'n', door: 4, sign: 'SALES & MARKETING',
    pal: { roof: '#686f79', wall: '#e6e0d4', trim: '#5a3d5e', floor: '#98889f', floor2: '#8a7a92', accent: '#e8734a' },
    obst: [[1,1],[2,2],[4,2],[6,2],[2,5],[4,5],[6,5],[7,5],[7,1],[7,2],[1,5]],
    spots: Object.assign({}, DESK_SPOTS),
    furn: [['coffee',1,1],['wdesk',2,2],['wdesk',4,2],['wdesk',6,2],['wdesk',2,5,0,{up:1}],['wdesk',4,5,0,{up:1}],['wdesk',6,5,0,{up:1}],['bigscreen',6,5,0,{hide:1}],['plant',7,1],['wdesk',7,2],['wdesk',1,5,0,{up:1}]]
  }
};
BUILDINGS.sales.furn[7] = ['plant', 7, 5];
const BLIST = Object.values(BUILDINGS);

const BENCHES = [{ id: 'bench1', tx: 28, ty: 8 }, { id: 'bench2', tx: 9, ty: 9 }, { id: 'bench3', tx: 17, ty: 21 }];
const FOUNTAIN = { tx: -5, ty: -5, spots: {} };
const BOARD = { tx: 17, ty: 8, spot: [17, 9, 'u'] };   // company news board outside HQ
const LAMPS = [{ tx: 9, ty: 8 }, { tx: 19, ty: 10 }, { tx: 13, ty: 10 }, { tx: 28, ty: 13 }, { tx: 20, ty: 18 }, { tx: 29, ty: 15 }, { tx: 7, ty: 19 }];
const TREES = [
  [9,1,0],[22,1,1],[23,3,0],[8,5,2],[9,3,1],[22,6,0],[0,1,1],[39,1,1],[32,2,0],[35,4,1],[30,6,2],[38,8,0],
  [1,9,0],[0,13,1],[1,19,2],[2,21,0],[9,20,1],[11,19,0],[12,21,1],[19,22,0],[20,14,1],[13,18,2],[16,19,0],
  [33,19,1],[36,21,0],[38,17,2],[33,22,1],[37,12,0],[20,2,2],[31,9,1],[7,9,0],[11,9,2],[21,9,1]
];
const FLOWERS = [[10,8],[21,8],[22,8],[9,10],[12,18],[2,18],[21,15],[31,15],[32,20]];
const PARK_BOUNDS = { x1: 0, x2: 0, y1: 0, y2: 0 };

// Cars: [tx,ty,color,owner?]
const CAR_COLS = ['#c94a4a', '#3f6fb8', '#e8e8ee', '#2c2f38', '#7a8088', '#e0c040', '#4a9a6a', '#b0b4bc'];
const CAR_SLOTS = [];
(function () {
  // HQ forecourt (row 9), east car park, left car park, south-east car park
  for (let x = 10; x <= 23; x++) if (x !== 14 && x !== 17 && x !== 9) CAR_SLOTS.push([x, 9]);
  for (let y = 2; y <= 6; y++) { CAR_SLOTS.push([21, y]); CAR_SLOTS.push([22, y]); }
  for (let y = 11; y <= 16; y++) for (const x of [13, 14, 16, 17]) CAR_SLOTS.push([x, y]);
  for (let x = 28; x <= 38; x++) { if (x !== 26) { CAR_SLOTS.push([x, 12]); CAR_SLOTS.push([x, 13]); } }
  for (let y = 16; y <= 21; y++) for (const x of [34, 35, 37, 38]) CAR_SLOTS.push([x, y]);
})();
function roadCenter(y) { return 25; }

// ---------- Tile grid ----------
function buildGrid() {
  const g = [];
  for (let y = 0; y < MH; y++) { g.push([]); for (let x = 0; x < MW; x++) g[y].push('g'); }
  // car parks
  const fill = (x1, y1, x2, y2, t) => { for (let y = y1; y <= y2; y++) for (let x = x1; x <= x2; x++) if (g[y] && g[y][x] !== undefined) g[y][x] = t; };
  fill(9, 8, 23, 9, 'k'); fill(21, 1, 23, 7, 'k'); fill(12, 11, 18, 17, 'k'); fill(27, 11, 39, 14, 'k'); fill(33, 15, 39, 22, 'k');
  // High Street: straight north-south road ending in a plaza at the Tech & Product door
  for (let y = 0; y <= 13; y++) for (let x = 24; x <= 26; x++) g[y][x] = 'r';
  // footpaths between buildings
  const path = (x1, y1, x2, y2) => { for (let y = Math.min(y1, y2); y <= Math.max(y1, y2); y++) for (let x = Math.min(x1, x2); x <= Math.max(x1, x2); x++) if (g[y][x] !== 'r') g[y][x] = 's'; };
  BLIST.forEach(b => { const d = doorOutside(b); path(d.tx - 1, d.ty, d.tx + 1, d.ty); });
  path(14, 8, 14, 10); path(6, 10, 23, 10); path(27, 0, 27, 10); path(23, 11, 23, 13); fill(23, 14, 27, 15, 'p');
  // crosswalk marks handled in art
  return g;
}
function doorTile(b) { return { tx: b.x + b.door, ty: b.facing === 's' ? b.y + b.h - 1 : b.y }; }
function doorOutside(b) { return { tx: b.x + b.door, ty: b.facing === 's' ? b.y + b.h : b.y - 1 }; }
function tw(tx, ty) { return { x: tx * TILE + 16, y: ty * TILE + 24 }; }
function wt(x, y) { return { tx: Math.floor(x / TILE), ty: Math.floor((y - 8) / TILE) }; }

// ---------- The leadership team ----------
// kpi: the company metric this person moves. desk: building + spot
const CHARS = [
  { id: 'ava', name: 'Ava', role: 'COO', full: 'Chief Operating Officer', desk: ['hq', 'd1'], kpi: 'strategy', beh: { ethic: .9, kind: .8 }, focus: 'Execution: turning the CEO’s strategy into delivery against the forecast',
    look: { skin: '#e0a27a', hair: '#2a1a14', hs: 'long', top: '#2e3a6a', top2: '#222c52', pants: '#22222e', acc: ['tie'], tie: '#e8c24a', ring: '#ffd24a' },
    traits: { soc: .85, drive: .95, calm: .7, curious: .7 }, color: '#ffd24a', bio: 'Runs the business day to day for you, the CEO. Chairs the stand-up, chases every action and hates meetings that could be a message.' },
  { id: 'raj', name: 'Raj', role: 'CTO', full: 'Chief Technology Officer', desk: ['eng', 'd1'], kpi: 'platform', beh: { ethic: .8, kind: .5 }, focus: 'Platform reliability, payments scale and engineering speed',
    look: { skin: '#b9774e', hair: '#17141c', hs: 'short', top: '#6a6f7a', top2: '#555a64', pants: '#2c2c3a', acc: ['glasses'], ring: '#7ab0ff' },
    traits: { soc: .45, drive: .8, calm: .75, curious: .9 }, color: '#7ab0ff', bio: 'Keeps the platform up and the tech debt down. Happiest pairing with engineers or staring at a latency graph.' },
  { id: 'mia', name: 'Mia', role: 'CPO', full: 'Chief Product Officer', desk: ['eng', 'd3'], kpi: 'product', beh: { ethic: .8, kind: .8 }, focus: 'Product roadmap, merchant needs and shipping what wins markets',
    look: { skin: '#f0c7a0', hair: '#c0583a', hs: 'bun', top: '#2f9aa8', top2: '#257886', pants: '#33384f', acc: [], ring: '#5fd8c8' },
    traits: { soc: .75, drive: .85, calm: .6, curious: .95 }, color: '#5fd8c8', bio: 'Obsessed with what merchants actually need. Her roadmap has three horizons and a lot of sticky notes.' },
  { id: 'dan', name: 'Dan', role: 'CFO', full: 'Chief Financial Officer', desk: ['hq', 'd2'], kpi: 'cash', beh: { ethic: .85, kind: .5 }, focus: 'The numbers: revenue vs forecast, margin and cash performance',
    look: { skin: '#e6b48e', hair: '#9a9aa4', hs: 'short', top: '#dfe6f2', top2: '#b8c2d4', pants: '#2a2a34', acc: ['glasses', 'tie'], tie: '#a83a3a', ring: '#8fe08a' },
    traits: { soc: .5, drive: .8, calm: .85, curious: .55 }, color: '#8fe08a', bio: 'Lives in the numbers. Wants every pound of growth to be profitable growth, and says so politely.' },
  { id: 'zoe', name: 'Zoe', role: 'CMO', full: 'Chief Marketing Officer', desk: ['sales', 'd3'], kpi: 'brand', beh: { ethic: .6, kind: .8 }, focus: 'Lead generation: filling the funnel with qualified merchant leads',
    look: { skin: '#c68a62', hair: '#e05a9a', hs: 'bob', top: '#c04a8a', top2: '#9a3a70', pants: '#2c2c44', acc: [], ring: '#ff7ac0' },
    traits: { soc: .9, drive: .85, calm: .55, curious: .8 }, color: '#ff7ac0', bio: 'Wants every high street in the world to know the name. Brainstorms out loud and loves a launch.' },
  { id: 'omar', name: 'Omar', role: 'Customer Officer', full: 'Chief Customer Officer', desk: ['hq', 'd4'], kpi: 'nps', beh: { ethic: .85, kind: .9 }, focus: 'Retention: addressing churn and keeping every merchant live',
    look: { skin: '#a8683f', hair: '#1a1a1a', hs: 'short', top: '#3f8a5a', top2: '#2f6a44', pants: '#2a3030', acc: ['tie'], tie: '#e8d24a', ring: '#7be07a' },
    traits: { soc: .85, drive: .7, calm: .8, curious: .6 }, color: '#7be07a', bio: 'Answers the phone when merchants are upset. If NPS dips, he already knows why.' },
  { id: 'helen', name: 'Helen', role: 'HR Director', full: 'Chief People Officer', desk: ['hq', 'd3'], kpi: 'culture', beh: { ethic: .9, kind: .95 }, focus: 'Engagement, hiring the best talent and a culture that scales',
    look: { skin: '#f4d2b4', hair: '#d8c070', hs: 'long', top: '#8a5fd0', top2: '#6c46aa', pants: '#2c2c44', acc: [], ring: '#b896ff' },
    traits: { soc: .95, drive: .7, calm: .85, curious: .65 }, color: '#b896ff', bio: 'Checks in on people before problems. Believes engagement is the leading indicator for everything else.' },
  { id: 'jack', name: 'Jack', role: 'Sales Director', full: 'Sales Director', desk: ['sales', 'd1'], kpi: 'pipeline', beh: { ethic: .55, kind: .55 }, focus: 'Gross sales: hitting the monthly sales number against forecast',
    look: { skin: '#e8b890', hair: '#5a3a22', hs: 'short', top: '#e0873a', top2: '#b86a28', pants: '#2a2a3c', acc: ['tie'], tie: '#ffffff', ring: '#ffa860' },
    traits: { soc: .95, drive: .95, calm: .5, curious: .45 }, color: '#ffa860', bio: 'Rings the sales bell loudest. Treats Titan POS as a personal challenge.' }
];
const CHAR_BY_ID = Object.fromEntries(CHARS.map(c => [c.id, c]));
// Every KPI is scored as "% of forecast achieved" (100 = on forecast). `start` comes from the
// Illustrative starting values (no real company data).
const KPI_DEF = {
  strategy: { label: 'Execution vs plan', icon: '🧭', col: '#ffd24a', start: 82, src: 'illustrative' },
  platform: { label: 'Payments revenue vs forecast', icon: '🛠️', col: '#7ab0ff', start: 90, src: 'illustrative' },
  product: { label: 'Embedded finance vs forecast', icon: '📦', col: '#5fd8c8', start: 84, src: 'illustrative' },
  cash: { label: 'Total revenue vs forecast', icon: '💷', col: '#8fe08a', start: 80, src: 'illustrative' },
  brand: { label: 'Leads vs forecast', icon: '📣', col: '#ff7ac0', start: 90, src: 'illustrative' },
  nps: { label: 'Retention (churn) vs forecast', icon: '🔁', col: '#7be07a', start: 78, src: 'illustrative' },
  culture: { label: 'People & culture', icon: '🤝', col: '#b896ff', start: 75, src: 'illustrative' },
  pipeline: { label: 'Gross sales vs forecast', icon: '📈', col: '#ffa860', start: 45, src: 'illustrative' }
};
// Illustrative forecast check shown in the KPIs tab.
const FORECAST = { sheet: 'Illustrative monthly forecast', lines: [
  ['Products (hardware)', 'Month 1', -42.0], ['Recurring', 'Month 1', -12.0], ['Payments', 'Month 1', -6.0], ['Embedded Finance', 'Month 1', -9.0]], note: 'All figures are made up for the game.' };

// ---------- Market & competitors ----------
const COMPS = [
  { id: 'titan', name: 'Titan POS', share: 14.7, col: '#ff7a7a', style: 'discounts hard and poaches talent', icon: '🦈' },
  { id: 'nimbus', name: 'Nimbus Pay', share: 8.8, col: '#ffb86a', style: 'payments-first, aggressive on rates', icon: '☁️' },
  { id: 'bright', name: 'Brightline', share: 6.7, col: '#c28aff', style: 'hospitality specialist with sticky merchants', icon: '🌟' },
  { id: 'stackr', name: 'Stackr', share: 4.3, col: '#6ad0ff', style: 'developer-friendly SaaS with a cheap app marketplace', icon: '🧱' },
  { id: 'pocket', name: 'PocketTill', share: 3.6, col: '#9be26a', style: 'free mobile POS that wins micro-merchants', icon: '📱' },
  { id: 'orbit', name: 'Orbit Retail', share: 3.2, col: '#ffd86a', style: 'enterprise omnichannel suite with a huge sales force', icon: '🪐' },
  { id: 'flux', name: 'Flux', share: 1.1, col: '#ff6ad0', style: 'VC-funded disruptor growing at breakneck speed', icon: '⚡' }
];
// Competitor moves: who they hit, how hard, who responds (pair = [lead, partner]) and what the counter is about.
const COMP_MOVES = [
  { c: 'titan', t: 'slashed hardware prices by 30%', hit: { pipeline: -6, cash: -2 }, pair: ['jack', 'dan'], topic: 'whether to match Titan POS pricing', topicType: 'debate' },
  { c: 'titan', t: 'poached a senior sales rep', hit: { pipeline: -4, culture: -3 }, pair: ['helen', 'jack'], topic: 'retaining the sales team', topicType: 'sync' },
  { c: 'nimbus', t: 'launched instant settlement for merchants', hit: { platform: -4, product: -3 }, pair: ['mia', 'raj'], topic: 'answering Nimbus Pay’s instant settlement', topicType: 'sync' },
  { c: 'nimbus', t: 'undercut card payment rates', hit: { cash: -4, platform: -2 }, pair: ['dan', 'raj'], topic: 'protecting payment margin against Nimbus Pay', topicType: 'debate' },
  { c: 'bright', t: 'signed a national hospitality chain', hit: { nps: -3, brand: -2 }, pair: ['omar', 'zoe'], topic: 'winning back hospitality merchants from Brightline', topicType: 'sync' },
  { c: 'bright', t: 'launched a big lead-gen campaign', hit: { brand: -4, pipeline: -2 }, pair: ['zoe', 'jack'], topic: 'out-bidding Brightline for leads', topicType: 'sync' },
  { c: 'stackr', t: 'opened its app marketplace to 500 developers', hit: { platform: -4, product: -3 }, pair: ['raj', 'mia'], topic: 'answering Stackr’s app marketplace', topicType: 'sync' },
  { c: 'stackr', t: 'offered free migration from legacy tills', hit: { pipeline: -4, nps: -2 }, pair: ['jack', 'omar'], topic: 'stopping Stackr’s free-migration offer', topicType: 'debate' },
  { c: 'pocket', t: 'made its mobile POS free for new merchants', hit: { pipeline: -5, brand: -2 }, pair: ['zoe', 'dan'], topic: 'competing with PocketTill’s free tier', topicType: 'debate' },
  { c: 'pocket', t: 'went viral with a social-media merchant campaign', hit: { brand: -5 }, pair: ['zoe', 'ava'], topic: 'countering PocketTill’s viral campaign', topicType: 'sync' },
  { c: 'orbit', t: 'won a 2,000-store retail rollout', hit: { pipeline: -5, strategy: -2 }, pair: ['jack', 'ava'], topic: 'the enterprise gap against Orbit Retail', topicType: 'debate' },
  { c: 'orbit', t: 'bundled hardware, payments and inventory in one contract', hit: { cash: -3, product: -3 }, pair: ['mia', 'dan'], topic: 'matching Orbit Retail’s bundle', topicType: 'sync' },
  { c: 'flux', t: 'raised a huge funding round and is hiring fast', hit: { culture: -3, pipeline: -3 }, pair: ['helen', 'ava'], topic: 'defending talent against Flux', topicType: 'sync' },
  { c: 'flux', t: 'launched a slick all-in-one app with zero fees', hit: { product: -4, nps: -3 }, pair: ['mia', 'omar'], topic: 'answering Flux’s zero-fee launch', topicType: 'debate' }
];

// ---------- Depth of work: multi-step projects per role ----------
// step = [label, minutes, partnerId?]. A step with a partner means walking over to that colleague to work it through.
const PROJECTS = {
  ava: [{ name: 'Operating plan to forecast', kpi: 'strategy', gain: 5, steps: [['collating owner updates', 40], ['aligning with Dan on the numbers', 0, 'dan'], ['rewriting the plan', 45], ['briefing the CEO', 30]] },
        { name: 'Cross-team blockers sweep', kpi: 'strategy', gain: 4, steps: [['listing blockers', 35], ['unblocking engineering with Raj', 0, 'raj'], ['unblocking sales with Jack', 0, 'jack'], ['closing the action log', 30]] }],
  raj: [{ name: 'Payments latency reduction', kpi: 'platform', gain: 5, steps: [['profiling slow endpoints', 50], ['prioritising with Mia', 0, 'mia'], ['shipping the fix', 55], ['monitoring the rollout', 35]] },
        { name: 'Capacity plan for 10× volume', kpi: 'platform', gain: 4, steps: [['load-testing the stack', 55], ['costing infrastructure with Dan', 0, 'dan'], ['writing the capacity plan', 45]] }],
  mia: [{ name: 'Onboarding flow redesign', kpi: 'product', gain: 5, steps: [['mapping merchant drop-off', 45], ['reviewing with Omar', 0, 'omar'], ['writing the spec', 50], ['sign-off with Raj', 0, 'raj']] },
        { name: 'Embedded finance roadmap', kpi: 'product', gain: 5, steps: [['sizing the opportunity', 45], ['pricing check with Dan', 0, 'dan'], ['building the roadmap', 50]] }],
  dan: [{ name: 'Forecast variance bridge', kpi: 'cash', gain: 5, steps: [['pulling actuals vs forecast', 45], ['interrogating hardware variance with Jack', 0, 'jack'], ['rebuilding the forecast', 50], ['writing the CEO commentary', 35]] },
        { name: 'Margin improvement plan', kpi: 'cash', gain: 4, steps: [['analysing cost lines', 45], ['challenging marketing spend with Zoe', 0, 'zoe'], ['modelling scenarios', 50]] }],
  zoe: [{ name: 'Lead-gen sprint', kpi: 'brand', gain: 5, steps: [['planning channels', 40], ['agreeing lead quality with Jack', 0, 'jack'], ['launching campaigns', 45], ['optimising cost per lead', 40]] },
        { name: 'Counter-messaging vs competitors', kpi: 'brand', gain: 4, steps: [['analysing competitor claims', 40], ['pressure-testing with Omar', 0, 'omar'], ['producing the assets', 45]] }],
  omar: [{ name: 'At-risk merchant rescue', kpi: 'nps', gain: 6, steps: [['scoring churn risk', 45], ['agreeing save offers with Dan', 0, 'dan'], ['calling the top-50 merchants', 55], ['logging save outcomes', 30]] },
         { name: 'First-90-days programme', kpi: 'nps', gain: 5, steps: [['analysing early churn', 45], ['co-designing with Mia', 0, 'mia'], ['rolling out the playbooks', 50]] }],
  helen: [{ name: 'Hiring plan for growth', kpi: 'culture', gain: 5, steps: [['mapping skill gaps', 40], ['budget check with Dan', 0, 'dan'], ['running interviews', 55]] },
          { name: 'Engagement action plan', kpi: 'culture', gain: 5, steps: [['reading the survey', 40], ['coaching leaders with Ava', 0, 'ava'], ['launching recognition', 45]] }],
  jack: [{ name: 'Chain-account push', kpi: 'pipeline', gain: 6, steps: [['building the target list', 40], ['getting qualified leads from Zoe', 0, 'zoe'], ['running demos', 55], ['negotiating terms', 45]] },
         { name: 'Hardware sales recovery', kpi: 'pipeline', gain: 6, steps: [['diagnosing the shortfall', 40], ['pricing options with Dan', 0, 'dan'], ['calling hot leads', 55]] }]
};
// Fixed daily rituals per role (the structure of their job day)
const RITUALS = {
  ava: { s: HM(11), e: HM(11, 50), label: 'running the weekly operating review', why: 'Checking every owner’s actions against the plan.' },
  raj: { s: HM(11), e: HM(11, 45), label: 'in the architecture review', why: 'Reviewing design decisions that affect reliability.' },
  mia: { s: HM(14), e: HM(14, 50), label: 'running the roadmap prioritisation workshop', why: 'Deciding what ships next and what waits.' },
  dan: { s: HM(11), e: HM(11, 50), label: 'building the daily actuals vs forecast report', why: 'The numbers go to the CEO every day.' },
  zoe: { s: HM(10, 45), e: HM(11, 30), label: 'reviewing campaign and lead performance', why: 'Cost per lead and lead quality, channel by channel.' },
  omar: { s: HM(14, 30), e: HM(15, 15), label: 'on the at-risk merchant call block', why: 'Calling merchants flagged as likely to churn.' },
  helen: { s: HM(14), e: HM(14, 50), label: 'doing the team 1:1 round', why: 'Checking in on engagement across the leadership team.' },
  jack: { s: HM(14), e: HM(14, 45), label: 'on the pipeline call block', why: 'Working the hottest leads before the monthly close.' }
};
const SHORT = { ava: 'COO', raj: 'CTO', mia: 'CPO', dan: 'CFO', zoe: 'CMO', omar: 'CCO', helen: 'HR', jack: 'Sales' };
// Natural peer rivals
const RIVALS = { jack: 'zoe', zoe: 'jack', dan: 'raj', raj: 'dan', omar: 'jack', mia: 'raj', helen: 'dan', ava: 'mia' };

// ---------- Org: hiring pool, salaries and the P&L model ----------
const SH0 = 3.5;   // POStown starts as a small challenger
const SALARY = { ava: 126, raj: 138, mia: 126, dan: 132, zoe: 114, omar: 105, helen: 99, jack: 102 };   // £k a year (assumed)
const MAX_STAFF = 20;
// Each template defines a hireable role and registers the same role knowledge the founding team has.
const HIRE_ROLES = {
  sales_exec: { role: 'Sales Executive', short: 'SE', full: 'Sales Executive', kpi: 'pipeline', b: 'sales', sal: 62, mood: { soc: .9, drive: .85 }, lead: 'jack', focus: 'Closing hardware and software deals against the monthly number',
    work: ['working a lead list', 'running a product demo prep', 'chasing a proposal', 'updating the pipeline'], lines: ['My pipeline is warm — I need a better demo kit.', 'Two proposals out this week, fingers crossed.', 'Give me the leads and I will close them.'],
    projects: [{ name: 'Inbound lead blitz', kpi: 'pipeline', gain: 3, steps: [['working the lead list', 45], ['asking Marketing for lead quality', 0, 'zoe'], ['running demos', 50]] }, { name: 'Renewal upsell drive', kpi: 'pipeline', gain: 3, steps: [['finding upsell accounts', 40], ['pricing with Finance', 0, 'dan'], ['calling decision makers', 50]] }],
    ritual: { s: HM(14), e: HM(14, 40), label: 'on the outbound call block', why: 'Cold and warm calls to hit the sales number.' } },
  acct_mgr: { role: 'Account Manager', short: 'AM', full: 'Account Manager', kpi: 'nps', b: 'hq', sal: 58, mood: { soc: .9, drive: .7 }, lead: 'omar', focus: 'Keeping merchants live and happy: reducing churn account by account',
    work: ['reviewing at-risk accounts', 'calling merchants', 'preparing a renewal pack', 'logging a save'], lines: ['Three merchants are wobbling; I am on them today.', 'Early-life accounts churn most — I am calling them first.', 'A phone call saves more than an email.'],
    projects: [{ name: 'Merchant health calls', kpi: 'nps', gain: 3, steps: [['scoring account health', 40], ['reviewing with the Customer Officer', 0, 'omar'], ['calling at-risk merchants', 50]] }, { name: 'Renewal save plan', kpi: 'nps', gain: 3, steps: [['analysing renewals due', 40], ['offer check with Finance', 0, 'dan'], ['closing renewals', 45]] }],
    ritual: { s: HM(10, 30), e: HM(11, 10), label: 'on the daily account health huddle', why: 'Checking who is about to churn.' } },
  mkt_mgr: { role: 'Marketing Manager', short: 'MM', full: 'Marketing Manager', kpi: 'brand', b: 'sales', sal: 64, mood: { soc: .8, drive: .8 }, lead: 'zoe', focus: 'Generating qualified leads: campaigns, channels and cost per lead',
    work: ['building a campaign brief', 'analysing channel performance', 'writing landing page copy', 'optimising ad spend'], lines: ['Cost per lead is falling on search; I am shifting budget.', 'The webinar is converting well.', 'Sales told me which leads are real — I am tuning to that.'],
    projects: [{ name: 'Paid search overhaul', kpi: 'brand', gain: 3, steps: [['auditing keywords', 40], ['agreeing targets with the CMO', 0, 'zoe'], ['launching new campaigns', 45]] }, { name: 'Webinar series', kpi: 'brand', gain: 3, steps: [['planning the series', 40], ['co-hosting with Sales', 0, 'jack'], ['promoting and running it', 45]] }],
    ritual: { s: HM(11), e: HM(11, 40), label: 'checking campaign dashboards', why: 'Leads, spend and cost per lead.' } },
  eng_lead: { role: 'Engineering Lead', short: 'EL', full: 'Engineering Lead', kpi: 'platform', b: 'eng', sal: 105, mood: { soc: .5, drive: .8 }, lead: 'raj', focus: 'Shipping reliable payments and platform code',
    work: ['reviewing pull requests', 'tuning a slow query', 'pairing on a bug fix', 'planning a release'], lines: ['Releases are smoother since the pipeline rewrite.', 'We have a gnarly migration in flight.', 'Tests first, then ship.'],
    projects: [{ name: 'Settlement pipeline rewrite', kpi: 'platform', gain: 3, steps: [['designing the new flow', 45], ['checking scope with the CTO', 0, 'raj'], ['building and testing', 55]] }, { name: 'Reliability sprint', kpi: 'platform', gain: 3, steps: [['triaging incidents', 40], ['agreeing priorities with Product', 0, 'mia'], ['shipping the fixes', 50]] }],
    ritual: { s: HM(10), e: HM(10, 30), label: 'in the engineering stand-up', why: 'Engineering sync on blockers and releases.' } },
  pm: { role: 'Product Manager', short: 'PM', full: 'Product Manager', kpi: 'product', b: 'eng', sal: 88, mood: { soc: .75, drive: .8 }, lead: 'mia', focus: 'Turning merchant needs into shipped product',
    work: ['writing a user story', 'reviewing designs', 'interviewing a merchant', 'grooming the backlog'], lines: ['Merchants keep asking for faster onboarding.', 'The spec is almost final.', 'I am cutting scope to hit the date.'],
    projects: [{ name: 'Merchant onboarding v2', kpi: 'product', gain: 3, steps: [['mapping the journey', 40], ['aligning with the CPO', 0, 'mia'], ['writing the spec', 45]] }, { name: 'Embedded finance pilot', kpi: 'product', gain: 3, steps: [['sizing the pilot', 40], ['checking risk with Finance', 0, 'dan'], ['launching to 20 merchants', 50]] }],
    ritual: { s: HM(13, 30), e: HM(14), label: 'in backlog grooming', why: 'Deciding what the team builds next.' } },
  fin_analyst: { role: 'Finance Analyst', short: 'FA', full: 'Finance Analyst', kpi: 'cash', b: 'hq', sal: 58, mood: { soc: .5, drive: .75 }, lead: 'dan', focus: 'Reconciling the numbers: actuals vs forecast, margin and cash',
    work: ['reconciling the ledger', 'updating the forecast model', 'chasing an invoice', 'building a variance table'], lines: ['The bridge ties to the ledger now.', 'Hardware margin is the pressure point.', 'I found a £40k accrual error.'],
    projects: [{ name: 'Daily flash automation', kpi: 'cash', gain: 3, steps: [['pulling the source data', 40], ['agreeing logic with the CFO', 0, 'dan'], ['automating the report', 50]] }, { name: 'Cost line review', kpi: 'cash', gain: 3, steps: [['analysing cost lines', 40], ['challenging Marketing spend', 0, 'zoe'], ['writing recommendations', 40]] }],
    ritual: { s: HM(10, 30), e: HM(11, 10), label: 'building the daily revenue report', why: 'The numbers go to the CEO every day.' } },
  recruiter: { role: 'Talent Partner', short: 'TP', full: 'Talent Partner', kpi: 'culture', b: 'hq', sal: 62, mood: { soc: .95, drive: .7 }, lead: 'helen', focus: 'Finding great people and keeping teams engaged',
    work: ['screening CVs', 'running an interview', 'planning onboarding', 'reading the engagement survey'], lines: ['The shortlist for sales is strong.', 'Onboarding is the moment of truth.', 'People leave managers, not companies.'],
    projects: [{ name: 'Graduate hiring drive', kpi: 'culture', gain: 3, steps: [['sourcing candidates', 40], ['agreeing the budget with Finance', 0, 'dan'], ['running assessment day', 50]] }, { name: 'Onboarding refresh', kpi: 'culture', gain: 3, steps: [['reviewing feedback', 40], ['co-designing with HR', 0, 'helen'], ['piloting the new onboarding', 45]] }],
    ritual: { s: HM(11, 30), e: HM(12, 10), label: 'on candidate interviews', why: 'Screening talent for the growth plan.' } },
  ops_mgr: { role: 'Operations Manager', short: 'OM', full: 'Operations Manager', kpi: 'strategy', b: 'hq', sal: 78, mood: { soc: .7, drive: .85 }, lead: 'ava', focus: 'Making execution happen: owners, deadlines and unblocking',
    work: ['chasing action owners', 'updating the plan tracker', 'unblocking a team', 'preparing the weekly review'], lines: ['Eleven actions are overdue — I am nudging owners.', 'The plan tracker is green except two items.', 'Who owns that?'],
    projects: [{ name: 'Action tracker rollout', kpi: 'strategy', gain: 3, steps: [['designing the tracker', 40], ['agreeing with the COO', 0, 'ava'], ['rolling it out', 45]] }, { name: 'Process bottleneck review', kpi: 'strategy', gain: 3, steps: [['mapping the process', 40], ['checking with Engineering', 0, 'raj'], ['fixing the biggest bottleneck', 50]] }],
    ritual: { s: HM(10, 30), e: HM(11, 10), label: 'running the action review', why: 'Closing actions from the stand-up.' } }
};
const FIRST_NAMES = ['Priya', 'Tom', 'Aisha', 'Leo', 'Maya', 'Ben', 'Sofia', 'Kofi', 'Grace', 'Luca', 'Nina', 'Sam', 'Yara', 'Felix', 'Ivy', 'Marco', 'Ella', 'Idris', 'Chloe', 'Arjun', 'Freya', 'Tariq', 'Hana', 'Oscar', 'Zara', 'Jonah', 'Mei', 'Rory', 'Dina', 'Kai', 'Esme', 'Nico', 'Amara', 'Theo', 'Lena', 'Rafi'];
// Illustrative monthly forecast (£k). All figures are invented for the game.
const FIN = {
  lines: { hw: { label: 'Hardware (Products)', fc: 200, cogs: .72, kpi: 'pipeline', col: '#ffa860' }, rec: { label: 'Recurring (software)', fc: 440, cogs: .14, kpi: 'product', col: '#7be07a' },
    pay: { label: 'Payments', fc: 350, cogs: .62, kpi: 'platform', col: '#7ab0ff' }, ef: { label: 'Embedded Finance', fc: 75, cogs: .38, kpi: 'product', col: '#5fd8c8' } },
  wider: 148, mkt: 100, tech: 112, ga: 45, oth: 27, oncost: 1.25, cash0: 1400, month: 30 * 1440, period: 1440
};
