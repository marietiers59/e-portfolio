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

/* ---------- Tapis persan, 800 × 500 : bordures, médaillon, écoinçons, franges ---------- */
{
  const L = 800, H = 500, h = graine(503);
  const rouge = 'hsl(356 58% 34%)', marine = 'hsl(222 48% 22%)', ivoire = 'hsl(40 46% 82%)', or = 'hsl(38 62% 52%)', vert = 'hsl(164 30% 30%)';
  let c = `<defs><pattern id="motif" width="28" height="28" patternUnits="userSpaceOnUse">
    <rect width="28" height="28" fill="${rouge}"/><path d="M14 4l5 10-5 10-5-10z" fill="hsl(356 50% 28%)"/>
    <circle cx="14" cy="14" r="2.4" fill="${or}"/><circle cx="0" cy="0" r="3" fill="${marine}"/><circle cx="28" cy="0" r="3" fill="${marine}"/>
    <circle cx="0" cy="28" r="3" fill="${marine}"/><circle cx="28" cy="28" r="3" fill="${marine}"/></pattern>
    <pattern id="frise" width="36" height="36" patternUnits="userSpaceOnUse"><rect width="36" height="36" fill="${marine}"/>
    <path d="M0 18h8l6-8 6 8 6-8 6 8h4" stroke="${or}" stroke-width="3" fill="none"/><circle cx="14" cy="26" r="3" fill="${ivoire}"/><circle cx="26" cy="26" r="3" fill="${rouge}"/></pattern>
    <filter id="laine"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="7"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .22 0"/><feComposite in2="SourceGraphic" operator="in"/></filter></defs>`;
  // franges aux deux extrémités
  for (let x = 10; x < L - 10; x += 5) c += `<path d="M${x} 0v14M${x} ${H}v-14" stroke="${ivoire}" stroke-width="2"/>`;
  c += `<rect x="0" y="12" width="${L}" height="${H - 24}" fill="url(#frise)"/>`;
  c += `<rect x="40" y="52" width="${L - 80}" height="${H - 104}" fill="${ivoire}"/>`;
  c += `<rect x="52" y="64" width="${L - 104}" height="${H - 128}" fill="url(#motif)"/>`;
  // médaillon central, en losange à pointes
  const cx = L / 2, cy = H / 2;
  c += `<path d="M${cx - 230} ${cy}L${cx - 150} ${cy - 40}L${cx - 110} ${cy - 120}L${cx} ${cy - 150}L${cx + 110} ${cy - 120}L${cx + 150} ${cy - 40}L${cx + 230} ${cy}L${cx + 150} ${cy + 40}L${cx + 110} ${cy + 120}L${cx} ${cy + 150}L${cx - 110} ${cy + 120}L${cx - 150} ${cy + 40}Z" fill="${marine}" stroke="${or}" stroke-width="5"/>`;
  c += `<ellipse cx="${cx}" cy="${cy}" rx="120" ry="80" fill="${ivoire}" stroke="${rouge}" stroke-width="8"/>`;
  c += `<ellipse cx="${cx}" cy="${cy}" rx="60" ry="40" fill="${rouge}"/>`;
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; c += `<ellipse cx="${f(cx + Math.cos(a) * 88)}" cy="${f(cy + Math.sin(a) * 58)}" rx="14" ry="8" transform="rotate(${f(a * 180 / Math.PI)} ${f(cx + Math.cos(a) * 88)} ${f(cy + Math.sin(a) * 58)})" fill="${vert}"/>`; }
  c += `<circle cx="${cx}" cy="${cy}" r="14" fill="${or}"/>`;
  // écoinçons
  for (const [x, y, sx, sy] of [[52, 64, 1, 1], [L - 52, 64, -1, 1], [52, H - 64, 1, -1], [L - 52, H - 64, -1, -1]]) {
    c += `<path d="M${x} ${y}h${110 * sx}q${-40 * sx} ${30 * sy} ${-50 * sx} ${70 * sy}q${-30 * sx} ${-6 * sy} ${-60 * sx} ${10 * sy}z" fill="${marine}" stroke="${or}" stroke-width="3"/>`;
  }
  c += `<rect width="${L}" height="${H}" fill="#000" filter="url(#laine)"/>`;
  void h;
  ecrire('tapis.svg', L, H, c);
}

