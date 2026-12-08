#!/usr/bin/env node
/* =====================================================================
   construire.mjs — écrit le service Minitel « 3615 TIERS » (#233)
   ---------------------------------------------------------------------
   Produit minitel/tiers.xml (français) et minitel/tiers-en.xml (anglais),
   au format XMLint de la passerelle MiniPavi (www.minipavi.fr). Le même
   fichier sert au vrai Minitel (via MiniPavi) et à la page minitel.html
   du site (scripts/minitel.js). Mode d'emploi : outils/minitel/LISEZMOI.md

     node outils/minitel/construire.mjs              réécrit les deux XML
     node outils/minitel/construire.mjs --verifier   échoue s'ils ne sont
                                                     pas à jour (CI, hook)

   Aucune dépendance : Node 18 ou plus suffit.
   ===================================================================== */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

/* Le contexte de MiniPavi garde le XML entier et coupe à 65 000 caractères :
   au-delà, le service casse. On garde de la marge. */
const TAILLE_MAX = 55000;

/* Caractères que le Minitel sait afficher : ASCII imprimable (sans ` ^ { | } ~ \)
   et les lettres que MiniPavi convertit en accents vidéotex (jeu G2). */
const PERMIS = /^[ !"#$%&'()*+,\-./0-9:;<=>?@A-Z[\]_a-zéèàçêÉÈÀÊôîûùïëâüöœŒ°]*$/;

/* ---------- 1. Balises XMLint ---------- */
const attr = (texte) => String(texte).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const B = {
  efface: () => '<efface/>',
  pos: (l, c) => `<position ligne="${l}" col="${c}"/>`,
  coul: (texte, fond) => `<couleur${texte ? ` texte="${texte}"` : ''}${fond ? ` fond="${fond}"` : ''}/>`,
  ecrit: (t) => {
    if (!PERMIS.test(t)) throw new Error(`caractère non affichable par le Minitel dans « ${t} »`);
    return `<ecrit texte="${attr(t)}"/>`;
  },
  dh: () => '<doublehauteur/>',
  dl: () => '<doublelargeur/>',
  dt: () => '<doubletaille/>',
  inv: (actif) => `<inversion mode="${actif ? 'actif' : 'inactif'}"/>`,
  clig: (actif) => `<clignote mode="${actif ? 'actif' : 'inactif'}"/>`,
  graph: () => '<graphique/>',
  texte: () => '<texte/>',
  rep: (car, n) => `<repete caractere="${attr(car)}" nombre="${n}"/>`,
  rect: (l, c, larg, haut, couleur) => `<rectangle ligne="${l}" col="${c}" largeur="${larg}" hauteur="${haut}" couleur="${couleur}"/>`,
};

/** Une ligne de texte : position, couleurs, taille, puis le texte. Vérifie qu'elle tient sur l'écran. */
function ligne(l, c, t, { couleur = 'blanc', fond, taille, inverse = false, clignote = false } = {}) {
  const largeur = taille === 'dl' || taille === 'dt' ? 2 : 1;
  if (c < 1 || c - 1 + t.length * largeur > 40) throw new Error(`ligne ${l} trop longue (${t.length} car. en colonne ${c}) : « ${t} »`);
  if ((taille === 'dh' || taille === 'dt') && l < 2) throw new Error(`double hauteur impossible en ligne ${l} : « ${t} »`);
  return [B.pos(l, c), B.coul(couleur, fond), taille ? B[taille]() : '', inverse ? B.inv(true) : '', clignote ? B.clig(true) : '', B.ecrit(t)].join('');
}

/** Texte centré sur les 40 colonnes. */
const centre = (l, t, options = {}) => {
  const largeur = options.taille === 'dl' || options.taille === 'dt' ? 2 : 1;
  return ligne(l, Math.floor((40 - t.length * largeur) / 2) + 1, t, options);
};

/** Paragraphe : une ligne d'écran par élément, à partir de la ligne l. */
const bloc = (l, lignes, options = {}) => lignes.map((t, i) => ligne(l + i, options.col ?? 2, t, options)).join('\n');

/** Trait semi-graphique sur toute la largeur (« # » : trait du haut, « p » : trait du bas, « , » : milieu). */
const trait = (l, couleur, car = ',') => B.pos(l, 1) + B.graph() + B.coul(couleur) + B.rep(car, 40) + B.texte();

/* ---------- 2. Gabarits communs ---------- */

/** Bandeau du haut des pages : « 3615 TIERS » à gauche, le titre de la rubrique à droite. */
function bandeau(titre) {
  if (titre.length > 20) throw new Error(`titre trop long pour le bandeau : « ${titre} »`);
  return [
    B.efface(),
    B.rect(1, 1, 40, 2, 'bleu'),
    ligne(2, 2, ' 3615 TIERS ', { couleur: 'jaune', fond: 'bleu', taille: 'dh' }),
    ligne(2, 40 - titre.length - 1, ` ${titre} `, { couleur: 'blanc', fond: 'bleu' }),
    trait(3, 'bleu', '#'),
  ].join('\n');
}

/** Bas de page : les touches utiles, en vidéo inverse comme sur le clavier. */
function pied(touches, aide) {
  const morceaux = [trait(23, 'cyan', ','), B.pos(24, 1), B.coul('cyan'), B.ecrit(aide)];
  let col = 1 + aide.length;
  for (const touche of touches) {
    morceaux.push(B.coul('blanc'), B.ecrit(' '), B.inv(true), B.ecrit(` ${touche} `), B.inv(false));
    col += touche.length + 3;
  }
  if (col > 40) throw new Error(`bas de page trop long : ${aide} ${touches.join(' ')}`);
  return morceaux.join('');
}

/** Saisie d'une page de lecture : aucune lettre à taper, seulement les touches de fonction. */
const ENTREE_LECTURE = [
  '<zonesaisie ligne="24" col="40" longueur="1" curseur="invisible"/>',
  ...['envoi', 'suite', 'retour', 'sommaire', 'repetition', 'guide'].map((t) => `<validation touche="${t}"/>`),
].join('\n');

/** Page XMLint complète. */
function page(nom, ecran, entree, actions, defaut) {
  const saisies = actions.map(([touche, suivant, choix]) =>
    `<saisie${choix ? ` choix="${choix}"` : ''} touche="${touche}" suivant="${suivant}"/>`).join('\n');
  return `<page nom="${nom}">\n<ecran>\n${ecran}\n</ecran>\n<entree>\n${entree}\n</entree>\n`
    + `<action defaut="${attr(defaut)}">\n${saisies}\n</action>\n</page>`;
}

/* ---------- 3. Le service, en deux langues ---------- */

/*
  Parcours en « livre » : Suite lit tout le portfolio dans l'ordre, Retour revient en arrière,
  Sommaire ramène au menu, Guide explique les touches, Répétition réaffiche la page.
*/
function service(L) {
  const pages = [];
  const ordre = L.rubriques.flatMap((r) => r.pages.map((p, i) => ({ ...p, rubrique: r, i, n: r.pages.length })));

  // Sommaire
  const menu = L.rubriques.map((r, i) =>
    ligne(11 + i, 5, ` ${i + 1} `, { couleur: 'jaune', inverse: true }) + B.inv(false) + B.coul('blanc') + B.ecrit(` ${r.menu}`)).join('\n');
  pages.push(page('sommaire', [
    B.efface(),
    B.rect(1, 1, 40, 5, 'bleu'),
    centre(3, ' 3615 TIERS ', { couleur: 'jaune', fond: 'bleu', taille: 'dt' }),
    centre(4, ` ${L.accroche1} `, { couleur: 'blanc', fond: 'bleu' }),
    centre(5, ` ${L.accroche2} `, { couleur: 'cyan', fond: 'bleu' }),
    trait(6, 'bleu', '#'),
    bloc(8, L.bonjour, { col: 3 }),
    menu,
    bloc(19, L.astuces, { col: 3, couleur: 'cyan' }),
    trait(23, 'cyan', ','),
    ligne(24, 2, L.choix, { couleur: 'blanc' }),
    B.pos(24, 2 + L.choix.length + 4), B.coul('blanc'), B.ecrit(L.puis), B.ecrit(' '), B.inv(true), B.ecrit(' Envoi '), B.inv(false),
  ].join('\n'), [
    `<zonesaisie ligne="24" col="${2 + L.choix.length + 1}" longueur="1" curseur="visible"/>`,
    ...['envoi', 'suite', 'retour', 'sommaire', 'repetition', 'guide'].map((t) => `<validation touche="${t}"/>`),
  ].join('\n'), [
    ...L.rubriques.map((r, i) => ['envoi', r.pages[0].nom, String(i + 1)]),
    ['suite', ordre[0].nom], ['retour', ordre.at(-1).nom], ['guide', 'guide'], ['sommaire', 'sommaire'], ['repetition', 'sommaire'],
  ], L.erreurChoix));

  // Pages de lecture
  ordre.forEach((p, k) => {
    const suivante = ordre[k + 1]?.nom ?? 'sommaire';
    const precedente = ordre[k - 1]?.nom ?? 'sommaire';
    const titre = p.n > 1 ? `${p.rubrique.titre} ${p.i + 1}/${p.n}` : p.rubrique.titre;
    pages.push(page(p.nom, [bandeau(titre), p.ecran, pied(['Suite', 'Retour', 'Sommaire'], L.touches)].join('\n'),
      ENTREE_LECTURE, [
        ['suite', suivante], ['envoi', suivante], ['retour', precedente],
        ['sommaire', 'sommaire'], ['repetition', p.nom], ['guide', 'guide'],
      ], L.erreurTouche));
  });

  // Guide : le mode d'emploi des touches
  pages.push(page('guide', [bandeau(L.guide.titre), L.guide.ecran, pied(['Sommaire'], L.touches)].join('\n'),
    ENTREE_LECTURE, [
      ['suite', 'sommaire'], ['envoi', 'sommaire'], ['retour', 'sommaire'],
      ['sommaire', 'sommaire'], ['repetition', 'guide'], ['guide', 'guide'],
    ], L.erreurTouche));

  return `<?xml version="1.0" encoding="UTF-8"?>
<!--
  3615 TIERS (${L.langue}) : le portfolio de Marie Tiers sur Minitel.
  Service XMLint pour la passerelle MiniPavi (www.minipavi.fr, Jean-Arthur Silve).
  Fichier GENERE par outils/minitel/construire.mjs : modifier ce script, pas ce fichier.
  Tous droits reserves (voir LICENSE).
-->
<service>
<interpreteur url="http://www.minipavi.fr/XMLint/?xurl="/>
<debut nom="sommaire"/>
${pages.join('\n')}
</service>
`;
}

/* ---------- 4. Les textes ---------- */

const FR = {
  langue: 'français',
  accroche1: 'le portfolio de Marie TIERS',
  accroche2: 'développement et test logiciel',
  bonjour: [
    'Bonjour, je suis Marie : je conçois,',
    'développe et teste des applications.',
  ],
  astuces: [
    'Suite : tout lire, page après page',
    'Guide : mode d\'emploi des touches',
  ],
  choix: 'Votre choix :',
  puis: 'puis',
  touches: 'Touches :',
  erreurChoix: 'Tapez un chiffre de 1 à 7, puis Envoi',
  erreurTouche: 'Suite, Retour ou Sommaire',
  guide: {
    titre: 'Guide',
    ecran: [
      bloc(5, ['Sur Minitel, pas de souris : tout se', 'fait avec les touches de fonction.']),
      ligne(8, 2, ' Suite ', { inverse: true }) + B.inv(false) + B.ecrit(' page suivante'),
      ligne(10, 2, ' Retour ', { inverse: true }) + B.inv(false) + B.ecrit(' page précédente'),
      ligne(12, 2, ' Sommaire ', { inverse: true }) + B.inv(false) + B.ecrit(' retour au menu'),
      ligne(14, 2, ' Répétition ', { inverse: true }) + B.inv(false) + B.ecrit(' réafficher la page'),
      ligne(16, 2, ' Envoi ', { inverse: true }) + B.inv(false) + B.ecrit(' valider un choix du menu'),
      ligne(18, 2, ' Connexion/Fin ', { inverse: true }) + B.inv(false) + B.ecrit(' raccrocher'),
      bloc(20, ['Raccourci : *** puis Sommaire raccroche', 'aussi sur la passerelle MiniPavi.'], { couleur: 'cyan' }),
    ].join('\n'),
  },
  rubriques: [
    {
      menu: 'Qui suis-je ?', titre: 'Qui suis-je ?',
      pages: [{
        nom: 'profil',
        ecran: [
          ligne(6, 2, 'La qualité se cultive dès', { couleur: 'jaune', taille: 'dh' }),
          ligne(8, 2, 'la première ligne de code.', { couleur: 'jaune', taille: 'dh' }),
          bloc(10, [
            'Étudiante en 2e année de BUT',
            'informatique à l\'IUT de Lens, je',
            'développe en full-stack, de la base',
            'de données à l\'interface, avec le',
            'réflexe qualité d\'une testeuse',
            'certifiée ISTQB Foundation.',
          ]),
          bloc(17, [
            '- comprendre le besoin avant de coder',
            '- des applications fiables, faciles à',
            '  maintenir et accessibles (RGAA)',
            '- documenter, avancer en équipe',
          ], { couleur: 'cyan' }),
        ].join('\n'),
      }],
    },
    {
      menu: 'Ce que je recherche', titre: 'Ma recherche',
      pages: [{
        nom: 'recherche',
        ecran: [
          ligne(5, 2, 'Un stage', { couleur: 'jaune', taille: 'dh' }),
          bloc(6, [
            'de 8 à 10 semaines dès le 26/04/2027,',
            'en développement full-stack (web ou',
            'web mobile) ou en test automatisé.',
          ]),
          ligne(11, 2, 'Puis une alternance', { couleur: 'jaune', taille: 'dh' }),
          bloc(12, [
            'en contrat de professionnalisation,',
            'et un CDI dans la même entreprise.',
          ]),
          bloc(15, [
            'Ce stage sera notre période d\'essai',
            'mutuelle : testeuse de formation, je',
            'sais tester... et je n\'ai pas peur',
            'd\'être testée.',
          ], { couleur: 'cyan' }),
          ligne(20, 2, 'Mobile sur Lille, Lens, Douai, Arras.', { couleur: 'vert' }),
        ].join('\n'),
      }],
    },
    {
      menu: 'Mes compétences', titre: 'Compétences',
      pages: [{
        nom: 'competences',
        ecran: [
          ligne(5, 2, 'Programmation', { couleur: 'jaune' }),
          ligne(6, 4, 'Java, Python, Bash'),
          ligne(8, 2, 'Développement web', { couleur: 'jaune' }),
          ligne(9, 4, 'HTML, CSS, JavaScript, PHP, Laravel'),
          ligne(11, 2, 'Bases de données', { couleur: 'jaune' }),
          ligne(12, 4, 'SQL, PL/pgSQL'),
          ligne(14, 2, 'Test logiciel', { couleur: 'jaune' }),
          bloc(15, ['ISTQB Foundation, JUnit, Mockito,', 'PHPUnit, Selenium, Cypress, Postman,', 'Jira et Xray'], { col: 4 }),
          ligne(19, 2, 'Méthodes et outils', { couleur: 'jaune' }),
          ligne(20, 4, 'Git, UML, Linux, Scrum, RGAA'),
        ].join('\n'),
      }],
    },
    {
      menu: 'Mon parcours', titre: 'Parcours',
      pages: [{
        nom: 'parcours',
        ecran: [
          ligne(5, 2, '2025-2028', { couleur: 'jaune' }) + B.coul('blanc') + B.ecrit(' BUT informatique (en cours)'),
          bloc(6, ['IUT de Lens, Université d\'Artois,', 'parcours réalisation d\'applications'], { col: 4, couleur: 'cyan' }),
          ligne(9, 2, '2025', { couleur: 'jaune' }) + B.coul('blanc') + B.ecrit(' Testeuse chez Worldline'),
          bloc(10, ['deux stages : tests fonctionnels et', 'de performance d\'applications', 'bancaires, audits d\'accessibilité,', 'réunions quotidiennes en anglais'], { col: 4, couleur: 'cyan' }),
          ligne(15, 2, '2025', { couleur: 'jaune' }) + B.coul('blanc') + B.ecrit(' Testeuse logiciel, AFPA Roubaix'),
          bloc(16, ['certification ISTQB Foundation', '(CTFL v4.0)'], { col: 4, couleur: 'cyan' }),
          ligne(19, 2, 'Avant', { couleur: 'jaune' }) + B.coul('blanc') + B.ecrit(' coordination d\'équipes'),
          ligne(20, 4, 'internationales', { couleur: 'cyan' }),
        ].join('\n'),
      }],
    },
    {
      menu: 'Mes projets', titre: 'Projets',
      pages: [
        {
          nom: 'projets1',
          ecran: [
            ligne(5, 2, 'Otaku List', { couleur: 'jaune' }) + B.coul('vert') + B.ecrit(' Laravel, en équipe'),
            bloc(6, ['application web pour tenir ses listes', 'd\'animés et de mangas'], { col: 3 }),
            ligne(9, 2, 'FractaLens', { couleur: 'jaune' }) + B.coul('vert') + B.ecrit(' Java, six sprints'),
            bloc(10, ['bibliothèque qui change des nombres', 'complexes en fractales animées'], { col: 3 }),
            ligne(13, 2, 'Caisse de food-truck', { couleur: 'jaune' }) + B.coul('vert') + B.ecrit(' Android'),
            bloc(14, ['API Flask et PostgreSQL : chaque', 'vente suivie jusqu\'à l\'ingrédient'], { col: 3 }),
            ligne(17, 2, 'BycloWatt', { couleur: 'jaune' }) + B.coul('vert') + B.ecrit(' SAÉ 1.05 et 1.06'),
            bloc(18, ['entreprise fictive de l\'ESS : enquête,', 'maquettes Figma, site responsive'], { col: 3 }),
            ligne(21, 2, 'Suite : d\'autres projets', { couleur: 'cyan' }),
          ].join('\n'),
        },
        {
          nom: 'projets2',
          ecran: [
            ligne(5, 2, 'Space Invaders', { couleur: 'jaune' }) + B.coul('vert') + B.ecrit(' Java, en équipe'),
            bloc(6, ['le classique recodé, avec la qualité', 'du code pour boussole'], { col: 3 }),
            ligne(9, 2, 'Gestion des notes', { couleur: 'jaune' }) + B.coul('vert') + B.ecrit(' SAÉ 1.01, Java'),
            bloc(10, ['moyennes pondérées, classement et', 'export CSV d\'une promotion'], { col: 3 }),
            ligne(13, 2, 'Ce portfolio', { couleur: 'jaune' }) + B.coul('vert') + B.ecrit(' HTML, CSS, JS'),
            bloc(14, ['bilingue, testé avec Playwright,', 'conforme au RGAA... et sur Minitel !'], { col: 3 }),
            bloc(18, ['Et une quinzaine d\'autres projets', '(Python, JavaFX, réseau, bases de', 'données) sur le site, avec le code.'], { couleur: 'cyan' }),
          ].join('\n'),
        },
      ],
    },
    {
      menu: 'Me contacter', titre: 'Contact',
      pages: [{
        nom: 'contact',
        ecran: [
          bloc(5, ['Le Minitel ne sait pas envoyer', 'd\'e-mail : écrivez-moi depuis le', 'formulaire de mon portfolio.']),
          ligne(9, 2, ' Site ', { couleur: 'jaune', inverse: true }),
          ligne(10, 3, 'marietiers59.github.io/e-portfolio', { couleur: 'cyan' }),
          ligne(12, 2, ' LinkedIn ', { couleur: 'jaune', inverse: true }),
          bloc(13, ['linkedin.com/in/', 'marie-tiers-1991-59-France'], { col: 3, couleur: 'cyan' }),
          ligne(16, 2, ' GitHub ', { couleur: 'jaune', inverse: true }),
          ligne(17, 3, 'github.com/marietiers59', { couleur: 'cyan' }),
          bloc(19, ['Mes coordonnées restent derrière un', 'rideau : un code reçu par e-mail le', 'lève pour les recruteurs.'], { couleur: 'blanc' }),
        ].join('\n'),
      }],
    },
    {
      menu: 'À propos de ce service', titre: 'À propos',
      pages: [{
        nom: 'apropos',
        ecran: [
          bloc(5, [
            'Le réseau Télétel s\'est éteint le',
            '30 juin 2012. Ce service vit grâce à',
            'MiniPavi, la passerelle bénévole de',
            'Jean-Arthur Silve, qui relaie encore',
            'des services aux Minitel, par',
            'téléphone et par internet.',
          ]),
          bloc(12, [
            'Ces pages sont un simple fichier XML,',
            'hébergé avec mon portfolio et lu par',
            'l\'interpréteur XMLint de MiniPavi.',
            'Sur le site, une page lit le même',
            'fichier en JavaScript.',
          ], { couleur: 'cyan' }),
          ligne(18, 2, 'Composez le 09 72 10 17 21', { couleur: 'jaune' }),
          ligne(19, 2, 'ou rendez-vous sur www.minipavi.fr', { couleur: 'jaune' }),
          ligne(21, 2, 'Merci à MiniPavi !', { couleur: 'vert' }),
        ].join('\n'),
      }],
    },
  ],
};

const EN = {
  langue: 'English',
  accroche1: 'the portfolio of Marie TIERS',
  accroche2: 'software development and testing',
  bonjour: [
    'Hello, I am Marie: I design, develop',
    'and test applications.',
  ],
  astuces: [
    'Suite: read it all, page by page',
    'Guide: how to use the keys',
  ],
  choix: 'Your choice:',
  puis: 'then',
  touches: 'Keys:',
  erreurChoix: 'Type a number from 1 to 7, then Envoi',
  erreurTouche: 'Suite, Retour or Sommaire',
  guide: {
    titre: 'Guide',
    ecran: [
      bloc(5, ['No mouse on a Minitel: everything is', 'done with the function keys.']),
      ligne(8, 2, ' Suite ', { inverse: true }) + B.inv(false) + B.ecrit(' next page'),
      ligne(10, 2, ' Retour ', { inverse: true }) + B.inv(false) + B.ecrit(' previous page'),
      ligne(12, 2, ' Sommaire ', { inverse: true }) + B.inv(false) + B.ecrit(' back to the menu'),
      ligne(14, 2, ' Répétition ', { inverse: true }) + B.inv(false) + B.ecrit(' show the page again'),
      ligne(16, 2, ' Envoi ', { inverse: true }) + B.inv(false) + B.ecrit(' confirm a menu choice'),
      ligne(18, 2, ' Connexion/Fin ', { inverse: true }) + B.inv(false) + B.ecrit(' hang up'),
      bloc(20, ['Shortcut: *** then Sommaire also hangs', 'up on the MiniPavi gateway.'], { couleur: 'cyan' }),
    ].join('\n'),
  },
  rubriques: [
    {
      menu: 'Who am I?', titre: 'Who am I?',
      pages: [{
        nom: 'profil',
        ecran: [
          ligne(6, 2, 'Quality grows from the', { couleur: 'jaune', taille: 'dh' }),
          ligne(8, 2, 'very first line of code.', { couleur: 'jaune', taille: 'dh' }),
          bloc(10, [
            'A second-year Computer Science',
            'student (BUT) at IUT de Lens, France,',
            'I am a full-stack developer, from the',
            'database to the interface, with the',
            'quality reflex of an ISTQB Foundation',
            'certified tester.',
          ]),
          bloc(17, [
            '- understand the need before coding',
            '- reliable, maintainable applications',
            '  that are accessible to all (WCAG)',
            '- document, move forward as a team',
          ], { couleur: 'cyan' }),
        ].join('\n'),
      }],
    },
    {
      menu: 'What I am looking for', titre: 'Looking for',
      pages: [{
        nom: 'recherche',
        ecran: [
          ligne(5, 2, 'An internship', { couleur: 'jaune', taille: 'dh' }),
          bloc(6, [
            'of 8 to 10 weeks from 26 April 2027,',
            'in full-stack development (web or',
            'mobile web) or automated testing.',
          ]),
          ligne(11, 2, 'Then a work-study contract', { couleur: 'jaune', taille: 'dh' }),
          bloc(12, [
            '(contrat de professionnalisation),',
            'and a permanent job in the same firm.',
          ]),
          bloc(15, [
            'This internship will be our mutual',
            'trial period: a tester by training,',
            'I know how to test... and I am not',
            'afraid of being tested.',
          ], { couleur: 'cyan' }),
          ligne(20, 2, 'Able to work in Lille, Lens, Douai,', { couleur: 'vert' }),
          ligne(21, 2, 'and Arras.', { couleur: 'vert' }),
        ].join('\n'),
      }],
    },
    {
      menu: 'My skills', titre: 'Skills',
      pages: [{
        nom: 'competences',
        ecran: [
          ligne(5, 2, 'Programming', { couleur: 'jaune' }),
          ligne(6, 4, 'Java, Python, Bash'),
          ligne(8, 2, 'Web development', { couleur: 'jaune' }),
          ligne(9, 4, 'HTML, CSS, JavaScript, PHP, Laravel'),
          ligne(11, 2, 'Databases', { couleur: 'jaune' }),
          ligne(12, 4, 'SQL, PL/pgSQL'),
          ligne(14, 2, 'Software testing', { couleur: 'jaune' }),
          bloc(15, ['ISTQB Foundation, JUnit, Mockito,', 'PHPUnit, Selenium, Cypress, Postman,', 'Jira and Xray'], { col: 4 }),
          ligne(19, 2, 'Methods and tools', { couleur: 'jaune' }),
          ligne(20, 4, 'Git, UML, Linux, Scrum, WCAG'),
        ].join('\n'),
      }],
    },
    {
      menu: 'My journey', titre: 'Journey',
      pages: [{
        nom: 'parcours',
        ecran: [
          ligne(5, 2, '2025-2028', { couleur: 'jaune' }) + B.coul('blanc') + B.ecrit(' BUT in Computer Science'),
          bloc(6, ['IUT de Lens, Artois University,', 'application development track'], { col: 4, couleur: 'cyan' }),
          ligne(9, 2, '2025', { couleur: 'jaune' }) + B.coul('blanc') + B.ecrit(' Tester at Worldline'),
          bloc(10, ['two internships: functional and', 'performance testing of banking apps,', 'accessibility audits, daily meetings', 'in English'], { col: 4, couleur: 'cyan' }),
          ligne(15, 2, '2025', { couleur: 'jaune' }) + B.coul('blanc') + B.ecrit(' Software tester, AFPA Roubaix'),
          bloc(16, ['ISTQB Foundation certification', '(CTFL v4.0)'], { col: 4, couleur: 'cyan' }),
          ligne(19, 2, 'Before', { couleur: 'jaune' }) + B.coul('blanc') + B.ecrit(' coordinating international'),
          ligne(20, 4, 'teams', { couleur: 'cyan' }),
        ].join('\n'),
      }],
    },
    {
      menu: 'My projects', titre: 'Projects',
      pages: [
        {
          nom: 'projets1',
          ecran: [
            ligne(5, 2, 'Otaku List', { couleur: 'jaune' }) + B.coul('vert') + B.ecrit(' Laravel, team work'),
            bloc(6, ['web app for fans to keep their anime', 'and manga lists up to date'], { col: 3 }),
            ligne(9, 2, 'FractaLens', { couleur: 'jaune' }) + B.coul('vert') + B.ecrit(' Java, six sprints'),
            bloc(10, ['library turning complex numbers', 'into animated fractals'], { col: 3 }),
            ligne(13, 2, 'Food-truck till', { couleur: 'jaune' }) + B.coul('vert') + B.ecrit(' Android'),
            bloc(14, ['Flask API and PostgreSQL: each sale', 'tracked down to the ingredient'], { col: 3 }),
            ligne(17, 2, 'BycloWatt', { couleur: 'jaune' }) + B.coul('vert') + B.ecrit(' university project'),
            bloc(18, ['fictional social-economy company:', 'survey, Figma mock-ups, website'], { col: 3 }),
            ligne(21, 2, 'Suite: more projects', { couleur: 'cyan' }),
          ].join('\n'),
        },
        {
          nom: 'projets2',
          ecran: [
            ligne(5, 2, 'Space Invaders', { couleur: 'jaune' }) + B.coul('vert') + B.ecrit(' Java, team work'),
            bloc(6, ['the classic recoded, with code', 'quality as our compass'], { col: 3 }),
            ligne(9, 2, 'Grade manager', { couleur: 'jaune' }) + B.coul('vert') + B.ecrit(' Java'),
            bloc(10, ['weighted averages, ranking and CSV', 'export for a whole class'], { col: 3 }),
            ligne(13, 2, 'This portfolio', { couleur: 'jaune' }) + B.coul('vert') + B.ecrit(' HTML, CSS, JS'),
            bloc(14, ['bilingual, tested with Playwright,', 'accessible... and on Minitel!'], { col: 3 }),
            bloc(18, ['And some fifteen more projects', '(Python, JavaFX, networks, databases)', 'on the website, with their code.'], { couleur: 'cyan' }),
          ].join('\n'),
        },
      ],
    },
    {
      menu: 'Contact me', titre: 'Contact',
      pages: [{
        nom: 'contact',
        ecran: [
          bloc(5, ['A Minitel cannot send e-mails: write', 'to me through the form on my', 'portfolio.']),
          ligne(9, 2, ' Website ', { couleur: 'jaune', inverse: true }),
          ligne(10, 3, 'marietiers59.github.io/e-portfolio', { couleur: 'cyan' }),
          ligne(12, 2, ' LinkedIn ', { couleur: 'jaune', inverse: true }),
          bloc(13, ['linkedin.com/in/', 'marie-tiers-1991-59-France'], { col: 3, couleur: 'cyan' }),
          ligne(16, 2, ' GitHub ', { couleur: 'jaune', inverse: true }),
          ligne(17, 3, 'github.com/marietiers59', { couleur: 'cyan' }),
          bloc(19, ['My contact details stay behind a', 'curtain: a code sent by e-mail', 'raises it for recruiters.'], { couleur: 'blanc' }),
        ].join('\n'),
      }],
    },
    {
      menu: 'About this service', titre: 'About',
      pages: [{
        nom: 'apropos',
        ecran: [
          bloc(5, [
            'Minitel was France\'s online network',
            'before the web; it went dark on',
            '30 June 2012. This service lives on',
            'thanks to MiniPavi, Jean-Arthur',
            'Silve\'s volunteer gateway, which',
            'still serves real Minitels.',
          ]),
          bloc(12, [
            'These pages are a plain XML file,',
            'hosted with my portfolio and read by',
            'MiniPavi\'s XMLint interpreter. On',
            'the website, a page reads the same',
            'file in JavaScript.',
          ], { couleur: 'cyan' }),
          ligne(18, 2, 'From France: dial 09 72 10 17 21', { couleur: 'jaune' }),
          ligne(19, 2, 'or visit www.minipavi.fr', { couleur: 'jaune' }),
          ligne(21, 2, 'Thank you, MiniPavi!', { couleur: 'vert' }),
        ].join('\n'),
      }],
    },
  ],
};

/* ---------- 5. Écriture ou vérification ---------- */
const SORTIES = [['minitel/tiers.xml', FR], ['minitel/tiers-en.xml', EN]];
const verifier = process.argv.includes('--verifier');
let erreurs = 0;

for (const [chemin, langue] of SORTIES) {
  const xml = service(langue);
  const taille = Buffer.byteLength(xml, 'utf8');
  if (taille > TAILLE_MAX) {
    console.error(`${chemin} : ${taille} octets, au-delà des ${TAILLE_MAX} que supporte MiniPavi.`);
    erreurs++;
    continue;
  }
  const fichier = join(RACINE, chemin);
  if (verifier) {
    if (!existsSync(fichier) || readFileSync(fichier, 'utf8') !== xml) {
      console.error(`${chemin} n'est pas à jour : lancer node outils/minitel/construire.mjs`);
      erreurs++;
    }
  } else {
    writeFileSync(fichier, xml);
    console.log(`${chemin} : ${taille} octets`);
  }
}
process.exit(erreurs ? 1 : 0);
