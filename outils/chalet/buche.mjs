/* =====================================================================
   buche.mjs — bûche neuve dans l'insert de la cheminée, l'été, feu éteint (#419)
   ---------------------------------------------------------------------
   Écrit medias/univers/cheminee-buche.svg, dans le cadre de la cheminée (300 × 600, insert de 70 à 230 × 400 à 540) :
   une bûche de chêne, écorce crevassée, bout fraîchement scié (cernes, rayons, une gerce), sur deux chenets de fonte.
   Usage : node outils/chalet/buche.mjs [fichier]
   ===================================================================== */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { graine, f } from './relief.mjs';

const sortie = process.argv[2] ?? fileURLToPath(new URL('../../medias/univers/cheminee-buche.svg', import.meta.url));
const h = graine(419);

// Bûche couchée, vue un peu de côté : bout scié à droite (ellipse), l'autre bout arrondi dans l'ombre
const XG = 98, XD = 200, Y = 484, R = 26, E = 14;                    // extrémités de l'axe, hauteur, rayon, aplatissement du bout ; centrée dans l'âtre (#436)
const corps = `M${XG} ${Y - R + 1}C${XG + 30} ${Y - R - 2} ${XD - 30} ${Y - R + 1} ${XD} ${Y - R}A${E} ${R} 0 0 1 ${XD} ${Y + R}C${XD - 34} ${Y + R + 2} ${XG + 26} ${Y + R - 1} ${XG} ${Y + R - 1}A${E - 2} ${R - 1} 0 0 1 ${XG} ${Y - R + 1}Z`;
let s = `<defs>
  <linearGradient id="ecorce" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="hsl(28 20% 40%)"/><stop offset=".22" stop-color="hsl(29 24% 48%)"/><stop offset=".6" stop-color="hsl(25 24% 31%)"/><stop offset="1" stop-color="hsl(22 26% 14%)"/></linearGradient>
  <radialGradient id="bout"><stop offset="0" stop-color="hsl(27 46% 50%)"/><stop offset=".5" stop-color="hsl(32 54% 62%)"/><stop offset=".86" stop-color="hsl(37 58% 74%)"/><stop offset="1" stop-color="hsl(35 48% 66%)"/></radialGradient>
  <linearGradient id="fonte" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="hsl(220 5% 36%)"/><stop offset="1" stop-color="hsl(220 7% 15%)"/></linearGradient>
  <radialGradient id="jour" cx=".5" cy=".7" r=".7"><stop offset="0" stop-color="hsl(34 22% 62% / .3)"/><stop offset="1" stop-color="hsl(34 20% 50% / 0)"/></radialGradient>
  <radialGradient id="pose"><stop offset="0" stop-color="hsl(20 20% 3% / .75)"/><stop offset="1" stop-color="hsl(20 20% 3% / 0)"/></radialGradient>
  <clipPath id="c"><path d="${corps}"/></clipPath><clipPath id="b"><ellipse cx="${XD}" cy="${Y}" rx="${E}" ry="${R}"/></clipPath></defs>`;
s += '<rect x="70" y="400" width="160" height="140" fill="url(#jour)"/><ellipse cx="150" cy="537" rx="68" ry="6" fill="url(#pose)"/>';
// chenets : barre, pieds, montant à boule
for (const x of [118, 182]) s += `<path d="M${x - 9} 538Q${x - 7} 526 ${x} 525Q${x + 7} 526 ${x + 9} 538" fill="none" stroke="url(#fonte)" stroke-width="4.2" stroke-linecap="round"/><rect x="${x - 2.6}" y="${Y + R - 4}" width="5.2" height="${532 - Y - R}" fill="url(#fonte)"/>`;
s += `<path d="${corps}" fill="url(#ecorce)"/><g clip-path="url(#c)">`;
// écorce : plaques allongées, séparées de crevasses sombres, une arête claire au-dessus de chacune
for (let i = 0; i < 150; i++) {
  const v = h() * 2 - 1, y = Y + R * Math.sin(v * Math.PI / 2), l = 7 + h() * 17, x = XG - 14 + h() * (XD - XG + 16), e = 0.5 + 1.1 * Math.cos(v * 1.4);
  const d = `M${f(x)} ${f(y)}q${f(l * 0.3)} ${f((h() - 0.5) * 3)} ${f(l * 0.55)} ${f((h() - 0.5) * 1.6)}t${f(l * 0.45)} ${f((h() - 0.5) * 2)}`;
  s += `<path d="${d}" stroke="hsl(20 30% ${f(9 + h() * 9)}% / .8)" stroke-width="${f(e)}" fill="none" stroke-linecap="round"/><path d="${d}" transform="translate(0 ${f(-e)})" stroke="hsl(32 22% ${f(58 - 26 * (v + 1) / 2)}% / .55)" stroke-width="${f(e * 0.5)}" fill="none"/>`;
}
s += '</g>';
// bout scié : liseré d'écorce, aubier clair, cernes irréguliers, rayons, une gerce de séchage
s += `<ellipse cx="${XD}" cy="${Y}" rx="${E}" ry="${R}" fill="hsl(24 30% 24%)"/><ellipse cx="${XD}" cy="${Y}" rx="${E - 1.5}" ry="${R - 2.2}" fill="url(#bout)"/><g clip-path="url(#b)">`;
for (let k = 1; k <= 8; k++) s += `<ellipse cx="${f(XD - 0.8 + k * 0.1)}" cy="${f(Y + 1.6 - k * 0.2)}" rx="${f((E - 1.8) * k / 8.6)}" ry="${f((R - 2.8) * k / 8.6)}" fill="none" stroke="hsl(26 48% ${f(38 + k * 1.5)}% / .7)" stroke-width="${f(0.4 + h() * 0.45)}"/>`;
for (let k = 0; k < 16; k++) { const a = h() * 6.28, c = Math.cos(a), z = Math.sin(a); s += `<path d="M${f(XD + c * 3)} ${f(Y + z * 6)}L${f(XD + c * E * 0.8)} ${f(Y + z * R * 0.8)}" stroke="hsl(36 60% 82% / .35)" stroke-width=".4"/>`; }
s += `<path d="M${XD - 0.8} ${Y + 1.5}L${XD + 5.6} ${Y - 14}L${XD + 0.6} ${Y + 0.6}Z" fill="hsl(22 44% 22%)"/></g>`;
writeFileSync(sortie, `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="600" viewBox="0 0 300 600">${s}</svg>\n`);
