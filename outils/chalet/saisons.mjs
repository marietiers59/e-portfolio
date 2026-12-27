#!/usr/bin/env node
/* =====================================================================
   saisons.mjs — le terrain de la maison au fil des saisons (#312), et les temps forts
   ---------------------------------------------------------------------
   La maison et son terrain sont les mêmes toute l'année ; seuls changent la végétation et la lumière.
     · arbre-<erable|pommier|cerisier>-<printemps|ete|automne|hiver>(-nuit)  arbres à feuilles caduques :
       le même squelette en toute saison (fleurs, feuilles, couleurs d'automne, branches nues enneigées)
     · pre, pre-printemps, pre-automne       sol au pied de la maison : herbe non tondue, chemin, fossé herbeux
     · paysage-<printemps|ete|automne|hiver>(-nuit)  le même relief (relief.mjs), village, chemin, fossé,
       forêts mêlées (en altitude : sapins blancs et épicéas seulement), bétail en estive l'été
     · temps forts : lapins, poules suitées, œufs dans l'herbe (Pâques, #309), lampions (21/6, 14/7 et 21/7, #310, #442)
   Conifères isolés (sapin blanc, épicéa, pin) : outils/chalet/generer.mjs (arbre-*.svg, arbre-*-vert.svg).
   Le rendu fin vient de filtres de bruit : sans coût dans la page, car matricer.mjs convertit ensuite
   chaque SVG en WebP une fois pour toutes.
     node outils/chalet/saisons.mjs && node outils/chalet/matricer.mjs <noms…>
   ===================================================================== */
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { montagnes, foret, creteEn, chaines } from './relief.mjs';

const SORTIE = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'medias', 'univers');
mkdirSync(SORTIE, { recursive: true });

