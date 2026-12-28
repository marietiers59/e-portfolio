/* =========================================================
   Mon univers (#173, #174) — maison de poupée en 3D CSS
   · Orientation (#367) : la maison ne bouge jamais d'elle-même ; le curseur, le stylet ou le doigt la font pivoter,
     y compris quand ils passent sur l'en-tête ou sortent de la fenêtre, et elle reste comme on l'a laissée.
   · Zoom « caméra » sur une pièce (écrans ≥ 40em) ; sur téléphone, la pièce vient en haut de l'écran
     et son cartel monte du bas.
   · Cartel : texte recopié depuis .piece-texte ; pastilles d'objets ⇄ liste du cartel.
   · Jeu des indices : 14 détails trahissent la maquette (trouvés gardés le temps de l'onglet).
   · Mouvement réduit : pas de suivi de la souris, changements de vue instantanés.
   · Grenier sous le toit, trois étages de 3 pièces, salle commune sur tout le rez-de-chaussée (11 pièces).
   · Carte de mes voyages (#179) : SVG chargé à la première ouverture, puis affiché dans un dialogue.
   · Chalet enneigé (#255), pendant la neige saisonnière seulement (html[data-saison="neige"], posé par
     tete.js) : vrai paysage de montagne, ciel étoilé la nuit (thème sombre), toit en lauzes enneigé,
     lampadaire à halo chaud. Sans table ni socle : les indices liés à la maquette ([data-maquette])
     sortent du jeu, qui compte ceux qui restent.
   · Easter egg saisonnier (#263) : de temps en temps, le traîneau du Père Noël passe dans le ciel,
     derrière le chalet et au-dessus du toit, suivi d'une traînée d'étoiles dorées.
   ========================================================= */
'use strict';

