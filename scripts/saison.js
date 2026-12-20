/* =====================================================================
   saison.js — neige saisonnière (#251)
   ---------------------------------------------------------------------
   Chargé par tete.js seulement du 20 décembre au 3 janvier inclus
   (calendrier civil, heure locale du visiteur) : hors saison, ce fichier
   n'est même pas téléchargé.
   · Quelques flocons translucides, en 4 tailles, aux formes réalistes à
     symétrie d'ordre 6 (étoile simple, plaque étoilée, plaque à secteurs,
     dendrite, fougère), tombent en surcouche sur toute la page.
   · Animation CSS cyclique infinie : chute, balancement, dérive, rotation
     et bascule ont chacune leur durée, sans multiple commun proche ; le
     motif d'ensemble ne se répète qu'au bout de très longtemps.
   · Seule interaction : le déplacement de la souris crée des turbulences
     qui font légèrement tourbillonner les flocons proches, puis ils
     reprennent leur chute. Aucun clic n'est intercepté (pointer-events: none) :
     il atteint l'élément de la page situé dessous.
   · Distinct de l'easter egg « Let it snow » (contact-eggs.js) : ni givre,
     ni congères, et ni Échap ni « Arrêter la neige » ne l'arrêtent.
   · Rien ne s'affiche à l'impression ni si l'appareil demande moins d'animations.
   ===================================================================== */
