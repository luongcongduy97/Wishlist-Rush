// Modelling toolkit: sculpted and swept meshes, painted vertex colours, baked soft shading and a few shared materials.
// The way of building (lofted bodies, swept tubes, layered eyes, colours painted into the mesh) comes from the author's aquarium game.
import * as THREE from 'three/webgpu';
import { vec3, texture, vertexColor, positionLocal, normalLocal, normalView, positionViewDirection, materialEmissive, transformNormalToView } from 'three/tsl';
import { toCreasedNormals, mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const TAU = Math.PI * 2;
export const clamp01 = (t) => Math.min(1, Math.max(0, t));
export const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const lerp = (a, b, t) => a + (b - a) * t;
export const gauss = (x) => Math.exp(-x * x);

// small seeded generator, so a model is built the same way every time
export function seeded(seed = 1) {
  let s = seed % 2147483647 || 1;
  return (a = 0, b = 1) => a + (((s = (s * 16807) % 2147483647) - 1) / 2147483646) * (b - a);
}

/* ---------- value noise on the CPU (for paint and lumps) ---------- */
const hash = (x, y, z) => { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177)) | 0; h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
export function noise(x, y, z) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  let fx = x - ix, fy = y - iy, fz = z - iz;
  fx *= fx * (3 - 2 * fx); fy *= fy * (3 - 2 * fy); fz *= fz * (3 - 2 * fz);
  const at = (i, j, k) => hash(ix + i, iy + j, iz + k);
  return lerp(lerp(lerp(at(0, 0, 0), at(1, 0, 0), fx), lerp(at(0, 1, 0), at(1, 1, 0), fx), fy), lerp(lerp(at(0, 0, 1), at(1, 0, 1), fx), lerp(at(0, 1, 1), at(1, 1, 1), fx), fy), fz);
}

/* ---------- colour ---------- */
export const rgb = (c) => (c.isColor ? c : new THREE.Color(c));
export const blend = (a, b, t) => new THREE.Color(a).lerp(rgb(b), clamp01(t));

/** Paint vertex colours. `c` is a colour, or (point, normal, u, v) -> colour. */
export function paint(g, c) {
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv, col = new Float32Array(p.count * 3);
  const at = V(), nn = V(), flat = typeof c === 'function' ? null : new THREE.Color(c);
  for (let i = 0; i < p.count; i++) {
    let k = flat;
    if (!k) {
      at.fromBufferAttribute(p, i);
      nn.fromBufferAttribute(n, i);
      k = rgb(c(at, nn, uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0));
    }
    col[i * 3] = k.r; col[i * 3 + 1] = k.g; col[i * 3 + 2] = k.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

/** Multiply the painted colours by a factor or a tint (for details laid over a base colour). */
export function tint(g, fn) {
  const p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color, at = V(), nn = V(), k = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    at.fromBufferAttribute(p, i);
    nn.fromBufferAttribute(n, i);
    k.fromBufferAttribute(c, i);
    fn(k, at, nn);
    c.setXYZ(i, k.r, k.g, k.b);
  }
  return g;
}

/* ---------- materials: a handful, shared by everything ---------- */
const rim = (k, power = 3) => normalView.dot(positionViewDirection).saturate().oneMinus().pow(power).mul(k);

// a small tile of smooth bumps, made once: slope in red and green, height in blue
let bumpTile;
function bumps() {
  if (bumpTile) return bumpTile;
  const N = 256, C = 32, R = seeded(41), grid = Array.from({ length: C * C }, () => R()), at = (i, j) => grid[((i + C) % C) + ((j + C) % C) * C];
  const height = (x, y) => {
    const u = (x / N) * C, v = (y / N) * C, i = Math.floor(u), j = Math.floor(v), fx = smooth(0, 1, u - i), fy = smooth(0, 1, v - j);
    return lerp(lerp(at(i, j), at(i + 1, j), fx), lerp(at(i, j + 1), at(i + 1, j + 1), fx), fy);
  };
  const data = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const i = (y * N + x) * 4;
      data[i] = clamp01((height(x + 1, y) - height(x - 1, y)) * 2.4 + 0.5) * 255;
      data[i + 1] = clamp01((height(x, y + 1) - height(x, y - 1)) * 2.4 + 0.5) * 255;
      data[i + 2] = height(x, y) * 255;
      data[i + 3] = 255;
    }
  bumpTile = new THREE.DataTexture(data, N, N);
  bumpTile.wrapS = bumpTile.wrapT = THREE.RepeatWrapping;
  bumpTile.magFilter = THREE.LinearFilter;
  bumpTile.minFilter = THREE.LinearMipmapLinearFilter;
  bumpTile.generateMipmaps = true;
  bumpTile.needsUpdate = true;
  return bumpTile;
}
// surface grain for fur and felt, laid on from three sides so no unwrapping is needed
function grain(freq, amp) {
  const p = positionLocal.mul(freq / 32), t = bumps(), n4 = normalLocal.mul(normalLocal).mul(normalLocal.mul(normalLocal)), w = n4.div(n4.x.add(n4.y).add(n4.z));
  const sx = texture(t, p.zy), sy = texture(t, p.xz), sz = texture(t, p.xy);
  const tilt = (s) => s.xy.mul(2).sub(1);
  const slope = vec3(0, tilt(sx).y, tilt(sx).x).mul(w.x).add(vec3(tilt(sy).x, 0, tilt(sy).y).mul(w.y)).add(vec3(tilt(sz).x, tilt(sz).y, 0).mul(w.z));
  return { normal: transformNormalToView(normalLocal.sub(slope.mul(amp)).normalize()), value: sx.b.mul(w.x).add(sy.b.mul(w.y)).add(sz.b.mul(w.z)).sub(0.5) };
}

