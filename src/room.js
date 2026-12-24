// The workshop: wall, window, belt, bench, chute, presents, fairy lights, gift box, trays and frames.
import * as THREE from 'three/webgpu';
import { color, float, vec2, uv, time, mix, smoothstep, step, sin, fract, floor, positionWorld, instanceIndex, length, texture, mx_noise_float, vec3, uniform, attribute, mod, positionLocal, abs, exp } from 'three/tsl';
import { V, TAU, add, ball, lathe, disc, sweep, surface, rbox, ring, plate, paint, material, place, bake, blend, noise, smooth, lerp, seeded, starShape } from './kit.js';
import { bow } from './parts.js';

export const BELT_Y = 0.42, BELT_Z = 1.75, BENCH_Y = 1.02;
export const CHIMNEY = [0.53, 1.68, -3.6];   // on the cottage outside: smoke starts here
export const CANDLES = [[-1.12, 1.395, -2.19], [1.12, 1.395, -2.19]];
const WX = 1.45, WB = 1.15, WT = 3.2;   // the window hole: half width, bottom, top
const basic = (o) => new THREE.MeshBasicNodeMaterial(o);

/* ---------- pictures drawn once, used as surfaces ---------- */
const pics = new Map();
function picture(key, w, h, draw) {
  if (!pics.has(key)) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    pics.set(key, t);
  }
  return pics.get(key);
}
function star(x, cx, cy, R, n = 5, inner = 0.45) {
  x.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * TAU, r = i % 2 ? R * inner : R;
    x[i ? 'lineTo' : 'moveTo'](cx + Math.sin(a) * r, cy - Math.cos(a) * r);
  }
  x.closePath();
  x.fill();
}
function flake(x, cx, cy, r) {
  x.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU, c = Math.cos(a), s = Math.sin(a);
    x.moveTo(cx, cy); x.lineTo(cx + c * r, cy + s * r);
    for (const k of [-0.6, 0.6]) { x.moveTo(cx + c * r * 0.55, cy + s * r * 0.55); x.lineTo(cx + c * r * 0.55 + Math.cos(a + k) * r * 0.35, cy + s * r * 0.55 + Math.sin(a + k) * r * 0.35); }
  }
  x.stroke();
}
// wallpaper: broad stripes with pinstripes, little firs and snowflakes
const wallpaper = () => picture('wall', 256, 256, (x) => {
  x.fillStyle = '#2f7a72'; x.fillRect(0, 0, 256, 256);
  x.fillStyle = '#2a6d68'; x.fillRect(128, 0, 128, 256);
  x.fillStyle = '#4c9a86';
  for (const sx of [3, 123, 131, 251]) x.fillRect(sx, 0, 2, 256);
  const fir = (cx, cy) => {
    x.fillStyle = '#4f9e88';
    for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(cx, cy - 26 + i * 11); x.lineTo(cx - 9 - i * 4, cy - 8 + i * 11); x.lineTo(cx + 9 + i * 4, cy - 8 + i * 11); x.fill(); }
    x.fillRect(cx - 2.5, cy + 14, 5, 8);
    x.fillStyle = '#d9b45c'; star(x, cx, cy - 29, 4.5);
  };
  fir(64, 70); fir(64, 198);
  x.strokeStyle = '#59a994'; x.lineWidth = 2.2; x.lineCap = 'round';
  flake(x, 192, 134, 15); flake(x, 192, 6, 15); flake(x, 192, 262, 15);
  x.fillStyle = '#56a590';
  for (const [dx, dy] of [[64, 134], [64, 6], [192, 70], [192, 198], [28, 102], [100, 166], [28, 230], [100, 38], [160, 102], [226, 166], [160, 230], [226, 38]]) { x.beginPath(); x.arc(dx, dy, 2.4, 0, TAU); x.fill(); }
});
// pale wood grain, tinted by the material that uses it
const grainPicture = () => picture('wood', 256, 256, (x) => {
  const R = seeded(5);
  x.fillStyle = '#e9e9e9'; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 90; i++) {
    const at = R(0, 256), amp = R(2, 9), ph = R(0, TAU), k = 1 + Math.floor(R(0, 3));
    x.strokeStyle = R(0, 1) > 0.5 ? `rgba(90,90,90,${R(0.1, 0.38)})` : `rgba(255,255,255,${R(0.2, 0.55)})`;
    x.lineWidth = R(0.8, 3.4);
    for (const off of [-256, 0, 256]) {
      x.beginPath();
      for (let y = 0; y <= 256; y += 8) x[y ? 'lineTo' : 'moveTo'](at + off + Math.sin((y / 256) * TAU * k + ph) * amp, y);
      x.stroke();
    }
  }
});
function wood(hex, sx = 0.9, sy = 0.45, o = {}) {
  const m = lambert(o);
  m.userData.backdrop = true;
  m.colorNode = color(hex).mul(texture(grainPicture(), vec2(positionWorld.x.mul(sx), positionWorld.y.add(positionWorld.z).mul(sy))).r.mul(1.12));
  return m;
}
/** Wrapping paper in the given colours. */
export function paper(bg, fg, style) {
  return picture(`paper ${bg} ${fg} ${style}`, 256, 256, (x) => {
    const R = seeded(17);
    x.fillStyle = bg; x.fillRect(0, 0, 256, 256);
    x.fillStyle = x.strokeStyle = fg;
    x.lineCap = 'round';
    const grid = (draw) => { for (let i = -1; i <= 4; i++) for (let j = -1; j <= 4; j++) draw(i * 64 + (j % 2 ? 32 : 0) + 16, j * 64 + 16, i, j); };
    if (style === 'stars') grid((a, b, i, j) => { star(x, a, b, 15); x.beginPath(); x.arc(a + 32, b + 32, 3.5, 0, TAU); x.fill(); });
    else if (style === 'dots') grid((a, b) => { x.beginPath(); x.arc(a, b, 13, 0, TAU); x.fill(); x.beginPath(); x.arc(a + 32, b + 32, 4.5, 0, TAU); x.fill(); });
    else if (style === 'snow') { x.lineWidth = 3.5; grid((a, b) => { flake(x, a, b, 18); x.beginPath(); x.arc(a + 32, b + 32, 3, 0, TAU); x.fill(); }); }
    else if (style === 'stripes') { x.lineWidth = 20; for (let i = -256; i < 512; i += 64) { x.beginPath(); x.moveTo(i, -10); x.lineTo(i + 276, 266); x.stroke(); } x.lineWidth = 4; for (let i = -224; i < 512; i += 64) { x.beginPath(); x.moveTo(i, -10); x.lineTo(i + 276, 266); x.stroke(); } }
    else grid((a, b) => { for (let k = 0; k < 3; k++) { x.beginPath(); x.moveTo(a, b - 22 + k * 10); x.lineTo(a - 9 - k * 4, b - 5 + k * 10); x.lineTo(a + 9 + k * 4, b - 5 + k * 10); x.fill(); } x.fillRect(a - 3, b + 14, 6, 8); });
    for (let i = 0; i < 900; i++) { x.fillStyle = R(0, 1) > 0.5 ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.06)'; x.fillRect(R(0, 256), R(0, 256), 2, 2); }
  });
}
const kraft = () => picture('kraft', 256, 256, (x) => {
  const R = seeded(23);
  x.fillStyle = '#c99a64'; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) { x.fillStyle = R(0, 1) > 0.5 ? 'rgba(255,240,210,0.16)' : 'rgba(90,55,25,0.14)'; x.fillRect(R(0, 256), R(0, 256), R(1, 5), 1.5); }
  x.fillStyle = 'rgba(236,205,150,0.75)'; x.fillRect(104, 0, 48, 256);
  x.strokeStyle = 'rgba(120,80,40,0.45)'; x.lineWidth = 3; x.strokeRect(5, 5, 246, 246);
  x.fillStyle = 'rgba(120,45,40,0.6)'; x.font = '700 30px system-ui, sans-serif'; x.textAlign = 'center';
  star(x, 52, 196, 20); x.fillText('↑↑', 204, 210);
});
const PAPERS = [['#e5383b', '#ffe08a', 'stars'], ['#2f8f4e', '#fff6e8', 'snow'], ['#3f78e0', '#ffd23f', 'dots'], ['#8e44d6', '#9ff0d0', 'trees'], ['#ff8a3c', '#fff6e8', 'stripes']];
const RIBBONS = [0xffd23f, 0xffffff, 0xffd23f, 0x9ff0d0, 0xffffff];
const mapped = (map, o) => new THREE.MeshStandardNodeMaterial({ map, roughness: 0.48, ...o });