/* ---------- Fauteuil bergère et plaid écru, 360 × 340 (vu de trois quarts face) ---------- */
{
  const bois = 'hsl(30 46% 36%)', boisClair = 'hsl(32 50% 50%)', tissu = 'hsl(18 40% 52%)', tissuSombre = 'hsl(16 38% 40%)';
  let c = `<defs><linearGradient id="dos" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${tissu}"/><stop offset="1" stop-color="${tissuSombre}"/></linearGradient>
    <linearGradient id="plaid" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(42 40% 92%)"/><stop offset="1" stop-color="hsl(38 30% 78%)"/></linearGradient></defs>`;
  c += `<ellipse cx="180" cy="334" rx="150" ry="6" fill="hsl(0 0% 0% / .25)"/>`;
  c += `<path d="M66 330l10-70M294 330l-10-70M110 330l4-50M250 330l-4-50" stroke="${bois}" stroke-width="12" stroke-linecap="round"/>`;   // pieds cambrés
  c += `<path d="M70 30Q180 -6 290 30Q312 90 300 190L60 190Q48 90 70 30Z" fill="${boisClair}"/>`;                                      // cadre du dossier
  c += `<path d="M84 44Q180 14 276 44Q294 100 284 186L76 186Q66 100 84 44Z" fill="url(#dos)"/>`;                                       // dossier capitonné
  for (const [x, y] of [[130, 80], [180, 70], [230, 80], [150, 130], [210, 130]]) c += `<circle cx="${x}" cy="${y}" r="4" fill="${tissuSombre}"/><path d="M${x} ${y}l-14 -14M${x} ${y}l14 -14M${x} ${y}l-14 14M${x} ${y}l14 14" stroke="hsl(16 36% 44% / .5)" stroke-width="2"/>`;
  c += `<path d="M36 170Q36 140 64 146L64 250L36 250Z" fill="url(#dos)" stroke="${boisClair}" stroke-width="8"/>`;                  // accoudoirs pleins
  c += `<path d="M324 170Q324 140 296 146L296 250L324 250Z" fill="url(#dos)" stroke="${boisClair}" stroke-width="8"/>`;
  c += `<path d="M30 160h40M290 160h40" stroke="${bois}" stroke-width="12" stroke-linecap="round"/>`;
  c += `<path d="M58 196Q180 176 302 196L310 252Q180 270 50 252Z" fill="${tissu}"/>`;                                                  // coussin d'assise
  c += `<path d="M54 252Q180 272 306 252L304 274Q180 292 56 274Z" fill="${bois}"/>`;                                                   // ceinture
  // plaid écru jeté pêle-mêle : sur le dossier, puis qui retombe sur l'assise et l'accoudoir droit
  c += `<path d="M190 34Q240 26 282 48Q300 96 292 150Q300 210 318 250L296 290Q268 280 250 300Q236 260 206 254Q170 246 150 214Q170 170 200 156Q178 110 190 34Z" fill="url(#plaid)"/>`;
  c += `<path d="M206 60Q230 110 220 160M240 54Q262 120 258 200M220 180Q250 220 262 280M180 220Q220 230 238 256" stroke="hsl(36 22% 70%)" stroke-width="3" fill="none"/>`;   // plis
  for (let x = 252; x <= 316; x += 7) c += `<path d="M${x} ${f(286 + (x - 252) * -0.4)}l${f(-1 + (x % 3))} 12" stroke="hsl(40 30% 86%)" stroke-width="2"/>`;   // franges
  c += `<path d="M196 40l90 10M194 70l96 8" stroke="hsl(36 30% 84% / .7)" stroke-width="2"/>`;                                       // côtes du tricot
  ecrire('fauteuil.svg', 360, 340, c);
}

