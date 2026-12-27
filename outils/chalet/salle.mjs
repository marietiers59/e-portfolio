#!/usr/bin/env node
/* =====================================================================
   salle.mjs — mobilier de la salle commune (#330)
   ---------------------------------------------------------------------
   Toute l'année : tapis persan (vu de dessus, posé sur le sol de la pièce),
   fauteuil bergère avec un plaid écru jeté dessus, table basse en bois avec
   un mug fumant. Période du traîneau et jour de Noël : sapin décoré
   (guirlandes dorées, boules rouge vif et bleu roi, flèche argentée) et,
   à part, ses LED blanc chaud (calque qui scintille). Le 25/12 : cadeau
   cubique violet, ruban orange.
     node outils/chalet/salle.mjs && node outils/chalet/matricer.mjs tapis …
   ===================================================================== */
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SORTIE = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'medias', 'univers');
const f = (n) => (Math.round(n * 10) / 10).toString();
function graine(s) { return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
const ecrire = (nom, l, h, corps) => {
  writeFileSync(join(SORTIE, nom), `<svg xmlns="http://www.w3.org/2000/svg" width="${l}" height="${h}" viewBox="0 0 ${l} ${h}">${corps}</svg>\n`);
  console.log(`medias/univers/${nom}`);
};

/* ---------- Tapis persan façon Bakhtiari (#332), 1000 × 640, posé en long devant la caméra ----------
   Fond rouge semé de fleurs et de feuilles ; médaillon festonné (anneau ivoire, cœur aubergine, rosace
   étoilée) avec pendentifs ; écoinçons bruns cernés de rinceaux jaunes ; bordure rouge à botehs et
   rosaces entre deux galons ivoire à chevrons ; franges aux extrémités. Dessin original, motifs
   traditionnels. */
// Le tapis a les proportions du sol qu'il couvre (#359) : étiré pour remplir un sol étroit, ses motifs se
// déformaient. Chemin de tapis à plusieurs médaillons, de même dessin : un par tranche d'environ 1,5 fois la hauteur.
function tapis(nom, L, nM) {
  const H = 640, h = graine(541), cy = H / 2;
  const C = { rouge: 'hsl(358 70% 40%)', rougeVif: 'hsl(2 76% 48%)', brun: 'hsl(8 42% 17%)', ivoire: 'hsl(40 48% 86%)', marine: 'hsl(222 44% 22%)',
    rose: 'hsl(352 52% 72%)', jaune: 'hsl(38 82% 62%)', orange: 'hsl(24 82% 56%)', vert: 'hsl(96 22% 42%)', aubergine: 'hsl(350 40% 20%)' };
  const rosace = (x, y, r, petale, coeur, n = 6) => {
    let d = '';
    for (let k = 0; k < n; k++) { const a = k * 2 * Math.PI / n; d += `<ellipse cx="${f(x + Math.cos(a) * r * 0.55)}" cy="${f(y + Math.sin(a) * r * 0.55)}" rx="${f(r * 0.48)}" ry="${f(r * 0.28)}" transform="rotate(${f(a * 180 / Math.PI)} ${f(x + Math.cos(a) * r * 0.55)} ${f(y + Math.sin(a) * r * 0.55)})" fill="${petale}"/>`; }
    return d + `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r * 0.32)}" fill="${coeur}"/>`;
  };
  const feuille = (x, y, l, a, c) => `<path d="M0 0q${f(l * 0.5)} ${f(-l * 0.32)} ${f(l)} 0q${f(-l * 0.5)} ${f(l * 0.32)} ${f(-l)} 0z" transform="translate(${f(x)} ${f(y)}) rotate(${f(a)})" fill="${c}"/>`;
  const boteh = (x, y, s, a, c, c2) => `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(a)}) scale(${f(s)})"><path d="M0 10C-9 10 -12 0 -8 -6C-4 -12 6 -12 8 -18C10 -8 9 4 2 9Z" fill="${c}"/><path d="M-1 6C-6 6 -7 0 -4 -3C-2 -6 3 -6 5 -10C6 -4 5 2 1 5Z" fill="${c2}"/></g>`;
  const semis = (n, zone, palette, rmin, rmax, [bx0, by0, bx1, by1] = [0, 0, L, H]) => {   // fleurs, feuilles, botehs, tiges
    let d = '';
    for (let k = 0, essais = 0; k < n && essais < n * 30; essais++) {
      const x = bx0 + h() * (bx1 - bx0), y = by0 + h() * (by1 - by0); if (!zone(x, y)) continue;
      k++;
      if (h() < 0.18) { const a = h() * 6.3, l = rmax * 1.8; d += `<path d="M${f(x)} ${f(y)}q${f(Math.cos(a + 1) * l)} ${f(Math.sin(a + 1) * l)} ${f(Math.cos(a) * l * 1.6)} ${f(Math.sin(a) * l * 1.6)}" stroke="${C.vert}" stroke-width="1.6" fill="none"/>`; }
      const t = h();
      if (t < 0.45) d += rosace(x, y, rmin + h() * (rmax - rmin), palette[Math.floor(h() * palette.length)], C.jaune, 5 + Math.floor(h() * 3));
      else if (t < 0.8) d += feuille(x, y, rmin * 1.6 + h() * rmax, h() * 360, h() < 0.5 ? C.vert : C.marine);
      else d += boteh(x, y, 0.5 + h() * 0.4, h() * 360, palette[Math.floor(h() * palette.length)], C.ivoire);
    }
    return d;
  };
  let c = `<defs><filter id="laine"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="11"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .2 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>
    <pattern id="chevrons" width="16" height="12" patternUnits="userSpaceOnUse"><rect width="16" height="12" fill="${C.ivoire}"/><path d="M2 9l6-5 6 5" stroke="${C.marine}" stroke-width="2.4" fill="none"/></pattern>
    <pattern id="chevronsV" width="12" height="16" patternUnits="userSpaceOnUse"><rect width="12" height="16" fill="${C.ivoire}"/><path d="M9 2l-5 6 5 6" stroke="${C.marine}" stroke-width="2.4" fill="none"/></pattern></defs>`;
  for (let x = 6; x < L - 6; x += 5) c += `<path d="M${x} 0v12M${x} ${H}v-12" stroke="${C.ivoire}" stroke-width="2"/>`;   // franges
  const B = 12;                                                             // bord du velours
  c += `<rect x="0" y="${B}" width="${L}" height="${H - 2 * B}" fill="${C.brun}"/>`;
  // galon extérieur à chevrons, bordure principale rouge, galon intérieur
  const g1 = B + 4, g2 = g1 + 14, b2 = g2 + 62, g3 = b2 + 14;
  c += `<rect x="4" y="${g1}" width="${L - 8}" height="${H - 2 * g1}" fill="url(#chevrons)"/>`;
  c += `<rect x="18" y="${g2}" width="${L - 36}" height="${H - 2 * g2}" fill="${C.rouge}"/>`;
  // bordure : botehs alternés et rosaces, tout autour
  const tour = (pas, fn) => {
    let d = '';
    for (let x = 60; x < L - 40; x += pas) { d += fn(x, g2 + 31, 0); d += fn(x, H - g2 - 31, 180); }
    for (let y = 70; y < H - 60; y += pas) { d += fn(40, y, 90); d += fn(L - 40, y, 270); }
    return d;
  };
  c += tour(46, (x, y, a) => { const i = Math.round((a % 180 ? y : x) / 46);
    return i % 2 ? boteh(x, y, 1.5, a + 90, i % 4 === 1 ? C.marine : C.rose, C.ivoire) : rosace(x, y, 11, i % 4 ? C.ivoire : C.orange, C.rouge, 8); });
  c += `<rect x="${b2 - 46}" y="${b2}" width="${L - 2 * (b2 - 46)}" height="${H - 2 * b2}" fill="url(#chevrons)"/>`;
  const x0 = b2 - 46 + 12, y0 = g3, Lc = L - 2 * x0, Hc = H - 2 * y0;
  const centres = Array.from({ length: nM }, (_, k) => x0 + Lc * (k + 0.5) / nM);
  const proche = (x) => centres.reduce((m, c) => (Math.abs(c - x) < Math.abs(m - x) ? c : m));
  c += `<rect x="${x0}" y="${y0}" width="${Lc}" height="${Hc}" fill="${C.rouge}"/>`;
  // champ (#334) : zones de couleur fondues les unes dans les autres (écoinçons bruns, médaillon rouge vif,
  // anneau ivoire, cœur aubergine), puis un treillis serré de tiges entrelacées, petites fleurs et feuilles
  c += `<clipPath id="champ"><rect x="${x0}" y="${y0}" width="${Lc}" height="${Hc}"/></clipPath>
    <filter id="fondu" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="22"/></filter>
    <filter id="fondu2" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="12"/></filter>`;
  const lob = (cx, rx, ry, n, amp) => {
    let d = '';
    for (let k = 0; k <= 72; k++) {
      const a = k / 72 * 2 * Math.PI, pointe = Math.pow(Math.abs(Math.cos(a)), 6) * 0.22, fest = 1 + amp * Math.cos(a * n);
      d += `${k ? 'L' : 'M'}${f(cx + Math.cos(a) * rx * (fest + pointe))} ${f(cy + Math.sin(a) * ry * fest)}`;
    }
    return d + 'Z';
  };
  let z = '';
  for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    const ox = sx > 0 ? x0 : x0 + Lc, oy = sy > 0 ? y0 : y0 + Hc;
    z += `<ellipse cx="${ox}" cy="${oy}" rx="230" ry="150" fill="${C.brun}"/>`;
  }
  for (const cx of centres) {
    z += `<path d="${lob(cx, 285, 200, 14, 0.05)}" fill="${C.rougeVif}" filter="url(#fondu2)"/>`;
    z += `<path d="${lob(cx, 215, 150, 16, 0.06)}" fill="${C.ivoire}" filter="url(#fondu2)"/>`;
    z += `<path d="${lob(cx, 135, 96, 12, 0.08)}" fill="${C.aubergine}" filter="url(#fondu2)"/>`;
  }
  c += `<g clip-path="url(#champ)"><g filter="url(#fondu)">${z.slice(0, z.indexOf('<path'))}</g>${z.slice(z.indexOf('<path'))}`;
  // treillis de tiges : rinceaux en spirale qui se croisent, chacun porte feuilles et fleurettes
  const tons = (x, y) => {                                     // couleurs lisibles selon la zone
    const cx = proche(x);
    const e = ((x - cx) / 215) ** 2 + ((y - cy) / 150) ** 2, e2 = ((x - cx) / 135) ** 2 + ((y - cy) / 96) ** 2;
    if (e2 < 1) return [C.rose, C.ivoire, C.jaune, 'hsl(96 30% 52%)'];
    if (e < 1) return [C.rouge, C.marine, C.rose, C.vert];
    return [C.ivoire, C.rose, C.marine, 'hsl(96 26% 46%)', C.jaune];
  };
  const tiges = [];
  for (let k = 0, nT = Math.round(720 * Lc / 884); k < nT; k++) {
    let x = x0 + h() * Lc, y = y0 + h() * Hc, a = h() * 6.3, d = `M${f(x)} ${f(y)}`;
    const pal = tons(x, y), tige = pal[pal.length - 1 - (k % 2)];
    const pas = 7 + h() * 5, n = 7 + Math.floor(h() * 8), tour = (h() < 0.5 ? -1 : 1) * (0.18 + h() * 0.25);
    let deco = '';
    for (let m = 0; m < n; m++) {
      const nx = x + Math.cos(a) * pas, ny = y + Math.sin(a) * pas;
      d += `Q${f(x + Math.cos(a + tour) * pas * 0.7)} ${f(y + Math.sin(a + tour) * pas * 0.7)} ${f(nx)} ${f(ny)}`;
      x = nx; y = ny; a += tour * (1 + m * 0.08);
      const p2 = tons(x, y);
      if (m % 2) deco += `<path d="M0 0q4 -3 8.5 0q-4.5 3 -8.5 0z" transform="translate(${f(x)} ${f(y)}) rotate(${f(a * 57.3 + (m % 4 ? 60 : -60))})" fill="${p2[3] || C.vert}"/>`;
      if (m === n - 1 || h() < 0.24) {                       // fleurette : 5 pétales, cœur jaune
        const r = 2.4 + h() * 2.2, col = p2[Math.floor(h() * (p2.length - 1))];
        for (let q = 0; q < 5; q++) { const b = q * 1.2566; deco += `<circle cx="${f(x + Math.cos(b) * r * 0.7)}" cy="${f(y + Math.sin(b) * r * 0.7)}" r="${f(r * 0.5)}" fill="${col}"/>`; }
        deco += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r * 0.32)}" fill="${C.jaune}"/>`;
      }
    }
    tiges.push(`<path d="${d}" stroke="${tige}" stroke-width="1.3" fill="none" stroke-linecap="round"/>${deco}`);
  }
  c += tiges.join('');
  // rosace centrale et palmettes aux pointes du médaillon
  for (const cx of centres) {
  c += rosace(cx, cy, 30, C.ivoire, C.rouge, 12) + rosace(cx, cy, 15, C.rose, C.aubergine, 8) + `<circle cx="${cx}" cy="${cy}" r="3.5" fill="${C.ivoire}"/>`;
  for (const sx of [-1, 1]) c += rosace(cx + sx * 300, cy, 12, C.ivoire, C.rougeVif, 8) + boteh(cx + sx * 250, cy - 40, 1.2, sx * 60, C.marine, C.ivoire) + boteh(cx + sx * 250, cy + 40, 1.2, sx * 120, C.marine, C.ivoire);
  }
  c += '</g>';
  c += `<rect width="${L}" height="${H}" fill="#000" filter="url(#laine)"/>`;
  ecrire(nom, L, H, c);
}
// Taille d'un vrai tapis de salon, sous le seul coin fauteuils (#364), un médaillon chacun. Sur grand écran, la
// salle est plus large et moins profonde (sol d'environ 7,2 : 1, contre 2,9 : 1 sur téléphone) : tapis plus long.
tapis('tapis.svg', 1000, 1);
tapis('tapis-long.svg', 1500, 1);

