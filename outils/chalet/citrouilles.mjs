/* =====================================================================
   citrouilles.mjs — citrouilles creusées du 31 octobre, sur le parvis (#449)
   ---------------------------------------------------------------------
   Écrit dans medias/univers/ : citrouille-grosse.svg (une seule) et citrouilles-pile.svg (une petite sur une moyenne),
   bougie éteinte ; et, pour la nuit, les mêmes cadres en « -lueur.svg » : seulement ce que la bougie éclaire.
   Usage : node outils/chalet/citrouilles.mjs [dossier]
   ===================================================================== */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { graine, f } from './relief.mjs';

const DOSSIER = process.argv[2] ?? fileURLToPath(new URL('../../medias/univers', import.meta.url));

// Visages, en parts de la demi-largeur et de la demi-hauteur (0, 0 : centre) ; chaque trou est un polygone taillé au couteau
const VISAGES = {
  // sourire à dents, yeux en triangle
  rieur: [
    [[-0.5, -0.02], [-0.33, -0.42], [-0.14, -0.05], [-0.32, -0.1]], [[0.14, -0.05], [0.33, -0.42], [0.5, -0.02], [0.32, -0.1]],
    [[-0.07, 0.17], [0, 0], [0.08, 0.17]],
    [[-0.62, 0.2], [-0.45, 0.33], [-0.36, 0.3], [-0.33, 0.44], [-0.2, 0.46], [-0.17, 0.35], [-0.03, 0.37], [0, 0.49], [0.14, 0.48], [0.17, 0.35], [0.36, 0.31], [0.45, 0.33], [0.62, 0.2],
      [0.53, 0.5], [0.34, 0.67], [0.25, 0.69], [0.22, 0.57], [0.08, 0.6], [0.06, 0.74], [-0.1, 0.74], [-0.13, 0.6], [-0.27, 0.57], [-0.31, 0.67], [-0.5, 0.52]],
  ],
  // sourcils froncés, large rictus en zigzag
  mechant: [
    [[-0.56, -0.3], [-0.13, -0.05], [-0.2, 0.08], [-0.42, 0.05]], [[0.56, -0.3], [0.13, -0.05], [0.2, 0.08], [0.42, 0.05]],
    [[-0.08, 0.24], [-0.02, 0.1], [0, 0.17], [0.02, 0.1], [0.08, 0.24]],
    [[-0.66, 0.24], [-0.48, 0.42], [-0.38, 0.33], [-0.25, 0.48], [-0.12, 0.38], [0.01, 0.52], [0.13, 0.38], [0.26, 0.48], [0.38, 0.33], [0.48, 0.42], [0.66, 0.24],
      [0.55, 0.55], [0.42, 0.52], [0.31, 0.7], [0.18, 0.57], [0.04, 0.76], [-0.1, 0.58], [-0.24, 0.72], [-0.36, 0.54], [-0.5, 0.58]],
  ],
  // étonnée : yeux ronds, bouche ouverte à une dent
  surpris: [
    Array.from({ length: 12 }, (_, i) => [-0.32 + 0.15 * Math.cos(i * 0.5236), -0.14 + 0.2 * Math.sin(i * 0.5236)]), Array.from({ length: 12 }, (_, i) => [0.32 + 0.15 * Math.cos(i * 0.5236), -0.14 + 0.2 * Math.sin(i * 0.5236)]),
    [[-0.06, 0.2], [0, 0.07], [0.06, 0.2]],
    [[-0.34, 0.42], [-0.2, 0.31], [-0.06, 0.29], [-0.05, 0.41], [0.09, 0.41], [0.1, 0.29], [0.22, 0.31], [0.34, 0.42], [0.25, 0.63], [0.08, 0.72], [-0.1, 0.72], [-0.26, 0.62]],
  ],
};

/* Une citrouille en volume, vue d'un peu au-dessus (#453) : toutes les côtes partent du creux du pédoncule et s'y rejoignent.
   Longitude t (0 : face à nous), latitude p ; rayon creusé entre deux côtes, haut et bas rentrés, fond aplati. */
