// ===== Street stories: a shuffled deck of encounters with random outcomes and follow-ups days later =====
// ---------- extra pictures ----------
Object.assign(MO_DRAW, {
  van(c, t) { moSky(c, '#6a8ad0', '#e8b890'); moPx(c, 0, 72, MO_W, 28, '#3a3448'); for (let i = 0; i < 14; i++) moPx(c, ((i * 22 - t * 2) % 308 + 308) % 308 - 30, 86, 12, 2, '#ffd24a');
    [16, 70, 190].forEach((x, i) => { moPx(c, x, 40 + i * 4, 34, 32 - i * 4, '#4a4a6a'); moPx(c, x + 6, 48 + i * 4, 6, 6, '#ffd86a'); });
    const x = Math.min(96, -60 + t * 3), b = x < 96 ? Math.floor(t / 3) % 2 : 0; moPx(c, x, 52 + b, 44, 24, '#2fb8a4'); moPx(c, x + 44, 60 + b, 18, 16, '#2fb8a4'); moPx(c, x + 48, 63 + b, 10, 7, '#bfe8ff'); moText(c, 'POStown', x + 22, 63 + b, '#fff'); [x + 8, x + 48].forEach(w => { moPx(c, w, 74, 10, 10, '#111'); moPx(c, w + 3, 77, 4, 4, '#888'); }); },
  storm(c, t) { moSky(c, '#0c1024', '#2a2f4a'); if (t % 90 < 3 || (t + 7) % 140 < 3) moPx(c, 0, 0, MO_W, MO_H, '#ffffff66');
    for (let i = 0; i < 4; i++) { const x = 16 + i * 58; moPx(c, x, 40, 44, 44, '#232844'); const lit = i === 2 || t % 120 > 80; moPx(c, x + 8, 52, 28, 20, lit ? '#ffe9a8' : '#10142a'); if (lit) moTill(c, x + 13, 56, true, t); }
    moPx(c, 0, 84, MO_W, 16, '#171a2e'); for (let i = 0; i < 60; i++) moPx(c, (i * 41 + t * 3) % MO_W, (i * 23 + t * 7) % MO_H, 1, 6, '#9fc3ff88'); },
  market(c, t) { moSky(c, '#7ab0e8', '#e8d8b0'); moPx(c, 0, 80, MO_W, 20, '#8a7a68');
    [['#d8584a', 14], ['#3f8a5a', 90], ['#8a5fd0', 166]].forEach(([col, x], i) => { moPx(c, x, 46, 3, 36, '#5a4030'); moPx(c, x + 57, 46, 3, 36, '#5a4030'); for (let k = 0; k < 6; k++) moPx(c, x + k * 10, 34, 10, 14, k % 2 ? '#fff6e6' : col); moPx(c, x, 66, 60, 14, '#b8855a'); moMan(c, x + 30, 68, { top: col, hair: ['#17141c', '#d8c070', '#c0583a'][i] }); moTill(c, x + 40, 55, i !== 2, t); });
    [0, 1, 2, 3].forEach(i => moMan(c, ((t * (1 + i % 2) + i * 70) % 280) - 20, 97, { top: ['#2f9aa8', '#c04a8a', '#e0873a', '#2e3a6a'][i], hair: '#2a1a14' }, t / 6)); },
  hacker(c, t) { moPx(c, 0, 0, MO_W, MO_H, '#08101c'); for (let i = 0; i < 26; i++) for (let k = 0; k < 4; k++) moText(c, (i * k + Math.floor(t / 6)) % 2 ? '1' : '0', 6 + i * 9, (k * 26 + t * (1 + i % 3)) % MO_H, `rgba(123,224,160,${.15 + (i % 4) * .08})`);
    moPx(c, 90, 52, 60, 36, '#1a1a24'); moPx(c, 94, 56, 52, 26, Math.floor(t / 15) % 2 ? '#3a0a12' : '#1a0a12'); moText(c, '!', 120, 69, '#ff5a5a', 18); moPx(c, 80, 88, 80, 5, '#33384f'); },
  news(c, t) { moPx(c, 0, 0, MO_W, MO_H, '#3a3360'); const y = Math.max(8, 110 - t * 4); moPx(c, 52, y, 136, 90, '#f4eedc'); moText(c, 'THE TILL TRIBUNE', 120, y + 10, '#1a1420', 10); moPx(c, 60, y + 18, 120, 2, '#1a1420'); moPx(c, 60, y + 26, 54, 36, '#8a86a0'); moMan(c, 87, y + 60, { top: '#2fb8a4', hair: '#2a1a14' }); for (let i = 0; i < 8; i++) moPx(c, 120, y + 28 + i * 7, 60 - (i * 13) % 22, 3, '#6a6478'); for (let i = 0; i < 3; i++) moPx(c, 60, y + 68 + i * 6, 110, 3, '#6a6478'); },
  dog(c, t) { MO_DRAW.office(c, 200, { look: { top: '#2f9aa8', hair: '#c0583a' }, name: '' }); const x = 100 + Math.sin(t / 25) * 50, f = Math.floor(t / 6) % 2; moPx(c, x, 84, 16, 8, '#c68a40'); moPx(c, x + 13, 78, 8, 8, '#c68a40'); moPx(c, x + 13, 76, 3, 4, '#8a5a2a'); moPx(c, x + 18, 80, 2, 2, '#111'); moPx(c, x + 1 + f, 92, 2, 4, '#8a5a2a'); moPx(c, x + 12 - f, 92, 2, 4, '#8a5a2a'); moPx(c, x - 3, 80 + f * 2, 3, 6, '#c68a40'); },
  night(c, t) { MO_DRAW.lab(c, t, { done: false }); moPx(c, 0, 0, MO_W, MO_H, '#0a0a2a55'); moPx(c, 214, 8, 10, 10, '#ffe9a8'); for (let i = 0; i < 4; i++) moText(c, 'z', 200 + i * 7, 30 - ((t / 3 + i * 9) % 20), '#fff', 7 + i); }
});

