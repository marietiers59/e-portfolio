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
const trace = (p, x, y, a, b) => `M${p.map(([u, v]) => `${f(x + u * a)} ${f(y + v * b)}`).join('L')}Z`;

/** Une citrouille : pied posé en (x, y), largeur l, hauteur h ; teinte : décalage de couleur ; tige : dessinée ou cachée. */
function citrouille(id, { x, y, l, h, visage, teinte = 0, tige = true, penche = 0 }, allumee) {
  const g = graine(id.length * 31 + l), a = l / 2, b = h / 2, cy = y - b;
  // côtes, des bords vers le milieu : chacune recouvre la précédente
  const cotes = [-1, 1, -0.8, 0.8, -0.55, 0.55, -0.28, 0.28, 0].map((u) => {
    const cx = x + u * a * 0.79, rx = a * (0.215 + 0.1 * (1 - Math.abs(u))), ry = b * (1 - 0.27 * u * u);
    return { u, cx, rx, ry };
  });
  const trous = VISAGES[visage].map((p) => trace(p, x, cy, a * 0.93, b * 0.95));
  const tour = `rotate(${penche} ${x} ${y})`;
  const ep = l * 0.022;                                            // épaisseur visible de la chair
  if (allumee) {
    return `<defs><radialGradient id="${id}f" gradientUnits="userSpaceOnUse" cx="${x}" cy="${f(cy + b * 0.42)}" r="${f(a * 0.8)}"><stop offset="0" stop-color="hsl(52 100% 88%)"/><stop offset=".28" stop-color="hsl(46 100% 66%)"/><stop offset=".7" stop-color="hsl(34 100% 52%)"/><stop offset="1" stop-color="hsl(22 96% 42%)"/></radialGradient>
      <radialGradient id="${id}h"><stop offset="0" stop-color="hsl(38 100% 58% / .62)"/><stop offset=".6" stop-color="hsl(26 100% 50% / .34)"/><stop offset="1" stop-color="hsl(20 100% 46% / 0)"/></radialGradient>
      <clipPath id="${id}t"><path d="${trous.join('')}"/></clipPath></defs>
      <g transform="${tour}"><ellipse cx="${x}" cy="${f(cy + b * 0.14)}" rx="${f(a * 0.95)}" ry="${f(b * 0.84)}" fill="url(#${id}h)"/>
      <path d="${trous.join('')}" fill="hsl(28 100% 50% / .5)" stroke="hsl(28 100% 54% / .5)" stroke-width="${f(ep * 2)}" stroke-linejoin="round"/>
      <path d="${trous.join('')}" fill="hsl(47 100% 72%)"/><g clip-path="url(#${id}t)"><path d="${trous.join('')}" transform="translate(${f(-ep * 0.5)} ${f(-ep)})" fill="url(#${id}f)"/>
      <path d="M${x} ${f(cy + b * 0.02)}q${f(a * 0.085)} ${f(b * 0.26)} 0 ${f(b * 0.46)}q${f(-a * 0.085)} ${f(-b * 0.2)} 0 ${f(-b * 0.46)}Z" fill="hsl(54 100% 95%)"/></g></g>`;
  }
  let s = `<defs>`;
  cotes.forEach(({ u, cx, rx, ry }, i) => {
    const t = 25 + teinte - Math.abs(u) * 3, clair = 53 - Math.max(0, u) * 15 - Math.abs(u) * 3;      // lumière venue de la gauche
    s += `<radialGradient id="${id}${i}" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="translate(${f(cx - rx * 0.12)} ${f(cy - ry * 0.3)}) scale(${f(rx * 1.12)} ${f(ry * 1.32)})"><stop offset="0" stop-color="hsl(${f(t + 5)} 88% ${f(clair + 5)}%)"/><stop offset=".45" stop-color="hsl(${f(t)} 86% ${f(clair - 2)}%)"/><stop offset=".82" stop-color="hsl(${f(t - 5)} 84% ${f(clair - 13)}%)"/><stop offset="1" stop-color="hsl(${f(t - 9)} 78% ${f(clair - 25)}%)"/></radialGradient>`;
  });
  s += `<radialGradient id="${id}o" gradientUnits="userSpaceOnUse" cx="${x}" cy="${f(cy + b * 0.3)}" r="${f(a * 0.75)}"><stop offset="0" stop-color="hsl(22 62% 21%)"/><stop offset="1" stop-color="hsl(18 60% 9%)"/></radialGradient>
    <linearGradient id="${id}b" x1="0" y1="0" x2="0" y2="1"><stop offset=".55" stop-color="hsl(14 70% 12% / 0)"/><stop offset="1" stop-color="hsl(14 70% 10% / .5)"/></linearGradient>
    <linearGradient id="${id}q" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="hsl(72 24% 44%)"/><stop offset=".45" stop-color="hsl(66 26% 33%)"/><stop offset="1" stop-color="hsl(52 28% 17%)"/></linearGradient>
    <clipPath id="${id}t"><path d="${trous.join('')}"/></clipPath><clipPath id="${id}p">${cotes.map((c) => `<ellipse cx="${f(c.cx)}" cy="${f(cy)}" rx="${f(c.rx)}" ry="${f(c.ry)}"/>`).join('')}</clipPath></defs><g transform="${tour}">`;
  cotes.forEach((c, i) => {
    s += `<ellipse cx="${f(c.cx)}" cy="${f(cy)}" rx="${f(c.rx)}" ry="${f(c.ry)}" fill="url(#${id}${i})"/>`;
    // peau : fines veines qui suivent la côte, points liégeux
    for (let k = 0; k < 5; k++) { const v = (g() * 1.5 - 0.75), r = c.rx * v; s += `<path d="M${f(c.cx + r * 0.35)} ${f(cy - c.ry * 0.9)}Q${f(c.cx + r * 1.25)} ${f(cy + (g() - 0.5) * 10)} ${f(c.cx + r * 0.4)} ${f(cy + c.ry * 0.9)}" fill="none" stroke="hsl(${f(18 + g() * 20)} 80% ${f(30 + g() * 34)}% / .2)" stroke-width="${f(0.5 + g() * 1.1)}"/>`; }
  });
  s += `<g clip-path="url(#${id}p)">`;
  for (let k = 0; k < l * 0.7; k++) s += `<circle cx="${f(x + (g() * 2 - 1) * a)}" cy="${f(cy + (g() * 2 - 1) * b)}" r="${f(0.3 + g() * 0.7)}" fill="hsl(${f(28 + g() * 12)} 70% ${g() > 0.5 ? 72 : 28}% / .3)"/>`;
  s += `<rect x="${f(x - a)}" y="${f(cy - b)}" width="${l}" height="${h}" fill="url(#${id}b)"/>`;
  // creux d'où part la tige, et couvercle découpé
  s += `<ellipse cx="${x}" cy="${f(cy - b * 0.97)}" rx="${f(a * 0.34)}" ry="${f(b * 0.13)}" fill="hsl(16 72% 20% / .5)"/>`;
  if (tige) s += `<path d="M${f(x - a * 0.56)} ${f(cy - b * 0.86)}l${f(a * 0.16)} ${f(b * 0.13)}l${f(a * 0.17)} ${f(-b * 0.02)}l${f(a * 0.2)} ${f(b * 0.09)}l${f(a * 0.2)} ${f(-b * 0.08)}l${f(a * 0.2)} ${f(b * 0.02)}l${f(a * 0.19)} ${f(-b * 0.14)}" fill="none" stroke="hsl(16 70% 17% / .75)" stroke-width="${f(l * 0.008)}" stroke-linejoin="round"/>`;
  s += '</g>';
  if (tige) {
    const w = a * 0.1, ty = cy - b * 0.93, k = b * 0.36;
    s += `<path d="M${f(x - w * 2.1)} ${f(ty + w * 0.5)}Q${f(x - w)} ${f(ty - w * 0.3)} ${f(x - w * 0.9)} ${f(ty - k * 0.5)}Q${f(x - w * 0.7)} ${f(ty - k)} ${f(x + w * 0.9)} ${f(ty - k * 1.16)}L${f(x + w * 1.9)} ${f(ty - k * 0.86)}Q${f(x + w * 0.9)} ${f(ty - k * 0.62)} ${f(x + w)} ${f(ty - k * 0.35)}Q${f(x + w * 1.1)} ${f(ty - w * 0.2)} ${f(x + w * 2.2)} ${f(ty + w * 0.5)}Q${f(x + w)} ${f(ty + w * 0.3)} ${x} ${f(ty + w * 0.9)}Q${f(x - w)} ${f(ty + w * 0.3)} ${f(x - w * 2.1)} ${f(ty + w * 0.5)}Z" fill="url(#${id}q)"/>`;
    for (const d of [-0.45, 0.05, 0.5]) s += `<path d="M${f(x + w * d * 2)} ${f(ty + w * 0.3)}Q${f(x + w * d)} ${f(ty - k * 0.4)} ${f(x + w * (1.35 + d * 0.5))} ${f(ty - k)}" fill="none" stroke="hsl(60 26% 14% / .5)" stroke-width="${f(w * 0.17)}"/>`;
    s += `<ellipse cx="${f(x + w * 1.4)}" cy="${f(ty - k * 1.01)}" rx="${f(w * 0.68)}" ry="${f(w * 0.42)}" transform="rotate(38 ${f(x + w * 1.4)} ${f(ty - k * 1.01)})" fill="hsl(48 30% 56%)"/>`;
  }
  // visage creusé : tranche de chair pâle, puis l'intérieur sombre où l'on devine la bougie éteinte
  s += `<path d="${trous.join('')}" fill="hsl(33 78% 64%)" stroke="hsl(18 78% 27% / .55)" stroke-width="${f(l * 0.006)}" stroke-linejoin="round"/>
    <g clip-path="url(#${id}t)"><path d="${trous.join('')}" transform="translate(${f(-ep * 0.5)} ${f(-ep)})" fill="url(#${id}o)"/><path d="M${f(x - a * 0.12)} ${f(cy + b * 0.9)}V${f(cy + b * 0.47)}q${f(a * 0.12)} ${f(-b * 0.05)} ${f(a * 0.24)} 0V${f(cy + b * 0.9)}Z" fill="hsl(42 40% 74% / .62)"/><path d="M${x} ${f(cy + b * 0.45)}v${f(-b * 0.09)}" stroke="hsl(20 20% 6%)" stroke-width="${f(l * 0.008)}"/></g></g>`;
  return s;
}

