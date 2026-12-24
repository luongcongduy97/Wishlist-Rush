// Every toy part in the game. Models are sculpted and painted in code, no asset files.
// slot: main = the toy itself, base = goes under it, hat / face / back = worn by it.
import * as THREE from 'three/webgpu';
import { V, TAU, add, ball, lathe, disc, sweep, surface, slab, rbox, ring, plate, starShape, heartShape, warp, eye, blend, noise, smooth, clamp01, gauss, lerp, seeded, shade } from './kit.js';

/* ---------- small helpers ---------- */
const UP = V(0, 1, 0);
// a pointed thorn, claw or tooth from one place to another
const thorn = (g, kind, from, to, r, colour, radial = 7) => add(g, kind, sweep([from, to], (t) => r * (1 - t) + r * 0.06, { seg: 3, radial, caps: [0.6, 0.6] }), colour, { soft: false });
// a thin drawn line: mouths, brows, seams
const line = (g, points, r, colour, kind = 'matte') => add(g, kind, sweep(points, r, { seg: points.length * 8, radial: 7 }), colour, { soft: false });
// running stitches along a path
function stitches(g, points, count, colour, r = 0.0075) {
  const c = new THREE.CatmullRomCurve3(points.map((p) => (p.isVector3 ? p : V(...p))), false, 'centripetal');
  for (let i = 0; i < count; i++) {
    const a = c.getPointAt((i + 0.18) / count), b = c.getPointAt((i + 0.72) / count);
    add(g, 'matte', sweep([a, b], r, { seg: 2, radial: 5 }), colour, { soft: false });
  }
}
// front height of an ellipsoid with centre c and radii r, at (x, y)
const front = (c, r) => (x, y) => c[2] + r[2] * Math.sqrt(Math.max(0, 1 - ((x - c[0]) / r[0]) ** 2 - ((y - c[1]) / r[1]) ** 2));
// an oval patch sewn or painted on a rounded front
function patch(g, kind, z, cx, cy, rx, ry, colour, lift = 0.012) {
  add(g, kind, surface((u, v) => {
    const a = v * TAU, x = cx + Math.cos(a) * u * rx, y = cy + Math.sin(a) * u * ry;
    return V(x, y, z(x, y) + lift * (1 - u ** 8) - (u > 0.97 ? 0.008 : 0));
  }, 10, 44), colour, { soft: false });
}
// a flat ring of points for seams around a patch
const oval = (z, cx, cy, rx, ry, lift = 0.014, n = 24) => Array.from({ length: n + 1 }, (_, i) => {
  const a = (i / n) * TAU, x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry;
  return [x, y, z(x, y) + lift];
});
const blush = (g, x, y, z, turn, w = 0.055, h = 0.032, colour = 0xff7f8c) => add(g, 'skin', ball(w, h, 0.012, null, 18, 10), colour, { p: [x, y, z], r: [0, turn, 0], soft: false });
// ribbon bow: two loops, a knot and two tails
export function bow(g, colour, [x, y, z], s = 1, kind = 'vinyl') {
  for (const k of [-1, 1]) {
    add(g, kind, sweep([[x, y, z], [x + k * 0.09 * s, y + 0.065 * s, z + 0.005], [x + k * 0.17 * s, y + 0.015 * s, z], [x + k * 0.1 * s, y - 0.045 * s, z + 0.005], [x + k * 0.012 * s, y - 0.008 * s, z + 0.006]],
      () => [0.012 * s, 0.04 * s], { seg: 28, radial: 10, up: [0, 0, 1] }), colour, { soft: false });
    add(g, kind, sweep([[x, y - 0.01 * s, z], [x + k * 0.05 * s, y - 0.08 * s, z + 0.012], [x + k * 0.1 * s, y - 0.14 * s, z]], (t) => [0.008 * s, (0.022 + 0.016 * t) * s], { seg: 12, radial: 8, caps: [0.3, 0.2], up: [0, 0, 1] }), colour, { soft: false });
  }
  add(g, kind, ball(0.042 * s, 0.038 * s, 0.034 * s, null, 18, 12), colour, { p: [x, y, z + 0.012 * s], soft: false });
}

