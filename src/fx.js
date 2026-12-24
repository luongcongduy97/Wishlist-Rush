// Effects: pooled GPU particles, rings on surfaces, confetti with real falling, light shafts, dust and candle flames.
// The particle pool works like the one in the author's aquarium game: the CPU only writes a slot when something is born,
// and the vertex shader moves it (p0 + v·(1−e^−kt)/k + ½gt²), so hundreds of particles cost next to nothing.
import * as THREE from 'three/webgpu';
import { attribute, uniform, vec2, vec3, vec4, float, step, smoothstep, clamp, max, min, exp, sin, cos, mix, length, dot, uv, positionLocal, atan, abs, pow, fract } from 'three/tsl';
import { BELT_Y, BELT_Z, BENCH_Y } from './room.js';

const U = { t: uniform(0), cr: uniform(new THREE.Vector3(1, 0, 0)), cu: uniform(new THREE.Vector3(0, 1, 0)), night: uniform(0), day: uniform(0) };
const tint = new THREE.Color(), rnd = (a, b) => a + Math.random() * (b - a), pick = (a) => a[(Math.random() * a.length) | 0];
const list = (c) => (Array.isArray(c) ? c : [c]);

/* ---------- instanced quads ---------- */
function quads(N, extra) {
  const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1);
  g.index = q.index;
  for (const k of ['position', 'uv', 'normal']) g.setAttribute(k, q.attributes[k]);
  const A = {};
  for (const [k, data] of Object.entries(extra)) {
    A[k] = new THREE.InstancedBufferAttribute(data ?? new Float32Array(N * 4), 4);
    g.setAttribute(k, A[k]);
  }
  g.instanceCount = N;
  return { g, A };
}
function layer(scene, geo, build, { additive = true, order = 8 } = {}) {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide });
  m.forceSinglePass = true;
  if (additive) m.blending = THREE.AdditiveBlending;
  build(m);
  const o = new THREE.Mesh(geo, m);
  o.frustumCulled = false;
  o.renderOrder = order;
  scene.add(o);
  return o;
}
function pool(scene, N, names, build, opts) {
  const { g, A } = quads(N, Object.fromEntries(names.map((k) => [k])));
  for (const a of Object.values(A)) a.setUsage(THREE.DynamicDrawUsage);
  const p = { A, N, i: 0, names };
  wipe(p);
  p.o = layer(scene, g, build, opts);
  return p;
}
const wipe = (p) => { const a = p.A[p.names[0]]; for (let i = 0; i < p.N; i++) a.array[i * 4 + 3] = -1e6; a.needsUpdate = true; };
function slot(p, ...rows) {
  const i = p.i;
  p.i = (p.i + 1) % p.N;
  p.names.forEach((k, n) => { const a = p.A[k]; a.array.set(rows[n], i * 4); a.addUpdateRange(i * 4, 4); a.needsUpdate = true; });
}

