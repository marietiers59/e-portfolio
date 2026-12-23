#!/usr/bin/env node
/* =====================================================================
   paques.mjs — textures du chalet de Pâques (#309)
   ---------------------------------------------------------------------
   Chaumière normande à pans de bois dans un verger en fleurs :
     · poutres        chêne patiné : sablières et cloisons (image de bordure, comme les rondins)
     · poteau         poteau cornier vertical (côtés de la façade)
     · colombage      pan de mur : torchis entre poteaux et écharpes (pignon, flancs)
     · chaume         paille de seigle en rangs (pans du toit)
     · chaume-egout   épaisseur du chaume sur les pentes, bord arrondi
     · pre            pré d'herbe tendre et de pâquerettes (sol au pied de la maison)
     · paysage-paques bocage normand : prés, haies, colza, vergers en fleurs (ciel transparent)
     · arbre-cerisier, arbre-pommier   arbres fruitiers en fleurs, plantés autour de la maison
     · lapin-assis, lapin-broute       lapins de garenne
   Le rendu fin (grain du bois, torchis, paille) vient de filtres de bruit : sans coût dans la page,
   car matricer.mjs convertit ensuite chaque SVG en WebP une fois pour toutes.
     node outils/chalet/paques.mjs && node outils/chalet/matricer.mjs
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

/* ---------- Chêne : une poutre horizontale de hauteur e, avec chanfreins, fil, fentes, chevilles ---------- */
function poutre(h, x0, y0, l, e, teinte, id, dx = 0) {
  const lum = 27 + h() * 6;
  let s = `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="hsl(${teinte} 22% ${f(lum + 16)}%)"/><stop offset=".12" stop-color="hsl(${teinte} 26% ${f(lum + 6)}%)"/>
    <stop offset=".55" stop-color="hsl(${teinte} 28% ${f(lum)}%)"/><stop offset=".9" stop-color="hsl(${teinte} 30% ${f(lum - 8)}%)"/>
    <stop offset="1" stop-color="hsl(${teinte} 32% ${f(lum - 15)}%)"/></linearGradient></defs>`;
  s += `<rect x="${x0}" y="${y0}" width="${l}" height="${e}" fill="url(#${id})"/>`;
  // fentes de séchage : longues et fines, raccordées d'un bord à l'autre
  for (let k = 0; k < 2 + Math.floor(h() * 2); k++) {
    const y = y0 + e * (0.25 + h() * 0.5), xa = x0 + h() * l, lg = l * (0.15 + h() * 0.35);
    let d = `M${f(xa)} ${f(y)}`;
    for (let x = 6; x <= lg; x += 6) d += `L${f(xa + x)} ${f(y + Math.sin(x / 9 + k) * 0.6)}`;
    s += `<path d="${d}" stroke="hsl(${teinte} 40% 9% / .75)" stroke-width="${f(0.5 + h() * 0.5)}" fill="none"/>`;
    if (dx) s += `<path d="${d}" transform="translate(${-dx} 0)" stroke="hsl(${teinte} 40% 9% / .75)" stroke-width=".6" fill="none"/>`;
  }
  return s;
}

/* ---------- 1. Poutres : 4 sablières de 24, motif 480 × 96 (comme les rondins, image de bordure) ---------- */
{
  const h = graine(311);
  const L = 480, E = 24;
  let corps = bruit('fil', L, E * 4, 0.006, 0.42, 4, SOMBRE(1.25), 7) + bruit('patine', L, E * 4, 0.05, 0.05, 3, CLAIR(0.55), 9);
  for (let i = 0; i < 4; i++) corps += poutre(h, 0, i * E, L, E, 26 + h() * 6, `p${i}`, L);
  corps += `<rect width="${L}" height="${E * 4}" filter="url(#fil)"/><rect width="${L}" height="${E * 4}" filter="url(#patine)" opacity=".5"/>`;
  for (let i = 0; i < 4; i++) {
    corps += `<rect y="${i * E}" width="${L}" height="1.2" fill="hsl(30 30% 62% / .35)"/><rect y="${i * E + E - 1.6}" width="${L}" height="1.6" fill="hsl(24 40% 8% / .7)"/>`;
    for (const x of [60 + h() * 30, 300 + h() * 40]) {           // chevilles de chêne qui tiennent les assemblages
      corps += `<circle cx="${f(x)}" cy="${f(i * E + E / 2)}" r="2.6" fill="hsl(30 30% 22%)"/><circle cx="${f(x - 0.6)}" cy="${f(i * E + E / 2 - 0.6)}" r="1.8" fill="hsl(32 26% 38%)"/>`;
    }
  }
  ecrire('poutres.svg', L, E * 4, corps);
}

