// Everything 3D: workshop, belt, bench, elf, Santa, gift box, puffs.
import * as THREE from 'three/webgpu';
import { color, float, vec2, uv, time, mix, smoothstep, step, sin, fract, floor, positionWorld, instanceIndex, length } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PARTS, makePart, layout, mat, add } from './parts.js';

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
  for (const [material, all] of by) {
    // some shapes come without an index; bring them in line before merging
    const list = all.some((g) => !g.index) ? all.map((g) => (g.index ? g.toNonIndexed() : g)) : all;
    const m = new THREE.Mesh(mergeGeometries(list), material);
    m.castShadow = m.receiveShadow = true;
    out.add(m);
  }
  return out;
}
function fuse(group, keep = []) {
  const still = group.children.filter((c) => c.isMesh && !c.isInstancedMesh && !keep.includes(c)), g = new THREE.Group();
  for (const m of still) g.add(m);
  const done = bake(g);
  group.add(...done.children);
  return group;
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

/* ---------- pictures for the letters, the wall and the last screen ---------- */
export function toy(ids) {   // a finished toy, parts in place
  const g = new THREE.Group(), at = layout(ids);
  for (const id of ids) { const p = part(id); p.position.set(...at[id]); g.add(p); }
  return g;
}
export function thumbnails(list) {   // [name, part ids][] -> { name: canvas }
  const S = 144, out = {}, s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, 0.1, 20);
  s.add(new THREE.HemisphereLight(0xffffff, 0xb08a78, 2.4));
  const d = new THREE.DirectionalLight(0xffffff, 2.4);
  d.position.set(-2, 3, 4);
  s.add(d);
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

/* ---------- room ---------- */
const room = {};
const basic = (o) => new THREE.MeshBasicNodeMaterial(o);

// Falling snow drawn in the shader: cells of soft dots, three layers deep.
function snowNode(p) {
  let sum = float(0);
  for (const [scale, speed, size, seed] of [[7, 0.5, 0.16, 1], [11, 0.62, 0.17, 5], [17, 0.75, 0.2, 9]]) {
    const q = p.mul(scale).add(vec2(sin(time.mul(0.5).add(seed).add(p.y.mul(3))).mul(0.3).add(seed * 3.7), time.mul(speed))), c = floor(q);
    const r = fract(sin(vec2(c.dot(vec2(127.1, 311.7)), c.dot(vec2(269.5, 183.3)))).mul(43758.5453));
    const d = length(fract(q).sub(0.5).sub(r.sub(0.5).mul(0.6)));
    sum = sum.add(smoothstep(size * 0.4, size, d).oneMinus().mul(step(0.5, r.x)));
  }
  return sum.clamp(0, 1);
}

function buildRoom() {
  const g = new THREE.Group();
  const flat = (c, o) => mat(c, { roughness: 0.9, ...o });
  const block = (w, h, d, m, x, y, z) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m.isMaterial ? m : flat(m));
    b.position.set(x, y, z);
    b.castShadow = b.receiveShadow = true;
    g.add(b);
    return b;
  };
  // wallpaper: wide stripes with little diamonds, darker towards the ceiling
  const wall = new THREE.MeshStandardNodeMaterial({ roughness: 0.95 });
  {
    const x = positionWorld.x.mul(1.25), y = positionWorld.y.mul(1.25);
    const stripe = smoothstep(0.47, 0.53, fract(x)), cell = vec2(fract(x.mul(2)), fract(y.add(floor(x.mul(2)).mul(0.5)))).sub(0.5).abs();
    const dot = smoothstep(0.1, 0.13, cell.x.add(cell.y)).oneMinus();
    wall.colorNode = mix(mix(color(0x2f7a72), color(0x276a66), stripe), color(0x5fb09a), dot.mul(0.55)).mul(smoothstep(1, 8, positionWorld.y).oneMinus().mul(0.45).add(0.6));
  }
  const planks = new THREE.MeshStandardNodeMaterial({ roughness: 0.7 });
  {
    const x = positionWorld.x.mul(2.1), n = fract(sin(floor(x).mul(91.7)).mul(437.5)), gap = smoothstep(0.0, 0.05, fract(x)).mul(smoothstep(0.95, 1.0, fract(x)).oneMinus());
    planks.colorNode = mix(color(0x4d1a1e), mix(color(0x8f3a35), color(0xa44a3c), n), gap);
  }
  block(40, 0.2, 14, 0x9c5a3c, 0, -1.3, 0);
  // the wall is four pieces around the window hole
  const WX = 1.45, WB = 1.15, WT = 3.2;
  block(20, 16, 0.3, wall, -10 - WX, 5, -2.6);
  block(20, 16, 0.3, wall, 10 + WX, 5, -2.6);
  block(WX * 2, 8, 0.3, wall, 0, WT + 4, -2.6);
  block(40, 0.22, 0.36, 0xf3e3c8, 0, 0.72, -2.4);
  block(40, 1.9, 0.34, planks, 0, -0.3, -2.45);
  block(WX * 2, 0.6, 0.3, wall, 0, WB - 0.3, -2.6);
  buildWindow(g, block, WX, WB, WT);
  buildLights();

  // belt: candy-cane rails, bolted panel
  const candy = new THREE.MeshStandardNodeMaterial({ roughness: 0.3 });
  const s = fract(positionWorld.x.mul(2.6).add(positionWorld.y.mul(2.6)).add(positionWorld.z.mul(2.6)));
  candy.colorNode = mix(color(0xd92d3a), color(0xfff6ea), smoothstep(0.46, 0.5, s).mul(smoothstep(0.96, 1.0, s).oneMinus()));
  block(40, 0.34, 1.2, 0x5b4a63, 0, BELT_Y - 0.2, BELT_Z);
  for (const k of [-1, 1]) {
    const r = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 40, 6, 12), candy);
    r.rotation.z = Math.PI / 2;
    r.position.set(0, BELT_Y - 0.02, BELT_Z + 0.63 * k);
    r.castShadow = r.receiveShadow = true;
    g.add(r);
  }
  block(40, 1.4, 0.9, 0x2c6b52, 0, BELT_Y - 1.05, BELT_Z);
  block(40, 0.08, 0.96, 0xffc94d, 0, BELT_Y - 0.4, BELT_Z);
  const bolts = new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 12, 8), mat(0xffc94d, { metalness: 0.5, roughness: 0.3 }), 60);
  for (let i = 0; i < 60; i++) bolts.setMatrixAt(i, new THREE.Matrix4().makeTranslation(-12 + i * 0.41, BELT_Y - 0.58, BELT_Z + 0.46));
  g.add(bolts);
  const slat = new THREE.BoxGeometry(0.1, 0.03, 1.12), strip = [];
  for (let i = 0; i < 44; i++) strip.push(slat.clone().translate(-9.9 + i * 0.45, 0, 0));
  room.slats = new THREE.Mesh(mergeGeometries(strip), flat(0x79668a));
  room.slats.position.set(0, BELT_Y - 0.02, BELT_Z);
  room.slats.receiveShadow = true;
  scene.add(room.slats);
  // bench
  const cyl = (r1, r2, h, m, y) => {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, 44), m.isMaterial ? m : flat(m));
    c.position.set(0, y, 0);
    c.castShadow = c.receiveShadow = true;
    g.add(c);
    return c;
  };
  cyl(0.95, 0.98, 0.1, 0xfff0d4, BENCH_Y - 0.05);
  cyl(1.0, 1.0, 0.12, candy, BENCH_Y - 0.15);
  cyl(0.6, 0.85, 2.2, 0xc98a55, BENCH_Y - 1.3);
  // chute with a wreath
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.95, 0.7, 40, 1, true), mat(0xffc94d, { side: THREE.DoubleSide, roughness: 0.35, metalness: 0.3 }));
  tube.position.set(0, 3.95, -0.3);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.06, 10, 44), candy);
  lip.rotation.x = Math.PI / 2;
  lip.position.set(0, 3.6, -0.3);
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.66, 6, 40), mat(0xc0392b, { roughness: 0.4 }));
  pipe.position.set(0, 7.25, -0.3);
  g.add(tube, lip, pipe);
  // presents waiting on the right
  for (const [x, y, z, w, h, c, r, a] of [[3.35, -0.55, -1.5, 1.1, 1.3, 0x3f78e0, 0xffd23f, 0.2], [3.3, 0.45, -1.5, 0.8, 0.7, 0xe5383b, 0xffffff, -0.25], [4.3, -0.6, -1.2, 0.9, 1.2, 0x8e44d6, 0x9ff0d0, -0.1]]) {
    const p = new THREE.Group();
    add(p, 'box', c, [0, 0, 0], [w, h, w]);
    add(p, 'box', r, [0, 0, 0], [w * 0.18, h + 0.02, w + 0.02]);
    add(p, 'box', r, [0, 0, 0], [w + 0.02, h + 0.02, w * 0.18]);
    for (const k of [-1, 1]) add(p, 'ball', r, [0.13 * k, h / 2 + 0.07, 0], [0.26, 0.16, 0.14], [0, 0, 0.5 * k]);
    p.position.set(x, y, z);
    p.rotation.y = a;
    g.add(...bake(p).children);
  }
  fuse(g);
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

