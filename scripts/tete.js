/* =====================================================================
   tete.js — réglages posés AVANT l'affichage de la page
   ---------------------------------------------------------------------
   Chargé dans <head>, avant la feuille de styles et SANS defer :
   il doit agir avant le premier dessin de la page (pas d'éclair blanc
   en thème sombre, pas de saut de taille avec le zoom mémorisé).
   Chaque page choisit ce qu'elle active par des attributs de la balise :
     <script src="../scripts/tete.js?v=1"
             data-zoom data-apparition data-balayage="../index.html"></script>
   - (toujours)       thème clair ou sombre : choix mémorisé, sinon thème de saison,
                      sinon thème du soleil, sinon réglage de l'appareil ;
   - data-zoom        zoom mémorisé (scripts/zoom.js) ;
   - data-apparition  blocs cachés le temps que scripts/apparition.js prenne le relais ;
   - data-balayage    smartphone : actualiser ramène à l'accueil (adresse de l'accueil),
                      ou, sur l'accueil (valeur « accueil »), repart du haut de la page ;
                      arrivée animée après un balayage (scripts/balayage.js) ;
   - (toujours)       décor de saison : neige du 20 décembre au 3 janvier (scripts/saison.js, #251),
                      avec le thème sombre par défaut (#253) ; html[data-saison] et html[data-theme-saison] le signalent.
   ===================================================================== */
