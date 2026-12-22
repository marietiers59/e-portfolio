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

/* ---------- 1. Rondins : 4 rondins de 24 px, motif de 480 × 96 ---------- */
{
  const h = graine(11);
  const L = 480, R = 24;
  let defs = '', corps = '';
  for (let i = 0; i < 4; i++) {
    const y0 = i * R;
    const teinte = 29 + h() * 6, sat = 46 + h() * 10, lum = 44 + h() * 8;
    defs += `<linearGradient id="r${i}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="hsl(${f(teinte - 4)} ${f(sat)}% ${f(lum - 30)}%)"/>
      <stop offset=".1" stop-color="hsl(${f(teinte - 1)} ${f(sat)}% ${f(lum - 12)}%)"/>
      <stop offset=".3" stop-color="hsl(${f(teinte + 3)} ${f(sat + 8)}% ${f(lum + 14)}%)"/>
      <stop offset=".5" stop-color="hsl(${f(teinte + 1)} ${f(sat + 4)}% ${f(lum + 4)}%)"/>
      <stop offset=".8" stop-color="hsl(${f(teinte - 2)} ${f(sat)}% ${f(lum - 10)}%)"/>
      <stop offset="1" stop-color="hsl(${f(teinte - 5)} ${f(sat)}% ${f(lum - 32)}%)"/></linearGradient>`;
    corps += `<rect y="${y0}" width="${L}" height="${R}" fill="url(#r${i})"/>`;
    // Fil du bois : lignes ondulées qui se raccordent d'un bord à l'autre du motif
    for (let k = 0; k < 7; k++) {
      const yb = y0 + 3 + h() * (R - 6), amp = 0.4 + h() * 1.4, per = [1, 2, 3][Math.floor(h() * 3)], ph = h() * 6.3;
      let d = '';
      for (let x = 0; x <= L; x += 12) d += `${x ? 'L' : 'M'}${x} ${f(yb + amp * Math.sin((2 * Math.PI * per * x) / L + ph))}`;
      corps += `<path d="${d}" fill="none" stroke="hsl(26 40% 24% / ${f(0.16 + h() * 0.22)})" stroke-width="${f(0.5 + h() * 0.6)}"/>`;
    }
    // Nœuds (recopiés de l'autre côté s'ils touchent un bord)
    for (let k = 0; k < 1 + Math.floor(h() * 2); k++) {
      const x = h() * L, y = y0 + 7 + h() * (R - 14), rx = 3 + h() * 4, ry = 1.8 + h() * 2;
      for (const dx of [0, -L, L]) {
        if (x + dx + rx < 0 || x + dx - rx > L) continue;
        corps += `<ellipse cx="${f(x + dx)}" cy="${f(y)}" rx="${f(rx + 2.2)}" ry="${f(ry + 1.2)}" fill="none" stroke="hsl(26 40% 26% / .35)" stroke-width=".7"/>
          <ellipse cx="${f(x + dx)}" cy="${f(y)}" rx="${f(rx)}" ry="${f(ry)}" fill="hsl(24 45% 22% / .85)"/>`;
      }
    }
    corps += `<rect y="${y0 + R - 1.4}" width="${L}" height="1.4" fill="hsl(24 40% 12% / .75)"/>`;   // joint entre deux rondins
  }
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

/* ---------- 3. Lauzes : 5 rangs de 20 px, motif de 420 × 100 ---------- */
{
  const h = graine(37);
  const L = 420, H = 20, N = 5;
  let corps = `<rect width="${L}" height="${H * N}" fill="hsl(25 8% 22%)"/>`;
  // Du rang du bas vers le haut : chaque rang recouvre le haut du rang inférieur et y jette son ombre
  for (let i = N - 1; i >= 0; i--) {
    const y0 = i * H;
    let x = -h() * 60;
    while (x < L) {
      const w = 46 + h() * 52;
      const teinte = h() < 0.7 ? 28 + h() * 18 : 200 + h() * 20;
      const ton = `hsl(${f(teinte)} ${f(4 + h() * 7)}% ${f(38 + h() * 20)}%)`;
      // bord inférieur irrégulier, un peu arrondi aux coins
      const creux = [h() * 3, h() * 4, h() * 3];
      for (const dx of [0, L]) {
        const a = x - dx, b = a + w;
        if (b < 0 || a > L) continue;
        const bas = y0 + H + 4;
        const bord = `L${f(b - 1)} ${f(bas - 4 - creux[2])}Q${f(b - 3)} ${f(bas - creux[2])} ${f(b - 9)} ${f(bas - creux[2])}`
          + `L${f(a + w * 0.62)} ${f(bas - creux[1])}L${f(a + w * 0.3)} ${f(bas - creux[0] + 1)}`
          + `L${f(a + 8)} ${f(bas - creux[0])}Q${f(a + 2)} ${f(bas - creux[0])} ${f(a + 1)} ${f(bas - 5 - creux[0])}`;
        corps += `<path d="M${f(a + 3)} ${y0 - 12}L${f(b + 2)} ${y0 - 12}${bord.replace(/(\d+(\.\d+)?) (\d+(\.\d+)?)/g, (m, p, q, r) => `${p} ${f(Number(r) + 2.5)}`)}Z" fill="hsl(25 15% 8% / .45)"/>`;
        corps += `<path d="M${f(a)} ${y0 - 12}L${f(b)} ${y0 - 12}${bord}Z" fill="${ton}" stroke="hsl(25 12% 14% / .55)" stroke-width=".8"/>`;
        corps += `<path d="M${f(a + 6)} ${f(bas - 3 - creux[0])}L${f(a + w * 0.3)} ${f(bas - 2 - creux[0])}L${f(a + w * 0.62)} ${f(bas - 3 - creux[1])}L${f(b - 9)} ${f(bas - 3 - creux[2])}" fill="none" stroke="hsl(0 0% 100% / .16)" stroke-width="1.1"/>`;
        for (let k = 0; k < 8; k++) {
          corps += `<circle cx="${f(a + 3 + h() * (w - 6))}" cy="${f(y0 + 1 + h() * (H - 2))}" r="${f(0.4 + h() * 0.7)}" fill="hsl(0 0% ${h() < 0.5 ? 18 : 88}% / .22)"/>`;
        }
        if (h() < 0.15) corps += `<circle cx="${f(a + 6 + h() * (w - 12))}" cy="${f(y0 + 5 + h() * (H - 8))}" r="${f(1.1 + h() * 1.5)}" fill="hsl(${f(62 + h() * 18)} 30% 55% / .5)"/>`;
      }
      x += w - 2;
    }
  }
  ecrire('lauzes.svg', `<svg xmlns="http://www.w3.org/2000/svg" width="${L}" height="${H * N}" viewBox="0 0 ${L} ${H * N}">${corps}</svg>`);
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
  function arbre(x, yBas, haut, sombre, essence) {
    return essence === 'pin' ? pin(x, yBas, haut, sombre) : resineux(x, yBas, haut, sombre, ESSENCES[essence] || ESSENCES.epicea);
  }
  function neigeEn(neige, sombre) {
    const blanc = sombre ? 'hsl(210 30% 86%)' : 'hsl(210 45% 97%)', ombre = sombre ? 'hsl(215 28% 70%)' : 'hsl(214 30% 82%)';
    return neige.map(([d, ep]) => `<path d="${d}" stroke="${ombre}" stroke-width="${f(ep * 1.25)}" stroke-linecap="round" fill="none" transform="translate(0 ${f(ep * 0.3)})"/><path d="${d}" stroke="${blanc}" stroke-width="${f(ep)}" stroke-linecap="round" fill="none"/>`).join('');
  }
  function resineux(x, yBas, haut, sombre, es) {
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
          masses.push([[...haut_, ...bas], hs() < 0.6 ? 1 : 0]);
        }
        const n = Math.max(4, Math.round((L / (1.15 * e)) * fin));
        for (let j = 0; j < n; j++) {
          const u = 0.06 + 0.94 * (j / n) + hs() * 0.02;
          const [px, py] = point(Math.min(1, u));
          const lg = haut * (0.03 + hs() * 0.028) * (1 - 0.35 * u);
          for (const sens of [1, -1, 1]) {                    // aiguilles de part et d'autre, tombantes
            const ang = (sens > 0 ? 1.15 : 0.55) + (hs() - 0.5) * 0.6;
            const dx = cote * Math.cos(ang) * lg * (sens > 0 ? 0.55 : 1), dy = Math.sin(ang) * lg * (sens > 0 ? 1 : -0.35);
            const c = Math.max(0, Math.min(3, Math.floor(u * 2.4 + hs() * 1.5 + (sens < 0 ? 0.5 : -0.3) + (cote < 0 ? 0.4 : -0.4))));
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
    s += masses.map(([pts, c]) => `<path d="${pts.map(([px, py], i) => `${i ? 'L' : 'M'}${f(px)} ${f(py)}`).join('')}Z" fill="${teintes[c]}"/>`).join('');
    const lw = f(Math.max(0.5, haut * 0.009));
    traits.forEach((liste, i) => { s += `<path d="${liste.join('')}" stroke="${teintes[i]}" stroke-width="${lw}" stroke-linecap="round" fill="none"/>`; });
    s += neigeEn(neige, sombre);
    s += `<path d="M${f(x)} ${f(cime - haut * 0.01)}l${f(haut * 0.02)} ${f(haut * 0.05)}h${f(-haut * 0.04)}Z" fill="${sombre ? 'hsl(210 30% 86%)' : 'hsl(210 45% 97%)'}"/>`;
    return s;
  }
  // Pin sylvestre : tronc roux qui se tord un peu, branches courtes, houppier en touffes arrondies
  function pin(x, yBas, haut, sombre) {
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
    return s + neigeEn(neige, sombre);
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
  ecrire('paysage.svg', `<svg xmlns="http://www.w3.org/2000/svg" width="${L}" height="${H}" viewBox="0 0 ${L} ${H}">${corps}</svg>`);
  // Conifères isolés, plantés en 3D autour du chalet (#275), un par essence (#295)
  const NUIT_SAPIN = '<filter id="nuit" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values=".26 0 0 0 .015  0 .31 0 0 .03  0 0 .46 0 .075  0 0 0 1 0"/></filter>';
  for (const essence of ['epicea', 'sapin', 'pin']) {
    const un = `<svg xmlns="http://www.w3.org/2000/svg" width="144" height="240" viewBox="0 0 144 240">${arbre(72, 236, 226, false, essence)}</svg>`;   // 0,6 : branches basses comprises (#283)
    ecrire(`arbre-${essence}.svg`, un);
    ecrire(`arbre-${essence}-nuit.svg`, un.replace(/(<svg[^>]*>)([\s\S]*)<\/svg>/, (m, debut, c) => `${debut}${NUIT_SAPIN}<g filter="url(#nuit)">${c}</g></svg>`));
  }

  // Nuit : même paysage, assombri et bleui (neige sous les étoiles) ; une image de fond CSS
  // ne peut pas recevoir de filtre, d'où ce second fichier (#259)
  ecrire('paysage-nuit.svg', `<svg xmlns="http://www.w3.org/2000/svg" width="${L}" height="${H}" viewBox="0 0 ${L} ${H}">
    <filter id="nuit" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values=".26 0 0 0 .015  0 .31 0 0 .03  0 0 .46 0 .075  0 0 0 1 0"/></filter>
    <g filter="url(#nuit)">${corps}</g></svg>`);
}
