// Wishlist Rush: rules, letters and screens. All timing runs on the game clock so pausing is safe.
import * as THREE from 'three/webgpu';
import * as S from './scene.js';
import { PARTS, TOY_PARTS, layout } from './parts.js';
import { WISHES, ACTS, WRONG, LATE, SANTA } from './wishes.js';

const $ = (id) => document.getElementById(id);
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
const pick = (a) => a[(Math.random() * a.length) | 0];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const MAX_COOKIES = 5;

/* ---------- game clock: tweens and delayed calls ---------- */
let now = 0, jobs = [], paused = false;
const after = (sec, fn) => { const j = { at: now + sec, fn }; jobs.push(j); return j; };
const ease = {
  out: (k) => 1 - (1 - k) ** 3,
  in: (k) => k * k * k,
  io: (k) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2),
  back: (k) => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2,
  lin: (k) => k,
};
const tween = (dur, fn, e = ease.out, done) => jobs.push({ from: now, dur, fn, e, done });
function runJobs() {
  const list = jobs;
  jobs = [];
  for (const j of list) {
    if (j.dead) continue;
    if (j.at != null) { if (now >= j.at) j.fn(); else jobs.push(j); continue; }
    const k = clamp((now - j.from) / j.dur, 0, 1);
    j.fn(j.e(k), k);
    if (k < 1) jobs.push(j); else j.done?.();
  }
}

/* ---------- state ---------- */
const G = { state: 'boot', wish: -1, cookies: MAX_COOKIES, score: 0, streak: 0, granted: 0, wrong: 0, worst: null, got: [], time: 0, left: 0, taps: 0, gift: null, lock: 0, seen: false };
const belt = { items: [], speed: 0.6, target: 0.6, since: 0, next: 0, on: true, queue: null };
let pics = {}, toyParts = [], wish = null;

/* ---------- belt ---------- */
const onBelt = (id) => belt.items.some((i) => i.id === id && !i.gone);
const needed = () => (wish && (G.state === 'pick' || G.state === 'intro') ? wish.parts.filter((p) => !G.got.includes(p)) : []);
function nextPart() {
  if (belt.queue) return belt.queue[belt.next++ % belt.queue.length];
  const need = needed().filter((p) => !onBelt(p));
  if (need.length && (belt.since >= 2 || Math.random() < 0.42)) { belt.since = 0; return pick(need); }
  belt.since++;
  const bad = (id) => onBelt(id) || (wish && wish.parts.includes(id));
  if (!onBelt('socks') && Math.random() < 0.12) return 'socks';
  let pool = TOY_PARTS.filter((id) => !bad(id));
  if (wish && wish.act > 0 && Math.random() < 0.5) {   // look-alikes: same kind of part as one on the list
    const slots = wish.parts.map((p) => PARTS[p].slot), near = pool.filter((id) => slots.includes(PARTS[id].slot));
    if (near.length) pool = near;
  }
  return pick(pool);
}
function updateBelt(dt) {
  belt.speed += (belt.target - belt.speed) * Math.min(1, dt * 3);
  let first = Infinity;
  for (const it of belt.items) {
    if (it.gone) continue;
    it.x += belt.speed * dt;
    it.root.position.x = it.x;
    it.obj.rotation.y = Math.sin(now * 1.6 + it.seed) * 0.4;
    first = Math.min(first, it.x);
    if (it.x > S.view.right) { S.drop(it.root); it.gone = true; }
  }
  belt.items = belt.items.filter((i) => !i.gone);
  const gap = belt.queue ? 1.75 : 1.3;
  if (belt.on && first - S.view.left > gap) {
    const id = nextPart();
    if (id) spawn(id, Math.min(S.view.left, first - gap));
  }
}
function spawn(id, x) {
  const it = S.beltItem(id);
  it.x = x;
  it.seed = Math.random() * 6;
  it.root.position.x = x;
  belt.items.push(it);
}
function clearBelt() { belt.items.forEach((i) => S.drop(i.root)); belt.items = []; }

