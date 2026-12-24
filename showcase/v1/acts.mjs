// What happens in each shot. `setup` puts the game where the shot begins (on the game clock, no drawing);
// `taps` are the things the player does, in seconds; `cam` is a push-in: [zoom, x, y] from → to (x, y are screen fractions).
// `banner` = the shot opens on the game's own title banner
// kinds of tap: 'good' / 'bad' = a part off the belt · 'stage' = wrap or send · 'ask' = the button · 'hover' = cursor only
const warm = (from, secs) => `__wr.speed = 0; __wr.start(${from}); for (let i = 0; i < ${Math.round(secs * 60)}; i++) __wr.step(1 / 60); __wr.speed = 1;`;
// the same, with the belt bringing these parts in this order
const lined = (from, secs, ids) => warm(from, secs).replace(`__wr.start(${from});`, `__wr.start(${from}); __wr.belt.queue = ${JSON.stringify(ids)}; __wr.belt.next = 0;`);
const play = (o) => `playBot(${JSON.stringify(o)});`;
const beltFull = 'for (let i = 0; i < 300; i++) __wr.step(1 / 60);';

export const ACT = {
  S01: { setup: 'for (let i = 0; i < 40; i++) __wr.step(1 / 60);', cam: [[1, .5, .5], [1.08, .56, .52]] },
  S02: { banner: true, setup: '__wr.start(0);', cam: [[1.12, .64, .55], [1, .5, .5]] },
  S03: { setup: lined(3, 6.4, ['cactus', 'duck', 'moustache', 'potato', 'tophat', 'dino', 'wings', 'robot']), cam: [[1, .5, .5], [1.1, .65, .6]], taps: [[0.9, 'good'], [2.3, 'good'], [3.7, 'good']] },
  S04: { setup: play({ from: 3, stop: 'wrap', stopWish: 3 }), cam: [[1.22, .66, .6], [1, .5, .5]], taps: [[0.5, 'stage'], [1.05, 'stage'], [1.6, 'stage'], [2.4, 'stage']] },
  S05: { setup: warm(1, 7), cam: [[1.04, .6, .55], [1.12, .62, .55]], taps: [[0.8, 'bad'], [2.9, 'bad']] },
  S06: { banner: true, setup: '__wr.start(4);', cam: [[1, .5, .5], [1.07, .62, .62]] },
  S07: { setup: play({ from: 4, stop: 'pick', stopWish: 4 }) + beltFull, cam: [[1.05, .65, .58], [1.2, .66, .62]], taps: [[0.6, 'good'], [1.9, 'good'], [4.3, 'stage'], [4.75, 'stage'], [5.2, 'stage']] },
  S08: { setup: play({ from: 9, stop: 'pick', stopWish: 9 }) + beltFull, cam: [[1, .5, .5], [1.1, .6, .56]], taps: [[1.1, 'good'], [2.5, 'good'], [3.9, 'good']] },
  S09: { banner: true, setup: play({ stop: 'santa-intro' }), cam: [[1, .5, .5], [1.1, .55, .45]] },
  S10: { setup: play({ stop: 'santa-ask', hold: 1.2 }), cam: [[1, .5, .5], [1.16, .72, .46]], taps: [[0.7, 'ask']] },
  S11: { setup: play({ stop: 'santa-pick', hold: 3.5 }), cam: [[1.12, .66, .58], [1.02, .6, .52]], taps: [[0.4, 'hover'], [2.0, 'hover'], [3.6, 'hover']] },
  S12: { setup: play({ stop: 'santa-given', hold: 0.2, gift: 'cocoa' }), cam: [[1.14, .66, .5], [1, .5, .5]], end: true },
};
