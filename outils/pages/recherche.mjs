/* =====================================================================
   recherche.mjs — index de la recherche du site (#434)
   ---------------------------------------------------------------------
   Comme le plan du site, l'index est lu dans les pages produites par
   construire.mjs, à chaque génération : rien à tenir à la main.
   Une fiche par page, rubrique, projet, étape de la frise, pièce de
   « Mon univers » et PDF : [sorte, page, titre, adresse, texte].
   scripts/recherche.js charge scripts/recherche-<langue>.json au premier
   usage du champ ; les adresses partent de la racine du site.
   Ce qui est caché aux visiteurs (.masque, hidden, commentaires) n'y
   entre pas, pas plus que les menus et le pied de page (gardé sur
   l'accueil, pour le contact).
   ===================================================================== */
import { TEXTES as PLAN, SITE, NOM } from './plan.mjs';

const SANS_FIN = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const EXCLUES = new Set(['head', 'script', 'style', 'svg', 'dialog', 'button', 'form', 'nav', 'template', 'video', 'noscript', 'canvas']);
const EN_LIGNE = new Set(['a', 'abbr', 'b', 'em', 'i', 'strong', 'sup', 'sub', 'time', 'cite', 'small', 'code', 'kbd', 'mark']);
const CLASSES_EXCLUES = /(?:^|\s)(?:masque|evitement|barre|entete-nav|notice-recruteur|pied-mentions|terminal|competence-mono|frise-nature|cadre-court|cartel-num|chantier|documents-stage)(?=\s|$)/;

const ENTITES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: '\'', nbsp: '\u00a0' };
const decoder = (texte) => texte.replace(/&(?:#x([\da-f]+)|#(\d+)|([a-z]+));/gi, (tout, hexa, decimal, nom) => {
  if (nom) {
    return ENTITES[nom] ?? tout;
  }
  return String.fromCodePoint(Number.parseInt(hexa ?? decimal, hexa ? 16 : 10));
});
const nettoyer = (texte) => decoder(texte).replace(/\s+/g, ' ').replace(/ ([,.)])/g, '$1').replace(/\( /g, '(').trim();

const attribut = (balise, nom) => new RegExp(`\\s${nom}="([^"]*)"`).exec(balise)?.[1];

function estExclue(nom, attributs, id) {
  const classes = attribut(attributs, 'class') ?? '';
  if (EXCLUES.has(nom) || CLASSES_EXCLUES.test(classes) || (nom === 'footer' && id !== 'index')) {
    return true;
  }
  if (attribut(attributs, 'aria-hidden') === 'true') {
    return true;
  }
  return /\shidden(?=[\s=>]|$)/.test(attributs) && !classes.includes('piece-texte');   // cartels des pièces : ouverts par un clic
}

/** Sorte de fiche qu'ouvre une balise, ou null. */
function ouvreFiche(nom, classes, id) {
  if (/\bcarte-emplacement\b/.test(classes)) {
    return 'projet';
  }
  if (nom === 'h2') {
    return classes.includes('cartel-titre') ? 'piece' : 'rubrique';
  }
  return nom === 'h3' && id === 'index' ? 'rubrique' : null;     // piliers et frise du parcours
}

/** Fiches d'une page : [{ sorte, titre, ancre, texte }], la première pour la page elle-même. */
function decouper(html, id) {
  const fiches = [{ sorte: 'page', titre: '', ancre: '', texte: '' }];
  const pile = [];
  let exclue = 0;                              // profondeur de la balise exclue en cours (0 : aucune)
  let titre = 0;                               // profondeur du titre en cours de lecture
  let ancreRubrique = '';
  let piece = '';
  const jetons = /<!--[\s\S]*?-->|<!doctype[^>]*>|<(\/?)([a-z][\da-z]*)((?:\s[^>]*)?)>|[^<]+/gi;
  for (const [jeton, fermante, balise, attributs] of html.matchAll(jetons)) {
    const fiche = fiches.at(-1);
    if (!balise) {
      if (!jeton.startsWith('<!') && !exclue) {
        fiche[titre ? 'titre' : 'texte'] += jeton;
      }
      continue;
    }
    const nom = balise.toLowerCase();
    if (!EN_LIGNE.has(nom) && !exclue) {
      fiche[titre ? 'titre' : 'texte'] += ' ';
    }
    if (fermante) {
      const rang = pile.lastIndexOf(nom);
      if (rang >= 0) {
        pile.length = rang;
      }
      exclue = exclue > pile.length ? 0 : exclue;
      titre = titre > pile.length ? 0 : titre;
      continue;
    }
    if (SANS_FIN.has(nom) || attributs.endsWith('/')) {
      continue;
    }
    pile.push(nom);
    if (exclue) {
      continue;
    }
    const classes = attribut(attributs, 'class') ?? '';
    piece = attribut(attributs, 'data-piece') ?? piece;
    if (estExclue(nom, attributs, id) || (titre && /\bsr\b/.test(classes))) {
      exclue = pile.length;
      continue;
    }
    const sorte = ouvreFiche(nom, classes, id);
    if (sorte) {
      const ancre = attribut(attributs, 'id');
      if (nom === 'h2') {
        ancreRubrique = sorte === 'piece' ? `piece-${piece}` : ancre ?? ancreRubrique;
      }
      fiches.push({ sorte, titre: '', ancre: ancre ?? ancreRubrique, texte: '' });
    }
    if ((sorte && sorte !== 'projet') || classes.includes('carte-titre')) {
      titre = pile.length;
    }
  }
  return fiches;
}

/** Contenu de scripts/recherche-<langue>.json : une fiche par ligne, pour des différences lisibles dans Git. */
export function indexer(rendues, langue, pages) {
  const documentsVus = new Set();
  const lignes = [];
  for (const { id, sortie, contenu } of rendues) {
    if (pages[id].plan === false || !pages[id][langue] || pages[id][langue] !== sortie) {
      continue;
    }
    const page = id === 'index' ? PLAN[langue].accueil : nettoyer(/<title>([^<]*)<\/title>/.exec(contenu)[1].replace(NOM, ''));
    for (const { sorte, titre, ancre, texte } of decouper(contenu, id)) {
      const intitule = sorte === 'page' ? page : nettoyer(titre);
      const contenuFiche = nettoyer(texte);
      if (intitule && contenuFiche) {          // un titre seul (« Liste des projets ») n'apprend rien au visiteur
        lignes.push([sorte, page, intitule, sortie + (ancre ? `#${ancre}` : ''), contenuFiche]);
      }
    }
    for (const [, lien] of contenu.matchAll(/href="([^":]+\.pdf)"/g)) {
      const chemin = new URL(lien, SITE + sortie).href.slice(SITE.length);
      if (!documentsVus.has(chemin)) {
        documentsVus.add(chemin);
        lignes.push(['document', page, chemin.split('/').pop(), chemin, '']);
      }
    }
  }
  return `[\n${lignes.map((ligne) => JSON.stringify(ligne)).join(',\n')}\n]\n`;
}