/* ---------- Fauteuil bergère et plaid écru, 360 × 340 (vu de trois quarts face) ---------- */
{
  const bois = 'hsl(30 46% 36%)', boisClair = 'hsl(32 50% 50%)', tissu = 'hsl(18 40% 52%)', tissuSombre = 'hsl(16 38% 40%)';
  let c = `<defs><linearGradient id="dos" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${tissu}"/><stop offset="1" stop-color="${tissuSombre}"/></linearGradient>
    <linearGradient id="plaid" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(42 40% 92%)"/><stop offset="1" stop-color="hsl(38 30% 78%)"/></linearGradient></defs>`;
  c += `<ellipse cx="180" cy="322" rx="148" ry="15" fill="hsl(0 0% 0% / .22)"/>`;
  // pieds en perspective (#350) : vu d'à peine au-dessus (#389), les pieds arrière, plus loin, se posent un peu plus haut
  // sur le plancher, plus fins et plus sombres ; les pieds avant, au premier plan, touchent le bas
  c += `<path d="M112 322l3-50M248 322l-3-50" stroke="hsl(30 44% 26%)" stroke-width="9" stroke-linecap="round"/>`;
  c += `<path d="M66 332l10-72M294 332l-10-72" stroke="${bois}" stroke-width="12" stroke-linecap="round"/>`;
  c += `<path d="M70 30Q180 -6 290 30Q312 90 300 190L60 190Q48 90 70 30Z" fill="${boisClair}"/>`;                                      // cadre du dossier
  c += `<path d="M84 44Q180 14 276 44Q294 100 284 186L76 186Q66 100 84 44Z" fill="url(#dos)"/>`;                                       // dossier capitonné
  for (const [x, y] of [[130, 80], [180, 70], [230, 80], [150, 130], [210, 130]]) c += `<circle cx="${x}" cy="${y}" r="4" fill="${tissuSombre}"/><path d="M${x} ${y}l-14 -14M${x} ${y}l14 -14M${x} ${y}l-14 14M${x} ${y}l14 14" stroke="hsl(16 36% 44% / .5)" stroke-width="2"/>`;
  c += `<path d="M36 170Q36 140 64 146L64 250L36 250Z" fill="url(#dos)" stroke="${boisClair}" stroke-width="8"/>`;                  // accoudoirs pleins
  c += `<path d="M324 170Q324 140 296 146L296 250L324 250Z" fill="url(#dos)" stroke="${boisClair}" stroke-width="8"/>`;
  c += `<path d="M30 160h40M290 160h40" stroke="${bois}" stroke-width="12" stroke-linecap="round"/>`;
  c += `<path d="M60 178H300V204H60Z" fill="${tissuSombre}"/>`;   // fond de l'assise : plus de jour entre dossier et coussin (#338)
  c += `<path d="M58 196Q180 176 302 196L310 252Q180 270 50 252Z" fill="${tissu}"/>`;                                                  // coussin d'assise
  c += `<path d="M54 252Q180 272 306 252L304 274Q180 292 56 274Z" fill="${bois}"/>`;                                                   // ceinture
  ecrire('fauteuil-nu.svg', 360, 340, c);        // le même, sans plaid (#351)
  // pan du plaid qui retombe derrière le dossier (#363) : dessiné sous le fauteuil, dans l'ombre, il dépasse à droite
  const pan = 'M250 16Q296 8 310 34Q322 84 316 134Q308 146 298 136L284 40Z';
  c = c.replace('</defs>', `</defs><path d="${pan}" fill="hsl(36 22% 66%)"/><path d="M304 36Q314 84 308 134" stroke="hsl(34 20% 52%)" stroke-width="4" fill="none" stroke-linecap="round"/>`);
  // plaid écru jeté pêle-mêle, en fausse fourrure façon chinchilla (#334) : poil dense et doux, ombres de plis
  // fondues, bord duveteux (contour déplacé par un bruit fin)
  const plaid = 'M184 9Q238 -3 291 19Q305 60 296 104Q290 126 292 150Q300 210 318 250L296 290Q268 280 250 300Q236 260 206 254Q170 246 150 214Q170 170 200 156Q176 100 184 9Z';
  const hp = graine(557);
  c += `<defs><clipPath id="plaidClip"><path d="${plaid}"/></clipPath>
    <filter id="duvet" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="1.4" numOctaves="2" seed="5"/><feDisplacementMap in="SourceGraphic" scale="3.5"/></filter>
    <filter id="pli" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="5"/></filter></defs>`;
  let fourrure = `<path d="${plaid}" fill="url(#plaid)"/>`;
  fourrure += `<g clip-path="url(#plaidClip)"><g filter="url(#pli)" fill="none" stroke-linecap="round">`
    + `<path d="M206 60Q232 110 220 160" stroke="hsl(34 24% 62% / .55)" stroke-width="9"/><path d="M240 54Q264 120 258 200" stroke="hsl(34 24% 60% / .6)" stroke-width="11"/>`
    + `<path d="M220 182Q252 222 264 282" stroke="hsl(34 24% 60% / .55)" stroke-width="10"/><path d="M182 222Q222 232 240 258" stroke="hsl(34 24% 62% / .5)" stroke-width="8"/>`
    + `<path d="M150 189Q200 176 300 182" stroke="hsl(30 26% 40% / .75)" stroke-width="12"/><path d="M156 175Q210 162 300 168" stroke="hsl(42 50% 98% / .7)" stroke-width="6"/>`   // pli entre dossier et assise (#336)
    + `<path d="M182 34Q238 20 300 44" stroke="hsl(32 24% 46% / .55)" stroke-width="9"/><path d="M182 13Q238 1 294 23" stroke="hsl(42 50% 99% / .9)" stroke-width="8"/>`   // le plaid passe par-dessus le dossier (#363)
    + `<path d="M222 70Q244 120 236 170" stroke="hsl(42 50% 97% / .7)" stroke-width="7"/><path d="M276 70Q290 140 300 230" stroke="hsl(42 50% 97% / .6)" stroke-width="8"/></g>`;
  const poils = [[], [], [], []], tonsPoil = ['hsl(40 36% 95%)', 'hsl(38 26% 84%)', 'hsl(36 20% 72%)', 'hsl(42 40% 99%)'];
  for (let k = 0; k < 2850; k++) {                         // poils courts, couchés vers le bas, en tous petits épis
    const x = 146 + hp() * 176, y = 2 + hp() * 302, a = 1.35 + Math.sin(x / 9 + y / 23) * 0.5 + (hp() - 0.5) * 0.5, l = 3 + hp() * 4;
    poils[Math.floor(hp() * 4)].push(`M${f(x)} ${f(y)}l${f(Math.cos(a) * l)} ${f(Math.sin(a) * l)}`);
  }
  fourrure += poils.map((d, q) => `<path d="${d.join('')}" stroke="${tonsPoil[q]}" stroke-width="${q === 3 ? 0.7 : 1}" stroke-linecap="round" opacity=".62"/>`).join('') + '</g>';
  c += `<g filter="url(#duvet)">${fourrure}</g>`;
  ecrire('fauteuil.svg', 360, 340, c);
}

