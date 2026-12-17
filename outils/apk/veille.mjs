#!/usr/bin/env node
// Veille des APK (#247) : suit les nouvelles versions de Timer, Trouve-moi et Rempart
// publiées dans le dépôt marietiers59/APK (fichiers de la branche main ou « releases » GitHub),
// et met à jour les cartes de modeles/projets.html : lien de téléchargement, taille, numéro de version.
//
//   node outils/apk/veille.mjs            → met à jour le modèle si besoin, puis régénère les pages
//   node outils/apk/veille.mjs --essai    → dit seulement ce qui changerait
//   VEILLE_APK_FIXTURE=fichier.json       → lit les versions dans un fichier (essais), pas sur GitHub
//
// Lancé chaque vendredi par .github/workflows/veille-apk.yml.
import { readFileSync, writeFileSync, appendFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const RACINE = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const MODELE = join(RACINE, 'modeles', 'projets.html');
const DEPOT = 'marietiers59/APK';
const ESSAI = process.argv.includes('--essai');

// Appli (identifiant de carte) → forme du nom de fichier publié
const APPLIS = {
  timer: /^Timer-(\d+(?:\.\d+)*)\.apk$/i,
  'trouve-moi': /^Trouve-?Moi-(\d+(?:\.\d+)*)\.apk$/i,
  rempart: /^Rempart-(\d+(?:\.\d+)*)\.apk$/i,
};

function comparer(a, b) {
  const x = a.split('.').map(Number), y = b.split('.').map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const d = (x[i] ?? 0) - (y[i] ?? 0);
    if (d) return d;
  }
  return 0;
}

async function api(chemin) {
  const entetes = { Accept: 'application/vnd.github+json', 'User-Agent': 'veille-apk-e-portfolio' };
  if (process.env.GITHUB_TOKEN) entetes.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const r = await fetch(`https://api.github.com/repos/${DEPOT}/${chemin}`, { headers: entetes });
  if (!r.ok) throw new Error(`GitHub ${r.status} sur ${chemin}`);
  return r.json();
}

// Liste des fichiers candidats : { nom, taille, url, source }
async function candidats() {
  if (process.env.VEILLE_APK_FIXTURE) return JSON.parse(readFileSync(process.env.VEILLE_APK_FIXTURE, 'utf8'));
  const liste = [];
  for (const f of await api('contents?ref=main')) {
    if (f.type === 'file') liste.push({ nom: f.name, taille: f.size, url: `https://github.com/${DEPOT}/raw/main/${encodeURIComponent(f.name)}`, source: 'main' });
  }
  for (const rel of await api('releases?per_page=50')) {
    if (rel.draft || rel.prerelease) continue;
    for (const a of rel.assets) liste.push({ nom: a.name, taille: a.size, url: a.browser_download_url, source: `release ${rel.tag_name}` });
  }
  return liste;
}

function dernieres(liste) {
  const res = {};
  for (const [appli, forme] of Object.entries(APPLIS)) {
    for (const f of liste) {
      const m = forme.exec(f.nom);
      if (!m) continue;
      const v = m[1], actuel = res[appli];
      // À version égale, on préfère le fichier de main (adresse stable)
      if (!actuel || comparer(v, actuel.version) > 0 || (comparer(v, actuel.version) === 0 && f.source === 'main')) {
        res[appli] = { ...f, version: v };
      }
    }
  }
  return res;
}

const mo = (o, sep) => (o / 1e6).toFixed(1).replace('.', sep);

const echapper = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const versions = dernieres(await candidats());
let modele = readFileSync(MODELE, 'utf8');
const changements = [];

for (const [appli, d] of Object.entries(versions)) {
  // Bouton « Télécharger l'appli » : lien et taille lue par les lecteurs d'écran
  const lien = new RegExp(`(<a class="carte-action" data-apk="${echapper(appli)}" href=")([^"]+)("[^>]*>.*?\\(APK, <!--fr-->)([^<]+)(<!--en-->)([^<]+)(<!--\\/-->\\))`);
  const m = lien.exec(modele);
  if (!m) throw new Error(`bouton de téléchargement introuvable pour ${appli}`);
  const ancienne = (modele.match(new RegExp(`data-apk-version="${echapper(appli)}">([^<]+)<`)) || [])[1];
  const tailleFr = `${mo(d.taille, ',')} Mo`, tailleEn = `${mo(d.taille, '.')} MB`;
  if (m[2] === d.url && m[4] === tailleFr && m[6] === tailleEn && ancienne === d.version) continue;
  modele = modele.replace(lien, `$1${d.url}$3${tailleFr}$5${tailleEn}$7`);
  modele = modele.replaceAll(new RegExp(`(data-apk-version="${echapper(appli)}">)[^<]+(<)`, 'g'), `$1${d.version}$2`);
  changements.push(`${appli} : ${ancienne ?? '?'} → ${d.version} (${d.nom}, ${d.source}, ${tailleFr})`);
}

for (const appli of Object.keys(APPLIS)) {
  if (!versions[appli]) console.warn(`attention : aucune version de ${appli} trouvée dans ${DEPOT}, carte laissée telle quelle`);
}

if (!changements.length) console.log('Rien de nouveau dans le dépôt APK.');
else {
  console.log(changements.join('\n'));
  if (!ESSAI) {
    writeFileSync(MODELE, modele);
    execFileSync('node', [join(RACINE, 'outils', 'pages', 'construire.mjs')], { stdio: 'inherit' });
  }
}

if (process.env.GITHUB_OUTPUT) {
  appendFileSync(process.env.GITHUB_OUTPUT, `nouveau=${changements.length && !ESSAI ? 'oui' : 'non'}\n`);
  appendFileSync(process.env.GITHUB_OUTPUT, `resume<<FIN\n${changements.map((c) => `- ${c}`).join('\n')}\nFIN\n`);
}