const KINDS = {
  plush: () => { const m = std({ roughness: 0.95 }, 0.55, 2.4), g = grain(74, 0.42); m.normalNode = g.normal; m.colorNode = vec3(g.value.mul(0.17).add(1)); return m; },
  matte: () => std({ roughness: 0.68 }, 0.2),
  vinyl: () => std({ roughness: 0.32 }, 0.24),
  paint: () => phys({ roughness: 0.34, metalness: 0.45, clearcoat: 1, clearcoatRoughness: 0.08 }, 0.12),
  gloss: () => std({ roughness: 0.12 }, 0.12),
  metal: () => std({ roughness: 0.24, metalness: 1 }, 0.06),
  glow: () => { const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.4 }); m.emissiveNode = vertexColor().rgb.mul(0.95); return m; },
};
function lit(m, k, power) { m.emissiveNode = materialEmissive.add(vertexColor().rgb.add(0.03).mul(rim(k, power))); return m; }
const std = (o, k, power) => lit(new THREE.MeshStandardNodeMaterial(o), k, power);
const phys = (o, k, power) => lit(new THREE.MeshPhysicalNodeMaterial(o), k, power);

// fewer materials means fewer shaders to build when the game starts
const SAME = { felt: 'plush', skin: 'matte' };
const made = new Map();
export function material(name, side = THREE.FrontSide) {
  const kind = SAME[name] ?? name, key = kind + side;
  if (!made.has(key)) {
    const m = KINDS[kind]();
    m.vertexColors = true;
    m.side = side;
    m.userData.kind = kind;
    made.set(key, m);
  }
  return made.get(key);
}

/* ---------- shapes ---------- */
// how finely round shapes are cut: enough that toys stay smooth on screen, few enough for a phone
const DETAIL = 0.66;
const fewer = (n) => (n <= 8 ? n : Math.max(8, Math.round(n * DETAIL)));
// small things need far fewer cuts than big ones: `least` plus so many for every unit of radius
const fit = (n, radius, per, least) => Math.min(fewer(n), Math.round(least + radius * per));
// one normal for vertices that share a place, so uv seams do not show as creases
export function weld(g) {
  g.computeVertexNormals();
  const p = g.attributes.position, n = g.attributes.normal, seen = new Map(), ids = new Int32Array(p.count), sum = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const key = (Math.round(p.getX(i) * 2000) + 40000) * 6400000000 + (Math.round(p.getY(i) * 2000) + 40000) * 80000 + Math.round(p.getZ(i) * 2000) + 40000;
    let j = seen.get(key);
    if (j === undefined) seen.set(key, (j = i));
    ids[i] = j;
    sum[j * 3] += n.getX(i); sum[j * 3 + 1] += n.getY(i); sum[j * 3 + 2] += n.getZ(i);
  }
  const v = V();
  for (let i = 0; i < p.count; i++) {
    const j = ids[i] * 3;
    v.set(sum[j], sum[j + 1], sum[j + 2]).normalize();
    n.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
}