/* ---------- La même bergère, vue de profil (tournée vers la gauche), sans plaid, 300 × 340 (#351) ----------
   Dossier capitonné un peu incliné à droite, accoudoir plein qui cache le coussin, manchette en volute à
   l'avant ; pieds cambrés, ceux du côté éloigné plus hauts, plus fins et plus sombres (perspective). */
{
  const bois = 'hsl(30 46% 36%)', boisClair = 'hsl(32 50% 50%)', tissu = 'hsl(18 40% 52%)', tissuSombre = 'hsl(16 38% 40%)';
  let c = `<defs><linearGradient id="dosP" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${tissu}"/><stop offset="1" stop-color="${tissuSombre}"/></linearGradient>
    <linearGradient id="flanc" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="hsl(18 40% 56%)"/><stop offset="1" stop-color="hsl(16 38% 44%)"/></linearGradient></defs>`;
  c += `<ellipse cx="152" cy="322" rx="122" ry="14" fill="hsl(0 0% 0% / .22)"/>`;
  c += `<path d="M84 322l3-52M226 321l-3-53" stroke="hsl(30 44% 26%)" stroke-width="9" stroke-linecap="round"/>`;   // pieds du côté éloigné
  c += `<path d="M226 34Q256 22 270 40Q286 124 268 236L232 236Q246 132 226 34Z" fill="${boisClair}"/>`;                          // cadre du dossier, de profil
  c += `<path d="M232 44Q254 36 262 50Q274 128 260 232L240 232Q250 132 232 44Z" fill="url(#dosP)"/>`;                           // dossier capitonné
  for (const y of [80, 130, 180]) c += `<circle cx="${250 - (y - 80) * 0.02}" cy="${y}" r="3" fill="${tissuSombre}"/>`;
  c += `<path d="M44 206Q150 194 242 204L244 222Q150 214 46 224Z" fill="${tissu}"/>`;                                            // dessus du coussin, entre les accoudoirs
  c += `<path d="M54 160Q150 150 244 158L246 258Q150 268 52 258Z" fill="url(#flanc)"/>`;                                         // accoudoir plein (flanc)
  c += `<path d="M66 176Q150 168 232 174L232 244Q150 252 66 244Z" fill="none" stroke="hsl(16 36% 40% / .45)" stroke-width="3"/>`;   // passepoil
  c += `<path d="M34 156Q140 140 250 150" stroke="${boisClair}" stroke-width="11" stroke-linecap="round" fill="none"/>`;      // dessus d'accoudoir en bois
  c += `<path d="M42 158Q30 204 50 254L66 254Q50 204 58 160Z" fill="${bois}"/><circle cx="38" cy="156" r="9" fill="${bois}"/><circle cx="38" cy="156" r="4" fill="${boisClair}"/>`;   // manchette en volute
  c += `<path d="M46 256Q150 266 256 256L254 278Q150 288 48 278Z" fill="${bois}"/>`;                                            // ceinture
  c += `<path d="M62 332l9-72M250 332l-7-72" stroke="${bois}" stroke-width="12" stroke-linecap="round"/>`;                     // pieds du côté proche
  ecrire('fauteuil-profil.svg', 300, 340, c);
  // le même avec le plaid écru en fausse fourrure (#380), pour téléphone : il passe par-dessus le dossier et
  // retombe derrière ; l'autre bout, sorti de l'assise, pend devant le siège
  const hp = graine(811);
  const tons = ['hsl(40 36% 95%)', 'hsl(38 26% 84%)', 'hsl(36 20% 72%)', 'hsl(42 40% 99%)'];
  const pan = (id, contour, [x0, y0, x1, y1], plis) => {       // un pan : contour, boîte à couvrir de poils, plis fondus
    const poils = [[], [], [], []];
    for (let k = 0; k < (x1 - x0) * (y1 - y0) / 15; k++) {
      const x = x0 + hp() * (x1 - x0), y = y0 + hp() * (y1 - y0), a = 1.5 + Math.sin(x / 9 + y / 23) * 0.5 + (hp() - 0.5) * 0.5, l = 3 + hp() * 4;
      poils[Math.floor(hp() * 4)].push(`M${f(x)} ${f(y)}l${f(Math.cos(a) * l)} ${f(Math.sin(a) * l)}`);
    }
    return `<clipPath id="${id}"><path d="${contour}"/></clipPath><g filter="url(#duvet)"><path d="${contour}" fill="url(#plaid)"/><g clip-path="url(#${id})">`
      + `<g filter="url(#pli)" fill="none" stroke-linecap="round">${plis.map(([d, ton, e]) => `<path d="${d}" stroke="${ton}" stroke-width="${e}"/>`).join('')}</g>`
      + poils.map((d, q) => `<path d="${d.join('')}" stroke="${tons[q]}" stroke-width="${q === 3 ? 0.7 : 1}" stroke-linecap="round" opacity=".62"/>`).join('') + '</g></g>';
  };
  const ombre = 'hsl(32 24% 46% / .6)', creux = 'hsl(34 24% 60% / .6)', clair = 'hsl(42 50% 98% / .8)';
  const defs = `<linearGradient id="plaid" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(42 40% 92%)"/><stop offset="1" stop-color="hsl(38 30% 78%)"/></linearGradient>
    <filter id="duvet" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="1.4" numOctaves="2" seed="5"/><feDisplacementMap in="SourceGraphic" scale="3.5"/></filter>
    <filter id="pli" x="-40%" y="-20%" width="180%" height="140%"><feGaussianBlur stdDeviation="3.5"/></filter></defs>`;
  // jeté en désordre (#386) : de travers sur le dossier, en tas sur l'accoudoir, un coin qui pend devant l'assise
  const dossier = pan('panDossier', 'M205 156Q219 104 209 58Q208 20 240 13Q276 7 287 42Q300 78 297 118Q300 150 290 184Q281 166 272 171Q275 136 262 112Q258 82 250 62Q240 50 237 72Q246 112 240 156Z', [200, 6, 302, 188], [
    ['M210 48Q240 18 290 58', ombre, 7], ['M214 30Q246 10 282 32', clair, 7],
    ['M264 50Q292 100 282 170', creux, 8], ['M284 62Q292 110 294 160', clair, 5], ['M216 62Q236 104 214 152', creux, 8], ['M252 66Q272 96 272 140', ombre, 5]]);
  const accoudoir = pan('panAccoudoir', 'M96 150Q118 128 150 138Q172 120 200 134Q222 118 244 138Q256 160 243 184Q236 204 216 200Q204 218 196 246Q178 232 170 206Q150 212 138 196Q124 200 112 184Q88 176 96 150Z', [84, 116, 258, 250], [
    ['M104 160Q150 176 232 144', ombre, 8], ['M112 146Q150 134 196 146', clair, 7], ['M150 142Q176 176 196 236', creux, 9], ['M204 138Q206 172 236 190', ombre, 7],
    ['M178 142Q196 176 208 200', clair, 6], ['M122 178Q146 184 164 200', creux, 6], ['M222 134Q236 152 240 172', clair, 5]]);
  const assise = pan('panAssise', 'M70 182Q48 168 28 184Q8 194 14 222Q20 246 4 270Q14 270 22 282Q32 270 38 280Q42 292 50 304Q60 280 54 254Q72 236 64 214Q78 198 70 182Z', [2, 166, 80, 306], [
    ['M20 204Q44 182 68 194', clair, 7], ['M26 208Q44 236 20 276', creux, 8], ['M58 200Q38 240 50 296', ombre, 6], ['M38 202Q28 230 34 270', clair, 5]]);
  c = c.replace('</defs>', defs);
  ecrire('fauteuil-profil-plaid.svg', 300, 340, c + dossier + accoudoir + assise);
}