function graine(n) {
  return () => {
    n |= 0; n = (n + 0x6d2b79f5) | 0;
    let t = Math.imul(n ^ (n >>> 15), 1 | n);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const f = (n) => (Math.round(n * 10) / 10).toString();
const ecrire = (nom, l, h, corps, extra = '') => {
  writeFileSync(join(SORTIE, nom), `<svg xmlns="http://www.w3.org/2000/svg" width="${l}" height="${h}" viewBox="0 0 ${l} ${h}"${extra}>${corps}</svg>\n`);
  console.log(`medias/univers/${nom}`);
};
/** Bruit qui se raccorde d'un bord à l'autre du motif (stitchTiles), en voile sombre ou clair. */
const bruit = (id, l, h, fx, fy, oct, matrice, graineBruit = 1) => `<filter id="${id}" filterUnits="userSpaceOnUse" x="0" y="0" width="${l}" height="${h}" color-interpolation-filters="sRGB">
  <feTurbulence type="fractalNoise" baseFrequency="${fx} ${fy}" numOctaves="${oct}" seed="${graineBruit}" stitchTiles="stitch"/>
  <feColorMatrix type="matrix" values="${matrice}"/></filter>`;
// voile brun foncé dont l'opacité suit le bruit
const SOMBRE = (a) => `0 0 0 0 .16  0 0 0 0 .1  0 0 0 0 .06  ${a} 0 0 0 ${f(-a * 0.42)}`;
const CLAIR = (a) => `0 0 0 0 1  0 0 0 0 .97  0 0 0 0 .9  0 0 ${a} 0 ${f(-a * 0.45)}`;

/* ---------- Fleurs, herbe : éléments partagés ---------- */
function paquerette(x, y, r, h, inclinaison = 1) {
  let p = `<g transform="translate(${f(x)} ${f(y)}) scale(1 ${f(inclinaison)})">`;
  const n = 14 + Math.floor(h() * 6);
  for (let k = 0; k < n; k++) {
    const a = (k / n) * 360 + h() * 8;
    p += `<ellipse cx="0" cy="${f(-r * 0.62)}" rx="${f(r * 0.17)}" ry="${f(r * 0.42)}" fill="${h() < 0.2 ? 'hsl(340 60% 92%)' : '#fffdfa'}" transform="rotate(${f(a)})"/>`;
  }
  return `${p}<circle r="${f(r * 0.26)}" fill="hsl(46 92% 54%)"/><circle r="${f(r * 0.26)}" fill="none" stroke="hsl(36 80% 42% / .6)" stroke-width="${f(r * 0.06)}"/></g>`;
}
/** Pissenlit vu de biais : capitule de fines ligules jaunes, cœur plus foncé (#312). */
function pissenlit(x, y, r, h, inclinaison = 1) {
  let p = `<g transform="translate(${f(x)} ${f(y)}) scale(1 ${f(inclinaison)})">`;
  for (const [n, rr, c] of [[18, 1, 'hsl(48 96% 56%)'], [12, 0.65, 'hsl(44 96% 50%)']]) {
    let d = '';
    for (let k = 0; k < n; k++) { const a = (k / n) * 2 * Math.PI + h() * 0.2; d += `M0 0L${f(Math.cos(a) * r * rr)} ${f(Math.sin(a) * r * rr)}`; }
    p += `<path d="${d}" stroke="${c}" stroke-width="${f(r * 0.22)}" stroke-linecap="round"/>`;
  }
  return `${p}<circle r="${f(r * 0.28)}" fill="hsl(40 90% 44%)"/></g>`;
}
/** Herbe : touffes de brins fins, de plusieurs verts, regroupés par couleur (un chemin par teinte).
    etire : hauteur des brins (le sol vu en enfilade les écrase). zone(x, y) : faux pour sauter un point. */
function herbe(hg, n, { x0, y0, l, h, taille, etire = 1, tons, zone = () => true }) {
  const traits = tons.map(() => []);
  for (let k = 0; k < n; k++) {
    const x = x0 + hg() * l, y = y0 + hg() * h;
    if (!zone(x, y)) { hg(); continue; }
    const t = taille(y), nb = 3 + Math.floor(hg() * 3);
    for (let j = 0; j < nb; j++) {
      const lg = t * (0.6 + hg() * 0.6), pen = (hg() - 0.5) * t * 0.9, c = Math.floor(hg() * tons.length);
      traits[c].push(`M${f(x + (j - nb / 2) * t * 0.08)} ${f(y)}q${f(pen * 0.3)} ${f(-lg * etire * 0.6)} ${f(pen)} ${f(-lg * etire)}`);
    }
  }
  return traits.map((d, i) => d.length ? `<path d="${d.join('')}" stroke="${tons[i]}" stroke-width="${f(Math.max(0.6, 1))}" stroke-linecap="round" fill="none"/>` : '').join('');
}
const hg = graine(113);                                    // brins d'herbe : hasard à part (#312)
const TONS_HERBE = {
  printemps: ['hsl(96 50% 30%)', 'hsl(92 48% 38%)', 'hsl(88 52% 46%)', 'hsl(82 56% 54%)', 'hsl(100 40% 24%)'],
  ete: ['hsl(98 44% 26%)', 'hsl(94 42% 34%)', 'hsl(88 46% 42%)', 'hsl(76 46% 50%)', 'hsl(104 36% 20%)'],
  automne: ['hsl(72 32% 28%)', 'hsl(66 34% 36%)', 'hsl(56 40% 46%)', 'hsl(44 42% 54%)', 'hsl(80 26% 22%)'],
};
function fleurArbre(x, y, r, couleur, coeur, h) {
  let p = '';
  for (let k = 0; k < 5; k++) {
    const a = (k * 72 + h() * 20) * Math.PI / 180;
    p += `<circle cx="${f(x + Math.cos(a) * r * 0.55)}" cy="${f(y + Math.sin(a) * r * 0.55)}" r="${f(r * 0.5)}" fill="${couleur}"/>`;
  }
  return `${p}<circle cx="${f(x)}" cy="${f(y)}" r="${f(r * 0.22)}" fill="${coeur}"/>`;
}

/* ---------- Lapins de garenne : 120 × 90 ---------- */
function lapin(pose, h) {
  const fourrure = bruit('poil', 120, 90, 0.6, 0.18, 3, '0 0 0 0 .12  0 0 0 0 .08  0 0 0 0 .05  .9 0 0 0 -.25', 61);
  const d = `<defs><radialGradient id="corps" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="hsl(30 32% 58%)"/><stop offset=".6" stop-color="hsl(28 30% 44%)"/><stop offset="1" stop-color="hsl(26 30% 30%)"/></radialGradient>
    <radialGradient id="tete" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="hsl(32 30% 60%)"/><stop offset="1" stop-color="hsl(27 30% 38%)"/></radialGradient>
    <clipPath id="silhouette"><path id="sil" d="__SIL__"/></clipPath>${fourrure}</defs>`;
  let sil, details;
  if (pose === 'assis') {
    sil = 'M30 84C14 84 12 66 20 54C26 42 40 36 54 38C62 30 66 22 68 18C66 10 64 4 66 2C70 1 72 10 73 16C74 8 77 1 81 3C83 8 80 16 78 22C86 24 92 30 92 38C92 46 86 50 80 50C78 58 74 68 70 74C76 78 80 82 76 85Z';
    details = `<ellipse cx="82" cy="36" rx="2.4" ry="2.6" fill="hsl(20 40% 8%)"/><circle cx="82.6" cy="35.2" r=".8" fill="#fff"/>
      <path d="M91 42l-2 1" stroke="hsl(350 30% 40%)" stroke-width="1.4"/><path d="M90 44l10 -1M90 45l9 2" stroke="hsl(0 0% 100% / .6)" stroke-width=".4"/>
      <path d="M68 18C67 10 66 5 67 3" stroke="hsl(26 30% 20%)" stroke-width="1.2" fill="none"/><path d="M74 15C75 9 77 4 80 4" stroke="hsl(350 35% 70% / .8)" stroke-width="2" fill="none"/>
      <path d="M40 83C46 80 56 80 62 84" stroke="hsl(26 30% 22%)" stroke-width="1.4" fill="none"/>
      <path d="M62 52C60 62 62 72 66 78" stroke="hsl(26 30% 26% / .6)" stroke-width="1.2" fill="none"/>
      <ellipse cx="19" cy="66" rx="7" ry="6.4" fill="#fbf9f4"/>`;
  } else {
    sil = 'M14 82C6 76 8 60 20 52C34 42 56 42 70 50C76 52 80 56 84 62C86 54 84 44 86 38C88 34 92 36 92 42C92 34 96 30 99 34C100 40 96 48 94 54C100 58 106 66 106 74C106 80 100 84 92 84C80 86 64 86 50 86C34 86 22 86 14 82Z';
    details = `<ellipse cx="99" cy="68" rx="2.2" ry="2.4" fill="hsl(20 40% 8%)"/><circle cx="99.5" cy="67.3" r=".7" fill="#fff"/>
      <path d="M105 76l-2 .5" stroke="hsl(350 30% 40%)" stroke-width="1.3"/>
      <path d="M92 42C91 46 90 50 90 54" stroke="hsl(26 30% 20%)" stroke-width="1.1" fill="none"/><path d="M96 36C95 42 94 48 93 54" stroke="hsl(350 35% 70% / .8)" stroke-width="1.8" fill="none"/>
      <path d="M104 82l6 -6M106 83l7 -3M101 82l3 -8" stroke="hsl(100 45% 36%)" stroke-width="1.3"/>
      <ellipse cx="13" cy="68" rx="6.4" ry="6" fill="#fbf9f4"/>`;
  }
  let corps = d.replace('__SIL__', sil);
  corps += `<ellipse cx="58" cy="86" rx="44" ry="3.4" fill="hsl(100 40% 18% / .3)"/>`;
  corps += `<path d="${sil}" fill="url(#corps)"/><g clip-path="url(#silhouette)"><rect width="120" height="90" filter="url(#poil)"/>`;
  for (let k = 0; k < 220; k++) {                                      // poils : traits courts, dans le sens du corps
    const x = 10 + h() * 100, y = 4 + h() * 84;
    corps += `<path d="M${f(x)} ${f(y)}l${f(-2 - h() * 2)} ${f(0.5 + h())}" stroke="hsl(${f(26 + h() * 8)} ${f(20 + h() * 20)}% ${f(h() < 0.5 ? 28 : 66)}% / .55)" stroke-width=".6"/>`;
  }
  corps += `<rect y="${pose === 'assis' ? 60 : 72}" width="120" height="30" fill="hsl(26 30% 16% / .25)"/></g>${details}`;
  return corps;
}
for (const pose of ['assis', 'broute']) ecrire(`lapin-${pose}.svg`, 120, 90, lapin(pose, graine(pose === 'assis' ? 373 : 379)));
/* Poses du bond (#325) : accroupi (postérieurs ramenés sous le corps), détente (poussée des postérieurs,
   corps allongé, antérieurs tendus vers l'avant, oreilles couchées), réception (sur les antérieurs, croupe
   haute, postérieurs qui passent devant, queue relevée : on voit son dessous blanc). Même fourrure. */
const POSES_BOND = {
  accroupi: {
    sil: 'M20 88C8 87 7 72 14 63C21 53 36 48 52 49C60 45 66 43 72 43C70 36 68 28 70 23C73 21 76 29 77 35C78 27 82 20 85 22C86 28 83 36 81 42C89 44 96 50 96 57C96 63 91 67 85 67C83 74 80 80 77 85C81 86 80 89 76 89Z',
    oeil: [86, 53], nez: [95, 58], queue: [14, 70, 6.5, 6], ombre: 64 },
  detente: {
    sil: 'M4 88C8 84 14 80 22 72C26 64 28 58 32 50C36 44 46 38 60 36C72 34 82 34 90 30C94 26 100 22 106 24C112 26 114 32 110 36C106 40 100 42 96 44C102 46 110 48 116 52C116 55 112 56 106 54C100 53 94 52 88 52C80 56 68 60 56 62C46 64 40 68 34 72C28 78 20 84 12 88Z',
    oeil: [103, 29], nez: [113, 32], queue: [30, 46, 6, 5.5], ombre: 58, oreilles: 'M96 26C88 20 78 16 70 15C68 17 70 19 74 20C82 22 88 26 94 30Z' },
  reception: {
    sil: 'M94 88C96 86 96 84 93 83L92 70C96 64 102 58 104 52C108 52 113 48 113 44C113 38 108 34 102 34C96 34 92 36 88 38C78 34 64 26 50 20C40 16 30 14 24 18C18 22 18 32 24 38C30 44 38 46 44 48C52 50 60 52 66 54C70 55 70 58 66 58C58 58 50 56 44 54C52 60 62 64 72 66C78 68 82 70 84 74L86 83C84 84 82 86 84 88Z',
    oeil: [104, 41], nez: [112, 45], queue: [21, 17, 7, 7], ombre: 72, blanc: true,
    oreilles: 'M98 36C94 28 90 18 84 10C81 9 81 12 83 15C87 22 90 30 92 38Z' },
};
function lapinBond(pose, h) {
  const { sil, oeil, nez, queue, ombre, oreilles, blanc } = POSES_BOND[pose];
  const fourrure = bruit('poil', 120, 90, 0.6, 0.18, 3, '0 0 0 0 .12  0 0 0 0 .08  0 0 0 0 .05  .9 0 0 0 -.25', 61);
  let c = `<defs><radialGradient id="corps" cx=".45" cy=".35" r=".8"><stop offset="0" stop-color="hsl(30 32% 58%)"/><stop offset=".6" stop-color="hsl(28 30% 44%)"/><stop offset="1" stop-color="hsl(26 30% 30%)"/></radialGradient>
    <clipPath id="silhouette"><path d="${sil}"/></clipPath>${fourrure}</defs>`;
  c += `<ellipse cx="60" cy="88" rx="${pose === 'detente' ? 30 : 40}" ry="2.6" fill="hsl(100 40% 18% / .25)"/>`;
  if (oreilles) c += `<path d="${oreilles}" fill="hsl(27 30% 34%)"/>`;
  c += `<path d="${sil}" fill="url(#corps)"/><g clip-path="url(#silhouette)"><rect width="120" height="90" filter="url(#poil)"/>`;
  for (let k = 0; k < 200; k++) {
    const x = 4 + h() * 112, y = 4 + h() * 84;
    c += `<path d="M${f(x)} ${f(y)}l${f(-2 - h() * 2)} ${f(0.5 + h())}" stroke="hsl(${f(26 + h() * 8)} ${f(20 + h() * 20)}% ${f(h() < 0.5 ? 28 : 66)}% / .55)" stroke-width=".6"/>`;
  }
  c += `<rect y="${ombre}" width="120" height="30" fill="hsl(26 30% 16% / .25)"/></g>`;
  if (oreilles) c += `<path d="${oreilles}" fill="none" stroke="hsl(350 35% 70% / .7)" stroke-width="1.4"/>`;
  const [qx, qy, qr, qr2] = queue;                         // queue : le dessous blanc se voit à la réception
  c += blanc ? `<ellipse cx="${qx}" cy="${qy}" rx="${qr}" ry="${qr2}" fill="#fdfcf8"/><ellipse cx="${qx + 2}" cy="${qy - 3}" rx="${qr * 0.55}" ry="${qr2 * 0.4}" fill="hsl(28 26% 46%)"/>`
    : `<ellipse cx="${qx}" cy="${qy}" rx="${qr}" ry="${qr2}" fill="#f4efe6"/>`;
  c += `<ellipse cx="${oeil[0]}" cy="${oeil[1]}" rx="2.3" ry="2.5" fill="hsl(20 40% 8%)"/><circle cx="${oeil[0] + 0.6}" cy="${oeil[1] - 0.8}" r=".8" fill="#fff"/>`;
  c += `<path d="M${nez[0]} ${nez[1]}l-2 1" stroke="hsl(350 30% 40%)" stroke-width="1.3"/>`;
  return c;
}
for (const pose of Object.keys(POSES_BOND)) ecrire(`lapin-${pose}.svg`, 120, 90, lapinBond(pose, graine(383)));

/* ---------- 9. Œufs de Pâques dans une touffe d'herbe : 140 × 80, trois variantes ---------- */
function touffe(h, cx, base, larg, haut, n) {
  let s = '';
  for (let k = 0; k < n; k++) {
    const x = cx + (h() - 0.5) * larg, a = (x - cx) / larg * 0.9 + (h() - 0.5) * 0.5, lg = haut * (0.55 + h() * 0.45);
    const tx = x + Math.sin(a) * lg, ty = base - Math.cos(a) * lg;
    const ton = `hsl(${f(86 + h() * 22)} ${f(42 + h() * 18)}% ${f(30 + h() * 22)}%)`;
    s += `<path d="M${f(x - 1.6)} ${f(base)}Q${f(x + Math.sin(a) * lg * 0.4 - 1)} ${f(base - lg * 0.55)} ${f(tx)} ${f(ty)}Q${f(x + Math.sin(a) * lg * 0.4 + 1.4)} ${f(base - lg * 0.55)} ${f(x + 1.8)} ${f(base)}Z" fill="${ton}"/>`;
  }
  return s;
}
function oeuf(h, cx, cy, rx, ry, couleur, motif, id) {
  const [t, sat, lum] = couleur;
  let s = `<defs><radialGradient id="${id}" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="hsl(${t} ${sat}% ${Math.min(96, lum + 18)}%)"/>
    <stop offset=".6" stop-color="hsl(${t} ${sat}% ${lum}%)"/><stop offset="1" stop-color="hsl(${t} ${sat}% ${lum - 18}%)"/></radialGradient>
    <clipPath id="${id}c"><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"/></clipPath></defs>`;
  // œuf : plus pointu en haut (deux demi-ellipses)
  s += `<path d="M${f(cx - rx)} ${f(cy)}C${f(cx - rx)} ${f(cy - ry * 1.25)} ${f(cx + rx)} ${f(cy - ry * 1.25)} ${f(cx + rx)} ${f(cy)}C${f(cx + rx)} ${f(cy + ry * 0.9)} ${f(cx - rx)} ${f(cy + ry * 0.9)} ${f(cx - rx)} ${f(cy)}Z" fill="url(#${id})"/>`;
  const deco = `hsl(${(t + 150) % 360} ${f(sat * 0.9)}% ${f(Math.min(92, lum + 22))}%)`, deco2 = `hsl(${(t + 40) % 360} 80% 52%)`;
  let m = '';
  if (motif === 'zigzag') {
    let d = `M${f(cx - rx)} ${f(cy - ry * 0.15)}`;
    for (let k = 1; k <= 8; k++) d += `L${f(cx - rx + (k * 2 * rx) / 8)} ${f(cy - ry * 0.15 + (k % 2 ? -ry * 0.22 : 0))}`;
    m += `<path d="${d}" stroke="${deco}" stroke-width="${f(rx * 0.18)}" fill="none" stroke-linejoin="round"/><path d="${d}" transform="translate(0 ${f(ry * 0.42)})" stroke="${deco2}" stroke-width="${f(rx * 0.1)}" fill="none"/>`;
  } else if (motif === 'pois') {
    for (let k = 0; k < 9; k++) m += `<circle cx="${f(cx + (h() - 0.5) * rx * 1.7)}" cy="${f(cy + (h() - 0.7) * ry * 1.6)}" r="${f(rx * (0.1 + h() * 0.08))}" fill="${k % 3 ? deco : deco2}"/>`;
  } else {
    for (const dy of [-0.55, -0.1, 0.35]) m += `<rect x="${f(cx - rx)}" y="${f(cy + dy * ry)}" width="${f(rx * 2)}" height="${f(ry * 0.13)}" fill="${deco}"/>`;
    m += `<rect x="${f(cx - rx)}" y="${f(cy + 0.12 * ry)}" width="${f(rx * 2)}" height="${f(ry * 0.06)}" fill="${deco2}"/>`;
  }
  s += `<g clip-path="url(#${id}c)" opacity=".92">${m}</g>`;
  s += `<ellipse cx="${f(cx - rx * 0.35)}" cy="${f(cy - ry * 0.55)}" rx="${f(rx * 0.22)}" ry="${f(ry * 0.14)}" fill="#fff" opacity=".45" transform="rotate(-25 ${f(cx - rx * 0.35)} ${f(cy - ry * 0.55)})"/>`;
  return s;
}
[
  ['a', [[52, 48, 12, 15, [348, 70, 72], 'zigzag'], [84, 54, 11, 13.5, [52, 85, 64], 'pois']]],
  ['b', [[70, 50, 13, 16, [200, 60, 66], 'rayures']]],
  ['c', [[40, 54, 10, 12.5, [120, 45, 60], 'pois'], [68, 46, 12.5, 15.5, [275, 50, 70], 'rayures'], [98, 55, 10, 12.5, [22, 85, 62], 'zigzag']]],
].forEach(([v, oeufs], i) => {
  const h = graine(389 + i * 7);
  let corps = `<ellipse cx="70" cy="76" rx="56" ry="4" fill="hsl(100 40% 18% / .28)"/>` + touffe(h, 70, 78, 110, 40, 46);       // brins de derrière
  oeufs.forEach(([x, y, rx, ry, c, motif], k) => { corps += oeuf(h, x, y, rx, ry, c, motif, `o${v}${k}`); });
  corps += touffe(h, 70, 79, 124, 30, 70);                                                                                 // brins de devant : le bas des œufs disparaît
  ecrire(`oeufs-${v}.svg`, 140, 80, corps);
});

/* ---------- 10. Poules suitées de poussins tout juste nés : 220 × 130, deux variantes ---------- */
function poussin(h, x, y, k, sens, picore) {
  const jaune = `hsl(${f(48 + h() * 6)} 92% ${f(66 + h() * 8)}%)`;
  let s = `<g transform="translate(${f(x)} ${f(y)}) scale(${f(sens * k)} ${f(k)})">`;
  s += `<path d="M-2 10l-1 5M3 10l1 5" stroke="hsl(30 80% 45%)" stroke-width="1.4"/>`;
  s += `<ellipse cx="0" cy="2" rx="10" ry="8.5" fill="${jaune}"/><path d="M-9 0q-3 -3 0 -5M-8 6q-4 0 -2 -4" stroke="hsl(45 80% 80%)" stroke-width="1.2" fill="none"/>`;
  const [hx, hy] = picore ? [9, 6] : [7, -7];
  s += `<circle cx="${hx}" cy="${hy}" r="6" fill="${jaune}"/><circle cx="${hx + 2}" cy="${hy - 1.5}" r="1.2" fill="hsl(20 40% 10%)"/>`;
  s += picore ? `<path d="M${hx + 5} ${hy + 1}l4 3l-4 0z" fill="hsl(30 90% 50%)"/>` : `<path d="M${hx + 5} ${hy}l4 1l-4 1.6z" fill="hsl(30 90% 50%)"/>`;
  s += `<path d="M${hx - 2} ${hy - 6}q1 -3 3 -1" stroke="hsl(48 90% 78%)" stroke-width="1.2" fill="none"/>`;       // duvet
  return s + '</g>';
}
function poule(h, robe, id) {
  const [t, sat, lum] = robe;
  let s = `<defs><radialGradient id="${id}" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="hsl(${t} ${sat}% ${lum + 14}%)"/><stop offset=".65" stop-color="hsl(${t} ${sat}% ${lum}%)"/><stop offset="1" stop-color="hsl(${t} ${sat}% ${lum - 16}%)"/></radialGradient></defs>`;
  s += `<path d="M86 110l-4 14M80 124h10M100 110l2 14M96 124h10" stroke="hsl(42 80% 48%)" stroke-width="2.6" stroke-linecap="round"/>`;          // pattes
  // queue relevée, corps rond, cou
  s += `<path d="M40 70C30 50 34 30 46 22C50 34 54 44 60 52Z" fill="hsl(${t} ${sat}% ${lum - 20}%)"/><path d="M46 72C38 56 42 38 54 30C56 44 60 52 66 58Z" fill="hsl(${t} ${sat}% ${lum - 8}%)"/>`;
  // crête et barbillons d'abord : la tête recouvre leur base, ils y sont bien plantés
  s += `<path d="M127 31C126 24 128 18 132 19C132 13 137 11 139 16C140 10 146 10 146 16C149 12 154 15 151 21C155 21 156 27 150 29C146 33 132 34 127 31Z" fill="hsl(356 78% 48%)"/>`
    + `<path d="M131 22q4 -3 7 0M139 19q3 -2 6 1" stroke="hsl(356 70% 62%)" stroke-width="1.2" fill="none"/>`;
  s += `<path d="M140 40C146 40 150 44 148 50C146 55 140 54 139 49Z" fill="hsl(356 75% 46%)"/>`;
  s += `<path d="M44 74C46 52 70 46 96 50C112 44 122 34 128 26C138 22 146 28 146 38C146 48 138 54 132 62C130 82 118 108 92 112C64 114 44 98 44 74Z" fill="url(#${id})"/>`;
  // plumes : écailles en traits
  for (let k = 0; k < 70; k++) {
    const x = 54 + h() * 70, y = 60 + h() * 46;
    s += `<path d="M${f(x)} ${f(y)}q3 3 6 0" stroke="hsl(${t} ${sat}% ${f(lum - 22 + h() * 10)}% / .7)" stroke-width=".9" fill="none"/>`;
  }
  s += `<path d="M62 70C78 64 102 68 112 82C100 92 80 92 64 84Z" fill="hsl(${t} ${sat}% ${lum - 12}%)"/><path d="M68 76q20 -2 38 8M70 82q18 0 32 4" stroke="hsl(${t} ${sat}% ${lum - 26}%)" stroke-width="1" fill="none"/>`;   // aile
  // tête : crête et barbillons rouges, bec, œil
  s += `<path d="M146 34l9 3l-9 3z" fill="hsl(42 85% 52%)"/><circle cx="139" cy="32" r="2.4" fill="hsl(38 80% 50%)"/><circle cx="139.4" cy="32" r="1.3" fill="hsl(20 40% 8%)"/>`;
  return s;
}
[['rousse', [22, 62, 42]], ['blanche', [40, 20, 86]]].forEach(([robe, couleur], i) => {
  const h = graine(409 + i * 11);
  let corps = `<ellipse cx="110" cy="124" rx="100" ry="5" fill="hsl(100 40% 18% / .26)"/>` + poule(h, couleur, `poule${i}`);
  const poussins = i === 0 ? [[34, 112, 1, -1, true], [168, 114, 1.05, 1, false], [190, 108, 0.9, 1, true], [14, 108, 0.85, 1, false]] : [[30, 114, 1, 1, false], [170, 112, 1, -1, true], [192, 115, 0.95, 1, false]];
  for (const [x, y, k, sens, picore] of poussins) corps += poussin(h, x, y, k, sens, picore);
  ecrire(`poule-${robe}.svg`, 220, 130, corps);
});

/* ---------- 16. Lampions en guirlande lâche ---------- */
/* Lampions de papier plissé en accordéon, cylindriques (#426) ; une vague de 120 par lampion. Un jeu par date :
   bleu, blanc, rouge ; bariolé le 21 juin (motifs mêlés, aucun lampion uni) ; jaune et rouge, cerclés de noir, le 21 juillet */
{
  const R = 17, HAUT = 50, PLIS = 9, PLI = 5.2, BAS = HAUT + PLIS * PLI;
  const VIVES = ['hsl(356 80% 50%)', 'hsl(196 84% 44%)', 'hsl(44 96% 54%)', 'hsl(288 52% 44%)', 'hsl(24 94% 54%)', 'hsl(140 58% 38%)', 'hsl(330 76% 58%)', 'hsl(222 72% 46%)'];
  // motifs bariolés, dans un cadre de 34 × 47 ; couleurs tirées au hasard, jamais dans l'ordre du spectre
  const MOTIFS = [
    (c) => { let d = ''; for (let y = 0; y < 6; y++) for (let x = 0; x < 4; x++) d += `<path d="M${f(x * 8.5)} ${f(y * 8)}h8.5v8h-8.5z" fill="${c()}"/>`; return d; },                    // damier
    (c) => { let d = `<rect width="34" height="50" fill="hsl(46 90% 88%)"/>`; for (let y = 0; y < 6; y++) for (let x = 0; x < 4; x++) d += `<circle cx="${f(x * 9.6 + (y % 2 ? 7 : 2.2))}" cy="${f(y * 8.4 + 3)}" r="3.4" fill="${c()}"/>`; return d; },   // pois
    (c) => { let d = ''; for (let y = -1; y < 7; y++) for (let x = 0; x < 3; x++) d += `<path d="M${f(x * 11.4)} ${f(y * 8 + 6)}l5.7 -6l5.7 6v8l-5.7 -6l-5.7 6z" fill="${c()}"/>`; return d; },      // chevrons
    (c) => { let d = ''; for (let y = -1; y < 5; y++) for (let x = 0; x < 5; x++) d += `<path d="M${f(x * 8.5)} ${f(y * 12 + (x % 2) * 6 + 6)}l4.25 -6l4.25 6l-4.25 6zM${f(x * 8.5 - 4.25)} ${f(y * 12 + (x % 2) * 6 + 12)}l4.25 -6l4.25 6l-4.25 6z" fill="${c()}"/>`; return `<rect width="34" height="50" fill="hsl(222 72% 46%)"/>${d}`; },   // losanges
  ];
  const JEUX = {
    '': { lampions: [[218, 72, 44], [40, 16, 93], [356, 76, 46]], cercle: ['hsl(40 22% 86%)', 'hsl(40 20% 80%)'] },
    '-bariole': { lampions: MOTIFS, cercle: ['hsl(40 22% 86%)', 'hsl(40 20% 80%)'] },
    '-belge': { lampions: [[47, 96, 52], [356, 80, 46]], cercle: ['hsl(30 8% 14%)', 'hsl(30 8% 11%)'] },
  };
  for (const [jeu, { lampions, cercle }] of Object.entries(JEUX)) {
    const L = lampions.length * 120, h = graine(621);
    let derniere = -1;
    const vive = () => { let k; do k = Math.floor(h() * VIVES.length); while (k === derniere || Math.abs(k - derniere) === 4); derniere = k; return VIVES[k]; };
    let corps = `<path d="M0 10${lampions.map((_, k) => `Q${k * 120 + 60} 62 ${k * 120 + 120} 10`).join('')}" fill="none" stroke="hsl(30 20% 22%)" stroke-width="1.6"/>`;
    // volume du cylindre : lumière à gauche du milieu, bords dans l'ombre
    corps += `<defs><linearGradient id="cyl"><stop offset="0" stop-color="hsl(230 40% 10% / .42)"/><stop offset=".3" stop-color="hsl(0 0% 100% / .26)"/><stop offset=".55" stop-color="hsl(230 30% 20% / 0)"/><stop offset="1" stop-color="hsl(230 40% 10% / .5)"/></linearGradient></defs>`;
    lampions.forEach((lampion, k) => {
      const x = k * 120 + 60, motif = typeof lampion === 'function', [t, sat, lum] = motif ? [30, 20, 60] : lampion;
      const anneau = (y, r, c) => `<path d="M${f(x - r)} ${f(y)}Q${x} ${f(y + 5)} ${f(x + r)} ${f(y)}V${f(y + 4.6)}Q${x} ${f(y + 9.6)} ${f(x - r)} ${f(y + 4.6)}Z" fill="${c}"/>`;
      const zig = (s) => Array.from({ length: PLIS * 2 + 1 }, (_, i) => `${f(x + s * (i % 2 ? R : R - 2.6))} ${f(HAUT + i * PLI / 2)}`);
      const contour = `M${zig(-1).join('L')}Q${x} ${f(BAS + 4.4)} ${zig(1).reverse().join('L')}Q${x} ${f(HAUT + 4.4)} ${zig(-1)[0]}Z`;
      corps += `<path d="M${x} 36v10M${x - 13} ${HAUT - 1}L${x} 45L${x + 13} ${HAUT - 1}" stroke="hsl(30 20% 22%)" stroke-width="1.2" fill="none"/>`;
      if (motif) corps += `<clipPath id="m${k}"><path d="${contour}"/></clipPath><g clip-path="url(#m${k})"><g transform="translate(${x - R} ${HAUT})">${lampion(vive)}</g></g>`;
      // chaque pli : une face tournée vers le haut, claire, et une face tournée vers le bas, sombre ; l'arête du milieu ressort
      const clair = motif ? 'hsl(0 0% 100% / .14)' : `hsl(${t} ${sat}% ${f(Math.min(98, lum + 7))}%)`, sombre = motif ? 'hsl(240 40% 8% / .3)' : `hsl(${t} ${sat}% ${f(lum - (lum > 80 ? 17 : 13))}%)`;
      for (let i = 0; i < PLIS; i++) {
        const y = HAUT + i * PLI, m = y + PLI / 2, e = y + PLI, r = R - 2.6;
        corps += `<path d="M${f(x - r)} ${f(y)}Q${x} ${f(y + 4.4)} ${f(x + r)} ${f(y)}L${x + R} ${f(m)}Q${x} ${f(m + 5)} ${x - R} ${f(m)}Z" fill="${clair}"/>`
          + `<path d="M${x - R} ${f(m)}Q${x} ${f(m + 5)} ${x + R} ${f(m)}L${f(x + r)} ${f(e)}Q${x} ${f(e + 4.4)} ${f(x - r)} ${f(e)}Z" fill="${sombre}"/>`;
      }
      corps += `<path d="${contour}" fill="url(#cyl)"/>`;
      corps += `<ellipse cx="${x}" cy="${HAUT - 1.5}" rx="${R - 1.6}" ry="2.4" fill="hsl(${t} ${f(sat * 0.6)}% ${f(lum * 0.45)}%)"/>${anneau(HAUT - 2.4, R - 1.4, cercle[0])}${anneau(BAS - 1.6, R - 1.4, cercle[1])}`;
    });
    ecrire(`lampions${jeu}.svg`, L, 140, corps);
    // La nuit, flamme à l'intérieur : deux images superposées, penchées d'un côté et de l'autre, dont l'éclat varie à des
    // rythmes différents (styles/univers.css) ; d'un lampion à l'autre, la part de chacune change : ils ne dansent pas ensemble
    for (const [nom, penche, parts] of [['a', -1, [1, 0.5, 0.78, 0.6]], ['b', 1, [0.55, 1, 0.72, 0.9]]]) {
      let lueur = '';
      lampions.forEach((lampion, k) => {
        const x = k * 120 + 60, fx = x + penche * 2.6, y = 82 - parts[k] * 5, motif = typeof lampion === 'function';
        const vif = motif || lampion[2] > 80 ? '40 100% 84%' : `${lampion[0] === 356 ? 6 : lampion[0] - 6} 100% ${lampion[2] + 20}%`;
        const [milieu, bord] = motif ? [0.16, 0.04] : [0.85, 0.25];      // motifs : la lueur les laisse voir
        lueur += `<defs><radialGradient id="h${k}" gradientUnits="userSpaceOnUse" cx="${x}" cy="76" r="50"><stop offset="0" stop-color="hsl(38 100% 68% / .5)"/><stop offset=".45" stop-color="hsl(34 100% 60% / .2)"/><stop offset="1" stop-color="hsl(32 100% 55% / 0)"/></radialGradient>`
          + `<radialGradient id="p${k}" gradientUnits="userSpaceOnUse" cx="${fx}" cy="${f(y)}" r="30" gradientTransform="translate(${fx} 0) scale(.8 1) translate(${-fx} 0)"><stop offset="0" stop-color="hsl(44 100% 80% / ${motif ? 0.5 : 0.95})"/><stop offset=".35" stop-color="hsl(${vif} / ${milieu})"/><stop offset="1" stop-color="hsl(${vif} / ${bord})"/></radialGradient>`
          + `<filter id="f${k}" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="1.5"/></filter></defs>`
          + `<g opacity="${parts[k]}"><circle cx="${x}" cy="76" r="50" fill="url(#h${k})"/><path d="M${x - R} ${HAUT + 2}Q${x} ${HAUT + 6} ${x + R} ${HAUT + 2}V${f(BAS)}Q${x} ${f(BAS + 4.4)} ${x - R} ${f(BAS)}Z" fill="url(#p${k})"/>`
          + `<path d="M${f(fx - 4.2)} ${f(y + 7)}C${f(fx - 6)} ${f(y - 2)} ${f(fx - 1 + penche)} ${f(y - 5)} ${f(fx + penche * 2.4)} ${f(y - 17)}C${f(fx + 2 + penche)} ${f(y - 7)} ${f(fx + 6)} ${f(y - 1)} ${f(fx + 4.2)} ${f(y + 7)}Q${f(fx)} ${f(y + 11)} ${f(fx - 4.2)} ${f(y + 7)}Z" fill="hsl(50 100% 93%)" filter="url(#f${k})"/></g>`;
      });
      ecrire(`lampions${jeu}-lueur-${nom}.svg`, L, 140, lueur);
    }
  }
}

/* =====================================================================
   LE TERRAIN AU FIL DES SAISONS (#312)
   ===================================================================== */
const SAISONS = ['printemps', 'ete', 'automne', 'hiver'];
const NUIT = '<filter id="nuit" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values=".26 0 0 0 .015  0 .31 0 0 .03  0 0 .46 0 .075  0 0 0 1 0"/></filter>';
const deNuit = (corps) => `${NUIT}<g filter="url(#nuit)">${corps}</g>`;

/* ---------- Arbres à feuilles caduques : érable, pommier, cerisier (240 × 240) ----------
   Un squelette par essence, tiré d'un hasard fixe : c'est le même arbre en toute saison. Port montant (#457) : le tronc
   monte jusqu'à la cime, les branches s'étagent le long et se redressent, le houppier est ovoïde, plus haut que large.
   Deux âges : jeune (près de la maison), peu de branches, feuillage clairsemé où le ciel passe ; mûr (vallée), plus dense.
     cime : hauteur ; pied : début du houppier (part de la hauteur) ; large : demi-largeur ; ventre : hauteur du plus
     large (part du houppier) ; ouvre : angle des branches basses ; tordu : irrégularité */
const ESSENCES_CADUQUES = {
  erable:   { cime: 222, pied: 0.24, large: 62, ventre: 0.34, ouvre: 1.02, ecorce: ['hsl(30 10% 46%)', 'hsl(28 12% 28%)'], graine: 461, tordu: 0.1 },
  pommier:  { cime: 186, pied: 0.25, large: 66, ventre: 0.42, ouvre: 1.12, ecorce: ['hsl(28 16% 42%)', 'hsl(26 18% 24%)'], graine: 463, tordu: 0.24 },
  cerisier: { cime: 214, pied: 0.27, large: 50, ventre: 0.3, ouvre: 0.86, ecorce: ['hsl(8 26% 40%)', 'hsl(6 28% 22%)'], graine: 467, tordu: 0.08 },
};
function squelette(sorte, mur) {
  const es = ESSENCES_CADUQUES[sorte], h = graine(es.graine + (mur ? 1000 : 0));
  const segments = [], bouts = [];
  const large = es.large * (mur ? 1.22 : 1), nb = mur ? 15 : 17, epais = mur ? 13 : 9;
  // tronc : une ligne presque droite, qui ondule un peu et s'affine jusqu'à la flèche
  const phase = h() * 6, axe = (t) => [120 + Math.sin(t * 5 + phase) * 26 * es.tordu * t + (Math.sin(phase) * -8) * es.tordu * t, 236 - es.cime * t];
  const PAS = 14;
  for (let k = 0; k < PAS; k++) {
    const a = axe(k / PAS), b = axe((k + 1) / PAS), m = axe((k + 0.5) / PAS);
    segments.push({ x: a[0], y: a[1], cx: m[0], cy: m[1], ex: b[0], ey: b[1], ep: epais * Math.pow(1 - k / PAS, 0.85) + 0.8, d: 3 });
  }
  // rameau courbe qui se redresse vers la lumière, avec ses ramilles alternes
  const rameau = (x, y, a, lg, ep, d, redresse) => {
    const n = d === 2 ? 5 : d === 1 ? 3 : 1;
    let px = x, py = y, an = a, cote = h() < 0.5 ? 1 : -1;
    for (let k = 0; k < n; k++) {
      const pas = lg / n, an2 = an * (1 - redresse / n) + (h() - 0.5) * es.tordu * 2.4;
      const cx = px + Math.sin(an) * pas / 2, cy = py - Math.cos(an) * pas / 2, ex = cx + Math.sin(an2) * pas / 2, ey = cy - Math.cos(an2) * pas / 2;
      segments.push({ x: px, y: py, cx, cy, ex, ey, ep: Math.max(0.6, ep * (1 - 0.75 * k / n)), d });
      px = ex; py = ey; an = an2;
      if (d > 0 && (k > 0 || d === 1)) {
        cote = -cote;
        rameau(px, py, an + cote * (0.5 + h() * 0.45), lg * (d === 2 ? 0.42 : 0.45) * (1 - 0.35 * k / n) * (0.75 + h() * 0.5), ep * 0.5, d - 1, 0.35);
      }
      if (d < 2 || k > 1) bouts.push([px, py, d === 0 ? 1 : 0.75]);
    }
  };
  for (let k = 0; k < nb; k++) {
    const u = 1 - Math.pow(1 - (k + h() * 0.6) / nb, 0.72),   // moins de branches près de la cime
       t = es.pied + (0.97 - es.pied) * u, [x, y] = axe(t);
    // profil ovoïde : s'élargit jusqu'au ventre, puis se resserre vers la cime
    const w = u < es.ventre ? 0.62 + 0.38 * Math.sin((u / es.ventre) * Math.PI / 2) : Math.pow(Math.cos(((u - es.ventre) / (1 - es.ventre)) * Math.PI / 2), 0.8);
    const sens = (k % 2 ? 1 : -1) * (h() < 0.12 ? -1 : 1), face = 0.68 + h() * 0.36;      // face : certaines branches viennent vers nous, plus courtes à l'œil
    const angle = es.ouvre * (1 - 0.5 * u) * (0.85 + h() * 0.3) * face;
    rameau(x, y, sens * angle, Math.max(10, large * w * 1.12 * (0.8 + h() * 0.35)), Math.max(1.2, epais * 0.42 * (1 - 0.7 * u)), u > 0.78 ? 1 : 2, 0.45);
  }
  const [sx, sy] = axe(1);
  bouts.push([sx, sy, 0.8], [sx - 2, sy + 8, 0.9], [sx + 3, sy + 15, 1]);
  return { segments, bouts, h, es };
}
const FEUILLAGES = {
  erable: {
    printemps: { ombre: ['hsl(96 40% 30%)'], milieu: ['hsl(84 54% 44%)', 'hsl(78 58% 50%)'], clair: ['hsl(70 66% 60%)', 'hsl(62 70% 64%)'], r: 0.75 },
    ete: { ombre: ['hsl(115 35% 17%)', 'hsl(108 32% 22%)'], milieu: ['hsl(100 40% 29%)', 'hsl(95 42% 34%)'], clair: ['hsl(86 46% 44%)', 'hsl(80 50% 50%)'], r: 1 },
    automne: { ombre: ['hsl(6 60% 28%)', 'hsl(14 62% 32%)'], milieu: ['hsl(4 74% 44%)', 'hsl(16 82% 48%)', 'hsl(30 86% 50%)'], clair: ['hsl(44 94% 56%)', 'hsl(30 92% 58%)'], r: 0.92, tombees: ['hsl(10 70% 46%)', 'hsl(32 86% 52%)', 'hsl(44 90% 54%)'] },
  },
  pommier: {
    printemps: { fleurs: ['hsl(350 60% 97%)', 'hsl(345 55% 92%)', '#ffffff', 'hsl(340 50% 88%)', 'hsl(352 70% 95%)'], ombre: ['hsl(340 25% 80%)'], feuilles: ['hsl(92 45% 42%)', 'hsl(100 40% 34%)'], r: 0.8 },
    ete: { ombre: ['hsl(112 34% 20%)', 'hsl(104 32% 25%)'], milieu: ['hsl(96 38% 32%)', 'hsl(90 40% 37%)'], clair: ['hsl(82 44% 47%)'], fruits: ['hsl(80 55% 45%)', 'hsl(10 60% 46%)'], r: 0.95 },
    automne: { ombre: ['hsl(40 40% 26%)'], milieu: ['hsl(44 66% 42%)', 'hsl(50 70% 46%)', 'hsl(36 58% 40%)'], clair: ['hsl(52 84% 58%)'], fruits: ['hsl(4 70% 44%)', 'hsl(14 76% 48%)'], r: 0.85, tombees: ['hsl(44 70% 46%)', 'hsl(36 60% 40%)'] },
  },
  cerisier: {
    printemps: { fleurs: ['hsl(342 78% 86%)', 'hsl(340 72% 80%)', 'hsl(345 82% 91%)', 'hsl(338 66% 74%)', 'hsl(350 85% 95%)'], ombre: ['hsl(336 45% 62%)'], feuilles: ['hsl(24 40% 40%)', 'hsl(80 40% 42%)'], r: 0.8 },
    ete: { ombre: ['hsl(116 34% 18%)', 'hsl(110 32% 23%)'], milieu: ['hsl(102 38% 30%)', 'hsl(96 40% 35%)'], clair: ['hsl(88 44% 45%)'], fruits: ['hsl(350 80% 36%)', 'hsl(355 76% 42%)'], r: 0.9 },
    automne: { ombre: ['hsl(10 55% 28%)'], milieu: ['hsl(14 76% 44%)', 'hsl(24 84% 50%)', 'hsl(4 68% 42%)'], clair: ['hsl(36 92% 56%)', 'hsl(30 90% 60%)'], r: 0.85, tombees: ['hsl(16 76% 46%)', 'hsl(30 86% 52%)'] },
  },
};
function arbreCaduc(sorte, saison, { x = 120, y = 236, echelle = 1, loin = false } = {}) {
  const { segments, bouts: tous, h } = squelette(sorte, loin);         // de loin, dans la vallée : arbres mûrs
  const es = ESSENCES_CADUQUES[sorte], bouts = loin ? tous.filter((_, i) => i % 2 === 0) : tous;
  let g = '';
  // écorce : chaque segment en courbe, plus clair côté soleil (gauche)
  const trait = ({ x: a, y: b, cx, cy, ex, ey }, dx, teinte, l) => `<path d="M${f(a - dx)} ${f(b)}Q${f(cx - dx)} ${f(cy)} ${f(ex - dx)} ${f(ey)}" stroke="${teinte}" stroke-width="${f(Math.max(0.6, l))}" stroke-linecap="round" fill="none"/>`;
  const vus = loin ? segments.filter((sg) => sg.d > 0) : segments;
  const bois = vus.map((sg) => trait(sg, 0, es.ecorce[1], sg.ep)).join('') + vus.filter((sg) => sg.ep > 3).map((sg) => trait(sg, sg.ep * 0.2, es.ecorce[0], sg.ep * 0.35)).join('');
  // brindilles des branches nues
  const brindilles = segments.filter((sg) => sg.d === 0).map(({ ex, ey }) => {
    let t = '';
    for (let k = 0; k < 2; k++) { const a = (h() - 0.5) * 1.6; t += `<path d="M${f(ex)} ${f(ey)}l${f(Math.sin(a) * (5 + h() * 6))} ${f(-Math.cos(a) * (5 + h() * 6))}" stroke="${es.ecorce[1]}" stroke-width=".7" stroke-linecap="round"/>`; }
    return t;
  }).join('');
  const amas = (cx, cy, r, teintes, n, dy = 0) => {
    let t = '';
    for (let k = 0; k < n; k++) {
      const a = h() * Math.PI * 2, d = Math.sqrt(h()) * r;
      t += `<circle cx="${f(cx + Math.cos(a) * d)}" cy="${f(cy + Math.sin(a) * d * 0.85 + dy)}" r="${f(r * (0.28 + h() * 0.2))}" fill="${teintes[Math.floor(h() * teintes.length)]}"/>`;
    }
    return t;
  };
  // jeunes arbres (#457) : feuilles (ou pétales) une à une au bout des rameaux, le ciel passe entre elles ; un tracé par teinte
  const semis = (teintes, n, rayon, taille, dx = 0, dy = 0, garde = () => true) => {
    const traces = teintes.map(() => []);
    for (const [bx, by, k] of bouts) for (let i = 0; i < n * k; i++) {
      const a = h() * Math.PI * 2, d = Math.sqrt(h()) * rayon, px = bx + dx + Math.cos(a) * d, py = by + dy + Math.sin(a) * d;
      const o = h() * Math.PI * 2, t = taille * (0.75 + h() * 0.5), ux = Math.cos(o) * t, uy = Math.sin(o) * t;
      if (!garde(px, py)) continue;
      traces[Math.floor(h() * teintes.length)].push(`M${f(px - ux)} ${f(py - uy)}Q${f(px - uy * 0.95)} ${f(py + ux * 0.95)} ${f(px + ux)} ${f(py + uy)}Q${f(px + uy * 0.95)} ${f(py - ux * 0.95)} ${f(px - ux)} ${f(py - uy)}`);
    }
    return traces.map((d, i) => `<path d="${d.join('')}" fill="${teintes[i]}"/>`).join('');
  };
  if (saison === 'hiver') {
    g += bois + brindilles;
    // neige sur le dessus des branches épaisses
    // neige : quelques paquets posés sur le dessus des branches maîtresses, pas tout le long
    g += segments.filter((sg) => sg.d === 2 && sg.ep > 1.3 && h() < 0.7).map(({ x: a, y: b, cx, cy, ex, ey, ep }) => {
      const u = 0.25 + h() * 0.4, v = Math.min(0.95, u + 0.2 + h() * 0.25);
      const pt = (t) => [(1 - t) ** 2 * a + 2 * (1 - t) * t * cx + t * t * ex, (1 - t) ** 2 * b + 2 * (1 - t) * t * cy + t * t * ey];
      const [p1x, p1y] = pt(u), [p2x, p2y] = pt(v), [mx, my] = pt((u + v) / 2);
      return `<path d="M${f(p1x)} ${f(p1y - ep * 0.4)}Q${f(mx)} ${f(my - ep * 0.75)} ${f(p2x)} ${f(p2y - ep * 0.4)}" stroke="hsl(210 45% 97%)" stroke-width="${f(Math.max(1.1, ep * 0.55))}" stroke-linecap="round" fill="none"/>`;
    }).join('');
    if (!loin) g += `<ellipse cx="${x}" cy="${y - 1}" rx="46" ry="4" fill="hsl(212 30% 70% / .4)"/>`;
  } else {
    const p = FEUILLAGES[sorte][saison];
    const r0 = 18 * p.r;                                     // arbres mûrs, de loin : touffes serrées
    if (!loin) {
      const eclaire = (px, py) => h() < 0.28 + 0.4 * ((120 - px) / 120 + (150 - py) / 150);   // le soleil vient d'en haut à gauche
      if (p.fleurs) {
        g += semis(p.ombre, 1.6, 8, 2.4, 1, 2) + bois + semis(p.feuilles, 0.8, 8, 2.6) + semis(p.fleurs, 3.6, 7.5, 2.3) + semis(p.fleurs.slice(0, 3), 1.6, 7, 2.6, -1, -1, eclaire);
        for (const [bx, by] of bouts) if (h() < 0.3) g += fleurArbre(bx + (h() - 0.5) * 9, by + (h() - 0.5) * 9, 2.4 + h() * 1.4, p.fleurs[Math.floor(h() * 3)], 'hsl(48 85% 60%)', h);
      } else {
        g += semis(p.ombre, 2 * p.r, 9, 3.2, 1.5, 3) + bois + semis(p.milieu, 2.8 * p.r, 9, 3) + semis(p.clair, 2 * p.r, 8.5, 2.7, -1, -1.5, eclaire);
      }
    } else if (p.fleurs) {
      // printemps des fruitiers : fleurs serrées sur les rameaux, quelques jeunes feuilles
      g += bois;
      for (const [bx, by, k] of bouts) g += amas(bx + 3, by + 6, r0 * k, p.ombre, 3);
      for (const [bx, by, k] of bouts) g += amas(bx, by, r0 * k * 0.6, p.feuilles, 1);
      for (const [bx, by, k] of bouts) {
        for (let n = 0; n < 4; n++) {
          const a = h() * Math.PI * 2, d = Math.sqrt(h()) * r0 * k;
          const clair = Math.sin(a) < 0 || Math.cos(a) < -0.3;
          g += `<circle cx="${f(bx + Math.cos(a) * d)}" cy="${f(by + Math.sin(a) * d * 0.85)}" r="${f(r0 * k * (0.24 + h() * 0.18))}" fill="${p.fleurs[Math.floor(h() * (clair ? 3 : 5))]}"/>`;
        }
      }
    } else {
      // feuillage : ombre dessous, milieu, lumière en haut à gauche ; les branches passent devant l'ombre
      for (const [bx, by, k] of bouts) g += amas(bx + 3, by + 7, r0 * k, p.ombre, 3);
      g += bois;
      for (const [bx, by, k] of bouts) g += amas(bx, by, r0 * k * 0.92, p.milieu, 3, -2);
      for (const [bx, by, k] of bouts) g += amas(bx - r0 * k * 0.25, by - r0 * k * 0.3, r0 * k * 0.5, p.clair, 1);
    }
    if (!loin) {
      if (p.fruits) for (const [bx, by] of bouts) if (h() < 0.14) g += `<circle cx="${f(bx + (h() - 0.5) * 9)}" cy="${f(by + 3 + h() * 5)}" r="${f(sorte === 'cerisier' ? 1.6 : 2.7)}" fill="${p.fruits[Math.floor(h() * p.fruits.length)]}"/>`;
      if (p.tombees) for (let n = 0; n < 26; n++) { const fx = x + (h() - 0.5) * 120, fy = y - h() * 4; g += `<ellipse cx="${f(fx)}" cy="${f(fy)}" rx="2.6" ry="1.3" fill="${p.tombees[Math.floor(h() * p.tombees.length)]}" transform="rotate(${f((h() - 0.5) * 50)} ${f(fx)} ${f(fy)})" opacity=".9"/>`; }
    }
    if (!loin) {
      g = `<ellipse cx="${x + 10}" cy="${y - 1}" rx="50" ry="4.5" fill="hsl(110 40% 16% / .24)"/>` + g;
      for (let k = 0; k < 22; k++) g += `<path d="M${f(x + (h() - 0.5) * 80)} ${f(y)}q${f((h() - 0.5) * 4)} -5 ${f((h() - 0.5) * 6)} -${f(6 + h() * 8)}" stroke="hsl(${f(88 + h() * 20)} 46% ${f(30 + h() * 16)}%)" stroke-width="1.4" fill="none"/>`;
    }
  }
  // l'arbre est dessiné pour une base en (120, 236) ; ramené dans son cadre (la couronne entière, marge
  // comprise), puis placé et mis à l'échelle
  const marge = 12;
  const ymin = Math.min(...bouts.map((b) => b[1])) - marge;
  const dx = Math.max(...bouts.map((b) => Math.abs(b[0] - 120))) + marge;
  const k = Math.min(1, 226 / (236 - ymin), 116 / dx) * echelle;
  return `<g transform="translate(${f(x)} ${f(y)}) scale(${f(k)}) translate(-120 -236)">${g}</g>`;
}
for (const sorte of Object.keys(ESSENCES_CADUQUES)) for (const saison of SAISONS) {
  const corps = arbreCaduc(sorte, saison);
  ecrire(`arbre-${sorte}-${saison}.svg`, 240, 240, corps);
  if (saison === 'hiver') ecrire(`arbre-${sorte}-hiver-nuit.svg`, 240, 240, deNuit(corps));
}

/* ---------- Touffes de joncs et de roseaux, dressées en 3D dans le fossé (#312), 200 × 200 ----------
   vert (printemps, été), sec (automne), neige (hiver, + nuit) ; deux variantes a et b. */
function touffeJoncs(etat, hj) {
  const sec = etat !== 'vert', neige = etat === 'neige';
  const tiges = sec ? ['hsl(40 34% 52%)', 'hsl(36 30% 42%)', 'hsl(44 40% 62%)', 'hsl(30 24% 34%)'] : ['hsl(100 40% 24%)', 'hsl(92 42% 32%)', 'hsl(84 46% 42%)', 'hsl(110 34% 18%)'];
  let c = `<ellipse cx="100" cy="196" rx="46" ry="5" fill="hsl(${sec ? '36 20% 30%' : '100 30% 16%'} / .55)"/>`;
  const traits = tiges.map(() => []);
  for (let k = 0; k < 34; k++) {                             // joncs : tiges fines, droites ou un peu courbées
    const x = 100 + (hj() - 0.5) * 70, ht = 90 + hj() * 100, pen = (x - 100) * 0.5 + (hj() - 0.5) * 30;
    traits[Math.floor(hj() * 4)].push(`M${f(x)} 198Q${f(x + pen * 0.2)} ${f(198 - ht * 0.6)} ${f(x + pen)} ${f(198 - ht)}`);
  }
  c += traits.map((d, i) => `<path d="${d.join('')}" stroke="${tiges[i]}" stroke-width="${i === 2 ? 1.6 : 2}" stroke-linecap="round" fill="none"/>`).join('');
  for (let k = 0; k < 5; k++) {                              // roseaux : tige, feuilles en biais, plumet
    const x = 100 + (hj() - 0.5) * 60, ht = 150 + hj() * 44, hx = x + (hj() - 0.5) * 16, sommet = 198 - ht;
    c += `<path d="M${f(x)} 198Q${f(x)} ${f((198 + sommet) / 2)} ${f(hx)} ${f(sommet)}" stroke="${tiges[1]}" stroke-width="2.2" fill="none"/>`;
    for (let j = 0; j < 4; j++) { const fy = 198 - ht * (0.2 + j * 0.17), sg = (j + k) % 2 ? 1 : -1;
      c += `<path d="M${f(x)} ${f(fy)}q${f(sg * 14)} ${f(-10)} ${f(sg * 30)} ${f(4 + hj() * 6)}" stroke="${tiges[j % 2 ? 0 : 2]}" stroke-width="3" fill="none" stroke-linecap="round"/>`; }
    c += `<path d="M${f(hx)} ${f(sommet)}q${f(6)} ${f(10)} ${f(10)} ${f(26)}q${f(-8)} ${f(-6)} ${f(-12)} ${f(-24)}Z" fill="${neige ? 'hsl(30 16% 70%)' : sec ? 'hsl(28 26% 58%)' : 'hsl(320 14% 40%)'}"/>`;
  }
  for (let k = 0; k < 3; k++) {                              // massettes
    const x = 100 + (hj() - 0.5) * 50, ht = 120 + hj() * 50, sommet = 198 - ht;
    c += `<path d="M${f(x)} 198V${f(sommet)}" stroke="${tiges[0]}" stroke-width="2"/><rect x="${f(x - 3.4)}" y="${f(sommet + 8)}" width="6.8" height="26" rx="3.4" fill="hsl(22 46% ${sec ? 30 : 24}%)"/>`;
    if (neige) c += `<ellipse cx="${f(x)}" cy="${f(sommet + 8)}" rx="5" ry="3" fill="hsl(210 45% 97%)"/>`;
  }
  if (neige) for (let k = 0; k < 14; k++) c += `<ellipse cx="${f(100 + (hj() - 0.5) * 80)}" cy="${f(60 + hj() * 120)}" rx="${f(3 + hj() * 3)}" ry="2" fill="hsl(210 45% 97% / .9)"/>`;
  return c;
}
for (const [v, g] of [['a', 601], ['b', 607]]) for (const etat of ['vert', 'sec', 'neige']) {
  const corps = touffeJoncs(etat, graine(g));
  ecrire(`joncs-${v}-${etat}.svg`, 200, 200, corps);
  if (etat === 'neige') ecrire(`joncs-${v}-neige-nuit.svg`, 200, 200, deNuit(corps));
}

/* ---------- Chemin rural et ruisseau : tracés partagés par le paysage et le sol ---------- */
/** Bande le long d'une courbe de Bézier cubique, largeur qui varie de l0 à l1 (perspective). */
function bande(p0, p1, p2, p3, l0, l1, decal = 0, n = 40, ondule = null) {   // ondule(t) : [facteur bord g, facteur bord d]
  const pt = (t) => {
    const u = 1 - t;
    return [u ** 3 * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t ** 3 * p3[0], u ** 3 * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t ** 3 * p3[1]];
  };
  const g = [], d = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, [x, y] = pt(t), [x2, y2] = pt(Math.min(1, t + 0.01)), [x1, y1] = pt(Math.max(0, t - 0.01));
    const a = Math.atan2(y2 - y1, x2 - x1), nx = -Math.sin(a), ny = Math.cos(a), l = l0 + (l1 - l0) * t;
    const cx = x + nx * decal * l, cy = y + ny * decal * l;
    const [mg, md] = ondule ? ondule(t) : [1, 1];
    g.push([cx + nx * l / 2 * mg, cy + ny * l / 2 * mg]); d.unshift([cx - nx * l / 2 * md, cy - ny * l / 2 * md]);
  }
  return { forme: [...g, ...d].map(([x, y], i) => `${i ? 'L' : 'M'}${f(x)} ${f(y)}`).join('') + 'Z', pt, bord: g };
}
const MATIERE = {
  chemin: { printemps: ['hsl(36 20% 62%)', 'hsl(96 40% 48%)'], ete: ['hsl(38 24% 66%)', 'hsl(90 36% 46%)'], automne: ['hsl(34 22% 58%)', 'hsl(70 30% 44%)'], hiver: ['hsl(212 30% 90%)', 'hsl(212 24% 80%)'] },
  // fossé en sillon (#312) : rebord, pente à l'ombre, fond humide, pente au soleil, touffes ; jamais d'eau visible
  fosse: { printemps: ['hsl(92 34% 40%)', 'hsl(98 36% 28%)', 'hsl(104 38% 20%)', 'hsl(84 42% 52%)', 'hsl(92 44% 36%)'],
    ete: ['hsl(88 32% 40%)', 'hsl(94 34% 27%)', 'hsl(100 36% 19%)', 'hsl(80 40% 50%)', 'hsl(88 40% 34%)'],
    automne: ['hsl(66 30% 40%)', 'hsl(72 30% 28%)', 'hsl(80 30% 20%)', 'hsl(56 40% 50%)', 'hsl(60 36% 36%)'],
    hiver: ['hsl(214 16% 84%)', 'hsl(216 16% 74%)', 'hsl(218 16% 68%)', 'hsl(210 40% 96%)', 'hsl(36 20% 52%)'] },
  jonc: { printemps: 'hsl(100 40% 26%)', ete: 'hsl(96 38% 24%)', automne: 'hsl(48 40% 40%)', hiver: 'hsl(36 24% 46%)' },
};
const hf = graine(107);                                    // touffes du fossé : hasard à part (#312)
let nFosses = 0;
/** Vrai si (x, y) tombe sur le chemin ou dans le fossé (avec une marge) : pas de fleurs là (#312). */
function surVoie({ p0, p1, p2, p3, l0, l1, cote = -1, ecart = 1.02 }) {
  const ch = bande(p0, p1, p2, p3, l0, l1), pts = [];
  for (let i = 0; i <= 120; i++) {
    const t = i / 120, [x, y] = ch.pt(t), [x2, y2] = ch.pt(Math.min(1, t + 0.01)), [x1, y1] = ch.pt(Math.max(0, t - 0.01));
    const a = Math.atan2(y2 - y1, x2 - x1), nx = -Math.sin(a), ny = Math.cos(a), l = l0 + (l1 - l0) * t;
    pts.push([x, y, l * 0.62], [x + nx * ecart * l * cote, y + ny * ecart * l * cote, l * 0.6]);
  }
  return (x, y) => pts.some(([px, py, r]) => (x - px) ** 2 + (y - py) ** 2 < r * r);
}
function cheminEtRuisseau(saison, h, { p0, p1, p2, p3, l0, l1, pierres, cote = -1, etire = 1, finFosse = null, ecart = 1.02, fin = null }) {
  const [sol, herbe] = MATIERE.chemin[saison];
  const ch = bande(p0, p1, p2, p3, l0, l1);
  let s = `<path d="${ch.forme}" fill="${sol}"/>`;
  // empierré : petites pierres ; herbeux : bande d'herbe au milieu, par endroits
  for (let k = 0; k < pierres; k++) {
    const t = h(), [x, y] = ch.pt(t), l = l0 + (l1 - l0) * t;
    s += `<ellipse cx="${f(x + (h() - 0.5) * l * 0.8)}" cy="${f(y + (h() - 0.5) * l * 0.2)}" rx="${f(0.6 + l * 0.04 * h())}" ry="${f(0.4 + l * 0.025 * h())}" fill="hsl(${saison === 'hiver' ? 212 : 30} ${saison === 'hiver' ? 18 : 10}% ${f(saison === 'hiver' ? 78 : 48 + h() * 22)}%)"/>`;
  }
  if (saison !== 'hiver') {
    const milieu = bande(p0, p1, p2, p3, l0 * 0.28, l1 * 0.28);
    s += `<path d="${milieu.forme}" fill="${herbe}" opacity=".85" stroke="${herbe}" stroke-dasharray="${f(l1 * 0.6)} ${f(l1 * 0.3)}"/>`;
  } else {
    for (const dec of [-0.22, 0.22]) s += `<path d="${bande(p0, p1, p2, p3, l0 * 0.1, l1 * 0.1, dec * 4).forme}" fill="${herbe}"/>`;   // ornières dans la neige
  }
  // fossé le long du chemin (#312), à côté et non plus sur lui : section en V, pointe en bas ; pente à
  // l'ombre côté gauche, pente au soleil en face, un mince filet d'eau sombre qui luit un peu au fond,
  // des joncs, des bords flous mangés par l'herbe. etire : hauteur des choses dressées (joncs, touffes),
  // plus grande sur le sol vu en enfilade.
  const [rebord, ombre, fond, soleil, touffe] = MATIERE.fosse[saison], D = ecart, hiver = saison === 'hiver';
  const centre = (t) => {
    const [x, y] = ch.pt(t), [x2, y2] = ch.pt(Math.min(1, t + 0.01)), [x1, y1] = ch.pt(Math.max(0, t - 0.01));
    const a = Math.atan2(y2 - y1, x2 - x1), nx = -Math.sin(a), ny = Math.cos(a), l = l0 + (l1 - l0) * t;
    return [x + nx * D * l * cote, y + ny * D * l * cote, l];
  };
  const sx = Math.sign(cote * -Math.sin(Math.atan2(ch.pt(0.55)[1] - ch.pt(0.45)[1], ch.pt(0.55)[0] - ch.pt(0.45)[0])));   // + : décaler vers la droite de l'image
  // bords irréguliers (#312) : la largeur de chaque couche ondule, autrement de chaque côté
  const irregulier = (force) => {
    const ph = [0, 1, 2, 3].map(() => hf() * 6.3), fr = [3 + hf() * 3, 9 + hf() * 6];
    return (t) => [0, 1].map((c) => 1 + force * (0.6 * Math.sin(2 * Math.PI * fr[0] * t + ph[c * 2]) + 0.4 * Math.sin(2 * Math.PI * fr[1] * t + ph[c * 2 + 1])));
  };
  const fosse = (k, o, force = 0.22) => bande(p0, p1, p2, p3, l0 * k, l1 * k, (o * cote) / k, 90, force ? irregulier(force) : null).forme;
  const id = `fosse${++nFosses}`;
  // finFosse [y0, y1] : le fossé s'efface entre ces deux hauteurs (il passe sous terre avant la maison)
  const debut = s.length;
  s += `<defs><filter id="${id}a" x="-20%" y="-5%" width="140%" height="110%"><feGaussianBlur stdDeviation="${f(l1 * 0.06)}"/></filter>
    <filter id="${id}b" x="-20%" y="-5%" width="140%" height="110%"><feGaussianBlur stdDeviation="${f(l1 * 0.018)}"/></filter></defs>`;
  // deux pentes qui descendent vers le filet d'eau : des bandes emboîtées, de plus en plus sombres vers le fond
  const hw = 0.36;
  s += `<path d="${fosse(0.95, D)}" fill="${rebord}" opacity=".45" filter="url(#${id}a)"/>`;                    // herbe tassée autour, bord flou
  s += `<path d="${fosse(hw * 2, D)}" fill="${rebord}" filter="url(#${id}b)"/>`;
  for (const fr of [1, 0.75, 0.5, 0.28]) {
    s += `<path d="${fosse(hw * fr, D - sx * hw * fr / 2)}" fill="${ombre}" opacity="${fr > 0.9 ? 0.55 : 0.4}" filter="url(#${id}b)"/>`;   // pente à l'ombre
    s += `<path d="${fosse(hw * fr, D + sx * hw * fr / 2)}" fill="${fr > 0.4 ? soleil : ombre}" opacity="${fr > 0.4 ? 0.45 : 0.5}" filter="url(#${id}b)"/>`;   // pente au soleil, ombrée au fond
  }
  s += `<path d="${fosse(0.16, D)}" fill="${fond}" filter="url(#${id}b)"/>`;                                            // fond humide
  s += `<path d="${fosse(0.075, D, 0.12)}" fill="${hiver ? 'hsl(208 22% 80%)' : 'hsl(194 22% 19%)'}" filter="url(#${id}b)"/>`;   // filet d'eau (gelé l'hiver)
  for (let k = 0; k < 70; k++) {                                                                                          // l'eau luit un peu, par endroits
    const t = hf(), [x, y, l] = centre(t);
    s += `<path d="M${f(x - l * 0.012)} ${f(y)}l${f(l * 0.02)} ${f(l * 0.08 * etire)}" stroke="hsl(${hiver ? '205 30% 96%' : '186 26% 72%'} / ${f(0.35 + hf() * 0.4)})" stroke-width="${f(Math.max(0.5, l * 0.018))}" stroke-linecap="round"/>`;
  }
  for (let k = 0; k < 90; k++) {                           // encore des touffes : les bords ne sont jamais nets
    const t = hf(), [x, y, l] = centre(t), bx = x + (hf() < 0.5 ? -1 : 1) * l * (0.3 + hf() * 0.2), ht = l * (0.04 + hf() * 0.06) * etire;
    s += `<path d="M${f(bx - ht * 0.2)} ${f(y - ht)}L${f(bx)} ${f(y)}L${f(bx + ht * 0.25)} ${f(y - ht * 0.9)}" stroke="${hf() < 0.5 ? touffe : rebord}" stroke-width="${f(Math.max(0.5, l * 0.014))}" stroke-linecap="round" fill="none"/>`;
  }
  for (let k = 0; k < 26; k++) {                           // touffes d'herbe qui mangent les bords (même tirage qu'avant)
    const t = h();
    for (let m = 0; m < 4; m++) {
      const tt = Math.min(1, Math.max(0, t + (hf() - 0.5) * 0.05)), [x, y, l] = centre(tt);
      const bx = x + (hf() < 0.5 ? -1 : 1) * l * (0.22 + hf() * 0.16), ht = l * (0.05 + hf() * 0.06) * etire;
      s += `<path d="M${f(bx - ht * 0.15)} ${f(y - ht)}L${f(bx)} ${f(y)}L${f(bx + ht * 0.05)} ${f(y - ht * 1.1)}M${f(bx)} ${f(y)}L${f(bx + ht * 0.2)} ${f(y - ht * 0.9)}" stroke="${m % 2 ? touffe : rebord}" stroke-width="${f(Math.max(0.5, l * 0.012))}" stroke-linecap="round" fill="none"/>`;
    }
  }
  const jonc = MATIERE.jonc[saison];
  for (let k = 0; k < 12; k++) {                           // joncs au bord de l'eau, en touffes dressées
    const t = 0.25 + h() * 0.75, [x, y, l] = centre(t);
    const bx = x + (h() < 0.5 ? -1 : 1) * l * 0.06, ht = l * (0.25 + h() * 0.2) * etire;
    for (let j = 0; j < 5; j++) s += `<path d="M${f(bx + (j - 2) * l * 0.015)} ${f(y)}q${f((h() - 0.5) * l * 0.05)} ${f(-ht * 0.5)} ${f((h() - 0.5) * l * 0.08)} ${f(-ht)}" stroke="${jonc}" stroke-width="${f(Math.max(0.5, l * 0.012))}" fill="none"/>`;
    if (hiver) s += `<circle cx="${f(bx)}" cy="${f(y - ht)}" r="${f(l * 0.02)}" fill="hsl(210 45% 97%)"/>`;
  }
  // joncs et roseaux qui émergent du fossé, tout du long (#312) : touffes de joncs, roseaux à plumet,
  // quelques massettes ; secs et coiffés de neige l'hiver
  const sec = hiver || saison === 'automne';
  for (let k = 0; k < 46; k++) {
    const t = hf() * (fin ? 0.8 : 1), [x, y, l] = centre(t), bx = x + (hf() - 0.5) * l * 0.22;
    const sorte = hf(), ht = l * (0.35 + hf() * 0.4) * etire, ep = Math.max(0.6, l * 0.014);
    if (sorte < 0.55) {                                       // touffe de joncs
      for (let j = 0; j < 7; j++) s += `<path d="M${f(bx + (j - 3) * l * 0.012)} ${f(y)}q${f((hf() - 0.5) * l * 0.04)} ${f(-ht * 0.5)} ${f((j - 3) * l * 0.02 + (hf() - 0.5) * l * 0.05)} ${f(-ht * (0.7 + hf() * 0.3))}" stroke="${j % 3 ? jonc : (sec ? 'hsl(40 30% 58%)' : 'hsl(88 40% 40%)')}" stroke-width="${f(ep)}" fill="none" stroke-linecap="round"/>`;
    } else if (sorte < 0.85) {                                // roseau à plumet
      const hx = bx + (hf() - 0.5) * l * 0.06, sommet = y - ht * 1.15;
      s += `<path d="M${f(bx)} ${f(y)}Q${f(bx)} ${f((y + sommet) / 2)} ${f(hx)} ${f(sommet)}" stroke="${sec ? 'hsl(38 34% 56%)' : 'hsl(92 30% 36%)'}" stroke-width="${f(ep)}" fill="none"/>`;
      for (let j = 0; j < 3; j++) { const fy = y - ht * (0.25 + j * 0.22), sg = j % 2 ? 1 : -1;      // feuilles en biais
        s += `<path d="M${f(bx)} ${f(fy)}q${f(sg * l * 0.06)} ${f(-ht * 0.06)} ${f(sg * l * 0.12)} ${f(ht * 0.04)}" stroke="${sec ? 'hsl(40 30% 60%)' : jonc}" stroke-width="${f(ep * 1.4)}" fill="none" stroke-linecap="round"/>`; }
      s += `<ellipse cx="${f(hx + l * 0.012)}" cy="${f(sommet + ht * 0.08)}" rx="${f(l * 0.022)}" ry="${f(ht * 0.1)}" transform="rotate(12 ${f(hx)} ${f(sommet)})" fill="${hiver ? 'hsl(30 18% 66%)' : 'hsl(20 22% 44%)'}"/>`;
    } else {                                                  // massette
      const sommet = y - ht;
      s += `<path d="M${f(bx)} ${f(y)}L${f(bx)} ${f(sommet)}" stroke="${sec ? 'hsl(38 30% 50%)' : 'hsl(96 34% 32%)'}" stroke-width="${f(ep)}"/><rect x="${f(bx - l * 0.014)}" y="${f(sommet + ht * 0.08)}" width="${f(l * 0.028)}" height="${f(ht * 0.2)}" rx="${f(l * 0.014)}" fill="hsl(22 46% 26%)"/>`;
    }
    if (hiver) s += `<ellipse cx="${f(bx)}" cy="${f(y - ht * 0.98)}" rx="${f(l * 0.02)}" ry="${f(l * 0.012)}" fill="hsl(210 45% 97%)"/>`;
  }
  if (finFosse) {
    const [ya, yb] = finFosse;
    s = s.slice(0, debut) + `<defs><linearGradient id="${id}g" gradientUnits="userSpaceOnUse" x1="0" y1="${ya}" x2="0" y2="${yb}"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient>
      <mask id="${id}m" maskUnits="userSpaceOnUse" x="-100" y="-100" width="4000" height="4000"><rect x="-100" y="-100" width="4000" height="4000" fill="url(#${id}g)"/></mask></defs><g mask="url(#${id}m)">${s.slice(debut)}</g>`;
  }
  if (fin) {                                                // le chemin s'efface en arrivant sur le gazon
    const [ya, yb] = fin;
    s = `<defs><linearGradient id="${id}v" gradientUnits="userSpaceOnUse" x1="0" y1="${ya}" x2="0" y2="${yb}"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient>
      <mask id="${id}w" maskUnits="userSpaceOnUse" x="-100" y="-100" width="4000" height="4000"><rect x="-100" y="-100" width="4000" height="4000" fill="url(#${id}v)"/></mask></defs><g mask="url(#${id}w)">${s.slice(0, debut)}</g>${s.slice(debut)}`;
  }
  return s;
}

/* ---------- Pré au pied de la maison : herbe non tondue, chemin, ruisseau, 1200 × 800 ----------
   La maison est au milieu (en x, de 1/3 à 2/3) et son pied à environ 34 % du bas : le chemin arrive du
   fond (en haut de l'image) et s'arrête au coin avant gauche ; le ruisseau longe le chemin. */
/** Rive du parvis : ligne irrégulière, derrière la maison (son fond est vers y ≈ 440) (#312). */
const RIVE_PARVIS = (x) => 398 + 12 * Math.sin(x / 97 + 1) + 7 * Math.sin(x / 41 + 2) + 4 * Math.sin(x / 17);
function pre(saison) {
  const h = graine({ printemps: 487, ete: 491, automne: 499 }[saison]);
  const L = 1200, H = 800;
  const fond = { printemps: 'hsl(94 46% 46%)', ete: 'hsl(96 42% 42%)', automne: 'hsl(76 34% 42%)' }[saison];
  let corps = `<defs><radialGradient id="fondu" cx=".5" cy=".5" r=".5"><stop offset=".62" stop-color="#fff"/><stop offset="1" stop-color="#000"/></radialGradient>
    <mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="${L}" height="${H}"><rect width="${L}" height="${H}" fill="url(#fondu)"/></mask></defs>`
    // herbe non tondue : fibres longues (bruit très étiré), deux sens mêlés
    + bruit('fibres2', L, H, 0.22, 0.006, 3, '0 0 0 0 .5  0 0 0 0 .66  0 0 0 0 .28  1 0 0 0 -.5', 53)
    + bruit('touffes', L, H, 0.02, 0.02, 3, '0 0 0 0 .3  0 0 0 0 .4  0 0 0 0 .1  .8 0 0 0 -.3', 55);
  let deco = '';
  const VOIE = { p0: [880, -10], p1: [900, 200], p2: [860, 420], p3: [790, 600], l0: 34, l1: 64, pierres: 500, cote: -1, etire: 2.5, ecart: 1.75 };   // ils s'arrêtent net au bord du parvis, qui les cache
  const surLeChemin = surVoie(VOIE);                        // ni fleurs ni feuilles sur le chemin ou dans le fossé (#312)
  const nb = saison === 'printemps' ? 700 : saison === 'ete' ? 220 : 120;
  // pâquerettes vues de biais, sur leur tige (dessinées hautes : le sol vu en enfilade les écrase, #312)
  for (let k = 0; k < nb; k++) {
    const x = h() * L, y = h() * H, r = 3.6 + h() * 3.4;
    if (y > RIVE_PARVIS(x) && hg() < 0.75) continue;   // gazon tondu : peu de fleurs
    if (surLeChemin(x, y)) continue;
    deco += `<path d="M${f(x)} ${f(y + r * 3.2)}q${f(r * 0.3)} ${f(-r * 1.6)} 0 ${f(-r * 3.2)}" stroke="hsl(100 40% 26%)" stroke-width="1.1" fill="none"/>` + paquerette(x, y, r, h, 1.35);
  }
  if (saison === 'printemps') for (let k = 0; k < 260; k++) {
    const x = h() * L, y = h() * H, r = 4.4 + h() * 3.4;                                 // pissenlits, sur leur tige
    if (y > RIVE_PARVIS(x) && hg() < 0.75) continue;
    if (surLeChemin(x, y)) continue;
    deco += `<path d="M${f(x)} ${f(y + r * 3.2)}q${f(-r * 0.3)} ${f(-r * 1.6)} 0 ${f(-r * 3.2)}" stroke="hsl(100 40% 28%)" stroke-width="1.2" fill="none"/>` + pissenlit(x, y, r, h, 1.35);
  }
  if (saison === 'automne') for (let k = 0; k < 220; k++) {
    const x = h() * L, y = h() * H;
    if (surLeChemin(x, y)) { h(); h(); h(); h(); h(); h(); continue; }
    deco += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(3 + h() * 3)}" ry="${f(1.6 + h() * 1.4)}" transform="rotate(${f(h() * 180)} ${f(x)} ${f(y)})" fill="hsl(${f(8 + h() * 40)} ${f(60 + h() * 25)}% ${f(40 + h() * 14)}%)"/>`;
  }
  // parvis de gazon tondu devant et autour de la maison (#312), un peu surélevé, ouvert : pas d'ellipse
  // fermée, seulement une rive irrégulière qui traverse le sol derrière la maison. Lèvre claire sur la rive,
  // grandes herbes du pré juste derrière ; le chemin et le fossé s'arrêtent net sur elle (elle les cache).
  const rive = [];
  for (let x = -40; x <= L + 40; x += 16) rive.push([x, RIVE_PARVIS(x) + (hg() - 0.5) * 4]);
  const contour = `M${rive.map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}L${L + 40} ${H + 20}L-40 ${H + 20}Z`;
  const tonsGazon = TONS_HERBE[saison].map((t) => t.replace(/(\d+)%\)$/, (m, l) => `${Math.min(70, +l + 5)}%)`));
  const vertGazon = { printemps: 'hsl(92 48% 47%)', ete: 'hsl(94 42% 43%)', automne: 'hsl(72 34% 43%)' }[saison];
  const levre = { printemps: 'hsl(86 50% 58%)', ete: 'hsl(86 44% 54%)', automne: 'hsl(64 38% 54%)' }[saison];
  let gazon = `<defs><clipPath id="clipGazon"><path d="${contour}"/></clipPath></defs>
    <path d="${contour}" fill="${vertGazon}"/>
    <g clip-path="url(#clipGazon)">${herbe(hg, 7000, { x0: -20, y0: 330, l: L + 40, h: H - 320, taille: () => 3.6, etire: 2.2, tons: tonsGazon })}</g>
    <path d="M${rive.map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}" stroke="${levre}" stroke-width="3.5" stroke-linejoin="round" fill="none"/>`;
  {                                                         // grandes herbes du pré, juste derrière la rive
    let d = ['', '', ''];
    for (let k = 0; k < 700; k++) {
      const x = -20 + hg() * (L + 40), y = RIVE_PARVIS(x) - 1 - hg() * 6;
      for (let j = 0; j < 4; j++) {
        const lg = 9 + hg() * 9, pen = (hg() - 0.5) * 8, c = Math.floor(hg() * 3);
        d[c] += `M${f(x + (j - 2) * 1.2)} ${f(y)}q${f(pen * 0.3)} ${f(-lg * 1.6)} ${f(pen)} ${f(-lg * 2.6)}`;
      }
    }
    const t = TONS_HERBE[saison];
    gazon += d.map((dd, i) => `<path d="${dd}" stroke="${[t[0], t[4], t[1]][i]}" stroke-width="1.2" stroke-linecap="round" fill="none"/>`).join('');
  }
  const voie = cheminEtRuisseau(saison, h, VOIE);   // fossé du côté opposé à la maison, au-delà du lampadaire (#312)
  corps += `<g mask="url(#m)"><rect width="${L}" height="${H}" fill="${fond}"/><rect width="${L}" height="${H}" filter="url(#touffes)"/>
    <rect width="${L}" height="${H}" filter="url(#fibres2)" opacity=".35"/>
    ${herbe(hg, 9000, { x0: -10, y0: 0, l: L + 20, h: H + 30, taille: () => 7, etire: 2.6, tons: TONS_HERBE[saison] })}${voie}${gazon}${deco}</g>`;   // fleurs et feuilles sous le chemin et le fossé, pas dessus   // brins d'herbe non tondue (#312)
  ecrire(`pre-${saison}.svg`, L, H, corps);
}
for (const saison of ['printemps', 'ete', 'automne']) pre(saison);