/** Push vertices around: fn(point) edits the point in place. */
export function warp(g, fn) {
  const p = g.attributes.position, v = V();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    fn(v);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  return weld(g);
}

/** Ellipsoid that can be sculpted: shape(point, direction) edits the point; direction is the unit sphere. */
export function ball(rx, ry = rx, rz = rx, shape, seg = 36, rings = 26) {
  const big = Math.max(rx, ry, rz), g = new THREE.SphereGeometry(1, fit(seg, big, 62, 7), fit(rings, big, 44, 6)), p = g.attributes.position, d = V(), v = V();
  for (let i = 0; i < p.count; i++) {
    d.fromBufferAttribute(p, i);
    v.set(d.x * rx, d.y * ry, d.z * rz);
    shape?.(v, d);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  if (shape) weld(g);
  else {   // exact normals for a plain ellipsoid
    const n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      v.set(v.x / (rx * rx), v.y / (ry * ry), v.z / (rz * rz)).normalize();
      n.setXYZ(i, v.x, v.y, v.z);
    }
  }
  return g;
}

/** Turned shape from a list of [radius, height], rounded through the points unless `hard`. */
export function lathe(profile, seg = 40, { hard = false, steps, cuts = 1 } = {}) {
  let pts = profile.flatMap(([r, y], i) => {
    const next = profile[i + 1], n = next ? cuts : 1;
    return Array.from({ length: n }, (_, k) => new THREE.Vector2(r + ((next?.[0] ?? r) - r) * (k / n), y + ((next?.[1] ?? y) - y) * (k / n)));
  });
  if (!hard) pts = new THREE.SplineCurve(pts).getPoints(steps || pts.length * 3).map((q) => q.set(Math.max(0, q.x), q.y));
  return new THREE.LatheGeometry(pts, fit(seg, Math.max(...profile.map((q) => q[0])), 80, 9));
}

/** Flat-sided turned shape with sharp corners (rims, plates, collars). */
export function disc(r, h, bevel = Math.min(r, h) * 0.3, seg = 40) {
  const y = h / 2, b = Math.min(bevel, y, r);
  return toCreasedNormals(new THREE.LatheGeometry([[0, -y], [r - b, -y], [r - b * 0.3, -y + b * 0.3], [r, -y + b], [r, y - b], [r - b * 0.3, y - b * 0.3], [r - b, y], [0, y]].map(([a, c]) => new THREE.Vector2(a, c)), fit(seg, r, 90, 9)), 1.1);
}

/**
 * A tube that follows a path, with its own thickness along the way and rounded ends.
 * radius: number, or t -> radius, or t -> [sideways, the other way]
 */