/* ---------- Table basse ronde en bois et mug fumant, 220 × 220 ---------- */
{
  let c = `<defs><linearGradient id="plateau" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="hsl(28 46% 30%)"/><stop offset=".5" stop-color="hsl(30 50% 44%)"/><stop offset="1" stop-color="hsl(28 46% 30%)"/></linearGradient></defs>`;
  c += `<ellipse cx="110" cy="204" rx="80" ry="12" fill="hsl(0 0% 0% / .22)"/>`;
  // pieds en perspective (#350) : les deux du fond se posent plus haut, plus fins et plus sombres
  c += `<path d="M84 124L79 203M136 124L141 203" stroke="hsl(28 40% 20%)" stroke-width="7" stroke-linecap="round"/>`;
  c += `<path d="M82 168h56" stroke="hsl(28 40% 22%)" stroke-width="4"/>`;
  c += `<path d="M60 128L50 214M160 128L170 214" stroke="hsl(28 46% 28%)" stroke-width="10" stroke-linecap="round"/>`;
  c += `<path d="M56 180h108" stroke="hsl(28 44% 32%)" stroke-width="6"/>`;
  c += `<ellipse cx="110" cy="126" rx="84" ry="22" fill="hsl(28 46% 26%)"/><ellipse cx="110" cy="120" rx="84" ry="22" fill="url(#plateau)"/>`;
  c += `<ellipse cx="110" cy="120" rx="60" ry="14" fill="none" stroke="hsl(30 40% 36% / .6)" stroke-width="2"/>`;
  // mug de céramique ivoire un peu irrégulier (#336) : un écureuil roux en relief qui tient une noisette,
  // sa queue en panache fait l'anse ; deux amanites rouges à pois blancs ; vapeur
  c += `<defs><linearGradient id="ceram" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="hsl(40 30% 82%)"/><stop offset=".4" stop-color="hsl(42 40% 96%)"/><stop offset="1" stop-color="hsl(38 24% 78%)"/></linearGradient>
    <linearGradient id="roux" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(28 78% 58%)"/><stop offset="1" stop-color="hsl(20 70% 34%)"/></linearGradient></defs>`;
  // trois tasses identiques (#351) : une au fond, deux devant
  let m = '';
  m += `<path d="M93 66Q92 60 98 59Q113 57 128 59Q134 60 133 66L131 108Q130 118 120 118L104 118Q95 118 94 108Z" fill="url(#ceram)"/>`;   // corps
  m += `<ellipse cx="113" cy="62" rx="18" ry="4.5" fill="hsl(24 40% 22%)"/><path d="M95 62Q113 56 131 62" stroke="hsl(42 40% 98%)" stroke-width="1.5" fill="none"/>`;
  m += `<path d="M94 72C82 64 76 74 80 84C84 94 92 96 95 104C88 102 80 96 78 88C74 76 82 62 95 66Z" fill="url(#roux)"/><path d="M84 72Q80 82 88 92" stroke="hsl(30 80% 70% / .7)" stroke-width="1.5" fill="none"/>`;   // queue-anse
  m += `<path d="M110 112C104 110 104 100 108 95C107 91 110 88 113 89L114 86L116 89C120 90 121 95 119 98C123 102 122 110 116 112Z" fill="url(#roux)"/>`;   // écureuil
  m += `<circle cx="116" cy="92.5" r=".9" fill="hsl(20 30% 10%)"/><ellipse cx="120" cy="104" rx="2.6" ry="2.2" fill="hsl(28 50% 32%)"/>`;     // œil, noisette
  for (const [x, y] of [[101, 82], [127, 78]]) m += `<path d="M${x - 4} ${y}Q${x} ${y - 6} ${x + 4} ${y}Z" fill="hsl(358 74% 50%)"/><circle cx="${x - 1}" cy="${y - 2.4}" r=".8" fill="#fff"/><circle cx="${x + 1.6}" cy="${y - 1.4}" r=".6" fill="#fff"/><path d="M${x} ${y}v4" stroke="hsl(40 30% 86%)" stroke-width="1.6"/>`;   // amanites
  m += `<path d="M98 70Q97 90 99 110" stroke="hsl(0 0% 100% / .6)" stroke-width="2.5" fill="none"/>`;                                  // reflet émaillé
  c += `<defs><g id="mug">${m}</g></defs>`;
  const tasses = [[112, 113, 0.56], [80, 130, 0.62], [142, 131, 0.62]].map(([x, y, k]) => `<use href="#mug" transform="translate(${x} ${y}) scale(${k}) translate(-113 -118)"/>`);
  ecrire('table-mug.svg', 220, 220, c + tasses.join(''));
  ecrire('table-mug-deux.svg', 220, 220, c + tasses.slice(1).join(''));   // téléphone : deux fauteuils, deux tasses (#380)
  // vapeur diffuse (#340) : volutes larges, floues, qui s'estompent en montant ; image à part (une tasse), pour
  // onduler au-dessus de chacune (#362, .table-vapeur dans styles/univers.css)
  let v = `<defs><filter id="buee" x="-60%" y="-30%" width="220%" height="160%"><feGaussianBlur stdDeviation="3.2"/></filter>
    <linearGradient id="monte" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".7"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>`;
  v += `<g transform="translate(-82 6)" fill="none" stroke="url(#monte)" stroke-linecap="round" filter="url(#buee)"><path d="M104 58q-10 -12 -1 -24t-2 -26" stroke-width="9"/><path d="M120 56q10 -13 1 -25t3 -22" stroke-width="8"/><path d="M112 50q-4 -14 4 -26" stroke-width="6"/></g>`;
  ecrire('vapeur.svg', 60, 70, v);
}

/* ---------- Sapin de Noël décoré, 320 × 440 ; ses LED à part (même cadre) ---------- */
{
  const h = graine(521), W = 320, H = 440, cx = 160, pied = 400, cime = 50;
  let c = `<defs><radialGradient id="rouge" cx=".35" cy=".3" r=".7"><stop offset="0" stop-color="#fff"/><stop offset=".18" stop-color="hsl(2 96% 66%)"/><stop offset=".6" stop-color="hsl(0 90% 44%)"/><stop offset="1" stop-color="hsl(356 80% 24%)"/></radialGradient>
    <radialGradient id="bleu" cx=".35" cy=".3" r=".7"><stop offset="0" stop-color="#fff"/><stop offset=".18" stop-color="hsl(222 90% 70%)"/><stop offset=".6" stop-color="hsl(224 80% 40%)"/><stop offset="1" stop-color="hsl(228 76% 20%)"/></radialGradient>
    <linearGradient id="argent" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="hsl(210 10% 62%)"/><stop offset=".45" stop-color="#fff"/><stop offset="1" stop-color="hsl(210 10% 56%)"/></linearGradient>
    <linearGradient id="pot" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="hsl(4 52% 30%)"/><stop offset=".5" stop-color="hsl(4 56% 42%)"/><stop offset="1" stop-color="hsl(4 52% 28%)"/></linearGradient></defs>`;
  c += `<ellipse cx="${cx}" cy="435" rx="96" ry="5" fill="hsl(0 0% 0% / .3)"/>`;
  c += `<path d="M126 404h68l-8 32h-52z" fill="url(#pot)"/><rect x="121" y="398" width="78" height="9" rx="3" fill="hsl(4 50% 26%)"/>`;
  c += `<path d="M${cx - 2} ${cime + 14}L${cx + 2} ${cime + 14}L${cx + 9} 402H${cx - 9}Z" fill="hsl(24 34% 17%)"/>`;
  // feuillage (#330, #376) : de vraies branches, inégales, qui partent du tronc, ploient et se relèvent au bout ;
  // chacune porte des ramilles garnies d'aiguilles. Des jours restent entre elles. Celles du bas retombent
  // jusqu'au sol, devant le pot, qui se devine à peine. Verts d'épicéa, chauds et inégaux (#401) : au-delà de
  // 125° de teinte, ils tirent sur le bleu et font plastique.
  const larg = (y) => 132 * Math.pow(Math.max(0, (y - cime - 14) / (pied - 20 - cime - 14)), 0.92);
  const aiguilles = (x, y, dx, dy, n, l, teinte) => {          // une ramille : son bois et ses aiguilles, en un tracé par ton
    const N = Math.hypot(dx, dy) || 1, ux = dx / N, uy = dy / N, tons = ['', ''];
    for (let k = 0; k < n; k++) {
      const u = (k + h() * 0.8) / n, cote = k % 2 ? 1 : -1, ouv = 0.55 + h() * 0.55, la = l * (1.1 - u * 0.45) * (0.7 + h() * 0.55);
      const ax = ux * Math.cos(ouv) - cote * uy * Math.sin(ouv), ay = uy * Math.cos(ouv) + cote * ux * Math.sin(ouv);
      tons[h() < 0.42 ? 1 : 0] += `M${f(x + dx * u)} ${f(y + dy * u)}l${f(ax * la)} ${f(ay * la + 0.8)}`;
    }
    const [T, S, L] = teinte;
    return `<path d="M${f(x)} ${f(y)}l${f(dx)} ${f(dy)}" stroke="hsl(30 26% ${f(L * 0.7)}%)" stroke-width="1.3"/>`
      + `<path d="${tons[0]}" stroke="hsl(${f(T)} ${f(S)}% ${f(L)}%)" stroke-width="1.5"/><path d="${tons[1]}" stroke="hsl(${f(T - 16)} ${f(S + 3)}% ${f(L + 9)}%)" stroke-width="1.2"/>`;
  };
  // cote : -1 à 1 (vers la gauche, vers nous, vers la droite) ; ploie : descente du bout ; clair : 0 derrière, 1 devant
  const branche = (y, cote, portee, ploie, clair) => {
    const x0 = cx + cote * 4, x2 = x0 + cote * portee, y2 = y + ploie, xm = x0 + cote * portee * 0.55, ym = y + ploie * (0.25 + h() * 0.2) - 3;
    const teinte = [101 + h() * 21, 22 + h() * 13, 11 + clair * 15 + h() * 7], long = Math.hypot(x2 - x0, y2 - y);
    let b = `<path d="M${f(x0)} ${f(y)}Q${f(xm)} ${f(ym)} ${f(x2)} ${f(y2)}" stroke="hsl(26 30% ${f(12 + clair * 9)}%)" stroke-width="${f(1.4 + long / 55)}"/>`;
    const n = Math.max(4, Math.round(long / 8.5));
    for (let k = 1; k <= n; k++) {
      const u = 0.12 + 0.88 * (k - h() * 0.6) / n, v = 1 - u;
      const x = v * v * x0 + 2 * v * u * xm + u * u * x2, yy = v * v * y + 2 * v * u * ym + u * u * y2;
      let tx = 2 * v * (xm - x0) + 2 * u * (x2 - xm), ty = 2 * v * (ym - y) + 2 * u * (y2 - ym); const N = Math.hypot(tx, ty) || 1; tx /= N; ty /= N;
      const lr = (7 + long * 0.13) * (1.15 - u * 0.55) * (0.65 + h() * 0.7);
      for (const s of [-1, 1]) {
        if (h() < 0.12) continue;                               // une ramille manque par-ci par-là
        const o = 0.5 + h() * 0.5;
        b += aiguilles(x, yy, (tx * Math.cos(o) - s * ty * Math.sin(o)) * lr, (ty * Math.cos(o) + s * tx * Math.sin(o)) * lr * 0.8 + lr * 0.28, Math.round(5 + lr * 0.55), 5.6, teinte);
      }
    }
    return b + aiguilles(x2 - cote * 2, y2, cote * 7 * Math.abs(cote) + (h() - 0.5) * 4, 2 - h() * 4, 9, 6, teinte);
  };
  c += '<g fill="none" stroke-linecap="round">';
  // fond : branches sombres, du bas vers le haut (celles du haut passent devant)
  for (let y = 372; y > cime + 26; y -= 9 + h() * 5) {
    for (const s of [-1, 1]) c += branche(y + h() * 6, s * (0.55 + h() * 0.45), larg(y) * (0.62 + h() * 0.3), 14 + larg(y) * 0.16 + h() * 10, 0);
  }
  // branches basses : elles penchent jusqu'au sol, de chaque côté et devant le pot
  for (const [cote, portee, ploie] of [[-0.9, 118, 62], [0.92, 116, 60], [-0.62, 104, 70], [0.6, 108, 68], [-0.34, 100, 72], [0.36, 96, 74], [-0.12, 90, 70], [0.14, 104, 72], [-0.46, 72, 66], [0.02, 60, 74], [0.46, 76, 64]]) {
    c += branche(352 + h() * 8, cote, portee, ploie, 0.25 + h() * 0.45);
  }
  // devant : étages irréguliers, longueurs et pentes inégales
  for (let y = 350; y > cime + 20; y -= 12 + h() * 9) {
    const w = larg(y), nb = w > 80 ? 7 : w > 40 ? 5 : 3;
    for (let k = 0; k < nb; k++) {
      const cote = Math.max(-1, Math.min(1, -1 + 2 * (k + 0.5) / nb + (h() - 0.5) * 0.35)) || 0.1;
      const portee = w * (0.8 + h() * 0.34), face = 1 - Math.abs(cote);
      c += branche(y + (h() - 0.5) * 12, cote, portee, 10 + portee * (0.14 + face * 0.3) + h() * 12, 0.4 + face * 0.35 + h() * 0.25);
    }
  }
  for (const [s, y] of [[-0.7, 74], [0.75, 78], [0.2, 80], [-0.3, 68]]) c += branche(y, s, 13, 9, 0.8);   // cime
  c += '</g>';
  const largeurA = (y) => larg(y) * 0.8;                        // les décorations tiennent sur les branches, sans dépasser
  // guirlandes dorées en festons, d'un bord à l'autre
  for (const [y0, y1] of [[130, 150], [200, 225], [275, 300], [340, 365]]) {
    const a = largeurA(y0), b = largeurA(y1);
    c += `<path d="M${f(cx - a)} ${y0}Q${cx} ${y1 + 26} ${f(cx + b)} ${y1}" stroke="hsl(44 90% 56%)" stroke-width="6" fill="none" stroke-dasharray="3 2"/>`;
    c += `<path d="M${f(cx - a)} ${y0}Q${cx} ${y1 + 26} ${f(cx + b)} ${y1}" stroke="hsl(48 100% 78% / .8)" stroke-width="2" fill="none"/>`;
  }
  // quelques bouts de branches repassent devant les guirlandes
  c += '<g fill="none" stroke-linecap="round">';
  for (let k = 0; k < 26; k++) { const y = 120 + h() * 235, x = (h() - 0.5) * 1.5 * larg(y); c += `<g transform="translate(${f(x)} 0)">${branche(y, x < 0 ? -0.8 : 0.8, 20 + h() * 14, 9 + h() * 8, 0.8)}</g>`; }
  c += '</g>';
  // boules rouge vif et bleu roi, luisantes
  const boules = [[120, 120], [196, 132], [96, 196], [158, 186], [224, 206], [72, 270], [134, 262], [200, 276], [250, 290], [100, 340], [170, 336], [236, 352], [56, 352], [150, 110]];
  boules.forEach(([bx, y], i) => {
    const x = Math.round(cx + Math.max(-1, Math.min(1, (bx - cx) / larg(y))) * largeurA(y));
    c += `<path d="M${x} ${y - 9}v-5" stroke="hsl(44 70% 50%)" stroke-width="2"/><rect x="${x - 3}" y="${y - 12}" width="6" height="4" fill="hsl(44 70% 58%)"/>`;
    c += `<circle cx="${x}" cy="${y}" r="${i % 3 ? 9 : 11}" fill="url(#${i % 2 ? 'bleu' : 'rouge'})"/>`;
  });
  // flèche argentée au sommet
  c += `<path d="M${cx} 6C${cx + 6} 22 ${cx + 6} 34 ${cx + 4} 44C${cx + 14} 48 ${cx + 14} 62 ${cx} 70C${cx - 14} 62 ${cx - 14} 48 ${cx - 4} 44C${cx - 6} 34 ${cx - 6} 22 ${cx} 6Z" fill="url(#argent)" stroke="hsl(210 10% 46%)" stroke-width="1.2"/>`;
  c += `<circle cx="${cx}" cy="58" r="6" fill="url(#argent)"/><path d="M${cx - 2} 14v24" stroke="#fff" stroke-width="1.5" opacity=".8"/>`;
  ecrire('sapin-noel.svg', W, H, c);
  // LED blanc chaud : petites lueurs le long de lignes en spirale
  let led = `<defs><radialGradient id="lueur"><stop offset="0" stop-color="#fff"/><stop offset=".25" stop-color="hsl(44 100% 88%)"/><stop offset=".55" stop-color="hsl(40 100% 74% / .45)"/><stop offset="1" stop-color="hsl(40 100% 70% / 0)"/></radialGradient></defs>`;
  for (let k = 0; k < 64; k++) {
    const t = k / 64, y = 96 + t * 290, a = largeurA(y) * 0.95, x = cx + Math.sin(t * Math.PI * 9) * a;
    led += `<circle cx="${f(x)}" cy="${f(y + Math.cos(t * Math.PI * 9) * 6)}" r="${f(6 + h() * 3)}" fill="url(#lueur)"/>`;
  }
  ecrire('sapin-noel-led.svg', W, H, led);
}