/* ---------- particles. kinds: 0 star, 1 soft puff, 2 glowing mote, 3 spark streak, 4 ring, 5 heart, 6 snowflake ---------- */
function particle(m) {
  const A = attribute('iA', 'vec4'), B = attribute('iB', 'vec4'), C = attribute('iC', 'vec4'), D = attribute('iD', 'vec4');
  const age = U.t.sub(A.w), k = clamp(age.div(B.w), 0, 1), al = step(0, age).mul(step(age, B.w));
  const is = (n) => step(n - 0.5, C.w).mul(step(C.w, n + 0.5));
  const drag = max(D.z, 0.001), ek = exp(drag.negate().mul(age));
  const sway = vec3(sin(age.mul(2.1).add(D.w.mul(6.28))), 0, cos(age.mul(1.6).add(D.w.mul(9)))).mul(0.09).mul(is(2).add(is(5)).add(is(6))).mul(min(age, 1.5));
  const p = A.xyz.add(B.xyz.mul(float(1).sub(ek).div(drag))).add(vec3(0, D.y.mul(0.5).mul(age).mul(age), 0)).add(sway);
  const vv = B.xyz.mul(ek).add(vec3(0, D.y.mul(age), 0)), sv = vec2(dot(vv, U.cr), dot(vv, U.cu)), sl = length(sv);
  const turn = is(6).mul(D.w.mul(6.28).add(age.mul(D.w.sub(0.5)).mul(3))).add(is(5).mul(sin(age.mul(3).add(D.w.mul(6.28))).mul(0.3))).add(is(0).mul(D.w.sub(0.5)));
  const dir = mix(vec2(sin(turn), cos(turn)), sv.div(max(sl, 0.0001)), is(3).mul(step(0.05, sl)));
  const stretch = float(1).add(min(sl.mul(0.7), 4).mul(is(3)));
  const size = D.x.mul(float(1).add(k.mul(1.7).mul(is(1))).add(k.mul(2.4).mul(is(4)))).mul(smoothstep(0, 0.12, k).mul(0.65).add(0.35)).mul(al);
  const q = positionLocal.xy, ax = U.cr.mul(dir.x).add(U.cu.mul(dir.y)), ay = U.cr.mul(dir.y.negate()).add(U.cu.mul(dir.x));
  m.positionNode = p.add(ax.mul(q.y.mul(size).mul(stretch))).add(ay.mul(q.x.mul(size))).sub(vec3(0, float(500).mul(float(1).sub(al)), 0));

  const u = uv().sub(0.5).mul(2), d = length(u), ang = atan(u.y, u.x);
  const twinkle = sin(age.mul(21).add(D.w.mul(40))).mul(0.3).add(0.7);
  const spike = exp(u.x.mul(u.x).mul(-240)).mul(exp(u.y.mul(u.y).mul(-3.4))).add(exp(u.y.mul(u.y).mul(-240)).mul(exp(u.x.mul(u.x).mul(-3.4))));
  const starK = exp(d.mul(d).mul(-18)).add(spike.mul(0.85).mul(twinkle));
  const puffK = smoothstep(0.2, 1, d.add(sin(ang.mul(5).add(D.w.mul(20))).mul(0.1))).oneMinus().mul(0.62);
  const moteK = exp(d.mul(d).mul(-6)).add(exp(d.mul(d).mul(-40)).mul(0.7));
  const sparkK = exp(u.x.mul(u.x).mul(-11).sub(u.y.mul(u.y).mul(3)));
  const rg = d.sub(0.74).div(0.09), ringK = exp(rg.mul(rg).negate());
  const hx = u.x.mul(1.3), hy = u.y.mul(1.3).add(0.12), h0 = hx.mul(hx).add(hy.mul(hy)).sub(1);
  const heartK = smoothstep(-0.05, 0.05, h0.mul(h0).mul(h0).sub(hx.mul(hx).mul(hy).mul(hy).mul(hy))).oneMinus();
  const flakeK = smoothstep(0.04, 0.1, d.mul(abs(sin(ang.mul(3)))).mul(0.34)).oneMinus().mul(smoothstep(0.75, 1, d).oneMinus()).add(exp(d.mul(d).mul(-14)));
  const shape = starK.mul(is(0)).add(puffK.mul(is(1))).add(moteK.mul(is(2))).add(sparkK.mul(is(3))).add(ringK.mul(is(4))).add(heartK.mul(is(5))).add(flakeK.mul(is(6)));
  const quick = smoothstep(0, 0.06, k).mul(pow(float(1).sub(k), 1.25)), stay = smoothstep(0, 0.08, k).mul(smoothstep(0.65, 1, k).oneMinus());
  const fade = mix(mix(quick, sin(k.mul(3.1416)), is(0)), stay, is(5).add(is(6)));
  const shine = exp(d.mul(d).mul(-28)).mul(is(0).add(is(3))).mul(0.8).add(exp(u.sub(vec2(-0.3, 0.3)).length().mul(-7)).mul(is(5)).mul(0.6));
  m.colorNode = vec4(C.xyz.add(vec3(shine)), clamp(shape.mul(fade).mul(al), 0, 1.5));
}