export function sweep(points, radius, { seg = 30, radial = 14, caps = [1, 1], closed = false, up, twist = 0 } = {}) {
  seg = fewer(seg);
  const thickest = Math.max(...[0, 0.25, 0.5, 0.75, 1].flatMap((t) => [typeof radius === 'function' ? radius(t) : radius].flat()));
  radial = fit(radial, thickest, 100, 6);
  const curve = new THREE.CatmullRomCurve3(points.map((q) => (q.isVector3 ? q : V(...q))), closed, 'centripetal');
  const rad = (t) => { const r = typeof radius === 'function' ? radius(t) : radius; return Array.isArray(r) ? r : [r, r]; };
  const T = [], P = [], N = [], B = [];
  for (let i = 0; i <= seg; i++) { P.push(curve.getPointAt(i / seg)); T.push(curve.getTangentAt(i / seg).normalize()); }
  // carry one side vector along the path so the tube never twists by itself
  const first = up ? V(...up) : Math.abs(T[0].y) < 0.9 ? V(0, 1, 0) : V(0, 0, 1);
  N.push(first.addScaledVector(T[0], -first.dot(T[0])).normalize());
  for (let i = 1; i <= seg; i++) N.push(N[i - 1].clone().addScaledVector(T[i], -N[i - 1].dot(T[i])).normalize());
  for (let i = 0; i <= seg; i++) B.push(V().crossVectors(T[i], N[i]).normalize());
  const rings = [];   // [centre, radii, frame index, t]
  const CAP = radial > 14 ? 5 : radial > 8 ? 3 : 2, end = (i, sign, len, t) => {
    const [a, b] = rad(t), out = [];
    for (let k = CAP; k >= 1; k--) {
      const q = (k / CAP) * (Math.PI / 2), c = Math.cos(q) + 1e-4;
      out.push([P[i].clone().addScaledVector(T[i], sign * Math.sin(q) * Math.min(a, b) * len), [a * c, b * c], i, t]);
    }
    return out;
  };
  if (!closed && caps[0]) rings.push(...end(0, -1, caps[0], 0));
  for (let i = 0; i <= seg; i++) rings.push([P[i], rad(i / seg), i, i / seg]);
  if (!closed && caps[1]) rings.push(...end(seg, 1, caps[1], 1).reverse());
  const pos = [], uv = [], idx = [], M = radial + 1;
  for (const [c, [a, b], i, t] of rings)
    for (let j = 0; j <= radial; j++) {
      const q = (j / radial) * TAU + twist * t, x = Math.cos(q) * a, y = Math.sin(q) * b;
      pos.push(c.x + N[i].x * x + B[i].x * y, c.y + N[i].y * x + B[i].y * y, c.z + N[i].z * x + B[i].z * y);
      uv.push(t, j / radial);
    }
  for (let i = 0; i < rings.length - 1; i++)
    for (let j = 0; j < radial; j++) { const a = i * M + j, b = a + M; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return weld(g);
}

/** Grid surface from (u, v) -> point. */
export function surface(fn, nu = 20, nv = 20) {
  nu = fewer(nu);
  nv = fewer(nv);
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= nu; i++)
    for (let j = 0; j <= nv; j++) { const q = fn(i / nu, j / nv); pos.push(q.x, q.y, q.z); uv.push(i / nu, j / nv); }
  for (let i = 0; i < nu; i++)
    for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return weld(g);
}