const build = {
  /* ---------- the nine toys ---------- */
  teddy(g, { hugging = false } = {}) {
    const FUR = 0xb9702f, DEEP = 0x96531f, CREAM = 0xf6d6a2, PAD = 0xd8956a, SEAM = 0x6b3314;
    const fur = (q) => blend(DEEP, FUR, smooth(-0.04, 0.34, q.y - Math.floor(q.y / 0.62) * 0.1));
    const belly = front([0, 0.37, 0], [0.355, 0.36, 0.3]);
    add(g, 'plush', ball(0.34, 0.36, 0.3, (p, d) => { p.x *= 1 + 0.13 * Math.max(0, -d.y); p.z *= 1 + 0.05 * Math.max(0, -d.y); }, 44, 32), fur, { p: [0, 0.37, 0] });
    patch(g, 'plush', belly, 0, 0.35, 0.205, 0.235, (q) => blend(0xe9bd84, CREAM, smooth(0.15, 0.5, q.y)));
    stitches(g, oval(belly, 0, 0.35, 0.222, 0.252, 0.006), 28, SEAM);
    // head with full cheeks
    add(g, 'plush', ball(0.32, 0.29, 0.28, (p, d) => { p.x *= 1 + 0.1 * gauss((d.y + 0.42) / 0.36); }, 44, 32), fur, { p: [0, 0.89, 0] });
    add(g, 'plush', ball(0.158, 0.118, 0.115, (p, d) => { p.x *= 1 + 0.08 * Math.max(0, -d.y); }), CREAM, { p: [0, 0.807, 0.232] });
    add(g, 'gloss', ball(0.062, 0.043, 0.038, (p, d) => { p.x *= 1 - 0.34 * Math.max(0, -d.y); }, 24, 16), 0x2a130a, { p: [0, 0.858, 0.338] });
    line(g, [[0, 0.822, 0.35], [0, 0.784, 0.346]], 0.0085, 0x3a1a0c);
    line(g, [[-0.062, 0.795, 0.327], [-0.032, 0.768, 0.338], [0, 0.785, 0.347], [0.032, 0.768, 0.338], [0.062, 0.795, 0.327]], 0.0085, 0x3a1a0c);
    stitches(g, [[0, 1.182, 0.0], [0, 1.155, 0.11], [0, 1.08, 0.205], [0, 0.99, 0.262], [0, 0.93, 0.282]], 8, SEAM);
    for (const s of [-1, 1]) {
      eye(g, 0.052, [s * 0.122, 0.938, 0.254], { turn: s * 0.22 });
      blush(g, s * 0.232, 0.835, 0.194, s * 0.75, 0.05, 0.03, 0xf08a72);
      // ears: a thick dish with a soft lining
      add(g, 'plush', ball(0.128, 0.128, 0.072, (p, d) => { if (d.z > 0) p.z -= 0.05 * gauss(Math.hypot(d.x, d.y) / 0.55); }), fur, { p: [s * 0.238, 1.128, -0.01], r: [0, s * 0.18, 0] });
      add(g, 'plush', ball(0.068, 0.068, 0.02, null, 24, 14), CREAM, { p: [s * 0.242, 1.124, 0.035], r: [0, s * 0.18, 0] });
      // arms, then legs with paw prints
      const arm = hugging ? [[s * 0.24, 0.61, 0.02], [s * 0.39, 0.49, 0.17], [s * 0.29, 0.4, 0.36], [s * 0.15, 0.39, 0.44]] : [[s * 0.23, 0.62, 0.02], [s * 0.39, 0.5, 0.08], [s * 0.41, 0.36, 0.18]];
      add(g, 'plush', sweep(arm, (t) => 0.082 + 0.034 * t, { seg: 26, radial: 22 }), fur);
      if (!hugging) add(g, 'plush', ball(0.06, 0.065, 0.02, null, 20, 12), PAD, { p: [s * 0.402, 0.33, 0.285], r: [0.25, s * 0.15, 0], soft: false });
      add(g, 'plush', sweep([[s * 0.15, 0.19, 0.02], [s * 0.225, 0.13, 0.17], [s * 0.255, 0.135, 0.31]], (t) => 0.115 + 0.016 * t, { seg: 22, radial: 24 }), fur);
      const sole = [s * 0.262, 0.137, 0.432];
      add(g, 'plush', ball(0.092, 0.098, 0.026, null, 28, 16), CREAM, { p: sole, r: [-0.06, s * 0.14, 0], soft: false });
      add(g, 'plush', ball(0.044, 0.035, 0.014, null, 20, 12), PAD, { p: [sole[0], sole[1] - 0.022, sole[2] + 0.024], soft: false });
      for (const k of [-1, 0, 1]) add(g, 'plush', ball(0.018, 0.021, 0.012, null, 14, 10), PAD, { p: [sole[0] + k * 0.04, sole[1] + 0.038 - Math.abs(k) * 0.016, sole[2] + 0.022], soft: false });
    }
    if (!hugging) bow(g, 0xd92d3a, [0, 0.632, 0.292], 0.82);
  },

  dino(g) {
    const SKIN = 0x46b445, DEEP = 0x27803a, LIGHT = 0x7fd455, BELLY = 0xf0f29a;
    const hide = (q, n) => {
      const c = blend(SKIN, LIGHT, smooth(0.2, 0.9, n.y) * 0.6);
      if (n.z < 0.15 && noise(q.x * 13 + 3, q.y * 13, q.z * 13) > 0.7) c.lerp(new THREE.Color(DEEP), 0.75);
      return c;
    };
    add(g, 'vinyl', ball(0.315, 0.355, 0.3, (p, d) => { p.x *= 1 + 0.1 * Math.max(0, -d.y); p.z *= 1 + 0.04 * Math.max(0, -d.y); }, 52, 38), hide, { p: [0, 0.45, -0.01] });
    add(g, 'vinyl', sweep([[0, 0.56, -0.05], [0, 0.78, 0.0], [0, 0.93, 0.08]], (t) => 0.23 - 0.05 * t, { seg: 16, radial: 36 }), hide);
    add(g, 'vinyl', sweep([[0, 0.38, -0.14], [0, 0.21, -0.4], [0, 0.19, -0.62], [0, 0.34, -0.78], [0.04, 0.47, -0.77]], (t) => 0.2 * (1 - t) ** 0.85 + 0.022, { seg: 40, radial: 26 }), hide);
    // head: one piece, drawn out into a snout
    add(g, 'vinyl', ball(0.27, 0.235, 0.3, (p, d) => {
      const f = smooth(0.1, 1, d.z);
      p.z *= 1 + 0.24 * f * (1 - 0.3 * Math.abs(d.y));
      p.x *= 1 - 0.2 * f + 0.1 * gauss((d.y + 0.35) / 0.4);
      p.y -= 0.075 * f * (1 + d.y) * 0.8;
    }, 56, 40), hide, { p: [0, 0.965, 0.1] });
    line(g, [[-0.208, 0.905, 0.3], [-0.17, 0.842, 0.38], [-0.08, 0.815, 0.462], [0, 0.81, 0.48], [0.08, 0.815, 0.462], [0.17, 0.842, 0.38], [0.208, 0.905, 0.3]], 0.0105, 0x17501f);
    for (const s of [-1, 1]) {
      thorn(g, 'gloss', [s * 0.085, 0.825, 0.452], [s * 0.088, 0.758, 0.458], 0.022, 0xfffbe8);
      thorn(g, 'gloss', [s * 0.158, 0.845, 0.392], [s * 0.166, 0.795, 0.398], 0.017, 0xfffbe8);
      add(g, 'gloss', ball(0.02, 0.014, 0.012, null, 12, 8), 0x14481c, { p: [s * 0.058, 0.966, 0.455], r: [-0.5, s * 0.4, 0] });
      add(g, 'vinyl', ball(0.095, 0.095, 0.085, null, 26, 18), hide, { p: [s * 0.128, 1.092, 0.2] });
      eye(g, 0.07, [s * 0.132, 1.09, 0.268], { white: true, iris: 0x8a4a10, turn: s * 0.24, tilt: -0.08 });
      add(g, 'vinyl', sweep([[s * 0.075, 1.15, 0.272], [s * 0.135, 1.188, 0.268], [s * 0.198, 1.155, 0.252]], (t) => 0.012 + 0.012 * Math.sin(t * Math.PI), { seg: 14, radial: 12 }), SKIN);
      blush(g, s * 0.212, 0.945, 0.306, s * 0.95, 0.045, 0.028, 0xf79a6a);
      // haunches, feet with three claws, small arms
      add(g, 'vinyl', ball(0.135, 0.175, 0.19, null, 30, 22), hide, { p: [s * 0.242, 0.265, 0.0] });
      add(g, 'vinyl', ball(0.12, 0.078, 0.17, (p, d) => { if (d.y < 0) p.y *= 0.55; }, 30, 20), hide, { p: [s * 0.245, 0.062, 0.12] });
      for (const k of [-1, 0, 1]) add(g, 'gloss', ball(0.03, 0.028, 0.045, null, 14, 10), 0xfff1c2, { p: [s * 0.245 + k * 0.062, 0.038, 0.27 - Math.abs(k) * 0.018] });
      add(g, 'vinyl', sweep([[s * 0.24, 0.66, 0.1], [s * 0.345, 0.57, 0.22], [s * 0.31, 0.55, 0.34]], (t) => 0.072 - 0.022 * t, { seg: 18, radial: 18 }), hide);
      for (const k of [-1, 1]) thorn(g, 'gloss', [s * 0.308 + k * 0.025, 0.55, 0.375], [s * 0.3 + k * 0.035, 0.53, 0.43], 0.016, 0xfff1c2);
    }
    // belly plates, one per band
    for (let i = 0; i < 6; i++) {
      const y = 0.205 + i * 0.096, k = Math.sqrt(Math.max(0.1, 1 - ((y - 0.45) / 0.37) ** 2)), w = 0.215 * k;
      add(g, 'vinyl', sweep([[-w, y, 0.3 * k - 0.075], [-w * 0.55, y, 0.3 * k + 0.004], [0, y, 0.3 * k + 0.022], [w * 0.55, y, 0.3 * k + 0.004], [w, y, 0.3 * k - 0.075]], (t) => [0.02 + 0.03 * Math.sin(t * Math.PI), 0.01 + 0.014 * Math.sin(t * Math.PI)], { seg: 22, radial: 12, up: [0, 1, 0] }), blend(0xd8e476, BELLY, i / 5));
    }
    // back plates from head to tail
    const fin = new THREE.Shape();
    fin.moveTo(-0.09, -0.04);
    fin.quadraticCurveTo(-0.07, 0.11, 0.01, 0.17);
    fin.quadraticCurveTo(0.03, 0.06, 0.09, -0.04);
    for (const [y, z, tip, s] of [[1.155, -0.055, -0.55, 0.78], [1.04, -0.15, -1.0, 0.95], [0.83, -0.22, -1.45, 1.02], [0.64, -0.3, -1.3, 1.08], [0.45, -0.34, -1.05, 0.95], [0.34, -0.5, -0.45, 0.72], [0.34, -0.64, -0.25, 0.56]])
      add(g, 'vinyl', plate(fin, 0.075, 0.028), (q) => blend(0xff7a2a, 0xffd84a, smooth(0.02, 0.14, Math.hypot(q.y - y, q.z - z))), { p: [0, y, z], r: [tip, Math.PI / 2, 0], s });
  },

  robot(g) {
    const BODY = 0x6f9dc8, DARK = 0x33475f, CHROME = 0xdfe7f0, RED = 0xe5383b, GOLD = 0xffc531;
    const tin = (q) => blend(0x567fa8, BODY, smooth(0.15, 0.55, q.y));
    add(g, 'paint', rbox(0.62, 0.5, 0.44, 0.1, 4), tin, { p: [0, 0.4, 0] });
    add(g, 'metal', rbox(0.635, 0.035, 0.455, 0.016), CHROME, { p: [0, 0.605, 0] });
    add(g, 'metal', rbox(0.635, 0.035, 0.455, 0.016), CHROME, { p: [0, 0.2, 0] });
    add(g, 'metal', rbox(0.46, 0.33, 0.035, 0.016), CHROME, { p: [0, 0.405, 0.212] });
    add(g, 'paint', rbox(0.42, 0.29, 0.035, 0.016), DARK, { p: [0, 0.405, 0.222] });
    for (const x of [-0.19, 0.19]) for (const y of [0.29, 0.52]) add(g, 'metal', ball(0.015, 0.015, 0.012, null, 12, 8), CHROME, { p: [x, y, 0.241] });
    // dial, lamps, speaker slots
    add(g, 'matte', disc(0.066, 0.02, 0.006), 0xfff8e6, { p: [-0.092, 0.445, 0.24], r: [Math.PI / 2, 0, 0] });
    add(g, 'metal', ring(0.069, 0.011), CHROME, { p: [-0.092, 0.445, 0.249] });
    for (let i = 0; i < 7; i++) { const a = -1.9 + i * 0.63; add(g, 'matte', ball(0.006, 0.006, 0.004, null, 8, 6), DARK, { p: [-0.092 + Math.sin(a) * 0.047, 0.445 + Math.cos(a) * 0.047, 0.252] }); }
    line(g, [[-0.092, 0.445, 0.256], [-0.064, 0.478, 0.256]], 0.0065, RED, 'gloss');
    add(g, 'metal', ball(0.012, 0.012, 0.01, null, 10, 8), CHROME, { p: [-0.092, 0.445, 0.258] });
    for (const [x, y, c] of [[0.055, 0.47, RED], [0.14, 0.47, GOLD], [0.098, 0.4, 0x4fd66a]]) {
      add(g, 'metal', ring(0.033, 0.009, TAU, 24, 8), CHROME, { p: [x, y, 0.241] });
      add(g, 'gloss', ball(0.03, 0.03, 0.022, null, 18, 12), c, { p: [x, y, 0.243] });
    }
    for (let i = 0; i < 4; i++) add(g, 'matte', rbox(0.26, 0.013, 0.012, 0.005, 2), 0x141f2c, { p: [0, 0.285 + i * 0.022, 0.241] });
    // neck bellows and head
    add(g, 'metal', disc(0.085, 0.09), 0x8a98a8, { p: [0, 0.68, 0] });
    for (let i = 0; i < 3; i++) add(g, 'metal', ring(0.095, 0.018, TAU, 28, 8), CHROME, { p: [0, 0.66 + i * 0.026, 0], r: [Math.PI / 2, 0, 0] });
    add(g, 'paint', rbox(0.54, 0.39, 0.42, 0.12, 5), (q) => blend(BODY, 0x8fbbe0, smooth(0.8, 1.1, q.y)), { p: [0, 0.905, 0] });
    add(g, 'metal', rbox(0.45, 0.285, 0.04, 0.019, 3), CHROME, { p: [0, 0.905, 0.2] });
    add(g, 'gloss', rbox(0.405, 0.24, 0.035, 0.017, 3), (q) => blend(0x07101c, 0x1b3350, smooth(0.8, 1.02, q.y)), { p: [0, 0.905, 0.213] });
    for (const s of [-1, 1]) {
      add(g, 'glow', ball(0.048, 0.056, 0.012, null, 24, 14), 0x54e4ff, { p: [s * 0.094, 0.935, 0.232] });
      add(g, 'glow', ball(0.017, 0.017, 0.006, null, 12, 8), 0xffffff, { p: [s * 0.094 + 0.016, 0.955, 0.244] });
    }
    for (let i = -3; i <= 3; i++) add(g, 'glow', ball(0.0105, 0.0105, 0.006, null, 8, 6), 0x54e4ff, { p: [i * 0.027, 0.836 + (i * i) * 0.0032, 0.233] });
    add(g, 'metal', disc(0.02, 0.2, 0.004), CHROME, { p: [0.2, 1.085, -0.08], r: [0, 0, -0.2], s: [0.6, 0.55, 0.6] });
    for (const s of [-1, 1]) {
      // ears with aerials
      add(g, 'metal', disc(0.092, 0.07, 0.022), CHROME, { p: [s * 0.29, 0.9, 0], r: [0, 0, Math.PI / 2] });
      add(g, 'gloss', ball(0.028, 0.05, 0.05, null, 18, 12), RED, { p: [s * 0.325, 0.9, 0] });
      line(g, [[s * 0.33, 0.93, 0], [s * 0.37, 1.02, -0.01], [s * 0.4, 1.12, -0.015]], 0.011, 0xb9c6d6, 'metal');
      add(g, 'glow', ball(0.03, 0.03, 0.03, null, 16, 12), 0xff4a3c, { p: [s * 0.402, 1.135, -0.015] });
      // shoulder, hose arm, gripper
      add(g, 'metal', disc(0.085, 0.06, 0.02), CHROME, { p: [s * 0.335, 0.5, 0], r: [0, 0, Math.PI / 2] });
      const arm = new THREE.CatmullRomCurve3([V(s * 0.36, 0.5, 0), V(s * 0.445, 0.43, 0.03), V(s * 0.45, 0.31, 0.09)]);
      add(g, 'matte', sweep(arm.getPoints(8), 0.038, { seg: 16, radial: 10 }), DARK);
      for (let i = 0; i < 7; i++) {
        const t = (i + 0.5) / 7, q = arm.getPointAt(t), dir = arm.getTangentAt(t), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), dir));
        add(g, 'metal', ring(0.043, 0.0165, TAU, 24, 8), i % 2 ? CHROME : 0x9fb0c4, { p: q.toArray(), r: [e.x, e.y, e.z] });
      }
      add(g, 'paint', ball(0.058, 0.052, 0.058, null, 20, 14), tin, { p: [s * 0.45, 0.285, 0.1] });
      add(g, 'metal', ring(0.062, 0.025, Math.PI * 1.45, 30, 10), CHROME, { p: [s * 0.452, 0.21, 0.108], r: [0, 0, Math.PI * 0.77 + 0.02] });
      // legs and big boots
      add(g, 'matte', disc(0.068, 0.14), DARK, { p: [s * 0.16, 0.13, 0.01] });
      add(g, 'metal', ring(0.072, 0.017, TAU, 28, 8), CHROME, { p: [s * 0.16, 0.135, 0.01], r: [Math.PI / 2, 0, 0] });
      add(g, 'paint', rbox(0.23, 0.095, 0.29, 0.046, 4), tin, { p: [s * 0.165, 0.05, 0.045] });
      add(g, 'paint', rbox(0.19, 0.06, 0.09, 0.028, 3), RED, { p: [s * 0.165, 0.058, 0.16] });
    }
  },

  duck(g) {
    const Y = 0xffcc1f, LIGHT = 0xffe457, WARM = 0xf5a30a, ORANGE = 0xff7616;
    const down = (q, n) => blend(blend(WARM, Y, smooth(0.04, 0.3, q.y)), LIGHT, smooth(0.35, 1, n.y) * 0.65);
    add(g, 'vinyl', ball(0.37, 0.305, 0.45, (p, d) => {
      const back = smooth(0.35, 1, -d.z);
      p.y += 0.21 * back * back * smooth(-0.5, 0.6, d.y + 0.4);
      p.z -= 0.075 * back * back * back;
      p.x *= 1 - 0.34 * back * back + 0.06 * smooth(0, 1, d.z);
      if (p.y < -0.235) p.y = -0.235 + (p.y + 0.235) * 0.3;
    }, 52, 36), down, { p: [0, 0.305, -0.04] });
    // the neck flares into the body so no seam shows between them
    add(g, 'vinyl', sweep([[0, 0.45, 0.045], [0, 0.575, 0.09], [0, 0.66, 0.105], [0, 0.74, 0.11]], (t) => (t < 0.45 ? lerp(0.29, 0.2, smooth(0, 0.45, t)) : lerp(0.2, 0.212, smooth(0.45, 1, t))), { seg: 26, radial: 40 }), down);
    add(g, 'vinyl', ball(0.28, 0.265, 0.27, (p, d) => { p.x *= 1 + 0.075 * gauss((d.y + 0.35) / 0.4); }, 48, 34), down, { p: [0, 0.855, 0.11] });
    // bill: wide, turned up at the tip
    add(g, 'vinyl', ball(0.15, 0.052, 0.15, (p, d) => {
      const f = smooth(0, 1, d.z);
      p.x *= 1 + 0.16 * f;
      p.y += 0.045 * f * f - (d.y > 0 ? 0.012 * gauss(d.x / 0.3) * f : 0);
      if (d.y < 0) p.y *= 0.5;
    }, 44, 24), (q) => blend(ORANGE, 0xffa033, smooth(0.8, 0.86, q.y)), { p: [0, 0.812, 0.38] });
    add(g, 'vinyl', ball(0.108, 0.032, 0.11, null, 30, 16), 0xe35f0c, { p: [0, 0.772, 0.362], r: [0.12, 0, 0] });
    line(g, [[-0.145, 0.808, 0.39], [-0.09, 0.795, 0.47], [0, 0.8, 0.51], [0.09, 0.795, 0.47], [0.145, 0.808, 0.39]], 0.007, 0xa8400a);
    for (const s of [-1, 1]) {
      add(g, 'gloss', ball(0.013, 0.008, 0.02, null, 10, 8), 0xa03c08, { p: [s * 0.038, 0.852, 0.43], r: [0, s * 0.4, 0] });
      eye(g, 0.058, [s * 0.118, 0.945, 0.325], { turn: s * 0.3, tilt: -0.1 });
      blush(g, s * 0.214, 0.852, 0.284, s * 0.82, 0.055, 0.034, 0xff7f5c);
      // wing with three feather tips
      add(g, 'vinyl', slab((u, v) => {
        const k = u * (1 + 0.11 * Math.cos((v - 0.5) * Math.PI * 4) * smooth(0.65, 1, u));
        const z = 0.15 - 0.47 * k, half = 0.15 * Math.pow(Math.sin(Math.PI * clamp01(0.07 + 0.82 * u)), 0.55) * (1 - 0.34 * u);
        const y = 0.34 + 0.13 * k * k + (v - 0.5) * 2 * half;
        const x = 0.37 * (1 - 0.34 * smooth(0.35, 1, -(z + 0.04) / 0.45) ** 2) * Math.sqrt(Math.max(0.04, 1 - ((y - 0.305) / 0.33) ** 2 - ((z + 0.04) / 0.5) ** 2));
        return V(s * (x + 0.02 + 0.03 * k), y, z);
      }, 26, 18, (u, v) => 0.05 * (1 - 0.65 * u) * Math.sin(Math.PI * (0.06 + 0.88 * v)) + 0.008),
      (q, n, u, v) => blend(blend(Y, 0xffb81a, smooth(0.25, 0.95, u)), 0xe58f04, gauss((Math.abs(v - 0.5) - 0.18) / 0.035) * smooth(0.42, 0.6, u)));
      // webbed feet
      const foot = new THREE.Shape();
      foot.moveTo(-0.04, -0.06);
      foot.quadraticCurveTo(-0.13, 0.04, -0.11, 0.1);
      foot.quadraticCurveTo(-0.055, 0.075, -0.035, 0.125);
      foot.quadraticCurveTo(0, 0.085, 0.035, 0.125);
      foot.quadraticCurveTo(0.055, 0.075, 0.11, 0.1);
      foot.quadraticCurveTo(0.13, 0.04, 0.04, -0.06);
      add(g, 'vinyl', plate(foot, 0.065, 0.028), ORANGE, { p: [s * 0.158, 0.05, 0.215], r: [Math.PI / 2, 0, -s * 0.2], s: [1.2, 1.35, 1] });
    }
    add(g, 'vinyl', sweep([[0, 1.1, 0.11], [0.01, 1.165, 0.1], [0.05, 1.19, 0.13], [0.07, 1.165, 0.16]], (t) => 0.034 * (1 - t) + 0.006, { seg: 18, radial: 10 }), Y);
  },

  pony(g) {
    const PINK = 0xf78fc0, LIGHT = 0xffcfe4, DEEP = 0xd9679e, MANES = [0x7a46cc, 0x9d6bf0, 0xc08cff, 0x5f8ff0];
    const coat = (q) => blend(DEEP, PINK, smooth(0.08, 0.52, q.y));
    add(g, 'plush', sweep([[0, 0.51, -0.29], [0, 0.455, -0.1], [0, 0.465, 0.08], [0, 0.51, 0.19]], (t) => [0.215 - 0.028 * Math.sin(t * Math.PI), 0.2 - 0.022 * Math.sin(t * Math.PI)], { seg: 30, radial: 34, up: [1, 0, 0] }), coat);
    add(g, 'plush', sweep([[0, 0.5, 0.15], [0, 0.72, 0.27], [0, 0.92, 0.31]], (t) => 0.158 - 0.042 * t, { seg: 22, radial: 28 }), coat);
    add(g, 'plush', ball(0.188, 0.182, 0.212, (p, d) => { p.x *= 1 + 0.06 * gauss((d.y + 0.3) / 0.4); }, 40, 28), coat, { p: [0, 0.995, 0.365] });
    add(g, 'plush', ball(0.128, 0.11, 0.122, (p, d) => { p.x *= 1 + 0.08 * Math.max(0, d.z); }, 34, 24), (q) => blend(0xffb8d8, LIGHT, smooth(0.86, 0.98, q.y)), { p: [0, 0.918, 0.542], r: [0.18, 0, 0] });
    line(g, [[-0.072, 0.878, 0.628], [-0.034, 0.852, 0.654], [0.02, 0.853, 0.655], [0.07, 0.882, 0.63]], 0.0075, 0x8c2f62);
    for (const s of [-1, 1]) {
      add(g, 'gloss', ball(0.015, 0.022, 0.01, null, 12, 8), 0x9c3a6e, { p: [s * 0.044, 0.945, 0.662], r: [-0.2, s * 0.35, s * 0.35] });
      eye(g, 0.064, [s * 0.108, 1.038, 0.522], { white: true, iris: 0x7b3fd0, turn: s * 0.42, lash: false });
      for (const [dx, dy, ex, ey] of [[0.158, 1.07, 0.212, 1.092], [0.148, 1.088, 0.19, 1.128], [0.126, 1.1, 0.146, 1.148]]) thorn(g, 'matte', [s * dx, dy, 0.53], [s * ex, ey, 0.512], 0.009, 0x3d1a4c);
      blush(g, s * 0.17, 0.945, 0.49, s * 0.95, 0.042, 0.027, 0xff5f96);
      // ears
      add(g, 'plush', ball(0.064, 0.125, 0.048, (p, d) => { const k = smooth(-0.2, 1, d.y); p.x *= 1 - 0.75 * k * k; p.z *= 1 - 0.5 * k; }), coat, { p: [s * 0.118, 1.175, 0.3], r: [-0.12, s * 0.2, -s * 0.32] });
      add(g, 'plush', ball(0.033, 0.075, 0.014, (p, d) => { const k = smooth(-0.2, 1, d.y); p.x *= 1 - 0.75 * k * k; }, 20, 14), 0xff6fa8, { p: [s * 0.122, 1.176, 0.338], r: [-0.12, s * 0.2, -s * 0.32] });
      // legs, hooves, and a star on each flank
      for (const [z, lean] of [[-0.24, -0.04], [0.17, 0.035]]) {
        add(g, 'plush', sweep([[s * 0.118, 0.45, z], [s * 0.138, 0.26, z + lean], [s * 0.148, 0.075, z + lean * 0.6]], (t) => 0.09 - 0.03 * t + 0.008 * t * t * t, { seg: 18, radial: 20 }), coat);
        add(g, 'gloss', lathe([[0, 0], [0.082, 0], [0.086, 0.018], [0.072, 0.07], [0.064, 0.098], [0, 0.104]], 30), (q) => blend(0x57309c, 0x8a55d8, smooth(0.0, 0.1, q.y)), { p: [s * 0.148, 0, z + lean * 0.6] });
        add(g, 'metal', ring(0.066, 0.01, TAU, 28, 6), 0xffd34a, { p: [s * 0.148, 0.098, z + lean * 0.6], r: [Math.PI / 2, 0, 0] });
      }
      add(g, 'gloss', plate(starShape(0.072), 0.022, 0.008), 0xffd23f, { p: [s * 0.214, 0.515, -0.19], r: [0, (s * Math.PI) / 2, 0] });
    }
    // mane: locks falling to both sides of the crest
    const crest = [[0, 1.165, 0.34], [0, 1.16, 0.24], [0, 1.07, 0.17], [0, 0.94, 0.14], [0, 0.82, 0.11], [0, 0.71, 0.04], [0, 0.665, -0.05]];
    crest.forEach(([x, y, z], i) => {
      for (const s of [-1, 1]) {
        const out = 0.1 + (i % 3) * 0.016;
        add(g, 'vinyl', sweep([[x, y + 0.012, z], [s * out * 0.72, y - 0.005, z - 0.085], [s * out * 1.25, y - 0.12, z - 0.12], [s * out * 1.18, y - 0.21, z - 0.075]], (t) => 0.052 * (1 - t) ** 0.7 + 0.006, { seg: 18, radial: 10 }), MANES[(i + (s > 0 ? 0 : 2)) % 4]);
      }
      add(g, 'vinyl', ball(0.056, 0.056, 0.06, null, 18, 12), MANES[i % 3], { p: [0, y, z] });
    });
    add(g, 'vinyl', sweep([[0.0, 1.162, 0.34], [0.025, 1.207, 0.44], [0.07, 1.18, 0.525], [0.11, 1.115, 0.54]], (t) => 0.056 * (1 - t) ** 0.8 + 0.006, { seg: 22, radial: 12 }), MANES[1]);
    add(g, 'vinyl', sweep([[-0.02, 1.16, 0.34], [-0.05, 1.19, 0.44], [-0.075, 1.15, 0.51]], (t) => 0.04 * (1 - t) ** 0.8 + 0.005, { seg: 16, radial: 10 }), MANES[2]);
    // tail: a bundle of long locks
    const R = seeded(31);
    for (let i = 0; i < 9; i++) {
      const sx = (i - 4) * 0.03, lift = R(-0.04, 0.05);
      add(g, 'vinyl', sweep([[sx * 0.2, 0.57, -0.42], [sx * 1.1, 0.6 + lift, -0.57], [sx * 1.9, 0.42 + lift, -0.66], [sx * 1.7, 0.2 + R(-0.05, 0.05), -0.64], [sx * 2.1, 0.1 + R(0, 0.07), -0.54]], (t) => 0.048 * Math.sin(Math.PI * (0.12 + 0.88 * t)) + 0.006, { seg: 26, radial: 10 }), MANES[i % 4]);
    }
  },

  cactus(g) {
    const DEEP = 0x267a40, LIGHT = 0x67c35c;
    // painted terracotta pot
    add(g, 'matte', lathe([[0, 0], [0.19, 0], [0.215, 0.012], [0.258, 0.215], [0.262, 0.23]], 72, { hard: true, cuts: 14 }), (q) => {
      const a = Math.atan2(q.x, q.z), zig = Math.abs(((a * 9) / Math.PI) % 2) - 1, d = Math.abs(q.y - 0.115 - (Math.abs(zig) - 0.5) * 0.045);
      return d < 0.017 ? 0xfff0cf : blend(0xb8512a, 0xdb7242, smooth(0.02, 0.22, q.y));
    });
    add(g, 'vinyl', lathe([[0.255, 0.22], [0.305, 0.228], [0.312, 0.245], [0.308, 0.3], [0.296, 0.316], [0.262, 0.316], [0.252, 0.29], [0.2, 0.288]], 56, { hard: true }), 0xe98552);
    add(g, 'matte', disc(0.255, 0.02, 0.006), (q) => blend(0x3a2316, 0x6b4428, noise(q.x * 40, 0, q.z * 40)), { p: [0, 0.285, 0] });
    const R = seeded(7);
    for (let i = 0; i < 12; i++) { const a = R(0, TAU), r = R(0.14, 0.23); add(g, 'matte', ball(R(0.014, 0.028), 0.014, R(0.014, 0.026), null, 10, 8), i % 3 ? 0xcfc3ae : 0x9a8b76, { p: [Math.sin(a) * r, 0.298, Math.cos(a) * r] }); }
    // ribbed trunk and arms
    const skin = (ribs) => (q, n, u, v) => blend(blend(DEEP, LIGHT, (Math.cos(v * TAU * ribs) + 1) / 2), 0x9bdc72, smooth(0.5, 1, n.y) * 0.4);
    const trunk = sweep([[0, 0.3, 0], [0, 0.62, 0], [0, 0.945, 0]], (t) => 0.196 + 0.012 * Math.sin(t * Math.PI), { seg: 30, radial: 92, caps: [0.3, 1.05], up: [0, 0, 1] });
    add(g, 'vinyl', warp(trunk, (q) => { const a = Math.atan2(q.x, q.z), k = 1 + 0.075 * Math.cos(a * 10); q.x *= k; q.z *= k; }),
      (q, n) => blend(blend(DEEP, LIGHT, (Math.cos(Math.atan2(q.x, q.z) * 10) + 1) / 2), 0x9bdc72, smooth(0.5, 1, n.y) * 0.4));
    for (const arm of [[[-0.15, 0.66, 0], [-0.34, 0.668, 0], [-0.412, 0.755, 0], [-0.415, 0.905, 0]], [[0.15, 0.53, 0], [0.33, 0.54, 0], [0.398, 0.625, 0], [0.4, 0.765, 0]]])
      add(g, 'vinyl', sweep(arm, () => 0.087, { seg: 34, radial: 42 }), skin(7));
    // thorns in threes along the ridges
    const tuft = (x, y, z, nx, ny, nz) => {
      const n = V(nx, ny, nz).normalize();
      add(g, 'skin', ball(0.012, 0.012, 0.012, null, 8, 6), 0xfff2c4, { p: [x, y, z] });
      for (let k = -1; k <= 1; k++) {
        const d = n.clone().add(V(k * 0.55 * n.z, 0.35 - 0.3 * Math.abs(k), -k * 0.55 * n.x)).normalize();
        thorn(g, 'skin', [x, y, z], [x + d.x * 0.058, y + d.y * 0.058, z + d.z * 0.058], 0.0065, 0xfff6d8, 5);
      }
    };
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU;
      for (let k = 0; k < 4; k++) {
        const y = 0.4 + k * 0.175 + (i % 2) * 0.075, r = 0.208 * 1.072;
        if (Math.cos(a) > 0.55 && y > 0.68 && y < 0.95) continue;
        if (Math.abs(Math.sin(a)) > 0.93 && y < 0.75) continue;
        tuft(Math.sin(a) * r, y, Math.cos(a) * r, Math.sin(a), 0, Math.cos(a));
      }
    }
    for (const [x, y] of [[-0.415, 0.83], [-0.415, 0.93], [0.4, 0.7]]) for (const a of [0, 1.9, 3.9]) tuft(x + Math.sin(a) * 0.087, y, Math.cos(a) * 0.087, Math.sin(a), 0, Math.cos(a));
    // flower
    const petals = (cx, cy, cz, n, len, wide, rise, turn, colour, tip) => {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + turn, s = Math.sin(a), c = Math.cos(a);
        add(g, 'vinyl', slab((u, v) => {
          const w = (v - 0.5) * wide * Math.sin(Math.PI * clamp01(0.1 + u * 0.85)) ** 0.6, r = 0.015 + u * len;
          return V(cx + s * r + c * w, cy + rise * u * u + Math.abs(v - 0.5) * 0.03, cz + c * r - s * w);
        }, 9, 8, (u) => 0.016 * (1 - u * 0.7) + 0.005), (q, nn, u) => blend(colour, tip, u), { soft: false });
      }
    };
    petals(0.4, 0.858, 0, 8, 0.13, 0.082, 0.055, 0, 0xf0357f, 0xff8fbe);
    petals(0.4, 0.872, 0, 6, 0.082, 0.062, 0.062, 0.4, 0xff5c9c, 0xffc2dc);
    add(g, 'skin', ball(0.035, 0.028, 0.035, null, 18, 12), 0xffd23f, { p: [0.4, 0.89, 0] });
    for (let i = 0; i < 7; i++) add(g, 'glow', ball(0.008, 0.008, 0.008, null, 8, 6), 0xffb21f, { p: [0.4 + Math.sin(i * 0.9) * 0.022, 0.917, Math.cos(i * 0.9) * 0.022] });
    for (const s of [-1, 1]) {
      eye(g, 0.05, [s * 0.086, 0.86, 0.182], { turn: s * 0.35 });
      blush(g, s * 0.138, 0.795, 0.16, s * 0.65, 0.033, 0.022);
    }
    line(g, [[-0.05, 0.795, 0.192], [-0.022, 0.768, 0.208], [0.022, 0.768, 0.208], [0.05, 0.795, 0.192]], 0.0085, 0x10381c);
  },

  toaster(g) {
    const RED = 0xe03a46, DARK = 0xa81f34, CHROME = 0xe6edf4, BLACK = 0x2a242f;
    add(g, 'paint', rbox(0.88, 0.56, 0.5, 0.19, 6), (q) => blend(DARK, RED, smooth(0.14, 0.5, q.y)), { p: [0, 0.43, 0] });
    add(g, 'metal', rbox(0.66, 0.045, 0.36, 0.02, 3), CHROME, { p: [0, 0.704, 0] });
    add(g, 'matte', rbox(0.86, 0.08, 0.48, 0.035, 3), BLACK, { p: [0, 0.11, 0] });
    add(g, 'metal', rbox(0.9, 0.04, 0.52, 0.019, 3), CHROME, { p: [0, 0.168, 0] });
    for (const x of [-0.34, 0.34]) for (const z of [-0.17, 0.17]) add(g, 'matte', disc(0.048, 0.08), BLACK, { p: [x, 0.04, z] });
    // two slices with a golden middle
    const slice = new THREE.Shape();
    slice.moveTo(-0.215, -0.02);
    slice.lineTo(0.215, -0.02);
    slice.lineTo(0.215, 0.19);
    slice.bezierCurveTo(0.3, 0.215, 0.285, 0.325, 0.15, 0.325);
    slice.bezierCurveTo(0.06, 0.37, -0.06, 0.37, -0.15, 0.325);
    slice.bezierCurveTo(-0.285, 0.325, -0.3, 0.215, -0.215, 0.19);
    for (const [z, tilt, up] of [[-0.09, -0.07, 0.015], [0.09, 0.07, -0.015]]) {
      add(g, 'matte', rbox(0.56, 0.02, 0.1, 0.008, 2), 0x1c1418, { p: [0, 0.723, z] });
      add(g, 'matte', plate(slice, 0.078, 0.026), (q) => blend(0x8c4716, 0xc47a2c, smooth(0.7, 1.0, q.y)), { p: [0, 0.68 + up, z], r: [tilt, 0, 0] });
      add(g, 'matte', plate(slice, 0.088, 0.012), (q) => blend(0xfbdc94, 0xdf9f48, smooth(0.45, 0.75, noise(q.x * 17, q.y * 17, z * 9))), { p: [0, 0.71 + up, z + tilt * 0.045], r: [tilt, 0, 0], s: [0.83, 0.82, 1] });
    }
    // lever and dial
    add(g, 'matte', rbox(0.02, 0.27, 0.052, 0.008, 2), 0x17131a, { p: [0.441, 0.45, 0] });
    add(g, 'metal', rbox(0.06, 0.028, 0.035, 0.01, 2), CHROME, { p: [0.458, 0.53, 0] });
    add(g, 'gloss', rbox(0.085, 0.062, 0.15, 0.028, 3), BLACK, { p: [0.505, 0.53, 0] });
    add(g, 'metal', disc(0.056, 0.035, 0.012), CHROME, { p: [0.29, 0.29, 0.25], r: [Math.PI / 2, 0, 0] });
    add(g, 'gloss', rbox(0.014, 0.05, 0.014, 0.006, 2), RED, { p: [0.29, 0.315, 0.272] });
    for (let i = 0; i < 6; i++) { const a = -1.7 + i * 0.68; add(g, 'metal', ball(0.008, 0.008, 0.008, null, 8, 6), CHROME, { p: [0.29 + Math.sin(a) * 0.082, 0.29 + Math.cos(a) * 0.082, 0.249] }); }
    // face
    for (const s of [-1, 1]) {
      eye(g, 0.072, [s * 0.142, 0.505, 0.252], { white: true, iris: 0x2f6fb8, turn: s * 0.1 });
      line(g, [[s * 0.086, 0.612, 0.256], [s * 0.145, 0.632, 0.258], [s * 0.204, 0.6, 0.252]], 0.009, 0x5a1020);
      blush(g, s * 0.262, 0.408, 0.247, s * 0.28, 0.056, 0.032, 0xff8a7a);
    }
    const mouth = new THREE.Shape();
    mouth.moveTo(-0.092, 0);
    mouth.lineTo(0.092, 0);
    mouth.bezierCurveTo(0.085, -0.105, -0.085, -0.105, -0.092, 0);
    add(g, 'matte', plate(mouth, 0.02, 0.006), 0x4a0c18, { p: [0, 0.393, 0.253], soft: false });
    add(g, 'gloss', ball(0.042, 0.022, 0.012, null, 16, 10), 0xff7d8e, { p: [0, 0.34, 0.261], soft: false });
    add(g, 'gloss', rbox(0.15, 0.018, 0.012, 0.006, 2), 0xfffdf6, { p: [0, 0.385, 0.262], soft: false });
  },

  potato(g) {
    const SKIN = 0xd6a35c, DARK = 0x9c6c34, DEEP = 0x70481f;
    const dimples = [[-0.2, 0.34], [0.19, 0.2], [0.25, 0.68], [-0.13, 0.17], [-0.24, 0.66]];
    const body = ball(0.37, 0.5, 0.31, (p, d) => {
      const lump = (noise(d.x * 2.1 + 4, d.y * 2.1, d.z * 2.1) - 0.5) * 0.13 + (noise(d.x * 5, d.y * 5 + 2, d.z * 5) - 0.5) * 0.035;
      p.multiplyScalar(1 + lump + 0.11 * gauss(V(d.x - 0.75, d.y + 0.55, d.z).length() / 0.55));
      p.x -= 0.035 * smooth(0, 1, d.y);
      if (p.y < -0.46) p.y = -0.46 + (p.y + 0.46) * 0.35;
    }, 64, 48);
    add(g, 'skin', warp(body, (q) => { for (const [x, y] of dimples) if (q.z > 0) q.z -= 0.022 * gauss(Math.hypot(q.x - x, q.y + 0.5 - y) / 0.04); }), (q, n) => {
      const c = blend(SKIN, 0xe8c07c, noise(q.x * 5, q.y * 5, q.z * 5) * 1.2 - 0.3);
      c.lerp(new THREE.Color(DARK), smooth(0.6, 0.85, noise(q.x * 3.2 + 9, q.y * 3.2, q.z * 3.2)) * 0.36);
      if (noise(q.x * 34, q.y * 34, q.z * 34) > 0.76) c.lerp(new THREE.Color(DEEP), 0.55);
      return c;
    }, { p: [0.0, 0.52, 0] });
    const skinZ = (x, y) => front([0, 0.52, 0], [0.365, 0.5, 0.305])(x, y);
    for (const [x, y] of dimples) line(g, [[x - 0.035, y + 0.004, skinZ(x - 0.035, y) - 0.006], [x, y - 0.014, skinZ(x, y) - 0.008], [x + 0.035, y + 0.008, skinZ(x + 0.035, y) - 0.006]], 0.009, DEEP);
    for (const s of [-1, 1]) {
      eye(g, 0.066, [s * 0.118, 0.77, 0.27], { white: true, iris: 0x5c7a2a, turn: s * 0.22, lid: 0.98, lidColour: 0xc99450 });
      line(g, [[s * 0.062, 0.86, 0.268], [s * 0.12, 0.868, 0.27], [s * 0.185, 0.856, 0.246]], 0.012, 0x5a3516);
      blush(g, s * 0.214, 0.67, 0.252, s * 0.6, 0.05, 0.03, 0xf08660);
      add(g, 'skin', ball(0.092, 0.052, 0.125, null, 22, 14), 0xb9863f, { p: [s * 0.17, 0.042, 0.15] });
    }
    line(g, [[-0.072, 0.632, 0.308], [-0.025, 0.618, 0.318], [0.03, 0.622, 0.318], [0.078, 0.645, 0.305]], 0.011, 0x4a2a12);
    // a sprout nobody asked for
    add(g, 'vinyl', sweep([[-0.28, 0.84, -0.02], [-0.37, 0.93, -0.02], [-0.385, 1.02, 0.0]], (t) => 0.026 - 0.012 * t, { seg: 14, radial: 10 }), (q) => blend(0xf0e8b8, 0x8fc04a, smooth(0.86, 1.0, q.y)));
    for (const [s, len] of [[-1, 0.15], [1, 0.12]])
      add(g, 'vinyl', slab((u, v) => {
        const w = (v - 0.5) * 0.085 * Math.sin(Math.PI * clamp01(0.04 + u * 0.92)) ** 0.8;
        return V(-0.385 + s * u * len, 1.015 + u * 0.075 - u * u * 0.025 + Math.abs(v - 0.5) * 0.022 + w * 0.3, 0.0 + w);
      }, 12, 8, (u) => 0.012 * (1 - u * 0.6) + 0.005), (q, n, u, v) => blend(blend(0x4f9a2c, 0x93d04c, u), 0xc4ec8a, gauss((v - 0.5) / 0.07) * 0.7), { soft: false });
  },

  fish(g) {
    const ORANGE = 0xff6f14, DEEP = 0xd9430a, BELLY = 0xffa648, WHITE = 0xfff8ee, INK = 0x2a1810;
    // the body is lofted nose to tail from a side profile, the way the aquarium fish are
    const profile = new THREE.CatmullRomCurve3([[0, 0.02], [0.018, 0.17], [0.1, 0.3], [0.24, 0.63], [0.42, 0.93], [0.6, 1.0], [0.76, 0.9], [0.89, 0.69], [0.965, 0.42], [1, 0.02]].map(([u, f]) => V(u, f, 0)), false, 'catmullrom', 0.5);
    const fpts = profile.getPoints(160), f = (u) => { let i = 1; while (i < fpts.length - 1 && fpts[i].x < u) i++; const a = fpts[i - 1], b = fpts[i]; return Math.max(0.001, lerp(a.y, b.y, clamp01((u - a.x) / (b.x - a.x || 1)))); };
    const H = 0.37, W = 0.3, Z = (u) => -0.44 + u * 0.87, Yc = 0.455;
    const at = (u, a) => {
      const k = f(u), s = Math.sin(a), co = Math.cos(a), gill = gauss((u - 0.6) / 0.028) * Math.abs(co), cheek = gauss((u - 0.74) / 0.1) * Math.abs(co);
      return V(co * W * k * (1 - 0.05 * gill + 0.05 * cheek), Yc + s * H * k * (s < 0 ? 1.03 : 1), Z(u));
    };
    const paintFish = (q, n, u, a01) => {
      const a = a01 * TAU, s = Math.sin(a);
      let c = blend(blend(BELLY, ORANGE, smooth(-0.85, -0.05, s)), DEEP, smooth(0.45, 1, s));
      for (const [mid, half, bend] of [[0.2, 0.045, 0.02], [0.5, 0.062, 0.045], [0.71, 0.038, -0.035]]) {
        const d = Math.abs(u - mid - bend * (1 - Math.abs(s)));
        if (d < half) c = blend(WHITE, 0xffe6cf, smooth(0, -1, s));
        else if (d < half + 0.017) c = new THREE.Color(INK);
      }
      // scales: overlapping crescents behind the gill
      if (u < 0.6 && u > 0.08) {
        const row = a01 * 26, sc = u * 17 + (Math.floor(row) % 2) * 0.5, dx = sc - Math.floor(sc) - 0.5, dy = row - Math.floor(row) - 0.5, rr = Math.hypot(dx * 1.1, dy);
        c.multiplyScalar(1 + 0.13 * (dx > 0 ? 1 : -0.4) * smooth(0.22, 0.5, rr) - 0.045);
      }
      c.multiplyScalar(1 - 0.22 * gauss((u - 0.612) / 0.012) * Math.abs(Math.cos(a)));
      return c;
    };
    const body = surface((u, v) => at(u, -v * TAU + Math.PI * 1.5), 150, 100);
    add(g, 'vinyl', body, (q, n, u, v) => paintFish(q, n, u, ((-v + 0.75) % 1 + 1) % 1));
    // rayed fins with scalloped edges and a dark margin
    const fin = (base, edge, { rays = 9, thick = 0.014, nu = 30, colour = ORANGE } = {}) =>
      add(g, 'vinyl', slab((s, t) => {
        const a = base(s), b = edge(s), k = t * (1 + 0.075 * Math.abs(Math.sin(s * rays * Math.PI)) * smooth(0.55, 1, t) - 0.035 * smooth(0.55, 1, t));
        return V(lerp(a.x, b.x, k), lerp(a.y, b.y, k), lerp(a.z, b.z, k));
      }, nu, 12, (s, t) => thick * (1 - 0.6 * t) + 0.004 + 0.006 * Math.abs(Math.cos(s * rays * Math.PI)) * (1 - t)),
      (q, n, s, t) => {
        if (t > 0.9) return INK;
        if (t > 0.8) return WHITE;
        return blend(blend(colour, 0xffb056, t), DEEP, Math.abs(Math.cos(s * rays * Math.PI)) ** 6 * 0.6);
      }, { soft: false });
    fin((s) => V(0, Yc + (s * 2 - 1) * 0.085, -0.41), (s) => { const k = s * 2 - 1; return V(0, Yc + k * 0.33, -0.75 + 0.1 * (1 - Math.abs(k)) ** 2 - 0.02 * gauss((Math.abs(k) - 0.6) / 0.3)); }, { rays: 10 });
    fin((s) => at(0.22 + s * 0.3, Math.PI / 2).add(V(0, -0.02, 0)), (s) => at(0.22 + s * 0.3, Math.PI / 2).add(V(0, 0.07 + 0.11 * Math.sin(Math.PI * (0.15 + 0.7 * s)), -0.17 + 0.05 * s)), { rays: 8 });
    fin((s) => at(0.2 + s * 0.2, -Math.PI / 2).add(V(0, 0.02, 0)), (s) => at(0.2 + s * 0.2, -Math.PI / 2).add(V(0, -0.06 - 0.09 * Math.sin(Math.PI * (0.15 + 0.7 * s)), -0.14)), { rays: 5, nu: 18 });
    for (const s of [-1, 1]) {
      const root = (k) => at(0.585 - 0.02 * k, s > 0 ? -0.15 - 0.42 * k : Math.PI + 0.15 + 0.42 * k);
      fin((k) => root(k).add(V(-s * 0.012, 0, 0)), (k) => root(k).add(V(s * (0.09 + 0.07 * Math.sin(Math.PI * (0.1 + 0.8 * k))), 0.05 - 0.19 * k, -0.14 - 0.06 * Math.sin(Math.PI * k))), { rays: 6, nu: 20, thick: 0.012 });
      eye(g, 0.088, [s * 0.168, 0.6, 0.29], { white: true, iris: 0xe8920c, turn: s * 0.55, tilt: -0.08 });
      blush(g, s * 0.196, 0.442, 0.3, s * 0.95, 0.038, 0.024, 0xff5a4a);
    }
    // a small round pout
    add(g, 'vinyl', ring(0.048, 0.026, TAU, 28, 12), 0xff6a52, { p: [0, 0.385, 0.418], r: [0.2, 0, 0], s: [1.05, 0.92, 1] });
    add(g, 'matte', ball(0.042, 0.036, 0.02, null, 16, 10), 0x4a1208, { p: [0, 0.384, 0.41] });
  },

  /* ---------- things that go underneath ---------- */
  wheels(g) {
    const BLUE = 0x2f74e8, CHROME = 0xdfe7f0, GOLD = 0xffc42e, RED = 0xe5383b;
    add(g, 'paint', rbox(0.86, 0.1, 0.6, 0.045, 4), BLUE, { p: [0, 0.278, 0] });
    add(g, 'matte', rbox(0.74, 0.02, 0.48, 0.008, 2), 0xf6d9a0, { p: [0, 0.323, 0] });
    for (const z of [-0.305, 0.305]) add(g, 'metal', rbox(0.62, 0.026, 0.012, 0.006, 2), CHROME, { p: [0, 0.278, z] });
    for (const x of [-0.437, 0.437]) add(g, 'gloss', plate(starShape(0.038), 0.016, 0.006), 0xfff3b0, { p: [x, 0.278, 0], r: [0, x > 0 ? Math.PI / 2 : -Math.PI / 2, 0] });
    for (const z of [-0.262, 0.262]) {
      add(g, 'metal', disc(0.028, 0.9, 0.006), CHROME, { p: [0, 0.172, z], r: [0, 0, Math.PI / 2] });
      add(g, 'matte', rbox(0.1, 0.09, 0.075, 0.025, 2), 0x3a4a66, { p: [-0.24, 0.205, z] });
      add(g, 'matte', rbox(0.1, 0.09, 0.075, 0.025, 2), 0x3a4a66, { p: [0.24, 0.205, z] });
      for (const s of [-1, 1]) {
        const x = s * 0.455;
        // tyre with a tread
        const tyre = lathe([[0.1, -0.064], [0.142, -0.07], [0.166, -0.054], [0.172, -0.02], [0.172, 0.02], [0.166, 0.054], [0.142, 0.07], [0.1, 0.064]], 66, { steps: 18 });
        warp(tyre, (q) => { const a = Math.atan2(q.z, q.x), r = Math.hypot(q.x, q.z), k = r > 0.155 && Math.sin(a * 22) > 0.35 ? 1.04 : 1; q.x *= k; q.z *= k; });
        add(g, 'matte', tyre, 0x26222e, { p: [x, 0.175, z], r: [0, 0, Math.PI / 2] });
        add(g, 'paint', disc(0.108, 0.12, 0.02), GOLD, { p: [x, 0.175, z], r: [0, 0, Math.PI / 2] });
        add(g, 'metal', ring(0.108, 0.012, TAU, 36, 8), CHROME, { p: [x + s * 0.062, 0.175, z], r: [0, Math.PI / 2, 0] });
        add(g, 'gloss', plate(starShape(0.082, 0.045, 6), 0.018, 0.006), 0xfff1b8, { p: [x + s * 0.064, 0.175, z], r: [0, (s * Math.PI) / 2, 0] });
        add(g, 'gloss', ball(0.03, 0.034, 0.034, null, 18, 12), RED, { p: [x + s * 0.074, 0.175, z] });
        add(g, 'paint', ring(0.2, 0.027, Math.PI * 0.82, 30, 10), RED, { p: [x, 0.175, z], r: [0, Math.PI / 2, 0.09 * Math.PI], s: [1, 1, 2.4] });
      }
    }
  },

  rocket(g) {
    const RED = 0xe5383b, WHITE = 0xf6f7fb, CHROME = 0xdfe7f0, STEEL = 0x6b7588, GOLD = 0xffc42e;
    add(g, 'paint', rbox(0.9, 0.07, 0.46, 0.032, 3), RED, { p: [0, 0.604, 0] });
    add(g, 'metal', rbox(0.92, 0.022, 0.48, 0.01, 2), CHROME, { p: [0, 0.572, 0] });
    for (let i = -3; i <= 3; i++) add(g, 'metal', ball(0.012, 0.012, 0.01, null, 10, 8), GOLD, { p: [i * 0.135, 0.604, 0.232] });
    for (const s of [-1, 0, 1]) {
      const x = s * 0.29, R = s ? 0.128 : 0.152, y0 = s ? 0.22 : 0.2;
      add(g, 'paint', lathe([[0, y0], [R * 0.72, y0], [R * 0.96, y0 + 0.07], [R, y0 + 0.19], [R * 0.93, y0 + 0.3], [R * 0.8, y0 + 0.36], [0, y0 + 0.36]], 40), s ? WHITE : (q) => blend(0xc5202c, RED, smooth(0.25, 0.5, q.y)), { p: [x, 0, 0] });
      for (const [dy, c] of [[0.065, GOLD], [0.285, s ? RED : CHROME]]) add(g, 'metal', ring(R * 0.97, 0.014, TAU, 40, 8), c, { p: [x, y0 + dy, 0], r: [Math.PI / 2, 0, 0] });
      // bell nozzle and flame
      add(g, 'metal', lathe([[R * 0.5, y0 + 0.01], [R * 0.54, y0 - 0.02], [R * 0.82, y0 - 0.075], [R * 0.86, y0 - 0.092], [R * 0.72, y0 - 0.092], [R * 0.4, y0 - 0.03]], 34), STEEL, { p: [x, 0, 0], side: THREE.DoubleSide });
      const tail = (r, h, colour, tip) => add(g, 'glow', lathe([[0.002, 0], [r * 0.42, h * 0.24], [r, h * 0.66], [r * 0.82, h * 0.93], [0.002, h]], 24), (q) => blend(tip, colour, smooth(0, h * 0.75, q.y - (y0 - 0.07 - h))), { p: [x, y0 - 0.07 - h, 0] });
      tail(R * 0.62, s ? 0.14 : 0.125, 0xffb21f, 0xff3d12);
      add(g, 'glow', ball(R * 0.34, 0.04, R * 0.34, null, 16, 10), 0xfff2a8, { p: [x, y0 - 0.085, 0] });
      if (s) {
        const wing = new THREE.Shape();
        wing.moveTo(0, 0);
        wing.lineTo(0, 0.2);
        wing.quadraticCurveTo(0.1, 0.13, 0.12, -0.05);
        wing.quadraticCurveTo(0.07, 0.0, 0, 0);
        add(g, 'paint', plate(wing, 0.04, 0.014), RED, { p: [x + s * R * 0.9, 0.22, 0], r: [0, s > 0 ? 0 : Math.PI, 0] });
      }
    }
    add(g, 'metal', ring(0.056, 0.016, TAU, 32, 10), CHROME, { p: [0, 0.4, 0.15] });
    add(g, 'gloss', ball(0.05, 0.05, 0.02, null, 22, 14), (q) => blend(0x1f5fa8, 0x8fe0ff, smooth(0.37, 0.445, q.y - q.x * 0.4)), { p: [0, 0.4, 0.148] });
  },

  spring(g) {
    const PURPLE = 0x8b3fd6, DEEP = 0x5c25a0, GOLD = 0xffc631;
    const coil = [];
    for (let i = 0; i <= 90; i++) { const t = i / 90, a = t * TAU * 3.6; coil.push([Math.cos(a) * 0.232, 0.092 + t * 0.385, Math.sin(a) * 0.232]); }
    add(g, 'metal', sweep(coil, 0.043, { seg: 220, radial: 14 }), (q) => blend(0x9fb0c8, 0xeef4fb, smooth(0.08, 0.5, q.y)));
    add(g, 'paint', lathe([[0, 0], [0.33, 0], [0.372, 0.02], [0.378, 0.05], [0.35, 0.078], [0.29, 0.088], [0, 0.092]], 56), (q) => blend(DEEP, PURPLE, smooth(0, 0.09, q.y)));
    add(g, 'paint', lathe([[0, 0.474], [0.24, 0.474], [0.3, 0.484], [0.33, 0.515], [0.318, 0.546], [0.27, 0.56], [0, 0.56]], 56), (q) => blend(PURPLE, 0xa863f0, smooth(0.47, 0.56, q.y)));
    add(g, 'metal', ring(0.374, 0.014, TAU, 64, 8), GOLD, { p: [0, 0.035, 0], r: [Math.PI / 2, 0, 0] });
    add(g, 'metal', ring(0.329, 0.013, TAU, 64, 8), GOLD, { p: [0, 0.515, 0], r: [Math.PI / 2, 0, 0] });
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU;
      add(g, 'gloss', plate(starShape(0.027), 0.012, 0.004), 0xffe36a, { p: [Math.sin(a) * 0.375, 0.052, Math.cos(a) * 0.375], r: [0, a, 0] });
    }
  },

  tentacles(g) {
    const TEAL = 0x23ac9e, AQUA = 0x3fd0bb, DEEP = 0x13786f, SUCKER = 0xffd0dd;
    add(g, 'vinyl', ball(0.335, 0.2, 0.3, (p, d) => { if (p.y > 0.14) p.y = 0.14 + (p.y - 0.14) * 0.45; if (d.y < -0.4) p.y *= 0.7; }, 52, 34), (q, n) => {
      const c = blend(DEEP, AQUA, smooth(0.14, 0.4, q.y));
      if (n.y > -0.1 && noise(q.x * 15, q.y * 15, q.z * 15) > 0.69) c.lerp(new THREE.Color(0x9ff5e0), 0.7);
      return c;
    }, { p: [0, 0.255, 0] });
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.5) / 8) * TAU, sa = Math.sin(a), ca = Math.cos(a), curl = i % 2 ? 1 : -1;
      // [distance out, height, sideways]
      const path = [[0.16, 0.25, 0], [0.36, 0.14, 0], [0.47, 0.055, 0.02], [0.585, 0.075, 0.05], [0.6, 0.175, 0.065], [0.525, 0.21, 0.05], [0.485, 0.165, 0.035]].map(([r, y, w]) => V(sa * r + ca * w * curl, y, ca * r - sa * w * curl));
      const thick = (t) => 0.092 * (1 - t) ** 0.85 + 0.016;
      add(g, 'vinyl', sweep(path, thick, { seg: 40, radial: 18, up: [0, 1, 0] }), (q, n) => blend(i % 2 ? TEAL : AQUA, 0x8ff0dc, smooth(0.45, 0.62, Math.hypot(q.x, q.z))));
      const curve = new THREE.CatmullRomCurve3(path, false, 'centripetal');
      for (let k = 0; k < 7; k++) {
        const t = 0.34 + k * 0.095, p = curve.getPointAt(t), tg = curve.getTangentAt(t), out = tg.x * sa + tg.z * ca;
        const n = V(sa * tg.y, -out, ca * tg.y).normalize(), q = p.clone().addScaledVector(n, thick(t) * 0.88);
        const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), n));
        const size = 0.028 * (1 - t * 0.55);
        add(g, 'vinyl', ring(size, size * 0.46, TAU, 14, 6), SUCKER, { p: q.toArray(), r: [e.x, e.y, e.z], soft: false });
      }
    }
  },

  /* ---------- things that go on ---------- */
  wings(g) {
    const WHITE = 0xffffff, PALE = 0xbfe0ff, BLUE = 0x86bdf5, GOLD = 0xffc631;
    const feather = (s, base, angle, len, wide, z, tip) => {
      const dx = s * Math.cos(angle), dy = Math.sin(angle), px = -dy, py = dx;
      add(g, 'vinyl', slab((u, v) => {
        const w = (v - 0.5) * wide * Math.sin(Math.PI * clamp01(0.1 + u * 0.86)) ** 0.55;
        return V(base[0] * s + dx * u * len + px * w, base[1] + dy * u * len + py * w, z - 0.035 * u * u + 0.012 * gauss((v - 0.5) / 0.13));
      }, 14, 10, (u, v) => 0.02 * (1 - u * 0.65) * Math.sin(Math.PI * (0.08 + 0.84 * v)) + 0.007),
      (q, n, u, v) => blend(blend(WHITE, tip, smooth(0.35, 1, u)), 0xa9c8ec, gauss((v - 0.5) / 0.055) * (1 - u) * 0.85), { soft: false });
    };
    for (const s of [-1, 1]) {
      const bone = new THREE.CatmullRomCurve3([V(0.07, 0.39, 0), V(0.22, 0.56, -0.005), V(0.43, 0.7, -0.02), V(0.63, 0.72, -0.035), V(0.71, 0.66, -0.045)]);
      for (let i = 0; i < 8; i++) { const t = i / 7, p = bone.getPointAt(0.12 + t * 0.88); feather(s, [p.x, p.y - 0.02], -1.56 + t * 1.22, 0.33 + 0.13 * Math.sin(t * Math.PI * 0.8), 0.13 - 0.02 * t, -0.055 + i * 0.002, BLUE); }
      for (let i = 0; i < 7; i++) { const t = i / 6, p = bone.getPointAt(0.05 + t * 0.82); feather(s, [p.x, p.y - 0.005], -1.45 + t * 0.95, 0.22 + 0.04 * Math.sin(t * Math.PI), 0.115, -0.022 + i * 0.0015, PALE); }
      for (let i = 0; i < 7; i++) { const t = i / 6, p = bone.getPointAt(0.02 + t * 0.84); feather(s, [p.x, p.y + 0.012], -1.25 + t * 0.8, 0.13, 0.095, 0.012 + i * 0.001, 0xe8f4ff); }
      add(g, 'vinyl', sweep(bone.getPoints(12).map((p) => V(p.x * s, p.y + 0.01, p.z + 0.012)), (t) => 0.052 * (1 - t) + 0.018, { seg: 34, radial: 14 }), WHITE);
    }
    add(g, 'metal', plate(heartShape(0.21), 0.07, 0.028), GOLD, { p: [0, 0.385, 0.045] });
    add(g, 'gloss', ball(0.038, 0.042, 0.024, null, 18, 12), 0xff4d6d, { p: [0, 0.388, 0.086] });
  },

  cape(g) {
    const RED = 0xd4163a, DEEP = 0x8d0b27, GOLD = 0xffc631;
    const H = 0.7, A0 = Math.PI * 0.42, A1 = Math.PI * 1.58;
    const cloth = (u, v, off = 0) => {   // u across, v from the hem (0) to the shoulders (1)
      const a = lerp(A0, A1, u), k = 1 - v, fold = 1 + (Math.sin(a * 13) * 0.085 + Math.sin(a * 5 + 1) * 0.045) * k, r = (0.2 + 0.42 * k ** 0.85) * fold + off;
      return V(Math.sin(a) * r, v * H + Math.sin(a * 13) * 0.022 * k * k, Math.cos(a) * r * 0.62 - (k - 0.5) * 0.13);
    };
    add(g, 'felt', surface((u, v) => cloth(u, v, 0.007), 110, 20), (q) => blend(DEEP, RED, smooth(0.0, 0.55, q.y)));
    add(g, 'felt', surface((u, v) => cloth(1 - u, v, -0.007), 110, 20), (q) => blend(0x6e0820, 0xb01230, smooth(0.0, 0.6, q.y)));
    const hem = Array.from({ length: 91 }, (_, i) => cloth(i / 90, 0));
    add(g, 'metal', sweep(hem, 0.02, { seg: 180, radial: 10 }), GOLD);
    for (const u of [0, 1]) add(g, 'metal', sweep(Array.from({ length: 16 }, (_, i) => cloth(u, i / 15)), 0.017, { seg: 30, radial: 10 }), GOLD);
    // ermine collar and clasp
    const neck = Array.from({ length: 25 }, (_, i) => { const a = lerp(A0 - 0.1, A1 + 0.1, i / 24); return V(Math.sin(a) * 0.222, H + 0.004, Math.cos(a) * 0.222 * 0.66 - 0.0); });
    add(g, 'plush', sweep(neck, () => 0.058, { seg: 48, radial: 18 }), 0xfffaf0);
    for (let i = 0; i < 9; i++) {
      const a = lerp(A0, A1, (i + 0.5) / 9), x = Math.sin(a), z = Math.cos(a);
      add(g, 'matte', ball(0.011, 0.026, 0.011, null, 8, 8), 0x1d1620, { p: [x * 0.283, H + 0.008, z * 0.283 * 0.72], r: [0.3, a, 0] });
    }
    for (const s of [-1, 1]) add(g, 'metal', ball(0.052, 0.052, 0.04, null, 22, 14), GOLD, { p: [s * 0.195, H + 0.01, 0.075] });
    add(g, 'metal', sweep([[-0.19, H + 0.005, 0.09], [-0.09, H - 0.045, 0.12], [0, H - 0.06, 0.128], [0.09, H - 0.045, 0.12], [0.19, H + 0.005, 0.09]], 0.012, { seg: 24, radial: 8 }), GOLD);
    add(g, 'gloss', new THREE.IcosahedronGeometry(0.036, 0), 0xff2d55, { p: [0, H - 0.062, 0.146], s: [1, 1.2, 0.8] });
  },

  crown(g) {
    const GOLD = 0xffc02e, PALE = 0xffdc6a;
    add(g, 'metal', lathe([[0.222, 0.004], [0.262, 0], [0.274, 0.022], [0.253, 0.042], [0.251, 0.126], [0.274, 0.146], [0.266, 0.17], [0.236, 0.172], [0.226, 0.15], [0.222, 0.004]], 64, { hard: true }), GOLD);
    add(g, 'felt', ball(0.228, 0.19, 0.228, (p) => { if (p.y < 0) p.y *= 0.22; }, 36, 22), (q) => blend(0x7e0d24, 0xd81e3f, smooth(0.08, 0.26, q.y)), { p: [0, 0.07, 0] });
    for (const y of [0.012, 0.16]) for (let i = 0; i < 36; i++) { const a = (i / 36) * TAU; add(g, 'metal', ball(0.014, 0.014, 0.014, null, 10, 8), PALE, { p: [Math.sin(a) * 0.268, y, Math.cos(a) * 0.268] }); }
    // tall and short points, bent round the band
    const point = (w, h) => {
      const s = new THREE.Shape();
      s.moveTo(-w, 0);
      s.quadraticCurveTo(-w * 0.2, h * 0.34, -w * 0.13, h * 0.82);
      s.quadraticCurveTo(0, h * 1.08, w * 0.13, h * 0.82);
      s.quadraticCurveTo(w * 0.2, h * 0.34, w, 0);
      return s;
    };
    for (let i = 0; i < 12; i++) {
      const tall = i % 2 === 0, w = tall ? 0.082 : 0.058, h = tall ? 0.21 : 0.095, a = (i / 12) * TAU;
      const geo = warp(plate(point(w, h), 0.035, 0.012), (q) => { const b = a + q.x / 0.25, r = 0.25 + q.z; q.set(Math.sin(b) * r, q.y + 0.155, Math.cos(b) * r); });
      add(g, 'metal', geo, GOLD);
      add(g, tall ? 'gloss' : 'metal', ball(tall ? 0.033 : 0.021, tall ? 0.033 : 0.021, tall ? 0.033 : 0.021, null, 16, 12), tall ? 0xfff1f4 : PALE, { p: [Math.sin(a) * 0.25, 0.155 + h + (tall ? 0.012 : 0.004), Math.cos(a) * 0.25] });
    }
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU, c = [0xff2d55, 0x2f8fff, 0x22c46a][i % 3];
      add(g, 'metal', ring(0.04, 0.009, TAU, 24, 6), PALE, { p: [Math.sin(a) * 0.258, 0.085, Math.cos(a) * 0.258], r: [0, a, 0], s: [0.85, 1.1, 1] });
      add(g, 'gloss', new THREE.IcosahedronGeometry(0.037, 0), c, { p: [Math.sin(a) * 0.258, 0.085, Math.cos(a) * 0.258], r: [0, a, 0], s: [0.85, 1.1, 0.65] });
      const b = a + TAU / 12;
      add(g, 'gloss', ball(0.017, 0.017, 0.012, null, 12, 8), 0xfff1f4, { p: [Math.sin(b) * 0.255, 0.085, Math.cos(b) * 0.255], r: [0, b, 0] });
    }
  },

  tophat(g) {
    const FELT = 0x2b2140, RED = 0xd92d3a, GOLD = 0xffc631, GREEN = 0x238a4a;
    add(g, 'felt', lathe([[0, 0.004], [0.22, 0], [0.33, 0.004], [0.374, 0.024], [0.39, 0.058], [0.378, 0.072], [0.36, 0.066], [0.34, 0.046], [0.3, 0.04], [0.238, 0.044], [0.226, 0.06], [0.216, 0.2], [0.222, 0.36], [0.244, 0.475], [0.238, 0.505], [0.2, 0.516], [0, 0.522]], 64), (q) => blend(FELT, 0x40325c, smooth(0.3, 0.52, q.y)));
    add(g, 'vinyl', lathe([[0.232, 0.058], [0.236, 0.065], [0.231, 0.12], [0.227, 0.165], [0.22, 0.172]], 64, { hard: true }), RED);
    add(g, 'metal', ring(0.378, 0.009, TAU, 72, 6), 0x8c74c8, { p: [0, 0.064, 0], r: [Math.PI / 2, 0, 0] });
    for (const [x, y, w, h] of [[0, 0.152, 0.12, 0.02], [0, 0.082, 0.12, 0.02], [-0.05, 0.117, 0.02, 0.09], [0.05, 0.117, 0.02, 0.09], [0, 0.117, 0.012, 0.075]]) add(g, 'metal', rbox(w, h, 0.022, 0.008, 2), GOLD, { p: [x, y, 0.238] });
    // a sprig of holly
    const leaf = new THREE.Shape();
    leaf.moveTo(0, 0);
    for (const [cx, cy, x, y] of [[0.035, 0.02, 0.03, 0.06], [0.07, 0.055, 0.035, 0.095], [0.045, 0.115, 0, 0.165], [-0.045, 0.115, -0.035, 0.095], [-0.07, 0.055, -0.03, 0.06], [-0.035, 0.02, 0, 0]]) leaf.quadraticCurveTo(cx, cy, x, y);
    const a = 0.72, bx = Math.sin(a) * 0.245, bz = Math.cos(a) * 0.245;
    for (const turn of [0.75, -0.75]) add(g, 'vinyl', plate(leaf, 0.022, 0.007), GREEN, { p: [bx, 0.14, bz], r: [0, a, turn] });
    for (const [dx, dy] of [[0, 0], [0.038, -0.014], [0.012, -0.042]]) add(g, 'gloss', ball(0.028, 0.028, 0.028, null, 14, 10), 0xf0242f, { p: [bx + dx * Math.cos(a), 0.145 + dy, bz - dx * Math.sin(a) + 0.02] });
  },

  moustache(g) {
    const BROWN = 0x4b2915, MID = 0x6d4022, LIGHT = 0x8f5a30;
    for (const s of [-1, 1]) {
      const path = (dy, dz, curl) => [[s * 0.008, 0.128 + dy, 0.02 + dz], [s * 0.095, 0.112 + dy * 1.3, 0.036 + dz], [s * 0.205, 0.092 + dy, 0.022 + dz], [s * 0.3, 0.118 + dy * 0.6, 0.004 + dz], [s * (0.338 + curl * 0.01), 0.185 + curl * 0.02, -0.008 + dz], [s * 0.298, 0.212 + curl * 0.02, -0.006 + dz]];
      add(g, 'felt', sweep(path(0, 0, 0), (t) => 0.062 * (1 - t) ** 0.75 + 0.009, { seg: 40, radial: 16, caps: [0.5, 1] }), (q) => blend(BROWN, MID, smooth(0.06, 0.18, q.y)));
      for (const [dy, dz, curl, r, c] of [[0.028, 0.02, 0.3, 0.026, LIGHT], [-0.03, 0.014, -0.6, 0.028, BROWN], [0.0, 0.035, 0.6, 0.02, MID], [-0.048, -0.004, -1.2, 0.02, MID]])
        add(g, 'felt', sweep(path(dy, dz, curl), (t) => r * (1 - t) ** 0.6 * (0.4 + 0.6 * Math.sin(Math.PI * Math.min(1, t * 1.6 + 0.2))) + 0.004, { seg: 34, radial: 8 }), c);
    }
  },

  shades(g) {
    const PINK = 0xff3d86, GOLD = 0xffd23f;
    for (const s of [-1, 1]) {
      const outline = (grow) => Array.from({ length: 40 }, (_, i) => {
        const a = (i / 40) * TAU, c = Math.cos(a), sn = Math.sin(a), flick = Math.max(0, c * s) ** 2 * Math.max(0, sn);
        return [s * 0.172 + Math.sign(c) * Math.abs(c) ** 0.72 * (0.138 + grow), 0.138 + Math.sign(sn) * Math.abs(sn) ** 0.72 * (0.102 + grow) + flick * 0.07];
      });
      const lens = new THREE.Shape(outline(0).map(([x, y]) => new THREE.Vector2(x, y)));
      add(g, 'gloss', plate(lens, 0.03, 0.01), (q) => blend(blend(0x7a2f86, 0x150c28, smooth(0.07, 0.19, q.y)), 0xffffff, smooth(0.6, 1, gauss((q.x - s * 0.172 + 0.035 - (q.y - 0.14) * 0.9) / 0.018)) * 0.55), { p: [0, 0, 0.004] });
      add(g, 'gloss', sweep(outline(0.008).map(([x, y]) => [x, y, 0.014]), 0.024, { seg: 80, radial: 14, closed: true, up: [0, 0, 1] }), PINK);
      add(g, 'gloss', sweep([[s * 0.32, 0.186, 0.01], [s * 0.362, 0.19, -0.06], [s * 0.36, 0.18, -0.17], [s * 0.345, 0.135, -0.22]], 0.018, { seg: 24, radial: 10 }), PINK);
      add(g, 'metal', plate(starShape(0.036), 0.016, 0.006), GOLD, { p: [s * 0.312, 0.226, 0.034], r: [0, 0, -s * 0.2] });
    }
    add(g, 'gloss', sweep([[-0.045, 0.17, 0.012], [0, 0.202, 0.032], [0.045, 0.17, 0.012]], 0.018, { seg: 16, radial: 10 }), PINK);
  },

  socks(g) {
    const RED = 0xd4303c, DEEP = 0x9c1c2c, GREEN = 0x23884a, WHITE = 0xfff7ea;
    for (const s of [-1, 1]) {
      const x = 0.19 * s;
      add(g, 'felt', sweep([[x, 0.69, -0.065], [x, 0.46, -0.065], [x, 0.27, -0.06], [x, 0.155, -0.01], [x, 0.122, 0.09], [x, 0.124, 0.175]], (t) => 0.122 - 0.004 * Math.sin(t * Math.PI * 1.4) + 0.008 * gauss((t - 0.66) / 0.1), { seg: 74, radial: 46, caps: [0, 1], up: [1, 0, 0] }), (q, n, u) => {
        if (u > 0.865) return WHITE;
        if (u > 0.845) return GREEN;
        const heel = Math.hypot(q.y - 0.14, q.z + 0.14);
        if (heel < 0.105) return WHITE;
        if (heel < 0.122) return GREEN;
        if (Math.abs(q.y - 0.535) < 0.026 || Math.abs(q.y - 0.385) < 0.026) return WHITE;
        if (Math.abs(q.y - 0.46) < 0.03) return Math.abs(((Math.atan2(q.x - x, q.z + 0.065) * 7) / Math.PI) % 2) > 1 ? GREEN : 0x2f9d5a;
        return blend(DEEP, RED, smooth(0.0, 0.4, q.y));
      });
      // ribbed cuff
      const cuff = sweep([[x, 0.645, -0.065], [x, 0.775, -0.065]], () => 0.142, { seg: 8, radial: 72, caps: [0.22, 0.22], up: [0, 0, 1] });
      add(g, 'plush', warp(cuff, (q) => { const a = Math.atan2(q.x - x, q.z + 0.065), k = 1 + 0.045 * Math.cos(a * 18); q.x = x + (q.x - x) * k; q.z = -0.065 + (q.z + 0.065) * k; }), WHITE);
      add(g, 'matte', disc(0.108, 0.02, 0.006), 0x5c0c18, { p: [x, 0.79, -0.065] });
      for (let i = 0; i < 6; i++) add(g, 'gloss', rbox(0.011, 0.07, 0.008, 0.004, 2), WHITE, { p: [x, 0.305, 0.064], r: [-0.08, 0, (i * Math.PI) / 6], soft: false });
      add(g, 'gloss', ball(0.012, 0.012, 0.008, null, 10, 8), GREEN, { p: [x, 0.305, 0.072], soft: false });
    }
  },

  /* ---------- the four presents only offered on the last letter (socks are the fifth thing, reused) ---------- */
  cocoa(g) {
    const RED = 0xd94040, GREEN = 0x2a8b4e, CREAM = 0xfff4e0, COCOA = 0x5a2c14;
    for (const s of [-1, 1]) {
      const x = 0.265 * s, c = s < 0 ? RED : GREEN;
      add(g, 'vinyl', lathe([[0, 0.012], [0.15, 0], [0.19, 0.016], [0.205, 0.075], [0.207, 0.44], [0.2, 0.478], [0.188, 0.488], [0.176, 0.478], [0.172, 0.43], [0.17, 0.09], [0, 0.08]], 56), (q) => (Math.hypot(q.x - x, q.z) < 0.181 && q.y > 0.05 ? CREAM : q.y > 0.405 && q.y < 0.43 ? CREAM : c), { p: [x, 0, 0] });
      add(g, 'vinyl', sweep([[x + s * 0.19, 0.38, 0], [x + s * 0.3, 0.4, 0], [x + s * 0.345, 0.27, 0], [x + s * 0.3, 0.14, 0], [x + s * 0.19, 0.13, 0]], 0.035, { seg: 34, radial: 14 }), c);
      add(g, 'gloss', disc(0.172, 0.03, 0.006), (q) => {
        const dx = q.x - x, r = Math.hypot(dx, q.z), a = Math.atan2(q.z, dx);
        return blend(COCOA, 0xd9a06a, smooth(0.55, 0.95, Math.sin(a * 2 + r * 55)) * smooth(0.03, 0.1, r) + smooth(0.14, 0.172, r) * 0.7);
      }, { p: [x, 0.42, 0] });
      add(g, 'gloss', plate(heartShape(0.13), 0.016, 0.006), CREAM, { p: [x, 0.25, 0.209], soft: false });
    }
    // marshmallows in one, cream and a candy cane in the other
    for (const [dx, dz, rx, rz, c] of [[-0.06, 0.04, 0.3, 0.2, 0xffffff], [0.055, 0.02, -0.25, 0.5, 0xffc9dd], [0.0, -0.065, 0.15, -0.35, 0xffffff], [0.005, 0.085, -0.4, -0.15, 0xffffff]])
      add(g, 'skin', disc(0.048, 0.062, 0.022, 24), c, { p: [-0.265 + dx, 0.458, dz], r: [rx, 0, rz] });
    const swirl = Array.from({ length: 50 }, (_, i) => { const t = i / 49, a = t * TAU * 2.6, r = 0.12 * (1 - t) + 0.006; return [0.265 + Math.cos(a) * r, 0.455 + t * 0.165, Math.sin(a) * r]; });
    add(g, 'skin', sweep(swirl, (t) => 0.06 * (1 - t * 0.75), { seg: 100, radial: 14 }), 0xfffaf0);
    for (let i = 0; i < 9; i++) add(g, 'gloss', rbox(0.008, 0.026, 0.008, 0.004, 2), [0xff4d6d, 0x4fa8ff, 0xffc928][i % 3], { p: [0.265 + Math.sin(i * 2.4) * (0.098 - i * 0.008), 0.52 + i * 0.012, Math.cos(i * 2.4) * (0.098 - i * 0.008)], r: [i, i * 2, i * 3], soft: false });
    add(g, 'gloss', sweep([[-0.33, 0.33, -0.02], [-0.375, 0.6, -0.05], [-0.39, 0.67, -0.055], [-0.44, 0.69, -0.06], [-0.475, 0.65, -0.065]], 0.022, { seg: 60, radial: 16 }), (q, n, u, v) => (((u * 11 + v) % 1) < 0.5 ? 0xe5262f : 0xffffff));
  },

  pillow(g) {
    const puff = (cx, cy, cz, w, d, h, yaw, top, under, button) => {
      const c = Math.cos(yaw), s = Math.sin(yaw), at = (u, v, lift = 0) => {
        const a = u * 2 - 1, b = v * 2 - 1, x = a * w * (1 - 0.11 * (1 - b * b) * Math.abs(a) ** 3 + 0.02), z = b * d * (1 - 0.13 * (1 - a * a) * Math.abs(b) ** 3);
        return V(cx + x * c + z * s, cy + lift, cz - x * s + z * c);
      };
      const thick = (u, v) => { const a = u * 2 - 1, b = v * 2 - 1; return (h * Math.max(0, (1 - a ** 4) * (1 - b ** 4)) ** 0.55 + 0.018) * (1 - 0.3 * gauss(Math.hypot(a, b) / 0.16)); };
      add(g, 'felt', slab((u, v) => at(u, v), 36, 36, thick), (q) => blend(under, top, smooth(cy - h * 0.4, cy + h * 0.45, q.y)));
      const rim = [];
      for (let i = 0; i < 48; i++) { const t = (i / 48) * 4, k = t % 1, side = Math.floor(t); rim.push(at(...[[k, 0], [1, k], [1 - k, 1], [0, 1 - k]][side])); }
      add(g, 'vinyl', sweep(rim, 0.017, { seg: 140, radial: 10, closed: true }), button);
      add(g, 'vinyl', ball(0.042, 0.024, 0.042, null, 18, 12), button, { p: [cx, cy + h * 0.34, cz] });
      for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
        const p = at(u, v), out = V(p.x - cx, 0, p.z - cz).normalize();
        add(g, 'plush', ball(0.03, 0.03, 0.03, null, 12, 10), button, { p: [p.x + out.x * 0.022, p.y, p.z + out.z * 0.022] });
      }
    };
    puff(0, 0.17, 0, 0.5, 0.36, 0.3, 0, 0xc4dcff, 0x86a8e8, 0x5e7fd0);
    puff(0.025, 0.44, -0.01, 0.39, 0.28, 0.25, 0.14, 0xffffff, 0xd9dcf0, 0xffc04a);
    const zee = new THREE.Shape([[-0.5, 0.5], [0.5, 0.5], [0.5, 0.27], [-0.1, -0.27], [0.5, -0.27], [0.5, -0.5], [-0.5, -0.5], [-0.5, -0.27], [0.1, 0.27], [-0.5, 0.27]].map(([x, y]) => new THREE.Vector2(x, y)));
    for (const [x, y, k, t] of [[0.17, 0.7, 0.09, -0.15], [0.3, 0.83, 0.125, 0.1], [0.45, 1.0, 0.165, -0.08]])
      add(g, 'metal', plate(zee, 0.28, 0.08), 0xffcb3d, { p: [x, y, 0], r: [0, -0.25, t], s: k });
  },

  hug(g) {
    build.teddy(g, { hugging: true });
    add(g, 'gloss', plate(heartShape(0.37), 0.14, 0.062), (q) => blend(0xd8133c, 0xff5a7a, smooth(0.28, 0.56, q.y)), { p: [0, 0.44, 0.385] });
    add(g, 'glow', ball(0.026, 0.036, 0.01, null, 12, 8), 0xffffff, { p: [-0.09, 0.5, 0.458], r: [0, 0, -0.6] });
    for (const [x, y, k, t] of [[-0.36, 1.2, 0.11, 0.3], [0.4, 1.12, 0.08, -0.25]]) add(g, 'gloss', plate(heartShape(k), k * 0.45, k * 0.2), 0xff6286, { p: [x, y, 0.08], r: [0, 0, t] });
  },
};