// The big quiet surfaces behind the game use a plain matte finish: they fill the screen, so they must be cheap.
function lambert(o) {
  const m = new THREE.MeshLambertNodeMaterial(o);
  m.setupEnvironment = () => null;   // no reflections to work out for a wall
  return m;
}
let plainMatte, plainBoth;
function plain(mesh) {
  const both = mesh.material.side === THREE.DoubleSide;
  let m = both ? plainBoth : plainMatte;
  if (!m) {
    m = lambert({ vertexColors: true, side: mesh.material.side });
    m.userData.kind = 'plain';
    if (both) plainBoth = m; else plainMatte = m;
  }
  mesh.material = m;
  return mesh;
}
const CHEAP = new Set(['matte', 'plush']);

/* ---------- the gift box the toy is wrapped in ---------- */
export function makeBox() {
  const root = new THREE.Group(), rig = new THREE.Group();
  root.add(rig);
  const bodyMat = mapped(kraft()), lidMat = mapped(kraft(), { color: 0xd8d8d8 });
  const ribbon = new THREE.MeshPhysicalNodeMaterial({ color: 0xffffff, roughness: 0.3, clearcoat: 0.7, clearcoatRoughness: 0.2 });
  const mesh = (geo, m, y) => {
    const x = new THREE.Mesh(geo, m);
    x.position.y = y;
    x.castShadow = x.receiveShadow = true;
    rig.add(x);
    return x;
  };
  const body = mesh(rbox(1.25, 1.0, 1.1, 0.05, 3, 2), bodyMat, 0.5), lid = mesh(rbox(1.35, 0.22, 1.2, 0.045, 3, 2), lidMat, 1.04);
  const r1 = mesh(rbox(0.2, 1.17, 1.215, 0.012, 2, 2), ribbon, 0.577), r2 = mesh(rbox(1.365, 1.17, 0.2, 0.012, 2, 2), ribbon, 0.577);
  const loops = new THREE.Group(), across = new THREE.Group();
  bow(loops, 0xffffff, [0, 0, 0], 2.15);
  bow(across, 0xffffff, [0, 0, 0], 1.7);
  across.rotation.y = Math.PI / 2;
  across.position.y = -0.015;
  loops.add(across);
  const bowMesh = new THREE.Group();
  for (const m of bake(loops).children) { m.material = ribbon; bowMesh.add(m); }
  bowMesh.position.y = 1.24;
  bowMesh.rotation.x = -0.35;
  rig.add(bowMesh);
  return { root, rig, body, lid, r1, r2, bow: bowMesh, paper: 0 };
}
export function boxReset(b) {
  b.paper = (b.paper + 1) % PAPERS.length;
  b.rig.scale.setScalar(1);
  b.rig.rotation.set(0, 0, 0);
  b.body.material.map = b.lid.material.map = kraft();
  b.r1.visible = b.r2.visible = b.bow.visible = false;
}
export function boxStep(b, n) {
  if (n === 1) b.body.material.map = b.lid.material.map = paper(...PAPERS[b.paper]);
  b.r1.material.color.set(RIBBONS[b.paper]);
  b.r1.visible = b.r2.visible = n >= 2;
  b.bow.visible = n >= 3;
}
/** The colours of the paper and ribbon the box is being wrapped in. */
export const boxColours = (b) => [...PAPERS[b.paper].slice(0, 2), RIBBONS[b.paper]];
/** Draw the box textures early so wrapping never stalls. */
export const boxPictures = () => [kraft(), ...PAPERS.map((p) => paper(...p))];

/* ---------- belt trays and photo frames ---------- */
let trayMesh, frameMeshes;
export function tray() {
  if (!trayMesh) {
    const g = new THREE.Group();
    // a turned wooden tray: rows only where the grain rings and the painted edge need them
    add(g, 'vinyl', lathe([[0, 0], [0.4, 0], [0.45, 0.012], [0.525, 0.066], [0.524, 0.09], [0.5, 0.098], [0.468, 0.07], [0.455, 0.064], [0.412, 0.064], [0.408, 0.064], [0.392, 0.064], [0.388, 0.064], [0.3, 0.064], [0.2, 0.064], [0.1, 0.064], [0.001, 0.064]], 64, { hard: true }), (q) => {
      const r = Math.hypot(q.x, q.z);
      if (r > 0.462 && q.y > 0.045) return 0xd5303c;
      if (r > 0.39 && r < 0.41) return 0xd8a94f;
      return blend(0xfbe7c4, 0xe9c791, noise(r * 17, 0.5, 0));
    });
    add(g, 'vinyl', ring(0.522, 0.011, TAU, 64, 6), 0xfff6ea, { p: [0, 0.079, 0], r: [Math.PI / 2, 0, 0] });
    trayMesh = bake(g).children[0];
  }
  return trayMesh.clone();
}
export function photoFrame() {
  if (!frameMeshes) {
    const g = new THREE.Group(), W = 0.7, H = 0.817, t = 0.052;
    for (const y of [-1, 1]) add(g, 'vinyl', rbox(W + t * 1.6, t, 0.045, 0.018, 3, 0.1), 0x8a4b2b, { p: [0, y * (H / 2 + t * 0.3), 0.008] });
    for (const x of [-1, 1]) add(g, 'vinyl', rbox(t, H + t * 1.6, 0.045, 0.018, 3, 0.1), 0x8a4b2b, { p: [x * (W / 2 + t * 0.3), 0, 0.008] });
    for (const x of [-1, 1]) for (const y of [-1, 1]) add(g, 'metal', ball(0.018, 0.018, 0.014, null, 10, 8), 0xffc631, { p: [x * (W / 2 + t * 0.3), y * (H / 2 + t * 0.3), 0.034] });
    add(g, 'gloss', ball(0.028, 0.028, 0.02, null, 14, 10), 0xe5383b, { p: [0, H / 2 - 0.028, 0.02] });
    frameMeshes = bake(g).children;
  }
  return frameMeshes.map((m) => m.clone());
}

/* ---------- presents standing around ---------- */
function present(g, [x, y, z], w, h, yaw, sheet, ribbon) {
  const p = new THREE.Group();
  const body = new THREE.Mesh(rbox(w, h, w, 0.05, 3, 2), mapped(paper(...sheet)));
  body.castShadow = body.receiveShadow = true;
  p.add(body);
  add(p, 'vinyl', rbox(w * 0.17, h + 0.022, w + 0.022, 0.012, 2, 2), ribbon);
  add(p, 'vinyl', rbox(w + 0.022, h + 0.022, w * 0.17, 0.012, 2, 2), ribbon);
  bow(p, ribbon, [0, h / 2 + 0.055, 0], w * 1.3);
  p.position.set(x, y, z);
  p.rotation.y = yaw;
  g.add(p);
  return p;
}

// a few meshes joined by material and hung from a pivot of their own, so they can move as one
function loose(g, shift) {
  const pivot = new THREE.Group(), joined = bake(g);
  for (const m of joined.children) if (CHEAP.has(m.material.userData.kind)) plain(m);
  if (shift) joined.position.set(...shift);
  pivot.add(joined);
  return pivot;
}