// ---------- effects, shared by every story ----------
const STH = {
  cust: n => bonusCust(n / merchants()), cash: n => { SIM.fin.cash += n; }, pay: (n, l) => finOneOff(l || 'Story', n), k: (k, v) => kpiAdd(k, v), conf: v => { SIM.gov.conf = clamp(SIM.gov.conf + v, 0, 100); },
  sales: (v, d, n) => addMod('push', v, d, '📖', n, v > 1 ? 'good' : 'bad'), churn: (v, d, n) => addMod('churn', v, d, '📖', n, v < 0 ? 'good' : 'bad'), price: (v, d, n) => addMod('arpu', v, d, '📖', n, v > 1 ? 'good' : 'bad'),
  team: v => allAgents(a => eng(a, v)), tired: v => allAgents(a => mood(a, 'stress', v)),
  shop: n => moAddShop(n, pick(['#d8584a', '#3f6fb8', '#3f8a5a', '#e0a030', '#8a5fd0', '#c85a9a'])), unshop: n => moRemoveShop(n)
};
const ST_NAMES = ['Amara', 'Bilal', 'Carys', 'Dmitri', 'Elena', 'Femi', 'Greta', 'Hamish', 'Inés', 'Jago', 'Kofi', 'Lotte', 'Mateo', 'Nadia', 'Orla', 'Pavel', 'Rhea', 'Seth', 'Tamsin', 'Umar', 'Vik', 'Wren', 'Yusuf', 'Zosia'];
const ST_SHOPS = ['Crumb & Co', 'The Daily Grind', 'Bloom Room', 'Spoke & Chain', 'Little Lantern', 'Salt & Vinegar', 'The Snip', 'Vinyl Cave', 'Green Fork', 'Brass Monkey', 'Pickle Barrel', 'Moth & Thread', 'The Pantry', 'Scoop Dreams', 'Nail It', 'Harbour Fish', 'Page Turner', 'Hop Shop', 'Kettle & Cat', 'Rye Humour'];