/* ---------- letter ---------- */
function rich(node, text) {   // *bold* and ~struck~, built from text nodes only
  node.textContent = '';
  for (const bit of text.split(/(\*[^*]+\*|~[^~]+~)/)) {
    if (!bit) continue;
    if (bit[0] === '*') node.append(el('b', '', bit.slice(1, -1)));
    else if (bit[0] === '~') node.append(el('s', '', bit.slice(1, -1)));
    else node.append(bit);
  }
}
function showLetter(w) {
  const L = $('letter');
  L.className = 'letter in' + (w.santa ? ' santa' : '');
  $('l-hi').textContent = w.santa ? 'Dear elf,' : 'Dear Santa,';
  rich($('l-text'), w.text);
  $('l-from').textContent = w.santa ? 'S. Claus, age 1,756' : `${w.name}, ${w.who ? w.who + ', ' : ''}age ${w.age}`;
  const list = $('l-list');
  list.textContent = '';
  if (w.santa) {
    const li = el('li', 'wish');
    li.append(el('i', 'tick'), el('span', '', SANTA.item));
    list.append(li);
  } else {
    for (const p of w.parts) {
      const li = el('li', 'slot');
      li.dataset.part = p;
      if (w.clue === 'icons') { li.append(img(p), el('span', '', PARTS[p].label)); } else li.append(el('em', '', '?'));
      list.append(li);
    }
  }
  $('l-stamp').className = 'stamp';
  $('ask').hidden = true;
  $('timer').hidden = !w.time;
}
const img = (p) => { const i = new Image(); i.src = pics[p]; i.alt = ''; i.draggable = false; return i; };
function tick(p) {
  const li = [...$('l-list').children].find((n) => n.dataset.part === p);
  if (!li) return;
  li.textContent = '';
  li.append(img(p), el('span', '', PARTS[p].label));
  li.classList.add('ok');
}
function stamp(text, cls) { const s = $('l-stamp'); s.textContent = text; s.className = 'stamp on ' + cls; }

/* ---------- small UI ---------- */
let sayJob = null;
function say(who, text, bad, sec = 2.3) {
  const b = $('say');
  $('say-who').textContent = who;
  $('say-text').textContent = text;
  b.className = 'say';
  void b.offsetWidth;
  b.className = 'say on' + (bad ? ' bad' : '');
  if (sayJob) sayJob.dead = true;
  sayJob = after(sec, () => { b.className = 'say'; });
}
function hint(text) { const h = $('hint'); h.textContent = text || ''; h.classList.toggle('on', !!text); }
function banner(title, sub) {
  $('ban-t').textContent = title;
  $('ban-s').textContent = sub;
  $('banner').className = 'banner';
  void $('banner').offsetWidth;
  $('banner').className = 'banner on';
}
function hud() {
  const c = $('cookies');
  if (!c.children.length) for (let i = 0; i < MAX_COOKIES; i++) c.append($('cookie').content.cloneNode(true));
  [...c.children].forEach((n, i) => n.classList.toggle('eaten', i >= G.cookies));
  c.setAttribute('aria-label', `${G.cookies} cookies left`);
  $('score').textContent = G.score.toLocaleString('en-US');
  $('count').textContent = G.wish < 0 ? '' : G.wish < WISHES.length ? `Letter ${G.wish + 1} of ${WISHES.length}` : 'Last letter';
}
function screen(id) {
  for (const s of document.querySelectorAll('.screen')) s.hidden = s.id !== id;
  document.body.classList.toggle('playing', !id);
}

