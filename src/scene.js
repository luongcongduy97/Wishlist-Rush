// Everything 3D: camera, lights and what moves. The models live in parts.js, people.js and room.js; effects in fx.js.
import * as THREE from 'three/webgpu';
import { pass } from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { PARTS, makePart, layout } from './parts.js';
import { bake, fuse, environment } from './kit.js';
import { makeElf, makeSanta, makeRuth } from './people.js';
import { BELT_Y, BELT_Z, BENCH_Y, CHIMNEY, CANDLES, lightMood, buildRoom, makeBox, boxReset, boxStep, boxColours, boxPictures, tray, photoFrame } from './room.js';
import { buildFx } from './fx.js';
import { Spring, squashScale, fall } from './motion.js';

export { BELT_Y, BELT_Z, BENCH_Y };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.min(b, Math.max(a, v));

let renderer, scene, camera, sun, hemi, back, warm, pipeline, fx;
export const view = { left: -4, right: 4, isWebGPU: false, bloom: true, calm: false };
const clones = new Map();
const LIGHT = { hemi: 1.12, sun: 2.4, back: 0.75, env: 0.58 };   // the busy workshop
const FESTIVE = [0xffffff, 0xe5383b, 0x3fa95a, 0xffd23f], GOLD = [0xffffff, 0xffe08a, 0xffc631];

export function part(id) {
  if (!clones.has(id)) clones.set(id, bake(makePart(id)));
  return clones.get(id).clone();
}

export async function init(host) {
  // Same renderer and shaders on both backends. WebGL 2 is the default because it is the one that is fully tested;
  // add ?webgpu to the address to use WebGPU.
  let gpu = false;
  if (navigator.gpu && /[?&]webgpu/.test(location.search)) {
    try { gpu = !!(await navigator.gpu.requestAdapter()); } catch { gpu = false; }
  }
  renderer = new THREE.WebGPURenderer({ antialias: true, alpha: true, forceWebGL: !gpu });
  await renderer.init();
  view.isWebGPU = !!renderer.backend.isWebGPUBackend;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.04;
  host.appendChild(renderer.domElement);

  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(30, 1, 0.5, 80);
  scene.environment = environment(renderer);
  scene.environmentIntensity = LIGHT.env;
  hemi = new THREE.HemisphereLight(0xfff1dc, 0x7a4a3a, LIGHT.hemi);
  sun = new THREE.DirectionalLight(0xfff0d8, LIGHT.sun);
  sun.position.set(-3.5, 7, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 5, bottom: -4, near: 1, far: 20 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  back = new THREE.DirectionalLight(0x8fb6ff, LIGHT.back);   // moonlight from behind draws a cool edge round everyone
  back.position.set(3, 4.5, -3);
  warm = new THREE.PointLight(0xffa34d, 0, 9, 1.6);
  warm.position.set(1.0, 2.9, 1.7);
  scene.add(hemi, sun, back, warm);
  buildWorld();

  // glow that spills off anything bright: lamps, flames, stars and polished brass
  pipeline = new THREE.RenderPipeline(renderer);
  const colour = pass(scene, camera).getTextureNode('output');
  pipeline.outputNode = colour.add(bloom(colour, 0.24, 0.4, 1.05));
  return renderer;
}

/* ---------- pictures for the letters, the wall and the last screen ---------- */
export function toy(ids) {   // a finished toy, parts in place
  const g = new THREE.Group(), at = layout(ids);
  for (const id of ids) { const p = part(id); p.position.set(...at[id]); g.add(p); }
  return g;
}
export function thumbnails(list) {   // [name, part ids][] -> { name: canvas }
  const S = 144, out = {}, s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, 0.1, 20);
  s.environment = scene.environment;
  s.environmentIntensity = 0.65;
  // the same kinds of light as the workshop, so the shaders built here are the ones the game uses
  s.add(new THREE.HemisphereLight(0xffffff, 0xb08a78, 1.55));
  const d = new THREE.DirectionalLight(0xffffff, 2.1);
  d.position.set(-2, 3, 4);
  d.castShadow = true;
  d.shadow.mapSize.set(256, 256);
  Object.assign(d.shadow.camera, { left: -1.6, right: 1.6, top: 1.6, bottom: -1.6, near: 1, far: 12 });
  d.shadow.bias = -0.001;
  d.shadow.normalBias = 0.02;
  const r = new THREE.DirectionalLight(0x9fc0ff, 0.9);
  r.position.set(2, 2, -3);
  s.add(d, r, new THREE.PointLight(0xffa34d, 0, 9, 1.6));
  renderer.setPixelRatio(1);
  renderer.setSize(S, S, false);
  renderer.setClearColor(0x000000, 0);
  for (const [id, ids] of list) {
    const c = document.createElement('canvas');
    c.width = c.height = S;
    const g = toy(ids), box = new THREE.Box3().setFromObject(g), size = box.getSize(V()), mid = box.getCenter(V());
    g.position.sub(mid);
    const h = new THREE.Group();
    h.add(g);
    h.rotation.y = 0.45;
    s.add(h);
    cam.position.set(0, 0.5, Math.max(size.x, size.y, size.z * 0.8) * 2.9 + 0.3);
    cam.lookAt(0, 0, 0);
    renderer.render(s, cam);
    c.getContext('2d').drawImage(renderer.domElement, 0, 0, S, S);
    out[id] = c;
    s.remove(h);
  }
  return out;
}

/* ---------- the workshop and who is in it ---------- */
const room = {};
function buildWorld() {
  Object.assign(room, buildRoom(scene));
  room.elf = makeElf();
  room.santa = makeSanta();
  room.ruth = makeRuth();
  for (const p of [room.elf, room.santa, room.ruth]) {
    fuse(p.body ?? p.root);
    p.arms.forEach((a) => fuse(a));
    fuse(p.head, [p.mouth, p.smile]);
    p.joints.forEach((j) => fuse(j));
    p.eyes.forEach((e) => { fuse(e); e.userData.h = e.scale.y; e.userData.rx = e.rotation.x; e.userData.ry = e.rotation.y; });
    p.root.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; });
  }
  room.elf.root.position.set(1.95, -0.1, -0.55);
  room.santa.root.position.set(7, -0.2, -0.6);
  room.santa.root.visible = room.ruth.root.visible = false;
  E.home = { hat: room.elf.hat.position.clone(), ears: room.elf.ears.map((e) => e.position.clone()) };
  room.box = makeBox();
  room.box.root.position.set(0, BENCH_Y, 0);
  room.box.root.visible = false;
  // the toy sits in a rig of its own, so springs can squash it while the game moves it about
  room.toy = new THREE.Group();
  room.toy.position.set(0, BENCH_Y, 0);
  room.toyRig = new THREE.Group();
  room.toy.add(room.toyRig);
  scene.add(room.elf.root, room.santa.root, room.ruth.root, room.box.root, room.toy);
  fx = buildFx(scene, CANDLES);
}