/* ---------- rings spreading over a flat surface ---------- */
function ripple(m) {
  const A = attribute('iA', 'vec4'), B = attribute('iB', 'vec4'), C = attribute('iC', 'vec4');
  const age = U.t.sub(A.w), k = clamp(age.div(B.y), 0, 1), al = step(0, age).mul(step(age, B.y)), q = positionLocal.xy.mul(2).mul(B.x).mul(al);
  m.positionNode = vec3(A.x.add(q.x), A.y.sub(float(500).mul(float(1).sub(al))), A.z.sub(q.y));
  const r = length(uv().sub(0.5)).mul(2), R = pow(k, 0.5).mul(0.86), w = k.mul(0.06).add(0.035);
  const band = (e) => { const d = r.sub(e).div(w); return exp(d.mul(d).negate()); };
  const flash = exp(r.mul(r).mul(-16)).mul(exp(age.mul(-13))).mul(0.8);
  const a = band(R).add(band(R.mul(0.62)).mul(0.5)).mul(pow(float(1).sub(k), 1.5)).add(flash).mul(B.z).mul(smoothstep(0.9, 1, r).oneMinus());
  m.colorNode = vec4(C.xyz, a.mul(al));
}

/* ---------- moonlight (and, once, sunlight) falling through the window ---------- */
function shafts(scene) {
  // [top x, top width, bottom x, bottom width, seed]
  const beams = [[-0.85, 0.5, -2.55, 1.15, 0.1], [0.1, 0.62, -1.2, 1.5, 0.45], [0.95, 0.42, 0.35, 1.0, 0.8]];
  const pos = [], uvs = [], seed = [], idx = [];
  beams.forEach(([tx, tw, bx, bw, s], i) => {
    for (const [x, y, z, u, v] of [[bx - bw / 2, -0.4, 0.7, 0, 0], [bx + bw / 2, -0.4, 0.7, 1, 0], [tx - tw / 2, 3.05, -2.34, 0, 1], [tx + tw / 2, 3.05, -2.34, 1, 1]]) { pos.push(x, y, z); uvs.push(u, v); seed.push(s); }
    const a = i * 4;
    idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 2 ? 1 : 0)), 3));
  g.setAttribute('aSeed', new THREE.Float32BufferAttribute(seed, 1));
  g.setIndex(idx);
  return layer(scene, g, (m) => {
    const x = uv().x.mul(2).sub(1), v = uv().y, s = attribute('aSeed', 'float');
    const prof = pow(clamp(float(1).sub(x.mul(x)), 0, 1), 1.8), ends = smoothstep(0, 0.5, v).mul(smoothstep(0.84, 1, v).oneMinus());
    const stri = sin(x.mul(8).add(s.mul(31)).add(sin(v.mul(3).add(U.t.mul(0.35))).mul(1.4))).mul(0.22).add(0.78);
    const breathe = sin(U.t.mul(0.45).add(s.mul(19))).mul(0.18).add(0.82);
    m.colorNode = vec4(mix(mix(vec3(0.62, 0.74, 1), vec3(0.5, 0.66, 1), U.night), vec3(1, 0.84, 0.5), U.day), prof.mul(ends).mul(stri).mul(breathe).mul(U.night.mul(0.14).add(U.day.mul(0.1)).add(0.036)));
  }, { order: 5 });
}

