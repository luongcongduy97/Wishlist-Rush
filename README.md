# Wishlist Rush

A 5 minute browser game for the 2026 Christmas Jam. You are the elf: read the letter, grab the right parts off the belt, wrap the toy, send it.

```bash
npm install
npm run build   # dist/web/index.html and dist/wishlist-rush.zip (upload this to itch.io)
npm test        # build, check every sound, then play it start to finish in Chromium (needs Playwright)
node tools/shots.mjs   # itch.io cover and screenshots
node tools/listen.mjs out.wav 25   # record 25 seconds of play and measure the loudness
```

| File | What it holds |
|---|---|
| `src/wishes.js` | Letters, jokes, every line of the story, difficulty (belt speed, time, clues) |
| `src/parts.js` | Toy parts and how they fit together |
| `src/people.js` | Elf, Santa and Mrs. Claus |
| `src/room.js` | Workshop, window and both views from it, belt, bench, presents, gift box |
| `src/kit.js` | Modelling toolkit: shapes, vertex paint, baked shading, materials |
| `src/scene.js` | Camera, lights, glow and animation |
| `src/fx.js` | Particles, rings, confetti, light shafts, dust, candle flames |
| `src/motion.js` | Springs and falling, bouncing bits |
| `src/main.js` | Rules, story scenes, screens, input |
| `src/ui.js` | 2D sparkles, crumbs, snow and the rolling score |
| `src/audio.js` | Mixing desk: what is heard at each moment, music, ambience, volume |
| `src/foley.js` | Every sound effect and instrument, made sample by sample |
| `src/voice.js` | The murmured voices |
| `src/baker.js`, `src/worker.js` | Make the sounds in a worker while the game loads |
| `src/logo.js` | Title lettering |
| `SOUND.md` | The sounds, the reasons behind them and how to change them, in Vietnamese |
| `STORY.md` | The whole plot and its clues, in Vietnamese (spoilers) |
| `ITCH_PAGE.md`, `itch/` | Text and pictures for the itch.io page |

See [CREDITS.md](CREDITS.md) for licenses and the AI disclosure.
