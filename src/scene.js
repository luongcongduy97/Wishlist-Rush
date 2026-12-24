// Everything 3D: workshop, belt, bench, elf, Santa, gift box, puffs.
import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PARTS, makePart, mat, add } from './parts.js';

export const BELT_Y = 0.42, BELT_Z = 1.75, BENCH_Y = 1.02;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

let renderer, scene, camera, sun, hemi, warm;
export const view = { left: -4, right: 4, isWebGPU: false };
const clones = new Map();

// One geometry per material: a part becomes 1-4 draw calls instead of ~20.
function bake(group) {
  const by = new Map();
  group.updateMatrixWorld(true);
  group.traverse((m) => {
    if (!m.isMesh) return;
    const g = m.geometry.clone().applyMatrix4(m.matrixWorld);
    if (!by.has(m.material)) by.set(m.material, []);
    by.get(m.material).push(g);
  });
  const out = new THREE.Group();
  for (const [material, list] of by) {
    const m = new THREE.Mesh(mergeGeometries(list), material);
    m.castShadow = m.receiveShadow = true;
    out.add(m);
  }
  return out;
}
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
  hemi = new THREE.HemisphereLight(0xfff1dc, 0x7a4a3a, 1.9);
  sun = new THREE.DirectionalLight(0xfff0d8, 2.6);
  sun.position.set(-3.5, 7, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 5, bottom: -4, near: 1, far: 20 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  warm = new THREE.PointLight(0xffa34d, 0, 9, 1.6);
  warm.position.set(1.4, 2.6, 1.2);
  scene.add(hemi, sun, warm);
  buildRoom();
  return renderer;
}

/* ---------- pictures of the parts for the letter ---------- */
export function thumbnails(ids) {
  const S = 144, out = {}, s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, 0.1, 20);
  s.add(new THREE.HemisphereLight(0xffffff, 0xb08a78, 2.4));
  const d = new THREE.DirectionalLight(0xffffff, 2.4);
  d.position.set(-2, 3, 4);
  s.add(d);
  renderer.setPixelRatio(1);
  renderer.setSize(S, S, false);
  renderer.setClearColor(0x000000, 0);
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const x = c.getContext('2d');
  for (const id of ids) {
    const g = part(id), box = new THREE.Box3().setFromObject(g), size = box.getSize(V()), mid = box.getCenter(V());
    g.position.sub(mid);
    const h = new THREE.Group();
    h.add(g);
    h.rotation.y = 0.45;
    s.add(h);
    cam.position.set(0, 0.5, Math.max(size.x, size.y, size.z * 0.8) * 2.9 + 0.3);
    cam.lookAt(0, 0, 0);
    renderer.render(s, cam);
    x.clearRect(0, 0, S, S);
    x.drawImage(renderer.domElement, 0, 0, S, S);
    out[id] = c.toDataURL();
    s.remove(h);
  }
  return out;
}

