// Films the shots. node capture.mjs [--only S03,S07] [--preview]
// --preview draws three frames per shot into preview/ (fast); without it every frame goes into clips/<id>.mp4.
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { SHOTS, FPS } from './shots.mjs';
import { ACT } from './acts.mjs';
import { open, chromium, browserArgs } from './film.mjs';

const here = (f) => fileURLToPath(new URL(f, import.meta.url));
const args = process.argv.slice(2), preview = args.includes('--preview');
const only = args.includes('--only') ? args[args.indexOf('--only') + 1].split(',') : null;
for (const d of ['clips', 'preview']) mkdirSync(here(d), { recursive: true });

// runs in the page once per frame: player's hand, caption, camera, end card — then the clock moves on
function frame({ t, dur, cam, taps, cap, end, draw, fps }) {
  const sm = (u) => { u = Math.min(1, Math.max(0, u)); return u * u * (3 - 2 * u); };
  const w = __wr, st = window.__st, $ = (id) => document.getElementById(id);
  const e = sm(t / dur), mix = (i) => cam[0][i] + (cam[1][i] - cam[0][i]) * e;
  Object.assign(__shot, { zoom: mix(0), x: mix(1), y: mix(2), skip: !draw });

  const tap = taps[st.i];
  if (tap) {
    const [at, kind] = tap, seen = w.belt.items.filter((i) => i.x > w.S.view.left + 1.1 && i.x < w.S.view.right - 0.9);
    if (!st.aim && t >= at - 0.55) {
      if (kind === 'good') { const need = w.needed(); st.aim = { it: seen.filter((i) => need.includes(i.id)).sort((a, b) => b.x - a.x)[0] }; if (!st.aim.it) st.aim = null; }
      else if (kind === 'bad' || kind === 'hover') { const list = kind === 'bad' ? seen.filter((i) => !w.wish.parts.includes(i.id)) : seen; const it = list.sort((a, b) => a.x - b.x)[Math.floor(list.length / 2)]; st.aim = it ? { it } : null; }
      else if (kind === 'ask') { const r = $('ask').getBoundingClientRect(); st.aim = { x: r.left + r.width * 0.7, y: r.top + r.height * 0.6 }; }
      else st.aim = { x: innerWidth * 0.66, y: innerHeight * 0.6 };
      if (st.aim) { st.from = { x: st.x, y: st.y }; st.since = t; }
    }
    if (st.aim) {
      const to = st.aim.it ? w.screenOf(st.aim.it) : st.aim, k = sm((t - st.since) / 0.48);
      st.x = st.from.x + (to.x - st.from.x) * k;
      st.y = st.from.y + (to.y - st.from.y) * k;
      if (t >= at && t - st.since >= 0.48) {
        if (kind === 'good' || kind === 'bad') w.choose(st.aim.it);
        else if (kind === 'stage') w.tapStage();
        else if (kind === 'ask') $('ask').click();
        if (kind !== 'hover') st.hit = { t, x: st.x, y: st.y };
        st.aim = null; st.i++;
      }
    } else if (t > at + 1.4) { st.missed.push(`${kind}@${at}`); st.i++; }
  }
  // the hand is drawn over the pushed-in picture, so move it the same way
  const z = __shot.zoom, view = w.S.view, free = view.portrait ? 0 : $('letter-zone').getBoundingClientRect().right;
  const warp = (x, y) => {
    const clampX = Math.min(innerWidth - innerWidth / z, Math.max(0, __shot.x * innerWidth - innerWidth / z / 2)), clampY = Math.min(innerHeight - innerHeight / z, Math.max(0, __shot.y * innerHeight - innerHeight / z / 2));
    return { x: (x - clampX) * z, y: (y - clampY) * z };
  };
  const hand = $('tr-hand'), ring = $('tr-ring'), onBelt = taps[st.i]?.[1] !== 'ask';
  const p = onBelt ? warp(st.x, st.y) : { x: st.x, y: st.y };
  hand.style.opacity = taps.length ? sm((dur - t - 0.3) / 0.3) * (t > (taps[taps.length - 1][0] + 0.8) ? 0 : 1) : 0;
  hand.style.transform = `translate(${p.x - 10}px, ${p.y - 6}px) scale(${st.hit && t - st.hit.t < 0.15 ? 0.82 : 1})`;
  hand.style.left = hand.style.top = '0';
  const k = st.hit ? (t - st.hit.t) / 0.45 : 2;
  if (k < 1) { const q = warp(st.hit.x, st.hit.y), r = 14 + 56 * sm(k); Object.assign(ring.style, { opacity: 1 - k, left: `${q.x - r}px`, top: `${q.y - r}px`, width: `${2 * r}px`, height: `${2 * r}px` }); } else ring.style.opacity = 0;

  const c = $('tr-cap');
  if (cap) {
    c.textContent = cap;
    c.style.left = `${document.body.classList.contains('playing') ? (free + innerWidth) / 2 : innerWidth * 0.5}px`;
    c.style.opacity = sm((t - 0.35) / 0.35) * sm((dur - t - 0.35) / 0.3);
    c.style.translate = `0 ${(1 - sm((t - 0.35) / 0.45)) * 40}px`;
  }
  if (end) {
    let n = $('tr-end');
    if (!n) {
      n = document.createElement('div'); n.id = 'tr-end';
      n.style.cssText = 'position:fixed;inset:0;z-index:2147482000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;background:radial-gradient(70% 70% at 50% 48%,rgba(42,15,28,.93),rgba(42,15,28,.62));font-family:system-ui,sans-serif;color:#fff6e2;text-align:center';
      n.innerHTML = `<h1 style="margin:0;width:640px">${$('logo').innerHTML}</h1><div style="font-weight:800;font-size:40px">Someone is waiting to be asked.</div><div style="font-weight:700;font-size:25px;color:#ffd23f">A 5-minute Christmas story · Free in your browser</div>`;
      document.body.appendChild(n);
    }
    n.style.opacity = sm((t - 1.1) / 1.1);
  }
  __tick(1000 / fps);
  return st.missed;
}

