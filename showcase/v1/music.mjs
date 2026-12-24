// The music, written and synthesised here (no samples, no generators). node music.mjs → music.wav
// Warm and unhurried in F; a light lift in the middle; after midnight it turns a little sad; it ends relieved.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { SHOTS, timeline } from './shots.mjs';

const SR = 48000, { starts, total } = timeline(), N = Math.ceil((total + 0.2) * SR);
const dry = [new Float32Array(N), new Float32Array(N)], wet = [new Float32Array(N), new Float32Array(N)];
const at = (id) => starts[SHOTS.findIndex((s) => s.id === id)];
let seed = 5;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const midi = (s) => NOTE[s[0]] + (s.includes('b', 1) ? -1 : s.includes('#') ? 1 : 0) + 12 * (+s.at(-1) + 1);

function put(t, len, pan, send, wave) {
  const i0 = Math.max(0, Math.round(t * SR)), n = Math.min(N - i0, Math.round(len * SR));
  const l = Math.cos(((pan + 1) * Math.PI) / 4), r = Math.sin(((pan + 1) * Math.PI) / 4);
  for (let i = 0; i < n; i++) {
    const s = wave(i / SR) * Math.min(1, (n - i) / 900), k = i0 + i;
    dry[0][k] += s * l; dry[1][k] += s * r;
    wet[0][k] += s * l * send; wet[1][k] += s * r * send;
  }
}
// felt piano: a few slightly stretched partials, each dying at its own speed
function piano(t, note, vel = 0.5, len = 3) {
  const m = midi(note), f = hz(m), P = [1, 0.42, 0.18, 0.09, 0.045, 0.02], ph = P.map(() => rnd() * 3.14);
  const slow = 2.6 * 2 ** ((60 - m) / 30);
  put(t + rnd() * 0.008, len + 0.5, (m - 62) / 40, 0.34, (x) => {
    let s = 0;
    for (let k = 0; k < P.length; k++) {
      const n = k + 1;
      s += P[k] * Math.exp((-x * (1 + 0.8 * k)) / slow) * Math.sin(6.2832 * f * n * Math.sqrt(1 + 0.00035 * n * n) * x + ph[k]);
    }
    const hammer = x < 0.03 ? rnd() * 0.05 * (1 - x / 0.03) : 0;
    return (s + hammer) * vel * 0.2 * Math.min(1, x / 0.007) * (x > len ? Math.exp(-(x - len) * 7) : 1);
  });
}
// soft strings under it all: pairs of detuned voices with a slow swell
function pad(t, notes, len, vel = 0.3) {
  notes.forEach((note, j) => {
    const f = hz(midi(note));
    for (const [d, pan] of [[0.997, -0.6], [1.003, 0.6]]) {
      const ph = rnd() * 3.14;
      put(t, len + 1.4, pan, 0.5, (x) => {
        const env = Math.min(1, x / 1.1) * (x > len ? Math.max(0, 1 - (x - len) / 1.4) : 1), w = 6.2832 * f * d * x + ph + 0.25 * Math.sin(x * 4.6 + j);
        return (Math.sin(w) + 0.22 * Math.sin(2 * w) + 0.08 * Math.sin(3 * w)) * env * vel * 0.045;
      });
    }
  });
}
const bass = (t, note, len, vel = 0.5) => { const f = hz(midi(note)); put(t, len, 0, 0.05, (x) => (Math.sin(6.2832 * f * x) + 0.18 * Math.sin(12.566 * f * x)) * Math.min(1, x / 0.03) * Math.exp(-x / 2.4) * vel * 0.19); };
const box = (t, note, vel = 0.3) => { const f = hz(midi(note)); put(t, 2.2, rnd() * 0.5, 0.7, (x) => (Math.sin(6.2832 * f * x) + 0.3 * Math.sin(6.2832 * f * 4.01 * x) * Math.exp(-x * 9)) * Math.exp(-x * 2.6) * Math.min(1, x / 0.003) * vel * 0.09); };
// brushed shaker and a far-off sleigh bell
function shaker(t, vel) { let a = 0; put(t, 0.11, 0.25, 0.2, (x) => { const w = rnd(), h = w - a; a = w; return h * Math.min(1, x / 0.02) * Math.exp(-x * 38) * vel * 0.022; }); }
function bell(t, vel) { for (const f of [3136, 4186, 5274]) put(t, 0.5, -0.35, 0.5, (x) => Math.sin(6.2832 * f * x) * Math.exp(-x * 11) * vel * 0.006); }