// ---------- the deck ----------
// r = list of [weight, what happens, effect, follow-up [id, minDays, maxDays]]
const ST = (id, art, k, t, x, o) => ({ id, art, k, t, x, o });
const ST_DECK = [
  ST('baker', 'shop', 'A favour asked', '{s} can’t pay this month', '{n} has run {s} for nine years. A broken oven ate the savings and the POStown bill is due.', [
    { l: 'Waive three months', h: 'Costs a little. People remember.', c: 8, r: [[1, '{n} cries on the phone, then tells the whole street.', () => { STH.k('brand', 2); STH.k('nps', 2); }, ['baker2', 4, 9]]] },
    { l: 'Offer a payment plan', h: 'Fair to both', r: [[2, '{n} takes it, gratefully enough.', () => STH.k('nps', 1), ['baker2', 5, 10]], [1, '{n} shuts up shop anyway.', () => STH.cust(-15)]] },
    { l: 'Rules are rules', h: 'Protect the margin', r: [[2, '{n} pays late and says nothing.', () => STH.cash(2)], [1, '{n} posts about it. It spreads.', () => { STH.k('brand', -4); STH.cust(-30); }]] }]),
  ST('market', 'market', 'Out in town', 'Saturday market wants a sponsor', 'The traders’ market runs every week and half the stallholders still take cash in a biscuit tin.', [
    { l: 'Sponsor the whole market', h: 'A real splash', c: 30, r: [[3, 'Forty stallholders try the card reader. Many keep it.', () => { STH.cust(190); STH.k('brand', 3); STH.shop('Market Stalls'); }, ['market2', 5, 9]], [1, 'It rains. Mostly you sponsored puddles.', () => STH.k('brand', 1)]] },
    { l: 'Send one person with a reader', h: 'Cheap and friendly', c: 5, r: [[1, 'A few stalls sign up over coffee.', () => STH.cust(60)], [1, 'Lovely chat, no sales.', () => STH.k('nps', 1)]] },
    { l: 'Skip it', h: 'Save the money', r: [[1, 'Another till company takes the banner spot.', () => STH.k('brand', -1)]] }]),
  ST('storm', 'storm', 'Weather warning', 'A storm is taking the broadband down', 'Half the high street will lose its connection tonight. Friday takings are on the line.', [
    { l: 'Phone every merchant about offline mode', h: 'The whole team, all evening', r: [[1, 'Tills keep ringing in the dark. Word gets round.', () => { STH.k('nps', 4); STH.churn(-.5, 8, 'Storm heroes'); STH.tired(8); }, ['storm2', 3, 6]]] },
    { l: 'Send a text and hope', h: 'Low effort', r: [[2, 'Most manage. Some do not read texts.', () => STH.k('platform', -1)], [1, 'Queues out of the door. Angry calls till midnight.', () => { STH.k('nps', -4); STH.churn(.4, 6, 'Storm night'); }]] },
    { l: 'Loan out mobile routers', h: 'Costs money, looks brilliant', c: 25, r: [[1, 'A van full of routers saves Friday night.', () => { STH.k('brand', 4); STH.k('platform', 2); STH.cust(70); }]] }]),
  ST('hack', 'hacker', 'Security', 'Someone is probing your payment servers', 'An alert at 2am. It might be a bored teenager. It might not.', [
    { l: 'Take payments offline for an hour', h: 'Safe, annoying', r: [[1, 'Nothing is taken. A few merchants grumble.', () => { STH.k('nps', -1); STH.k('platform', 3); }]] },
    { l: 'Hire a response firm', h: 'Expensive peace of mind', c: 35, r: [[1, 'They close the hole before breakfast.', () => { STH.k('platform', 4); STH.conf(2); }]] },
    { l: 'Watch and wait', h: 'Gamble', r: [[3, 'They get bored and leave.', () => STH.k('platform', 1)], [1, 'They get in. It is a long week.', () => { STH.pay(60, 'Breach clean-up'); STH.k('brand', -5); STH.conf(-5); }, ['hack2', 2, 5]]] }]),
  ST('dog', 'dog', 'Office life', 'A dog has joined the company', 'Nobody will say who let it in. It is asleep on the finance desk.', [
    { l: 'It can stay', h: 'Morale', r: [[3, 'Productivity dips, smiles rise.', () => STH.team(4), ['dog2', 4, 12]], [1, 'It eats a contract.', () => { STH.team(2); STH.cash(-6); }]] },
    { l: 'Find the owner', h: 'Do the right thing', r: [[1, 'The owner runs a pet shop. You know what happens next.', () => { STH.cust(45); STH.shop('Waggy Tails'); }]] }]),
  ST('journalist', 'news', 'The press', 'The Till Tribune is writing about you', '“Is POStown the real thing?” A reporter wants a quote by five o’clock.', [
    { l: 'Tell the honest story', h: 'Warts and all', r: [[2, 'A warm, human piece. Phones ring.', () => { STH.k('brand', 6); STH.sales(1.08, 5, 'Good press'); }], [1, 'They lead with the warts.', () => STH.k('brand', -2)]] },
    { l: 'Buy a big advert beside it', h: 'Control the page', c: 30, r: [[1, 'Hard to miss. Some call it showing off.', () => { STH.k('brand', 4); STH.k('pipeline', 3); }]] },
    { l: 'No comment', h: 'Say nothing', r: [[1, 'The piece is short and slightly suspicious.', () => STH.k('brand', -1)]] }]),
  ST('delivery', 'van', 'Logistics', 'A lorry of card readers is stuck at the port', 'Three hundred merchants were promised next-day set-up.', [
    { l: 'Drive down and fetch them', h: 'A team road trip', r: [[3, 'Back by midnight with kit and stories.', () => { STH.team(3); STH.tired(5); STH.k('nps', 2); }], [1, 'The van breaks down. So does morale.', () => { STH.team(-4); STH.cash(-5); }]] },
    { l: 'Pay for air freight', h: 'Fast and dear', c: 40, r: [[1, 'Delivered on time. Dan winces.', () => STH.k('nps', 3)]] },
    { l: 'Apologise and wait', h: 'Free', r: [[1, 'A week of “where is my reader?”', () => { STH.k('nps', -3); STH.cust(-25); }]] }]),
  ST('copycat', 'villain', 'Rival move', '{rival} is copying your adverts', 'Same colours, same slogan, one word changed. Your word.', [
    { l: 'Mock them, kindly', h: 'Risky and fun', r: [[2, 'The town laughs with you.', () => { STH.k('brand', 5); STH.cust(60); }], [1, 'It looks petty.', () => STH.k('brand', -3)]] },
    { l: 'Send the lawyers', h: 'Proper', c: 20, r: [[1, 'The adverts vanish. So does a bit of goodwill.', () => { STH.k('brand', 1); STH.conf(2); }]] },
    { l: 'Ignore it and ship something new', h: 'Stay ahead', r: [[1, 'The team likes this answer.', () => { STH.k('product', 3); STH.team(2); }]] }]),
  ST('chain', 'board', 'Big opportunity', 'A forty-shop chain wants a meeting', 'The operations director, {n}, has fifteen minutes and a very hard stare.', [
    { l: 'Promise the features they ask for', h: 'Big win if you can deliver', r: [[1, '{n} shakes your hand. The clock is running.', () => { STH.cust(220); STH.tired(6); }, ['chain2', 5, 9]]] },
    { l: 'Show only what works today', h: 'Honest', r: [[1, '{n} likes that and starts with a few sites.', () => { STH.cust(90); STH.shop('Chain Store'); }], [1, '{n} goes with someone who promised more.', () => STH.k('strategy', 2)]] },
    { l: 'Offer a launch discount', h: 'Volume over margin', r: [[1, 'Signed, at a price Dan will mention for weeks.', () => { STH.cust(180); STH.price(.97, 10, 'Chain discount'); }]] }]),
  ST('student', 'office', 'A knock at the door', 'A student wants to work for free', '{n}, nineteen, has built a till app in a bedroom and would like to show you.', [
    { l: 'Take them on, paid', h: 'Do it properly', c: 12, r: [[3, '{n} is very good indeed.', () => { STH.k('product', 3); STH.team(2); }, ['student2', 6, 12]], [1, '{n} mostly makes tea. Excellent tea.', () => STH.team(3)]] },
    { l: 'Give advice and a mug', h: 'Kind', r: [[1, '{n} leaves happy.', () => STH.k('culture', 1), ['student3', 10, 18]]] }]),
  ST('review', 'news', 'Online', 'A one-star review is going round', '“The till froze and ate my lunch rush.” It has four thousand likes.', [
    { l: 'Ring them yourself', h: 'Your own time', r: [[3, 'They edit it to five stars and write an essay about you.', () => { STH.k('brand', 4); STH.k('nps', 3); }], [1, 'They record the call.', () => STH.k('brand', -3)]] },
    { l: 'Fix the bug publicly', h: 'Engineering shows its work', c: 15, r: [[1, 'Developers everywhere approve. Merchants too.', () => { STH.k('platform', 4); STH.k('brand', 2); }]] },
    { l: 'Let it blow over', h: 'It usually does', r: [[1, 'Quiet by Friday.', () => STH.k('brand', -1)], [1, 'It does not blow over.', () => { STH.k('brand', -5); STH.cust(-40); }]] }]),
  ST('investor', 'money', 'Money on the table', 'A stranger offers cash over lunch', '{n} sold a chip shop empire and wants “a little slice of something with tills”.', [
    { l: 'Take £250k for 3%', h: 'Cash now, smaller slice', r: [[1, '{n} pays by Friday and phones you daily.', () => { STH.cash(250); SIM.gov.own = +(SIM.gov.own * .97).toFixed(1); }, ['investor2', 5, 10]]] },
    { l: 'Ask for advice instead', h: 'Free wisdom', r: [[1, 'Two hours on margins. Surprisingly good.', () => { STH.k('strategy', 4); STH.conf(2); }]] }]),
  ST('allnighter', 'night', 'Late one', 'The developers want to stay all night', '“We can crack the sync bug. We need pizza and nobody to talk to us.”', [
    { l: 'Buy the pizza', h: 'Trust them', c: 3, r: [[3, 'Cracked at 4am. Legends.', () => { STH.k('platform', 5); STH.k('product', 2); STH.tired(6); }], [1, 'They invent two new bugs.', () => { STH.k('platform', -2); STH.tired(8); }]] },
    { l: 'Send them home', h: 'Look after people', r: [[1, 'Rested and quietly grateful.', () => { STH.team(3); STH.k('culture', 2); }]] }]),
  ST('school', 'party', 'Community', 'The primary school wants a tuck shop till', '{n}, the head, has a budget of exactly nothing.', [
    { l: 'Donate the whole kit', h: 'Goodwill', c: 4, r: [[1, 'Thirty parents own businesses. You meet all of them.', () => { STH.cust(55); STH.k('brand', 3); STH.shop('Tuck Shop'); }]] },
    { l: 'Offer a school visit instead', h: 'Time, not money', r: [[1, 'A child asks what churn is. Nobody copes.', () => { STH.k('culture', 2); STH.team(2); }]] }]),
  ST('fees', 'money', 'Partners', 'Your card processor is raising fees', 'They say it is industry-wide. They also sound nervous.', [
    { l: 'Pass it on to merchants', h: 'Margin safe, merchants cross', r: [[1, 'A wave of grumbling, then acceptance.', () => { STH.price(1.04, 12, 'Fee pass-through'); STH.churn(.3, 8, 'Fee complaints'); }]] },
    { l: 'Absorb it', h: 'Merchants love you, Dan does not', c: 30, r: [[1, 'You tell merchants. They notice.', () => { STH.k('nps', 4); STH.churn(-.3, 10, 'Price promise'); }]] },
    { l: 'Shop around', h: 'Might get a better deal', r: [[1, 'A rival processor undercuts them nicely.', () => { STH.k('cash', 4); STH.cash(40); }], [1, 'Migration is a mess.', () => { STH.k('platform', -3); STH.tired(6); }]] }]),
  ST('poach', 'office', 'People', 'Your team lead got a very nice email', 'A recruiter is offering “a fridge of free drinks and unlimited holiday”.', [
    { l: 'Match it with a team reward', h: 'Spend on people', c: 25, r: [[1, 'Everyone deletes their emails, loudly.', () => { STH.team(6); STH.k('culture', 3); }]] },
    { l: 'Remind them why you started', h: 'A speech in the car park', r: [[2, 'It lands. Somebody claps.', () => STH.team(4)], [1, 'It is a long speech.', () => STH.team(-3)]] }]),
  ST('festival', 'market', 'Weekend', 'A food festival needs tills by Friday', 'Sixty stalls, no broadband, one field.', [
    { l: 'Take it on', h: 'Show off offline mode', c: 15, r: [[2, 'Flawless. The queues fly.', () => { STH.cust(150); STH.k('brand', 4); }], [1, 'The generator fails. You are blamed for the generator.', () => { STH.k('brand', -3); STH.cust(30); }]] },
    { l: 'Decline', h: 'Not worth the risk', r: [[1, 'A quiet weekend for once.', () => STH.tired(-8)]] }]),
  ST('landlord', 'board', 'Premises', 'Your landlord fancies a chat', 'The office rent is “due a gentle review”.', [
    { l: 'Haggle hard', h: 'Nothing to lose?', r: [[1, 'You win a rent holiday.', () => STH.cash(35)], [1, 'He wins. He has done this before.', () => STH.cash(-25)]] },
    { l: 'Trade free tills for his other shops', h: 'Clever', r: [[1, 'He owns six shops. Six tills. Same rent.', () => { STH.cust(40); STH.k('strategy', 2); STH.shop('Landlord’s Deli'); }]] }]),
  ST('cafe', 'shop', 'Old memories', 'Your old family café is up to let', 'The sign still has your name under the paint.', [
    { l: 'Take it on as a test shop', h: 'Run your own till for real', c: 45, r: [[1, 'The lights are on again. Every bug you find there, you fix first.', () => { STH.k('product', 5); STH.k('brand', 3); STH.team(4); STH.shop('The Family Café'); }, ['cafe2', 6, 12]]] },
    { l: 'Walk past', h: 'Some things are over', r: [[1, 'You stand there longer than you meant to.', () => STH.k('strategy', 2)]] }])
];
// follow-ups only appear because of something you chose
const ST_NEXT = [
  ST('baker2', 'shop', 'Remember {n}?', '{s} is queueing round the block', 'The oven works. {n} has a proposition.', [
    { l: 'Feature {s} in your adverts', h: 'A real story', c: 10, r: [[1, 'People love a comeback.', () => { STH.k('brand', 6); STH.cust(90); STH.shop('{s}'); }]] },
    { l: 'Just buy the cakes', h: 'For the office', c: 1, r: [[1, 'The team has never been happier.', () => { STH.team(5); STH.shop('{s}'); }]] }]),
  ST('market2', 'market', 'Follow-up', 'The traders want a deal of their own', 'The market association will move every member over, at a group rate.', [
    { l: 'Agree the group rate', h: 'Lots of customers, a little thinner', r: [[1, 'Signed on the back of a crate.', () => { STH.cust(240); STH.price(.98, 14, 'Market rate'); }]] },
    { l: 'Hold your price', h: 'Keep the margin', r: [[1, 'About half come anyway.', () => STH.cust(100)], [1, 'They go quiet.', () => STH.k('strategy', 1)]] }]),
  ST('storm2', 'news', 'Follow-up', 'The radio wants to talk about the storm', '“The till company that rang everyone.” They want you on at eight.', [
    { l: 'Go on air', h: 'Free publicity', r: [[3, 'You are charming. Who knew.', () => { STH.k('brand', 6); STH.cust(120); }], [1, 'You say “um” forty times.', () => STH.k('brand', 1)]] },
    { l: 'Send a merchant instead', h: 'Let them say it', r: [[1, 'Far more convincing than you.', () => { STH.k('brand', 4); STH.k('nps', 2); }]] }]),
  ST('hack2', 'hacker', 'Aftermath', 'Merchants are asking what happened', 'You can tell them everything, or the short version.', [
    { l: 'Publish the full account', h: 'Own it', r: [[1, 'Honesty buys back a lot of trust.', () => { STH.k('brand', 4); STH.k('nps', 3); }]] },
    { l: 'Keep it short', h: 'Least said', r: [[1, 'Quiet, for now.', () => STH.k('brand', 0)], [1, 'The full story leaks.', () => { STH.k('brand', -6); STH.cust(-60); }]] }]),
  ST('dog2', 'dog', 'Office life', 'The dog is on the website', 'Someone photographed it wearing a lanyard. Sign-ups have opinions.', [
    { l: 'Make it the mascot', h: 'Why not', c: 6, r: [[1, 'Shop owners ask for the dog stickers by name.', () => { STH.k('brand', 7); STH.team(4); }]] },
    { l: 'This is a serious company', h: 'Take it down', r: [[1, 'The dog looks at you for a long time.', () => STH.team(-3)]] }]),
  ST('chain2', 'board', 'The deadline', '{n} wants those features now', 'You promised. The team looks at its shoes.', [
    { l: 'Crunch and deliver', h: 'Hard on people', r: [[2, 'Delivered. {n} rolls you out to every site.', () => { STH.cust(260); STH.tired(16); STH.shop('Chain Store'); }], [1, 'Late and buggy.', () => { STH.cust(-90); STH.tired(16); STH.k('brand', -3); }]] },
    { l: 'Come clean and re-plan', h: 'Less now, trust later', r: [[1, '{n} respects it and gives you a month.', () => { STH.cust(80); STH.k('culture', 3); }]] },
    { l: 'Pay contractors', h: 'Buy your way out', c: 60, r: [[1, 'It ships on the day.', () => { STH.cust(230); STH.shop('Chain Store'); }]] }]),
  ST('student2', 'lab', 'Follow-up', '{n} has built something', 'It is called “Quick Refunds” and it is better than yours.', [
    { l: 'Ship it and give {n} the credit', h: 'Fair', r: [[1, 'Merchants love it. {n} glows.', () => { STH.k('product', 5); STH.k('culture', 4); }]] },
    { l: 'Polish it quietly first', h: 'Safer', r: [[1, 'A solid release, a slightly sad student.', () => { STH.k('product', 3); STH.k('platform', 2); STH.team(-2); }]] }]),
  ST('student3', 'villain', 'Follow-up', '{n} works for {rival} now', 'They sent a postcard. It says “thanks for the mug”.', [
    { l: 'Wish them well', h: 'Gracious', r: [[1, '{n} tips you off about a merchant who is unhappy.', () => STH.cust(70)], [1, 'Nothing more is heard.', () => STH.k('culture', 1)]] },
    { l: 'Hire them back', h: 'With a proper salary', c: 30, r: [[1, 'Back by Monday, with ideas.', () => { STH.k('product', 4); STH.team(2); }]] }]),
  ST('investor2', 'money', 'Follow-up', '{n} would like a board seat', 'The daily phone calls now have an agenda.', [
    { l: 'Give them a seat', h: 'More cash, more opinions', r: [[1, 'Another £150k and a lot of anecdotes.', () => { STH.cash(150); STH.conf(-3); }]] },
    { l: 'Decline with flowers', h: 'Stay in charge', r: [[2, '{n} takes it well.', () => STH.conf(3)], [1, '{n} takes it badly, in public.', () => STH.k('brand', -2)]] }]),
  ST('cafe2', 'shop', 'Back home', 'The café has a queue', 'Someone who remembers your family has left a note at the till.', [
    { l: 'Read it to the whole team', h: 'Why you do this', r: [[1, 'Nobody says anything for a while. Then they get to work.', () => { STH.team(8); STH.k('culture', 5); }]] },
    { l: 'Invite the traders round', h: 'An open evening', c: 8, r: [[1, 'Half the street signs up over scones.', () => { STH.cust(160); STH.k('brand', 4); }]] }])
];