/* ---------- photos of finished toys on the wall, hung from their top edge so they can swing ---------- */
const photos = [], HALF = 0.41;
const photoAt = (i) => {
  const side = i < 6 ? -1 : 1, j = i % 6;
  return view.portrait ? [side * 2.12, 4.25 - j * 0.62, 0.74] : [side * (2.25 + (side < 0 ? 1 - (j % 2) : j % 2) * 0.86), 3.05 - ((j / 2) | 0) * 0.88, 1];
};
export function addPhoto(i, picture, name) {
  const c = document.createElement('canvas');
  c.width = 168; c.height = 196;
  const x = c.getContext('2d');
  x.fillStyle = '#fffaf0'; x.fillRect(0, 0, 168, 196);
  x.fillStyle = ['#ffd9a8', '#bfe3ff', '#ffc9d6', '#cdf0c4', '#e3d1ff'][i % 5]; x.fillRect(11, 11, 146, 142);
  x.drawImage(picture, 14, 12, 140, 140);
  x.fillStyle = '#4a2430'; x.textAlign = 'center'; x.font = '700 25px "Segoe Print", "Bradley Hand", "Chalkboard SE", "Comic Sans MS", cursive';
  x.fillText(name, 84, 182, 150);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.817).translate(0, -HALF, 0), new THREE.MeshStandardNodeMaterial({ map: t, roughness: 0.8 }));
  m.castShadow = true;
  for (const f of photoFrame()) { f.position.y -= HALF; m.add(f); }
  m.userData.i = i;
  m.userData.tilt = (((i * 37) % 11) - 5) * 0.02;
  m.userData.swing = new Spring(34, 1.7);
  m.userData.swing.kick(rnd(1.2, 1.8) * (Math.random() < 0.5 ? -1 : 1));
  photos.push(m);
  scene.add(m);
  placePhotos();
  const [px, py, s] = photoAt(i);
  fx.sparks(px, py, -2.2, 9, GOLD, { power: 1.1, size: 0.14, gravity: -1.5, delay: 0.3, spread: 0.3 * s });
  fx.puff(px, py - 0.2, -2.25, 6, 0xf3e3c8, { size: 0.2 * s, power: 0.6, life: 0.6, delay: 0.3 });
  return m;
}
/** One photo turns round on its nail, and the others stir. */
export function turnPhoto(i) {
  for (const m of photos) m.userData.swing.kick(rnd(0.3, 0.6) * (Math.random() < 0.5 ? -1 : 1));
  const m = photos.find((p) => p.userData.i === i);
  if (!m) return;
  m.userData.turn ??= new Spring(26, 5);
  m.userData.turn.to += Math.PI * 2;
  const [x, y, s] = photoAt(i);
  fx.sparks(x, y, -2.1, 16, GOLD, { power: 0.9, size: 0.17, gravity: -0.6, spread: 0.35 * s, life: 1.2 });
  fx.aura(x, y, -2.3, 0.9 * s, 0xffd56a, 1.6);
}
/** Where a photo hangs. */
export const photoSpot = (i) => photoAt(i);
function placePhotos() { for (const m of photos) { const [x, y, s] = photoAt(m.userData.i); m.position.set(x, y + HALF * s, -2.36); m.scale.setScalar(s); } }
export function clearPhotos() { for (const m of photos) { m.removeFromParent(); m.material.map.dispose(); m.material.dispose(); m.geometry.dispose(); } photos.length = 0; }

/* ---------- springs that answer to what happens ---------- */
const wobbler = (k = 240, c = 10) => ({ y: new Spring(k, c), x: new Spring(140, 6), z: new Spring(140, 6) });
const toyW = wobbler(), boxW = wobbler(280, 11), gulp = new Spring(170, 8), swingC = new Spring(40, 3);
const jiggle = (w, squash, tilt = 0) => { w.y.kick(squash); w.x.kick(rnd(-tilt, tilt)); w.z.kick(rnd(-tilt, tilt)); };
function wobble(o, w, dt) {
  squashScale(o, w.y.step(dt, 0));
  o.rotation.x = w.x.step(dt, 0);
  o.rotation.z = w.z.step(dt, 0);
}
let party = 0, alarm = 0;

export const box = {
  reset() {
    const b = room.box;
    boxReset(b);
    b.root.position.set(0, BENCH_Y, 0);
    b.root.rotation.set(0, 0, 0);
    b.root.scale.setScalar(1);
    b.root.visible = true;
    for (const s of Object.values(boxW)) s.set(0);
    jiggle(boxW, -2.2, 1);
  },
  step(n) {
    const b = room.box;
    boxStep(b, n);
    const colours = boxColours(b);
    jiggle(boxW, n === 3 ? -4.2 : -3, n === 3 ? 1 : 2.6);
    fx.confetti(0, BENCH_Y + 0.9, 0.3, 14 + n * 6, colours, { power: 1.9, up: 2.2, spread: 0.45, size: 0.85 });
    fx.ring(0, BENCH_Y + 0.015, 0, 1.25 + n * 0.12, colours[1], { strength: 0.8 });
    fx.sparks(0, BENCH_Y + 0.7, 0.75, 7 + n * 3, GOLD, { power: 2, size: 0.17 });
    fx.puff(0, BENCH_Y + 0.08, 0.2, 7, 0xf3e3c8, { size: 0.2, power: 1.3, life: 0.5 });
    cam.zoom.kick(view.calm ? 0 : 0.09 + n * 0.03);
    if (n === 3) {
      fx.sunburst(0, BENCH_Y + 0.75, -0.75, 3.8, 0xffd56a, 1.3);
      fx.streaks(0, BENCH_Y + 1.25, 0.4, 16, GOLD, { power: 4.5 });
      party = 1.4;
    }
  },
};
export const actors = room;
/** Things that make a noise by moving. main.js listens; x is where in the room it was. */
export const heard = { boot(x) {}, slipper(x) {}, hop(x) {}, parcel(x, force) {}, bounce(id, x, force) {}, gulp() {} };