/* ---------- Paysages des quatre saisons, 1600 × 640, ciel transparent ---------- */
const hk = graine(109);                                    // silhouettes des conifères de loin : hasard à part (#312)
function conifere(x, y, haut, essence, saison, h) {
  // petit conifère de loin (#312) : silhouette souple, bord dentelé de bouts de branches un peu tombants,
  // plus clair côté soleil (à gauche) ; enneigé l'hiver ; cônes sur les plus grands. Plus d'étages en
  // triangles isocèles empilés, trop géométriques.
  const vert = essence === 'sapin' ? 'hsl(164 32% 16%)' : 'hsl(156 30% 19%)', clair = essence === 'sapin' ? 'hsl(160 26% 26%)' : 'hsl(150 26% 28%)';
  const l = haut * (essence === 'sapin' ? 0.32 : 0.26), pied = y - haut * 0.06, cime = y - haut;
  const etages = Math.max(5, Math.round(haut / 5));
  const cote = (sens) => {                                   // bord du houppier, de la cime au pied
    const pts = [[x, cime]];
    for (let k = 1; k <= etages; k++) {
      const t = k / etages, yb = cime + t * (pied - cime), w = l * Math.pow(t, 0.9) * (0.82 + hk() * 0.3);
      pts.push([x + sens * w * (0.55 + hk() * 0.12), yb - haut * (0.05 + hk() * 0.03)]);   // creux entre deux branches
      pts.push([x + sens * w, yb + haut * 0.012 * hk()]);                                   // bout de branche, tombant
    }
    return pts;
  };
  const d = cote(1), g = cote(-1);
  const contour = [...d, [x + l * 0.3, pied + haut * 0.02], [x - l * 0.3, pied + haut * 0.02], ...g.reverse()];
  // tracé lissé : chaque angle arrondi (milieux reliés par des courbes), des bouts de branches souples
  const chemin = (pts) => {
    const m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], n = pts.length;
    let c = `M${f(m(pts[n - 1], pts[0])[0])} ${f(m(pts[n - 1], pts[0])[1])}`;
    for (let i = 0; i < n; i++) { const [mx, my] = m(pts[i], pts[(i + 1) % n]); c += `Q${f(pts[i][0])} ${f(pts[i][1])} ${f(mx)} ${f(my)}`; }
    return c + 'Z';
  };
  let s = `<rect x="${f(x - haut * 0.02)}" y="${f(y - haut * 0.1)}" width="${f(haut * 0.04)}" height="${f(haut * 0.1)}" fill="hsl(24 26% 18%)"/>`;
  s += `<path d="${chemin(contour)}" fill="${vert}"/>`;
  s += `<path d="${chemin([...g.reverse().map(([px, py]) => [x + (px - x) * 0.9, py]), [x - l * 0.25, pied], [x - l * 0.05, pied], [x - haut * 0.02, cime + haut * 0.1]])}" fill="${clair}" opacity=".75"/>`;
  if (saison === 'hiver') {
    for (const [px, py] of [...d, ...g].filter((p, i) => i % 2 === 0 && p[1] > cime + haut * 0.1)) {
      if (hk() < 0.35) continue;                             // neige sur le dessus de certaines branches seulement
      const u = 0.35 + hk() * 0.3, qx = px + (x - px) * u;
      s += `<path d="M${f(px)} ${f(py - haut * 0.01)}Q${f((px + qx) / 2)} ${f(py - haut * 0.04)} ${f(qx)} ${f(py - haut * 0.035)}" stroke="hsl(210 45% 97%)" stroke-width="${f(haut * 0.022)}" fill="none" stroke-linecap="round"/>`;
    }
    s += `<path d="M${f(x)} ${f(cime - haut * 0.02)}l${f(haut * 0.04)} ${f(haut * 0.1)}h${f(-haut * 0.08)}Z" fill="hsl(210 45% 97%)"/>`;
  }
  if (haut > 40) for (let k = 0; k < 3; k++) s += `<ellipse cx="${f(x + (h() - 0.5) * l)}" cy="${f(y - haut * (0.55 + h() * 0.3))}" rx="${f(haut * 0.012)}" ry="${f(haut * 0.03)}" fill="hsl(24 42% 30%)"/>`;
  return s;
}
const TEINTES_MONTAGNES = {
  printemps: [['hsl(176 24% 66%)', 'hsl(166 24% 60%)', 'hsl(196 22% 58%)', 'hsl(190 20% 54%)'], ['hsl(96 34% 70%)', 'hsl(106 30% 58%)', 'hsl(140 22% 54%)', 'hsl(150 22% 46%)'], ['hsl(92 42% 64%)', 'hsl(104 36% 50%)', 'hsl(130 28% 46%)', 'hsl(140 26% 38%)']],
  ete: [['hsl(168 26% 60%)', 'hsl(156 24% 54%)', 'hsl(192 24% 52%)', 'hsl(186 22% 48%)'], ['hsl(88 40% 62%)', 'hsl(100 36% 48%)', 'hsl(130 26% 44%)', 'hsl(140 26% 36%)'], ['hsl(84 44% 56%)', 'hsl(98 40% 42%)', 'hsl(124 30% 38%)', 'hsl(134 30% 30%)']],
  automne: [['hsl(120 12% 64%)', 'hsl(100 12% 58%)', 'hsl(200 14% 56%)', 'hsl(196 12% 52%)'], ['hsl(58 34% 64%)', 'hsl(66 30% 52%)', 'hsl(96 18% 44%)', 'hsl(106 18% 38%)'], ['hsl(50 40% 58%)', 'hsl(62 34% 46%)', 'hsl(84 20% 40%)', 'hsl(96 20% 32%)']],
  hiver: [['hsl(216 34% 93%)', 'hsl(216 26% 86%)', 'hsl(220 26% 84%)', 'hsl(220 22% 80%)'], ['hsl(214 35% 97%)', 'hsl(214 25% 82%)', 'hsl(220 28% 80%)', 'hsl(220 22% 70%)'], ['hsl(212 40% 99%)', 'hsl(214 25% 84%)', 'hsl(220 30% 76%)', 'hsl(220 24% 66%)']],
};
const FEUILLUS_LOIN = {
  printemps: [[90, 50, 50], [84, 56, 56], [345, 50, 88], [0, 0, 96], [96, 44, 44]],
  ete: [[104, 36, 30], [98, 40, 34], [110, 34, 26]],
  automne: [[8, 66, 44], [24, 78, 48], [40, 84, 50], [52, 70, 46], [90, 26, 36]],
  hiver: [[28, 10, 52], [24, 12, 46]],
};
function foretMelee(pts, h, saison, { loin, bas, n }) {
  const arbres = [];
  for (let k = 0; k < n; k++) {
    const x = h() * 1600, crete = creteEn(pts, x), t = h();
    if (h() > t * 1.5) continue;
    const y = crete + 26 + t * (bas - crete - 26);
    if (y > bas || y < crete + 22) continue;
    arbres.push([x, y, t]);
  }
  arbres.sort((a, b) => a[1] - b[1]);
  let s = '';
  const tons = FEUILLUS_LOIN[saison];
  for (const [x, y, t] of arbres) {
    const ht = (loin ? 5 : 8) + h() * (loin ? 4 : 7);
    const resineux = t < 0.38 || h() < 0.45;            // en altitude : sapins blancs et épicéas seulement
    if (resineux) {
      s += `<path d="M${f(x)} ${f(y - ht)}L${f(x + ht * 0.3)} ${f(y)}H${f(x - ht * 0.3)}Z" fill="hsl(${f(160 + h() * 14)} ${f(22 + h() * 8)}% ${f((loin ? 30 : 18) + h() * 10)}%)"/>`;
      if (saison === 'hiver' && h() < 0.7) s += `<path d="M${f(x)} ${f(y - ht)}l${f(ht * 0.1)} ${f(ht * 0.32)}h${f(-ht * 0.2)}Z" fill="hsl(210 40% 96%)"/>`;
    } else {
      const [tt, ss, ll] = tons[Math.floor(h() * tons.length)];
      const r = ht * 0.42;
      s += saison === 'hiver'
        ? `<ellipse cx="${f(x)}" cy="${f(y - ht * 0.45)}" rx="${f(r)}" ry="${f(ht * 0.48)}" fill="hsl(${tt} ${ss}% ${ll}% / .55)"/>`      // branches nues : une brume brun gris
        : `<ellipse cx="${f(x)}" cy="${f(y - ht * 0.45)}" rx="${f(r)}" ry="${f(ht * 0.48)}" fill="hsl(${tt} ${ss}% ${f(ll - (loin ? 0 : 6))}%)"/><ellipse cx="${f(x - r * 0.3)}" cy="${f(y - ht * 0.6)}" rx="${f(r * 0.45)}" ry="${f(ht * 0.22)}" fill="hsl(${tt} ${ss}% ${f(ll + 10)}%)"/>`;
    }
  }
  return s;
}
const hm = graine(127);                                    // moutons : hasard à part (#312)
/** Mouton d'estive (#312), jamais deux pareils : taille, toison (crème, blanc cassé, beige, gris, parfois
    noir), tête noire ou claire, sens, pose (broute tête basse, ou tête levée), laine en boucles. */
