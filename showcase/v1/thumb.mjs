// The thumbnail: live pictures from the game, then the headline laid over them. node thumb.mjs
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { open, chromium, browserArgs } from './film.mjs';
const here = (f) => fileURLToPath(new URL(f, import.meta.url));
const browser = await chromium.launch({ args: browserArgs });

// 1 · Santa close up, in the quiet of midnight
let page = await open(browser);
await page.evaluate(() => { __seed(7); playBot({ stop: 'santa-pick', hold: 2 }); __wr.speed = 1; });
await page.addStyleTag({ content: '#banner, #vignette, #letter-zone, .hud, .say, .hint, #tr-hand, #tr-ring, #tr-cap, #fx2d { visibility: hidden !important }' });
for (let i = 0; i < 90; i++) await page.evaluate((draw) => { __shot.skip = !draw; Object.assign(__shot, { zoom: 1.55, x: 0.74, y: 0.42 }); __tick(1000 / 60); }, i === 89);
const bg = (await page.screenshot()).toString('base64');
await page.close();

page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
await page.setContent(`<style>
 * { margin: 0; box-sizing: border-box } body { width: 1920px; height: 1080px; overflow: hidden; font-family: Impact, 'Arial Black', 'DejaVu Sans', sans-serif; position: relative }
 .bg { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; filter: saturate(1.18) contrast(1.06) }
 .shade { position: absolute; inset: 0; background: linear-gradient(90deg, #1b0712f2 0%, #1b0712c8 38%, #1b071200 62%), radial-gradient(90% 90% at 70% 45%, #0000 55%, #000a) }
 h1 { position: absolute; left: 70px; top: 80px; font: 900 176px/1.02 'Arial Black', 'DejaVu Sans', sans-serif; letter-spacing: -0.045em; color: #fff; text-shadow: 0 10px 0 #2a0f1c, 0 0 50px #000 }
 h1 b { display: block; color: #ffd23f; font-size: 226px } h1 em { display: inline-block; font-style: normal; background: #d92d3a; padding: 0 30px 8px; border-radius: 26px; transform: rotate(-3deg); margin-top: 14px; box-shadow: 0 12px 0 #2a0f1c }
 .card { position: absolute; left: 730px; top: 665px; width: 560px; padding: 34px 44px 40px; background: linear-gradient(#fffdf6, #f6ead0); border-top: 16px solid #2f8f4e; border-radius: 14px; transform: rotate(4deg); font: 700 46px/1.35 Georgia, 'DejaVu Serif', serif; color: #4a2430; box-shadow: 0 26px 60px #000c } .card b { display: block; font-size: 78px; line-height: 1.1; color: #d92d3a; margin-bottom: 14px }
 .tag { position: absolute; left: 70px; bottom: 60px; font: 800 52px 'DejaVu Sans', sans-serif; color: #fff6e2; background: #2a0f1c; border: 6px solid #ffd23f; border-radius: 99px; padding: 14px 44px }
</style><img class="bg" src="data:image/png;base64,${bg}"><div class="shade"></div>
<h1>SANTA<b>WROTE</b><em>TO YOU</em></h1><div class="card"><b>Dear elf,</b>I never wrote one of these before…</div><div class="tag">WISHLIST RUSH</div>`);
await page.waitForTimeout(400);
await page.screenshot({ path: here('thumbnail.png') });
await browser.close();
execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', here('thumbnail.png'), '-vf', 'scale=1280:720:flags=lanczos', '-q:v', '3', here('thumbnail.jpg')]);
console.log('thumbnail.jpg / thumbnail.png');
