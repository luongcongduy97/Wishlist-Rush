// Checks every sound the game makes, without a browser: nothing broken, nothing too loud, too sharp or too slow to make.
import { everything, loudness, svf, SOUNDS, NOTES, FEEL, SR } from '../src/foley.js';
import { speak, hum } from '../src/voice.js';
import { WISHES, WRONG, LATE, SANTA, STORY } from '../src/wishes.js';

const PART_IDS = [...Object.keys(WRONG), ...SANTA.gifts];   // everything that can lie on the belt
let failed = 0;
const check = (name, ok, info = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${info}`); if (!ok) failed++; };
const top = (x) => x.reduce((a, v) => Math.max(a, Math.abs(v)), 0), power = (x) => x.reduce((a, v) => a + v * v, 0), sane = (x) => x.length > 0 && x.every(Number.isFinite);

const bad = [], loud = [], sharp = [], edges = [], t0 = performance.now();
let ms = 0, bytes = 0, n = 0;
for (const [name, i, make] of everything()) {
  const t = performance.now(), c = make(), all = c.r ? [c.l, c.r] : [c.l], id = `${name}-${i}`;
  ms += performance.now() - t; n++;
  for (const x of all) { bytes += x.length * 4; if (!sane(x)) bad.push(id); }
  if (name === 'room') continue;
  const want = (SOUNDS[name] ?? NOTES[name])[1], got = loudness(c);
  if (got > want + 0.6 || got < want - 8 || Math.max(...all.map(top)) > 0.46) loud.push(`${id} ${got.toFixed(1)}/${want}`);
  if (!['night', 'day', 'belt'].includes(name) && all.some((x) => Math.abs(x.at(-1)) > 0.002)) edges.push(id);   // would click when it stops
  // how much of it sits between 3.5 and 7 kHz, where ASMR listeners say it stops being pleasant
  const band = svf(svf(svf(svf(c.l.slice(), 'hp', 3500), 'hp', 3500), 'lp', 7000), 'lp', 7000), share = 10 * Math.log10(power(band) / power(c.l));
  if (share > -7 && name !== 'sleigh') sharp.push(`${id} ${share.toFixed(0)}dB`);
}
check('every sound is made of real numbers', !bad.length, bad.join(' '));
check('levels are where they should be', !loud.length, loud.join(' '));
check('nothing ends in a click', !edges.length, edges.join(' '));
check('nothing is sharp', !sharp.length, sharp.join(' '));
check('quick to make and small enough', ms < 8000 && bytes < 60e6, `${n} sounds, ${Math.round(ms)} ms, ${(bytes / 1e6).toFixed(0)} MB`);
check('every toy part has a feel', PART_IDS.every((p) => FEEL[p] && SOUNDS['t_' + FEEL[p]]), PART_IDS.filter((p) => !FEEL[p]).join(' '));

// every line of the game, spoken by whoever says it, in the time its bubble is up
const lines = [], sec = (s) => Math.min(4, Math.max(1.5, 1.15 + s.length * 0.043)), adult = (w) => (w === 'Santa' || w === 'Harold' ? 'santa' : 'old');
for (const w of WISHES) { const kind = w.voice || (w.age > 60 ? 'old' : 'kid'); lines.push([kind, w.yes, 1.45, w.age], [kind, w.text, 4.5, w.age, true], ...w.then.map(([who, s, t]) => [adult(who), s, t ?? sec(s)])); }
for (const s of [...Object.values(WRONG).flat(), ...LATE]) lines.push(['kid', s, 2, 7]);
for (const s of [...SANTA.asked, SANTA.after, ...Object.values(SANTA.yes)]) lines.push(['santa', s, 2.4]);
for (const s of [STORY.here, STORY.ask, STORY.promise, SANTA.ask]) lines.push(['elf', s, 1.5]);
for (const [who, s, t] of [...STORY.wall, STORY.name, STORY.found, STORY.snow, STORY.noSnow, ...STORY.june, ...Object.values(STORY.gift).flat(), ...STORY.thanks, ...STORY.again, ...STORY.asked]) lines.push([adult(who), s, t ?? sec(s)]);
const mute = [], long = [], t1 = performance.now();
let slowest = 0;
lines.forEach(([kind, text, s, age, whisper], i) => {
  const t = performance.now(), x = speak({ kind, text, sec: s, age, whisper, n: i + 1 });
  slowest = Math.max(slowest, performance.now() - t);
  if (!sane(x) || top(x) < 0.01) mute.push(text);
  if (x.length / SR > s + 0.5 && !['dog', 'cat'].includes(kind)) long.push(`${text} ${(x.length / SR).toFixed(1)}s/${s}`);
});
check('every line is murmured', !mute.length, `${lines.length} lines, ${Math.round(performance.now() - t1)} ms, slowest ${Math.round(slowest)} ms ${mute.join(' | ')}`);
check('nobody talks past their bubble', !long.length, long.join(' | '));
check('the choir hums', sane(hum(60, 1)));
console.log(failed ? `${failed} failed` : 'all passed', `${((performance.now() - t0) / 1000).toFixed(1)} s`);
process.exit(failed ? 1 : 0);