/* ---------- room ---------- */
const slats = [], room = {};
function buildRoom() {
  const g = new THREE.Group();
  const flat = (color, o) => mat(color, { roughness: 0.9, ...o });
  const box = (w, h, d, color, x, y, z, o) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), flat(color, o));
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    g.add(m);
    return m;
  };
  box(40, 0.2, 14, 0x9c5a3c, 0, -1.3, 0);
  box(40, 16, 0.3, 0x2f5d62, 0, 5, -2.6);
  box(40, 0.22, 0.36, 0xf3e3c8, 0, 0.72, -2.4);
  box(40, 1.9, 0.34, 0x8a3b3b, 0, -0.3, -2.45);
  // belt
  box(40, 0.34, 1.2, 0x5b4a63, 0, BELT_Y - 0.2, BELT_Z);
  box(40, 0.12, 0.1, 0xffc94d, 0, BELT_Y - 0.02, BELT_Z + 0.62);
  box(40, 0.12, 0.1, 0xffc94d, 0, BELT_Y - 0.02, BELT_Z - 0.62);
  box(40, 1.4, 0.9, 0xb8443c, 0, BELT_Y - 1.05, BELT_Z);
  for (let i = 0; i < 44; i++) {
    const s = box(0.1, 0.03, 1.12, 0x79668a, 0, BELT_Y - 0.02, BELT_Z);
    s.castShadow = false;
    slats.push(s);
  }
  // bench
  const b = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.05, 0.2, 40), flat(0xf3e3c8));
  b.position.set(0, BENCH_Y - 0.1, 0);
  const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.9, 2.2, 32), flat(0xc98a55));
  b2.position.set(0, BENCH_Y - 1.3, 0);
  for (const m of [b, b2]) { m.castShadow = m.receiveShadow = true; g.add(m); }
  // chute above the bench
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.95, 0.7, 32, 1, true), mat(0xffc94d, { side: THREE.DoubleSide, roughness: 0.4 }));
  tube.position.set(0, 3.95, -0.3);
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.66, 6, 32), mat(0xc0392b, { roughness: 0.4 }));
  pipe.position.set(0, 7.25, -0.3);
  g.add(tube, pipe);
  scene.add(g);

  room.elf = makeElf();
  room.elf.root.position.set(1.95, -0.1, -0.55);
  scene.add(room.elf.root);
  room.santa = makeSanta();
  room.santa.root.position.set(7, -0.2, -0.6);
  room.santa.root.visible = false;
  scene.add(room.santa.root);
  room.box = makeBox();
  room.box.root.position.set(0, BENCH_Y, 0);
  room.box.root.visible = false;
  scene.add(room.box.root);
  room.toy = new THREE.Group();
  room.toy.position.set(0, BENCH_Y, 0);
  scene.add(room.toy);
  buildPuffs();
}

