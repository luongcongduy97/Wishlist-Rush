// Nobody in the workshop says a real word. They murmur: the rhythm, the pauses, the questions and the sighs are those of the
// line on screen, the words are not. It is a small model of a throat (a soft pulse of air, some breath, and a mouth that
// changes shape between vowels), spoken close and low, so it can be understood without being read aloud.
import { SR, R, rnd, seed, buf, white, svf, strike, put } from './foley.js';
const TAU = Math.PI * 2, pick = (a) => a[(R() * a.length) | 0], clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// the first three resonances of a grown man's mouth, in Hz
const VOWEL = { i: [290, 2200, 2900], I: [400, 1950, 2550], e: [520, 1800, 2480], a: [690, 1200, 2450], A: [640, 1130, 2400], o: [530, 880, 2400], O: [450, 820, 2300], u: [320, 900, 2250], er: [480, 1330, 1720] };
// which vowels a written letter may turn into: close enough to feel right, never close enough to read
const HEARD = { a: ['a', 'A', 'e'], e: ['e', 'I', 'er'], i: ['I', 'i', 'e'], o: ['o', 'O', 'A'], u: ['u', 'O', 'er'], y: ['i', 'I'] };
// pitch in Hz, how far it swings (semitones), size of the mouth (1 = a grown man), breath, syllables a second, trembling
const WHO = {
  santa: { f0: 104, swing: 3.2, mouth: 0.95, breath: 0.32, pace: 4.1, shake: 0.06, tilt: 2200 },
  old: { f0: 188, swing: 3.4, mouth: 1.13, breath: 0.42, pace: 4.5, shake: 0.22, tilt: 2700 },
  elf: { f0: 214, swing: 3.4, mouth: 1.15, breath: 0.46, pace: 4.8, shake: 0.05, tilt: 2900 },
  kid: { f0: 300, swing: 4.6, mouth: 1.3, breath: 0.42, pace: 5.3, shake: 0.05, tilt: 3100 },
};

