/* =====================================================================
   couronne.mjs — couronne de Noël en houx et gui, sur la porte de la salle commune (#415)
   ---------------------------------------------------------------------
   Écrit medias/univers/couronne.svg (240 × 240) : anneau de rameaux, feuilles de houx vernies à piquants,
   baies rouges par trois, brins de gui (feuilles pâles par paires, perles blanches), nœud de ruban rouge.
   Usage : node outils/chalet/couronne.mjs [fichier]
   ===================================================================== */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { graine, f } from './relief.mjs';

const sortie = process.argv[2] ?? fileURLToPath(new URL('../../medias/univers/couronne.svg', import.meta.url));
const h = graine(415), C = 120, R = 76;

/** Feuille de houx, pointe vers le haut, base en 0,0 : bords creusés entre les piquants, nervure et reflet verni. */
function houx(l, teinte, clair) {
  const demi = l * 0.27, n = 4;
  const cote = (s) => {                          // de la base à la pointe : creux, piquant, creux…
    let d = '', y0 = 0;
    for (let i = 1; i <= n; i++) {
      const t = i / (n + 0.6), y = -l * t, larg = demi * Math.sin(Math.PI * Math.min(0.97, t * 0.92 + 0.08)) * 1.25;
      d += `Q${f(s * larg * 0.42)} ${f((y0 + y) / 2 - l * 0.02)} ${f(s * larg)} ${f(y - l * 0.03)}`;
      y0 = y;
    }
    return `${d}Q${f(s * demi * 0.18)} ${f(-l * 0.9)} 0 ${f(-l)}`;
  };
  const moitie = (s, c) => `<path d="M0 0${cote(s)}Z" fill="${c}"/>`;
  let s = moitie(-1, `hsl(${f(teinte)} 46% ${f(clair)}%)`) + moitie(1, `hsl(${f(teinte + 4)} 50% ${f(clair * 0.72)}%)`);
  // vernis : reflets diffus, sans bord ; un grand sur la moitié éclairée, un petit près de la pointe
  s += `<ellipse cx="${f(-demi * 0.42)}" cy="${f(-l * 0.44)}" rx="${f(demi * 0.52)}" ry="${f(l * 0.27)}" fill="url(#vernis)"/><ellipse cx="${f(demi * 0.34)}" cy="${f(-l * 0.66)}" rx="${f(demi * 0.34)}" ry="${f(l * 0.17)}" fill="url(#vernis)" opacity=".6"/>`;
  // nervures : à peine plus claires ou plus sombres que le limbe
  s += `<path d="M0 0V${f(-l * 0.9)}" stroke="hsl(${f(teinte - 14)} 34% ${f(clair + 9)}% / .75)" stroke-width=".8"/>`;
  for (const t of [0.3, 0.5, 0.7]) s += `<path d="M0 ${f(-l * t)}L${f(-demi * 0.6)} ${f(-l * (t + 0.1))}M0 ${f(-l * t)}L${f(demi * 0.6)} ${f(-l * (t + 0.1))}" stroke="hsl(${f(teinte)} 50% ${f(clair * 0.45)}% / .5)" stroke-width=".6"/>`;
  return s;
}
const baie = (x, y, r) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="url(#rouge)"/><circle cx="${f(x - r * 0.32)}" cy="${f(y - r * 0.36)}" r="${f(r * 0.24)}" fill="hsl(0 0% 100% / .8)"/><circle cx="${f(x + r * 0.4)}" cy="${f(y + r * 0.5)}" r="${f(r * 0.14)}" fill="hsl(0 60% 14%)"/>`;
const perle = (x, y, r) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="url(#perle)"/><circle cx="${f(x - r * 0.3)}" cy="${f(y - r * 0.34)}" r="${f(r * 0.26)}" fill="hsl(0 0% 100%)"/>`;
/** Brin de gui, base en 0,0 : tiges fourchues, feuilles allongées par paires, perles à la fourche. */
function gui(l) {
  let s = '';
  const feuille = (x, y, a, t) => `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(a)})"><path d="M0 0C${f(-t * 0.24)} ${f(-t * 0.35)} ${f(-t * 0.22)} ${f(-t * 0.85)} 0 ${f(-t)}C${f(t * 0.24)} ${f(-t * 0.85)} ${f(t * 0.2)} ${f(-t * 0.35)} 0 0Z" fill="url(#gui)"/><path d="M0 -2V${f(-t * 0.86)}" stroke="hsl(76 42% 70% / .5)" stroke-width=".8"/></g>`;
  for (const [a, k] of [[-34, 0.72], [30, 0.78], [-2, 1]]) {
    const r = a * Math.PI / 180, x = Math.sin(r) * l * 0.5 * k, y = -Math.cos(r) * l * 0.5 * k;
    s += `<path d="M0 0Q${f(x * 0.3)} ${f(y * 0.6)} ${f(x)} ${f(y)}" stroke="hsl(74 34% 42%)" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
    s += feuille(x, y, a - 30, l * 0.52 * k) + feuille(x, y, a + 30, l * 0.52 * k);
    s += perle(x - 2.6, y + 1.5, 3.5) + perle(x + 3, y + 0.6, 3.7) + (k === 1 ? perle(x + 0.3, y - 4, 3.4) : '');
  }
  return s;
}
const pose = (angle, rayon, rot, dessin) => {    // angle : 0 en haut, sens horaire ; rot : écart à la tangente
  const a = angle * Math.PI / 180;
  return `<g transform="translate(${f(C + Math.sin(a) * rayon)} ${f(C - Math.cos(a) * rayon)}) rotate(${f(angle + 90 + rot)})">${dessin}</g>`;
};

let s = `<defs>
  <radialGradient id="rouge" cx=".38" cy=".34" r=".75"><stop offset="0" stop-color="hsl(4 92% 60%)"/><stop offset=".55" stop-color="hsl(356 84% 42%)"/><stop offset="1" stop-color="hsl(352 80% 24%)"/></radialGradient>
  <radialGradient id="perle" cx=".38" cy=".34" r=".8"><stop offset="0" stop-color="hsl(60 40% 99%)"/><stop offset=".6" stop-color="hsl(66 34% 90%)"/><stop offset="1" stop-color="hsl(70 24% 68%)"/></radialGradient>
  <radialGradient id="vernis"><stop offset="0" stop-color="hsl(128 30% 80% / .5)"/><stop offset=".45" stop-color="hsl(130 34% 62% / .22)"/><stop offset="1" stop-color="hsl(132 40% 50% / 0)"/></radialGradient>
  <linearGradient id="gui" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="hsl(78 42% 60%)"/><stop offset=".5" stop-color="hsl(80 40% 52%)"/><stop offset="1" stop-color="hsl(84 40% 42%)"/></linearGradient>
  <filter id="ombre" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="1" dy="1.6" stdDeviation="1.1" flood-color="hsl(120 40% 5%)" flood-opacity=".55"/></filter></defs>`;
// l'anneau de rameaux
for (let i = 0; i < 5; i++) s += `<ellipse cx="${f(C + (h() - 0.5) * 5)}" cy="${f(C + (h() - 0.5) * 5)}" rx="${f(R + (h() - 0.5) * 9)}" ry="${f(R + (h() - 0.5) * 9)}" fill="none" stroke="hsl(${f(24 + h() * 8)} 34% ${f(18 + h() * 10)}%)" stroke-width="${f(4 + h() * 3)}"/>`;
// trois couches de houx : les feuilles vont toutes dans le même sens, un peu ouvertes vers l'intérieur et l'extérieur
for (const [n, rayon, rot, l0, clair] of [[19, R - 8, 40, 34, 11], [21, R + 7, -42, 37, 13], [20, R, 0, 38, 16]]) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 360 + (h() - 0.5) * 9;
    s += `<g filter="url(#ombre)">${pose(a, rayon + (h() - 0.5) * 7, rot + (h() - 0.5) * 26, houx(l0 + h() * 7, 112 + h() * 16, clair + h() * 4))}</g>`;
  }
}
// cinq brins de gui, puis les baies de houx entre eux
for (const a of [22, 96, 164, 236, 306]) s += `<g filter="url(#ombre)">${pose(a - 13, R + 1, (h() - 0.5) * 18, gui(50))}</g>`;
for (const a of [60, 130, 200, 270, 344]) {
  const t = a * Math.PI / 180, x = C + Math.sin(t) * (R + (h() - 0.5) * 8), y = C - Math.cos(t) * (R + (h() - 0.5) * 8);
  s += `<g filter="url(#ombre)">${baie(x - 5.4, y + 2.6, 6)}${baie(x + 5.6, y + 3.4, 6.3)}${baie(x + 0.4, y - 5.6, 5.9)}</g>`;
}
// nœud de ruban rouge, au bas de la couronne
s += `<g transform="translate(${C} ${C + R + 2})" filter="url(#ombre)">
    <path d="M-3 4C-12 18 -18 28 -22 38L-14 35L-9 41C-7 28 -3 16 2 6Z" fill="hsl(354 74% 34%)"/><path d="M3 4C12 18 18 28 22 38L14 35L9 41C7 28 3 16 -2 6Z" fill="hsl(354 74% 38%)"/>
    <path d="M0 0C-12 -17 -34 -18 -34 -3C-34 12 -12 10 0 0Z" fill="hsl(355 78% 44%)"/><path d="M0 0C12 -17 34 -18 34 -3C34 12 12 10 0 0Z" fill="hsl(355 78% 40%)"/>
    <path d="M-6 -2C-14 -9 -25 -10 -26 -3C-25 4 -14 4 -6 -2ZM6 -2C14 -9 25 -10 26 -3C25 4 14 4 6 -2Z" fill="hsl(352 76% 27%)"/><rect x="-6.5" y="-7" width="13" height="14" rx="4.5" fill="hsl(356 80% 48%)"/></g>`;
writeFileSync(sortie, `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240">${s}</svg>\n`);