/* ---------- flow ---------- */
function start(from = 0) {
  jobs = [];
  sayJob = null;
  Object.assign(G, { state: 'intro', wish: from - 1, cookies: MAX_COOKIES, score: 0, streak: 0, granted: 0, wrong: 0, worst: null, gift: null, lock: 0 });
  clearToy();
  clearBelt();
  S.actors.box.root.visible = false;
  S.actors.santa.root.visible = false;
  S.actors.santa.mood = 'idle';
  belt.on = true;
  belt.queue = null;
  S.setMood(0);
  placeElf();
  $('say').className = 'say';
  $('letter').className = 'letter';
  hint('');
  screen(null);
  hud();
  nextWish();
}
function nextWish() {
  G.wish++;
  G.got = [];
  G.taps = 0;
  if (G.wish >= WISHES.length) { wish = null; return santaLetter(); }
  const w = WISHES[G.wish], newAct = G.wish === 0 || WISHES[G.wish - 1].act !== w.act;
  wish = w;
  G.state = 'intro';
  let wait = 0;
  if (newAct) {
    banner(ACTS[w.act].title, ACTS[w.act].sub);
    if (G.wish && G.cookies < MAX_COOKIES) { G.cookies++; after(0.5, () => say('Mrs. Claus', 'Fresh cookie. Do not waste it.', false)); }
    wait = 1.5;
  }
  hud();
  belt.target = w.speed;
  after(wait, () => {
    showLetter(w);
    belt.since = 2;
    after(0.35, () => {
      G.state = 'pick';
      G.time = G.left = w.time;
      if (G.wish === 0) hint('Tap the parts on the list');
      else if (G.wish === WISHES.findIndex((x) => x.clue === 'riddle')) hint('Work out what they mean');
    });
  });
}
function choose(it) {
  if (G.state === 'santa-pick') return chooseGift(it);
  if (G.state !== 'pick' || now < G.lock) return;
  if (G.got.includes(it.id)) return;
  if (wish.parts.includes(it.id)) {
    G.got.push(it.id);
    grab(it);
    tick(it.id);
    if (G.got.length === wish.parts.length) { G.state = 'built'; hint(''); after(0.5, built); }
  } else {
    mistake(it.id);
    fling(it);
  }
}
function grab(it) {
  const i = belt.items.indexOf(it);
  if (i >= 0) belt.items.splice(i, 1);
  S.mood('grab');
  S.toStage(it.obj, S.actors.toy);
  S.drop(it.root);
  toyParts.push({ id: it.id, obj: it.obj });
  arrange();
}
function arrange() {
  const at = layout(toyParts.map((p) => p.id));
  for (const p of toyParts) {
    const from = p.obj.position.clone(), s0 = p.obj.scale.x, r0 = p.obj.rotation.y, to = new THREE.Vector3(...at[p.id]), far = from.distanceTo(to) > 1;
    p.job && (p.job.dead = true);
    tween(far ? 0.42 : 0.25, (e, k) => {
      p.obj.position.lerpVectors(from, to, e);
      if (far) p.obj.position.y += Math.sin(k * Math.PI) * 0.7;
      p.obj.rotation.y = r0 * (1 - e) + (far ? e * Math.PI * 2 : 0);
      p.obj.scale.setScalar(s0 + (1 - s0) * e);
    }, far ? ease.io : ease.out, () => { p.obj.rotation.y = 0; if (far) { squash(); S.burst(to.x, S.BENCH_Y + to.y + 0.3, 0.3, 6, [0xffffff, 0xffe08a], 1.6, 0.1); } });
    p.job = jobs[jobs.length - 1];
  }
}
function squash(a = 0.22) {
  const t = S.actors.toy;
  tween(0.35, (_, k) => { const s = Math.sin(k * Math.PI * 3) * (1 - k) * a; t.scale.set(1 + s, 1 - s, 1 + s); }, ease.lin, () => t.scale.setScalar(1));
}
function clearToy() {
  S.actors.toy.clear();
  S.actors.toy.visible = true;
  S.actors.toy.position.set(0, S.BENCH_Y, 0);
  S.actors.toy.scale.setScalar(1);
  S.actors.toy.rotation.set(0, 0, 0);
  toyParts = [];
}
function fling(it) {
  const i = belt.items.indexOf(it);
  if (i >= 0) belt.items.splice(i, 1);
  const p = it.root.position.clone(), dir = Math.random() < 0.5 ? -1 : 1;
  tween(0.95, (_, k) => {
    it.root.position.set(p.x + dir * k * 2.2, p.y + 5.2 * k - 7.5 * k * k, p.z + k * 2.2);
    it.root.rotation.set(k * 5, 0, -dir * k * 9);
  }, ease.lin, () => S.drop(it.root));
}
function loseCookie() {
  G.cookies--;
  G.streak = 0;
  hud();
  $('cookies').classList.remove('hit');
  void $('cookies').offsetWidth;
  $('cookies').classList.add('hit');
  S.mood('oops');
}
function mistake(id) {
  G.lock = now + 0.45;
  G.wrong++;
  const line = pick(WRONG[id]);
  G.worst = { name: wish.name, part: (PARTS[id].plural ? '' : 'a ') + PARTS[id].label.toLowerCase(), line };
  loseCookie();
  $('letter').classList.remove('shake');
  void $('letter').offsetWidth;
  $('letter').classList.add('shake');
  say(wish.name, line, true);
  if (G.cookies <= 0) lose();
}
function late() {
  const line = pick(LATE);
  G.worst ??= { name: wish.name, part: null, line };
  G.state = 'late';
  loseCookie();
  stamp('Too late', 'bad');
  say(wish.name, line, true);
  hint('');
  if (G.cookies <= 0) return lose();
  after(1.6, () => { clearToy(); S.actors.box.root.visible = false; $('letter').className = 'letter out'; after(0.3, nextWish); });
}
function lose() {
  G.state = 'over';
  hint('');
  belt.target = 0;
  after(1.7, () => {
    const o = G.worst;
    $('over-line').textContent = o ? `${o.name} ${o.part ? 'got ' + o.part : 'waited all night'}: “${o.line}”` : '';
    stats($('over-stats'));
    screen('over');
  });
}
function stats(box) {
  box.textContent = '';
  for (const [k, v] of [['Letters granted', `${G.granted} of ${WISHES.length}`], ['Wrong parts', G.wrong], ['Score', G.score.toLocaleString('en-US')]]) {
    const d = el('div');
    d.append(el('b', '', v), el('span', '', k));
    box.append(d);
  }
}