/* ---------- dust and golden motes drifting through the room ---------- */
function dust(scene, N = 170) {
  const data = new Float32Array(N * 4);
  for (let i = 0; i < data.length; i++) data[i] = Math.random();
  const { g } = quads(N, { aD: data });
  return layer(scene, g, (m) => {
    const R = attribute('aD', 'vec4'), t = U.t, rise = fract(R.y.add(t.mul(R.w.mul(0.5).add(0.5)).mul(U.night.mul(0.014).add(0.012))));
    const p = vec3(R.x.sub(0.5).mul(10).add(sin(t.mul(0.35).add(R.w.mul(20))).mul(0.2)), rise.mul(4).add(0.1).add(sin(t.mul(0.5).add(R.z.mul(30))).mul(0.06)), R.z.mul(3.4).sub(2.1).add(cos(t.mul(0.3).add(R.y.mul(11))).mul(0.15)));
    const size = R.w.mul(R.w).mul(0.045).add(0.016).mul(U.night.mul(0.5).add(1)), q = positionLocal.xy;
    m.positionNode = p.add(U.cr.mul(q.x.mul(size))).add(U.cu.mul(q.y.mul(size)));
    const d = length(uv().sub(0.5)).mul(2), tw = pow(sin(t.mul(R.x.add(0.8)).add(R.x.mul(40))).mul(0.5).add(0.5), 3).mul(0.8).add(0.2);
    const a = exp(d.mul(d).mul(-4.5)).mul(tw).mul(smoothstep(0, 0.12, rise)).mul(smoothstep(0.85, 1, rise).oneMinus()).mul(U.night.mul(0.45).add(0.4));
    m.colorNode = vec4(mix(vec3(1, 0.9, 0.62), vec3(1, 0.76, 0.3), U.night).mul(1.3), a);
  }, { order: 7 });
}

/* ---------- candle flames that lick and flicker, with a warm halo ---------- */
function flames(scene, spots) {
  const data = new Float32Array(spots.length * 4);
  spots.forEach(([x, y, z], i) => data.set([x, y, z, i * 7.3 + 1], i * 4));
  const flicker = (s) => sin(U.t.mul(13).add(s)).mul(0.5).add(sin(U.t.mul(23.7).add(s.mul(2.1))).mul(0.3)).add(sin(U.t.mul(7.1).add(s.mul(3.3))).mul(0.2));
  const make = (w, h, lift, build, order) => {
    const { g } = quads(spots.length, { aC: data });
    return layer(scene, g, (m) => {
      const C = attribute('aC', 'vec4'), f = flicker(C.w), q = positionLocal.xy;
      const lick = sin(U.t.mul(9).add(C.w)).mul(0.014).mul(q.y.add(0.5));
      m.positionNode = C.xyz.add(vec3(q.x.mul(w).add(lick), q.y.mul(h).mul(f.mul(0.1).add(1)).add(lift), 0.02));
      build(m, f);
    }, { order });
  };
  make(0.085, 0.19, 0.045, (m, f) => {
    const x = uv().x.mul(2).sub(1), v = uv().y, half = sin(pow(v, 0.55).mul(3.1416)).mul(0.8).mul(float(1).sub(v.mul(0.45)));
    const body = smoothstep(0.3, 1, abs(x).div(max(half, 0.001))).oneMinus().mul(step(0.01, half));
    m.colorNode = vec4(mix(vec3(1.6, 0.55, 0.08), vec3(2.2, 1.7, 0.7), body.mul(smoothstep(0.1, 0.55, v).oneMinus())), body.mul(f.mul(0.12).add(0.82)));
  }, 6);
  make(0.95, 0.95, 0.03, (m, f) => {
    const d = length(uv().sub(0.5)).mul(2);
    m.colorNode = vec4(1, 0.55, 0.18, exp(d.mul(d).mul(-6)).mul(f.mul(0.06).add(0.3)).mul(smoothstep(0.75, 1, d).oneMinus()));
  }, 5);
}

