// A copy of the game for filming: the same code, plus one hook so the camera can push in while the picture is drawn.
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url)), root = join(here, '../..'), src = (f) => join(root, 'src', f);
const how = { bundle: true, minify: true, format: 'iife', target: 'es2022', write: false, legalComments: 'none', absWorkingDir: root };
const out = await build({
  ...how, entryPoints: [src('main.js')],
  plugins: [
    { name: 'one-three', setup(b) { b.onResolve({ filter: /^three$/ }, () => b.resolve('three/webgpu', { resolveDir: root, kind: 'import-statement' })); } },
    { name: 'worker-text', setup(b) {
      b.onResolve({ filter: /^worker:/ }, (a) => ({ path: join(a.resolveDir, a.path.slice(7)), namespace: 'worker' }));
      b.onLoad({ filter: /.*/, namespace: 'worker' }, async (a) => ({ contents: (await build({ ...how, entryPoints: [a.path] })).outputFiles[0].text, loader: 'text' }));
    } },
    { name: 'film-hook', setup(b) {
      b.onLoad({ filter: /src[\\/]scene\.js$/ }, (a) => {
        const code = readFileSync(a.path, 'utf8'), mark = 'export function render() {';
        if (!code.includes(mark)) throw new Error('render() not found in scene.js');
        return { contents: code.replace(mark, 'export function render() { if (globalThis.__film) return globalThis.__film(camera, draw); draw(); }\nfunction draw() {'), loader: 'js' };
      });
    } },
  ],
});
const js = out.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
mkdirSync(join(here, 'build'), { recursive: true });
writeFileSync(join(here, 'build/index.html'), readFileSync(src('index.html'), 'utf8').replace('/*CSS*/', () => readFileSync(src('style.css'), 'utf8')).replace('/*JS*/', () => js));