const CH = {
  F: ['F2', 'A3', 'C4', 'E4'], CE: ['E2', 'G3', 'C4', 'E4'], Dm: ['D2', 'A3', 'C4', 'F4'], Bb: ['Bb1', 'A3', 'D4', 'F4'], Gm: ['G2', 'Bb3', 'D4', 'F4'], C: ['C2', 'G3', 'Bb3', 'E4'],
  Am: ['A1', 'G3', 'C4', 'E4'], A: ['A1', 'G3', 'C#4', 'E4'], Bbm: ['Bb1', 'Ab3', 'Db4', 'F4'], End: ['F1', 'A3', 'C4', 'G4'],
};
// fill [from, to) with whole bars at the tempo that makes them land exactly on the picture
function section(from, to, chords, bpm, play) {
  const bars = Math.max(1, Math.round((to - from) / (240 / bpm))), beat = (to - from) / bars / 4;
  for (let b = 0; b < bars; b++) play(from + b * 4 * beat, beat, CH[chords[b % chords.length]], b);
}
const roll = (t, b, c, v, steps) => steps.forEach(([when, i, k = 1]) => piano(t + when * b, c[i], v * k, b * 2.4));

// 1 · home: the thumbnail, the workshop, the first letters
const MEL = [['A4', 0, 'C5', 1.5, 'A4', 3], ['G4', 0, 'E4', 2], ['F4', 0, 'A4', 1.5, 'C5', 2.5], ['D5', 0, 'C5', 2, 'A4', 3]];
section(0.1, at('S06'), ['F', 'CE', 'Dm', 'Bb'], 82, (t, b, c, n) => {
  pad(t, c.slice(1), 4 * b, 0.3);
  bass(t, c[0], 4 * b, 0.55);
  roll(t, b, c, 0.34, [[0, 1], [0.5, 2, 0.7], [1, 3, 0.85], [2, 2, 0.7], [2.5, 1, 0.6], [3, 3, 0.7]]);
  if (n > 0) { const m = MEL[n % 4]; for (let i = 0; i < m.length; i += 2) { piano(t + m[i + 1] * b, m[i], 0.55, b * 2); if (n % 2) box(t + m[i + 1] * b, m[i].replace(/\d/, (d) => +d + 1), 0.25); } }
  if (n > 2) for (let i = 0; i < 4; i++) shaker(t + (i + 0.5) * b, 0.6);
});
// 2 · the rush: the same warmth with a lighter step
const LIFT = [['C5', 'A4', 'F4', 'A4'], ['D5', 'Bb4', 'G4', 'Bb4'], ['E5', 'C5', 'G4', 'C5'], ['F5', 'D5', 'A4', 'D5']];
section(at('S06'), at('S09'), ['F', 'Gm', 'C', 'Dm', 'Bb', 'C'], 96, (t, b, c, n) => {
  pad(t, c.slice(1), 4 * b, 0.28);
  for (const i of [0, 2]) { bass(t + i * b, c[0], 2 * b, 0.55); roll(t + i * b, b, c, 0.3, [[0.5, 2], [1, 3], [1.5, 1]]); }
  LIFT[n % 4].forEach((m, i) => { piano(t + i * b, m, 0.4, b); box(t + (i + 0.5) * b, m.replace(/\d/, (d) => +d + 1), 0.18); });
  for (let i = 0; i < 8; i++) shaker(t + i * b * 0.5, i % 2 ? 1 : 0.55);
  bell(t + b, 1); bell(t + 3 * b, 0.8);
});
// 3 · midnight: alone with the piano
const SAD = [[['A4', 0], ['F4', 1.5], ['E4', 2]], [['D4', 0], ['F4', 1], ['A4', 2.5]], [['Bb4', 0], ['A4', 1], ['G4', 2]], [['E4', 0], ['F4', 2], ['C#4', 3]], [['D5', 0], ['C5', 2]], [['Db5', 0], ['Bb4', 2]]];
section(at('S09'), at('S12'), ['Dm', 'Bb', 'Gm', 'A', 'Bb', 'Bbm'], 63, (t, b, c, n) => {
  pad(t, c.slice(1, 3), 4 * b, n ? 0.26 : 0.16);
  bass(t, c[0], 4 * b, 0.42);
  roll(t, b, c, 0.22, [[0, 1], [1, 2], [2, 3], [3, 2]]);
  for (const [m, w] of SAD[n % 6]) piano(t + w * b, m, 0.55, b * 2.6);
  if (n >= 4) box(t + 3 * b, 'F5', 0.22);
});
// 4 · the end card: home again
const e = at('S12');
pad(e, ['F3', 'C4', 'G4', 'A4'], total - e - 1, 0.42);
bass(e, 'F2', 5, 0.6);
[['F3', 0], ['C4', 0.16], ['G4', 0.32], ['A4', 0.5], ['C5', 1.3], ['A4', 1.9], ['F5', 2.9]].forEach(([m, w]) => piano(e + w, m, 0.5, 5));
[['C6', 1.3], ['A5', 1.9], ['F6', 2.9], ['C6', 3.5]].forEach(([m, w]) => box(e + w, m, 0.25));