const VUE = 24 * Math.PI / 180, COTES = 13;
const LUMIERE = [-0.5, 0.72, 0.48];                                // le soleil vient de la gauche
function volume({ x, y, l, h }) {
  const a = l / 2, k = Math.sin(VUE), c = Math.cos(VUE), BAS = -0.8;
  const creux = (t) => 1 - Math.pow(Math.abs(Math.sin((t * COTES) / 2 + Math.PI / 2)), 0.55);       // 1 au fond du sillon
  const point = (t, p, lisse = 0) => {
    const r = Math.pow(Math.max(0, Math.cos(p)), 0.72) * (1 - (0.15 * creux(t)) * (1 - lisse));
    const v = Math.max(BAS, Math.sin(p) - 0.34 * Math.exp(-(r * r) / 0.05) * Math.sign(p) - 0.1 * creux(t) * Math.max(0, Math.sin(p)) * r);
    return [r * Math.sin(t), v, r * Math.cos(t)];
  };
  // b : demi-hauteur réelle, pour que la silhouette projetée ait la hauteur voulue
  let b = a * 0.8;
  const ecran = ([X, Y, Z]) => [X * a, -Y * b * c + Z * a * k];
  const bornes = () => { let mi = 1e9, ma = -1e9; for (let t = 0; t < 6.29; t += 0.06) for (let p = -1.57; p <= 1.57; p += 0.06) { const e = ecran(point(t, p))[1]; mi = Math.min(mi, e); ma = Math.max(ma, e); } return [mi, ma]; };
  for (let n = 0; n < 8; n++) { const [mi, ma] = bornes(); b *= 1 + (h - (ma - mi)) / (h * 1.4); }
  const base = bornes()[1];
  const pose = (q) => { const [ex, ey] = ecran(q); return [x + ex, y + ey - base]; };
  return { a, b, creux, point, pose, profondeur: ([, Y, Z]) => Z * a * c + Y * b * k };
}

