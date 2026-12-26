/* Easter eggs du champ « Message » du formulaire de contact
   1. « (La) réponse à la (grande) question sur la vie, l'univers et le reste » ou « (The) answer to
      (the ultimate question of) life, the universe and everything » devient « 42 » (Douglas Adams).
   2. Un message réduit à « askew », un synonyme ou une traduction française
      fait pencher la page, comme la recherche « askew » sur Google.
   3. Un message réduit à « do a barrel roll » (ou « fais un tonneau ») fait faire
      un tour complet à la page, comme sur Google : 360° en 4 s, une seule fois.
   4. Un message réduit à « 67 » (ou « 6-7 », « six seven », « six-sept ») fait tanguer
      la page en bascule, comme sur Google, au rythme du mème « 6-7 ».
   5. Un message réduit à « stranger things » fait apparaître un dé à 20 faces, comme sur Google
      (une seule fois par chargement de page ; il s'en va dès que le texte change).
      Lancé, il tombe sur 1 : fissure rouge, éclair, la page s'assombrit sous les cendres et passe
      tête en bas (le Monde à l'envers). Une croix rouge en bas (ou Échap) ramène la page à l'endroit.
   6. Un message réduit à « zerg rush » (ou « play space invaders », « fight aliens », « jouer à Space Invaders »,
      « combattre les aliens ») lâche des aliens façon Space Invaders qui grignotent la page,
      comme les « o » de Google. Trois clics abattent un alien. Quand tout est dévoré, ils écrivent « GG ».
   7. « wicked » (ou « elphaba », « glinda », « defying gravity ») : un chapeau de sorcière apparaît ;
      au clic, la page défie la gravité dans la fumée verte et les bulles roses, comme sur Google.
   8. « grogu » (ou « baby yoda », « la force », « the force ») : une main lumineuse apparaît ;
      chaque clic soulève un élément par la Force, qui retombe de travers, comme l'effet de Google.
   9. « google gravity » (ou « gravité ») : la page s'effondre en tas au bas de l'écran, avec une vraie
      physique ; on attrape et on lance les morceaux. « floating google » (ou « apesanteur ») : même chose
      en gravité zéro, les morceaux flottent et rebondissent. Moteur Matter.js (MIT), chargé à la demande
      depuis scripts/vendor/.
  10. « let it snow » (ou « neige », « qu'il neige ») : la neige tombe et le givre gagne l'écran, comme sur
      Google ; on l'essuie à la souris ou au doigt, « Dégivrer » le retire. En plus : des stalactites poussent
      sous les cartes, boutons et titres, et une couche de neige se pose sur leur bord supérieur.
  11. « 3615 » tapé au clavier n'importe où hors d'un champ, ou un message réduit à « 3615 tiers »,
      « 3615 » ou « minitel » : le Minitel compose le 3615 TIERS (pages/minitel.html, #234),
      le portfolio sur Minitel. L'adresse est celle du lien du pied de page (a[data-minitel]).
   Intégration : <script src="scripts/contact-eggs.js?v=17" defer></script> dans le <head>.
   Mode test : ajouter ?bug-test à l'adresse (rien n'est compté dans GoatCounter). */
