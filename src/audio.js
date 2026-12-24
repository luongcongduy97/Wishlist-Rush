// The mixing desk: which sounds make up a moment, where in the room they are, the music and the air around it all.
// The sounds themselves are made by foley.js and voice.js in a worker: no audio files. The reasons are in SOUND.md.
// Melodies: "Jingle Bells" (J. L. Pierpont, 1857) and "Silent Night" (F. X. Gruber, 1818), both public domain.
import code from 'worker:./worker.js';
import { serve, NOTE_NAMES } from './baker.js';
import { SR, FEEL } from './foley.js';

const KEY = 'wishlist_rush';
export const save = { music: 0.6, sfx: 0.8, best: 0, seen: 0 };   // seen: has reached the ending once
try {
  const d = JSON.parse(localStorage.getItem(KEY) || '{}');
  for (const k in save) if (typeof d[k] === 'number' && isFinite(d[k]) && d[k] >= 0) save[k] = k === 'best' ? d[k] : Math.min(1, d[k]);
} catch { /* storage blocked: keep the defaults */ }
export function store() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* ignore */ } }

const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* ---------- the workshop's own sounds arrive one by one while the game loads ---------- */
const bank = {}, waiting = [];   // bank: foley = [versions], instruments = [[note, sound]]
let made = 0, complete = false, ask;
function arrived(m) {
  if (m.done) { complete = true; waiting.splice(0).forEach((f) => f()); return; }
  let b = null;
  try {
    b = new AudioBuffer({ length: m.l.length, numberOfChannels: m.r ? 2 : 1, sampleRate: SR });
    b.copyToChannel(m.l, 0);
    if (m.r) b.copyToChannel(m.r, 1);
  } catch { /* an old browser: the game goes on without this sound */ }
  if (m.said) return spoken(b);
  made++;
  if (b) (bank[m.name] ??= []).push(NOTE_NAMES.includes(m.name) ? [m.i, b] : b);
  if (m.name === 'room' && echo) echo.buffer = b;
}
function start() {
  const here = () => { const f = serve(arrived); ask = f; f({ bake: true }); };   // no workers allowed: make them here, between frames
  if (!window.AudioContext && !window.webkitAudioContext) return;
  try {
    const url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' })), w = new Worker(url);
    ask = (m) => w.postMessage(m);
    w.onmessage = (e) => arrived(e.data);
    w.onerror = (e) => { e.preventDefault(); w.onmessage = null; w.terminate(); if (!made) here(); };
    ask({ bake: true });
  } catch { here(); }
}
/** For the tests and the recorder: when every sound has been made, and when nobody is about to speak. */
export const ready = () => new Promise((f) => (complete ? f() : waiting.push(f)));
export const settled = () => new Promise((f) => { const look = () => (asked ? setTimeout(look, 1) : f()); look(); });