function buildWindow(g, block, WX, WB, WT) {
  const mid = (WB + WT) / 2, H = WT - WB, plane = (w, h, m, x, y, z) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.position.set(x, y, z); g.add(p); return p; };
  const sky = basic();
  {
    const u = uv(), c = floor(u.mul(34)), r = fract(sin(c.dot(vec2(12.9, 78.2))).mul(43758.5)), star = step(0.965, r).mul(smoothstep(0.08, 0.2, length(fract(u.mul(34)).sub(0.5))).oneMinus()).mul(sin(time.mul(2).add(r.mul(900))).mul(0.3).add(0.7));
    const m = length(u.sub(vec2(0.68, 0.72)).mul(vec2(1.35, 1))), moon = smoothstep(0.07, 0.078, m).oneMinus(), glow = smoothstep(0.0, 0.42, m).oneMinus().pow(2);
    sky.colorNode = mix(mix(color(0x4a6fc4), color(0x101a52), smoothstep(0.15, 0.85, u.y)), color(0xfff3c4), moon).add(color(0x8fa8ff).mul(glow).mul(0.35)).add(star.mul(0.8));
  }
  plane(5.4, 3.6, sky, 0, mid + 0.1, -4.6);
  const hill = (x, y, z, sx, sy, c) => { const h = new THREE.Mesh(new THREE.CircleGeometry(1, 40), basic({ color: c })); h.position.set(x, y, z); h.scale.set(sx, sy, 1); g.add(h); };
  hill(-1.3, 0.75, -4.4, 1.9, 1.05, 0x8fb2e8);
  hill(1.5, 0.6, -4.35, 2.1, 0.95, 0xa9c6f2);
  hill(0, 0.55, -3.6, 2.6, 0.82, 0xe6f1ff);
  const pine = new THREE.Group();
  for (const [x, y, z, k] of [[-0.95, 1.2, -3.8, 1], [-0.45, 1.3, -4.0, 0.65], [1.05, 1.22, -3.8, 0.8]]) for (let i = 0; i < 3; i++) {
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.34 - i * 0.08, 0.42, 14), basic({ color: [0x1c5a4a, 0x23695a, 0x2c7a66][i] }));
    c.position.set(x, y + i * 0.24 * k, z);
    c.scale.setScalar(k);
    pine.add(c);
    const t = new THREE.Mesh(new THREE.ConeGeometry(0.19 - i * 0.045, 0.17, 14), basic({ color: 0xf4faff }));
    t.position.set(x, y + (i * 0.24 + 0.14) * k, z + 0.02);
    t.scale.setScalar(k);
    pine.add(t);
  }
  g.add(...bake(pine).children);
  const snow = basic({ transparent: true, depthWrite: false, color: 0xffffff });
  snow.opacityNode = snowNode(uv().mul(vec2(1.4, 1)).mul(0.62)).mul(0.92);
  plane(3.4, 2.4, snow, 0, mid, -3.0);
  // frame and snowy sill
  const cream = 0xf3e3c8;
  for (const k of [-1, 1]) block(0.17, H + 0.34, 0.22, cream, (WX + 0.06) * k, mid, -2.42);
  block(WX * 2 + 0.3, 0.17, 0.22, cream, 0, WT + 0.06, -2.42);
  block(0.09, H, 0.12, cream, 0, mid, -2.45);
  block(WX * 2, 0.09, 0.12, cream, 0, mid + 0.15, -2.45);
  block(WX * 2 + 0.5, 0.14, 0.5, cream, 0, WB - 0.05, -2.3);
  const snowy = new THREE.Group();
  for (const [x, w] of [[-1.05, 0.5], [-0.55, 0.32], [0.5, 0.36], [1.02, 0.52]]) add(snowy, 'ball', 0xf7fbff, [x, WB + 0.04, -2.52], [w * 1.7, 0.2, 0.2]);
  g.add(...bake(snowy).children);
}

