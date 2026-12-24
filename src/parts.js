// Every toy part in the game. Models are built from primitives, no asset files.
// slot: main = the toy itself, base = goes under it, hat / face / back = worn by it.
import * as THREE from 'three/webgpu';
import { normalView, positionViewDirection, materialColor, materialEmissive } from 'three/tsl';

const rim = normalView.dot(positionViewDirection).saturate().oneMinus().pow(3).mul(0.55);
const mats = new Map();
export function mat(color, o = {}) {
  const key = color + JSON.stringify(o);
  if (!mats.has(key)) {
    const m = new THREE.MeshStandardNodeMaterial({ color, roughness: 0.5, metalness: 0, ...o });
    m.emissiveNode = materialEmissive.add(materialColor.add(0.06).mul(rim));   // soft plastic edge light
    mats.set(key, m);
  }
  return mats.get(key);
}

const geos = new Map();
function geo(key, make) {
  if (!geos.has(key)) geos.set(key, make());
  return geos.get(key);
}
const G = {
  ball: () => geo('ball', () => new THREE.SphereGeometry(0.5, 24, 18)),
  box: () => geo('box', () => new THREE.BoxGeometry(1, 1, 1)),
  cyl: () => geo('cyl', () => new THREE.CylinderGeometry(0.5, 0.5, 1, 24)),
  cone: () => geo('cone', () => new THREE.ConeGeometry(0.5, 1, 20)),
  cap: () => geo('cap', () => new THREE.CapsuleGeometry(0.5, 1, 8, 20)),
  ring: () => geo('ring', () => new THREE.TorusGeometry(0.5, 0.1, 12, 28)),
};

// add(group, shape, color, position, scale, rotation, material options)
export function add(g, shape, color, p, s = 1, r = [0, 0, 0], o) {
  const m = new THREE.Mesh(shape.isBufferGeometry ? shape : G[shape](), mat(color, o));
  m.position.set(...p);
  if (typeof s === 'number') m.scale.setScalar(s); else m.scale.set(...s);
  m.rotation.set(...r);
  m.castShadow = true;
  m.receiveShadow = true;
  g.add(m);
  return m;
}
const eyes = (g, y, z, gap = 0.13, size = 0.09) => {
  for (const s of [-1, 1]) {
    add(g, 'ball', 0x1b1420, [gap * s, y, z], size, [0, 0, 0], { roughness: 0.2 });
    add(g, 'ball', 0xffffff, [gap * s + 0.015, y + 0.02, z + size * 0.42], size * 0.32);
  }
};

