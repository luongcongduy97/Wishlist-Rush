// Opens the filming copy of the game on a virtual clock: nothing moves until __tick() is called, so every frame is exact.
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');

const virtualTime = () => {
  let now = 1000, queue = [], seed = 12;
  Math.random = () => { let t = (seed = (seed + 0x6D2B79F5) | 0); t = Math.imul(t ^ (t >>> 15), 1 | t); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  window.__seed = (n) => { seed = n; };
  performance.now = () => now;
  Date.now = () => 1766000000000 + now;
  window.requestAnimationFrame = (f) => queue.push(f);
  const born = new WeakMap();
  window.__tick = (ms) => {
    now += ms;
    const run = queue; queue = [];
    for (const f of run) f(now);
    for (const a of document.getAnimations()) {   // CSS follows the same clock
      if (!born.has(a)) { born.set(a, now); a.pause(); }
      a.currentTime = now - born.get(a);
    }
  };
  // the push-in: draw only a part of the picture, at full resolution
  window.__shot = { zoom: 1, x: 0.5, y: 0.5, skip: true };
  window.__film = (camera, draw) => {
    const s = window.__shot, v = camera.view;
    if (s.skip) return;
    if (!v || s.zoom <= 1.001) return draw();
    const old = { ...v }, W = v.width, H = v.height;
    const w = W / s.zoom, h = H / s.zoom, x = Math.min(W - w, Math.max(0, s.x * W - w / 2)), y = Math.min(H - h, Math.max(0, s.y * H - h / 2));
    camera.setViewOffset(old.fullWidth, old.fullHeight, old.offsetX + x, old.offsetY + y, w, h);
    draw();
    camera.setViewOffset(old.fullWidth, old.fullHeight, old.offsetX, old.offsetY, W, H);
  };
};
const CSS = `#pause-btn, #guide, .hint, #skip { display: none !important }
#tr-cap { position: fixed; z-index: 2147483000; bottom: 6px; transform: translateX(-50%); white-space: nowrap; padding: 12px 30px 14px; border-radius: 99px; background: #2a0f1ce6; color: #fff6e2; font: 800 30px/1.2 system-ui, sans-serif; box-shadow: 0 0 0 3px #ffd23f, 0 12px 30px #0008; pointer-events: none; }
#tr-hand { position: fixed; z-index: 2147483001; width: 56px; height: 56px; pointer-events: none; filter: drop-shadow(0 6px 8px #0008); }
#tr-ring { position: fixed; z-index: 2147482999; border: 5px solid #ffd23f; border-radius: 50%; pointer-events: none; }`;
const HAND = '<svg viewBox="0 0 32 32" width="56" height="56"><path d="M5 3l20 11-9 2.2 6 10-5 3-6-10.300L5 25z" fill="#fff6e2" stroke="#2a0f1c" stroke-width="2.200" stroke-linejoin="round"/></svg>';

export const browserArgs = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-vsync'];
export async function open(browser) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5 });
  page.on('pageerror', (e) => console.error('page error:', e.message));
  await page.addInitScript(virtualTime);
  await page.goto(new URL('./build/index.html?test', import.meta.url).href);
  let up = false;
  for (let i = 0; i < 2000 && !up; i++) { up = await page.evaluate(() => { __tick(16); return !!window.__wr && !document.getElementById('title').hidden; }); await page.waitForTimeout(20); }
  if (!up) throw new Error('the game did not start');
  await page.addScriptTag({ path: fileURLToPath(new URL('../../tests/bot.js', import.meta.url)) });
  await page.addStyleTag({ content: CSS });
  await page.evaluate((hand) => {
    __wr.S.setBloom(true);
    __wr.S.setPixelRatio(1.5);
    dispatchEvent(new Event('resize'));
    for (const [id, html] of [['tr-cap', ''], ['tr-ring', ''], ['tr-hand', hand]]) { const n = document.createElement('div'); n.id = id; n.innerHTML = html; n.style.opacity = 0; document.body.appendChild(n); }
  }, HAND);
  return page;
}
export { chromium };