/* ---------- wrap and send ---------- */
function built() {
  S.mood('yay');
  const t = S.actors.toy;
  tween(0.6, (e) => { t.rotation.y = e * Math.PI * 2; t.position.y = S.BENCH_Y + Math.sin(e * Math.PI) * 0.35; }, ease.io, () => { t.rotation.y = 0; });
  after(0.7, () => {
    if (G.state !== 'built' && G.state !== 'santa-built') return;
    S.box.reset();
    const b = S.actors.box.root;
    tween(0.22, (e) => { t.scale.setScalar(1 - 0.95 * e); }, ease.in, () => { t.visible = false; });
    tween(0.35, (e) => { b.scale.setScalar(Math.max(0.01, e)); }, ease.back);
    S.burst(0, 1.5, 0.4, 14, [0xffffff, 0xf3e3c8], 2.2, 0.22, 2);
    G.taps = 0;
    G.state = G.state === 'santa-built' ? 'santa-wrap' : 'wrap';
    if (G.left && G.left < 4) G.left = 4;
    hint('Wrap it! Tap 3 times');
  });
}
function tapStage() {
  if (now < G.lock) return;
  if (G.state === 'wrap' || G.state === 'santa-wrap') {
    G.taps++;
    G.lock = now + 0.08;
    S.box.step(G.taps);
    const b = S.actors.box.root;
    tween(0.28, (_, k) => { const s = Math.sin(k * Math.PI * 2.5) * (1 - k) * 0.2; b.scale.set(1 + s, 1 - s, 1 + s); }, ease.lin, () => b.scale.setScalar(1));
    S.burst(0, 1.6, 0.7, 5, [0xffe08a, 0xffffff], 1.8, 0.09);
    if (G.taps < 3) return hint(`Wrap it! Tap ${3 - G.taps} more`);
    G.state = G.state === 'wrap' ? 'send' : 'santa-send';
    G.lock = now + 0.2;
    hint(G.state === 'send' ? 'Send it! Tap again' : 'Give it to him. Tap');
  } else if (G.state === 'send') send();
  else if (G.state === 'santa-send') giveSanta();
}
function send() {
  G.state = 'sent';
  hint('');
  const b = S.actors.box.root, w = wish;
  tween(0.14, (e) => { b.scale.set(1 + 0.2 * e, 1 - 0.3 * e, 1 + 0.2 * e); }, ease.out, () => {
    S.burst(0, 1.2, 0.3, 14, [0xffffff, 0xe5383b, 0x3fa95a, 0xffd23f], 3, 0.13);
    tween(0.4, (e) => { b.position.y = S.BENCH_Y + e * 6; b.scale.set(1 - 0.3 * e, 1 + 0.4 * e, 1 - 0.3 * e); }, ease.in, () => { b.visible = false; });
  });
  G.granted++;
  G.streak++;
  const fast = w.time ? G.left / w.time : 0.5;
  G.score += 100 + Math.round(fast * 100) + Math.min(G.streak - 1, 5) * 20;
  stamp('Granted', 'good');
  S.mood('yay');
  clearToy();
  say(w.name, w.yes, false, 2);
  hud();
  after(1.35, () => { $('letter').className = 'letter out'; });
  after(1.65, nextWish);
}