(() => {
  const racine = document.querySelector('[data-univers]');
  if (!racine) return;

  const anglais = document.documentElement.lang.toLowerCase().startsWith('en');
  const t = (fr, en) => (anglais ? en : fr);

  const scene = racine.querySelector('.univers-scene');
  const maison = racine.querySelector('.maison');
  const pieces = [...maison.querySelectorAll('.piece')];
  const cartel = racine.querySelector('.cartel');
  const contenu = cartel.querySelector('.cartel-contenu');
  const position = cartel.querySelector('.cartel-position');
  const message = racine.querySelector('.univers-message');
  // Maison 3D dans son paysage, toute l'année (#312) : le terrain suit la saison (html[data-saison] :
  // hiver, printemps, ete, automne) ; les temps forts s'y ajoutent (html[data-fete] : sapin, nuit-de-noel, berger,
  // paques, lampions). Sans saison (script de saison absent), la maquette sur table d'origine.
  const saison = document.documentElement.dataset.saison || '';
  const fete = document.documentElement.dataset.fete || '';
  const neige = saison !== '';                     // vrai pour toute saison : maquette 3D sans table
  const hiver = saison === 'hiver';
  const indices = [...maison.querySelectorAll('.indice')].filter((b) => !(neige && 'maquette' in b.dataset));
  const compteur = racine.querySelector('[data-trouves]');

  const reduit = window.matchMedia('(prefers-reduced-motion: reduce)');
  const large = window.matchMedia('(min-width: 40em)');

  /* ----- Mobilier des salles (#464), écrit par outils/salles/exporter.py -----
     [image, x, hauteur, largeur / hauteur, profondeur (0 devant, 1 au fond), téléphone : 1 = pareil, 0 = absent, -1 = seulement
     là, entre 0 et 1 = part gardée de l'image, coupée avant la porte].
     x : du mur gauche au bord gauche du meuble ; au grenier, depuis le milieu. En hauteurs d'étage. */
  // <mobilier>
  const MOBILIER = {
    atelier: [['fond', 0.0686, 0.8579, '656 / 513', 0.722, 0.779], ['avant', 0.3863, 0.6455, '280 / 386', 0.167, 1]],
    bibliotheque: [['fond', 0.0485, 0.898, '680 / 537', 0.83, 0.7454], ['avant', 0.4415, 0.5201, '263 / 311', 0.113, 1]],
    cabinet: [['fond', 0.0217, 0.8512, '671 / 509', 0.817, 0.7313], ['avant', 0.102, 0.4849, '318 / 290', 0.235, 1]],
    etabli: [['fond', 0.1873, 0.6823, '575 / 408', 0.668, 0.7652], ['avant', 0.097, 0.3344, '356 / 200', 0.235, 1]],
    grenier: [['gauche', -1.9264, 0.8629, '992 / 516', 0.333, 0], ['droite', 0.3294, 0.3997, '944 / 239', 0.333, 0], ['planning', -0.365, 0.2862, '186 / 276', 0.167, -1], ['ballon', -0.44, 0.1955, '167 / 167', 0.167, -1], ['panier', 0.2, 0.2127, '111 / 159', 0.167, -1], ['bouton', 0.37, 0.1151, '100 / 86', 0.167, -1]],
    jeux: [['fond', 0.0602, 0.8094, '660 / 484', 0.803, 0.747], ['avant', 0.2642, 0.3478, '387 / 208', 0.316, 1]],
    piste: [['fond', 0.0719, 0.6087, '627 / 364', 0.668, 0.8008], ['avant', 0.2943, 0.5936, '400 / 355', 0.208, 1]],
    projection: [['fond', 0.1873, 0.4849, '553 / 290', 0.722, 0.7957], ['avant', 0.0585, 0.6104, '487 / 365', 0.235, 1]],
    refuge: [['fond', 0.0318, 0.587, '663 / 351', 0.668, 0.8039], ['avant', 0.2809, 0.6054, '367 / 362', 0.235, 1]],
  };
  // </mobilier>

  /* ----- Images des pièces : data-image="../medias/univers/atelier.webp" ----- */
  pieces.forEach((li) => {
    const src = li.dataset.image;
    if (!src) return;
    li.style.setProperty('--image', `url("${src}")`);
    li.setAttribute('data-avec-image', '');
  });

  /* ----- Géométrie ----- */
  /** Position du coin haut gauche d'un élément dans le repère (non transformé) d'un ancêtre. */
  function decalage(el, ancetre) {
    let x = 0, y = 0;
    while (el && el !== ancetre) { x += el.offsetLeft; y += el.offsetTop; el = el.offsetParent; }
    return { x, y };
  }
  /* Écran large en saison (#293) : la scène va jusqu'aux bords de la page (--page-l), et la maison
     prend la largeur qui fait tenir tout le chalet, de la souche et du faîte enneigé au pied (#413), entre les deux barres
     fixes (au plus 64rem et 70 % de la scène, #301). */
  function ajusterChalet() {
    const racine = document.documentElement;
    racine.style.setProperty('--page-l', `${racine.clientWidth}px`);
    if (!neige || scene.clientWidth < 640) { maison.style.width = ''; delete maison.dataset.compact; return; }
    const barres = [...document.querySelectorAll('.barre')].reduce((t, e) => t + e.offsetHeight, 0) || 96;
    const dispo = window.innerHeight - barres - 44;             // un peu d'air en haut, une marge de neige au pied (#413)
    for (let i = 0; i < 2; i++) {                               // deux passes : la hauteur suit la largeur
      const haut = Math.min(...[maison, ...maison.querySelectorAll('.chalet-faite, .chalet-pente, .neige-manteau, .chalet-souche')]
        .filter((e) => e.offsetHeight).map((e) => e.getBoundingClientRect().top));
      const visible = maison.getBoundingClientRect().bottom - haut;
      const l = maison.offsetWidth;
      if (!visible || !l) return;
      const rem = parseFloat(getComputedStyle(racine).fontSize) || 16;
      // au plus 64rem, et 70 % de la scène : place pour le lampadaire et les sapins (#301)
      const cible = Math.max(20 * rem, Math.min(64 * rem, scene.clientWidth * 0.7, (l * dispo) / visible));
      if (Math.abs(cible - l) < 2) break;
      maison.style.width = `${cible.toFixed(0)}px`;
    }
    // petite maison (écran bas) : plaques plus discrètes, sans le badge « Image à venir »
    maison.toggleAttribute('data-compact', maison.offsetWidth < 34 * (parseFloat(getComputedStyle(racine).fontSize) || 16));
  }

  function mesurer(reprise = false) {
    if (!reprise) ajusterChalet();
    const largeur = maison.querySelector('.maison-pieces .piece').offsetWidth;   // une pièce d'étage (le grenier est plus large)
    // profondeur : la même part de la largeur de la maison, qu'il y ait 3 ou 4 salles par étage (#313)
    const etagesEl = maison.querySelector('.maison-pieces');
    const colonnes = getComputedStyle(etagesEl).gridTemplateColumns.split(' ').length;
    maison.style.setProperty('--p', `${(largeur * 0.32 * (colonnes > 1 ? colonnes / 3 : 1)).toFixed(1)}px`);
    // porte du fond (#336) : même taille dans toutes les pièces, bien plus haute que les fauteuils (#461)
    const etage = etagesEl.querySelector('.piece-bibliotheque') || etagesEl.querySelector('.piece');
    maison.style.setProperty('--etage-h', `${etage.offsetHeight}px`);            // échelle des meubles (#464)
    maison.style.setProperty('--porte-h', `${(etage.offsetHeight * (large.matches ? 0.84 : 0.75)).toFixed(1)}px`);
    const sellerie = etagesEl.querySelector('.piece-sellerie');          // hauteur du rez-de-chaussée, pour l'écurie (#313)
    if (sellerie) etagesEl.style.setProperty('--rdc', `${(etagesEl.offsetHeight - sellerie.offsetTop + parseFloat(getComputedStyle(sellerie).getPropertyValue('--cloison') || 0) / 2).toFixed(0)}px`);
    const grenier = maison.querySelector('.piece-grenier');           // grenier bas de plafond : moins profond
    if (grenier) grenier.style.setProperty('--p', `${Math.min(largeur * 0.32, grenier.offsetHeight * 0.45).toFixed(1)}px`);
    poserOeil();
    if (neige) {
      poserPentes();
      poserCombles();
      poserFenetres();
      poserSolEtDecor();
      poserConstellations();
      // neige et souche, enfin posées, comptent dans la hauteur : la largeur se règle une seconde fois (#413)
      const l = maison.offsetWidth;
      if (!reprise) { ajusterChalet(); if (Math.abs(maison.offsetWidth - l) > 1) mesurer(true); }
    }
  }

  /* ----- Chalet enneigé (#255) ----- */
  // Combles du grenier (#269, #271) : le grenier remplit le pignon ; ses rampants sont parallèles
  // au toit, juste dessous (écart minimal). Ils rejoignent les murs au « genou » (ou le plancher si
  // le toit descend plus bas). Les fermes sont redessinées à ces proportions.
  const hautDans = (e, parent) => {              // hauteur d'un élément dans un ancêtre, sans l'effet de la 3D
    let y = 0;
    for (; e && e !== parent; e = e.offsetParent) y += e.offsetTop;
    return y;
  };
  // L'œil (#385), sur grand écran : au milieu du plancher central, entre le 2e et le 3e étage, donc entre la salle de
  // projection, la salle de jeux, l'établi et le refuge. Curseur à cet endroit, la maison est droite, vue de face.
  const plancherCentral = () => {
    const haut = maison.querySelector('.piece-projection'), bas = maison.querySelector('.piece-etabli');
    return (hautDans(haut, scene) + haut.offsetHeight + hautDans(bas, scene)) / 2;
  };
  let oeilRepos = 0;                             // hauteur de l'œil dans la scène, maison au repos
  function poserOeil() {
    if (large.matches) scene.style.setProperty('--oeil-scene', `${plancherCentral().toFixed(1)}px`);
    else scene.style.removeProperty('--oeil-scene');
    oeilRepos = large.matches ? plancherCentral() : scene.offsetHeight * 0.45;   // 45 % : perspective-origin (CSS)
  }
  function poserCombles() {
    const g = maison.querySelector('.piece-grenier');
    if (!g) return;
    const l = g.offsetWidth, h = g.offsetHeight, demi = l / 2;
    const pente = Math.atan2(toit.offsetHeight, toit.offsetWidth / 2);            // pente du toit
    const genou = Math.min(h * 0.97, demi * Math.tan(pente));
    const long = genou / Math.sin(pente);
    g.style.setProperty('--rampant-a', `${(pente * 180 / Math.PI).toFixed(2)}deg`);
    g.style.setProperty('--rampant-l', `${long.toFixed(1)}px`);
    g.style.setProperty('--genou', `${genou.toFixed(1)}px`);
    toit.style.setProperty('--genou-toit', `${genou.toFixed(1)}px`);
    // Bout des rampants, à la hauteur du genou : quand le grenier est bas, ils s'arrêtent avant les murs.
    // L'ouverture du pignon et le mur du fond suivent leur tracé, puis un palier jusqu'au mur ; sinon un
    // jour s'ouvrait entre le toit et le plafond du grenier (#309).
    const bout = long * Math.cos(pente);
    g.style.setProperty('--genou-x', `${bout.toFixed(1)}px`);
    toit.style.setProperty('--genou-x', `${bout.toFixed(1)}px`);
    // Ferme (en % du grenier) : arbalétriers jusqu'au genou, entrait haut (combles aménagés), poinçon court
    const ky = (genou / h) * 100, kx = 50 - ((long * Math.cos(pente)) / l) * 100;
    const ey = ky * 0.34, ex = 50 - (50 - kx) * 0.34;
    const d = `M50 0L${kx.toFixed(1)} ${ky.toFixed(1)}M50 0L${(100 - kx).toFixed(1)} ${ky.toFixed(1)}`
      + `M${ex.toFixed(1)} ${ey.toFixed(1)}H${(100 - ex).toFixed(1)}M50 0V${ey.toFixed(1)}`;
    g.querySelectorAll('.chalet-ferme path').forEach((p) => p.setAttribute('d', d));
    g.style.setProperty('--lampe-y', `${((ey / 100) * h + 5).toFixed(1)}px`);             // la lampe suspendue arrive sous l'entrait (#384)
    // Œil-de-bœuf (#372) : sous l'entrait du fond, sans le toucher (#458), entre l'enseigne du faîte et le haut de la porte ; si la
    // porte monte jusqu'à l'entrait (téléphone), au-dessus de lui. L'enseigne
    // est devant, lui au fond : on compare leurs hauteurs à l'écran, maison de face.
    const enseigne = toit.querySelector('.toit-enseigne'), porte = g.querySelector('.porte-fond'), oeil = g.querySelector('.fenetre-oeil');
    if (!enseigne || !porte || !oeil) return;
    const css = getComputedStyle(scene), P = parseFloat(css.perspective) || 1400, z = parseFloat(g.style.getPropertyValue('--p')) || 60;
    const y0 = oeilRepos - maison.offsetTop - toit.offsetTop - hautDans(g, toit);
    const auFond = (y) => y0 + (y - y0) * (P + 0.88 * z) / P;                       // hauteur, au fond, cachée derrière y
    let haut = auFond(hautDans(enseigne, toit) + enseigne.offsetHeight - hautDans(g, toit)) + 3;
    let bas = h - porte.offsetHeight - 3;
    const entrait = (ey / 100) * h, ecart = 4.5;                                  // demi-épaisseur de la poutre (3 px), et un jour
    if (bas - entrait - ecart >= 18) haut = Math.max(haut, entrait + ecart);
    else bas = Math.min(bas, entrait - ecart);
    const d2 = Math.max(18, Math.min(bas - haut, porte.offsetHeight * 0.8));
    const centre = Math.max(haut + d2 / 2, Math.min(bas - d2 / 2, entrait));
    g.style.setProperty('--oeil', `${d2.toFixed(1)}px`);
    g.style.setProperty('--oeil-y', `${centre.toFixed(1)}px`);
  }

  /* Sol, paysage et sapins solidaires de la maison (#275) : un seul bloc qui tourne avec elle.
     · Sol de neige : plan horizontal au pied de la maison, de l'avant jusqu'au paysage, ombre au pied.
     · Paysage : décor vertical loin derrière la maison, agrandi pour compenser l'éloignement ; sa ligne
       de sol est à la hauteur du pied de la maison (vue d'en haut, elle paraît donc plus haute, au bout
       du sol de neige, comme vue d'un drone).
     · Sapins : quelques arbres plantés dans la neige autour du chalet. */
  let PERSPECTIVE = 1400;                       // = perspective de .univers-scene (2600 sur téléphone, #323), relue par poserSolEtDecor
  let mondeLoin = 230;                          // déplacement apparent du paysage par unité de sin(angle)
  let ligneToit = null;                         // silhouette du toit et des montagnes : place libre du ciel (#371)
  let montagnes = null;
  /* Profondeur du paysage (#411) : derrière la vallée, collines, montagnes et lointains sont sur des plans séparés.
     Quand la maison tourne, chacun glisse à l'écran d'autant moins qu'il est loin, et le ciel moins encore (#299) :
     les crêtes se croisent, le relief se creuse. Part du glissement de la vallée, d'avant en arrière. */
  const PLANS = { collines: 0.7, monts: 0.4, loin: 0.22 };
  const BANDES = { collines: [0.55, 0.78], monts: [0.2, 0.64], loin: [0.31, 0.45] };   // part utile de la hauteur de l'image
  let plansLoin = 0, finSol = 0, angleY = 0;
  function deplacerPlans() {
    const pente = Math.tan(angleY * Math.PI / 180);
    const f = PERSPECTIVE / (PERSPECTIVE + plansLoin);
    Object.entries(PLANS).forEach(([nom, part], i) => {
      const e = maison.querySelector(`.chalet-monts[data-plan="${nom}"]`)?.parentElement;   // la boîte glisse, l'image dedans n'est pas repeinte (#438)
      if (!e) return;
      // au-delà du bout du sol : aucun plan ne le coupe (sinon Chrome en perdait un morceau), agrandi d'autant
      const z = plansLoin + finSol + 6 * (i + 1), k = f * (PERSPECTIVE + z) / PERSPECTIVE;
      e.style.transform = `translate3d(${((z - part * plansLoin * k) * pente).toFixed(1)}px, 0, ${(-z).toFixed(0)}px) scale(${k.toFixed(4)})`;
    });
  }
  function poserSolEtDecor() {
    const sol = maison.querySelector('.chalet-sol');
    const decor = maison.querySelector('.chalet-decor');
    if (!sol || !decor) return;
    const p = parseFloat(maison.style.getPropertyValue('--p')) || 80;
    const L = maison.offsetWidth;
    PERSPECTIVE = parseFloat(getComputedStyle(scene).perspective) || 1400;
    const loin = Math.max(220, p * 3.2);                         // profondeur du paysage derrière la façade
    const f = PERSPECTIVE / (PERSPECTIVE + loin);                // réduction due à l'éloignement
    mondeLoin = loin * f;                                        // pour le glissement du ciel (#299)
    const large_ = scene.clientWidth >= 640;
    // téléphone : plans plus petits, la mémoire graphique y est comptée (#279)
    const hauteurVue = large_ ? Math.min(scene.clientHeight * 0.72, 736) : 400;
    let H = hauteurVue / f; const W = (scene.clientWidth * (large_ ? 1.7 : 2)) / f;     // large : ses bords restent cachés quand la maison tourne
    // Image (1600 × 640) en « cover » sur W × H, calée en bas ; le plan s'arrête à sa ligne de sol
    // (86 % de l'image), posée au pied de la maison : rien ne passe sous le sol de neige (#277)
    // agrandie pour couvrir la largeur, mais pas au point d'écraser le ciel (scène pleine largeur, #293) :
    // au-delà, l'image se répète sur les côtés, hors du champ ; entière en hauteur, sinon les montagnes
    // du fond se coupaient en ligne droite
    const k = Math.min(Math.max(W / 1600, H / 640), (H / 640) * 1.12), iw = 1600 * k, ih = 640 * k;
    H = Math.max(H, ih);
    const h = H - ih * 0.14;
    // la vallée seule : son plan commence à la cime de ses arbres (#411) ; sur téléphone, il porte aussi les collines
    const cime = large_ ? 0.59 : BANDES.collines[0], hv = ih * (0.86 - cime);
    decor.style.cssText = `width:${W.toFixed(0)}px;height:${hv.toFixed(0)}px;`
      + `left:${(scene.clientWidth / 2 - maison.offsetLeft - W / 2).toFixed(0)}px;`
      + `top:${(maison.offsetHeight - hv).toFixed(0)}px;transform:translateZ(${(-loin).toFixed(0)}px);`
      + `background-size:${iw.toFixed(0)}px ${ih.toFixed(0)}px;background-position:50% ${(-ih * cime).toFixed(0)}px;`
      + `background-repeat:${iw < W ? 'repeat-x' : 'no-repeat'}`;
    // Plans du fond (#411) : mêmes mesures, mais réduits à la bande visible de chaque chaîne (de sa crête au pied
    // caché par le plan de devant) et moins larges, puisqu'ils glissent moins : la mémoire graphique est comptée.
    const lPlan = W * 0.88;
    maison.querySelectorAll('.chalet-monts').forEach((e) => {
      const [haut, bas] = BANDES[e.dataset.plan], y0 = maison.offsetHeight - h + H - ih;
      e.style.cssText = `background-size:${iw.toFixed(0)}px ${ih.toFixed(0)}px;background-position:50% ${(-ih * haut).toFixed(0)}px;`
        + `background-repeat:${iw < lPlan ? 'repeat-x' : 'no-repeat'}`;
      e.parentElement.style.cssText = `width:${lPlan.toFixed(0)}px;height:${(ih * (bas - haut)).toFixed(0)}px;`
        + `left:${(scene.clientWidth / 2 - maison.offsetLeft - lPlan / 2).toFixed(0)}px;top:${(y0 + ih * haut).toFixed(0)}px;`
        + `transform-origin:50% ${(oeilRepos - maison.offsetTop - y0 - ih * haut).toFixed(0)}px`;   // l'œil : agrandi sans se décaler
    });
    plansLoin = loin; finSol = p;
    maison.style.setProperty('--vue-h', `${(ih * f).toFixed(0)}px`);   // le même paysage, dans l'œil-de-bœuf (#421)
    deplacerPlans();
    montagnes = { f, iw, ih, y0: maison.offsetTop + maison.offsetHeight - h + H - ih };
    // sol : de l'avant (devant = 1,6 p) jusqu'au pied du paysage
    const devant = p * 1.6, prof = devant + loin + p;
    const marge = large_ ? 1 : 0.6;
    // le sol couvre toute la largeur du paysage (#325) : sur les côtés, plus de ciel entre l'herbe et le décor ;
    // l'image du pré garde sa largeur (3 maisons) au centre, le reste est un fond d'herbe uni et opaque
    const lSol = Math.max(L * (1 + 2 * marge), W * 1.05), lPre = L * (1 + 2 * marge);
    sol.style.cssText = `width:${lSol.toFixed(0)}px;height:${prof.toFixed(0)}px;left:${(L / 2 - lSol / 2).toFixed(0)}px;--pre-l:${lPre.toFixed(0)}px;`
      + `transform:translateZ(${devant.toFixed(0)}px) rotateX(90deg);`
      + `--pied:${((devant + p / 2) / prof * 100).toFixed(1)}%;--pied-l:${(L / 3 / 2 * 1.15).toFixed(0)}px;--pied-p:${(p * 0.75).toFixed(0)}px`;
    // sapins : position en fractions de la largeur de la maison, profondeur en multiples de p
    // lampions (#310) : à la hauteur du plafond du rez-de-chaussée (haut de la salle commune), un peu
    // en avant des murs ; sur les flancs, toute la profondeur ; à l'arrière, retournés
    // sur téléphone, la sellerie passe sous la salle commune (#321) : les lampions vont au plafond du
    // rez-de-chaussée réel, en haut de la pièce la plus basse (#328)
    const commune = large.matches ? maison.querySelector('.maison-pieces .piece-large')
      : [...maison.querySelectorAll('.maison-pieces .piece')].reduce((a, b) => (b.offsetTop > a.offsetTop ? b : a), maison.querySelector('.maison-pieces .piece-large'));
    if (commune) {
      const y = commune.offsetTop - 2, l = maison.querySelector('.maison-pieces').offsetWidth;
      const vague = maison.querySelector('.chalet-lampions')?.offsetHeight * 120 / 140;   // dans l'image, une vague fait 120 sur 140
      maison.querySelectorAll('.chalet-lampions').forEach((g) => {
        const cote = g.className.match(/chalet-lampions-(\w+)/)[1];
        g.style.top = `${y.toFixed(0)}px`;
        if (cote === 'avant' || cote === 'arriere') {
          g.style.left = '-14px';
          g.style.width = `${(l + 28).toFixed(0)}px`;
          g.style.transform = cote === 'avant' ? 'translateZ(6px)' : `translateZ(${(-p - 6).toFixed(0)}px) rotateY(180deg)`;
        } else {
          g.style.width = `${(p + 12).toFixed(0)}px`;
          g.style.left = cote === 'g' ? '-6px' : `${(l + 6).toFixed(0)}px`;
          g.style.transformOrigin = '0 0';
          g.style.transform = 'translateZ(6px) rotateY(90deg)';
        }
        // un nombre entier de vagues : le fil finit sur une attache, aucun lampion n'est coupé (#426)
        const large_ = parseFloat(g.style.width), n = Math.max(1, Math.round(large_ / vague));
        g.style.backgroundSize = `${(large_ / n * LAMPIONS).toFixed(2)}px 100%`;
        if (cote === 'avant') g.dataset.vagues = n;
      });
    }
    // … et la guirlande continue, de vague en vague, des coins de la façade jusqu'au lampadaire à droite (#312) et au
    // premier arbre à gauche (#426) : même fil, mêmes lampions, dans la suite des couleurs
    const facade = maison.querySelector('.chalet-lampions-avant');
    if (facade && commune) {
      const boite = maison.querySelector('.maison-pieces'), haut = facade.offsetHeight, e = haut / 140;
      const y0 = boite.offsetTop + facade.offsetTop + 10 * e, g = boite.offsetLeft - 14, d = boite.offsetLeft + boite.offsetWidth + 14;
      const tendre = (lien, a, b, premier, versGauche, garnie = true) => {       // a, b : [x, y, z], de gauche à droite ; premier : couleur du 1er lampion depuis la façade
        const w = Math.hypot(b[0] - a[0], b[2] - a[2]), n = garnie ? Math.max(1, Math.round(w / (120 * e))) : 1, pas = w / n;
        if (!lien || w < 20) { lien?.replaceChildren(); return; }
        const sommet = Math.min(a[1], b[1]) - 4, fond = Math.max(a[1], b[1]) + 140 * e;
        let svg = '', lampions = '';
        for (let i = 0; i < n; i++) {
          const x = i * pas, ya = a[1] - sommet + (b[1] - a[1]) * i / n, yb = a[1] - sommet + (b[1] - a[1]) * (i + 1) / n, rang = versGauche ? premier - (n - 1 - i) : premier + i;
          svg += `<path d="M${x.toFixed(1)} ${ya.toFixed(1)}Q${(x + pas / 2).toFixed(1)} ${((ya + yb) / 2 + 52 * e).toFixed(1)} ${(x + pas).toFixed(1)} ${yb.toFixed(1)}" stroke="hsl(30 20% 22%)" stroke-width="${(1.6 * e).toFixed(2)}" fill="none"/>`;
          // le lampion : la même image que sur la façade, réduite à lui (de 37 à 140 en hauteur, 80 de large)
          if (garnie) lampions += `<span class="lampion" style="left:${(x + pas / 2 - 40 * e).toFixed(1)}px;top:${((ya + yb) / 2 + 27 * e).toFixed(1)}px;width:${(80 * e).toFixed(1)}px;height:${(103 * e).toFixed(1)}px;`
            + `--taille:${(LAMPIONS * 120 * e).toFixed(1)}px ${(140 * e).toFixed(1)}px;--place:${(-((((rang % LAMPIONS) + LAMPIONS) % LAMPIONS) * 120 + 20) * e).toFixed(1)}px ${(-37 * e).toFixed(1)}px"></span>`;
        }
        lien.innerHTML = `<svg width="${w.toFixed(0)}" height="${(fond - sommet).toFixed(0)}" aria-hidden="true" focusable="false">${svg}</svg>${lampions}`;
        lien.style.cssText = `left:${a[0].toFixed(1)}px;top:${sommet.toFixed(1)}px;width:${w.toFixed(0)}px;height:${(fond - sommet).toFixed(0)}px;transform-origin:0 0;`
          + `transform:translateZ(${a[2].toFixed(1)}px) rotateY(${(Math.atan2(a[2] - b[2], b[0] - a[0]) * 180 / Math.PI).toFixed(2)}deg)`;
      };
      const lampe = maison.querySelector('.chalet-lampe'), arbre = maison.querySelector('.chalet-sapin[data-premier]');
      // téléphone : la maison touche presque les bords, la guirlande reste sur la façade
      if (lampe && large.matches) tendre(maison.querySelector('.chalet-guirlande-lampe'), [d, y0, 6], [lampe.offsetLeft + lampe.offsetWidth / 2, lampe.offsetTop + lampe.offsetHeight * (76 / 280), 6], Number(facade.dataset.vagues), false);
      if (arbre && large.matches) {
        // d'abord un brin de fil nu, de la façade au bord du feuillage, qui avance jusqu'à l'arbre ; puis la guirlande, posée devant
        // lui : tendue en biais, elle passerait derrière le feuillage
        const [fx, fz, fh] = arbre.dataset.place.split(' ').map(Number), h = L * fh, sol = maison.offsetHeight, z = p * fz + 3;
        const bord = [Math.min(L * fx + h * 0.4, g), sol - h * 0.8, z];
        tendre(maison.querySelector('.chalet-guirlande-arbre'), bord, [g, y0, 6], 0, true, false);
        tendre(maison.querySelector('.chalet-guirlande-feuillage'), [L * fx - h * 0.32, sol - h * 0.74, z], bord, -1, true);
      }
    }
    // conifères : image 144 × 240 ; arbres à feuilles caduques : 240 × 240 (#312) ;
    // lapins 120 × 90, poules 220 × 130, œufs 140 × 80, citrouilles 240 × 224 (la grosse) et 180 × 236 (la pile)
    const PROPORTIONS = { grosse: 240 / 224, pile: 180 / 236, lapin: 4 / 3, poule: 22 / 13, oeufs: 7 / 4, joncs: 1 };
    const CADUCS = ['erable', 'pommier', 'cerisier'];
    maison.querySelectorAll('.chalet-sapin, .chalet-bete').forEach((a) => {
      let fx, fz, fh;
      if (a.dataset.sol) {                                        // placé sur l'image du sol : u, v → largeurs, profondeur (#312)
        const [u, v, hh] = a.dataset.sol.split(' ').map(Number);
        fx = u * (1 + 2 * marge) - marge; fz = (devant - (1 - v) * prof) / p; fh = hh;
      } else [fx, fz, fh] = a.dataset.place.split(' ').map(Number);
      const sorte = Object.keys(PROPORTIONS).find((k) => k === a.dataset.variante || a.classList.contains(`chalet-${k}`));
      const h = L * fh, w = h * (sorte ? PROPORTIONS[sorte] : CADUCS.includes(a.dataset.essence) ? 1 : 0.6);
      a.style.height = `${h.toFixed(0)}px`;
      a.style.width = `${w.toFixed(0)}px`;
      a.style.left = `${(L * fx - w / 2).toFixed(0)}px`;
      a.style.transform = `translateZ(${(p * fz).toFixed(0)}px)`;
    });
  }

  // Pentes du toit : angle et longueur du pignon, pour y poser les lauzes et la neige
  const toit = maison.querySelector('.maison-toit');
  // Fenêtres vues du dehors (#372) : à la même hauteur que dedans, sur le flanc de la maison
  function poserFenetres() {
    maison.querySelectorAll('.fenetre-dehors').forEach((e) => {
      const piece = maison.querySelector(`.piece-${e.dataset.salle}`);
      e.style.top = `${(piece.offsetTop + piece.offsetHeight * 0.2).toFixed(1)}px`;
      e.style.height = `${(piece.offsetHeight * 0.5).toFixed(1)}px`;
    });
  }
  function poserPentes() {
    const l = toit.offsetWidth / 2, h = toit.offsetHeight;
    toit.style.setProperty('--pente-angle', `${(Math.atan2(h, l) * 180 / Math.PI).toFixed(2)}deg`);
    toit.style.setProperty('--pente-long', `${Math.hypot(l, h).toFixed(1)}px`);
    poserNeigeEtSouche(l, h);
  }

  /* Neige du toit (#369) : un seul manteau, lisse et continu d'un égout à l'autre. Avant, chaque pente avait sa
     bande de neige : elles se croisaient au faîte, sous un ovale qui cachait mal la cassure.
     Repère : l'origine est au faîte, y vers le bas ; la ligne de toit est y = m·|x|.
     · « manteau » : la tranche vue de face, arrondie au faîte (hyperbole), en un seul tracé ;
     · « pans », « crête » et « bords » : la même épaisseur, qui part en profondeur derrière lui. */
  function poserNeigeEtSouche(l, h) {
    const regle = document.createElement('span');
    regle.style.cssText = 'position:absolute;visibility:hidden';
    toit.append(regle);
    const longueur = (v) => { regle.style.width = v; return regle.offsetWidth; };
    const E = longueur('var(--pente-e)'), T = longueur('calc(var(--rive, var(--pente-e)) * 1.3)');
    regle.remove();
    if (!l || !h) return;
    const a = Math.atan2(h, l), m = h / l, c = Math.cos(a), neigeux = document.documentElement.dataset.saison === 'hiver';
    const rayon = 0.42 * T / Math.sin(a), haut = (0.5 * E + T) / c;             // rayon de l'arrondi ; épaisseur, à la verticale
    const crete = neigeux ? m * rayon - haut : -E / c;                          // point le plus haut du toit

    // Souche : elle s'arrête sur la ligne de toit, coupée dans la pente ; plus rien dans les combles (#368)
    const souche = toit.querySelector('.chalet-souche');
    if (souche) {
      const etroit = !large.matches, x0 = etroit ? 0.13 : 0.1, x1 = 0.02;        // écart au faîte, en part de la largeur
      const sommet = crete - h * 0.2, bas = m * x0 * 2 * l, pied = m * x1 * 2 * l;
      souche.style.cssText = `left:${(50 - x0 * 100).toFixed(1)}%;width:${((x0 - x1) * 100).toFixed(1)}%;top:${sommet.toFixed(1)}px;height:${(bas - sommet).toFixed(1)}px;`
        + `clip-path:polygon(0 0, 100% 0, 100% ${(pied - sommet).toFixed(1)}px, 0 100%)`;
    }
    const bout = (1.1 * Math.hypot(l, h) + 6) * c;                              // demi-largeur, à l'égout
    ligneToit = { m, haut, crete, bout, h };
    const manteau = toit.querySelector('.neige-manteau');
    if (!manteau) return;
    const bosses = (x) => 0.035 * T * (Math.sin(x / (T * 1.7) + 0.6) + 0.7 * Math.sin(x / (T * 0.93) + 2.1)) * Math.min(1, Math.abs(x) / (rayon * 2));
    const dessus = (x) => m * Math.hypot(x, rayon) - haut + bosses(x);
    const dessous = (x) => m * Math.abs(x) - 0.5 * E / c;
    const xb = bout - T * 0.55, marge = 4, y0 = crete - marge, y1 = dessous(bout) + marge;
    const P = (x, y) => `${(x + bout + marge).toFixed(1)} ${(y - y0).toFixed(1)}`;
    let d = `M${P(-bout, dessous(bout))}Q${P(-bout - 2, dessus(-bout))} ${P(-xb, dessus(-xb))}`;
    const pas = 5;
    for (let x = -xb + pas; x < xb; x += pas) d += `L${P(x, dessus(x))}`;
    d += `L${P(xb, dessus(xb))}Q${P(bout + 2, dessus(bout))} ${P(bout, dessous(bout))}L${P(0, dessous(0))}Z`;
    const L = 2 * (bout + marge), H = y1 - y0;
    // l'ombre du dessous suit la pente : même tracé, abaissé et découpé par le manteau
    let creux = `M${P(-bout, dessous(bout) + 9)}`;
    for (let x = -bout; x <= bout; x += pas) creux += `L${P(x, m * Math.hypot(x, rayon * 0.6) - 0.5 * E / c - m * rayon * 0.6 - 0.02 * T)}`;
    creux += `L${P(bout, dessous(bout) + 9)}L${P(0, 9)}Z`;
    manteau.style.cssText = `left:${(l - bout - marge).toFixed(1)}px;top:${y0.toFixed(1)}px;width:${L.toFixed(1)}px;height:${H.toFixed(1)}px`;
    manteau.innerHTML = `<svg width="100%" height="100%" viewBox="0 0 ${L.toFixed(1)} ${H.toFixed(1)}" focusable="false">
      <defs><clipPath id="neige-decoupe"><path d="${d}"/></clipPath><filter id="neige-flou" x="-5%" y="-20%" width="110%" height="140%"><feGaussianBlur stdDeviation="${(T * 0.17).toFixed(1)}"/></filter></defs>
      <path class="neige-corps" d="${d}"/><g clip-path="url(#neige-decoupe)"><path class="neige-creux" d="${creux}" filter="url(#neige-flou)"/></g></svg>`;
    // derrière : crête plate de la largeur de l'arrondi, deux pans, et leur tranche à l'égout
    const yc = 1.45 * m * rayon - haut, fin = bout - T * 0.3, yf = yc + m * (fin - rayon);
    const pose = (sel, w, transform, hh) => {
      const e = toit.querySelector(sel);
      e.style.width = `${w.toFixed(1)}px`; if (hh) e.style.height = `${hh.toFixed(1)}px`;
      e.style.transform = transform;
    };
    const av = 'var(--avancee, 0px)', deg = a * 180 / Math.PI;
    pose('.neige-crete', 2 * rayon + 2, `translate3d(${(-rayon - 1).toFixed(1)}px, ${yc.toFixed(1)}px, ${av}) rotateX(-90deg)`);
    pose('.neige-pan-d', (fin - rayon) / c + 1, `translate3d(${rayon.toFixed(1)}px, ${yc.toFixed(1)}px, ${av}) rotateZ(${deg.toFixed(2)}deg) rotateX(-90deg)`);
    pose('.neige-pan-g', (fin - rayon) / c + 1, `translate3d(${(-rayon).toFixed(1)}px, ${yc.toFixed(1)}px, ${av}) rotateZ(${(180 - deg).toFixed(2)}deg) rotateX(-90deg)`);
    const tranche = Math.max(2, m * fin - 0.9 * E / c - yf);
    for (const [sel, x] of [['.neige-bord-d', fin], ['.neige-bord-g', -fin]]) {
      toit.querySelector(sel).style.cssText = `height:${tranche.toFixed(1)}px;transform:translate3d(${x.toFixed(1)}px, ${yf.toFixed(1)}px, ${av}) rotateY(90deg)`;
    }
  }

  // Ciel étoilé : des points, presque tous minuscules et pâles, quelques-uns plus vifs.
  // Un motif de 600 px répété en arrière-plan de la scène, et non un canevas de toute sa hauteur :
  // sur téléphone, la scène dépasse 5 000 px en haute densité, au-delà de ce que la carte
  // graphique accepte, et la maison 3D clignotait (#259). Tirage fixe : même ciel à chaque visite.
  function motifEtoiles() {
    const cote = 600, dpr = 2;
    const toile = document.createElement('canvas');
    toile.width = toile.height = cote * dpr;
    const ctx = toile.getContext('2d');
    ctx.scale(dpr, dpr);
    let n = 20261220;
    const hasard = () => { n = (n * 1664525 + 1013904223) >>> 0; return n / 4294967296; };
    for (let i = 0; i < (cote * cote) / 1000; i++) {
      const x = hasard() * cote, y = hasard() * cote;
      const u = hasard();
      const r = 0.3 + 0.95 * u ** 9;                  // rayon en pixels CSS : des points
      const a = Math.min(1, 0.12 + 0.88 * hasard() ** 3 * (0.5 + u));
      const chaude = hasard() < 0.22;
      ctx.fillStyle = `hsl(${chaude ? 40 : 215} ${chaude ? 70 : 45}% ${chaude ? 88 : 94}% / ${a.toFixed(3)})`;
      ctx.shadowColor = ctx.fillStyle;
      ctx.shadowBlur = r > 0.9 ? 2.5 : 0;
      for (const dx of [0, -cote, cote]) {           // raccord des bords du motif
        for (const dy of [0, -cote, cote]) {
          if (x + dx < -3 || x + dx > cote + 3 || y + dy < -3 || y + dy > cote + 3) continue;
          ctx.beginPath(); ctx.arc(x + dx, y + dy, r, 0, Math.PI * 2); ctx.fill();
        }
      }
    }
    return toile.toDataURL('image/png');
  }

  /* Constellations reconnaissables (#287), d'après les vraies positions des étoiles : ascension droite
     (heures), déclinaison (degrés), magnitude, et couleur pour les plus typées. Un seul calque, non
     répété (deux Grandes Ourses trahiraient le motif), qui suit le décalage « drone » des étoiles. */
  const CONSTELLATIONS = [
    { nom: 'grande-ourse', etoiles: [[11.062, 61.75, 1.8], [11.031, 56.38, 2.4], [11.897, 53.69, 2.4], [12.257, 57.03, 3.3],
      [12.9, 55.96, 1.8], [13.399, 54.93, 2.2], [13.42, 54.99, 4], [13.792, 49.31, 1.9]] },
    { nom: 'cassiopee', etoiles: [[0.153, 59.15, 2.3], [0.675, 56.54, 2.2], [0.945, 60.72, 2.4], [1.43, 60.24, 2.7], [1.907, 63.67, 3.4]] },
    { nom: 'orion', etoiles: [[5.919, 7.41, 0.5, 'hsl(24 95% 70%)'], [5.419, 6.35, 1.6], [5.679, -1.94, 1.8], [5.603, -1.2, 1.7],
      [5.533, -0.3, 2.2], [5.796, -9.67, 2.1], [5.242, -8.2, 0.1, 'hsl(212 90% 90%)'], [5.585, 9.93, 3.4],
      [5.59, -5.39, 4.2, 'hsl(330 50% 82%)', 2.2], [5.59, -4.84, 4.6], [5.59, -5.9, 4.6]] },
    { nom: 'pleiades', etoiles: [[3.791, 24.1, 2.9], [3.82, 24.05, 3.6], [3.748, 24.11, 3.7], [3.763, 24.37, 3.9],
      [3.772, 23.95, 4.2], [3.753, 24.47, 4.3], [3.82, 24.14, 5]], voile: 1 },
    // printemps, été, automne (#448)
    { nom: 'lion', etoiles: [[10.139, 11.97, 1.4, 'hsl(212 80% 92%)'], [10.122, 16.76, 3.5], [10.333, 19.84, 2], [10.278, 23.42, 3.4], [9.879, 26.01, 3.9],
      [9.764, 23.77, 3], [11.235, 20.52, 2.6], [11.237, 15.43, 3.3], [11.818, 14.57, 2.1]] },
    { nom: 'cygne', etoiles: [[20.69, 45.28, 1.25], [20.37, 40.26, 2.2], [20.77, 33.97, 2.5], [19.75, 45.13, 2.9], [19.512, 27.96, 3.1, 'hsl(36 90% 76%)'],
      [19.938, 35.08, 3.9], [21.216, 30.23, 3.2], [19.285, 53.37, 3.8], [19.495, 51.73, 3.8]] },
    { nom: 'lyre', etoiles: [[18.616, 38.78, 0, 'hsl(212 90% 90%)'], [18.746, 37.61, 4.3], [18.908, 36.9, 4.3], [18.982, 32.69, 3.2], [18.835, 33.36, 3.5], [18.739, 39.67, 4.6]] },
    { nom: 'pegase', etoiles: [[23.079, 15.21, 2.5], [23.063, 28.08, 2.4, 'hsl(28 90% 76%)'], [0.22, 15.18, 2.8], [0.14, 29.09, 2.1], [21.736, 9.88, 2.4],
      [22.691, 10.83, 3.4], [22.17, 6.2, 3.5], [22.717, 30.22, 2.9]] },
  ];
  /* Place des constellations (#371) : chacune entière, dans le ciel laissé libre par le toit, les montagnes et
     la barre du haut. Avant, leur place était fixe : la montagne coupait Orion et le bord du haut la Grande
     Ourse. Chaque figure prend la plus grande taille qui tienne, au plus près de l'endroit préféré. */
  const CRETES = [23, 22, 22, 22, 22, 23, 24, 25, 25, 26, 25, 26, 26, 26, 27, 29, 30, 31, 32, 34, 35, 36, 37, 38, 39, 39, 37, 35, 34, 33, 32, 32,
    32, 32, 33, 34, 32, 29, 27, 25, 24];         // ligne de crête de paysage-hiver-nuit.webp, en % de sa hauteur, de gauche à droite
  /* Vrai ciel du 25 décembre à 20 h, vu du nord de la France en regardant vers l'est (#371) : la Grande Ourse
     est basse au nord-nord-est (à gauche), Orion se lève à l'est-sud-est (à droite), les Pléiades au-dessus de lui,
     Cassiopée très haut à gauche. Inclinaison de chaque figure et taille relative sont calculées pour cette heure ;
     seules les distances entre elles sont resserrées, un demi-tour d'horizon ne tenant pas dans l'image. */
  /* Les autres saisons ont leur propre ciel (#448), au même endroit : 15 avril à 22 h (Lion au sud-est, Grande Ourse
     très haut), 21 juin à 23 h (Cygne et Lyre à l'est, Cassiopée basse au nord), 31 octobre à 20 h (Pégase au sud-est). */
  const LATITUDE = 50.4;
  const { heure: HEURE_SIDERALE, gauche: AGAUCHE, droite: ADROITE, hautGauche: HAUT_GAUCHE, hautDroite: HAUT_DROITE } = {
    hiver: { heure: 1.55, gauche: 'grande-ourse', droite: 'orion', hautGauche: 'cassiopee', hautDroite: 'pleiades' },
    printemps: { heure: 9.75, gauche: 'grande-ourse', droite: 'lion' },
    ete: { heure: 15.1, gauche: 'cassiopee', droite: 'cygne', hautDroite: 'lyre' },
    automne: { heure: 21.7, gauche: 'grande-ourse', droite: 'pegase', hautGauche: 'cassiopee' },
  }[saison] ?? { heure: 1.55, gauche: 'grande-ourse', droite: 'orion' };
  const PREFERES = {                             // abscisse, en part de la largeur : écran large / téléphone
    large: { [AGAUCHE]: 0.16, [ADROITE]: 0.84, [HAUT_GAUCHE]: 0.04, [HAUT_DROITE]: 0.9 },
    etroit: { [AGAUCHE]: 0.14, [ADROITE]: 0.86, [HAUT_GAUCHE]: 0.12, [HAUT_DROITE]: 0.92 },
  };
  function figure(c) {                           // étoiles en degrés autour du centre de leur cadre, telles qu'on les voit à cette heure
    const rad = Math.PI / 180, zoom = c.voile ? 2.2 : 1;                          // les Pléiades, minuscules, un peu agrandies
    const [cl, sl] = [Math.cos(LATITUDE * rad), Math.sin(LATITUDE * rad)];
    const dirs = c.etoiles.map(([ra, de]) => {                                    // direction : est, nord, zénith
      const H = (HEURE_SIDERALE - ra) * 15 * rad, d = de * rad;
      return [-Math.cos(d) * Math.sin(H), Math.sin(d) * cl - Math.cos(d) * Math.cos(H) * sl, Math.sin(d) * sl + Math.cos(d) * Math.cos(H) * cl];
    });
    const somme = [0, 1, 2].map((i) => dirs.reduce((s, v) => s + v[i], 0)), norme = Math.hypot(...somme);
    const [E, N, Z] = somme.map((v) => v / norme), plan = Math.hypot(E, N);
    const droite = [N / plan, -E / plan, 0], haut = [-Z * E / plan, -Z * N / plan, plan];   // axes de l'image, face à la figure
    const vers = (v, axe) => (v[0] * axe[0] + v[1] * axe[1] + v[2] * axe[2]) / rad * zoom;
    const pts = dirs.map((v) => [vers(v, droite), -vers(v, haut)]);
    const bornes = [0, 1].map((i) => [Math.min(...pts.map((p) => p[i])), Math.max(...pts.map((p) => p[i]))]);
    const [mx, my] = bornes.map(([u, v]) => (u + v) / 2);
    return { pts: pts.map(([x, y]) => [x - mx, y - my]), l: (bornes[0][1] - bornes[0][0]) / 2, h: (bornes[1][1] - bornes[1][0]) / 2 };
  }
  function placerCiel(W, large_) {
    const { m, haut, crete, bout, h } = ligneToit;
    const cx = maison.offsetLeft + maison.offsetWidth / 2, faite = maison.offsetTop + toit.offsetTop;
    const oy = oeilRepos;                         // œil, maison au repos (#385)
    // haut du ciel visible quand la maison est cadrée entre les deux barres (elles prennent 110 px environ)
    const jeu = (innerHeight - 110 - (maison.offsetHeight - toit.offsetTop - crete)) / 2;
    const plafond = large_ ? Math.max(12, faite + crete - jeu + 12) : 14;
    const bas = (x) => {                                                         // première chose sous le ciel, à cette abscisse
      const d = Math.abs(x - cx) / 1.06;                                         // l'avancée du toit, plus proche, paraît plus large
      let y = d < bout + 6 ? faite + m * d - haut - 10 : faite + h + 90;
      if (x > cx - maison.offsetWidth * 0.16 && x < cx) y = Math.min(y, faite + crete - h * 0.24);   // souche
      const u = (((x - W / 2) / montagnes.f / montagnes.iw + 0.5) % 1 + 1) % 1 * 40, i = Math.floor(u);
      const c = Math.min(CRETES[i], CRETES[Math.min(40, i + 1)]) / 100;
      return Math.min(y, oy + (montagnes.y0 + c * montagnes.ih - oy) * montagnes.f);
    };
    const pris = [];
    const libre = (x, y, l, hh) => pris.every((p) => Math.abs(p.x - x) > p.l + l || Math.abs(p.y - y) > p.h + hh);
    const chercher = (pts, l, hh, cibleX, marge, { x: [xa, xb], y: yMax }) => {     // meilleure place d'une figure à cette taille, ou rien
      let mieux = null;
      for (let x = Math.max(l + marge, xa); x <= Math.min(W - l - marge, xb); x += 6) {
        const y0 = plafond + hh + marge;
        const y1 = Math.min(yMax, ...pts.map((p) => bas(x + p[0]) - p[1] - marge));
        for (let y = y0; y <= y1; y += 6) {
          if (!libre(x, y, l + marge, hh + marge)) continue;
          const cout = Math.abs(x - cibleX) + Math.abs(y - (y0 + y1) / 2) * 0.3;
          if (!mieux || cout < mieux.cout) mieux = { x, y, l, h: hh, cout };
        }
      }
      return mieux;
    };
    const places = {};
    const pref = PREFERES[large_ ? 'large' : 'etroit'];
    // la plus grande taille (pixels par degré, au plus kMax) à laquelle la figure tient dans la zone donnée
    const poser = (nom, kMax, zone) => {
      const fig = figure(CONSTELLATIONS.find((c) => c.nom === nom));
      for (let k = kMax; k > 2.4; k *= 0.95) {
        const pts = fig.pts.map(([x, y]) => [x * k, y * k]);
        const p = chercher(pts, fig.l * k, fig.h * k, pref[nom] * W, large_ ? 12 : 10, zone);
        if (p) return { ...p, k, pts };
      }
      return null;
    };
    const retenir = (nom, p) => { if (p) { places[nom] = p; pris.push(p); } };
    // les deux grandes figures (l'hiver, Grande Ourse à gauche, Orion à droite), à la même échelle : celle de la plus à l'étroit
    const gauche = { x: [0, cx], y: Infinity }, droite = { x: [cx, W], y: Infinity };
    const kMax = Math.min(12, W / (large_ ? 110 : 50));
    const k = Math.min(...[poser(AGAUCHE, kMax, gauche), poser(ADROITE, kMax, droite)].map((p) => p?.k ?? kMax));
    retenir(AGAUCHE, poser(AGAUCHE, k, gauche));
    retenir(ADROITE, poser(ADROITE, k, droite));
    // Étoile du berger : le coin de ciel le plus dégagé, le plus loin possible des constellations
    let astre = null;
    for (let x = 34; x <= W - 34; x += 8) {
      for (let y = plafond + 34; y <= bas(x) - 30; y += 8) {
        const loin = Math.min(...pris.map((p) => Math.hypot(Math.max(0, Math.abs(p.x - x) - p.l), Math.max(0, Math.abs(p.y - y) - p.h))));
        const note = Math.min(loin, x * 0.8, (W - x) * 0.8, bas(x) - y + 40, bas(x - 30) - y + 40, bas(x + 30) - y + 40);
        if (!astre || note > astre.note) astre = { x, y, note, l: 44, h: 44 };
      }
    }
    if (astre) pris.push(astre);
    const { [AGAUCHE]: g, [ADROITE]: d } = places;
    if (d && HAUT_DROITE) retenir(HAUT_DROITE, poser(HAUT_DROITE, k, { x: [d.x, W], y: d.y }));
    if (g && HAUT_GAUCHE) retenir(HAUT_GAUCHE, poser(HAUT_GAUCHE, k, { x: [0, g.x], y: g.y }));
    return { places, astre };
  }
  function calqueConstellations(W, H, large_, { places, astre }) {
    const dpr = 2;
    const toile = document.createElement('canvas');
    toile.width = Math.round(W * dpr); toile.height = Math.round(H * dpr);
    const ctx = toile.getContext('2d');
    ctx.scale(dpr, dpr);
    // les petites étoiles du fond s'effacent derrière les figures et, plus largement, autour de l'étoile du berger
    const assombrir = (x, y, l, h, force) => {
      ctx.save(); ctx.translate(x, y); ctx.scale(l, h);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.addColorStop(0, `hsl(228 52% 4% / ${force})`); g.addColorStop(0.65, `hsl(228 52% 4% / ${force})`); g.addColorStop(1, 'hsl(228 52% 4% / 0)');
      ctx.fillStyle = g; ctx.fillRect(-1, -1, 2, 2); ctx.restore();
    };
    for (const p of Object.values(places)) assombrir(p.x, p.y, p.l * 1.4 + 16, p.h * 1.4 + 16, 0.6);
    if (astre && hiver && document.documentElement.dataset.fete) assombrir(astre.x, astre.y, 105, 105, 0.94);
    for (const c of CONSTELLATIONS) {
      const p = places[c.nom];
      if (!p) continue;
      if (c.voile) {                                          // nébulosité bleutée de l'amas
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.k * 1.6);
        g.addColorStop(0, 'hsl(215 80% 80% / 0.16)'); g.addColorStop(1, 'hsl(215 80% 80% / 0)');
        ctx.fillStyle = g; ctx.fillRect(p.x - p.k * 2, p.y - p.k * 2, p.k * 4, p.k * 4);
      }
      c.etoiles.forEach(([, , mag, teinte, flou], i) => {
        const x = p.x + p.pts[i][0], y = p.y + p.pts[i][1];
        const r = Math.max(0.7, 2.5 - 0.48 * mag) * (large_ ? 1 : 0.85);
        const couleur = teinte || 'hsl(210 45% 96%)';
        if (flou) {                                           // la nébuleuse d'Orion, sous le baudrier
          const g = ctx.createRadialGradient(x, y, 0, x, y, r * 4);
          g.addColorStop(0, 'hsl(330 50% 82% / 0.35)'); g.addColorStop(1, 'hsl(330 50% 82% / 0)');
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 4, 0, Math.PI * 2); ctx.fill();
          return;
        }
        const halo = ctx.createRadialGradient(x, y, 0, x, y, r * 4);
        halo.addColorStop(0, couleur.replace(')', ' / 0.35)')); halo.addColorStop(1, couleur.replace(')', ' / 0)'));
        ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(x, y, r * 4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = couleur; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      });
    }
    return toile.toDataURL('image/png');
  }
  let cleConstellations = '';
  function poserConstellations() {
    const large_ = scene.clientWidth >= 640;
    const W = scene.clientWidth;
    if (!W || !ligneToit || !montagnes) return;
    const H = Math.round(large_ ? scene.clientHeight * 0.62 : Math.min(scene.clientHeight, maison.offsetTop + toit.offsetHeight + 140));
    const cle = [W, H, large_ ? innerHeight : 0, maison.offsetTop, maison.offsetWidth, toit.offsetHeight, montagnes.ih.toFixed(0)].join('x');
    if (cle === cleConstellations) return;
    cleConstellations = cle;
    const ciel = placerCiel(W, large_);
    scene.dataset.ciel = JSON.stringify({ astre: ciel.astre && [ciel.astre.x, ciel.astre.y].map(Math.round),
      ...Object.fromEntries(Object.entries(ciel.places).map(([n, p]) => [n, [p.x, p.y, p.l, p.h].map(Math.round)])) });   // cadres, relus par les tests
    scene.style.setProperty('--constellations', `url("${calqueConstellations(W, H, large_, ciel)}")`);
    scene.style.setProperty('--constellations-taille', `${W}px ${H}px`);
    if (ciel.astre) {
      scene.style.setProperty('--astre-x', `${ciel.astre.x.toFixed(0)}px`);
      scene.style.setProperty('--astre-y', `${ciel.astre.y.toFixed(0)}px`);
    }
  }

  // nombre de vagues, donc de lampions, dans l'image du jour (outils/chalet/saisons.mjs, #426)
  const LAMPIONS = { bariole: 4, belge: 2 }[document.documentElement.dataset.lampions] ?? 3;

  // Lampadaire façon becs de gaz parisiens des années 1920 : fonte vert sombre, lanterne vitrée, couronne.
  // Neige (#285) sur le toit de la lanterne, la boule, les bras et le dessus des bagues et du socle.
  // En relief (#283) : chaque pièce de fonte est un corps de révolution, ombré comme un cylindre (bord
  // sombre, reflet, revers) ; bagues aux bords elliptiques ; cannelures resserrées vers les bords. Le
  // lampadaire reste face à la caméra (styles/univers.css) : une colonne ronde se voit pareil de tous côtés.
  const LAMPADAIRE = (() => {
    const n = (v) => Math.round(v * 100) / 100;
    // bague : bande de x1 à x2, de hauteur h, bords inférieurs bombés vers le bas, dessus en ellipse
    const bague = (x1, x2, y, h, e = 1.1) => {
      const m = (x1 + x2) / 2;
      return `<path class="fonte" d="M${x1} ${y}Q${m} ${n(y + e * 2)} ${x2} ${y}V${n(y + h)}Q${m} ${n(y + h + e * 2)} ${x1} ${n(y + h)}Z"/>`
        + `<path class="dessus" d="M${x1} ${y}Q${m} ${n(y - e * 2)} ${x2} ${y}Q${m} ${n(y + e * 2)} ${x1} ${y}Z"/>`;
    };
    // cannelures d'un cylindre de rayon r (centre 32) : espacées comme sin(θ), donc serrées vers les bords
    const cannelures = (r1, y1, r2, y2, k) => {
      let d = '';
      for (let i = 1; i < k; i++) {
        const s1 = Math.sin(-Math.PI / 2 + (Math.PI * i) / k);
        d += `M${n(32 + r1 * s1)} ${y1}L${n(32 + r2 * s1)} ${y2}`;
      }
      return d;
    };
    return `<svg class="chalet-lampadaire" viewBox="0 0 64 280" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="chalet-cyl" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" class="cyl-bord"/><stop offset=".2" class="cyl-flanc"/><stop offset=".34" class="cyl-reflet"/>
        <stop offset=".5" class="cyl-flanc"/><stop offset=".8" class="cyl-ombre"/><stop offset="1" class="cyl-revers"/></linearGradient>
      <radialGradient id="chalet-boule" cx="38%" cy="35%" r="70%"><stop offset="0" class="cyl-reflet"/><stop offset=".55" class="cyl-flanc"/><stop offset="1" class="cyl-bord"/></radialGradient>
      <radialGradient id="chalet-verre" cx="50%" cy="45%" r="60%"><stop offset="0" class="verre-coeur"/><stop offset="1" class="verre-bord"/></radialGradient>
      <linearGradient id="chalet-vitres" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#000" stop-opacity=".28"/><stop offset=".48" stop-color="#000" stop-opacity=".05"/>
        <stop offset=".52" stop-color="#fff" stop-opacity=".1"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></linearGradient>
    </defs>
    <path class="fonte" d="M32 8c-2 0-3 2-3 4v4h6v-4c0-2-1-4-3-4z"/><circle cx="32" cy="6" r="2.6" fill="url(#chalet-boule)"/>
    <path class="fonte" d="M17 30l7-12h16l7 12Q32 32.2 17 30z"/>
    ${bague(15, 49, 29, 3.4, 1.2)}
    <path class="neige" d="M23.4 18.6Q32 14.4 40.6 18.6L45.2 26.6Q42.6 28.6 40 27Q37.4 29.4 34.6 27.6Q32 29 29.6 27.7Q26.6 29.6 24 27.2Q21.3 28.8 18.8 26.7Z"/>
    <path class="neige" d="M15.2 29.2Q15.8 27.6 18.6 28.4Q32 30.4 45.4 28.4Q48.2 27.6 48.8 29.2Q32 31.6 15.2 29.2Z"/>
    <path class="neige" d="M29 5.4Q32 0.9 35 5.4Q33.5 4.5 32 4.8Q30.5 4.5 29 5.4Z"/>
    <path class="manchon" d="M30.6 71v-9.5h2.8V71zM29.6 61.5q-1.4-9 2.4-10.5 3.8 1.5 2.4 10.5z"/>
    <path class="verre" d="M21.4 35.5h21.2l-3.4 35H24.8z" fill="url(#chalet-verre)"/>
    <path d="M21.4 35.5h21.2l-3.4 35H24.8z" fill="url(#chalet-vitres)"/>
    <path class="verre-reflet" d="M24 38l4.6 0-1.4 30-1.4 0zM39.6 38l1.2 0-2.2 26-.8 0z"/>
    <path class="montants" d="M21.4 35.5l3.4 35M32 35.5v35M42.6 35.5l-3.4 35" fill="none"/>
    <path class="fonte" d="M18 33h28l-.3 3H18.3z"/>
    ${bague(20, 44, 72, 3.4, 1)}
    <path class="fonte" d="M24 75h16l-3 8Q32 84.4 27 83z"/>
    <path class="volute" d="M27 84c-8 2-13 6-14 12M37 84c8 2 13 6 14 12" fill="none"/>
    <path class="neige-fil" d="M26.6 83.1c-7.6 1.9-12.3 5.6-13.4 10.8M37.4 83.1c7.6 1.9 12.3 5.6 13.4 10.8" fill="none"/>
    <circle cx="13" cy="96" r="2" fill="url(#chalet-boule)"/><circle cx="51" cy="96" r="2" fill="url(#chalet-boule)"/>
    <path class="fonte" d="M28.5 83h7v12h-7z"/>
    ${bague(26, 38, 94, 4, 0.7)}
    <path class="fonte" d="M29 98h6l1 112h-8z"/>
    <path class="cannelures" d="${cannelures(3, 100, 4, 208, 5)}" fill="none"/>
    ${bague(25.5, 38.5, 128, 3.6, 0.8)}${bague(25, 39, 168, 3.6, 0.8)}
    <path class="fonte" d="M28 210h8l5 14H23z"/>
    ${bague(19, 45, 223, 5, 1.2)}
    <path class="fonte" d="M21 228h22l3 30Q32 260.6 18 258z"/>
    <path class="cannelures" d="${cannelures(11, 231, 14, 256, 9)}" fill="none"/>
    <path class="fonte" d="M14 258h36l3 8H11z"/>
    ${bague(9, 55, 265, 7, 1.6)}
  </svg>`;
  })();

  // Ferme de charpente (#269, #271) : tracé posé par poserCombles, aux proportions du grenier
  const FERME = `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <path class="ferme-bois" fill="none" stroke-linecap="round" vector-effect="non-scaling-stroke"/>
    <path class="ferme-clair" fill="none" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>`;

  function installerChalet() {
    scene.style.setProperty('--etoiles', `url("${motifEtoiles()}")`);
    // Sol de neige, paysage et sapins en 3D, attachés à la maison (#275)
    for (const nom of ['chalet-decor', 'chalet-sol']) {
      const e = document.createElement('span');
      e.className = nom;
      e.setAttribute('aria-hidden', 'true');
      maison.prepend(e);
    }
    for (const nom of Object.keys(PLANS)) {       // du plus proche au plus lointain (#411)
      const e = document.createElement('span');
      e.className = 'chalet-monts';
      e.dataset.plan = nom;
      const boite = document.createElement('span');
      boite.className = 'chalet-plan';
      boite.setAttribute('aria-hidden', 'true');
      boite.append(e);
      maison.prepend(boite);
    }
    // [abscisse (en largeurs de maison, 0 = bord gauche), profondeur (en p, + = devant), hauteur (en largeurs),
    //  essence (#295) : épicéa, sapin pectiné ou pin sylvestre]
    //  Les mêmes arbres toute l'année (#312) : sapins blancs, épicéas, pins, érables, pommiers, cerisiers ;
    //  leur image suit la saison (feuilles, fleurs, couleurs d'automne, branches nues sous la neige)
    const SAPINS = large.matches
      ? [[-0.44, -1.3, 0.36, 'epicea'], [-0.24, -2.6, 0.3, 'sapin'], [-0.74, -3, 0.385, 'pin'], [-0.32, -0.4, 0.25, 'cerisier'], [-0.12, 0.7, 0.2, 'erable'],
        [1.62, -0.7, 0.25, 'pommier'], [1.72, -2.3, 0.34, 'sapin'], [1.62, -2.9, 0.29, 'erable'], [1.5, 0.4, 0.26, 'epicea'], [1.85, -1.4, 0.27, 'cerisier']]
      // téléphone (#440) : un étage fait 0,73 largeur ; conifères de 1,5 à 2 étages, feuillus de 1 à 1,5. Aussi larges, ils passent derrière la maison
      : [[-0.05, -1.7, 1.28, 'sapin'], [1.08, -1.2, 1, 'erable'], [1.07, -2.2, 1.56, 'epicea'], [-0.08, -1.2, 0.82, 'cerisier']];
    for (const [fx, fz, fh, essence] of SAPINS) {
      const a = document.createElement('span');
      a.className = 'chalet-sapin';
      a.dataset.essence = essence;
      a.dataset.place = [fx, fz, fh].join(' ');
      if (fx > -0.2 && fx < 0 && fz > 0) a.dataset.premier = '';   // premier plan, juste à gauche de la maison : la guirlande y va (#426)
      a.setAttribute('aria-hidden', 'true');
      maison.append(a);
    }
    // Salle commune meublée (#330) : sapin (et ses LED), cadeau, fauteuil, table et mug ; l'affichage du
    // sapin et du cadeau suit le temps fort (CSS)
    maison.querySelectorAll('.piece .piece-boite').forEach((boite) => {   // plafonnier (#340, #384), dans chaque pièce
      if (boite.querySelector('.plafonnier')) return;
      const lampe = document.createElement('span');
      lampe.className = 'plafonnier';
      lampe.setAttribute('aria-hidden', 'true');
      boite.append(lampe);
    });
    maison.querySelectorAll('.piece:not(.piece-sellerie) .piece-boite').forEach((boite) => {   // porte du fond (#336), grenier compris
      if (boite.querySelector('.porte-fond')) return;
      const porte = document.createElement('span');
      porte.className = 'porte-fond';
      porte.setAttribute('aria-hidden', 'true');
      boite.append(porte);
    });
    // Salles aménagées (#464) : mur, sol et côtés en images, puis les meubles, debout dans la boîte de la pièce, face à l'ouverture.
    // Images et places calculées par outils/salles/ ; unité : la hauteur d'un étage (--etage-h), pour garder la même échelle partout.
    for (const [salle, meubles] of Object.entries(MOBILIER)) {
      const li = maison.querySelector(`.piece-${salle}`), boite = li?.querySelector('.piece-boite');
      if (!boite) continue;
      const fichier = (nom) => `url("../medias/univers/salles/${salle}-${nom}.webp")`;
      li.setAttribute('data-meublee', '');
      for (const [face, nom] of [['fond', 'mur'], ['sol', 'sol'], ['gauche', 'cote'], ['droite', 'cote']]) boite.querySelector(`.face-${face}`).style.backgroundImage = fichier(nom);
      for (const [nom, x, h, rapport, z, tel] of meubles) {
        if (large.matches ? tel < 0 : tel === 0) continue;
        const m = document.createElement('span');
        m.className = `meuble mobilier mobilier-${nom}`;
        m.setAttribute('aria-hidden', 'true');
        m.style.cssText = `--x:${x};--h:${h};--z:${z};aspect-ratio:${rapport};background-image:${fichier(nom)}`;
        if (!large.matches && tel > 0 && tel < 1) { const [l, t] = rapport.split(' / '); m.style.aspectRatio = `${(l * tel).toFixed(1)} / ${t}`; }   // coupé avant la porte
        boite.append(m);
      }
    }
    const boiteCommune = maison.querySelector('.piece-commune .piece-boite');
    if (boiteCommune && !boiteCommune.querySelector('.meuble')) {
      const cheminee = document.createElement('span');           // cheminée, son feu, sa vitre, le portrait au-dessus (#340)
      cheminee.className = 'meuble meuble-cheminee';
      cheminee.setAttribute('aria-hidden', 'true');
      cheminee.innerHTML = '<span class="cheminee-feu"></span><span class="cheminee-vitre"></span><span class="cheminee-portrait" data-protege></span><span class="cheminee-poinsettia"></span>';
      // Son épaisseur (#414) : flancs de briques jusqu'au mur, tablette du manteau en avant de la façade.
      // À part de la façade : le filtre du soir, posé sur elle, aplatirait la 3D de ses enfants.
      const volume = document.createElement('span');
      volume.className = 'cheminee-volume';
      volume.setAttribute('aria-hidden', 'true');
      const plan = (classe, z) => `<span class="cv-${classe}" style="--z:${z}"></span>`;
      volume.innerHTML = '<span class="cv-ombre"></span>'
        + [0.97, 0.935, 0.9, 0.865, 0.83, 0.805].map((z) => plan('tranche g', z) + plan('tranche d', z)).join('')
        + [0.785, 0.77, 0.755, 0.74].map((z) => plan('tablette', z)).join('');
      boiteCommune.append(volume, cheminee);
      for (const nom of ['sapin', 'dracaena', 'cadeaux', 'cadeau', 'fauteuil', 'table', 'fauteuil-gauche', 'fauteuil-droite', 'musique']) {   // trois fauteuils en arc autour de la table (#351) ; pupitre et violon le 21 juin (#471)
        const m = document.createElement(nom === 'cadeau' ? 'button' : 'span');
        m.className = `meuble meuble-${nom}`;
        if (nom === 'cadeau') {                                   // le 25/12, un billet à ouvrir (#330)
          m.type = 'button'; m.tabIndex = -1;
          m.setAttribute('aria-label', anglais ? 'Open the present' : 'Ouvrir le cadeau');
          m.addEventListener('click', (e) => { e.stopPropagation(); deballer(m); });
        } else m.setAttribute('aria-hidden', 'true');
        if (nom === 'table') m.innerHTML = '<span class="table-vapeur"></span>'.repeat(3);   // une par tasse (#362)
        boiteCommune.append(m);
      }
      boiteCommune.removeAttribute('aria-hidden');                // le cadeau doit rester atteignable
      boiteCommune.querySelectorAll('.face').forEach((f) => f.setAttribute('aria-hidden', 'true'));
    }
    // Joncs et roseaux qui émergent du fossé (#312), grand écran : [u, v] = place sur l'image du sol
    // (0 à 1 en largeur et en profondeur, 1 = devant), le long du fossé ; posés par poserSolEtDecor
    if (large.matches) {
      [[0.79, 0.28], [0.802, 0.33], [0.787, 0.38], [0.799, 0.42], [0.791, 0.46]]   /* jusqu'au bord du parvis */.forEach(([u, v], i) => {
        const j = document.createElement('span');
        j.className = 'chalet-bete chalet-joncs';
        j.dataset.variante = i % 2 ? 'b' : 'a';
        j.dataset.sol = [u, v, (0.075 + (i % 3) * 0.015).toFixed(3)].join(' ');
        j.style.setProperty('--sens', i % 3 ? 1 : -1);
        j.setAttribute('aria-hidden', 'true');
        maison.append(j);
      });
    }
    // Pâques (#309) : deux lapins, deux poules suitées de poussins, œufs colorés dans des touffes d'herbe
    // [abscisse, profondeur, hauteur (en largeurs de maison), sorte, variante, sens]
    // à l'échelle de la maison (#451) : une poule ou un lapin arrive à peine au quart d'un étage
    if (fete === 'paques') {
      const BETES = large.matches
        ? [[-0.085, 1.1, 0.032, 'lapin', 'assis', 1], [1.1, 1.1, 0.03, 'lapin', 'broute', 1],
          [0.16, 1.6, 0.04, 'poule', 'rousse', 1], [0.92, 1.3, 0.038, 'poule', 'blanche', -1],
          [0.04, 0.9, 0.024, 'oeufs', 'a', 1], [0.62, 1.9, 0.023, 'oeufs', 'b', 1], [-0.44, -0.4, 0.024, 'oeufs', 'c', 1],
          [1.3, -0.3, 0.024, 'oeufs', 'a', -1], [1.02, 2.2, 0.023, 'oeufs', 'c', -1]]
        : [[0.6, 0.7, 0.075, 'lapin', 'assis', 1], [0.8, 1.1, 0.1, 'poule', 'rousse', -1],
          [0.48, 1.7, 0.06, 'oeufs', 'a', 1], [0.94, 0.4, 0.06, 'oeufs', 'c', -1]];
      BETES.forEach(([fx, fz, fh, sorte, variante, sens], i) => {
        const b = document.createElement('span');
        b.className = `chalet-bete chalet-${sorte}`;
        b.dataset.variante = variante;
        b.dataset.place = [fx, fz, fh].join(' ');
        b.style.setProperty('--sens', sens);
        b.style.setProperty('--delai', `${(-i * 7.3).toFixed(1)}s`);          // mouvements décalés, et jamais au même rythme (#451)
        b.style.setProperty('--duree', `${36 + (i * 7) % 11}s`);
        b.setAttribute('aria-hidden', 'true');
        maison.append(b);
      });
    }
    // 31 octobre (#449) : une grosse citrouille creusée d'un côté du parvis, une petite sur une moyenne de l'autre
    // [abscisse, profondeur, hauteur (en largeurs de maison), dessin]
    if (fete === 'citrouilles') {
      const CITROUILLES = large.matches
        ? [[0.955, 1.15, 0.08, 'grosse'], [0.03, 1.15, 0.092, 'pile']]
        : [[0.87, 0.8, 0.15, 'grosse'], [0.65, 0.95, 0.17, 'pile']];   // à droite : les boutons de zoom occupent la gauche
      CITROUILLES.forEach(([fx, fz, fh, variante]) => {
        const c = document.createElement('span');
        c.className = 'chalet-bete chalet-citrouille';
        c.dataset.variante = variante;
        c.dataset.place = [fx, fz, fh].join(' ');
        c.setAttribute('aria-hidden', 'true');
        maison.append(c);
      });
    }
    // Été (#310) : lampions en guirlande tout autour de la maison (façade, deux flancs, arrière)
    if (fete === 'lampions') {
      for (const cote of ['avant', 'g', 'd', 'arriere']) {
        const g = document.createElement('span');
        g.className = `chalet-lampions chalet-lampions-${cote}`;
        g.setAttribute('aria-hidden', 'true');
        maison.querySelector('.maison-pieces').append(g);
      }
      for (const bout of ['lampe', 'arbre', 'feuillage']) {                       // jusqu'au lampadaire (#312) et au premier arbre à gauche (#426)
        const lien = document.createElement('span');
        lien.className = `chalet-guirlande chalet-guirlande-${bout}`;
        lien.setAttribute('aria-hidden', 'true');
        maison.append(lien);
      }
    }
    // Le lampadaire est posé avec la maison (dans .maison) : il suit son balancement (#259) ; toute l'année (#312)
    {
      const lampe = document.createElement('div');
      lampe.className = 'chalet-lampe';
      lampe.setAttribute('aria-hidden', 'true');
      lampe.innerHTML = `<span class="chalet-flaque"></span>${LAMPADAIRE}<span class="chalet-halo"></span>`;
      maison.append(lampe);
    }
    for (const cote of ['g', 'd']) {
      const pente = document.createElement('span');
      pente.className = `chalet-pente chalet-pente-${cote}`;
      pente.setAttribute('aria-hidden', 'true');
      toit.append(pente);
    }
    const souche = document.createElement('span');                 // souche et pot de cheminée sur le toit (#340)
    souche.className = 'chalet-souche';
    souche.setAttribute('aria-hidden', 'true');
    toit.append(souche);
    const faite = document.createElement('span');
    faite.className = 'chalet-faite';
    faite.setAttribute('aria-hidden', 'true');
    toit.append(faite);
    if (document.documentElement.dataset.saison === 'hiver') {     // manteau de neige d'un seul tenant (#369)
      for (const nom of ['pan neige-pan-g', 'pan neige-pan-d', 'crete', 'bord neige-bord-g', 'bord neige-bord-d', 'manteau']) {
        const n = document.createElement('span');
        n.className = `neige-toit neige-${nom}`;
        n.setAttribute('aria-hidden', 'true');
        toit.append(n);
      }
    }
    poserPentes();
    // Plans de couleur unie derrière les murs du fond (étages, grenier) : si le téléphone peint une
    // pièce en retard, on voit cette teinte et non le ciel. Placés dans la maison, ils la suivent
    // quand elle s'incline ; une couleur unie est dessinée d'emblée, sans tuiles à peindre (#265, #267).
    // Flancs extérieurs en rondins (#269) : visibles quand la maison pivote
    const etages = maison.querySelector('.maison-pieces');
    for (const cote of ['g', 'd']) {
      const flanc = document.createElement('span');
      flanc.className = `chalet-flanc chalet-flanc-${cote}`;
      flanc.setAttribute('aria-hidden', 'true');
      etages.prepend(flanc);
      if (cote === 'g') {                                             // écurie de la sellerie, au rez-de-chaussée (#313)
        const ecurie = document.createElement('span');
        ecurie.className = 'chalet-ecurie';
        flanc.append(ecurie);
      }
      const pan = document.createElement('span');                     // pan de toit qui part en profondeur
      pan.className = `chalet-pan chalet-pan-${cote}`;
      pan.setAttribute('aria-hidden', 'true');
      toit.append(pan);
      const soffite = document.createElement('span');                 // dessous de l'avancée du toit (#312)
      soffite.className = `chalet-soffite chalet-soffite-${cote}`;
      soffite.setAttribute('aria-hidden', 'true');
      toit.append(soffite);
    }
    // Fenêtres (#372) : dans le mur de rondins des salles du bord (dedans et dehors) ; œil-de-bœuf au grenier.
    const fenetre = (parent, classe) => {
      const e = document.createElement('span');
      e.className = `fenetre ${classe}`;
      e.setAttribute('aria-hidden', 'true');
      parent?.append(e);
      return e;
    };
    // Sur téléphone, les pièces empilées touchent les deux murs (#378) : une fenêtre de chaque côté, sauf dans la
    // sellerie, à droite seulement ; le CSS cache ces fenêtres en plus sur grand écran (.fenetre-telephone).
    const BORDS = { g: ['bibliotheque', 'atelier'], d: ['piste', 'cabinet', 'commune'] };
    for (const salle of ['bibliotheque', 'projection', 'jeux', 'piste', 'atelier', 'etabli', 'refuge', 'cabinet', 'commune', 'sellerie']) {
      for (const [cote, nom] of [['g', 'gauche'], ['d', 'droite']]) {
        if (salle === 'sellerie' && cote === 'g') continue;
        const seul = BORDS[cote].includes(salle) ? '' : ' fenetre-telephone';
        fenetre(maison.querySelector(`.piece-${salle} .face-${nom}`), `fenetre-mur${seul}`);
        const voilage = document.createElement('span');               // en relief, devant la fenêtre (#391)
        voilage.className = `voilage voilage-${cote}${seul}`;
        voilage.setAttribute('aria-hidden', 'true');
        voilage.innerHTML = '<span class="voilage-bout" style="--z:0.812"></span><span class="voilage-pli" style="--z:0.6"></span><span class="voilage-pan"></span>'
          + '<span class="voilage-pli" style="--z:0.38"></span><span class="voilage-bout" style="--z:0.188"></span>';
        maison.querySelector(`.piece-${salle} .piece-boite`)?.append(voilage);
        fenetre(maison.querySelector(`.chalet-flanc-${cote}`), `fenetre-dehors${seul}`).dataset.salle = salle;
      }
    }
    fenetre(maison.querySelector('.piece-grenier .piece-boite'), 'fenetre-oeil');
    // Combles du grenier (#269) : rampants lambrissés et fermes de charpente triangulaires
    const grenier = maison.querySelector('.piece-grenier .piece-boite');
    if (grenier) {
      for (const cote of ['g', 'd']) {
        const rampant = document.createElement('span');
        rampant.className = `chalet-rampant chalet-rampant-${cote}`;
        grenier.append(rampant);
      }
      for (const profondeur of [0.45, 0.9]) {              // rien devant l'ouverture : la vue reste dégagée
        const ferme = document.createElement('span');
        ferme.className = 'chalet-ferme';
        ferme.style.setProperty('--z', profondeur);
        ferme.innerHTML = FERME;
        grenier.append(ferme);
      }
    }
    poserCombles();
    poserFenetres();
    poserSolEtDecor();
    poserConstellations();
    for (const zone of [maison.querySelector('.maison-pieces'), maison.querySelector('.piece-grenier')]) {
      if (!zone) continue;
      const plan = document.createElement('span');
      plan.className = 'chalet-fond-murs';
      plan.setAttribute('aria-hidden', 'true');
      zone.prepend(plan);
    }
    // Téléphone : les boîtes 3D des pièces éloignées de l'écran ne sont plus dessinées ;
    // elles le sont de nouveau avant d'entrer à l'écran (#279). Grand écran, au zoom : les pièces hors de
    // l'écran gardent leur image d'avant, sans être redessinées en grand (#465)
    if ('IntersectionObserver' in window) {
      const loin = new IntersectionObserver((entrees) => {
        for (const e of entrees) e.target.toggleAttribute('data-loin', !e.isIntersecting);
      }, { rootMargin: large.matches ? '0px' : '60% 0px' });   // téléphone : un peu plus d'une pièce au-dessus et au-dessous de l'écran
      for (const piece of maison.querySelectorAll('.piece')) loin.observe(piece);
    }
  }

  /* ----- Easter egg : le traîneau du Père Noël (#263) ----- */
  // De profil, à l'horizontale, de droite à gauche ; rennes au galop (deux poses alternées).
  const TRAINEAU = `
    <svg class="traineau-dessin" viewBox="0 0 540 170" aria-hidden="true" focusable="false">
    <defs>
    <linearGradient id="tr-or" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6d77a"/><stop offset=".5" stop-color="#d9a334"/><stop offset="1" stop-color="#9c6b1c"/></linearGradient>
    <linearGradient id="tr-rouge" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d23a35"/><stop offset="1" stop-color="#8e1d22"/></linearGradient>
    <linearGradient id="tr-pelage" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9a6a42"/><stop offset="1" stop-color="#6e4628"/></linearGradient>
    <g id="tr-corps">
    
    
    
    <path d="M-24 -2q-2 -12 10 -14q14 -3 30 -1q12 2 13 11q0 10 -14 11q-18 2 -32 0q-7 -1 -7 -7z" fill="url(#tr-pelage)"/>
    <path d="M-20 4q12 4 34 1q-14 6 -34 -1z" fill="#d9c3a3" opacity=".8"/>
    <path d="M-22 -6q-8 -10 -12 -20l9 -5q5 9 11 16z" fill="url(#tr-pelage)"/>
    <path d="M-26 -8q-6 -6 -9 -13q4 6 13 9z" fill="#efe3cf"/>
    <path d="M-34 -28q-6 -2 -12 2q-4 3 -1 6q5 3 11 0q5 -2 6 -5z" fill="#8a5a35"/>
    <circle cx="-47" cy="-22" r="1.8" fill="#2b1a10"/>
    <circle cx="-38" cy="-27" r="1.1" fill="#1a1008"/>
    <path d="M-31 -30q2 -5 6 -5q-1 4 -6 5z" fill="#8a5a35"/>
    <g stroke="#6b4a2b" stroke-width="2.1" stroke-linecap="round" fill="none">
    <path d="M-34 -31q-1 -10 6 -18q4 -5 9 -6"/><path d="M-32 -40l-7 -6"/><path d="M-28 -47l-3 -7"/><path d="M-22 -53l2 -6"/>
    <path d="M-36 -31q-6 -8 -4 -17"/><path d="M-39 -42l-6 -3"/>
    </g>
    <path d="M-22 -13q-4 4 -2 9" stroke="#b3262b" stroke-width="3" fill="none"/>
    <circle cx="-22" cy="-6" r="1.8" fill="#f2c94c"/>
    <path d="M-4 -14v26" stroke="#b3262b" stroke-width="3.2"/>
    <circle cx="-4" cy="-9" r="1.5" fill="#f2c94c"/><circle cx="-4" cy="-2" r="1.5" fill="#f2c94c"/><circle cx="-4" cy="5" r="1.5" fill="#f2c94c"/>
    </g>
    <g id="tr-renne-a"><path class="queue" d="M24 -8q6 -2 7 3q-4 3 -8 1z" fill="#f3eadb"/><g class="pattes" stroke="#4a2f1a" stroke-width="3.4" stroke-linecap="round" fill="none">
    <path d="M-17 5l-10 7l-12 2"/><path d="M-12 6l-6 9l-10 5"/>
    <path d="M16 4l12 6l12 -1"/><path d="M20 3l11 3l11 -5"/>
    </g><use href="#tr-corps"/></g>
    <g id="tr-renne-b"><path class="queue" d="M24 -8q6 -2 7 3q-4 3 -8 1z" fill="#f3eadb"/><g class="pattes" stroke="#4a2f1a" stroke-width="3.4" stroke-linecap="round" fill="none">
    <path d="M-17 5l-3 9l4 8"/><path d="M-12 6l1 8l6 6"/>
    <path d="M16 4l-4 9l-8 6"/><path d="M20 3l-2 10l-7 7"/>
    </g><use href="#tr-corps"/></g>
    </defs>
    <g stroke="#c9963a" stroke-width="1.4" fill="none" opacity=".9">
    <path d="M60 92Q200 98 365 104"/><path d="M80 78Q220 84 365 98"/>
    </g>
    <g class="rennes-loin" opacity=".82"><g class="pose pose-a"><use href="#tr-renne-a" x="100" y="80"/><use href="#tr-renne-a" x="185" y="80"/><use href="#tr-renne-a" x="270" y="80"/></g><g class="pose pose-b"><use href="#tr-renne-b" x="100" y="80"/><use href="#tr-renne-b" x="185" y="80"/><use href="#tr-renne-b" x="270" y="80"/></g></g>
    <g class="rennes-pres"><g class="pose pose-a"><use href="#tr-renne-a" x="70" y="94"/><use href="#tr-renne-a" x="155" y="94"/><use href="#tr-renne-a" x="240" y="94"/></g><g class="pose pose-b"><use href="#tr-renne-b" x="70" y="94"/><use href="#tr-renne-b" x="155" y="94"/><use href="#tr-renne-b" x="240" y="94"/></g></g>
    <g class="traineau-corps">
    <path d="M352 140Q336 138 338 126Q341 116 352 120" fill="none" stroke="url(#tr-or)" stroke-width="4" stroke-linecap="round"/>
    <path d="M352 140H492Q508 140 510 128" fill="none" stroke="url(#tr-or)" stroke-width="4.5" stroke-linecap="round"/>
    <path d="M378 140v-16M430 140v-16M478 140v-18" stroke="url(#tr-or)" stroke-width="3"/>
    <path d="M360 96Q352 84 362 78Q372 74 376 86L386 112H500Q512 110 512 92Q512 66 498 56L504 52Q522 66 520 98Q518 124 498 126H380Q366 124 360 96Z" fill="url(#tr-rouge)" stroke="#6e1518" stroke-width="1.2"/>
    <path d="M382 118H496" stroke="url(#tr-or)" stroke-width="2.4"/>
    <path d="M370 92q6 -6 12 0q6 6 12 0" fill="none" stroke="url(#tr-or)" stroke-width="2"/>
    <path d="M440 110q8 -8 16 0q8 8 16 0" fill="none" stroke="url(#tr-or)" stroke-width="1.6"/>
    <circle cx="364" cy="83" r="3.5" fill="url(#tr-or)"/>
    </g>
    <g class="hotte">
    <path d="M466 92Q458 60 474 44Q484 36 498 42Q514 52 508 92Z" fill="#a0703f" stroke="#6b4626" stroke-width="1.2"/>
    <path d="M472 46q10 -6 24 0" stroke="#6b4626" stroke-width="2" fill="none"/>
    <rect x="470" y="28" width="15" height="13" rx="1.5" fill="#2f7d4f"/><path d="M477.5 28v13M470 34.5h15" stroke="#f2c94c" stroke-width="1.6"/>
    <rect x="486" y="22" width="13" height="17" rx="1.5" fill="#3d6fd0"/><path d="M492.5 22v17M486 30h13" stroke="#e85d5d" stroke-width="1.6"/>
    <rect x="497" y="32" width="11" height="10" rx="1.5" fill="#d23a35"/><path d="M502.5 32v10" stroke="#fff" stroke-width="1.4"/>
    </g>
    <g class="pere-noel">
    <path d="M412 112Q404 88 418 74Q430 64 446 70Q460 78 458 112Z" fill="url(#tr-rouge)"/>
    <path d="M414 100H458" stroke="#2a1a12" stroke-width="5"/>
    <rect x="431" y="97" width="7" height="6" rx="1" fill="none" stroke="#f2c94c" stroke-width="1.6"/>
    <path d="M436 72v40" stroke="#f6f1e7" stroke-width="4"/>
    <path d="M420 78Q406 64 398 46" stroke="#c42f2f" stroke-width="7" stroke-linecap="round" fill="none"/>
    <path d="M405 60l-6 3" stroke="#f6f1e7" stroke-width="4" stroke-linecap="round"/>
    <path d="M396 44q-4 -6 0 -10q3 -3 5 2l1 -5q3 -1 3 3q1 5 -2 9z" fill="#5a3a22"/>
    <path d="M440 84Q428 92 404 100" stroke="#c42f2f" stroke-width="6" stroke-linecap="round" fill="none"/>
    <circle cx="403" cy="100" r="3.6" fill="#5a3a22"/>
    <path d="M403 100Q300 96 250 96" stroke="#c9963a" stroke-width="1.2" fill="none"/>
    <circle cx="430" cy="58" r="10" fill="#f2c9a6"/>
    <path d="M419 58q-2 14 6 20q6 4 12 0q6 -6 4 -18q-6 6 -11 6q-6 0 -11 -8z" fill="#f6f1e7"/>
    <path d="M424 61q6 3 12 0" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
    <circle cx="426" cy="56" r="1.2" fill="#2a1a12"/>
    <circle cx="422" cy="60" r="2.3" fill="#e79a8c"/>
    <path d="M418 50Q424 34 444 38Q458 42 462 56" fill="#c42f2f"/>
    <circle cx="463" cy="57" r="4" fill="#f6f1e7"/>
    <path d="M417 51Q430 46 443 50" stroke="#f6f1e7" stroke-width="5" stroke-linecap="round"/>
    </g>
    </svg>`;
  let ciel = null;
  function passerTraineau() {
    const traineau = document.createElement('div');
    traineau.className = 'chalet-traineau';
    traineau.innerHTML = TRAINEAU;
    ciel.append(traineau);
    const largeurScene = scene.clientWidth;
    const l = traineau.offsetWidth, h = traineau.offsetHeight;
    const sommet = toit.getBoundingClientRect().top - scene.getBoundingClientRect().top;
    const y = Math.max(6, Math.min(sommet - h - 40, 10 + Math.random() * 30));   // haut dans le ciel
    traineau.style.top = `${y.toFixed(0)}px`;
    const duree = Math.max(9000, largeurScene * 13);           // environ 75 px par seconde
    const vol = traineau.animate(
      [{ transform: `translateX(${largeurScene + 20}px)` }, { transform: `translateX(${-l - 40}px)` }],
      { duration: duree, easing: 'linear' });
    // Traînée d'étoiles dorées, semées derrière le traîneau (à droite, puisqu'il va vers la gauche)
    const semis = setInterval(() => {
      const x = traineau.getBoundingClientRect().left - scene.getBoundingClientRect().left;
      for (let k = 0; k < 1; k++) {
        const e = document.createElement('span');
        e.className = 'chalet-etincelle';
        const taille = 3 + Math.random() * 4;
        Object.assign(e.style, {
          left: `${(x + l * (0.9 + Math.random() * 0.12)).toFixed(0)}px`,
          top: `${(y + h * (0.55 + Math.random() * 0.35)).toFixed(0)}px`,
          width: `${taille.toFixed(1)}px`, height: `${taille.toFixed(1)}px`,
        });
        ciel.append(e);
        const dx = 8 + Math.random() * 30, dy = 6 + Math.random() * 22, tour = (Math.random() < 0.5 ? -1 : 1) * 90;
        e.animate([
          { opacity: 0, transform: 'scale(.3) rotate(0deg)' },
          { opacity: 1, transform: `translate(${dx * 0.3}px, ${dy * 0.2}px) scale(1) rotate(${tour / 3}deg)`, offset: 0.2 },
          { opacity: 0.9, transform: `translate(${dx * 0.6}px, ${dy * 0.5}px) scale(.7) rotate(${tour / 1.5}deg)`, offset: 0.55 },
          { opacity: 0, transform: `translate(${dx}px, ${dy}px) scale(.2) rotate(${tour}deg)` },
        ], { duration: 900 + Math.random() * 700, easing: 'ease-out' }).finished.then(() => e.remove(), () => e.remove());
      }
    }, 140);
    vol.finished.then(() => { clearInterval(semis); traineau.remove(); }, () => { clearInterval(semis); traineau.remove(); });
  }
  // Passages espacés et irréguliers ; seulement si la scène est visible, la page au premier plan,
  // aucune pièce ouverte et le mouvement accepté
  function programmerTraineau(attente) {
    setTimeout(() => {
      if (visible && !document.hidden && ouverte < 0 && !reduit.matches) {
        passerTraineau();
        programmerTraineau(180000 + Math.random() * 120000);   // toutes les 3 à 5 minutes (#275)
      } else {
        programmerTraineau(5000);
      }
    }, attente);
  }
  function installerTraineau() {
    ciel = document.createElement('div');
    ciel.className = 'chalet-ciel';
    ciel.setAttribute('aria-hidden', 'true');
    scene.prepend(ciel);                         // avant la maison : le traîneau passe derrière elle
    programmerTraineau(20000 + Math.random() * 20000);
  }

  // Total des indices du jeu, en chiffres et en lettres
  const LETTRES = { 11: ['onze', 'eleven'], 14: ['quatorze', 'fourteen'] };
  const totalLettres = (LETTRES[indices.length] || [String(indices.length), String(indices.length)])[anglais ? 1 : 0];
  racine.querySelectorAll('[data-total]').forEach((el) => { el.textContent = String(indices.length); });
  racine.querySelectorAll('[data-total-lettres]').forEach((el) => { el.textContent = totalLettres; });
  if (neige) {
    installerChalet();
    if ('traineau' in document.documentElement.dataset) installerTraineau();   // la nuit de Noël seulement (#312, #455)
  }

  /* ----- État de la caméra : valeurs visées et valeurs affichées (rapprochées à chaque image) ----- */
  // Inclinaison au repos. Sur téléphone pendant la neige, presque nulle : sur la haute colonne
  // de pièces, 6° faisaient grossir et déborder le bas, sans marge pour le paysage (#259).
  // Sur grand écran, l'œil est au-dessus du faîtage (perspective-origin, #312) : la maison n'a plus besoin
  // d'être penchée vers l'arrière pour montrer ses planchers ; les pans de lauzes se voient en perspective.
  const reposX = () => (neige ? 0 : 6);   // grand écran : de face, l'œil à hauteur des étages (#359)
  const REPOS_X = reposX();
  const cible = { rx: REPOS_X, ry: 0, zoom: 1, dx: 0, dy: 0, ox: 0, oy: 0, oeil: 0 };   // oeil : de combien il monte pour la pièce ouverte (#405)
  const vue = { ...cible };
  const socle = { zoom: 1, dx: 0, dy: 0, ox: 0, oy: 0 };   // cadrage de la visite, avant la loupe
  let boutonsLoupe = null;
  let ouverte = -1;
  let pause = false;
  let tenue = null;                 // orientation donnée par le curseur, le stylet ou le doigt, en degrés (#367) ; null : au repos
  let visible = true;
  let idImage = null;
  let derniere = 0;

  function viser(i) {
    cible.oeil = 0;
    if (i < 0 || !large.matches) { Object.assign(socle, { zoom: 1, dx: 0, dy: 0, ox: 0, oy: 0 }); composer(); return; }
    const li = pieces[i];
    const L = maison.offsetWidth, H = maison.offsetHeight;
    const coin = decalage(li, maison);
    const cx = coin.x + li.offsetWidth / 2 - L / 2;
    const cy = coin.y + li.offsetHeight / 2 - H / 2;
    // L'œil se tient au moins aux trois quarts de la pièce ouverte : son sol se voit toujours (#405)
    const repos = oeilRepos - maison.offsetTop - H / 2;
    cible.oeil = Math.min(0, cy + li.offsetHeight / 2 - li.offsetHeight * 0.75 - repos);
    const sw = scene.clientWidth, sh = scene.clientHeight;
    const marge = 16;
    const libre = sw - (cartel.offsetWidth || sw * 0.36) - 3 * marge;     // place à gauche du cartel
    const zoom = Math.min((libre * 0.92) / li.offsetWidth, (sh * 0.8) / li.offsetHeight, 3.2);
    const hx = maison.offsetLeft + L / 2, hy = maison.offsetTop + H / 2;
    Object.assign(socle, { zoom, dx: -cx, dy: -cy, ox: marge + libre / 2 - hx, oy: sh / 2 - hy });
    composer();
  }

  /* ----- Loupe (#342) : zoom du visiteur sur la maison et le paysage -----
     Par-dessus le cadrage de la visite (« socle » : vue d'ensemble, ou pièce ouverte sur grand écran), un
     grossissement L et un décalage t, en pixels d'écran : un point à v du centre de la maison passe à L·v + t.
     Limite : l'écran ne montre plus que les deux tiers d'une pièce d'étage. Loupe active : maison de face et
     immobile (Chrome la dessine alors nette, #307). */
  const loupe = { L: 1, tx: 0, ty: 0 };
  let geste = false;                              // doigt, souris ou molette en cours : suivi immédiat
  const loupeActive = () => loupe.L > 1.001;
  function zoomMaxi() {
    const piece = maison.querySelector('.maison-pieces .piece:not(.piece-grenier):not(.piece-large)');
    const largeur = piece ? piece.offsetWidth : maison.offsetWidth / 4;
    return Math.max(1, (1.5 * scene.clientWidth) / Math.max(1, largeur) / socle.zoom);
  }
  // Centre de la maison (avant transformation), en coordonnées d'écran
  function centreMaison() {
    const r = scene.getBoundingClientRect();
    return { x: r.left + maison.offsetLeft + maison.offsetWidth / 2, y: r.top + maison.offsetTop + maison.offsetHeight / 2 };
  }
  // Décalage permis : le contenu (scène et maison au cadrage de la visite) couvre toujours la scène
  function borner() {
    const Lw = maison.offsetWidth, H = maison.offsetHeight;
    const gx = -(maison.offsetLeft + Lw / 2), gy = -(maison.offsetTop + H / 2);   // bords de la scène, depuis le centre
    const dw = gx + scene.clientWidth, dh = gy + scene.clientHeight;
    const axe = (t, o, d, a0, b0, sA, sB) => {
      const a = o + socle.zoom * (a0 + d), b = o + socle.zoom * (b0 + d);
      const lo = sB - loupe.L * b, hi = sA - loupe.L * a;
      return Math.min(Math.max(lo, hi), Math.max(Math.min(lo, hi), t));
    };
    loupe.tx = axe(loupe.tx, socle.ox, socle.dx, Math.min(gx, -Lw / 2), Math.max(dw, Lw / 2), gx, dw);
    loupe.ty = axe(loupe.ty, socle.oy, socle.dy, Math.min(gy, -H / 2), Math.max(dh, H / 2), gy, dh);
  }
  function composer() {
    loupe.L = Math.min(loupe.L, zoomMaxi());
    if (!loupeActive()) { loupe.L = 1; loupe.tx = 0; loupe.ty = 0; } else borner();
    const { L, tx, ty } = loupe;
    Object.assign(cible, { zoom: socle.zoom * L, dx: socle.dx, dy: socle.dy, ox: L * socle.ox + tx, oy: L * socle.oy + ty });
    maison.toggleAttribute('data-loupe', loupeActive());
    scene.toggleAttribute('data-loupe', loupeActive());
    majBoutonsLoupe();
  }
  /** Grossit de f autour du point d'écran (x, y). */
  function zoomer(f, x, y) {
    const c = centreMaison();
    const ax = x - c.x, ay = y - c.y;
    const L = Math.max(1, Math.min(zoomMaxi(), loupe.L * f));
    const k = L / loupe.L;
    loupe.tx = k * loupe.tx + (1 - k) * ax;
    loupe.ty = k * loupe.ty + (1 - k) * ay;
    loupe.L = L;
    composer();
  }
  function decaler(dx, dy) {
    const avant = loupe.ty;
    loupe.tx += dx; loupe.ty += dy;
    composer();
    return dy - (loupe.ty - avant);              // reste vertical non absorbé : il fait défiler la page
  }
  function remettreLoupe() { loupe.L = 1; composer(); }
  // Suivi immédiat pendant un geste, sans glissement amorti
  function poserDirect() {
    for (const cle of Object.keys(cible)) vue[cle] = cible[cle];
    maison.toggleAttribute('data-geste', geste);
    if (!large.matches) maison.dataset.glisse = 'net';
    appliquer();
  }
  // Centre de la partie visible de la scène (à gauche du cartel sur grand écran)
  function centreVisible() {
    if (large.matches && ouverte >= 0) {           // pièce ouverte : on grossit là où elle est posée
      const c = centreMaison();
      return { x: c.x + cible.ox, y: c.y + cible.oy };
    }
    const r = scene.getBoundingClientRect();
    let droite = Math.min(r.right, innerWidth);
    if (large.matches && ouverte >= 0 && !cartel.hidden) droite = Math.min(droite, cartel.getBoundingClientRect().left);
    const haut = Math.max(r.top, 0), bas = Math.min(r.bottom, innerHeight);
    return { x: (Math.max(r.left, 0) + droite) / 2, y: (haut + bas) / 2 };
  }
  function majBoutonsLoupe() {
    if (!boutonsLoupe) return;
    const maxi = zoomMaxi();
    boutonsLoupe.plus.setAttribute('aria-disabled', String(loupe.L >= maxi - 0.001));
    boutonsLoupe.moins.setAttribute('aria-disabled', String(!loupeActive()));
    boutonsLoupe.bloc.classList.toggle('zoom-modifie', loupeActive());
  }

  /* La maison ne bouge jamais d'elle-même (#367) : seuls le curseur, le stylet ou le doigt l'orientent, et elle
     reste comme on l'a laissée. Ni balancement, ni pente liée au défilement, ni gyroscope. */
  function angles() {
    // De face et immobile : loupe (#342), pièce ouverte (#307, #326 ; Chrome la dessine alors nette), pause, mouvement réduit
    const fixe = loupeActive() || ouverte >= 0;
    const libre = !fixe && !pause && !reduit.matches && tenue;
    cible.rx = libre ? tenue.rx : fixe ? 0 : reposX();
    cible.ry = libre ? tenue.ry : 0;
  }

  function appliquer() {
    const s = maison.style;
    s.setProperty('--rx', `${vue.rx.toFixed(3)}deg`);
    s.setProperty('--ry', `${vue.ry.toFixed(3)}deg`);
    // le lampadaire reste face à nous : posé sur lui, l'angle n'est pas hérité, rien d'autre n'est repeint (#438)
    maison.querySelector('.chalet-lampe')?.style.setProperty('--ry', `${vue.ry.toFixed(3)}deg`);
    s.setProperty('--zoom', vue.zoom.toFixed(4));
    s.setProperty('--dx', `${vue.dx.toFixed(2)}px`);
    s.setProperty('--dy', `${vue.dy.toFixed(2)}px`);
    s.setProperty('--ox', `${vue.ox.toFixed(2)}px`);
    s.setProperty('--oy', `${vue.oy.toFixed(2)}px`);
    suivreOeil();
    if (neige) deplacerMonde();
  }

  // L'œil accompagne la maison (#405) : quand elle grossit ou se déplace, il garde sa hauteur par rapport aux étages.
  // Fixe dans la scène, il finissait au ras du plancher de la pièce ouverte : sol et tapis étaient vus par la tranche.
  function suivreOeil() {
    const milieu = maison.offsetTop + maison.offsetHeight / 2;
    const y = milieu + vue.oy + vue.zoom * (vue.dy + oeilRepos - milieu + vue.oeil);
    if (Math.abs(y - oeilRepos) < 0.05) scene.style.perspectiveOrigin = '';
    else scene.style.perspectiveOrigin = `50% ${y.toFixed(1)}px`;
  }

  // Effet drone (#271) : la maison et le paysage ne font qu'un bloc filmé par une caméra embarquée.
  // Quand la maison pivote ou s'incline, montagnes, neige et étoiles glissent du même mouvement
  // (décalage des arrière-plans de la scène, sans calque supplémentaire).
  // Voûte céleste (#359) : étoiles, constellations et étoile du berger sur leur propre calque, déplacé par une
  // transformation. Avant, le fond de toute la scène était repeint à chaque image du mouvement : la scène
  // clignotait sur grand écran.
  const voute = document.createElement('div');
  voute.className = 'univers-voute';
  voute.setAttribute('aria-hidden', 'true');
  scene.prepend(voute);
  function deplacerMonde() {
    angleY = vue.ry;
    deplacerPlans();
    if (!large.matches) { voute.style.transform = ''; return; }   // téléphone : étoiles fixes (#281)
    // Le ciel suit le paysage, en plus lent (#299) : le paysage, à la profondeur « loin » derrière la
    // maison, se déplace à l'écran de loin × sin(angle) × réduction de perspective ; la voûte céleste,
    // plus lointaine encore, en fait 60 % en hauteur, et 15 % en largeur : moins que les montagnes du fond (#411).
    const k = mondeLoin * 0.6, kx = mondeLoin * 0.15;
    const base = large.matches && ouverte < 0 ? reposX() : 0;
    const rad = Math.PI / 180;
    const x = -kx * Math.sin(vue.ry * rad);
    const y = k * (Math.sin(vue.rx * rad) - Math.sin(base * rad));
    voute.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
  }

  // Sur écran étroit, le balancement est suspendu pendant le défilement : le téléphone peint alors
  // les pièces qui entrent à l'écran au lieu de redessiner la maison inclinée, et elles ne
  // s'affichent plus vides un instant (#261). Il reprend en douceur 0,4 s après l'arrêt.
  let dernierDefilement = -Infinity;
  let finDefilement = 0;
  addEventListener('scroll', () => {
    dernierDefilement = performance.now();
    clearTimeout(finDefilement);                 // défilement fini : la maison prend la pente du nouvel endroit
    finDefilement = setTimeout(demarrer, 260);
  }, { passive: true });
  const defile = () => !large.matches && performance.now() - dernierDefilement < 240;

  function image(temps) {
    idImage = null;
    const dt = Math.min(64, temps - (derniere || temps));
    derniere = temps;
    if (defile() && ouverte < 0) {               // vue d'ensemble pendant le défilement : on attend
      idImage = requestAnimationFrame(image);
      return;
    }
    angles();
    // Téléphone, vue d'ensemble (#281) : la nouvelle inclinaison est posée en une fois et une transition
    // CSS la joue sur le processeur graphique. Réglée par petits pas à chaque image, elle faisait
    // redessiner toutes les faces pendant ~4 s après chaque défilement : la maison clignotait.
    if (!large.matches && ouverte < 0 && !reduit.matches) {
      maison.dataset.glisse = geste ? 'net' : (loupeActive() || Math.abs(cible.zoom - vue.zoom) > 0.001) ? 'loupe' : appui ? 'doigt' : 'lent';
      let change = false;
      for (const cle of Object.keys(cible)) {
        if (Math.abs(cible[cle] - vue[cle]) > 0.01) change = true;
        vue[cle] = cible[cle];
      }
      if (change) appliquer();
      return;                                    // pas de boucle d'images : la transition fait le mouvement
    }
    if (maison.dataset.glisse) maison.dataset.glisse = '';
    const k = reduit.matches ? 1 : 1 - Math.exp(-dt / 160);
    let ecart = 0;
    for (const cle of ['rx', 'ry']) {
      const d = cible[cle] - vue[cle];
      vue[cle] = Math.abs(d) < 0.004 ? cible[cle] : vue[cle] + d * k;   // arrive pile sur sa cible (#307)
      ecart = Math.max(ecart, Math.abs(d));
    }
    // Zoom et cadrage (#359) : glissement souple et amorti, dans les deux sens (pièce ⇄ vue d'ensemble ⇄
    // loupe). Le grossissement avance en échelle logarithmique (chaque cran paraît égal) et c'est la place à
    // l'écran du centre de la maison, P = o + zoom × d, qui glisse : la pièce visée ne fait plus de détour.
    const kz = reduit.matches || geste ? 1 : 1 - Math.exp(-dt / 320);
    const pvx = vue.ox + vue.zoom * vue.dx, pvy = vue.oy + vue.zoom * vue.dy;
    const pcx = cible.ox + cible.zoom * cible.dx, pcy = cible.oy + cible.zoom * cible.dy;
    const dz = Math.log(cible.zoom / vue.zoom), dpx = pcx - pvx, dpy = pcy - pvy;
    if (Math.abs(dz) < 0.002 && Math.hypot(dpx, dpy) < 0.6) {
      for (const cle of ['zoom', 'ox', 'oy', 'dx', 'dy', 'oeil']) vue[cle] = cible[cle];   // pile sur la cible (#307)
    } else {
      vue.zoom *= Math.exp(dz * kz);
      vue.dx = cible.dx; vue.dy = cible.dy;
      vue.oeil += (cible.oeil - vue.oeil) * kz;
      vue.ox = pvx + dpx * kz - vue.zoom * vue.dx;
      vue.oy = pvy + dpy * kz - vue.zoom * vue.dy;
      ecart = Math.max(ecart, 1);
    }
    appliquer();
    // la boucle ne tourne que le temps de rejoindre la cible
    const encore = visible && ecart > 0.004;
    clearTimeout(finMouvement);
    if (encore) {
      // Dézoom : la maison dessinée en grand rentre tout entière à l'écran et déborderait la mémoire graphique.
      // Chaque fois que l'image a réduit de moitié, elle est redessinée une fois, à sa taille du moment (#465)
      const palier = vue.zoom < dessinee / 2;
      if (palier) dessinee = vue.zoom;
      maison.toggleAttribute('data-anime', !palier);
      idImage = requestAnimationFrame(image);
    } else finMouvement = setTimeout(() => { maison.removeAttribute('data-anime'); dessinee = vue.zoom; }, 1200);   // posée : le navigateur la redessine nette (#359)
  }
  let finMouvement = 0, dessinee = 1;             // dessinee : grossissement auquel la maison a été dessinée
  function demarrer() {
    if (idImage === null && visible) { derniere = 0; idImage = requestAnimationFrame(image); }
  }

  /* ----- Déballage du cadeau (#407) : le nœud se défait, les rubans tombent, le couvercle se soulève et se pose contre
     la boîte, le papier de soie gonfle ; puis vient le billet. Il reste ouvert jusqu'au rechargement de la page :
     un nouveau clic montre seulement le billet. Dessin dans le cadre de cadeau.webp (200 × 200). ----- */
  const CADEAU = `<svg class="cadeau-dessin" viewBox="0 0 200 200" aria-hidden="true" focusable="false"><defs>
      <linearGradient id="cd-face" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(276 70% 58%)"/><stop offset=".5" stop-color="hsl(278 64% 42%)"/><stop offset="1" stop-color="hsl(280 60% 28%)"/></linearGradient>
      <linearGradient id="cd-cote" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(278 58% 36%)"/><stop offset="1" stop-color="hsl(282 56% 20%)"/></linearGradient>
      <linearGradient id="cd-dessus" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(274 80% 76%)"/><stop offset="1" stop-color="hsl(278 64% 52%)"/></linearGradient>
      <radialGradient id="cd-lueur"><stop offset="0" stop-color="hsl(48 100% 88% / .95)"/><stop offset=".4" stop-color="hsl(44 100% 70% / .45)"/><stop offset="1" stop-color="hsl(40 100% 60% / 0)"/></radialGradient></defs>
    <ellipse cx="100" cy="194" rx="80" ry="5" fill="hsl(0 0% 0% / .3)"/>
    <path d="M30 92L82 66L172 66L120 92Z" fill="hsl(280 48% 13%)"/><path d="M82 66H172L160 72H94Z" fill="hsl(278 46% 24%)"/>
    <ellipse class="cd-lueur" cx="101" cy="70" rx="84" ry="66" fill="url(#cd-lueur)"/>
    <g class="cd-papier"><path d="M40 88L50 62L62 74L74 50L88 68L103 46L116 66L132 48L142 66L158 56L162 72L120 93L36 92Z" fill="hsl(36 90% 88%)"/><path d="M50 62L58 88M74 50L80 90M103 46L100 91M132 48L124 90M158 56L146 78" stroke="hsl(30 60% 70%)" stroke-width="1.6" fill="none"/><path d="M62 74L58 88L74 50ZM88 68L80 90L103 46ZM116 66L124 90L132 48Z" fill="hsl(34 78% 78%)"/></g>
    <g class="cd-billet"><path d="M91 84L107 34L123 39L108 88Z" fill="hsl(42 64% 92%)" stroke="hsl(34 40% 60%)" stroke-width="1.2"/><ellipse cx="115" cy="36.500" rx="8.500" ry="3.600" transform="rotate(17 115 36.500)" fill="hsl(38 46% 80%)" stroke="hsl(34 40% 52%)"/><path d="M98 60L115 65" stroke="hsl(4 70% 44%)" stroke-width="4"/></g>
    <path d="M30 92H120V190H30Z" fill="url(#cd-face)"/><path d="M120 92L172 66V160L120 190Z" fill="url(#cd-cote)"/><path d="M42 104H52L42 170Z" fill="hsl(0 0% 100% / .35)"/><path d="M30 92H120L172 66" stroke="hsl(276 72% 74%)" stroke-width="1.6" fill="none"/>
    <g class="cd-ruban-face"><path d="M75 92V190" stroke="hsl(26 100% 54%)" stroke-width="12"/><path d="M71 92V190" stroke="hsl(30 100% 66%)" stroke-width="3"/></g>
    <path class="cd-ruban-cote" d="M146 79V175" stroke="hsl(26 100% 54%)" stroke-width="12"/>
    <g class="cd-couvercle"><path d="M28 91H121V104H28Z" fill="url(#cd-face)"/><path d="M121 91L174 65V78L121 104Z" fill="url(#cd-cote)"/><path d="M28 91L81 65H174L121 91Z" fill="url(#cd-dessus)"/><path d="M60 77L110 77L96 85L46 85Z" fill="hsl(0 0% 100% / .4)"/>
      <path class="cd-ruban-dessus" d="M75 91L127 65M56 78L146 78" stroke="hsl(26 100% 54%)" stroke-width="10"/></g>
    <g class="cd-bout-g"><path d="M101 79C92 92 86 106 82 116" stroke="hsl(26 100% 54%)" stroke-width="7" fill="none"/><path d="M101 79C81 57 61 59 67 73C71 83 91 83 101 79Z" fill="hsl(26 100% 54%)"/><path d="M76 66C80 62 88 66 90 72" stroke="hsl(30 100% 66%)" stroke-width="2.5" fill="none"/></g>
    <g class="cd-bout-d"><path d="M101 79C112 92 118 104 124 110" stroke="hsl(26 100% 54%)" stroke-width="7" fill="none"/><path d="M101 79C121 55 145 59 137 75C131 85 111 83 101 79Z" fill="hsl(26 100% 54%)"/><path d="M124 64C120 62 112 66 110 72" stroke="hsl(30 100% 66%)" stroke-width="2.5" fill="none"/></g>
    <ellipse class="cd-noeud" cx="101" cy="79" rx="9" ry="7" fill="hsl(22 100% 46%)"/>
    <g class="cd-eclats" fill="hsl(48 100% 76%)">${[[-62, -58], [-34, -84], [4, -96], [40, -82], [66, -54], [-14, -62], [24, -60]].map(([x, y], i) => `<path style="--x:${x}px;--y:${y}px;--d:${i * 0.05}s" d="M101 62l2.500 6.500 6.500 2.500-6.500 2.500-2.500 6.500-2.500-6.500-6.500-2.500 6.500-2.500z"/>`).join('')}</g></svg>`;
  function deballer(cadeau) {
    if (cadeau.dataset.ouvert === 'oui') { ouvrirBillet(cadeau); return; }
    if (cadeau.dataset.ouvert) return;                          // déballage en cours : un second clic n'y change rien
    cadeau.insertAdjacentHTML('beforeend', CADEAU);
    cadeau.dataset.ouvert = reduit.matches ? 'oui' : 'encours';
    setTimeout(() => {
      cadeau.dataset.ouvert = 'oui';
      cadeau.setAttribute('aria-label', anglais ? 'Present opened: read the note again' : 'Cadeau ouvert : relire le billet');
      if (cadeau.closest('.piece.ouverte')) ouvrirBillet(cadeau);   // on a quitté la pièce entre-temps : pas de billet surgi de nulle part
    }, reduit.matches ? 0 : 2900);
  }

  /* ----- Billet du cadeau de Noël (#330) : un proverbe calligraphié, en calque sur toute la page ----- */
  function ouvrirBillet(cadeau) {
    if (document.querySelector('.billet')) return;
    const billet = document.createElement('div');
    billet.className = 'billet';
    billet.setAttribute('role', 'dialog');
    billet.setAttribute('aria-modal', 'true');
    billet.setAttribute('aria-labelledby', 'billet-texte');
    billet.innerHTML = `<div class="billet-papier">
        <p class="billet-texte" id="billet-texte" lang="fr">Tel donne à pleines mains qui n’oblige personne&#8239;:<br>La façon de donner vaut mieux que ce qu’on donne.</p>
        ${anglais ? '<p class="billet-traduction">Some give with open hands yet oblige no one: the way of giving is worth more than what is given.</p>' : ''}
        <p class="billet-auteur">Pierre Corneille, <cite lang="fr">Le Menteur</cite> (1644), ${anglais ? 'act I, scene 1' : 'acte I, scène 1'}</p>
        <button class="billet-fermer" type="button">${anglais ? 'Close' : 'Refermer'}</button>
      </div>`;
    const fermerBillet = () => {
      billet.classList.add('sortie');
      document.removeEventListener('keydown', touche, true);
      setTimeout(() => billet.remove(), reduit.matches ? 0 : 400);
      cadeau.focus({ preventScroll: true });
    };
    const touche = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); fermerBillet(); }
      if (e.key === 'Tab') { e.preventDefault(); billet.querySelector('.billet-fermer').focus(); }   // le focus reste dans le billet
    };
    billet.addEventListener('click', (e) => { e.stopPropagation(); if (e.target === billet || e.target.closest('.billet-fermer')) fermerBillet(); });
    document.addEventListener('keydown', touche, true);
    document.body.append(billet);
    billet.querySelector('.billet-fermer').focus({ preventScroll: true });
  }

  /* ----- Ouvrir / fermer une pièce ----- */
  /** Nom de la pièce au milieu d'une phrase : « du côté de l'atelier » (la plaque porte une majuscule, #181). */
  function nomPiece(li) {
    const nom = li.querySelector('.piece-plaque').textContent;
    return nom.charAt(0).toLowerCase() + nom.slice(1);
  }

  function ouvrir(i, { focus = true } = {}) {
    ouverte = i;
    maison.dataset.vue = 'piece';
    pieces.forEach((li, j) => {
      const elle = j === i;
      li.classList.toggle('ouverte', elle);
      li.querySelector('.piece-ouvrir').setAttribute('aria-expanded', String(elle));
      li.querySelectorAll('.objet, .indice, .meuble-cadeau').forEach((b) => { b.tabIndex = elle ? 0 : -1; });
    });
    tenue = null;                                  // en sortant de la pièce, la maison sera de face
    contenu.innerHTML = pieces[i].querySelector('.piece-texte').innerHTML;
    position.textContent = position.dataset.modele.replace('{i}', String(i + 1));
    cartel.hidden = false;
    loupe.L = 1;                                   // nouvelle pièce : la loupe repart de zéro (#342)
    viser(i);
    demarrer();
    if (!large.matches) {
      const barre = document.querySelector('.barre-haut');
      const haut = pieces[i].getBoundingClientRect().top + window.scrollY - (barre ? barre.offsetHeight : 0) - 12;
      window.scrollTo({ top: haut, behavior: reduit.matches ? 'auto' : 'smooth' });
    }
    if (focus) contenu.querySelector('.cartel-titre')?.focus({ preventScroll: true });
  }

  function fermer({ focus = true } = {}) {
    const avant = ouverte;
    ouverte = -1;
    delete maison.dataset.vue;
    pieces.forEach((li) => {
      li.classList.remove('ouverte');
      li.querySelector('.piece-ouvrir').setAttribute('aria-expanded', 'false');
      li.querySelectorAll('.objet, .indice, .meuble-cadeau').forEach((b) => { b.tabIndex = -1; });
    });
    cartel.hidden = true;
    loupe.L = 1;
    viser(-1);
    demarrer();
    if (focus && avant >= 0) pieces[avant].querySelector('.piece-ouvrir').focus({ preventScroll: !large.matches ? false : true });
  }

  pieces.forEach((li, i) => li.querySelector('.piece-ouvrir').addEventListener('click', () => ouvrir(i)));
  cartel.querySelector('.cartel-fermer').addEventListener('click', () => fermer());
  // Clic dans la scène en dehors de la pièce ouverte (paysage, ciel, murs, toit) : retour à la vue
  // d'ensemble (#305). La maquette laisse passer les clics (pointer-events: none), d'où le test sur le
  // cadre de la pièce ; les indices arrêtent leur clic avant, celui qui suit un glissé est annulé plus haut.
  scene.addEventListener('click', (e) => {
    // un clic ailleurs que sur un objet de la pièce la referme : sur un mur, le paysage, ou dans la pièce
    // elle-même, comme un interrupteur (#359)
    if (ouverte < 0 || e.target.closest('.piece-ouvrir, .cartel, button, a, dialog, .univers-loupe')) return;
    fermer({ focus: false });
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || document.querySelector('dialog[open], .billet')) return;
    if (ouverte >= 0) fermer();                       // Échap : on quitte la pièce (#359)
    else if (loupeActive()) { remettreLoupe(); demarrer(); }   // ou la loupe
  });

  /* ----- Objets : pastille ⇄ ligne du cartel ----- */
  function activerObjet(n) {
    const li = pieces[ouverte];
    if (!li) return;
    li.querySelectorAll('.objet').forEach((b) => b.classList.toggle('actif', b.dataset.objet === n));
    contenu.querySelectorAll('.cartel-objets li').forEach((l) => l.classList.toggle('actif', l.dataset.objet === n));
    const ligne = contenu.querySelector(`.cartel-objets li[data-objet="${n}"]`);
    if (ligne) ligne.scrollIntoView({ block: 'nearest', behavior: reduit.matches ? 'auto' : 'smooth' });
  }
  maison.addEventListener('click', (e) => {
    const objet = e.target.closest('.objet');
    if (objet) activerObjet(objet.dataset.objet);
  });
  contenu.addEventListener('pointerover', (e) => {
    const ligne = e.target.closest('.cartel-objets li');
    if (ligne) activerObjet(ligne.dataset.objet);
  });

  /* ----- Orienter la maison (#367) : curseur, stylet ou doigt -----
     Curseur (ou stylet tenu au-dessus de l'écran) : la maison se tourne vers lui. Une fois entré dans la scène, il
     continue de l'orienter partout dans la fenêtre, en-tête compris ; plus haut, on découvre les plafonds, plus bas,
     les planchers. Hors de la fenêtre, le navigateur ne donne plus sa position, sauf bouton enfoncé : la maison
     finit donc son mouvement dans la direction de la sortie. Bouton enfoncé, on la suit même dehors.
     Doigt ou stylet posé : on fait glisser depuis la maison. Départ horizontal, ou bref appui avant de glisser :
     la rotation est alors libre dans les deux sens ; départ vertical : la page défile. */
  const limites = () => (large.matches ? { rx: 20, ry: 18 } : { rx: 12, ry: 18 });   // amplitude réduite, à la demande de Marie (#411)
  const borne = (v, max) => Math.max(-max, Math.min(max, v));
  /* Vers les plafonds, l'œil descend ; il ne passe jamais sous le sol, dont on verrait l'envers (#422). Dans le repère
     de la maison penchée de a, il est à la hauteur e·cos a + P·sin a (e : sa hauteur au repos, P : son recul), à garder
     au-dessus du pied de la maison, avec une marge pour que le pré ne se réduise pas à un trait. */
  function montee() {
    const H = maison.offsetHeight, e = oeilRepos - maison.offsetTop - H / 2, pied = H / 2 - H * 0.07;
    const a = Math.asin(Math.min(1, pied / Math.hypot(e, PERSPECTIVE))) - Math.atan2(e, PERSPECTIVE);
    return Math.max(0, Math.min(limites().rx, a * 180 / Math.PI));
  }
  function orienter(rx, ry) {
    const max = limites();
    tenue = { rx: neige ? Math.min(montee(), Math.max(-max.rx, rx)) : borne(rx, max.rx), ry: borne(ry, max.ry) };
    demarrer();
  }
  let suivi = false;                             // le curseur est entré dans la scène
  const survole = (e) => e.pointerType === 'mouse' || (e.pointerType === 'pen' && !e.buttons);
  addEventListener('pointermove', (e) => {
    if (!survole(e)) return;
    const r = scene.getBoundingClientRect();
    if (!suivi) {
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
      suivi = true;
    }
    if (!visible || ouverte >= 0 || loupeActive()) return;
    if (tournee && !tournee.bouge && Math.hypot(e.clientX - tournee.x, e.clientY - tournee.y) > 6) {
      tournee.bouge = true; glisse = true;
      scene.setPointerCapture?.(e.pointerId);     // le curseur reste suivi hors de la fenêtre
    }
    // au milieu du plancher central (#385) : de face, sans inclinaison ; petit écran : milieu de la scène visible
    const cy = large.matches ? r.top + plancherCentral() : (Math.max(r.top, 0) + Math.min(r.bottom, innerHeight)) / 2;
    const haut = e.clientY < cy && neige ? Math.min(17, montee()) : 17;   // course entière du curseur jusqu'à la limite (#422)
    orienter(-(e.clientY - cy) / (innerHeight / 2) * haut, (e.clientX - (r.left + maison.offsetLeft + maison.offsetWidth / 2)) / (r.width / 2) * 12);
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', (e) => {
    if (!survole(e) || e.buttons || !suivi || !visible || ouverte >= 0 || loupeActive()) return;
    const max = limites(), v = { ...(tenue ?? { rx: 0, ry: 0 }) };
    if (e.clientY <= 0) v.rx = max.rx; else if (e.clientY >= innerHeight - 1) v.rx = -max.rx;
    if (e.clientX <= 0) v.ry = -max.ry; else if (e.clientX >= innerWidth - 1) v.ry = max.ry;
    orienter(v.rx, v.ry);
  });
  let tournee = null;                            // bouton de souris enfoncé sur la scène
  scene.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    glisse = false;
    if (ouverte < 0 && !loupeActive() && !e.target.closest('.univers-loupe')) tournee = { x: e.clientX, y: e.clientY, bouge: false };
  });
  for (const nom of ['pointerup', 'pointercancel']) addEventListener(nom, () => { tournee = null; });

  // Un glissé qui part d'ailleurs (marges, ciel, sol) change de page : balayage.js ignore la zone de la
  // maison ([data-zone-geste]).
  maison.dataset.zoneGeste = '';
  let appui = null;
  let glisse = false;
  const APPUI_LONG = 300;                        // ms : au-delà, le glissé tourne la maison dans tous les sens
  const surMaison = (x, y) => {
    const r = maison.querySelector('.maison-pieces').getBoundingClientRect();
    const t = toit.getBoundingClientRect();
    return x >= r.left && x <= r.right && y >= Math.min(r.top, t.top) && y <= r.bottom;
  };
  scene.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' || ouverte >= 0 || !e.isPrimary || loupeActive()) return;
    glisse = false;
    if (!surMaison(e.clientX, e.clientY)) return;
    appui = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, depart: tenue ?? { rx: reposX(), ry: 0 }, tourne: false };
  });
  addEventListener('pointermove', (e) => {        // sur la fenêtre : le doigt peut passer sur l'en-tête, ou sortir
    if (!appui || e.pointerId !== appui.id) return;
    if (pince || loupeActive()) { appui = null; return; }   // pincement ou loupe : pas de rotation
    const dx = e.clientX - appui.x, dy = e.clientY - appui.y;
    if (!appui.tourne) {
      if (Math.hypot(dx, dy) < 10) return;
      if (e.timeStamp - appui.t < APPUI_LONG && Math.abs(dx) < Math.abs(dy) * 1.2) { appui = null; return; }   // geste vertical : défilement
      appui.tourne = true;
    }
    glisse = true;
    orienter(appui.depart.rx - dy * 0.1, appui.depart.ry + dx * 0.14);
  });
  const lacher = () => {
    if (!appui) return;
    appui = null;                                // la maison reste comme on l'a laissée
    demarrer();
  };
  addEventListener('pointerup', lacher);
  addEventListener('pointercancel', lacher);
  // Après un bref appui sans bouger, le glissé vertical tourne la maison au lieu de faire défiler la page
  scene.addEventListener('touchmove', (e) => {
    if (appui && e.touches.length === 1 && e.cancelable && (appui.tourne || e.timeStamp - appui.t >= APPUI_LONG)) e.preventDefault();
  }, { passive: false });
  scene.addEventListener('click', (e) => {          // le clic qui suit un glissé n'ouvre rien
    if (!glisse) return;
    glisse = false;
    e.stopPropagation();
    e.preventDefault();
  }, true);

  /* ----- Gestes de la loupe (#342) -----
     Deux doigts : pincement (zoom autour du milieu des doigts). Un doigt, loupe active : déplacement ; le
     reste vertical, une fois le bord atteint, fait défiler la page. Souris : Ctrl + molette (ou pincement du
     pavé tactile) autour du pointeur, glisser pour se déplacer. */
  let pince = null;
  let tire = null;
  const milieu = (t) => ({ x: (t[0].clientX + t[1].clientX) / 2, y: (t[0].clientY + t[1].clientY) / 2 });
  const ecartDoigts = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  scene.addEventListener('touchstart', (e) => {
    if (e.touches.length === 2) {
      e.preventDefault();
      appui = null; tire = null;
      pince = { ecart: ecartDoigts(e.touches), m: milieu(e.touches) };
      geste = true;
    } else if (e.touches.length === 1 && loupeActive()) {
      tire = { x: e.touches[0].clientX, y: e.touches[0].clientY, bouge: false };
    }
  }, { passive: false });
  scene.addEventListener('touchmove', (e) => {
    if (pince && e.touches.length === 2) {
      e.preventDefault();
      const m = milieu(e.touches), ec = ecartDoigts(e.touches);
      decaler(m.x - pince.m.x, m.y - pince.m.y);
      zoomer(ec / Math.max(1, pince.ecart), m.x, m.y);
      pince = { ecart: ec, m };
      poserDirect();
    } else if (tire && e.touches.length === 1) {
      const x = e.touches[0].clientX, y = e.touches[0].clientY;
      if (!tire.bouge && Math.hypot(x - tire.x, y - tire.y) < 8) return;
      e.preventDefault();
      tire.bouge = true; glisse = true; geste = true;
      const reste = decaler(x - tire.x, y - tire.y);
      tire.x = x; tire.y = y;
      poserDirect();
      if (Math.abs(reste) > 0.5) scrollBy(0, -reste);
    }
  }, { passive: false });
  const finTouche = (e) => {
    if (pince && e.touches.length < 2) { pince = null; glisse = true; }
    if (tire && e.touches.length === 0) { if (!tire.bouge) glisse = false; tire = null; }
    if (!pince && !tire && geste) { geste = false; maison.removeAttribute('data-geste'); demarrer(); }
  };
  scene.addEventListener('touchend', finTouche);
  scene.addEventListener('touchcancel', finTouche);
  scene.addEventListener('wheel', (e) => {
    if (!e.ctrlKey) return;                         // molette seule : la page défile, comme ailleurs
    e.preventDefault();
    const f = Math.exp(-Math.max(-60, Math.min(60, e.deltaY)) * (e.deltaMode === 1 ? 0.05 : 0.0025));
    geste = true;
    zoomer(f, e.clientX, e.clientY);
    poserDirect();
    geste = false;
    clearTimeout(finMolette);
    finMolette = setTimeout(() => maison.removeAttribute('data-geste'), 250);
    demarrer();
  }, { passive: false });
  let finMolette = 0;
  let souris = null;
  scene.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0 || !loupeActive()) return;
    souris = { x: e.clientX, y: e.clientY, bouge: false, id: e.pointerId };
  });
  addEventListener('pointermove', (e) => {
    if (!souris || e.pointerId !== souris.id) return;
    if (!souris.bouge && Math.hypot(e.clientX - souris.x, e.clientY - souris.y) < 5) return;
    if (!souris.bouge) { souris.bouge = true; scene.setPointerCapture?.(e.pointerId); scene.dataset.tire = ''; }
    glisse = true; geste = true;
    decaler(e.clientX - souris.x, e.clientY - souris.y);
    souris.x = e.clientX; souris.y = e.clientY;
    poserDirect();
  });
  const lacherSouris = () => {
    if (!souris) return;
    if (!souris.bouge) glisse = false;
    souris = null; geste = false;
    maison.removeAttribute('data-geste');
    delete scene.dataset.tire;
    demarrer();
  };
  addEventListener('pointerup', lacherSouris);
  addEventListener('pointercancel', lacherSouris);

  // Bascule de la loupe (#349) : la même que le zoom du pied de page, collée en bas à gauche de l'image ;
  // quand ce coin sort de l'écran, elle suit le bas de la fenêtre (position: sticky), un peu transparente
  const grappe = racine.querySelector('.univers-loupe');
  if (grappe) {
    grappe.hidden = false;
    boutonsLoupe = {
      bloc: grappe,
      plus: grappe.querySelector('[data-loupe="plus"]'),
      moins: grappe.querySelector('[data-loupe="moins"]'),
      normal: grappe.querySelector('[data-loupe="normal"]'),
    };
    let relache = 0;
    grappe.addEventListener('click', (e) => {
      const b = e.target.closest('[data-loupe]');
      if (!b || b.getAttribute('aria-disabled') === 'true') return;
      const c = centreVisible();
      if (b.dataset.loupe === 'normal') {
        remettreLoupe();
        b.classList.remove('zoom-pulse'); void b.offsetWidth; b.classList.add('zoom-pulse');
      } else {
        zoomer(b.dataset.loupe === 'plus' ? 1.6 : 1 / 1.6, c.x, c.y);
        grappe.dataset.appui = b.dataset.loupe;    // la crête file du côté pressé, puis revient (ressort)
        clearTimeout(relache);
        relache = setTimeout(() => { delete grappe.dataset.appui; }, 220);
      }
      demarrer();
    });
    grappe.addEventListener('contextmenu', (e) => e.preventDefault());   // appui long sur écran tactile
    const barreBas = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--barre-h')) * 16 || 48;
    const surveillerColle = () => {
      const bas = scene.getBoundingClientRect().bottom;
      grappe.toggleAttribute('data-colle', bas > innerHeight - barreBas() + 2);
    };
    addEventListener('scroll', surveillerColle, { passive: true });
    addEventListener('resize', surveillerColle);
    surveillerColle();
    majBoutonsLoupe();
  }

  /* ----- Messages (indices, aide) ----- */
  let minuterie = null;
  function annoncer(texte) {
    message.textContent = texte;
    clearTimeout(minuterie);
    minuterie = setTimeout(() => { message.textContent = ''; }, 7000);
  }

  /* ----- Jeu des indices ----- */
  const CLE = 'univers-indices';
  let trouves = new Set();
  try { trouves = new Set(JSON.parse(sessionStorage.getItem(CLE) || '[]')); } catch { /* stockage indisponible */ }
  function enregistrer() { try { sessionStorage.setItem(CLE, JSON.stringify([...trouves])); } catch { /* stockage indisponible : tant pis */ } }
  const nombreTrouves = () => indices.filter((b) => trouves.has(b.dataset.indice)).length;
  function afficherCompte() {
    compteur.textContent = String(nombreTrouves());
    indices.forEach((b) => b.classList.toggle('trouve', trouves.has(b.dataset.indice)));
  }
  afficherCompte();

  maison.addEventListener('click', (e) => {
    const b = e.target.closest('.indice');
    if (!b) return;
    e.stopPropagation();
    const nouveau = !trouves.has(b.dataset.indice);
    trouves.add(b.dataset.indice);
    b.classList.remove('revele', 'piste');
    enregistrer();
    afficherCompte();
    let texte = b.dataset.texte;
    if (nouveau && nombreTrouves() === indices.length) texte += t(` Bravo, les ${totalLettres} indices sont trouvés !`, ` Well done, you found all ${totalLettres} clues!`);
    annoncer(texte);
  });

  function pisteSuivante() {
    const b = indices.find((x) => !trouves.has(x.dataset.indice));
    if (!b) { annoncer(t('Tous les indices sont déjà trouvés !', 'All the clues have already been found!')); return; }
    const li = b.closest('.piece');
    if (li) {
      const i = pieces.indexOf(li);
      if (ouverte !== i) ouvrir(i, { focus: false });
      annoncer(t(`Regardez bien du côté de ${nomPiece(li)}…`, `Take a close look at ${nomPiece(li)}…`));
    } else {
      if (ouverte >= 0) fermer({ focus: false });
      annoncer(b.dataset.indice === 'ficelle'
        ? t('Levez les yeux vers le toit…', 'Look up at the roof…')
        : t('Regardez le socle de la maquette…', 'Look at the base of the model…'));
    }
    b.classList.remove('piste');
    void b.offsetWidth;                              // relance l'animation
    setTimeout(() => b.classList.add('piste'), reduit.matches ? 0 : 650);
  }

  function reponses() {
    const restants = indices.filter((b) => !trouves.has(b.dataset.indice));
    restants.forEach((b) => b.classList.add('revele'));
    annoncer(restants.length
      ? t('Les indices restants sont entourés : ouvrez les pièces et cliquez dessus pour lire l’explication.',
          'The remaining clues are circled: open the rooms and click them to read why.')
      : t('Tous les indices sont déjà trouvés !', 'All the clues have already been found!'));
  }

  function remettreAZero() {
    trouves.clear();
    enregistrer();
    indices.forEach((b) => b.classList.remove('revele', 'piste'));
    afficherCompte();
    if (ouverte >= 0) fermer({ focus: false });
    annoncer(t('Partie remise à zéro : à vous de jouer !', 'Game reset: your turn!'));
  }

  /* ----- Commandes ----- */
  const aidePause = racine.querySelector('#aide-pause');
  racine.querySelector('.univers-commandes').addEventListener('click', (e) => {
    const b = e.target.closest('[data-action]');
    if (!b) return;
    const n = pieces.length;
    switch (b.dataset.action) {
      case 'precedente': ouvrir(ouverte < 0 ? n - 1 : (ouverte - 1 + n) % n, { focus: false }); break;
      case 'suivante':   ouvrir(ouverte < 0 ? 0 : (ouverte + 1) % n, { focus: false }); break;
      case 'ensemble':   fermer({ focus: false }); break;
      case 'pause':
        pause = !pause;
        b.setAttribute('aria-pressed', String(pause));
        b.querySelector('span').textContent = pause ? t('Reprendre', 'Resume') : t('Pause', 'Pause');
        // l'explication suit le bouton (#466) : info-bulle, et texte sous les boutons sur écran tactile
        b.dataset.infobulle = pause
          ? t('Remet la maison en mouvement : elle tourne à nouveau quand vous bougez', 'Sets the house moving: it turns again as you move')
          : t('Immobilise la maison : elle ne tourne plus quand vous bougez', 'Holds the house still: it no longer turns as you move');
        aidePause.querySelector('strong').textContent = b.querySelector('span').textContent;
        aidePause.querySelector('span').textContent = pause
          ? t('remet la maison en mouvement, elle tourne à nouveau quand vous bougez', 'sets the house moving, it turns again as you move')
          : t('immobilise la maison, elle ne tourne plus quand vous bougez', 'holds the house still, it no longer turns as you move');
        demarrer();
        break;
      case 'indice':   pisteSuivante(); break;
      case 'reponses': reponses(); break;
      case 'zero':     remettreAZero(); break;
      default: break;
    }
  });

  /* ----- Carte de mes voyages (#179) ----- */
  // Le lien mène au fichier SVG (repli sans JavaScript) ; ici, la carte est insérée dans la page
  // pour suivre le thème clair ou sombre, puis montrée dans un dialogue (×, Échap, clic sur le voile).
  const dialogueCarte = document.querySelector('.carte-voyages');
  if (dialogueCarte && typeof dialogueCarte.showModal === 'function') {
    const corps = dialogueCarte.querySelector('.carte-voyages-corps');
    let chargee = false;
    async function charger() {
      if (chargee) return;
      try {
        const reponse = await fetch(corps.dataset.source);
        if (!reponse.ok) throw new Error(String(reponse.status));
        corps.innerHTML = await reponse.text();
        chargee = true;
      } catch {
        // carte indisponible (hors ligne…) : simple lien vers l'image
        corps.innerHTML = `<p class="carte-voyages-attente"><a href="${corps.dataset.source}">${t('Ouvrir la carte', 'Open the map')}</a></p>`;
      }
    }
    document.addEventListener('click', (e) => {
      const lien = e.target.closest('[data-carte-voyages]');
      if (!lien || e.ctrlKey || e.metaKey || e.shiftKey || e.button > 0) return;
      e.preventDefault();
      dialogueCarte.showModal();
      charger();
    });
    dialogueCarte.addEventListener('click', (e) => {
      if (e.target === dialogueCarte || e.target.closest('.carte-voyages-fermer')) dialogueCarte.close();
    });
  }

  /* ----- Redimensionnement, visibilité, préférences ----- */
  new ResizeObserver(() => {
    mesurer();
    viser(ouverte);                               // recadre aussi la loupe (#342)
    demarrer();
  }).observe(scene);
  large.addEventListener('change', () => { tenue = null; viser(ouverte); demarrer(); });
  reduit.addEventListener('change', demarrer);
  new IntersectionObserver((entrees) => {
    visible = entrees[0].isIntersecting;
    if (visible) demarrer();
  }).observe(scene);

  mesurer();
  appliquer();
  demarrer();

  /* ----- Arrivée sur une pièce précise (univers.html#piece-sellerie, depuis la recherche du site, #434) ----- */
  const allerALaPiece = () => {
    const i = pieces.findIndex((li) => location.hash === `#piece-${li.dataset.piece}`);
    if (i >= 0 && i !== ouverte) ouvrir(i);
  };
  allerALaPiece();
  addEventListener('hashchange', allerALaPiece);
})();
