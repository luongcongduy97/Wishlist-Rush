// Everything 3D: camera, lights and what moves. The models live in parts.js, people.js and room.js.
import * as THREE from 'three/webgpu';
import { PARTS, makePart, layout } from './parts.js';
import { bake, fuse, plate, starShape, environment } from './kit.js';
import { makeElf, makeSanta } from './people.js';
import { BELT_Y, BELT_Z, BENCH_Y, buildRoom, makeBox, boxReset, boxStep, boxPictures, tray, photoFrame } from './room.js';

export { BELT_Y, BELT_Z, BENCH_Y };
const V = (x, y, z) => new THREE.Vector3(x, y, z);

let renderer, scene, camera, sun, hemi, warm;
export const view = { left: -4, right: 4, isWebGPU: false };
const clones = new Map();
const LIGHT = { hemi: 1.15, sun: 2.35, env: 0.55 };   // the busy workshop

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
  warm = new THREE.PointLight(0xffa34d, 0, 9, 1.6);
  warm.position.set(1.4, 2.6, 1.2);
  scene.add(hemi, sun, warm);
  buildWorld();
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
  s.add(d, new THREE.PointLight(0xffa34d, 0, 9, 1.6));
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
  for (const p of [room.elf, room.santa]) {
    fuse(p.body ?? p.root);
    p.arms.forEach((a) => fuse(a));
    fuse(p.head, [p.mouth, p.smile]);
    p.eyes.forEach((e) => { fuse(e); e.userData.h = e.scale.y; });
    p.root.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; });
  }
  room.elf.root.position.set(1.95, -0.1, -0.55);
  room.santa.root.position.set(7, -0.2, -0.6);
  room.santa.root.visible = false;
  room.box = makeBox();
  room.box.root.position.set(0, BENCH_Y, 0);
  room.box.root.visible = false;
  room.toy = new THREE.Group();
  room.toy.position.set(0, BENCH_Y, 0);
  scene.add(room.elf.root, room.santa.root, room.box.root, room.toy);
  buildPuffs();
}

/* ---------- photos of finished toys on the wall ---------- */
const photos = [];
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
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.817), new THREE.MeshStandardNodeMaterial({ map: t, roughness: 0.8 }));
  m.castShadow = true;
  m.add(...photoFrame());
  m.userData.i = i;
  m.rotation.z = (((i * 37) % 11) - 5) * 0.02;
  photos.push(m);
  scene.add(m);
  placePhotos();
  return m;
}
function placePhotos() { for (const m of photos) { const [x, y, s] = photoAt(m.userData.i); m.position.set(x, y, -2.36); m.scale.setScalar(s); } }
export function clearPhotos() { for (const m of photos) { m.removeFromParent(); m.material.map.dispose(); m.material.dispose(); m.geometry.dispose(); } photos.length = 0; }

export const box = {
  reset() {
    const b = room.box;
    boxReset(b);
    b.root.position.set(0, BENCH_Y, 0);
    b.root.rotation.set(0, 0, 0);
    b.root.scale.setScalar(1);
    b.root.visible = true;
  },
  step(n) { boxStep(room.box, n); },
};
export const actors = room;

/* ---------- puffs and confetti ---------- */
const puffs = [], dummy = new THREE.Object3D(), tint = new THREE.Color();
let puffMesh;
function buildPuffs() {
  const N = 140;
  puffMesh = new THREE.InstancedMesh(plate(starShape(0.66, 0.31), 0.24, 0.09, 1), new THREE.MeshPhysicalNodeMaterial({ roughness: 0.35, clearcoat: 0.6 }), N);
  puffMesh.frustumCulled = false;
  for (let i = 0; i < N; i++) {
    puffs.push({ life: 0, max: 1, p: V(), v: V(), s: 0.1, g: 0 });
    puffMesh.setColorAt(i, tint.set(0xffffff));
    dummy.scale.setScalar(0);
    dummy.updateMatrix();
    puffMesh.setMatrixAt(i, dummy.matrix);
  }
  scene.add(puffMesh);
}
let puffI = 0;
export function burst(x, y, z, n, colors, power = 2.4, size = 0.16, gravity = 5) {
  for (let i = 0; i < n; i++) {
    const p = puffs[puffI], a = Math.random() * 6.283, e = Math.random() * 1.2 - 0.2, w = power * (0.4 + Math.random() * 0.8);
    p.p.set(x, y, z);
    p.v.set(Math.cos(a) * Math.cos(e) * w, Math.sin(e) * w + power * 0.5, Math.sin(a) * Math.cos(e) * w * 0.7);
    p.max = p.life = 0.45 + Math.random() * 0.5;
    p.s = size * (0.5 + Math.random());
    p.g = gravity;
    puffMesh.setColorAt(puffI, tint.set(colors[i % colors.length]));
    puffI = (puffI + 1) % puffs.length;
  }
  puffMesh.instanceColor.needsUpdate = true;
}
function updatePuffs(dt) {
  for (let i = 0; i < puffs.length; i++) {
    const p = puffs[i];
    if (p.life <= 0 && p.s === 0) continue;
    p.life -= dt;
    p.v.y -= p.g * dt;
    p.p.addScaledVector(p.v, dt);
    if (p.life <= 0) p.s = 0;
    dummy.position.copy(p.p);
    dummy.rotation.set(p.life * 5, p.life * 7, 0);
    dummy.scale.setScalar(p.s * Math.min(1, Math.max(0, p.life / p.max) * 2));
    dummy.updateMatrix();
    puffMesh.setMatrixAt(i, dummy.matrix);
  }
  puffMesh.instanceMatrix.needsUpdate = true;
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
  return { id, root, obj, tray: plateMesh, tag };
}
export function drop(o) { o.removeFromParent(); }
export function toStage(o, parent = scene) { parent.attach(o); }