/* ---------- outside the window ---------- */
function painter(g) {   // cheap painted shapes that need no light of their own
  const flat = basic({ vertexColors: true });
  flat.userData.backdrop = true;
  const put = (geo, colour) => { paint(geo, colour); const m = new THREE.Mesh(geo, flat); g.add(m); return m; };
  const lit = (dark, light) => (q, n) => blend(dark, light, smooth(-0.5, 0.9, n.x * 0.55 + n.y * 0.6 + n.z * 0.25));
  const hill = (x, y, z, sx, sy, low, high) => put(place(new THREE.SphereGeometry(1, 30, 16), [x, y, z], [0, 0, 0], [sx, sy, 0.25]), (q) => blend(low, high, smooth(y - sy * 0.2, y + sy, q.y)));
  return { put, lit, hill };
}
function outside(g) {
  const { put, lit, hill } = painter(g);
  hill(-1.35, 0.72, -4.45, 1.9, 1.1, 0x5f83c4, 0x9dbcee);
  hill(1.5, 0.6, -4.4, 2.1, 1.0, 0x6c90cf, 0xb3cdf6);
  hill(0, 0.55, -3.75, 2.6, 0.82, 0xa9c2ea, 0xf0f7ff);
  // firs with snow on every skirt
  for (const [x, y, z, k] of [[-1.0, 1.28, -3.45, 1], [-0.55, 1.3, -3.75, 0.66], [1.08, 1.27, -3.45, 0.82], [0.72, 1.4, -3.95, 0.5]]) {
    put(place(new THREE.CylinderGeometry(0.035, 0.05, 0.2, 8), [x, y - 0.14 * k, z], [0, 0, 0], k), 0x4a3426);
    for (let i = 0; i < 4; i++) {
      const R = 0.36 - i * 0.07, h = 0.3, at = y + i * 0.17 * k;
      const tier = new THREE.ConeGeometry(R, h, 36, 5, true), pos = tier.attributes.position;
      for (let n = 0; n < pos.count; n++) {
        const a = Math.atan2(pos.getX(n), pos.getZ(n)), low = smooth(0.0, -h / 2, pos.getY(n)), jag = 1 + 0.16 * Math.cos(a * 9 + i) * low;
        pos.setXYZ(n, pos.getX(n) * jag, pos.getY(n) - 0.04 * Math.max(0, Math.cos(a * 9 + i)) * low, pos.getZ(n) * jag);
      }
      tier.computeVertexNormals();
      place(tier, [x, at, z], [0, 0, 0], k);
      put(tier, (q, n) => {
        const up = (q.y - at) / (h * k), shadeK = smooth(-0.6, 0.9, n.x * 0.6 + n.z * 0.3);
        return up > 0.08 + 0.1 * noise(q.x * 30, i, q.z * 30) ? blend(0xbcd2f4, 0xffffff, shadeK) : blend(0x10433c, 0x2f8262, shadeK);
      });
    }
  }
  // a cottage with the light on
  const C = [0.42, 1.34, -3.62];
  put(place(new THREE.BoxGeometry(0.34, 0.24, 0.22), [C[0], C[1], C[2]]), lit(0x6e2b2e, 0xb04b45));
  const gable = new THREE.Shape();
  gable.moveTo(-0.23, 0); gable.lineTo(0, 0.2); gable.lineTo(0.23, 0); gable.lineTo(-0.23, 0);
  put(place(new THREE.ExtrudeGeometry(gable, { depth: 0.27, bevelEnabled: false }), [C[0], C[1] + 0.115, C[2] - 0.13]), (q, n) => (n.y > 0.3 ? blend(0xb9cdf0, 0xffffff, smooth(-0.6, 0.6, n.x)) : 0x7d3236));
  put(place(new THREE.BoxGeometry(0.055, 0.14, 0.055), [C[0] + 0.11, C[1] + 0.24, C[2]]), 0x5a3438);
  put(place(new THREE.SphereGeometry(0.042, 10, 8), [C[0] + 0.11, C[1] + 0.315, C[2]], [0, 0, 0], [1, 0.55, 1]), 0xf2f8ff);
  for (const dx of [-0.09, 0.08]) {
    put(place(new THREE.BoxGeometry(0.075, 0.085, 0.01), [C[0] + dx, C[1] + 0.005, C[2] + 0.112]), 0xffd977);
    put(place(new THREE.BoxGeometry(0.008, 0.085, 0.012), [C[0] + dx, C[1] + 0.005, C[2] + 0.114]), 0x6e2b2e);
    put(place(new THREE.BoxGeometry(0.075, 0.008, 0.012), [C[0] + dx, C[1] + 0.005, C[2] + 0.114]), 0x6e2b2e);
  }
  // a snowman keeping watch
  const sx = -0.22, sz = -3.3, sy = 1.3;
  for (const [y, r] of [[0, 0.13], [0.17, 0.095], [0.305, 0.07]]) put(place(new THREE.SphereGeometry(r, 24, 18), [sx, sy + y, sz]), lit(0x8fa8d8, 0xffffff));
  put(place(new THREE.CylinderGeometry(0.045, 0.048, 0.08, 16), [sx, sy + 0.4, sz]), lit(0x0e0b16, 0x2c2740));
  put(place(new THREE.CylinderGeometry(0.075, 0.075, 0.015, 20), [sx, sy + 0.362, sz]), 0x1b1626);
  put(place(new THREE.TorusGeometry(0.072, 0.02, 8, 24), [sx, sy + 0.245, sz], [Math.PI / 2, 0, 0]), lit(0x8a1420, 0xe8323f));
  put(place(new THREE.ConeGeometry(0.016, 0.085, 10), [sx + 0.012, sy + 0.3, sz + 0.1], [Math.PI / 2, 0, -0.2]), 0xff8a2a);
  for (const dx of [-0.026, 0.026]) put(place(new THREE.SphereGeometry(0.01, 8, 6), [sx + dx, sy + 0.328, sz + 0.064]), 0x17121f);
  for (const y of [0.15, 0.2]) put(place(new THREE.SphereGeometry(0.01, 8, 6), [sx, sy + y, sz + 0.095]), 0x17121f);
}