/* ---------- the last letter ---------- */
function santaLetter() {
  G.state = 'santa-intro';
  hud();
  belt.on = false;
  belt.target = 1.5;
  tween(1.6, (e) => S.setMood(e), ease.io);
  banner('Midnight', 'All done! ...Wait. One more letter.');
  after(2.6, () => {
    belt.target = 0;
    clearBelt();
    showLetter({ santa: true, text: SANTA.text, time: 0 });
    after(1.8, () => { G.state = 'santa-ask'; const a = $('ask'); a.textContent = `“${SANTA.ask}”`; a.hidden = false; });
  });
}
function askSanta() {
  if (G.state !== 'santa-ask') return;
  G.state = 'santa-asked';
  $('ask').hidden = true;
  $('l-list').firstChild.classList.add('ok');
  const s = S.actors.santa.root, x0 = S.view.right + 1.5;
  s.visible = true;
  tween(1.5, (e, k) => { s.position.x = x0 + (santaX() - x0) * e; s.rotation.z = Math.sin(k * 22) * 0.05 * (1 - k); }, ease.out);
  const elf = S.actors.elf.root, e0 = elf.position.x;
  tween(1.1, (e) => { elf.position.x = e0 + (-santaX() - e0) * e; }, ease.io);
  after(1.7, () => say('Santa', SANTA.asked[0], false, 1.6));
  after(3.5, () => say('Santa', SANTA.asked[1], false, 2.4));
  after(6.1, () => {
    say('Santa', SANTA.after, false, 4);
    belt.queue = SANTA.gifts;
    belt.next = 0;
    belt.on = true;
    belt.target = 0.75;
    G.state = 'santa-pick';
    hint('Pick a present for Santa');
  });
}
const santaX = () => (S.view.portrait ? 1.35 : 1.75);
function chooseGift(it) {
  G.gift = it.id;
  G.state = 'santa-built';
  G.left = 0;
  hint('');
  belt.on = false;
  belt.target = 1.5;
  grab(it);
  after(0.6, built);
}
function giveSanta() {
  G.state = 'santa-given';
  hint('');
  const b = S.actors.box.root, t = S.actors.toy, sx = santaX();
  tween(0.7, (e, k) => { b.position.set(sx * 0.62 * e, S.BENCH_Y + Math.sin(k * Math.PI) * 1.1 - 0.3 * e, 0.75 * e); }, ease.io);
  after(1.3, () => {
    b.visible = false;
    S.burst(sx * 0.62, 1.5, 0.9, 40, [0xffffff, 0xe5383b, 0x3fa95a, 0xffd23f], 3.4, 0.16);
    t.visible = true;
    t.position.set(sx * 0.62, 0.9, 0.95);
    tween(0.5, (e) => t.scale.setScalar(Math.max(0.01, e)), ease.back);
    S.actors.santa.mood = 'happy';
    S.mood('yay');
    G.granted++;
    G.score += 500;
    hud();
    stamp('Granted', 'good');
    say('Santa', SANTA.yes[G.gift], false, 4.2);
  });
  after(5.8, () => {
    G.state = 'end';
    $('end-line').textContent = SANTA.end[G.gift];
    stats($('end-stats'));
    $('end-stats').firstChild.firstChild.textContent = `${G.granted} of ${WISHES.length + 1}`;
    screen('end');
  });
}