/** A sheet with thickness (feathers, fins, ears, petals): the surface pushed out both ways and closed at the edges. */
export function slab(fn, nu = 16, nv = 12, thick = () => 0.03) {
  nu = fewer(nu);
  nv = fewer(nv);
  const e = 1e-3, normal = (u, v) => {
    const du = fn(Math.min(1, u + e), v).clone().sub(fn(Math.max(0, u - e), v)), dv = fn(u, Math.min(1, v + e)).clone().sub(fn(u, Math.max(0, v - e)));
    const n = du.cross(dv);
    return n.lengthSq() < 1e-14 ? V(0, 0, 1) : n.normalize();
  };
  const pos = [], uv = [], idx = [], N = (nu + 1) * (nv + 1), at = (i, j) => i * (nv + 1) + j;
  for (const side of [1, -1])
    for (let i = 0; i <= nu; i++)
      for (let j = 0; j <= nv; j++) {
        const u = i / nu, v = j / nv, q = fn(u, v).clone().addScaledVector(normal(Math.min(1 - e, Math.max(e, u)), Math.min(1 - e, Math.max(e, v))), (side * thick(u, v)) / 2);
        pos.push(q.x, q.y, q.z);
        uv.push(u, v);
      }
  for (let i = 0; i < nu; i++)
    for (let j = 0; j < nv; j++) {
      const a = at(i, j), b = at(i + 1, j), c = at(i, j + 1), d = at(i + 1, j + 1);
      idx.push(a, b, c, b, d, c, N + a, N + c, N + b, N + b, N + c, N + d);
    }
  const edge = (a, b) => idx.push(a, b, N + a, b, N + b, N + a);
  for (let i = 0; i < nu; i++) { edge(at(i + 1, 0), at(i, 0)); edge(at(i, nv), at(i + 1, nv)); }
  for (let j = 0; j < nv; j++) { edge(at(0, j), at(0, j + 1)); edge(at(nu, j + 1), at(nu, j)); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return weld(g);
}

/** Box with rounded edges. Its flat sides stay finely divided, so paint and baked shading run smoothly across them. */
export function rbox(w, h, d, r = 0.06, seg = 3, fine = 0.065) {
  const half = [w / 2, h / 2, d / 2];
  r = Math.min(r, ...half);
  const lines = half.map((H) => {
    const inner = H - r, n = Math.max(1, Math.round((inner * 2) / fine)), out = [];
    for (let k = seg; k >= 1; k--) out.push(-inner - r * Math.tan((k / seg) * (Math.PI / 4)));
    for (let i = 0; i <= n; i++) out.push(-inner + (i / n) * inner * 2);
    for (let k = 1; k <= seg; k++) out.push(inner + r * Math.tan((k / seg) * (Math.PI / 4)));
    return out;
  });
  const [nx, ny, nz] = lines.map((l) => l.length - 1), g = new THREE.BoxGeometry(1, 1, 1, nx, ny, nz), p = g.attributes.position, nor = g.attributes.normal;
  const v = V(), c = V(), n = V(), uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const nx0 = nor.getX(i), ny0 = nor.getY(i), nz0 = nor.getZ(i);   // which face this is
    v.set(lines[0][Math.round((p.getX(i) + 0.5) * nx)], lines[1][Math.round((p.getY(i) + 0.5) * ny)], lines[2][Math.round((p.getZ(i) + 0.5) * nz)]);
    c.set(Math.max(-half[0] + r, Math.min(half[0] - r, v.x)), Math.max(-half[1] + r, Math.min(half[1] - r, v.y)), Math.max(-half[2] + r, Math.min(half[2] - r, v.z)));
    n.subVectors(v, c).normalize();
    v.copy(c).addScaledVector(n, r);
    p.setXYZ(i, v.x, v.y, v.z);
    nor.setXYZ(i, n.x, n.y, n.z);
    // pictures are laid on by size, so they do not bunch up in the corners
    if (Math.abs(nx0) > 0.5) uv.setXY(i, (-nx0 * v.z) / d + 0.5, v.y / h + 0.5);
    else if (Math.abs(ny0) > 0.5) uv.setXY(i, v.x / w + 0.5, (-ny0 * v.z) / d + 0.5);
    else uv.setXY(i, (nz0 * v.x) / w + 0.5, v.y / h + 0.5);
  }
  return g;
}
export const ring = (R, r, arc = TAU, around = 40, across = 10) => new THREE.TorusGeometry(R, r, Math.max(4, fit(across, r, 100, 4)), fit(around, R, 90, 9), arc);

/** Cut-out shape with rounded edges. `outline` is a THREE.Shape; the result is centred on z. */
export function plate(outline, depth, bevel = depth * 0.35, curve = 9) {
  const g = new THREE.ExtrudeGeometry(outline, { depth: Math.max(0.002, depth - bevel * 2), bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: curve > 3 ? 2 : 1, curveSegments: curve });
  g.translate(0, 0, -Math.max(0.002, depth - bevel * 2) / 2);
  return toCreasedNormals(g, 0.9);
}

/** Outlines used for cut-outs. */
export function starShape(R, r = R * 0.46, n = 5) {
  const s = new THREE.Shape();
  for (let i = 0; i <= n * 2; i++) {
    const a = (i / (n * 2)) * TAU, k = i % 2 ? r : R;
    s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * k, Math.cos(a) * k);
  }
  return s;
}
export function heartShape(s = 1) {
  const h = new THREE.Shape();
  h.moveTo(0, -0.5 * s);
  h.bezierCurveTo(-0.18 * s, -0.34 * s, -0.55 * s, -0.1 * s, -0.52 * s, 0.17 * s);
  h.bezierCurveTo(-0.5 * s, 0.5 * s, -0.1 * s, 0.56 * s, 0, 0.26 * s);
  h.bezierCurveTo(0.1 * s, 0.56 * s, 0.5 * s, 0.5 * s, 0.52 * s, 0.17 * s);
  h.bezierCurveTo(0.55 * s, -0.1 * s, 0.18 * s, -0.34 * s, 0, -0.5 * s);
  return h;
}