/* ---------- the desk ---------- */
let AC = null, music, dipper, sfx, echo, busy = 0;
// Browsers only allow sound after a click or tap, so this is called from one.
export function unlock() {
  if (!AC) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    try { AC = new Ctx({ sampleRate: SR, latencyHint: 'interactive' }); } catch { AC = new Ctx(); }
    const eq = (type, f, gain, q = 0.7) => { const b = AC.createBiquadFilter(); b.type = type; b.frequency.value = f; b.gain.value = gain; b.Q.value = q; return b; };
    // no rumble that only wastes a small speaker, a dip where sounds turn sharp, and a little light on the fine detail at the very top
    const floor = eq('highpass', 45, 0), low = eq('lowshelf', 130, -3), dip = eq('peaking', 5000, -4, 0.8), top = eq('highshelf', 9500, 4), lift = AC.createGain(), roof = AC.createWaveShaper();
    const press = (threshold, knee, ratio, attack, release) => { const c = AC.createDynamicsCompressor(); Object.entries({ threshold, knee, ratio, attack, release }).forEach(([k, v]) => { c[k].value = v; }); return c; };
    const glue = press(-22, 14, 2.4, 0.012, 0.28), limit = press(-5, 0, 20, 0.001, 0.09);
    lift.gain.value = 1.25;
    roof.curve = Float32Array.from({ length: 2049 }, (_, i) => { const x = i / 1024 - 1, a = Math.abs(x); return Math.sign(x) * (a < 0.7 ? a : 0.7 + 0.2 * Math.tanh((a - 0.7) / 0.2)); });   // never above 0.9, and never a hard edge
    [floor, low, dip, top, glue, lift, limit, roof, AC.destination].reduce((a, b) => { a.connect(b); return b; });
    music = AC.createGain(); sfx = AC.createGain(); dipper = AC.createGain(); echo = AC.createConvolver();
    music.gain.value = sfx.gain.value = 0;
    echo.normalize = false;
    if (bank.room) echo.buffer = bank.room[0];
    music.connect(dipper); dipper.connect(floor); sfx.connect(floor);
    // each side has its own way into the echo, so that both volume sliders reach it
    for (const bus of [music, sfx]) { bus.room = AC.createGain(); bus.sent = AC.createGain(); bus.room.connect(bus.sent); bus.sent.connect(echo); bus.sent.gain.value = 0; }
    echo.connect(floor);
    levels();
  }
  if (AC.state !== 'running' && !document.hidden) AC.resume().catch(() => {});
}
let duck = 1;
export function levels() {
  if (!AC) return;
  const m = save.music * 1.5 * duck, s = save.sfx * 1.15, t = AC.currentTime;
  music.gain.setTargetAtTime(m, t, 0.12); music.sent.gain.setTargetAtTime(m, t, 0.12);
  sfx.gain.setTargetAtTime(s, t, 0.03); sfx.sent.gain.setTargetAtTime(s, t, 0.03);
}
export function sleep(on) { if (AC) (on ? AC.suspend() : AC.resume()).catch(() => {}); }
const live = () => AC && AC.state === 'running';
/** The music steps back for a moment, so that a quiet sound or a voice can be heard. */
function dip(depth, sec, wait = 0) {
  const g = dipper.gain, t = AC.currentTime + wait;
  g.cancelScheduledValues(t);
  g.setTargetAtTime(depth, t, 0.09);
  g.setTargetAtTime(1, t + sec, 0.45);
}

/* ---------- playing a sound ---------- */
/** pan: -1 left ear .. 1 right ear. room: how much echo. cut: duller, in Hz. at: a time, or wait: seconds from now. */
function sound(b, { at = 0, wait = 0, gain = 1, rate = 1, pan = 0, room = 0.1, cut = 0, bus = sfx, len = 0, fade = 0.12, must = false } = {}) {
  if (!b || (busy > 60 && !must)) return null;   // enough is enough, but nobody is ever cut out of a conversation
  const t = at || AC.currentTime + 0.004 + wait, n = AC.createBufferSource(), g = AC.createGain();
  let end = n;
  n.buffer = b;
  n.playbackRate.value = rate;
  if (cut) { const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cut; f.Q.value = 0.5; end.connect(f); end = f; }
  end.connect(g); end = g;
  g.gain.value = gain;
  if (pan && AC.createStereoPanner) { const p = AC.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); end.connect(p); end = p; }
  end.connect(bus);
  if (room) { const s = AC.createGain(); s.gain.value = room; end.connect(s); s.connect(bus.room); }
  n.start(t);
  if (len) { g.gain.setValueAtTime(gain, t + len); g.gain.setTargetAtTime(0, t + len, fade); n.stop(t + len + fade * 6); }
  busy++;
  n.onended = () => { busy--; g.disconnect(); end.disconnect(); };
  return { n, g, end };
}
const last = {};
/** One version of a foley sound, never the same one twice running, and never at quite the same pitch or level. */
function foley(name, o = {}) {
  const all = bank[name];
  if (!all) return;
  const i = o.pick ?? (all.length > 1 ? ((last[name] ?? 0) + 1 + ((Math.random() * (all.length - 1)) | 0)) % all.length : 0);
  last[name] = i;
  return sound(all[i % all.length], { ...o, gain: (o.gain ?? 1) * rnd(0.88, 1.08), rate: (o.rate ?? 1) * rnd(0.965, 1.035) });
}
function note(kind, m, o = {}) {
  const all = bank[kind];
  if (!all) return;
  let best = all[0];
  for (const x of all) if (Math.abs(x[0] - m) < Math.abs(best[0] - m)) best = x;
  return sound(best[1], { room: 0.22, ...o, rate: 2 ** ((m - best[0]) / 12) * (o.rate ?? 1) });
}