// What is really out there: the garden in June, with the winter props drying on the line.
function garden(g) {
  const { put, lit, hill } = painter(g), R = seeded(14);
  hill(-1.35, 0.75, -4.45, 2.0, 1.1, 0x5f9f86, 0xa9d8b4);
  hill(1.5, 0.62, -4.4, 2.2, 1.05, 0x68a765, 0xb7dd8c);
  hill(0, 0.5, -3.95, 2.9, 0.86, 0x4b9440, 0xa4dc68);
  // apple trees
  for (const [x, y, z, k] of [[-1.28, 1.86, -3.75, 1], [1.42, 1.92, -4.1, 0.95]]) {
    put(place(new THREE.CylinderGeometry(0.045, 0.075, 0.75, 10), [x, y - 0.45 * k, z], [0, 0, 0.05], k), lit(0x5a3a22, 0x9a6b40));
    const blobs = [[0, 0.02, 0, 0.36], [-0.27, -0.08, 0.05, 0.25], [0.28, -0.05, 0.04, 0.26], [-0.12, 0.25, 0, 0.25], [0.15, 0.22, 0.03, 0.24]];
    for (const [dx, dy, dz, r] of blobs) put(place(new THREE.IcosahedronGeometry(r, 4), [x + dx * k, y + dy * k, z + dz], [0, 0, 0], k), (q, n) => blend(blend(0x2c6f35, 0x86c850, smooth(-0.5, 0.9, n.x * -0.4 + n.y * 0.75 + n.z * 0.2)), 0xc4ea78, 0.35 * noise(q.x * 22, q.y * 22, q.z * 22) * smooth(-0.2, 0.7, n.y)));
    for (let i = 0; i < 13; i++) { const [dx, dy, dz, r] = blobs[i % 5], a = R(-1.2, 1.2), b = R(-0.7, 0.8); put(place(new THREE.SphereGeometry(0.026, 8, 6), [x + (dx + Math.sin(a) * r * 0.9) * k, y + (dy + b * r * 0.8) * k, z + dz + Math.cos(a) * r * 0.8 * k]), lit(0xb3202c, 0xff6a55)); }
  }
  // the house from the picture, without its snow
  const k = 1.55, C = [0.36, 1.44, -3.66], at = (x, y, z) => [C[0] + x * k, C[1] + y * k, C[2] + z * k];
  put(place(new THREE.BoxGeometry(0.34, 0.24, 0.22), at(0, 0, 0), [0, 0, 0], k), lit(0xa8483c, 0xe58a68));
  const gable = new THREE.Shape();
  gable.moveTo(-0.22, 0); gable.lineTo(0, 0.19); gable.lineTo(0.22, 0); gable.lineTo(-0.22, 0);
  put(place(new THREE.ExtrudeGeometry(gable, { depth: 0.27, bevelEnabled: false }), at(0, 0.115, -0.13), [0, 0, 0], k), (q, n) => (n.y > 0.3 ? blend(0x6b4a50, 0xb58a80, smooth(-0.6, 0.6, -n.x)) : 0xf3d9b4));
  put(place(new THREE.BoxGeometry(0.055, 0.14, 0.055), at(0.11, 0.24, 0), [0, 0, 0], k), lit(0x8a4a40, 0xc77a62));
  put(place(new THREE.BoxGeometry(0.07, 0.14, 0.012), at(0, -0.05, 0.112), [0, 0, 0], k), 0x2f7a6a);
  put(place(new THREE.SphereGeometry(0.006, 6, 5), at(0.022, -0.05, 0.12), [0, 0, 0], k), 0xffd23f);
  for (const dx of [-0.105, 0.105]) {
    put(place(new THREE.BoxGeometry(0.078, 0.084, 0.012), at(dx, 0.012, 0.111), [0, 0, 0], k), 0xfff6e6);
    put(place(new THREE.BoxGeometry(0.062, 0.068, 0.013), at(dx, 0.012, 0.112), [0, 0, 0], k), 0x7db4d6);
    put(place(new THREE.BoxGeometry(0.007, 0.068, 0.014), at(dx, 0.012, 0.113), [0, 0, 0], k), 0xfff6e6);
    put(place(new THREE.BoxGeometry(0.084, 0.02, 0.03), at(dx, -0.04, 0.118), [0, 0, 0], k), 0x9a6b40);
    for (let i = 0; i < 6; i++) put(place(new THREE.SphereGeometry(0.011, 7, 5), at(dx - 0.034 + i * 0.0135, -0.024 + (i % 2) * 0.006, 0.13), [0, 0, 0], k), [0xff5a7a, 0xffd23f, 0xff8fb0][i % 3]);
  }
  // a white fence with roses
  for (let x = -1.95; x <= 1.96; x += 0.13) {
    const y = 1.17 + 0.05 * Math.cos(x * 0.9);
    put(place(new THREE.BoxGeometry(0.052, 0.24, 0.016), [x, y, -3.3]), (q) => blend(0xc9d2c4, 0xffffff, smooth(y - 0.1, y + 0.1, q.y)));
    put(place(new THREE.ConeGeometry(0.037, 0.045, 4), [x, y + 0.141, -3.3], [0, Math.PI / 4, 0], [1, 1, 0.35]), 0xffffff);
  }
  for (const dy of [-0.05, 0.06]) put(place(new THREE.BoxGeometry(4, 0.026, 0.014), [0, 1.2 + dy, -3.315]), 0xe6eadf);
  for (let i = 0; i < 64; i++) { const x = R(-1.75, 1.75), big = R(0.018, 0.034); put(place(new THREE.SphereGeometry(big, 8, 6), [x, 1.1 + R(0, 0.24) * (0.45 + 0.55 * Math.sin(x * 5) ** 2), -3.27]), i % 3 ? lit([0xc02846, 0xd95078][i % 2], [0xff6f86, 0xffb3c6][i % 2]) : lit(0x2f7a3a, 0x7cc255)); }
  // the washing line
  const P0 = V(-0.66, 2.44, -3.2), P1 = V(1.3, 2.5, -3.2), sag = (t) => lerp(P0.y, P1.y, t) - 0.13 * Math.sin(t * Math.PI), X = (t) => lerp(P0.x, P1.x, t);
  for (const q of [P0, P1]) { put(place(new THREE.CylinderGeometry(0.022, 0.028, 1.5, 10), [q.x, q.y - 0.72, q.z]), lit(0x7a5434, 0xc69a68)); put(place(new THREE.BoxGeometry(0.2, 0.026, 0.026), [q.x, q.y - 0.01, q.z]), 0xa87a4c); }
  put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 13 }, (_, i) => V(X(i / 12), sag(i / 12), -3.2))), 40, 0.006, 5), 0xfaf5e8);
  const peg = (t) => put(place(new THREE.BoxGeometry(0.014, 0.05, 0.02), [X(t), sag(t) - 0.005, -3.19]), 0xd98a3c);
  // striped socks and a tea towel
  for (const [t, c] of [[0.66, 0xd8303c], [0.74, 0xd8303c]]) {
    const x = X(t), y = sag(t), stripe = (q) => (((q.y * 21) % 1) < 0.5 ? c : 0xfff6ea);
    put(place(new THREE.CylinderGeometry(0.036, 0.034, 0.19, 12, 8), [x, y - 0.12, -3.2]), stripe);
    put(place(new THREE.SphereGeometry(0.042, 12, 8), [x + 0.026, y - 0.225, -3.2], [0, 0, 0.35], [1.55, 0.85, 0.9]), stripe);
    peg(t);
  }
  put(place(new THREE.BoxGeometry(0.25, 0.3, 0.008), [X(0.89), sag(0.89) - 0.155, -3.2], [0, 0, 0.03]), (q) => (((q.x * 16) % 1) < 0.28 || ((q.y * 16) % 1) < 0.28 ? 0x8fc4e8 : 0xffffff));
  peg(0.85); peg(0.93);
  // the sleigh: a cardboard cut-out on two bits of string
  const card = basic({ transparent: true, depthWrite: false, map: sleigh('#a8743c', false) });
  card.userData.backdrop = true;
  const cut = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.35), card);
  cut.position.set(X(0.29), sag(0.29) - 0.24, -3.18);
  cut.rotation.z = -0.05;
  g.add(cut);
  for (const t of [0.17, 0.41]) { put(place(new THREE.CylinderGeometry(0.004, 0.004, 0.17, 5), [X(t), sag(t) - 0.08, -3.19]), 0xfaf5e8); peg(t); }
  // the snowman: painted plywood, leaning on the fence
  const lean = new THREE.Matrix4().compose(V(-0.36, 1.13, -3.2), new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.12, 0.2, 0.2)), V(1.15, 1.15, 1.15));
  const ply = (geo, colour) => put(geo.applyMatrix4(lean), colour), coin = (x, y, z, r, d, seg = 28) => place(new THREE.CylinderGeometry(r, r, d, seg), [x, y, z], [Math.PI / 2, 0, 0]);
  for (const [y, r] of [[0.13, 0.14], [0.32, 0.105], [0.47, 0.078]]) { ply(coin(0, y, 0, r + 0.007, 0.024), 0xb98a54); ply(coin(0, y, 0.014, r, 0.006), 0xf6fbff); }
  ply(place(new THREE.BoxGeometry(0.11, 0.09, 0.03), [0, 0.57, 0.004]), 0x2c2740); ply(place(new THREE.BoxGeometry(0.18, 0.018, 0.032), [0, 0.53, 0.004]), 0x1b1626);
  ply(place(new THREE.BoxGeometry(0.15, 0.03, 0.03), [0, 0.395, 0.006]), 0xe8323f);
  ply(place(new THREE.ConeGeometry(0.014, 0.075, 8), [0.035, 0.468, 0.022], [0, 0, -Math.PI / 2 - 0.1], [1, 1, 0.3]), 0xff8a2a);
  for (const dx of [-0.026, 0.026]) ply(coin(dx, 0.492, 0.02, 0.0105, 0.006, 10), 0x17121f);
  for (const y of [0.29, 0.345]) ply(coin(0, y, 0.02, 0.0105, 0.006, 10), 0x17121f);
}

// Falling snow drawn in the shader: cells of soft dots, three layers deep, pushed about by gusts.
function snowNode(p) {
  let sum = float(0);
  const gust = sin(time.mul(0.23)).mul(0.5).add(sin(time.mul(0.61).add(2)).mul(0.25));
  for (const [scale, speed, size, seed, weight, drift] of [[3.6, 0.36, 0.16, 13, 0.6, 0.5], [8.5, 0.55, 0.17, 1, 1, 0.9], [15, 0.72, 0.2, 9, 0.75, 1.3]]) {
    const q = p.mul(scale).add(vec2(sin(time.mul(0.5).add(seed).add(p.y.mul(3))).mul(0.34).add(seed * 3.7).add(gust.mul(drift)).add(time.mul(0.11 * drift)), time.mul(speed))), c = floor(q);
    const r = fract(sin(vec2(c.dot(vec2(127.1, 311.7)), c.dot(vec2(269.5, 183.3)))).mul(43758.5453));
    const d = length(fract(q).sub(0.5).sub(r.sub(0.5).mul(0.6)));
    sum = sum.add(smoothstep(size * 0.25, size, d).oneMinus().mul(step(0.5, r.x)).mul(weight));
  }
  return sum.clamp(0, 1);
}