/* ---------- the sunburst behind a finished toy ---------- */
function sunburst(scene) {
  const op = uniform(0), col = uniform(new THREE.Color(1, 0.85, 0.4));
  const o = layer(scene, new THREE.PlaneGeometry(1, 1), (m) => {
    const u = uv().sub(0.5).mul(2), d = length(u), a = atan(u.y, u.x);
    const rays = pow(sin(a.mul(10).add(U.t.mul(1.3))).mul(0.5).add(0.5), 4).mul(0.55).add(pow(sin(a.mul(6).sub(U.t.mul(0.8))).mul(0.5).add(0.5), 7));
    const body = rays.mul(smoothstep(0.25, 1, d).oneMinus()).mul(smoothstep(0, 0.2, d)).add(exp(d.mul(d).mul(-7)).mul(0.5));
    m.colorNode = vec4(col, body.mul(op).mul(0.6));
  }, { order: 4 });
  o.visible = false;
  return { o, op, col, t0: 0, dur: 1, size: 1 };
}

/* ---------- confetti: flat bits of paper that flutter down, land and fade ---------- */
function confettiPool(scene, N = 260) {
  const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.32, metalness: 0.2, side: THREE.DoubleSide });
  const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.062, 0.095), m, N);
  mesh.frustumCulled = false;
  const bits = Array.from({ length: N }, () => ({ on: false, p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Euler(), w: new THREE.Vector3(), life: 0, rest: 0, s: 1, ph: 0 }));
  const dummy = new THREE.Object3D();
  dummy.scale.setScalar(0);
  dummy.updateMatrix();
  for (let i = 0; i < N; i++) { mesh.setMatrixAt(i, dummy.matrix); mesh.setColorAt(i, tint.set(0xffffff)); }
  scene.add(mesh);
  return { mesh, bits, dummy, i: 0, live: 0 };
}
const floorAt = (p) => {
  if (p.x * p.x + p.z * p.z < 0.92 && p.y > BENCH_Y - 0.15) return BENCH_Y + 0.012;
  if (Math.abs(p.z - BELT_Z) < 0.62 && p.y > BELT_Y - 0.15) return BELT_Y + 0.035;
  return -1.18;
};
function updateConfetti(c, dt, t) {
  if (!c.live) return;
  let live = 0;
  c.bits.forEach((b, i) => {
    if (!b.on) return;
    b.life -= dt;
    if (!b.rest) {
      b.v.y -= 6 * dt;
      b.v.multiplyScalar(1 / (1 + 1.5 * dt));
      if (b.v.y < -0.85) b.v.y += (-0.85 - b.v.y) * Math.min(1, dt * 6);   // paper falls slowly
      b.v.x += Math.sin(t * 6 + b.ph) * 1.4 * dt;                           // and flutters as it goes
      b.v.z += Math.cos(t * 4.6 + b.ph) * 0.9 * dt;
      b.p.addScaledVector(b.v, dt);
      b.r.x += b.w.x * dt; b.r.y += b.w.y * dt; b.r.z += b.w.z * dt;
      const y = floorAt(b.p);
      if (b.p.y <= y && b.v.y < 0) { b.p.y = y; b.rest = 1; b.r.set(-Math.PI / 2, 0, b.r.z); b.life = Math.min(b.life, rnd(0.6, 1.4)); }
    }
    if (b.life <= 0) b.on = false; else live++;
    c.dummy.position.copy(b.p);
    c.dummy.rotation.copy(b.r);
    c.dummy.scale.setScalar(b.on ? b.s * Math.min(1, b.life * 3) : 0);
    c.dummy.updateMatrix();
    c.mesh.setMatrixAt(i, c.dummy.matrix);
  });
  c.live = live;
  c.mesh.instanceMatrix.needsUpdate = true;
}