/* ---------- 2. Poteau cornier : motif 26 × 96, fil vertical ---------- */
{
  const h = graine(313);
  const L = 26, H = 96;
  let corps = bruit('filv', L, H, 0.5, 0.012, 4, SOMBRE(1.2), 3);
  corps += `<defs><linearGradient id="pv" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="hsl(27 30% 16%)"/><stop offset=".12" stop-color="hsl(28 26% 36%)"/><stop offset=".45" stop-color="hsl(28 27% 31%)"/>
    <stop offset=".85" stop-color="hsl(27 30% 22%)"/><stop offset="1" stop-color="hsl(26 32% 12%)"/></linearGradient></defs>
    <rect width="${L}" height="${H}" fill="url(#pv)"/><rect width="${L}" height="${H}" filter="url(#filv)"/>`;
  corps += `<path d="M9 0V${H}" stroke="hsl(26 40% 9% / .6)" stroke-width=".6"/><path d="M17 20V70" stroke="hsl(26 40% 9% / .5)" stroke-width=".5"/>`;
  corps += `<circle cx="13" cy="48" r="2.4" fill="hsl(30 30% 20%)"/><circle cx="12.5" cy="47.4" r="1.6" fill="hsl(32 26% 38%)"/>`;
  void h;
  ecrire('poteau.svg', L, H, corps);
}

/* ---------- 3. Pan de colombage : motif 240 × 192 (pignon, flancs) ---------- */
{
  const h = graine(317);
  const L = 240, H = 192;
  let corps = bruit('torchis', L, H, 0.035, 0.035, 5, '0 0 0 0 .45  0 0 0 0 .38  0 0 0 0 .28  .55 0 0 0 -.2', 21)
    + bruit('grains', L, H, 0.9, 0.9, 2, '0 0 0 0 .3  0 0 0 0 .25  0 0 0 0 .2  .5 0 0 0 -.22', 23)
    + bruit('filc', L, H, 0.006, 0.4, 4, SOMBRE(1.3), 25)
    + bruit('filcv', L, H, 0.4, 0.006, 4, SOMBRE(1.3), 27)
    + '<filter id="ombrep" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.2"/></filter>';
  corps += `<rect width="${L}" height="${H}" fill="hsl(40 42% 88%)"/><rect width="${L}" height="${H}" filter="url(#torchis)"/><rect width="${L}" height="${H}" filter="url(#grains)"/>`;
  // fissures du torchis
  for (let k = 0; k < 6; k++) {
    let x = h() * L, y = h() * H, d = `M${f(x)} ${f(y)}`;
    for (let j = 0; j < 5; j++) { x += (h() - 0.5) * 14; y += 3 + h() * 6; d += `L${f(x)} ${f(y)}`; }
    corps += `<path d="${d}" stroke="hsl(35 25% 52% / .55)" stroke-width=".6" fill="none"/>`;
  }
  // bois : poteaux (tous les 60), sablières (en haut, raccord en bas) et au milieu, écharpes dans deux travées
  const bois = [];
  const ep = 12;
  for (const x of [0, 60, 120, 180, 240]) bois.push(`M${x - ep / 2} 0h${ep}v${H}h${-ep}Z`);
  for (const y of [0, 96, 192]) bois.push(`M0 ${y - 7}h${L}v14h${-L}Z`);
  const echarpe = (x1, y1, x2, y2) => {
    const a = Math.atan2(y2 - y1, x2 - x1), nx = -Math.sin(a) * 5.5, ny = Math.cos(a) * 5.5;
    return `M${f(x1 + nx)} ${f(y1 + ny)}L${f(x2 + nx)} ${f(y2 + ny)}L${f(x2 - nx)} ${f(y2 - ny)}L${f(x1 - nx)} ${f(y1 - ny)}Z`;
  };
  bois.push(echarpe(6, 7, 54, 89), echarpe(126, 185, 174, 103), echarpe(186, 89, 234, 7));
  const d = bois.join('');
  corps += `<path d="${d}" fill="hsl(25 40% 18% / .45)" filter="url(#ombrep)" transform="translate(1.6 2.4)"/>`;   // le bois déborde du torchis
  corps += `<defs><clipPath id="bois"><path d="${d}"/></clipPath></defs><g clip-path="url(#bois)">
    <rect width="${L}" height="${H}" fill="hsl(27 28% 28%)"/><rect width="${L}" height="${H}" filter="url(#filc)" opacity=".6"/><rect width="${L}" height="${H}" filter="url(#filcv)" opacity=".6"/></g>
    <path d="${d}" fill="none" stroke="hsl(26 40% 10% / .55)" stroke-width="1"/>`;
  ecrire('colombage.svg', L, H, corps);
}

