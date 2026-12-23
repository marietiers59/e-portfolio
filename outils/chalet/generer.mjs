#!/usr/bin/env node
/* =====================================================================
   generer.mjs — textures du chalet enneigé de « Mon univers » (#255)
   ---------------------------------------------------------------------
   Écrit dans medias/univers/ :
     rondins.svg     4 rondins de bois résineux empilés (motif répété)
     bouts.svg       bouts de rondins sciés, empilés (angles du chalet)
     cotes.svg       côtés de ces mêmes rondins, en bande étroite (côtés de la façade, #285)
     lauzes.svg      lauzes de pierre en rangs décalés (motif répété)
     neige-toit.svg  neige accumulée, bord supérieur bosselé (motif répété)
     paysage.svg     montagnes, conifères épars et sol enneigé, ciel transparent :
                     paysage provisoire, remplacé par l'image IA quand elle arrive
     paysage-nuit.svg le même, sous la lumière des étoiles (thème sombre, #259)
     rondins-nuit.svg, bouts-nuit.svg  versions du soir, précalculées : plus de voile ni de masque
                     à recalculer sur le téléphone (#275)
     arbre-<essence>.svg (+ -nuit)  conifère enneigé isolé, planté en 3D autour du chalet (#275) :
                     épicéa, sapin pectiné, pin sylvestre (#295)
     neige-toit-nuit.svg  neige du toit sous les étoiles, précalculée (#275)
   Ensuite : node outils/chalet/matricer.mjs (WebP utilisés par la page, #277).
   Tirage au hasard à graine fixe : relancer redonne exactement les mêmes fichiers.
     node outils/chalet/generer.mjs
   ===================================================================== */
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SORTIE = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'medias', 'univers');
mkdirSync(SORTIE, { recursive: true });