// Frost ferns and a soft haze, thick in the corners.
const frost = () => picture('frost', 320, 224, (x, w, h) => {
  const R = seeded(29);
  for (const [cx, cy] of [[0, 0], [w, 0], [0, h], [w, h]]) {
    const haze = x.createRadialGradient(cx, cy, 0, cx, cy, 105);
    haze.addColorStop(0, 'rgba(232,242,255,0.75)'); haze.addColorStop(0.55, 'rgba(232,242,255,0.22)'); haze.addColorStop(1, 'rgba(232,242,255,0)');
    x.fillStyle = haze; x.fillRect(0, 0, w, h);
    x.lineCap = 'round';
    const fern = (px, py, a, len, wide) => {
      if (len < 5) return;
      const qx = px + Math.cos(a) * len, qy = py + Math.sin(a) * len;
      x.strokeStyle = `rgba(245,250,255,${Math.min(0.7, len / 55)})`; x.lineWidth = wide;
      x.beginPath(); x.moveTo(px, py); x.lineTo(qx, qy); x.stroke();
      fern(qx, qy, a + R(-0.25, 0.25), len * 0.72, wide * 0.75);
      for (const k of [-1, 1]) fern(px + (qx - px) * 0.55, py + (qy - py) * 0.55, a + k * R(0.7, 1.1), len * 0.42, wide * 0.55);
    };
    const toward = Math.atan2(h / 2 - cy, w / 2 - cx);
    for (let i = 0; i < 6; i++) fern(cx + R(-4, 4), cy + R(-4, 4), toward + R(-0.9, 0.9), R(18, 34), 2);
    for (let i = 0; i < 160; i++) { const d = R(0, 1) ** 1.6 * 90, a = toward + R(-1.2, 1.2); x.fillStyle = `rgba(255,255,255,${R(0.2, 0.7) * (1 - d / 100)})`; x.fillRect(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 1.4, 1.4); }
  }
});

// Santa's sleigh and two reindeer, small and dark against the sky, trailing gold dust.
const sleigh = (ink = '#0c1440', dust = true) => picture('sleigh' + ink, 320, 112, (x) => {
  const R = seeded(9);
  x.fillStyle = x.strokeStyle = ink;
  x.lineCap = x.lineJoin = 'round';
  const oval = (cx, cy, rx, ry, a = 0) => { x.beginPath(); x.ellipse(cx, cy, rx, ry, a, 0, TAU); x.fill(); };
  const line = (w, ...pts) => { x.lineWidth = w; x.beginPath(); pts.forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](a, b)); x.stroke(); };
  for (const [cx, cy] of [[222, 56], [276, 44]]) {   // reindeer mid-leap
    oval(cx, cy, 18, 8, -0.15);
    line(6, [cx + 13, cy - 4], [cx + 21, cy - 18]);
    oval(cx + 25, cy - 20, 8, 5, 0.3);
    line(2.6, [cx + 22, cy - 25], [cx + 16, cy - 36], [cx + 22, cy - 31]); line(2.6, [cx + 25, cy - 25], [cx + 27, cy - 37], [cx + 32, cy - 33]);
    line(3.6, [cx + 9, cy + 5], [cx + 20, cy + 15], [cx + 28, cy + 13]); line(3.6, [cx + 3, cy + 6], [cx + 9, cy + 20]);
    line(3.6, [cx - 11, cy + 4], [cx - 22, cy + 16], [cx - 31, cy + 14]); line(3.6, [cx - 7, cy + 6], [cx - 8, cy + 21]);
  }
  line(1.6, [150, 66], [222, 54], [276, 42]);
  x.beginPath(); x.moveTo(98, 54); x.quadraticCurveTo(100, 82, 126, 82); x.lineTo(148, 82); x.quadraticCurveTo(164, 78, 160, 58); x.quadraticCurveTo(150, 68, 126, 66); x.closePath(); x.fill();
  line(3.4, [96, 90], [156, 90], [170, 80]); line(3, [112, 82], [110, 90]); line(3, [144, 82], [146, 90]);
  oval(128, 56, 13, 15); oval(132, 36, 8, 8); line(4, [128, 32], [118, 25]); oval(116, 24, 4, 4); oval(108, 52, 14, 12);
  if (dust) for (let i = 0; i < 70; i++) { const k = R(0, 1) ** 1.4; x.fillStyle = `rgba(255,${210 + Math.round(R(0, 40))},130,${(1 - k) * 0.9})`; x.beginPath(); x.arc(94 - k * 92, 80 + R(-9, 9) * (0.4 + k), R(0.8, 2.6) * (1 - k * 0.5), 0, TAU); x.fill(); }
});

