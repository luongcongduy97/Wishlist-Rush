// Runs inside the page (index.html?test). Plays the game on the game clock without waiting for frames.
// skill: read = seconds to read a letter, react = seconds between taps, slip = chance of grabbing a wrong part.
window.makeBot = ({ read = 3, react = 0.7, slip = 0, gift = 'socks', from = 0, maxTime = 600, stop = '', stopWish = -1, hold = 0 } = {}) => {
  const w = window.__wr, log = [], asked = [], t0 = w.now();
  w.speed = 0;
  w.start(from);
  let state = '', since = t0, next = 0, letter = -1, letterAt = t0, bad = false;
  const decide = () => { bad = Math.random() < slip; };
  decide();
  const tap = (x, y) => w.down({ clientX: x, clientY: y, button: 0 });
  const tick = () => {   // one frame of play; false when there is nothing left to do
    if (w.now() - t0 >= maxTime) return false;
    w.step(1 / 60);
    const now = w.now(), G = w.G;
    if (G.state !== state) { state = G.state; since = now; next = now + (state === 'pick' ? read : react); }
    if (G.wish !== letter) { if (letter >= 0) log.push(+(now - letterAt).toFixed(1)); letter = G.wish; letterAt = now; }
    if (state === 'over' || state === 'end') return false;
    if (state === stop && (stopWish < 0 || G.wish === stopWish) && now - since >= hold) return false;
    if (now < next) return true;
    if (state === 'pick') {
      const seen = w.belt.items.filter((i) => i.x > w.S.view.left + 1.2 && i.x < w.S.view.right - 0.9), need = w.needed();
      const it = seen.find((i) => (bad ? !w.wish.parts.includes(i.id) : need.includes(i.id)));
      if (it) { const p = w.screenOf(it); tap(p.x, p.y); next = now + react; decide(); }
    } else if (['wrap', 'send', 'santa-wrap', 'santa-send'].includes(state)) { tap(innerWidth * 0.65, innerHeight / 2); next = now + 0.3; }
    else if (!document.getElementById('ask').hidden) { if (now - since > 2) { document.getElementById('ask').click(); asked.push(state); } }
    else if (state === 'santa-pick') {
      const it = w.belt.items.find((i) => i.id === gift && i.x > w.S.view.left + 1.2);
      if (it) { const p = w.screenOf(it); tap(p.x, p.y); next = now + react; }
    }
    return true;
  };
  const result = () => { const G = w.G; return { state: G.state, time: +(w.now() - t0).toFixed(1), granted: G.granted, cookies: G.cookies, wrong: G.wrong, score: G.score, perLetter: log.join(' '), asked: asked.join(' ') }; };
  return { tick, result };
};
window.playBot = (o) => {
  const bot = window.makeBot(o);
  while (bot.tick());
  window.__wr.speed = 1;
  return bot.result();
};