/** Hasard reproductible (mulberry32). */
function graine(n) {
  return () => {
    n |= 0; n = (n + 0x6d2b79f5) | 0;
    let t = Math.imul(n ^ (n >>> 15), 1 | n);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const f = (n) => (Math.round(n * 10) / 10).toString();
// Soir : bois assombri et bleui, comme sous l'ancien voile hsl(228 45% 8% / 0.42) (#275)
const FILTRE_SOIR = '<filter id="soir" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values=".58 0 0 0 .018  0 .58 0 0 .025  0 0 .58 0 .049  0 0 0 1 0"/></filter>';
const deSoir = (svg) => svg.replace(/(<svg[^>]*>)([\s\S]*)<\/svg>/, (m, debut, corps) => `${debut}${FILTRE_SOIR}<g filter="url(#soir)">${corps}</g></svg>`);
const ecrire = (nom, svg) => {
  writeFileSync(join(SORTIE, nom), svg.replace(/\n\s*/g, '\n').trim() + '\n');
  console.log(`medias/univers/${nom}`);
};

/* ---------- 1. Rondins de résineux, larges, veinés et vernis (#312) : 4 rondins de 24, motif 480 × 96 ----------
   Ombrage de cylindre, fil du bois en bruit étiré (raccordé d'un bord à l'autre), veines, nœuds, poches
   de résine, et le reflet du vernis : une bande claire et fine au tiers supérieur. */
{
  const h = graine(11);
  const L = 480, R = 24;
  let defs = `<filter id="fil" filterUnits="userSpaceOnUse" x="0" y="0" width="${L}" height="${R * 4}" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.005 0.38" numOctaves="4" seed="5" stitchTiles="stitch"/>
      <feColorMatrix type="matrix" values="0 0 0 0 .22  0 0 0 0 .11  0 0 0 0 .04  1.3 0 0 0 -.5"/></filter>
    <linearGradient id="vernis" x1="0" y1="0" x2="0" y2="1"><stop offset=".16" stop-color="#fff" stop-opacity="0"/><stop offset=".27" stop-color="#fff8e8" stop-opacity=".5"/><stop offset=".36" stop-color="#fff" stop-opacity="0"/></linearGradient>`, corps = '';
  for (let i = 0; i < 4; i++) {
    const y0 = i * R;
    const teinte = 30 + h() * 6, sat = 52 + h() * 10, lum = 46 + h() * 7;
    defs += `<linearGradient id="r${i}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="hsl(${f(teinte - 6)} ${f(sat)}% ${f(lum - 32)}%)"/>
      <stop offset=".1" stop-color="hsl(${f(teinte - 2)} ${f(sat)}% ${f(lum - 12)}%)"/>
      <stop offset=".32" stop-color="hsl(${f(teinte + 4)} ${f(sat + 10)}% ${f(lum + 14)}%)"/>
      <stop offset=".55" stop-color="hsl(${f(teinte + 1)} ${f(sat + 4)}% ${f(lum + 2)}%)"/>
      <stop offset=".82" stop-color="hsl(${f(teinte - 3)} ${f(sat)}% ${f(lum - 12)}%)"/>
      <stop offset="1" stop-color="hsl(${f(teinte - 6)} ${f(sat)}% ${f(lum - 34)}%)"/></linearGradient>`;
    corps += `<rect y="${y0}" width="${L}" height="${R}" fill="url(#r${i})"/>`;
    // veines : longues lignes ondulées qui se raccordent d'un bord à l'autre, plus serrées vers les bords
    for (let k = 0; k < 11; k++) {
      const u = h(), yb = y0 + 2.5 + (0.5 - 0.5 * Math.cos(u * Math.PI)) * (R - 5), amp = 0.3 + h() * 1.2, per = [1, 2, 3][Math.floor(h() * 3)], ph = h() * 6.3;
      let d = '';
      for (let x = 0; x <= L; x += 8) d += `${x ? 'L' : 'M'}${x} ${f(yb + amp * Math.sin((2 * Math.PI * per * x) / L + ph))}`;
      corps += `<path d="${d}" fill="none" stroke="hsl(24 46% 20% / ${f(0.14 + h() * 0.24)})" stroke-width="${f(0.4 + h() * 0.5)}"/>`;
    }
    // nœuds et poches de résine (recopiés de l'autre côté s'ils touchent un bord)
    for (let k = 0; k < 1 + Math.floor(h() * 2); k++) {
      const x = h() * L, y = y0 + 7 + h() * (R - 14), rx = 3 + h() * 4, ry = 1.8 + h() * 2;
      for (const dx of [0, -L, L]) {
        if (x + dx + rx < -4 || x + dx - rx > L + 4) continue;
        corps += `<ellipse cx="${f(x + dx)}" cy="${f(y)}" rx="${f(rx + 3)}" ry="${f(ry + 1.4)}" fill="none" stroke="hsl(26 40% 26% / .35)" stroke-width=".7"/>
          <ellipse cx="${f(x + dx)}" cy="${f(y)}" rx="${f(rx)}" ry="${f(ry)}" fill="hsl(22 48% 20% / .9)"/><ellipse cx="${f(x + dx - rx * 0.3)}" cy="${f(y - ry * 0.3)}" rx="${f(rx * 0.35)}" ry="${f(ry * 0.3)}" fill="hsl(34 60% 46% / .6)"/>`;
      }
    }
    if (h() < 0.7) { const x = h() * (L - 30) + 15, y = y0 + 6 + h() * 12; corps += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(5 + h() * 5)}" ry="1.1" fill="hsl(38 80% 44% / .7)"/>`; }
    corps += `<rect y="${y0}" width="${L}" height="${R}" fill="url(#vernis)"/>`;
    corps += `<rect y="${y0 + R - 1.4}" width="${L}" height="1.4" fill="hsl(24 40% 10% / .8)"/>`;   // joint entre deux rondins
  }
  corps += `<rect width="${L}" height="${R * 4}" filter="url(#fil)" opacity=".55"/>`;      // fil du bois, discret
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${L}" height="${R * 4}" viewBox="0 0 ${L} ${R * 4}"><defs>${defs}</defs>${corps}</svg>`;
  ecrire('rondins.svg', svg);
  ecrire('rondins-nuit.svg', deSoir(svg));
  // Côtés de la façade (#285) : une bande de 24 de large du même motif, empilée avec les bouts sciés
  const cotes = svg.replace(`width="${L}" height="${R * 4}" viewBox="0 0 ${L} ${R * 4}"`, `width="24" height="${R * 4}" viewBox="120 0 24 ${R * 4}"`);
  ecrire('cotes.svg', cotes);
  ecrire('cotes-nuit.svg', deSoir(cotes));
}

/* ---------- 2. Bouts de rondins sciés (angles), un par 24 px de haut ---------- */
{
  const h = graine(23);
  let corps = '';
  for (let i = 0; i < 4; i++) {
    const cy = i * 24 + 12, r = 11.2;
    corps += `<circle cx="13" cy="${cy}" r="${r}" fill="hsl(${f(31 + h() * 5)} ${f(42 + h() * 10)}% ${f(56 + h() * 8)}%)" stroke="hsl(24 40% 20%)" stroke-width="1.2"/>`;
    for (let k = 1; k <= 4; k++) {
      corps += `<circle cx="${f(13 + (h() - 0.5) * 1.2)}" cy="${f(cy + (h() - 0.5) * 1.2)}" r="${f((r * k) / 5)}" fill="none" stroke="hsl(26 40% 34% / ${f(0.25 + h() * 0.2)})" stroke-width=".7"/>`;
    }
    corps += `<path d="M13 ${cy}l${f(4 + h() * 4)} ${f(-3 - h() * 4)}" stroke="hsl(24 40% 26% / .5)" stroke-width=".7"/>`;   // fente de séchage
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="26" height="96" viewBox="0 0 26 96">${corps}</svg>`;
  ecrire('bouts.svg', svg);
  ecrire('bouts-nuit.svg', deSoir(svg));
}

/* ---------- 3. Lauzes en écailles de poisson arrondies (#312) : 5 rangs de 20, motif 420 × 100 ----------
   Pierres plates taillées en écaille, bas arrondi ; chaque rang recouvre le haut du rang inférieur, joints
   décalés d'une demi-écaille ; ombre portée, arête claire, grain et quelques lichens. */
{
  const h = graine(37);
  const L = 420, H = 20, N = 5, E = 30;           // E : largeur d'une écaille (14 par motif, pour que le motif se répète)
  let corps = `<filter id="pierre" filterUnits="userSpaceOnUse" x="0" y="0" width="${L}" height="${H * N}" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.35" numOctaves="3" seed="13" stitchTiles="stitch"/>
      <feColorMatrix type="matrix" values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  0 0 .9 0 -.45"/></filter>
    <rect width="${L}" height="${H * N}" fill="hsl(25 8% 18%)"/>`;
  for (let i = N - 1; i >= 0; i--) {
    const y0 = i * H, dec = (i % 2) * (E / 2);
    for (let x = -E + dec; x < L + E; x += E) {
      const teinte = h() < 0.7 ? 28 + h() * 16 : 205 + h() * 20;
      const ton = `hsl(${f(teinte)} ${f(5 + h() * 7)}% ${f(40 + h() * 18)}%)`;
      const a = x + 0.6, b = x + E - 0.6, bas = y0 + H + 6, rayon = (b - a) / 2;
      const d = `M${f(a)} ${y0 - 14}H${f(b)}V${f(bas - rayon)}A${f(rayon)} ${f(rayon)} 0 0 1 ${f(a)} ${f(bas - rayon)}Z`;
      corps += `<path d="${d}" transform="translate(1.2 2.6)" fill="hsl(25 15% 6% / .45)"/>`;                       // ombre portée
      corps += `<path d="${d}" fill="${ton}" stroke="hsl(25 12% 14% / .5)" stroke-width=".7"/>`;
      corps += `<path d="M${f(a + 2)} ${f(bas - rayon)}A${f(rayon - 2)} ${f(rayon - 2)} 0 0 0 ${f(b - 2)} ${f(bas - rayon)}" fill="none" stroke="hsl(0 0% 100% / .18)" stroke-width="1.1"/>`;   // arête claire de la tranche
      if (h() < 0.18) corps += `<circle cx="${f(a + 5 + h() * (E - 10))}" cy="${f(y0 + 4 + h() * (H - 2))}" r="${f(1.2 + h() * 1.8)}" fill="hsl(${f(62 + h() * 22)} 34% 56% / .55)"/>`;   // lichen
    }
  }
  corps += `<rect width="${L}" height="${H * N}" filter="url(#pierre)" opacity=".4"/>`;
  ecrire('lauzes.svg', `<svg xmlns="http://www.w3.org/2000/svg" width="${L}" height="${H * N}" viewBox="0 0 ${L} ${H * N}">${corps}</svg>`);
  // Dans le sens de la pente (#312) : les écailles pointent vers l'égout. Sur les pentes et les pans du toit,
  // l'axe horizontal suit la pente (du faîte vers l'égout à droite ; vers la gauche pour la pente gauche) :
  // motif tourné d'un quart de tour, écailles vers la droite (-d) ou vers la gauche (-g).
  const H5 = H * N;
  ecrire('lauzes-d.svg', `<svg xmlns="http://www.w3.org/2000/svg" width="${H5}" height="${L}" viewBox="0 0 ${H5} ${L}"><g transform="translate(0 ${L}) rotate(-90)">${corps}</g></svg>`);
  ecrire('lauzes-g.svg', `<svg xmlns="http://www.w3.org/2000/svg" width="${H5}" height="${L}" viewBox="0 0 ${H5} ${L}"><g transform="translate(${H5} 0) rotate(90)">${corps}</g></svg>`);
}

/* ---------- 3 ter. Tranche du toit de lauzes (#312) : 400 × 60 ----------
   Vu par la rive : l'épaisseur des pierres empilées, chaque lit débordant un peu de celui du dessous ;
   bords irréguliers, joints sombres, arête claire en haut de chaque pierre. */
{
  const h = graine(43);
  const L = 400, H = 60, lits = 5, e = H / lits;
  let corps = `<rect width="${L}" height="${H}" fill="hsl(25 10% 14%)"/>`;
  for (let i = 0; i < lits; i++) {
    const y0 = i * e;
    let x = -h() * 40;
    while (x < L) {
      const w = 26 + h() * 40, ep = e * (0.62 + h() * 0.3);
      const ton = `hsl(${f(h() < 0.7 ? 28 + h() * 14 : 208 + h() * 14)} ${f(5 + h() * 7)}% ${f(36 + h() * 18)}%)`;
      for (const dx of [0, L]) {
        const a = x - dx; if (a + w < 0 || a > L) continue;
        const y = y0 + (e - ep) * h();
        corps += `<path d="M${f(a + 1)} ${f(y + 1)}Q${f(a + w / 2)} ${f(y - 0.6)} ${f(a + w - 1)} ${f(y + 0.8)}L${f(a + w - 2)} ${f(y + ep)}Q${f(a + w / 2)} ${f(y + ep + 0.8)} ${f(a + 2)} ${f(y + ep - 0.4)}Z" fill="${ton}"/>`;
        corps += `<path d="M${f(a + 2)} ${f(y + 1.2)}Q${f(a + w / 2)} ${f(y)} ${f(a + w - 2)} ${f(y + 1)}" stroke="hsl(0 0% 100% / .22)" stroke-width=".8" fill="none"/>`;
      }
      x += w + 1.5;
    }
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${L}" height="${H}" viewBox="0 0 ${L} ${H}">${corps}</svg>`;
  ecrire('lauzes-tranche.svg', svg);
  ecrire('lauzes-tranche-nuit.svg', deSoir(svg));
}

/* ---------- 3 ter. Écurie de la sellerie (#313) : bardage de planches verticales (240 × 240, raccord
   dans les deux sens) et porte d'écurie à deux vantaux, le haut ouvert (200 × 280) ---------- */
{
  const hp = graine(331);
  let c = '';
  for (let i = 0; i < 6; i++) {                               // six planches de 40, teintes un peu différentes
    const x = i * 40, l = 36 + hp() * 10, t = 26 + hp() * 8;
    c += `<rect x="${x}" y="0" width="40" height="240" fill="hsl(${f(t)} ${f(30 + hp() * 10)}% ${f(l)}%)"/>`;
    for (let k = 0; k < 7; k++) {                             // fil du bois, ondulé
      const gx = x + 4 + hp() * 32, o = (hp() - 0.5) * 3;
      c += `<path d="M${f(gx)} 0C${f(gx + o)} 60 ${f(gx - o)} 180 ${f(gx)} 240" stroke="hsl(${f(t - 4)} 34% ${f(l - 9)}% / .55)" stroke-width="${f(0.6 + hp() * 0.8)}" fill="none"/>`;
    }
    if (hp() < 0.6) { const ny = 30 + hp() * 180; c += `<ellipse cx="${f(x + 8 + hp() * 24)}" cy="${f(ny)}" rx="2.6" ry="4.2" fill="hsl(${f(t - 6)} 40% ${f(l - 16)}%)"/>`; }
    c += `<rect x="${x}" y="0" width="2.4" height="240" fill="hsl(24 40% 12% / .8)"/><rect x="${x + 2.4}" y="0" width="1.6" height="240" fill="hsl(36 40% 70% / .25)"/>`;
    for (const ny of [20, 140]) c += `<circle cx="${x + 20}" cy="${ny}" r="1.6" fill="hsl(20 10% 22%)"/>`;   // clous des traverses
  }
  const planches = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240">${c}</svg>`;
  ecrire('planches.svg', planches);
  ecrire('planches-nuit.svg', deSoir(planches));
  // porte d'écurie : cadre, vantail du bas fermé (planches, écharpe en Z, pentures), haut ouvert sur
  // l'intérieur sombre (paille, mangeoire), vantail du haut rabattu contre le mur à gauche
  const W = 200, H = 280, bas = 150;
  let d = `<rect x="18" y="10" width="${W - 36}" height="${H - 10}" fill="hsl(26 36% 20%)"/>`;                       // cadre
  d += `<rect x="30" y="22" width="${W - 60}" height="${bas - 22}" fill="hsl(28 30% 9%)"/>`;                          // intérieur
  d += `<path d="M30 ${bas}L30 ${bas - 26}Q${W / 2} ${bas - 40} ${W - 30} ${bas - 22}L${W - 30} ${bas}Z" fill="hsl(44 60% 46%)"/>`;   // paille
  for (let k = 0; k < 30; k++) { const x = 34 + hp() * (W - 68), y = bas - 6 - hp() * 26; d += `<path d="M${f(x)} ${f(y)}l${f((hp() - 0.5) * 14)} ${f(-4 - hp() * 6)}" stroke="hsl(${f(40 + hp() * 10)} 70% ${f(54 + hp() * 16)}%)" stroke-width="1.2"/>`; }
  d += `<rect x="${W - 92}" y="${bas - 56}" width="52" height="20" rx="3" fill="hsl(26 30% 28%)"/><path d="M${W - 88} ${bas - 56}l6 -12M${W - 74} ${bas - 56}l4 -14M${W - 60} ${bas - 56}l-2 -12" stroke="hsl(46 60% 58%)" stroke-width="2"/>`;   // mangeoire, foin
  d += `<rect x="30" y="22" width="${W - 60}" height="10" fill="hsl(40 50% 70% / .18)"/>`;                           // jour du haut
  for (let i = 0; i < 4; i++) {                              // vantail du bas : 4 planches
    const x = 30 + i * (W - 60) / 4;
    d += `<rect x="${f(x)}" y="${bas}" width="${f((W - 60) / 4)}" height="${H - bas - 6}" fill="hsl(${f(28 + hp() * 6)} 34% ${f(38 + hp() * 8)}%)"/><rect x="${f(x)}" y="${bas}" width="2" height="${H - bas - 6}" fill="hsl(24 40% 14% / .8)"/>`;
  }
  d += `<path d="M34 ${bas + 14}H${W - 34}M34 ${H - 22}H${W - 34}" stroke="hsl(26 36% 26%)" stroke-width="12"/><path d="M38 ${H - 22}L${W - 38} ${bas + 14}" stroke="hsl(26 36% 26%)" stroke-width="11"/>`;   // traverses et écharpe
  d += `<rect x="24" y="${bas - 4}" width="${W - 48}" height="9" rx="2" fill="hsl(28 40% 46%)"/>`;                    // appui du vantail
  for (const y of [bas + 14, H - 22]) d += `<path d="M30 ${y}h46" stroke="hsl(20 8% 16%)" stroke-width="5" stroke-linecap="round"/><circle cx="36" cy="${y}" r="2.4" fill="hsl(20 6% 40%)"/>`;   // pentures
  d += `<rect x="${W - 46}" y="${bas + 40}" width="14" height="6" rx="2" fill="hsl(20 8% 16%)"/>`;                    // loquet
  d += `<path d="M0 22L18 26L18 ${bas - 2}L0 ${bas + 6}Z" fill="hsl(28 32% 34%)"/><path d="M6 24V${bas + 4}M12 25V${bas}" stroke="hsl(24 40% 16% / .7)" stroke-width="1.5"/>`;   // vantail du haut, rabattu
  const porte = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${d}</svg>`;
  ecrire('porte-ecurie.svg', porte);
  ecrire('porte-ecurie-nuit.svg', deSoir(porte));
}

/* ---------- 3 bis. Lambrequins de bois découpé (#312), sous les rives du toit : motif 240 × 52 ----------
   Planche fine, bord inférieur découpé en festons et gouttes, un petit jour en cœur dans chaque feston. */
{
  const L = 240, P = 40;
  let bord = `M0 0H${L}V14`;
  for (let x = L; x > 0; x -= P) {
    // de droite à gauche : feston arrondi, puis goutte pendante au milieu
    bord += `Q${x - 4} 15 ${x - 8} 22Q${x - 12} 30 ${x - 16} 30Q${x - 18} 30 ${x - 19} 38Q${x - 20} 48 ${x - 20} 50Q${x - 20} 48 ${x - 21} 38Q${x - 22} 30 ${x - 24} 30Q${x - 28} 30 ${x - 32} 22Q${x - 36} 15 ${x - 40} 14`;
  }
  bord += 'Z';
  let jours = '';
  for (let x = 0; x < L; x += P) jours += `<path d="M${x + 20} 26c-3 -3 -6 0 -3.4 3.2L${x + 20} 32l3.4 -2.8c2.6 -3.2 -.4 -6.2 -3.4 -3.2z" fill="#000"/>`;
  const corps = `<defs><linearGradient id="lb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="hsl(30 52% 48%)"/><stop offset=".25" stop-color="hsl(32 56% 56%)"/><stop offset="1" stop-color="hsl(26 50% 32%)"/></linearGradient>
    <mask id="decoupe" maskUnits="userSpaceOnUse" x="0" y="0" width="${L}" height="52"><path d="${bord}" fill="#fff"/>${jours}</mask></defs>
    <g mask="url(#decoupe)"><rect width="${L}" height="52" fill="url(#lb)"/>
    ${[3, 7, 10].map((y) => `<path d="M0 ${y}H${L}" stroke="hsl(24 46% 22% / .3)" stroke-width=".6"/>`).join('')}
    <rect width="${L}" height="2" fill="hsl(36 60% 72% / .6)"/></g>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${L}" height="52" viewBox="0 0 ${L} 52">${corps}</svg>`;
  ecrire('lambrequin.svg', svg);
  ecrire('lambrequin-nuit.svg', deSoir(svg));
}

/* ---------- 4. Neige du toit : bord bosselé, motif de 400 × 60 ---------- */
{
  const h = graine(41);
  const L = 400, H = 60;
  const ondes = Array.from({ length: 5 }, (_, k) => ({ per: [2, 3, 5, 8, 13][k], amp: (1 + h() * 3.2) / (1 + k * 0.6), ph: h() * 6.3 }));
  let haut = '';
  for (let x = 0; x <= L; x += 5) {
    const y = 18 + ondes.reduce((s, o) => s + o.amp * Math.sin((2 * Math.PI * o.per * x) / L + o.ph), 0);
    haut += `${x ? 'L' : 'M'}${x} ${f(y)}`;
  }
  const d = `${haut}L${L} ${H}L0 ${H}Z`;
  ecrire('neige-toit.svg', `<svg xmlns="http://www.w3.org/2000/svg" width="${L}" height="${H}" viewBox="0 0 ${L} ${H}" preserveAspectRatio="none">
    <defs><linearGradient id="n" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="hsl(210 45% 97%)"/><stop offset=".85" stop-color="hsl(212 35% 88%)"/><stop offset="1" stop-color="hsl(214 30% 78%)"/>
    </linearGradient></defs>
    <path d="${d}" fill="url(#n)"/><path d="${haut}" fill="none" stroke="hsl(212 30% 82% / .55)" stroke-width="1"/></svg>`);
  // la même, sous les étoiles : précalculée plutôt que filtrée dans la page (#275)
  const svgNeige = readFileSync(join(SORTIE, 'neige-toit.svg'), 'utf8');
  ecrire('neige-toit-nuit.svg', svgNeige.replace(/(<svg[^>]*>)([\s\S]*)<\/svg>/, (m, debut, c) => `${debut}<filter id="nuit" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values=".6 0 0 0 0  0 .64 0 0 .01  0 0 .74 0 .04  0 0 0 1 0"/></filter><g filter="url(#nuit)">${c}</g></svg>`));
}

/* ---------- 5. Paysage provisoire : 1600 × 640, ciel transparent ---------- */
{
  const h = graine(53);
  const L = 1600, H = 640;

  /** Ligne de crête : quelques sommets choisis, puis déplacement du point médian (fractale). */
  function crete(sommets, rugosite, amplitude, n = 5) {
    let pts = sommets.map(([x, y]) => [x, y]);
    let amp = amplitude;
    for (let k = 0; k < n; k++) {
      const suite = [];
      for (let i = 0; i < pts.length - 1; i++) {
        const [x1, y1] = pts[i], [x2, y2] = pts[i + 1];
        suite.push(pts[i], [(x1 + x2) / 2 + (h() - 0.5) * (x2 - x1) * 0.2, (y1 + y2) / 2 + (h() - 0.5) * amp]);
      }
      suite.push(pts.at(-1));
      pts = suite;
      amp *= rugosite;
    }
    return pts;
  }
  const chemin = (pts) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${f(x)} ${f(y)}`).join('');

  /** Conifères enneigés (#283, #295), de trois essences :
      · épicéa : cône étroit et dense, branches tombantes ;
      · sapin pectiné : plus large, étages horizontaux et plats, où la neige s'accumule ;
      · pin sylvestre : tronc nu en bas, roux en haut, houppier en touffes arrondies vert bleuté.
      Sous chaque branche, une masse de feuillage remplit l'étage (sans elle, on voyait le ciel et le
      tronc à travers) ; par-dessus, les aiguilles en petits traits de quatre verts, plus clairs au bout
      et côté soleil (à gauche), et la neige sur le dessus. Le détail dépend de la taille. Hasard à part
      (hs) : la place des sapins du paysage ne change pas. */
  const hs = graine(97);
  const ESSENCES = {
    epicea: { larg: 0.46, chute: [0.28, 0.2], coeur: 0.44, etages: 1.15, neige: 0.8, relevee: 0,
      teintes: ['hsl(160 34% 9%)', 'hsl(156 32% 13%)', 'hsl(150 28% 18%)', 'hsl(162 26% 24%)'] },
    sapin: { larg: 0.58, chute: [0.06, 0.08], coeur: 0.48, etages: 0.95, neige: 1.25, relevee: 0.06,
      teintes: ['hsl(168 36% 8%)', 'hsl(164 34% 12%)', 'hsl(158 30% 17%)', 'hsl(170 26% 23%)'] },
  };
  // opts.neige (vrai par défaut) : neige sur les branches ; opts.cones : cônes pendants (épicéa) ou dressés
  // (sapin blanc), tirés d'un hasard à part (hc) pour ne rien déplacer d'autre (#312)
  const hc = graine(101);
  const ha = graine(103);
  function arbre(x, yBas, haut, sombre, essence, opts = {}) {
    return essence === 'pin' ? pin(x, yBas, haut, sombre, opts) : resineux(x, yBas, haut, sombre, ESSENCES[essence] || ESSENCES.epicea, opts, essence);
  }
  function cones(x, cime, pied, larg, haut, dresses) {
    let c = '';
    const n = Math.round(haut / 22);
    for (let k = 0; k < n; k++) {
      const t = dresses ? hc() * 0.3 : 0.12 + hc() * 0.45;              // sapin blanc : en haut de la cime ; épicéa : plus bas
      const y = cime + t * (pied - cime), dx = (hc() - 0.5) * larg * (0.25 + t) * 0.8;
      const lg = haut * 0.045, ep = haut * 0.016;
      c += dresses
        ? `<rect x="${f(x + dx - ep / 2)}" y="${f(y - lg)}" width="${f(ep)}" height="${f(lg)}" rx="${f(ep / 2)}" fill="hsl(${f(330 + hc() * 20)} 26% 28%)"/><rect x="${f(x + dx - ep / 2)}" y="${f(y - lg)}" width="${f(ep * 0.4)}" height="${f(lg)}" rx="${f(ep / 4)}" fill="hsl(330 20% 44% / .6)"/>`
        : `<ellipse cx="${f(x + dx)}" cy="${f(y + lg * 0.5)}" rx="${f(ep * 0.6)}" ry="${f(lg * 0.6)}" fill="hsl(${f(22 + hc() * 8)} 46% 30%)"/><path d="M${f(x + dx - ep * 0.4)} ${f(y + lg * 0.3)}h${f(ep * 0.8)}M${f(x + dx - ep * 0.4)} ${f(y + lg * 0.6)}h${f(ep * 0.8)}" stroke="hsl(22 40% 18% / .6)" stroke-width="${f(ep * 0.18)}"/>`;
    }
    return c;
  }
  function neigeEn(neige, sombre) {
    const blanc = sombre ? 'hsl(210 30% 86%)' : 'hsl(210 45% 97%)', ombre = sombre ? 'hsl(215 28% 70%)' : 'hsl(214 30% 82%)';
    return neige.map(([d, ep]) => `<path d="${d}" stroke="${ombre}" stroke-width="${f(ep * 1.25)}" stroke-linecap="round" fill="none" transform="translate(0 ${f(ep * 0.3)})"/><path d="${d}" stroke="${blanc}" stroke-width="${f(ep)}" stroke-linecap="round" fill="none"/>`).join('');
  }
  function resineux(x, yBas, haut, sombre, es, opts = {}, essence = 'epicea') {
    const fin = haut > 120 ? 1 : haut > 70 ? 0.7 : 0.45;
    const larg = haut * es.larg, pied = yBas - haut * 0.06, cime = yBas - haut;
    const e = haut / 200;                                    // unité : 1 pour un arbre de 200
    const teintes = sombre ? es.teintes.map((t) => t.replace(/(\d+)%\)$/, (m, l) => `${Math.max(5, l - 2)}%)`)) : es.teintes;
    const traits = teintes.map(() => []);
    const neige = [], masses = [];
    // corps sombre : le cône plein derrière les branches
    const coeur = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14, y = cime + t * (pied - cime), dx = larg * es.coeur * t * (0.9 + hs() * 0.15);
      coeur.push([x + dx, y]);
      coeur.unshift([x - dx, y]);
    }
    let s = `<path d="M${f(x - haut * 0.02)} ${f(yBas)}h${f(haut * 0.04)}v${f(-haut * 0.1)}h${f(-haut * 0.04)}Z" fill="hsl(24 28% ${sombre ? 11 : 16}%)"/>`;
    s += `<path d="${coeur.map(([px, py], i) => `${i ? 'L' : 'M'}${f(px)} ${f(py)}`).join('')}Z" fill="${teintes[1]}"/>`;   // pas de couture sombre au milieu
    const etages = Math.round((10 + 10 * fin) * es.etages);
    for (let k = 0; k < etages; k++) {
      const t = k / (etages - 1);                            // 0 : en bas ; 1 : la cime
      const y0 = pied - t * (pied - cime) * 0.95;
      const portee = (larg / 2) * Math.pow(1 - t, 0.95) * (0.82 + hs() * 0.3) + haut * 0.03;
      const branches = [[-1, 1], [1, 1], [-1, 0.75], [1, 0.75], [-1, 0.5], [1, 0.5], [-1, 0.28], [1, 0.28], [(hs() < 0.5 ? -1 : 1), 0.18]];
      for (const [cote, part0] of branches) {
        const part = part0 * (0.88 + hs() * 0.24);
        const L = portee * part, chute = L * (es.chute[0] + hs() * es.chute[1]) + haut * 0.004;
        const x0 = x + cote * haut * 0.008, yb = y0 + (1 - part) * haut * 0.015;
        const cx = x0 + cote * L * 0.55, cy = yb - L * (0.04 + es.relevee), x1 = x0 + cote * L, y1 = yb + chute - L * es.relevee;
        const point = (u) => [(1 - u) ** 2 * x0 + 2 * (1 - u) * u * cx + u * u * x1, (1 - u) ** 2 * yb + 2 * (1 - u) * u * cy + u * u * y1];
        // masse de feuillage sous la branche : remplit l'étage jusqu'au suivant
        if (part > 0.15) {                                    // y compris les branches tournées vers nous : elles cachent le tronc
          const epais = haut * (0.05 + 0.03 * (1 - t)) * part, haut_ = [], bas = [];
          for (let i = 0; i <= 6; i++) {
            const u = i / 6, [px, py] = point(u);
            haut_.push([px, py - haut * 0.006]);
            bas.unshift([px - cote * L * 0.04 * u - cote * haut * 0.012 * (1 - u), py + epais * (1 - 0.65 * u) + haut * 0.01 * Math.sin(u * 9 + k)]);
          }
          hs();                                                // (tirage gardé : le reste de l'arbre ne bouge pas)
          masses.push([[...haut_, ...bas], 1]);               // pas de masse plus sombre : seul son bout, au ras du tronc, se voyait, en raie noire au milieu de l'arbre
        }
        const n = Math.max(4, Math.round((L / (1.15 * e)) * fin));
        for (let j = 0; j < n; j++) {
          const u = 0.06 + 0.94 * (j / n) + hs() * 0.02;
          const [px, py] = point(Math.min(1, u));
          const lg = haut * (0.03 + hs() * 0.028) * (1 - 0.35 * u);
          for (const sens of [1, -1, 1]) {                    // aiguilles de part et d'autre, tombantes
            const ang = (sens > 0 ? 1.15 : 0.55) + (hs() - 0.5) * 0.6;
            const dx = cote * Math.cos(ang) * lg * (sens > 0 ? 0.55 : 1), dy = Math.sin(ang) * lg * (sens > 0 ? 1 : -0.35);
            const c = Math.max(0, Math.min(3, Math.floor(Math.max(u, 0.4) * 2.4 + hs() * 1.5 + (sens < 0 ? 0.5 : -0.3) + (cote < 0 ? 0.4 : -0.4))));   // près du tronc, pas plus sombre qu'au milieu de la branche : sinon une raie noire au milieu de l'arbre
            traits[c].push(`M${f(px)} ${f(py)}l${f(dx)} ${f(dy)}`);
          }
        }
        // neige sur le dessus des branches (plus sur les étages plats du sapin pectiné)
        if (part > 0.55 && hs() < 0.55 * es.neige) {
          let u = 0.16 + hs() * 0.2;
          while (u < 0.9) {
            const v = Math.min(0.95, u + 0.1 + hs() * 0.22 * es.neige);
            const [ax, ay] = point(u), [bx, by] = point(v), [mx, my] = point((u + v) / 2);
            const ep = haut * (0.007 + hs() * 0.009) * Math.sqrt(es.neige);
            neige.push([`M${f(ax)} ${f(ay - ep * 0.2)}Q${f(mx)} ${f(my - ep * (0.6 + hs()))} ${f(bx)} ${f(by - ep * 0.2)}`, ep]);
            u = v + 0.12 + hs() * 0.25 / es.neige;
          }
        }
      }
    }
    // aiguilles au ras du tronc, là où les branches de gauche et de droite se rejoignent : sans elles, on y
    // voyait le fond sombre des masses, en raie noire au milieu de l'arbre (#312) ; hasard à part (ha)
    for (let y = cime + haut * 0.04; y < pied; y += haut * 0.009 / fin) {
      const t = (y - cime) / (pied - cime), w = haut * (0.012 + 0.05 * t);
      for (let k = 0; k < 2; k++) {
        const cote = ha() < 0.5 ? -1 : 1, px = x - cote * haut * 0.012 + cote * ha() * w, lg = haut * (0.02 + ha() * 0.02);   // part d'un peu au-delà de l'axe : le couvre
        const ang = 0.5 + ha() * 0.7;
        traits[ha() < (cote < 0 ? 0.3 : 0.7) ? 2 : 3].push(`M${f(px)} ${f(y)}l${f(cote * Math.cos(ang) * lg)} ${f(Math.sin(ang) * lg)}`);
      }
    }
    s += masses.map(([pts, c]) => `<path d="${pts.map(([px, py], i) => `${i ? 'L' : 'M'}${f(px)} ${f(py)}`).join('')}Z" fill="${teintes[c]}"/>`).join('');
    const lw = f(Math.max(0.5, haut * 0.009));
    traits.forEach((liste, i) => { s += `<path d="${liste.join('')}" stroke="${teintes[i]}" stroke-width="${lw}" stroke-linecap="round" fill="none"/>`; });
    if (opts.cones) s += cones(x, cime, pied, larg, haut, essence === 'sapin');
    if (opts.neige === false) return s;
    s += neigeEn(neige, sombre);
    s += `<path d="M${f(x)} ${f(cime - haut * 0.01)}l${f(haut * 0.02)} ${f(haut * 0.05)}h${f(-haut * 0.04)}Z" fill="${sombre ? 'hsl(210 30% 86%)' : 'hsl(210 45% 97%)'}"/>`;
    return s;
  }
  // Pin sylvestre : tronc roux qui se tord un peu, branches courtes, houppier en touffes arrondies
  function pin(x, yBas, haut, sombre, opts = {}) {
    const fin = haut > 120 ? 1 : haut > 70 ? 0.7 : 0.45, e = haut / 200;
    const teintes = sombre ? ['hsl(176 22% 8%)', 'hsl(172 20% 12%)', 'hsl(168 18% 17%)', 'hsl(180 16% 22%)']
      : ['hsl(176 26% 11%)', 'hsl(172 24% 17%)', 'hsl(168 22% 24%)', 'hsl(178 20% 32%)'];
    const traits = teintes.map(() => []), neige = [];
    const sommet = yBas - haut, base = yBas, plie = (hs() - 0.5) * haut * 0.06;
    const tx = (t) => x + plie * Math.sin(t * Math.PI);       // le tronc ondule un peu
    const lt = haut * 0.045;
    let s = `<defs><linearGradient id="ecorce${f(x)}" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="hsl(25 22% ${sombre ? 12 : 22}%)"/><stop offset=".45" stop-color="hsl(22 45% ${sombre ? 18 : 34}%)"/><stop offset="1" stop-color="hsl(20 62% ${sombre ? 24 : 46}%)"/></linearGradient></defs>`;
    s += `<path d="M${f(tx(0) - lt)} ${f(base)}Q${f(tx(0.5) - lt * 0.7)} ${f(base - haut * 0.45)} ${f(tx(0.85) - lt * 0.35)} ${f(sommet + haut * 0.12)}L${f(tx(0.85) + lt * 0.35)} ${f(sommet + haut * 0.12)}Q${f(tx(0.5) + lt * 0.7)} ${f(base - haut * 0.45)} ${f(tx(0) + lt)} ${f(base)}Z" fill="url(#ecorce${f(x)})"/>`;
    // houppier en parasol : de nombreuses touffes qui se chevauchent, en dôme aplati ; quelques
    // touffes isolées plus bas, sur des branches courtes
    const touffes = [];
    const cy0 = sommet + haut * 0.26;
    const nb = Math.round(22 + 12 * fin);
    for (let i = 0; i < nb; i++) {
      const a = hs() * Math.PI, rr = Math.sqrt(hs());
      const r = haut * (0.04 + hs() * 0.03);
      const cy = Math.max(sommet + r * 0.7, cy0 - Math.sin(a) * rr * haut * 0.17 + hs() * haut * 0.05);
      touffes.push([x + Math.cos(a) * rr * haut * 0.24 + plie * 0.4, cy, r]);
    }
    for (let i = 0; i < 3 + Math.round(fin * 2); i++) {
      const cote = i % 2 ? 1 : -1;
      touffes.push([x + cote * haut * (0.1 + hs() * 0.12), sommet + haut * (0.42 + hs() * 0.14), haut * (0.04 + hs() * 0.025)]);
    }
    touffes.sort((a, b) => a[1] - b[1]);
    for (const [cx, cy, r] of touffes) {
      // branche vers le tronc
      s += `<path d="M${f(cx)} ${f(cy + r * 0.3)}Q${f((cx + x) / 2)} ${f(cy + r * 0.9)} ${f(tx(0.8))} ${f(cy + r * 1.2)}" stroke="hsl(22 40% ${sombre ? 16 : 28}%)" stroke-width="${f(haut * 0.012)}" fill="none"/>`;
      for (let m = 0; m < 3; m++) {                           // touffe irrégulière : trois ovales mêlés
        s += `<ellipse cx="${f(cx + (hs() - 0.5) * r * 0.8)}" cy="${f(cy + (hs() - 0.5) * r * 0.4)}" rx="${f(r * (0.6 + hs() * 0.35))}" ry="${f(r * (0.38 + hs() * 0.2))}" fill="${teintes[m ? 1 : 0]}"/>`;
      }
      const n = Math.round((r / e) * 3 * fin);
      for (let j = 0; j < n; j++) {
        const a = hs() * Math.PI * 2, d = r * (0.5 + hs() * 0.55);
        const px = cx + Math.cos(a) * d * 0.55, py = cy + Math.sin(a) * d * 0.35;
        const c = Math.max(0, Math.min(3, Math.floor(1.2 + Math.sin(a) * -1.2 + (px < cx ? 0.6 : -0.3) + hs())));
        traits[c].push(`M${f(px)} ${f(py)}l${f(Math.cos(a) * r * 0.35)} ${f(Math.sin(a) * r * 0.22)}`);
      }
      if (hs() < (cy < cy0 ? 0.7 : 0.35)) {                   // neige surtout sur le dessus du parasol
        const ep = r * (0.1 + hs() * 0.1);
        neige.push([`M${f(cx - r * 0.55)} ${f(cy - r * 0.2)}Q${f(cx)} ${f(cy - r * 0.6)} ${f(cx + r * 0.45)} ${f(cy - r * 0.22)}`, ep]);
      }
    }
    const lw = f(Math.max(0.5, haut * 0.008));
    traits.forEach((liste, i) => { s += `<path d="${liste.join('')}" stroke="${teintes[i]}" stroke-width="${lw}" stroke-linecap="round" fill="none"/>`; });
    return opts.neige === false ? s : s + neigeEn(neige, sombre);
  }
  const sapin = (x, yBas, haut, sombre) => arbre(x, yBas, haut, sombre, hs() < 0.5 ? 'epicea' : 'sapin');

  let corps = '';
  /* Montagnes douces, façon Vosges ou Massif central (#287) : ballons arrondis (somme de dômes en
     cloche) et légère ondulation, sans crêtes déchiquetées. Hasard à part (hm) : la place des sapins
     du paysage ne change pas. Ombrage : la montagne est peinte à l'ombre, puis la même silhouette,
     décalée vers la gauche et le bas, la repeint au soleil (lumière venue de la gauche). */
  const hm = graine(71);
  function ballons(base, domes, ondulation) {
    const ph = [hm() * 6.3, hm() * 6.3];
    const pts = [];
    for (let i = 0; i <= 200; i++) {
      const x = -60 + ((L + 120) * i) / 200;
      let y = base;
      // relief périodique (#299) : chaque dôme compte aussi une largeur d'image plus loin, de chaque
      // côté, et l'ondulation fait un nombre entier de vagues ; les bords gauche et droit se raccordent
      // quand l'image se répète
      for (const [xd, hd, wd] of domes) for (const d of [-L, 0, L]) y -= hd * Math.exp(-(((x - xd - d) / wd) ** 2));
      y += ondulation * (Math.sin((2 * Math.PI * 16 * x) / L + ph[0]) + 0.5 * Math.sin((2 * Math.PI * 39 * x) / L + ph[1]));
      pts.push([x, y]);
    }
    return pts;
  }
  // Trois plans (#289) : un massif lointain, pâle et bleuté, dont le sommet (à droite) se tient derrière ;
  // puis deux sommets de hauteurs bien différentes (le grand à gauche, le petit à droite) ; puis la
  // chaîne proche, boisée.
  const chaines = [
    { pts: ballons(330, [[1180, 150, 230], [1500, 70, 200], [250, 40, 260]], 2),
      soleil: ['hsl(216 34% 93%)', 'hsl(216 26% 86%)'], ombre: ['hsl(220 26% 84%)', 'hsl(220 22% 80%)'], decal: [-36, 12], foret: 0 },
    { pts: ballons(400, [[110, 150, 190], [470, 285, 230], [860, 150, 200], [1250, 150, 230], [1590, 160, 200]], 3),
      soleil: ['hsl(214 35% 97%)', 'hsl(214 25% 82%)'], ombre: ['hsl(220 28% 80%)', 'hsl(220 22% 70%)'], decal: [-30, 12], foret: 0.35 },
    { pts: ballons(452, [[260, 95, 210], [660, 70, 180], [1010, 110, 240], [1400, 80, 200]], 2.5),
      soleil: ['hsl(212 40% 99%)', 'hsl(214 25% 84%)'], ombre: ['hsl(220 30% 76%)', 'hsl(220 24% 66%)'], decal: [-26, 10], foret: 1 },
  ];
  chaines.forEach((c, i) => {
    const forme = `${chemin(c.pts)}L${L + 60} ${H}L-60 ${H}Z`;
    corps += `<defs>
      <linearGradient id="s${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.soleil[0]}"/><stop offset="1" stop-color="${c.soleil[1]}"/></linearGradient>
      <linearGradient id="o${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.ombre[0]}"/><stop offset="1" stop-color="${c.ombre[1]}"/></linearGradient>
      <filter id="flou${i}" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="4"/></filter>
      <clipPath id="clip${i}"><path d="${forme}"/></clipPath></defs>`;
    // Versants boisés (chaîne proche) : petits sapins enneigés, serrés sous les sommets, clairsemés en bas
    let foret = '';
    // forêt : serrée en bas des versants, de plus en plus clairsemée vers les sommets, laissés nus
    if (c.foret) {
      const loin = c.foret < 1, bas = loin ? 440 : 482;
      const n = loin ? 2000 : 2600;
      const sapins = [];
      for (let k = 0; k < n; k++) {
        const x = hm() * L;
        const crete = c.pts.reduce((m, p) => (Math.abs(p[0] - x) < Math.abs(m[0] - x) ? p : m))[1];
        const t = hm();                                       // 0 : sommet ; 1 : bas du versant
        if (hm() > t * 1.4) continue;
        const y = crete + 22 + t * (bas - crete - 22);
        if (y > bas || y < crete + 18) continue;
        sapins.push([x, y]);
      }
      sapins.sort((a, b) => a[1] - b[1]);                     // du fond vers l'avant
      for (const [x, y] of sapins) {
        const ht = (loin ? 5 : 8) + hm() * (loin ? 4 : 7), lg = ht * 0.3;
        // voile bleu de la distance : plus clair et plus bleu au loin
        const vert = loin ? `hsl(${f(200 + hm() * 12)} ${f(14 + hm() * 8)}% ${f(46 + hm() * 10)}%)`
          : `hsl(${f(165 + hm() * 25)} ${f(16 + hm() * 10)}% ${f(22 + hm() * 12)}%)`;
        foret += `<path d="M${f(x)} ${f(y - ht)}L${f(x + lg)} ${f(y)}H${f(x - lg)}Z" fill="${vert}"/>`;
        if (hm() < 0.6) foret += `<path d="M${f(x)} ${f(y - ht)}l${f(lg * 0.3)} ${f(ht * 0.32)}h${f(-lg * 0.6)}Z" fill="hsl(210 40% 96%)"/>`;
      }
    }
    corps += `<g clip-path="url(#clip${i})"><path d="${forme}" fill="url(#o${i})"/>
      <path d="${forme}" fill="url(#s${i})" filter="url(#flou${i})" transform="translate(${c.decal[0]} ${c.decal[1]})"/>${foret}</g>`;
  });

  // Colline proche avec la lisière, puis le sol enneigé du premier plan
  const colline = crete([[-20, 470], [400, 452], [800, 476], [1200, 450], [1620, 468]], 0.5, 18);
  corps += `<path d="${chemin(colline)}L${L} ${H}L0 ${H}Z" fill="hsl(212 30% 90%)"/>`;
  for (let k = 0; k < 36; k++) {
    const x = h() * L;
    if (x > L * 0.38 && x < L * 0.62) continue;                       // la maison se tient au milieu
    const proche = colline.reduce((m, p) => (Math.abs(p[0] - x) < Math.abs(m[0] - x) ? p : m));
    corps += sapin(x, proche[1] + 6 + h() * 14, 34 + h() * 32, true);   // plus grands (#275)
  }
  const sol = `M0 560Q260 535 520 552T1080 548T1600 556L${L} ${H}L0 ${H}Z`;
  corps += `<defs><linearGradient id="sol" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="hsl(212 35% 88%)"/></linearGradient></defs>
    <path d="${sol}" fill="url(#sol)"/>`;
  const essences = ['epicea', 'sapin', 'pin', 'epicea', 'sapin', 'epicea', 'pin', 'sapin'];
  [[60, 190], [170, 150], [280, 112], [390, 84], [1210, 90], [1320, 120], [1430, 176], [1550, 140]].forEach(([x, haut], i) => {
    corps += arbre(x + (h() - 0.5) * 30, 572 + h() * 18, haut, false, essences[i]);
  });
  // le paysage lui-même est dessiné par outils/chalet/saisons.mjs, une version par saison (#312)
  void corps;
  // Conifères isolés, plantés en 3D autour du chalet (#275), un par essence (#295)
  const NUIT_SAPIN = '<filter id="nuit" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values=".26 0 0 0 .015  0 .31 0 0 .03  0 0 .46 0 .075  0 0 0 1 0"/></filter>';
  for (const essence of ['epicea', 'sapin', 'pin']) {
    const un = `<svg xmlns="http://www.w3.org/2000/svg" width="144" height="240" viewBox="0 0 144 240">${arbre(72, 236, 226, false, essence, { cones: true })}</svg>`;   // 0,6 : branches basses comprises (#283)
    ecrire(`arbre-${essence}.svg`, un);
    ecrire(`arbre-${essence}-nuit.svg`, un.replace(/(<svg[^>]*>)([\s\S]*)<\/svg>/, (m, debut, c) => `${debut}${NUIT_SAPIN}<g filter="url(#nuit)">${c}</g></svg>`));
  }
  // les mêmes, sans neige, pour le printemps, l'été et l'automne (#312)
  for (const essence of ['epicea', 'sapin', 'pin']) {
    ecrire(`arbre-${essence}-vert.svg`, `<svg xmlns="http://www.w3.org/2000/svg" width="144" height="240" viewBox="0 0 144 240">${arbre(72, 236, 226, false, essence, { neige: false, cones: true })}</svg>`);
  }


}
