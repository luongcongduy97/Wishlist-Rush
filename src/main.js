// Wishlist Rush: rules, letters and screens. All timing runs on the game clock so pausing is safe.
import * as THREE from 'three/webgpu';
import * as S from './scene.js';
import { PARTS, TOY_PARTS, layout } from './parts.js';
import { WISHES, ACTS, WRONG, LATE, SANTA, STORY, RANKS } from './wishes.js';
import * as A from './audio.js';
import * as U from './ui.js';
import { logo } from './logo.js';

const $ = (id) => document.getElementById(id);
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
const pick = (a) => a[(Math.random() * a.length) | 0];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const MAX_COOKIES = 5;
const side = (x) => clamp(x / 5, -0.8, 0.8);   // where in the room something is, for the ears
const sideOf = (it) => side(it.x ?? 0);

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

/* ---------- scenes: lines and actions, one after another. A tap brings the next line. ---------- */
const VOICE = { Santa: 'santa', Harold: 'santa', 'Mrs. Claus': 'old', Ruth: 'old' };
const readTime = (text) => clamp(1.15 + text.length * 0.043, 1.5, 4);
let reel = null;
// steps: [who, line, seconds if it needs a pause] · { sec, run } · { ask, state, run }: a button that has to be pressed
// tail: how much of the last line's time to wait before moving on (the bubble itself stays up)
function playScene(steps, done, tail = 1) { reel = { steps, done, tail, i: 0, from: now, until: now, line: false }; }
function runScene() {
  while (reel && now >= reel.until) {
    const r = reel, s = r.steps[r.i++];
    if (!s) { reel = null; r.done?.(); return; }
    r.from = now;
    r.line = Array.isArray(s);
    if (r.line) {
      const [who, text, sec = readTime(text)] = s;
      say(who, text, false, sec + 0.25);
      A.speak(VOICE[who], text, { sec });
      r.until = now + sec * (r.i === r.steps.length ? r.tail : 1);
    } else if (s.ask) {
      r.until = Infinity;
      G.state = s.state;
      offer(s.ask, () => { r.until = now + 0.9; s.run?.(); });   // the elf gets to say it before anybody answers
    } else {
      r.until = now + s.sec;
      s.run?.();
    }
  }
}
function nudge() { if (reel?.line && now - reel.from > 0.35) reel.until = now; }
let answer = null;
function offer(text, fn) { const a = $('ask'); a.textContent = `“${text}”`; a.hidden = false; answer = fn; }
function press() { const fn = answer; answer = null; $('ask').hidden = true; A.play('ask'); A.speak('elf', $('ask').textContent, { sec: 1.5 }); fn?.(); }

/* ---------- state ---------- */
const G = { state: 'boot', wish: -1, done: [], cookies: MAX_COOKIES, score: 0, streak: 0, granted: 0, wrong: 0, worst: null, got: [], time: 0, left: 0, taps: 0, gift: null, lock: 0, seen: false };
const flying = new Set();   // wrong parts in mid-air
const belt = { items: [], speed: 0.6, target: 0.6, since: 0, next: 0, on: true, queue: null };
let pics = {}, urls = {}, toyParts = [], wish = null;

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
function clearBelt() { [...belt.items.map((i) => i.root), ...flying].forEach(S.drop); belt.items = []; flying.clear(); }

