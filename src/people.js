// The elf, Santa and the lady with the cookies. Each returns the handles the animation in scene.js moves: head, arms, eyes, mouth,
// and the soft bits that swing on springs: hat, bobble, ears, beard.
import * as THREE from 'three/webgpu';
import { V, TAU, add, ball, lathe, sweep, surface, slab, rbox, ring, plate, warp, eye, paint, material, blend, noise, smooth, gauss, lerp, seeded, shade, heartShape } from './kit.js';

const line = (g, points, r, colour, kind = 'matte') => add(g, kind, sweep(points, r, { seg: points.length * 8, radial: 8 }), colour, { soft: false });
const blush = (g, x, y, z, turn, colour, w = 0.07, h = 0.042) => add(g, 'skin', ball(w, h, 0.012, null, 20, 12), colour, { p: [x, y, z], r: [0, turn, 0], soft: false });
// a little curl of hair or beard
function curl(g, [x, y, z], r, colour, turn = 1, kind = 'plush') {
  const pts = Array.from({ length: 12 }, (_, i) => {
    const t = i / 11, a = t * TAU * 1.25 * turn + Math.PI / 2, k = r * (1 - t * 0.62);
    return [x + Math.cos(a) * k, y + Math.sin(a) * k - r, z + t * r * 0.5];
  });
  return add(g, kind, sweep(pts, (t) => r * 0.5 * (1 - t) + r * 0.2, { seg: 20, radial: 8 }), colour);
}
// give some of a model's meshes a pivot of their own (after the shading is baked, so they keep it)
function joint(parent, meshes, pivot) {
  const g = new THREE.Group();
  g.position.set(...pivot);
  for (const m of meshes) { m.geometry.translate(-pivot[0], -pivot[1], -pivot[2]); g.add(m); }
  parent.add(g);
  return g;
}