// top: where a hat sits, face: [y, z] for face wear, back: [y, z] for back wear, neck: how high a cape is tied
export const PARTS = {
  teddy: { label: 'Teddy', slot: 'main', top: 1.135, face: { moustache: [0.68, 0.385], shades: [0.81, 0.34] }, back: [0.3, -0.3], neck: 0.72 },
  dino: { label: 'Dino', slot: 'main', top: 1.15, face: { moustache: [0.77, 0.505], shades: [0.95, 0.385] }, back: [0.4, -0.42], neck: 0.76 },
  robot: { label: 'Robot', slot: 'main', top: 1.09, face: { moustache: [0.69, 0.27], shades: [0.79, 0.285] }, back: [0.3, -0.27], neck: 0.7 },
  duck: { label: 'Duck', slot: 'main', top: 1.095, face: { moustache: [0.745, 0.5], shades: [0.81, 0.41] }, back: [0.35, -0.36], neck: 0.7 },
  pony: { label: 'Pony', slot: 'main', top: 1.17, face: { moustache: [0.77, 0.685], shades: [0.9, 0.615] }, back: [0.5, -0.12], neck: 0.74 },
  cactus: { label: 'Cactus', slot: 'main', top: 1.13, face: { moustache: [0.66, 0.235], shades: [0.72, 0.27] }, back: [0.45, -0.27], neck: 0.82 },
  toaster: { label: 'Toaster', slot: 'main', top: 0.985, face: { moustache: [0.3, 0.29], shades: [0.37, 0.335] }, back: [0.2, -0.3], neck: 0.72 },
  potato: { label: 'Potato', slot: 'main', top: 0.99, face: { moustache: [0.545, 0.345], shades: [0.63, 0.355] }, back: [0.3, -0.32], neck: 0.8 },
  fish: { label: 'Fish', slot: 'main', top: 0.8, face: { moustache: [0.32, 0.45], shades: [0.46, 0.425] }, back: [0.25, -0.22], neck: 0.72 },
  wheels: { label: 'Wheels', plural: true, slot: 'base', h: 0.33 },
  rocket: { label: 'Rocket', slot: 'base', h: 0.64 },
  spring: { label: 'Spring', slot: 'base', h: 0.56 },
  tentacles: { label: 'Tentacles', plural: true, slot: 'base', h: 0.42 },
  wings: { label: 'Wings', plural: true, slot: 'back' },
  cape: { label: 'Cape', slot: 'back' },
  crown: { label: 'Crown', slot: 'hat' },
  tophat: { label: 'Top hat', slot: 'hat' },
  moustache: { label: 'Moustache', slot: 'face' },
  shades: { label: 'Sunglasses', plural: true, slot: 'face' },
  socks: { label: 'Socks', plural: true, slot: 'main', top: 0.79, face: { moustache: [0.3, 0.2], shades: [0.4, 0.2] }, back: [0.2, -0.2], neck: 0.72 },
  cocoa: { label: 'Cocoa for two', slot: 'gift' },
  pillow: { label: 'A day off', slot: 'gift' },
  hug: { label: 'A hug', slot: 'gift' },
};
for (const id in PARTS) PARTS[id].id = id;
export const TOY_PARTS = Object.keys(PARTS).filter((k) => PARTS[k].slot !== 'gift' && k !== 'socks');

