// The trailer's timeline: order, length (all under 7 s) and the English caption of each shot.
export const W = 1920, H = 1080, FPS = 60, FADE = 0.4;
export const SHOTS = [
  { id: 'T00', dur: 2.6 },                                                                 // the thumbnail, so the video opens on it
  { id: 'S01', dur: 4.8, cap: 'A cozy little Christmas workshop' },
  { id: 'S02', dur: 5.2, cap: 'Kids write to Santa. You are the elf.', tin: 'smoothleft' },
  { id: 'S03', dur: 6.4, cap: 'Grab the right parts off the belt' },
  { id: 'S04', dur: 6.0, cap: 'Wrap it. Send it. Make their night.' },
  { id: 'S05', dur: 5.0, cap: 'Grab the wrong thing? You will hear about it.', tin: 'smoothleft' },
  { id: 'S06', dur: 6.6, cap: 'Then the pictures fall off the letters…', tin: 'fadeblack' },
  { id: 'S07', dur: 6.0, cap: 'The wishes get stranger' },
  { id: 'S08', dur: 6.0, cap: '…until only riddles are left', tin: 'smoothleft' },
  { id: 'S09', dur: 6.6, cap: 'At midnight, one more letter arrives.', tin: 'fadeblack' },
  { id: 'S10', dur: 6.4 },
  { id: 'S11', dur: 5.6, cap: 'What would you give him?' },
  { id: 'S12', dur: 6.6, tin: 'fadeblack' },
];
export function timeline() {   // start of each shot in the finished video, and its total length
  let acc = 0;
  const starts = SHOTS.map((s, i) => { const at = acc - FADE * i; acc += s.dur; return at; });
  return { starts, total: acc - FADE * (SHOTS.length - 1) };
}