/* ---------- one-off moments ---------- */
/** A burst of stars and paper in the given colours. */
export function burst(x, y, z, n, colors, power = 2.4, size = 0.16, gravity = 5) {
  fx.sparks(x, y, z, n, colors, { power, size: size * 1.35, gravity: -gravity * 0.65 });
  fx.confetti(x, y, z, Math.round(n * 0.7), colors, { power: power * 0.8, up: power * 0.8 });
}
/** A part drops into place on the bench. */
export function land(y, size = 1) {
  jiggle(toyW, -3.1 * size, 2.2 * size);
  fx.ring(0, BENCH_Y + 0.015, 0, 1.15, 0xfff0b0, { life: 0.55 });
  fx.puff(0, BENCH_Y + 0.05, 0, 10, 0xf6e7cd, { size: 0.19, power: 1.5, life: 0.55 });
  fx.sparks(0, y + 0.3, 0.3, 9, GOLD, { power: 1.9, size: 0.17 });
  cam.zoom.kick(view.calm ? 0 : 0.1);
}
/** A part leaves the belt for the bench. */
export function pluck(root) {
  const p = root.position;
  fx.ring(p.x, BELT_Y + 0.1, p.z, 0.75, 0x9dffa8, { life: 0.5 });
  fx.sparks(p.x, BELT_Y + 0.35, p.z + 0.15, 10, [0xffffff, 0xb6ff9c, 0xffe08a], { power: 1.8, size: 0.19 });
  focus(p.x, BELT_Y + 0.4, 0.6);
}
const at = V(0, 0, 0);
/** Stars left behind by something on the move. */
export function trail(o, lift = 0.25, colours = GOLD, n = 1) {
  o.getWorldPosition(at);
  fx.sparks(at.x, at.y + lift, at.z, n, colours, { power: 0.3, size: 0.17, gravity: -1.2, up: 0, life: 0.5, spread: 0.14 });
  focus(at.x, at.y + lift, 0.15);
}
/** The toy is finished. */
export function celebrate() {
  fx.sunburst(0, BENCH_Y + 0.75, -0.7, 4.4, 0xffd05a, 1.6);
  fx.ring(0, BENCH_Y + 0.02, 0, 1.6, 0xffe08a, { life: 0.8 });
  fx.confetti(0, BENCH_Y + 1.2, 0, 60, FESTIVE, { power: 2.6, up: 3.4 });
  fx.sparks(0, BENCH_Y + 0.8, 0.4, 22, GOLD, { power: 3.1, size: 0.2 });
  fx.motes(0, BENCH_Y + 0.7, 0.2, 14, GOLD, { spread: 0.8 });
  jiggle(toyW, 2.6, 1.6);
  party = 1.5;
  cheer();
  mood('yay');
  cam.zoom.kick(view.calm ? 0 : 0.22);
}
/** Into the gift box. */
export function poof() {
  fx.puff(0, BENCH_Y + 0.45, 0.35, 18, 0xfff6e8, { size: 0.42, power: 1.7, life: 0.8, flat: false, rise: 0.4 });
  fx.sparks(0, BENCH_Y + 0.6, 0.6, 14, GOLD, { power: 2.4, size: 0.2 });
  fx.ring(0, BENCH_Y + 0.02, 0, 1.4, 0xffffff, { life: 0.6 });
}
/** The parcel goes up the chute. */
export function launch() {
  fx.ring(0, BENCH_Y + 0.02, 0, 1.8, 0xfff0b0, { life: 0.7 });
  fx.puff(0, BENCH_Y + 0.08, 0.1, 16, 0xf3e3c8, { size: 0.3, power: 2.4, life: 0.7 });
  fx.streaks(0, BENCH_Y + 0.5, 0.4, 22, FESTIVE, { power: 4.2, size: 0.11 });
  cam.zoom.kick(view.calm ? 0 : -0.16);
}
/** ...and the chute swallows it. */
export function swallow() {
  heard.gulp();
  gulp.kick(2.6);
  swingC.kick(rnd(-0.6, 0.6));
  fx.sparks(0, 3.5, 0.6, 26, FESTIVE, { power: 2.6, size: 0.22, up: -0.1, spread: 0.6 });
  fx.confetti(0, 3.4, 0.35, 46, FESTIVE, { power: 2.1, up: 0.4, spread: 0.55 });
  fx.flakes(0, 3.4, 0.4, 16, { spread: 0.9 });
  party = 1.8;
  cheer();
}
/** Something went wrong. */
export function oops() {
  alarm = 1;
  mood('oops');
  for (const m of photos) m.userData.swing.kick(rnd(-0.9, 0.9));
  swingC.kick(rnd(-0.5, 0.5));
}
/** Two hands, one promise. */
export function hearts() {
  const s = room.santa.root.position;
  fx.hearts(s.x - 0.25, 2.4, 0.5, 9, { spread: 0.5 });
  fx.hearts(room.elf.root.position.x, 2.1, 0.4, 6, { spread: 0.4, delay: 0.3 });
  fx.motes(0, 2, 0.4, 30, GOLD, { spread: 2.4, life: 3, rise: 0.2 });
}
/** Santa opens his present. */
export function gift(x, y, z) {
  fx.sunburst(x * 1.3, y + 0.8, -1.7, 5.6, 0xffcf6a, 3.4);   // behind Santa, a halo for the moment
  fx.ring(x, y + 0.02, z, 1.8, 0xffe08a, { life: 1 });
  fx.sparks(x, y + 0.5, z, 46, FESTIVE, { power: 3.4, size: 0.22 });
  fx.confetti(x, y + 0.6, z, 130, FESTIVE, { power: 3.2, up: 4 });
  fx.hearts(actors.santa.root.position.x - 0.25, 2.4, 0.5, 11, { spread: 0.55, delay: 0.5 });
  fx.motes(0, 2, 0.4, 40, GOLD, { spread: 2.6, life: 3.4, rise: 0.2 });
  fx.flakes(0, 3.6, 0.3, 40, { spread: 3.4, life: 5, delay: 0.8 });
  party = 4;
  cheer();
  cam.zoom.kick(view.calm ? 0 : 0.3);
}
/** A toy shows off on the title screen. */
export function flourish() {
  fx.sunburst(0, BENCH_Y + 0.7, -0.75, 3.6, 0xffd88a, 2.9);
  fx.sparks(0, BENCH_Y + 0.6, 0.4, 14, GOLD, { power: 2.2, size: 0.18 });
  fx.ring(0, BENCH_Y + 0.015, 0, 1.2, 0xffe08a, { life: 0.8 });
  jiggle(toyW, -2.4, 1.2);
}