(() => {
  const DOSSIER_SCRIPTS = document.currentScript ? new URL('.', document.currentScript.src) : new URL('scripts/', location.href);

  /* ---------- 11. 3615 TIERS : « 3615 » tapé au clavier, sur toutes les pages ---------- */
  const allerAuMinitel = () => {
    const lien = document.querySelector('a[data-minitel]');
    if (lien) location.href = lien.href;
  };
  let frappe = '';
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input, textarea, select, [contenteditable="true"]')) return;
    frappe = (frappe + e.key).slice(-4);
    if (frappe === '3615') allerAuMinitel();
  });

  const champ = document.querySelector('#formulaire-contact textarea[name="message"]');
  if (!champ) return;

  const MODE_TEST = new URLSearchParams(location.search).has('bug-test');
  const ANGLAIS = document.documentElement.lang.startsWith('en');

  /* ---------- Réglages ---------- */
  const ANGLE = '1deg';                  // l'inclinaison de Google
  const DUREE_TONNEAU = 4000;            // ms : la durée du tonneau de Google
  const DUREE_67 = 1600;                 // ms : la bascule « 67 », quatre allers-retours
  const ANGLE_67 = 3;                    // degrés de chaque côté
  const DELAI_42 = 1000;                 // ms entre la fin de la phrase et l’apparition de « 42 » (1 s ; le navigateur ne déclenche jamais en avance)

  // Les phrases remplacées par « 42 » : majuscules, apostrophes, virgules et espaces indifférents.
  const APOS = "['’ʼ‘`´]";
  // Toute la phrase disparaît, depuis « (la) réponse » / « (the) answer » s'il y en a un.
  // Il faut au moins « réponse » ou « question » (« answer » ou « question ») ; « grande » / « ultimate » sont facultatifs.
  const S = '\\s+', V = '\\s*,?\\s*';                       // espace ; virgule facultative
  const DEBUT = '(?<![\\p{L}\\p{N}])', FIN = '(?![\\p{L}\\p{N}])'; // mots entiers seulement
  const QUESTION_FR = `(?:grande${S})?question${S}(?:sur|de)${S}`;
  const QUESTION_EN = `(?:(?:ultimate|great)${S})?question${S}of${S}`;
  const GRANDE_QUESTION = [
    // « (la) réponse à (la) (grande) question sur la vie, l'univers et (tout) le reste », « (la) (grande) question sur la vie… »,
    // « (la) réponse à la vie, l'univers et le reste »
    new RegExp(`${DEBUT}(?:(?:la${S})?r[eé]ponse${S}[aà]${S}(?:la${S})?(?:${QUESTION_FR})?|(?:la${S})?${QUESTION_FR})`
      + `la${S}vie${V}(?:de${S})?l\\s*${APOS}?\\s*univers${V}(?:et|&)${S}(?:(?:de${S})?tout${S})?(?:(?:le|du)${S})?reste${FIN}`, 'giu'),
    // « (the) answer to (the) (ultimate) question of life, the universe(,) and everything », « (the) (ultimate) question of life… »,
    // « (the) answer to life, the universe and everything »
    new RegExp(`${DEBUT}(?:(?:the${S})?answer${S}to${S}(?:the${S})?(?:${QUESTION_EN})?|(?:the${S})?${QUESTION_EN})`
      + `life${V}(?:the${S})?universe${V}(?:and|&)${S}everything${FIN}`, 'giu'),
  ];

  // Les messages qui font pencher la page (comparés sans majuscules ni accents).
  const DE_TRAVERS = [
    // anglais
    'askew', 'awry', 'aslant', 'atilt', 'skew', 'skewed', 'tilt', 'tilted', 'slanted', 'slanting',
    'crooked', 'lopsided', 'cockeyed', 'off kilter', 'off-kilter', 'out of kilter', 'oblique',
    // français
    'de travers', 'en travers', 'de guingois', 'de traviole', 'en biais', 'de biais', 'pas droit',
    'penche', 'penchee', 'penches', 'penchees', 'incline', 'inclinee', 'inclines', 'inclinees',
    'bancal', 'bancale', 'tordu', 'tordue', 'tors', 'torse', 'oblique', 'biscornu',
  ];

  // Les messages qui font faire un tonneau à la page (comparés sans majuscules ni accents).
  const TONNEAU = [
    'do a barrel roll', 'do a barrel-roll', 'barrel roll', 'z or r twice',
    'fais un tonneau', 'fait un tonneau', 'faire un tonneau', 'fais une vrille', 'z ou r deux fois',
  ];

  // Les messages qui font tanguer la page, comme la recherche « 67 » sur Google.
  const SIX_SEPT = [
    '67', '6 7', '6-7', '6 - 7', '6–7', '6—7', '6/7', 'six seven', 'six-seven', 'sixseven',
    'six sept', 'six-sept', 'sixsept',
  ];

  // Les messages qui font apparaître le dé de Stranger Things.
  const STRANGER = [
    'stranger things', 'strangerthings', 'stranger thing', 'upside down', 'the upside down',
    'monde a l\'envers', 'le monde a l\'envers', 'monde a l’envers', 'le monde a l’envers',
  ];

  // Les messages qui font composer le 3615 TIERS sur le Minitel.
  const MINITEL = ['3615 tiers', '3615tiers', '3615', 'minitel', '3615 minitel'];

  /* ---------- Outils ---------- */
  // Ponctuation et espaces finaux ignorés : une boucle plutôt qu'une expression régulière
  // en « …+$ », dont le temps d'exécution peut exploser sur un long texte (S5852)
  const FINALE = /[\s.!?…]/u;
  const sansFinale = (texte) => {
    let fin = texte.length;
    while (fin > 0 && FINALE.test(texte[fin - 1])) {
      fin -= 1;
    }
    return texte.slice(0, fin);
  };
  const simplifier = (texte) => sansFinale(texte
    .normalize('NFD').replace(/\p{M}/gu, '')       // sans accents
    .toLowerCase())
    .replace(/^\s+/u, '')
    .replace(/\s+/gu, ' ');

  /** Nombre au hasard dans [0, 1[, comme Math.random(), mais tiré par le générateur du navigateur
      (crypto.getRandomValues) : aucun usage sensible ici, simple hasard des animations et des surprises. */
  const tirages = new Uint32Array(64);
  let tiragesRestants = 0;
  function hasard() {
    if (tiragesRestants === 0) {
      crypto.getRandomValues(tirages);
      tiragesRestants = tirages.length;
    }
    tiragesRestants -= 1;
    return tirages[tiragesRestants] / 4294967296;     // 2³², pour rester strictement sous 1
  }

  const compter = (chemin, titre) => {
    if (MODE_TEST || compter[chemin]) return;      // une fois par page vue
    compter[chemin] = true;
    if (window.goatcounter && typeof window.goatcounter.count === 'function') {
      window.goatcounter.count({ path: chemin, title: titre, event: true });
    }
  };

  // Annonce discrète pour les lecteurs d'écran (zone invisible à l'écran)
  const annonce = document.createElement('p');
  annonce.setAttribute('role', 'status');
  annonce.style.cssText = 'position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap';
  champ.after(annonce);
  const annoncer = (fr, en) => { annonce.textContent = ''; setTimeout(() => { annonce.textContent = ANGLAIS ? en : fr; }, 50); };

  /* ---------- 1. La Grande Question devient 42 ---------- */
  const remplacer = () => {
    let remplace = false;
    for (const motif of GRANDE_QUESTION) {
      motif.lastIndex = 0;
      const trouvailles = [...champ.value.matchAll(motif)].reverse(); // de la fin vers le début : les positions restent justes
      for (const t of trouvailles) {
        const debut = t.index, fin = t.index + t[0].length, ecart = 2 - t[0].length;
        let curseur = champ.selectionEnd;
        if (curseur >= fin) curseur += ecart;          // curseur après la phrase : il recule d'autant
        else if (curseur > debut) curseur = debut + 2; // curseur dans la phrase : juste après « 42 »
        champ.setRangeText('42', debut, fin);
        champ.setSelectionRange(curseur, curseur);     // sans sélection, la frappe suivante n'efface pas « 42 »
        remplace = true;
      }
    }
    if (remplace) {
      annoncer('La Grande Question a été remplacée par sa réponse : 42.',
               'The Ultimate Question has been replaced by its answer: 42.');
      compter('easter-egg-42', 'Grande Question → 42');
    }
  };

  /* ---------- 2. La page penche ---------- */
  // Le contenu qui défile penche ; les barres fixes du haut et du bas restent droites.
  const style = document.createElement('style');
  style.textContent = `
    html.de-travers, html.de-travers body, html.en-mouvement, html.en-mouvement body { overflow-x: hidden; }
    html.de-travers .penchable { rotate: var(--angle-travers, ${ANGLE}); }`; // net et instantané, sans fondu
  document.head.appendChild(style);

  const blocs = [...document.querySelectorAll('body > header, body > main, body > footer')];
  blocs.forEach((bloc) => bloc.classList.add('penchable'));
  let penchee = false;

  // Tous les blocs tournent autour du même point (le centre de l'écran), comme une seule feuille.
  const alignerOrigines = () => {
    const cx = document.documentElement.clientWidth / 2;
    const cy = innerHeight / 2;
    blocs.forEach((bloc) => {
      const r = bloc.getBoundingClientRect();
      bloc.style.transformOrigin = `${cx - r.left}px ${cy - r.top}px`;
    });
  };

  const pencher = (oui) => {
    if (oui === penchee) return;
    penchee = oui;
    if (oui) {
      alignerOrigines();
      annoncer('La page penche… comme demandé.', 'The page is now askew… as requested.');
      compter('easter-egg-askew', 'Page de travers');
    }
    document.documentElement.classList.toggle('de-travers', oui);
  };

  const verifierTravers = () => pencher(DE_TRAVERS.includes(simplifier(champ.value)));

  /* ---------- 3 et 4. Les animations de toute la page : tonneau et « 67 » ---------- */
  // Toute la page bouge d'un bloc autour du centre de l'écran, puis revient à sa place.
  // L'animation part quand le message DEVIENT la phrase : pour recommencer, il faut la retaper.
  // Rien ne bouge si l'appareil demande moins d'animations.
  const mouvementReduit = matchMedia('(prefers-reduced-motion: reduce)');
  let enMouvement = false;

  const animerPage = ({ chemin, titre, images, options, fr, en, cri }) => {
    compter(chemin, titre);
    if (mouvementReduit.matches) {
      annoncer(`${cri[0]} (Animation désactivée : votre appareil demande moins de mouvements.)`,
               `${cri[1]} (Animation skipped: your device asks for reduced motion.)`);
      return;
    }
    if (enMouvement) return;                     // une animation à la fois
    annoncer(fr, en);
    enMouvement = true;
    alignerOrigines();
    document.documentElement.classList.add('en-mouvement');
    const anims = blocs.map((bloc) => bloc.animate(images, options));
    Promise.all(anims.map((a) => a.finished)).finally(() => {
      enMouvement = false;
      document.documentElement.classList.remove('en-mouvement');
    });
  };

  const ANIMATIONS = [
    { // comme Google : 360°, 4 s, une seule fois
      phrases: TONNEAU, chemin: 'easter-egg-barrel-roll', titre: 'Do a barrel roll',
      images: [{ rotate: '0deg' }, { rotate: '360deg' }],
      options: { duration: DUREE_TONNEAU, easing: 'ease', iterations: 1 },
      fr: 'Tonneau ! La page fait un tour complet.', en: 'Barrel roll! The page spins all the way round.',
      cri: ['Tonneau !', 'Barrel roll!'],
    },
    { // comme Google : la page tangue en bascule, au rythme des mains du mème « 6-7 »
      phrases: SIX_SEPT, chemin: 'easter-egg-67', titre: '6-7',
      images: [0, -ANGLE_67, ANGLE_67, -ANGLE_67, ANGLE_67, -ANGLE_67 / 2, 0]
        .map((a) => ({ rotate: `${a}deg`, easing: 'ease-in-out' })),  // chaque bascule amortie, au même rythme
      options: { duration: DUREE_67, iterations: 1 },
      fr: 'Six-sept ! La page se balance.', en: 'Six-seven! The page seesaws.',
      cri: ['Six-sept !', 'Six-seven!'],
    },
  ];
  // L'animation attend une courte pause dans la frappe : « 678 » ou « 67 rue… » ne déclenchent rien en passant par « 67 ».
  const PAUSE_ANIMATION = 500;           // ms
  const demandes = new Map();
  let minuteurAnimation = null;

  const verifierAnimations = () => {
    clearTimeout(minuteurAnimation);
    minuteurAnimation = setTimeout(() => {
      const message = simplifier(champ.value);
      verifierStranger(message);
      verifierZerg(message);
      verifierMagies(message);
      verifierGravite(message);
      verifierNeige(message);
      verifierMinitel(message);
      for (const anim of ANIMATIONS) {
        const demande = anim.phrases.includes(message);
        if (demande && demandes.get(anim) !== message) animerPage(anim); // nouvelle phrase, ou retapée
        demandes.set(anim, demande ? message : null);
      }
    }, PAUSE_ANIMATION);
  };

  /* ---------- 5. Stranger Things : le dé et le Monde à l'envers ---------- */
  const ROUGE = '#e11d2e';
  const styleST = document.createElement('style');
  styleST.textContent = `
    .st-de { all: unset; position: fixed; z-index: 60; right: 1rem; bottom: calc(var(--barre-h, 3rem) + 1rem);
      width: 4.5rem; height: 4.5rem; cursor: pointer; filter: drop-shadow(0 0.25rem 0.6rem rgb(0 0 0 / 0.35)); }
    .st-de[hidden], .st-retour[hidden] { display: none; }
    .st-de svg { display: block; width: 100%; height: 100%; }
    .st-de:focus-visible, .st-retour:focus-visible { outline: 3px solid ${ROUGE}; outline-offset: 4px; border-radius: 50%; }
    .st-arrivee { animation: st-arrivee 0.5s cubic-bezier(0.3, 1.6, 0.5, 1); }
    @keyframes st-arrivee { from { transform: translateY(2.5rem) scale(0.6); opacity: 0; } }
    .st-voile { position: fixed; inset: 0; z-index: 62; pointer-events: none; }
    .st-fissure svg { display: block; width: 100%; height: 100%; }
    .st-fissure path { fill: none; stroke: ${ROUGE}; stroke-width: 4; stroke-linejoin: bevel; stroke-linecap: round;
      filter: drop-shadow(0 0 0.4rem #ff3347); }
    .st-fissure path + path { stroke-width: 2.5; }
    .st-flash { background: ${ROUGE}; opacity: 0; }
    html.monde-envers, html.monde-envers body { overflow-x: hidden; }
    html.monde-envers body { background: #15171c; }
    html.monde-envers .penchable { rotate: 180deg; filter: grayscale(0.8) brightness(0.42) contrast(1.2); }
    html.monde-envers[data-theme="sombre"] .penchable { filter: grayscale(0.85) brightness(0.8) contrast(1.1); } /* déjà sombre : on désature sans éteindre */
    html.monde-envers[data-theme="sombre"] body { background: #0d0e12; }
    .st-cendres { position: fixed; inset: 0; z-index: 59; pointer-events: none; overflow: hidden; }
    .st-cendre { position: absolute; bottom: -1rem; border-radius: 50%; background: rgb(214 214 220 / 0.75);
      animation: st-flotte linear infinite; }
    @keyframes st-flotte { to { transform: translate(var(--dx), -110vh); } }
    .st-retour { all: unset; position: fixed; z-index: 63; left: 50%; bottom: calc(var(--barre-h, 3rem) + 1rem);
      translate: -50% 0; width: 3.25rem; height: 3.25rem; border-radius: 50%; background: ${ROUGE}; color: #fff;
      display: grid; place-items: center; font: 400 2.1rem/1 "Trebuchet MS", sans-serif; cursor: pointer;
      box-shadow: 0 0 1.25rem rgb(225 29 46 / 0.6); }
    @media (prefers-reduced-motion: reduce) { .st-cendres { display: none; } .st-arrivee { animation: none; } }`;
  document.head.appendChild(styleST);

  // Le dé à 20 faces vu de face : un hexagone, une face centrale qui porte le chiffre, et ses voisines.
  const svgDe = `<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">
    <g stroke="#3b0710" stroke-width="1.6" stroke-linejoin="round">
      <polygon points="50,4 90,27 90,73 50,96 10,73 10,27" fill="#8f1022"/>
      <polygon points="50,4 90,27 50,26" fill="#b0182d"/><polygon points="50,4 10,27 50,26" fill="#a3152a"/>
      <polygon points="90,27 90,73 78,68" fill="#7c0d1d"/><polygon points="10,27 10,73 22,68" fill="#86101f"/>
      <polygon points="90,73 50,96 78,68" fill="#6e0a18"/><polygon points="10,73 50,96 22,68" fill="#760c1b"/>
      <polygon points="50,96 78,68 22,68" fill="#9a1326"/>
      <polygon points="90,27 50,26 78,68" fill="#a8162b"/><polygon points="10,27 50,26 22,68" fill="#9e1428"/>
      <polygon points="50,26 78,68 22,68" fill="#d4243a"/>
    </g>
    <text class="st-chiffre" x="50" y="59" text-anchor="middle" fill="#fff"
      font-family="Trebuchet MS, sans-serif" font-weight="700" font-size="20">20</text>
  </svg>`;

  const de = document.createElement('button');
  de.type = 'button';
  de.className = 'st-de';
  de.hidden = true;
  de.setAttribute('aria-label', ANGLAIS ? 'Twenty-sided die: roll it' : 'Dé à vingt faces : le lancer');
  de.innerHTML = svgDe;
  const chiffre = de.querySelector('.st-chiffre');

  const retour = document.createElement('button');
  retour.type = 'button';
  retour.className = 'st-retour';
  retour.hidden = true;
  retour.textContent = '×';
  retour.setAttribute('aria-label', ANGLAIS ? 'Come back from the Upside Down' : 'Revenir du Monde à l’envers');
  document.body.append(de, retour);

  let deLance = false, deUtilise = false, messageDe = null, mondeEnvers = false, cendres = null, voiles = [];
  const pause = (ms) => new Promise((ok) => setTimeout(ok, ms));

  const montrerDe = (oui) => {
    if (oui && deUtilise) return;                  // un seul lancer par chargement de page
    if (mondeEnvers || deLance || oui === !de.hidden) return;
    de.hidden = !oui;
    messageDe = oui ? champ.value : null;          // le texte exact qui a fait venir le dé
    if (oui) {
      chiffre.textContent = '20';
      de.classList.remove('st-arrivee'); void de.offsetWidth; de.classList.add('st-arrivee');
      annoncer('Un dé à vingt faces est apparu en bas à droite.', 'A twenty-sided die has appeared at the bottom right.');
    }
  };

  const voile = (classe, html = '') => {
    const v = document.createElement('div');
    v.className = `st-voile ${classe}`;
    v.setAttribute('aria-hidden', 'true');
    v.innerHTML = html;
    document.body.append(v);
    voiles.push(v);
    return v;
  };

  const semerCendres = () => {
    cendres = document.createElement('div');
    cendres.className = 'st-cendres';
    cendres.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 45; i++) {
      const c = document.createElement('span');
      const taille = 2 + hasard() * 4;
      c.className = 'st-cendre';
      c.style.cssText = `left:${hasard() * 100}%;width:${taille}px;height:${taille}px;`
        + `--dx:${(hasard() - 0.5) * 30}vw;animation-duration:${9 + hasard() * 10}s;`
        + `animation-delay:${-hasard() * 18}s;opacity:${0.35 + hasard() * 0.6}`;
      cendres.append(c);
    }
    document.body.append(cendres);
  };

  const lancerDe = async () => {
    if (deLance || mondeEnvers || deUtilise) return;
    deLance = true;
    deUtilise = true;
    const reduit = mouvementReduit.matches;
    if (!reduit) {
      // Le dé roule : il tourne, rebondit, ses faces défilent… et tombe sur 1, l'échec critique.
      const roule = de.animate(
        [{ rotate: '0deg', scale: 1 }, { rotate: '540deg', scale: 1.25, offset: 0.45 }, { rotate: '1080deg', scale: 1 }],
        { duration: 1300, easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)' });
      const defile = setInterval(() => { chiffre.textContent = String(2 + Math.floor(hasard() * 19)); }, 70);
      await roule.finished.catch(() => {});
      clearInterval(defile);
    }
    chiffre.textContent = '1';
    annoncer('Le dé tombe sur 1 : échec critique !', 'The die lands on 1: critical fail!');
    await pause(reduit ? 300 : 600);

    if (!reduit) {
      // La fissure rouge se dessine en travers de l'écran, puis un éclair rouge.
      // Tracée en pixels d'écran, en zigzag, avec deux éclats qui partent du trait principal.
      const L = innerWidth, H = innerHeight, pas = Math.max(L / 14, 28);
      const zigzag = (x, y, longueur, pente) => {
        let d = `M ${x.toFixed(0)} ${y.toFixed(0)}`; const points = [];
        for (let fait = 0; fait < longueur; fait += pas * (0.5 + hasard())) {
          x += pas * (0.5 + hasard()); y += pente * pas + (hasard() - 0.5) * pas * 0.9;
          d += ` L ${x.toFixed(0)} ${y.toFixed(0)}`; points.push([x, y]);
        }
        return { d, points };
      };
      const tronc = zigzag(-10, H * (0.25 + hasard() * 0.2), L + 20, 0.25);
      const eclats = [0.35, 0.65].map((t) => {
        const [x, y] = tronc.points[Math.floor(tronc.points.length * t)];
        return zigzag(x, y, L * 0.12, hasard() < 0.5 ? -0.9 : 0.9).d;
      });
      const fissure = voile('st-fissure', `<svg viewBox="0 0 ${L} ${H}">`
        + [tronc.d, ...eclats].map((d) => `<path d="${d}"/>`).join('') + '</svg>');
      await Promise.all([...fissure.querySelectorAll('path')].map((chemin, i) => {
        const long = chemin.getTotalLength();
        chemin.style.strokeDasharray = `${long}`;
        return chemin.animate([{ strokeDashoffset: long }, { strokeDashoffset: 0 }],
          { duration: i ? 200 : 450, delay: i ? 300 : 0, easing: 'ease-in', fill: 'both' }).finished;
      }));
      const flash = voile('st-flash');
      await flash.animate([{ opacity: 0 }, { opacity: 0.8, offset: 0.25 }, { opacity: 0 }],
        { duration: 500, easing: 'ease-out' }).finished;   // un seul éclair, bref
      voiles.forEach((v) => v.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, fill: 'forwards' }));
      setTimeout(() => { voiles.forEach((v) => v.remove()); voiles = []; }, 450);
    }

    // Bienvenue dans le Monde à l'envers.
    alignerOrigines();
    document.documentElement.classList.add('monde-envers');
    mondeEnvers = true;
    de.hidden = true;
    deLance = false;
    if (!reduit) semerCendres();
    retour.hidden = false;
    retour.focus({ preventScroll: true });
    annoncer('Bienvenue dans le Monde à l’envers. La croix rouge en bas, ou Échap, ramène la page à l’endroit.',
             'Welcome to the Upside Down. The red cross at the bottom, or Escape, brings the page back.');
    compter('easter-egg-stranger-things', 'Stranger Things : Monde à l’envers');
  };

  const revenir = () => {
    if (!mondeEnvers) return;
    mondeEnvers = false;
    document.documentElement.classList.remove('monde-envers');
    cendres?.remove(); cendres = null;
    retour.hidden = true;
    champ.focus({ preventScroll: true });
    annoncer('Retour à l’endroit.', 'Back to the right way up.');
  };

  const verifierStranger = (message) => montrerDe(STRANGER.includes(message));

  de.addEventListener('click', lancerDe);
  retour.addEventListener('click', revenir);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { revenir(); arreterZerg(); fermerMagies(); arreterGravite(); arreterNeige(); } });

  /* ---------- 6. Zerg rush, version Space Invaders ---------- */
  const ZERG = [
    'zerg rush', 'zergrush', 'zerg-rush', 'zerg',
    'play space invaders', 'play space invader', 'lets play space invaders', 'fight aliens', 'fight the aliens', 'fight alien',
    'jouer a space invaders', 'joue a space invaders', 'jouons a space invaders', 'jouer aux space invaders',
    'combattre les aliens', 'combats les aliens', 'combattons les aliens', 'combattre des aliens',
    'affronter les aliens', 'affronte les aliens', 'battre les aliens',
  ];
  const PIXEL = 3;                                  // taille d'un pixel d'alien, en px
  const COULEURS_ALIENS = ['#2f8f4e', '#4f55c8', '#1d7f86'];
  const COULEURS_ALIENS_SOMBRE = ['#6fe08f', '#9ea3ff', '#5fd6de'];   // plus clairs sur le thème sombre
  // Les trois aliens du jeu original, chacun sur deux images, et l'explosion.
  const SPRITES = [
    [['...##...', '..####..', '.######.', '##.##.##', '########', '..#..#..', '.#.##.#.', '#.#..#.#'],
     ['...##...', '..####..', '.######.', '##.##.##', '########', '.#.##.#.', '#......#', '.#....#.']],
    [['..#.....#..', '...#...#...', '..#######..', '.##.###.##.', '###########', '#.#######.#', '#.#.....#.#', '...##.##...'],
     ['..#.....#..', '#..#...#..#', '#.#######.#', '###.###.###', '###########', '.#########.', '..#.....#..', '.#.......#.']],
    [['....####....', '.##########.', '############', '###..##..###', '############', '...##..##...', '..##.##.##..', '##........##'],
     ['....####....', '.##########.', '############', '###..##..###', '############', '..###..###..', '.##..##..##.', '..##....##..']],
  ];
  const EXPLOSION = ['....#...#....', '.#...#.#...#.', '..#.......#..', '...#.....#...', '##.........##', '...#.....#...', '..#..#.#..#..', '.#..#...#..#.'];
  const LETTRE_G = ['.###.', '#...#', '#....', '#.###', '#...#', '#...#', '.###.'];

  const pixels = (motif, classe = '') => {
    let r = '';
    motif.forEach((ligne, y) => [...ligne].forEach((c, x) => { if (c === '#') r += `<rect x="${x}" y="${y}" width="1.02" height="1.02"/>`; }));
    return `<g class="${classe}">${r}</g>`;
  };

  const styleZR = document.createElement('style');
  styleZR.textContent = `
    .zr-zone { position: fixed; inset: 0; z-index: 64; pointer-events: none; overflow: hidden; }
    .zr-alien { position: absolute; left: 0; top: 0; pointer-events: auto; cursor: crosshair; touch-action: manipulation; }
    .zr-alien svg { display: block; width: 100%; height: 100%; shape-rendering: crispEdges; }
    .zr-zone.zr-pas2 .zr-i1, .zr-zone:not(.zr-pas2) .zr-i2 { display: none; }
    .zr-touche { filter: brightness(1.8); }
    .zr-mort { pointer-events: none; }
    .zr-panneau { position: fixed; z-index: 65; top: calc(var(--barre-h, 3rem) + 0.5rem); right: 0.75rem;
      display: flex; align-items: center; gap: 0.75rem; padding: 0.4rem 0.5rem 0.4rem 0.9rem; border-radius: 999px;
      background: #14161c; color: #e8ecf2; font: 0.9rem/1.2 "Trebuchet MS", sans-serif;
      box-shadow: 0 0.25rem 0.75rem rgb(0 0 0 / 0.3); }
    .zr-panneau strong { color: #7ee2a0; }
    .zr-panneau button { all: unset; cursor: pointer; padding: 0.3rem 0.75rem; border-radius: 999px;
      background: #e8ecf2; color: #14161c; font-weight: 700; }
    .zr-panneau button:focus-visible { outline: 3px solid #7ee2a0; outline-offset: 2px; }`;
  document.head.appendChild(styleZR);

  let zerg = null;                                  // l'état de la partie, ou null

  const choisirCibles = () => {
    const haut = document.querySelector('.barre-haut')?.getBoundingClientRect().bottom ?? 0;
    const bas = document.querySelector('.barre-bas')?.getBoundingClientRect().top ?? innerHeight;
    const selecteur = 'h1,h2,h3,h4,p,li,label,input,select,textarea,button,img,svg,blockquote,figure,time,a,.tag';
    // Visible, à l'écran, et pas un champ caché (le piège à robots du formulaire est hors de l'écran).
    const atteignable = (el, r) => r.width * r.height >= 300 && r.bottom > haut && r.top < bas
      && r.right > 0 && r.left < innerWidth && getComputedStyle(el).visibility !== 'hidden'
      && !el.closest('[aria-hidden="true"], [hidden], [inert]');
    const choisies = [];
    blocs.forEach((bloc) => bloc.querySelectorAll(selecteur).forEach((el) => {
      if (choisies.some((c) => c.contains(el))) return;          // déjà mangé avec son parent
      const r = el.getBoundingClientRect();
      if (!atteignable(el, r)) return;
      choisies.push(el);
    }));
    // Les cadres (cartes, encadrés) passent au menu une fois leur contenu dévoré.
    const cadres = [];
    blocs.forEach((bloc) => bloc.querySelectorAll('*').forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.width > innerWidth * 0.94 || !atteignable(el, r)) return;
      if (choisies.includes(el) || choisies.some((c) => c.contains(el))) return;
      const st = getComputedStyle(el);
      const fond = st.backgroundColor !== 'rgba(0, 0, 0, 0)' && st.backgroundColor !== 'transparent';
      const bord = parseFloat(st.borderTopWidth) > 0 || st.boxShadow !== 'none';
      if (fond || bord) cadres.push(el);
    }));
    const cible = (el, max) => {
      const r = el.getBoundingClientRect();
      return { el, morsures: [], vie: Math.min(max, Math.max(2, Math.ceil((r.width * r.height) / 6000))), mangee: false, apres: [] };
    };
    const cibles = choisies.slice(0, 45).map((el) => cible(el, 7));
    cadres.slice(0, 15).forEach((el) => {
      const c = cible(el, 5);
      c.apres = cibles.filter((d) => el.contains(d.el));   // ce qu'il faut avoir mangé avant
      cibles.push(c);
    });
    return cibles;
  };

  const nouvelAlien = (x, y) => {
    const n = Math.floor(hasard() * SPRITES.length);
    const [i1, i2] = SPRITES[n];
    const l = i1[0].length, h = i1.length;
    const el = document.createElement('div');
    el.className = 'zr-alien';
    el.setAttribute('aria-hidden', 'true');
    el.style.width = `${l * PIXEL}px`; el.style.height = `${h * PIXEL}px`;
    el.innerHTML = `<svg viewBox="0 0 ${l} ${h}" fill="${(document.documentElement.dataset.theme === 'sombre' ? COULEURS_ALIENS_SOMBRE : COULEURS_ALIENS)[n]}">${pixels(i1, 'zr-i1')}${pixels(i2, 'zr-i2')}</svg>`;
    const alien = { el, x, y, l: l * PIXEL, h: h * PIXEL, coups: 0, cible: null, ox: 0, oy: 0, etat: 'va', prochaineMorsure: 0, place: null };
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); toucher(alien); });
    zerg.zone.append(el);
    zerg.aliens.push(alien);
    return alien;
  };

  const apparaitre = () => {
    const depuisCote = hasard() < 0.3;
    const x = depuisCote ? (hasard() < 0.5 ? -40 : innerWidth + 10) : hasard() * innerWidth;
    const y = depuisCote ? hasard() * innerHeight * 0.6 : -30;
    return nouvelAlien(x, y);
  };

  const toucher = (alien) => {
    if (!zerg || alien.etat === 'mort' || zerg.phase !== 'jeu') return;
    zerg.clics++;
    alien.coups++;
    alien.el.classList.add('zr-touche');
    setTimeout(() => alien.el.classList.remove('zr-touche'), 90);
    if (alien.coups < 3) return;
    alien.etat = 'mort';
    zerg.abattus++;
    alien.el.classList.add('zr-mort');
    const couleur = alien.el.querySelector('svg').getAttribute('fill');
    alien.el.style.width = `${EXPLOSION[0].length * PIXEL}px`;
    alien.el.innerHTML = `<svg viewBox="0 0 ${EXPLOSION[0].length} ${EXPLOSION.length}" fill="${couleur}">${pixels(EXPLOSION)}</svg>`;
    setTimeout(() => { alien.el.remove(); zerg && (zerg.aliens = zerg.aliens.filter((a) => a !== alien)); }, 280);
    majPanneau();
  };

  const majPanneau = () => {
    if (!zerg) return;
    const minutes = (performance.now() - zerg.debut) / 60000;
    const apm = minutes > 0.02 ? Math.round(zerg.clics / minutes) : 0;
    zerg.score.innerHTML = zerg.phase === 'gg'
      ? `<strong>GG !</strong> ${ANGLAIS ? 'Page digested' : 'Page digérée'} · ${ANGLAIS ? 'aliens shot' : 'aliens abattus'} : <strong>${zerg.abattus}</strong>`
      : `${ANGLAIS ? 'Aliens shot' : 'Aliens abattus'} : <strong>${zerg.abattus}</strong> · APM : <strong>${apm}</strong>`;
  };

  const mordre = (alien, cible, r) => {
    const x = alien.x + alien.l / 2 - r.left, y = alien.y + alien.h / 2 - r.top;
    cible.morsures.push(`radial-gradient(circle at ${x.toFixed(0)}px ${y.toFixed(0)}px, transparent ${10 + hasard() * 8}px, #000 0)`);
    cible.el.style.maskImage = cible.morsures.join(',');
    cible.el.style.webkitMaskImage = cible.el.style.maskImage;
    cible.el.style.maskComposite = 'intersect';
    cible.el.style.webkitMaskComposite = 'source-in';
    if (--cible.vie <= 0) {
      cible.mangee = true;
      cible.el.style.visibility = 'hidden';               // digéré ; la mise en page ne bouge pas
    }
    alien.ox = hasard(); alien.oy = hasard();    // la bouchée suivante, ailleurs sur l'élément
  };

  const choisirCible = () => {
    // Garde-fou : une cible devenue invisible ou sortie de la page compte comme mangée.
    zerg.cibles.forEach((c) => {
      const r = c.el.getBoundingClientRect();
      if (!c.mangee && (!c.el.isConnected || r.width * r.height === 0 || r.right < -200 || r.left > innerWidth + 200)) c.mangee = true;
    });
    const restantes = zerg.cibles.filter((c) => !c.mangee && c.apres.every((d) => d.mangee));
    if (!restantes.length) return null;
    const charge = (c) => zerg.aliens.filter((a) => a.cible === c).length;
    restantes.sort((a, b) => charge(a) - charge(b) || hasard() - 0.5);
    return restantes[0];
  };

  const formerGG = () => {
    zerg.phase = 'gg';
    clearInterval(zerg.renforts);
    const places = [];
    const cellule = Math.min(42, (innerWidth - 32) / 12);
    const x0 = innerWidth / 2 - cellule * 5.5, y0 = innerHeight / 2 - cellule * 3.5;
    [0, 6].forEach((dx) => LETTRE_G.forEach((ligne, y) => [...ligne].forEach((c, x) => {
      if (c === '#') places.push([x0 + (x + dx) * cellule, y0 + y * cellule]);
    })));
    const vivants = zerg.aliens.filter((a) => a.etat !== 'mort');
    while (vivants.length < places.length) vivants.push(apparaitre());
    vivants.forEach((a, i) => {
      if (i < places.length) { a.place = places[i]; a.etat = 'gg'; a.cible = null; }
      else { a.etat = 'part'; }                             // les aliens en trop s'en vont
    });
    majPanneau();
    zerg.bouton.textContent = ANGLAIS ? '× Restore the page' : '× Remettre la page';
    annoncer('GG ! Les aliens ont digéré la page. Échap ou « Remettre la page » pour la retrouver.',
             'GG! The aliens have digested the page. Press Escape or “Restore the page” to get it back.');
  };

  const boucle = (t) => {
    if (!zerg) return;
    const dt = Math.min(0.05, (t - (zerg.t || t)) / 1000); zerg.t = t;
    let enPlace = 0;
    for (const a of zerg.aliens) {
      if (a.etat === 'mort') continue;
      let cx, cy, vitesse = 110;
      if (a.etat === 'gg') { [cx, cy] = a.place; vitesse = 650; }
      else if (a.etat === 'part') { cx = a.x; cy = -80; vitesse = 260; }
      else {
        if (!a.cible || a.cible.mangee) { a.cible = choisirCible(); a.ox = hasard(); a.oy = hasard(); a.etat = 'va'; }
        if (!a.cible) continue;
        const r = a.cible.el.getBoundingClientRect();
        cx = r.left + a.ox * r.width - a.l / 2; cy = r.top + a.oy * r.height - a.h / 2;
        if (a.etat === 'mange' && t >= a.prochaineMorsure) {
          mordre(a, a.cible, r);
          a.prochaineMorsure = t + 300 + hasard() * 150;
        }
      }
      const dx = cx - a.x, dy = cy - a.y, d = Math.hypot(dx, dy);
      if (d <= vitesse * dt || d < 1) {
        a.x = cx; a.y = cy;
        if (a.etat === 'va') { a.etat = 'mange'; a.prochaineMorsure = t; }
        if (a.etat === 'gg') enPlace++;
      } else {
        a.x += (dx / d) * vitesse * dt; a.y += (dy / d) * vitesse * dt;
        if (a.etat === 'mange') a.etat = 'va';
      }
      a.el.style.transform = `translate(${a.x.toFixed(1)}px, ${a.y.toFixed(1)}px)`;
    }
    if (zerg.phase === 'jeu' && zerg.cibles.every((c) => c.mangee)) formerGG();
    zerg.aliens = zerg.aliens.filter((a) => !(a.etat === 'part' && a.y < -60 && (a.el.remove(), true)));
    if (zerg.phase === 'gg' && enPlace && !zerg.ggAnnonce) { zerg.ggAnnonce = true; compter('easter-egg-zerg-rush-gg', 'Zerg rush : GG'); }
    zerg.raf = requestAnimationFrame(boucle);
  };

  const lancerZerg = () => {
    if (zerg || mondeEnvers || enMouvement) return;
    compter('easter-egg-zerg-rush', 'Zerg rush');
    if (mouvementReduit.matches) {
      annoncer('Zerg rush ! (Animation désactivée : votre appareil demande moins de mouvements.)',
               'Zerg rush! (Animation skipped: your device asks for reduced motion.)');
      return;
    }
    const zone = document.createElement('div');
    zone.className = 'zr-zone';
    zone.setAttribute('aria-hidden', 'true');
    const panneau = document.createElement('div');
    panneau.className = 'zr-panneau';
    panneau.innerHTML = '<span class="zr-score"></span><button type="button"></button>';
    document.body.append(zone, panneau);
    zerg = { zone, panneau, score: panneau.querySelector('.zr-score'), bouton: panneau.querySelector('button'),
      aliens: [], cibles: choisirCibles(), abattus: 0, clics: 0, debut: performance.now(), phase: 'jeu' };
    zerg.bouton.textContent = ANGLAIS ? '× Stop' : '× Arrêter';
    zerg.bouton.setAttribute('aria-label', ANGLAIS ? 'Stop the Zerg rush and restore the page' : 'Arrêter le Zerg rush et remettre la page');
    zerg.bouton.addEventListener('click', arreterZerg);
    for (let i = 0; i < 4; i++) apparaitre();
    zerg.renforts = setInterval(() => { if (zerg.aliens.filter((a) => a.etat !== 'mort').length < 18) apparaitre(); }, 800);
    zerg.pas = setInterval(() => zone.classList.toggle('zr-pas2'), 320);   // les pattes bougent, comme dans le jeu
    zerg.chrono = setInterval(majPanneau, 1000);
    majPanneau();
    zerg.raf = requestAnimationFrame(boucle);
    annoncer('Zerg rush ! Des aliens dévorent la page. Trois clics abattent un alien. Échap pour arrêter.',
             'Zerg rush! Aliens are eating the page. Three clicks shoot one down. Press Escape to stop.');
  };

  function arreterZerg() {
    if (!zerg) return;
    cancelAnimationFrame(zerg.raf);
    [zerg.renforts, zerg.pas, zerg.chrono].forEach(clearInterval);
    zerg.cibles.forEach(({ el }) => {
      ['maskImage', 'webkitMaskImage', 'maskComposite', 'webkitMaskComposite', 'visibility'].forEach((p) => { el.style[p] = ''; });
    });
    zerg.zone.remove(); zerg.panneau.remove();
    zerg = null;
    annoncer('La page est revenue.', 'The page is back.');
  }

  let derniereZerg = null;
  const verifierZerg = (message) => {
    const demande = ZERG.includes(message);
    if (demande && derniereZerg !== message) lancerZerg();
    derniereZerg = demande ? message : null;
  };

  /* ---------- 7 et 8. Wicked et la Force : un bouton au bord de l'écran, puis la page s'envole ---------- */
  const styleMG = document.createElement('style');
  styleMG.textContent = `
    .mg-bouton { all: unset; position: fixed; z-index: 60; right: 1rem; bottom: calc(var(--barre-h, 3rem) + 1rem);
      width: 4rem; height: 4rem; border-radius: 50%; cursor: pointer; box-shadow: 0 0.25rem 0.75rem rgb(0 0 0 / 0.3); }
    .mg-bouton svg { display: block; width: 100%; height: 100%; }
    .mg-bouton[hidden], .mg-fermer[hidden] { display: none; }
    .mg-bouton:focus-visible, .mg-fermer:focus-visible { outline: 3px solid #2e8b4e; outline-offset: 4px; }
    .mg-pulse { animation: mg-pulse 0.6s ease-out; }
    @keyframes mg-pulse { 40% { scale: 1.15; box-shadow: 0 0 1.5rem 0.5rem var(--mg-halo); } }
    .mg-fermer { all: unset; position: fixed; z-index: 63; left: 50%; bottom: calc(var(--barre-h, 3rem) + 1rem);
      translate: -50% 0; width: 3.25rem; height: 3.25rem; border-radius: 50%; display: grid; place-items: center;
      background: #14161c; color: #fff; font: 400 2rem/1 "Trebuchet MS", sans-serif; cursor: pointer;
      box-shadow: 0 0.25rem 0.75rem rgb(0 0 0 / 0.35); }
    .mg-zone { position: fixed; inset: 0; z-index: 61; pointer-events: none; overflow: hidden; }
    .mg-fumee, .mg-bulle { position: absolute; border-radius: 50%; animation: mg-monte var(--duree) ease-out var(--delai) forwards; opacity: 0; }
    .mg-fumee { background: radial-gradient(circle, rgb(46 160 67 / 0.55), rgb(46 160 67 / 0) 70%); filter: blur(6px); }
    .mg-bulle { border: 2px solid rgb(255 140 196 / 0.85);
      background: radial-gradient(circle at 30% 30%, rgb(255 255 255 / 0.85), rgb(255 170 210 / 0.25) 35%, rgb(255 120 190 / 0.12)); }
    @keyframes mg-monte { 0% { opacity: 0; } 12% { opacity: 1; } 100% { opacity: 0; transform: translate(var(--dx), -115vh) scale(var(--s)); } }`;
  document.head.appendChild(styleMG);

  // Les éléments qu'on peut voir bouger : visibles à l'écran, pas en ligne dans le texte, ni cachés.
  const elementsVisibles = () => {
    const haut = document.querySelector('.barre-haut')?.getBoundingClientRect().bottom ?? 0;
    const bas = document.querySelector('.barre-bas')?.getBoundingClientRect().top ?? innerHeight;
    const liste = [];
    blocs.forEach((bloc) => bloc.querySelectorAll('h1,h2,h3,h4,p,li,label,input,select,textarea,button,img,figure,blockquote,.tag').forEach((el) => {
      if (liste.some((c) => c.contains(el))) return;
      const r = el.getBoundingClientRect(), st = getComputedStyle(el);
      if (r.width * r.height < 300 || r.bottom < haut || r.top > bas || r.right < 0 || r.left > innerWidth) return;
      if (st.display === 'inline' || st.visibility === 'hidden' || el.closest('[aria-hidden="true"], [hidden], [inert]')) return;
      liste.push(el);
    }));
    return liste.slice(0, 40);
  };

  const MAGIES = [
    {
      nom: 'wicked', phrases: ['wicked', 'elphaba', 'glinda', 'defying gravity', 'wicked defying gravity'],
      halo: 'rgb(46 160 67 / 0.6)',
      label: ANGLAIS ? 'Witch’s hat: cast the spell' : 'Chapeau de sorcière : lancer le sort',
      // Un chapeau pointu noir sur un disque vert.
      svg: `<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false"><circle cx="32" cy="32" r="32" fill="#2e8b4e"/>
        <path d="M33 9 L22 40 H43 Z" fill="#141414"/><path d="M33 9 Q40 14 45 13 Q39 18 37 21 Z" fill="#141414"/>
        <rect x="23" y="34" width="19.5" height="4" fill="#ff9ccc"/><ellipse cx="32.5" cy="42" rx="20" ry="5" fill="#141414"/></svg>`,
      annonce: ['Le sort est lancé : la page défie la gravité !', 'The spell is cast: the page is defying gravity!'],
      compteur: ['easter-egg-wicked', 'Wicked : défier la gravité'],
    },
    {
      nom: 'force', phrases: ['grogu', 'baby yoda', 'mandalorian', 'the mandalorian', 'le mandalorien', 'mandalorien', 'la force', 'the force', 'que la force soit avec toi', 'may the force be with you'],
      halo: 'rgb(110 220 255 / 0.7)',
      label: ANGLAIS ? 'Glowing hand: use the Force' : 'Main lumineuse : utiliser la Force',
      // Une main ouverte, lumineuse, sur un disque bleu nuit.
      svg: `<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false"><circle cx="32" cy="32" r="32" fill="#0f3b4c"/>
        <g fill="#c9f6ff" style="filter: drop-shadow(0 0 3px #6edcff)">
          <rect x="21" y="27" width="22" height="20" rx="8"/><rect x="21.5" y="15" width="5" height="17" rx="2.5"/>
          <rect x="27.5" y="12" width="5" height="18" rx="2.5"/><rect x="33.5" y="13" width="5" height="18" rx="2.5"/>
          <rect x="39" y="17" width="4.6" height="15" rx="2.3"/><rect x="12" y="30" width="5" height="15" rx="2.5" transform="rotate(-38 14.5 37.5)"/>
        </g></svg>`,
      annonce: ['La Force soulève un élément de la page.', 'The Force lifts a piece of the page.'],
      compteur: ['easter-egg-force', 'La Force'],
    },
  ];

  const fermer = document.createElement('button');
  fermer.type = 'button';
  fermer.className = 'mg-fermer';
  fermer.hidden = true;
  fermer.textContent = '×';
  fermer.setAttribute('aria-label', ANGLAIS ? 'Put the page back' : 'Remettre la page en place');
  document.body.append(fermer);

  let animsMagie = [], zoneMagie = null;

  MAGIES.forEach((m) => {
    m.bouton = document.createElement('button');
    m.bouton.type = 'button';
    m.bouton.className = 'mg-bouton';
    m.bouton.hidden = true;
    m.bouton.style.setProperty('--mg-halo', m.halo);
    m.bouton.setAttribute('aria-label', m.label);
    m.bouton.innerHTML = m.svg;
    m.bouton.addEventListener('click', () => lancerMagie(m));
    document.body.append(m.bouton);
  });

  const montrerMagie = (m, oui) => {
    if (oui === !m.bouton.hidden) return;
    m.bouton.hidden = !oui;
    m.message = oui ? champ.value : null;
    if (oui) {
      m.bouton.animate([{ scale: 0.4, opacity: 0 }, { scale: 1, opacity: 1 }], { duration: 450, easing: 'cubic-bezier(0.3, 1.6, 0.5, 1)' });
      annoncer('Un bouton est apparu en bas à droite.', 'A button has appeared at the bottom right.');
    }
  };

  const verifierMagies = (message) => MAGIES.forEach((m) => {
    if (m.phrases.includes(message)) montrerMagie(m, true);
  });

  const rafale = () => {                          // fumée verte et bulles roses qui montent
    zoneMagie ??= Object.assign(document.createElement('div'), { className: 'mg-zone' });
    zoneMagie.setAttribute('aria-hidden', 'true');
    document.body.append(zoneMagie);
    for (let i = 0; i < 40; i++) {
      const p = document.createElement('span');
      const fumee = i % 2 === 0, taille = fumee ? 8 + hasard() * 12 : 1 + hasard() * 2.5;
      p.className = fumee ? 'mg-fumee' : 'mg-bulle';
      p.style.cssText = `left:${hasard() * 100}%;bottom:-${taille}${fumee ? 'vmin' : 'rem'};`
        + `width:${taille}${fumee ? 'vmin' : 'rem'};height:${taille}${fumee ? 'vmin' : 'rem'};`
        + `--dx:${(hasard() - 0.5) * 30}vw;--s:${fumee ? 1.6 : 1};--duree:${3 + hasard() * 3}s;--delai:${hasard() * 1.2}s`;
      p.addEventListener('animationend', () => p.remove());
      zoneMagie.append(p);
    }
  };

  const lancerMagie = (m) => {
    m.bouton.classList.remove('mg-pulse'); void m.bouton.offsetWidth; m.bouton.classList.add('mg-pulse');
    if (mouvementReduit.matches) {
      annoncer(`${m.annonce[0]} (Animation désactivée : votre appareil demande moins de mouvements.)`,
               `${m.annonce[1]} (Animation skipped: your device asks for reduced motion.)`);
      return;
    }
    if (!m.actif) compter(...m.compteur);
    annoncer(...m.annonce);
    fermer.hidden = false;

    if (m.nom === 'wicked') {
      rafale();                                    // un nouveau clic relance la fumée et les bulles
      if (m.actif) return;
      m.actif = true;
      elementsVisibles().forEach((el, i) => {
        const h = 40 + hasard() * 90, monte = `0 ${-h}px`;
        const envol = el.animate([{ translate: '0 0' }, { translate: monte }],
          { duration: 1600, delay: i * 45, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)', fill: 'forwards' });
        animsMagie.push(envol);
        envol.finished.then(() => {                // puis il flotte doucement
          if (!m.actif) return;
          animsMagie.push(el.animate([{ translate: monte }, { translate: `0 ${-h - 10}px` }],
            { duration: 1400 + hasard() * 900, direction: 'alternate', iterations: Infinity, easing: 'ease-in-out', fill: 'forwards' }));
        }).catch(() => {});
      });
    } else {
      m.actif = true;
      // Chaque clic : un élément pas encore déplacé monte, hésite, puis retombe de travers.
      const libres = elementsVisibles().filter((el) => !el.dataset.mgForce);
      const el = libres[Math.floor(hasard() * libres.length)];
      if (!el) return;
      el.dataset.mgForce = '1';
      const dx = (hasard() - 0.5) * 80, dy = 10 + hasard() * 25, r = (hasard() < 0.5 ? -1 : 1) * (4 + hasard() * 8);
      animsMagie.push(el.animate([
        { translate: '0 0', rotate: '0deg', easing: 'cubic-bezier(0.2, 0.8, 0.3, 1)' },
        { translate: '0 -90px', rotate: '-2deg', offset: 0.4, easing: 'ease-in-out' },
        { translate: '0 -100px', rotate: '2deg', offset: 0.62, easing: 'cubic-bezier(0.55, 0, 0.85, 0.35)' },
        { translate: `${dx}px ${dy}px`, rotate: `${r}deg`, offset: 0.92, easing: 'ease-out' },
        { translate: `${dx}px ${dy - 6}px`, rotate: `${r}deg` },
      ], { duration: 1900, fill: 'forwards' }));
    }
  };

  function fermerMagies() {
    if (!MAGIES.some((m) => m.actif) && fermer.hidden) return;
    animsMagie.forEach((a) => a.cancel()); animsMagie = [];
    document.querySelectorAll('[data-mg-force]').forEach((el) => delete el.dataset.mgForce);
    zoneMagie?.remove(); zoneMagie = null;
    MAGIES.forEach((m) => { m.actif = false; });
    fermer.hidden = true;
    annoncer('La page est revenue à sa place.', 'The page is back in place.');
    MAGIES.forEach((m) => { if (champ.value !== m.message) montrerMagie(m, false); });
  }
  fermer.addEventListener('click', fermerMagies);

  /* ---------- 9. Google Gravity et Floating Google ---------- */
  const GRAVITE = ['google gravity', 'gravity', 'gravite', 'la gravite', 'gravitation', 'chute libre'];
  const FLOTTANT = ['floating google', 'google floating', 'zero gravity', 'gravite zero', 'apesanteur', 'en apesanteur', 'floating'];

  const styleGV = document.createElement('style');
  styleGV.textContent = `
    .gv-zone { position: fixed; inset: 0; z-index: 64; cursor: grab; touch-action: none; }
    .gv-zone:active { cursor: grabbing; }
    .gv-fermer { all: unset; position: fixed; z-index: 66; top: calc(var(--barre-h, 3rem) + 0.5rem); right: 0.75rem;
      padding: 0.45rem 0.9rem; border-radius: 999px; background: #14161c; color: #fff; cursor: pointer;
      font: 700 0.9rem/1.2 "Trebuchet MS", sans-serif; box-shadow: 0 0.25rem 0.75rem rgb(0 0 0 / 0.3); }
    .gv-fermer:focus-visible { outline: 3px solid #4f8cff; outline-offset: 2px; }
    html.gv-actif, html.gv-actif body { overflow: hidden; }
    .gv-vide { background: none !important; border-color: transparent !important; box-shadow: none !important; }`;
  document.head.appendChild(styleGV);

  let matter = null, gravite = null;
  const chargerMatter = () => matter ??= new Promise((ok, ko) => {
    if (window.Matter) return ok(window.Matter);
    const sc = document.createElement('script');
    sc.src = new URL('vendor/matter-0.20.0.min.js', DOSSIER_SCRIPTS).href;
    sc.onload = () => ok(window.Matter);
    sc.onerror = () => { matter = null; ko(new Error('Matter.js introuvable')); };
    document.head.append(sc);
  });

  // Les morceaux : chaque titre, paragraphe, champ, bouton ou élément de liste tombe seul, comme sur Google.
  // Les cadres qui les contenaient (cartes, formulaire) s'effacent le temps de l'effet, sinon ils resteraient vides.
  const morceaux = (haut, bas) => {
    const visible = (el) => {
      const r = el.getBoundingClientRect(), st = getComputedStyle(el);
      return r.width * r.height >= 300 && r.width <= innerWidth * 0.96 && r.bottom > haut && r.top < bas
        && r.right > 0 && r.left < innerWidth && st.display !== 'inline' && st.visibility !== 'hidden'
        && !el.closest('[aria-hidden="true"], [hidden], [inert]');
    };
    const pieces = [];
    blocs.forEach((bloc) => bloc.querySelectorAll('h1,h2,h3,h4,p,li,label,input,select,textarea,button,img,svg,figure,blockquote,.tag,.bouton')
      .forEach((el) => {
        if (pieces.length >= 60 || pieces.some((c) => c.contains(el)) || !visible(el)) return;
        pieces.push(el);
      }));
    const cadres = new Set();
    pieces.forEach((el) => {
      for (let a = el.parentElement; a && !blocs.includes(a); a = a.parentElement) {
        const st = getComputedStyle(a);
        const fond = st.backgroundColor !== 'rgba(0, 0, 0, 0)' && st.backgroundColor !== 'transparent';
        if (fond || parseFloat(st.borderTopWidth) > 0 || st.boxShadow !== 'none') cadres.add(a);
      }
    });
    return { pieces, cadres: [...cadres] };
  };

  const lancerGravite = async (flottant) => {
    if (gravite || zerg || mondeEnvers || enMouvement) return;
    compter(flottant ? 'easter-egg-floating-google' : 'easter-egg-google-gravity', flottant ? 'Floating Google' : 'Google Gravity');
    if (mouvementReduit.matches) {
      annoncer(`${flottant ? 'Apesanteur !' : 'Gravité !'} (Animation désactivée : votre appareil demande moins de mouvements.)`,
               `${flottant ? 'Zero gravity!' : 'Gravity!'} (Animation skipped: your device asks for reduced motion.)`);
      return;
    }
    gravite = { chargement: true };
    let M;
    try { M = await chargerMatter(); } catch { gravite = null; return; }
    if (!gravite) return;                           // arrêté pendant le chargement

    const haut = document.querySelector('.barre-haut')?.getBoundingClientRect().bottom ?? 0;
    const bas = document.querySelector('.barre-bas')?.getBoundingClientRect().top ?? innerHeight;
    const L = document.documentElement.clientWidth;
    const engine = M.Engine.create();
    engine.gravity.y = flottant ? 0 : 1;

    const choix = morceaux(haut, bas);
    choix.cadres.forEach((c) => c.classList.add('gv-vide'));
    const pieces = choix.pieces.map((el) => {
      const r = el.getBoundingClientRect();
      const corps = M.Bodies.rectangle(r.left + r.width / 2, r.top + r.height / 2, r.width, r.height, {
        restitution: flottant ? 0.9 : 0.25, friction: flottant ? 0.01 : 0.4,
        frictionAir: flottant ? 0.004 : 0.01, chamfer: { radius: 4 },
      });
      if (flottant) {
        M.Body.setVelocity(corps, { x: (hasard() - 0.5) * 3, y: (hasard() - 0.5) * 3 });
        M.Body.setAngularVelocity(corps, (hasard() - 0.5) * 0.02);
      } else {                                      // une pichenette : les morceaux basculent en tombant
        M.Body.setVelocity(corps, { x: (hasard() - 0.5) * 4, y: -1 - hasard() * 3 });
        M.Body.setAngularVelocity(corps, (hasard() - 0.5) * 0.06);
      }
      el.style.transformOrigin = 'center';
      el.style.willChange = 'translate, rotate';
      return { el, corps, x0: corps.position.x, y0: corps.position.y };
    });

    const epaisseur = 200, H = bas - haut;          // sol, plafond et murs, juste hors de vue
    M.Composite.add(engine.world, [
      ...pieces.map((p) => p.corps),
      M.Bodies.rectangle(L / 2, bas + epaisseur / 2, L * 3, epaisseur, { isStatic: true }),
      M.Bodies.rectangle(L / 2, haut - epaisseur / 2, L * 3, epaisseur, { isStatic: true }),
      M.Bodies.rectangle(-epaisseur / 2, haut + H / 2, epaisseur, H * 3, { isStatic: true }),
      M.Bodies.rectangle(L + epaisseur / 2, haut + H / 2, epaisseur, H * 3, { isStatic: true }),
    ]);

    const zone = document.createElement('div');
    zone.className = 'gv-zone';
    zone.setAttribute('aria-hidden', 'true');
    const fermerGV = document.createElement('button');
    fermerGV.type = 'button';
    fermerGV.className = 'gv-fermer';
    fermerGV.textContent = ANGLAIS ? '× Put the page back' : '× Remettre la page';
    fermerGV.addEventListener('click', arreterGravite);
    document.body.append(zone, fermerGV);
    document.documentElement.classList.add('gv-actif');

    const souris = M.Mouse.create(zone);            // attraper, traîner et lancer les morceaux
    const prise = M.MouseConstraint.create(engine, { mouse: souris, constraint: { stiffness: 0.2, render: { visible: false } } });
    M.Composite.add(engine.world, prise);

    let raf, avant = performance.now();
    const pas = (t) => {
      M.Engine.update(engine, Math.min(1000 / 30, Math.max(1, t - avant))); avant = t;
      for (const p of pieces) {
        p.el.style.translate = `${(p.corps.position.x - p.x0).toFixed(1)}px ${(p.corps.position.y - p.y0).toFixed(1)}px`;
        p.el.style.rotate = `${p.corps.angle.toFixed(4)}rad`;
      }
      raf = requestAnimationFrame(pas);
    };
    raf = requestAnimationFrame(pas);
    gravite = { engine, pieces, cadres: choix.cadres, zone, fermerGV, souris, arreter: () => cancelAnimationFrame(raf) };
    fermerGV.focus({ preventScroll: true });
    annoncer(flottant ? 'Apesanteur ! Les morceaux de la page flottent ; attrapez-les et lancez-les. Échap pour tout remettre.'
                      : 'Gravité ! La page s’effondre ; attrapez les morceaux et lancez-les. Échap pour tout remettre.',
             flottant ? 'Zero gravity! The page floats apart; grab and throw the pieces. Press Escape to put it back.'
                      : 'Gravity! The page collapses; grab and throw the pieces. Press Escape to put it back.');
  };

  function arreterGravite() {
    if (!gravite) return;
    if (gravite.chargement) { gravite = null; return; }
    const { engine, pieces, cadres, zone, fermerGV, souris, arreter } = gravite;
    cadres.forEach((c) => c.classList.remove('gv-vide'));
    arreter();
    window.Matter.Mouse.clearSourceEvents?.(souris);
    window.Matter.Engine.clear(engine);
    pieces.forEach(({ el }) => { ['translate', 'rotate', 'transformOrigin', 'willChange'].forEach((p) => { el.style[p] = ''; }); });
    zone.remove(); fermerGV.remove();
    document.documentElement.classList.remove('gv-actif');
    gravite = null;
    champ.focus({ preventScroll: true });
    annoncer('La page est revenue en place.', 'The page is back in place.');
  }

  let derniereGravite = null;
  const verifierGravite = (message) => {
    const demande = GRAVITE.includes(message) || FLOTTANT.includes(message);
    if (demande && derniereGravite !== message) lancerGravite(FLOTTANT.includes(message));
    derniereGravite = demande ? message : null;
  };

  /* ---------- 10. Let it snow : neige, givre, stalactites ---------- */
  const NEIGE = ['let it snow', 'let it snow let it snow let it snow', 'neige', 'il neige', 'qu\'il neige', 'qu’il neige',
    'laisse neiger', 'laissez neiger', 'flocons'];

  const styleNG = document.createElement('style');
  styleNG.textContent = `
    .ng-canevas { position: fixed; left: 0; top: 0; pointer-events: none; }
    .ng-flocons { z-index: 67; }
    .ng-givre { z-index: 66; opacity: 0; transition: opacity 22s linear; }
    .ng-givre.ng-pris { opacity: 0.82; }
    .ng-calque { position: absolute; left: 0; top: 0; width: 0; height: 0; z-index: 59; pointer-events: none; }
    .ng-glace { position: absolute; overflow: visible; }
    .ng-stalactites { transform-origin: top; scale: 1 0; animation: ng-pousse var(--duree) ease-out var(--delai) forwards; }
    .ng-chapeau { transform-origin: bottom; scale: 1 0; animation: ng-pousse 4s ease-out var(--delai) forwards; }
    @keyframes ng-pousse { to { scale: 1 1; } }
    .ng-pointe { transform-box: fill-box; transform-origin: top; }
    .ng-debris { z-index: 67; }
    .ng-panneau { position: fixed; z-index: 68; top: calc(var(--barre-h, 3rem) + 0.5rem); right: 0.75rem; display: flex; gap: 0.5rem; }
    .ng-panneau button { all: unset; cursor: pointer; padding: 0.45rem 0.9rem; border-radius: 999px; background: #14161c; color: #fff;
      font: 700 0.9rem/1.2 "Trebuchet MS", sans-serif; box-shadow: 0 0.25rem 0.75rem rgb(0 0 0 / 0.3); }
    .ng-panneau button:first-child { background: #e8f4ff; color: #0c3b5e; }
    .ng-panneau button:focus-visible { outline: 3px solid #6fb7ff; outline-offset: 2px; }
    html.ng-actif { user-select: none; }
    @media (prefers-reduced-motion: reduce) {
      .ng-givre { transition: none; } .ng-stalactites, .ng-chapeau { animation: none; scale: 1 1; }
    }`;
  document.head.appendChild(styleNG);

  let neige = null;

  // Une rangée de stalactites (pointes de glace de longueurs variées), chacune dans son groupe : elle peut casser
  // et repousser seule (#361). Et une couche de neige en vagues.
  const svgStalactites = (largeur) => {
    let x = 2 + hasard() * 6, pointes = '', bas = 0;
    while (x < largeur - 6) {
      const l = 3 + hasard() * 6, h = 6 + hasard() ** 2 * 30;
      pointes += `<g class="ng-pointe"><path d="M${x.toFixed(1)} 0 L${(x + l / 2).toFixed(1)} ${h.toFixed(1)} L${(x + l).toFixed(1)} 0 Z" fill="url(#ng-glace)" stroke="#bfe3fb" stroke-width="0.6"/>`
        + `<path d="M${(x + l * 0.3).toFixed(1)} 1 L${(x + l * 0.45).toFixed(1)} ${(h * 0.7).toFixed(1)}" stroke="#fff" stroke-width="0.8" opacity="0.8"/></g>`;
      bas = Math.max(bas, h);
      x += l + hasard() * 12;
    }
    return { hauteur: Math.ceil(bas) + 2, svg: `<defs><linearGradient id="ng-glace" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#f4fbff" stop-opacity="0.95"/><stop offset="1" stop-color="#9fd3f5" stop-opacity="0.55"/></linearGradient></defs>${pointes}` };
  };
  const svgChapeau = (largeur) => {
    let d = `M0 10 `;
    for (let x = 0; x <= largeur; x += 10 + hasard() * 14) d += `Q${(x + 6).toFixed(1)} ${(1 + hasard() * 4).toFixed(1)} ${(x + 12).toFixed(1)} ${(4 + hasard() * 3).toFixed(1)} `;
    return `<path d="${d} L${largeur} 10 Z" fill="#fdfeff" stroke="#d9ecf8" stroke-width="0.8"/>`;
  };

  const poserGlace = (calque) => {
    // seulement les boutons de la barre de navigation (#361) : ailleurs, la glace tombait à côté des cadres
    const elements = [...document.querySelectorAll('.navigation-liste > li > :is(a, button)')]
      .filter((el) => el.getBoundingClientRect().width > 0 && getComputedStyle(el).visibility !== 'hidden');
    elements.forEach((el, i) => {
      const r = el.getBoundingClientRect(), x = r.left + scrollX, y = r.top + scrollY;
      const { hauteur, svg } = svgStalactites(r.width);
      const glace = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      glace.setAttribute('class', 'ng-glace ng-stalactites');
      glace.setAttribute('width', r.width); glace.setAttribute('height', hauteur);
      glace.style.cssText = `left:${x}px;top:${y + r.height - 1}px;--duree:${8 + hasard() * 8}s;--delai:${2 + i * 0.3 + hasard() * 3}s`;
      glace.innerHTML = svg;
      const chapeau = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      chapeau.setAttribute('class', 'ng-glace ng-chapeau');
      chapeau.setAttribute('width', r.width); chapeau.setAttribute('height', 10);
      chapeau.setAttribute('viewBox', `0 0 ${r.width} 10`);
      chapeau.style.cssText = `left:${x}px;top:${y - 8}px;--delai:${1 + hasard() * 4}s`;
      chapeau.innerHTML = svgChapeau(r.width);
      calque.append(glace, chapeau);
    });
  };

  const dessinerGivre = (cv) => {
    const ctx = cv.getContext('2d'), w = cv.width, h = cv.height;
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, w, h);
    const fond = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.2, w / 2, h / 2, Math.max(w, h) * 0.75);
    fond.addColorStop(0, 'rgba(232, 242, 250, 0.55)'); fond.addColorStop(1, 'rgba(240, 248, 255, 0.95)');
    ctx.fillStyle = fond; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < (w * h) / 900; i++) {   // grain du givre
      ctx.fillStyle = `rgba(255, 255, 255, ${hasard() * 0.5})`;
      ctx.fillRect(hasard() * w, hasard() * h, 1 + hasard() * 2, 1 + hasard() * 2);
    }
  };

  /* Givre qui se reforme (#361) : l'usure laissée par le doigt est gardée sur une grille grossière, qui se comble
     peu à peu, plus ou moins vite selon l'endroit (le givre regagne par plaques). Le givre intact reste à part :
     à chaque pas, on le redessine et on y perce l'usure restante, il retrouve donc exactement son épaisseur. */
  const MAILLE = 8, RAYON = 34, REPRISE = 12;    // px, px, secondes pour combler une trace
  const creerGivre = (cv, dpr) => {
    const intact = document.createElement('canvas'), masque = document.createElement('canvas');
    let l = 0, h = 0, usure, vitesse, image, use = false;
    const peindre = () => {
      const ctx = cv.getContext('2d');
      ctx.globalCompositeOperation = 'copy';
      ctx.drawImage(intact, 0, 0);
      if (!use) return;
      for (let i = 0; i < usure.length; i++) image.data[i * 4 + 3] = Math.min(1, usure[i]) * 255;
      masque.getContext('2d').putImageData(image, 0, 0);
      ctx.globalCompositeOperation = 'destination-out';
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(masque, 0, 0, l * MAILLE * dpr, h * MAILLE * dpr);
    };
    const preparer = () => {
      intact.width = cv.width; intact.height = cv.height;
      dessinerGivre(intact);
      l = masque.width = Math.ceil(cv.width / dpr / MAILLE); h = masque.height = Math.ceil(cv.height / dpr / MAILLE);
      usure = new Float32Array(l * h); vitesse = Float32Array.from(usure, () => 0.7 + hasard() * 0.6);
      image = new ImageData(l, h); use = false;
      peindre();
    };
    const essuyer = (x0, y0, x1, y1) => {        // tout le trajet entre deux points, sans trou
      const long2 = (x1 - x0) ** 2 + (y1 - y0) ** 2;
      const borne = (v, max) => Math.max(0, Math.min(max, v));
      const ca = borne(Math.floor((Math.min(x0, x1) - RAYON) / MAILLE), l), cb = borne(Math.ceil((Math.max(x0, x1) + RAYON) / MAILLE), l);
      const la = borne(Math.floor((Math.min(y0, y1) - RAYON) / MAILLE), h), lb = borne(Math.ceil((Math.max(y0, y1) + RAYON) / MAILLE), h);
      for (let j = la; j < lb; j++) for (let i = ca; i < cb; i++) {
        const x = (i + 0.5) * MAILLE, y = (j + 0.5) * MAILLE;
        const k = long2 ? borne(((x - x0) * (x1 - x0) + (y - y0) * (y1 - y0)) / long2, 1) : 0;
        const d = Math.hypot(x - x0 - k * (x1 - x0), y - y0 - k * (y1 - y0)) / RAYON;
        if (d < 1) usure[j * l + i] = Math.max(usure[j * l + i], Math.min(1.12, (1 - d) * 1.6));
      }
      use = true;
      peindre();
    };
    const combler = (dt) => {
      if (!use) return;
      use = false;
      for (let i = 0; i < usure.length; i++) if (usure[i] > 0) {
        usure[i] = Math.max(0, usure[i] - vitesse[i] * dt / REPRISE);
        use = true;
      }
      peindre();
    };
    preparer();
    return { preparer, essuyer, combler };
  };

  /* Stalactites cassées (#361) : elles tombent à pic, puis éclatent en bas de la fenêtre */
  const creerDebris = () => {
    let chutes = [], eclats = [];
    const triangle = (ctx, l, h) => { ctx.beginPath(); ctx.moveTo(-l / 2, -h / 2); ctx.lineTo(l / 2, -h / 2); ctx.lineTo(0, h / 2); ctx.closePath(); ctx.fill(); ctx.stroke(); };
    return {
      tomber: (r) => chutes.push({ x: r.left + r.width / 2, y: r.top + r.height / 2, l: Math.max(3, r.width), h: r.height, v: 0, a: 0, va: (hasard() - 0.5) * 0.8 }),
      dessiner: (ctx, dt) => {
        if (!chutes.length && !eclats.length) return false;
        const sol = document.querySelector('.barre-bas')?.getBoundingClientRect().top ?? innerHeight;   // le haut de la barre du bas
        ctx.lineWidth = 0.6; ctx.strokeStyle = '#bfe3fb';
        chutes = chutes.filter((c) => {
          c.v += 1900 * dt; c.y += c.v * dt; c.a += c.va * dt;
          if (c.y + c.h / 2 >= sol) {
            for (let i = 0, n = 26 + Math.round(c.h); i < n; i++) {
              const a = -Math.PI * (0.06 + hasard() * 0.88), v = 60 + hasard() * 330;
              eclats.push({ x: c.x, y: sol - 2, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0.8 + hasard() * 4.2, a: hasard() * 6.3, va: (hasard() - 0.5) * 18, vie: 0, fin: 0.7 + hasard() * 0.8 });
            }
            return false;
          }
          ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.a); ctx.fillStyle = 'rgba(214, 238, 252, 0.9)'; triangle(ctx, c.l, c.h); ctx.restore();
          return true;
        });
        eclats = eclats.filter((e) => {
          e.vie += dt; e.vy += 900 * dt; e.x += e.vx * dt; e.y += e.vy * dt; e.a += e.va * dt;
          if (e.y > sol - 1) { e.y = sol - 1; e.vy *= -0.3; e.vx *= 0.6; e.va *= 0.5; }
          if (e.vie >= e.fin) return false;
          ctx.save(); ctx.globalAlpha = 1 - (e.vie / e.fin) ** 2; ctx.translate(e.x, e.y); ctx.rotate(e.a);
          ctx.fillStyle = 'rgba(232, 246, 255, 0.95)'; triangle(ctx, e.t, e.t * 1.5); ctx.restore();
          return true;
        });
        return true;
      },
    };
  };

  const lancerNeige = () => {
    if (neige) return;
    compter('easter-egg-let-it-snow', 'Let it snow');
    const reduit = mouvementReduit.matches;
    const dpr = Math.min(2, devicePixelRatio || 1);
    const tailler = (cv) => {
      cv.width = innerWidth * dpr; cv.height = innerHeight * dpr;
      cv.style.width = `${innerWidth}px`; cv.style.height = `${innerHeight}px`;
    };
    const creerCanevas = (classe) => {
      const cv = document.createElement('canvas');
      cv.className = `ng-canevas ${classe}`;
      cv.setAttribute('aria-hidden', 'true');
      tailler(cv);
      document.body.append(cv);
      return cv;
    };
    const givre = creerCanevas('ng-givre');
    const couche = creerGivre(givre, dpr);
    const flocons = reduit ? null : creerCanevas('ng-flocons');
    const chute = reduit ? null : creerCanevas('ng-debris');
    const debris = creerDebris();

    const calque = document.createElement('div');
    calque.className = 'ng-calque';
    calque.setAttribute('aria-hidden', 'true');
    document.body.append(calque);
    poserGlace(calque);

    const panneau = document.createElement('div');
    panneau.className = 'ng-panneau';
    const degivrer = Object.assign(document.createElement('button'), { type: 'button', textContent: ANGLAIS ? 'Defrost' : 'Dégivrer' });
    const stop = Object.assign(document.createElement('button'), { type: 'button', textContent: ANGLAIS ? '× Stop the snow' : '× Arrêter la neige' });
    panneau.append(degivrer, stop);
    document.body.append(panneau);
    document.documentElement.classList.add('ng-actif');

    requestAnimationFrame(() => requestAnimationFrame(() => givre.classList.add('ng-pris')));   // le givre gagne l'écran peu à peu
    degivrer.addEventListener('click', () => {
      givre.style.transition = 'none'; givre.classList.remove('ng-pris'); couche.preparer();
      requestAnimationFrame(() => { givre.style.transition = ''; requestAnimationFrame(() => givre.classList.add('ng-pris')); });
    });
    stop.addEventListener('click', arreterNeige);

    // « Mon univers » : ni givre ni flocons sur la maison et son paysage (#361), quel que soit le défilement
    const scene = document.querySelector('.univers-scene');
    let trou = '';
    const epargner = () => {
      if (!scene) return;
      const r = scene.getBoundingClientRect(), L = innerWidth, H = innerHeight;
      const decoupe = r.bottom <= 0 || r.top >= H ? ''
        : `path(evenodd, "M0 0H${L}V${H}H0Z M${r.left.toFixed(1)} ${r.top.toFixed(1)}H${r.right.toFixed(1)}V${r.bottom.toFixed(1)}H${r.left.toFixed(1)}Z")`;
      if (decoupe === trou) return;
      trou = decoupe;
      [givre, flocons].forEach((cv) => { if (cv) cv.style.clipPath = trou; });
    };
    epargner();

    // Une stalactite touchée se casse, tombe, puis repousse doucement à la même place
    const casser = (x0, y0, x1, y1) => {
      const marge = 7, g = Math.min(x0, x1) - marge, d = Math.max(x0, x1) + marge, h = Math.min(y0, y1) - marge, b = Math.max(y0, y1) + marge;
      const touche = (r) => r.right >= g && r.left <= d && r.bottom >= h && r.top <= b;
      const aCasser = [];
      calque.querySelectorAll('.ng-stalactites').forEach((rangee) => {
        if (!touche(rangee.getBoundingClientRect())) return;
        rangee.querySelectorAll('.ng-pointe').forEach((pointe) => {
          const r = pointe.getBoundingClientRect();
          if (r.height < 3 || !touche(r)) return;
          const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 4));      // le long du trajet, pas dans tout son cadre
          for (let i = 0; i <= n; i++) {
            const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n;
            if (x >= r.left - marge && x <= r.right + marge && y >= r.top - marge && y <= r.bottom + marge) { aCasser.push([pointe, r]); return; }
          }
        });
      });
      aCasser.forEach(([pointe, r]) => {
        if (!reduit) debris.tomber(r);
        pointe.getAnimations().forEach((a) => a.cancel());
        pointe.animate([{ scale: '1 0' }, { scale: '1 1' }], { duration: 12000 + hasard() * 8000, delay: 2000 + hasard() * 2500, easing: 'ease-out', fill: 'backwards' });
      });
    };

    // Essuyer le givre : bouton de souris enfoncé, stylet, ou doigt qui glisse. Le doigt est suivi par
    // « touchmove » : il continue d'arriver quand la page défile, contrairement à « pointermove ».
    const fin = new AbortController(), ecoute = { passive: true, signal: fin.signal };
    const derniers = new Map();
    const passer = (id, x, y) => {
      const [x0, y0] = derniers.get(id) ?? [x, y];
      derniers.set(id, [x, y]);
      couche.essuyer(x0, y0, x, y);
      casser(x0, y0, x, y);
    };
    addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      if (!(e.buttons & 1)) { derniers.delete('souris'); return; }
      passer('souris', e.clientX, e.clientY);
    }, ecoute);
    const doigts = (e) => { for (const d of e.changedTouches) passer(d.identifier, d.clientX, d.clientY); };
    addEventListener('touchstart', doigts, ecoute);
    addEventListener('touchmove', doigts, ecoute);
    for (const nom of ['touchend', 'touchcancel']) addEventListener(nom, (e) => { for (const d of e.changedTouches) derniers.delete(d.identifier); }, ecoute);
    addEventListener('dragstart', (e) => e.preventDefault(), { signal: fin.signal });   // sinon, partir d'un lien l'emporterait au lieu d'essuyer
    addEventListener('scroll', epargner, ecoute);
    let largeur = innerWidth;
    addEventListener('resize', () => {
      [givre, flocons, chute].forEach((cv) => { if (cv) tailler(cv); });
      couche.preparer(); epargner();
      if (innerWidth !== largeur) { largeur = innerWidth; calque.replaceChildren(); poserGlace(calque); }   // la barre a changé de place
    }, ecoute);

    const liste = Array.from({ length: flocons ? Math.round(innerWidth / 8) : 0 }, () => ({
      x: hasard() * innerWidth, y: hasard() * innerHeight, r: 1 + hasard() * 3,
      v: 25 + hasard() * 55, phase: hasard() * 6.3, o: 0.5 + hasard() * 0.5,
    }));
    let raf = null, avant = performance.now(), reste = 0, sale = false;
    const tomber = (t) => {
      const ecart = Math.max(0, (t - avant) / 1000), dt = Math.min(0.05, ecart); avant = t;
      reste += Math.min(1, ecart);
      if (reste >= 0.12) { couche.combler(reste); reste = 0; }      // le givre regagne, huit fois par seconde
      epargner();
      if (flocons) {
        const ctx = flocons.getContext('2d');
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, innerWidth, innerHeight);
        for (const f of liste) {
          f.y += f.v * dt * (0.6 + f.r / 4); f.x += Math.sin(t / 900 + f.phase) * 12 * dt;
          if (f.y > innerHeight + 5) { f.y = -5; f.x = hasard() * innerWidth; }
          ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255, 255, 255, ${f.o})`; ctx.shadowColor = 'rgba(70, 115, 160, 0.85)'; ctx.shadowBlur = 3;
          ctx.fill();
        }
        const cd = chute.getContext('2d');
        cd.setTransform(dpr, 0, 0, dpr, 0, 0);
        if (sale) cd.clearRect(0, 0, innerWidth, innerHeight);
        sale = debris.dessiner(cd, dt);
      }
      raf = requestAnimationFrame(tomber);
    };
    raf = requestAnimationFrame(tomber);

    neige = { elements: [givre, flocons, chute, calque, panneau], arreter: () => { cancelAnimationFrame(raf); fin.abort(); } };
    annoncer('Il neige ! Le givre gagne l’écran : essuyez-le en glissant le doigt ou la souris, bouton enfoncé ; il se reforme peu à peu. « Dégivrer » le retire, Échap arrête la neige.',
             'Let it snow! Frost is creeping over the screen: wipe it by dragging your finger or the mouse with the button held; it slowly grows back. “Defrost” clears it, Escape stops the snow.');
  };

  function arreterNeige() {
    if (!neige) return;
    neige.arreter();
    neige.elements.forEach((el) => el?.remove());
    document.documentElement.classList.remove('ng-actif');
    neige = null;
    annoncer('La neige s’est arrêtée.', 'The snow has stopped.');
  }

  let derniereNeige = null;
  const verifierNeige = (message) => {
    const demande = NEIGE.includes(message);
    if (demande && derniereNeige !== message) lancerNeige();
    derniereNeige = demande ? message : null;
  };

  /* ---------- 11. 3615 TIERS : le message « 3615 tiers » ou « minitel » ---------- */
  let minuteurMinitel = null;
  const verifierMinitel = (message) => {
    clearTimeout(minuteurMinitel);
    if (!MINITEL.includes(message) || !document.querySelector('a[data-minitel]')) return;
    annoncer('Connexion au 3615 TIERS… le Minitel compose le numéro.', 'Dialling 3615 TIERS… the Minitel is connecting.');
    compter('easter-egg-minitel', '3615 TIERS : le portfolio sur Minitel');
    minuteurMinitel = setTimeout(allerAuMinitel, 1200);
  };

  // « 42 » apparaît après un temps de réflexion : la phrase reste lisible un instant.
  // Le minuteur part dès que la phrase est complète et n'est pas relancé par la frappe suivante.
  let minuteur42 = null;
  const contientQuestion = () => GRANDE_QUESTION.some((motif) => { motif.lastIndex = 0; return motif.test(champ.value); });
  const planifier42 = () => {
    if (minuteur42 || !contientQuestion()) return;
    minuteur42 = setTimeout(() => { minuteur42 = null; remplacer(); }, DELAI_42);
  };

  champ.addEventListener('input', () => {
    if (!deLance && !de.hidden && champ.value !== messageDe) montrerDe(false); // texte modifié ou effacé : le dé s'en va tout de suite
    MAGIES.forEach((m) => { if (!m.actif && !m.bouton.hidden && champ.value !== m.message) montrerMagie(m, false); });
    planifier42(); verifierTravers(); verifierAnimations();
  });
  champ.form?.addEventListener('submit', () => { clearTimeout(minuteur42); minuteur42 = null; remplacer(); }, true); // envoi immédiat : remplacé avant le départ
  champ.form?.addEventListener('reset', () => setTimeout(() => { verifierTravers(); verifierAnimations(); })); // après l'envoi, la page se redresse

  if (MODE_TEST) console.info('[contact-eggs] Prêt : essayez « askew », « do a barrel roll », « 67 », « stranger things », « zerg rush », « wicked », « grogu », « google gravity », « floating google », « fight aliens », « let it snow » ou « Grande Question sur la vie, l’Univers et le reste ».');
})();