/* ---------- putting shapes into a model ---------- */
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), ONE = V(1, 1, 1);

/** Move / turn / scale a geometry. */
export function place(g, p = [0, 0, 0], r = [0, 0, 0], s = 1) {
  M.compose(V(...p), Q.setFromEuler(E.set(r[0], r[1], r[2])), typeof s === 'number' ? ONE.clone().multiplyScalar(s) : V(...s));
  return g.applyMatrix4(M);
}

/**
 * Add a painted shape to a model.
 * o: p, r, s (where it goes) · soft (false: takes no baked shading) · side
 * The paint function sees the shape after it has been moved, so it works in the model's own space.
 */
export function add(g, kind, geo, colour, o = {}) {
  if (o.p || o.r || o.s) place(geo, o.p, o.r, o.s);
  paint(geo, colour);
  const m = new THREE.Mesh(geo, material(kind, o.side));
  m.castShadow = m.receiveShadow = true;
  m.userData.soft = o.soft !== false && kind !== 'glow' && kind !== 'gloss';
  g.add(m);
  return m;
}

/**
 * Soft shading baked into the colours: parts darken where they meet and near the ground.
 * Every part counts as one ball for the others, which is cheap and close enough for toys.
 */
export function shade(group, { amount = 0.55, ground = 0.3, height = 0.34, y0 = 0 } = {}) {
  const meshes = group.children.filter((m) => m.isMesh), balls = meshes.map((m) => {
    m.geometry.computeBoundingBox();
    const b = m.geometry.boundingBox, s = b.getSize(V()), c = b.getCenter(V()), r = [s.x, s.y, s.z].sort((a, z) => a - z);
    return { c, r: (r[0] + r[1]) / 4, m };
  });
  const p = V(), n = V(), d = V();
  for (const m of meshes) {
    if (!m.userData.soft) continue;
    const pos = m.geometry.attributes.position, nor = m.geometry.attributes.normal, col = m.geometry.attributes.color;
    const near = balls.filter((b) => b.m !== m && b.r > 0.04);
    for (let i = 0; i < pos.count; i++) {
      p.fromBufferAttribute(pos, i);
      n.fromBufferAttribute(nor, i);
      let lightness = 1;
      for (const b of near) {
        d.subVectors(b.c, p);
        const dist = d.length(), reach = b.r * 1.9;
        if (dist > reach || dist < 1e-4) continue;
        const facing = clamp01((n.dot(d) / dist + 0.25) / 1.25), close = clamp01((reach - dist) / (b.r * 0.9));
        lightness *= 1 - amount * facing * close * 0.62;
      }
      if (ground) lightness *= 1 - ground * (1 - smooth(y0, y0 + height, p.y));
      col.setXYZ(i, col.getX(i) * lightness, col.getY(i) * lightness, col.getZ(i) * lightness);
    }
  }
  return group;
}

