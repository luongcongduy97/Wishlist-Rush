// The title, drawn as candy-cane strokes. Own lettering, no font file.
const GLYPH = {   // [width, path] in a 100-high box
  W: [92, 'M6 8 L26 92 L46 38 L66 92 L86 8'], I: [22, 'M11 8 V92'], S: [68, 'M59 22 C52 4 11 2 11 28 C11 53 60 46 60 72 C60 98 16 97 8 78'],
  H: [70, 'M11 8 V92 M59 8 V92 M11 50 H59'], L: [58, 'M11 8 V92 H52'], T: [70, 'M7 9 H63 M35 9 V92'],
  R: [70, 'M11 92 V8 H34 C67 8 67 53 34 53 H11 M36 53 L61 92'], U: [72, 'M11 8 V62 C11 102 61 102 61 62 V8'],
};
function word(text, y, gap, total, base) {
  const ls = [...text.toUpperCase()], w = ls.reduce((s, l) => s + GLYPH[l][0] + gap, -gap);
  let x = (total - w) / 2;
  return ls.map((l, i) => {
    const [gw, d] = GLYPH[l], tilt = [-4, 3, -2, 4, -3, 2, -4, 3][(i + base) % 8], at = `transform="translate(${x} ${y + (i % 2) * 5}) rotate(${tilt} ${gw / 2} 50)"`;
    x += gw + gap;
    return `<g ${at}><g class="ch" style="animation-delay:${(i + base) * 0.055}s"><g class="bob" style="animation-delay:${0.9 + (i + base) * 0.13}s"><path d="${d}" stroke="#4a1220" stroke-width="29"/><path d="${d}" stroke="#4a1220" stroke-width="29" transform="translate(0 7)"/><path d="${d}" stroke="#fffaf0" stroke-width="19"/><path d="${d}" stroke="${(i + base) % 2 ? '#2fa35a' : '#e2323f'}" stroke-width="19" stroke-dasharray="11 13" stroke-linecap="butt"/><path d="${d}" stroke="#fff" stroke-width="3.5" opacity=".65" transform="translate(-4.5 -3)"/></g></g></g>`;
  }).join('');
}
export const logo = (a, b) => `<svg viewBox="-16 -16 ${640} 280" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${word(a, 0, 15, 608, 0)}<g transform="translate(0 128)">${word(b, 0, 17, 608, 3)}</g></svg>`;