/* ---------- letter ---------- */
function rich(node, text, step = 0.035) {   // *bold* and ~struck~, built from text nodes only; each word arrives in turn
  node.textContent = '';
  let n = 0;
  for (const bit of text.split(/(\*[^*]+\*|~[^~]+~)/)) {
    if (!bit) continue;
    const mark = bit[0] === '*' ? 'b' : bit[0] === '~' ? 's' : '';
    const host = mark ? el(mark) : node;
    for (const word of (mark ? bit.slice(1, -1) : bit).split(/(\s+)/)) {
      if (!word) continue;
      if (/^\s+$/.test(word)) { host.append(word); continue; }
      const w = el('i', 'w', word);
      w.style.animationDelay = `${(n++ * step).toFixed(3)}s`;
      host.append(w);
    }
    if (mark) node.append(host);
  }
}
function showLetter(w) {
  const L = $('letter');
  L.className = 'letter in' + (w.santa ? ' santa' : '');
  $('l-hi').textContent = w.santa ? 'Dear elf,' : 'Dear Santa,';
  rich($('l-text'), w.text, 0.045);
  rich($('l-from'), w.santa ? SANTA.from : `${w.name}, ${w.who ? w.who + ', ' : ''}age ${w.age}`, 0);
  postmark(w.mark);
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
function postmark(mark) {
  const m = $('l-mark');
  m.hidden = !mark;
  m.textContent = '';
  if (mark) m.append(el('span', '', mark[0]), el('b', '', mark[1]));
}
// other things that turn up where the letters do: the back of a photo, a page of the calendar
function showCard(cls, hi, text, from, ...items) {
  $('letter').className = 'letter in ' + cls;
  $('l-hi').textContent = hi;
  rich($('l-text'), text, 0.05);
  $('l-from').textContent = from;
  $('l-list').replaceChildren(...items);
  $('l-stamp').className = 'stamp';
  $('timer').hidden = $('ask').hidden = true;
  postmark(null);
}
const img = (p) => { const i = new Image(); i.src = urls[p]; i.alt = ''; i.draggable = false; return i; };
function tick(p) {
  const li = [...$('l-list').children].find((n) => n.dataset.part === p);
  if (!li) return;
  li.textContent = '';
  li.append(img(p), el('span', '', PARTS[p].label));
  li.classList.add('ok');
  after(0.13, () => A.play('check'));
  U.sparkle(li, 18);
}
function stamp(text, cls) {
  const s = $('l-stamp');
  s.textContent = text;
  s.className = 'stamp on ' + cls;
  A.play('stamp', { good: cls === 'good' });
  after(0.18, () => U.sparkle(s, cls === 'good' ? 24 : 10, cls === 'good' ? undefined : ['#d92d3a', '#7a1f2a', '#ffb0a8']));
}

/* ---------- small UI ---------- */
let sayJob = null;
function say(who, text, bad, sec = 2.3) {
  const b = $('say');
  $('say-who').textContent = who;
  rich($('say-text'), text, 0.04);
  b.className = 'say';
  void b.offsetWidth;
  b.className = 'say on' + (bad ? ' bad' : '');
  if (sayJob) sayJob.dead = true;
  sayJob = after(sec, () => { b.className = 'say'; });
}
function pop(big, small) {
  const n = $('pop');
  $('pop-a').textContent = big;
  $('pop-b').textContent = small;
  n.className = '';
  void n.offsetWidth;
  n.className = 'on';
}
function hint(text) { const h = $('hint'); h.textContent = text || ''; h.classList.toggle('on', !!text); }
function banner(title, sub) {
  $('ban-t').textContent = '';
  [...title].forEach((c, i) => { const n = el('i', 'w', c === ' ' ? '\u00a0' : c); n.style.animationDelay = `${0.12 + i * 0.055}s`; $('ban-t').append(n); });
  U.rain(0.7, 'snow');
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
  U.score($('score'), G.score);
  $('count').textContent = G.wish < 0 ? '' : G.wish < WISHES.length ? `Letter ${G.wish + 1} of ${WISHES.length}` : 'Last letter';
}
function screen(id) {
  for (const s of document.querySelectorAll('.screen')) s.hidden = s.id !== id;
  document.body.classList.toggle('playing', !id);
  U.snowfall(id && id !== 'boot' && id !== 'end');
  if (id) { S.hover(null); document.body.style.cursor = ''; }
}

/* ---------- menu, pause, sound settings ---------- */
function reset() {
  jobs = [];
  sayJob = reel = answer = null;
  wish = null;
  clearToy();
  clearBelt();
  S.actors.box.root.visible = false;
  S.actors.santa.root.visible = false;
  S.actors.santa.mood = 'idle';
  S.clearPhotos();
  belt.on = true;
  belt.queue = null;
  S.calmDown();
  A.birds(false);
  A.hush();
  setPaused(false);
  $('say').className = 'say';
  $('letter').className = 'letter';
  $('timer').classList.remove('low');
  $('vignette').className = '';
  $('banner').className = 'banner';
  $('pop').className = '';
  $('ask').hidden = $('skip').hidden = true;
  document.body.classList.remove('story');
  hint('');
}
function toTitle() {
  reset();
  G.state = 'title';
  G.wish = -1;
  $('best').textContent = A.save.best ? `Best score: ${A.save.best.toLocaleString('en-US')}` : '';
  belt.target = 0.7;
  screen('title');
  fit();
  A.setMusic('jingle', { bpm: 100 });
  demo((Math.random() * WISHES.length) | 0);
}
function demo(i) {   // the title screen shows off finished toys
  clearToy();
  const g = S.toy(WISHES[i].parts), t = S.actors.toy;
  S.actors.toyRig.add(g);
  S.flourish();
  A.play('show', { part: WISHES[i].parts[0] });
  tween(0.5, (e) => t.scale.setScalar(Math.max(0.01, e)), ease.back);
  tween(3, (_, k) => { t.rotation.y = -0.5 + k * 1.2; }, ease.lin);
  if (Math.random() < 0.5) S.mood('yay');
  after(3, () => tween(0.2, (e) => t.scale.setScalar(Math.max(0.01, 1 - e)), ease.in, () => demo((i + 5) % WISHES.length)));
}
const canPause = () => document.body.classList.contains('playing') && !paused;
function setPaused(on) {
  paused = on;
  $('pause').hidden = !on;
  A.setDuck(on ? 0.35 : 1);
  if (on) { A.belt(0); A.hush(); }
}
function sliders() {
  for (const n of document.querySelectorAll('[data-vol]')) {
    const k = n.dataset.vol, sync = () => { n.value = Math.round(A.save[k] * 100); n.style.setProperty('--v', n.value + '%'); };
    sync();
    n.addEventListener('input', () => { A.unlock(); A.save[k] = n.value / 100; A.levels(); if (k === 'sfx') A.play('slide'); document.querySelectorAll(`[data-vol="${k}"]`).forEach((m) => { m.value = n.value; m.style.setProperty('--v', n.value + '%'); }); });
    n.addEventListener('change', () => { A.store(); if (k === 'sfx') A.play('grab', { part: 'pony', n: 1 }); });
  }
}

/* ---------- flow ---------- */
function start(from = 0) {
  reset();
  Object.assign(G, { state: 'intro', wish: from - 1, cookies: MAX_COOKIES, score: 0, streak: 0, granted: 0, wrong: 0, worst: null, gift: null, lock: 0, done: [] });
  screen(null);
  placeElf();
  fit();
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
  if (newAct) {
    const act = ACTS[w.act], lines = [...act.open];
    banner(act.title, act.sub);
    A.setMusic('jingle', { bpm: act.bpm, key: act.key, level: w.act });
    A.play('act', { n: w.act });
    if (G.wish && G.cookies < MAX_COOKIES) { G.cookies++; after(0.5, () => A.play('cookie')); lines.unshift(['Mrs. Claus', 'Fresh cookie. Do not waste it.']); }
    after(1.55, () => playScene(lines, openLetter, 0.6));
  } else openLetter();
  hud();
  belt.target = w.speed;
}
function openLetter() {
  showLetter(wish);
  A.play('letter');
  const w = wish;
  after(0.95, () => { if (wish === w && G.state === 'pick' && !G.got.length) readOut(w); });
  belt.since = 2;
  after(0.35, () => {
    G.state = 'pick';
    G.time = G.left = wish.time;
    if (G.wish === 0) hint('Tap the parts on the list');
    else if (G.wish === WISHES.findIndex((x) => x.clue === 'riddle')) hint('Work out what they mean');
  });
}
// Somebody murmurs the letter while you read it: the one who wrote it, or Santa once the pictures have fallen off.
function readOut(w) {
  if (w.voice) A.speak(w.voice, w.text, { sec: 1.2, soft: 0.45 });
  else if (w.act === 1) A.speak('santa', w.text, { sec: 4.5, soft: 0.5 });
  else A.speak('kid', w.text, { age: w.age, sec: 4.5, whisper: true });
}
// The parcel is gone: whoever is in the workshop has something to say about it, then the next letter comes.
function between(w) {
  const next = WISHES[G.wish + 1], full = !next || next.act !== w.act || w.hush;   // a banner is about to cover the bubble, or the line needs room
  if (w.hush) A.setDuck(0.2);
  playScene(w.then, () => {
    if (w.hush) A.setDuck(1);
    $('letter').className = 'letter out';
    after(0.3, nextWish);
  }, full ? 1 : 0.62);
}
function choose(it) {
  if (G.state === 'santa-pick') return chooseGift(it);
  if (G.state !== 'pick' || now < G.lock) return;
  if (G.got.includes(it.id)) return;
  if (wish.parts.includes(it.id)) {
    G.got.push(it.id);
    A.play('grab', { part: it.id, n: G.got.length - 1, pan: sideOf(it) });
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
  S.pluck(it.root);
  S.toStage(it.obj, S.actors.toyRig);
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
      if (far && k > 0.06 && k < 0.94) S.trail(p.obj);
    }, far ? ease.io : ease.out, () => { p.obj.rotation.y = 0; if (far) { S.land(S.BENCH_Y + to.y); A.play('land', { part: p.id }); } });
    p.job = jobs[jobs.length - 1];
  }
}
function clearToy() {
  S.actors.toyRig.clear();
  S.actors.toy.visible = true;
  S.actors.toy.position.set(0, S.BENCH_Y, 0);
  S.actors.toy.scale.setScalar(1);
  S.actors.toy.rotation.set(0, 0, 0);
  toyParts = [];
}
function fling(it) {
  const i = belt.items.indexOf(it);
  if (i >= 0) belt.items.splice(i, 1);
  flying.add(it.root);
  S.fling(it, () => flying.delete(it.root));
}
function loseCookie() {
  G.cookies--;
  G.streak = 0;
  hud();
  $('cookies').classList.remove('hit');
  void $('cookies').offsetWidth;
  $('cookies').classList.add('hit');
  U.crumbs($('cookies').children[G.cookies]);
  U.flash();
  S.oops();
  if (!S.view.calm) S.shake(1);
}
const voice = (w, line, wait = 0, sec = 2) => after(wait, () => A.speak(w.voice || (w.age > 60 ? 'old' : 'kid'), line, { age: w.age, sec }));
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
  A.play('wrong');
  voice(wish, line, 0.55);
  if (G.cookies <= 0) lose();
}
function late() {
  const line = pick(LATE);
  G.worst ??= { name: wish.name, part: null, line };
  G.state = 'late';
  loseCookie();
  stamp('Too late', 'bad');
  say(wish.name, line, true);
  A.play('late');
  voice(wish, line, 0.9);
  hint('');
  if (G.cookies <= 0) return lose();
  const w = wish;
  after(1.6, () => {
    clearToy();
    S.actors.box.root.visible = false;
    if (w.hush) return between(w);
    $('letter').className = 'letter out';
    after(0.3, nextWish);
  });
}
function lose() {
  G.state = 'over';
  hint('');
  belt.target = 0;
  S.dim(1);
  A.setMusic(null);
  after(0.9, () => A.play('lose'));
  after(1.7, () => {
    saveBest();
    const o = G.worst;
    $('over-line').textContent = o ? `${o.name} ${o.part ? 'got ' + o.part : 'waited all night'}: “${o.line}”` : '';
    stats($('over-stats'));
    screen('over');
  });
}
function saveBest() {
  G.record = G.score > A.save.best;
  if (G.record) { A.save.best = G.score; A.store(); }
}
function stats(box) {
  box.textContent = '';
  for (const [k, v] of [['Letters granted', `${G.granted} of ${WISHES.length}`], ['Wrong parts', G.wrong], [G.record ? 'New best score!' : 'Score', G.score.toLocaleString('en-US')]]) {
    const d = el('div');
    d.append(el('b', '', v), el('span', '', k));
    box.append(d);
  }
}

