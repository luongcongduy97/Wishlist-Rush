// Takes the itch.io cover and screenshots from the built game. Needs Playwright.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
mkdirSync('itch', { recursive: true });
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
  await page.screenshot({ path: 'itch/cover.png' });
  await page.close();
}
async function game(n, bot, wait) {
  const page = await open(1280, 720, 1);
  await page.evaluate((o) => { playBot(o); __wr.speed = 0; __wr.S.setBloom(true); }, bot);
  await page.waitForTimeout(wait);
  await page.screenshot({ path: `itch/screenshot-${n}.png` });
  await page.close();
}
await Promise.all([
  cover(),
  game(1, { stop: 'built', stopWish: 6, hold: 0.62 }, 2600),
  game(2, { stop: 'pick', stopWish: 9, hold: 3.4, read: 9 }, 2600),
]);
await Promise.all([game(3, { stop: 'santa-given', hold: 2.4, gift: 'cocoa' }, 2600), game(4, { stop: 'santa-pick', hold: 6.5, gift: 'hug' }, 2600)]);   // (the end screen would give the story away)
await browser.close();
