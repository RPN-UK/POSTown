// PT.portraits: inline SVG faces for the seven bosses, your team and Dame Margaret. Returns markup strings;
// town.js turns them into elements with PT.dom.svg. mood: glad | smug | worried | furious | glum.
(function (PT) {
  'use strict';
  const C = PT.pal.C, OWN = PT.pal.OWN, TEAM = PT.pal.TEAM, P = PT.prim;
  const { tint, shade } = P;
  const boss = (id, extra) => Object.assign({ top: C.ink, bg: OWN[id].c }, extra);
  const mate = (id, extra) => Object.assign({ top: TEAM[id], bg: TEAM[id] }, extra);
  const CAST = {
    titan: boss('titan', { skin: 0, hair: C.hair[3], style: 'slick', tie: OWN.titan.c, brow: 2.4 }),
    nimbus: boss('nimbus', { skin: 2, hair: C.hair[0], style: 'curly', top: OWN.nimbus.c, glasses: true }),
    flux: boss('flux', { skin: 0, hair: OWN.flux.c, style: 'bob', ring: C.sun }),
    brightline: boss('brightline', { skin: 1, hair: C.hair[0], style: 'bun', top: OWN.brightline.c, ring: C.gold }),
    stackr: boss('stackr', { skin: 0, hair: C.hair[1], style: 'cap', stubble: true, cap: OWN.stackr.c }),
    pockettill: boss('pockettill', { skin: 0, hair: C.hair[2], style: 'pony', top: OWN.pockettill.c }),
    orbit: boss('orbit', { skin: 0, hair: C.hair[3], style: 'bald', top: OWN.orbit.c, tie: C.sun, tache: true }),
    jack: mate('jack', { skin: 0, hair: C.hair[2], style: 'quiff' }),
    mia: mate('mia', { skin: 1, hair: C.hair[0], style: 'long' }),
    omar: mate('omar', { skin: 2, hair: C.hair[0], style: 'short', beard: true }),
    dan: mate('dan', { skin: 0, hair: C.hair[1], style: 'short', glasses: true }),
    margaret: { skin: 1, hair: C.hair[3], style: 'bun', top: C.road, glasses: true, ring: C.paper, bg: C.neutral },
  };
  const path = (d, fill, extra) => '<path d="' + d + '" fill="' + fill + '"' + (extra || '') + '/>';
  const stroke = (d, col, w) => path(d, 'none', ' stroke="' + col + '" stroke-width="' + w + '" stroke-linecap="round"'
    + ' stroke-linejoin="round"');
  const dot = (cx, cy, r, fill) => '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + fill + '"/>';

  function hair(st, h, cap) {
    let back = '', front = '';
    if (st === 'long') back = path('M12 24c-1-15 25-15 24 0l2 18H10z', h);
    if (st === 'bob') back = path('M11 30c-4-27 30-27 26 0l-6 3V20H17v13z', h);
    if (st === 'bun') back = dot(24, 8, 6, h);
    if (st === 'pony') back = path('M32 14c10 0 10 16 4 22 1-8-2-11-5-13z', h);
    if (st === 'curly') front = [[15, 17, 5], [20, 12, 5.5], [28, 12, 5.5], [33, 17, 5]].map(q => dot(q[0], q[1], q[2], h)).join('');
    else if (st === 'bald') front = path('M14 24c-1-4 0-7 2-9l1 8zM34 24c1-4 0-7-2-9l-1 8z', h);
    else if (st === 'cap') front = path('M13 20c0-13 22-13 22 0z', cap) + path('M12 19h27c1 2 0 3-2 3H13z', cap);
    else if (st === 'slick') front = path('M14 22c-2-14 16-17 20-6 1 2 1 4 0 6-2-6-5-7-11-7-4 0-7 2-9 7z', h);
    else if (st === 'quiff') front = path('M14 22c-3-11 7-17 13-12 8-3 10 4 7 12-2-5-5-7-10-7s-8 3-10 7z', h);
    else front = path('M14 23c-3-17 23-17 20 0-1-5-3-7-5-8-5 3-10 2-13 2-1 1-2 3-2 6z', h);
    return { back, front };
  }
  function face(s, mood) {
    const k = C.ink, bw = s.brow || 1.6;
    let o = '';
    if (mood === 'worried') o += stroke('M16.5 20l5-2.2M31.5 20l-5-2.2', k, bw);
    else if (mood === 'furious') o += stroke('M16.5 17.5l5.5 3M31.5 17.5l-5.5 3', k, bw + 0.6);
    else if (mood === 'smug') o += stroke('M16.5 19h5.5M26 17.5l5.5-.5', k, bw);
    else o += stroke('M16.5 18.5q2.5-1.5 5 0M26.5 18.5q2.5-1.5 5 0', k, bw);
    if (mood === 'smug') o += stroke('M17.5 22.5h4M26.5 22.5h4', k, 2);
    else o += dot(19.5, 22.5, 1.7, k) + dot(28.5, 22.5, 1.7, k);
    if (s.glasses) {
      o += '<g fill="none" stroke="' + k + '" stroke-width="1.3"><circle cx="19.5" cy="22.5" r="4"/>'
        + '<circle cx="28.5" cy="22.5" r="4"/><path d="M23.5 22h1"/></g>';
    }
    const mouths = { furious: 'M19.5 31q4.5-3.5 9 0', worried: 'M20 30.5q2-1.5 4 0t4 0', smug: 'M20 29.5q5 2 9-1.5',
      glum: 'M20 30.5q4-2 8 0' };
    const smiling = !mouths[mood];
    o += path(mouths[mood] || 'M19 28.5q5 5 10 0', smiling ? C.paper : 'none',
      ' stroke="' + k + '" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"');
    if (mood === 'worried') o += path('M35 14q3 4 0 5.5q-3-1.5 0-5.5z', C.glass);
    return o;
  }
  let made = 0;
  function portrait(who, mood, size) {
    const s = CAST[who] || CAST.margaret, skin = C.skin[s.skin], hr = hair(s.style, s.hair, s.cap), id = 'face' + (++made);
    let o = '<svg class="face" width="' + size + '" height="' + size + '" viewBox="0 0 48 48" aria-hidden="true">';
    o += '<clipPath id="' + id + '"><rect width="48" height="48" rx="13"/></clipPath><g clip-path="url(#' + id + ')">';
    o += '<rect width="48" height="48" fill="' + tint(s.bg, 0.62) + '"/>' + dot(24, 22, 19, tint(s.bg, 0.48)) + hr.back;
    o += path('M6 50c1-13 9-16 18-16s17 3 18 16z', s.top) + path('M20 30h8v7l-4 4-4-4z', shade(skin, 0.12));
    if (s.tie) o += path('M18 35l6 6 6-6 2 2-5 9h-6l-5-9z', C.paper) + path('M22.5 40h3l1.5 9h-6z', s.tie);
    o += '<ellipse cx="24" cy="23" rx="10.5" ry="12" fill="' + skin + '"/>';
    o += dot(13.5, 24, 2.3, skin) + dot(34.5, 24, 2.3, skin);
    if (s.beard) o += path('M13.5 24c0 17 21 17 21 0-3 6-7 4-10.5 4s-7.5 2-10.5-4z', s.hair);
    if (s.stubble) o += path('M15 28c2 10 16 10 18 0-4 4-14 4-18 0z', s.hair, ' opacity=".4"');
    o += face(s, mood || 'glad');
    if (s.tache) o += path('M16 28c3-4 6-2 8-1 2-1 5-3 8 1-3 1-5 1-8-.5-3 1.5-5 1.5-8 .5z', s.hair);
    if (s.ring) o += dot(13.5, 28, 1.6, s.ring) + dot(34.5, 28, 1.6, s.ring);
    return o + hr.front + '</g></svg>';
  }
  PT.portraits = Object.freeze({ portrait, cast: Object.freeze(Object.keys(CAST)) });
})(globalThis.PT || (globalThis.PT = {}));
