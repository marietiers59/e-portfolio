/* =====================================================================
   petales.js — pétales de cerisier et de pommier qui tombent, à Pâques (#309)
   ---------------------------------------------------------------------
   Chargé par scripts/tete.js pendant la saison de Pâques seulement, et
   seulement si l'appareil accepte les animations.
   De temps en temps (toutes les 1,5 à 4 s), un pétale se détache : il descend
   lentement en se balançant et en se retournant sur lui-même, puis disparaît
   en bas de l'écran. Jamais plus de 7 à la fois. Calque sans clic.
   ===================================================================== */
(() => {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

  const style = document.createElement('style');
  style.textContent = `
    .saison-petales { position: fixed; inset: 0; z-index: 96; pointer-events: none; overflow: hidden; contain: strict; }
    .saison-petales .petale { position: absolute; left: 0; top: 0; width: var(--t); height: var(--t); will-change: transform; }
    .saison-petales svg { display: block; width: 100%; height: 100%; overflow: visible; filter: drop-shadow(0 1px 1px hsl(340 30% 40% / 0.25)); }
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

  function lacher() {
    if (petales.length >= MAX || document.hidden) return;
    const [clair, fonce] = TEINTES[Math.floor(Math.random() * TEINTES.length)];
    const e = document.createElement('span');
    e.className = 'petale';
    const t = hasard(10, 18);
    e.style.setProperty('--t', `${t.toFixed(1)}px`);
    const id = `pg${Math.random().toString(36).slice(2, 8)}`;
    e.innerHTML = `<svg viewBox="-10 -11 20 21" focusable="false"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">`
      + `<stop offset="0" stop-color="${fonce}"/><stop offset=".55" stop-color="${clair}"/></linearGradient></defs>`
      + `<path d="${FORME}" fill="url(#${id})"/><path d="M0 7V-6" stroke="${fonce}" stroke-width=".5" opacity=".5"/></svg>`;
    calque.append(e);
    petales.push({
      e,
      x: hasard(0.05, 0.95) * innerWidth, y: -t * 2,
      vy: hasard(26, 48),                                  // px/s : chute lente de pétale
      ampli: hasard(18, 46), freq: hasard(0.35, 0.8), phase: hasard(0, 6.3),
      vent: hasard(-10, 14),                               // brise légère
      tour: hasard(0, 360), vTour: hasard(-90, 90),        // rotation dans le plan
      flip: hasard(0, 6.3), vFlip: hasard(1.6, 3.4),       // se retourne : vu de face, de profil, de dos
    });
  }

  let avant = performance.now(), prochain = avant + hasard(600, 1800);
  function image(maintenant) {
    const dt = Math.min(0.05, (maintenant - avant) / 1000);
    avant = maintenant;
    if (maintenant >= prochain) { lacher(); prochain = maintenant + hasard(1500, 4000); }
    for (let i = petales.length - 1; i >= 0; i--) {
      const p = petales[i];
      p.y += p.vy * dt * (0.75 + 0.35 * Math.abs(Math.cos(p.flip)));   // de profil, il tombe un peu plus vite
      p.phase += p.freq * 2 * Math.PI * dt;
      p.x += p.vent * dt;
      p.tour += p.vTour * dt;
      p.flip += p.vFlip * dt;
      const x = p.x + Math.sin(p.phase) * p.ampli;
      p.e.style.transform = `translate(${x.toFixed(1)}px, ${p.y.toFixed(1)}px) rotate(${p.tour.toFixed(0)}deg) rotateX(${(p.flip * 57.3 % 360).toFixed(0)}deg)`;
      if (p.y > innerHeight + 30) { p.e.remove(); petales.splice(i, 1); }
    }
    requestAnimationFrame(image);
  }

  const demarrer = () => { document.body.append(calque); requestAnimationFrame(image); };
  if (document.body) demarrer(); else document.addEventListener('DOMContentLoaded', demarrer, { once: true });
})();
