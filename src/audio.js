// All sound is synthesised here with Web Audio: no audio files.
// Melodies: "Jingle Bells" (J. L. Pierpont, 1857) and "Silent Night" (F. X. Gruber, 1818), both public domain.
const KEY = 'wishlist_rush';
export const save = { music: 0.6, sfx: 0.8, best: 0, seen: 0 };   // seen: has reached the ending once
try {
  const d = JSON.parse(localStorage.getItem(KEY) || '{}');
  for (const k in save) if (typeof d[k] === 'number' && isFinite(d[k]) && d[k] >= 0) save[k] = k === 'best' ? d[k] : Math.min(1, d[k]);
} catch { /* storage blocked: keep the defaults */ }
export function store() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* ignore */ } }

let AC = null, music, sfx, noise, voices = 0;
const hz = (m) => 440 * 2 ** ((m - 69) / 12), rnd = (a, b) => a + Math.random() * (b - a);

// Browsers only allow sound after a click or tap, so this is called from one.
export function unlock() {
  if (!AC) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    AC = new Ctx();
    const limit = AC.createDynamicsCompressor();
    limit.threshold.value = -8; limit.knee.value = 6; limit.ratio.value = 6; limit.attack.value = 0.003; limit.release.value = 0.2;
    limit.connect(AC.destination);
    music = AC.createGain(); sfx = AC.createGain();
    music.gain.value = 0; sfx.gain.value = 0;
    music.connect(limit); sfx.connect(limit);
    noise = AC.createBuffer(1, AC.sampleRate, AC.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    levels();
  }
  if (AC.state !== 'running' && !document.hidden) AC.resume().catch(() => {});
}
let duck = 1;
export function levels() {
  if (!AC) return;
  music.gain.setTargetAtTime(save.music * 0.65 * duck, AC.currentTime, 0.08);
  sfx.gain.setTargetAtTime(save.sfx * 1.15, AC.currentTime, 0.03);
}
export function sleep(on) { if (AC) (on ? AC.suspend() : AC.resume()).catch(() => {}); }
const live = () => AC && AC.state === 'running';

