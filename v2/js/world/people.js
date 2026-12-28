// PT.people: town walkers, reps in company colours, and the keeper behind each counter (lifted from art-final).
(function (PT) {
  'use strict';
  const C = PT.pal.C, OWN = PT.pal.OWN, TEAM = PT.pal.TEAM, P = PT.prim, I = PT.icons, TAU = P.TAU;
  const { box, disc, oval, line, ink, shade } = P;

  // Town walker, feet at x,y. About 17px tall at s=1. look = {coat, skin, hair, bag}. step -1..1 swings the legs.
  function person(c, x, y, s, look, step) {
    oval(c, x + 2 * s, y, 5.4 * s, 2 * s, ink(0.22));
    const leg = shade(look.coat, 0.55);
    line(c, [x - 1.6 * s, y - 5 * s, x - 1.6 * s - step * 2.2 * s, y - 0.9 * s], leg, 2.3 * s);
    line(c, [x + 1.6 * s, y - 5 * s, x + 1.6 * s + step * 2.2 * s, y - 0.9 * s], leg, 2.3 * s);
    box(c, x - 4.4 * s, y - 12.6 * s, 8.8 * s, 8.6 * s, 3.6 * s, look.coat, ink(0.45), 0.8);
    box(c, x - 3.4 * s, y - 11.8 * s, 2.4 * s, 7 * s, 1.2 * s, 'rgba(255,255,255,0.18)');
    disc(c, x, y - 15.8 * s, 3.9 * s, look.skin, ink(0.4), 0.7);
    c.beginPath(); c.arc(x, y - 16.4 * s, 4.1 * s, Math.PI * 0.96, Math.PI * 2.04); c.closePath(); c.fillStyle = look.hair; c.fill();
    if (look.bag) box(c, x + 3.6 * s, y - 7.4 * s, 5.2 * s, 4.4 * s, 1 * s, look.bag);
  }
  // A rep wears the company colour and its emblem, and carries a case.
  function rep(c, x, y, s, owner, step) {
    person(c, x, y, s, { coat: OWN[owner].c, skin: C.skin[0], hair: C.hair[0], bag: C.ink }, step);
    disc(c, x + 0.4 * s, y - 8.6 * s, 2.9 * s, C.paper);
    I.emblem(c, owner, x + 0.4 * s, y - 8.6 * s, 2 * s, OWN[owner].c, C.paper);
  }
  // One of your four, in their own colour.
  function staff(c, x, y, s, who, step) {
    const i = ['jack', 'omar', 'mia', 'dan'].indexOf(who);
    person(c, x, y, s, { coat: TEAM[who] || C.you, skin: C.skin[[0, 2, 1, 0][i < 0 ? 0 : i]],
      hair: C.hair[[2, 0, 0, 1][i < 0 ? 0 : i]], bag: who === 'omar' ? C.sun : null }, step);
  }
  // Shop keeper behind a counter. x,y = head centre, r = head radius. mood: 1 glad, -1 glum
  function keeper(c, x, y, r, look, mood) {
    box(c, x - r * 1.7, y + r * 0.85, r * 3.4, r * 2.6, r * 1.2, look.shirt);
    box(c, x - r * 0.75, y + r * 1.5, r * 1.5, r * 2, r * 0.4, C.paper);
    if (look.long) {
      oval(c, x - r * 0.95, y + r * 0.3, r * 0.45, r * 1.05, look.hair);
      oval(c, x + r * 0.95, y + r * 0.3, r * 0.45, r * 1.05, look.hair);
    }
    disc(c, x, y, r, look.skin, ink(0.35), 0.6);
    c.beginPath(); c.arc(x, y - r * 0.16, r * 1.04, Math.PI * 0.98, Math.PI * 2.02);
    c.quadraticCurveTo(x + r * 0.2, y - r * 0.55, x - r * 1.04, y - r * 0.06); c.fillStyle = look.hair; c.fill();
    if (r < 3) return;
    disc(c, x - r * 0.36, y + r * 0.06, r * 0.13, C.ink); disc(c, x + r * 0.36, y + r * 0.06, r * 0.13, C.ink);
    c.beginPath();
    if (mood > 0) c.arc(x, y + r * 0.3, r * 0.36, 0.25, Math.PI - 0.25);
    else c.arc(x, y + r * 0.78, r * 0.3, Math.PI + 0.4, TAU - 0.4);
    c.strokeStyle = C.ink; c.lineWidth = Math.max(0.6, r * 0.14); c.lineCap = 'round'; c.stroke();
  }
  const SHIRTS = [C.roofs[2], C.walls[1], C.roofs[1], TEAM.jack, TEAM.dan, C.roofs[0], TEAM.mia];
  function lookFor(n) {
    return { skin: C.skin[(n * 2 + 1) % 3], hair: C.hair[(n * 3 + 1) % 4], shirt: SHIRTS[n % SHIRTS.length], long: n % 3 === 0 };
  }
  // The same shop keeps the same keeper in every town.
  function lookOf(id) {
    let n = 7;
    for (const ch of String(id)) n = (n * 31 + ch.charCodeAt(0)) % 997;
    return lookFor(n);
  }
  // A shopper's clothes, by number.
  function shopper(n) {
    const coats = [C.roofs[1], TEAM.jack, C.roofs[2], C.walls[1], TEAM.mia, C.roofs[0]];
    return { coat: coats[n % coats.length], skin: C.skin[(n + 1) % 3], hair: C.hair[(n * 3 + 2) % 4], bag: n % 2 ? C.roofs[0] : null };
  }
  PT.people = Object.freeze({ person, rep, staff, keeper, lookFor, lookOf, shopper });
})(globalThis.PT || (globalThis.PT = {}));