const BULBS = [0xff4d4d, 0xffc928, 0x4fd66a, 0x4fa8ff, 0xff7fd0];
function buildLights() {
  const N = 34, L = room.lights = new THREE.Group(), at = (x) => 3.62 - 0.26 * Math.abs(Math.sin((x / 2.2) * Math.PI));
  const pts = [];
  for (let x = -7; x <= 7.01; x += 0.14) pts.push(V(x, at(x), 0));
  L.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 220, 0.016, 6), mat(0x1c3d33)));
  const blink = sin(time.mul(2.4).add(float(instanceIndex).mul(2.1))).mul(0.5).add(0.5);
  const bulb = basic(); bulb.colorNode = blink.mul(0.9).add(0.45);
  const halo = basic({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  halo.opacityNode = smoothstep(0, 0.5, length(uv().sub(0.5))).oneMinus().pow(2.2).mul(blink.mul(0.6).add(0.12));
  const a = new THREE.InstancedMesh(new THREE.SphereGeometry(0.062, 12, 10), bulb, N), b = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.75, 0.75), halo, N);
  for (let i = 0; i < N; i++) {
    const x = -6.9 + i * 0.42, m = new THREE.Matrix4().makeTranslation(x, at(x) - 0.08, 0.02), c = new THREE.Color(BULBS[i % 5]);
    a.setMatrixAt(i, m); b.setMatrixAt(i, m);
    a.setColorAt(i, c); b.setColorAt(i, c);
  }
  a.frustumCulled = b.frustumCulled = false;
  L.add(a, b);
  L.position.set(0, 0.12, -2.38);
  scene.add(L);
}