/* ---------- 4. Chaume : rangs de paille, motif 420 × 100 ---------- */
function paille(h, L, H, n, teintes, angle = 0) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const x = h() * L, y = h() * H, lg = 10 + h() * 22, a = angle + (h() - 0.5) * 0.35;
    const c = teintes[Math.floor(h() * teintes.length)];
    for (const dx of [0, -L, L]) {
      if (x + dx + lg < 0 || x + dx - lg > L) continue;
      s += `<path d="M${f(x + dx)} ${f(y)}l${f(Math.cos(a) * lg)} ${f(Math.sin(a) * lg)}" stroke="${c}" stroke-width="${f(0.5 + h() * 0.9)}"/>`;
    }
  }
  return `<g stroke-linecap="round">${s}</g>`;
}
const TEINTES_PAILLE = ['hsl(40 52% 62%)', 'hsl(38 46% 52%)', 'hsl(36 40% 42%)', 'hsl(42 58% 70%)', 'hsl(34 36% 34%)', 'hsl(44 30% 58%)'];
{
  const h = graine(331);
  const L = 420, H = 100;
  let corps = bruit('mousse', L, H, 0.02, 0.06, 3, '0 0 0 0 .32  0 0 0 0 .34  0 0 0 0 .18  .9 0 0 0 -.48', 31);
  corps += `<rect width="${L}" height="${H}" fill="hsl(36 40% 40%)"/>`;
  // cinq rangs : chacun recouvre le bas du précédent, ombre au bord inférieur
  for (let r = 0; r < 5; r++) {
    const y0 = r * 20;
    corps += `<g><rect y="${y0}" width="${L}" height="22" fill="hsl(${f(37 + h() * 3)} 44% ${f(48 + h() * 6)}%)"/>${paille(h, L, 20, 560, TEINTES_PAILLE, 0.12).replace(/M([\d.-]+) ([\d.-]+)/g, (m, x, y) => `M${x} ${f(Number(y) + y0)}`)}
      <rect y="${y0 + 18}" width="${L}" height="4" fill="hsl(30 40% 18% / .35)"/></g>`;
  }
  corps += `<rect width="${L}" height="${H}" filter="url(#mousse)"/>`;     // patine verte de mousse, par endroits
  ecrire('chaume.svg', L, H, corps);
}