/* ---------- joining meshes ---------- */
/** One mesh per material: a toy made of a hundred shapes is drawn in a handful of calls. */
export function bake(group) {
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
/** Join the still meshes directly inside a group, leaving `keep` (the moving ones) alone. */
export function fuse(group, keep = []) {
  const still = group.children.filter((c) => c.isMesh && !c.isInstancedMesh && !keep.includes(c)), g = new THREE.Group();
  for (const m of still) g.add(m);
  group.add(...bake(g).children);
  return group;
}

/* ---------- eyes ---------- */
/** A glossy toy eye looking down +z, built around the origin. */
export function eye(g, r, p, { iris, white = false, turn = 0, tilt = 0, lid, lidColour, lash = false } = {}) {
  const e = new THREE.Group();
  const dot = (x, y, z, k) => add(e, 'glow', ball(r * k, r * k, r * k * 0.5, null, 12, 8), 0xffffff, { p: [x * r, y * r, z * r] });
  if (white) {
    add(e, 'gloss', ball(r, r * 1.08, r * 0.62, null, 28, 20), (q) => blend(0xfffdf8, 0xc9cfe0, smooth(r * 0.1, r, q.y)));
    const front = r * 0.62;
    const layer = (radius, z, colour) => add(e, 'gloss', ball(radius, radius * 1.06, radius * 0.34, null, 24, 16), colour, { p: [0, -r * 0.05, z] });
    layer(r * 0.66, front * 0.82, 0x231410);
    layer(r * 0.56, front * 0.92, (q) => blend(iris ?? 0x5a3418, 0x0d0708, smooth(-r * 0.25, r * 0.35, q.y)));
    layer(r * 0.32, front * 1.08, 0x0a0608);
    dot(0.24, 0.3, 0.98, 0.2);
    dot(-0.2, -0.28, 0.98, 0.09);
  } else {
    add(e, 'gloss', ball(r, r * 1.06, r * 0.78, null, 28, 20), (q) => blend(0x150e16, iris ?? 0x150e16, smooth(r * 0.1, -r, q.y) * 0.85));
    dot(0.3, 0.36, 0.7, 0.27);
    dot(-0.28, -0.3, 0.7, 0.11);
  }
  if (lid !== undefined) {
    const c = new THREE.SphereGeometry(r * 1.1, 24, 10, 0, TAU, 0, lid);
    c.scale(1, 1.08, white ? 0.72 : 0.88);
    add(e, 'skin', c, lidColour, { soft: false });
  }
  if (lash) add(e, 'matte', sweep([[-r * 0.95, r * 0.45, r * 0.42], [0, r * 1.14, r * 0.55], [r * 0.95, r * 0.55, r * 0.42], [r * 1.3, r * 0.85, r * 0.2]], (t) => r * (0.13 - 0.09 * t), { radial: 8, seg: 16 }), 0x2a1418);
  e.position.set(...p);
  e.rotation.set(tilt, turn, 0);
  g.add(e);
  return e;
}

/* ---------- something to reflect ---------- */
/** A tiny made-up workshop, so metal and glossy plastic have a room to mirror. */
export function environment(renderer) {
  const room = new THREE.Scene();
  const add = (geo, colour, p, look) => {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicNodeMaterial({ color: colour, side: THREE.DoubleSide }));
    if (p) m.position.set(...p);
    if (look) m.lookAt(0, 0, 0);
    room.add(m);
    return m;
  };
  const dome = new THREE.SphereGeometry(12, 32, 24);
  paint(dome, (q) => {
    const c = blend(0x4a1f22, 0x6f9b92, smooth(-5, 0.5, q.y));
    return c.lerp(new THREE.Color(0xf6e3c4), smooth(1.5, 10, q.y));
  });
  room.add(new THREE.Mesh(dome, new THREE.MeshBasicNodeMaterial({ vertexColors: true, side: THREE.BackSide })));
  const bright = (hex, k) => new THREE.Color(hex).multiplyScalar(k);
  add(new THREE.PlaneGeometry(7, 4.5), bright(0xfff2d8, 3.2), [-6, 5.5, 6], true);   // key light
  add(new THREE.PlaneGeometry(2.6, 5), bright(0xbcd4ff, 2.2), [8, 1.5, 2], true);      // window
  add(new THREE.PlaneGeometry(4, 1.6), bright(0xffc07a, 2.4), [4, -0.5, 8], true);     // fire glow
  add(new THREE.PlaneGeometry(9, 2), bright(0xfff6e8, 1.5), [0, 8, -3], true);
  for (let i = 0; i < 9; i++) add(new THREE.SphereGeometry(0.22, 8, 6), bright([0xff4d4d, 0xffc928, 0x4fd66a, 0x4fa8ff, 0xff7fd0][i % 5], 4), [-8 + i * 2, 3.4 + (i % 2) * 0.3, -7.5]);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const texture = pmrem.fromScene(room, 0.035).texture;
  pmrem.dispose();
  room.traverse((m) => { if (m.isMesh) { m.geometry.dispose(); m.material.dispose(); } });
  return texture;
}
