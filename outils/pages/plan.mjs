/* =====================================================================
   plan.mjs — plan du site, façon commande « tree » (#432)
   ---------------------------------------------------------------------
   Rien n'est écrit à la main : l'arborescence est lue dans les pages
   produites par construire.mjs, à chaque génération.
     · une branche par page de modeles/pages.json (sauf "plan": false) ;
     · dessous, ses rubriques (titres h2 dotés d'un id), ses projets
       (cartes) et ses PDF ;
     · chaque ligne est un lien.
   Le même relevé produit sitemap.xml, limité aux pages indexables.
   ===================================================================== */
export const SITE = 'https://marietiers59.github.io/e-portfolio/';
const DEPOT = 'https://github.com/marietiers59/e-portfolio/blob/main/';
export const NOM = / · Marie Tiers$/;

export const TEXTES = {
  fr: {
    accueil: 'Accueil', script: 'le script qui dessine ce plan, sur GitHub', robots: 'version pour les moteurs de recherche, sitemap.xml',
    total: { pages: ['page', 'pages'], rubriques: ['rubrique', 'rubriques'], projets: ['projet', 'projets'], documents: ['document', 'documents'] },
  },
  en: {
    accueil: 'Home', script: 'the script that draws this map, on GitHub', robots: 'version for search engines, sitemap.xml',
    total: { pages: ['page', 'pages'], rubriques: ['section', 'sections'], projets: ['project', 'projects'], documents: ['document', 'documents'] },
  },
};

/** Retire ce qui n'est pas une rubrique de la page : commentaires, fenêtres masquées, pied de page (gardé sur l'accueil). */
function corps(html, id) {
  const utile = html.replace(/<!--[\s\S]*?-->/g, '').replace(/<dialog\b[\s\S]*?<\/dialog>/g, '');
  return id === 'index' ? utile : utile.replace(/<footer\b[\s\S]*?<\/footer>/g, '');
}

/** Texte d'un titre : sans les précisions réservées aux lecteurs d'écran ni les balises, sauf <i> (mots étrangers). */
function intitule(html) {
  return html.replace(/<span class="sr">[\s\S]*?<\/span>/g, '').replace(/<(?!\/?i\b)[^>]+>/g, '').replace(/\s+/g, ' ').trim();
}

/** Rubriques et projets d'une page, dans l'ordre de lecture : [{ sorte, ancre, titre }]. */
function rubriques(html) {
  const reperes = /<li class="[^"]*\bcarte-emplacement\b[^"]*" id="([^"]+)"|<h2\b[^>]*?\sid="([^"]+)"[^>]*>([\s\S]*?)<\/h2>|<h3 class="carte-titre">([\s\S]*?)<\/h3>/g;
  const trouvees = [];
  let carte = null;
  for (const [, idCarte, idTitre, titre, titreCarte] of html.matchAll(reperes)) {
    if (idCarte) {
      carte = idCarte;
    } else if (idTitre) {
      trouvees.push({ sorte: 'rubriques', ancre: idTitre, titre: intitule(titre) });
    } else if (carte) {
      trouvees.push({ sorte: 'projets', ancre: carte, titre: intitule(titreCarte) });
      carte = null;
    }
  }
  return trouvees;
}

/** Relevé d'une langue : [{ id, sortie, titre, enfants: [{ sorte, chemin, titre }] }], chemins depuis la racine du site. */
function relever(rendues, langue, pages) {
  const documentsVus = new Set();
  return rendues.filter((page) => page.langue === langue && pages[page.id].plan !== false).map(({ id, sortie, contenu }) => {
    const html = corps(contenu, id);
    const enfants = rubriques(html).map(({ sorte, ancre, titre }) => ({ sorte, titre, chemin: `${sortie}#${ancre}` }));
    for (const [, lien] of html.matchAll(/href="([^":]+\.pdf)"/g)) {
      const chemin = new URL(lien, SITE + sortie).href.slice(SITE.length);
      if (!documentsVus.has(chemin)) {           // un PDF n'apparaît que sous la première page qui le propose
        documentsVus.add(chemin);
        enfants.push({ sorte: 'documents', titre: chemin.split('/').pop(), chemin });
      }
    }
    const titre = id === 'index' ? TEXTES[langue].accueil : /<title>([^<]*)<\/title>/.exec(contenu)[1].replace(NOM, '');
    return { id, sortie, titre, enfants };
  });
}

/** Le plan en HTML, vu depuis la page « depuis » ; adresse(depuis, cible) vient de construire.mjs. */
export function dessinerPlan({ rendues, langue, pages, depuis, adresse }) {
  const textes = TEXTES[langue];
  const releve = relever(rendues, langue, pages);
  const lien = (chemin, titre) => {
    const [fichier, ancre] = chemin.split('#');
    const ici = chemin === depuis ? ' aria-current="page"' : '';
    return `<a class="terminal-lien" href="${adresse(depuis, fichier)}${ancre ? `#${ancre}` : ''}"${ici}>${titre}</a>`;
  };
  const compte = { pages: releve.length, rubriques: 0, projets: 0, documents: 0 };
  const lignes = [];
  for (const { sortie, titre, enfants } of releve) {
    if (enfants.length === 0) {
      lignes.push(`      <li>${lien(sortie, titre)}</li>`);
      continue;
    }
    lignes.push(`      <li>${lien(sortie, titre)}`, '        <ul>');
    for (const enfant of enfants) {
      compte[enfant.sorte] += 1;
      lignes.push(`          <li>${lien(enfant.chemin, enfant.titre)}</li>`);
    }
    lignes.push('        </ul>', '      </li>');
  }
  const total = Object.entries(compte).filter(([, n]) => n > 0)
    .map(([sorte, n]) => `${n} ${textes.total[sorte][n > 1 ? 1 : 0]}`).join(', ');
  return [
    `<a class="terminal-lien terminal-commande" href="${DEPOT}outils/pages/plan.mjs"><span class="terminal-invite">marie@portfolio:~$</span> tree e-portfolio<span class="sr"> (${textes.script})</span></a>`,
    '<ul class="arbre">',
    `  <li>${lien(pages.index[langue], 'e-portfolio')}`,
    '    <ul>',
    ...lignes,
    '    </ul>',
    '  </li>',
    '</ul>',
    `<a class="terminal-lien terminal-total" href="${adresse(depuis, 'sitemap.xml')}">${total}<span class="sr"> (${textes.robots})</span></a>`,
  ].join('\n');
}

/** sitemap.xml : les pages sans « noindex », à leur adresse canonique. */
export function planGoogle(rendues) {
  const adresses = rendues.filter(({ contenu }) => !contenu.includes('name="robots" content="noindex"'))
    .map(({ sortie }) => `  <url><loc>${SITE}${sortie.replace(/index\.html$/, '')}</loc></url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>
<!-- Plan du site pour Google (#428), généré par outils/pages/construire.mjs : ne pas modifier à la main -->
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${adresses.join('\n')}
</urlset>
`;
}