// ---------- running them ----------
const STS = () => { const b = SIM.biz; return b.tales || (b.tales = { next: SIM.day() + 1 + Math.floor(Math.random() * 2), deck: [], queue: [], count: 0 }); };
const stGap = () => SIM.day() + 2 + Math.floor(Math.random() * 3);
const stShuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const stFill = (s, ctx) => s.replace(/\{n\}/g, ctx.n).replace(/\{s\}/g, ctx.s).replace(/\{rival\}/g, ctx.rival);
const stCtx = () => ({ n: pick(ST_NAMES), s: pick(ST_SHOPS), rival: (SIM.comps.length ? pick(SIM.comps).name : 'Titan POS') });
function stShot() { return { cash: SIM.fin.cash, cust: merchants(), conf: SIM.gov.conf, k: Object.assign({}, SIM.kpi), mods: (SIM.biz.mods || []).slice(), shops: moShops().length }; }
function stChips(a, b) {
  const out = [], add = (v, txt) => out.push(`<span class="st-chip ${v > 0 ? 'up' : 'dn'}">${txt}</span>`), dc = Math.round(b.cash - a.cash), dm = Math.round(b.cust - a.cust);
  if (dc) add(dc, `${dc > 0 ? '+' : '−'}£${Math.abs(dc)}k`); if (dm) add(dm, `${dm > 0 ? '+' : ''}${dm} customers`);
  Object.keys(b.k).forEach(k => { const d = Math.round(b.k[k] - a.k[k]); if (d && k !== 'cash') add(d, `${KPI_DEF[k] ? KPI_DEF[k].label : k} ${d > 0 ? '+' : ''}${d}`); });
  const cf = Math.round(b.conf - a.conf); if (cf) add(cf, `Board ${cf > 0 ? '+' : ''}${cf}`);
  (SIM.biz.mods || []).filter(m => !a.mods.includes(m)).forEach(m => add((m.k === 'churn' ? -m.v : m.v - 1) || 1, `${m.label}`)); if (b.shops > a.shops) add(1, '🏪 New shop in town');
  return out.length ? `<div class="st-chips">${out.join('')}</div>` : '';
}
function stShow(card, ctx) {
  const F = s => stFill(s, ctx), M = moment(card.art, { sign: ctx.s.toUpperCase().slice(0, 16), c: '#b86a28', look: { top: '#3f8a5a', hair: '#c0583a', long: true }, phase: 'idle', done: false });
  const opts = card.o.map(o => { const poor = o.c && SIM.fin.cash < o.c + 200; return { l: F(o.l), h: `${o.c ? '£' + o.c + 'k · ' : ''}${poor ? 'not enough cash' : o.h}`, ghost: poor, run: () => { if (poor) return; choose(o); } }; });
  if (opts.every(o => o.ghost)) opts.push({ l: 'Not this time', h: 'Free', run: () => M.close() });
  M.say({ kicker: F(card.k), title: F(card.t), text: F(card.x), btns: opts });
  function choose(o) {
    const tot = o.r.reduce((s, x) => s + x[0], 0); let roll = Math.random() * tot, res = o.r.find(x => (roll -= x[0]) < 0) || o.r[0];
    const before = stShot(), _shop = STH.shop; STH.shop = n => _shop(F(n));
    try { if (o.c) STH.pay(o.c, F(card.t)); res[2](); } catch (e) { console.warn('story', card.id, e); } finally { STH.shop = _shop; }
    const after = stShot(), S = STS(); if (res[3]) S.queue.push({ id: res[3][0], day: SIM.day() + res[3][1] + Math.floor(Math.random() * (res[3][2] - res[3][1] + 1)), ctx });
    const good = (after.cust - before.cust) + (after.cash - before.cash) / 2 + (after.conf - before.conf) >= 0; sfx(good ? 'coin' : 'blip'); if (after.shops > before.shops) confetti(16);
    headline('📖', `${F(card.t)}: ${F(res[1])}`, false);
    const shop = after.shops > before.shops ? moShops()[moShops().length - 1] : null;
    M.say({ kicker: 'What happened', title: F(card.t), text: F(res[1]), extra: stChips(before, after) + (res[3] ? '<p class="st-more">📌 This isn’t over.</p>' : ''),
      btns: (shop ? [{ l: '🗺 See the shop in town', run: m => m.close(() => moShowShop(shop)) }] : []).concat([{ l: 'Back to the town', ghost: !!shop, run: m => m.close() }]) });
  }
}
function stTick() {
  if (window.QA || moBusy() || SIM.over) return; const p = document.getElementById('pop'); if (p && !p.hidden) return; const S = STS(), d = SIM.day(), P = PG(); if (P.fresh || d < S.next) return;
  if (SIM.selected || document.getElementById('ixn')?.style.display === 'block') return;
  let card = null, ctx = null; const i = S.queue.findIndex(q => q.day <= d);
  if (i >= 0) { const q = S.queue.splice(i, 1)[0]; card = ST_NEXT.find(c => c.id === q.id); ctx = q.ctx; }
  if (!card) { card = typeof stDraw === 'function' ? stDraw(S) : pick(ST_DECK); ctx = stCtx(); }
  S.next = stGap(); if (!card) return; S.count++; stShow(card, ctx);
}
setInterval(() => { try { if (SIM.biz && SIM.biz.teamDone) stTick(); } catch (e) { console.warn('stories', e); } }, 900);

{ const st = document.createElement('style'); st.textContent = `.st-chips{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 12px}.st-chip{padding:4px 10px;border-radius:999px;font-weight:600;font-size:12px;animation:stPop .35s cubic-bezier(.2,.9,.3,1.6) backwards}.st-chip.up{background:rgba(123,224,122,.18);color:#9cf09a}.st-chip.dn{background:rgba(255,138,122,.18);color:#ffab9e}
.st-chip:nth-child(2){animation-delay:.1s}.st-chip:nth-child(3){animation-delay:.2s}.st-chip:nth-child(4){animation-delay:.3s}.st-chip:nth-child(n+5){animation-delay:.4s}@keyframes stPop{from{opacity:0;transform:scale(.5)}}.st-more{color:#ffd86a;font-size:12.5px}`; document.head.appendChild(st); }