/* ---------- belt trays with a name tag ---------- */
const tags = new Map();
function tagMaterial(text) {
  if (tags.has(text)) return tags.get(text);
  const c = document.createElement('canvas');
  c.width = 256; c.height = 72;
  const x = c.getContext('2d');
  const pill = (a, b, w, h, r) => { x.beginPath(); if (x.roundRect) x.roundRect(a, b, w, h, r); else x.rect(a, b, w, h); x.fill(); };
  x.fillStyle = '#d8a94f';
  pill(1, 1, 254, 70, 22);
  x.fillStyle = '#fff6e2';
  pill(6, 6, 244, 60, 18);
  x.fillStyle = '#4a2430';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  let s = 46;
  do { x.font = `800 ${s}px ui-rounded, "Arial Rounded MT Bold", "Trebuchet MS", system-ui, sans-serif`; s -= 2; } while (x.measureText(text).width > 222 && s > 16);
  x.fillText(text, 128, 39);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  const m = new THREE.MeshBasicNodeMaterial({ map: t, transparent: true });
  tags.set(text, m);
  return m;
}
const tagGeo = new THREE.PlaneGeometry(0.98, 0.275);
const riding = new Map();   // belt items by their root: bobbing, hover, and flying off
let hovered = null;
export function beltItem(id) {
  const root = new THREE.Group(), obj = part(id), plateMesh = tray(), tag = new THREE.Mesh(tagGeo, tagMaterial(PARTS[id].label));
  tag.position.set(0, -0.2, 0.8);
  tag.rotation.x = -0.22;
  obj.position.y = 0.07;
  const small = PARTS[id].slot === 'hat' || PARTS[id].slot === 'face';
  obj.scale.setScalar(small ? 1.15 : PARTS[id].slot === 'base' ? 0.92 : 0.84);
  if (PARTS[id].slot === 'face') obj.position.y = 0.32;
  root.add(plateMesh, tag, obj);
  root.position.set(0, BELT_Y, BELT_Z);
  scene.add(root);
  const pop = new Spring(210, 13, 0.55);
  riding.set(root, { obj, tray: plateMesh, y: obj.position.y, base: obj.scale.x, seed: rnd(0, 6), pop, lift: new Spring(230, 15), wob: new Spring(120, 4) });
  return { id, root, obj, tray: plateMesh, tag };
}
export function drop(o) {
  riding.get(o)?.fly?.body.removeFromParent();
  riding.delete(o);
  o.removeFromParent();
}
export function toStage(o, parent = scene) { parent.attach(o); o.rotation.x = o.rotation.z = 0; }
export const hover = (root) => {
  const r = root ? riding.get(root) : null;
  if (r && r !== hovered) r.wob.kick(rnd(-1.6, 1.6));
  hovered = r;
};
/** The wrong part: knocked off its tray, it tumbles, bounces and vanishes in a puff. */
export function fling(it, done) {
  const r = riding.get(it.root), dir = Math.random() < 0.5 ? -1 : 1, p = it.root.position;
  if (!r) return done?.();
  fx.ring(p.x, BELT_Y + 0.1, p.z, 0.95, 0xff5a4a, { life: 0.55, strength: 1.2 });
  fx.streaks(p.x, BELT_Y + 0.45, p.z + 0.2, 13, [0xff5a4a, 0xffb0a0], { power: 3.2 });
  fx.puff(p.x, BELT_Y + 0.15, p.z, 8, 0xc9b8d8, { size: 0.24, power: 1.2 });
  focus(p.x, BELT_Y + 0.6, 0.9);
  // turn the part about its own middle, not about the tray it stood on
  r.obj.position.y = r.y;
  r.obj.scale.setScalar(r.base);
  r.obj.updateWorldMatrix(true, true);
  const bounds = new THREE.Box3().setFromObject(r.obj), body = new THREE.Group();
  bounds.getCenter(body.position);
  scene.add(body);
  body.attach(r.obj);
  const size = bounds.getSize(V(0, 0, 0));
  r.fly = { id: it.id, body, half: Math.min(size.x, size.y, size.z) * 0.5, p: body.position.clone(), v: V(dir * rnd(1.4, 2.4), rnd(4.2, 5), rnd(0.8, 1.6)), r: new THREE.Euler(), w: V(rnd(3, 6), rnd(-3, 3), -dir * rnd(5, 9)), t: 0, done };
}
const under = (b) => (Math.abs(b.p.z - BELT_Z) < 0.66 && b.p.y > BELT_Y - 0.2 ? BELT_Y : -1.2) + b.half;
function updateBelt(dt, t, speed) {
  const moving = Math.min(1, speed);
  for (const [root, s] of riding) {
    const f = s.fly;
    if (f) {
      f.t += dt;
      const hit = fall(f, dt, { floor: under });
      f.body.position.copy(f.p);
      f.body.rotation.copy(f.r);
      // the empty tray hops and tips, then goes
      const k = Math.min(1, f.t / 0.35);
      root.position.y = BELT_Y + Math.sin(k * Math.PI) * 0.14;
      root.rotation.z = Math.sin(k * Math.PI * 2) * 0.12 * (1 - k);
      root.position.x += speed * dt;
      root.scale.setScalar(Math.max(0.01, 1 - Math.max(0, f.t - 0.7) * 4));
      if (hit > 0.9 && f.t < 1.4) heard.bounce(f.id, f.p.x, hit);
      if (hit > 1.4) fx.puff(f.p.x, f.p.y - f.half, f.p.z, 6, 0xd9c8e8, { size: 0.2, power: 1, life: 0.45 });
      if (f.t > 1.25) f.body.scale.setScalar(Math.max(0.01, 1 - (f.t - 1.25) * 3.5));
      if (f.t > 1.5) {
        fx.puff(f.p.x, f.p.y + 0.15, f.p.z, 9, 0xfff6e8, { size: 0.26, power: 1, flat: false });
        fx.sparks(f.p.x, f.p.y + 0.2, f.p.z, 6, [0xffffff, 0xff9a8a], { power: 1.2, size: 0.15 });
        drop(root);
        f.done?.();
      }
      continue;
    }
    const lift = s.lift.step(dt, s === hovered ? 0.11 : 0);
    s.obj.position.y = s.y + lift + Math.abs(Math.sin(t * 8.5 + s.seed)) * 0.007 * moving;
    s.obj.rotation.z = s.wob.step(dt, Math.sin(t * 7 + s.seed * 2) * 0.012 * moving);
    s.obj.scale.setScalar(s.base * Math.max(0.01, s.pop.step(dt, 1)) * (1 + lift * 0.8));
    s.tray.position.y = Math.sin(t * 27 + s.seed) * 0.003 * moving;
  }
}