export function makeElf() {
  const root = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group();
  const GREEN = 0x35a552, LEAF = 0x57c468, FOREST = 0x1f7a3c, RED = 0xdb3340, WHITE = 0xfff8ea, GOLD = 0xffc631, SKIN = 0xf7c59a, HAIR = 0xb4561f;
  const tunic = (q) => blend(FOREST, GREEN, smooth(0.45, 1.1, q.y));

  // striped stockings and curled boots with bells
  for (const s of [-1, 1]) {
    add(body, 'felt', sweep([[s * 0.17, 0.12, 0], [s * 0.16, 0.36, 0], [s * 0.15, 0.6, 0]], () => 0.103, { seg: 44, radial: 22 }), (q) => (((q.y * 9.5) % 1) < 0.5 ? RED : WHITE));
    add(body, 'vinyl', sweep([[s * 0.17, 0.085, -0.05], [s * 0.18, 0.08, 0.14], [s * 0.19, 0.105, 0.29], [s * 0.195, 0.2, 0.37], [s * 0.195, 0.285, 0.32]], (t) => 0.135 * (1 - t) ** 0.55 + 0.022, { seg: 34, radial: 20 }), 0x8a4a22);
    add(body, 'felt', ring(0.108, 0.034, TAU, 30, 10), RED, { p: [s * 0.17, 0.185, -0.005], r: [Math.PI / 2, 0, 0] });
    add(body, 'metal', ball(0.047, 0.047, 0.047, null, 18, 12), GOLD, { p: [s * 0.195, 0.305, 0.315] });
  }
  // tunic with a zigzag hem
  const hem = (a) => Math.abs((((a / TAU) * 10 + 10) % 1) * 2 - 1);
  const coat = lathe([[0.455, 0.47], [0.425, 0.56], [0.36, 0.72], [0.315, 0.93], [0.305, 1.12], [0.27, 1.3], [0.18, 1.43], [0.001, 1.47]], 80);
  warp(coat, (q) => { const k = 1 - smooth(0.47, 0.66, q.y); q.y -= k * 0.11 * (1 - hem(Math.atan2(q.x, q.z))); });
  add(body, 'felt', coat, tunic, { side: THREE.DoubleSide });
  const edge = Array.from({ length: 81 }, (_, i) => { const a = (i / 80) * TAU, y = 0.47 - 0.11 * (1 - hem(a)); return [Math.sin(a) * 0.462, y, Math.cos(a) * 0.462]; });
  add(body, 'metal', sweep(edge.slice(0, 80), 0.017, { seg: 240, radial: 8, closed: true }), GOLD);
  // belt, buckle, buttons
  add(body, 'matte', lathe([[0.355, 0.685], [0.375, 0.7], [0.372, 0.765], [0.342, 0.782]], 56, { hard: true }), 0x5c3018);
  add(body, 'metal', ring(0.072, 0.02, TAU, 4, 8), GOLD, { p: [0, 0.732, 0.385], r: [0, 0, Math.PI / 4], s: [1.2, 1, 1] });
  add(body, 'metal', rbox(0.016, 0.09, 0.02, 0.008), GOLD, { p: [0.008, 0.732, 0.39] });
  for (const [y, z] of [[0.9, 0.325], [1.04, 0.31], [1.18, 0.29]]) add(body, 'metal', ball(0.033, 0.033, 0.022, null, 16, 10), GOLD, { p: [0, y, z] });
  // collar with points and little bells
  const collar = (u, v) => {
    const a = u * TAU, k = Math.abs(((u * 8) % 1) * 2 - 1), r = lerp(0.14, 0.385 - 0.1 * k ** 1.4, v);
    return V(Math.sin(a) * r, 1.44 - 0.14 * v * v - 0.02 * v, Math.cos(a) * r * 0.9);
  };
  add(body, 'felt', surface(collar, 128, 8), RED, { side: THREE.DoubleSide, soft: false });
  for (let i = 0; i < 8; i++) { const p = collar((i + 0.5) / 8, 1); add(body, 'metal', ball(0.029, 0.029, 0.029, null, 12, 10), GOLD, { p: [p.x, p.y - 0.015, p.z] }); }

  // head
  add(head, 'skin', ball(0.415, 0.385, 0.37, (p, d) => { p.x *= 1 + 0.07 * gauss((d.y + 0.38) / 0.34) - 0.05 * smooth(0.5, 1, -d.y); p.z *= 1 + 0.02 * smooth(0, 1, -d.y); }, 56, 40), (q) => blend(SKIN, 0xf2ab85, smooth(0.05, -0.38, q.y) * 0.45));
  const earMeshes = [];
  for (const s of [-1, 1]) {
    const ear = (grow, lift) => (u, v) => {
      const wide = 0.115 * grow * (1 - u ** 1.7) + 0.004, w = (v - 0.5) * 2 * wide;
      return V(s * (0.36 + u * 0.33 * grow), 0.0 + u * u * 0.2 + w, -0.02 - u * 0.07 + lift + Math.abs(v - 0.5) * 0.07 * (1 - u));
    };
    earMeshes.push([
      add(head, 'skin', slab(ear(1, 0), 18, 14, (u) => 0.05 * (1 - u * 0.75) + 0.006), SKIN),
      add(head, 'skin', slab(ear(0.74, 0.044), 14, 10, () => 0.012), 0xf08670, { soft: false }),
    ]);
    line(head, [[s * 0.072, 0.2, 0.362], [s * 0.148, 0.232, 0.348], [s * 0.228, 0.2, 0.31]], 0.015, 0x8a3c14);
    blush(head, s * 0.252, -0.095, 0.272, s * 0.72, 0xfa8d7c);
    for (const [dx, dy] of [[0, 0], [0.04, 0.012], [0.02, -0.022]]) add(head, 'matte', ball(0.007, 0.007, 0.004, null, 8, 6), 0xc9794c, { p: [s * (0.235 + dx), -0.055 + dy, 0.3 - dx * 0.6], r: [0, s * 0.72, 0], soft: false });
  }
  add(head, 'skin', ball(0.062, 0.056, 0.062, null, 22, 16), 0xf5a882, { p: [0, -0.068, 0.375] });
  const eyes = [-1, 1].map((s) => eye(head, 0.087, [s * 0.138, 0.042, 0.33], { white: true, iris: 0x2f9a4c, turn: s * 0.2 }));
  // open mouth (scaled by the animation) and smile
  const mouth = new THREE.Mesh(paint(ball(0.5, 0.5, 0.5), 0x7a1f30), material('matte'));
  const tongue = new THREE.Mesh(paint(ball(0.3, 0.24, 0.3), 0xf2707c), material('skin'));
  tongue.position.set(0, -0.2, 0.26);
  mouth.add(tongue);
  mouth.scale.set(0.17, 0.06, 0.06);
  mouth.position.set(0, -0.19, 0.34);
  head.add(mouth);
  const smile = new THREE.Mesh(paint(sweep([[-0.115, -0.145, 0.345], [-0.065, -0.195, 0.362], [0, -0.212, 0.368], [0.065, -0.195, 0.362], [0.115, -0.145, 0.345]], (t) => 0.006 + 0.012 * Math.sin(t * Math.PI), { seg: 36, radial: 8 }), 0x8a2436), material('matte'));
  head.add(smile);
  // hair peeking out from under the hat
  for (const [x, y, z, r, t] of [[-0.27, 0.24, 0.27, 0.075, -1], [-0.17, 0.268, 0.318, 0.07, 1], [-0.06, 0.272, 0.34, 0.058, -1], [0.27, 0.24, 0.27, 0.075, 1], [0.2, 0.265, 0.315, 0.055, -1], [-0.37, 0.17, 0.12, 0.085, -1], [0.37, 0.17, 0.12, 0.085, 1], [-0.4, 0.08, -0.04, 0.08, 1], [0.4, 0.08, -0.04, 0.08, -1]])
    curl(head, [x, y, z], r, HAIR, t, 'vinyl');
  add(head, 'vinyl', ball(0.395, 0.3, 0.33, null, 36, 24), HAIR, { p: [0, 0.04, -0.075] });
  // floppy hat with a fur band, a bobble and holly
  const top = [[0, 0.2, -0.02], [0, 0.5, -0.05], [0.04, 0.76, -0.09], [0.22, 0.91, -0.1], [0.44, 0.86, -0.09], [0.55, 0.68, -0.07]];
  const hatMeshes = [add(head, 'felt', sweep(top, (t) => [0.37 * (1 - t) ** 0.92 + 0.028, 0.34 * (1 - t) ** 0.92 + 0.028], { seg: 54, radial: 40, caps: [0.12, 1], up: [1, 0, 0] }), (q) => blend(FOREST, LEAF, smooth(0.25, 0.85, q.y)))];
  const band = Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * TAU; return [Math.sin(a) * 0.378, 0.235 + Math.cos(a) * 0.03, Math.cos(a) * 0.35 - 0.012]; });
  hatMeshes.push(add(head, 'plush', sweep(band, () => 0.062, { seg: 96, radial: 18, closed: true }), WHITE));
  const tip = add(head, 'plush', ball(0.105, 0.105, 0.105, (p, d) => p.multiplyScalar(1 + 0.16 * (noise(d.x * 5, d.y * 5, d.z * 5) - 0.5)), 32, 24), WHITE, { p: [0.565, 0.6, -0.06] });
  const leaf = heartShape(0.13);
  for (const turn of [0.85, -0.85]) hatMeshes.push(add(head, 'vinyl', plate(leaf, 0.026, 0.01), 0x1f8a46, { p: [-0.21 - Math.sin(turn) * 0.05, 0.262 + Math.cos(turn) * 0.01, 0.335], r: [0, -0.55, turn], s: [0.7, 1.15, 1] }));
  for (const [dx, dy] of [[0, 0.012], [0.04, -0.012], [-0.005, -0.035]]) hatMeshes.push(add(head, 'gloss', ball(0.027, 0.027, 0.027, null, 14, 10), 0xef2233, { p: [-0.21 + dx, 0.26 + dy, 0.358] }));
  // what is under the costume: her own hair, parted at the side, and round ears (hidden until the hat comes off)
  const own = new THREE.Group();
  add(own, 'vinyl', ball(0.44, 0.4, 0.41, (p, d) => {
    const face = smooth(0.15, 0.62, d.z) * smooth(1, 0.35, Math.abs(d.x)), line = 0.17 + 0.09 * smooth(-0.5, 0.35, d.x);   // the hairline sweeps to one side
    if (p.y < line) p.y += (line - p.y) * face;
    p.z -= 0.05 * face * smooth(0.5, 0, d.y);
    p.multiplyScalar(1 + 0.012 * Math.sin(Math.atan2(d.x + 0.35, d.y + 0.2) * 26));
  }, 64, 44), (q) => blend(0x8f3f14, 0xc8662a, smooth(0, 0.42, q.y)), { p: [0, 0.055, -0.05] });
  for (const s of [-1, 1]) {
    add(own, 'skin', ball(0.05, 0.085, 0.045, null, 20, 14), SKIN, { p: [s * 0.425, -0.02, 0.02], r: [0, s * 0.3, s * -0.12] });
    add(own, 'vinyl', sweep([[s * 0.4, 0.14, 0.12], [s * 0.445, -0.06, 0.05], [s * 0.41, -0.27, -0.02], [s * 0.35, -0.42, -0.02], [s * 0.38, -0.52, 0.03]], (t) => 0.085 * Math.sin(Math.PI * (0.22 + t * 0.72)) + 0.012, { seg: 30, radial: 16 }), (q) => blend(0x8f3f14, 0xb95a22, smooth(-0.5, 0.1, q.y)));
  }
  own.visible = false;
  head.position.y = 1.72;

  // arms hang from the shoulders
  const arms = [-1, 1].map((s) => {
    const a = new THREE.Group();
    add(a, 'felt', sweep([[s * -0.01, 0.0, 0], [s * 0.04, -0.17, 0.0], [s * 0.035, -0.34, 0.02]], (t) => 0.112 - 0.028 * t + 0.012 * gauss((t - 1) / 0.18), { seg: 24, radial: 24 }), GREEN);
    add(a, 'plush', ring(0.084, 0.034, TAU, 30, 12), WHITE, { p: [s * 0.035, -0.355, 0.022], r: [Math.PI / 2, 0, 0] });
    add(a, 'felt', ball(0.098, 0.118, 0.08, (p, d) => { p.x *= 1 - 0.18 * smooth(0, 1, d.y); }, 30, 22), RED, { p: [s * 0.035, -0.47, 0.025] });
    add(a, 'felt', sweep([[s * -0.02, -0.43, 0.05], [s * -0.07, -0.45, 0.08], [s * -0.08, -0.5, 0.095]], (t) => 0.042 - 0.008 * t, { seg: 12, radial: 14 }), RED);
    a.position.set(0.34 * s, 1.28, 0.08);
    body.add(a);
    return a;
  });
  shade(body, { y0: 0, height: 0.5, ground: 0.2 });
  arms.forEach((a) => shade(a, { ground: 0 }));
  shade(head, { ground: 0, amount: 0.4 });
  const bobble = joint(head, [tip], [0.54, 0.68, -0.065]), hat = joint(head, hatMeshes, [0, 0.24, -0.02]);
  bobble.position.sub(hat.position);
  hat.add(bobble);
  const ears = earMeshes.map((m, i) => joint(head, m, [(i ? 1 : -1) * 0.36, 0, -0.02]));
  shade(own, { ground: 0, amount: 0.3 });
  head.add(own);
  root.add(body, head);
  return { root, body, head, arms, mouth, smile, eyes, hat, bobble, ears, own, joints: [hat, bobble, ...ears, own], mood: 'idle', t: 0 };
}