function mouton(x, y, k, h) {
  const pose = h() < 0.62 ? 'broute' : 'leve', sens = h() < 0.5 ? 1 : -1;
  const ech = k * (0.8 + hm() * 0.4), rare = hm();
  const laine = rare < 0.08 ? 'hsl(24 10% 22%)' : `hsl(${f(36 + hm() * 10)} ${f(14 + hm() * 22)}% ${f(rare < 0.25 ? 70 : 84 + hm() * 10)}%)`;
  const ombre = rare < 0.08 ? 'hsl(24 10% 14%)' : 'hsl(36 14% 62%)';
  const tete = hm() < 0.55 ? 'hsl(20 14% 18%)' : 'hsl(30 30% 76%)';
  const lg = 1 + hm() * 0.25;                               // corps plus ou moins long
  let boucles = '';
  for (let b = 0; b < 7; b++) boucles += `<circle cx="${f(-4.6 * lg + b * 1.5 * lg)}" cy="${f(-3.6 + (b % 2) * 0.6 + hm() * 0.5)}" r="${f(1.5 + hm() * 0.5)}" fill="${laine}"/>`;
  const t = pose === 'broute' ? `<ellipse cx="${f(5.6 * lg)}" cy="0.4" rx="1.3" ry="2" transform="rotate(-30 ${f(5.6 * lg)} 0.4)" fill="${tete}"/>`
    : `<ellipse cx="${f(5.8 * lg)}" cy="-4.4" rx="2" ry="1.3" transform="rotate(${f(-10 + hm() * 20)} ${f(5.8 * lg)} -4.4)" fill="${tete}"/><ellipse cx="${f(4.9 * lg)}" cy="-5.2" rx=".9" ry=".4" fill="${tete}"/>`;
  return `<g transform="translate(${f(x)} ${f(y)}) scale(${f(sens * ech)} ${f(ech)})"><path d="M${f(-3.4 * lg)} 0v2.6M${f(-1.8 * lg)} 0v2.4M${f(2.4 * lg)} 0v2.6M${f(3.8 * lg)} 0v2.4" stroke="hsl(20 14% 16%)" stroke-width=".7"/>
    <ellipse cx="0" cy="-1.6" rx="${f(5.4 * lg)}" ry="3.2" fill="${ombre}"/><ellipse cx="${f(-0.3)}" cy="-2.2" rx="${f(5 * lg)}" ry="2.8" fill="${laine}"/>${boucles}${t}</g>`;
}
function maisonVillage(x, y, k, saison, h) {
  const bois = `hsl(${f(26 + h() * 8)} ${f(36 + h() * 12)}% ${f(32 + h() * 10)}%)`;
  const toit = saison === 'hiver' ? 'hsl(210 40% 95%)' : `hsl(${f(210 + h() * 10)} 8% ${f(30 + h() * 10)}%)`;
  return `<g transform="translate(${f(x)} ${f(y)}) scale(${f(k)})"><rect x="-11" y="-6" width="22" height="6" fill="hsl(36 10% 62%)"/>
    <rect x="-11" y="-15" width="22" height="9" fill="${bois}"/><rect x="-6" y="-12" width="3" height="3" fill="hsl(40 30% 82%)"/><rect x="3" y="-12" width="3" height="3" fill="hsl(40 30% 82%)"/>
    <path d="M-14 -14L0 -25L14 -14Z" fill="${toit}"/><path d="M-14 -14L0 -25L14 -14" fill="none" stroke="hsl(26 30% 20%)" stroke-width=".8"/></g>`;
}
function village(saison, h) {
  let s = '';
  const maisons = [[1062, 486, 0.8], [1090, 478, 0.72], [1124, 490, 0.85], [1158, 480, 0.75], [1196, 488, 0.82], [1232, 478, 0.7], [1104, 500, 0.9], [1176, 500, 0.88], [1262, 492, 0.78]];
  maisons.sort((a, b) => a[1] - b[1]);
  // église de pierre et clocher à flèche, au milieu du village
  const fleche = saison === 'hiver' ? 'hsl(210 40% 95%)' : 'hsl(216 10% 34%)';
  s += `<g transform="translate(1146 486)"><rect x="-10" y="-14" width="20" height="14" fill="hsl(36 12% 70%)"/><path d="M-12 -13L0 -22L12 -13Z" fill="${fleche}"/>
    <rect x="9" y="-30" width="8" height="30" fill="hsl(36 12% 74%)"/><rect x="11.5" y="-26" width="3" height="4" rx="1.5" fill="hsl(30 20% 30%)"/><path d="M8 -30L13 -48L18 -30Z" fill="${fleche}"/><path d="M13 -48v-4M11.5 -50.5h3" stroke="hsl(40 40% 40%)" stroke-width=".8"/></g>`;
  for (const [x, y, k] of maisons) s += maisonVillage(x, y, k, saison, h);
  // quelques arbres entre les maisons
  for (let i = 0; i < 9; i++) {
    const x = 1040 + h() * 250, y = 470 + h() * 30;
    s += h() < 0.5 ? conifere(x, y, 12 + h() * 8, h() < 0.5 ? 'sapin' : 'epicea', saison, h)
      : arbreCaduc(['erable', 'pommier', 'cerisier'][Math.floor(h() * 3)], saison, { x, y, echelle: 0.07 + h() * 0.03, loin: true });
  }
  return s;
}
function paysage(saison) {
  const h = graine({ printemps: 503, ete: 509, automne: 521, hiver: 523 }[saison]);
  const L = 1600, H = 640, hiver = saison === 'hiver';
  const teintes = TEINTES_MONTAGNES[saison].map(([s0, s1, o0, o1], i) => ({ soleil: [s0, s1], ombre: [o0, o1], decal: [[-36, 12], [-30, 12], [-26, 10]][i] }));
  const vegetation = (i, pts, hh) => {
    if (i === 0) return '';
    let v = foretMelee(pts, hh, saison, i === 1 ? { loin: true, bas: 440, n: 1800 } : { loin: false, bas: 482, n: 2400 });
    if (saison === 'ete' && i === 1) {                     // moutons en estive, au loin : deux troupeaux épars (#312)
      const troupeau = [];
      for (const [x0, n] of [[430, 9], [300, 6]]) for (let m = 0; m < n; m++) {
        const x = x0 + (hh() - 0.5) * 110 + (hm() - 0.5) * 40;
        troupeau.push([x, creteEn(pts, x) + 12 + hh() * 22 + hm() * 10]);
      }
      troupeau.sort((a, b) => a[1] - b[1]);                // les plus proches devant
      for (const [x, y] of troupeau) v += mouton(x, y, 0.36, hh);   // à l'échelle des sapins voisins
    }
    return v;
  };
  const chaines3 = montagnes(teintes, vegetation, h, { printemps: 'hsl(190 44% 88%)', ete: 'hsl(188 42% 84%)', automne: 'hsl(44 44% 86%)', hiver: 'hsl(210 50% 97%)' }[saison]);
  let corps = '';
  // fond de vallée : prés (ou neige), village au pied du versant, chemin et ruisseau jusqu'à la maison
  const vallee = { printemps: ['hsl(94 42% 56%)', 'hsl(96 46% 48%)'], ete: ['hsl(92 40% 50%)', 'hsl(98 44% 40%)'], automne: ['hsl(64 34% 52%)', 'hsl(72 30% 44%)'], hiver: ['hsl(212 30% 92%)', 'hsl(212 35% 88%)'] }[saison];
  const pts = [];
  for (let x = -20; x <= L + 20; x += 10) pts.push([x, 470 - 10 * Math.sin((2 * Math.PI * 2 * x) / L + 1.3) - 5 * Math.sin((2 * Math.PI * 5 * x) / L)]);
  corps += `<defs><linearGradient id="vallee" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${vallee[0]}"/><stop offset="1" stop-color="${vallee[1]}"/></linearGradient></defs>
    <path d="${pts.map(([x, y], i) => `${i ? 'L' : 'M'}${f(x)} ${f(y)}`).join('')}L${L} ${H}L0 ${H}Z" fill="url(#vallee)"/>`;
  corps += village(saison, h);
  const VOIE = { p0: [1112, 504], p1: [1060, 540], p2: [990, 560], p3: [1000, 650], l0: 4, l1: 52, pierres: 260, cote: 1 }, surLeChemin = surVoie(VOIE);
  corps += cheminEtRuisseau(saison, h, VOIE);
  // fleurs du pré (pas l'hiver) ; arbres du premier plan, des six essences
  if (!hiver) {
    const nb = saison === 'printemps' ? 260 : 90;
    // brins d'herbe du pré, plus grands vers le bas (plus près) ; pas sur le chemin
    corps += herbe(hg, 11000, { x0: 0, y0: 478, l: L, h: 162, taille: (y) => 1.2 + (y - 470) / 34, tons: TONS_HERBE[saison],
      zone: (x, y) => !surLeChemin(x, y) });
    for (let k = 0; k < nb; k++) {
      const x = h() * L, y = 520 + h() * 116; if (Math.abs(x - 1020) < 70 || surLeChemin(x, y)) continue;
      const r = 1.3 + (y - 500) / 50;
      corps += `<path d="M${f(x)} ${f(y + r * 2.4)}q${f(r * 0.3)} ${f(-r * 1.2)} 0 ${f(-r * 2.4)}" stroke="hsl(100 40% 26%)" stroke-width="${f(Math.max(0.5, r * 0.14))}" fill="none"/>` + paquerette(x, y, r, h, 0.6);
    }
    if (saison === 'printemps') for (let k = 0; k < 120; k++) { const x = h() * L, y = 520 + h() * 116, r = 1.2 + (y - 500) / 56; if (surLeChemin(x, y)) continue; corps += pissenlit(x, y, r, h, 0.6); }
    if (saison === 'automne') for (let k = 0; k < 140; k++) { const x = h() * L, y = 520 + h() * 116; if (surLeChemin(x, y)) continue; corps += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(1 + (y - 500) / 60)}" ry="${f(0.6 + (y - 500) / 120)}" fill="hsl(${f(10 + h() * 36)} 70% 46%)"/>`; }
  }
  const premiers = [[60, 'sapin', 180], [150, 'erable', 150], [235, 'epicea', 140], [320, 'cerisier', 112], [400, 'pin', 104], [1230, 'pommier', 112], [1320, 'epicea', 150], [1410, 'erable', 160], [1500, 'sapin', 190], [1570, 'cerisier', 130]];
  for (const [x, essence, haut] of premiers) {
    const y = 560 + h() * 12;
    corps += ['erable', 'pommier', 'cerisier'].includes(essence) ? arbreCaduc(essence, saison, { x, y, echelle: haut / 210, loin: true }) : conifere(x, y, haut * 0.9, essence === 'pin' ? 'sapin' : essence, saison, h);
  }
  // un dessin par plan (#411) : trois chaînes de montagnes, puis la vallée et ses arbres
  for (const [plan, dessin] of [['-loin', chaines3[0]], ['-monts', chaines3[1]], ['-collines', chaines3[2]], ['', corps]]) {
    ecrire(`paysage-${saison}${plan}.svg`, L, H, dessin);
    if (hiver) ecrire(`paysage-hiver${plan}-nuit.svg`, L, H, deNuit(dessin));
  }
}
for (const saison of SAISONS) paysage(saison);
