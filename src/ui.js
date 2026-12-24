// Little effects on top of the page: sparkles, cookie crumbs, falling snow, confetti and a score that counts up.
let canvas, ctx, W = 0, H = 0, dpr = 1, calm = false, snowing = false, flake = 0, shown = 0, target = 0, scoreNode = null, dirty = false;
const bits = [], MAX = 420;
const rnd = (a, b) => a + Math.random() * (b - a), pick = (a) => a[(Math.random() * a.length) | 0];
const PARTY = ['#ffd23f', '#fff6e2', '#e5383b', '#3fa95a', '#4fa8ff', '#ff7fd0'], GOLD = ['#ffd23f', '#fff3b0', '#ffffff'];

export function init(reduced) {
  calm = reduced;
  canvas = document.getElementById('fx2d');
  ctx = canvas.getContext('2d');
  addEventListener('resize', size);
  size();
}
function size() {
  dpr = Math.min(devicePixelRatio || 1, 2);
  W = innerWidth; H = innerHeight;
  canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
}
const add = (b) => { if (bits.length >= MAX) bits.shift(); bits.push({ age: 0, rot: rnd(0, 6.28), spin: 0, g: 0, drag: 1, sway: 0, ...b }); };
const centre = (node) => { const r = node.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height }; };

/** Stars bursting out of an element. */
export function sparkle(node, n = 16, colours = GOLD) {
  if (calm || !node) return;
  const c = centre(node);
  if (!c.w) return;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283 + rnd(-0.3, 0.3), v = rnd(90, 300);
    add({ kind: 'star', x: c.x + Math.cos(a) * c.w * 0.3, y: c.y + Math.sin(a) * c.h * 0.3, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, life: rnd(0.45, 0.95), s: rnd(4, 11), c: pick(colours), g: 260, drag: 3.2, spin: rnd(-4, 4) });
  }
}
/** Santa takes a bite: crumbs fall from the cookie. */
export function crumbs(node) {
  if (!node) return;
  const c = centre(node);
  for (let i = 0; i < (calm ? 6 : 26); i++) add({ kind: 'crumb', x: c.x + rnd(-8, 16), y: c.y + rnd(-14, 6), vx: rnd(-130, 170), vy: rnd(-230, 30), life: rnd(0.7, 1.3), s: rnd(2.5, 6), c: pick(['#d99a4e', '#c1803a', '#5a2f18', '#eab875']), g: 900, drag: 0.6, spin: rnd(-12, 12) });
}
/** Paper (or snow) tumbling from the top of the screen for a few seconds. */
export function rain(secs, kind = 'paper') {
  if (calm) return;
  const n = Math.round(secs * (kind === 'snow' ? 70 : 38));
  for (let i = 0; i < n; i++) {
    const paper = kind === 'paper';
    add({ kind: paper ? 'paper' : 'snow', x: rnd(-40, W + 40), y: rnd(-H * (paper ? 0.9 : 1.1), -10), vx: rnd(-20, 20), vy: paper ? rnd(90, 210) : rnd(260, 480), life: paper ? secs + 1 : 1.7, s: paper ? rnd(5, 10) : rnd(2, 5), c: paper ? pick(PARTY) : '#ffffff', g: paper ? 12 : 0, drag: 0.05, spin: rnd(-9, 9), sway: paper ? rnd(30, 90) : rnd(10, 30) });
  }
}
/** Gentle snow over the menus. */
export function snowfall(on) { snowing = !!on; }
/** The score rolls up to its new value and hops. */
export function score(node, value) {
  scoreNode = node;
  if (value > target && !calm) { node.classList.remove('bump'); void node.offsetWidth; node.classList.add('bump'); }
  if (value < shown || calm) shown = value;
  target = value;
  node.textContent = Math.round(shown).toLocaleString('en-US');
}
const flashBox = () => document.getElementById('vignette');
/** A red blink round the edges of the screen. */
export function flash() {
  const v = flashBox();
  v.classList.remove('hurt');
  void v.offsetWidth;
  v.classList.add('hurt');
}

function star(s) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 6.283, r = i % 2 ? s * 0.28 : s;
    ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.fill();
}
export function update(dt) {
  if (shown !== target && scoreNode) {
    shown = Math.abs(target - shown) < 1.5 ? target : shown + (target - shown) * Math.min(1, dt * 9);
    scoreNode.textContent = Math.round(shown).toLocaleString('en-US');
  }
  if (snowing && !calm && (flake -= dt) <= 0) {
    flake = 0.09 * Math.max(1, 700 / W);
    add({ kind: 'snow', x: rnd(-40, W), y: -10, vx: rnd(4, 26), vy: rnd(28, 85), life: H / 40, s: rnd(1.2, 4.2), c: '#ffffff', sway: rnd(8, 30) });
  }
  if (!bits.length) {
    if (dirty) { ctx.clearRect(0, 0, canvas.width, canvas.height); dirty = false; }
    return;
  }
  dirty = true;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  for (let i = bits.length - 1; i >= 0; i--) {
    const b = bits[i];
    b.age += dt;
    if (b.age > b.life || b.y > H + 30) { bits.splice(i, 1); continue; }
    b.vy += b.g * dt;
    const d = 1 / (1 + b.drag * dt);
    b.vx *= d; b.vy *= d;
    b.x += (b.vx + Math.sin(b.age * 3 + b.rot) * b.sway) * dt;
    b.y += b.vy * dt;
    b.rot += b.spin * dt;
    const k = b.age / b.life;
    ctx.globalAlpha = b.kind === 'snow' ? 0.75 * Math.min(1, b.age * 3, (1 - k) * 4) : Math.min(1, (1 - k) * 2.5);
    ctx.fillStyle = b.c;
    ctx.setTransform(dpr, 0, 0, dpr, b.x * dpr, b.y * dpr);
    if (b.kind === 'snow') { ctx.beginPath(); ctx.arc(0, 0, b.s, 0, 6.283); ctx.fill(); continue; }
    ctx.rotate(b.rot);
    if (b.kind === 'star') star(b.s * (1 - k * 0.5));
    else if (b.kind === 'paper') { ctx.scale(1, Math.cos(b.age * 7 + b.rot * 2)); ctx.fillRect(-b.s / 2, -b.s * 0.8, b.s, b.s * 1.6); }
    else { ctx.beginPath(); ctx.moveTo(b.s, 0); ctx.lineTo(0, b.s * 0.8); ctx.lineTo(-b.s * 0.8, -b.s * 0.2); ctx.lineTo(b.s * 0.1, -b.s * 0.8); ctx.fill(); }
  }
  ctx.globalAlpha = 1;
}