export function buildFx(scene, candleSpots) {
  const glow = pool(scene, 700, ['iA', 'iB', 'iC', 'iD'], particle, { additive: true, order: 9 });
  const soft = pool(scene, 300, ['iA', 'iB', 'iC', 'iD'], particle, { additive: false, order: 8 });
  const rings = pool(scene, 48, ['iA', 'iB', 'iC'], ripple, { order: 6 });
  const paperBits = confettiPool(scene), burst = sunburst(scene);
  const extras = [shafts(scene), dust(scene)];
  flames(scene, candleSpots);

  const born = (p, kind, x, y, z, vx, vy, vz, life, colour, size, gravity = 0, drag = 0.001, delay = 0, boost = 1) => {
    tint.set(colour).multiplyScalar(boost);
    slot(p, [x, y, z, U.t.value + delay], [vx, vy, vz, life], [tint.r, tint.g, tint.b, kind], [size, gravity, drag, Math.random()]);
  };
  const fx = {
    /** Twinkling stars thrown outwards. */
    sparks(x, y, z, n, colours, { power = 2.4, size = 0.2, gravity = -3.4, drag = 1.6, up = 0.4, life = 0.8, delay = 0, spread = 0.1 } = {}) {
      colours = list(colours);
      for (let i = 0; i < n; i++) {
        const a = Math.random() * 6.283, e = rnd(-0.35, 1), v = power * rnd(0.35, 1.1);
        born(glow, 0, x + rnd(-spread, spread), y + rnd(-spread, spread), z + rnd(-spread, spread), Math.cos(a) * Math.cos(e) * v, Math.sin(e) * v + power * up, Math.sin(a) * Math.cos(e) * v * 0.6, life * rnd(0.6, 1.25), colours[i % colours.length], size * rnd(0.55, 1.35), gravity, drag, delay + rnd(0, 0.04), 1.7);
      }
    },
    /** Short bright streaks, like struck sparks. */
    streaks(x, y, z, n, colours, { power = 4, size = 0.09, life = 0.45, gravity = -5 } = {}) {
      colours = list(colours);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 6.283 + rnd(-0.25, 0.25), e = rnd(-0.2, 0.9), v = power * rnd(0.6, 1.15);
        born(glow, 3, x, y, z, Math.cos(a) * Math.cos(e) * v, Math.sin(e) * v, Math.sin(a) * Math.cos(e) * v * 0.6, life * rnd(0.7, 1.2), pick(colours), size * rnd(0.7, 1.2), gravity, 2.6, 0, 1.8);
      }
    },
    /** Soft clouds: dust kicked up, smoke, steam. */
    puff(x, y, z, n, colour, { size = 0.22, power = 0.7, life = 0.75, rise = 0.25, delay = 0, flat = true } = {}) {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 6.283 + rnd(-0.3, 0.3), v = power * rnd(0.5, 1.2);
        born(soft, 1, x + Math.cos(a) * 0.08, y + rnd(-0.03, 0.05), z + Math.sin(a) * 0.08, Math.cos(a) * v, rise * rnd(0.3, 1.3), Math.sin(a) * v * (flat ? 0.6 : 1), life * rnd(0.7, 1.3), colour, size * rnd(0.7, 1.3), 0.05, 2.2, delay);
      }
    },
    /** Glowing motes that drift up. */
    motes(x, y, z, n, colours, { spread = 0.6, size = 0.09, life = 1.6, rise = 0.35, delay = 0 } = {}) {
      colours = list(colours);
      for (let i = 0; i < n; i++) born(glow, 2, x + rnd(-spread, spread), y + rnd(-spread, spread) * 0.7, z + rnd(-spread, spread) * 0.5, rnd(-0.2, 0.2), rise * rnd(0.4, 1.4), rnd(-0.1, 0.1), life * rnd(0.7, 1.3), pick(colours), size * rnd(0.6, 1.4), 0, 0.5, delay + rnd(0, 0.25), 1.6);
    },
    aura(x, y, z, size, colour, life = 0.6, delay = 0) { born(glow, 4, x, y, z, 0, 0, 0, life, colour, size, 0, 0.001, delay, 1.4); },
    hearts(x, y, z, n, { spread = 0.5, delay = 0 } = {}) {
      for (let i = 0; i < n; i++) born(soft, 5, x + rnd(-spread, spread), y + rnd(-0.2, 0.3), z + rnd(0, 0.3), rnd(-0.25, 0.25), rnd(0.5, 1), 0, rnd(1.3, 2), pick([0xff4d6d, 0xff7a93, 0xe5383b]), rnd(0.13, 0.24), 0, 0.5, delay + i * 0.09);
    },
    flakes(x, y, z, n, { spread = 1, size = 0.09, life = 2.6, fall = -0.45, delay = 0 } = {}) {
      for (let i = 0; i < n; i++) born(soft, 6, x + rnd(-spread, spread), y + rnd(-0.3, 0.6), z + rnd(-0.5, 0.5), rnd(-0.15, 0.15), fall * rnd(0.6, 1.4), 0, life * rnd(0.7, 1.3), 0xf4f8ff, size * rnd(0.5, 1.4), -0.04, 0.4, delay + rnd(0, 0.6));
    },
    /** A shockwave across the bench, the belt or the floor. */
    ring(x, y, z, radius, colour, { life = 0.6, strength = 1, delay = 0 } = {}) {
      tint.set(colour).multiplyScalar(1.5);
      slot(rings, [x, y, z, U.t.value + delay], [radius, life, strength, 0], [tint.r, tint.g, tint.b, 0]);
    },
    confetti(x, y, z, n, colours, { power = 2.6, up = 2.2, spread = 0.15, size = 1 } = {}) {
      colours = list(colours);
      const c = paperBits;
      for (let i = 0; i < n; i++) {
        const b = c.bits[c.i], a = Math.random() * 6.283, v = power * rnd(0.3, 1);
        c.mesh.setColorAt(c.i, tint.set(colours[i % colours.length]));
        c.i = (c.i + 1) % c.bits.length;
        b.on = true; b.rest = 0; b.ph = rnd(0, 6.283); b.s = size * rnd(0.6, 1.25); b.life = rnd(2, 3.4);
        b.p.set(x + rnd(-spread, spread), y + rnd(-spread, spread), z + rnd(-spread, spread));
        b.v.set(Math.cos(a) * v, up * rnd(0.3, 1.2), Math.sin(a) * v * 0.6);
        b.r.set(rnd(0, 6), rnd(0, 6), rnd(0, 6));
        b.w.set(rnd(-11, 11), rnd(-11, 11), rnd(-7, 7));
      }
      c.live = c.bits.length;
      c.mesh.instanceColor.needsUpdate = true;
    },
    sunburst(x, y, z, size, colour, dur = 1.4) {
      burst.o.position.set(x, y, z);
      burst.col.value.set(colour);
      Object.assign(burst, { t0: U.t.value, dur, size });
      burst.o.visible = true;
      burst.op.value = 0;
      burst.o.scale.setScalar(size * 0.4);
    },
    mood(night, day = 0) { U.night.value = night; U.day.value = day; },
    /** Slow machines go without the big see-through decorations. */
    quality(high) { for (const o of extras) o.visible = high; },
    clear() {
      for (const p of [glow, soft, rings]) wipe(p);
      for (const b of paperBits.bits) if (b.on) b.life = 0;
      burst.o.visible = false;
    },
    update(dt, t, camera) {
      U.t.value = t;
      U.cr.value.setFromMatrixColumn(camera.matrixWorld, 0);
      U.cu.value.setFromMatrixColumn(camera.matrixWorld, 1);
      updateConfetti(paperBits, dt, t);
      if (burst.o.visible) {
        const k = (t - burst.t0) / burst.dur, grow = Math.min(1, k * 3.2);
        burst.op.value = Math.min(1, k * 7) * Math.min(1, Math.max(0, (1 - k) / 0.4));
        burst.o.scale.setScalar(burst.size * (0.4 + 0.6 * (1 + 2.7 * (grow - 1) ** 3 + 1.7 * (grow - 1) ** 2)));
        if (k >= 1) burst.o.visible = false;
      }
    },
  };
  return fx;
}