/* ---------- Cadeau cubique violet luisant, ruban orange vif, 200 × 200 (cube vu de trois quarts) ----------
   Deux petits cadeaux d'autres couleurs, derrière lui (#353) : même dessin, autres teintes */
function dessinCadeau(id, T, o, oc, nd) {
  let c = `<defs><linearGradient id="face${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${T - 2} 70% 58%)"/><stop offset=".5" stop-color="hsl(${T} 64% 42%)"/><stop offset="1" stop-color="hsl(${T + 2} 60% 28%)"/></linearGradient>
    <linearGradient id="cote${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${T} 58% 36%)"/><stop offset="1" stop-color="hsl(${T + 4} 56% 20%)"/></linearGradient>
    <linearGradient id="dessus${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${T - 4} 80% 76%)"/><stop offset="1" stop-color="hsl(${T} 64% 52%)"/></linearGradient></defs>`;
  c += `<ellipse cx="100" cy="194" rx="80" ry="5" fill="hsl(0 0% 0% / .3)"/>`;
  c += `<path d="M30 92L120 92L120 190L30 190Z" fill="url(#face${id})"/>`;
  c += `<path d="M120 92L172 66L172 160L120 190Z" fill="url(#cote${id})"/>`;
  c += `<path d="M30 92L82 66L172 66L120 92Z" fill="url(#dessus${id})"/>`;
  c += `<path d="M42 100L52 100L42 170Z" fill="hsl(0 0% 100% / .35)"/><path d="M60 78L110 78L96 86L46 86Z" fill="hsl(0 0% 100% / .4)"/>`;   // reflets (luisant)
  c += `<path d="M75 92V190M146 79V175" stroke="${o}" stroke-width="12"/><path d="M75 92L127 66M56 79L146 79" stroke="${o}" stroke-width="10"/>`;   // ruban croisé : face, côté, dessus
  c += `<path d="M71 92V190" stroke="${oc}" stroke-width="3"/>`;
  // nœud
  c += `<path transform="translate(1 7)" d="M100 72C80 50 60 52 66 66C70 76 90 76 100 72Z" fill="${o}"/><path transform="translate(1 7)" d="M100 72C120 48 144 52 136 68C130 78 110 76 100 72Z" fill="${o}"/>`;
  c += `<path d="M101 79C92 92 86 106 82 116M101 79C112 92 118 104 124 110" stroke="${o}" stroke-width="7" fill="none"/>`;
  c += `<ellipse cx="101" cy="79" rx="9" ry="7" fill="${nd}"/><path d="M76 60C80 56 88 60 90 66M124 58C120 56 112 60 110 66" stroke="${oc}" stroke-width="2.5" fill="none"/>`;
  return c;
}
ecrire('cadeau.svg', 200, 200, dessinCadeau('', 278, 'hsl(26 100% 54%)', 'hsl(30 100% 66%)', 'hsl(22 100% 46%)'));
// derrière : un vert sapin à ruban doré (à gauche), un bleu nuit à ruban argenté (à droite), plus petits
ecrire('cadeaux-petits.svg', 280, 200,
  `<g transform="translate(0 60) scale(.7)">${dessinCadeau('V', 150, 'hsl(44 86% 56%)', 'hsl(48 96% 74%)', 'hsl(40 80% 44%)')}</g>`
  + `<g transform="translate(130 74) scale(.63)">${dessinCadeau('B', 218, 'hsl(210 10% 82%)', 'hsl(0 0% 98%)', 'hsl(210 8% 64%)')}</g>`);