/* ---------- moments: what is heard when something happens ---------- */
// The notes the game plays always belong to the chord the music is on, so getting something right sounds right.
const chordNow = () => { const s = SONGS[now.song], c = s ? CH[s.chords[Math.floor(now.beat / s.bar) % s.chords.length]] : CH.C; return c.map((m) => m + now.key); };
const tone = (n) => { const c = chordNow(); return c[n % 3] + 12 * (1 + Math.floor(n / 3)); };
const rise = (kind, list, gap, o = {}) => list.forEach((n, i) => note(kind, tone(n), { ...o, wait: (o.wait ?? 0) + i * gap, gain: (o.gain ?? 0.5) * rnd(0.9, 1.05), pan: (i % 2 ? 1 : -1) * 0.3 }));
const feel = (part) => 't_' + (FEEL[part] ?? 'wood');
const QUARTERS = [[76, 74, 72, 67], [72, 76, 74, 67], [72, 74, 76, 72], [76, 72, 74, 67]];   // the Westminster Quarters, 1793
const CUES = {
  click: () => foley('click', { room: 0.05 }),
  hover: ({ pan }) => foley('hover', { pan, room: 0.03 }),
  slide: () => foley('tick', { gain: 0.7, room: 0.02 }),
  letter: () => { dip(0.7, 1); foley('letter', { pan: -0.2 }); },
  grab: ({ part, n = 0, pan }) => { foley('tray', { pan }); foley(feel(part), { pan, wait: 0.015 }); note('thumb', tone(n), { gain: 0.62, wait: 0.04, pan: pan * 0.5 }); },
  check: () => foley('check', { pan: -0.35, room: 0.05 }),
  land: ({ part }) => { foley('bench', { gain: 0.8 }); foley(feel(part), { gain: 0.62, rate: 0.94, cut: 3800, wait: 0.01 }); },
  show: ({ part }) => foley(feel(part), { gain: 0.3, pan: 0.25, room: 0.25 }),
  built: () => rise('box', [2, 3, 4, 5], 0.085, { gain: 0.42 }),
  bounce: ({ part, force, pan }) => { const k = clamp(force / 5, 0.12, 1); foley(feel(part), { gain: 0.75 * k, rate: 1.05, cut: 1200 + 4200 * k, pan }); foley('parcel', { gain: 1.1 * k, pan, rate: 0.8 }); },
  wrong: () => { dip(0.6, 1.8); foley('bomp', { gain: 0.95 }); foley('bite', { wait: 0.42, pan: 0.2 }); for (let i = 0; i < 4; i++) foley('munch', { wait: 0.86 + i * rnd(0.27, 0.31), gain: 1 - i * 0.17, pan: 0.2 }); },
  poof: () => foley('poof'),
  wrap: ({ n }) => { dip(0.8, 0.6); foley('wrap' + n, { room: 0.07 }); note('thumb', tone(n - 1), { gain: 0.4, wait: 0.02 }); },
  send: () => { foley('launch'); rise('box', [3, 4, 5, 6], 0.09, { gain: 0.45, wait: 0.42 }); },
  gulp: () => foley('gulp', { room: 0.3 }),
  pin: ({ pan }) => foley('pin', { pan, room: 0.2 }),
  stamp: ({ good }) => foley('stamp', { wait: 0.11, pan: -0.3, rate: good ? 1.04 : 0.86, room: 0.08 }),
  tick: ({ n, hurry }) => foley('tick', { pick: n % 4, gain: 0.7 + 0.75 * hurry, room: 0.16 }),
  late: () => { dip(0.45, 1.8); [67, 64, 62, 60].forEach((m, i) => { const s = note('box', m + 12 + now.key, { wait: 0.12 + i * (0.24 + i * 0.05), gain: 0.5 - i * 0.05 }); if (s) s.n.playbackRate.setTargetAtTime(s.n.playbackRate.value * 0.955, AC.currentTime + 0.3 + i * 0.3, 0.25); }); foley('sigh', { wait: 1.1 }); },   // the spring runs down
  act: ({ n = 0 }) => { dip(0.42, 1.6); QUARTERS[n % 4].forEach((m, i) => note('chime', m + now.key, { wait: 0.04 + i * 0.36, gain: 0.62, pan: 0.15, room: 0.35 })); },
  midnight: () => { QUARTERS[3].forEach((m, i) => note('chime', m, { wait: 0.04 + i * 0.4, gain: 0.55, room: 0.4 })); for (let i = 0; i < 2; i++) note('chime', 55, { wait: 1.9 + i * 1.25, gain: 0.62 - i * 0.16, room: 0.5 }); },
  evening: () => { for (let i = 0; i < 3; i++) note('chime', 60, { wait: 0.05 + i * 1.1, gain: 0.55 - i * 0.1, room: 0.5 }); },
  cookie: () => { foley('plate', { pan: -0.3 }); rise('thumb', [2, 4], 0.1, { gain: 0.35, wait: 0.12 }); },
  ask: () => rise('felt', [0, 1, 2], 0.05, { gain: 0.5 }),
  lose: () => { [60, 59, 57, 52].forEach((m, i) => { note('felt', m + now.key, { wait: i * 0.46, gain: 0.7 - i * 0.08, room: 0.4 }); note('felt', m - 8 + now.key, { wait: i * 0.46 + 0.02, gain: 0.35, room: 0.4 }); }); for (const m of [45, 52, 57]) note('hum', m + now.key, { wait: 1.2, gain: 0.3, room: 0.4 }); },
  boot: ({ pan }) => foley('boot', { pan, room: 0.18 }),
  slipper: ({ pan }) => foley('slipper', { pan, room: 0.12 }),
  hop: ({ pan }) => foley('hop', { pan }),
  parcel: ({ pan, force }) => foley('parcel', { pan, gain: clamp(force / 2, 0.2, 1), rate: rnd(0.85, 1.25) }),
  gift: () => { dip(0.65, 1.4); foley('tear'); rise('box', [0, 1, 2, 3, 4, 5, 6], 0.13, { gain: 0.42, wait: 0.75 }); [0, 1, 2].forEach((n) => note('hum', tone(n) - 12, { wait: 0.7, gain: 0.3, room: 0.4 })); },
  promise: () => { rise('felt', [0, 1, 2, 3], 0.16, { gain: 0.55 }); rise('box', [3, 4, 5, 6, 8], 0.2, { gain: 0.34, wait: 0.5 }); [0, 1, 2].forEach((n) => note('hum', tone(n) - 12, { wait: 0.2, gain: 0.4, room: 0.4 })); },
  bird: () => foley('chirp', { room: 0.8, gain: 1.1, pan: -0.4 }),
  paper: () => { dip(0.75, 0.5); foley('paper', { pan: -0.2 }); },
  hat: () => { dip(0.75, 0.9); foley('hat'); },
  blind: () => { foley('blind', { pan: -0.05 }); [0, 1, 2, 3].forEach((n, i) => note('felt', tone(n), { wait: 1 + i * 0.32, gain: 0.45, room: 0.4 })); [0, 1, 2].forEach((n) => note('hum', tone(n) - 12, { wait: 0.9, gain: 0.35, room: 0.5 })); },
};
export const CUE_NAMES = Object.keys(CUES);
export function play(name, o = {}) { if (live() && save.sfx > 0) CUES[name]({ pan: 0, n: 0, ...o }); }