(() => {
  'use strict';

  const racine = document.documentElement;
  const balise = document.currentScript;
  const reglages = balise ? balise.dataset : {};

  /** Lit le stockage du navigateur sans planter s'il est bloqué (navigation privée stricte, cookies refusés). */
  function lire(stockage, cle) {
    try {
      return stockage.getItem(cle);
    } catch {
      return null;                               // stockage inaccessible : on fait comme s'il était vide
    }
  }

  /* ---------- Saison (#251, #253) ---------- */
  // Calendrier civil, heure locale du visiteur, bornes incluses, chaque année.
  // Pendant la saison : thème par défaut (un choix fait au bouton l'emporte toujours) et décor animé.
  // Le décor n'est téléchargé qu'en saison, et seulement si l'appareil accepte les animations.
  const SAISONS = [
    { nom: 'neige', du: [12, 20], au: [1, 3], theme: 'sombre', script: 'saison.js?v=6' },   // neige : du 20 décembre au 3 janvier
    // Pâques (#309) : de deux semaines avant le dimanche de Pâques jusqu'au lundi de Pâques (proposition)
    { nom: 'paques', paques: [-14, 1], theme: 'clair', script: 'petales.js?v=1' },
  ];

  /** Dimanche de Pâques (calendrier grégorien, méthode de Meeus) : [mois, jour]. */
  function dimancheDePaques(an) {
    const a = an % 19, b = Math.floor(an / 100), c = an % 100, d = Math.floor(b / 4), e = b % 4;
    const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
    const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    return [Math.floor((h + l - 7 * m + 114) / 31), ((h + l - 7 * m + 114) % 31) + 1];
  }

  function saisonEnCours() {
    const aujourdhui = new Date();
    const jour = (aujourdhui.getMonth() + 1) * 100 + aujourdhui.getDate();   // 20 décembre → 1220
    return SAISONS.find(({ du, au, paques }) => {
      if (paques) {                              // bornes en jours autour du dimanche de Pâques de l'année
        const [mois, j] = dimancheDePaques(aujourdhui.getFullYear());
        const dimanche = new Date(aujourdhui.getFullYear(), mois - 1, j);
        const ecart = Math.round((new Date(aujourdhui.getFullYear(), aujourdhui.getMonth(), aujourdhui.getDate()) - dimanche) / 864e5);
        return ecart >= paques[0] && ecart <= paques[1];
      }
      const debut = du[0] * 100 + du[1];
      const fin = au[0] * 100 + au[1];
      return debut <= fin ? jour >= debut && jour <= fin : jour >= debut || jour <= fin;   // à cheval sur deux années
    }) ?? null;
  }

  let saison = null;
  try {
    saison = saisonEnCours();
  } catch {
    saison = null;                               // sans saison, la page reste la même
  }
  if (saison) {
    racine.dataset.saison = saison.nom;          // décors de saison des pages (Mon univers : chalet enneigé, #255)
  }
  if (saison?.theme) {
    racine.dataset.themeSaison = saison.theme;   // lu par script.js (bascule, soleil, infobulle)
  }

  function decorDeSaison() {
    if (!saison?.script || !balise?.src || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const element = document.createElement('script');
    element.src = new URL(saison.script, balise.src).href;
    element.async = true;
    document.head.append(element);
  }

  /* ---------- Thème clair ou sombre ---------- */
  // Ordre de priorité : choix fait sur le site (s'il n'a pas expiré), sinon thème de la saison (#253),
  // sinon thème calculé d'après le lever et le coucher du soleil (s'il est encore valable),
  // sinon réglage de l'appareil.
  function choixValable(theme) {
    return theme === 'clair' || theme === 'sombre';
  }

  function poserTheme() {
    let theme = null;
    const maintenant = Date.now();
    try {
      const jusqua = Number(localStorage.getItem('theme-jusqua'));
      if (jusqua && jusqua <= maintenant) {
        localStorage.removeItem('theme');        // choix expiré : on l'oublie
        localStorage.removeItem('theme-jusqua');
      }
      theme = localStorage.getItem('theme');
      if (!choixValable(theme) && saison?.theme) {
        theme = saison.theme;
      }
      if (!choixValable(theme) && Number(localStorage.getItem('theme-soleil-jusqua')) > maintenant) {
        theme = localStorage.getItem('theme-soleil');
      }
    } catch {
      theme = saison?.theme ?? null;             // stockage inaccessible : saison, sinon réglage de l'appareil
    }
    if (!choixValable(theme)) {
      const sombre = window.matchMedia?.('(prefers-color-scheme: dark)').matches;
      theme = sombre ? 'sombre' : 'clair';
    }
    racine.dataset.theme = theme;
  }

  /* ---------- Zoom mémorisé ---------- */
  // Mêmes paliers que scripts/zoom.js ; l'indice 2 (100 %) est la taille normale.
  const PALIERS = [0.8, 0.9, 1, 1.1, 1.2, 1.3, 1.5, 1.75, 2];
  const NORMAL = 2;
  const LARGEUR_MINI = 288;                      // largeur utile minimale de la page, en pixels CSS

  function poserZoom() {
    let indice = Number.parseInt(lire(localStorage, 'zoom-page'), 10) + NORMAL;
    if (!(indice >= 0 && indice < PALIERS.length) || indice === NORMAL) {
      return;
    }
    // Sur un écran étroit, on redescend jusqu'à un palier qui laisse au moins 288 px de page
    while (indice > NORMAL && window.innerWidth / PALIERS[indice] < LARGEUR_MINI) {
      indice -= 1;
    }
    if (indice !== NORMAL) {
      racine.style.setProperty('--zoom-page', String(PALIERS[indice]));
    }
  }

  /* ---------- Attente de l'apparition au défilement ---------- */
  const ATTENTE_MAXI = 3000;                     // filet de sécurité si apparition.js ne se charge pas

  function attendreApparition() {
    if (!racine.animate) {
      return;                                    // navigateur sans animations : tout reste visible
    }
    racine.classList.add('apparition-attente');
    setTimeout(() => {
      racine.classList.remove('apparition-attente');
    }, ATTENTE_MAXI);
  }

  /* ---------- Smartphone : actualisation et arrivée après un balayage ---------- */
  const SMARTPHONE = '(pointer: coarse) and (max-width: 47.99rem), (pointer: coarse) and (max-height: 30rem)';

  function preparerBalayage(accueil) {
    if (!window.matchMedia?.(SMARTPHONE).matches) {
      return;
    }
    try {
      const navigation = performance.getEntriesByType('navigation')[0];
      if (navigation?.type === 'reload') {
        if (accueil === 'accueil') {
          history.scrollRestoration = 'manual';  // sur l'accueil : on repart du haut
        } else {
          location.replace(accueil);             // ailleurs : retour à l'accueil
          return;
        }
      }
      const arrivee = sessionStorage.getItem('balayage');
      if (arrivee) {
        sessionStorage.removeItem('balayage');
        racine.dataset.arrivee = arrivee;        // sens de l'animation d'arrivée
      }
    } catch {
      // stockage ou API de navigation indisponibles : la page s'affiche simplement sans animation
    }
  }

  poserTheme();
  try {
    decorDeSaison();
  } catch {
    // sans décor, la page reste la même
  }
  if ('zoom' in reglages) {
    try {
      poserZoom();
    } catch {
      // en cas de souci, la page garde simplement sa taille normale
    }
  }
  if ('apparition' in reglages) {
    attendreApparition();
  }
  if (reglages.balayage) {
    preparerBalayage(reglages.balayage);
  }
})();
