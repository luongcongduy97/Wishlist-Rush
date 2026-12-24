// Makes the sounds, one at a time so that somebody who starts talking never has to wait for the rest.
import { everything, settle, NOTES, seed } from './foley.js';
import { speak, hum } from './voice.js';

const CHOIR = [48, 52, 55, 59, 62, 65, 69, 72];
export const NOTE_NAMES = [...Object.keys(NOTES), 'hum'];
function* jobs() {
  yield* everything();
  for (const m of CHOIR) yield ['hum', m, () => { seed(m); return settle({ l: hum(m), r: null }, -28); }];
}
/** post(message, transfer) is called with every finished sound. Returns the function that takes requests: { bake } or { say }. */
export function serve(post) {
  const send = (o, c) => post({ ...o, l: c.l, r: c.r }, c.r ? [c.l.buffer, c.r.buffer] : [c.l.buffer]);
  return ({ bake, say }) => {
    if (say) { const l = speak(say); return send({ said: say.id }, settle({ l, r: null }, say.level ?? -22)); }
    if (!bake) return;
    const todo = jobs();
    const next = () => {
      const { value, done } = todo.next();
      if (done) return post({ done: true });
      send({ name: value[0], i: value[1] }, value[2]());
      setTimeout(next, 0);
    };
    next();
  };
}
