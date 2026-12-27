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
   - data-balayage    smartphone : actualiser laisse sur la même page (#346) ;
                      sur l'accueil (valeur « accueil »), repart du haut de la page ;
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

  /* ---------- Saison (#251, #253, #312) ---------- */
  // Calendrier civil, heure locale du visiteur, bornes incluses, chaque année.
  // La maison de « Mon univers » est la même toute l'année ; son terrain suit les saisons
  // météorologiques (html[data-saison]) et s'orne des temps forts (html[data-fete]).
  // L'hiver : neige qui tombe sur tout le site et thème sombre par défaut (un choix fait au bouton
  // l'emporte toujours). Les décors animés ne sont téléchargés que si l'appareil accepte les animations.
  const SAISONS = [
    { nom: 'hiver', du: [12, 1], au: [2, 29], theme: 'sombre', script: 'saison.js?v=9' },
    { nom: 'printemps', du: [3, 1], au: [5, 31] },
    { nom: 'ete', du: [6, 1], au: [8, 31] },
    { nom: 'automne', du: [9, 1], au: [11, 30] },
  ];
  const FETES = [
    // Du 6 décembre à l'Épiphanie (#455), sapin dans la salle commune et couronne sur sa porte ; s'y ajoutent :
    { nom: 'sapin', du: [12, 6], au: [12, 24] },
    { nom: 'nuit-de-noel' },                                           // le traîneau du Père Noël passe : voir nuitDeNoel()
    { nom: 'jour-de-noel', du: [12, 25], au: [12, 25] },                // cadeaux au pied du sapin, étoile du berger (#330)
    { nom: 'berger', du: [12, 26], au: [1, 8] },                       // étoile du berger, jusqu'au dimanche de l'Épiphanie à l'aube : voir epiphaniePassee()
    { nom: 'paques', paques: [0, 1], script: 'petales.js?v=4' },       // dimanche et lundi : œufs, poules, lapins, pétales (#309, #455)
    // lampions autour de la maison (#310), trois jours seulement (#442) : fête de la musique, 14 juillet, fête nationale belge
    { nom: 'lampions', du: [6, 21], au: [6, 21] },
    { nom: 'lampions', du: [7, 14], au: [7, 14] },
    { nom: 'lampions', du: [7, 21], au: [7, 21] },
    { nom: 'citrouilles', du: [10, 31], au: [10, 31] },                // trois citrouilles creusées sur le parvis (#449)
  ];
  // Lampions bleu, blanc, rouge, le 14 juillet (#426) ; bariolés le 21 juin, jaune et rouge le 21 juillet
  const LAMPIONS = [
    { nom: 'bariole', du: [6, 21], au: [6, 21] },
    { nom: 'belge', du: [7, 21], au: [7, 21] },
  ];

  /** Dimanche de Pâques (calendrier grégorien, méthode de Meeus) : [mois, jour]. */
  function dimancheDePaques(an) {
    const a = an % 19, b = Math.floor(an / 100), c = an % 100, d = Math.floor(b / 4), e = b % 4;
    const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
    const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    return [Math.floor((h + l - 7 * m + 114) / 31), ((h + l - 7 * m + 114) % 31) + 1];
  }

  function enCours(liste) {
    const aujourdhui = new Date();
    const jour = (aujourdhui.getMonth() + 1) * 100 + aujourdhui.getDate();   // 20 décembre → 1220
    return liste.find(({ du, au, paques }) => {
      if (!du && !paques) return false;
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

  /** L'Épiphanie se fête le dimanche entre le 2 et le 8 janvier : ce jour-là, à l'aube (8 h), sapin et étoile s'en vont (#462). */
  function epiphaniePassee() {
    const t = new Date(), an = t.getFullYear();
    if (t.getMonth() !== 0) return false;
    const dimanche = 2 + (7 - new Date(an, 0, 2).getDay()) % 7;
    return t >= new Date(an, 0, dimanche, 8);
  }

  /** Du crépuscule du 24 décembre (17 h) à l'aube du 25 (8 h) : cette nuit-là seulement (#455). */
  function nuitDeNoel() {
    const t = new Date();
    return t.getMonth() === 11 && ((t.getDate() === 24 && t.getHours() >= 17) || (t.getDate() === 25 && t.getHours() < 8));
  }

  // Saison forcée pour tester les décors (#311) : ?saison=ete ou ?saison=printemps:paques dans l'adresse,
  // ou le menu discret posé en bas à gauche de la page ; gardée pour la visite (sessionStorage).
  // « auto » revient à la date du jour.
  function saisonTestee() {
    const demandee = new URLSearchParams(location.search).get('saison');
    if (demandee === 'auto') sessionStorage.removeItem('saison-test');
    else if (demandee) sessionStorage.setItem('saison-test', demandee);
    return sessionStorage.getItem('saison-test');
  }

  let saison = null;
  let fete = null;
  let lampions = null;
  let traineau = false;
  let testee = null;
  try {
    testee = saisonTestee();
  } catch {
    testee = null;                               // stockage indisponible : la date du jour décide
  }
  try {
    if (testee) {
      const [s, f, l] = testee.split(':');
      saison = SAISONS.find(({ nom }) => nom === s) ?? null;
      fete = FETES.find(({ nom }) => nom === f) ?? null;
      lampions = LAMPIONS.find(({ nom }) => nom === l) ?? null;
      traineau = fete?.nom === 'nuit-de-noel';
    } else {
      saison = enCours(SAISONS);
      fete = enCours(FETES);
      if (fete?.nom === 'berger' && epiphaniePassee()) fete = null;
      traineau = nuitDeNoel();                   // le 25 avant l'aube : traîneau, étoile du berger et cadeaux ensemble
      if (traineau && fete?.nom === 'sapin') fete = FETES.find(({ nom }) => nom === 'nuit-de-noel');
      lampions = enCours(LAMPIONS);
    }
  } catch {
    saison = null;                               // sans saison, la page reste la même
  }
  if (saison) racine.dataset.saison = saison.nom;          // terrain de la maison (Mon univers)
  if (fete) racine.dataset.fete = fete.nom;
  if (traineau) racine.dataset.traineau = '';
  if (fete?.nom === 'lampions' && lampions) racine.dataset.lampions = lampions.nom;
  if (saison?.theme) {
    racine.dataset.themeSaison = saison.theme;   // lu par script.js (bascule, soleil, infobulle)
  }

  function decorDeSaison() {
    if (!balise?.src || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    for (const script of [saison?.script, fete?.script]) {
      if (!script) continue;
      const element = document.createElement('script');
      element.src = new URL(script, balise.src).href;
      element.async = true;
      document.head.append(element);
    }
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
        // Ailleurs, la page actualisée reste celle qu'on lisait (#346 ; avant : retour à l’accueil)
        if (accueil === 'accueil') history.scrollRestoration = 'manual';  // sur l'accueil : on repart du haut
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

  /* ---------- Menu de test des saisons (#311) ----------
     Discret (petit, presque transparent tant qu'on ne le survole pas), en bas à gauche au-dessus de la
     barre du bas. Changer de saison recharge la page : thème, décor et scripts suivent. */
  // Photos de personnes (#340) : pas de menu du clic droit, pas de glisser-déposer, pas d'appui long
  // « Enregistrer l'image » sur mobile, sur tout élément marqué data-protege (et ce qu'il contient)
  {
    const protege = (e) => { if (e.target instanceof Element && e.target.closest('[data-protege]')) e.preventDefault(); };
    document.addEventListener('contextmenu', protege, true);
    document.addEventListener('dragstart', protege, true);
    const st = document.createElement('style');
    st.textContent = '[data-protege], [data-protege] img { -webkit-touch-callout: none; -webkit-user-select: none; user-select: none; -webkit-user-drag: none; }';
    document.head.append(st);
  }

  function menuSaisons() {
    const anglais = (racine.lang || '').startsWith('en');
    const NOMS = anglais
      ? { auto: 'Season: today', hiver: 'Winter', 'hiver:sapin': 'Winter with Christmas tree', 'hiver:nuit-de-noel': 'Christmas Eve night', 'hiver:jour-de-noel': 'Christmas Day', 'hiver:berger': 'Christmas to Epiphany',
        printemps: 'Spring', 'printemps:paques': 'Easter', ete: 'Summer', 'ete:lampions': 'French National Day', 'ete:lampions:bariole': 'World Music Day and summer solstice', 'ete:lampions:belge': 'Belgian National Day',
        automne: 'Autumn', 'automne:citrouilles': 'Halloween' }
      : { auto: 'Saison : du jour', hiver: 'Hiver', 'hiver:sapin': 'Hiver avec sapin', 'hiver:nuit-de-noel': 'Nuit de Noël', 'hiver:jour-de-noel': 'Noël', 'hiver:berger': 'De Noël à l\'Épiphanie',
        printemps: 'Printemps', 'printemps:paques': 'Pâques', ete: 'Été', 'ete:lampions': 'Fête Nationale française', 'ete:lampions:bariole': 'Fête de la musique et solstice d\'été', 'ete:lampions:belge': 'Fête Nationale belge',
        automne: 'Automne', 'automne:citrouilles': 'Halloween' };
    const style = document.createElement('style');
    style.textContent = `
      /* caché dans le bas du pied du lampadaire de la page Mon univers (#312) : invisible, mais un clic
         (ou le clavier) sur le socle ouvre la liste ; ailleurs, absent */
      .saison-test { display: none; }
      .chalet-lampe .saison-test { display: block; position: absolute; left: 22%; right: 22%; bottom: 0; height: 5%; pointer-events: auto; border-radius: 0.2rem; }
      .chalet-lampe .saison-test select { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer; font-size: 1rem; }
      .chalet-lampe .saison-test:focus-within { outline: 2px solid hsl(45 90% 60%); outline-offset: 2px; }
      @media print { .saison-test { display: none; } }`;
    document.head.append(style);
    const etiquette = document.createElement('label');
    etiquette.className = 'saison-test';
    const choix = Object.keys(NOMS);
    etiquette.innerHTML = `<span class="sr">${anglais ? 'Season shown (test)' : 'Saison affichée (test)'}</span><select>`
      + choix.map((c) => `<option value="${c}">${NOMS[c] || c}</option>`).join('') + '</select>';
    const menu = etiquette.querySelector('select');
    menu.value = testee && choix.includes(testee) ? testee : 'auto';
    menu.addEventListener('change', () => {
      try {
        if (menu.value === 'auto') sessionStorage.removeItem('saison-test');
        else sessionStorage.setItem('saison-test', menu.value);
      } catch {
        // stockage indisponible : on passe par l'adresse
      }
      const adresse = new URL(location.href);
      adresse.searchParams.delete('saison');
      if (menu.value !== 'auto') adresse.searchParams.set('saison', menu.value);
      location.replace(adresse.href);
    });
    // n'atteint ni la rotation de la maison ni le dézoom au clic (#312)
    for (const ev of ['pointerdown', 'mousedown', 'touchstart', 'click']) etiquette.addEventListener(ev, (e) => e.stopPropagation());
    document.body.append(etiquette);
    const placer = () => {
      const lampe = document.querySelector('.chalet-lampe');
      if (lampe && etiquette.parentNode !== lampe) lampe.append(etiquette);
      return !!lampe;
    };
    if (!placer()) {
      const guet = new MutationObserver(() => { if (placer()) guet.disconnect(); });
      guet.observe(document.body, { childList: true, subtree: true });
      setTimeout(() => guet.disconnect(), 8000);
    }
  }
  if (document.body) menuSaisons();
  else document.addEventListener('DOMContentLoaded', () => { try { menuSaisons(); } catch { /* sans menu */ } }, { once: true });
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