function citrouille(id, { x, y, l, h, visage, teinte = 0, tige = true, penche = 0 }, allumee) {
  const g = graine(id.length * 31 + l), V = volume({ x, y, l, h }), { a, b, point, pose, creux } = V;
  const ligne = (pts) => pts.map((p, i) => `${i ? 'L' : 'M'}${p.map((n) => n.toFixed(1)).join(' ')}`).join('');
  // visage taillé dans la peau : il en suit la courbure
  const surPeau = ([u, v]) => pose(point(u * 0.98, 0.2 - v * 0.98, 0.45));
  const trous = VISAGES[visage].map((p) => `${ligne(p.flatMap((q, i) => { const s = p[(i + 1) % p.length]; return [0, 0.25, 0.5, 0.75].map((n) => surPeau([q[0] + (s[0] - q[0]) * n, q[1] + (s[1] - q[1]) * n])); }))}Z`).join('');
  const milieu = pose(point(0, -0.25, 1)), [, cy] = milieu, tour = `rotate(${penche} ${x} ${y})`, ep = l * 0.022;
  if (allumee) {
    return `<defs><radialGradient id="${id}f" gradientUnits="userSpaceOnUse" cx="${x}" cy="${f(cy + b * 0.12)}" r="${f(a * 0.8)}"><stop offset="0" stop-color="hsl(52 100% 88%)"/><stop offset=".28" stop-color="hsl(46 100% 66%)"/><stop offset=".7" stop-color="hsl(34 100% 52%)"/><stop offset="1" stop-color="hsl(22 96% 42%)"/></radialGradient>
      <radialGradient id="${id}h"><stop offset="0" stop-color="hsl(38 100% 58% / .62)"/><stop offset=".6" stop-color="hsl(26 100% 50% / .34)"/><stop offset="1" stop-color="hsl(20 100% 46% / 0)"/></radialGradient>
      <clipPath id="${id}t"><path d="${trous}"/></clipPath></defs>
      <g transform="${tour}"><ellipse cx="${x}" cy="${f(cy - b * 0.04)}" rx="${f(a * 0.93)}" ry="${f(h * 0.4)}" fill="url(#${id}h)"/>
      <path d="${trous}" fill="hsl(28 100% 50% / .5)" stroke="hsl(28 100% 54% / .5)" stroke-width="${f(ep * 1.7)}" stroke-linejoin="round"/>
      <path d="${trous}" fill="hsl(47 100% 72%)"/><g clip-path="url(#${id}t)"><path d="${trous}" transform="translate(${f(-ep * 0.5)} ${f(-ep)})" fill="url(#${id}f)"/>
      <path d="M${x} ${f(cy - b * 0.2)}q${f(a * 0.085)} ${f(b * 0.26)} 0 ${f(b * 0.46)}q${f(-a * 0.085)} ${f(-b * 0.2)} 0 ${f(-b * 0.46)}Z" fill="hsl(54 100% 95%)"/></g></g>`;
  }
  // peau : facettes assez fines pour paraître lisses, éclairées une à une, de l'arrière vers l'avant
  const NT = COTES * 14, NP = 34, facettes = [];
  const sous = (u, v) => u.map((n, i) => n - v[i]), reel = ([X, Y, Z]) => [X * a, Y * b, Z * a];
  const norme = Math.hypot(...LUMIERE);
  const taches = Array.from({ length: COTES }, () => (g() - 0.5) * 5);                             // chaque côte a sa nuance
  for (let i = 0; i < NT; i++) for (let j = 0; j < NP; j++) {
    const t0 = (i / NT) * 2 * Math.PI, t1 = ((i + 1) / NT) * 2 * Math.PI, p0 = (j / NP - 0.5) * Math.PI, p1 = ((j + 1) / NP - 0.5) * Math.PI;
    const q = [point(t0, p0), point(t1, p0), point(t1, p1), point(t0, p1)], r = q.map(reel);
    const u = sous(r[2], r[0]), v = sous(r[3], r[1]);
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const ln = Math.hypot(...n) || 1; n = n.map((w) => w / ln);
    if (n[2] * Math.cos(VUE) + n[1] * Math.sin(VUE) < -0.02) continue;                              // tournée vers l'arrière
    const tm = (t0 + t1) / 2, pm = (p0 + p1) / 2, s = creux(tm), haut = Math.max(0, Math.sin(pm));
    const jour = Math.max(0, (n[0] * LUMIERE[0] + n[1] * LUMIERE[1] + n[2] * LUMIERE[2]) / norme);
    const sol = Math.max(0, -Math.sin(pm) - 0.25);                                                // le dessous s'assombrit près du sol
    const fond = Math.exp(-Math.pow(Math.cos(pm), 1.4) / 0.09) * haut;                             // creux du pédoncule
    const lum = 24 + 33 * jour + 5 * Math.pow(jour, 8) - 15 * s - 17 * sol - 14 * fond;
    const te = 20 + teinte + 7 * jour - 6 * s + taches[Math.round((tm / (2 * Math.PI)) * COTES) % COTES] * 0.6;
    facettes.push([q.reduce((m, w) => m + V.profondeur(w), 0), `${ligne(q.map(pose))}Z`, `hsl(${te.toFixed(0)} ${(86 - 8 * s).toFixed(0)}% ${Math.max(7, lum).toFixed(1)}%)`]);
  }
  facettes.sort((u, v) => u[0] - v[0]);
  let s = `<defs><radialGradient id="${id}o" gradientUnits="userSpaceOnUse" cx="${x}" cy="${f(cy)}" r="${f(a * 0.75)}"><stop offset="0" stop-color="hsl(22 62% 21%)"/><stop offset="1" stop-color="hsl(18 60% 9%)"/></radialGradient>
    <linearGradient id="${id}q" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="hsl(72 24% 44%)"/><stop offset=".45" stop-color="hsl(66 26% 33%)"/><stop offset="1" stop-color="hsl(52 28% 17%)"/></linearGradient>
    <clipPath id="${id}t"><path d="${trous}"/></clipPath></defs><g transform="${tour}"><g stroke-width=".7" stroke-linejoin="round">`;
  s += facettes.map(([, d, t]) => `<path d="${d}" fill="${t}" stroke="${t}"/>`).join('') + '</g>';
  // veines fines, le long des côtes elles aussi
  for (let k = 0; k < 46; k++) {
    const t = (g() - 0.5) * 2.9, p0 = -0.9 + g() * 1.2, lg = 0.25 + g() * 0.6;
    s += `<path d="${ligne([0, 0.25, 0.5, 0.75, 1].map((n) => pose(point(t, p0 + lg * n))))}" fill="none" stroke="hsl(${f(18 + g() * 20)} 80% ${f(30 + g() * 36)}% / .22)" stroke-width="${f(0.5 + g() * 0.7)}" stroke-linecap="round"/>`;
  }
  if (tige) {
    // couvercle découpé en dents, tout autour du pédoncule (la partie tournée vers nous)
    s += `<path d="${ligne(Array.from({ length: 23 }, (_, i) => pose(point(-1.75 + (i / 22) * 3.5, i % 2 ? 0.93 : 1.04, 0.3))))}" fill="none" stroke="hsl(16 70% 15% / .7)" stroke-width="${f(l * 0.008)}" stroke-linejoin="round"/>`;
    const w = a * 0.105, ty = pose(point(0, 1.56))[1] + w * 0.35, k = b * 0.42;
    s += `<ellipse cx="${x}" cy="${f(ty)}" rx="${f(w * 2.6)}" ry="${f(w * 1.1)}" fill="hsl(16 72% 13% / .5)"/>`;
    s += `<path d="M${f(x - w * 2.1)} ${f(ty + w * 0.5)}Q${f(x - w)} ${f(ty - w * 0.3)} ${f(x - w * 0.9)} ${f(ty - k * 0.5)}Q${f(x - w * 0.7)} ${f(ty - k)} ${f(x + w * 0.9)} ${f(ty - k * 1.16)}L${f(x + w * 1.9)} ${f(ty - k * 0.86)}Q${f(x + w * 0.9)} ${f(ty - k * 0.62)} ${f(x + w)} ${f(ty - k * 0.35)}Q${f(x + w * 1.1)} ${f(ty - w * 0.2)} ${f(x + w * 2.2)} ${f(ty + w * 0.5)}Q${f(x + w)} ${f(ty + w * 0.5)} ${x} ${f(ty + w * 1.1)}Q${f(x - w)} ${f(ty + w * 0.5)} ${f(x - w * 2.1)} ${f(ty + w * 0.5)}Z" fill="url(#${id}q)"/>`;
    for (const d of [-0.45, 0.05, 0.5]) s += `<path d="M${f(x + w * d * 2)} ${f(ty + w * 0.4)}Q${f(x + w * d)} ${f(ty - k * 0.4)} ${f(x + w * (1.35 + d * 0.5))} ${f(ty - k)}" fill="none" stroke="hsl(60 26% 14% / .5)" stroke-width="${f(w * 0.17)}"/>`;
    s += `<ellipse cx="${f(x + w * 1.4)}" cy="${f(ty - k * 1.01)}" rx="${f(w * 0.68)}" ry="${f(w * 0.42)}" transform="rotate(38 ${f(x + w * 1.4)} ${f(ty - k * 1.01)})" fill="hsl(48 30% 56%)"/>`;
  }
  // visage creusé : tranche de chair pâle, puis l'intérieur sombre où l'on devine la bougie éteinte
  s += `<path d="${trous}" fill="hsl(33 78% 64%)" stroke="hsl(18 78% 27% / .55)" stroke-width="${f(l * 0.006)}" stroke-linejoin="round"/>
    <g clip-path="url(#${id}t)"><path d="${trous}" transform="translate(${f(-ep * 0.5)} ${f(-ep)})" fill="url(#${id}o)"/><path d="M${f(x - a * 0.12)} ${f(cy + b * 0.7)}V${f(cy + b * 0.22)}q${f(a * 0.12)} ${f(-b * 0.05)} ${f(a * 0.24)} 0V${f(cy + b * 0.7)}Z" fill="hsl(42 40% 74% / .62)"/><path d="M${x} ${f(cy + b * 0.2)}v${f(-b * 0.09)}" stroke="hsl(20 20% 6%)" stroke-width="${f(l * 0.008)}"/></g></g>`;
  return s;
}