const build = {
  teddy(g) {
    const c = 0xb9773f, l = 0xe9c08f;
    add(g, 'ball', c, [0, 0.36, 0], [0.72, 0.7, 0.62]);
    add(g, 'ball', l, [0, 0.35, 0.2], [0.44, 0.44, 0.3]);
    add(g, 'ball', c, [0, 0.88, 0], [0.64, 0.58, 0.56]);
    add(g, 'ball', l, [0, 0.8, 0.24], [0.27, 0.2, 0.2]);
    add(g, 'ball', 0x3a2016, [0, 0.85, 0.34], [0.1, 0.07, 0.07]);
    for (const s of [-1, 1]) {
      add(g, 'ball', c, [0.24 * s, 1.13, 0], 0.22);
      add(g, 'ball', l, [0.24 * s, 1.13, 0.07], 0.13);
      add(g, 'ball', c, [0.36 * s, 0.45, 0.1], [0.2, 0.36, 0.22], [0, 0, 0.6 * s]);
      add(g, 'ball', c, [0.22 * s, 0.1, 0.2], [0.24, 0.22, 0.34]);
    }
    eyes(g, 0.95, 0.24);
  },
  dino(g) {
    const c = 0x54b84a, l = 0xd8ef9a;
    add(g, 'ball', c, [0, 0.42, 0], [0.66, 0.8, 0.66]);
    add(g, 'ball', l, [0, 0.38, 0.17], [0.44, 0.6, 0.4]);
    add(g, 'ball', c, [0, 0.95, 0.06], [0.58, 0.48, 0.6]);
    add(g, 'ball', c, [0, 0.86, 0.32], [0.42, 0.26, 0.36]);
    add(g, 'cone', c, [0, 0.22, -0.46], [0.34, 0.6, 0.3], [-1.9, 0, 0]);
    for (let i = 0; i < 4; i++) add(g, 'cone', 0xff9a3c, [0, 1.16 - i * 0.24, -0.2 - i * 0.05 - (i === 2 ? 0.06 : 0)], [0.09, 0.2, 0.22], [-0.7 - i * 0.25, 0, 0]);
    for (const s of [-1, 1]) {
      add(g, 'ball', c, [0.22 * s, 0.09, 0.12], [0.26, 0.2, 0.36]);
      add(g, 'ball', c, [0.3 * s, 0.56, 0.24], [0.11, 0.11, 0.24]);
      add(g, 'cone', 0xffffff, [0.1 * s, 0.75, 0.44], [0.05, 0.08, 0.05], [Math.PI, 0, 0]);
    }
    eyes(g, 1.05, 0.3, 0.16, 0.1);
  },
  robot(g) {
    const c = 0x8fa7bd, d = 0x4c6076;
    add(g, 'box', c, [0, 0.4, 0], [0.62, 0.5, 0.44], [0, 0, 0], { metalness: 0.35, roughness: 0.35 });
    add(g, 'box', c, [0, 0.9, 0], [0.54, 0.4, 0.42], [0, 0, 0], { metalness: 0.35, roughness: 0.35 });
    add(g, 'box', 0x1d2b3a, [0, 0.91, 0.2], [0.42, 0.24, 0.06]);
    for (const s of [-1, 1]) {
      add(g, 'ball', 0x67f0ff, [0.1 * s, 0.93, 0.23], 0.1, [0, 0, 0], { emissive: 0x2fd3ff, emissiveIntensity: 1 });
      add(g, 'cyl', d, [0.4 * s, 0.4, 0.04], [0.14, 0.4, 0.14]);
      add(g, 'cyl', d, [0.16 * s, 0.08, 0.02], [0.2, 0.17, 0.24]);
    }
    add(g, 'ball', 0xff5a4e, [-0.12, 0.45, 0.22], 0.1);
    add(g, 'ball', 0xffd23f, [0.03, 0.45, 0.22], 0.1);
    add(g, 'ball', 0x5fd35f, [0.18, 0.45, 0.22], 0.1);
  },
  duck(g) {
    const c = 0xffd12e;
    add(g, 'ball', c, [0, 0.32, -0.04], [0.74, 0.6, 0.9]);
    add(g, 'cone', c, [0, 0.52, -0.48], [0.24, 0.3, 0.16], [-0.8, 0, 0]);
    add(g, 'ball', c, [0, 0.86, 0.12], [0.56, 0.54, 0.54]);
    add(g, 'ball', 0xff7f1f, [0, 0.8, 0.42], [0.32, 0.1, 0.28]);
    for (const s of [-1, 1]) add(g, 'ball', 0xf2b90f, [0.35 * s, 0.36, -0.06], [0.14, 0.34, 0.5]);
    eyes(g, 0.95, 0.35, 0.15, 0.1);
  },
  pony(g) {
    const c = 0xf7a8cf, m = 0x8a5be0;
    add(g, 'cap', c, [0, 0.46, -0.04], [0.46, 0.34, 0.44], [Math.PI / 2, 0, 0]);
    for (const x of [-0.14, 0.14]) for (const z of [-0.26, 0.22]) {
      add(g, 'cyl', c, [x, 0.2, z], [0.15, 0.4, 0.15]);
      add(g, 'cyl', m, [x, 0.04, z], [0.17, 0.09, 0.17]);
    }
    add(g, 'ball', c, [0, 0.72, 0.26], [0.3, 0.52, 0.3], [0.35, 0, 0]);
    add(g, 'ball', c, [0, 0.98, 0.36], [0.4, 0.38, 0.46]);
    add(g, 'ball', 0xffd3e6, [0, 0.9, 0.56], [0.26, 0.22, 0.22]);
    for (let i = 0; i < 4; i++) add(g, 'ball', m, [0, 1.16 - i * 0.16, 0.26 - i * 0.09], [0.16, 0.24, 0.24]);
    add(g, 'ball', m, [0, 0.42, -0.5], [0.16, 0.46, 0.18], [0.4, 0, 0]);
    for (const s of [-1, 1]) add(g, 'cone', c, [0.12 * s, 1.2, 0.32], [0.11, 0.18, 0.09]);
    eyes(g, 1.02, 0.53, 0.14, 0.09);
  },
  cactus(g) {
    const c = 0x3f9e5a;
    add(g, 'cyl', 0xd4693a, [0, 0.13, 0], [0.5, 0.26, 0.5]);
    add(g, 'cyl', 0xe57f4d, [0, 0.26, 0], [0.58, 0.09, 0.58]);
    add(g, 'cap', c, [0, 0.72, 0], [0.42, 0.44, 0.42]);
    add(g, 'cap', c, [-0.31, 0.72, 0], [0.16, 0.14, 0.16], [0, 0, 1.2]);
    add(g, 'cap', c, [-0.4, 0.86, 0], [0.16, 0.14, 0.16]);
    add(g, 'cap', c, [0.31, 0.6, 0], [0.16, 0.14, 0.16], [0, 0, -1.2]);
    add(g, 'cap', c, [0.4, 0.74, 0], [0.16, 0.14, 0.16]);
    add(g, 'ball', 0xff6fae, [0.08, 1.15, 0.02], [0.2, 0.13, 0.2]);
    for (let i = 0; i < 14; i++) {
      const a = i * 2.4, y = 0.45 + (i % 7) * 0.09;
      if (Math.cos(a) > 0.75 && y > 0.7 && y < 0.95) continue;
      add(g, 'cone', 0xfaf3cf, [Math.sin(a) * 0.22, y, Math.cos(a) * 0.22], [0.025, 0.09, 0.025], [Math.PI / 2 * Math.cos(a), 0, -Math.PI / 2 * Math.sin(a)]);
    }
    eyes(g, 0.84, 0.19, 0.1, 0.085);
  },
  toaster(g) {
    const m = { metalness: 0.45, roughness: 0.28 };
    add(g, 'box', 0xd94c4c, [0, 0.42, 0], [0.82, 0.56, 0.5], [0, 0, 0], m);
    for (const s of [-1, 1]) add(g, 'cyl', 0xd94c4c, [0.41 * s, 0.42, 0], [0.56, 0.5, 0.2], [Math.PI / 2, 0, 0], m);
    add(g, 'box', 0x2f2a33, [0, 0.09, 0], [0.9, 0.12, 0.5]);
    for (const z of [-0.1, 0.1]) {
      add(g, 'box', 0x2a1d1d, [0, 0.705, z], [0.62, 0.02, 0.12]);
      add(g, 'box', 0xe9b872, [0, 0.8, z], [0.46, 0.32, 0.075]);
      add(g, 'box', 0x9a5a28, [0, 0.965, z], [0.48, 0.04, 0.085]);
    }
    add(g, 'box', 0x2f2a33, [0.53, 0.5, 0], [0.1, 0.08, 0.16]);
    eyes(g, 0.48, 0.26, 0.15, 0.11);
    add(g, 'ball', 0x3a1515, [0, 0.33, 0.25], [0.16, 0.08, 0.04]);
  },
  potato(g) {
    const c = 0xc99a5b;
    add(g, 'ball', c, [0, 0.52, 0], [0.76, 1.02, 0.64], [0, 0, 0.12]);
    add(g, 'ball', c, [0.12, 0.3, 0.05], [0.64, 0.56, 0.6]);
    for (const [x, y] of [[-0.2, 0.34], [0.2, 0.22], [0.24, 0.62], [-0.14, 0.18]]) add(g, 'ball', 0x8d6433, [x, y, 0.29], [0.08, 0.05, 0.04]);
    eyes(g, 0.76, 0.27, 0.12, 0.1);
    add(g, 'ball', 0x5b3517, [0.01, 0.6, 0.315], [0.16, 0.045, 0.04]);
  },
  fish(g) {
    const c = 0xff7a2f;
    add(g, 'ball', c, [0, 0.46, 0], [0.62, 0.74, 0.84]);
    add(g, 'ball', 0xffffff, [0, 0.46, 0.02], [0.635, 0.755, 0.2]);
    add(g, 'cone', c, [0, 0.46, -0.54], [0.16, 0.42, 0.62], [Math.PI / 2, 0, 0]);
    add(g, 'cone', 0xff9d5c, [0, 0.88, -0.06], [0.1, 0.36, 0.44], [-0.35, 0, 0]);
    for (const s of [-1, 1]) add(g, 'cone', 0xff9d5c, [0.38 * s, 0.36, 0.05], [0.26, 0.34, 0.08], [0, 0, 2.0 * s]);
    add(g, 'ball', 0x7a2a10, [0, 0.35, 0.39], [0.14, 0.1, 0.06]);
    eyes(g, 0.6, 0.35, 0.16, 0.13);
  },
  wheels(g) {
    add(g, 'box', 0x3f78e0, [0, 0.27, 0], [0.86, 0.13, 0.62]);
    for (const x of [-0.42, 0.42]) for (const z of [-0.26, 0.26]) {
      add(g, 'cyl', 0x26222b, [x, 0.17, z], [0.34, 0.13, 0.34], [0, 0, Math.PI / 2]);
      add(g, 'cyl', 0xffd23f, [x, 0.17, z], [0.17, 0.15, 0.17], [0, 0, Math.PI / 2]);
    }
  },
  rocket(g) {
    for (const s of [-1, 0, 1]) {
      add(g, 'cyl', s ? 0xf4f4f7 : 0xe5383b, [0.27 * s, 0.4, 0], [0.27, 0.42, 0.27]);
      add(g, 'cone', 0x3b3b46, [0.27 * s, 0.17, 0], [0.26, 0.16, 0.26]);
      add(g, 'cone', 0xffa51f, [0.27 * s, 0.04, 0], [0.17, 0.22, 0.17], [Math.PI, 0, 0], { emissive: 0xff7b00, emissiveIntensity: 0.9 });
    }
    add(g, 'box', 0xe5383b, [0, 0.61, 0], [0.86, 0.07, 0.42]);
  },
  spring(g) {
    class Helix extends THREE.Curve {
      getPoint(t, v = new THREE.Vector3()) {
        const a = t * Math.PI * 2 * 3.5;
        return v.set(Math.cos(a) * 0.25, 0.08 + t * 0.4, Math.sin(a) * 0.25);
      }
    }
    add(g, geo('helix', () => new THREE.TubeGeometry(new Helix(), 110, 0.045, 8)), 0xb9c4d2, [0, 0, 0], 1, [0, 0, 0], { metalness: 0.5, roughness: 0.3 });
    add(g, 'cyl', 0x8e44d6, [0, 0.04, 0], [0.72, 0.08, 0.72]);
    add(g, 'cyl', 0x8e44d6, [0, 0.52, 0], [0.62, 0.08, 0.62]);
  },
  tentacles(g) {
    add(g, 'ball', 0x2fb5a8, [0, 0.34, 0], [0.74, 0.34, 0.66]);
    for (let i = 0; i < 8; i++) {
      const a = (i + 0.5) / 8 * Math.PI * 2, x = Math.sin(a), z = Math.cos(a);
      add(g, geo('arm', () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.32, 0.12), new THREE.Vector3(0, 0.2, 0.36), new THREE.Vector3(0, 0.05, 0.46), new THREE.Vector3(0, 0.09, 0.6), new THREE.Vector3(0, 0.2, 0.58),
      ]), 20, 0.07, 8)), i % 2 ? 0x2fb5a8 : 0x43cfc0, [0, 0, 0], [1, 1, 0.92], [0, a, 0]);
      add(g, 'ball', 0xc9fff5, [x * 0.42, 0.14, z * 0.42], 0.07);
    }
  },
  wings(g) {
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++)
      add(g, 'ball', i % 2 ? 0xffffff : 0xdff0ff, [s * (0.2 + i * 0.13), 0.34 + i * 0.1 - (i === 3 ? 0.03 : 0), -i * 0.02], [0.2, 0.56 - i * 0.06, 0.09], [0, 0, -s * (0.35 + i * 0.22)]);
    add(g, 'ball', 0xffd23f, [0, 0.36, 0.02], 0.18);
  },
  cape(g) {
    const cloth = geo('cloth', () => {
      const c = new THREE.CylinderGeometry(0.2, 0.62, 0.86, 40, 10, true, Math.PI * 0.42, Math.PI * 1.16), p = c.attributes.position;
      for (let i = 0; i < p.count; i++) {   // folds get deeper towards the hem
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 0.43 - y, w = 1 + Math.sin(Math.atan2(x, z) * 9) * 0.13 * k;
        p.setXYZ(i, x * w, y, z * w * 0.62 - k * 0.12);
      }
      c.computeVertexNormals();
      return c;
    });
    add(g, cloth, 0xd81e3f, [0, 0.43, 0], 1, [0, 0, 0], { side: THREE.DoubleSide, roughness: 0.75 });
    add(g, 'cap', 0xffd23f, [0, 0.86, -0.04], [0.1, 0.17, 0.1], [0, 0, Math.PI / 2]);
    add(g, 'ball', 0xffd23f, [0, 0.86, 0.02], 0.15);
  },
  crown(g) {
    const o = { metalness: 0.55, roughness: 0.25 };
    add(g, 'cyl', 0xffc928, [0, 0.09, 0], [0.5, 0.18, 0.5], [0, 0, 0], o);
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2, x = Math.sin(a) * 0.2, z = Math.cos(a) * 0.2;
      add(g, 'cone', 0xffc928, [x, 0.27, z], [0.14, 0.24, 0.14], [0, 0, 0], o);
      add(g, 'ball', i % 2 ? 0xe5383b : 0x3fa7ff, [x * 1.02, 0.4, z * 1.02], 0.08);
    }
  },
  tophat(g) {
    add(g, 'cyl', 0x2b2433, [0, 0.03, 0], [0.72, 0.06, 0.72]);
    add(g, 'cyl', 0x2b2433, [0, 0.27, 0], [0.46, 0.46, 0.46]);
    add(g, 'cyl', 0xe5383b, [0, 0.12, 0], [0.475, 0.11, 0.475]);
  },
  moustache(g) {
    for (const s of [-1, 1]) {
      add(g, 'ball', 0x4a2a17, [0.12 * s, 0.12, 0], [0.28, 0.16, 0.12], [0, 0, -0.3 * s]);
      add(g, 'ball', 0x4a2a17, [0.27 * s, 0.13, 0], [0.18, 0.1, 0.09], [0, 0, 0.6 * s]);
    }
  },
  shades(g) {
    const o = { roughness: 0.1, metalness: 0.2 };
    for (const s of [-1, 1]) {
      add(g, 'ball', 0xff3d7f, [0.17 * s, 0.13, -0.012], [0.35, 0.29, 0.07]);
      add(g, 'ball', 0x15121c, [0.17 * s, 0.13, 0.008], [0.28, 0.22, 0.07], [0, 0, 0], o);
      add(g, 'cap', 0xffffff, [0.17 * s - 0.05, 0.16, 0.042], [0.022, 0.03, 0.012], [0, 0, -0.7]);
      add(g, 'box', 0xff3d7f, [0.33 * s, 0.16, -0.09], [0.035, 0.045, 0.2]);
    }
    add(g, 'cap', 0xff3d7f, [0, 0.17, 0], [0.05, 0.05, 0.05], [0, 0, Math.PI / 2]);
  },
  socks(g) {
    for (const s of [-1, 1]) {
      const x = 0.19 * s;
      add(g, 'cap', 0xc8313d, [x, 0.42, -0.06], [0.24, 0.24, 0.24]);
      add(g, 'cap', 0xc8313d, [x, 0.16, 0.08], [0.24, 0.14, 0.24], [Math.PI / 2, 0, 0]);
      add(g, 'cyl', 0xffffff, [x, 0.68, -0.06], [0.3, 0.14, 0.3]);
      add(g, 'cyl', 0x2f8f4e, [x, 0.47, -0.06], [0.255, 0.07, 0.255]);
    }
  },
  // The four presents only offered on the last letter (socks are the fifth thing, reused).
  cocoa(g) {
    for (const s of [-1, 1]) {
      const x = 0.27 * s;
      add(g, 'cyl', s < 0 ? 0xd94c4c : 0x2f8f4e, [x, 0.25, 0], [0.4, 0.46, 0.4]);
      add(g, 'cyl', 0x5a2f18, [x, 0.475, 0], [0.35, 0.03, 0.35]);
      add(g, 'ring', s < 0 ? 0xd94c4c : 0x2f8f4e, [x + 0.21 * s, 0.26, 0], [0.24, 0.26, 0.4]);
      for (let i = 0; i < 3; i++) add(g, 'box', 0xffffff, [x + Math.sin(i * 2.1) * 0.08, 0.51, Math.cos(i * 2.1) * 0.08], 0.09, [0.2 * i, i, 0]);
    }
  },
  pillow(g) {
    add(g, 'ball', 0xbfd6ff, [0, 0.2, 0], [1.0, 0.38, 0.72]);
    add(g, 'ball', 0xffffff, [0.02, 0.42, 0], [0.82, 0.3, 0.6]);
    add(g, 'ball', 0xffe27a, [0.02, 0.58, 0.04], [0.24, 0.05, 0.24]);
  },
  hug(g) {
    build.teddy(g);
    add(g, 'ball', 0xff4d6d, [-0.08, 0.45, 0.4], [0.24, 0.24, 0.12]);
    add(g, 'ball', 0xff4d6d, [0.08, 0.45, 0.4], [0.24, 0.24, 0.12]);
    add(g, 'cone', 0xff4d6d, [0, 0.31, 0.4], [0.3, 0.26, 0.12], [Math.PI, 0, 0]);
  },
};