/* ---------- framing ---------- */
const home = V(0, 0, 0), aim = new THREE.Quaternion();
const cam = { zoom: new Spring(120, 11, 1), x: new Spring(26, 9), y: new Spring(26, 9) };
let shakeAmt = 0, moodK = 0, dayK = 0, dimK = 0, dimTo = 0;
export const shake = (a) => { shakeAmt = Math.max(shakeAmt, a); };
export function resize(W, H, free) {
  const portrait = H > W, need = portrait ? [4.3, 5.1] : [6.1, 4.9];
  const px = Math.min(free.w / need[0], free.h / need[1]);
  const d = H / px / (2 * Math.tan((camera.fov * Math.PI) / 360));
  camera.aspect = W / H;
  const mid = portrait ? 1.5 : 1.34;
  camera.position.set(0, mid + d * 0.2, d * 0.98 + 0.6);
  camera.lookAt(0, mid, 0.6);
  camera.setViewOffset(W, H, W / 2 - (free.x + free.w / 2), H / 2 - (free.y + free.h / 2), W, H);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);
  home.copy(camera.position);
  aim.copy(camera.quaternion);
  renderer.setPixelRatio(view.pr);
  renderer.setSize(W, H);
  const at = (sx) => {   // world x on the belt under a screen x
    const a = project(V(-3, BELT_Y, BELT_Z)).x, b = project(V(3, BELT_Y, BELT_Z)).x;
    return -3 + ((sx - a) / (b - a)) * 6;
  };
  view.portrait = portrait;
  room.lights.position.y = portrait ? 1.25 : 0.12;
  placePhotos();
  view.left = at(free.x) - 0.7;
  view.right = at(free.x + free.w) + 0.8;
}
const tmp = V(0, 0, 0);
export function project(v) {
  tmp.copy(v).project(camera);
  return { x: (tmp.x * 0.5 + 0.5) * innerWidth, y: (-tmp.y * 0.5 + 0.5) * innerHeight };
}
export function screenOf(o, dy = 0) {
  const v = o.getWorldPosition(V(0, 0, 0));
  v.y += dy;
  return project(v);
}
function lights() {
  const k = moodK, dim = 1 - dimK * 0.55;
  const to = (v, morning) => (v + (morning - v) * dayK) * dim;
  hemi.intensity = to(LIGHT.hemi - 0.75 * k, 1.3);
  sun.intensity = to(LIGHT.sun - 1.7 * k, 2.1);
  back.intensity = to(LIGHT.back + 0.15 * k, 2.6);
  back.color.set(0x8fb6ff).lerp(SUNRISE, dayK);
  scene.environmentIntensity = to(LIGHT.env - 0.36 * k, 0.62);
  warm.intensity = 15 * k * (1 - dayK);
  fx.mood(k * (1 - dayK), dayK);
}
const SUNRISE = new THREE.Color(0xffdf9e);
/** 0 = whatever the night is doing, 1 = morning sun through the window. */
export function setDay(k) {
  dayK = k;
  lights();
}
export function setMood(k) {   // 0 = busy workshop, 1 = quiet night
  moodK = k;
  lights();
}
/* ---------- the window: 'winter' is alive, 'picture' is the same view as a flat sheet with June behind it ---------- */
export function windowView(view) {
  const w = room.window, sheet = view === 'picture';
  if (sheet && w.night.visible) takePicture();
  w.night.visible = !sheet;
  w.day.visible = w.blind.visible = sheet;
  w.roll(0);
}
/** 0 = the sheet covers the window, 1 = rolled all the way up. */
export const rollUp = (k) => room.window.roll(k * 0.965);
// seen from where the camera stands, so that nothing jumps when the sheet takes over
function takePicture() {
  const w = room.window, eye = new THREE.PerspectiveCamera(50, 1, 0.5, 80), half = (home.z - w.z) * Math.tan((25 * Math.PI) / 180), N = 4000, px = (v) => ((v + half) / (2 * half)) * N;
  eye.position.copy(home);
  const l = px(-w.x - home.x), r = px(w.x - home.x), t = px(home.y - w.top), b = px(home.y - w.low);
  eye.setViewOffset(N, N, l, t, r - l, b - t);
  eye.updateMatrixWorld(true);
  const shown = scene.children.filter((o) => o.visible && !o.isLight && o !== w.night);
  shown.forEach((o) => { o.visible = false; });
  renderer.setRenderTarget(w.shot);
  renderer.render(scene, eye);
  renderer.setRenderTarget(null);
  shown.forEach((o) => { o.visible = true; });
}

export const dim = (k) => { dimTo = k; };   // the night goes dark when the cookies run out
/** Back to a tidy workshop: no leftovers from the last game. */
export function calmDown() {
  fx.clear();
  dimK = dimTo = party = alarm = shakeAmt = 0;
  hovered = null;
  for (const w of [toyW, boxW]) for (const s of Object.values(w)) s.set(0);
  hops.length = 0;
  room.presents.forEach((p) => { p.position.y = p.userData.y; p.rotation.z = 0; p.scale.setScalar(1); });
  bareHead(false);
  elfLooks(null);
  for (const x of [E.yaw, C.yaw, C.nod, D.yaw]) x.set(0);
  D.pose = '';
  room.ruth.root.visible = false;
  windowView('winter');
  dayK = 0;
  setMood(0);
}