/* ---------- Porte de pièce (#336, #461), 180 × 400 : un seul panneau dans le chêne du parquet de la salle commune ----------
   Mêmes teintes, même fil, mêmes flammes que les lattes, sans joint ; chambranle du même chêne, plus sombre. */
{
  const W = 180, H = 400, M = 13, hp = graine(563), veine = 'hsl(29 40% 38%';
  const alea = (a, b) => a + hp() * (b - a);
  let c = `<defs><linearGradient id="chene" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="hsl(32 45% 53%)"/><stop offset=".3" stop-color="hsl(34 48% 59%)"/><stop offset=".62" stop-color="hsl(33 47% 57%)"/><stop offset="1" stop-color="hsl(31 44% 51%)"/></linearGradient>
    <clipPath id="vantail"><rect x="${M}" y="${M}" width="${W - 2 * M}" height="${H - M}"/></clipPath></defs>`;
  c += `<rect width="${W}" height="${H}" fill="hsl(29 42% 38%)"/>`;                                     // chambranle
  for (let k = 0; k < 14; k++) { const x = (k % 2 ? W - M : 0) + alea(1.5, M - 1.5); c += `<path d="M${f(x)} 0V${H}" stroke="hsl(27 42% 26% / .4)" stroke-width="${f(alea(0.5, 1.2))}"/>`; }
  c += `<g clip-path="url(#vantail)"><rect x="${M}" y="${M}" width="${W - 2 * M}" height="${H}" fill="url(#chene)"/>`;
  // flammes : ogives très allongées, emboîtées, larges sur ce panneau d'une seule pièce ; une seconde série naît plus bas
  for (const [cx, haut, nb, pas] of [[84, 24, 11, 5.6], [98, 236, 6, 4.4]]) for (let k = nb; k > 0; k--) {
    const e = 2 + k * pas * alea(0.92, 1.08), h0 = haut + (nb - k) * alea(17, 23), bas = H + 60;
    c += `<path d="M${f(cx - e * 1.12)} ${bas}C${f(cx - e)} ${f(h0 + 130)} ${f(cx - e * 0.72)} ${f(h0)} ${cx} ${f(h0)}S${f(cx + e)} ${f(h0 + 130)} ${f(cx + e * 1.12)} ${bas}" fill="none" stroke="${veine} / ${(0.28 + hp() * 0.22).toFixed(2)})" stroke-width="${f(alea(0.8, 1.9))}"/>`;
  }
  for (let k = 0; k < 90; k++) {                                          // fil du bois et pores, serrés vers les rives
    const u = hp() < 0.72 ? (hp() < 0.5 ? hp() * 0.26 : 0.74 + hp() * 0.26) : hp(), x = M + (W - 2 * M) * u, a = alea(M, H), b = a + alea(24, 150);
    c += `<path d="M${f(x)} ${f(a)}Q${f(x + alea(-2, 2))} ${f((a + b) / 2)} ${f(x + alea(-1, 1))} ${f(b)}" stroke="${veine} / ${(0.2 + hp() * 0.3).toFixed(2)})" stroke-width="${f(alea(0.5, 1.3))}" fill="none"/>`;
  }
  c += `<ellipse cx="50" cy="292" rx="3.4" ry="6" fill="hsl(24 42% 34% / .7)" stroke="${veine} / .5)" stroke-width="3"/></g>`;   // nœud
  c += `<path d="M${M + 1} ${H}V${M + 1}H${W - M - 1}V${H}" stroke="hsl(26 42% 22% / .75)" stroke-width="2.4" fill="none"/><path d="M${M + 3.4} ${H}V${M + 3.4}H${W - M - 3}" stroke="hsl(40 62% 80% / .55)" stroke-width="1.4" fill="none"/>`;   // jeu sombre et arête claire
  c += `<rect x="${W - 38}" y="196" width="12" height="34" rx="4" fill="hsl(40 40% 30%)"/><circle cx="${W - 32}" cy="208" r="7.4" fill="hsl(42 66% 50%)" stroke="hsl(36 60% 30%)" stroke-width="1"/><circle cx="${W - 34}" cy="206" r="2.5" fill="hsl(46 90% 86%)"/>`;   // poignée en laiton
  c += `<rect x="${M}" y="${H - 5}" width="${W - 2 * M}" height="5" fill="hsl(0 0% 0% / .22)"/>`;
  ecrire('porte-piece.svg', W, H, c);
}

/* ---------- Cheminée maçonnée (#340), 300 × 600 : souche de briques d'argile irrégulières aux joints crème,
   manteau, insert noir à porte vitrée ; le feu est un calque à part (cheminee-feu), qui vacille ---------- */
{
  const W = 300, H = 600, hb = graine(571);
  let c = `<defs><filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="3" seed="13"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .32 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>
    <filter id="mortier"><feTurbulence type="fractalNoise" baseFrequency="1.6" numOctaves="2" seed="17"/><feColorMatrix values="0 0 0 0 .92  0 0 0 0 .88  0 0 0 0 .78  0 0 0 .5 .5"/></filter>
    <linearGradient id="vitre" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(200 30% 90% / .22)"/><stop offset=".35" stop-color="hsl(200 30% 90% / 0)"/><stop offset=".6" stop-color="hsl(200 30% 90% / .12)"/><stop offset="1" stop-color="hsl(200 30% 90% / 0)"/></linearGradient>
    <clipPath id="souche"><path d="M40 0H260V250L282 262V600H18V262L40 250Z"/></clipPath></defs>`;
  c += `<path d="M40 0H260V250L282 262V600H18V262L40 250Z" fill="hsl(40 34% 84%)"/><rect width="${W}" height="${H}" filter="url(#mortier)" clip-path="url(#souche)" opacity=".55"/>`;
  // briques : rangs de 22 px, demi-brique décalée un rang sur deux ; coins un peu cabossés, teintes d'argile variées
  let b = '';
  for (let r = 0, y = 2; y < H; r++, y += 22) {
    const x0 = y < 256 ? 40 : 18, x1 = y < 256 ? 260 : 282;
    for (let x = x0 - (r % 2 ? 28 : 0); x < x1; x += 56) {
      const a = Math.max(x0, x + 2.5), z = Math.min(x1, x + 53.5); if (z - a < 6) continue;
      const j = () => (hb() - 0.5) * 2.2, t = 8 + hb() * 14, l = 30 + hb() * 16, sat = 38 + hb() * 20;
      b += `<path d="M${f(a + j())} ${f(y + 1 + j() * 0.5)}L${f(z + j())} ${f(y + 1 + j() * 0.5)}L${f(z + j())} ${f(y + 19.5 + j() * 0.5)}L${f(a + j())} ${f(y + 19.5 + j() * 0.5)}Z" fill="hsl(${f(t)} ${f(sat)}% ${f(l)}%)"/>`;
      if (hb() < 0.35) b += `<ellipse cx="${f(a + hb() * (z - a))}" cy="${f(y + 6 + hb() * 10)}" rx="${f(4 + hb() * 8)}" ry="${f(2 + hb() * 3)}" fill="hsl(${f(t - 4)} 40% ${f(l - 10)}% / .5)"/>`;   // brique flammée
      if (hb() < 0.25) b += `<path d="M${f(a + 2)} ${f(y + 3)}h${f((z - a) * 0.6)}" stroke="hsl(${f(t + 6)} 50% ${f(l + 14)}% / .45)" stroke-width="1.4"/>`;
    }
  }
  c += `<g clip-path="url(#souche)">${b}<rect width="${W}" height="${H}" filter="url(#grain)"/></g>`;
  c += `<path d="M40 0H260V250L282 262V600H18V262L40 250Z" fill="none" stroke="hsl(20 30% 20% / .35)" stroke-width="2"/>`;
  ecrire('souche.svg', 216, 220, `<g transform="translate(-42 -2)">${c}</g>`);   // briques seules, pour la souche du toit (#368)
  // manteau en bois et son ombre
  c += `<rect x="8" y="318" width="284" height="18" rx="2" fill="hsl(28 44% 30%)"/><rect x="8" y="318" width="284" height="4" fill="hsl(32 50% 46%)"/><rect x="18" y="336" width="264" height="8" fill="hsl(0 0% 0% / .25)"/>`;
  // insert : cadre noir, âtre sombre (le feu se pose dessus), vitre et poignée
  c += `<rect x="58" y="388" width="184" height="176" rx="6" fill="hsl(220 6% 12%)"/><rect x="70" y="400" width="160" height="140" rx="3" fill="hsl(14 30% 7%)"/>`;
  ecrire('cheminee.svg', W, H, c);
  let v = `<defs><linearGradient id="vitre" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(200 30% 92% / .28)"/><stop offset=".35" stop-color="hsl(200 30% 92% / 0)"/><stop offset=".62" stop-color="hsl(200 30% 92% / .14)"/><stop offset="1" stop-color="hsl(200 30% 92% / 0)"/></linearGradient></defs>`;
  v += `<rect x="70" y="400" width="160" height="140" rx="3" fill="url(#vitre)"/><rect x="66" y="396" width="168" height="148" rx="4" fill="none" stroke="hsl(220 6% 18%)" stroke-width="7"/>`;
  v += `<rect x="236" y="440" width="7" height="44" rx="3" fill="hsl(220 6% 26%)"/><rect x="58" y="546" width="184" height="14" fill="hsl(220 6% 9%)"/>`;
  for (const x of [82, 120, 158, 196]) v += `<rect x="${x}" y="549" width="22" height="6" rx="2" fill="hsl(220 6% 4%)"/>`;    // grille d'air
  ecrire('cheminee-vitre.svg', W, H, v);
  // feu diffus : braises, bûches, flammes floues orange et jaunes, lueur sur la vitre (même cadre 300 × 600)
  let feu = `<defs><filter id="flou" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="7"/></filter><filter id="flou2" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3"/></filter>
    <radialGradient id="lueur" cx=".5" cy=".85" r=".7"><stop offset="0" stop-color="hsl(36 100% 62% / .9)"/><stop offset=".5" stop-color="hsl(18 96% 44% / .45)"/><stop offset="1" stop-color="hsl(10 90% 20% / 0)"/></radialGradient></defs>`;
  feu += `<rect x="70" y="400" width="160" height="140" fill="url(#lueur)"/>`;
  feu += `<g filter="url(#flou)"><ellipse cx="128" cy="500" rx="26" ry="42" fill="hsl(28 100% 54%)"/><ellipse cx="170" cy="506" rx="22" ry="34" fill="hsl(22 100% 50%)"/><ellipse cx="148" cy="486" rx="16" ry="44" fill="hsl(44 100% 66%)"/></g>`;
  feu += `<g filter="url(#flou2)"><path d="M136 528C126 504 140 486 138 462C152 484 160 500 156 528Z" fill="hsl(48 100% 76%)"/><path d="M164 528C160 510 170 498 172 482C182 500 184 514 178 528Z" fill="hsl(40 100% 68%)"/></g>`;
  feu += `<rect x="96" y="522" width="108" height="12" rx="6" fill="hsl(20 30% 14%)" transform="rotate(-5 150 528)"/><rect x="100" y="526" width="100" height="11" rx="5" fill="hsl(24 34% 18%)" transform="rotate(7 150 530)"/>`;
  feu += `<g filter="url(#flou2)"><ellipse cx="150" cy="536" rx="56" ry="6" fill="hsl(14 100% 46%)"/></g>`;
  ecrire('cheminee-feu.svg', W, H, feu);
}

