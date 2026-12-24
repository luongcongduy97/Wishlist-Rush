// Records what the game sounds like: a bot plays, the page renders its audio offline (faster than real time) and this writes a WAV.
//   node tools/listen.mjs out.wav [seconds] ['{"from":6,"slip":0.2,"vol":{"music":0}}'] [dist/web/index.html]
// Needs Playwright. With ffmpeg installed it also prints the loudness.
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
const { chromium } = createRequire(import.meta.url)('playwright');
const [out = 'listen.wav', secs = '40', opts = '{}', page0 = fileURLToPath(new URL('../dist/web/index.html', import.meta.url))] = process.argv.slice(2);
const SR = 48000, browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 480, height: 270 } });
page.on('pageerror', (e) => console.error(String(e.stack)));
await page.addInitScript(([SR, secs]) => {   // the game gets an offline context that says it is running
  window.AudioContext = function () {
    const c = new OfflineAudioContext(2, SR * secs, SR);
    Object.defineProperty(c, 'state', { get: () => 'running' });
    c.wake = c.resume.bind(c);
    c.resume = () => Promise.resolve();
    window.__offline = c;
    return c;
  };
}, [SR, +secs]);
await page.goto(pathToFileURL(page0).href + '?test');
await page.waitForSelector('#title:not([hidden])', { timeout: 60000 });
await page.addScriptTag({ path: fileURLToPath(new URL('../tests/bot.js', import.meta.url)) });
await page.evaluate(() => { window.requestAnimationFrame = () => 0; __wr.speed = 0;   // no pictures: only the sound matters
  return __wr.audio.ready?.(); });
const info = await page.evaluate(async ({ vol, ahead, ...o }) => {   // vol: {"music": 0} to hear one side of the mix alone. ahead: "santa-june" to start there
  const A = window.__wr.audio, bot = window.makeBot({ maxTime: 1e9, ...o });
  while (ahead && window.__wr.G.state !== ahead && bot.tick());
  A.unlock();
  const c = window.__offline;
  Object.assign(A.save, vol);
  A.levels();
  const secs = c.length / c.sampleRate;
  let playing = true, n = 0;
  let failed;
  const broken = new Promise((_, no) => { failed = no; });   // a mistake in a frame must not leave the recorder waiting for ever
  const frame = async () => { try { await play(); } catch (e) { failed(e); } };
  const play = async () => {
    for (let i = 0; i < 2; i++) if (playing) playing = bot.tick(); else window.__wr.step(1 / 60);
    await A.settled?.();   // voices are made in a worker: wait for the one just asked for
    A.musicTick();
    if ((n + 1) / 30 < secs) c.suspend(++n / 30).then(frame);
    c.wake();
  };
  c.suspend(0).then(frame);
  const b = await Promise.race([c.startRendering(), broken]);
  window.__pcm = new Int16Array(b.length * 2);
  let peak = 0;
  for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < d.length; i++) { peak = Math.max(peak, Math.abs(d[i])); window.__pcm[i * 2 + ch] = Math.max(-1, Math.min(1, d[i])) * 32767; } }
  return { ...bot.result(), peak: +peak.toFixed(3) };
}, JSON.parse(opts));
const data = Buffer.from(await page.evaluate(() => { const u = new Uint8Array(window.__pcm.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); }), 'base64');
await browser.close();
const h = Buffer.alloc(44);
h.write('RIFF', 0); h.writeUInt32LE(36 + data.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22);
h.writeUInt32LE(SR, 24); h.writeUInt32LE(SR * 4, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(data.length, 40);
writeFileSync(out, Buffer.concat([h, data]));
console.log(out, JSON.stringify(info));
const lufs = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', out, '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8' });
if (lufs.stderr) console.log(lufs.stderr.split('Summary:')[1]?.replace(/\s*\n\s*/g, ' ').trim() ?? '');