/* ---------- input ---------- */
function hit(x, y) {
  let best = null, bd = Infinity;
  for (const it of belt.items) {
    const c = S.screenOf(it.root, 0.45), r = Math.abs(S.project(new THREE.Vector3(it.x + 0.62, S.BELT_Y, S.BELT_Z)).x - c.x);
    const dx = Math.abs(x - c.x), dy = Math.abs(y - c.y);
    if (dx < r && dy < r * 1.5 && dx < bd) { bd = dx; best = it; }
  }
  return best;
}
function down(e) {
  if (paused || !document.body.classList.contains('playing') || e.button > 0) return;
  if (G.state === 'pick' || G.state === 'santa-pick') { const it = hit(e.clientX, e.clientY); if (it) choose(it); } else tapStage();
}

/* ---------- arrow over the first letter's parts ---------- */
function guide() {
  const g = $('guide');
  let show = null;
  if (G.wish === 0 && G.state === 'pick') show = belt.items.filter((i) => needed().includes(i.id) && i.x > S.view.left + 1.1).sort((a, b) => b.x - a.x)[0];
  g.hidden = !show;
  if (show) { const p = S.screenOf(show.root, 1.25); g.style.transform = `translate(${p.x}px,${p.y - 8 + Math.sin(now * 8) * 7}px)`; }
}

/* ---------- loop ---------- */
let last = 0, slow = 0, frames = 0;
function step(dt) {
  now += dt;
  runJobs();
  updateBelt(dt);
  if (G.time && (G.state === 'pick' || G.state === 'built' || G.state === 'wrap' || G.state === 'send')) {
    if (G.state !== 'built') G.left -= dt;
    $('time').style.transform = `scaleX(${clamp(G.left / G.time, 0, 1)})`;
    $('timer').classList.toggle('low', G.left < 7);
    if (G.left <= 0) late();
  }
  S.update(dt, now, belt.speed);
}
function frame(ms) {
  const raw = (ms - last) / 1000;
  last = ms;
  if (!paused) for (let i = window.__wr?.speed ?? 1; i > 0; i--) step(clamp(raw, 0, 0.05));
  guide();
  S.render();
  if (raw < 0.25 && !document.hidden && ++frames > 30) {   // drop resolution on slow machines, never below 1x
    slow = slow * 0.95 + raw * 0.05;
    if (slow > 0.026 && S.view.pr > 1) { S.setPixelRatio(Math.max(1, S.view.pr - 0.25)); slow = 0.016; frames = 0; fit(); }
  }
}
function fit() {
  const W = innerWidth, H = innerHeight, portrait = H > W;
  document.body.classList.toggle('portrait', portrait);
  const L = $('letter-zone').getBoundingClientRect();
  S.resize(W, H, portrait ? { x: 0, y: L.bottom, w: W, h: H - L.bottom } : { x: L.right, y: 0, w: W - L.right, h: H });
  if (!G.state.startsWith('santa')) placeElf();
}

function placeElf() { S.actors.elf.root.position.x = S.view.portrait ? 1.45 : 1.95; }

/* ---------- boot ---------- */
async function boot() {
  const bar = (p) => { $('load').style.width = p + '%'; };
  bar(15);
  const r = await S.init($('stage'));
  bar(45);
  S.setPixelRatio(1);
  pics = S.thumbnails(Object.keys(PARTS));
  bar(75);
  S.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  fit();
  await S.warmUp();
  bar(100);
  addEventListener('resize', fit);
  addEventListener('pointerdown', down);
  addEventListener('contextmenu', (e) => e.preventDefault());
  document.addEventListener('visibilitychange', () => { paused = document.hidden; });
  $('play').onclick = () => start();
  $('again').onclick = () => start();
  $('replay').onclick = () => start();
  $('ask').onclick = askSanta;
  $('about-open').onclick = () => $('about').showModal();
  $('about-close').onclick = () => $('about').close();
  G.state = 'title';
  screen('title');
  if (/[?&]test\b/.test(location.search)) window.__wr = { G, belt, S, start, choose, tapStage, askSanta, needed, WISHES, speed: 1, step, down, now: () => now, screenOf: (i) => S.screenOf(i.root, 0.45), get wish() { return wish; } };
  r.setAnimationLoop(frame);
}
boot().catch((e) => {
  console.error(e);
  $('boot').textContent = 'Wishlist Rush needs WebGL 2 or WebGPU. Please try a recent version of Chrome, Edge, Firefox or Safari.';
});