/** Ombre au sol : très sombre et nette au contact, puis étirée du côté opposé au soleil. */
const ombre = (x, y, l) => `<defs><radialGradient id="o1"><stop offset="0" stop-color="hsl(40 40% 5% / .62)"/><stop offset=".55" stop-color="hsl(40 40% 5% / .4)"/><stop offset="1" stop-color="hsl(40 40% 5% / 0)"/></radialGradient><radialGradient id="o2"><stop offset="0" stop-color="hsl(30 50% 3% / .95)"/><stop offset=".78" stop-color="hsl(30 50% 3% / .8)"/><stop offset="1" stop-color="hsl(30 50% 3% / 0)"/></radialGradient></defs>
  <ellipse cx="${f(x + l * 0.1)}" cy="${f(y - l * 0.09)}" rx="${f(l * 0.56)}" ry="${f(l * 0.14)}" fill="url(#o1)"/><ellipse cx="${f(x + l * 0.01)}" cy="${f(y - l * 0.085)}" rx="${f(l * 0.41)}" ry="${f(l * 0.115)}" fill="url(#o2)"/>`;
/** Brins d'herbe devant la base, et deux feuilles mortes : la citrouille s'enfonce un peu dans le pré. */
function herbe(x, y, l) {
  const g = graine(449 + l);
  let s = '';
  for (let k = 0; k < l * 0.62; k++) {
    const u = (g() * 2 - 1), bx = x + u * l * 0.42, by = y - l * 0.085 * (1 - Math.sqrt(1 - u * u)) * 1.6 + g() * l * 0.018, ht = l * (0.022 + g() * 0.05);
    s += `<path d="M${f(bx - 0.9)} ${f(by)}Q${f(bx + (g() - 0.5) * 3)} ${f(by - ht * 0.6)} ${f(bx + (g() - 0.5) * ht * 1.1)} ${f(by - ht)}Q${f(bx + 1)} ${f(by - ht * 0.4)} ${f(bx + 0.9)} ${f(by)}Z" fill="hsl(${f(64 + g() * 22)} ${f(30 + g() * 14)}% ${f(24 + g() * 22)}%)"/>`;
  }
  for (const [u, t, r] of [[-0.36, 18, -14], [0.3, 32, 22]]) s += `<path d="M-6 0Q-2 -4 6 -1Q1 3 -6 0ZM-6 0L4 -0.6" transform="translate(${f(x + u * l)} ${f(y - l * 0.02)}) rotate(${r}) scale(${f(l / 160)})" fill="hsl(${t} 76% 44%)" stroke="hsl(${t - 6} 70% 26%)" stroke-width=".5"/>`;
  return s;
}