// face wear is built a little large, then fitted: [scale, the height it shrinks towards]
const FIT = { moustache: [0.86, 0.128], shades: [0.85, 0.14] };
// parts that are worn take no ground shadow: they never stand on the floor by themselves
const WORN = new Set(['back', 'hat', 'face']);

export function makePart(id) {
  const g = new THREE.Group();
  build[id](g);
  // eyes are built as little groups; lift their pieces into the model so they are merged with the rest
  g.updateMatrixWorld(true);
  for (const child of [...g.children]) if (child.isGroup) { for (const m of [...child.children]) { m.geometry.applyMatrix4(child.matrixWorld); g.add(m); } child.removeFromParent(); }
  if (FIT[id]) {
    const [k, y] = FIT[id];
    for (const m of g.children) m.geometry.translate(0, -y, 0).scale(k, k, k).translate(0, y, 0);
  }
  shade(g, { ground: WORN.has(PARTS[id].slot) ? 0 : 0.26 });
  g.name = id;
  return g;
}

// Where each chosen part sits on the bench once the toy is put together.
export function layout(ids) {
  const main = ids.map((i) => PARTS[i]).find((p) => p.slot === 'main' || p.slot === 'gift');
  const base = ids.map((i) => PARTS[i]).find((p) => p.slot === 'base');
  const y0 = base ? base.h : 0;
  const out = {};
  for (const id of ids) {
    const p = PARTS[id];
    if (p.slot === 'base') out[id] = [0, 0, 0];
    else if (p.slot === 'main' || p.slot === 'gift') out[id] = [0, y0, 0];
    else if (!main) out[id] = [0, y0 + (p.slot === 'back' ? 0.1 : 0.45), p.slot === 'back' ? -0.3 : 0.1];
    else if (p.slot === 'hat') out[id] = [0, y0 + main.top, main.id === 'pony' ? 0.34 : main.id === 'duck' ? 0.1 : main.id === 'dino' ? 0.07 : 0];
    else if (p.slot === 'face') out[id] = [0, y0 + main.face[id][0], main.face[id][1]];
    else out[id] = [0, y0 + (id === 'cape' ? main.neck - 0.7 : main.back[0]), main.back[1]];
  }
  return out;
}
