// Bundles everything into one self-contained index.html, then zips it for itch.io.
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync, rmSync, copyFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

const how = { bundle: true, minify: true, format: 'iife', target: 'es2022', write: false, legalComments: 'none' };
const out = await build({
  ...how, entryPoints: ['src/main.js'],
  plugins: [
    { name: 'one-three', setup(b) { b.onResolve({ filter: /^three$/ }, () => b.resolve('three/webgpu', { resolveDir: process.cwd(), kind: 'import-statement' })); } },
    { name: 'worker-text', setup(b) {   // import code from 'worker:./x.js' gives the bundled script as text, to be started from a blob
      b.onResolve({ filter: /^worker:/ }, (a) => ({ path: join(a.resolveDir, a.path.slice(7)), namespace: 'worker' }));
      b.onLoad({ filter: /.*/, namespace: 'worker' }, async (a) => ({ contents: (await build({ ...how, entryPoints: [a.path] })).outputFiles[0].text, loader: 'text' }));
    } },
  ],
});
const js = out.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const html = readFileSync('src/index.html', 'utf8')
  .replace('/*CSS*/', () => readFileSync('src/style.css', 'utf8'))
  .replace('/*JS*/', () => `/* Includes three.js, MIT License, Copyright 2010-2026 three.js authors. See CREDITS.md */\n${js}`);
rmSync('dist', { recursive: true, force: true });
mkdirSync('dist/web', { recursive: true });
writeFileSync('dist/web/index.html', html);
copyFileSync('CREDITS.md', 'dist/web/CREDITS.md');
execFileSync('zip', ['-9', '-q', '-X', '-r', '../wishlist-rush.zip', '.'], { cwd: 'dist/web' });
console.log(`index.html ${(html.length / 1024).toFixed(0)} KB, zip ${(readFileSync('dist/wishlist-rush.zip').length / 1024).toFixed(0)} KB`);