// top: where a hat sits, face: [y, z] for face wear, back: [y, z] for back wear
export const PARTS = {
  teddy: { label: 'Teddy', slot: 'main', top: 1.13, face: { moustache: [0.68, 0.38], shades: [0.82, 0.32] }, back: [0.3, -0.28] },
  dino: { label: 'Dino', slot: 'main', top: 1.15, face: { moustache: [0.72, 0.53], shades: [0.93, 0.38] }, back: [0.4, -0.4] },
  robot: { label: 'Robot', slot: 'main', top: 1.09, face: { moustache: [0.69, 0.26], shades: [0.8, 0.27] }, back: [0.3, -0.26] },
  duck: { label: 'Duck', slot: 'main', top: 1.09, face: { moustache: [0.62, 0.5], shades: [0.83, 0.41] }, back: [0.35, -0.32] },
  pony: { label: 'Pony', slot: 'main', top: 1.16, face: { moustache: [0.76, 0.68], shades: [0.9, 0.6] }, back: [0.5, -0.12] },
  cactus: { label: 'Cactus', slot: 'main', top: 1.13, face: { moustache: [0.6, 0.23], shades: [0.72, 0.25] }, back: [0.45, -0.26] },
  toaster: { label: 'Toaster', slot: 'main', top: 0.97, face: { moustache: [0.2, 0.3], shades: [0.36, 0.33] }, back: [0.2, -0.3] },
  potato: { label: 'Potato', slot: 'main', top: 0.99, face: { moustache: [0.5, 0.35], shades: [0.64, 0.33] }, back: [0.3, -0.32] },
  fish: { label: 'Fish', slot: 'main', top: 0.8, face: { moustache: [0.3, 0.44], shades: [0.48, 0.43] }, back: [0.25, -0.2] },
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
  socks: { label: 'Socks', plural: true, slot: 'main', top: 0.7, face: { moustache: [0.3, 0.2], shades: [0.4, 0.2] }, back: [0.2, -0.2] },
  cocoa: { label: 'Cocoa for two', slot: 'gift' },
  pillow: { label: 'A day off', slot: 'gift' },
  hug: { label: 'A hug', slot: 'gift' },
};
for (const id in PARTS) PARTS[id].id = id;
export const TOY_PARTS = Object.keys(PARTS).filter((k) => PARTS[k].slot !== 'gift' && k !== 'socks');

export function makePart(id) {
  const g = new THREE.Group();
  build[id](g);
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
    else if (p.slot === 'hat') out[id] = [0, y0 + main.top, main.id === 'pony' ? 0.34 : main.id === 'duck' ? 0.1 : 0];
    else if (p.slot === 'face') out[id] = [0, y0 + main.face[id][0], main.face[id][1]];
    else out[id] = [0, y0 + main.back[0], main.back[1]];
  }
  return out;
}