function buildWindow(g) {
  const night = new THREE.Group(), day = new THREE.Group();
  const mid = (WB + WT) / 2, H = WT - WB, plane = (w, h, m, x, y, z, to = night) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.position.set(x, y, z); to.add(p); return p; };
  const sky = basic();
  sky.userData.backdrop = true;
  {
    const u = uv(), c = floor(u.mul(34)), r = fract(sin(c.dot(vec2(12.9, 78.2))).mul(43758.5)), twinkle = step(0.962, r).mul(smoothstep(0.08, 0.2, length(fract(u.mul(34)).sub(0.5))).oneMinus()).mul(sin(time.mul(2).add(r.mul(900))).mul(0.3).add(0.7));
    const m = length(u.sub(vec2(0.68, 0.72)).mul(vec2(1.35, 1))), moon = smoothstep(0.07, 0.078, m).oneMinus(), glow = smoothstep(0.0, 0.42, m).oneMinus().pow(2);
    const craters = smoothstep(0.05, 0.45, mx_noise_float(vec3(u.mul(34), 0.5))), face = mix(color(0xfff6cf), color(0xe6cf94), craters);
    const aurora = smoothstep(0.0, 0.22, sin(u.x.mul(9).add(time.mul(0.25))).mul(0.05).add(0.68).sub(u.y).abs()).oneMinus().pow(2).mul(sin(u.x.mul(31).add(time.mul(0.6))).mul(0.35).add(0.65));
    // a shooting star every few seconds: a bright head with a thinning tail
    const cycle = fract(time.div(6.5)).mul(6.5), flight = cycle.div(0.9), lane = fract(floor(time.div(6.5)).mul(0.618)), way = vec2(0.93, -0.37);
    const head = vec2(lane.mul(0.45).add(0.12), float(0.93).sub(lane.mul(0.06))).add(way.mul(flight.mul(0.42))), rel = u.sub(head), along = rel.dot(way), across = abs(rel.dot(vec2(0.37, 0.93)));
    const tail = smoothstep(-0.16, 0, along).mul(step(along, 0.006)).mul(exp(across.mul(across).mul(-60000)));
    const shooting = tail.add(exp(rel.dot(rel).mul(-9000))).mul(step(cycle, 0.9)).mul(sin(flight.clamp(0, 1).mul(3.14159)));
    sky.colorNode = mix(mix(color(0x4a6fc4), color(0x101a52), smoothstep(0.15, 0.85, u.y)), face, moon).add(color(0x8fa8ff).mul(glow).mul(0.45)).add(color(0x2fd3a0).mul(aurora).mul(0.3).mul(moon.oneMinus())).add(twinkle.mul(1.3)).add(color(0xdfeaff).mul(shooting).mul(1.6));
  }
  plane(5.4, 3.6, sky, 0, mid + 0.1, -4.75);
  outside(night);
  const snow = basic({ transparent: true, depthWrite: false, color: 0xffffff });
  snow.userData.backdrop = true;
  snow.opacityNode = snowNode(uv().mul(vec2(1.4, 1)).mul(0.62)).mul(0.92);
  plane(3.4, 2.4, snow, 0, mid, -3.0);
  const fly = basic({ transparent: true, depthWrite: false, map: sleigh() });
  fly.userData.backdrop = true;
  fly.positionNode = positionLocal.add(vec3(mod(time.mul(0.3).add(6.2), 11).sub(5.5), sin(time.mul(1.4)).mul(0.05).add(time.mul(0.3).add(6.2).mod(11).mul(0.012)), 0));
  plane(0.92, 0.322, fly, 0, WT - 0.4, -4.7);
  // frost creeping in from the corners of the panes (drawn once: cheaper than working it out every frame)
  const rime = basic({ transparent: true, depthWrite: false, map: frost() });
  rime.userData.backdrop = true;
  plane(WX * 2, H, rime, 0, mid, -2.52);

  // the morning behind it all
  const blue = basic();
  blue.userData.backdrop = true;
  {
    const u = uv(), sun = length(u.sub(vec2(0.34, 0.74)).mul(vec2(1.5, 1)));
    const puffs = mx_noise_float(vec3(u.x.mul(5).add(time.mul(0.02)), u.y.mul(11), 2.5)).add(mx_noise_float(vec3(u.x.mul(13).add(time.mul(0.03)), u.y.mul(26), 7)).mul(0.4)), cloud = smoothstep(0.1, 0.45, puffs).mul(smoothstep(0.46, 0.56, u.y));
    blue.colorNode = mix(mix(color(0xcdeafa), color(0x4a9fe6), smoothstep(0.4, 0.78, u.y)), color(0xffffff), cloud.mul(0.85)).add(color(0xffe7a0).mul(smoothstep(0, 0.4, sun).oneMinus().pow(2)).mul(0.4));
  }
  plane(5.4, 3.6, blue, 0, mid + 0.1, -4.75, day);
  garden(day);

  // The winter view turns into a sheet (scene.js takes its picture) that rolls up out of the way.
  const blind = new THREE.Group(), up = uniform(0), shot = new THREE.RenderTarget(1024, Math.round((1024 * H) / (WX * 2)), { type: THREE.HalfFloatType, samples: 4 });
  const cloth = basic();
  cloth.userData.backdrop = true;
  cloth.colorNode = texture(shot.texture, vec2(uv().x, uv().y.mul(up.oneMinus()).oneMinus())).rgb;   // (pictures taken by the renderer start at the top)
  const sheet = plane(WX * 2, H, cloth, 0, mid, -2.515, blind), rod = new THREE.Group();
  add(rod, 'vinyl', disc(0.03, WX * 2 - 0.02, 0.008, 16), 0xa8743c, { r: [0, 0, Math.PI / 2] });
  for (const x of [-0.35, 0, 0.35]) add(rod, 'metal', ball(0.022, 0.022, 0.022, null, 12, 8), 0xffc631, { p: [x, -0.035, 0.012] });
  add(rod, 'matte', sweep([[-0.35, -0.04, 0.02], [-0.18, -0.115, 0.03], [0, -0.05, 0.02], [0.18, -0.115, 0.03], [0.35, -0.04, 0.02]], 0.008, { seg: 30, radial: 6 }), 0xfff2dc);
  blind.add(rod);
  const roll = (k) => {
    const left = Math.max(0.001, 1 - k);
    up.value = k;
    sheet.scale.y = left;
    sheet.position.y = WT - (H * left) / 2;
    rod.position.set(0, WT - H * left, -2.47);
  };
  roll(0);

  // frame, glazing bars, sill and the board above
  const cream = 0xf6e7cd, trim = 0xe3c99c;
  const bar = (w, h, d, x, y, z, c = cream) => add(g, 'matte', rbox(w, h, d, Math.min(0.03, w / 2.2, h / 2.2), 2, 0.5), c, { p: [x, y, z] });
  for (const k of [-1, 1]) {
    bar(0.19, H + 0.36, 0.22, (WX + 0.07) * k, mid, -2.42);
    bar(0.06, H + 0.1, 0.08, (WX - 0.01) * k, mid, -2.36, trim);
    add(g, 'matte', rbox(0.27, 0.27, 0.27, 0.04, 2, 1), cream, { p: [(WX + 0.07) * k, WT + 0.09, -2.42] });
    add(g, 'metal', ball(0.055, 0.055, 0.03, null, 16, 10), 0xffc631, { p: [(WX + 0.07) * k, WT + 0.09, -2.28] });
  }
  bar(WX * 2 + 0.1, 0.18, 0.22, 0, WT + 0.09, -2.42);
  bar(WX * 2 + 0.55, 0.07, 0.3, 0, WT + 0.25, -2.4, trim);
  bar(0.09, H, 0.12, 0, mid, -2.45);
  bar(WX * 2, 0.09, 0.12, 0, mid + 0.15, -2.45);
  bar(WX * 2 + 0.6, 0.11, 0.52, 0, WB - 0.04, -2.28);
  bar(WX * 2 + 0.4, 0.09, 0.3, 0, WB - 0.13, -2.34, trim);
  // snow drifted against the panes
  add(g, 'matte', ball(WX - 0.02, 0.085, 0.11, (p, d) => { if (p.y > 0) p.y *= 0.6 + 1.5 * noise(d.x * 7, 0, d.z * 3); if (p.y < 0) p.y *= 0.3; }, 64, 16), (q) => blend(0xc4d6f6, 0xffffff, smooth(WB + 0.02, WB + 0.1, q.y)), { p: [0, WB + 0.04, -2.53] });
  // candles on the sill
  for (const x of [-1.12, 1.12]) {
    add(g, 'metal', disc(0.085, 0.022, 0.008), 0xffc631, { p: [x, WB + 0.028, -2.19] });
    add(g, 'vinyl', disc(0.042, 0.2, 0.012), 0xc8202f, { p: [x, WB + 0.135, -2.19] });
    add(g, 'vinyl', ball(0.046, 0.016, 0.046, null, 16, 8), 0xfff1d0, { p: [x, WB + 0.232, -2.19] });
    add(g, 'glow', lathe([[0.001, 0], [0.021, 0.018], [0.024, 0.042], [0.001, 0.1]], 14), (q) => blend(0xfff6c0, 0xff8a1e, smooth(WB + 0.26, WB + 0.33, q.y)), { p: [x, WB + 0.245, -2.19] });
  }
  // velvet curtains held back with gold cord
  const TOP = WT + 0.2, TIE = 1.86, LOW = 0.9;
  for (const k of [-1, 1]) {
    const span = (y) => {
      if (y > TIE) { const t = (y - TIE) / (TOP - TIE); return [lerp(1.53, 1.3, t ** 1.6), lerp(1.69, 1.74, t)]; }
      const t = (TIE - y) / (TIE - LOW);
      return [lerp(1.53, 1.42, smooth(0, 1, t)), lerp(1.69, 1.76, smooth(0, 1, t))];
    };
    const cloth = (u, v) => {
      const y = lerp(TOP, LOW, v), [a, b] = span(y), x = lerp(a, b, k > 0 ? u : 1 - u), pinch = smooth(0, 0.6, Math.abs(y - TIE));
      return V(k * x, y + (v > 0.999 ? Math.sin(u * 34) * 0.012 : 0), -2.21 + Math.sin(u * 30) * (0.026 + 0.022 * pinch));
    };
    add(g, 'felt', surface(cloth, 70, 40), (q) => blend(0x8d0f24, 0xd4243c, smooth(-0.03, 0.04, q.z + 2.21)), { side: THREE.DoubleSide });
    const [a, b] = span(TIE);
    add(g, 'metal', sweep([[k * (a - 0.035), TIE + 0.03, -2.19], [k * (a + b) * 0.5, TIE - 0.035, -2.135], [k * (b + 0.035), TIE + 0.03, -2.19]], 0.022, { seg: 24, radial: 10 }), 0xffc631);
    add(g, 'metal', ball(0.04, 0.04, 0.035, null, 14, 10), 0xffc631, { p: [k * (b + 0.015), TIE - 0.005, -2.15] });
    add(g, 'felt', lathe([[0.001, 0], [0.047, 0.005], [0.028, 0.1], [0.012, 0.125], [0.001, 0.13]], 14), 0xffc631, { p: [k * (b + 0.015), TIE - 0.16, -2.15] });
    add(g, 'metal', ball(0.05, 0.05, 0.05, null, 16, 12), 0xffc631, { p: [k * 1.82, TOP + 0.02, -2.2] });
  }
  add(g, 'metal', disc(0.022, 3.62, 0.006), 0xe8b23a, { p: [0, TOP + 0.02, -2.2], r: [0, 0, Math.PI / 2] });
  return { night: bake(night), day: bake(day), blind, roll, shot, x: WX, low: WB, top: WT, z: -2.515 };
}