(() => {
  'use strict';

  if (document.querySelector('.saison-neige')) {
    return;
  }

  const hasard = (min, max) => min + Math.random() * (max - min);
  const choisir = (liste) => liste[Math.floor(Math.random() * liste.length)];
  const fixe = (n) => (Math.round(n * 10) / 10).toString();

  /* ---------- 1. Formes des flocons ---------- */
  // Un bras est dessiné vers le haut (y négatif), puis répété 6 fois, tous les 60°.
  const COS30 = Math.sqrt(3) / 2;

  /** Segment qui part de l'axe du bras (0, y), oblique à 60° vers l'extérieur, côté gauche et côté droit. */
  const branches = (y, longueur) => [
    [0, y, COS30 * longueur, y - longueur / 2],
    [0, y, -COS30 * longueur, y - longueur / 2],
  ];

  /** Hexagone (sommet vers le haut) de centre (cx, cy) et de rayon r. */
  const hexagone = (cx, cy, r) => Array.from({ length: 6 }, (_, k) => {
    const a = (Math.PI / 3) * k - Math.PI / 2;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  });

  const FORMES = {
    // Petite étoile à bouts fourchus : lisible même en tout petit
    etoile: {
      bras: [[0, 0, 0, -44], ...branches(-30, 11)],
      plaques: [hexagone(0, 0, 6)],
    },
    // Plaque étoilée : bras courts terminés par de petites plaques hexagonales
    plaque: {
      bras: [[0, -11, 0, -31], ...branches(-21, 7)],
      plaques: [hexagone(0, 0, 12), hexagone(0, -38, 8)],
    },
    // Plaque à secteurs : grand hexagone, arêtes vers les sommets et nervures parallèles aux bords
    secteurs: {
      bras: [[0, 0, 0, -40],
        ...[[-12, 15], [-22, 10], [-31, 5]].flatMap(([y, l]) => [
          [0, y, COS30 * l, y + l / 2], [0, y, -COS30 * l, y + l / 2]])],
      plaques: [hexagone(0, 0, 40)],
      unique: true,                              // la plaque n'est dessinée qu'une fois, pas 6
    },
    // Dendrite étoilée : branches de plus en plus courtes et brindilles parallèles au bras
    dendrite: {
      bras: [[0, -5, 0, -46],
        ...[[-15, 14], [-24, 12], [-32, 9], [-39, 6], [-44, 3]].flatMap(([y, l]) => branches(y, l)),
        [COS30 * 8, -19, COS30 * 8, -24], [-COS30 * 8, -19, -COS30 * 8, -24]],
      plaques: [hexagone(0, 0, 6)],
    },
    // Dendrite en fougère : nombreuses branches serrées
    fougere: {
      bras: [[0, -4, 0, -47],
        ...Array.from({ length: 8 }, (_, i) => {
          const t = i / 7;
          return branches(-11 - t * 33, 2 + 8.5 * Math.sin(Math.PI * Math.min(1, 0.15 + t)) * (1 - 0.4 * t));
        }).flat()],
      plaques: [hexagone(0, 0, 5)],
    },
  };

  /** Fait tourner un point de « angle » radians autour du centre. */
  const tourner = ([x, y], angle) => [
    x * Math.cos(angle) - y * Math.sin(angle),
    x * Math.sin(angle) + y * Math.cos(angle),
  ];

  /** Tracés SVG d'une forme, ses 6 bras compris. */
  function traces(forme) {
    let lignes = '';
    let plaques = '';
    for (let k = 0; k < 6; k++) {
      const a = (Math.PI / 3) * k;
      for (const [x1, y1, x2, y2] of forme.bras) {
        const [a1, b1] = tourner([x1, y1], a);
        const [a2, b2] = tourner([x2, y2], a);
        lignes += `M${fixe(a1)} ${fixe(b1)}L${fixe(a2)} ${fixe(b2)}`;
      }
      if (!forme.unique || k === 0) {
        for (const plaque of forme.plaques) {
          plaques += `M${plaque.map((p) => tourner(p, forme.unique ? 0 : a).map(fixe).join(' ')).join('L')}Z`;
        }
      }
    }
    // Les traits n'ont pas de remplissage ; les plaques héritent du remplissage choisi par <use>.
    return `<path fill="none" d="${lignes}"/><path d="${plaques}"/>`;
  }

  /* ---------- 2. Tailles : du plus lointain (petit, lent, pâle) au plus proche ---------- */
  const TAILLES = [
    { px: 9, trait: 8, contour: 15, opacite: 0.5, chute: [30, 40], effet: 0.45, formes: ['etoile', 'plaque'] },
    { px: 14, trait: 6, contour: 11, opacite: 0.6, chute: [22, 29], effet: 0.65, formes: ['etoile', 'plaque', 'secteurs'] },
    { px: 21, trait: 4.4, contour: 8, opacite: 0.7, chute: [16, 21], effet: 0.85, formes: ['dendrite', 'secteurs', 'plaque'] },
    { px: 30, trait: 3.4, contour: 6.2, opacite: 0.78, chute: [12, 15.5], effet: 1, formes: ['dendrite', 'fougere', 'secteurs'] },
  ];
  const REPARTITION = [0.36, 0.3, 0.2, 0.14];    // part de chaque taille : surtout des petits flocons

  /* ---------- 3. Styles ---------- */
  const style = document.createElement('style');
  style.textContent = `
    .saison-neige { position: fixed; inset: 0; z-index: 96; pointer-events: none; overflow: hidden; contain: strict;
      --sn-blanc: #fff; --sn-plaque: rgb(255 255 255 / 0.5); --sn-contour: hsl(210 32% 46% / 0.5); }
    html[data-theme="sombre"] .saison-neige { --sn-contour: hsl(210 45% 78% / 0.3); --sn-plaque: rgb(255 255 255 / 0.42); }
    .saison-neige * { pointer-events: none; }
    .sn-derive { position: absolute; top: 0; left: calc(var(--x) - var(--taille) / 2);
      animation: sn-derive var(--d-derive) ease-in-out var(--r-derive) infinite; }
    .sn-balance { animation: sn-balance var(--d-balance) ease-in-out var(--r-balance) infinite alternate; }
    .sn-chute { animation: sn-chute var(--d-chute) linear var(--r-chute) infinite; }
    .sn-flocon { display: block; width: var(--taille); height: var(--taille); opacity: var(--opacite); overflow: visible; will-change: transform;
      animation: sn-tourne var(--d-tourne) linear var(--r-tourne) infinite,
                 sn-bascule var(--d-bascule) ease-in-out var(--r-bascule) infinite alternate; }
    .sn-flocon use { stroke-linecap: round; stroke-linejoin: round; }
    .sn-flocon .sn-contour { fill: none; stroke: var(--sn-contour); stroke-width: var(--contour); }
    .sn-flocon .sn-corps { fill: var(--sn-plaque); stroke: var(--sn-blanc); stroke-width: var(--trait); }
    @keyframes sn-chute { from { translate: 0 calc(-1 * var(--taille) - 12px); } to { translate: 0 calc(100vh + 12px); } }
    @keyframes sn-balance { from { translate: calc(-1 * var(--balance)) 0; } to { translate: var(--balance) 0; } }
    @keyframes sn-derive { 0%, 100% { translate: 0 0; } 25% { translate: var(--a1) 0; } 50% { translate: var(--a2) 0; } 75% { translate: var(--a3) 0; } }
    @keyframes sn-tourne { from { rotate: 0deg; } to { rotate: var(--sens); } }
    @keyframes sn-bascule { from { scale: 1 1; } to { scale: var(--bascule) 1; } }
    @media (prefers-reduced-motion: reduce) { .saison-neige { display: none; } }
    @media print { .saison-neige { display: none; } }
    @supports not (translate: 0) { .saison-neige { display: none; } }`;
  document.head.append(style);

  /* ---------- 4. Les flocons ---------- */
  const nombre = Math.max(6, Math.min(16, Math.round(window.innerWidth / 90)));

  // Tailles selon la répartition, mélangées ; positions réparties en colonnes avec un peu de hasard.
  const tailles = REPARTITION.flatMap((part, i) => Array(Math.round(part * nombre)).fill(i));
  while (tailles.length < nombre) tailles.push(0);
  tailles.length = nombre;
  for (let i = tailles.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [tailles[i], tailles[j]] = [tailles[j], tailles[i]];
  }

  const formesUtiles = new Set();
  const flocons = tailles.map((indice, i) => {
    const taille = TAILLES[indice];
    const forme = choisir(taille.formes);
    formesUtiles.add(forme);
    const chute = hasard(...taille.chute);
    const derive = hasard(47, 113);
    const tourne = hasard(18, 46);
    const bascule = hasard(3.1, 6.9);
    const balance = hasard(3.7, 8.3);
    const vw = (min, max) => `${fixe(hasard(min, max) * (Math.random() < 0.5 ? -1 : 1))}vw`;
    const variables = {
      '--x': `${fixe(((i + hasard(0.1, 0.9)) / nombre) * 100)}%`,
      '--taille': `${taille.px}px`, '--opacite': taille.opacite,
      '--trait': taille.trait, '--contour': taille.contour,
      '--d-chute': `${fixe(chute)}s`, '--r-chute': `-${fixe(hasard(0, chute))}s`,
      '--d-derive': `${fixe(derive)}s`, '--r-derive': `-${fixe(hasard(0, derive))}s`,
      '--a1': vw(2, 7), '--a2': vw(1, 9), '--a3': vw(2, 6),
      '--d-balance': `${fixe(balance)}s`, '--r-balance': `-${fixe(hasard(0, balance))}s`,
      '--balance': `${fixe(hasard(5, 14))}px`,
      '--d-tourne': `${fixe(tourne)}s`, '--r-tourne': `-${fixe(hasard(0, tourne))}s`,
      '--sens': Math.random() < 0.5 ? '360deg' : '-360deg',
      '--d-bascule': `${fixe(bascule)}s`, '--r-bascule': `-${fixe(hasard(0, bascule))}s`,
      '--bascule': fixe(hasard(0.72, 0.92)),
    };
    const css = Object.entries(variables).map(([nom, valeur]) => `${nom}: ${valeur}`).join('; ');
    return `<div class="sn-derive" style="${css}"><div class="sn-balance"><div class="sn-chute"><div class="sn-remous">`
      + `<svg class="sn-flocon" data-effet="${taille.effet}" viewBox="0 0 100 100" focusable="false">`
      + `<use class="sn-contour" href="#sn-${forme}"/><use class="sn-corps" href="#sn-${forme}"/></svg>`
      + '</div></div></div></div>';
  });

  const symboles = [...formesUtiles]
    .map((nom) => `<symbol id="sn-${nom}" viewBox="-50 -50 100 100" overflow="visible">${traces(FORMES[nom])}</symbol>`)
    .join('');

  const calque = document.createElement('div');
  calque.className = 'saison-neige';
  calque.setAttribute('aria-hidden', 'true');
  calque.innerHTML = `<svg width="0" height="0" style="position: absolute"><defs>${symboles}</defs></svg>${flocons.join('')}`;

  /* ---------- 5. Turbulences au passage de la souris ---------- */
  // Chaque flocon a un petit écart (position et rotation) ajouté à sa chute, rappelé vers zéro
  // par un ressort amorti : un coup de souris le fait tourbillonner, puis il reprend sa route.
  const RAYON = 150;                             // portée de la turbulence autour du pointeur (px)
  const RAIDEUR = 5.5;                           // rappel vers la trajectoire normale
  const AMORTI = 1.9;                            // amortissement (sous-critique : il décrit une boucle)
  const ECART_MAXI = 70;                         // écart maximal (px), pour rester « léger »
  const etats = [];
  let pointeur = null;                           // dernière position et vitesse de la souris
  let boucle = null;
  let avant = null;                             // instant de l'image précédente

  function animerRemous(t) {
    const dt = avant === null ? 0.016 : Math.max(0.001, Math.min(0.05, (t - avant) / 1000));
    avant = t;
    let actif = false;
    const souffle = pointeur;
    pointeur = null;
    for (const e of etats) {
      if (souffle) {
        const boite = e.flocon.getBoundingClientRect();
        const rx = boite.left + boite.width / 2 - souffle.x;
        const ry = boite.top + boite.height / 2 - souffle.y;
        const d = Math.hypot(rx, ry);
        if (d < RAYON) {
          const f = (1 - d / RAYON) ** 2 * e.effet;
          const vitesse = Math.hypot(souffle.vx, souffle.vy);
          // Sens du tourbillon : de quel côté de la trajectoire de la souris se trouve le flocon
          const sens = Math.sign(rx * souffle.vy - ry * souffle.vx) || 1;
          const ux = d ? rx / d : 0;
          const uy = d ? ry / d : 0;
          e.vx += (souffle.vx * 0.05 - uy * sens * vitesse * 0.04) * f;
          e.vy += (souffle.vy * 0.05 + ux * sens * vitesse * 0.04) * f;
          e.w += sens * vitesse * 0.35 * f;
        }
      }
      e.vx += (-RAIDEUR * e.x - AMORTI * e.vx) * dt;
      e.vy += (-RAIDEUR * e.y - AMORTI * e.vy) * dt;
      e.w += (-RAIDEUR * e.a - AMORTI * e.w) * dt;
      e.x = Math.max(-ECART_MAXI, Math.min(ECART_MAXI, e.x + e.vx * dt));
      e.y = Math.max(-ECART_MAXI, Math.min(ECART_MAXI, e.y + e.vy * dt));
      e.a = Math.max(-120, Math.min(120, e.a + e.w * dt));
      const energie = Math.abs(e.x) + Math.abs(e.y) + Math.abs(e.vx) + Math.abs(e.vy) + Math.abs(e.a) + Math.abs(e.w);
      if (energie > 0.05) {
        actif = true;
        e.remous.style.translate = `${e.x.toFixed(2)}px ${e.y.toFixed(2)}px`;
        e.remous.style.rotate = `${e.a.toFixed(2)}deg`;
      } else if (e.remous.style.translate) {
        Object.assign(e, { x: 0, y: 0, vx: 0, vy: 0, a: 0, w: 0 });
        e.remous.style.translate = '';
        e.remous.style.rotate = '';
      }
    }
    boucle = actif || pointeur ? requestAnimationFrame(animerRemous) : null;
  }

  let precedent = null;
  function souffler(evenement) {
    if (evenement.pointerType !== 'mouse') {
      return;                                    // seule la souris crée des turbulences
    }
    const t = evenement.timeStamp;
    if (precedent && t > precedent.t) {
      const dt = Math.max(0.008, (t - precedent.t) / 1000);
      const borne = (v) => Math.max(-2500, Math.min(2500, v));
      pointeur = {
        x: evenement.clientX, y: evenement.clientY,
        vx: borne((evenement.clientX - precedent.x) / dt), vy: borne((evenement.clientY - precedent.y) / dt),
      };
      if (!boucle) {
        avant = null;
        boucle = requestAnimationFrame(animerRemous);
      }
    }
    precedent = { x: evenement.clientX, y: evenement.clientY, t };
  }

  function installer() {
    document.body.append(calque);
    for (const remous of calque.querySelectorAll('.sn-remous')) {
      const flocon = remous.firstElementChild;
      etats.push({ remous, flocon, effet: Number(flocon.dataset.effet), x: 0, y: 0, vx: 0, vy: 0, a: 0, w: 0 });
    }
    addEventListener('pointermove', souffler, { passive: true });
  }

  if (document.body) {
    installer();
  } else {
    document.addEventListener('DOMContentLoaded', installer, { once: true });
  }
})();