/* ---------- photos of finished toys on the wall ---------- */
const photos = [];
const photoAt = (i) => {
  const side = i < 6 ? -1 : 1, j = i % 6;
  return view.portrait ? [side * 1.98, 4.25 - j * 0.62, 0.74] : [side * (2.25 + (side < 0 ? 1 - (j % 2) : j % 2) * 0.86), 3.05 - ((j / 2) | 0) * 0.88, 1];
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
  m.userData.i = i;
  m.rotation.z = (((i * 37) % 11) - 5) * 0.02;
  photos.push(m);
  scene.add(m);
  placePhotos();
  return m;
}
function placePhotos() { for (const m of photos) { const [x, y, s] = photoAt(m.userData.i); m.position.set(x, y, -2.36); m.scale.setScalar(s); } }
export function clearPhotos() { for (const m of photos) { m.removeFromParent(); m.material.map.dispose(); m.material.dispose(); m.geometry.dispose(); } photos.length = 0; }

function face(g, y, z) {
  const eyes = [];
  for (const s of [-1, 1]) {
    eyes.push(add(g, 'ball', 0x1b1420, [0.15 * s, y, z], [0.1, 0.14, 0.08], [0, 0, 0], { roughness: 0.2 }));
    eyes.push(add(g, 'ball', 0xffffff, [0.15 * s + 0.02, y + 0.03, z + 0.035], 0.04));
    add(g, 'ball', 0xff9d8a, [0.25 * s, y - 0.13, z - 0.05], [0.14, 0.08, 0.06]);
  }
  for (const e of eyes) e.userData.h = e.scale.y;
  return eyes;
}
function makeElf() {
  const root = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group(), green = 0x3fa95a, skin = 0xf6c79c;
  add(body, 'cone', green, [0, 0.95, 0], [1.05, 1.5, 0.95]);
  add(body, 'cyl', 0x5a3420, [0, 0.72, 0], [0.76, 0.12, 0.7]);
  add(body, 'box', 0xffc928, [0, 0.72, 0.34], [0.17, 0.15, 0.06]);
  add(head, 'ball', skin, [0, 0, 0], [0.84, 0.76, 0.76]);
  for (const s of [-1, 1]) add(head, 'cone', skin, [0.5 * s, 0.03, -0.02], [0.2, 0.42, 0.1], [0, 0, -1.3 * s]);
  const eyes = face(head, 0.02, 0.34);
  add(head, 'ball', 0xf0a07a, [0, -0.08, 0.39], 0.12);
  add(head, 'cone', green, [0.03, 0.52, -0.04], [0.8, 0.8, 0.76], [-0.1, 0, -0.16]);
  add(head, 'ring', 0xffffff, [0, 0.2, 0], [0.76, 0.72, 0.8], [Math.PI / 2, 0, 0]);
  add(head, 'ball', 0xffffff, [0.18, 0.92, -0.1], 0.2);
  const mouth = add(head, 'ball', 0x7a2430, [0, -0.23, 0.33], [0.17, 0.06, 0.06]);
  const smile = add(head, new THREE.TorusGeometry(0.11, 0.017, 8, 20, Math.PI * 0.8), 0x7a2430, [0, -0.15, 0.36], 1, [0.25, 0, Math.PI * 1.1]);
  head.position.y = 1.72;
  const arms = [-1, 1].map((s) => {
    const a = new THREE.Group();
    add(a, 'cap', green, [0, -0.2, 0], [0.19, 0.24, 0.19]);
    add(a, 'ball', 0xe5383b, [0, -0.46, 0.02], 0.25);
    a.position.set(0.34 * s, 1.28, 0.08);
    body.add(a);
    return a;
  });
  fuse(body); arms.forEach((a) => fuse(a)); fuse(head, [...eyes, mouth, smile]);
  root.add(body, head);
  return { root, body, head, arms, mouth, smile, eyes, mood: 'idle', t: 0 };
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
  const eyes = face(head, 0.08, 0.36);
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
  fuse(root); arms.forEach((a) => fuse(a)); fuse(head, eyes);
  return { root, head, arms, eyes, mood: 'idle' };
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
const trayGeo = new THREE.CylinderGeometry(0.52, 0.44, 0.09, 28), tagGeo = new THREE.PlaneGeometry(0.98, 0.275);
export function beltItem(id) {
  const root = new THREE.Group(), obj = part(id), tray = new THREE.Mesh(trayGeo, mat(0xf3e3c8)), tag = new THREE.Mesh(tagGeo, tagMaterial(PARTS[id].label));
  tray.position.y = 0.045;
  tray.receiveShadow = tray.castShadow = true;
  tag.position.set(0, -0.2, 0.8);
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
  hemi.intensity = 1.9 - 1.25 * k;
  sun.intensity = 2.6 - 1.9 * k;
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
export const warmUp = () => renderer.compileAsync(scene, camera);
export const count = () => scene.children.length;   // for the tests
