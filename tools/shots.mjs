// Takes the itch.io cover (630 x 500) and five screenshots (1920 x 1080) from the built game. Needs Playwright.
//   node tools/shots.mjs [folder] [which: cover 1 2 3 4 5]
// itch.io takes pictures of up to 3 MB: this says how big each one is, and stops with an error if one is over.
import { createRequire } from 'node:module';
import { mkdirSync, statSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const [dir = 'itch', ...only] = process.argv.slice(2);
mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
async function open(width, height, scale) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale });
  await page.goto(new URL('../dist/web/index.html?test', import.meta.url).href);
  await page.waitForSelector('#title:not([hidden])', { timeout: 60000 });
  await page.addScriptTag({ path: 'tests/bot.js' });
  await page.evaluate(() => { __wr.speed = 0; __wr.S.setBloom(true); __wr.S.setPixelRatio(devicePixelRatio); });
  return page;
}
async function cover() {
  const page = await open(630, 500, 1);
  await page.addStyleTag({ content: '#title > :not(h1) { display: none !important } #title { background: linear-gradient(#2a0f1cd0, #2a0f1c00 52%) !important; justify-content: flex-start !important; align-items: center !important; padding: 14px 0 0 !important } #title h1 { max-width: 470px !important } .ch, .bob { animation: none !important }' });
  await page.evaluate(() => {
    const w = __wr, S = w.S;
    w.speed = 0;
    S.setPixelRatio(2);
    S.resize(630, 500, { x: 0, y: 178, w: 630, h: 322 });
    const t = S.actors.toy;
    S.actors.toyRig.clear(); t.scale.setScalar(1); t.rotation.set(0, -0.12, 0);
    S.actors.toyRig.add(S.toy(['potato', 'wings', 'crown']));
    w.belt.items.forEach((i) => S.drop(i.root)); w.belt.items = [];
    [['dino', -2.75], ['socks', -1.5], ['toaster', 1.5], ['cactus', 2.8]].forEach(([id, x]) => { S.beltItem(id).root.position.x = x; });
    S.mood('yay');
    for (const x of [-1.5, 1.5]) S.burst(x, 1.8, 0.2, 16, [0xffffff, 0xe5383b, 0x3fa95a, 0xffd23f], 2.4, 0.13);
    for (let i = 0; i < 16; i++) S.update(1 / 60, w.now() + i / 60, 0);
  });
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `${dir}/cover.png` });
  await page.close();
}
// Plays up to a moment and holds it. The belt is random, so it plays again until the picture is a good one: `nice` gets
// what is on the belt ({ part: x }) and the number of the wrapping paper.
async function game(page, n, bot, nice) {
  const tries = await page.evaluate(([o, nice]) => {
    const w = __wr, ok = new Function('on', 'paper', 'return ' + nice);
    let i = 0;
    do {
      playBot(o);
      w.speed = 0;
      if (w.now() % 3.7 < 0.25 || (w.now() + 1.3) % 4.3 < 0.25) continue;   // the elf or Santa is blinking
      if (ok(Object.fromEntries(w.belt.items.map((x) => [x.id, x.x])), w.S.actors.box.paper)) break;
    } while (++i < 60);
    w.S.setBloom(true);
    return i;
  }, [bot, nice]);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${dir}/screenshot-${n}.png` });
  if (tries >= 60) console.log(`screenshot-${n}: never quite right, took the last one`);
}
const clear = "!Object.values(on).some((x) => Math.abs(x) < 0.95)";   // nothing on the belt in front of the bench
const tiny = "['moustache', 'shades', 'cape'].some((p) => Math.abs(on[p]) < 3.2)";
// what each picture shows (the end screen would give the story away)
const games = {
  1: [{ stop: 'built', stopWish: 3, hold: 1.14 }, `${clear} && !${tiny}`],                                                              // Kevin is finished
  2: [{ stop: 'pick', stopWish: 9, hold: 3.4, read: 9 }, `on.toaster > -1.4 && on.toaster < 2.6 && !${tiny}`],                          // a riddle, and the belt
  3: [{ stop: 'send', stopWish: 7, hold: 0.3 }, `${clear.replace(0.95, 0.6)} && !${tiny} && paper < 3`],                                                 // wrapped, with a bow
  4: [{ stop: 'santa-pick', hold: 6.5, gift: 'hug' }, 'true'],                                                                          // a present for Santa
  5: [{ stop: 'santa-given', hold: 2.4, gift: 'cocoa' }, 'true'],                                                                       // and he likes it
};
const wanted = ['cover', ...Object.keys(games)].filter((k) => !only.length || only.includes(k)), todo = [...wanted];
await Promise.all([0, 1, 2].map(async () => {
  let page;
  while (todo.length) {
    const k = todo.shift();
    if (k === 'cover') { await cover(); continue; }
    if (!page) {
      page = await open(1280, 720, 1.5);
      await page.addStyleTag({ content: '#fx2d { display: none }' });   // stars left over from the fast play-through
    }
    await game(page, k, ...games[k]);
  }
}));
await browser.close();
for (const f of wanted.map((k) => `${dir}/${k === 'cover' ? k : 'screenshot-' + k}.png`)) { const mb = statSync(f).size / 1e6; console.log(f, mb.toFixed(2), 'MB'); if (mb >= 3) process.exitCode = 1; }
