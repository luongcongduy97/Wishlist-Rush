// The foley table: every sound in the workshop is worked out here, sample by sample. No recordings.
// What the ASMR studies ask for (see SOUND.md): close, warm and dark; little around 5 kHz; fine detail that comes in
// separate grains and not as a steady hiss; and the small differences between two ears that say "right beside you".
// Pure number crunching with no Web Audio in it, so it runs in a worker (worker.js) and nothing in the game ever waits for it.
export const SR = 48000;
const TAU = Math.PI * 2;

/* ---------- chance, always the same from one visit to the next ---------- */
let dice = 1;
export const seed = (n) => { dice = n >>> 0; };
export function R() {
  dice = (dice + 0x6d2b79f5) | 0;
  let t = Math.imul(dice ^ (dice >>> 15), 1 | dice);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const rnd = (a, b) => a + R() * (b - a);
const near = (v, by = 0.05) => v * rnd(1 - by, 1 + by);
const pick = (a) => a[(R() * a.length) | 0];
const mix = (a, b, k) => a + (b - a) * k;
const hump = (k) => Math.sin(Math.PI * Math.min(1, Math.max(0, k)));

/* ---------- raw material ---------- */
export const buf = (sec) => new Float32Array(Math.max(1, Math.round(sec * SR)));
export const white = (sec) => { const x = buf(sec); for (let i = 0; i < x.length; i++) x[i] = R() * 2 - 1; return x; };
export function pink(sec) {   // Paul Kellet's filter: equal energy in every octave, much softer on the ear than white
  const x = buf(sec);
  let a = 0, b = 0, c = 0;
  for (let i = 0; i < x.length; i++) { const w = R() * 2 - 1; a = 0.99765 * a + w * 0.099046; b = 0.963 * b + w * 0.2965164; c = 0.57 * c + w * 1.0526913; x[i] = (a + b + c + w * 0.1848) * 0.22; }
  return x;
}
export function brown(sec) {
  const x = buf(sec);
  let a = 0;
  for (let i = 0; i < x.length; i++) { a = a * 0.996 + (R() * 2 - 1) * 0.06; x[i] = a; }
  return x;
}
/** Filter a sound in place (a state variable filter, steady even while it sweeps). f may be a function of the time in seconds. */
export function svf(x, mode, f, q = 0.707) {
  const fn = typeof f === 'function', k = 1 / q;
  let a = 0, b = 0, a1 = 0, a2 = 0, a3 = 0;
  for (let i = 0; i < x.length; i++) {
    if (i === 0 || (fn && !(i & 15))) { const g = Math.tan((Math.PI * Math.min(SR * 0.46, Math.max(15, fn ? f(i / SR) : f))) / SR); a1 = 1 / (1 + g * (g + k)); a2 = g * a1; a3 = g * a2; }
    const v3 = x[i] - b, v1 = a1 * a + a2 * v3, v2 = b + a2 * a + a3 * v3;
    a = 2 * v1 - a;
    b = 2 * v2 - b;
    x[i] = mode === 'lp' ? v2 : mode === 'bp' ? v1 * k : x[i] - k * v1 - v2;
  }
  return x;
}
/** Shape the loudness: fn gets 0..1 along the sound. */
export const shape = (x, fn) => { for (let i = 0; i < x.length; i++) x[i] *= fn(i / x.length); return x; };

/** Something struck. modes: [Hz, seconds to die away, loudness]. soft: how long the two things touch, in ms: the softer, the darker. */
export function strike(sec, modes, soft = 0.4) {
  const x = buf(sec), touch = Math.max(2, Math.round((soft / 1000) * SR)), hit = new Float32Array(touch);
  for (let i = 0; i < touch; i++) hit[i] = (1 - Math.cos((TAU * (i + 0.5)) / touch)) / touch;
  for (const [f, t60, a] of modes) {
    if (f > SR * 0.45) continue;
    const w = (TAU * f) / SR, r = 10 ** (-3 / (t60 * SR)), b1 = 2 * r * Math.cos(w), b2 = -r * r, g = a * Math.sin(w), n = Math.min(x.length, Math.round(t60 * 1.25 * SR) + touch);
    let y1 = 0, y2 = 0;
    for (let i = 0; i < n; i++) { const y = b1 * y1 + b2 * y2 + (i < touch ? hit[i] * g : 0); y2 = y1; y1 = y; x[i] += y; }
  }
  return x;
}
// What a thing is made of is mostly how its overtones are spaced and how fast they die.
const made = (ratios, times, amps) => (f, t = 1, a = 1) => ratios.map((r, i) => [near(f * r, 0.012), t * times[i], a * amps[i]]);
const WOOD = made([1, 2.42, 3.9, 5.3, 7.4], [1, 0.55, 0.34, 0.24, 0.14], [1, 0.55, 0.32, 0.18, 0.08]);
const POT = made([1, 1.006, 2.32, 2.34, 4.25, 6.63], [1, 0.95, 0.6, 0.58, 0.3, 0.16], [1, 0.7, 0.5, 0.3, 0.2, 0.08]);
const TIN = made([1, 1.47, 2.09, 2.56, 3.39, 4.08, 5.2], [1, 0.9, 0.7, 0.55, 0.42, 0.3, 0.2], [1, 0.7, 0.6, 0.4, 0.3, 0.16, 0.1]);
const BRASS = made([1, 1.004, 1.52, 2.44, 3.6], [1, 0.95, 0.7, 0.5, 0.24], [1, 0.8, 0.45, 0.3, 0.1]);
// the oak bench: a heavy board, so there is a real "thump" under the knock
const bench = (a = 1) => [[near(82), 0.14, 0.75 * a], [near(134), 0.12, 0.8 * a], [near(204), 0.1, 0.8 * a], [near(318), 0.07, 0.55 * a], [near(540), 0.045, 0.34 * a], [near(930), 0.026, 0.18 * a], [near(1750), 0.014, 0.08 * a]];

/* ---------- two ears ---------- */
export const clip = (sec, stereo = true) => ({ l: buf(sec), r: stereo ? buf(sec) : null });
/** Lay a sound into a clip as if it came from `az` (-1 = at the left ear, 1 = at the right). The far ear hears it later, quieter and duller. */
export function put(c, x, t = 0, gain = 1, az = 0) {
  const at = Math.round(t * SR);
  if (!c.r) { for (let i = 0, e = Math.min(x.length, c.l.length - at); i < e; i++) c.l[at + i] += x[i] * gain; return c; }
  az = Math.max(-1, Math.min(1, az));
  const far = Math.abs(az), a = az < 0 ? c.l : c.r, b = az < 0 ? c.r : c.l, lag = Math.round(far * 31), ga = gain * (0.78 + 0.22 * far), gb = gain * (0.78 - 0.5 * far), k = 1 - far * 0.72;
  let y = 0;
  for (let i = 0, e = Math.min(x.length, a.length - at); i < e; i++) a[at + i] += x[i] * ga;
  for (let i = 0, e = Math.min(x.length, b.length - at - lag); i < e; i++) { y += k * (x[i] - y); b[at + lag + i] += y * gb; }
  return c;
}

/* ---------- textures ---------- */
// One fold of paper giving way: a click so short that only the sheet's own ring is heard.
const snap = (body, air) => strike(0.02, [[body * rnd(0.55, 1.5), rnd(0.008, 0.016), 1], [body * rnd(1.6, 2.4), rnd(0.004, 0.008), 0.6], [rnd(7200, 11500), rnd(0.0015, 0.003), 0.5 * air]], rnd(0.05, 0.16));
/** Paper, wrapping, husks: many small folds. A few are loud and most are faint (a power law), and they come in flurries. */
function crinkle(c, t0, sec, { rate = 130, body = 1500, air = 1, az = [0, 0], env = hump, heavy = 1.35, gain = 1, wide = 0.22 } = {}) {
  const pool = Array.from({ length: 24 }, () => snap(body, air));
  let flurry = 1, next = 0;
  for (let t = 0; t < sec;) {
    if (t >= next) { flurry = R() < 0.45 ? rnd(1.6, 3.2) : rnd(0.12, 0.7); next = t + rnd(0.025, 0.11); }
    t -= Math.log(1 - R()) / (rate * flurry * Math.max(0.03, env(t / sec)));
    if (t < sec) put(c, pick(pool), t0 + t, gain * Math.min(1.6, 0.17 * (R() + 0.004) ** (-1 / heavy)) * (0.35 + 0.65 * env(t / sec)), mix(az[0], az[1], t / sec) + rnd(-wide, wide));
  }
  return c;
}
/** One surface sliding over another. grain: how many times a second it catches. f: colour, or a function of the time. */
function rub(c, t0, sec, { f = 1800, q = 0.8, grain = 160, rough = 0.6, az = [0, 0], env = hump, gain = 1, low = 0 } = {}) {
  const x = svf(svf(pink(sec), 'bp', f, q), 'lp', 4600, 0.6), g = svf(white(sec), 'lp', grain, 0.6);
  let p = 0;
  for (const v of g) p = Math.max(p, Math.abs(v));
  for (let i = 0; i < x.length; i++) x[i] *= (1 - rough + rough * 2.2 * (Math.abs(g[i]) / p) ** 1.4) * env(i / x.length);
  if (low) { const b = shape(svf(brown(sec), 'lp', 190), env); for (let i = 0; i < x.length; i++) x[i] += b[i] * low; }
  // the hand moves, so the sound walks from one ear to the other in short steps that fade into each other
  const step = 0.06, w = Math.round(step * SR);
  if (az[0] === az[1]) return put(c, x, t0, gain, az[0]);
  for (let s = 0; s * w < x.length + w; s++) {
    const seg = new Float32Array(w * 2), from = (s - 1) * w;
    for (let i = 0; i < w * 2; i++) { const j = from + i; if (j >= 0 && j < x.length) seg[i] = x[j] * (1 - Math.abs(i - w) / w); }
    const at = t0 + from / SR;
    if (at >= 0) put(c, seg, at, gain, mix(az[0], az[1], Math.min(1, (s * w) / x.length)));
    else put(c, seg.subarray(Math.round(-at * SR)), 0, gain, az[0]);
  }
  return c;
}
/** Something brittle being bitten: cracks packed close together, each with a little body behind it. */
function crunch(c, t0, sec, { rate = 90, f = 1300, dark = 4200, gain = 1, az = 0, env = (k) => (1 - k) ** 1.6 } = {}) {
  const d = clip(sec + 0.05);
  for (let t = 0; t < sec;) {
    const k = t / sec, a = Math.min(1, 0.1 * (R() + 0.01) ** -0.75) * env(k), body = svf(white(rnd(0.004, 0.018)), 'bp', f * rnd(0.5, 1.9), 1.6);
    put(d, shape(body, (u) => (1 - u) ** 2), t, a, az + rnd(-0.16, 0.16));
    put(d, strike(0.05, [[rnd(170, 330), 0.03, 0.8], [f * rnd(0.6, 1.2), 0.012, 0.5]], 0.5), t, a * 0.7, az);
    t -= Math.log(1 - R()) / (rate * Math.max(0.05, env(k)));
  }
  svf(d.l, 'lp', dark); svf(d.r, 'lp', dark);
  return lay(c, d, t0, gain);
}
function lay(c, d, t0 = 0, gain = 1) {
  const at = Math.round(t0 * SR);
  for (const s of ['l', 'r']) for (let i = 0, e = Math.min(d[s].length, c[s].length - at); i < e; i++) c[s][at + i] += d[s][i] * gain;
  return c;
}
/** A bubble: a drop of air ringing in water, its note rising as it nears the surface. */
function bubble(f, sec = 0.06, rise = 0.6) {
  const x = buf(sec);
  let p = 0;
  for (let i = 0; i < x.length; i++) { const t = i / SR; p += (TAU * f * (1 + (rise * t) / sec)) / SR; x[i] = Math.sin(p) * Math.exp((-t * 6.2) / sec) * Math.min(1, t / 0.0025); }
  return x;
}
/** A small hand-bell or the bell on a hat. It keeps clear of 5 kHz, where bells turn sharp. */
const jingle = (f = 2100, t = 0.4) => strike(t, [[near(f, 0.09), t * 0.8, 1], [near(f * 1.32, 0.04), t * 0.6, 0.6], [near(f * 1.74, 0.03), t * 0.4, 0.3], [near(f * 3.7, 0.05), t * 0.16, 0.12]], 0.16);
const wind = (sec, from, to, q = 0.9) => svf(pink(sec), 'bp', (t) => from * (to / from) ** Math.min(1, t / sec), q);

/* ---------- toy parts: what each one is made of ---------- */
const TOUCH = {
  plush(c) { rub(c, 0, 0.26, { f: 900, q: 0.6, grain: 90, az: [-0.3, 0.3], gain: 0.7 }); put(c, strike(0.2, [[88, 0.1, 1], [150, 0.07, 0.6]], 7), 0.02, 0.9); crinkle(c, 0.02, 0.22, { rate: 110, body: 620, air: 0.1, gain: 0.35 }); },
  cloth(c) { rub(c, 0, 0.3, { f: (t) => 1500 - t * 1900, q: 0.6, grain: 120, az: [0.45, -0.35], gain: 1 }); rub(c, 0.13, 0.22, { f: 1100, grain: 80, az: [-0.3, 0.2], gain: 0.6 }); put(c, strike(0.12, [[110, 0.06, 1]], 6), 0.05, 0.5); },
  vinyl(c) { for (const [t, a] of [[0, 1], [0.075, 0.3]]) put(c, strike(0.2, [[near(210), 0.07, 1], [near(365), 0.06, 0.9], [near(790), 0.035, 0.5], [near(1420), 0.018, 0.25]], 0.9), t, a, rnd(-0.2, 0.2)); rub(c, 0.03, 0.12, { f: 1300, grain: 210, gain: 0.25 }); },
  squeak(c) {   // a rubber duck, pressed gently
    const n = 0.17, x = buf(n), f0 = near(760, 0.08), y = svf(white(n), 'bp', 1500, 1.2);
    let p = 0;
    for (let i = 0; i < x.length; i++) { const k = i / x.length; p += (f0 * (0.82 + 0.42 * hump(k * 0.8 + 0.1)) * (1 + 0.012 * Math.sin(k * 60))) / SR; const s = Math.sin(TAU * p); x[i] = (s + 0.35 * Math.sin(TAU * 2 * p) + 0.12 * Math.sin(TAU * 3 * p) + y[i] * 0.5) * hump(k) ** 0.7; }
    put(c, svf(x, 'lp', 2600), 0.02, 0.55, -0.1);
    put(c, strike(0.12, [[160, 0.05, 1], [420, 0.03, 0.5]], 3), 0, 0.8);
    put(c, shape(svf(pink(0.2), 'bp', 1100, 0.8), (k) => (1 - k) ** 2 * Math.min(1, k * 9)), 0.17, 0.35, 0.15);
  },
  wood(c) { for (const [t, a, f] of [[0, 1, 430], [near(0.07, 0.2), 0.45, 520], [near(0.128, 0.1), 0.18, 480]]) put(c, strike(0.22, [...WOOD(near(f), 0.1), [near(150), 0.08, 0.7]], 0.55), t, a, rnd(-0.35, 0.35)); },
  wheels(c) { let t = 0, g = 0.03; put(c, strike(0.2, [...WOOD(330, 0.1), [120, 0.09, 1]], 0.8), 0, 1); while (t < 0.62) { t += g; g *= 1.13; put(c, strike(0.06, WOOD(near(900, 0.15), 0.028), 0.3), t, 0.34 * (1 - t / 0.75), -0.5 + t * 1.5); } rub(c, 0, 0.6, { f: 420, q: 0.7, grain: 40, az: [-0.5, 0.45], gain: 0.5, env: (k) => (1 - k) * Math.min(1, k * 12) }); },
  tin(c) { put(c, strike(0.5, TIN(near(560), 0.3), 0.5), 0, 0.8, -0.1); put(c, strike(0.3, TIN(near(820), 0.16), 0.35), near(0.085, 0.2), 0.3, 0.3); put(c, strike(0.15, [[170, 0.07, 1]], 2), 0, 0.8); },
  toaster(c) { put(c, strike(0.3, [...TIN(near(410), 0.16, 0.7), [near(135), 0.09, 1.2]], 0.9), 0, 1, -0.15); for (let i = 0; i < 9; i++) put(c, strike(0.05, [[near(1500, 0.2), 0.02, 1], [near(2600, 0.1), 0.012, 0.5]], 0.25), 0.05 + i * 0.013, 0.14, 0.2); put(c, strike(0.8, BRASS(1390, 0.7), 0.3), 0.21, 0.2, 0.25); },
  pot(c) { put(c, strike(0.35, POT(near(640), 0.17), 0.45), 0, 0.9, 0.1); put(c, strike(0.2, POT(near(910), 0.08), 0.3), near(0.09, 0.15), 0.28, -0.3); put(c, strike(0.15, [[145, 0.08, 1]], 2), 0, 0.8); crinkle(c, 0.05, 0.4, { rate: 120, body: 1100, air: 0.3, gain: 0.32, env: (k) => (1 - k) ** 2 }); },   // a few crumbs of soil
  thud(c) { put(c, strike(0.25, [[near(118), 0.09, 1.2], [near(205), 0.06, 0.8], [near(390), 0.035, 0.35]], 3.4), 0, 1); rub(c, 0.02, 0.16, { f: 1200, grain: 100, gain: 0.3, az: [-0.2, 0.3] }); },
  wet(c) { put(c, shape(svf(white(0.07), 'lp', 1500), (k) => (1 - k) ** 2), 0, 0.7, -0.1); put(c, strike(0.12, [[130, 0.05, 1]], 4), 0, 0.8); for (let i = 0; i < 6; i++) put(c, bubble(near(520, 0.45), rnd(0.035, 0.08), rnd(0.3, 0.9)), 0.03 + i * rnd(0.03, 0.055), rnd(0.2, 0.55) * (1 - i * 0.1), rnd(-0.6, 0.6)); },
  suction(c) { rub(c, 0, 0.3, { f: 700, q: 1, grain: 60, az: [-0.5, 0.5], gain: 0.5 }); for (let i = 0; i < 8; i++) { const t = 0.03 + i * rnd(0.036, 0.052); put(c, bubble(near(330 + i * 34, 0.12), 0.05, 1.5), t, rnd(0.4, 0.8), -0.7 + i * 0.2); put(c, strike(0.02, [[near(1300, 0.2), 0.006, 1]], 0.2), t + 0.001, 0.12, -0.7 + i * 0.2); } },
  spring(c) {   // a slack coil: its note wobbles as the waves run up and down the wire
    const n = 0.95, x = buf(n), f = near(148);
    let p = 0;
    for (let i = 0; i < x.length; i++) { const t = i / SR, w = 1 + 0.3 * Math.exp(-t * 3.6) * Math.sin(TAU * 11.5 * t + 1); p += (f * w) / SR; x[i] = (Math.sin(TAU * p) + 0.45 * Math.sin(TAU * 2.76 * p) + 0.2 * Math.sin(TAU * 5.4 * p) * Math.exp(-t * 6)) * Math.exp(-t * 4.6) * Math.min(1, t / 0.004); }
    put(c, x, 0, 0.55, -0.1); put(c, x, 0.013, 0.3, 0.55);
    for (let i = 0; i < 6; i++) put(c, strike(0.06, [[near(1250, 0.1), 0.03, 1], [near(2300), 0.015, 0.4]], 0.3), i * 0.043, 0.1 * (1 - i / 7), i % 2 ? 0.5 : -0.5);
  },
  rocket(c) { put(c, strike(0.5, [...TIN(near(330), 0.32, 0.8), [near(105), 0.1, 1.1]], 0.9), 0, 0.9, 0); crinkle(c, 0.06, 0.42, { rate: 240, body: 2300, air: 0.9, gain: 0.4, az: [0.4, -0.2], env: (k) => (1 - k) ** 1.4 }); },   // and a fuse that is only thinking about it
  feather(c) { for (let i = 0; i < 6; i++) { const s = i % 2 ? 0.55 : -0.55, a = 1 - i * 0.13; put(c, shape(svf(pink(0.085), 'bp', 620 + i * 30, 0.6), (k) => hump(k) ** 1.5), i * 0.078, 1.3 * a, s); rub(c, i * 0.078, 0.07, { f: 2300, q: 0.7, grain: 240, gain: 0.2 * a, az: [s, s] }); } },
  crown(c) {   // set down on its rim, it rolls round faster and faster until it lies flat
    let t = 0, g = 0.105;
    for (let i = 0; i < 13; i++) { put(c, strike(0.55, BRASS(near(1240, 0.02) * (i % 2 ? 1.06 : 1), 0.42 * (1 - i * 0.04)), 0.3), t, 0.5 * 0.83 ** i, Math.sin(i * 1.9) * 0.5); t += g; g *= 0.83; }
    put(c, strike(0.12, [[190, 0.05, 1]], 2), 0, 0.5);
  },
  felt(c) { put(c, strike(0.2, [[near(150), 0.09, 1], [near(262), 0.06, 0.7], [near(480), 0.03, 0.2]], 4.5), 0, 1.1); rub(c, 0.02, 0.24, { f: 1000, q: 0.6, grain: 100, az: [0.35, -0.3], gain: 0.6 }); },
  brush(c) { for (const [t, a] of [[0, -0.6], [0.15, 0.5], [0.29, -0.3]]) rub(c, t, 0.15, { f: 1500, q: 0.7, grain: 260, rough: 0.95, az: [a, -a], gain: 0.8, low: 0.15 }); },
  shades(c) { for (const [t, a, s] of [[0, 1, -0.4], [0.105, 0.7, 0.4]]) put(c, strike(0.06, [[near(880), 0.022, 1], [near(1530), 0.016, 0.6], [near(2700), 0.008, 0.3], [240, 0.02, 0.8]], 0.28), near(t), a, s); },
  cup(c) { put(c, strike(0.7, POT(near(1180), 0.5), 0.25), 0, 0.4, -0.35); put(c, strike(0.6, POT(near(1390), 0.4), 0.25), 0.07, 0.3, 0.35); put(c, strike(0.15, [[160, 0.07, 1]], 2), 0, 0.7); for (let i = 0; i < 5; i++) put(c, bubble(near(360, 0.3), 0.09, 0.4), 0.1 + i * 0.07, 0.4, rnd(-0.4, 0.4)); },
};
/** Which part is made of what. */
export const FEEL = { teddy: 'plush', dino: 'vinyl', robot: 'tin', duck: 'squeak', pony: 'wood', cactus: 'pot', toaster: 'toaster', potato: 'thud', fish: 'wet', wheels: 'wheels', rocket: 'rocket', spring: 'spring', tentacles: 'suction', wings: 'feather', cape: 'cloth', crown: 'crown', tophat: 'felt', moustache: 'brush', shades: 'shades', socks: 'cloth', cocoa: 'cup', pillow: 'plush', hug: 'plush' };

/* ---------- pencil ---------- */
function stroke(c, t0, sec, az, gain = 1, up = false) {
  put(c, strike(0.05, [[near(310), 0.03, 1], [near(1100), 0.012, 0.5], [near(2300), 0.006, 0.25]], 0.35), t0, 0.35 * gain, az[0]);   // the point touches down
  rub(c, t0 + 0.004, sec, { f: (t) => 1150 + 1000 * hump(t / sec), q: 1.2, grain: 300, rough: 0.85, az, gain: 1.3 * gain, low: 0.35, env: (k) => (up ? k ** 0.5 * (1 - k) ** 0.35 : hump(k) ** 0.6) });
}

/* ---------- the sounds ---------- */
// name: [how many versions, loudness in LUFS over its loudest 100 ms, seconds, how to make it (clip, which version)]
// The first ones are needed first, so they are made first.
export const SOUNDS = {
  click: [5, -25, 0.16, (c, i) => {   // a well-oiled wooden key: down, and a smaller up
    const f = near(205, 0.08);
    put(c, strike(0.12, [[f, 0.055, 1], [f * 2.1, 0.035, 0.7], [f * 4.6, 0.016, 0.3], [near(2300), 0.007, 0.14]], 1.1), 0, 1, -0.12);
    put(c, strike(0.08, [[f * 1.5, 0.03, 0.8], [f * 3.4, 0.014, 0.5], [near(2700), 0.006, 0.16]], 0.6), 0.052 + i * 0.003, 0.4, 0.16);
  }],
  hover: [4, -40, 0.08, (c) => { put(c, strike(0.07, [[near(420, 0.1), 0.03, 1], [near(900, 0.1), 0.014, 0.4]], 1.6), 0, 1); }],
  letter: [3, -24, 1.25, (c) => {   // out of the envelope, one fold, two folds, smoothed flat with the side of a hand
    rub(c, 0, 0.3, { f: (t) => 1500 + t * 3000, q: 0.7, grain: 230, az: [-0.8, 0.1], gain: 0.6, low: 0.4 });
    crinkle(c, 0.04, 0.3, { rate: 120, body: 1400, az: [-0.6, 0.2], gain: 0.8 });
    for (const [t, a] of [[0.33, 0.45], [0.52, -0.4]]) { crinkle(c, t, 0.13, { rate: 420, body: 1050, az: [a, a * 0.5], gain: 1.2, env: (k) => (1 - k) ** 1.5 }); put(c, strike(0.09, [[near(230), 0.04, 1], [near(520), 0.025, 0.6]], 1.2), t, 0.5, a); }
    rub(c, 0.7, 0.5, { f: (t) => 1500 - 700 * t, q: 0.6, grain: 130, az: [-0.55, 0.75], gain: 0.42, low: 0.6 });
    crinkle(c, 0.7, 0.45, { rate: 80, body: 1300, az: [-0.4, 0.6], gain: 0.5 });
  }],
  check: [4, -28, 0.36, (c) => { stroke(c, 0, near(0.065, 0.1), [-0.5, -0.42], 0.8); stroke(c, near(0.095, 0.05), near(0.15, 0.1), [-0.42, -0.1], 1, true); }],
  bench: [4, -23, 0.3, (c) => { put(c, strike(0.28, bench(), 1.5), 0, 1, rnd(-0.1, 0.1)); }],
  tray: [3, -31, 0.25, (c) => { put(c, strike(0.2, WOOD(near(560, 0.06), 0.07), 0.6), 0, 0.8, -0.2); put(c, strike(0.15, WOOD(near(640, 0.06), 0.045), 0.6), near(0.07), 0.35, 0.3); }],
  ...Object.fromEntries(Object.keys(TOUCH).map((k) => ['t_' + k, [3, k === 'crown' || k === 'spring' ? -27 : -24.5, k === 'spring' || k === 'toaster' ? 1.05 : k === 'crown' || k === 'cup' ? 0.95 : 0.75, TOUCH[k]]])),
  bomp: [2, -23, 0.7, (c, i) => {   // "uh-oh" on two wooden bars
    for (const [t, m] of [[0, 62], [0.17, 58]]) { const f = 440 * 2 ** ((m + i - 69) / 12); put(c, strike(0.5, [[f, 0.34, 1], [f * 3.98, 0.09, 0.3], [f * 9.6, 0.02, 0.04], [near(95), 0.07, 0.5]], 2.6), t, 1, t ? 0.25 : -0.25); }
  }],
  bite: [4, -22.5, 0.36, (c) => {   // somebody has a cookie
    crunch(c, 0, 0.1, { rate: 430, f: 1500, dark: 5200, gain: 1 });
    crunch(c, 0.09, 0.2, { rate: 170, f: 1200, dark: 3600, gain: 0.6 });
    put(c, strike(0.16, [[near(105), 0.06, 1], [near(240), 0.04, 0.7]], 2), 0, 0.8);
  }],
  munch: [5, -30, 0.24, (c) => {   // ...and chews it, mouth closed
    crunch(c, 0, 0.17, { rate: 130, f: 780, dark: 1500, gain: 1, az: rnd(-0.35, 0.35), env: (k) => hump(k * 0.85 + 0.12) });
    put(c, shape(svf(brown(0.16), 'lp', 260), hump), 0.02, 0.5);
  }],
  poof: [2, -23, 0.95, (c) => {   // a cardboard box springs open, tissue paper inside
    put(c, shape(svf(brown(0.4), 'lp', (t) => 420 - 700 * t), (k) => Math.min(1, k * 8) * (1 - k) ** 1.6), 0, 1.6);
    for (const [t, a, g] of [[0, 0, 1], [0.1, -0.5, 0.5], [0.16, 0.5, 0.45], [0.25, 0.1, 0.3]]) put(c, strike(0.18, [[near(165), 0.06, 1], [near(300), 0.05, 0.8], [near(520), 0.03, 0.45], [near(1150), 0.012, 0.16]], 1.5), t, g, a);
    crinkle(c, 0.12, 0.7, { rate: 190, body: 1900, air: 0.7, az: [-0.6, 0.6], gain: 0.7, env: (k) => (1 - k) ** 1.2 });
  }],
  wrap1: [2, -22.5, 1.0, (c) => {   // the paper goes round, and a thumb runs down the crease
    crinkle(c, 0, 0.55, { rate: 330, body: 1250, az: [-0.95, 0.95], gain: 1, wide: 0.3 });
    rub(c, 0, 0.42, { f: 1300, q: 0.6, grain: 150, az: [-0.9, 0.9], gain: 0.4, low: 0.5 });
    rub(c, 0.5, 0.24, { f: (t) => 1300 + t * 7000, q: 1.5, grain: 420, rough: 0.8, az: [0.7, -0.6], gain: 1.2, env: (k) => k ** 0.7 * (1 - k) ** 0.25 });
    put(c, strike(0.14, bench(0.5), 2), 0.74, 0.5, -0.4);
  }],
  wrap2: [2, -24, 0.85, (c) => {   // satin ribbon, twice round, and one curl off a scissor blade
    rub(c, 0, 0.3, { f: (t) => 750 + t * 1900, q: 0.9, grain: 420, rough: 0.5, az: [-0.85, 0.7], gain: 1 });
    rub(c, 0.24, 0.26, { f: (t) => 850 + t * 2200, q: 0.9, grain: 420, rough: 0.5, az: [0.85, -0.6], gain: 1 });
    rub(c, 0.52, 0.2, { f: (t) => 1200 + t * 6500, q: 2.2, grain: 700, rough: 0.7, az: [-0.2, 0.75], gain: 1.1, env: (k) => k ** 1.3 * (1 - k) ** 0.3 });
  }],
  wrap3: [2, -24, 0.95, (c) => {   // the bow is pulled tight, and there is a bell on it
    rub(c, 0, 0.17, { f: (t) => 1000 + t * 7000, q: 1.2, grain: 260, rough: 0.7, az: [-0.6, -0.1], gain: 1.2, env: (k) => k * (1 - k) ** 0.3 * 1.6 });
    rub(c, 0.03, 0.17, { f: (t) => 1100 + t * 7000, q: 1.2, grain: 260, rough: 0.7, az: [0.6, 0.1], gain: 1.2, env: (k) => k * (1 - k) ** 0.3 * 1.6 });
    put(c, strike(0.14, [[130, 0.06, 1], [280, 0.04, 0.6]], 3), 0.19, 0.9);
    for (const [t, a, g] of [[0.2, -0.3, 0.32], [0.29, 0.35, 0.24], [0.41, 0, 0.13]]) put(c, jingle(1900, 0.5), t, g, a);
  }],
  launch: [2, -23, 0.9, (c) => {   // a soft pneumatic post: the breath in, then up the pipe
    put(c, strike(0.2, [[92, 0.1, 1], [180, 0.07, 0.6]], 5), 0, 1);
    const x = wind(0.62, 260, 1250, 1.1), y = wind(0.62, 180, 620, 3);
    shape(x, (k) => Math.min(1, k * 4) * (1 - k) ** 0.7); shape(y, (k) => hump(k));
    put(c, x, 0.05, 1.2, -0.25); put(c, y, 0.06, 1.6, 0.3);
    const s = buf(0.45); let p = 0;
    for (let i = 0; i < s.length; i++) { const k = i / s.length; p += (68 + 120 * k * k) / SR; s[i] = Math.sin(TAU * p) * hump(k); }
    put(c, s, 0.05, 0.4);
  }],
  gulp: [3, -25, 0.8, (c) => {   // ...and the brass mouth of the chute swallows it
    put(c, bubble(near(150), 0.13, 1.3), 0, 1.2); put(c, strike(0.7, [[near(232), 0.42, 0.7], [near(466), 0.3, 0.35], [near(705), 0.2, 0.2], [near(1480), 0.12, 0.07]], 2.4), 0.05, 0.7, 0.15);
    put(c, shape(wind(0.4, 900, 320), (k) => (1 - k) ** 2), 0.04, 0.8, -0.2);
  }],
  stamp: [3, -22.5, 0.42, (c) => {   // off the ink pad, down on the paper
    rub(c, 0, 0.06, { f: 800, q: 0.8, grain: 90, gain: 0.7, env: (k) => k });
    put(c, strike(0.28, [[near(82), 0.12, 1.3], [near(150), 0.09, 1], [near(300), 0.05, 0.5], [near(720), 0.02, 0.2]], 2.4), 0.06, 1);
    crinkle(c, 0.062, 0.05, { rate: 260, body: 1300, gain: 0.6, env: (k) => 1 - k });
    put(c, bubble(near(420), 0.03, 1), 0.23, 0.18, 0.1); rub(c, 0.22, 0.07, { f: 1000, grain: 110, gain: 0.35 });   // it lets go of the ink
  }],
  pin: [3, -26, 0.5, (c) => {   // a wooden frame goes up on the wall and settles
    put(c, strike(0.25, [...WOOD(near(300), 0.1), [near(112), 0.1, 1]], 1), 0, 1, -0.1); put(c, strike(0.15, WOOD(near(410), 0.05), 0.7), near(0.09), 0.4, 0.3);
    rub(c, 0.12, 0.2, { f: 900, q: 1, grain: 60, rough: 0.9, gain: 0.35, az: [-0.3, 0.3] });
  }],
  tick: [4, -27.5, 0.1, (c, i) => { const f = i % 2 ? 1 : 1.22; put(c, strike(0.09, [[near(430 * f, 0.02), 0.03, 1], [near(1180 * f, 0.02), 0.014, 0.7], [near(2350 * f, 0.02), 0.007, 0.22], [130, 0.03, 0.5]], 0.4), 0, 1, i % 2 ? 0.2 : -0.2); put(c, strike(0.04, [[near(1500 * f), 0.008, 1]], 0.25), 0.017, 0.16); }],
  plate: [2, -25, 0.8, (c) => { put(c, strike(0.75, POT(near(1020), 0.5), 0.5), 0, 0.5, -0.15); crunch(c, 0.012, 0.03, { rate: 160, f: 1100, dark: 2600, gain: 0.35 }); put(c, strike(0.4, POT(near(1020), 0.22), 0.5), 0.085, 0.2, 0.2); put(c, strike(0.12, [[150, 0.06, 1]], 3), 0, 0.7); }],   // a cookie put down on china
  boot: [4, -23, 0.7, (c) => {   // Santa on old floorboards
    put(c, strike(0.4, [[near(56), 0.18, 1], [near(92), 0.14, 1], [near(146), 0.1, 0.9], [near(233), 0.06, 0.4], [near(410), 0.03, 0.15]], 5), 0, 1);
    put(c, strike(0.2, bench(0.4), 2), near(0.085), 0.55, 0.15);   // heel, then toe
    const x = buf(0.3); let p = 0; const f = near(290, 0.2);       // leather and a board both creak: they stick, and slip, and stick
    for (let i = 0; i < x.length; i++) { const k = i / x.length; p += (34 + 40 * k + 9 * Math.sin(k * 21)) / SR; if (p >= 1) { p -= 1; x[i] = rnd(0.6, 1); } }
    put(c, shape(svf(svf(x, 'bp', f, 7), 'lp', 1400), (k) => hump(k) ** 1.5), 0.1, 2.2, rnd(-0.4, 0.4));
    for (let i = 0; i < 3; i++) put(c, jingle(rnd(1700, 2500), 0.24), 0.02 + i * rnd(0.03, 0.07), 0.035, rnd(-0.5, 0.5));
  }],
  slipper: [4, -30, 0.36, (c) => { put(c, strike(0.15, [[near(96), 0.07, 1], [near(190), 0.05, 0.5]], 7), 0.04, 1); rub(c, 0, 0.26, { f: 900, q: 0.6, grain: 110, az: [-0.25, 0.25], gain: 0.8 }); }],
  hop: [3, -32, 0.45, (c) => { put(c, strike(0.15, [[near(140), 0.06, 1], [near(310), 0.035, 0.5]], 3), 0, 1); for (const [t, g] of [[0.01, 0.12], [0.08, 0.07]]) put(c, jingle(near(2300), 0.34), t, g, rnd(-0.4, 0.4)); }],
  parcel: [4, -33, 0.18, (c) => { put(c, strike(0.15, [[near(180, 0.1), 0.05, 1], [near(330, 0.1), 0.04, 0.7], [near(610, 0.1), 0.02, 0.3]], 1.8), 0, 1); }],
  tear: [2, -23.5, 1.1, (c) => {   // off comes the wrapping
    for (const [t, d, a, b] of [[0, 0.36, -0.8, 0.5], [0.4, 0.42, 0.8, -0.5]]) { crinkle(c, t, d, { rate: 700, body: 1350, air: 0.6, az: [a, b], gain: 1, heavy: 1.8, env: (k) => k ** 0.5 * (1 - k) ** 0.3 }); rub(c, t, d, { f: (u) => 1000 + u * 1800, q: 0.9, grain: 90, rough: 0.9, az: [a, b], gain: 0.5, env: (k) => k ** 0.5 * (1 - k) ** 0.3, low: 0.3 }); }
    crinkle(c, 0.75, 0.32, { rate: 120, body: 1200, gain: 0.7, az: [-0.4, 0.4] });
  }],
  paper: [3, -26, 0.75, (c) => { rub(c, 0, 0.24, { f: (t) => 1300 + 3200 * t, q: 0.7, grain: 210, az: [0.7, -0.5], gain: 1, low: 0.4 }); crinkle(c, 0.03, 0.5, { rate: 100, body: 1350, az: [0.5, -0.5], gain: 0.8 }); put(c, shape(svf(pink(0.12), 'bp', 620, 0.8), hump), 0.2, 0.8, -0.3); }],
  hat: [1, -27, 1.1, (c) => { rub(c, 0, 0.42, { f: (t) => 1000 - 500 * t, q: 0.6, grain: 120, az: [0.4, -0.4], gain: 1.1, low: 0.4 }); rub(c, 0.46, 0.3, { f: 800, q: 0.6, grain: 90, az: [-0.3, 0.3], gain: 0.7 }); for (const [t, g] of [[0.12, 0.2], [0.27, 0.13], [0.5, 0.2], [0.6, 0.1]]) put(c, jingle(near(2050, 0.05), 0.55), t, g, rnd(-0.4, 0.4)); }],
  blind: [1, -25, 2.5, (c) => {   // the cord runs over its wheel, the cloth rolls up, and the end of it flaps
    for (let i = 0; i < 26; i++) { const t = 0.05 + 2 * (1 - (1 - i / 26) ** 0.72); put(c, strike(0.07, [...WOOD(near(760, 0.06), 0.03), [near(210), 0.03, 0.5]], 0.45), t, 0.55 * rnd(0.7, 1), -0.35 + 0.02 * i); }
    rub(c, 0, 2.1, { f: (t) => 520 + 330 * t, q: 0.6, grain: 16, rough: 0.8, az: [-0.4, 0.4], gain: 0.5, low: 0.5 });
    for (const [t, g] of [[2.08, 1], [2.2, 0.55], [2.3, 0.3]]) put(c, shape(svf(pink(0.09), 'bp', 700, 0.7), (k) => (1 - k) ** 2 * Math.min(1, k * 10)), t, 2 * g, 0.3);
  }],
  sigh: [1, -31, 1.2, (c) => { put(c, shape(svf(pink(1.1), 'bp', (t) => 900 - 480 * t, 0.9), (k) => Math.min(1, k * 5) * (1 - k) ** 1.4), 0, 1); }],
  // the room itself
  ember: [10, -36, 0.16, (c, i) => {   // the stove round the corner: single sparks, some of them with a log behind
    const a = rnd(-0.5, 0.5);
    for (let k = 0, t = 0; k < 1 + (i % 4); k++, t += rnd(0.004, 0.035)) put(c, strike(0.03, [[rnd(700, 1900), rnd(0.004, 0.01), 1], [rnd(2100, 3400), 0.004, 0.6], [rnd(7000, 10000), 0.0015, 0.3]], 0.1), t, rnd(0.3, 1), a);
    if (i % 3 === 0) put(c, strike(0.14, [[near(150, 0.2), 0.06, 1], [near(290, 0.2), 0.04, 0.6]], 1.4), 0, 0.9, a);
  }],
  chirp: [9, -31, 1.3, (c, i) => {   // blackbirds: slow, round whistles that slide into each other. A last twitter on some.
    const base = rnd(1450, 2050), n = 2 + (i % 4), away = rnd(-0.7, 0.7);
    let t = 0.01;
    for (let k = 0; k < n && t < 1; k++) {
      const d = rnd(0.09, 0.2), f0 = base * pick([1, 1.125, 1.26, 1.335, 1.5]), f1 = f0 * rnd(0.82, 1.2), x = buf(d), v = R() < 0.3 ? 28 : 0;
      let p = 0;
      for (let j = 0; j < x.length; j++) { const u = j / x.length; p += (mix(f0, f1, u * u * (3 - 2 * u)) * (1 + (v ? 0.03 * Math.sin(TAU * v * u * d) : 0))) / SR; x[j] = (Math.sin(TAU * p) + 0.05 * Math.sin(TAU * 2 * p)) * hump(u) ** 0.8; }
      put(c, x, t, rnd(0.5, 1), away);
      t += d + rnd(0.02, 0.09);
    }
    if (i % 3 === 0) for (let k = 0; k < 6; k++) { const x = buf(0.028); let p = 0; for (let j = 0; j < x.length; j++) { const u = j / x.length; p += (base * (1.75 - 0.35 * u)) / SR; x[j] = Math.sin(TAU * p) * hump(u); } put(c, x, Math.min(1.24, t + k * 0.036), 0.22, away); }
  }],
  night: [1, -45, 13, (c) => { for (const [s, k] of [['l', 0], ['r', 2]]) air(c[s], (t) => 210 + 90 * Math.sin((TAU * t * 2) / 11 + k) + 50 * Math.sin((TAU * t * 3) / 11), 0.75, 90); loop(c, 2); }],   // snow wind behind the glass, a stove breathing
  day: [1, -46, 11, (c) => { for (const [s, k] of [['l', 0], ['r', 1.4]]) { air(c[s], (t) => 700 + 260 * Math.sin((TAU * t * 2) / 9 + k), 1, 40); const x = svf(pink(11), 'bp', 2300, 0.5); for (let i = 0; i < x.length; i++) { const t = i / SR; c[s][i] += x[i] * 0.45 * Math.max(0, Math.sin((TAU * t) / 9 + k) * 0.5 + 0.35 * Math.sin((TAU * t * 5) / 9)) ** 1.5; } } loop(c, 2); }],   // a June morning with leaves in it
  belt: [1, -38, 1.8, (c) => {   // one turn of four slats. Played faster when the belt runs faster
    for (let i = 0; i < 4; i++) { put(c, strike(0.12, [...WOOD(near(390, 0.05), 0.04, 0.7), [near(120), 0.06, 1]], 1.3), 0.03 + i * 0.45, rnd(0.7, 1), rnd(-0.6, 0.6)); put(c, strike(0.08, WOOD(near(520, 0.05), 0.03), 1), 0.12 + i * 0.45, 0.25, rnd(-0.6, 0.6)); }
    for (const s of ['l', 'r']) { const x = svf(svf(brown(1.8), 'lp', 260), 'hp', 80), n = x.length; for (let i = 0; i < n; i++) { const k = Math.min(1, i / 6000, (n - i) / 6000); c[s][i] += x[i] * 0.2 * k; } }
  }],
  room: [1, 0, 1.15, (c) => {   // the echo of a small room full of wood and wool
    for (const s of ['l', 'r']) {
      const x = svf(white(1.1), 'lp', (t) => 5200 * Math.exp(-t * 3.4) + 500, 0.6);
      for (let i = 0; i < x.length; i++) c[s][i] = x[i] * Math.exp((-6.9 * i) / SR / 0.85) * Math.min(1, i / 900) * 0.5;
      for (let k = 0; k < 9; k++) { const at = Math.round(rnd(0.004, 0.042) * SR), w = strike(0.01, [[rnd(500, 1500), 0.006, 1]], 0.3); for (let i = 0; i < w.length; i++) c[s][at + i] += w[i] * rnd(0.5, 1) * (1 - k / 12); }
      let e = 0; for (const v of c[s]) e += v * v;
      e = Math.sqrt(e); for (let i = 0; i < c[s].length; i++) c[s][i] /= e;
    }
  }],
};
function air(out, f, q, low) { const x = svf(pink(out.length / SR), 'bp', f, q), b = svf(svf(brown(out.length / SR), 'lp', low), 'hp', 70); for (let i = 0; i < out.length; i++) out[i] += x[i] + b[i] * 0.5; }   // nothing below what a small speaker can move
// Fade the last seconds into the first, so that the join cannot be heard.
function loop(c, sec) {
  const n = Math.round(sec * SR);
  for (const s of ['l', 'r']) { const x = c[s], m = x.length - n, y = x.slice(0, m); for (let i = 0; i < n; i++) { const k = i / n; y[i] = x[i] * Math.sqrt(k) + x[m + i] * Math.sqrt(1 - k); } c[s] = y; }
}

/* ---------- instruments: one note every few keys, bent to reach the ones between ---------- */
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
const span = (a, b, by) => Array.from({ length: Math.floor((b - a) / by) + 1 }, (_, i) => a + i * by);
/** name: [notes, loudness, seconds, how to make one] */
export const NOTES = {
  box: [span(67, 103, 4), -25, 2.4, (c, m) => {   // a music box: a steel tine, the comb it is cut from and the wooden case
    const f = hz(m), t = 2.1 * Math.min(1.2, (520 / f) ** 0.55);
    put(c, strike(2.4, [[f, t, 1], [f * 1.0016, t * 0.9, 0.55], [f * 2.0, t * 0.45, 0.12], [f * 6.27, t * 0.14, f < 1300 ? 0.16 : 0.05], [near(2900), 0.012, 0.1], [near(410), 0.03, 0.12], [near(190), 0.05, 0.12]], 0.36));
  }],
  thumb: [span(60, 100, 4), -23, 1.5, (c, m) => {   // a thumb piano, for things the player does right
    const f = hz(m), t = 1.15 * Math.min(1.2, (420 / f) ** 0.5);
    put(c, strike(1.5, [[f, t, 1], [f * 2.0, t * 0.3, 0.1], [f * 5.4, t * 0.1, f < 900 ? 0.12 : 0.03], [near(215), 0.07, 0.5], [near(118), 0.08, 0.4]], 1.4));
    put(c, strike(0.02, [[near(1500), 0.006, 1]], 0.4), 0, 0.07);   // the nail lets go
  }],
  felt: [span(43, 83, 4), -25, 2.8, (c, m) => {   // an old upright with a strip of felt across the strings, and a microphone right by the hammers
    const f = hz(m), t0 = 3.4 * Math.min(1.3, (220 / f) ** 0.5), modes = [];
    for (let k = 1; k < 14 && f * k < 5200; k++) { const g = (Math.abs(Math.sin((k * Math.PI) / 7.6)) + 0.12) * k ** -1.05 * Math.exp(-k * 0.13), h = f * k * Math.sqrt(1 + 0.00035 * k * k); modes.push([h * 0.9997, t0 / (1 + 0.5 * k), g], [h * 1.0004, (t0 * 1.3) / (1 + 0.6 * k), g * 0.6]); }
    put(c, strike(2.8, modes, 2));
    put(c, strike(0.12, [[near(92), 0.06, 1], [near(170), 0.05, 0.6]], 6), 0, 0.16);
    put(c, shape(svf(pink(0.05), 'lp', 900), (k) => (1 - k) ** 2), 0, 0.05);
  }],
  bass: [span(31, 55, 4), -24, 1.25, (c, m) => {
    const f = hz(m), modes = [];
    for (let k = 1; k < 9; k++) modes.push([f * k * (1 + 0.0002 * k * k), 1.15 / (1 + 0.55 * k), k ** -1.25 * (0.3 + Math.abs(Math.sin(k * 0.9)))]);
    put(c, strike(1.25, modes, 4)); put(c, shape(svf(pink(0.03), 'bp', 700, 0.8), (k) => 1 - k), 0, 0.12);
  }],
  chime: [span(55, 79, 8), -24, 3.6, (c, m) => { const f = hz(m); put(c, strike(3.6, [[f, 3.4, 1], [f * 1.0012, 3, 0.7], [f * 0.5, 2.6, 0.22], [f * 2.76, 1.3, 0.26], [f * 5.4, 0.4, 0.06], [near(130), 0.1, 0.3]], 1.8)); }],   // the clock on the wall
  sleigh: [[0, 1, 2], -34, 0.3, (c) => { for (let i = 0; i < 9; i++) put(c, jingle(rnd(2300, 3300), rnd(0.12, 0.24)), 0.004 + R() ** 1.4 * 0.05, rnd(0.3, 1)); }],
  brush: [[0, 1, 2], -31, 0.2, (c) => { rub(c, 0, 0.16, { f: 1300, q: 0.6, grain: 300, rough: 0.7, gain: 1, env: (k) => Math.min(1, k * 14) * (1 - k) ** 1.8 }); }],
  heart: [[0, 1], -26, 0.22, (c) => { put(c, strike(0.2, [[near(54), 0.13, 1], [near(98), 0.06, 0.4]], 6)); }],
};

/* ---------- levels ---------- */
// Loudness the way broadcasters measure it (ITU-R BS.1770, at 48 kHz), over the loudest 100 ms.
export function loudness(c) {
  const hop = 1200, sums = [];
  for (const x of c.r ? [c.l, c.r] : [c.l, c.l]) {
    let a1 = 0, a2 = 0, b1 = 0, b2 = 0, c1 = 0, c2 = 0, d1 = 0, d2 = 0, e = 0;
    for (let i = 0; i < x.length; i++) {
      const v = 1.53512485958697 * x[i] - 2.69169618940638 * a1 + 1.19839281085285 * a2 + 1.69065929318241 * b1 - 0.73248077421585 * b2;
      a2 = a1; a1 = x[i]; b2 = b1; b1 = v;
      const w = v - 2 * c1 + c2 + 1.99004745483398 * d1 - 0.99007225036621 * d2;
      c2 = c1; c1 = v; d2 = d1; d1 = w;
      e += w * w;
      if ((i + 1) % hop === 0 || i === x.length - 1) { const k = (i / hop) | 0; sums[k] = (sums[k] ?? 0) + e; e = 0; }
    }
  }
  let top = 1e-12;
  for (let i = 0; i < sums.length; i++) top = Math.max(top, (sums[i] + (sums[i + 1] ?? 0) + (sums[i + 2] ?? 0) + (sums[i + 3] ?? 0)) / (hop * 4));
  return -0.691 + 10 * Math.log10(top);
}
/** Set the level, cut the silence off the end and leave no clicks at either edge. */
export function settle(c, lufs, trim = true) {
  const g = 10 ** ((lufs - loudness(c)) / 20), all = c.r ? [c.l, c.r] : [c.l];
  let end = 0, peak = 0;
  for (const x of all) for (let i = 0; i < x.length; i++) { const v = Math.abs((x[i] *= g)); if (v > peak) peak = v; if (v > 0.0003 && i > end) end = i; }
  const down = peak > 0.45 ? 0.45 / peak : 1, n = trim ? Math.min(c.l.length, end + 480) : c.l.length;
  for (const x of all) { for (let i = 0; i < n; i++) x[i] *= down; if (trim) for (let i = 0; i < 480 && i < n; i++) x[n - 1 - i] *= i / 480; }
  return { l: c.l.slice(0, n), r: c.r && c.r.slice(0, n) };
}
const LOOPS = ['night', 'day', 'belt', 'room'];
/** Everything there is to make, in the order it is needed: [name, version or note, () => clip]. */
export function* everything() {
  const each = function* (table, stereo) { for (const [name, [list, lufs, sec, make]] of Object.entries(table)) for (const i of typeof list === 'number' ? Array(list).keys() : list) yield [name, i, () => { seed(name.length * 7919 + name.charCodeAt(0) * 104729 + name.charCodeAt(name.length - 1) * 31 + i * 1299709); const c = clip(sec, stereo); make(c, i); return name === 'room' ? c : settle(c, lufs, !LOOPS.includes(name)); }]; };
  yield* [...each(SOUNDS, true)].filter(([n]) => ['click', 'room', 'night'].includes(n));
  yield* each(NOTES, false);
  yield* [...each(SOUNDS, true)].filter(([n]) => !['click', 'room', 'night'].includes(n));
}