/* ---------- wrap and send ---------- */
function built() {
  S.celebrate();
  A.play('built');
  const t = S.actors.toy;
  tween(0.6, (e) => { t.rotation.y = e * Math.PI * 2; t.position.y = S.BENCH_Y + Math.sin(e * Math.PI) * 0.35; }, ease.io, () => { t.rotation.y = 0; });
  after(0.7, () => {
    if (G.state !== 'built' && G.state !== 'santa-built') return;
    S.box.reset();
    const b = S.actors.box.root;
    tween(0.22, (e) => { t.scale.setScalar(1 - 0.95 * e); }, ease.in, () => { t.visible = false; });
    tween(0.35, (e) => { b.scale.setScalar(Math.max(0.01, e)); }, ease.back);
    A.play('poof');
    S.poof();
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
    A.play('wrap', { n: G.taps });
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
  $('timer').classList.remove('low');
  A.play('send');
  const b = S.actors.box.root, w = wish;
  tween(0.16, (e) => { b.scale.set(1 + 0.22 * e, 1 - 0.32 * e, 1 + 0.22 * e); }, ease.out, () => {
    S.launch();
    let gone = false;
    tween(0.42, (e, k) => {
      b.position.y = S.BENCH_Y + e * 6;
      b.rotation.y = k * k * 5;
      b.scale.set(1 - 0.3 * e, 1 + 0.45 * e, 1 - 0.3 * e);
      if (!gone && b.position.y > 3.2) { gone = true; S.swallow(); }
      else if (!gone) S.trail(b, 0.2, undefined, 2);
    }, ease.in, () => { b.visible = false; b.rotation.y = 0; });
  });
  G.granted++;
  G.streak++;
  const fast = w.time ? G.left / w.time : 0.5;
  const gain = 100 + Math.round(fast * 100) + Math.min(G.streak - 1, 5) * 20, i = G.wish;
  G.score += gain;
  G.done.push(i);
  pop(`+${gain}`, G.streak > 2 ? `${G.streak} in a row!` : fast > 0.72 && w.time ? 'Speedy!' : '');
  U.sparkle($('pop'), 26 + Math.min(G.streak, 6) * 6);
  after(0.55, () => {
    const m = S.addPhoto(i, pics['toy' + i], w.name), s0 = m.scale.x, z = m.position.z;
    tween(0.3, (e) => { m.scale.setScalar(s0 * (2.2 - 1.2 * e)); m.position.z = z + 0.6 * (1 - e); }, ease.in, () => A.play('pin', { pan: side(m.position.x) }));
  });
  stamp('Granted', 'good');
  S.mood('yay');
  clearToy();
  say(w.name, w.yes, false, 2);
  voice(w, w.yes, 0.45, 1.45);
  hud();
  after(1.8, () => between(w));
}

/* ---------- the last letter ---------- */
function santaLetter() {
  G.state = 'santa-intro';
  hud();
  belt.on = false;
  belt.target = 1.5;
  tween(1.6, (e) => S.setMood(e), ease.io);
  A.setMusic(null);
  A.play('midnight');
  banner('Midnight', 'All done! ...Wait. One more letter.');
  after(2.0, () => A.play('bird'));   // one bird, in the middle of a December night
  after(3.2, () => {
    belt.target = 0;
    clearBelt();
    A.play('letter');
    A.setMusic('silent', { bpm: 76 });
    showLetter({ santa: true, text: SANTA.text, mark: SANTA.mark, time: 0 });
    after(0.7, () => A.speak('santa', SANTA.text, { sec: 4.5, whisper: true }));
    after(1.8, () => { G.state = 'santa-ask'; offer(SANTA.ask, askSanta); });
  });
}
function santaEnters() {
  const s = S.actors.santa.root, x0 = S.view.right + 1.5;
  s.visible = true;
  s.position.x = x0;
  tween(1.5, (e) => { s.position.x = x0 + (santaX() - x0) * e; }, ease.out);
}
function askSanta() {
  G.state = 'santa-asked';
  $('l-list').firstChild.classList.add('ok');
  santaEnters();
  const elf = S.actors.elf.root, e0 = elf.position.x;
  tween(1.1, (e) => { elf.position.x = e0 + (-santaX() - e0) * e; }, ease.io);
  after(1.7, () => santaSays(SANTA.asked[0], 1.6));
  after(3.5, () => santaSays(SANTA.asked[1], 2.4));
  after(6.1, () => {
    santaSays(SANTA.after, 4);
    belt.queue = SANTA.gifts;
    belt.next = 0;
    belt.on = true;
    belt.target = 0.75;
    G.state = 'santa-pick';
    hint('Pick a present for Santa');
  });
}
const santaSays = (text, sec) => { say('Santa', text, false, sec); A.speak('santa', text, { sec }); };
const santaX = () => (S.view.portrait ? 1.35 : 1.75);
function chooseGift(it) {
  G.gift = it.id;
  G.state = 'santa-built';
  G.left = 0;
  hint('');
  belt.on = false;
  belt.target = 1.5;
  A.play('grab', { part: it.id, n: 3, pan: sideOf(it) });
  grab(it);
  after(0.6, built);
}
function giveSanta() {
  G.state = 'santa-given';
  hint('');
  const b = S.actors.box.root, t = S.actors.toy, sx = santaX();
  tween(0.7, (e, k) => { b.position.set(sx * 0.62 * e, S.BENCH_Y + Math.sin(k * Math.PI) * 1.1 - 0.3 * e, 0.75 * e); if (k < 0.95) S.trail(b, 0.6, undefined, 2); }, ease.io);
  after(1.3, () => {
    b.visible = false;
    S.gift(sx * 0.62, 0.92, 0.95);
    t.visible = true;
    t.position.set(sx * 0.62, 0.9, 0.95);
    tween(0.5, (e) => t.scale.setScalar(Math.max(0.01, e)), ease.back);
    S.actors.santa.mood = 'happy';
    S.mood('yay');
    G.granted++;
    G.score += 500;
    hud();
    stamp('Granted', 'good');
    santaSays(SANTA.yes[G.gift], 4.2);
    A.play('gift');
  });
  after(5.6, truth);
}

/* ---------- the truth (the whole story is in STORY.md) ---------- */
function truth() {
  const T = STORY, santa = S.actors.santa, sx = santaX(), wall = S.photoSpot(0);
  if (A.save.seen) $('skip').hidden = false;   // only for people who have seen it
  G.state = 'santa-wall';
  playScene([
    // he looks at the first photo on the wall
    { sec: 1.5, run() {
      document.body.classList.add('story');
      belt.target = 0;
      santa.mood = 'idle';
      const t = S.actors.toy, from = t.position.clone(), to = new THREE.Vector3(0.52, S.BENCH_Y, 0.12);   // the present goes on the bench, out of the way
      tween(0.9, (e, k) => { t.position.lerpVectors(from, to, e); t.position.y += Math.sin(k * Math.PI) * 0.35; t.scale.setScalar(1 - 0.4 * e); }, ease.io);
      const elf = S.actors.elf.root, e0 = elf.position.x;
      if (!S.view.portrait) tween(1.2, (e) => { elf.position.x = e0 + (-1.95 - e0) * e; }, ease.io);
      if (!G.done.includes(0)) S.addPhoto(0, pics.toy0, WISHES[0].name);
      S.santaLooks(-1.15, -0.16);
      S.elfLooks(wall[0], wall[1] - 0.6);
      S.turnPhoto(0);
      A.play('paper');
    } },
    ...T.wall,
    { sec: 1.1, run() { S.santaLooks(-0.95, 0.04); S.elfLooks(sx, 2.2); } },
    T.name,
    { ask: T.here, state: 'santa-lily', run() { G.state = 'santa-wall'; S.bareHead(true); A.play('hat'); } },
    { sec: 1.2 },
    { sec: 5, run() {
      const pic = el('li', 'pic');
      pic.append(img('toy0'));
      showCard('photo', T.photo.title, T.photo.text, T.photo.from, pic);
      S.turnPhoto(0);
      A.play('paper');
    } },
    T.found,
    // the snow stops in mid-air: it was a picture all along
    { sec: 1.4, run() { S.windowView('picture'); S.santaLooks(-0.5, -0.05); S.elfLooks(-0.4, 2.2); } },
    T.snow,
    { sec: 2.1, run() { S.ruthDoes(1.2); tween(2, (e) => S.ruthWalks(e), ease.io); } },
    { sec: 0.4, run() { S.ruthDoes(0.35); S.elfLooks(-0.6, 2); } },
    T.noSnow,
    { sec: 0.7, run() { S.ruthDoes(2.5, 'pull'); } },
    { sec: 2.6, run() {
      A.setMusic(null);
      A.play('blind');
      tween(2, (e) => S.rollUp(e), ease.io);
      tween(2.6, (e) => S.setDay(e), ease.io);
      after(1, () => A.birds(true));
    } },
    { sec: 3.4, run() {
      G.state = 'santa-june';
      S.ruthDoes(0.3);
      S.elfLooks(sx, 2.1);
      const page = el('li', 'page');
      page.append(el('span', '', T.day.month), el('b', '', T.day.date), el('i', '', T.day.week));
      showCard('calendar', '', T.day.note, '', page);
      A.play('paper');
    } },
    ...T.june, ...T.gift[G.gift], ...T.thanks,
    { sec: 0.5, run: evening },
    { sec: 1.6 },
    { sec: 1.8, run() { showLetter({ santa: true, text: SANTA.text, mark: T.evening.mark, time: 0 }); A.play('letter'); } },
    { sec: 1.7, run: santaEnters },
    ...T.again,
    { ask: T.ask, state: 'santa-again', run() { G.state = 'santa-evening'; $('l-list').firstChild.classList.add('ok'); U.sparkle($('l-list').firstChild, 14); } },
    ...T.asked,
    { ask: T.promise, state: 'santa-promise', run() { G.state = 'santa-evening'; santa.mood = 'happy'; S.mood('yay'); S.hearts(); A.play('promise'); } },
    { sec: 2.2 },
  ], finish);
}
// The next night: the sheet comes down, the hat goes back on, and he remembers none of it.
function evening() {
  const T = STORY.evening;
  G.state = 'santa-evening';
  banner(T.title, T.sub);
  A.play('evening');
  A.birds(false);
  after(0.4, () => {
    clearToy();
    $('letter').className = 'letter';
    $('say').className = 'say';
    S.actors.santa.root.visible = false;
    S.santaLooks(0);
    S.elfLooks(null);
    S.bareHead(false);
    S.windowView('winter');
    S.setDay(0);
    S.setMood(1);
    A.setMusic('silent', { bpm: 72 });
  });
}
function finish() {
  reel = null;
  jobs = [];
  G.state = 'end';
  A.birds(false);
  A.save.seen = 1;
  A.store();
  saveBest();
  $('end-line').textContent = SANTA.end[G.gift];
  stats($('end-stats'));
  U.rain(5);
  $('end-stats').firstChild.firstChild.textContent = `${G.granted} of ${WISHES.length + 1}`;
  $('end-rank').textContent = `Your new job title: ${RANKS[G.cookies]}`;
  const row = $('end-toys');
  row.textContent = '';
  [...WISHES.map((w, i) => ['toy' + i, w.name, G.done.includes(i)]), [G.gift, 'Grandpa', true]].forEach(([k, name, ok], n) => {
    const f = el('figure', ok ? '' : 'missed');
    f.style.animationDelay = `${0.2 + n * 0.09}s`;
    f.append(img(k), el('figcaption', '', name));
    row.append(f);
  });
  screen('end');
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
let pointed = null;
function move(e) {
  if (e.clientX == null) return;
  S.pointer(e.clientX, e.clientY);
  const over = e.pointerType === 'mouse' && !paused && document.body.classList.contains('playing') && (G.state === 'pick' || G.state === 'santa-pick') ? hit(e.clientX, e.clientY) : null;
  if (over && over !== pointed) A.play('hover', { pan: sideOf(over) });
  pointed = over;
  S.hover(over?.root ?? null);
  document.body.style.cursor = over ? 'pointer' : '';
}
function down(e) {
  S.pointer(e.clientX, e.clientY);
  if (paused || !document.body.classList.contains('playing') || e.button > 0 || e.target?.closest?.('button, .screen')) return;
  if (G.state === 'pick' || G.state === 'santa-pick') { const it = hit(e.clientX, e.clientY); if (it) choose(it); } else if (reel) nudge(); else tapStage();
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
let last = 0, slow = 0, frames = 0, crawl = 0, crawled = 0;
function step(dt) {
  now += dt;
  runJobs();
  runScene();
  updateBelt(dt);
  A.belt(belt.speed);
  if (G.time && (G.state === 'pick' || G.state === 'built' || G.state === 'wrap' || G.state === 'send')) {
    if (G.state !== 'built') G.left -= dt;
    $('time').style.transform = `scaleX(${clamp(G.left / G.time, 0, 1)})`;
    $('timer').classList.toggle('low', G.left < 7);
    if (G.left < 6 && G.left > 0 && Math.ceil(G.left * 2) !== Math.ceil((G.left + dt) * 2)) A.play('tick', { n: Math.ceil(G.left * 2), hurry: 1 - G.left / 6 });
    if (G.left <= 0) late();
  }
  S.update(dt, now, belt.speed);
}
function frame(ms) {
  const raw = (ms - last) / 1000;
  last = ms;
  if (!paused) for (let i = window.__wr?.speed ?? 1; i > 0; i--) step(clamp(raw, 0, 0.05));
  U.update(clamp(raw, 0, 0.05));
  guide();
  A.musicTick();
  S.render();
  if (!document.hidden && raw < 1.5 && (window.__wr?.speed ?? 1) > 0) {   // (a game held still for a photo stays sharp)
    // under 10 frames a second the game clock cannot keep up: go straight to half resolution (not for a one-off stall)
    if (raw > 0.1) { crawl += raw; crawled++; } else crawl = crawled = 0;
    if (crawl > 1.5 && crawled >= 6 && (S.view.bloom || S.view.pr > 0.5)) { if (S.view.bloom) S.setBloom(false); else { S.setPixelRatio(0.5); fit(); } crawl = crawled = 0; }
  }
  if (raw < 0.25 && !document.hidden && ++frames > 30) {   // slow machines lose the glow first, then resolution (never below 0.75x)
    slow = slow * 0.95 + raw * 0.05;
    if (slow > 0.026 && (S.view.bloom || S.view.pr > 0.75)) {
      if (S.view.bloom) S.setBloom(false); else { S.setPixelRatio(Math.max(0.75, S.view.pr - 0.25)); fit(); }
      slow = 0.016; frames = 0;
    }
  }
}
function fit() {
  const W = innerWidth, H = innerHeight, portrait = H > W;
  document.body.classList.toggle('portrait', portrait);
  if (G.state === 'title') S.resize(W, H, portrait ? { x: 0, y: H * 0.5, w: W, h: H * 0.5 } : { x: W * 0.44, y: 0, w: W * 0.56, h: H });
  else {
    const L = $('letter-zone').getBoundingClientRect();
    S.resize(W, H, portrait ? { x: 0, y: L.bottom, w: W, h: H - L.bottom } : { x: L.right, y: 0, w: W - L.right, h: H });
  }
  if (!G.state.startsWith('santa')) placeElf();
}

function placeElf() { S.actors.elf.root.position.x = S.view.portrait ? 1.45 : 1.95; }

/* ---------- boot ---------- */
async function boot() {
  const bar = (p) => { $('load').style.width = p + '%'; };
  bar(15);
  S.view.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  U.init(S.view.calm);
  const r = await S.init($('stage'));
  bar(45);
  S.setPixelRatio(1);
  pics = S.thumbnails([...Object.keys(PARTS).map((id) => [id, [id]]), ...WISHES.map((w, i) => ['toy' + i, w.parts])]);
  for (const k in pics) urls[k] = pics[k].toDataURL();
  $('logo').innerHTML = logo('Wishlist', 'Rush');
  bar(75);
  S.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  fit();
  await S.warmUp();
  bar(100);
  Object.assign(S.heard, {
    boot: (x) => A.play('boot', { pan: side(x) }), slipper: (x) => A.play('slipper', { pan: side(x) }), hop: (x) => A.play('hop', { pan: side(x) }), gulp: () => A.play('gulp'),
    parcel: (x, force) => A.play('parcel', { pan: side(x), force }), bounce: (part, x, force) => A.play('bounce', { part, force, pan: side(x) }),
  });
  addEventListener('resize', fit);
  addEventListener('pointerdown', down);
  addEventListener('pointermove', move);
  addEventListener('contextmenu', (e) => e.preventDefault());
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { if (canPause()) setPaused(true); }
    A.sleep(document.hidden);
  });
  addEventListener('pointerdown', A.unlock, true);
  addEventListener('keydown', (e) => {
    A.unlock();
    if ((e.key === 'Escape' || e.key === 'p') && !document.querySelector('dialog[open]')) { if (paused) setPaused(false); else if (canPause()) setPaused(true); }
  });
  addEventListener('click', (e) => { if (e.target.closest('button')) A.play('click'); });
  for (const id of ['play', 'again', 'replay', 'restart']) $(id).onclick = () => start();
  for (const id of ['quit', 'over-menu', 'end-menu']) $(id).onclick = toTitle;
  $('pause-btn').onclick = () => { if (canPause()) setPaused(true); };
  $('resume').onclick = () => setPaused(false);
  $('ask').onclick = press;
  $('skip').onclick = finish;
  for (const b of document.querySelectorAll('[data-open]')) b.onclick = () => $(b.dataset.open).showModal();
  for (const b of document.querySelectorAll('[data-close]')) b.onclick = () => b.closest('dialog').close();
  sliders();
  toTitle();
  if (/[?&]test\b/.test(location.search)) window.__wr = { G, belt, S, start, choose, tapStage, needed, WISHES, speed: 1, step, down, toTitle, audio: A, now: () => now, screenOf: (i) => S.screenOf(i.root, 0.45), get wish() { return wish; }, get paused() { return paused; } };
  r.setAnimationLoop(frame);
}
boot().catch((e) => {
  console.error(e);
  $('boot').textContent = 'Wishlist Rush needs WebGL 2 or WebGPU. Please try a recent version of Chrome, Edge, Firefox or Safari.';
});
