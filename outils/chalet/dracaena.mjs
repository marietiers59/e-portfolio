/* =====================================================================
   dracaena.mjs — grand Dracaena marginata « tricolor » de la salle commune, hors période du sapin (#418)
   ---------------------------------------------------------------------
   Écrit medias/univers/dracaena.svg (320 × 440, cadre du sapin) : cannes grises annelées et ramifiées, touffes de
   feuilles fines et arquées (cœur vert, bandes crème, lisérés roses), pot en grès grège.
   Et dracaena-rideau.svg, pour téléphone : même plante, serrée contre le voilage à sa gauche ; les cannes de ce côté
   sont plus droites et les feuilles qui le touchent s'y plient et le longent, au lieu de le traverser (#438).
   Usage : node outils/chalet/dracaena.mjs
   ===================================================================== */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { graine, f } from './relief.mjs';

const W = 320, H = 440, rad = Math.PI / 180;
for (const [nom, rideau] of [['dracaena', null], ['dracaena-rideau', 66]]) ecrire(nom, rideau);   // rideau : abscisse du voilage dans le dessin

function ecrire(nom, rideau) {
const h = graine(417);

/** Feuille en ruban, de la base (x, y) dans la direction a (0 = vers le haut), longueur l, qui retombe de g. */
function feuille(x, y, a, l, g, ombre) {
  const r = a * rad, dx = Math.sin(r), dy = -Math.cos(r);
  let mx = x + dx * l * 0.55, my = y + dy * l * 0.55, bx = x + dx * l * 0.96, by = y + dy * l * 0.82 + g;
  if (rideau !== null && bx < rideau + 3) {      // pli au contact du voilage : la pointe le longe, vers le haut ou vers le bas
    const t = (x - rideau) / (x - bx), reste = l * (1 - t) * (0.6 + h() * 0.3), haut = dy < -0.45;
    mx = rideau + 1.5; my = y + (by - y) * t;
    bx = rideau + 2 + h() * 7; by = my + (haut ? -reste : reste);
  }
  // ruban : deux bords autour de la ligne du milieu, qui se rejoignent à la pointe
  const nx = -dy, ny = dx;
  const ruban = (k) => `M${f(x - nx * k * 0.5)} ${f(y - ny * k * 0.5)}Q${f(mx - nx * k)} ${f(my - ny * k)} ${f(bx)} ${f(by)}Q${f(mx + nx * k)} ${f(my + ny * k)} ${f(x + nx * k * 0.5)} ${f(y + ny * k * 0.5)}Z`;
  // couleurs franches (#418) : de loin, les bandes se mélangent à l'œil ; le vert domine, le crème reste un filet, et une feuille sur cinq est presque toute rose
  const c = 1 - ombre * 0.4, rose = h() < 0.2;
  return `<path d="${ruban(3)}" fill="hsl(${f(338 + h() * 12)} ${f(80 + h() * 12)}% ${f((46 + h() * 8) * c)}%)"/>`   // liséré rose vif
    + `<path d="${ruban(rose ? 1.3 : 2.62)}" fill="hsl(${f(56 + h() * 10)} 78% ${f((68 + h() * 8) * c)}%)"/>`          // filet crème
    + `<path d="${ruban(rose ? 0.8 : 2.3)}" fill="hsl(${f(108 + h() * 18)} ${f(66 + h() * 14)}% ${f((31 + h() * 12) * c)}%)"/>`;   // cœur vert
}
/** Touffe au bout d'une canne : feuilles du dessous retombantes et dans l'ombre, puis étalées, puis dressées. */
function touffe(x, y, a, t) {
  let arriere = '', avant = '';
  for (let i = 0; i < 20; i++) {
    const e = (i / 19 - 0.5) * 250 + (h() - 0.5) * 12;
    arriere += feuille(x, y + 3, a * 0.5 + e, t * (0.78 + h() * 0.22), t * (0.1 + 0.32 * Math.abs(e) / 125), 1);
  }
  for (let i = 0; i < 24; i++) {
    const e = (h() - 0.5) * 190;
    avant += feuille(x, y, a * 0.6 + e, t * (0.72 + h() * 0.34), t * 0.28 * Math.abs(e) / 95, 0.35 * h());
  }
  for (let i = 0; i < 9; i++) avant += feuille(x, y - 1, a * 0.7 + (h() - 0.5) * 60, t * (0.62 + h() * 0.3), 0, 0);
  return { arriere, avant };
}
/** Canne : tige courbe, grise, à anneaux de cicatrices foliaires, un peu plus claire à gauche. */
function canne(x0, y0, x1, y1, courbe, e0, e1) {
  let s = '', px = x0, py = y0, bords = [[], []];
  const n = Math.max(6, Math.round(Math.hypot(x1 - x0, y1 - y0) / 4.5));
  const pt = (t) => [x0 + (x1 - x0) * t + courbe * Math.sin(Math.PI * t), y0 + (y1 - y0) * t];
  for (let i = 0; i <= n; i++) {
    const [x, y] = pt(i / n), e = (e0 + (e1 - e0) * (i / n)) / 2 + (i % 2 ? 0.25 : -0.1);
    bords[0].push([x - e, y]); bords[1].unshift([x + e, y]);
  }
  s += `<path d="M${[...bords[0], ...bords[1]].map((p) => p.map(f).join(' ')).join('L')}Z" fill="url(#canne)"/>`;
  for (let i = 1; i < n; i++) {
    const [x, y] = pt(i / n), e = (e0 + (e1 - e0) * (i / n)) / 2;
    s += `<path d="M${f(x - e)} ${f(y - 0.6)}Q${f(x)} ${f(y + 1.6)} ${f(x + e)} ${f(y - 0.6)}" stroke="hsl(28 14% 30% / .55)" stroke-width=".8" fill="none"/>`;
  }
  return s;
}

// Ramure : quatre cannes dans le pot, qui se divisent une ou deux fois ; [x, y] des nœuds, dans le cadre 320 × 440
const bois = [], touffes = [];
const branche = (x0, y0, a, l, e, niveau) => {
  const r = a * rad, xl = x0 + Math.sin(r) * l, y1 = y0 - Math.cos(r) * l;
  const x1 = rideau === null || xl > 150 ? xl : 150 - (150 - xl) * 0.62;   // côté voilage, ramure resserrée
  bois.push(canne(x0, y0, x1, y1, (h() - 0.5) * l * 0.13, e, e * 0.82));
  if (niveau === 0) { touffes.push([x1, y1, a]); return; }
  const n = niveau === 2 ? 3 : 2, ouv = niveau === 2 ? 28 : 21;
  for (let i = 0; i < n; i++) {
    const ecart = (i - (n - 1) / 2) * ouv + (h() - 0.5) * 9;
    branche(x1, y1 + 2, a * 0.7 + ecart, l * (niveau === 2 ? 0.62 : 0.74) * (0.8 + h() * 0.42), e * 0.72, niveau - 1);
  }
};
branche(160, 372, 1, 130, 10.5, 2);
branche(146, 372, -15, 104, 9, 2);
branche(175, 372, 15, 92, 8.6, 2);
branche(166, 372, 8, 62, 6.4, 1);
touffes.sort((a, b) => a[1] - b[1]);
// les touffes du haut, plus anciennes, ont les feuilles les plus longues (#418)
const longueur = (y) => 80 - 38 * Math.min(1, Math.max(0, (y - 70) / 170));
const feuillage = touffes.map(([x, y, a]) => touffe(x, y, a, longueur(y) * (0.94 + h() * 0.12)));

// pot en grès grège : galbe doux, lèvre épaisse, grain de pierre
const pot = 'M208 366A48 8 0 0 1 112 366C110 392 116 420 126 434Q160 440 194 434C204 420 210 392 208 366Z';
let s = `<defs>
  <linearGradient id="canne" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="hsl(34 18% 66%)"/><stop offset=".55" stop-color="hsl(30 15% 52%)"/><stop offset="1" stop-color="hsl(26 16% 36%)"/></linearGradient>
  <linearGradient id="gres" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="hsl(34 13% 58%)"/><stop offset=".3" stop-color="hsl(36 18% 76%)"/><stop offset=".62" stop-color="hsl(34 14% 66%)"/><stop offset="1" stop-color="hsl(30 11% 44%)"/></linearGradient>
  <filter id="pierre" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency=".16 .2" numOctaves="4" seed="11" result="bruit"/>
    <feDiffuseLighting in="bruit" surfaceScale="1.5" diffuseConstant="1.2" lighting-color="#fff" result="relief"><feDistantLight azimuth="215" elevation="56"/></feDiffuseLighting>
    <feComposite in="relief" in2="SourceGraphic" operator="in"/></filter>
  <filter id="mineral" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".45" numOctaves="2" seed="7"/><feColorMatrix values="0 0 0 0 .24  0 0 0 0 .2  0 0 0 0 .17  0 0 0 5 -3.1"/><feComposite in2="SourceGraphic" operator="in"/></filter>
  <radialGradient id="sol"><stop offset="0" stop-color="hsl(20 30% 8% / .45)"/><stop offset="1" stop-color="hsl(20 30% 8% / 0)"/></radialGradient></defs>`;
s += `<ellipse cx="164" cy="434" rx="62" ry="6" fill="url(#sol)"/>`;
s += `<ellipse cx="160" cy="366" rx="47" ry="8" fill="hsl(24 26% 15%)"/>`;                                          // terreau
// pouzzolane en surface : gravillons de lave poreux, brun-rouge et anthracite, posés du fond vers l'avant (#418)
const caillou = (x, y, r) => {
  const n = 7, lave = h() < 0.62, t = lave ? 8 + h() * 10 : 14 + h() * 10, sat = lave ? 38 + h() * 16 : 6 + h() * 8, l = lave ? 26 + h() * 10 : 20 + h() * 9;
  const pts = Array.from({ length: n }, (_, i) => { const a = i / n * 6.283 + h() * 0.5, k = r * (0.78 + h() * 0.36); return [x + Math.cos(a) * k * 1.12, y + Math.sin(a) * k * 0.78]; });
  const d = (e) => `M${pts.map(([u, v]) => `${f(x + (u - x) * e)} ${f(y + (v - y) * e - (1 - e) * r * 0.7)}`).join('L')}Z`;
  return `<path d="${d(1)}" fill="hsl(${f(t)} ${f(sat)}% ${f(l * 0.5)}%)"/><path d="${d(0.76)}" fill="hsl(${f(t)} ${f(sat)}% ${f(l * 1.3)}%)"/>`
    + `<circle cx="${f(x - r * 0.25)}" cy="${f(y - r * 0.2)}" r="${f(r * 0.13)}" fill="hsl(${f(t)} 30% 10%)"/><circle cx="${f(x + r * 0.28)}" cy="${f(y - r * 0.05)}" r="${f(r * 0.1)}" fill="hsl(${f(t)} 30% 10%)"/>`;
};
const gravier = (y0, y1, pas) => {
  let c = '';
  for (let y = y0; y <= y1; y += pas) {
    const l = 46 * Math.sqrt(Math.max(0, 1 - ((y - 366) / 9) ** 2));
    for (let x = 160 - l + h() * 2; x <= 160 + l; x += 3.6 + h() * 1.2) c += caillou(x, y - 0.6 + h(), 2.3 + h() * 0.9);
  }
  return c;
};
s += gravier(359, 370, 1.9);
s += feuillage.map((t) => t.arriere).join('') + bois.reverse().join('') + feuillage.map((t) => t.avant).join('');
s += gravier(371.5, 374, 1.7);                                                                             // quelques gravillons au pied des cannes
// pierre : relief éclairé de la gauche (multiplié sur le galbe), grains sombres, quelques éclats au bord
const levre = 'M108 366A52 9 0 0 0 212 366L211 376A51 9 0 0 1 109 376Z';
for (const d of [pot, levre]) s += `<path d="${d}" fill="url(#gres)"/><path d="${d}" filter="url(#pierre)" fill="#000" style="mix-blend-mode:multiply"/><path d="${d}" filter="url(#mineral)" fill="#000" opacity=".5"/>`;
s += `<path d="M108 366A52 9 0 0 0 212 366" stroke="hsl(38 22% 84% / .75)" stroke-width="1.1" stroke-dasharray="17 1.2 9 .8 23 1.6" fill="none"/><path d="M109 376.8A51 9 0 0 0 211 376.8" stroke="hsl(28 14% 22% / .55)" stroke-width="1.8" fill="none"/>`;
writeFileSync(fileURLToPath(new URL(`../../medias/univers/${nom}.svg`, import.meta.url)), `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="-8 -22 336 462">${s}</svg>\n`);
}
