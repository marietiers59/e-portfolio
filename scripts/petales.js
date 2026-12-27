/* =====================================================================
   petales.js — pétales de cerisier et de pommier qui tombent, à Pâques (#309)
   ---------------------------------------------------------------------
   Chargé par scripts/tete.js pendant la saison de Pâques seulement, et
   seulement si l'appareil accepte les animations.
   De temps en temps (toutes les 1,5 à 4 s), un pétale se détache : il apparaît
   en grandissant et en fondu, descend lentement en se balançant et en se
   retournant sur lui-même, puis disparaît en bas de l'écran. Sur « Mon univers »,
   il naît dans la couronne d'un arbre en fleurs, jamais plus haut (#468) ;
   ailleurs, en plein écran, jamais depuis le bord du haut. Plus sombre la nuit. Jamais plus de 7 à la fois. Calque sans clic.
   Comme les flocons de l'hiver (saison.js), la souris, le stylet et le doigt
   soulèvent des turbulences (#347) : les pétales proches tourbillonnent autour
   du geste, pivotent, puis la brise reprend.
   ===================================================================== */
(() => {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

  const style = document.createElement('style');
  style.textContent = `
    .saison-petales { position: fixed; inset: 0; z-index: 96; pointer-events: none; overflow: hidden; contain: strict; }
    .saison-petales .petale { position: absolute; left: 0; top: 0; width: var(--t); height: var(--t); will-change: transform; }
    .saison-petales svg { display: block; width: 100%; height: 100%; overflow: visible; filter: drop-shadow(0 1px 1px hsl(340 30% 40% / 0.25)); }
    :root[data-theme="sombre"] .saison-petales svg { filter: brightness(0.46) hue-rotate(-55deg); }   /* la nuit (#468) */
    @media print { .saison-petales { display: none; } }`;
  document.head.append(style);

  // pétale de cerisier, échancré au bout ; teintes rose dragée et blanc rosé
  const FORME = 'M0 -10C6 -10 9 -3 7 4C5 9 2 10 0 8C-2 10 -5 9 -7 4C-9 -3 -6 -10 0 -10Z';
  const TEINTES = [['hsl(343 80% 88%)', 'hsl(338 66% 76%)'], ['hsl(350 70% 96%)', 'hsl(342 50% 86%)'], ['hsl(340 74% 84%)', 'hsl(336 60% 70%)']];
  const MAX = window.matchMedia('(min-width: 40em)').matches ? 7 : 4;

  const calque = document.createElement('div');
  calque.className = 'saison-petales';
  calque.setAttribute('aria-hidden', 'true');
  const petales = [];
  const hasard = (a, b) => a + Math.random() * (b - a);

  /* Lieu de naissance (#468) : la couronne d'un pommier ou d'un cerisier visible, d'où la brise pousse le pétale
     vers la maison ; une page sans arbres le voit naître entre le quart et les deux tiers de l'écran. */
  const ARBRES = '.chalet-sapin:is([data-essence="pommier"], [data-essence="cerisier"])';
  function naissance() {
    if (!document.querySelector('.univers-scene')) {
      return { x: hasard(0.05, 0.95) * innerWidth, y: hasard(0.25, 0.65) * innerHeight, vent: hasard(-10, 14), arbre: false };
    }
    const lieux = [];
    for (const arbre of document.querySelectorAll(ARBRES)) {
      const r = arbre.getBoundingClientRect();
      const g = Math.max(0, r.left + r.width * 0.2), d = Math.min(innerWidth - 20, r.right - r.width * 0.2);
      const h = Math.max(0, r.top + r.height * 0.18), b = Math.min(innerHeight, r.top + r.height * 0.6);
      if (d > g && b > h) lieux.push([g, d, h, b]);
    }
    if (!lieux.length) return null;                        // aucun arbre en fleurs à l'écran : pas de pétale
    const [g, d, h, b] = lieux[Math.floor(Math.random() * lieux.length)];
    const x = hasard(g, d);
    return { x, y: hasard(h, b), vent: hasard(4, 34) * (x < innerWidth / 2 ? 1 : -1), arbre: true };
  }

  function lacher() {
    if (petales.length >= MAX || document.hidden) return;
    const lieu = naissance();
    if (!lieu) return;
    const [clair, fonce] = TEINTES[Math.floor(Math.random() * TEINTES.length)];
    const e = document.createElement('span');
    e.className = 'petale';
    const t = hasard(10, 18);
    e.style.setProperty('--t', `${t.toFixed(1)}px`);
    const id = `pg${Math.random().toString(36).slice(2, 8)}`;
    e.innerHTML = `<svg viewBox="-10 -11 20 21" focusable="false"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">`
      + `<stop offset="0" stop-color="${fonce}"/><stop offset=".55" stop-color="${clair}"/></linearGradient></defs>`
      + `<path d="${FORME}" fill="url(#${id})"/><path d="M0 7V-6" stroke="${fonce}" stroke-width=".5" opacity=".5"/></svg>`;
    e.style.opacity = '0';
    calque.append(e);
    petales.push({
      e,
      x: lieu.x, y: lieu.y, arbre: lieu.arbre, age: 0, eclos: 0,
      vy: hasard(26, 48),                                  // px/s : chute lente de pétale
      ampli: hasard(18, 46), freq: hasard(0.35, 0.8), phase: hasard(0, 6.3),
      vent: lieu.vent,                                     // brise légère
      tour: hasard(0, 360), vTour: hasard(-90, 90),        // rotation dans le plan
      flip: hasard(0, 6.3), vFlip: hasard(1.6, 3.4),       // se retourne : vu de face, de profil, de dos
      remous: null,
    });
    const p = petales[petales.length - 1];
    p.vTour0 = p.vTour; p.vFlip0 = p.vFlip;                 // rythmes de repos, retrouvés après un tourbillon
  }

  /* Turbulences (#347) : mêmes règles que pour la neige. Un tourbillon naît là où passe le geste ; les
     pétales à moins de RAYON px tournent autour (vitesse angulaire amortie), avec une dérive bornée dans le
     sens du geste ; un geste vif tourne plus vite et s'amortit plus lentement. */
  const RAYON = 150;
  let souffle = null, precedent = null;
  function passage(x, y, t) {
    if (precedent && t > precedent.t) {
      const dt = Math.max(0.008, (t - precedent.t) / 1000);
      const borne = (v) => Math.max(-2500, Math.min(2500, v));
      souffle = { x, y, x0: souffle ? souffle.x0 : precedent.x, y0: souffle ? souffle.y0 : precedent.y,
        vx: borne((x - precedent.x) / dt), vy: borne((y - precedent.y) / dt) };
    }
    precedent = { x, y, t };
  }
  addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') passage(e.clientX, e.clientY, e.timeStamp); }, { passive: true });
  addEventListener('touchstart', (e) => { const d = e.touches[0]; if (d) { precedent = null; passage(d.clientX, d.clientY, e.timeStamp); } }, { passive: true });
  addEventListener('touchmove', (e) => { const d = e.touches[0]; if (d) passage(d.clientX, d.clientY, e.timeStamp); }, { passive: true });
  addEventListener('touchend', () => { precedent = null; }, { passive: true });
  function plusProche(px, py, s) {
    const bx = s.x - s.x0, by = s.y - s.y0, l2 = bx * bx + by * by;
    const t = l2 ? Math.max(0, Math.min(1, ((px - s.x0) * bx + (py - s.y0) * by) / l2)) : 1;
    return { x: s.x0 + t * bx, y: s.y0 + t * by };
  }
  const affiche = (p) => ({ x: p.x + Math.sin(p.phase) * p.ampli * p.eclos, y: p.y });
  function turbulence() {
    if (!souffle) return;
    const { x, y, x0, y0, vx, vy } = souffle;
    souffle = null;
    const vitesse = Math.hypot(vx, vy);
    const vif = Math.max(0, Math.min(1, (vitesse - 150) / 1200));
    for (const p of petales) {
      const q = affiche(p), pr = plusProche(q.x, q.y, { x, y, x0: x0 ?? x, y0: y0 ?? y });   // point du trajet le plus proche (#357)
      const rx = q.x - pr.x, ry = q.y - pr.y, d = Math.hypot(rx, ry);
      if (d >= RAYON) continue;
      const k = (1 - d / RAYON) ** 1.5;
      if (k < 0.04) continue;
      const sens = Math.sign(rx * vy - ry * vx) || 1;
      const om = sens * (1.8 + 2.4 * vif) * k;
      const derive = Math.min(vitesse * (0.04 + 0.06 * vif), 25 + 80 * vif) * k;
      if (!p.remous || Math.abs(om) >= Math.abs(p.remous.om) * 0.8) {
        p.remous = { x: pr.x, y: pr.y, om, kOm: 2.6 - 1.2 * vif, kDerive: 5 - 4.4 * vif,
          dx: (vitesse ? vx / vitesse : 0) * derive, dy: (vitesse ? vy / vitesse : 0) * derive };
      } else { p.remous.x = pr.x; p.remous.y = pr.y; }
      p.vTour += om * 40;                                    // il pivote dans le sens du tourbillon
      p.vFlip += Math.abs(om) * 1.5;
    }
  }
  function remous(p, dt) {
    const r = p.remous;
    if (!r) return;
    r.y += p.vy * dt * 0.8;                                  // le centre descend avec le pétale
    const q = affiche(p), rx = q.x - r.x, ry = q.y - r.y;
    const a = r.om * dt, c = Math.cos(a), s = Math.sin(a);
    p.x += (rx * c - ry * s) * 0.985 - rx + r.dx * dt;       // légère aspiration : une spirale
    p.y += (rx * s + ry * c) * 0.985 - ry + r.dy * dt;
    r.om *= Math.exp(-r.kOm * dt);
    r.dx *= Math.exp(-r.kDerive * dt); r.dy *= Math.exp(-r.kDerive * dt);
    p.vTour += (p.vTour0 - p.vTour) * (1 - Math.exp(-1.5 * dt));
    p.vFlip += (p.vFlip0 - p.vFlip) * (1 - Math.exp(-1.5 * dt));
    if (Math.abs(r.om) < 0.05 && Math.hypot(r.dx, r.dy) < 1) p.remous = null;
  }

  const ECLOSION = 1.8;                                    // secondes : il grandit et se dessine peu à peu (#468)
  let defilement = scrollY;
  let avant = performance.now(), prochain = avant + hasard(600, 1800);
  function image(maintenant) {
    const dt = Math.min(0.05, (maintenant - avant) / 1000);
    avant = maintenant;
    if (maintenant >= prochain) { lacher(); prochain = maintenant + hasard(1500, 4000); }
    turbulence();
    const glisse = scrollY - defilement;                     // né d'un arbre, il défile avec le paysage
    defilement = scrollY;
    for (let i = petales.length - 1; i >= 0; i--) {
      const p = petales[i];
      remous(p, dt);
      p.age += dt;
      const n = Math.min(1, p.age / ECLOSION), eclos = n * n * (3 - 2 * n);
      p.eclos = eclos;
      if (p.arbre) p.y -= glisse;
      p.y += p.vy * eclos * dt * (0.75 + 0.35 * Math.abs(Math.cos(p.flip)));   // de profil, il tombe un peu plus vite
      p.phase += p.freq * 2 * Math.PI * dt;
      p.x += p.vent * eclos * dt;
      p.tour += p.vTour * dt;
      p.flip += p.vFlip * dt;
      const x = p.x + Math.sin(p.phase) * p.ampli * eclos;
      p.e.style.opacity = eclos.toFixed(2);
      p.e.style.transform = `translate(${x.toFixed(1)}px, ${p.y.toFixed(1)}px) rotate(${p.tour.toFixed(0)}deg) rotateX(${(p.flip * 57.3 % 360).toFixed(0)}deg) scale(${(0.15 + 0.85 * eclos).toFixed(2)})`;
      if (p.y > innerHeight + 30) { p.e.remove(); petales.splice(i, 1); }
    }
    requestAnimationFrame(image);
  }

  const demarrer = () => { document.body.append(calque); requestAnimationFrame(image); };
  if (document.body) demarrer(); else document.addEventListener('DOMContentLoaded', demarrer, { once: true });
})();