/* ---------- 5. Épaisseur du chaume sur les pentes : bord bosselé, motif 400 × 60 (étiré) ---------- */
{
  const h = graine(337);
  const L = 400, H = 60;
  const ondes = Array.from({ length: 4 }, (_, k) => ({ per: [2, 3, 5, 8][k], amp: (0.8 + h() * 2) / (1 + k * 0.6), ph: h() * 6.3 }));
  let haut = '';
  for (let x = 0; x <= L; x += 5) haut += `${x ? 'L' : 'M'}${x} ${f(14 + ondes.reduce((s, o) => s + o.amp * Math.sin((2 * Math.PI * o.per * x) / L + o.ph), 0))}`;
  const forme = `${haut}L${L} ${H}L0 ${H}Z`;
  let corps = `<defs><linearGradient id="ce" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="hsl(42 55% 70%)"/>
    <stop offset=".45" stop-color="hsl(38 46% 54%)"/><stop offset="1" stop-color="hsl(32 40% 30%)"/></linearGradient><clipPath id="cf"><path d="${forme}"/></clipPath></defs>`;
  corps += `<path d="${forme}" fill="url(#ce)"/><g clip-path="url(#cf)">${paille(h, L, H, 1400, TEINTES_PAILLE, 0.08)}
    <rect width="${L}" height="${H}" fill="url(#ce)" opacity=".35"/></g><path d="${haut}" fill="none" stroke="hsl(44 50% 76% / .7)" stroke-width="1.2"/>`;
  ecrire('chaume-egout.svg', L, H, corps, ' preserveAspectRatio="none"');
}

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
function fleurArbre(x, y, r, couleur, coeur, h) {
  let p = '';
  for (let k = 0; k < 5; k++) {
    const a = (k * 72 + h() * 20) * Math.PI / 180;
    p += `<circle cx="${f(x + Math.cos(a) * r * 0.55)}" cy="${f(y + Math.sin(a) * r * 0.55)}" r="${f(r * 0.5)}" fill="${couleur}"/>`;
  }
  return `${p}<circle cx="${f(x)}" cy="${f(y)}" r="${f(r * 0.22)}" fill="${coeur}"/>`;
}

/* ---------- 7. Pré : herbe tendre et pâquerettes, bords fondus, 1200 × 800 ---------- */
{
  const h = graine(353);
  const L = 1200, H = 800;
  let corps = `<defs><radialGradient id="fondu" cx=".5" cy=".5" r=".5"><stop offset=".6" stop-color="#fff"/><stop offset="1" stop-color="#000"/></radialGradient>
    <mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="${L}" height="${H}"><rect width="${L}" height="${H}" fill="url(#fondu)"/></mask></defs>`
    + bruit('herbe', L, H, 0.012, 0.03, 5, '0 0 0 0 .2  0 0 0 0 .36  0 0 0 0 .08  .9 0 0 0 -.3', 41)
    + bruit('brins', L, H, 0.5, 0.12, 2, '0 0 0 0 .55  0 0 0 0 .8  0 0 0 0 .3  .8 0 0 0 -.3', 43);
  let fleurs = '';
  for (let k = 0; k < 900; k++) fleurs += paquerette(h() * L, h() * H, 2.4 + h() * 2.6, h);
  for (let k = 0; k < 70; k++) {                                              // quelques pissenlits et trèfles
    const x = h() * L, y = h() * H;
    fleurs += h() < 0.5 ? `<circle cx="${f(x)}" cy="${f(y)}" r="${f(2.5 + h() * 2)}" fill="hsl(48 95% 55%)"/>` : `<g fill="hsl(105 40% 34%)"><circle cx="${f(x - 2)}" cy="${f(y)}" r="2.4"/><circle cx="${f(x + 2)}" cy="${f(y)}" r="2.4"/><circle cx="${f(x)}" cy="${f(y - 3)}" r="2.4"/></g>`;
  }
  corps += `<g mask="url(#m)"><rect width="${L}" height="${H}" fill="hsl(92 52% 52%)"/><rect width="${L}" height="${H}" filter="url(#herbe)"/>
    <rect width="${L}" height="${H}" filter="url(#brins)" opacity=".7"/>${fleurs}</g>`;
  ecrire('pre.svg', L, H, corps);
}