/* ----- Fenêtres (#372) : cadres de bois à vitres transparentes (le paysage de saison passe derrière, en CSS)
   et œil-de-bœuf du grenier ----- */
{
  const defs = `<defs><linearGradient id="bois" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(31 48% 52%)"/><stop offset=".55" stop-color="hsl(28 46% 42%)"/><stop offset="1" stop-color="hsl(25 46% 33%)"/></linearGradient>
    <linearGradient id="reflet" x1="0" y1="0" x2="1" y2="1"><stop offset=".12" stop-color="#fff" stop-opacity=".2"/><stop offset=".3" stop-color="#fff" stop-opacity=".03"/><stop offset=".48" stop-color="#fff" stop-opacity=".13"/><stop offset=".62" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>`;
  // cadre plein percé de vitres : un seul tracé en remplissage « evenodd »
  const vantail = (x, y, l, h, nx, ny, bord, petit) => {
    const lv = (l - 2 * bord - (nx - 1) * petit) / nx, hv = (h - 2 * bord - (ny - 1) * petit) / ny;
    let d = `M${x} ${y}h${l}v${h}h${-l}Z`, liseres = '';
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const vx = x + bord + i * (lv + petit), vy = y + bord + j * (hv + petit);
      d += `M${f(vx)} ${f(vy)}v${f(hv)}h${f(lv)}v${f(-hv)}Z`;
      liseres += `<path d="M${f(vx)} ${f(vy + hv)}V${f(vy)}H${f(vx + lv)}" fill="none" stroke="hsl(24 44% 20% / .75)" stroke-width="2.4"/><path d="M${f(vx + lv)} ${f(vy)}V${f(vy + hv)}H${f(vx)}" fill="none" stroke="hsl(36 58% 68% / .7)" stroke-width="1.8"/>`;
    }
    return `<path d="${d}" fill="url(#bois)" fill-rule="evenodd"/>${liseres}`;
  };
  const cadre = (L, H) => `<rect x="1.5" y="1.5" width="${L - 3}" height="${H - 3}" fill="none" stroke="hsl(24 44% 22%)" stroke-width="3"/><path d="M4 ${H - 4}V4H${L - 4}" fill="none" stroke="hsl(36 58% 66% / .7)" stroke-width="2"/>`;
  // une fenêtre simple, à quatre carreaux, pour les murs de rondins
  ecrire('fenetre.svg', 160, 200, `${defs}<rect x="10" y="10" width="140" height="180" fill="url(#reflet)"/>${vantail(0, 0, 160, 200, 2, 2, 17, 9)}${cadre(160, 200)}`);
  // œil-de-bœuf : couronne de bois et croisillon
  ecrire('oeil-de-boeuf.svg', 200, 200, `${defs}<circle cx="100" cy="100" r="82" fill="url(#reflet)"/><path d="M96 20h8v160h-8zM20 96h160v8H20z" fill="hsl(27 46% 38%)"/><path d="M96 20v160M20 96h160" stroke="hsl(36 58% 66% / .6)" stroke-width="1.6"/>
    <circle cx="100" cy="100" r="88" fill="none" stroke="url(#bois)" stroke-width="22"/><circle cx="100" cy="100" r="98" fill="none" stroke="hsl(24 44% 22%)" stroke-width="3"/><circle cx="100" cy="100" r="77" fill="none" stroke="hsl(24 44% 20% / .8)" stroke-width="2.4"/><circle cx="100" cy="100" r="93" fill="none" stroke="hsl(36 58% 66% / .5)" stroke-width="1.8"/>
    ${[...Array(8)].map((_, i) => `<path d="M100 1.5V22" transform="rotate(${22.5 + i * 45} 100 100)" stroke="hsl(24 44% 24% / .7)" stroke-width="1.8"/>`).join('')}`);
}

/* ----- Voilages (#383) : deux pans de voile blanc cassé, translucides, pendus à une tringle par des anneaux -----
   Chaque pli est une bande entre deux lignes ondulées : claire là où le tissu avance, plus dense et ombrée là
   où il rentre ; entre deux anneaux, le haut du voile s'affaisse un peu, et l'ourlet suit les plis. */
{
  const L = 220, H = 250, haut = 24, bas = 240, hv = graine(383);
  const plis = 7, pas = 6;                                     // plis par pan, segments par ligne de pli
  let c = `<defs><linearGradient id="pli"><stop offset="0" stop-color="hsl(34 22% 58%)" stop-opacity=".92"/><stop offset=".3" stop-color="hsl(42 46% 90%)" stop-opacity=".76"/><stop offset=".58" stop-color="hsl(44 70% 97%)" stop-opacity=".64"/><stop offset=".85" stop-color="hsl(42 40% 88%)" stop-opacity=".74"/><stop offset="1" stop-color="hsl(34 22% 60%)" stop-opacity=".92"/></linearGradient>
    <linearGradient id="laiton" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="hsl(42 60% 72%)"/><stop offset=".5" stop-color="hsl(36 50% 48%)"/><stop offset="1" stop-color="hsl(30 48% 28%)"/></linearGradient></defs>`;
  let anneaux = '';
  for (const [x0, x1, b0, b1] of [[14, 105, 8, 101], [115, 206, 119, 212]]) {        // haut du pan, puis son ourlet
    const lignes = [], phase0 = hv() * 6;
    for (let i = 0; i <= plis; i++) {
      const xh = x0 + ((x1 - x0) * i) / plis, xb = b0 + ((b1 - b0) * i) / plis + (i % plis ? (hv() - 0.5) * 9 : 0);
      const phase = phase0 + i * 0.55 + hv() * 0.5, ampleur = 2.6 + hv() * 2.2;   // plis voisins : ils ondulent presque ensemble
      lignes.push(Array.from({ length: pas + 1 }, (_, k) => {
        const t = k / pas;
        return [xh + (xb - xh) * t + Math.sin(phase + t * 5) * ampleur * t, haut + (bas - haut) * t + (k === pas ? (hv() - 0.5) * 4 : 0)];
      }));
      anneaux += `<ellipse cx="${f(xh)}" cy="17" rx="3.6" ry="7" fill="none" stroke="url(#laiton)" stroke-width="1.8"/>`;
    }
    const courbe = (pts) => pts.slice(1).map(([x, y], k) => {                       // d'un point au suivant, sans angle
      const [px, py] = pts[k], my = (py + y) / 2;
      return `C${f(px)} ${f(my)} ${f(x)} ${f(my)} ${f(x)} ${f(y)}`;
    }).join('');
    for (let i = 0; i < plis; i++) {
      const a = lignes[i], b = lignes[i + 1], [ax, ay] = a[pas], [bx, by] = b[pas], m = (a[0][0] + b[0][0]) / 2;
      c += `<path d="M${f(a[0][0])} ${haut}${courbe(a)}Q${f((ax + bx) / 2)} ${f((ay + by) / 2 + 7)} ${f(bx)} ${f(by)}${courbe([...b].reverse())}Q${f(m)} ${haut + 7} ${f(a[0][0])} ${haut}Z" fill="url(#pli)"/>`;
      c += `<path d="M${f(ax)} ${f(ay - 6)}Q${f((ax + bx) / 2)} ${f((ay + by) / 2 + 1)} ${f(bx)} ${f(by - 6)}" fill="none" stroke="hsl(40 40% 97% / .5)" stroke-width="1.4"/>`;   // ourlet
    }
  }
  const tringle = `<rect x="6" y="10" width="208" height="5" rx="2.5" fill="url(#laiton)"/><circle cx="6" cy="12.5" r="5.5" fill="url(#laiton)"/><circle cx="214" cy="12.5" r="5.5" fill="url(#laiton)"/>`;
  ecrire('voilage.svg', L, H, c + tringle + anneaux);

  // Le même, vu par la tranche (#391), 64 × 250, mur à gauche : le support sort du mur, la tringle est vue en bout, et le
  // voile ondule de part et d'autre d'elle ; plusieurs tranches, l'une derrière l'autre, donnent son épaisseur au drapé
  const profil = (phase, support) => {
    let p = `<defs><linearGradient id="tranche"><stop offset="0" stop-color="hsl(34 20% 58%)" stop-opacity=".9"/><stop offset=".3" stop-color="hsl(42 44% 90%)" stop-opacity=".84"/><stop offset=".5" stop-color="hsl(38 24% 76%)" stop-opacity=".84"/><stop offset=".72" stop-color="hsl(44 70% 97%)" stop-opacity=".82"/><stop offset="1" stop-color="hsl(36 24% 70%)" stop-opacity=".9"/></linearGradient>
      <radialGradient id="boule" cx=".36" cy=".32" r=".75"><stop offset="0" stop-color="hsl(44 80% 84%)"/><stop offset=".5" stop-color="hsl(36 52% 50%)"/><stop offset="1" stop-color="hsl(28 48% 26%)"/></radialGradient></defs>`;
    const bord = (x, sens, a) => Array.from({ length: 9 }, (_, k) => {
      const t = k / 8;
      return [x + sens * (5 + 9 * Math.min(1, t * 2.4) + 3 * t) + Math.sin(phase + a + t * 7) * 3.4 * t, 25 + 214 * t + (k === 8 ? sens * 2 : 0)];
    });
    const lisse = (pts) => pts.slice(1).map(([x, y], k) => { const [px, py] = pts[k], m = (py + y) / 2; return `C${f(px)} ${f(m)} ${f(x)} ${f(m)} ${f(x)} ${f(y)}`; }).join('');
    const g = bord(36, -1, 0), d = bord(36, 1, 1.3), [gx, gy] = g[8], [dx, dy] = d[8];
    p += `<path d="M${f(g[0][0])} 25${lisse(g)}Q${f(gx + (dx - gx) * 0.25)} ${f(gy + 9)} ${f((gx + dx) / 2)} ${f(gy)}T${f(dx)} ${f(dy)}${lisse([...d].reverse())}Q36 18 ${f(g[0][0])} 25Z" fill="url(#tranche)"/>`;
    for (const [q, ton] of [[0.3, 'hsl(34 22% 52% / .5)'], [0.52, 'hsl(44 60% 99% / .7)'], [0.74, 'hsl(34 22% 52% / .45)']]) {   // creux et arêtes des plis
      const pts = g.map(([x, y], k) => [x + (d[k][0] - x) * q + Math.sin(phase * 2 + k * 0.7 + q * 9) * 1.4, y - (k === 8 ? 3 : 0)]);
      p += `<path d="M${f(pts[0][0])} ${f(pts[0][1])}${lisse(pts)}" fill="none" stroke="${ton}" stroke-width="2.4" stroke-linecap="round"/>`;
    }
    if (support) p += `<path d="M0 6h5v18h-5Z" fill="hsl(30 46% 30%)"/><path d="M4 15H34" stroke="hsl(34 50% 44%)" stroke-width="4"/>`;
    p += `<ellipse cx="36" cy="17" rx="5.5" ry="8" fill="none" stroke="hsl(36 50% 48%)" stroke-width="2.4"/>`;
    if (support) p += `<circle cx="36" cy="13" r="7.5" fill="url(#boule)"/>`;
    return p;
  };
  ecrire('voilage-bout.svg', 64, 250, profil(0.4, true));
  ecrire('voilage-pli.svg', 64, 250, profil(2.6, false));
}

