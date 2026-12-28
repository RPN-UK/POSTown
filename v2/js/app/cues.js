// What each moment sounds and feels like (GDD 17, 17.1; docs/ARCHITECTURE.md section 11.4).
// The world says when a moment is seen (a beat); this is the only place that turns it into sound and vibration.
(function (PT) {
  'use strict';
  // beat: [cues, vibration]
  const BEATS = {
    coins: [['coin'], null], wonRival: [['bell', 'swoosh'], 'wonRival'], refuse: [['wrong'], 'wrong'],
    look: [['chime'], 'look'], addon: [['chime', 'coin'], 'addon'], rip: [['rip'], 'match'],
    pip: [['note'], 'court'], bigWon: [['fanfare'], 'bigWon'], lose: [['lose'], 'lose'],
    knockout: [['crash'], 'knockout'], runLost: [['fall'], 'lost'], hire: [['motif'], 'hire'],
    scaffold: [['hammer'], 'build'], launch: [['blip'], 'launch'], pulse: [['blip'], null],
    notes: [['drawer'], 'fund'], fedUp: [['low'], 'fedUp'], closed: [['thud'], 'closed'],
    arrive: [['alarm'], 'rival'], held: [['thud', 'tick'], 'held'], crown: [['bell'], 'crown'],
    win: [['fanfare'], 'win'], street: [['rise'], 'street'], cafe: [['chime'], null], stamp: [['stamp', 'bell'], 'won'],
  };

  let streak = 0, once = false, heard = new Set();

  const isRival = owner => !!owner && owner !== 'you' && owner !== 'none';
  const semitones = () => Math.min(10, Math.max(0, 2 * (streak - 1)));

  function play(name, opts) {
    if (once && heard.has(name)) return;
    heard.add(name);
    PT.audio.play(name, opts);
  }

  // Call before each animation. Under reduced motion every beat lands at once, so each cue plays only once.
  function startPlay(reduced) {
    once = !!reduced;
    heard = new Set();
  }

  function beat(name, info) {
    const row = BEATS[name], e = info || {};
    if (name === 'refuse') streak = 0;
    if (!row) return;
    if (name === 'street' && e.owner !== 'you') return;
    let [cues, buzz] = row;
    const opts = {};
    if (name === 'stamp') {
      if (e.word) streak++;
      // a shop taken from a rival: its bell rings with the next beat instead
      if (e.word && isRival(e.from)) cues = ['stamp'];
    }
    if ((name === 'stamp' || name === 'coins' || name === 'wonRival') && e.word) opts.semitones = semitones();
    if (name === 'crown') opts.semitones = 2 * (e.n || 1);
    if (name === 'pip') opts.step = e.n || 1;
    if (name === 'hire') opts.who = e.who;
    for (const cue of cues) play(cue, opts);
    if (buzz) PT.haptics.buzz(buzz);
  }

  // Moments that are not beats: a card or a review appearing, and first place reached.
  const MOMENTS = {
    card: [['flick'], 'card'], pass: [['stamp', 'rise'], 'pass'], fail: [['stamp', 'fall'], 'fail'], first: [['short'], 'first'],
    knockout: [['crash', 'rise'], 'knockout'], cafe: [['chime', 'coin'], 'addon'], crown: [['fanfare'], 'crown'],
    crownLost: [['fall'], 'fail'], goodNews: [['rise'], 'street'], badNews: [['low'], 'lose'],
  };
  function moment(name) {
    const row = MOMENTS[name];
    if (!row) return;
    for (const cue of row[0]) PT.audio.play(cue);
    PT.haptics.buzz(row[1]);
  }

  PT.cues = Object.freeze({ startPlay, beat, moment, names: Object.freeze(Object.keys(BEATS)), reset() { streak = 0; } });
})(globalThis.PT || (globalThis.PT = {}));
