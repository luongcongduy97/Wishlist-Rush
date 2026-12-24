# Wishlist Rush

A 3-4 minute browser game for the 2026 Christmas Jam. You are the elf: read the letter, grab the right parts off the belt, wrap the toy, send it.

```bash
npm install
npm run build   # dist/web/index.html and dist/wishlist-rush.zip (upload this to itch.io)
npm test        # build, then play it start to finish in Chromium (needs Playwright)
node tools/shots.mjs   # itch.io cover and screenshots
```

| File | What it holds |
|---|---|
| `src/wishes.js` | Letters, jokes, difficulty (belt speed, time, clues) |
| `src/parts.js` | Toy parts and how they fit together |
| `src/people.js` | Elf and Santa |
| `src/room.js` | Workshop, window, belt, bench, presents, gift box |
| `src/kit.js` | Modelling toolkit: shapes, vertex paint, baked shading, materials |
| `src/scene.js` | Camera, lights, glow and animation |
| `src/fx.js` | Particles, rings, confetti, light shafts, dust, candle flames |
| `src/motion.js` | Springs and falling, bouncing bits |
| `src/main.js` | Rules, screens, input |
| `src/ui.js` | 2D sparkles, crumbs, snow and the rolling score |
| `src/audio.js` | Synthesised sounds, voices and music |
| `src/logo.js` | Title lettering |
| `ITCH_PAGE.md`, `itch/` | Text and pictures for the itch.io page |

See [CREDITS.md](CREDITS.md) for licenses and the AI disclosure.