/* ---------- framing ---------- */
const home = V();
let shakeAmt = 0;
export const shake = (a) => { shakeAmt = a; };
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
const tmp = V();
export function project(v) {
  tmp.copy(v).project(camera);
  return { x: (tmp.x * 0.5 + 0.5) * innerWidth, y: (-tmp.y * 0.5 + 0.5) * innerHeight };
}
export function screenOf(o, dy = 0) {
  const v = o.getWorldPosition(V());
  v.y += dy;
  return project(v);
}
export function setMood(k) {   // 0 = busy workshop, 1 = quiet night
  hemi.intensity = LIGHT.hemi - 0.75 * k;
  sun.intensity = LIGHT.sun - 1.7 * k;
  scene.environmentIntensity = LIGHT.env - 0.36 * k;
  warm.intensity = 22 * k;
  camera.zoom = 1 + 0.07 * k;
  camera.updateProjectionMatrix();
}

/* ---------- per-frame ---------- */
let beltPos = 0;
export function update(dt, t, beltSpeed) {
  beltPos = (beltPos + beltSpeed * dt) % 0.45;
  room.slats.position.x = beltPos;
  const e = room.elf;
  e.t += dt;
  let ay = 0, az = 0.25, hx = 0, hz = 0, y = Math.sin(t * 3) * 0.02, mo = 0.06;
  if (e.mood === 'yay') { y = Math.abs(Math.sin(e.t * 9)) * 0.28; az = 2.6 + Math.sin(e.t * 18) * 0.25; mo = 0.16; if (e.t > 1.1) e.mood = 'idle'; }
  else if (e.mood === 'oops') { hx = 0.35; hz = Math.sin(e.t * 26) * 0.12; ay = -2.3; az = -0.25; mo = 0.12; if (e.t > 1.0) e.mood = 'idle'; }
  else if (e.mood === 'grab') { ay = -1.5; if (e.t > 0.3) e.mood = 'idle'; }
  const k = Math.min(1, dt * 14);
  e.root.position.y += (-0.1 + y - e.root.position.y) * Math.min(1, dt * 24);
  e.head.rotation.x += (hx - e.head.rotation.x) * k;
  e.head.rotation.z += (hz + Math.sin(t * 1.7) * 0.05 - e.head.rotation.z) * k;
  e.head.rotation.y += (-0.35 - e.head.rotation.y) * k;
  e.mouth.scale.y += (mo - e.mouth.scale.y) * k;
  e.smile.visible = mo < 0.1;
  e.mouth.visible = !e.smile.visible;
  e.arms.forEach((a, i) => {
    a.rotation.x += (ay - a.rotation.x) * k;
    a.rotation.z += ((i ? az : -az) - a.rotation.z) * k;
  });
  const s = room.santa;
  if (s.root.visible) {
    s.head.rotation.z = Math.sin(t * 1.6) * 0.06;
    const up = s.mood === 'happy' ? 2.5 + Math.sin(t * 12) * 0.2 : 0.3;
    s.arms.forEach((a, i) => { a.rotation.z += ((i ? up : -up) - a.rotation.z) * Math.min(1, dt * 8); });
    s.root.position.y = -0.2 + (s.mood === 'happy' ? Math.abs(Math.sin(t * 6)) * 0.16 : 0);
  }
  const lid = t % 3.7 < 0.13 ? 0.12 : 1, lid2 = (t + 1.3) % 4.3 < 0.13 ? 0.12 : 1;
  for (const x of e.eyes) x.scale.y = x.userData.h * lid;
  for (const x of s.eyes) x.scale.y = x.userData.h * lid2;
  shakeAmt = Math.max(0, shakeAmt - dt * 2.6);
  const q = shakeAmt * shakeAmt * 0.16;
  camera.position.set(home.x + Math.sin(t * 71) * q, home.y + Math.sin(t * 83 + 1) * q, home.z);
  updatePuffs(dt);
}
export function mood(m) { room.elf.mood = m; room.elf.t = 0; }
export function render() { renderer.render(scene, camera); }
export function setPixelRatio(pr) { view.pr = pr; }
export const warmUp = () => { boxPictures().forEach((t) => renderer.initTexture(t)); return renderer.compileAsync(scene, camera); };
export const count = () => scene.children.length;   // for the tests