async function film(browser, shot) {
  const act = ACT[shot.id], page = await open(browser), t0 = Date.now();
  await page.evaluate((code) => { __seed(7); (0, eval)(code); }, act.setup);
  await page.evaluate(({ title, keepBanner }) => {
    for (const a of document.getAnimations()) if (!(keepBanner && a.effect.target?.closest('#banner')) && Number.isFinite(a.effect.getComputedTiming().endTime)) a.finish();   // nothing left over from the fast-forward
    __wr.speed = 1;
    window.__st = { i: 0, x: innerWidth * 0.8, y: innerHeight * 0.85, aim: null, hit: null, missed: [] };
    if (title) document.head.insertAdjacentHTML('beforeend', '<style>#title .menu, #best, #play { display: none !important }</style>');
  }, { title: shot.id === 'S01', keepBanner: !!act.banner });
  const n = Math.round(shot.dur * FPS), stills = [act.banner ? 0.13 : 0.22, 0.55, 0.9].map((u) => Math.round(u * (n - 1)));
  const cdp = await page.context().newCDPSession(page);
  let enc = null;
  if (!preview) enc = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', here(`clips/${shot.id}.mp4`)], { stdio: ['pipe', 'inherit', 'inherit'] });
  let missed = [];
  for (let i = 0; i < n; i++) {
    const keep = stills.indexOf(i), draw = !preview || keep >= 0;
    missed = await page.evaluate(frame, { t: i / FPS, dur: shot.dur, cam: act.cam, taps: act.taps || [], cap: shot.cap || '', end: !!act.end, draw, fps: FPS });
    if (!draw) continue;
    const { data } = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 92, optimizeForSpeed: true, clip: { x: 0, y: 0, width: 1280, height: 720, scale: 1.5 } });
    const jpg = Buffer.from(data, 'base64');
    if (preview) writeFileSync(here(`preview/${shot.id}_${keep}.jpg`), jpg);
    else if (!enc.stdin.write(jpg)) await new Promise((r) => enc.stdin.once('drain', r));
  }
  if (enc) { enc.stdin.end(); await new Promise((r) => enc.on('close', r)); }
  await page.close();
  console.log(`${shot.id} ${n} frames ${((Date.now() - t0) / 1000).toFixed(0)} s${missed.length ? ' · MISSED ' + missed.join(' ') : ''}`);
}

const browser = await chromium.launch({ args: browserArgs });
for (const s of SHOTS) if (s.id !== 'T00' && (!only || only.includes(s.id))) await film(browser, s);
await browser.close();