/* ---------- Table basse ronde en bois et mug fumant, 220 × 220 ---------- */
{
  let c = `<defs><linearGradient id="plateau" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="hsl(28 46% 30%)"/><stop offset=".5" stop-color="hsl(30 50% 44%)"/><stop offset="1" stop-color="hsl(28 46% 30%)"/></linearGradient></defs>`;
  c += `<ellipse cx="110" cy="214" rx="80" ry="5" fill="hsl(0 0% 0% / .25)"/>`;
  c += `<path d="M60 128L48 212M160 128L172 212M90 130L88 206M130 130L132 206" stroke="hsl(28 46% 28%)" stroke-width="10" stroke-linecap="round"/>`;
  c += `<path d="M58 176h104" stroke="hsl(28 44% 32%)" stroke-width="6"/>`;
  c += `<ellipse cx="110" cy="126" rx="84" ry="22" fill="hsl(28 46% 26%)"/><ellipse cx="110" cy="120" rx="84" ry="22" fill="url(#plateau)"/>`;
  c += `<ellipse cx="110" cy="120" rx="60" ry="14" fill="none" stroke="hsl(30 40% 36% / .6)" stroke-width="2"/>`;
  // mug de céramique vert sapin, anse, café, vapeur
  c += `<path d="M94 82h36v34q0 8 -8 8h-20q-8 0 -8 -8z" fill="hsl(158 36% 34%)"/><ellipse cx="112" cy="82" rx="18" ry="5" fill="hsl(24 40% 20%)"/>`;
  c += `<path d="M130 90q14 0 14 12t-14 12" stroke="hsl(158 36% 30%)" stroke-width="5" fill="none"/>`;
  c += `<path d="M98 92v24" stroke="hsl(158 30% 56% / .6)" stroke-width="3"/>`;
  c += `<g fill="none" stroke="hsl(0 0% 100% / .75)" stroke-linecap="round"><path d="M104 74q-8 -12 0 -22t0 -22" stroke-width="3.5"/><path d="M118 72q8 -12 0 -22t2 -20" stroke-width="3"/></g>`;
  ecrire('table-mug.svg', 220, 220, c);
}