/* ---------- people: a murmur for every line ---------- */
const SEAT = { santa: 0.34, old: -0.26, elf: 0.12, kid: -0.42, dog: -0.3, cat: -0.3 };
let lineNo = 0, asked = null, wanted = null, talking = null;
/** Whoever is talking stops, mid-word if need be. */
export function hush() {
  lineNo++;
  wanted = null;
  if (talking && AC) { talking.g.gain.setTargetAtTime(0, AC.currentTime, 0.035); try { talking.n.stop(AC.currentTime + 0.25); } catch { /* already over */ } }
  talking = null;
}
/** sec: how long the line stays up. whisper: only breath, right at the ear. soft: 0..1, how loud. */
export function speak(kind, text, { age = 6, sec = 3, whisper = false, soft = 1, pan = SEAT[kind] ?? 0 } = {}) {
  hush();
  if (!live() || save.sfx <= 0) return;
  wanted = { id: lineNo, n: lineNo, kind, text, age, sec, whisper, level: whisper ? -29 : -22, soft, pan, due: AC.currentTime + 0.1 };
  if (!asked) request();
}
function request() { asked = wanted; wanted = null; ask({ say: asked }); }
function spoken(b) {
  const s = asked;
  asked = null;
  if (wanted) return request();
  if (!s || s.id !== lineNo || !live() || !b) return;
  const t = Math.max(s.due, AC.currentTime + 0.01);
  talking = sound(b, { at: t, gain: s.soft, pan: s.pan, room: s.whisper ? 0.03 : 0.1, must: true });
  if (talking && s.whisper && talking.end.pan) { const p = talking.end.pan; p.setValueAtTime(-0.85, t); p.linearRampToValueAtTime(0.1, t + b.duration); }   // it wanders from one ear towards the other
  dip(s.whisper ? 0.85 : 0.68, b.duration);
}