/* ---------- fairy lights ---------- */
const BULBS = [0xff4d4d, 0xffc928, 0x4fd66a, 0x4fa8ff, 0xff7fd0];
export const lightMood = { party: uniform(0), alarm: uniform(0) };
function buildLights() {
  const N = 34, L = new THREE.Group(), at = (x) => 3.62 - 0.26 * Math.abs(Math.sin((x / 2.2) * Math.PI));
  const pts = [];
  for (let x = -7; x <= 7.01; x += 0.14) pts.push(V(x, at(x), 0));
  const wire = new THREE.CatmullRomCurve3(pts);
  for (const k of [0, Math.PI]) {   // two strands of cord twisted together
    const twist = Array.from({ length: 561 }, (_, i) => { const q = wire.getPoint(i / 560), a = i * 0.42 + k; return V(q.x, q.y + Math.sin(a) * 0.012, q.z + Math.cos(a) * 0.012); });
    L.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(twist), 560, 0.009, 4), new THREE.MeshStandardNodeMaterial({ color: k ? 0x2a5a45 : 0x1c3d33, roughness: 0.6 })));
  }
  const i = float(instanceIndex), calm = sin(time.mul(2.4).add(i.mul(2.1))).mul(0.5).add(0.5), chase = sin(time.mul(13).sub(i.mul(0.9))).mul(0.5).add(0.5).pow(3);
  const blink = mix(mix(calm, chase, lightMood.party), sin(time.mul(22)).mul(0.5).add(0.5), lightMood.alarm);
  const tint = new Float32Array(N * 3), hue = mix(attribute('aTint', 'vec3'), vec3(1, 0.04, 0.03), lightMood.alarm);
  const bulb = basic(); bulb.colorNode = hue.mul(blink.mul(1.25).add(0.5));
  const halo = basic({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  halo.colorNode = hue;
  halo.opacityNode = smoothstep(0, 0.5, length(uv().sub(0.5))).oneMinus().pow(2.2).mul(blink.mul(0.65).add(0.12).add(lightMood.party.mul(0.18)));
  const drop = lathe([[0.001, -0.115], [0.022, -0.097], [0.052, -0.052], [0.062, -0.012], [0.05, 0.024], [0.026, 0.04], [0.001, 0.044]], 16, { steps: 10 });
  const socket = paint(place(disc(0.03, 0.055, 0.01, 12), [0, 0.06, 0]), 0x2f6b4c);
  const halos = new THREE.PlaneGeometry(0.75, 0.75);
  const a = new THREE.InstancedMesh(drop, bulb, N), b = new THREE.InstancedMesh(halos, halo, N), c = new THREE.InstancedMesh(socket, material('vinyl'), N);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = V(1, 1, 1);
  for (let k = 0; k < N; k++) {
    const x = -6.9 + k * 0.42, col = new THREE.Color(BULBS[k % 5]), p = V(x, at(x) - 0.085, 0.02);
    m.compose(p, q.setFromEuler(e.set(0, 0, (((k * 53) % 9) - 4) * 0.07)), one);
    a.setMatrixAt(k, m); c.setMatrixAt(k, m);
    b.setMatrixAt(k, m.makeTranslation(x, p.y - 0.02, 0.05));
    col.toArray(tint, k * 3);
  }
  drop.setAttribute('aTint', new THREE.InstancedBufferAttribute(tint, 3));
  halos.setAttribute('aTint', new THREE.InstancedBufferAttribute(tint, 3));
  a.frustumCulled = b.frustumCulled = c.frustumCulled = false;
  L.add(a, b, c);
  L.position.set(0, 0.12, -2.38);
  return L;
}

/* ---------- the whole room ---------- */
export function buildRoom(scene) {
  const g = new THREE.Group();
  const block = (w, h, d, m, x, y, z) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    b.position.set(x, y, z);
    b.castShadow = b.receiveShadow = true;
    g.add(b);
    return b;
  };
  const flat = (c, o) => new THREE.MeshStandardNodeMaterial({ color: c, roughness: 0.85, ...o });

  // wallpaper, darker towards the ceiling
  const wall = lambert();
  wall.userData.backdrop = true;
  wall.colorNode = texture(wallpaper(), positionWorld.xy.mul(1.05)).rgb.mul(smoothstep(1, 8, positionWorld.y).oneMinus().mul(0.45).add(0.6));
  // the wall is four pieces around the window hole
  block(20, 16, 0.3, wall, -10 - WX, 5, -2.6);
  block(20, 16, 0.3, wall, 10 + WX, 5, -2.6);
  block(WX * 2, 8, 0.3, wall, 0, WT + 4, -2.6);
  block(WX * 2, 0.6, 0.3, wall, 0, WB - 0.3, -2.6);
  // wainscot: raised panels in frames under a moulded rail
  const darkWood = wood(0x6e2a28), midWood = wood(0x9a4438), rail = lambert({ color: 0xf3e3c8 }), brass = flat(0xd9a63f, { roughness: 0.35, metalness: 0.7 });
  block(40, 1.9, 0.34, darkWood, 0, -0.3, -2.45);
  block(40, 0.13, 0.42, rail, 0, 0.77, -2.39);
  block(40, 0.07, 0.38, rail, 0, 0.66, -2.4);
  block(40, 0.014, 0.012, brass, 0, 0.84, -2.18);
  const panel = rbox(0.66, 1.02, 0.07, 0.03, 2, 2), lip = rbox(0.78, 0.045, 0.05, 0.018, 1, 2), side = rbox(0.045, 1.1, 0.05, 0.018, 1, 2);
  for (let x = -8.55; x <= 8.6; x += 0.95) {
    for (const [geo, m, dx, dy, dz] of [[panel, midWood, 0, 0, -2.285], [lip, rail, 0, 0.555, -2.27], [lip, rail, 0, -0.555, -2.27], [side, rail, -0.37, 0, -2.27], [side, rail, 0.37, 0, -2.27]]) {
      const b = new THREE.Mesh(geo, m);
      b.position.set(x + dx, -0.02 + dy, dz);
      b.receiveShadow = true;
      g.add(b);
    }
  }
  // floorboards
  const floorWood = lambert();
  floorWood.userData.backdrop = true;
  {
    const x = positionWorld.x.mul(2.1), n = fract(sin(floor(x).mul(91.7)).mul(437.5)), gap = smoothstep(0.0, 0.05, fract(x)).mul(smoothstep(0.95, 1.0, fract(x)).oneMinus());
    const grainK = texture(grainPicture(), vec2(positionWorld.x.mul(1.6), positionWorld.z.mul(0.35).add(n))).r;
    floorWood.colorNode = mix(color(0x3b1a14), mix(color(0x8f5236), color(0xa8673f), n).mul(grainK.mul(1.12)), gap);
  }
  block(40, 0.2, 14, floorWood, 0, -1.3, 0);
  const win = buildWindow(g);
  for (const o of [win.night, win.day, win.blind]) { o.traverse((m) => { m.castShadow = m.receiveShadow = false; }); scene.add(o); }
  win.day.visible = win.blind.visible = false;
  const lights = buildLights();
  scene.add(lights);

  // belt: candy-cane rails over a panelled front
  const candy = new THREE.MeshStandardNodeMaterial({ roughness: 0.22 });
  const stripe = fract(positionWorld.x.mul(2.6).add(positionWorld.y.mul(2.6)).add(positionWorld.z.mul(2.6)));
  candy.colorNode = mix(color(0xd92d3a), color(0xfff6ea), smoothstep(0.46, 0.5, stripe).mul(smoothstep(0.96, 1.0, stripe).oneMinus()));
  block(40, 0.34, 1.2, lambert({ color: 0x4a3a56 }), 0, BELT_Y - 0.2, BELT_Z);
  for (const k of [-1, 1]) {
    const r = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 40, 8, 20), candy);
    r.rotation.z = Math.PI / 2;
    r.position.set(0, BELT_Y - 0.02, BELT_Z + 0.63 * k);
    r.castShadow = r.receiveShadow = true;
    g.add(r);
  }
  block(40, 0.035, 0.05, brass, 0, BELT_Y - 0.14, BELT_Z + 0.62);
  block(40, 1.4, 0.9, wood(0x2f7356, 0.5, 0.9), 0, BELT_Y - 1.05, BELT_Z);
  block(40, 0.09, 0.98, brass, 0, BELT_Y - 0.4, BELT_Z);
  block(40, 0.05, 0.96, brass, 0, BELT_Y - 0.75, BELT_Z);
  const inset = rbox(1.02, 0.5, 0.05, 0.022, 2, 2), insetMat = wood(0x276249, 0.5, 0.9), medal = plate(starShape(0.085), 0.045, 0.018, 4), edge = rbox(1.12, 0.03, 0.045, 0.012, 1, 2), edgeSide = rbox(0.03, 0.6, 0.045, 0.012, 1, 2);
  for (let x = -7.8; x <= 7.81; x += 1.3) {
    for (const [geo, m, dx, dy, dz] of [[inset, insetMat, 0, 0, 0.455], [edge, brass, 0, 0.285, 0.462], [edge, brass, 0, -0.285, 0.462], [edgeSide, brass, -0.545, 0, 0.462], [edgeSide, brass, 0.545, 0, 0.462], [medal, brass, 0, 0, 0.492]]) {
      const b = new THREE.Mesh(geo, m);
      b.position.set(x + dx, BELT_Y - 1.09 + dy, BELT_Z + dz);
      b.receiveShadow = true;
      g.add(b);
    }
  }
  const bolts = new THREE.InstancedMesh(new THREE.SphereGeometry(0.045, 8, 6), brass, 60);
  for (let i = 0; i < 60; i++) bolts.setMatrixAt(i, new THREE.Matrix4().makeTranslation(-12 + i * 0.41, BELT_Y - 0.58, BELT_Z + 0.455));
  scene.add(bolts);
  // the moving rubber slats
  const slats = new THREE.Group();
  for (let i = 0; i < 44; i++) {
    const x = -9.9 + i * 0.45;
    add(slats, 'matte', rbox(0.35, 0.036, 1.11, 0.016, 1, 2), 0x8f7fae, { p: [x, 0, 0] });
    for (const dx of [-0.075, 0.075]) add(slats, 'matte', rbox(0.028, 0.022, 1.02, 0.01, 1, 2), 0xa999c8, { p: [x + dx, 0.022, 0] });
  }
  const belt = plain(bake(slats).children[0]);
  belt.castShadow = false;
  belt.position.set(0, BELT_Y - 0.02, BELT_Z);
  scene.add(belt);

  // bench: a turned pedestal under a round top
  const Y = BENCH_Y;
  add(g, 'vinyl', lathe([[0.001, -2.3], [0.86, -2.3], [0.9, -2.12], [0.74, -2.0], [0.68, -1.75], [0.5, -1.35], [0.46, -0.95], [0.55, -0.68], [0.5, -0.55], [0.6, -0.42], [0.82, -0.27], [0.84, -0.2], [0.001, -0.2]], 72, { hard: true, cuts: 3 }), (q) => blend(0x8a5230, 0xc98a55, 0.55 + 0.45 * noise(Math.atan2(q.x, q.z) * 9, q.y * 1.3, 0)), { p: [0, Y, 0] });
  for (const [r, y] of [[0.585, -0.55], [0.5, -0.99], [0.86, -0.235]]) add(g, 'metal', ring(r, 0.028, TAU, 72, 10), 0xe8b23a, { p: [0, Y + y, 0], r: [Math.PI / 2, 0, 0] });
  add(g, 'vinyl', lathe([[0.001, -0.1], [0.93, -0.1], [0.975, -0.075], [0.975, -0.02], [0.94, 0], [0.9, 0], [0.001, 0]], 90, { hard: true, cuts: 9 }), (q) => {
    const r = Math.hypot(q.x, q.z), k = noise(r * 26 + noise(q.x * 3, 0, q.z * 3) * 3, 0.5, 0);
    return Math.abs(r - 0.84) < 0.022 ? 0xd9a63f : blend(0xf3d3a0, 0xfff0d4, k);
  }, { p: [0, Y, 0] });
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.12, 72, 1, true), candy);
  rim.position.set(0, Y - 0.15, 0);
  rim.castShadow = rim.receiveShadow = true;
  g.add(rim);
  for (const y of [-0.09, -0.21]) add(g, 'metal', ring(1.0, 0.022, TAU, 96, 8), 0xe8b23a, { p: [0, Y + y, 0], r: [Math.PI / 2, 0, 0] });

  // chute with a wreath round its mouth (on its own, so it can gulp when a parcel goes up)
  const chute = new THREE.Group();
  add(chute, 'metal', lathe([[0.7, 4.34], [0.74, 4.3], [0.8, 4.12], [0.9, 3.82], [0.99, 3.66], [0.98, 3.6], [0.93, 3.58]], 72), 0xf2b93b, { p: [0, 0, -0.3], side: THREE.DoubleSide });
  add(chute, 'paint', disc(0.66, 6, 0.02, 56), 0xc0392b, { p: [0, 7.3, -0.3] });
  for (const [r, y] of [[0.745, 4.31], [0.675, 4.62], [0.675, 5.55]]) {
    add(chute, 'metal', ring(r, 0.045, TAU, 72, 10), 0xf2b93b, { p: [0, y, -0.3], r: [Math.PI / 2, 0, 0] });
    for (let i = 0; i < 20; i++) add(chute, 'metal', ball(0.022, 0.022, 0.022, null, 8, 6), 0xfff0c0, { p: [Math.sin((i / 20) * TAU) * (r + 0.038), y, -0.3 + Math.cos((i / 20) * TAU) * (r + 0.038)] });
  }
  const R = seeded(3), needle = () => new THREE.ConeGeometry(0.018, 0.22, 4, 1), up = V(0, 1, 0), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let i = 0; i < 620; i++) {
    const a = (i / 620) * TAU + R(-0.04, 0.04), sa = Math.sin(a), ca = Math.cos(a), r = 0.985 + R(-0.075, 0.075);
    const dir = V(ca, 0, -sa).multiplyScalar(i % 2 ? 1 : 0.6).add(V(sa * R(-0.8, 0.9), R(-0.75, 0.55), ca * R(-0.8, 0.9))).normalize();
    e.setFromQuaternion(q.setFromUnitVectors(up, dir));
    add(chute, 'matte', needle(), [0x1f6b3c, 0x2b8449, 0x175434, 0x3a9a52][i % 4], { p: [sa * r, 3.6 + R(-0.065, 0.055), -0.3 + ca * r], r: [e.x, e.y, e.z] });
  }
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU + 0.11, x = Math.sin(a) * 1.04, z = -0.3 + Math.cos(a) * 1.04;
    if (i % 2) add(chute, 'metal', ball(0.072, 0.072, 0.072, null, 22, 16), [0xe5383b, 0xffc631, 0x3f8fe0, 0xd9dee8][(i >> 1) % 4], { p: [x, 3.545, z] });
    else for (const [dx, dy] of [[0, 0], [0.055, 0.02], [0.02, -0.045]]) add(chute, 'gloss', ball(0.036, 0.036, 0.036, null, 12, 10), 0xe01f30, { p: [x + dx * Math.cos(a), 3.6 + dy, z - dx * Math.sin(a) + 0.04 * Math.cos(a)] });
  }
  bow(chute, 0xd92d3a, [0, 3.57, 0.77], 1.7);

  // presents waiting on both sides, each able to hop for joy
  const presents = [
    [[3.35, -0.55, -1.5], 1.1, 1.3, 0.2, PAPERS[2], 0xffd23f],
    [[3.3, 0.45, -1.5], 0.8, 0.7, -0.25, PAPERS[0], 0xfff6ea],
    [[4.3, -0.6, -1.2], 0.9, 1.2, -0.1, PAPERS[3], 0x9ff0d0],
    [[-3.6, -0.6, -1.4], 0.95, 1.15, 0.35, PAPERS[1], 0xe5383b],
  ].map(([[x, y, z], w, h, yaw, sheet, ribbon]) => {
    const own = new THREE.Group();
    present(own, [0, h / 2, 0], w, h, yaw, sheet, ribbon);
    const pivot = loose(own);
    pivot.position.set(x, y - h / 2, z);
    pivot.userData.y = pivot.position.y;
    return pivot;
  });
  const mouth = loose(chute, [0, -3.6, 0.3]);
  mouth.position.set(0, 3.6, -0.3);
  scene.add(mouth, ...presents);

  // join everything that stands still: one mesh per material
  const still = bake(g);
  for (const m of still.children) {
    if (CHEAP.has(m.material.userData.kind)) plain(m);
    // only the bench, rails, presents and chute throw shadows worth working out
    if (m.material.userData.backdrop || m.material.userData.kind === 'plain' || m.material === brass || m.material === rail) m.castShadow = false;
  }
  scene.add(still);
  return { slats: belt, lights, chute: mouth, presents, window: win };
}