export function makeSanta() {
  const root = new THREE.Group(), RED = 0xd4202f, DEEP = 0x9a1021, WHITE = 0xfffaf2, BLUSH = 0xf4706a, SKIN = 0xf6c19a, BLACK = 0x2b2433, GOLD = 0xffc631;
  const velvet = (q) => blend(DEEP, RED, smooth(0.25, 1.3, q.y));
  add(root, 'felt', lathe([[0.001, 0.2], [0.42, 0.2], [0.66, 0.34], [0.8, 0.72], [0.8, 0.98], [0.71, 1.38], [0.52, 1.68], [0.3, 1.84], [0.001, 1.9]], 72), velvet, { s: [1, 1, 0.88] });
  // fur down the front and round the hem
  add(root, 'plush', sweep([[0, 1.72, 0.37], [0, 1.45, 0.592], [0, 1.15, 0.685], [0, 0.9, 0.715], [0, 0.62, 0.68], [0, 0.34, 0.585]], () => 0.08, { seg: 50, radial: 18 }), WHITE);
  add(root, 'plush', ring(0.665, 0.09, TAU, 80, 16), WHITE, { p: [0, 0.335, 0], r: [Math.PI / 2, 0, 0], s: [1, 0.88, 1] });
  // belt and buckle
  add(root, 'vinyl', lathe([[0.795, 0.815], [0.828, 0.835], [0.828, 0.985], [0.79, 1.005]], 72, { hard: true }), BLACK, { s: [1, 1, 0.89] });
  add(root, 'metal', rbox(0.34, 0.26, 0.07, 0.03), GOLD, { p: [0, 0.91, 0.756] });
  add(root, 'vinyl', rbox(0.23, 0.155, 0.03, 0.012), BLACK, { p: [0, 0.91, 0.787] });
  add(root, 'metal', rbox(0.028, 0.17, 0.03, 0.012), GOLD, { p: [0.02, 0.91, 0.808] });
  for (const s of [-1, 1]) {
    add(root, 'vinyl', sweep([[s * 0.34, 0.16, 0.14], [s * 0.36, 0.15, 0.42], [s * 0.37, 0.14, 0.6]], (t) => 0.175 - 0.035 * t, { seg: 20, radial: 24 }), BLACK);
    add(root, 'plush', ring(0.165, 0.062, TAU, 36, 12), WHITE, { p: [s * 0.34, 0.27, 0.2], r: [Math.PI / 2, 0, 0] });
    for (const y of [1.3, 1.52]) add(root, 'metal', ball(0.04, 0.04, 0.028, null, 16, 10), GOLD, { p: [s * 0.15, y, y > 1.4 ? 0.585 : 0.67] });
  }

  const head = new THREE.Group();
  add(head, 'skin', ball(0.43, 0.405, 0.4, null, 48, 34), (q) => blend(SKIN, 0xf09a80, smooth(0.1, -0.2, q.y) * 0.4));
  // beard: a soft bib with curls all over it
  const beardMeshes = [add(head, 'plush', ball(0.44, 0.43, 0.23, (p, d) => {
    p.multiplyScalar(1 + 0.2 * (noise(d.x * 4 + 2, d.y * 4, d.z * 4) - 0.5));
    if (d.y > 0.35) p.y -= (d.y - 0.35) * 0.2;
    p.x *= 1 - 0.32 * smooth(0.2, 1, -d.y);
    p.z += 0.27 * smooth(0.25, -0.9, d.y);
  }, 56, 40), (q) => blend(0xd9dcea, WHITE, smooth(-0.85, -0.25, q.y)), { p: [0, -0.42, 0.24] })];
  const R = seeded(11);
  for (const [y, n, w, z] of [[-0.29, 6, 0.34, 0.44], [-0.43, 6, 0.34, 0.54], [-0.57, 5, 0.27, 0.63], [-0.7, 3, 0.15, 0.69], [-0.79, 1, 0, 0.7]])
    for (let i = 0; i < n; i++) {
      const x = n > 1 ? (i / (n - 1) - 0.5) * 2 * w : 0;
      beardMeshes.push(curl(head, [x + R(-0.02, 0.02), y + R(-0.02, 0.02), z - Math.abs(x) * 0.22], R(0.06, 0.078), WHITE, x < 0 ? -1 : 1));
    }
  for (const s of [-1, 1]) {
    // side whiskers, moustache, brows, spectacles
    for (const [x, y, z, r] of [[0.37, -0.08, 0.16, 0.1], [0.4, -0.22, 0.1, 0.1], [0.36, -0.36, 0.14, 0.095], [0.41, 0.07, -0.04, 0.085], [0.4, -0.06, -0.14, 0.095], [0.3, -0.2, -0.24, 0.095]]) curl(head, [s * x, y, z], r, WHITE, s);
    add(head, 'plush', sweep([[s * 0.015, -0.135, 0.44], [s * 0.13, -0.17, 0.47], [s * 0.27, -0.185, 0.41], [s * 0.37, -0.13, 0.31], [s * 0.39, -0.07, 0.27]], (t) => 0.082 * (1 - t) ** 0.6 + 0.014, { seg: 34, radial: 16 }), WHITE);
    add(head, 'plush', sweep([[s * 0.055, 0.215, 0.38], [s * 0.16, 0.252, 0.368], [s * 0.265, 0.205, 0.31]], (t) => 0.018 + 0.026 * Math.sin(Math.PI * (0.15 + t * 0.75)), { seg: 18, radial: 12 }), WHITE);
    blush(head, s * 0.262, -0.035, 0.305, s * 0.7, BLUSH, 0.085, 0.052);
    add(head, 'metal', ring(0.108, 0.011, TAU, 44, 8), GOLD, { p: [s * 0.152, 0.07, 0.447], r: [0, s * 0.2, 0] });
    line(head, [[s * 0.255, 0.085, 0.425], [s * 0.36, 0.1, 0.27], [s * 0.425, 0.08, 0.08]], 0.009, GOLD, 'metal');
  }
  line(head, [[-0.045, 0.09, 0.462], [0, 0.115, 0.474], [0.045, 0.09, 0.462]], 0.01, GOLD, 'metal');
  add(head, 'matte', ball(0.065, 0.03, 0.035, null, 16, 10), 0x8a2436, { p: [0, -0.215, 0.425] });
  add(head, 'skin', ball(0.092, 0.082, 0.09, null, 28, 20), 0xf08f78, { p: [0, -0.05, 0.43] });
  const eyes = [-1, 1].map((s) => eye(head, 0.066, [s * 0.14, 0.075, 0.362], { white: true, iris: 0x2f7fd0, turn: s * 0.2 }));
  // hat
  const top = [[0, 0.2, -0.04], [0, 0.55, -0.08], [0.08, 0.82, -0.14], [0.32, 0.92, -0.15], [0.54, 0.78, -0.12], [0.63, 0.55, -0.08]];
  add(head, 'felt', sweep(top, (t) => [0.4 * (1 - t) ** 0.85 + 0.035, 0.37 * (1 - t) ** 0.85 + 0.035], { seg: 54, radial: 40, caps: [0.12, 1], up: [1, 0, 0] }), (q) => blend(DEEP, RED, smooth(0.25, 0.8, q.y)));
  const band = Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * TAU; return [Math.sin(a) * 0.4, 0.25 + Math.cos(a) * 0.035, Math.cos(a) * 0.376 - 0.025]; });
  add(head, 'plush', sweep(band, () => 0.085, { seg: 96, radial: 20, closed: true }), WHITE);
  const tip = add(head, 'plush', ball(0.135, 0.135, 0.135, (p, d) => p.multiplyScalar(1 + 0.16 * (noise(d.x * 5, d.y * 5, d.z * 5) - 0.5)), 32, 24), WHITE, { p: [0.65, 0.47, -0.07] });
  head.position.y = 2.08;
  root.add(head);

  const arms = [-1, 1].map((s) => {
    const a = new THREE.Group();
    add(a, 'felt', sweep([[s * -0.06, 0.02, -0.02], [s * 0.07, -0.25, 0.0], [s * 0.08, -0.5, 0.03]], (t) => 0.2 - 0.05 * t + 0.015 * gauss((t - 1) / 0.2), { seg: 26, radial: 28 }), RED);
    add(a, 'plush', ring(0.145, 0.066, TAU, 40, 14), WHITE, { p: [s * 0.08, -0.53, 0.032], r: [Math.PI / 2, 0, 0] });
    add(a, 'vinyl', ball(0.155, 0.175, 0.125, null, 32, 24), 0x1f5c3c, { p: [s * 0.08, -0.7, 0.04] });
    add(a, 'vinyl', sweep([[s * -0.01, -0.63, 0.08], [s * -0.08, -0.66, 0.13], [s * -0.09, -0.74, 0.15]], (t) => 0.065 - 0.012 * t, { seg: 12, radial: 16 }), 0x1f5c3c);
    a.position.set(0.68 * s, 1.5, 0.15);
    root.add(a);
    return a;
  });
  shade(root, { height: 0.5, ground: 0.22 });
  arms.forEach((a) => shade(a, { ground: 0 }));
  shade(head, { ground: 0, amount: 0.32 });
  const beard = joint(head, beardMeshes, [0, -0.2, 0.3]), bobble = joint(head, [tip], [0.63, 0.57, -0.08]);
  return { root, head, arms, eyes, beard, bobble, joints: [beard, bobble], mood: 'idle' };
}