/* ---------- Arbres fruitiers en fleurs ---------- */
function arbreFruitier(x, yBas, haut, sorte, h, loin = false) {
  const cerisier = sorte === 'cerisier';
  const ecorce = cerisier ? ['hsl(10 28% 24%)', 'hsl(12 24% 34%)'] : ['hsl(30 12% 30%)', 'hsl(32 10% 44%)'];
  const fleurs = cerisier
    ? ['hsl(342 78% 86%)', 'hsl(340 72% 80%)', 'hsl(345 82% 91%)', 'hsl(338 66% 74%)', 'hsl(350 85% 95%)']
    : ['hsl(350 60% 97%)', 'hsl(345 55% 92%)', '#ffffff', 'hsl(340 50% 88%)', 'hsl(352 70% 95%)'];
  const ombre = cerisier ? 'hsl(336 45% 62%)' : 'hsl(340 25% 78%)';
  const feuille = cerisier ? ['hsl(24 40% 40%)', 'hsl(80 40% 42%)'] : ['hsl(92 45% 42%)', 'hsl(100 40% 34%)'];
  const s = haut / 230, id = `t${Math.floor(h() * 1e6)}`;
  let g = `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${ecorce[1]}"/><stop offset=".6" stop-color="${ecorce[0]}"/><stop offset="1" stop-color="hsl(10 20% 14%)"/></linearGradient></defs>`;
  // tronc court et charpentières qui s'ouvrent en coupe (arbre de plein vent taillé)
  const yC = yBas - haut * 0.3;
  g += `<path d="M${f(x - 11 * s)} ${f(yBas)}C${f(x - 7 * s)} ${f(yBas - 30 * s)} ${f(x - 13 * s)} ${f(yC + 22 * s)} ${f(x - 6 * s)} ${f(yC)}L${f(x + 7 * s)} ${f(yC)}C${f(x + 10 * s)} ${f(yC + 26 * s)} ${f(x + 7 * s)} ${f(yBas - 28 * s)} ${f(x + 13 * s)} ${f(yBas)}Z" fill="url(#${id})"/>`;
  if (cerisier) for (let k = 0; k < 5; k++) g += `<path d="M${f(x - 9 * s)} ${f(yBas - (10 + k * 11) * s)}h${f(16 * s)}" stroke="hsl(20 20% 52% / .5)" stroke-width="${f(1.2 * s)}"/>`;   // lenticelles du cerisier
  // bouts des charpentières : chacun porte un bouquet de fleurs (couronne irrégulière, branches visibles entre)
  const bouts = [[-92, -96], [-70, -140], [-30, -168], [12, -176], [52, -156], [86, -124], [104, -84], [-104, -60], [-48, -112], [36, -110], [0, -134]]
    .map(([bx, by]) => [x + (bx + (h() - 0.5) * 14) * s, yC + (by + (h() - 0.5) * 12) * s]);
  // trois charpentières partent du tronc ; chaque rameau part de la plus proche
  const charp = [[x - 30 * s, yC - 40 * s], [x + 4 * s, yC - 58 * s], [x + 34 * s, yC - 36 * s]];
  let rameauxBase = charp.map(([cx2, cy2]) => `<path d="M${f(x + (cx2 - x) * 0.15)} ${f(yC + 4 * s)}Q${f(x + (cx2 - x) * 0.4)} ${f(yC - 14 * s)} ${f(cx2)} ${f(cy2)}" stroke="${ecorce[0]}" stroke-width="${f(9 * s)}" fill="none" stroke-linecap="round"/>`).join('');
  const rameaux = rameauxBase + bouts.map(([ex, ey]) => {
    const [ox, oy] = charp.reduce((m, c) => (Math.hypot(c[0] - ex, c[1] - ey) < Math.hypot(m[0] - ex, m[1] - ey) ? c : m));
    const mx = ox + (ex - ox) * 0.45 + (h() - 0.5) * 12 * s, my = oy + (ey - oy) * 0.4 - 6 * s;
    return `<path d="M${f(ox)} ${f(oy)}Q${f(mx)} ${f(my)} ${f(ex)} ${f(ey)}" stroke="${ecorce[0]}" stroke-width="${f((3.6 + h() * 2) * s)}" fill="none" stroke-linecap="round"/>`
      + `<path d="M${f(ex)} ${f(ey)}l${f((h() - 0.5) * 30 * s)} ${f(-(8 + h() * 12) * s)}M${f(mx)} ${f(my)}l${f((ex - x) * 0.25)} ${f(-(10 + h() * 10) * s)}" stroke="${ecorce[0]}" stroke-width="${f(1.8 * s)}" fill="none" stroke-linecap="round"/>`;
  }).join('');
  const autour = ([bx, by], r) => { const a = h() * Math.PI * 2, d = Math.sqrt(h()) * r; return [bx + Math.cos(a) * d * s, by + Math.sin(a) * d * 0.75 * s]; };
  let ombres = '', clairs = '', nettes = '', feuilles = '';
  for (const bout of bouts) {
    const r = 30 + h() * 14;
    for (let k = 0; k < 10; k++) { const [px, py] = autour(bout, r); ombres += `<circle cx="${f(px + 3 * s)}" cy="${f(py + 7 * s)}" r="${f((8 + h() * 8) * s)}" fill="${ombre}"/>`; }
    for (let k = 0; k < 5; k++) { const [px, py] = autour(bout, r * 0.9); feuilles += `<ellipse cx="${f(px)}" cy="${f(py)}" rx="${f((3 + h() * 2) * s)}" ry="${f(1.8 * s)}" transform="rotate(${f(h() * 180)} ${f(px)} ${f(py)})" fill="${feuille[Math.floor(h() * 2)]}"/>`; }
    for (let k = 0; k < 22; k++) {
      const [px, py] = autour(bout, r);
      const clair = py < bout[1] || px < bout[0] - 4 * s;                    // lumière d'en haut à gauche
      clairs += `<circle cx="${f(px)}" cy="${f(py)}" r="${f((5 + h() * 7) * s)}" fill="${fleurs[Math.floor(h() * (clair ? 3 : 5))]}"/>`;
    }
    if (!loin) for (let k = 0; k < 10; k++) { const [px, py] = autour(bout, r * 1.05); nettes += fleurArbre(px, py, (3.6 + h() * 2.6) * s, fleurs[Math.floor(h() * 3)], 'hsl(48 85% 60%)', h); }
  }
  g += ombres + rameaux + feuilles + clairs + nettes;
  // touffe d'herbe et pétales tombés au pied
  if (!loin) {
    for (let k = 0; k < 26; k++) g += `<path d="M${f(x + (h() - 0.5) * 70 * s)} ${f(yBas)}q${f((h() - 0.5) * 4)} -${f(5 * s)} ${f((h() - 0.5) * 6)} -${f((6 + h() * 8) * s)}" stroke="hsl(${f(88 + h() * 20)} 48% ${f(36 + h() * 18)}%)" stroke-width="${f(1.4 * s)}" fill="none"/>`;
    for (let k = 0; k < 14; k++) g += `<ellipse cx="${f(x + (h() - 0.5) * 110 * s)}" cy="${f(yBas - h() * 3)}" rx="${f(2.6 * s)}" ry="${f(1.4 * s)}" fill="${fleurs[0]}"/>`;
  }
  return g;
}
for (const sorte of ['cerisier', 'pommier']) {
  const h = graine(sorte === 'cerisier' ? 359 : 367);
  ecrire(`arbre-${sorte}.svg`, 240, 240, arbreFruitier(120, 236, 162, sorte, h));   // couronne entière dans l'image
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

/* ---------- 8. Paysage de Pâques, 1600 × 640, ciel transparent ----------
   Mêmes montagnes que l'hiver (relief.mjs), vertes et boisées ; au pied, le bocage normand (prés, haies,
   un peu de colza, fermes à pans de bois, clocher) ; au premier plan, pré de pâquerettes et vergers en fleurs. */
function bocage(h, { colza, arbres, sorteArbres, fleurs }) {
  const L = 1600, H = 640;
  let corps = '';
  // colline proche, au pied des montagnes : parcelles et haies
  const pts = [];
  for (let x = -20; x <= L + 20; x += 10) pts.push([x, 470 - 12 * Math.sin((2 * Math.PI * 2 * x) / L + 1.3) - 6 * Math.sin((2 * Math.PI * 5 * x) / L)]);
  const forme = `${pts.map(([x, y], i) => `${i ? 'L' : 'M'}${f(x)} ${f(y)}`).join('')}L${L} ${H}L0 ${H}Z`;
  corps += `<defs><clipPath id="bc"><path d="${forme}"/></clipPath></defs><path d="${forme}" fill="hsl(96 40% 54%)"/><g clip-path="url(#bc)">`;
  const pas = L / 16;
  for (let k = 0; k < 16; k++) {
    const x0 = k * pas;
    const ton = h() < colza ? `hsl(54 88% ${f(62 + h() * 6)}%)` : `hsl(${f(86 + h() * 26)} ${f(32 + h() * 18)}% ${f(46 + h() * 14)}%)`;
    corps += `<path d="M${f(x0)} 440L${f(x0 + pas + 4)} ${f(440 + (h() - 0.5) * 16)}L${f(x0 + pas + 10)} ${H}L${f(x0 - 6)} ${H}Z" fill="${ton}"/>`;
    for (let y = 450; y < 560; y += 6) corps += `<circle cx="${f(x0 + (y - 450) * 0.12 + (h() - 0.5) * 3)}" cy="${f(y)}" r="${f(3 + h() * 2.5)}" fill="hsl(${f(105 + h() * 20)} 35% ${f(26 + h() * 10)}%)"/>`;
    if (h() < 0.45) for (let r = 0; r < 5; r++) {
      const ax = x0 + 10 + h() * (pas - 20), ay = 476 + h() * 30;
      corps += `<rect x="${f(ax - 0.8)}" y="${f(ay)}" width="1.6" height="7" fill="hsl(28 20% 30%)"/><circle cx="${f(ax)}" cy="${f(ay - 2)}" r="${f(5 + h() * 2)}" fill="${fleurs ? (h() < 0.5 ? 'hsl(345 60% 90%)' : 'hsl(340 40% 96%)') : `hsl(${f(100 + h() * 20)} 40% ${f(30 + h() * 10)}%)`}"/>`;
    }
  }
  corps += '</g>';
  const ferme = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><rect x="-30" y="-18" width="60" height="18" fill="hsl(40 40% 88%)"/>
    <path d="M-30 -18h60M-30 -9h60M-20 -18v18M-10 -18v18M0 -18v18M10 -18v18M20 -18v18M-30 -18l10 9M10 -9l10 -9" stroke="hsl(26 30% 24%)" stroke-width="1.6"/>
    <path d="M-36 -16L-24 -36H24L36 -16Z" fill="hsl(36 42% 46%)"/></g>`;
  corps += ferme(330, 486, 0.8) + ferme(1190, 480, 0.65);
  corps += `<g transform="translate(760 470)"><rect x="-6" y="-26" width="12" height="26" fill="hsl(36 14% 74%)"/><path d="M-7 -26L0 -52L7 -26Z" fill="hsl(220 10% 40%)"/><rect x="-18" y="-12" width="12" height="12" fill="hsl(36 14% 78%)"/></g>`;
  // pré du premier plan (ligne de sol : 86 % de l'image, y = 550)
  const pre = `M0 520Q260 508 520 516T1080 512T1600 520L${L} ${H}L0 ${H}Z`;
  corps += `<defs><linearGradient id="pre" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="hsl(92 46% 56%)"/><stop offset="1" stop-color="hsl(96 50% 46%)"/></linearGradient></defs><path d="${pre}" fill="url(#pre)"/>`;
  for (let k = 0; k < 220; k++) {
    const x = h() * L, y = 524 + h() * 110;
    corps += paquerette(x, y, 1.2 + (y - 520) / 60, h, 0.55);
  }
  arbres.forEach(([x, haut], i) => { corps += arbreFruitier(x + (h() - 0.5) * 30, 556 + h() * 14, haut, sorteArbres[i % sorteArbres.length], h, true); });
  return corps;
}
const VERGER = [[70, 170], [190, 140], [300, 110], [1250, 112], [1370, 150], [1500, 176]];
{
  const h = graine(383);
  const teintes = [
    { soleil: ['hsl(170 24% 84%)', 'hsl(160 22% 78%)'], ombre: ['hsl(192 18% 76%)', 'hsl(186 16% 72%)'], decal: [-36, 12] },
    { soleil: ['hsl(96 34% 70%)', 'hsl(106 30% 58%)'], ombre: ['hsl(140 22% 54%)', 'hsl(150 22% 46%)'], decal: [-30, 12] },
    { soleil: ['hsl(92 42% 64%)', 'hsl(104 36% 50%)'], ombre: ['hsl(130 28% 46%)', 'hsl(140 26% 38%)'], decal: [-26, 10] },
  ];
  const vegetation = (i, pts, hh) => (i === 0 ? '' : foret(pts, hh, i === 1
    ? { loin: true, bas: 440, n: 1800, teinte: (g) => [118 + g() * 14, 22 + g() * 10, 40 + g() * 10] }
    : { loin: false, bas: 482, n: 2400, teinte: (g) => [104 + g() * 22, 30 + g() * 14, 30 + g() * 12] }));
  const corps = montagnes(teintes, vegetation, h) + bocage(h, { colza: 0.06, arbres: VERGER, sorteArbres: ['cerisier', 'pommier'], fleurs: true });
  ecrire('paysage-paques.svg', 1600, 640, corps);
}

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
