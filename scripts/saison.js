/* =====================================================================
   saison.js — neige saisonnière (#251, #257)
   ---------------------------------------------------------------------
   Chargé par tete.js seulement du 20 décembre au 3 janvier inclus
   (calendrier civil, heure locale du visiteur) : hors saison, ce fichier
   n'est même pas téléchargé.
   · Flocons translucides, en 4 tailles, aux formes réalistes à symétrie
     d'ordre 6 (étoile simple, plaque étoilée, plaque à secteurs, dendrite,
     fougère), en surcouche sur toute la page.
   · Les petits tombent plus vite (moins de portance) et presque droit ;
     plus un flocon est grand, plus il descend en zigzag ou en spirale,
     comme une feuille morte. Un vent doux et changeant les fait dériver.
   · Collisions entre les flocons du premier plan (les deux plus grandes
     tailles) : les plaques à secteurs (hexagones) rebondissent légèrement ;
     les formes dentées peuvent s'accrocher, en amas de trois au plus.
   · Simulation image par image (requestAnimationFrame), sans fin et sans
     répétition : chaque flocon repart en haut, ailleurs, avec un autre rythme.
   · Seule interaction : le déplacement de la souris crée des turbulences
     qui font tourbillonner les flocons proches (#291) : un tourbillon naît
     au passage du curseur, les flocons tournent autour, puis il s'éteint.
     Geste rapide : tour rapide, puis un peu d'élan qui s'amortit lentement,
     sans jamais lancer le flocon hors champ. Geste lent : tour plus calme,
     vite amorti. Un flocon que le curseur touche vraiment (le trajet passe
     sur son cœur) y reste collé par le gel un dixième de seconde (#297),
     puis repart doucement. Les amas accrochés, plus portés par l'air, tombent moins
     vite et virevoltent en huit. Le stylet et le doigt font de même que la
     souris (#347). Un clic sur un flocon le broie : ses éclats de givre
     retombent à pic (#345). Aucun clic n'est intercepté
     (pointer-events: none) : il atteint l'élément de la page situé dessous.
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

  /* ---------- 2. Tailles : vitesse, sinuosité et place dans les collisions ---------- */
  // vitesse : chute en px/s (les petits, moins portés par l'air, tombent plus vite) ;
  // ampli et pulsation : balancement latéral (feuille morte pour les grands) ;
  // proche : premier plan, seul concerné par les rebonds et les amas.
  const TAILLES = [
    { px: 9, trait: 8, contour: 15, opacite: 0.5, vitesse: [96, 122], ampli: [1, 3], puls: [1.6, 2.6], effet: 0.45, proche: false, formes: ['etoile', 'plaque'] },
    { px: 13, trait: 6.2, contour: 11.4, opacite: 0.6, vitesse: [74, 94], ampli: [4, 8], puls: [1.3, 2], effet: 0.65, proche: false, formes: ['etoile', 'plaque', 'secteurs'] },
    { px: 18, trait: 4.8, contour: 8.8, opacite: 0.7, vitesse: [50, 62], ampli: [26, 42], puls: [1.7, 2.4], effet: 0.85, proche: true, formes: ['dendrite', 'secteurs', 'plaque'] },
    { px: 24, trait: 3.8, contour: 7, opacite: 0.78, vitesse: [36, 46], ampli: [42, 68], puls: [1.4, 2], effet: 1, proche: true, formes: ['dendrite', 'fougere', 'secteurs'] },
  ];
  const REPARTITION = [0.34, 0.3, 0.21, 0.15];   // surtout des petits flocons
  const DENTEES = new Set(['etoile', 'plaque', 'dendrite', 'fougere']);   // peuvent s'accrocher
  const AMAS_MAXI = 3;

  /* ---------- 3. Styles ---------- */
  const style = document.createElement('style');
  style.textContent = `
    .saison-neige { position: fixed; inset: 0; z-index: 96; pointer-events: none; overflow: hidden; contain: strict;
      --sn-blanc: #fff; --sn-plaque: rgb(255 255 255 / 0.5); --sn-contour: hsl(210 32% 46% / 0.5); }
    html[data-theme="sombre"] .saison-neige { --sn-contour: hsl(210 45% 78% / 0.3); --sn-plaque: rgb(255 255 255 / 0.42); }
    .saison-neige * { pointer-events: none; }
    .sn-eclat { position: absolute; border-radius: 40% 40% 50% 50% / 15% 15% 85% 85%; background: linear-gradient(hsl(200 80% 97%), hsl(205 70% 84%)); box-shadow: 0 0 2px hsl(200 90% 96% / 0.9); }
    .sn-flocon { position: absolute; left: 0; top: 0; display: block; width: var(--taille); height: var(--taille);
      opacity: var(--opacite); overflow: visible; will-change: transform; transform: translate3d(-100px, -100px, 0); }
    .sn-flocon use { stroke-linecap: round; stroke-linejoin: round; }
    .sn-flocon .sn-contour { fill: none; stroke: var(--sn-contour); stroke-width: var(--contour); }
    .sn-flocon .sn-corps { fill: var(--sn-plaque); stroke: var(--sn-blanc); stroke-width: var(--trait); }
    @media (prefers-reduced-motion: reduce) { .saison-neige { display: none; } }
    @media print { .saison-neige { display: none; } }`;
  document.head.append(style);

  /* ---------- 4. Les flocons ---------- */
  let largeur = window.innerWidth;
  let hauteur = window.innerHeight;
  const nombre = Math.round(1.5 * Math.max(8, Math.min(22, Math.round(largeur / 68))));   // × 1,5 (#340) : 12 à 33 flocons

  const indicesTailles = REPARTITION.flatMap((part, i) => Array(Math.round(part * nombre)).fill(i));
  while (indicesTailles.length < nombre) indicesTailles.push(0);
  indicesTailles.length = nombre;
  // Au moins 4 flocons au premier plan, même sur un écran étroit : sinon les rencontres sont trop rares (#261)
  for (let i = 0; indicesTailles.filter((t) => t >= 2).length < 4 && i < nombre; i++) {
    if (indicesTailles[i] === 0) indicesTailles[i] = 2;
  }

  const formesUtiles = new Set();
  const flocons = indicesTailles.map((indice) => {
    const taille = TAILLES[indice];
    const forme = choisir(taille.formes);
    formesUtiles.add(forme);
    return { taille, forme, dentee: DENTEES.has(forme), r: taille.px * 0.46, amas: null };
  });

  const symboles = [...formesUtiles]
    .map((nom) => `<symbol id="sn-${nom}" viewBox="-50 -50 100 100" overflow="visible">${traces(FORMES[nom])}</symbol>`)
    .join('');
  const calque = document.createElement('div');
  calque.className = 'saison-neige';
  calque.setAttribute('aria-hidden', 'true');
  calque.innerHTML = `<svg width="0" height="0" style="position: absolute"><defs>${symboles}</defs></svg>`
    + flocons.map((f) => `<svg class="sn-flocon" viewBox="0 0 100 100" focusable="false" style="--taille: ${f.taille.px}px; `
      + `--opacite: ${f.taille.opacite}; --trait: ${f.taille.trait}; --contour: ${f.taille.contour}">`
      + `<use class="sn-contour" href="#sn-${f.forme}"/><use class="sn-corps" href="#sn-${f.forme}"/></svg>`).join('');

  /** (Re)lance un flocon : en haut de l'écran, ou n'importe où au premier affichage. */
  function lancer(f, partout) {
    const t = f.taille;
    Object.assign(f, {
      bx: hasard(-0.05, 1.05) * largeur,                     // abscisse de base (sans le balancement)
      y: partout ? hasard(-0.1, 1) * hauteur : -t.px - hasard(0, hauteur * 0.25),
      vitesse: hasard(...t.vitesse),
      ampli: hasard(...t.ampli),
      puls: hasard(...t.puls) * (Math.random() < 0.5 ? -1 : 1),
      phase: hasard(0, 6.28),
      // les grands : zigzag (feuille qui se balance) ou spirale (hélice qui s'éloigne et revient)
      mode: t.proche && Math.random() < 0.45 ? 'spirale' : 'zigzag',
      angle: hasard(0, 360),
      rotation: hasard(8, 40) * (Math.random() < 0.5 ? -1 : 1),   // degrés par seconde
      vx: 0, vy: 0, w: 0, tour: null, colle: null,              // vitesses ajoutées (rebonds), amorties ; tourbillon ; gel
      amas: null, decalX: 0, decalY: 0, decalA: 0, repos: 0,
    });
    // Plus d’un grand flocon sur deux repart juste au-dessus d'un autre grand, un peu plus vite :
    // il le rattrape, et ils se heurtent (rebond ou accroche) quelques secondes plus tard.
    if (!partout && t.proche && Math.random() < 0.6) {
      const cible = choisirCible(f);
      if (cible) {
        f.bx = cible.bx + hasard(-0.6, 0.6) * (f.r + cible.r);
        f.y = cible.y - hasard(60, 160);
        f.vitesse = cible.vitesse * hasard(1.2, 1.4);
        f.mode = 'zigzag';
        f.ampli = Math.min(f.ampli, cible.ampli);
        f.puls = cible.puls;
        f.phase = cible.phase;
      }
    }
  }
  function choisirCible(f) {
    const libres = flocons.filter((g) => g !== f && g.taille.proche && !g.amas && g.y > 0 && g.y < hauteur * 0.35);
    return libres.length ? choisir(libres) : null;
  }
  flocons.forEach((f) => lancer(f, true));

  /* ---------- 5. Mouvement ---------- */
  const amas = new Set();                        // { membres, x, y, angle, rotation, vitesse, vx, vy, w, phase, puls }
  let temps = 0;

  /** Position et orientation affichées d'un flocon libre (balancement compris). */
  function poseLibre(f) {
    const s = Math.sin(f.phase), c = Math.cos(f.phase);
    let echelle = 1, bascule = 0, ecrase = 1;
    if (f.mode === 'spirale') {
      echelle = 1 + 0.16 * c;                    // il s'éloigne puis revient
    } else {
      bascule = 38 * c * Math.min(1, f.ampli / 30);   // la feuille penche dans le sens où elle glisse
      ecrase = 1 - 0.35 * Math.abs(s) * Math.min(1, f.ampli / 30);   // et se présente de profil aux extrémités
    }
    return { x: f.bx + f.ampli * s, y: f.y, a: f.angle + bascule, echelle, ecrase };
  }

  /** Position absolue d'un membre d'amas. */
  function poseMembre(f) {
    const g = f.amas, rad = (g.angle * Math.PI) / 180, cs = Math.cos(rad), sn = Math.sin(rad);
    // huit couché (Lissajous 1:2) ; l'amas penche dans le sens où il glisse
    return { x: g.x + f.decalX * cs - f.decalY * sn + g.ampli * Math.sin(g.phase),
      y: g.y + f.decalX * sn + f.decalY * cs + g.ampli * 0.32 * Math.sin(2 * g.phase),
      a: g.angle + f.decalA + 26 * Math.cos(g.phase), echelle: 1, ecrase: 1 };
  }
  const pose = (f) => (f.amas ? poseMembre(f) : poseLibre(f));

  const vent = (t) => 9 * Math.sin(t / 23) + 6 * Math.sin(t / 61 + 1.3) + 3 * Math.sin(t / 7.7);   // px/s, doux et changeant
  const freiner = (v, dt, k) => v * Math.exp(-k * dt);

  /* Tourbillon d'un flocon ou d'un amas (#291) : centre où est passé le curseur, qui descend avec
     le flocon (le cercle reste un cercle) ; vitesse angulaire om (rad/s) amortie (kOm) ; une légère
     aspiration vers le centre en fait une spirale ; la dérive laissée par le geste (dx, dy), bornée,
     s'amortit vite après un geste lent, plus lentement après un geste rapide (kDerive). */
  function tourbillon(c, px, py, dt) {
    const t = c.tour;
    if (!t) return [0, 0];
    t.y += c.vitesse * dt * 0.8;
    const rx = px - t.x, ry = py - t.y;
    const vx = -t.om * ry - 0.35 * Math.abs(t.om) * rx + t.dx;
    const vy = t.om * rx - 0.35 * Math.abs(t.om) * ry + t.dy;
    t.om *= Math.exp(-t.kOm * dt);
    t.dx *= Math.exp(-t.kDerive * dt); t.dy *= Math.exp(-t.kDerive * dt);
    if (Math.abs(t.om) < 0.05 && Math.hypot(t.dx, t.dy) < 2) c.tour = null;
    return [vx, vy];
  }

  /* Gel (#291, #297) : collé au curseur, le flocon (ou l'amas) suit la souris sans balancer ; au bout
     d'un dixième de seconde, il repart avec un petit tourbillon qui garde un peu l'élan du curseur. */
  const GEL = 0.1;                               // durée du gel (s)
  const CONTACT = 0.7;                           // contact : le curseur passe à moins de 70 % du rayon
  function gel(c) {
    const g = c.colle;
    if (!g) return false;
    if (temps < g.fin) {
      if (c.membres) { c.x = souris.x + g.ax; c.y = souris.y + g.ay; } else { c.bx = souris.x + g.ax; c.y = souris.y + g.ay; }
      return true;
    }
    c.colle = null;
    const v = Math.hypot(souris.vx, souris.vy), elan = Math.min(v * 0.05, 45);
    c.tour = { x: souris.x, y: souris.y, om: (Math.random() < 0.5 ? -1 : 1) * 1.6, kOm: 2.4, kDerive: 2.2,
      dx: v ? (souris.vx / v) * elan : 0, dy: v ? (souris.vy / v) * elan : 0 };
    return false;
  }

  function avancer(dt) {
    temps += dt;
    const brise = vent(temps);
    for (const f of flocons) {
      if (f.amas || gel(f)) continue;
      // à mi-balancement le flocon glisse plus vite ; aux extrémités, il plane (feuille morte)
      const plane = f.mode === 'zigzag' && f.ampli > 20 ? 0.45 + 0.9 * Math.cos(f.phase) ** 2 : 1;
      f.phase += f.puls * dt;
      const [tx, ty] = tourbillon(f, f.bx, f.y, dt);
      f.y += (f.vitesse * plane + f.vy + ty) * dt;
      f.bx += (brise * (0.5 + f.taille.effet * 0.5) + f.vx + tx) * dt;
      f.angle += (f.rotation + f.w) * dt;
      f.vx = freiner(f.vx, dt, 1.4); f.vy = freiner(f.vy, dt, 1.4); f.w = freiner(f.w, dt, 1.2);
      if (f.y - f.taille.px > hauteur + 10) lancer(f, false);
      if (f.bx < -60) f.bx += largeur + 100; else if (f.bx > largeur + 60) f.bx -= largeur + 100;
    }
    for (const g of amas) {
      if (gel(g)) continue;
      g.phase += g.puls * dt;
      const [tx, ty] = tourbillon(g, g.x, g.y, dt);
      // en huit, l'amas plane en haut des boucles et glisse en descendant
      g.y += (g.vitesse * (0.55 + 0.9 * Math.sin(g.phase) ** 2) + g.vy + ty) * dt;
      g.x += (brise * 0.8 + g.vx + tx) * dt;
      g.angle += (g.rotation + g.w) * dt;
      g.vx = freiner(g.vx, dt, 1.4); g.vy = freiner(g.vy, dt, 1.4); g.w = freiner(g.w, dt, 1.2);
      if (g.membres.every((f) => poseMembre(f).y - f.taille.px > hauteur + 10)) {
        amas.delete(g);                          // sorti de l'écran : chacun repart seul, en haut
        g.membres.forEach((f) => lancer(f, false));
      }
    }
    heurter();
  }

  /* Collisions, entre flocons du premier plan seulement */
  function corps(f) {
    return f.amas ? f.amas : f;                  // ce qui reçoit l'élan : le flocon ou son amas
  }
  function rebondir(a, b, nx, ny, chevauche) {
    const ca = corps(a), cb = corps(b);
    const pousse = 16 + chevauche * 6;           // rebond léger
    ca.vx -= nx * pousse; ca.vy -= ny * pousse * 0.5;
    cb.vx += nx * pousse; cb.vy += ny * pousse * 0.5;
    ca.w += hasard(-30, 30); cb.w += hasard(-30, 30);
    a.repos = b.repos = temps + 0.5;             // pas de nouveau choc tout de suite
    compterChoc('rebonds');
  }
  /** Compteurs lisibles sur le calque (data-rebonds, data-accroches) : utiles aux tests. */
  function compterChoc(cle) {
    calque.dataset[cle] = String(Number(calque.dataset[cle] || 0) + 1);
  }
  function accrocher(a, b) {
    const membres = [...new Set([...(a.amas?.membres ?? [a]), ...(b.amas?.membres ?? [b])])];
    const poses = membres.map((f) => [f, pose(f)]);
    [a.amas, b.amas].forEach((g) => g && amas.delete(g));
    const cx = poses.reduce((s, [, p]) => s + p.x, 0) / poses.length;
    const cy = poses.reduce((s, [, p]) => s + p.y, 0) / poses.length;
    const g = {
      membres, x: cx, y: cy, angle: 0, ampli: hasard(40, 58), phase: 0, puls: hasard(1.1, 1.5),
      rotation: hasard(10, 24) * (Math.random() < 0.5 ? -1 : 1),
      // plus de surface portante : l'amas tombe moins vite que ses flocons, et virevolte en huit (#291)
      vitesse: membres.reduce((s, f) => s + f.vitesse, 0) / membres.length * 0.62,
      vx: 0, vy: 0, w: 0, tour: null, colle: null,
    };
    for (const [f, p] of poses) {
      // on resserre un peu : les branches s'emmêlent
      Object.assign(f, { amas: g, decalX: (p.x - cx) * 0.88, decalY: (p.y - cy) * 0.88, decalA: p.a });
    }
    amas.add(g);
    compterChoc('accroches');
  }
  function heurter() {
    const proches = flocons.filter((f) => f.taille.proche);
    const poses = new Map(proches.map((f) => [f, pose(f)]));
    for (let i = 0; i < proches.length; i++) {
      for (let j = i + 1; j < proches.length; j++) {
        const a = proches[i], b = proches[j];
        if (a.amas && a.amas === b.amas) continue;
        if (a.repos > temps || b.repos > temps) continue;
        const pa = poses.get(a), pb = poses.get(b);
        const dx = pb.x - pa.x, dy = pb.y - pa.y, d = Math.hypot(dx, dy), contact = a.r + b.r;
        if (d >= contact || d === 0) continue;
        const taille = (a.amas?.membres.length ?? 1) + (b.amas?.membres.length ?? 1);
        if (a.dentee && b.dentee && taille <= AMAS_MAXI && Math.random() < 0.92) {
          accrocher(a, b);
        } else {
          rebondir(a, b, dx / d, dy / d, 1 - d / contact);
        }
      }
    }
  }

  /* ---------- 6. Turbulences au passage de la souris ---------- */
  const RAYON = 150;                             // portée de la turbulence autour du pointeur (px)
  let souffle = null;
  const souris = { x: -999, y: -999, vx: 0, vy: 0 };
  // distance d'un point au trajet du curseur depuis l'événement précédent (un geste vif saute des pixels)
  function auTrajet(px, py, s) {
    const ax = s.x0, ay = s.y0, bx = s.x - ax, by = s.y - ay, l2 = bx * bx + by * by;
    const t = l2 ? Math.max(0, Math.min(1, ((px - ax) * bx + (py - ay) * by) / l2)) : 1;
    return Math.hypot(px - ax - t * bx, py - ay - t * by);
  }
  function plusProche(px, py, s) {
    const ax = s.x0, ay = s.y0, bx = s.x - ax, by = s.y - ay, l2 = bx * bx + by * by;
    const t = l2 ? Math.max(0, Math.min(1, ((px - ax) * bx + (py - ay) * by) / l2)) : 1;
    return { x: ax + t * bx, y: ay + t * by };
  }
  function turbulence() {
    if (!souffle) return;
    const { x, y, vx, vy } = souffle;
    const trajet = souffle;
    souffle = null;
    const vitesse = Math.hypot(vx, vy);
    const vus = new Set();
    for (const f of flocons) {
      const p = pose(f);
      // point du trajet le plus proche (#357) : un doigt qui fait défiler la page n'envoie qu'un point de loin
      // en loin ; un tracé qui passe juste contre un flocon, entre deux points, le fait donc tourbillonner aussi
      const q = plusProche(p.x, p.y, trajet);
      const rx = p.x - q.x, ry = p.y - q.y, d = Math.hypot(rx, ry);
      if (d >= RAYON) continue;
      const c = corps(f);
      if (vus.has(c) || c.colle) continue;
      vus.add(c);
      // vraiment touché (sur le flocon, pas à côté) : collé par le gel un instant
      if (auTrajet(p.x, p.y, trajet) < f.r * CONTACT) {
        const ax = c.membres ? c.x : c.bx;
        c.colle = { fin: temps + GEL, ax: ax - x, ay: c.y - y };
        c.tour = null;
        compterChoc('colles');
        calque.dataset.remous = 'actif';
        clearTimeout(finRemous);
        finRemous = setTimeout(() => { delete calque.dataset.remous; }, 2500);
        continue;
      }
      const k = (1 - d / RAYON) ** 1.5 * f.taille.effet / (c.membres ? 1.4 : 1);
      if (k < 0.04) continue;
      const sens = Math.sign(rx * vy - ry * vx) || 1;           // de quel côté du geste se trouve le flocon
      // vif : 0 pour un geste lent (≤ 150 px/s), 1 pour un geste rapide (≥ 1350 px/s)
      const vif = Math.max(0, Math.min(1, (vitesse - 150) / 1200));
      const om = sens * (1.8 + 2.4 * vif) * k;                 // rad/s : un tour en 3,5 s (lent) à 1,5 s (rapide)
      const derive = Math.min(vitesse * (0.04 + 0.06 * vif), 25 + 80 * vif) * k;   // px/s, bornée : pas de balle de fusil
      const t = c.tour;
      if (!t || Math.abs(om) >= Math.abs(t.om) * 0.8) {
        c.tour = { x: q.x, y: q.y, om, kOm: 2.6 - 1.2 * vif, kDerive: 5 - 4.4 * vif,
          dx: (vitesse ? vx / vitesse : 0) * derive, dy: (vitesse ? vy / vitesse : 0) * derive };
      } else {
        t.x = q.x; t.y = q.y;                                   // le curseur reste là : le tourbillon le suit
      }
      c.w += om * 12;                                           // le flocon pivote dans le sens du tourbillon
      calque.dataset.remous = 'actif';
      clearTimeout(finRemous);
      finRemous = setTimeout(() => { delete calque.dataset.remous; }, 2500);
    }
  }
  let finRemous = 0;
  let precedent = null;
  // Souris, stylet et doigt soulèvent les mêmes turbulences (#347)
  function passage(x, y, t) {
    if (precedent && t > precedent.t) {
      const dt = Math.max(0.008, (t - precedent.t) / 1000);
      const borne = (v) => Math.max(-2500, Math.min(2500, v));
      souffle = { x, y, x0: souffle ? souffle.x0 : precedent.x, y0: souffle ? souffle.y0 : precedent.y,   // trajet depuis la dernière image
        vx: borne((x - precedent.x) / dt), vy: borne((y - precedent.y) / dt) };
      Object.assign(souris, { vx: souffle.vx, vy: souffle.vy });
    }
    souris.x = x; souris.y = y;
    precedent = { x, y, t };
  }
  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;       // le doigt passe par touchmove : il continue pendant le défilement
    passage(e.clientX, e.clientY, e.timeStamp);
  }, { passive: true });
  addEventListener('touchstart', (e) => {
    const d = e.touches[0];
    if (d) { precedent = null; passage(d.clientX, d.clientY, e.timeStamp); }
  }, { passive: true });
  addEventListener('touchmove', (e) => {
    const d = e.touches[0];
    if (d) passage(d.clientX, d.clientY, e.timeStamp);
  }, { passive: true });
  addEventListener('touchend', () => { precedent = null; }, { passive: true });

  /* Flocon broyé (#345) : un clic (ou un toucher) sur un flocon le brise ; ses éclats de givre retombent
     à pic. Le clic n'est pas retenu : il atteint toujours l'élément situé dessous. */
  function broyer(f) {
    const p = pose(f);
    const g = f.amas;
    if (g) {                                       // le reste de l'amas continue sans lui
      g.membres = g.membres.filter((m) => m !== f);
      if (g.membres.length < 2) {
        amas.delete(g);
        for (const m of g.membres) {
          const q = poseMembre(m);
          m.amas = null; m.angle = q.a; m.y = q.y; m.bx = q.x - m.ampli * Math.sin(m.phase);
        }
      }
      f.amas = null;
    }
    eclats(p.x, p.y, f.taille.px);
    lancer(f, false);                              // il repart, invisible, au-dessus de l'écran
  }
  function eclats(x, y, taille) {
    const n = Math.round(9 + taille / 4);
    const chute = Math.max(120, hauteur - y + 20);
    for (let i = 0; i < n; i++) {
      const e = document.createElement('span');
      e.className = 'sn-eclat';
      const l = hasard(3, 3.5 + taille / 6), angle = hasard(0, 360);
      e.style.cssText = `width:${(l * hasard(0.25, 0.45)).toFixed(1)}px;height:${l.toFixed(1)}px;left:${x.toFixed(1)}px;top:${y.toFixed(1)}px`;
      calque.append(e);
      const ex = hasard(-1, 1) * taille * 0.5, ey = hasard(-0.6, 0.3) * taille * 0.5;
      const duree = (0.55 + Math.sqrt(chute / 900)) * 1000 * hasard(0.85, 1.15);
      e.animate([
        { transform: `translate(-50%,-50%) rotate(${angle}deg) scale(1)`, opacity: 1 },
        { transform: `translate(calc(-50% + ${ex}px), calc(-50% + ${ey}px)) rotate(${angle + 90}deg) scale(1)`, opacity: 1, offset: 0.12, easing: 'cubic-bezier(.5,0,1,1)' },
        { transform: `translate(calc(-50% + ${ex * 1.15}px), calc(-50% + ${ey + chute}px)) rotate(${angle + hasard(240, 540)}deg) scale(.6)`, opacity: 0 },
      ], { duration: duree, easing: 'linear' }).finished.then(() => e.remove(), () => e.remove());
    }
  }
  addEventListener('pointerdown', (e) => {
    const portee = e.pointerType === 'mouse' ? 0 : 10;   // un doigt est moins précis qu'un pointeur
    let choisi = null, mieux = Infinity;
    for (const f of flocons) {
      const p = pose(f), d = Math.hypot(p.x - e.clientX, p.y - e.clientY);
      if (d < Math.max(f.r * 1.1, 6) + portee && d < mieux) { choisi = f; mieux = d; }
    }
    if (choisi) broyer(choisi);
  }, { capture: true, passive: true });

  /* ---------- 7. Affichage ---------- */
  const elements = [...calque.querySelectorAll('.sn-flocon')];
  function dessiner() {
    flocons.forEach((f, i) => {
      const p = pose(f), demi = f.taille.px / 2;
      elements[i].style.transform = `translate3d(${(p.x - demi).toFixed(1)}px, ${(p.y - demi).toFixed(1)}px, 0) `
        + `rotate(${p.a.toFixed(1)}deg) scale(${(p.echelle * p.ecrase).toFixed(3)}, ${p.echelle.toFixed(3)})`;
    });
    calque.dataset.amas = String(amas.size);
  }

  let avant = null;
  function image(t) {
    const dt = avant === null ? 0.016 : Math.max(0.001, Math.min(0.05, (t - avant) / 1000));
    avant = t;
    turbulence();
    avancer(dt);
    dessiner();
    requestAnimationFrame(image);
  }
  document.addEventListener('visibilitychange', () => { avant = null; });   // retour sur l'onglet : pas de saut
  addEventListener('resize', () => { largeur = window.innerWidth; hauteur = window.innerHeight; });

  function installer() {
    document.body.append(calque);
    dessiner();
    requestAnimationFrame(image);
  }

  if (document.body) {
    installer();
  } else {
    document.addEventListener('DOMContentLoaded', installer, { once: true });
  }
})();