const IMAGES = {
  'citrouille-grosse': { l: 240, h: 224, c: [['g', { x: 114, y: 217, l: 212, h: 180, visage: 'rieur' }]] },
  'citrouilles-pile': { l: 180, h: 236, c: [['m', { x: 86, y: 231, l: 156, h: 130, visage: 'mechant', teinte: -2, tige: false }], ['p', { x: 88, y: 134, l: 104, h: 94, visage: 'surpris', teinte: 4, penche: 3 }]] },
};
for (const [nom, { l, h, c }] of Object.entries(IMAGES)) {
  const [, bas] = c[0], [, dessus] = c[1] ?? [];
  for (const allumee of [false, true]) {
    let corps = allumee ? '' : ombre(bas.x, bas.y, bas.l);
    c.forEach(([id, p], i) => {
      if (i && !allumee) corps += `<ellipse cx="${dessus.x + 2}" cy="${f(dessus.y - dessus.l * 0.09)}" rx="${f(dessus.l * 0.45)}" ry="${f(dessus.l * 0.13)}" fill="url(#o2)"/>`;   // la petite pèse sur la moyenne
      corps += citrouille(id, p, allumee);
    });
    if (!allumee) corps += herbe(bas.x, bas.y, bas.l);
    writeFileSync(join(DOSSIER, `${nom}${allumee ? '-lueur' : ''}.svg`), `<svg xmlns="http://www.w3.org/2000/svg" width="${l}" height="${h}" viewBox="0 0 ${l} ${h}">${corps}</svg>\n`);
  }
}