/* ----- Parquet de la salle commune (#387, #395) : lattes de chêne massif, teinte moyenne, 800 × 200, se répète en largeur -----
   Lattes dans le sens de la profondeur ; chacune a sa teinte, un fil serré sur les bords, des veines en flammes
   au milieu, parfois un nœud ; les joints de bout sont décalés d'une latte à l'autre. */
{
  const W = 800, H = 200, lattes = 16, l = W / lattes, hc = graine(907);
  let c = '';
  for (let i = 0; i < lattes; i++) {
    const x = i * l, coupe = i % 2 ? 36 + ((i * 83) % 130) : 0;                       // joint de bout, une latte sur deux
    c += `<clipPath id="latte${i}"><path d="M${f(x)} 0h${l}v${H}h${-l}Z"/></clipPath><clipPath id="bout${i}"><path d="M${f(x)} 0h${l}v${coupe}h${-l}Z"/></clipPath><g clip-path="url(#latte${i})">`;
    for (const [y0, y1] of coupe ? [[coupe, H], [0, coupe]] : [[0, H]]) {
      if (y0 === 0 && coupe) c += `<g clip-path="url(#bout${i})">`;
      const t = 31 + hc() * 5, sat = 42 + hc() * 10, lum = 54 + hc() * 8, veine = `hsl(${f(t - 4)} 40% ${f(lum - 20)}%`;
      c += `<rect x="${f(x)}" y="${y0}" width="${l}" height="${y1 - y0}" fill="hsl(${f(t)} ${f(sat)}% ${f(lum)}%)"/>`;
      const cx = x + l * (0.38 + hc() * 0.24), haut = y0 - 60 + hc() * 60, pente = (hc() - 0.5) * 6;
      for (let k = 1; k < 7; k++) {                                        // flammes : ogives très allongées, emboîtées, au bout arrondi
        const e = 1.5 + k * (2.2 + hc() * 0.8), h0 = haut + (8 - k) * (20 + hc() * 5), bas = y1 + 40;
        c += `<path d="M${f(cx - e * 1.15 + pente)} ${f(bas)}C${f(cx - e)} ${f(h0 + 90)} ${f(cx - e * 0.75)} ${f(h0)} ${f(cx)} ${f(h0)}S${f(cx + e)} ${f(h0 + 90)} ${f(cx + e * 1.15 + pente)} ${f(bas)}" fill="none" stroke="${veine} / ${f(0.2 + hc() * 0.2)})" stroke-width="${f(0.6 + hc() * 1)}"/>`;
      }
      for (let k = 0; k < 15; k++) {                                       // fil du bois et pores
        const bord = hc() < 0.7 ? (hc() < 0.5 ? hc() * 0.3 : 0.7 + hc() * 0.3) : hc(), px = x + l * bord, a = y0 + hc() * (y1 - y0), b = Math.min(y1, a + 14 + hc() * 90);
        c += `<path d="M${f(px)} ${f(a)}Q${f(px + (hc() - 0.5) * 4)} ${f((a + b) / 2)} ${f(px + (hc() - 0.5) * 2)} ${f(b)}" stroke="${veine} / ${f(0.2 + hc() * 0.35)})" stroke-width="${f(0.5 + hc() * 0.8)}" fill="none"/>`;
      }
      if (hc() < 0.18) c += `<ellipse cx="${f(x + l * (0.24 + hc() * 0.52))}" cy="${f(y0 + (y1 - y0) * (0.3 + hc() * 0.4))}" rx="2.4" ry="4.2" fill="hsl(24 42% 34% / .7)" stroke="${veine} / .5)" stroke-width="2.4"/>`;   // nœud
      if (y0 === 0 && coupe) c += '</g>';
    }
    if (!coupe) c += '</g>'; else c += `<path d="M${f(x)} ${coupe}h${l}" stroke="hsl(26 40% 28% / .8)" stroke-width="1.6"/></g>`;
    c += `<path d="M${f(x + 0.9)} 0v${H}" stroke="hsl(26 40% 26% / .8)" stroke-width="1.5"/><path d="M${f(x + 2.2)} 0v${H}" stroke="hsl(40 60% 80% / .4)" stroke-width="0.9"/>`;   // rainure et arête claire
  }
  ecrire('parquet-chene.svg', W, H, c);
}

/* ---------- Poinsettia du rebord de cheminée (#399), 120 × 130 : petit pot de terre cuite, feuilles vert
   foncé dentées en dessous, trois étoiles de bractées rouge vif nervurées, cyathes jaunes au cœur ---------- */
{
  const W = 120, H = 130, hp = graine(2512);
  // une feuille ou une bractée : limbe pointu un peu denté, moitié à l'ombre, nervures
  const limbe = (x, y, l, larg, angle, [t, s, lum]) => {
    const c = (dl, a = 1) => `hsl(${t} ${s}% ${f(lum + dl)}% / ${a})`, k = larg / 2;
    const bord = (d) => `C${f(l * 0.16)} ${f(-k * 0.9 * d)} ${f(l * 0.3)} ${f(-k * 1.15 * d)} ${f(l * 0.44)} ${f(-k * d)}L${f(l * 0.5)} ${f(-k * 1.12 * d)}C${f(l * 0.66)} ${f(-k * 0.75 * d)} ${f(l * 0.84)} ${f(-k * 0.3 * d)} ${f(l)} 0`;
    let n = '';
    for (const u of [0.22, 0.4, 0.58, 0.74]) for (const d of [-1, 1]) n += `M${f(l * u)} 0L${f(l * (u + 0.13))} ${f(d * k * 0.72 * (1 - u * 0.6))}`;
    return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(angle)})"><path d="M0 0${bord(1)}M0 0${bord(-1)}" fill="${c(0)}" stroke="${c(-17)}" stroke-width=".9" stroke-linejoin="round"/><path d="M0 0${bord(-1)}Z" fill="${c(-9, 0.55)}"/><path d="M1 0H${f(l * 0.94)}" stroke="${c(16, 0.9)}" stroke-width="1"/><path d="${n}" stroke="${c(13, 0.6)}" stroke-width=".55" fill="none"/></g>`;
  };
  let p = `<defs><linearGradient id="terre"><stop offset="0" stop-color="hsl(16 48% 32%)"/><stop offset=".35" stop-color="hsl(18 56% 55%)"/><stop offset="1" stop-color="hsl(14 50% 27%)"/></linearGradient></defs>`;
  p += `<ellipse cx="60" cy="127" rx="25" ry="2.6" fill="hsl(20 40% 8% / .45)"/><path d="M40 98H80L75 127H45Z" fill="url(#terre)"/><rect x="37" y="92" width="46" height="9" rx="2" fill="url(#terre)" stroke="hsl(14 46% 24%)" stroke-width=".7"/><path d="M40 102H80" stroke="hsl(14 50% 18% / .6)" stroke-width="2"/>`;
  const vert = () => [138 + hp() * 14, 50, 17 + hp() * 7].map(Math.round), rouge = (l) => [Math.round(354 + hp() * 6), 88, Math.round(l + hp() * 6)];
  // feuillage, en couronne tombante autour du pot
  for (const [x, y, l, a] of [[60, 58, 40, 90], [50, 66, 36, 110], [70, 66, 36, 70], [56, 84, 42, 158], [64, 84, 42, 22], [52, 80, 46, 184], [68, 80, 46, -4], [54, 88, 32, 128], [66, 88, 32, 52], [60, 88, 26, 92], [50, 70, 44, 206], [70, 70, 44, -28], [52, 58, 42, 232], [68, 58, 42, -54], [60, 54, 44, 270]])
    p += limbe(x, y, l, l * 0.5, a + (hp() - 0.5) * 10, vert());
  // trois fleurs : bractées extérieures larges, puis intérieures plus claires, puis cyathes
  for (const [x, y, r, e] of [[36, 62, 29, 0.86], [84, 61, 29, 0.86], [60, 42, 35, 0.9]]) {
    let g = '';
    const tour = hp() * 60;
    for (const [n, l, lum, dec] of [[7, r, 38, 0], [6, r * 0.72, 46, 26], [4, r * 0.42, 51, 10]])
      for (let i = 0; i < n; i++) g += limbe(0, 0, l * (0.9 + hp() * 0.16), l * 0.47, tour + dec + (i * 360) / n + (hp() - 0.5) * 12, rouge(lum));
    for (let i = 0; i < 6; i++) { const a = i * 1.05, d = i ? 2.7 : 0; g += `<circle cx="${f(Math.cos(a) * d)}" cy="${f(Math.sin(a) * d)}" r="1.7" fill="hsl(50 92% 56%)" stroke="hsl(84 56% 30%)" stroke-width=".6"/>`; }
    p += `<g transform="translate(${x} ${y}) scale(1 ${e})">${g}</g>`;
  }
  ecrire('poinsettia.svg', W, H, p);
}