/* ---------- the air: a stove and snow wind at night, leaves and birds in June ---------- */
const loops = {};
let singing = false, nextBird = 0, nextSpark = 0, turning = 0;
/** Birdsong, for a morning in June. The winter night goes quiet for as long as it lasts. */
export function birds(on) { singing = on; nextBird = 0; }
/** How fast the belt runs: the slats knock faster and sound lighter. */
export function belt(speed) { turning = speed; }
function drone(name, level, rate = 1) {
  if (!bank[name]) return;
  const l = (loops[name] ??= {});
  if (!l.n) {
    l.n = AC.createBufferSource(); l.g = AC.createGain();
    l.n.buffer = bank[name][0]; l.n.loop = true; l.g.gain.value = 0;
    l.n.connect(l.g); l.g.connect(sfx); l.n.start(AC.currentTime, Math.random());
  }
  if (Math.abs((l.level ?? -1) - level) > 0.015) { l.level = level; l.g.gain.setTargetAtTime(level, AC.currentTime, level ? 0.6 : 0.18); }
  if (Math.abs((l.rate ?? 1) - rate) > 0.015) { l.rate = rate; l.n.playbackRate.setTargetAtTime(rate, AC.currentTime, 0.1); }
}
function atmosphere() {
  const t = AC.currentTime;
  drone('night', singing ? 0 : 1);
  drone('day', singing ? 1 : 0);
  drone('belt', turning > 0.05 ? clamp(0.35 + turning * 0.4, 0, 1) : 0, clamp(turning, 0.3, 2.1));
  if (singing && t >= nextBird) { if (nextBird) foley('chirp', { room: rnd(0.4, 1), gain: rnd(0.3, 0.95), pan: rnd(-0.8, 0.8), rate: rnd(0.9, 1.12) }); nextBird = t + rnd(0.5, 1.9); }
  if (!singing && t >= nextSpark) { if (nextSpark) foley('ember', { gain: 0.25 + Math.random() ** 3, pan: rnd(-0.85, -0.35), room: 0.25, rate: rnd(0.8, 1.25) }); nextSpark = t - Math.log(1 - Math.random()) * 0.42 + 0.02; }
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
  if (live() && save.sfx > 0) atmosphere();
  if (!live() || !now.song || save.music <= 0) { now.next = 0; return; }
  const T = AC.currentTime;
  if (now.next < T) now.next = T + 0.06;
  const s = SONGS[now.song], half = 30 / now.bpm;
  while (now.next < T + 0.22) {
    const b = now.beat, bar = Math.floor(b / s.bar), inBar = b % s.bar, chord = CH[s.chords[bar]], root = ROOT[s.chords[bar]], k = now.key, n = s.at.get(b);
    // small hands, not a machine: a few milliseconds early or late, a little softer or louder
    const hand = (kind, m, gain, o = {}) => note(kind, m, { bus: music, at: now.next + rnd(0, 0.009), gain: gain * rnd(0.86, 1.06), ...o });
    const beatLen = half * 2, tap = (kind, gain, pan) => { const all = bank[kind]; if (all) sound(all[(Math.random() * all.length) | 0][1], { bus: music, at: now.next + rnd(0, 0.006), gain: gain * rnd(0.8, 1.1), rate: rnd(0.95, 1.06), pan, room: 0.12 }); };
    if (now.song === 'silent') {   // a music box, a felted piano, and somebody humming in the next room
      if (n) hand('box', n[0] + 12 + k, 0.6, { pan: -0.15, room: 0.4 });
      if (inBar % 1 === 0) hand('felt', chord[inBar] + k, inBar ? 0.34 : 0.42, { pan: 0.2, room: 0.3 });
      if (inBar === 0) { hand('felt', root + 12 + k, 0.5, { pan: 0.1 }); chord.forEach((c, i) => hand('hum', c - (i ? 0 : 12) + k, 0.26, { pan: (i - 1) * 0.5, room: 0.5, len: beatLen * s.bar, fade: 0.35 })); }
    } else {
      if (n) {
        hand('box', n[0] + 12 + k, inBar === 0 ? 0.56 : 0.48, { pan: -0.12, room: 0.28 });
        hand('felt', n[0] + k, 0.4, { pan: 0.12, len: n[1] * beatLen * 0.9 });
      }
      if (inBar % 2 === 0) hand('bass', root + (inBar ? 7 : 0) + k, 0.5, { room: 0.05, len: beatLen * 1.1 });
      if (inBar % 2 === 1) chord.forEach((c, i) => hand('felt', c + k, 0.21, { pan: (i - 1) * 0.4, len: 0.12, fade: 0.05 }));
      if (now.level < 2 && inBar === 0) chord.forEach((c, i) => hand('hum', c + k, 0.12, { pan: (i - 1) * 0.6, room: 0.4, len: beatLen * s.bar * 0.9, fade: 0.25 }));
      if (now.level >= 1) tap('sleigh', inBar % 1 ? 0.45 : 0.85, 0.3);
      if (now.level >= 2) { if (inBar % 1 === 0) tap('heart', 0.7, 0); if (inBar % 2 === 1) tap('brush', 0.8, -0.2); }
    }
    now.beat = (b + 0.5) % s.len;
    now.next += half;
  }
}
export const audioState = () => ({ ctx: AC?.state, song: now.song, bpm: now.bpm, beat: now.beat, voices: busy, made, talking: !!talking });
start();
