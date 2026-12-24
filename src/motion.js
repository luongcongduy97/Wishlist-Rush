// Small physics for animation: damped springs and rigid bits that fall, bounce and settle.
// Sub-stepped so 30, 60 and 120 frames a second all move the same way (the idea comes from the author's aquarium game).
const H = 1 / 120;
const steps = (dt) => Math.max(1, Math.min(8, Math.ceil(dt / H - 1e-6)));

/** A damped spring pulling `x` towards `to`. k = stiffness, c = damping (less damping = more wobble). */
export class Spring {
  constructor(k = 170, c = 12, x = 0) {
    this.k = k;
    this.c = c;
    this.x = this.to = x;
    this.v = 0;
  }
  step(dt, to = this.to) {
    this.to = to;
    const n = steps(dt), h = dt / n;
    for (let i = 0; i < n; i++) {
      this.v += ((to - this.x) * this.k - this.v * this.c) * h;
      this.x += this.v * h;
    }
    return this.x;
  }
  kick(v) { this.v += v; }
  set(x) { this.x = this.to = x; this.v = 0; }
}

/** Squash and stretch that keeps the volume: positive = tall, negative = flat. */
export function squashScale(o, s, base = 1) {
  const y = Math.max(0.35, 1 + s), side = 1 / Math.sqrt(y);
  o.scale.set(side * base, y * base, side * base);
}

/**
 * One falling thing with a floor under it: gravity, air drag, bounce and friction.
 * `floor(body)` returns the height of whatever is below.
 */
export function fall(b, dt, { gravity = 9.8, drag = 0.15, bounce = 0.42, friction = 0.72, floor = () => -1.2 } = {}) {
  const n = steps(dt), h = dt / n;
  let hit = 0;
  for (let i = 0; i < n; i++) {
    b.v.y -= gravity * h;
    b.v.multiplyScalar(1 / (1 + drag * h));
    b.p.addScaledVector(b.v, h);
    const y = floor(b);
    if (b.p.y < y) {
      b.p.y = y;
      if (b.v.y >= 0) continue;   // already on the way up
      if (b.v.y < -0.6) hit = Math.max(hit, -b.v.y);
      b.v.y = b.v.y < -0.6 ? -b.v.y * bounce : 0;
      b.v.x *= friction;
      b.v.z *= friction;
      b.w.multiplyScalar(friction);
    }
  }
  b.r.x += b.w.x * dt;
  b.r.y += b.w.y * dt;
  b.r.z += b.w.z * dt;
  return hit;   // how hard it landed this frame, 0 = it did not
}