function face(g, y, z) {
  for (const s of [-1, 1]) {
    add(g, 'ball', 0x1b1420, [0.15 * s, y, z], [0.1, 0.14, 0.08], [0, 0, 0], { roughness: 0.2 });
    add(g, 'ball', 0xffffff, [0.15 * s + 0.02, y + 0.03, z + 0.035], 0.04);
    add(g, 'ball', 0xff9d8a, [0.25 * s, y - 0.13, z - 0.05], [0.14, 0.08, 0.06]);
  }
}
function makeElf() {
  const root = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group(), green = 0x3fa95a, skin = 0xf6c79c;
  add(body, 'cone', green, [0, 0.95, 0], [1.05, 1.5, 0.95]);
  add(body, 'cyl', 0x5a3420, [0, 0.72, 0], [0.76, 0.12, 0.7]);
  add(body, 'box', 0xffc928, [0, 0.72, 0.34], [0.17, 0.15, 0.06]);
  add(head, 'ball', skin, [0, 0, 0], [0.84, 0.76, 0.76]);
  for (const s of [-1, 1]) add(head, 'cone', skin, [0.5 * s, 0.03, -0.02], [0.2, 0.42, 0.1], [0, 0, -1.3 * s]);
  face(head, 0.02, 0.34);
  add(head, 'ball', 0xf0a07a, [0, -0.08, 0.39], 0.12);
  add(head, 'cone', green, [0.03, 0.52, -0.04], [0.8, 0.8, 0.76], [-0.1, 0, -0.16]);
  add(head, 'ring', 0xffffff, [0, 0.2, 0], [0.76, 0.72, 0.8], [Math.PI / 2, 0, 0]);
  add(head, 'ball', 0xffffff, [0.18, 0.92, -0.1], 0.2);
  const mouth = add(head, 'ball', 0x7a2430, [0, -0.21, 0.35], [0.16, 0.06, 0.05]);
  head.position.y = 1.72;
  const arms = [-1, 1].map((s) => {
    const a = new THREE.Group();
    add(a, 'cap', green, [0, -0.2, 0], [0.19, 0.24, 0.19]);
    add(a, 'ball', 0xe5383b, [0, -0.46, 0.02], 0.25);
    a.position.set(0.34 * s, 1.28, 0.08);
    body.add(a);
    return a;
  });
  root.add(body, head);
  return { root, body, head, arms, mouth, mood: 'idle', t: 0 };
}
function makeSanta() {
  const root = new THREE.Group(), red = 0xd92d3a;
  add(root, 'ball', red, [0, 1.0, 0], [1.6, 1.7, 1.4]);
  add(root, 'cyl', 0x2b2433, [0, 0.9, 0], [1.6, 0.16, 1.42]);
  add(root, 'box', 0xffc928, [0, 0.9, 0.7], [0.3, 0.24, 0.08]);
  const head = new THREE.Group();
  add(head, 'ball', 0xf6c79c, [0, 0, 0], [0.86, 0.8, 0.8]);
  for (const [x, y, s] of [[0, -0.32, 0.62], [-0.26, -0.2, 0.42], [0.26, -0.2, 0.42], [-0.12, -0.52, 0.42], [0.12, -0.52, 0.42], [0, -0.68, 0.3]]) add(head, 'ball', 0xffffff, [x, y, 0.22], s);
  for (const s of [-1, 1]) add(head, 'ball', 0xffffff, [0.13 * s, -0.12, 0.42], [0.28, 0.13, 0.14], [0, 0, -0.3 * s]);
  face(head, 0.08, 0.36);
  add(head, 'ball', 0xf08a72, [0, -0.02, 0.44], 0.15);
  add(head, 'cone', red, [0.05, 0.52, -0.05], [0.84, 0.86, 0.8], [-0.12, 0, -0.25]);
  add(head, 'ring', 0xffffff, [0, 0.24, 0], [0.8, 0.76, 0.95], [Math.PI / 2, 0, 0]);
  add(head, 'ball', 0xffffff, [0.28, 0.9, -0.12], 0.24);
  head.position.y = 2.05;
  root.add(head);
  const arms = [-1, 1].map((s) => {
    const a = new THREE.Group();
    add(a, 'cap', red, [0, -0.28, 0], [0.32, 0.32, 0.32]);
    add(a, 'ball', 0xffffff, [0, -0.52, 0], [0.38, 0.16, 0.38]);
    add(a, 'ball', 0x2b2433, [0, -0.68, 0], 0.32);
    a.position.set(0.68 * s, 1.5, 0.15);
    root.add(a);
    return a;
  });
  return { root, head, arms, mood: 'idle' };
}
const PAPERS = [[0xe5383b, 0xffe08a], [0x2f8f4e, 0xffffff], [0x3f78e0, 0xffd23f], [0x8e44d6, 0x9ff0d0], [0xff8a3c, 0xffffff]];
function makeBox() {
  const root = new THREE.Group();
  const m = (w, h, d, y, color) => {
    const x = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardNodeMaterial({ color, roughness: 0.6 }));
    x.position.y = y;
    x.castShadow = x.receiveShadow = true;
    root.add(x);
    return x;
  };
  const body = m(1.25, 1.0, 1.1, 0.5, 0xc99a64), lid = m(1.33, 0.2, 1.18, 1.04, 0xb88850);
  const r1 = m(0.2, 1.16, 1.2, 0.575, 0xffffff), r2 = m(1.35, 1.16, 0.2, 0.575, 0xffffff);
  const bow = new THREE.Group();
  for (const s of [-1, 1]) {
    const l = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.07, 10, 22), r1.material);
    l.position.set(0.2 * s, 0.13, 0);
    l.rotation.z = 0.5 * s;
    l.scale.set(1.15, 0.8, 1.2);
    l.castShadow = true;
    bow.add(l);
  }
  const k = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), r1.material);
  k.position.y = 0.08;
  bow.add(k);
  bow.position.y = 1.15;
  root.add(bow);
  r2.material = r1.material;
  return { root, body, lid, r1, r2, bow, paper: 0 };
}
export const box = {
  reset() {
    const b = room.box;
    b.paper = (b.paper + 1) % PAPERS.length;
    b.body.material.color.set(0xc99a64);
    b.lid.material.color.set(0xb88850);
    b.r1.visible = b.r2.visible = b.bow.visible = false;
    b.root.position.set(0, BENCH_Y, 0);
    b.root.rotation.set(0, 0, 0);
    b.root.scale.setScalar(1);
    b.root.visible = true;
  },
  step(n) {
    const b = room.box, [p, r] = PAPERS[b.paper];
    if (n === 1) { b.body.material.color.set(p); b.lid.material.color.set(p).multiplyScalar(0.85); }
    b.r1.material.color.set(r);
    b.r1.visible = b.r2.visible = n >= 2;
    b.bow.visible = n >= 3;
  },
};
export const actors = room;