/* ---------- where everyone is looking ---------- */
const gaze = { x: 0, y: 1.4, until: 0, px: 0, py: 1.4, seen: -9 };
let clock = 0;
function focus(x, y, secs) { gaze.x = x; gaze.y = y; gaze.until = clock + secs; }
const ray = new THREE.Raycaster(), plane = new THREE.Plane(V(0, 0, 1), -BELT_Z), spot = V(0, 0, 0), ndc = new THREE.Vector2();
export function pointer(x, y) {
  ndc.set((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1);
  cam.px = ndc.x; cam.py = ndc.y;
  ray.setFromCamera(ndc, camera);
  if (ray.ray.intersectPlane(plane, spot)) Object.assign(gaze, { px: spot.x, py: spot.y, seen: clock });
}

/* ---------- the elf ---------- */
const E = {
  hx: new Spring(150, 14), hy: new Spring(70, 12), hz: new Spring(150, 13), sq: new Spring(260, 12),
  ax: [new Spring(170, 13), new Spring(170, 13)], az: [new Spring(150, 11, -0.25), new Spring(150, 11, 0.25)],
  hat: new Spring(75, 4.6), hatX: new Spring(75, 4.6), bob: new Spring(46, 2.4), ears: [new Spring(230, 7), new Spring(230, 7)],
  y: 0, vy: 0, next: 4, twitch: 2, fidget: null, ft: 0,
  yaw: new Spring(40, 10), stare: null, bare: false, off: new Spring(60, 11), from: V(0, 0, 0),
};
/** Keep looking at one spot (or, with null, at whatever is going on). */
export function elfLooks(x, y = 1.6) { E.stare = x == null ? null : { x, y }; }
/** The hat comes off, pointed ears and all, and is held in both hands. */
export function bareHead(on) {
  const e = room.elf;
  if (E.bare === on) return;
  E.bare = on;
  e.own.visible = on;
  if (on) {
    e.hat.rotation.set(0, 0, 0);
    e.ears.forEach((ear) => e.hat.attach(ear));
    e.body.attach(e.hat);
    E.from.copy(e.hat.position);
    E.off.set(0);
  } else {
    e.head.add(e.hat);
    e.hat.position.copy(E.home.hat);
    e.hat.rotation.set(0, 0, 0);
    e.hat.scale.setScalar(1);
    e.ears.forEach((ear, i) => { e.head.add(ear); ear.position.copy(E.home.ears[i]); ear.rotation.set(0, 0, 0); ear.scale.setScalar(1); });
  }
}
const HELD = V(0, 0.86, 0.5);
function updateElf(dt, t) {
  const e = room.elf;
  e.t += dt;
  let ay = 0, left = 0.25, right = 0.25, hx = 0, hz = Math.sin(t * 1.7) * 0.05, y = Math.sin(t * 3) * 0.014, mo = 0.06, sq = Math.sin(t * 3) * 0.008, squint = 1;
  if (e.mood === 'yay') {
    const k = e.t - 0.13;
    if (k < 0) { sq = -0.17; left = right = 0.6; hx = 0.12; }   // crouch first...
    else {                                                      // ...then jump
      y = Math.abs(Math.sin(k * 8.6)) * 0.34;
      left = right = 2.65 + Math.sin(e.t * 19) * 0.28;
      hz = Math.sin(e.t * 9) * 0.1;
      mo = 0.17; squint = 0.62;
      if (e.t > 1.3) e.mood = 'idle';
    }
    E.fidget = null;
  } else if (e.mood === 'oops') {
    const fade = Math.max(0, 1 - e.t);
    hx = 0.34; hz = Math.sin(e.t * 26) * 0.14 * fade; ay = -2.3; left = right = -0.25; mo = 0.12; sq = -0.07;
    if (e.t > 1.05) e.mood = 'idle';
    E.fidget = null;
  } else if (e.mood === 'grab') {
    ay = -1.6; left = right = 0.45; sq = -0.05;
    if (e.t > 0.32) e.mood = 'idle';
    E.fidget = null;
  } else if (E.stare) {   // a quiet moment
    if (E.bare) { ay = -1.05; left = right = -0.2; }
    E.fidget = null;
  } else {   // now and then: a wave, a peek at the window, a little hop
    E.next -= dt;
    if (E.next <= 0) { E.fidget = ['wave', 'peek', 'hop'][(Math.random() * 3) | 0]; E.ft = 0; E.next = rnd(5, 9); }
    if (E.fidget) {
      E.ft += dt;
      if (E.fidget === 'wave') { left = 2.35 + Math.sin(E.ft * 13) * 0.35; hz = -0.12; mo = 0.13; }
      else if (E.fidget === 'peek') { hx = -0.18; hz = 0.14; }
      else { y += Math.abs(Math.sin(E.ft * 9)) * 0.11; left = right = 0.7; }
      if (E.ft > 1.3) E.fidget = null;
    }
  }
  // where to look: something that just happened, else the pointer, else the bench
  const hot = clock < gaze.until, near = clock - gaze.seen < 2.5;
  const lx = E.stare ? E.stare.x : hot ? gaze.x : near ? gaze.px : 0, ly = E.stare ? E.stare.y : hot ? gaze.y : near ? gaze.py : 1.5;
  let turn = clamp(Math.atan((lx - e.root.position.x) / 3.2) + 0.45, -0.55, 0.75), nod = clamp((1.65 - ly) * 0.14, -0.14, 0.24);
  if (E.fidget === 'peek') { turn = -0.5; nod = -0.1; }
  const was = E.y;
  E.y += (y - E.y) * Math.min(1, dt * 24);
  const vy = (E.y - was) / Math.max(dt, 1e-4), jerk = clamp(vy - E.vy, -2.5, 2.5);
  E.vy = vy;
  if (was > 0.05 && E.y <= 0.05) {   // landing
    E.sq.kick(-2.3);
    const p = e.root.position;
    heard.hop(p.x);
    fx.puff(p.x, -0.05, p.z + 0.3, 7, 0xf3e3c8, { size: 0.17, power: 1, life: 0.45 });
  }
  e.root.position.y = -0.1 + E.y;
  e.root.rotation.y = E.yaw.step(dt, E.stare ? clamp((lx - e.root.position.x) * 0.16, -0.5, 0.5) : 0);
  squashScale(e.root, E.sq.step(dt, sq));
  e.head.rotation.x = E.hx.step(dt, hx + nod);
  e.head.rotation.z = E.hz.step(dt, hz);
  e.head.rotation.y = -0.35 + E.hy.step(dt, turn * 0.75);
  e.mouth.scale.y += (mo - e.mouth.scale.y) * Math.min(1, dt * 16);
  e.smile.visible = mo < 0.1;
  e.mouth.visible = !e.smile.visible;
  e.arms.forEach((a, i) => {
    a.rotation.x = E.ax[i].step(dt, ay);
    a.rotation.z = E.az[i].step(dt, i ? right : -left);
  });
  // the hat, its bobble and the ears trail behind the head
  E.hatX.kick(-jerk * 0.35);
  E.bob.kick(-jerk * 1.1 - E.hat.v * dt * 3);
  const lean = E.hat.step(dt, -E.hz.x * 0.45 + Math.sin(t * 1.4) * 0.025), nodding = E.hatX.step(dt, -E.hx.x * 0.25);
  if (E.bare) {   // up, over and down into both hands
    const k = E.off.step(dt, 1);
    e.hat.position.lerpVectors(E.from, HELD, k);
    e.hat.position.y += Math.sin(clamp(k, 0, 1) * Math.PI) * 0.42;
    e.hat.position.z += Math.sin(clamp(k, 0, 1) * Math.PI) * 0.3;
    e.hat.rotation.set(0.5 * k + nodding, 0, lean);
    e.hat.scale.setScalar(1 - 0.3 * k);
  } else e.hat.rotation.set(nodding, 0, lean);
  e.bobble.rotation.z = E.bob.step(dt, -E.hat.v * 0.12);
  E.twitch -= dt;
  if (E.twitch <= 0) { E.ears[(Math.random() * 2) | 0].kick(rnd(2.4, 3.6)); E.twitch = rnd(2, 5); }
  if (!E.bare) e.ears.forEach((ear, i) => { ear.rotation.z = (i ? 1 : -1) * E.ears[i].step(dt, e.mood === 'oops' ? -0.3 : e.mood === 'yay' ? 0.18 : 0); });
  const lid = t % 3.7 < 0.13 ? 0.12 : squint;
  for (const x of e.eyes) {
    x.scale.y = x.userData.h * lid;
    x.rotation.y = x.userData.ry + clamp(turn - E.hy.x, -0.3, 0.3) * 0.7;
    x.rotation.x = x.userData.rx + clamp(nod - E.hx.x * 0.5, -0.2, 0.2) * 0.8;
  }
}

/* ---------- Santa ---------- */
const C = { sq: new Spring(220, 9), beard: new Spring(65, 5), beardX: new Spring(65, 5), bob: new Spring(40, 2.3), az: [new Spring(120, 10, -0.3), new Spring(120, 10, 0.3)], x: 7, phase: 0, step: 0, yaw: new Spring(26, 9), nod: new Spring(40, 11) };
/** Which way Santa has turned: yaw in radians (negative = towards the left), nod (negative = looking up). */
export function santaLooks(yaw, nod = 0) { C.yaw.to = yaw; C.nod.to = nod; }
function updateSanta(dt, t) {
  const s = room.santa;
  if (!s.root.visible) { C.x = s.root.position.x; return; }
  const happy = s.mood === 'happy', dx = s.root.position.x - C.x, speed = Math.abs(dx) / Math.max(dt, 1e-4);
  C.x = s.root.position.x;
  const walk = Math.min(1, speed / 1.4);
  C.phase += Math.min(0.3, Math.abs(dx) * 4.6);
  let y = Math.abs(Math.sin(C.phase)) * 0.13 * walk;
  const lean = Math.sin(C.phase) * 0.07 * walk, stride = Math.floor(C.phase / Math.PI);
  if (stride !== C.step && walk > 0.25) {   // a heavy boot lands
    C.sq.kick(-1.1);
    heard.boot(C.x);
    C.beardX.kick(1.4);
    C.bob.kick(rnd(-3, 3));
    fx.puff(C.x, -0.12, s.root.position.z + 0.6, 8, 0xf3e3c8, { size: 0.24, power: 1.1, life: 0.55 });
    shake(view.calm ? 0 : 0.28);
  }
  C.step = stride;
  if (happy) y += Math.abs(Math.sin(t * 6)) * 0.14;
  s.root.position.y = -0.2 + y;
  s.root.rotation.z = lean;
  squashScale(s.root, C.sq.step(dt, happy ? Math.sin(t * 12) * 0.035 : Math.sin(t * 2.2) * 0.008));   // ho ho ho
  s.head.rotation.z = Math.sin(t * 1.6) * 0.06 + (happy ? Math.sin(t * 6) * 0.08 : 0);
  const yaw = C.yaw.step(dt);
  s.root.rotation.y = yaw * 0.62;
  s.head.rotation.y = yaw * 0.38;
  s.head.rotation.x = C.nod.step(dt) + (happy ? -0.1 : 0);
  const up = happy ? 2.5 + Math.sin(t * 12) * 0.2 : 0.3 + Math.sin(C.phase) * 0.35 * walk;
  s.arms.forEach((a, i) => { a.rotation.z = C.az[i].step(dt, i ? up : -up); });
  s.beard.rotation.z = C.beard.step(dt, -s.head.rotation.z * 0.5 - lean * 1.2);
  s.beard.rotation.x = C.beardX.step(dt, happy ? Math.sin(t * 12) * 0.07 : 0);
  s.bobble.rotation.z = C.bob.step(dt, Math.sin(t * 1.9) * 0.12 - lean * 2);
  const lid = happy ? 0.4 : (t + 1.3) % 4.3 < 0.13 ? 0.12 : 1;
  for (const x of s.eyes) x.scale.y = x.userData.h * lid;
}

/* ---------- Ruth ---------- */
const D = { x: 0, phase: 0, sq: new Spring(220, 10), yaw: new Spring(40, 10), az: [new Spring(110, 11, -0.2), new Spring(110, 11, 0.2)], ax: [new Spring(110, 11), new Spring(110, 11)], pose: '' };
/** The way in: round the presents, behind the elf, up to the window. 0 = out of sight, 1 = there. */
export function ruthWalks(k) {
  const end = view.portrait ? -0.62 : -0.86, path = [[-5, -0.1], [-3.2, -0.2], [-2.75, -0.7], [-2.2, -1.45], [end, -1.5]], p = room.ruth.root.position;
  const curve = new THREE.CatmullRomCurve3(path.map(([x, z]) => V(x, 0, z))).getPointAt(clamp(k, 0, 1));
  room.ruth.root.visible = true;
  p.x = curve.x;
  p.z = curve.z;
}
/** yaw: which way she faces. pose: '' or 'pull' (both hands on the cord). */
export function ruthDoes(yaw, pose = '') { D.yaw.to = yaw; D.pose = pose; }
function updateRuth(dt, t) {
  const r = room.ruth, p = r.root.position;
  if (!r.root.visible) { D.x = p.x; return; }
  const dx = p.x - D.x, walk = Math.min(1, Math.abs(dx) / Math.max(dt, 1e-4) / 0.8), pull = D.pose === 'pull';
  D.x = p.x;
  const stride = Math.floor(D.phase / Math.PI);
  D.phase += Math.min(0.3, Math.abs(dx) * 6);
  if (walk > 0.3 && Math.floor(D.phase / Math.PI) !== stride) heard.slipper(p.x);
  p.y = -0.12 + Math.abs(Math.sin(D.phase)) * 0.05 * walk;
  r.root.rotation.y = D.yaw.step(dt);
  r.root.rotation.z = Math.sin(D.phase) * 0.045 * walk;
  squashScale(r.root, D.sq.step(dt, Math.sin(t * 2.1) * 0.007));
  r.head.rotation.z = Math.sin(t * 1.3) * 0.04;
  r.head.rotation.x = pull ? -0.18 : 0.04;
  r.arms.forEach((a, i) => {
    a.rotation.z = D.az[i].step(dt, (i ? 1 : -1) * (pull ? 0.12 : 0.16 + 0.05 * walk));
    a.rotation.x = D.ax[i].step(dt, pull ? -2.55 + Math.sin(t * 9 + i * Math.PI) * 0.3 : walk > 0.2 ? Math.sin(D.phase + i * Math.PI) * 0.4 : -0.62);
  });
  const lid = (t + 2.2) % 4.1 < 0.13 ? 0.12 : 1;
  for (const x of r.eyes) x.scale.y = x.userData.h * lid;
}

/* ---------- presents that hop for joy ---------- */
const hops = [];
function cheer() {
  room.presents.forEach((p, i) => { const h = (hops[i] ??= { y: 0, v: 0, wait: 0, sq: new Spring(230, 9) }); h.wait = rnd(0.02, 0.3); });
}
function updatePresents(dt) {
  room.presents.forEach((p, i) => {
    const h = hops[i];
    if (!h) return;
    if (h.wait > 0 && (h.wait -= dt) <= 0) { h.v = rnd(1.7, 2.6); h.sq.kick(2.2); }
    if (h.v || h.y) {
      h.v -= 11 * dt;
      h.y += h.v * dt;
      if (h.y <= 0) {
        if (h.v < -0.9) { heard.parcel(p.position.x, -h.v); h.sq.kick(-1.6 + h.v * 0.3); h.v *= -0.38; } else h.v = 0;
        h.y = 0;
      }
    }
    p.position.y = p.userData.y + h.y;
    p.rotation.z = h.y * (i % 2 ? 0.35 : -0.35);
    squashScale(p, h.sq.step(dt, 0));
  });
}

/* ---------- per-frame ---------- */
let beltPos = 0, smoke = 0, glint = 0;
const GLINTS = [() => { const a = rnd(-1.6, 1.6); return [Math.sin(a) * 1.04, 3.6 + rnd(-0.08, 0.1), -0.3 + Math.cos(a) * 1.04]; },   // the wreath
  () => { const a = rnd(-1.3, 1.3); return [Math.sin(a), BENCH_Y - rnd(0.09, 0.21), Math.cos(a) * 1.03]; },                      // the brass round the bench
  () => [rnd(-5, 5), BELT_Y - 0.4, BELT_Z + 0.53]];                                                                            // the brass under the belt
export function update(dt, t, beltSpeed) {
  clock = t;
  beltPos = (beltPos + beltSpeed * dt) % 0.45;
  room.slats.position.x = beltPos;
  updateElf(dt, t);
  updateSanta(dt, t);
  updateRuth(dt, t);
  updatePresents(dt);
  updateBelt(dt, t, beltSpeed);
  wobble(room.toyRig, toyW, dt);
  wobble(room.box.rig, boxW, dt);
  const g = gulp.step(dt, 0);
  room.chute.scale.set(1 + g, 1 - g * 0.7, 1 + g);
  room.chute.rotation.z = swingC.step(dt, 0) * 0.12;
  for (const m of photos) { m.rotation.z = m.userData.tilt + m.userData.swing.step(dt, 0); if (m.userData.turn) m.rotation.y = m.userData.turn.step(dt); }
  party = Math.max(0, party - dt);
  alarm = Math.max(0, alarm - dt * 1.3);
  lightMood.party.value = Math.min(1, party);
  lightMood.alarm.value = Math.min(1, alarm);
  if (dimK !== dimTo) { dimK += clamp(dimTo - dimK, -dt * 0.8, dt * 0.8); lights(); }

  smoke -= dt;
  if (smoke <= 0 && room.window.night.visible) { smoke = 0.42; fx.puff(CHIMNEY[0], CHIMNEY[1], CHIMNEY[2], 1, 0xd5def2, { size: 0.085, power: 0.05, rise: 0.2, life: 2.6 }); }
  glint -= dt;
  if (glint <= 0) { glint = rnd(0.2, 0.5); const [x, y, z] = GLINTS[(Math.random() * GLINTS.length) | 0](); fx.sparks(x, y, z, 1, 0xffe8a8, { power: 0, size: 0.17, gravity: 0, up: 0, life: 0.7, spread: 0.02 }); }

  // camera: a springy zoom, a little parallax with the pointer, and shakes
  camera.zoom = cam.zoom.step(dt, 1 + 0.07 * moodK);
  shakeAmt = Math.max(0, shakeAmt - dt * 2.6);
  const q = shakeAmt * shakeAmt * 0.17, calm = view.calm;
  const x = cam.x.step(dt, calm ? 0 : (cam.px ?? 0) * 0.16), y = cam.y.step(dt, calm ? 0 : (cam.py ?? 0) * 0.07 + Math.sin(t * 0.37) * 0.015);
  camera.position.set(home.x + x + Math.sin(t * 71) * q + Math.sin(t * 113) * q * 0.4, home.y + y + Math.sin(t * 83 + 1) * q, home.z);
  camera.quaternion.copy(aim);
  camera.rotateZ(Math.sin(t * 47) * q * 0.06);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  fx.update(dt, t, camera);
}
export function mood(m) { room.elf.mood = m; room.elf.t = 0; }
let frameNo = 0;
export function render() {
  if (view.bloom) return pipeline.render();
  if (++frameNo % 3 === 0) sun.shadow.needsUpdate = true;
  renderer.render(scene, camera);
}
export function setPixelRatio(pr) { view.pr = pr; }
/** The fine look: glow, light shafts, dust and fresh shadows every frame. Slow machines turn it off. */
export function setBloom(on) {
  view.bloom = on;
  sun.shadow.autoUpdate = on;
  sun.shadow.needsUpdate = true;
  fx.quality(on);
}
export async function warmUp() {
  boxPictures().forEach((t) => renderer.initTexture(t));
  // the last scene is out of sight for most of the game: build its shaders now, so the curtain never stutters
  const { day, blind } = room.window;
  takePicture();
  day.visible = blind.visible = room.ruth.root.visible = true;
  await renderer.compileAsync(scene, camera);
  render();
  day.visible = blind.visible = room.ruth.root.visible = false;
  render();
}
export const count = () => scene.children.length;   // for the tests