/** The lady with the cookies: a plum dress, an apron, a shawl and silver hair in a bun. */
export function makeRuth() {
  const root = new THREE.Group(), PLUM = 0x7a3b6b, DEEP = 0x542248, CREAM = 0xfff2dc, SKIN = 0xf3c3a0, SILVER = 0xe4e4ee, ASH = 0xb9bccd, GOLD = 0xffc631, HOLLY = 0x2f8f4e, RED = 0xd4283a;
  add(root, 'felt', lathe([[0.001, 0.02], [0.5, 0.02], [0.53, 0.07], [0.47, 0.4], [0.38, 0.78], [0.34, 1.0], [0.37, 1.22], [0.31, 1.42], [0.17, 1.52], [0.001, 1.54]], 64), (q) => blend(DEEP, PLUM, smooth(0.05, 1.2, q.y)), { s: [1, 1, 0.86] });
  add(root, 'plush', ring(0.515, 0.045, TAU, 64, 12), CREAM, { p: [0, 0.07, 0], r: [Math.PI / 2, 0, 0], s: [1, 0.86, 1] });
  // apron: a bib and a skirt that follow the dress, with a scalloped hem
  const front = (y) => (y > 1 ? lerp(0.34, 0.375, smooth(1, 1.22, y)) : y > 0.78 ? lerp(0.38, 0.34, (y - 0.78) / 0.22) : lerp(0.53, 0.38, (y - 0.07) / 0.71));
  const cloth = (top, low, wide, scallop) => (u, v) => {
    const y = lerp(top, low + (scallop ? 0.03 * Math.abs(Math.sin(u * Math.PI * 5)) : 0), v), a = (u - 0.5) * wide(v), r = front(y) + 0.022;
    return V(Math.sin(a) * r, y, Math.cos(a) * r * 0.86);
  };
  add(root, 'felt', surface(cloth(0.98, 0.22, (v) => 1.7 + v * 0.35, true), 40, 14), CREAM, { side: THREE.DoubleSide, soft: false });
  add(root, 'felt', surface(cloth(1.34, 0.98, () => 0.95), 16, 8), CREAM, { side: THREE.DoubleSide, soft: false });
  add(root, 'felt', ring(0.352, 0.026, TAU, 56, 10), HOLLY, { p: [0, 0.985, 0], r: [Math.PI / 2, 0, 0], s: [1, 0.88, 1.2] });
  for (const s of [-1, 1]) add(root, 'vinyl', ball(0.052, 0.024, 0.012, null, 16, 10), HOLLY, { p: [s * 0.05, 1.17, 0.345], r: [0, 0, s * 0.5], soft: false });
  for (const [x, y] of [[0, 1.165], [-0.022, 1.135], [0.022, 1.135]]) add(root, 'gloss', ball(0.02, 0.02, 0.02, null, 12, 8), RED, { p: [x, y, 0.352] });
  // a shawl round the shoulders, pinned with a brooch
  const shawl = (u, v) => {
    const a = (u - 0.5) * TAU * 0.94 + Math.PI, r = lerp(0.17, 0.43, v), dip = 0.13 * v * v + 0.09 * v * Math.max(0, Math.cos(a));
    return V(Math.sin(a) * r * 1.04, 1.545 - 0.17 * v - dip, Math.cos(a) * r * 0.86);
  };
  add(root, 'plush', surface(shawl, 80, 12), (q) => blend(0xb52a3e, 0xe2525c, smooth(1.2, 1.5, q.y)), { side: THREE.DoubleSide, soft: false });
  add(root, 'metal', ball(0.045, 0.045, 0.02, null, 18, 12), GOLD, { p: [0, 1.4, 0.35] });
  for (const s of [-1, 1]) add(root, 'vinyl', ball(0.11, 0.075, 0.16, null, 24, 16), 0x4a2430, { p: [s * 0.17, 0.04, 0.34] });

  const head = new THREE.Group();
  add(head, 'skin', ball(0.335, 0.325, 0.315, (p, d) => { p.x *= 1 + 0.07 * gauss((d.y + 0.4) / 0.35); }, 48, 34), (q) => blend(SKIN, 0xee9f86, smooth(0.05, -0.32, q.y) * 0.35));
  add(head, 'vinyl', ball(0.36, 0.335, 0.335, (p, d) => {   // hair swept back from a middle parting
    const face = smooth(0.1, 0.6, d.z) * smooth(1, 0.4, Math.abs(d.x)), line = 0.25 - 0.16 * Math.abs(d.x);
    if (p.y < line) p.y += (line - p.y) * face;
    p.z -= 0.05 * face * smooth(0.5, 0, d.y);
    p.multiplyScalar(1 + 0.012 * Math.sin(Math.atan2(d.x, d.z + 0.4) * 24));
  }, 60, 42), (q) => blend(ASH, SILVER, smooth(-0.1, 0.3, q.y)), { p: [0, 0.04, -0.055] });
  add(head, 'vinyl', ball(0.165, 0.145, 0.165, (p, d) => p.multiplyScalar(1 + 0.05 * Math.sin(Math.atan2(d.z, d.x) * 3 + d.y * 9)), 36, 26), (q) => blend(ASH, SILVER, smooth(0.32, 0.5, q.y)), { p: [0, 0.445, -0.08] });
  add(head, 'gloss', ring(0.105, 0.022, TAU, 30, 10), RED, { p: [0, 0.345, -0.075], r: [Math.PI / 2, 0, 0] });
  for (const s of [-1, 1]) {
    curl(head, [s * 0.315, 0.05, 0.1], 0.06, SILVER, s, 'vinyl');
    add(head, 'skin', ball(0.04, 0.066, 0.036, null, 18, 12), SKIN, { p: [s * 0.342, -0.02, 0.0] });
    add(head, 'metal', ball(0.018, 0.018, 0.018, null, 12, 8), GOLD, { p: [s * 0.35, -0.1, 0.01] });
    line(head, [[s * 0.06, 0.155, 0.295], [s * 0.125, 0.178, 0.28], [s * 0.19, 0.155, 0.25]], 0.011, ASH);
    blush(head, s * 0.205, -0.085, 0.24, s * 0.7, 0xf08678, 0.062, 0.038);
    add(head, 'metal', ring(0.085, 0.009, TAU, 40, 8), GOLD, { p: [s * 0.118, 0.035, 0.335], r: [0, s * 0.18, 0] });
    line(head, [[s * 0.2, 0.05, 0.318], [s * 0.29, 0.06, 0.19], [s * 0.335, 0.04, 0.04]], 0.007, GOLD, 'metal');
  }
  line(head, [[-0.034, 0.05, 0.348], [0, 0.066, 0.356], [0.034, 0.05, 0.348]], 0.008, GOLD, 'metal');
  add(head, 'skin', ball(0.045, 0.042, 0.045, null, 20, 14), 0xef9f86, { p: [0, -0.055, 0.322] });
  line(head, [[-0.085, -0.135, 0.29], [-0.045, -0.165, 0.303], [0, -0.175, 0.307], [0.045, -0.165, 0.303], [0.085, -0.135, 0.29]], 0.011, 0xa8354a);
  const eyes = [-1, 1].map((s) => eye(head, 0.052, [s * 0.112, 0.035, 0.285], { white: true, iris: 0x4f7fa8, turn: s * 0.2 }));
  head.position.y = 1.8;
  root.add(head);

  const arms = [-1, 1].map((s) => {
    const a = new THREE.Group();
    add(a, 'felt', sweep([[s * -0.02, 0.01, 0], [s * 0.05, -0.19, 0.01], [s * 0.05, -0.38, 0.04]], (t) => 0.105 - 0.022 * t, { seg: 22, radial: 22 }), PLUM);
    add(a, 'plush', ring(0.078, 0.028, TAU, 28, 10), CREAM, { p: [s * 0.05, -0.39, 0.042], r: [Math.PI / 2, 0, 0] });
    add(a, 'skin', ball(0.07, 0.088, 0.06, null, 24, 18), SKIN, { p: [s * 0.05, -0.48, 0.05] });
    a.position.set(0.31 * s, 1.36, 0.03);
    root.add(a);
    return a;
  });
  shade(root, { height: 0.5, ground: 0.2 });
  arms.forEach((a) => shade(a, { ground: 0 }));
  shade(head, { ground: 0, amount: 0.32 });
  return { root, head, arms, eyes, joints: [] };
}