/* ---------- puffs and confetti ---------- */
const puffs = [], dummy = new THREE.Object3D(), tint = new THREE.Color();
let puffMesh;
function buildPuffs() {
  const N = 140;
  puffMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.5, 1), new THREE.MeshStandardNodeMaterial({ roughness: 0.8 }), N);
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
  x.fillStyle = '#fff6e2';
  x.fillRect(0, 0, 256, 72);
  x.fillStyle = '#4a2430';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  let s = 46;
  do { x.font = `800 ${s}px ui-rounded, "Arial Rounded MT Bold", "Trebuchet MS", system-ui, sans-serif`; s -= 2; } while (x.measureText(text).width > 232 && s > 16);
  x.fillText(text, 128, 39);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  const m = new THREE.MeshBasicNodeMaterial({ map: t, toneMapped: false });
  tags.set(text, m);
  return m;
}
const trayGeo = new THREE.CylinderGeometry(0.52, 0.44, 0.09, 28), tagGeo = new THREE.PlaneGeometry(0.98, 0.275);
export function beltItem(id) {
  const root = new THREE.Group(), obj = part(id), tray = new THREE.Mesh(trayGeo, mat(0xf3e3c8)), tag = new THREE.Mesh(tagGeo, tagMaterial(PARTS[id].label));
  tray.position.y = 0.045;
  tray.receiveShadow = tray.castShadow = true;
  tag.position.set(0, -0.12, 0.7);
  tag.rotation.x = -0.22;
  obj.position.y = 0.1;
  const small = PARTS[id].slot === 'hat' || PARTS[id].slot === 'face';
  obj.scale.setScalar(small ? 1.15 : PARTS[id].slot === 'base' ? 0.92 : 0.84);
  if (PARTS[id].slot === 'face') obj.position.y = 0.32;
  root.add(tray, tag, obj);
  root.position.set(0, BELT_Y, BELT_Z);
  scene.add(root);
  return { id, root, obj, tray, tag };
}
export function drop(o) { o.removeFromParent(); }
export function toStage(o, parent = scene) { parent.attach(o); }

/* ---------- framing ---------- */
export function resize(W, H, free) {
  const portrait = H > W, need = portrait ? [4.3, 5.1] : [6.1, 4.9];
  const px = Math.min(free.w / need[0], free.h / need[1]);
  const d = H / px / (2 * Math.tan((camera.fov * Math.PI) / 360));
  camera.aspect = W / H;
  camera.position.set(0, 1.55 + d * 0.2, d * 0.98 + 0.6);
  camera.lookAt(0, 1.55, 0.6);
  camera.setViewOffset(W, H, W / 2 - (free.x + free.w / 2), H / 2 - (free.y + free.h / 2), W, H);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);
  renderer.setPixelRatio(view.pr);
  renderer.setSize(W, H);
  const at = (sx) => {   // world x on the belt under a screen x
    const a = project(V(-3, BELT_Y, BELT_Z)).x, b = project(V(3, BELT_Y, BELT_Z)).x;
    return -3 + ((sx - a) / (b - a)) * 6;
  };
  view.portrait = portrait;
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
  hemi.intensity = 1.9 - 1.25 * k;
  sun.intensity = 2.6 - 1.9 * k;
  warm.intensity = 22 * k;
}

/* ---------- per-frame ---------- */
let beltPos = 0;
export function update(dt, t, beltSpeed) {
  beltPos = (beltPos + beltSpeed * dt) % 0.45;
  for (let i = 0; i < slats.length; i++) slats[i].position.x = -9.9 + i * 0.45 + beltPos;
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
  updatePuffs(dt);
}
export function mood(m) { room.elf.mood = m; room.elf.t = 0; }
export function render() { renderer.render(scene, camera); }
export function setPixelRatio(pr) { view.pr = pr; }
export const warmUp = () => renderer.compileAsync(scene, camera);