/* ---------- building blocks ---------- */
function tone(bus, t, f, dur, { type = 'sine', peak = 0.2, attack = 0.005, to = 0, cut = 0, vib = 0 } = {}) {
  if (bus === sfx && voices > 26) return;
  const o = AC.createOscillator(), g = AC.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(peak, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  let out = o, lfo;
  if (cut) { const l = AC.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = cut; o.connect(l); out = l; }
  if (vib) { lfo = AC.createOscillator(); const a = AC.createGain(); lfo.frequency.value = 6.5; a.gain.value = f * vib; lfo.connect(a); a.connect(o.frequency); lfo.start(t); lfo.stop(t + dur); }
  out.connect(g); g.connect(bus);
  o.start(t); o.stop(t + dur + 0.02);
  voices++;
  o.onended = () => { voices--; g.disconnect(); };
}
function hiss(bus, t, dur, f0, f1, { q = 1, peak = 0.2, type = 'bandpass', attack = 0.004 } = {}) {
  const n = AC.createBufferSource(), b = AC.createBiquadFilter(), g = AC.createGain();
  n.buffer = noise;
  b.type = type; b.Q.value = q;
  b.frequency.setValueAtTime(f0, t);
  b.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(peak, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  n.connect(b); b.connect(g); g.connect(bus);
  n.start(t, Math.random() * 0.4); n.stop(t + dur + 0.02);
  n.onended = () => g.disconnect();
}
const bell = (bus, t, f, dur, peak) => { tone(bus, t, f, dur, { peak }); tone(bus, t, f * 2.76, dur * 0.45, { peak: peak * 0.3 }); tone(bus, t, f * 5.4, dur * 0.2, { peak: peak * 0.14 }); };

/* ---------- sound effects ---------- */
const FX = {
  click: (t) => { tone(sfx, t, 620, 0.07, { type: 'triangle', peak: 0.2, to: 900 }); },
  letter: (t) => { hiss(sfx, t, 0.22, 900, 3800, { peak: 0.22, q: 0.7, attack: 0.05 }); },
  grab: (t, n = 0) => { const f = hz(72 + [0, 4, 7, 12][n % 4]); tone(sfx, t, f * 0.7, 0.12, { type: 'triangle', peak: 0.28, to: f * 1.4 }); bell(sfx, t + 0.06, f, 0.4, 0.17); },
  land: (t) => { tone(sfx, t, 210, 0.12, { peak: 0.38, to: 90 }); hiss(sfx, t, 0.05, 1500, 700, { peak: 0.14 }); },
  wrong: (t) => {   // two sour honks, then somebody bites a cookie
    tone(sfx, t, 233, 0.2, { type: 'sawtooth', peak: 0.2, cut: 900, vib: 0.03 });
    tone(sfx, t + 0.2, 174, 0.42, { type: 'sawtooth', peak: 0.22, to: 146, cut: 750, vib: 0.05 });
    for (let i = 0; i < 4; i++) hiss(sfx, t + 0.5 + i * 0.075, 0.055, rnd(1800, 3000), 900, { peak: 0.34 - i * 0.05, q: 2.4 });
  },
  poof: (t) => { hiss(sfx, t, 0.3, 500, 2200, { peak: 0.3, q: 0.6, attack: 0.02 }); tone(sfx, t, 160, 0.2, { peak: 0.25, to: 420 }); },
  wrap: (t, n = 1) => { hiss(sfx, t, 0.13, 2400 + n * 500, 5200, { peak: 0.3, q: 0.8 }); tone(sfx, t, hz(64 + n * 4), 0.16, { type: 'triangle', peak: 0.26 }); if (n === 3) bell(sfx, t + 0.05, hz(84), 0.5, 0.14); },
  send: (t) => { hiss(sfx, t, 0.55, 400, 4200, { peak: 0.36, q: 0.8, attack: 0.12 }); tone(sfx, t, 180, 0.5, { peak: 0.2, to: 1100 }); [79, 84, 88, 91].forEach((m, i) => bell(sfx, t + 0.42 + i * 0.075, hz(m), 0.6, 0.15)); },
  late: (t) => { [67, 66, 65, 64].forEach((m, i) => tone(sfx, t + i * 0.24, hz(m - 12), i === 3 ? 0.8 : 0.24, { type: 'sawtooth', peak: 0.17, cut: 800, vib: i === 3 ? 0.04 : 0 })); },
  tick: (t) => { tone(sfx, t, 1250, 0.035, { type: 'square', peak: 0.07 }); },
  act: (t) => { [60, 67, 72, 76].forEach((m, i) => bell(sfx, t + i * 0.09, hz(m), 1.2, 0.2)); },
  cookie: (t) => { [76, 79, 84].forEach((m, i) => bell(sfx, t + i * 0.08, hz(m), 0.5, 0.16)); },
  lose: (t) => { [60, 59, 58, 57].forEach((m, i) => tone(sfx, t + i * 0.3, hz(m - 7), i === 3 ? 1.3 : 0.3, { type: 'sawtooth', peak: 0.22, cut: 850, vib: i === 3 ? 0.05 : 0 })); },
  step: (t) => { for (let i = 0; i < 5; i++) { tone(sfx, t + i * 0.27, 95, 0.13, { peak: 0.4, to: 55 }); hiss(sfx, t + i * 0.27, 0.09, 5200, 6800, { peak: 0.06, q: 3 }); } },
  gift: (t) => { [72, 76, 79, 84, 88, 91, 96].forEach((m, i) => bell(sfx, t + i * 0.085, hz(m), 1.3, 0.16)); hiss(sfx, t, 0.4, 600, 3000, { peak: 0.25, q: 0.6 }); },
  bird: (t) => chirp(t, 0.13),
  paper: (t) => { hiss(sfx, t, 0.13, 2600, 5200, { peak: 0.16, q: 0.8, attack: 0.03 }); hiss(sfx, t + 0.1, 0.16, 4200, 1800, { peak: 0.1, q: 0.8, attack: 0.03 }); },
  hat: (t) => { hiss(sfx, t, 0.35, 700, 2400, { peak: 0.16, q: 0.6, attack: 0.1 }); [88, 91, 88].forEach((m, i) => bell(sfx, t + 0.12 + i * 0.13, hz(m), 0.35, 0.07)); },
  blind: (t) => { for (let i = 0; i < 17; i++) hiss(sfx, t + i * 0.115 - i * i * 0.0016, 0.05, 1500 + i * 50, 800, { peak: 0.13, q: 2 }); hiss(sfx, t, 1.9, 380, 900, { peak: 0.12, q: 0.6, attack: 0.3 }); [72, 76, 79, 84].forEach((m, i) => bell(sfx, t + 0.9 + i * 0.16, hz(m), 1.8, 0.09)); },
};
// a little phrase of whistles, never twice the same
function chirp(t, peak = 0.08) {
  const f = rnd(2700, 3900), n = 2 + ((Math.random() * 4) | 0);
  for (let i = 0; i < n; i++) { const a = f * rnd(0.85, 1.2); tone(sfx, t + i * rnd(0.1, 0.15), a, rnd(0.07, 0.12), { peak: peak * rnd(0.6, 1), attack: 0.018, to: a * rnd(0.72, 1.3) }); }
}
let singing = false, nextBird = 0;
/** Birdsong, for a morning in June. */
export function birds(on) { singing = on; nextBird = 0; }
export function play(name, arg) { if (live() && save.sfx > 0) FX[name](AC.currentTime + 0.005, arg); }

// Nonsense voices: one blip per syllable, pitched by who is talking.
export function speak(kind, text, age = 6) {
  if (!live() || save.sfx <= 0) return;
  const t0 = AC.currentTime + 0.12;
  if (kind === 'dog') { for (let i = 0; i < 2; i++) { tone(sfx, t0 + i * 0.25, 330, 0.14, { type: 'sawtooth', peak: 0.26, to: 130, cut: 1100 }); hiss(sfx, t0 + i * 0.25, 0.1, 900, 400, { peak: 0.18 }); } return; }
  if (kind === 'cat') { tone(sfx, t0, 520, 0.18, { type: 'sawtooth', peak: 0.13, to: 880, cut: 1900, attack: 0.05 }); tone(sfx, t0 + 0.17, 880, 0.42, { type: 'sawtooth', peak: 0.14, to: 430, cut: 1700, attack: 0.02 }); return; }
  const base = kind === 'santa' ? 118 : kind === 'old' ? 235 : 520 - age * 17, n = Math.min(kind === 'santa' ? 11 : 13, Math.ceil(text.length / 3.4)), gap = kind === 'santa' ? 0.125 : 0.09;
  for (let i = 0; i < n; i++) {
    const t = t0 + i * gap, f = base * rnd(0.88, 1.18) * (i === n - 1 ? 0.85 : 1), g = AC.createGain(), o = AC.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(f, t);
    o.frequency.linearRampToValueAtTime(f * rnd(0.85, 1.12), t + gap);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.5, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + gap * 0.95);
    for (const [c, q] of [[rnd(420, 950), 6], [rnd(1100, 2300), 8]]) { const b = AC.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = c * (kind === 'santa' ? 0.75 : 1); b.Q.value = q; o.connect(b); b.connect(g); }
    g.connect(sfx);
    o.start(t); o.stop(t + gap);
    o.onended = () => g.disconnect();
  }
}

/* ---------- music ---------- */
// [note, beats]; notes are C-major names with an octave.
const N = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const midi = (s) => N[s[0]] + 12 * (+s[1] + 1);
const line = (s) => s.trim().split(/\s+/).map((x) => { const [n, b] = x.split(':'); return [midi(n), +(b || 1)]; });
const CH = { C: [60, 64, 67], F: [60, 65, 69], G: [59, 62, 67], D: [62, 65, 69] };
const ROOT = { C: 36, F: 41, G: 43, D: 38 };
const SONGS = {
  jingle: {
    bar: 4,
    notes: line(`E5 E5 E5:2 E5 E5 E5:2 E5 G5 C5:1.5 D5:.5 E5:4 F5 F5 F5:1.5 F5:.5 F5 E5 E5 E5:.5 E5:.5 E5 D5 D5 E5 D5:2 G5:2
      E5 E5 E5:2 E5 E5 E5:2 E5 G5 C5:1.5 D5:.5 E5:4 F5 F5 F5:1.5 F5:.5 F5 E5 E5 E5:.5 E5:.5 G5 G5 F5 D5 C5:4
      G4 E5 D5 C5 G4:3 G4:.5 G4:.5 G4 E5 D5 C5 A4:4 A4 F5 E5 D5 B4:4 G5 G5 F5 D5 E5:4
      G4 E5 D5 C5 G4:4 G4 E5 D5 C5 A4:3 A4 A4 F5 E5 D5 G5 G5 G5 G5 A5 G5 F5 D5 C5:2 G5:2`),
    chords: 'C C C C F C D G C C C C F C G C C C C F D G G C C C C F D G G C'.split(' '),
  },
  silent: {
    bar: 3,
    notes: line(`G4:1.5 A4:.5 G4 E4:3 G4:1.5 A4:.5 G4 E4:3 D5:2 D5 B4:3 C5:2 C5 G4:3
      A4:2 A4 C5:1.5 B4:.5 A4 G4:1.5 A4:.5 G4 E4:3 A4:2 A4 C5:1.5 B4:.5 A4 G4:1.5 A4:.5 G4 E4:3
      D5:2 D5 F5:1.5 D5:.5 B4 C5:3 E5:3 C5 G4 E4 G4:1.5 F4:.5 D4 C4:3 C4:3`),
    chords: 'C C C C G G C C F F C C F F C C G G C C C G C C'.split(' '),
  },
};
for (const s of Object.values(SONGS)) {   // flatten to events on a half-beat grid
  s.len = s.chords.length * s.bar;
  s.at = new Map();
  let b = 0;
  for (const [m, d] of s.notes) { s.at.set(b, [m, d]); b += d; }
  if (b !== s.len) throw new Error(`melody is ${b} beats, chords are ${s.len}`);
}
const now = { song: null, bpm: 110, key: 0, level: 0, beat: 0, next: 0 };
export function setMusic(song, { bpm = 110, key = 0, level = 0 } = {}) {
  if (song !== now.song) { now.beat = 0; now.next = 0; }
  Object.assign(now, { song, bpm, key, level });
}
export function setDuck(v) { duck = v; levels(); }
export function musicTick() {   // called every frame; schedules a little ahead
  if (singing && live() && save.sfx > 0 && AC.currentTime >= nextBird) { chirp(AC.currentTime + 0.02, rnd(0.03, 0.085)); nextBird = AC.currentTime + rnd(0.35, 1.5); }
  if (!live() || !now.song || save.music <= 0) { now.next = 0; return; }
  const T = AC.currentTime;
  if (now.next < T) now.next = T + 0.06;
  const s = SONGS[now.song], half = 30 / now.bpm;
  while (now.next < T + 0.22) {
    const t = now.next, b = now.beat, bar = Math.floor(b / s.bar), inBar = b % s.bar, chord = CH[s.chords[bar]], root = ROOT[s.chords[bar]], k = now.key;
    const n = s.at.get(b);
    if (now.song === 'silent') {
      if (n) bell(music, t, hz(n[0] + 12 + k), Math.min(2.6, n[1] * half * 2 + 0.9), 0.24);
      if (inBar % 1 === 0) tone(music, t, hz(chord[inBar] + k), 1.3, { type: 'triangle', peak: 0.075 });
      if (inBar === 0) tone(music, t, hz(root + 12 + k), 2.2, { type: 'triangle', peak: 0.2, attack: 0.03 });
    } else {
      if (n) {
        bell(music, t, hz(n[0] + 12 + k), Math.min(1.1, n[1] * half * 2 + 0.35), 0.2);
        tone(music, t, hz(n[0] + k), Math.min(0.5, n[1] * half * 2), { type: 'triangle', peak: 0.13 });
      }
      if (inBar % 2 === 0) tone(music, t, hz(root + (inBar ? 7 : 0) + k), 0.32, { type: 'triangle', peak: 0.36 });
      if (inBar % 2 === 1) for (const c of chord) tone(music, t, hz(c + k), 0.13, { type: 'square', peak: 0.032, cut: 1700 });
      if (now.level >= 1) hiss(music, t, 0.07, 7200, 8600, { type: 'highpass', q: 0.7, peak: inBar % 1 ? 0.045 : 0.09 });
      if (now.level >= 2) { if (inBar % 1 === 0) tone(music, t, 130, 0.12, { peak: 0.36, to: 50 }); if (inBar % 2 === 1) hiss(music, t, 0.09, 1900, 1300, { peak: 0.17, q: 0.7 }); }
    }
    now.beat = (b + 0.5) % s.len;
    now.next = t + half;
  }
}
export const audioState = () => ({ ctx: AC?.state, song: now.song, bpm: now.bpm, beat: now.beat, voices });
