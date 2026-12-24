// Joins the thumbnail and the clips with cross-fades and lays the music under them. node render.mjs [--out file.mp4]
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { SHOTS, FPS, FADE, timeline } from './shots.mjs';
const here = (f) => fileURLToPath(new URL(f, import.meta.url));
const args = process.argv.slice(2), out = here(args.includes('--out') ? args[args.indexOf('--out') + 1] : 'wishlist-rush-trailer.mp4');
const { starts, total } = timeline();
const inputs = [], f = [];
SHOTS.forEach((s, i) => {
  if (s.id === 'T00') inputs.push('-loop', '1', '-framerate', String(FPS), '-t', String(s.dur), '-i', here('thumbnail.png'));
  else inputs.push('-i', here(`clips/${s.id}.mp4`));
  // the thumbnail is held still for its first second (that is the frame people see), then drifts in
  const move = s.id === 'T00' ? `scale=3840:2160,zoompan=z='1+0.05*max(0,on-${FPS})/${Math.round(s.dur * FPS) - FPS}':x='iw/2-iw/zoom/2':y='ih/2-ih/zoom/2':d=1:s=1920x1080:fps=${FPS},` : '';
  f.push(`[${i}:v]${move}fps=${FPS},format=yuv420p,settb=AVTB,setpts=PTS-STARTPTS[v${i}]`);
});
let last = 'v0';
for (let i = 1; i < SHOTS.length; i++) {
  f.push(`[${last}][v${i}]xfade=transition=${SHOTS[i].tin || 'fade'}:duration=${FADE}:offset=${starts[i].toFixed(3)}[x${i}]`);
  last = `x${i}`;
}
f.push(`[${last}]fade=t=out:st=${(total - 0.7).toFixed(3)}:d=0.7[out]`);
execFileSync('ffmpeg', ['-v', 'error', '-y', ...inputs, '-i', here('music.wav'), '-filter_complex', f.join(';'), '-map', '[out]', '-map', `${SHOTS.length}:a`,
  '-c:v', 'libx264', '-preset', 'medium', '-crf', '23', '-c:a', 'aac', '-b:a', '192k', '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', '-ar', '48000', '-t', total.toFixed(3), '-movflags', '+faststart', out], { stdio: 'inherit' });
console.log(`${out} ${total.toFixed(1)} s`);