/** Break a line into syllables: { v: vowel, c: how it starts, end: how it closes, len, pitch, loud } and { rest: seconds }. */
function murmur(text, w) {
  const out = [], words = text.toLowerCase().replace(/[*~“”"()]/g, '').match(/[a-z0-9'’,-]+|\.{3}|[.!?…:]/g) ?? [];
  const asks = /\?/.test(text), calls = /!/.test(text);
  words.forEach((word, n) => {
    if (word === '...' || word === '…') return out.push({ rest: n ? 0.34 : 0.3, sigh: !n });
    if (/^[.!?:]$/.test(word)) return n < words.length - 1 && out.push({ rest: 0.24 });
    const groups = word.replace(/e(?=[,]?$)/, (m, at) => (/[aeiouy]/.test(word.slice(0, at)) ? '' : m)).match(/[^aeiouy]*[aeiouy]+/g) ?? [word + 'e'];
    groups.slice(0, 4).forEach((g, i) => {
      const v = g.match(/[aeiouy]/)[0], on = g.replace(/[aeiouy].*/, ''), last = i === groups.length - 1;
      out.push({ v: pick(HEARD[v]), c: start(on), end: last && R() < 0.3 ? pick(['n', 'n', 's']) : '', len: (i ? 0.92 : 1.06) * (groups.length === 1 && word.length < 4 ? 0.8 : 1), stress: i === 0 && word.length > 3 ? 1 : 0 });
    });
    if (/,$/.test(word)) out.push({ rest: 0.13 });
  });
  const said = out.filter((s) => s.v);
  said.forEach((s, i) => {   // the tune of the sentence: it starts up, drifts down, and ends in a fall or a question
    const k = said.length > 1 ? i / (said.length - 1) : 1;
    s.pitch = (0.55 - k * 0.95) * w.swing + (s.stress ? rnd(0.3, 0.75) : rnd(-0.4, 0.15)) * w.swing * (calls ? 1.3 : 1);
    s.loud = (s.stress ? 1 : 0.76) * (1 - k * 0.22) * (calls ? 1.12 : 1);
  });
  const z = said.at(-1);
  if (z) { z.len *= 1.75; z.fall = asks ? 5.5 : -4.2; if (asks) z.pitch += 1.5; }
  return out;
}
function start(on) {
  if (!on) return R() < 0.5 ? '' : 'h';
  const c = on.at(-1), soft = R() < 0.35;   // a murmur blurs its hard edges
  if (/[mn]/.test(c)) return 'n';
  if (/[lrwyj]/.test(c)) return c === 'j' ? 'd' : 'l';
  if (/[szx]/.test(c)) return 's';
  if (/[fvh]/.test(c)) return on.endsWith('sh') || on.endsWith('ch') ? 's' : 'h';
  if (/[pbtdkgcq]/.test(c)) return soft ? pick(['n', 'l']) : /[bdg]/.test(c) ? 'd' : 't';
  return '';
}

const RATE = 1000;   // the mouth moves in steps of a millisecond, and every step is smoothed
function tracks(sec) { const n = Math.ceil(sec * RATE) + 2, t = {}; for (const k of ['f0', 'voice', 'breath', 'hiss', 'hissAt', 'f1', 'f2', 'f3', 'nose']) t[k] = new Float32Array(n); return t; }
const fill = (a, t0, t1, v) => { for (let i = Math.max(0, Math.round(t0 * RATE)), e = Math.min(a.length, Math.round(t1 * RATE)); i < e; i++) a[i] = typeof v === 'function' ? v((i / RATE - t0) / (t1 - t0)) : v; };
function smooth(a, up, down = up) {   // forwards then backwards, so nothing arrives late
  const ku = 1 - Math.exp(-1 / (up * RATE)), kd = 1 - Math.exp(-1 / (down * RATE));
  for (let y = a[0], i = 0; i < a.length; i++) { y += (a[i] - y) * (a[i] > y ? ku : kd); a[i] = y; }
  for (let y = a.at(-1), i = a.length - 1; i >= 0; i--) { y += (a[i] - y) * (a[i] > y ? kd : ku); a[i] = y; }
  return a;
}

/** Turn the tracks into sound: pulses of air and breath, through five resonances in a row. */
function throat(t, sec, { mouth = 1, tilt = 2200, open = 0.62, shake = 0.05, rough = 0.01 } = {}) {
  const out = buf(sec), res = [0, 0, 0, 0, 0].map(() => [0, 0]), wide = [85, 105, 160, 230, 300], high = [0, 0, 0, 3450 * mouth, 4400 * mouth], B = [0, 0, 0, 0, 0], C = [0, 0, 0, 0, 0], A = [0, 0, 0, 0, 0];
  const kt = 1 - Math.exp((-TAU * tilt) / SR);
  let p = 0, was = 0, y = 0, y2 = 0, per = 1, amp = 1, b1 = 0, b2 = 0;
  for (let i = 0; i < out.length; i++) {
    const at = (i / SR) * RATE, j = Math.min(t.f0.length - 2, at | 0), u = at - j, get = (a) => a[j] + (a[j + 1] - a[j]) * u;
    if (!(i & 31)) {
      const nose = get(t.nose);
      for (let k = 0; k < 5; k++) {
        const f = Math.min(SR * 0.4, k < 3 ? get(t['f' + (k + 1)]) * mouth : high[k]), bw = wide[k] * (0.7 + 0.3 * mouth) * (1 + nose * 1.4), r = Math.exp((-Math.PI * bw) / SR);
        B[k] = 2 * r * Math.cos((TAU * f) / SR); C[k] = -r * r; A[k] = 1 - B[k] - C[k];
      }
    }
    const s = i / SR;
    p += (get(t.f0) * per * 2 ** ((shake * Math.sin(TAU * 5.3 * s) + shake * 0.5 * Math.sin(TAU * 3.1 * s + 1)) / 12)) / SR;
    if (p >= 1) { p -= 1; per = 1 + rnd(-rough, rough); amp = 1 + rnd(-rough, rough) * 5; }   // no two pulses are quite alike
    const up = open * 0.62, flow = p < up ? 0.5 - 0.5 * Math.cos((Math.PI * p) / up) : p < open ? Math.cos((Math.PI * 0.5 * (p - up)) / (open - up)) : 0;
    const pulse = (flow - was) * 26 * amp, n = R() * 2 - 1;
    was = flow;
    y += kt * (pulse * get(t.voice) - y);                       // soft vocal folds: few overtones
    b1 += 0.34 * (n - b1);                                      // breath is not white either
    let x = y + b1 * get(t.breath) * (0.45 + 0.55 * flow) * 0.55;
    for (let k = 0; k < 5; k++) { const v = A[k] * x + B[k] * res[k][0] + C[k] * res[k][1]; res[k][1] = res[k][0]; res[k][0] = v; x = v; }
    const h = get(t.hiss);
    if (h > 0.0005) { const g = clamp((TAU * get(t.hissAt)) / SR, 0, 0.9); y2 += g * (n - y2 - b2 * 0.8); b2 += g * y2; x += y2 * h * 0.3; } else { y2 *= 0.99; b2 *= 0.99; }
    out[i] = x;
  }
  return out;
}

function talk(kind, text, { age = 6, sec = 3, whisper = false } = {}) {
  const w = { ...WHO[kind] };
  if (kind === 'kid') { const k = clamp((age - 4) / 8, 0, 1); w.f0 = 325 - 75 * k; w.mouth = 1.36 - 0.14 * k; }
  let parts = murmur(text, w);
  const long = () => parts.reduce((a, s) => a + (s.rest ?? s.len / w.pace), 0.18);
  // a line has to fit the time its bubble is up: hurry a little, then leave the last words out
  w.pace *= clamp(long() / sec, 1, 1.35);
  while (long() > sec && parts.filter((s) => s.v).length > 3) { const i = parts.findLastIndex((s, j) => s.v && j < parts.length - 1); parts.splice(i < 0 ? parts.length - 1 : i, 1); }
  while (parts.length && parts.at(-1).rest) parts.pop();
  const total = Math.min(sec + 0.4, long() + 0.35), t = tracks(total), clicks = [];
  fill(t.f0, 0, total, w.f0); fill(t.hissAt, 0, total, 5600);
  let at = 0.05, prev = VOWEL.er;
  fill(t.f1, 0, total, prev[0]); fill(t.f2, 0, total, prev[1]); fill(t.f3, 0, total, prev[2]);
  for (const s of parts) {
    if (s.rest) { if (s.sigh) fill(t.breath, at, at + s.rest * 0.8, (k) => 0.5 * Math.sin(Math.PI * k)); fill(t.f0, at, total, w.f0); at += s.rest; continue; }
    const d = (s.len / w.pace) * rnd(0.92, 1.1), v = VOWEL[s.v].map((f) => f * rnd(0.95, 1.05)), on = { '': 0.012, h: 0.045, n: 0.055, l: 0.05, s: 0.075, d: 0.04, t: 0.055 }[s.c], off = s.end ? 0.05 : 0.018, a = at + on, b = at + d - off;
    const pitch = (k) => w.f0 * 2 ** ((s.pitch + (s.fall ? s.fall * k * k : 0.6 * Math.sin(Math.PI * k) - 0.5 * k)) / 12);
    fill(t.f0, at, at + d, pitch); fill(t.f0, at + d, total, pitch(1));
    const from = s.c === 'l' ? [330, 1050, 2200] : s.c === 'n' ? [280, 1250, 2200] : s.c === 's' || s.c === 't' || s.c === 'd' ? [340, 1650, 2550] : v;
    [t.f1, t.f2, t.f3].forEach((x, k) => { fill(x, at, a, from[k]); fill(x, a, total, v[k]); });
    fill(t.voice, a, b, (k) => s.loud * (1 - 0.28 * k)); fill(t.breath, a, b, w.breath * s.loud);
    if (s.c === 'h') fill(t.breath, at, a, 0.75 * s.loud);
    if (s.c === 'n') { fill(t.voice, at, a, 0.5 * s.loud); fill(t.nose, at, a, 1); }
    if (s.c === 'l') fill(t.voice, at, a, 0.62 * s.loud);
    if (s.c === 's') { fill(t.hiss, at, a - 0.008, 0.5); fill(t.hissAt, at, a, rnd(3000, 3700)); }
    if (s.c === 'd') fill(t.voice, at, a - 0.014, 0.16);
    if (s.c === 't' || s.c === 'd') { fill(t.hiss, a - 0.014, a, s.c === 't' ? 1.2 : 0.6); fill(t.hissAt, a - 0.02, a, rnd(1500, 2800)); if (s.c === 't') fill(t.breath, a, a + 0.03, 0.8 * s.loud); clicks.push([a - 0.012, s.c === 't' ? 0.05 : 0.03]); }
    if (s.end === 'n') { fill(t.voice, b, at + d, 0.42 * s.loud); fill(t.nose, b, at + d, 1); fill(t.f1, b, at + d, 280); }
    if (s.end === 's') { fill(t.hiss, b, at + d, 0.32); fill(t.hissAt, b, at + d, 3300); }
    at += d;
  }
  for (const k of ['f1', 'f2', 'f3']) smooth(t[k], 0.017);
  smooth(t.f0, 0.022); smooth(t.voice, 0.007, 0.016); smooth(t.breath, 0.012, 0.022); smooth(t.hiss, 0.006, 0.012); smooth(t.nose, 0.008); smooth(t.hissAt, 0.01);
  if (whisper) for (let i = 0; i < t.voice.length; i++) { t.breath[i] = Math.max(t.breath[i], t.voice[i]) * 1.5; t.voice[i] = 0; t.hiss[i] *= 0.7; t.f1[i] = t.f1[i] * 1.1 + 70; }
  const x = throat(t, total, w), c = { l: x, r: null };
  // the small wet sounds of a mouth right next to a microphone
  for (const [when, g] of clicks) if (R() < 0.6) put(c, strike(0.015, [[rnd(1200, 1900), 0.004, 1], [rnd(2400, 3400), 0.0025, 0.5]], 0.2), when, g * 0.5);
  return x;
}

/* ---------- the animals ---------- */
function dog(text) {
  const n = clamp((text.match(/woof/gi) ?? [1]).length, 1, 4), sec = n * 0.36 + 0.3, t = tracks(sec);
  fill(t.f1, 0, sec, 450); fill(t.f2, 0, sec, 900); fill(t.f3, 0, sec, 2300); fill(t.f0, 0, sec, 160);
  for (let i = 0; i < n; i++) {
    const a = 0.04 + i * rnd(0.33, 0.38), d = 0.17, g = i === n - 1 ? 1 : 0.8, f = rnd(0.94, 1.08);
    fill(t.f0, a, a + d, (k) => f * (135 + 165 * Math.sin(Math.PI * Math.min(1, k * 1.15)) ** 1.2));
    fill(t.voice, a, a + d, (k) => 2 * g * Math.min(1, k * 9) * (1 - k) ** 0.6); fill(t.breath, a, a + d + 0.05, (k) => 0.4 * g * (1 - k));
    fill(t.f1, a, a + d, (k) => 380 + 420 * Math.sin(Math.PI * k)); fill(t.f2, a, a + d, (k) => 780 + 480 * Math.sin(Math.PI * k));
  }
  smooth(t.voice, 0.004, 0.02); smooth(t.breath, 0.006, 0.03); smooth(t.f0, 0.008); smooth(t.f1, 0.01); smooth(t.f2, 0.01);
  return throat(t, sec, { mouth: 1.02, tilt: 2400, open: 0.5, rough: 0.014 });
}
function cat(text, cross) {
  const sec = cross ? 0.9 : 2.3, t = tracks(sec), d = 0.58, a = 0.05;
  fill(t.f0, 0, sec, 520);
  fill(t.f0, a, a + d, (k) => 470 + 270 * Math.sin(Math.PI * k ** 0.7) - 90 * k);
  fill(t.voice, a, a + d, (k) => Math.sin(Math.PI * Math.min(1, k * 1.05)) ** 0.6 * 0.8); fill(t.breath, a, a + d, 0.35);
  fill(t.nose, a, a + 0.07, 1);
  fill(t.f1, 0, sec, 420); fill(t.f2, 0, sec, 1500); fill(t.f3, 0, sec, 2700);
  fill(t.f1, a, a + d, (k) => 300 + 430 * Math.sin(Math.PI * k ** 0.8)); fill(t.f2, a, a + d, (k) => 2150 - 1250 * k); fill(t.f3, a, a + d, (k) => 2900 - 500 * k);
  for (const k of ['f1', 'f2', 'f3', 'f0']) smooth(t[k], 0.015);
  smooth(t.voice, 0.02); smooth(t.breath, 0.02);
  const x = throat(t, sec, { mouth: 1.4, tilt: 2300, shake: 0.12, rough: 0.012 });
  if (cross) return x;
  // and a purr: a soft flutter, 25 times a second, in and out
  let m = 0;
  for (const v of x) m = Math.max(m, Math.abs(v));
  const y = svf(white(sec), 'lp', 420, 0.8), z = svf(white(sec), 'bp', 900, 0.7);
  for (let i = Math.round(0.66 * SR), p = 0; i < x.length; i++) {
    const s = i / SR - 0.66, k = s / (sec - 0.66), out = s % 0.86 < 0.46;
    p += (out ? 26 : 23.5) / SR;
    x[i] += (y[i] * 2.2 + z[i] * 0.4) * m * Math.max(0, 1 - (p % 1) * 2.6) ** 1.5 * (out ? 1 : 0.7) * Math.min(1, s * 6, (1 - k) * 5) * Math.min(1, Math.abs(((s % 0.86) - 0.46)) * 14 + 0.15);
  }
  return x;
}

/** A line of murmuring. sec: how long it may take. whisper: no voice in it, only breath. Returns one channel of samples. */
export function speak({ kind, text, age, sec, whisper, n = 1 }) {
  seed(n * 2654435761);
  const x = kind === 'dog' ? dog(text) : kind === 'cat' ? cat(text, sec < 1.3) : talk(kind, text, { age, sec, whisper });
  // a microphone this close adds warmth; the top is taken off so that no "s" can sting
  const low = svf(x.slice(), 'lp', 210, 0.6);
  for (let i = 0; i < x.length; i++) x[i] += low[i] * 0.45;
  svf(x, 'lp', whisper ? 5200 : 6800, 0.6);
  return svf(x, 'hp', 60, 0.7);
}
/** One held "ooh" of the choir that hums under the quiet scenes. */
export function hum(midi, sec = 3.4) {
  const t = tracks(sec), f = 440 * 2 ** ((midi - 69) / 12), sum = buf(sec);
  fill(t.f1, 0, sec, 340); fill(t.f2, 0, sec, 820); fill(t.f3, 0, sec, 2300); fill(t.breath, 0, sec, 0.22);
  fill(t.voice, 0, sec, (k) => Math.min(1, (k * sec) / 0.5) * Math.min(1, ((1 - k) * sec) / 1.1)); smooth(t.voice, 0.05);
  for (let i = 0; i < t.breath.length; i++) t.breath[i] *= t.voice[i];
  for (const [cents, mouth, shake] of [[-7, 1.02, 0.09], [5, 1.12, 0.12], [1, 0.95, 0.06]]) { fill(t.f0, 0, sec, f * 2 ** (cents / 1200)); const x = throat(t, sec, { mouth, tilt: 900, open: 0.7, shake, rough: 0.003 }); for (let i = 0; i < x.length; i++) sum[i] += x[i]; }
  return sum;
}