const IMAGES = {
  'citrouille-grosse': { l: 240, h: 224, c: [['g', { x: 120, y: 214, l: 214, h: 172, visage: 'rieur' }]] },
  'citrouilles-pile': { l: 180, h: 236, c: [['m', { x: 90, y: 228, l: 158, h: 118, visage: 'mechant', teinte: -3, tige: false }], ['p', { x: 93, y: 117, l: 106, h: 84, visage: 'surpris', teinte: 5, penche: 3 }]] },
};
for (const [nom, { l, h, c }] of Object.entries(IMAGES)) {
  for (const allumee of [false, true]) {
    const sol = allumee ? '' : `<defs><radialGradient id="s"><stop offset="0" stop-color="hsl(30 30% 5% / .6)"/><stop offset="1" stop-color="hsl(30 30% 5% / 0)"/></radialGradient></defs><ellipse cx="${l / 2 + 4}" cy="${h - 9}" rx="${l * 0.47}" ry="8.5" fill="url(#s)"/>`;
    const corps = c.map(([id, p], i) => citrouille(id, p, allumee) + (i === 0 && c.length > 1 && !allumee ? `<ellipse cx="${c[1][1].x}" cy="${c[1][1].y - 2}" rx="${c[1][1].l * 0.33}" ry="6" fill="hsl(14 70% 10% / .5)"/>` : '')).join('');
    writeFileSync(join(DOSSIER, `${nom}${allumee ? '-lueur' : ''}.svg`), `<svg xmlns="http://www.w3.org/2000/svg" width="${l}" height="${h}" viewBox="0 0 ${l} ${h}">${sol}${corps}</svg>\n`);
  }
}
