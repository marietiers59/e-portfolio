/* =====================================================================
   relief.mjs — le relief des montagnes du chalet, commun à toutes les saisons (#309, #310)
   ---------------------------------------------------------------------
   Mêmes ballons que le paysage d'hiver (outils/chalet/generer.mjs, #287, #289, #299) : mêmes dômes,
   même hasard (graine 71), donc mêmes silhouettes. Seules changent les couleurs et la végétation :
   chaque saison donne ses teintes, ses forêts et, en été, ses estives (moutons).
   Si le relief d'hiver change dans generer.mjs, reporter les dômes ici.
   ===================================================================== */

export function graine(n) {
  return () => {
    n |= 0; n = (n + 0x6d2b79f5) | 0;
    let t = Math.imul(n ^ (n >>> 15), 1 | n);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const f = (n) => (Math.round(n * 10) / 10).toString();
const chemin = (pts) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${f(x)} ${f(y)}`).join('');

const L = 1600, H = 640;

/** Les trois chaînes d'hiver : points de crête, du fond vers l'avant. */
export function chaines() {
  const hm = graine(71);
  function ballons(base, domes, ondulation) {
    const ph = [hm() * 6.3, hm() * 6.3];
    const pts = [];
    for (let i = 0; i <= 200; i++) {
      const x = -60 + ((L + 120) * i) / 200;
      let y = base;
      // reliefs adoucis (#312) : dômes moins hauts et plus larges, crête presque lisse
      for (const [xd, hd, wd] of domes) for (const d of [-L, 0, L]) y -= hd * 0.72 * Math.exp(-(((x - xd - d) / (wd * 1.3)) ** 2));
      y += 0.4 * ondulation * (Math.sin((2 * Math.PI * 16 * x) / L + ph[0]) + 0.5 * Math.sin((2 * Math.PI * 39 * x) / L + ph[1]));
      pts.push([x, y]);
    }
    return pts;
  }
  return [
    ballons(330, [[1180, 150, 230], [1500, 70, 200], [250, 40, 260]], 2),
    ballons(400, [[110, 150, 190], [470, 285, 230], [860, 150, 200], [1250, 150, 230], [1590, 160, 200]], 3),
    ballons(452, [[260, 95, 210], [660, 70, 180], [1010, 110, 240], [1400, 80, 200]], 2.5),
  ];
}
/** Hauteur de la crête à l'abscisse x. */
export const creteEn = (pts, x) => pts.reduce((m, p) => (Math.abs(p[0] - x) < Math.abs(m[0] - x) ? p : m))[1];

/**
 * Montagnes peintes : pour chaque chaîne, ombre puis soleil (silhouette décalée et floutée, lumière de
 * gauche), puis la végétation. teintes[i] = { soleil: [haut, bas], ombre: [haut, bas], decal }.
 * vegetation(i, pts, h) rend le SVG de la chaîne i (forêts, estives…), découpé à sa silhouette.
 * brume : couleur du voile d'air qui monte du creux entre deux chaînes, plus dense au loin (#411).
 * Rend un dessin par chaîne, du fond vers l'avant : chacune a son plan dans la scène en 3D.
 */
export function montagnes(teintes, vegetation, h, brume) {
  return chaines().map((pts, i) => {
    let corps = '';
    const c = teintes[i];
    const forme = `${chemin(pts)}L${L + 60} ${H}L-60 ${H}Z`;
    corps += `<defs>
      <linearGradient id="ms${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.soleil[0]}"/><stop offset="1" stop-color="${c.soleil[1]}"/></linearGradient>
      <linearGradient id="mo${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.ombre[0]}"/><stop offset="1" stop-color="${c.ombre[1]}"/></linearGradient>
      <linearGradient id="mb${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${brume}" stop-opacity="0"/><stop offset="1" stop-color="${brume}" stop-opacity="${[0.6, 0.5, 0.35][i]}"/></linearGradient>
      <filter id="mflou${i}" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="4"/></filter>
      <clipPath id="mclip${i}"><path d="${forme}"/></clipPath></defs>`;
    corps += `<g clip-path="url(#mclip${i})"><path d="${forme}" fill="url(#mo${i})"/>
      <path d="${forme}" fill="url(#ms${i})" filter="url(#mflou${i})" transform="translate(${c.decal[0]} ${c.decal[1]})"/>${vegetation(i, pts, h)}<rect y="${[300, 330, 400][i]}" width="${L}" height="${[100, 130, 90][i]}" fill="url(#mb${i})"/><rect y="${[400, 460, 490][i]}" width="${L}" height="240" fill="${brume}" fill-opacity="${[0.6, 0.5, 0.35][i]}"/></g>`;
    return corps;
  });
}

/** Forêt de feuillus et de sapins verts sur les bas des versants, clairsemée vers les sommets (chaumes nus). */
export function foret(pts, h, { loin, bas, n, teinte }) {
  const arbres = [];
  for (let k = 0; k < n; k++) {
    const x = h() * L, crete = creteEn(pts, x), t = h();
    if (h() > t * 1.5) continue;
    const y = crete + 26 + t * (bas - crete - 26);
    if (y > bas || y < crete + 22) continue;
    arbres.push([x, y]);
  }
  arbres.sort((a, b) => a[1] - b[1]);
  let s = '';
  for (const [x, y] of arbres) {
    const ht = (loin ? 5 : 8) + h() * (loin ? 4 : 7);
    const [t0, s0, l0] = teinte(h);
    if (h() < 0.45) s += `<path d="M${f(x)} ${f(y - ht)}L${f(x + ht * 0.3)} ${f(y)}H${f(x - ht * 0.3)}Z" fill="hsl(${f(t0 + 20)} ${f(s0)}% ${f(l0 - 6)}%)"/>`;   // sapin
    else s += `<ellipse cx="${f(x)}" cy="${f(y - ht * 0.45)}" rx="${f(ht * 0.42)}" ry="${f(ht * 0.5)}" fill="hsl(${f(t0)} ${f(s0)}% ${f(l0)}%)"/><ellipse cx="${f(x - ht * 0.12)}" cy="${f(y - ht * 0.6)}" rx="${f(ht * 0.2)}" ry="${f(ht * 0.22)}" fill="hsl(${f(t0 - 6)} ${f(s0)}% ${f(l0 + 10)}%)"/>`;   // feuillu, côté soleil
  }
  return s;
}
