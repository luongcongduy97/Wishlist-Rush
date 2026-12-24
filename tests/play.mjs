// End-to-end check of the built page (dist/web/index.html) in Chromium. Needs Playwright.
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const page0 = new URL('../dist/web/index.html', import.meta.url).href, bot = fileURLToPath(new URL('./bot.js', import.meta.url));
const shots = process.env.SHOTS;
let failed = 0;
const check = (name, ok, info = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${info}`); if (!ok) failed++; };

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
async function open(name, opts, query = '?test', before) {
  const ctx = await browser.newContext(opts), page = await ctx.newPage(), bad = [];
  page.on('console', (m) => { if (m.type() === 'error' || (m.type() === 'warning' && !/GL Driver Message/.test(m.text()))) bad.push(m.text()); });
  page.on('pageerror', (e) => bad.push(String(e.stack)));
  page.on('request', (r) => { if (!/^(file|data|blob):/.test(r.url())) bad.push('network request: ' + r.url()); });
  if (before) await page.addInitScript(before);
  await page.goto(page0 + query);
  await page.waitForSelector('#title:not([hidden])', { timeout: 40000 });
  await page.addScriptTag({ path: bot });
  const shot = async (n, wait = 0) => { if (shots) { await page.waitForTimeout(wait); await page.screenshot({ path: `${shots}/${name}-${n}.png` }); } };
  return { ctx, page, shot, done: async () => { check(`${name}: clean console, no network`, !bad.length, bad.slice(0, 3).join(' | ')); await ctx.close(); } };
}
const run = (page, o) => page.evaluate((x) => window.playBot(x), o);

// Real pointer input at normal speed, first letter only.
async function realInput(name, opts) {
  const { page, shot, done } = await open(name, opts);
  const press = (x, y) => (opts.hasTouch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));
  console.log(`     ${name} backend: ${await page.evaluate(() => (__wr.S.view.isWebGPU ? 'WebGPU' : 'WebGL2'))}`);
  const drawn = await page.evaluate(() => {   // how much of the 3D picture is not empty
    __wr.S.render();
    const c = document.createElement('canvas'), x = c.getContext('2d');
    c.width = 64; c.height = 36;
    x.drawImage(document.querySelector('#stage canvas'), 0, 0, 64, 36);
    const d = x.getImageData(0, 0, 64, 36).data, seen = new Set();
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) seen.add((d[i] >> 4) * 256 + (d[i + 1] >> 4) * 16 + (d[i + 2] >> 4));
    return seen.size;
  });
  check(`${name}: 3D scene is drawn`, drawn > 20, `${drawn} colours`);
  await (opts.hasTouch ? page.tap('#play') : page.click('#play'));
  const end = Date.now() + 70000;   // software rendering is slow, and the game clock slows down with it
  while (Date.now() < end) {
    const s = await page.evaluate(() => {
      const w = __wr, it = w.G.state === 'pick' && w.belt.items.find((i) => w.needed().includes(i.id) && i.x > w.S.view.left + 1.2 && i.x < w.S.view.right - 1);
      return { state: w.G.state, granted: w.G.granted, at: it ? w.screenOf(it) : null };
    });
    if (s.granted) break;
    if (s.at) await press(s.at.x, s.at.y);
    else if (s.state === 'wrap' || s.state === 'send') await press(opts.viewport.width * 0.7, opts.viewport.height * 0.6);
    await page.waitForTimeout(120);
  }
  const g = await page.evaluate(() => ({ granted: __wr.G.granted, wrong: __wr.G.wrong }));
  check(`${name}: first letter by hand`, g.granted === 1 && g.wrong === 0, JSON.stringify(g));
  await shot('first');
  await done();
}

async function endings(name, opts, gifts) {
  const { page, shot, done } = await open(name, opts);
  for (const gift of gifts) {
    const r = await run(page, { gift, from: gift === gifts[0] ? 0 : 11 });
    check(`${name}: win with ${gift}`, r.state === 'end' && (gift !== gifts[0] || r.granted === 13) && r.asked === 'santa-ask santa-lily santa-again santa-promise' && (await page.locator('#end-toys img').count()) === 13, JSON.stringify(r));
    check(`${name}: end screen shown`, await page.isVisible('#end'));
    await shot('end-' + gift, 2000);
  }
  await page.click('#replay');
  check(`${name}: play again resets`, await page.evaluate(() => __wr.G.cookies === 5 && __wr.G.score === 0 && __wr.G.wish === 0 && document.getElementById('end').hidden));
  await done();
}
// The last scene: who is who, what day it is, and that nothing of it is left behind afterwards.
async function story(name, opts) {
  const { page, shot, done } = await open(name, opts);
  const look = () => page.evaluate(() => {
    const a = __wr.S.actors, vis = (id) => !document.getElementById(id).hidden;
    return { who: document.getElementById('say-who').textContent, line: document.getElementById('say-text').textContent, june: a.window.day.visible, winter: a.window.night.visible, bare: a.elf.own.visible, ruth: a.ruth.root.visible, skip: vis('skip'), ask: vis('ask'), film: document.body.classList.contains('story') };
  });
  await run(page, { from: 6, stop: 'sent', hold: 3 });
  let s = await look();
  check(`${name}: Santa pities Ruth`, s.who === 'Santa' && /her Harold/.test(s.line), s.line);
  await run(page, { from: 6, read: 999, stop: 'late', hold: 3 });
  s = await look();
  check(`${name}: ...even if her robot was late`, s.who === 'Santa' && /her Harold/.test(s.line), s.line);
  await run(page, { from: 11, stop: 'santa-lily', hold: 1 });
  s = await look();
  check(`${name}: he asks for Lily`, /Lily/.test(s.line) && s.ask && !s.bare && s.winter && !s.skip, JSON.stringify(s));
  await run(page, { from: 11, stop: 'santa-june', hold: 5 });
  s = await look();
  check(`${name}: June behind the snow`, s.who === 'Ruth' && s.june && !s.winter && s.bare && s.ruth && s.film, JSON.stringify(s));
  await shot('june', 1500);
  await page.evaluate(() => __wr.start(0));
  s = await look();
  check(`${name}: restart brings winter back`, !s.june && s.winter && !s.bare && !s.ruth && !s.film && !s.ask, JSON.stringify(s));
  const taps = await page.evaluate(() => {   // a tap brings the next line
    const w = __wr, timed = (tap) => {
      playBot({ from: 11, stop: 'santa-wall' });
      w.speed = 0;
      const t0 = w.now();
      for (let i = 0; w.G.state !== 'santa-lily' && i < 3000; i++) { w.step(1 / 60); if (tap && i % 24 === 0) w.down({ clientX: innerWidth * 0.7, clientY: innerHeight / 2, button: 0 }); }
      return +(w.now() - t0).toFixed(1);
    };
    return [timed(false), timed(true)];
  });
  check(`${name}: tapping moves the talk along`, taps[1] < taps[0] - 4, taps.join('s, tapping '));
  let r = await run(page, { from: 11, gift: 'cocoa' });
  check(`${name}: evening comes round again`, r.state === 'end' && (await look()).line === 'I ask him every night.');
  r = await run(page, { from: 11, stop: 'santa-wall', hold: 1 });
  check(`${name}: the second time it can be skipped`, r.state === 'santa-wall' && (await look()).skip);
  await page.click('#skip');
  check(`${name}: skip goes to the end`, (await page.isVisible('#end')) && (await page.locator('#end-toys img').count()) === 13);
  await page.click('#end-menu');
  check(`${name}: menu after skipping`, (await page.isVisible('#title')) && (await look()).winter);
  await done();
}
async function losing(name, opts) {
  const { page, shot, done } = await open(name, opts);
  const after = () => page.evaluate(() => { __wr.speed = 0; for (let i = 0; i < 120; i++) __wr.step(1 / 60); __wr.speed = 1; });
  const orphans = await page.evaluate(() => {   // restart while a wrong part is still flying
    __wr.speed = 0;
    const base = () => __wr.S.count() - __wr.belt.items.length;
    __wr.start(0);
    const before = base();
    for (let i = 0; i < 400 && !(__wr.G.state === 'pick' && __wr.belt.items.some((x) => !__wr.wish.parts.includes(x.id))); i++) __wr.step(1 / 60);
    __wr.choose(__wr.belt.items.find((x) => !__wr.wish.parts.includes(x.id)));
    __wr.step(1 / 60);
    const flying = __wr.G.wrong;
    __wr.start(0);
    return { flying, left: base() - before };
  });
  check(`${name}: restart leaves nothing behind`, orphans.flying === 1 && orphans.left === 0, JSON.stringify(orphans));
  let r = await run(page, { slip: 1 });
  await after();
  check(`${name}: five wrong parts lose`, r.state === 'over' && r.wrong === 5 && (await page.isVisible('#over')), await page.textContent('#over-line'));
  await shot('over', 2000);
  await page.click('#again');
  check(`${name}: try again resets`, await page.evaluate(() => __wr.G.cookies === 5 && __wr.G.wrong === 0 && document.getElementById('over').hidden));
  r = await run(page, { from: 1, read: 999 });
  await after();
  check(`${name}: running out of time loses`, r.state === 'over' && r.wrong === 0, `${r.time}s, ${await page.textContent('#over-line')}`);
  r = await run(page, { slip: 0.12 });
  check(`${name}: a few mistakes are survivable`, ['end', 'over'].includes(r.state), JSON.stringify(r));
  await done();
}
async function menus(name, opts) {
  const { page, shot, done } = await open(name, opts);
  const press = (sel) => (opts.hasTouch ? page.tap(sel) : page.click(sel));
  for (const [id, words] of [['ai', /generative AI/], ['credits', /public domain[\s\S]*three\.js/], ['sound', /Music/]]) {
    await press(`[data-open="${id}"]`);
    check(`${name}: ${id} dialog opens`, (await page.isVisible('#' + id)) && words.test(await page.textContent('#' + id)));
    await shot(id, 200);
    await press(`#${id} [data-close]`);
  }
  await press('#play');
  await page.waitForFunction(() => __wr.G.state === 'pick', null, { timeout: 25000 });
  const sound = await page.evaluate(() => __wr.audio.audioState());
  check(`${name}: music is playing`, sound.ctx === 'running' && sound.song === 'jingle' && sound.beat > 0, JSON.stringify(sound));
  await page.evaluate(() => { const a = __wr.audio; for (const n of a.CUE_NAMES) a.play(n, { part: 'duck', n: 1, force: 2, hurry: 0.5 }); a.birds(true); a.musicTick(); a.birds(false); });   // the bot plays without sound
  const talk = await page.evaluate(async () => { const a = __wr.audio; await a.ready(); a.hush(); a.speak('santa', 'Good lad. Brings me sweets now.', { sec: 2 }); await a.settled(); return a.audioState(); });
  check(`${name}: every sound is made, and people talk`, talk.made > 200 && talk.talking, JSON.stringify(talk));
  await press('#pause-btn');
  const t0 = await page.evaluate(() => __wr.now());
  await page.waitForTimeout(500);
  check(`${name}: pause stops the clock`, (await page.isVisible('#pause')) && t0 === (await page.evaluate(() => __wr.now())));
  await page.locator('#pause [data-vol="music"]').fill('20');
  await shot('pause');
  await press('#resume');
  await page.waitForTimeout(400);
  check(`${name}: resume continues`, await page.evaluate((t) => __wr.now() > t && document.getElementById('pause').hidden && __wr.G.cookies === 5, t0));
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  check(`${name}: leaving the tab pauses`, await page.evaluate(() => __wr.paused));
  await page.evaluate(() => { delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); });
  await press('#quit');
  check(`${name}: back to the menu`, await page.isVisible('#title'));
  await page.reload();
  await page.waitForSelector('#title:not([hidden])', { timeout: 40000 });
  check(`${name}: volume is remembered`, (await page.locator('#sound [data-vol="music"]').inputValue()) === '20');
  await done();
}
// Some sites do not let a game start a worker: the sounds are then made between frames.
async function noWorker(name, opts) {
  const { page, done } = await open(name, opts, '?test', () => { delete window.Worker; });
  await page.click('#play');
  const s = await page.evaluate(async () => { const a = __wr.audio; await a.ready(); a.speak('kid', 'He is on time now!'); await a.settled(); return a.audioState(); });
  check(`${name}: sounds without a worker`, s.made > 200 && s.talking, JSON.stringify(s));
  await done();
}
const desktop = { viewport: { width: 1280, height: 720 } }, embed = { viewport: { width: 960, height: 540 } };
const phone = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }, wide = { viewport: { width: 740, height: 360 }, hasTouch: true, isMobile: true };
const jobs = [
  () => realInput('mouse', embed), () => realInput('touch', phone), () => realInput('touch-wide', wide),
  () => endings('desktop', desktop, ['socks', 'cocoa', 'pillow', 'hug']), () => endings('phone', phone, ['hug']), () => losing('lose', embed), () => story('story', embed), () => menus('menu', desktop), () => menus('menu-touch', phone), () => noWorker('no-worker', embed),
];
const only = process.argv[2];   // optional: part of a test name, to run a subset
if (only) jobs.splice(0, jobs.length, ...jobs.filter((j) => new RegExp(only).test(String(j))));
const guard = (j) => j().catch((e) => check('crashed', false, e.message.split('\n')[0]));
await Promise.all([0, 1, 2].map(async () => { while (jobs.length) await guard(jobs.shift()); }));
await browser.close();
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);