// reverb: eight damped feedback combs and two all-passes per ear, then the mix, fades and level
function reverb(x, offset) {
  const out = new Float32Array(N);
  for (const d of [1557, 1617, 1491, 1422, 1277, 1356, 1188, 1116]) {
    const buf = new Float32Array(Math.round((d + offset) * SR / 44100)); let j = 0, lp = 0;
    for (let i = 0; i < N; i++) { const y = buf[j]; lp = y * 0.62 + lp * 0.38; buf[j] = x[i] + lp * 0.86; j = (j + 1) % buf.length; out[i] += y * 0.125; }
  }
  for (const d of [556, 341]) {
    const buf = new Float32Array(d + offset); let j = 0;
    for (let i = 0; i < N; i++) { const y = buf[j], v = out[i] + y * 0.5; buf[j] = v; out[i] = y - v * 0.5; j = (j + 1) % buf.length; }
  }
  return out;
}
const mix = [0, 1].map((c) => { const r = reverb(wet[c], c * 23); return dry[c].map((v, i) => v + r[i] * 0.9); });
let peak = 0, hot = 0;
for (const m of mix) for (const v of m) hot = Math.max(hot, Math.abs(v * 1.2));
for (let i = 0; i < N; i++) {
  const t = i / SR, f = Math.min(1, t / 0.25, Math.max(0, (total - t) / 2.2));
  for (const m of mix) { m[i] = Math.tanh(m[i] * 1.2) * f; peak = Math.max(peak, Math.abs(m[i])); }
}
const wav = Buffer.alloc(44 + N * 4), g = (0.89 / peak) * 32767;
wav.write('RIFF', 0); wav.writeUInt32LE(36 + N * 4, 4); wav.write('WAVEfmt ', 8); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(2, 22);
wav.writeUInt32LE(SR, 24); wav.writeUInt32LE(SR * 4, 28); wav.writeUInt16LE(4, 32); wav.writeUInt16LE(16, 34); wav.write('data', 36); wav.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) for (let c = 0; c < 2; c++) wav.writeInt16LE(Math.round(mix[c][i] * g), 44 + i * 4 + c * 2);
writeFileSync(fileURLToPath(new URL('./music.wav', import.meta.url)), wav);
console.log(`music.wav ${total.toFixed(1)} s, peak before the soft limiter ${hot.toFixed(2)}`);
