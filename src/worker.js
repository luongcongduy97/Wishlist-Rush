// The other end of audio.js: runs in a worker, so making sounds never costs the game a frame.
import { serve } from './baker.js';
const ask = serve((m, moved) => self.postMessage(m, moved));
self.onmessage = (e) => ask(e.data);