/* ---------- Sapin de Noël décoré, 320 × 440 ; ses LED à part (même cadre) ---------- */
{
  const h = graine(521), W = 320, H = 440, cx = 160, pied = 400, cime = 50;
  let c = `<defs><radialGradient id="rouge" cx=".35" cy=".3" r=".7"><stop offset="0" stop-color="#fff"/><stop offset=".18" stop-color="hsl(2 96% 66%)"/><stop offset=".6" stop-color="hsl(0 90% 44%)"/><stop offset="1" stop-color="hsl(356 80% 24%)"/></radialGradient>
    <radialGradient id="bleu" cx=".35" cy=".3" r=".7"><stop offset="0" stop-color="#fff"/><stop offset=".18" stop-color="hsl(222 90% 70%)"/><stop offset=".6" stop-color="hsl(224 80% 40%)"/><stop offset="1" stop-color="hsl(228 76% 20%)"/></radialGradient>
    <linearGradient id="argent" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="hsl(210 10% 62%)"/><stop offset=".45" stop-color="#fff"/><stop offset="1" stop-color="hsl(210 10% 56%)"/></linearGradient>
    <linearGradient id="pot" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="hsl(4 52% 30%)"/><stop offset=".5" stop-color="hsl(4 56% 42%)"/><stop offset="1" stop-color="hsl(4 52% 28%)"/></linearGradient></defs>`;
  c += `<ellipse cx="${cx}" cy="436" rx="70" ry="4" fill="hsl(0 0% 0% / .3)"/>`;
  c += `<path d="M118 400h84l-10 36h-64z" fill="url(#pot)"/><rect x="112" y="394" width="96" height="10" rx="3" fill="hsl(4 50% 26%)"/>`;
  c += `<rect x="${cx - 8}" y="370" width="16" height="30" fill="hsl(24 40% 22%)"/>`;
  // feuillage (#330) : pas d'étages en triangles ; des centaines de rameaux tombants, en éventail depuis
  // le tronc, plus longs vers le bas, du plus sombre (derrière) au plus clair (devant)
  const larg = (y) => 132 * Math.pow(Math.max(0, (y - cime - 14) / (pied - 20 - cime - 14)), 0.92);
  c += `<path d="M${cx} ${cime + 14}L${cx + 128} ${pied - 26}Q${cx} ${pied - 4} ${cx - 128} ${pied - 26}Z" fill="hsl(150 46% 14%)"/>`;   // masse sombre du cœur
  for (const [n, l0, l1, ep] of [[260, 14, 22, 4.2], [340, 24, 34, 3.4], [260, 38, 48, 2.6]]) {
    for (let k = 0; k < n; k++) {
      const y = cime + 18 + h() * (pied - cime - 44), w = larg(y), x0 = cx + (h() - 0.5) * 2 * w * 0.5;
      const sens = x0 < cx ? -1 : 1, lg = 10 + h() * (w * 0.55 + 6), x1 = Math.min(cx + w, Math.max(cx - w, x0 + sens * lg)), y1 = y + 6 + h() * 10;
      const L = l0 + h() * (l1 - l0);
      c += `<path d="M${f(x0)} ${f(y)}Q${f((x0 + x1) / 2)} ${f(y - 4)} ${f(x1)} ${f(y1)}" stroke="hsl(${f(140 + h() * 18)} ${f(40 + h() * 12)}% ${f(L)}%)" stroke-width="${f(ep + h() * 1.5)}" stroke-linecap="round" fill="none"/>`;
    }
  }
  const largeurA = (y) => larg(y) * 0.92;
  // guirlandes dorées en festons, d'un bord à l'autre
  for (const [y0, y1] of [[130, 150], [200, 225], [275, 300], [340, 365]]) {
    const a = largeurA(y0), b = largeurA(y1);
    c += `<path d="M${f(cx - a)} ${y0}Q${cx} ${y1 + 26} ${f(cx + b)} ${y1}" stroke="hsl(44 90% 56%)" stroke-width="6" fill="none" stroke-dasharray="3 2"/>`;
    c += `<path d="M${f(cx - a)} ${y0}Q${cx} ${y1 + 26} ${f(cx + b)} ${y1}" stroke="hsl(48 100% 78% / .8)" stroke-width="2" fill="none"/>`;
  }
  // boules rouge vif et bleu roi, luisantes
  const boules = [[120, 120], [196, 132], [96, 196], [158, 186], [224, 206], [72, 270], [134, 262], [200, 276], [250, 290], [100, 340], [170, 336], [236, 352], [56, 352], [150, 110]];
  boules.forEach(([x, y], i) => {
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

/* ---------- Cadeau cubique violet luisant, ruban orange vif, 200 × 200 (cube vu de trois quarts) ---------- */
{
  const o = 'hsl(26 100% 54%)', oc = 'hsl(30 100% 66%)';
  let c = `<defs><linearGradient id="face" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(276 70% 58%)"/><stop offset=".5" stop-color="hsl(278 64% 42%)"/><stop offset="1" stop-color="hsl(280 60% 28%)"/></linearGradient>
    <linearGradient id="cote" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(278 58% 36%)"/><stop offset="1" stop-color="hsl(282 56% 20%)"/></linearGradient>
    <linearGradient id="dessus" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(274 80% 76%)"/><stop offset="1" stop-color="hsl(278 64% 52%)"/></linearGradient></defs>`;
  c += `<ellipse cx="100" cy="194" rx="80" ry="5" fill="hsl(0 0% 0% / .3)"/>`;
  c += `<path d="M30 92L120 92L120 190L30 190Z" fill="url(#face)"/>`;
  c += `<path d="M120 92L172 66L172 160L120 190Z" fill="url(#cote)"/>`;
  c += `<path d="M30 92L82 66L172 66L120 92Z" fill="url(#dessus)"/>`;
  c += `<path d="M42 100L52 100L42 170Z" fill="hsl(0 0% 100% / .35)"/><path d="M60 78L110 78L96 86L46 86Z" fill="hsl(0 0% 100% / .4)"/>`;   // reflets (luisant)
  c += `<path d="M75 92V190M146 79V175" stroke="${o}" stroke-width="12"/><path d="M75 92L127 66M56 79L146 79" stroke="${o}" stroke-width="10"/>`;   // ruban croisé : face, côté, dessus
  c += `<path d="M71 92V190" stroke="${oc}" stroke-width="3"/>`;
  // nœud
  c += `<path transform="translate(1 7)" d="M100 72C80 50 60 52 66 66C70 76 90 76 100 72Z" fill="${o}"/><path transform="translate(1 7)" d="M100 72C120 48 144 52 136 68C130 78 110 76 100 72Z" fill="${o}"/>`;
  c += `<path d="M101 79C92 92 86 106 82 116M101 79C112 92 118 104 124 110" stroke="${o}" stroke-width="7" fill="none"/>`;
  c += `<ellipse cx="101" cy="79" rx="9" ry="7" fill="hsl(22 100% 46%)"/><path d="M76 60C80 56 88 60 90 66M124 58C120 56 112 60 110 66" stroke="${oc}" stroke-width="2.5" fill="none"/>`;
  ecrire('cadeau.svg', 200, 200, c);
}
