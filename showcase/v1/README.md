# Wishlist Rush: trailer (v1)

A music-only trailer with English captions, filmed frame by frame from the running game. It opens on its own thumbnail.

| File | What it is |
|---|---|
| `wishlist-rush-trailer.mp4` | the finished video, 1920x1080, 60 fps |
| `thumbnail.jpg` / `thumbnail.png` | the thumbnail (1280x720 / 1920x1080), also the first shot |
| `shots.mjs` | the timeline: order, length, captions |
| `acts.mjs` | what the player and the camera do in each shot |
| `build.mjs`, `film.mjs` | a filming copy of the game with a camera hook, and the virtual clock |
| `capture.mjs`, `sheet.sh` | records the shots; one picture of all of them |
| `thumb.mjs`, `music.mjs`, `render.mjs` | thumbnail, original music, final join |

## Make it again

Needs Playwright and ffmpeg. After `npm install` in the project root, in this folder:

```bash
node build.mjs                          # filming copy of the game (src/ is not touched)
node capture.mjs --preview && ./sheet.sh   # preview/sheet.jpg: three frames of every shot
node capture.mjs                        # everything into clips/ (slow); one shot: --only S03,S07
node music.mjs
node thumb.mjs
node render.mjs
```
