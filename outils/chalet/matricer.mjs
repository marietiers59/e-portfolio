#!/usr/bin/env node
/* =====================================================================
   matricer.mjs — textures du chalet en images WebP précalculées (#277)
   ---------------------------------------------------------------------
   Les SVG de medias/univers/ (écrits par generer.mjs) portent des filtres
   de couleur et des centaines de formes. Dans la maison 3D, le téléphone les
   redessinait à chaque changement d'angle : trop lent, d'où des parois vides
   un instant (clignotement). Une image matricielle se met à l'échelle sans
   être redessinée.

   Convertit chaque SVG en WebP (avec transparence) à l'échelle indiquée,
   dans Chromium (Playwright, déjà utilisé pour les tests).
     node outils/chalet/generer.mjs && node outils/chalet/matricer.mjs
   ===================================================================== */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const DOSSIER = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'medias', 'univers');

// nom → échelle (pixels de l'image par unité du SVG)
const TEXTURES = {
  // maison et conifères : outils/chalet/generer.mjs
  'rondins': 2, 'rondins-nuit': 2,
  'bouts': 3, 'bouts-nuit': 3,
  'cotes': 3, 'cotes-nuit': 3,
  'lauzes': 2, 'lauzes-d': 2, 'lauzes-g': 2, 'lauzes-tranche': 2, 'lauzes-tranche-nuit': 2, 'lambrequin': 2, 'lambrequin-nuit': 2,
  'tapis': 0.8, 'tapis-long': 0.8, 'fauteuil': 2, 'fauteuil-nu': 2, 'fauteuil-profil': 2, 'fauteuil-profil-plaid': 2, 'table-mug': 2, 'table-mug-deux': 2, 'vapeur': 3, 'sapin-noel': 2, 'sapin-noel-led': 2, 'cadeau': 2, 'cadeaux-petits': 2, 'porte-piece': 2, 'cheminee': 2, 'souche': 1.5, 'cheminee-vitre': 2, 'cheminee-feu': 2, 'cheminee-buche': 2, 'dracaena': 2, 'dracaena-rideau': 2, 'poinsettia': 3, 'couronne': 2, 'lustre': 2, 'fenetre': 1.5, 'voilage': 2, 'voilage-bout': 2, 'voilage-pli': 2, 'parquet-chene': 1.5, 'oeil-de-boeuf': 1.5,   // salle commune (#330), portes (#336)
  'planches': 2, 'planches-nuit': 2, 'porte-ecurie': 2, 'porte-ecurie-nuit': 2,   // écurie de la sellerie (#313)
  'arbre-epicea': 3.5, 'arbre-epicea-nuit': 3.5, 'arbre-sapin': 3.5, 'arbre-sapin-nuit': 3.5, 'arbre-pin': 2, 'arbre-pin-nuit': 2,
  'arbre-epicea-vert': 3.5, 'arbre-sapin-vert': 3.5, 'arbre-pin-vert': 2,
  // terrain au fil des saisons et temps forts : outils/chalet/saisons.mjs (#312)
  // un plan par chaîne de montagnes, et la vallée (#411)
  ...Object.fromEntries(['', '-loin', '-monts', '-collines'].flatMap((p) => ['printemps', 'ete', 'automne', 'hiver', 'hiver-nuit'].map((s) => [`paysage-${s.replace('-nuit', '')}${p}${s.endsWith('-nuit') ? '-nuit' : ''}`, 1.25]))),
  'pre-printemps': 1, 'pre-ete': 1, 'pre-automne': 1,
  ...Object.fromEntries(['erable', 'pommier', 'cerisier'].flatMap((a) => ['printemps', 'ete', 'automne', 'hiver', 'hiver-nuit'].map((s) => [`arbre-${a}-${s}`, a === 'pommier' ? 2 : 3.5]))),   // érables et cerisiers sont grands sur téléphone, comme les sapins (#440)
  'citrouille-grosse': 1.5, 'citrouille-grosse-lueur': 1.5, 'citrouilles-pile': 1.5, 'citrouilles-pile-lueur': 1.5,   // 31 octobre (#449)
  'lapin-assis': 2, 'lapin-broute': 2, 'lapin-accroupi': 2, 'lapin-detente': 2, 'lapin-reception': 2, 'oeufs-a': 2, 'oeufs-b': 2, 'oeufs-c': 2, 'poule-rousse': 2, 'poule-blanche': 2, ...Object.fromEntries(['', '-bariole', '-belge'].flatMap((j) => ['', '-lueur-a', '-lueur-b'].map((l) => [`lampions${j}${l}`, 2]))),
  ...Object.fromEntries(['a', 'b'].flatMap((v) => ['vert', 'sec', 'neige', 'neige-nuit'].map((e) => [`joncs-${v}-${e}`, 2]))),   // joncs du fossé (#312)
};
// Nuits du printemps, de l'été et de l'automne (#448) : pas de SVG à part, le dessin du jour sous la lumière des étoiles
// (même matrice de couleurs que l'hiver, « deNuit » dans saisons.mjs)
const DE_NUIT = ['printemps', 'ete', 'automne'].flatMap((s) => [`pre-${s}`, ...['', '-loin', '-monts', '-collines'].map((p) => `paysage-${s}${p}`), ...['erable', 'pommier', 'cerisier'].map((a) => `arbre-${a}-${s}`)])
  .concat(['epicea', 'sapin', 'pin'].map((a) => `arbre-${a}-vert`), ['joncs-a-vert', 'joncs-b-vert', 'joncs-a-sec', 'joncs-b-sec', 'citrouille-grosse', 'citrouilles-pile']);
for (const nom of DE_NUIT) TEXTURES[`${nom}-nuit`] = TEXTURES[nom];
const FILTRE_NUIT = '<filter id="nuit" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values=".26 0 0 0 .015  0 .31 0 0 .03  0 0 .46 0 .075  0 0 0 1 0"/></filter>';
function lireSvg(nom) {
  const fichier = join(DOSSIER, `${nom}.svg`);
  if (existsSync(fichier)) return readFileSync(fichier, 'utf8');
  return readFileSync(join(DOSSIER, `${nom.replace(/-nuit$/, '')}.svg`), 'utf8')
    .replace(/(<svg[^>]*>)([\s\S]*)<\/svg>/, (_, debut, corps) => `${debut}${FILTRE_NUIT}<g filter="url(#nuit)">${corps}</g></svg>`);
}
// noms donnés en argument : seulement ces textures (node outils/chalet/matricer.mjs poutres chaume …)
const choisis = process.argv.slice(2);
for (const nom of Object.keys(TEXTURES)) if (choisis.length && !choisis.includes(nom)) delete TEXTURES[nom];

const navigateur = await chromium.launch();
const page = await navigateur.newPage();
for (const [nom, echelle] of Object.entries(TEXTURES)) {
  const svg = lireSvg(nom);
  const dataUrl = await page.evaluate(async ([texte, k]) => {
    const img = new Image();
    img.src = `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(texte)))}`;
    await img.decode();
    const toile = document.createElement('canvas');
    toile.width = Math.round(img.naturalWidth * k);
    toile.height = Math.round(img.naturalHeight * k);
    toile.getContext('2d').drawImage(img, 0, 0, toile.width, toile.height);
    return toile.toDataURL('image/webp', 0.86);
  }, [svg, echelle]);
  const octets = Buffer.from(dataUrl.split(',')[1], 'base64');
  writeFileSync(join(DOSSIER, `${nom}.webp`), octets);
  console.log(`medias/univers/${nom}.webp  ${(octets.length / 1024).toFixed(0)} Ko`);
}
await navigateur.close();
