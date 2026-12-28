/* Neige de l'hiver, du 1er décembre à fin février (scripts/tete.js, scripts/saison.js) — #251, #312 */
import { test, expect } from './fixtures.mjs';

const flocons = (page) => page.locator('.saison-neige .sn-flocon');

/** Fige la date du navigateur (heure locale), sans arrêter les minuteurs ni les animations. */
const fixerDate = (page, date) => page.clock.setFixedTime(new Date(date));

test.describe('neige saisonnière', () => {
  test('tombe sur les pages du site pendant la saison, en petit nombre', async ({ page }) => {
    await fixerDate(page, '2026-12-25T10:00:00');
    for (const adresse of ['index.html', 'pages/projets.html', 'en/skills.html', 'pages/calendrier-alternance.html', 'pages/minitel.html']) {
      await page.goto(adresse);
      await expect(flocons(page).first()).toBeAttached();
      const nombre = await flocons(page).count();
      expect(nombre, adresse).toBeGreaterThanOrEqual(12);
      expect(nombre, adresse).toBeLessThanOrEqual(33);
      await expect(page.locator('.saison-neige')).toHaveAttribute('aria-hidden', 'true');
    }
  });

  for (const [date, attendu] of [
    ['2026-11-30T23:55:00', false], ['2026-12-01T00:05:00', true],
    ['2027-02-28T23:55:00', true], ['2027-03-01T00:05:00', false], ['2027-06-15T12:00:00', false],
  ]) {
    test(`${attendu ? 'présente' : 'absente'} le ${date.slice(0, 10)}, script ${attendu ? 'chargé' : 'jamais téléchargé'}`, async ({ page }) => {
      const demandes = [];
      page.on('request', (r) => { if (r.url().includes('/scripts/saison.js')) demandes.push(r.url()); });
      await fixerDate(page, date);
      await page.goto('index.html');
      await page.waitForLoadState('load');
      if (attendu) {
        await expect(flocons(page).first()).toBeAttached();
      } else {
        await expect(page.locator('.saison-neige')).toHaveCount(0);
      }
      expect(demandes.length).toBe(attendu ? 1 : 0);
    });
  }

  test('absente quand l\'appareil demande moins d\'animations', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await fixerDate(page, '2026-12-25T10:00:00');
    await page.goto('index.html');
    await page.waitForLoadState('load');
    await expect(page.locator('.saison-neige')).toHaveCount(0);
  });

  test('formes à symétrie d\'ordre 6, translucides, en 4 tailles au plus', async ({ page }) => {
    await fixerDate(page, '2026-12-25T10:00:00');
    await page.goto('index.html');
    await expect(flocons(page).first()).toBeAttached();
    const infos = await page.evaluate(() => [...document.querySelectorAll('.saison-neige .sn-flocon')].map((f) => ({
      taille: getComputedStyle(f).width,
      opacite: Number(getComputedStyle(f).opacity),
      forme: f.querySelector('use').getAttribute('href'),
    })));
    expect(new Set(infos.map((i) => i.taille)).size).toBeLessThanOrEqual(4);
    expect(Math.max(...infos.map((i) => parseFloat(i.taille)))).toBeLessThanOrEqual(24);   // les plus gros, réduits (#257)
    for (const { opacite, forme } of infos) {
      expect(opacite).toBeGreaterThan(0.3);
      expect(opacite).toBeLessThan(0.9);
      await expect(page.locator(`.saison-neige symbol${forme}`)).toBeAttached();
    }
  });

  test('un clic sur un flocon atteint la page dessous ; Échap ne l\'arrête pas', async ({ page }) => {
    await fixerDate(page, '2026-12-25T10:00:00');
    await page.goto('index.html');
    await expect(flocons(page).first()).toBeAttached();
    expect(await page.locator('.saison-neige').evaluate((e) => getComputedStyle(e).pointerEvents)).toBe('none');
    // Au centre de chaque flocon visible, l'élément touché appartient à la page, jamais au calque de neige
    const touches = await page.evaluate(() => [...document.querySelectorAll('.saison-neige .sn-flocon')].map((f) => {
      const b = f.getBoundingClientRect();
      const x = b.left + b.width / 2;
      const y = b.top + b.height / 2;
      if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return null;
      return Boolean(document.elementFromPoint(x, y)?.closest('.saison-neige'));
    }).filter((v) => v !== null));
    expect(touches).not.toContain(true);
    // La bascule de thème reste cliquable sous la neige
    const avant = await page.locator('html').getAttribute('data-theme');
    await page.locator('.theme').click();
    await expect(page.locator('html')).not.toHaveAttribute('data-theme', avant);
    await page.keyboard.press('Escape');
    await expect(flocons(page).first()).toBeAttached();
  });

  test('la souris fait tourbillonner les flocons proches, puis le calme revient (#257)', async ({ page }) => {
    await fixerDate(page, '2026-12-25T10:00:00');
    await page.goto('index.html');
    await expect(flocons(page).first()).toBeAttached();
    const neige = page.locator('.saison-neige');
    // Balayage de la souris à travers l'écran, à mi-hauteur puis au tiers : il passe forcément près de flocons
    for (const y of [400, 260, 540]) {
      await page.mouse.move(40, y);
      await page.mouse.move(1320, y + 20, { steps: 14 });
    }
    await expect(neige).toHaveAttribute('data-remous', 'actif');
    await expect(neige).not.toHaveAttribute('data-remous', /.*/, { timeout: 8000 });
  });

  test('un flocon touché par le curseur y reste collé par le gel un instant ; frôlé, il ne colle pas (#291, #297)', async ({ page }) => {
    await fixerDate(page, '2026-12-25T10:00:00');
    await page.goto('index.html');
    await expect(flocons(page).first()).toBeAttached();
    await page.waitForTimeout(1500);
    const r = await page.evaluate(async () => {
      const els = [...document.querySelectorAll('.sn-flocon')];
      const centre = (e) => { const b = e.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; };
      const e = els.find((el) => { const [x, y] = centre(el); return x > 200 && x < innerWidth - 200 && y > 150 && y < innerHeight - 300; });
      const souris = (x, y) => dispatchEvent(new PointerEvent('pointermove', { pointerType: 'mouse', clientX: x, clientY: y, bubbles: true }));
      const attendre = (ms) => new Promise((ok) => setTimeout(ok, ms));
      const neige = document.querySelector('.saison-neige');
      const compte = () => Number(neige.dataset.colles || 0);
      // frôlé : le curseur passe à côté, à 1,2 rayon du centre : pas de gel
      let [x, y] = centre(e);
      const rayon = e.getBoundingClientRect().width / 2;
      souris(x - 40, y - rayon * 1.2); await attendre(20); souris(x + 40, y - rayon * 1.2);
      await attendre(30);
      const frole = compte();
      await attendre(1200);                                     // le tourbillon s'apaise
      // le curseur traverse le flocon de haut en bas, dans l'image même où sa position est lue
      const image = () => new Promise((ok) => requestAnimationFrame(ok));
      await image();
      let [cx, cy] = centre(e);
      souris(cx, cy - 30);                                       // juste au-dessus du flocon…
      await image();
      [cx, cy] = centre(e);
      souris(cx, cy + 30);                                       // …puis à travers lui, d'un geste
      [x, y] = [cx, cy];
      await attendre(50);
      const [x1, y1] = centre(e);                                // encore collé : il n'est pas tombé
      await attendre(1400);
      const [x2, y2] = centre(e);                                // libéré : il a repris sa chute (ou est reparti en haut)
      return { frole, colles: compte(), colle: Math.hypot(x1 - x, y1 - y), libre: Math.hypot(x2 - x, y2 - y) };
    });
    expect(r.frole).toBe(0);
    expect(r.colles).toBeGreaterThanOrEqual(1);
    expect(r.colle).toBeLessThan(8);
    expect(r.libre).toBeGreaterThan(25);
  });

  test('les flocons tombent sans fin, en se déplaçant (#257)', async ({ page }) => {
    await fixerDate(page, '2026-12-25T10:00:00');
    await page.goto('index.html');
    await expect(flocons(page).first()).toBeAttached();
    const positions = () => page.evaluate(() => [...document.querySelectorAll('.sn-flocon')].map((e) => e.style.transform));
    const avant = await positions();
    await page.waitForTimeout(600);
    const apres = await positions();
    expect(apres.filter((t, i) => t !== avant[i]).length).toBeGreaterThan(avant.length / 2);
  });
});

test.describe('thème sombre par défaut pendant la neige (#253)', () => {
  const theme = (page) => page.locator('html');

  test('sombre avant le premier affichage, même si l\'appareil est en clair', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await fixerDate(page, '2026-12-25T12:00:00');
    await page.goto('index.html');
    await expect(theme(page)).toHaveAttribute('data-theme', 'sombre');
    await expect(theme(page)).toHaveAttribute('data-theme-saison', 'sombre');
    await expect(page.locator('.theme')).toHaveAttribute('data-infobulle', 'Hiver : thème sombre pendant la neige');
  });

  test('le sombre d\'hiver passe avant le soleil, même en mouvement réduit', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
    await fixerDate(page, '2027-01-02T12:00:00');
    await page.addInitScript(() => {
      localStorage.setItem('theme-soleil', 'clair');
      localStorage.setItem('theme-soleil-jusqua', String(Date.now() + 36e5));
    });
    await page.goto('en/projects.html');
    await expect(theme(page)).toHaveAttribute('data-theme', 'sombre');
    await expect(page.locator('.saison-neige')).toHaveCount(0);
  });

  test('le choix au bouton l\'emporte et se garde d\'une page à l\'autre', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await fixerDate(page, '2026-12-28T15:00:00');
    await page.goto('index.html');
    await page.locator('.theme').click();
    await expect(theme(page)).toHaveAttribute('data-theme', 'clair');
    await page.goto('pages/competences.html');
    await expect(theme(page)).toHaveAttribute('data-theme', 'clair');
  });

  test('hors saison, l\'appareil reprend la main', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await fixerDate(page, '2027-03-04T12:00:00');
    await page.goto('index.html');
    await expect(theme(page)).toHaveAttribute('data-theme', 'clair');
    await expect(theme(page)).not.toHaveAttribute('data-theme-saison', /.*/);
  });
});

test.describe('Mon univers : chalet enneigé pendant la neige (#255)', () => {
  test('en saison : paysage, toit en lauzes, lampadaire, sans table ; le jeu compte onze indices', async ({ page }) => {
    await fixerDate(page, '2026-12-26T18:00:00');
    await page.goto('pages/univers.html');
    for (const decor of ['.maison .chalet-lampe', '.chalet-pente-g', '.chalet-pente-d', '.chalet-faite']) {
      await expect(page.locator(decor), decor).toBeAttached();
    }
    // Thème sombre d'hiver : étoiles sur la voûte céleste, calque de la scène (#259, #359) ; paysage de nuit
    // en décor 3D dans la maison, posé sur un sol de neige, avec ses sapins (#275)
    const fond = await page.locator('.univers-voute').evaluate((e) => getComputedStyle(e).backgroundImage);
    expect(fond).toContain('data:image/png');
    expect(fond).not.toContain('paysage');
    const decor = await page.locator('.maison > .chalet-decor').evaluate((e) => ({ img: getComputedStyle(e).backgroundImage, tr: getComputedStyle(e).transform }));
    expect(decor.img).toContain('paysage-hiver-nuit.webp');
    expect(decor.tr).toContain('matrix3d');                           // loin derrière la maison
    await expect(page.locator('.maison > .chalet-sol')).toBeAttached();
    expect(await page.locator('.maison > .chalet-sapin').count()).toBeGreaterThanOrEqual(3);
    const arbres = await page.locator('.chalet-sapin').evaluateAll((l) => l.map((e) => getComputedStyle(e).backgroundImage));
    for (const essence of ['epicea', 'sapin', 'pin']) expect(arbres.some((b) => b.includes(`arbre-${essence}-nuit.webp`))).toBe(true);   // trois essences (#295)
    await expect(page.locator('.maison-socle')).toBeHidden();
    await expect(page.locator('.toit-ficelle')).toBeHidden();
    await expect(page.locator('[data-total]')).toHaveText('11');
    await expect(page.locator('[data-total-lettres]')).toHaveText('onze');
    expect(await page.locator('.chalet-lampe').evaluate((e) => getComputedStyle(e).pointerEvents)).toBe('none');
  });

  test('en thème clair : ciel de jour, sans étoiles ni halo', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('theme', 'clair'));
    await fixerDate(page, '2026-12-26T12:00:00');
    await page.goto('en/my-world.html');
    await expect(page.locator('.chalet-lampe')).toBeAttached();
    const fond = await page.locator('.univers-scene').evaluate((e) => getComputedStyle(e).backgroundImage);
    expect(await page.locator('.chalet-decor').evaluate((e) => getComputedStyle(e).backgroundImage)).toContain('paysage-hiver.webp');
    expect(fond).not.toContain('data:image/png');                                 // pas d'étoiles le jour
    await expect(page.locator('.chalet-halo')).toBeHidden();
    await expect(page.locator('[data-total-lettres]')).toHaveText('eleven');
  });

  test('toute l\'année : la même maison ; au printemps, paysage en fleurs, sans neige (#312), étoilé en thème sombre (#448)', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await fixerDate(page, '2027-04-10T22:00:00');
    await page.goto('pages/univers.html');
    await expect(page.locator('html')).toHaveAttribute('data-saison', 'printemps');
    await expect(page.locator('html')).not.toHaveAttribute('data-fete', /./);
    await expect(page.locator('.chalet-lampe, .chalet-pente-g, .chalet-faite')).toHaveCount(3);
    expect(await page.locator('.chalet-decor').evaluate((e) => getComputedStyle(e).backgroundImage)).toContain('paysage-printemps-nuit.webp');
    await expect(page.locator('.neige-manteau, .neige-pan')).toHaveCount(0);       // pas de neige sur le toit (#369)
    const etoiles = () => page.locator('.univers-voute').evaluate((e) => getComputedStyle(e).backgroundImage);
    expect(await etoiles()).toContain('data:image/png');                          // thème sombre : une vraie nuit (#448)
    await page.evaluate(() => { document.documentElement.dataset.theme = 'clair'; });
    expect(await etoiles()).not.toContain('data:image/png');
    expect(await page.locator('.chalet-decor').evaluate((e) => getComputedStyle(e).backgroundImage)).toContain('paysage-printemps.webp');
    const arbres = await page.locator('.chalet-sapin').evaluateAll((l) => l.map((e) => getComputedStyle(e).backgroundImage));
    for (const nom of ['arbre-cerisier-printemps', 'arbre-pommier-printemps', 'arbre-erable-printemps', 'arbre-epicea-vert', 'arbre-sapin-vert']) expect(arbres.some((b) => b.includes(nom)), nom).toBe(true);
    await expect(page.locator('.maison-socle')).toBeHidden();
    await expect(page.locator('[data-total]')).toHaveText('11');
    await expect(page.locator('.chalet-traineau, .chalet-poule, .chalet-lampions')).toHaveCount(0);
  });

  test('sur téléphone : marges autour du chalet, lampadaire hors des pièces, bas non coupé (#259)', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await fixerDate(page, '2026-12-26T18:00:00');
    await page.goto('pages/univers.html');
    await expect(page.locator('.chalet-lampe')).toBeAttached();
    const mesures = await page.evaluate(() => {
      const r = (s) => document.querySelector(s).getBoundingClientRect();
      const scene = r('.univers-scene'), pieces = r('.maison-pieces'), lampe = r('.chalet-lampe');
      const chevauche = [...document.querySelectorAll('.piece')].some((p) => {
        const b = p.getBoundingClientRect();
        return lampe.left < b.right - 1 && lampe.right > b.left + 1 && lampe.top < b.bottom && lampe.bottom > b.top;
      });
      return { gauche: pieces.left - scene.left, droite: scene.right - pieces.right, bas: scene.bottom - pieces.bottom, chevauche,
        lampe: lampe.height / document.querySelector('.piece-commune').getBoundingClientRect().height, // le dessin lui-même : son cadre est plus large que lui
        bord: Math.min(...[...document.querySelectorAll('.chalet-lampadaire :is(path, rect, ellipse, circle)')].filter((e) => !e.closest('defs') && e.getBoundingClientRect().width).map((e) => e.getBoundingClientRect().left)) - scene.left };
    });
    expect(mesures.gauche).toBeGreaterThan(16);
    expect(mesures.droite).toBeGreaterThan(16);
    expect(mesures.bas).toBeGreaterThan(16);
    expect(mesures.chevauche).toBe(false);
    expect(mesures.lampe, 'un peu plus d’un étage (#444)').toBeGreaterThan(1);
    expect(mesures.lampe).toBeLessThan(1.4);
    expect(mesures.bord, 'entier dans la scène').toBeGreaterThanOrEqual(0);
  });

  test('maison immobile d\'elle-même ; sur téléphone, seul le doigt la tourne et elle reste où on la laisse (#367)', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await fixerDate(page, '2026-12-26T18:00:00');
    await page.goto('pages/univers.html');
    const angles = () => page.locator('.maison').evaluate((e) => ['--rx', '--ry'].map((v) => parseFloat(e.style.getPropertyValue(v)) || 0));
    const viser = (sel) => page.evaluate((s) => {
      const r = document.querySelector(s).getBoundingClientRect();
      window.scrollBy({ top: r.top + r.height / 2 - innerHeight / 2, behavior: 'instant' });
    }, sel);
    // ni balancement, ni inclinaison au défilement, ni gyroscope
    await viser('.piece-grenier');
    await page.waitForTimeout(900);
    const repos = await angles();
    await viser('.maison-pieces .piece:last-child');
    await page.evaluate(() => { for (const gamma of [2, 40]) window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: 0, beta: 60, gamma })); });
    await page.waitForTimeout(900);
    expect(await angles()).toEqual(repos);
    const fond = await page.locator('.face-fond').first().evaluate((e) => getComputedStyle(e).backgroundImage);
    expect(fond).not.toContain('svg');                                 // murs sans grain (#261)
    // un glissé parti des marges ne la fait pas tourner (il change de page) ; parti de la maison, si
    await viser('.maison-pieces');
    const scene = await page.locator('.univers-scene').boundingBox();
    const zone = await page.locator('.maison-pieces').boundingBox();
    const x = zone.x + zone.width / 2, y = 420;
    const toucher = (type, cx, cy = y) => page.evaluate(([t, px, py]) => {
      const cible = t === 'pointerdown' ? document.querySelector('.univers-scene') : document.querySelector('.barre');   // le doigt peut passer sur l'en-tête
      cible.dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, pointerType: 'touch', isPrimary: true, pointerId: 7, clientX: px, clientY: py }));
    }, [type, cx, cy]);
    const marge = scene.x + 4;
    await toucher('pointerdown', marge);
    for (const d of [20, 50, 90]) await toucher('pointermove', marge + d);
    await toucher('pointerup', marge + 90);
    await page.waitForTimeout(300);
    expect(await angles()).toEqual(repos);
    await toucher('pointerdown', x);
    for (const d of [20, 50, 90]) await toucher('pointermove', x - d);
    await expect.poll(async () => (await angles())[1]).toBeLessThan(-6);        // tournée vers la gauche
    await toucher('pointermove', x - 90, 10);                                   // jusque sur l'en-tête : vue d'en dessous, plafonds
    await expect.poll(async () => (await angles())[0]).toBeGreaterThan(10);
    await toucher('pointerup', x - 90, 10);
    const laissee = await angles();
    await page.locator('.maison-pieces .piece-ouvrir').nth(4).dispatchEvent('click');   // le clic qui suit le glissé n'ouvre aucune pièce
    await expect(page.locator('.piece.ouverte')).toHaveCount(0);
    await page.waitForTimeout(700);
    expect(await angles()).toEqual(laissee);
  });

  test('ordinateur : la maison ne bouge qu\'avec le curseur, suivi jusque sur l\'en-tête (#367)', async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    await fixerDate(page, '2026-12-26T18:00:00');
    await page.goto('pages/univers.html');
    await page.locator('.maison-pieces').scrollIntoViewIfNeeded();
    const rx = () => page.locator('.maison').evaluate((e) => parseFloat(e.style.getPropertyValue('--rx')));
    await page.waitForTimeout(800);
    const repos = await rx();
    await page.waitForTimeout(900);
    expect(await rx()).toBe(repos);                                            // aucun mouvement spontané
    await page.mouse.move(683, 400);
    await page.mouse.move(683, 5, { steps: 4 });                               // curseur sur l'en-tête : plafonds visibles
    await expect.poll(rx).toBeGreaterThan(6.8);                                // amplitude réduite (#411), l'œil au-dessus du sol (#422)
    await page.mouse.move(683, 740, { steps: 4 });
    await expect.poll(rx).toBeLessThan(-8);
  });

  test('toit : un seul manteau de neige continu ; la souche ne descend pas dans les combles (#368, #369)', async ({ page }) => {
    await fixerDate(page, '2026-12-26T18:00:00');
    for (const [width, height] of [[1366, 768], [390, 844]]) {
      await page.setViewportSize({ width, height });
      await page.goto('pages/univers.html');
      await expect(page.locator('.neige-manteau path.neige-corps')).toHaveCount(1);
      await expect(page.locator('.chalet-faite')).toBeHidden();                // plus d'ovale au faîte
      const s = await page.evaluate(() => {
        const toit = document.querySelector('.maison-toit'), e = toit.querySelector('.chalet-souche');
        const l = toit.offsetWidth / 2, m = toit.offsetHeight / l;
        const ecart = (x) => Math.abs(x - l) * m;
        return { bas: e.offsetTop + e.offsetHeight, toit: ecart(e.offsetLeft), decoupe: getComputedStyle(e).clipPath, image: getComputedStyle(e, '::before').backgroundImage };
      });
      expect(s.bas).toBeLessThanOrEqual(s.toit + 3);                           // arrêtée sur la ligne de toit
      expect(s.decoupe).toContain('polygon');
      expect(s.image).toContain('souche.webp');                                // et non plus le foyer entier (rectangle noir)
    }
  });

  test('fenêtres : murs de rondins des salles du bord, œil-de-bœuf entre l\'enseigne et la porte (#372), sans toucher la poutre du fond (#458)', async ({ page }) => {
    await fixerDate(page, '2026-12-26T18:00:00');
    for (const [width, height] of [[1920, 945], [1366, 657], [390, 844]]) {
      await page.setViewportSize({ width, height });
      await page.goto('pages/univers.html');
      for (const [salle, cote] of [['bibliotheque', 'gauche'], ['atelier', 'gauche'], ['piste', 'droite'], ['cabinet', 'droite'], ['commune', 'droite']]) {
        await expect(page.locator(`.piece-${salle} .face-${cote} .fenetre-mur`), salle).toHaveCount(1);
        await expect(page.locator(`.chalet-flanc-${cote[0]} .fenetre-dehors[data-salle="${salle}"]`), salle).toHaveCount(1);   // la même, vue du dehors
      }
      const vues = await page.locator('.fenetre-mur').evaluateAll((l) => l.filter((e) => getComputedStyle(e).display !== 'none')
        .map((e) => `${e.closest('.piece').dataset.piece} ${e.parentElement.classList.contains('face-gauche') ? 'g' : 'd'}`));
      const dehors = await page.locator('.fenetre-dehors').evaluateAll((l) => l.filter((e) => getComputedStyle(e).display !== 'none').length);
      expect(dehors).toBe(vues.length);                                        // autant dehors que dedans
      if (width > 640) expect(vues.sort()).toEqual(['atelier g', 'bibliotheque g', 'cabinet d', 'commune d', 'piste d']);   // rien dans la sellerie ni au milieu
      else {                                                                   // téléphone : des deux côtés, sellerie à droite seulement (#378)
        expect(vues).toHaveLength(19);
        expect(vues.filter((v) => v.startsWith('sellerie'))).toEqual(['sellerie d']);
      }
      const m = await page.evaluate(() => {
        const r = (s) => document.querySelector(s).getBoundingClientRect();
        const o = r('.fenetre-oeil'), p = r('.piece-grenier .porte-fond'), e = r('.toit-enseigne'), h = r('.piece-grenier .piece-picto');
        const f = [...document.querySelectorAll('.chalet-ferme')].at(-1), b = f.getBoundingClientRect(), y = b.top + b.height * f.querySelector('path').getAttribute('d').match(/V([\d.]+)/)[1] / 100;
        const poutre = Math.max(o.top - y, y - o.bottom) - 3 * b.height / f.offsetHeight;   // au-dessous, ou au-dessus sur téléphone
        return { poutre, sousEnseigne: o.top - e.bottom, surPorte: p.top - o.bottom, axe: o.left + o.width / 2 - p.left - p.width / 2, taille: o.width, logo: o.left - h.right };
      });
      expect(m.sousEnseigne).toBeGreaterThanOrEqual(0);
      expect(m.poutre).toBeGreaterThanOrEqual(0);
      expect(m.surPorte).toBeGreaterThanOrEqual(0);
      expect(Math.abs(m.axe)).toBeLessThan(2);
      expect(m.taille).toBeGreaterThan(16);
      expect(m.logo).toBeGreaterThan(0);                                       // le logo haltère a laissé la place
    }
  });

  test('voilages aux fenêtres, plafonniers au centre du plafond, lampe pendue sous la poutre (#383, #384)', async ({ page }) => {
    for (const [width, height] of [[1366, 768], [390, 844]]) {
      await page.setViewportSize({ width, height });
      await page.goto('pages/univers.html');
      const m = await page.evaluate(() => {
        const q = (s) => document.querySelector(s), z = (x) => new DOMMatrix(getComputedStyle(x).transform).m43;
        const p = parseFloat(q('.maison').style.getPropertyValue('--p')), fil = q('.piece-grenier .plafonnier');
        const poutre = Math.max(...q('.piece-grenier .chalet-ferme path').getAttribute('d').match(/M50 0V([\d.]+)/).slice(1).map(Number));
        return { voilage: getComputedStyle(q('.piece-commune .voilage-d .voilage-pan')).backgroundImage, tranches: q('.piece-commune .voilage-d').children.length,
          fenetres: [...document.querySelectorAll('.fenetre-mur')].filter((e) => getComputedStyle(e).display !== 'none').length, voilages: [...document.querySelectorAll('.voilage')].filter((e) => getComputedStyle(e).display !== 'none').length, oeil: getComputedStyle(q('.fenetre-oeil'), '::after').content,
          centre: z(q('.piece-commune .plafonnier')) / -p, sousPoutre: fil.offsetHeight - (poutre / 100) * q('.piece-grenier').offsetHeight };
      });
      expect(m.voilage).toContain('voilage');
      expect(m.tranches).toBe(5);                                             // un pan et quatre tranches : du relief (#391)
      expect(m.voilages).toBe(m.fenetres);
      expect(m.oeil).toBe('none');
      expect(m.centre).toBeCloseTo(0.5, 1);
      expect(m.sousPoutre).toBeGreaterThan(0);
      expect(m.sousPoutre).toBeLessThan(12);
    }
  });

  test('lustre d\'hiver au centre de la salle commune, portrait dégagé (#403)', async ({ page }) => {
    for (const [width, height] of [[1920, 945], [1366, 657], [390, 844]]) {
      await page.setViewportSize({ width, height });
      await page.goto('pages/univers.html?saison=hiver');
      const [l, c, s] = await page.evaluate(() => ['.piece-commune .plafonnier', '.cheminee-portrait', '.piece-commune'].map((q) => { const r = document.querySelector(q).getBoundingClientRect(); return { g: r.left, d: r.right, h: r.top, b: r.bottom }; }));
      expect(Math.abs((l.g + l.d) / 2 - (s.g + s.d) / 2), `${width}`).toBeLessThan((s.d - s.g) * 0.03);
      // les lampes s'arrêtent à 74 % de l'image : elles ne mordent que sur le haut du cadre
      const bas = l.h + (l.b - l.h) * 0.74, mord = l.g < c.d ? bas - c.h : 0;
      expect(mord / (c.b - c.h), `${width}`).toBeLessThan(0.3);
    }
  });

  test('salle ouverte ou loupe : le sol se voit toujours, les meubles posés dessus (#405)', async ({ page }) => {
    await page.setViewportSize({ width: 1600, height: 900 });
    await page.goto('pages/univers.html');
    const sol = (n) => page.locator(n).evaluate((e) => e.querySelector('.face-sol').getBoundingClientRect().height / e.getBoundingClientRect().height);
    for (const n of ['.piece-bibliotheque', '.piece-refuge', '.piece-commune']) {
      await page.locator(`${n} .piece-ouvrir`).click({ force: true });
      await expect(page.locator(n)).toHaveClass(/ouverte/);
      await expect.poll(() => sol(n), { message: n }).toBeGreaterThan(0.03);          // vu par la tranche, il ne faisait que 1 %
      await page.keyboard.press('Escape');
      await expect(page.locator(n)).not.toHaveClass(/ouverte/);
    }
    // de retour à la vue d'ensemble, l'œil reprend sa place exacte (l'inclinaison, elle, suit le curseur)
    await expect.poll(() => page.locator('.univers-scene').evaluate((e) => e.style.perspectiveOrigin), { timeout: 15000 }).toBe('');
    await page.setViewportSize({ width: 390, height: 844 });                          // loupe du téléphone
    await page.reload();
    const avant = await sol('.piece-commune');
    await page.locator('[data-loupe="plus"]').first().click();
    await page.waitForTimeout(900);
    expect(Math.abs((await sol('.piece-commune')) - avant)).toBeLessThan(0.02);
  });

  test('curseur au milieu du plancher central : maison droite, vue de face à cette hauteur (#385)', async ({ page }) => {
    await page.setViewportSize({ width: 1600, height: 900 });
    await page.goto('pages/univers.html');
    const vue = () => page.evaluate(() => {
      const r = (s) => document.querySelector(s).getBoundingClientRect(), a = r('.piece-projection'), b = r('.piece-refuge'), s = r('.univers-scene');
      return { x: (a.right + b.left) / 2, y: (a.bottom + b.top) / 2, oeil: s.top + parseFloat(getComputedStyle(document.querySelector('.univers-scene')).perspectiveOrigin.split(' ')[1]) };
    });
    await page.evaluate(() => scrollBy({ top: document.querySelector('.piece-refuge').getBoundingClientRect().top - 450, behavior: 'instant' }));
    await page.waitForTimeout(800);
    const c = await vue();
    expect(Math.abs(c.oeil - c.y)).toBeLessThan(3);
    await page.mouse.move(c.x + 300, c.y - 200);
    await page.mouse.move(c.x, c.y, { steps: 3 });
    await expect.poll(() => page.locator('.maison').evaluate((e) => Math.max(...['--rx', '--ry'].map((v) => Math.abs(parseFloat(e.style.getPropertyValue(v))))))).toBeLessThan(0.3);
  });

  test('ciel de nuit : constellations entières, étoile du berger à l\'écart (#371)', async ({ page }) => {
    await fixerDate(page, '2026-12-26T22:00:00');
    for (const [width, height] of [[1920, 945], [1366, 657], [820, 1100], [390, 844]]) {
      await page.setViewportSize({ width, height });
      await page.goto('pages/univers.html');
      await expect(page.locator('.univers-scene')).toHaveAttribute('data-ciel', /orion/);
      const { ciel, scene, manteau } = await page.evaluate(() => {
        const s = document.querySelector('.univers-scene'), a = s.getBoundingClientRect(), b = document.querySelector('.neige-manteau').getBoundingClientRect();
        return { ciel: JSON.parse(s.dataset.ciel), scene: a.width, manteau: b.left + b.width / 2 - a.left };
      });
      const [gx, gy, gl, gh] = ciel['grande-ourse'], [ox, oy, ol, oh] = ciel.orion;
      for (const [x, y, l, h] of [ciel['grande-ourse'], ciel.orion]) {
        expect(x - l).toBeGreaterThan(0); expect(x + l).toBeLessThan(scene); expect(y - h).toBeGreaterThan(0);
        const [ax, ay] = ciel.astre;
        expect(Math.hypot(Math.max(0, Math.abs(ax - x) - l), Math.max(0, Math.abs(ay - y) - h)), `${width}`).toBeGreaterThan(38);
      }
      expect(gx).toBeLessThan(manteau);                                       // nord à gauche, sud-est à droite
      expect(ox).toBeGreaterThan(manteau);
      expect(gl / gh).toBeCloseTo(1.4, 0);
      expect(ol / oh).toBeCloseTo(1, 0);
      expect(ciel.pleiades[1]).toBeLessThan(oy);                              // les Pléiades au-dessus d'Orion
    }
  });

  test('easter egg : le traîneau du Père Noël passe au-dessus du toit, avec ses étoiles dorées (#263)', async ({ page }) => {
    test.setTimeout(60000);                                             // 40 s d'horloge simulée, flocons compris
    await page.clock.install({ time: new Date('2026-12-24T22:00:00') });
    await page.goto('pages/univers.html');
    await page.locator('.univers-scene').scrollIntoViewIfNeeded();
    const traineau = page.locator('.chalet-ciel .chalet-traineau');
    await page.clock.runFor(15000);
    await expect(traineau).toHaveCount(0);                              // discret : pas dès l'arrivée (#275)
    for (let t = 15; t < 42 && !(await traineau.count()); t++) await page.clock.runFor(1000);   // premier passage entre 20 et 40 s
    await expect(traineau).toBeAttached();
    await page.clock.runFor(800);
    await expect(page.locator('.chalet-etincelle').first()).toBeAttached();
    const { bas, toit } = await page.evaluate(() => ({
      bas: document.querySelector('.chalet-traineau').getBoundingClientRect().bottom,
      toit: document.querySelector('.chalet-faite').getBoundingClientRect().top,
    }));
    expect(bas).toBeLessThan(toit);                                     // au-dessus du toit
    expect(await page.locator('.chalet-ciel').evaluate((e) => getComputedStyle(e).pointerEvents)).toBe('none');
  });

  test('pas de traîneau hors saison ni en mouvement réduit (#263)', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await fixerDate(page, '2026-12-24T22:00:00');
    await page.goto('pages/univers.html');
    await page.waitForTimeout(5000);
    await expect(page.locator('.chalet-traineau')).toHaveCount(0);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await fixerDate(page, '2027-03-01T12:00:00');
    await page.goto('pages/univers.html');
    await expect(page.locator('.chalet-ciel')).toHaveCount(0);
  });

  test('plans de couleur unie derrière les murs du fond, dans la maison (#265, #267)', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await fixerDate(page, '2026-12-26T18:00:00');
    await page.goto('pages/univers.html');
    const plans = page.locator('.chalet-fond-murs');
    await expect(plans).toHaveCount(2);                               // étages et grenier
    for (const plan of await plans.all()) {
      const st = await plan.evaluate((e) => ({ img: getComputedStyle(e).backgroundImage, coul: getComputedStyle(e).backgroundColor, tr: getComputedStyle(e).transform }));
      expect(st.img).toBe('none');                                    // couleur unie seulement
      expect(st.coul).not.toBe('rgba(0, 0, 0, 0)');
      expect(st.tr).toContain('matrix3d');                            // derrière les murs du fond
    }
  });

  test('flancs en rondins, pans de toit en profondeur, combles et charpente du grenier (#269)', async ({ page }) => {
    await fixerDate(page, '2026-12-26T18:00:00');
    await page.goto('pages/univers.html');
    await expect(page.locator('.maison-pieces > .chalet-flanc')).toHaveCount(2);
    await expect(page.locator('.maison-toit > .chalet-pan')).toHaveCount(2);
    await expect(page.locator('.piece-grenier .chalet-rampant')).toHaveCount(2);
    await expect(page.locator('.piece-grenier .chalet-ferme svg')).toHaveCount(2);              // aucune devant l'ouverture (#271)
    // Le grenier remplit le pignon (#271)
    const { grenier, toit } = await page.evaluate(() => ({
      grenier: document.querySelector('.piece-grenier').offsetWidth,
      toit: document.querySelector('.maison-toit').offsetWidth,
    }));
    expect(grenier / toit).toBeGreaterThan(0.9);
    await expect(page.locator('.piece-grenier .face-plafond')).toBeHidden();       // plafond plat remplacé par les rampants
    const flanc = await page.locator('.chalet-flanc-g').evaluate((e) => ({ img: getComputedStyle(e).backgroundImage, tr: getComputedStyle(e).transform }));
    expect(flanc.img).toContain('rondins-nuit.webp');                              // bois du soir précalculé (#275, #277)
    expect(flanc.tr).toContain('matrix3d');
    expect(await page.locator('.piece-grenier').evaluate((e) => parseFloat(e.style.getPropertyValue('--rampant-l')))).toBeGreaterThan(0);
  });

  test('sur téléphone : textures en images précalculées, aucun plan ne touche le sol (#277)', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await fixerDate(page, '2026-12-26T18:00:00');
    await page.goto('pages/univers.html');
    await expect(page.locator('.chalet-sol')).toBeAttached();
    // aucune texture vectorielle (redessinée à chaque angle) dans le chalet
    const svg = await page.evaluate(() => [...document.querySelectorAll('.maison, .maison *')].flatMap((e) =>
      [getComputedStyle(e), getComputedStyle(e, '::before'), getComputedStyle(e, '::after')]
        .map((st) => st.backgroundImage + st.borderImageSource).filter((v) => /univers\/[a-z-]+\.svg/.test(v))));
    expect(svg).toEqual([]);
    // le sol est sous le pied de la maison, la flaque au-dessus : pas de plans confondus
    const { sol, flaque } = await page.evaluate(() => ({
      sol: getComputedStyle(document.querySelector('.chalet-sol')).bottom,
      flaque: getComputedStyle(document.querySelector('.chalet-flaque')).transform,
    }));
    expect(parseFloat(sol)).toBeLessThan(0);
    expect(flaque).toContain('matrix3d');
    expect(await page.locator('.chalet-decor').evaluate((e) => getComputedStyle(e).willChange)).toBe('auto');
  });

  test('sur téléphone : les pièces éloignées de l\'écran ne sont pas dessinées (#279)', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await fixerDate(page, '2026-12-26T18:00:00');
    await page.goto('pages/univers.html');
    const derniere = page.locator('.maison-pieces > .piece').last();
    await derniere.scrollIntoViewIfNeeded();
    await expect(derniere).not.toHaveAttribute('data-loin');
    await expect(page.locator('.piece-grenier')).toHaveAttribute('data-loin', '');
    expect(await page.locator('.piece-grenier .piece-boite').evaluate((e) => getComputedStyle(e).visibility)).toBe('hidden');
    expect(await derniere.locator('.piece-boite').evaluate((e) => getComputedStyle(e).visibility)).toBe('visible');
    await expect(page.locator('.piece-grenier .piece-ouvrir')).toBeAttached();        // boutons et textes intacts
    await page.locator('.piece-grenier').scrollIntoViewIfNeeded();
    await expect(page.locator('.piece-grenier')).not.toHaveAttribute('data-loin');
  });

  test('sur téléphone : faire défiler la page ne redessine pas la maison (#281, #367)', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await fixerDate(page, '2026-12-26T18:00:00');
    await page.goto('pages/univers.html');
    await page.locator('.piece-grenier').scrollIntoViewIfNeeded();
    await page.waitForTimeout(1500);
    const r = await page.evaluate(async () => {
      const m = document.querySelector('.maison'), sc = document.querySelector('.univers-scene');
      const pose = m.style.cssText;
      let ns = 0;
      new MutationObserver(() => ns++).observe(sc, { attributes: true });
      for (let i = 0; i < 10; i++) { scrollBy({ top: 120, behavior: 'instant' }); await new Promise((ok) => setTimeout(ok, 40)); }
      await new Promise((ok) => setTimeout(ok, 700));
      return { ns, immobile: m.style.cssText === pose, transition: m.getAnimations().some((a) => a.transitionProperty === 'transform' && a.playState === 'running') };
    });
    expect(r.transition).toBe(false);
    expect(r.immobile).toBe(true);
    expect(r.ns).toBe(0);                               // fond de la scène jamais repeint
  });

  test('lampadaire : allumé la nuit (thème sombre), éteint le jour, en toute saison (#420, #446, #448)', async ({ page }) => {
    for (const saison of ['hiver', 'printemps', 'ete', 'automne']) {
      await page.goto(`pages/univers.html?saison=${saison}`);
      for (const [theme, eteint] of [['clair', true], ['sombre', false]]) {
        await page.evaluate((t) => { document.documentElement.dataset.theme = t; }, theme);
        const lire = (sel, prop) => page.locator(sel).first().evaluate((e, p) => getComputedStyle(e)[p], prop);
        expect(Number(await lire('.chalet-lampadaire .verre-coeur', 'stopOpacity')) < 0.5, `${saison} ${theme}`).toBe(eteint);
        expect(await lire('.chalet-halo', 'display')).toBe(eteint ? 'none' : 'block');
        expect((await lire('.chalet-decor', 'backgroundImage')).includes('-nuit.webp')).toBe(!eteint);
      }
    }
  });
  test('mode clair, paysage de jour ; mode sombre, paysage de nuit : à toute saison et à chaque date spéciale (#453)', async ({ page }) => {
    test.setTimeout(60_000);
    for (const decor of ['hiver', 'hiver:sapin', 'hiver:nuit-de-noel', 'hiver:jour-de-noel', 'hiver:berger', 'printemps', 'printemps:paques', 'ete', 'ete:lampions', 'ete:lampions:bariole', 'ete:lampions:belge', 'automne', 'automne:citrouilles']) {
      await page.goto(`pages/univers.html?saison=${decor}`);
      for (const theme of ['clair', 'sombre', 'clair']) {                                    // et la bascule marche dans les deux sens
        await page.evaluate((t) => { document.documentElement.dataset.theme = t; }, theme);
        const vu = await page.evaluate(() => {
          const images = (sel) => [...document.querySelectorAll(sel)].flatMap((e) => [...getComputedStyle(e).backgroundImage.matchAll(/univers\/([\w-]+)\.webp/g)].map((m) => m[1]));
          return { paysage: images('.chalet-decor, .chalet-monts, .chalet-sol, .chalet-sapin, .chalet-joncs'), etoiles: getComputedStyle(document.querySelector('.univers-voute')).backgroundImage.includes('data:image/png') };
        });
        expect(vu.paysage.length).toBeGreaterThan(5);
        expect(vu.paysage.filter((n) => n.endsWith('-nuit') !== (theme === 'sombre')), `${decor} ${theme}`).toEqual([]);
        expect(vu.etoiles, `${decor} ${theme}`).toBe(theme === 'sombre');
      }
    }
  });
  test('constellations de la saison, entières dans le ciel libre (#448)', async ({ page }) => {
    for (const [saison, noms] of [['printemps', ['grande-ourse', 'lion']], ['ete', ['cassiopee', 'cygne']], ['automne', ['grande-ourse', 'pegase']]]) {
      await page.goto(`pages/univers.html?saison=${saison}`);
      await expect.poll(() => page.locator('.univers-scene').evaluate((e, l) => l.every((n) => JSON.parse(e.dataset.ciel ?? '{}')[n]), noms), saison).toBe(true);
    }
  });
  test('31 octobre : trois citrouilles creusées sur le parvis, bougies allumées la nuit seulement (#449)', async ({ page }) => {
    await fixerDate(page, '2027-10-31T15:00:00');
    await page.goto('pages/univers.html');
    await expect(page.locator('html')).toHaveAttribute('data-fete', 'citrouilles');
    await expect(page.locator('.chalet-citrouille')).toHaveCount(2);                          // la grosse ; la petite sur la moyenne
    const bougies = () => page.locator('.chalet-citrouille').evaluateAll((l) => l.map((e) => getComputedStyle(e, '::after')).map((c) => c.content !== 'none' && c.backgroundImage.includes('-lueur.webp')));
    await page.evaluate(() => { document.documentElement.dataset.theme = 'clair'; });
    expect(await bougies()).toEqual([false, false]);
    await page.evaluate(() => { document.documentElement.dataset.theme = 'sombre'; });
    expect(await bougies()).toEqual([true, true]);
    await fixerDate(page, '2027-11-01T15:00:00');
    await page.reload();
    await expect(page.locator('.chalet-citrouille')).toHaveCount(0);
  });
  test('neuf salles aménagées : images présentes, porte dégagée, mêmes murs en clair et en sombre (#446, #464)', async ({ page }) => {
    await page.goto('pages/univers.html?saison=ete');
    const salles = page.locator('.piece[data-meublee]');
    await expect(salles).toHaveCount(9);
    const murs = (theme) => page.evaluate((t) => {
      document.documentElement.dataset.theme = t;
      return [...document.querySelectorAll('.piece[data-meublee] :is(.face-fond, .face-gauche, .face-droite)')].map((e) => {
        const c = getComputedStyle(e); return [c.backgroundImage, c.backgroundColor, c.filter].join(' | ');
      });
    }, theme);
    const clair = await murs('clair');
    expect(clair).toHaveLength(27);
    expect(await murs('sombre')).toEqual(clair);
    const images = await page.evaluate(() => [...new Set([...document.querySelectorAll('.piece[data-meublee] :is(.face, .mobilier)')]
      .map((e) => getComputedStyle(e).backgroundImage.match(/url\("([^"]+)"\)/)?.[1]).filter(Boolean))]);
    expect(images.length).toBeGreaterThan(40);
    for (const r of await Promise.all(images.map((u) => page.request.get(u)))) expect(r.status(), r.url()).toBe(200);
    for (const piece of await salles.all()) {
      const m = await piece.evaluate((p) => {
        const porte = p.querySelector('.porte-fond');
        const boite = (e) => [e.offsetLeft - (e === porte && p.dataset.piece === 'grenier' ? e.offsetWidth / 2 : 0), e.offsetWidth];
        return { salle: p.dataset.piece, l: p.offsetWidth, porte: boite(porte), meubles: [...p.querySelectorAll('.mobilier')].map(boite) };
      });
      expect(m.meubles.length, m.salle).toBe(2);                                    // mémoire graphique : deux plans par salle
      for (const [x, l] of m.meubles) {
        expect(x >= -1 && x + l <= m.l + 1, `${m.salle} : un meuble sort de la pièce`).toBe(true);
        expect(x + l <= m.porte[0] + 2 || x >= m.porte[0] + m.porte[1] - 2, `${m.salle} : un meuble cache la porte`).toBe(true);
      }
    }
  });
  test("œil-de-bœuf : les montagnes de l'arrière-plan hors hiver (#421)", async ({ page }) => {
    for (const saison of ['printemps', 'ete', 'automne']) {
      await page.goto(`pages/univers.html?saison=${saison}`);
      const oeil = page.locator('.fenetre-oeil');
      await expect.poll(() => oeil.evaluate((e) => parseFloat(getComputedStyle(e).getPropertyValue('--vue-h')))).toBeGreaterThan(100);
      const monts = await page.locator('.chalet-monts[data-plan="monts"]').evaluate((e) => getComputedStyle(e).backgroundImage.split(', ')[0]);
      expect(await oeil.evaluate((e) => getComputedStyle(e).backgroundImage)).toContain(monts);
    }
  });
  for (const [largeur, hauteur] of [[1366, 768], [1920, 1080]]) {
    test(`envers du sol jamais visible, curseur au plus haut (${largeur} px, #422)`, async ({ page }) => {
      test.setTimeout(45000);
      await page.setViewportSize({ width: largeur, height: hauteur });
      await page.goto('pages/univers.html?saison=printemps');
      await page.locator('.univers-scene').evaluate((e) => scrollBy({ top: e.getBoundingClientRect().bottom - innerHeight, behavior: 'instant' }));
      await page.mouse.move(largeur * 0.7, hauteur * 0.5);
      await page.mouse.move(largeur * 0.7, 2, { steps: 3 });
      const rx = () => page.locator('.maison').evaluate((e) => parseFloat(e.style.getPropertyValue('--rx')));
      await expect.poll(rx).toBeGreaterThan(6);                                // les plafonds se voient toujours
      let avant = -99;
      await expect.poll(async () => { const v = await rx(), fini = Math.abs(v - avant) < 0.01; avant = v; return fini; }, { timeout: 20000 }).toBe(true);
      // l'œil, dans le repère de la maison penchée, reste au-dessus de son pied
      expect(await page.locator('.maison').evaluate((e, a) => {
        const scene = e.closest('.univers-scene'), s = getComputedStyle(scene), H = e.offsetHeight;
        const oeil = parseFloat(s.perspectiveOrigin.split(' ')[1]) - e.offsetTop - H / 2, t = (a * Math.PI) / 180;
        return H / 2 - (oeil * Math.cos(t) + parseFloat(s.perspective) * Math.sin(t));
      }, avant)).toBeGreaterThan(10);
    });
  }
  test('couronne de houx et de gui sur la porte de la salle commune, tant que le sapin est là (#415, #455)', async ({ page }) => {
    const image = (piece) => page.locator(`.piece-${piece} .porte-fond`).evaluate((e) => getComputedStyle(e, '::after').backgroundImage);
    for (const decor of ['hiver:sapin', 'hiver:nuit-de-noel', 'hiver:jour-de-noel', 'hiver:berger']) {
      await page.goto(`pages/univers.html?saison=${decor}`);
      expect(await image('commune'), decor).toContain('couronne.webp');
      expect(await image('atelier'), decor).toBe('none');
    }
    for (const decor of ['hiver', 'ete']) {
      await page.goto(`pages/univers.html?saison=${decor}`);
      expect(await image('commune'), decor).toBe('none');
    }
  });
  test('étages de même hauteur, portes toutes pareilles, plus hautes que les fauteuils (#461) ; cadres des pièces qui se chevauchent (#460)', async ({ page }) => {
    for (const [width, height] of [[1366, 768], [412, 839]]) {
      await page.setViewportSize({ width, height });
      await page.goto('pages/univers.html?saison=ete');
      const m = await page.evaluate(() => {
        const h = (s) => [...document.querySelectorAll(s)].map((e) => e.offsetHeight), cadre = (s) => {
          const e = document.querySelector(s), c = getComputedStyle(e, '::before');
          return { x: e.offsetLeft, y: e.offsetTop, l: e.offsetWidth, h: e.offsetHeight, bord: -parseFloat(c.left), haut: -parseFloat(c.top) };
        };
        return { etages: h('.maison-pieces .piece'), portes: h('.porte-fond'), fauteuil: Math.max(...h('.meuble-fauteuil, .meuble-fauteuil-droite')), a: cadre('.piece-bibliotheque'), b: cadre('.piece-projection') };
      });
      expect(Math.max(...m.etages) - Math.min(...m.etages)).toBeLessThanOrEqual(1);
      expect(m.portes).toHaveLength(10);                                       // toutes les pièces sauf la sellerie, grenier compris
      expect(Math.max(...m.portes) - Math.min(...m.portes)).toBeLessThanOrEqual(1);
      expect(m.portes[0] / m.fauteuil).toBeGreaterThan(1.35);
      const jour = m.b.y === m.a.y ? m.b.x - m.a.x - m.a.l - m.a.bord - m.b.bord : m.b.y - m.a.y - m.a.h - m.a.haut - m.b.haut;
      expect(jour).toBeLessThan(-0.9);                                         // aucun jour entre deux cadres voisins
    }
  });
  test('bascule du thème : aucun fondu dans la maison (#425)', async ({ page }) => {
    await page.goto('pages/univers.html?saison=ete');
    const duree = await page.evaluate(() => {
      document.querySelector('.theme').click();
      return document.documentElement.classList.contains('theme-bascule') && getComputedStyle(document.querySelector('.univers-scene .porte-fond')).transitionDuration;
    });
    expect(duree).toBe('0s');
  });
  test('lampions du jour : bariolés le 21 juin, tricolores le 14 juillet, jaune et rouge le 21, aucun les autres jours (#426, #442)', async ({ page }) => {
    for (const [date, image] of [['2027-06-21', 'lampions-bariole.webp'], ['2027-07-14', 'lampions.webp'], ['2027-07-21', 'lampions-belge.webp']]) {
      await fixerDate(page, `${date}T12:00:00`);
      await page.goto('pages/univers.html');
      expect(await page.locator('.chalet-lampions-avant').evaluate((e) => getComputedStyle(e).backgroundImage), date).toContain(image);
    }
    for (const [decor, visible] of [['ete:lampions:bariole', true], ['ete:lampions', false], ['ete', false], ['hiver', false]]) {   // pupitre et violon : fête de la musique seulement (#471)
      await page.goto(`pages/univers.html?saison=${decor}`);
      await expect(page.locator('.meuble-musique'), decor).toBeAttached();
      await expect(page.locator('.meuble-musique'), decor).toBeVisible({ visible });
    }
    for (const date of ['2027-06-20', '2027-06-22', '2027-07-13', '2027-07-15', '2027-07-20', '2027-07-22']) {
      await fixerDate(page, `${date}T12:00:00`);
      await page.goto('pages/univers.html');
      await expect(page.locator('.chalet-lampe'), date).toBeAttached();
      await expect(page.locator('.chalet-lampions, .lampion'), date).toHaveCount(0);
    }
  });
  test("arbres à l'échelle de la maison : conifères de 1,5 à 2 étages, feuillus de 1 à 1,5 (#440)", async ({ page }) => {
    for (const [width, height] of [[412, 839], [1366, 768]]) {
      await page.setViewportSize({ width, height });
      await page.goto('pages/univers.html?saison=ete');
      await expect(page.locator('.chalet-sapin').first()).toBeAttached();
      const vus = await page.evaluate(() => {      // hauteurs vues à l'écran, en étages
        const etages = new Set([...document.querySelectorAll('.maison-pieces .piece')].map((e) => e.offsetTop)).size;
        const etage = document.querySelector('.maison-pieces').getBoundingClientRect().height / etages;
        return [...document.querySelectorAll('.chalet-sapin')].map((e) => [e.dataset.essence, e.getBoundingClientRect().height / etage]);
      });
      for (const [essence, h] of vus) {
        const [mini, maxi] = { epicea: [1.5, 2], sapin: [1.5, 2], pin: [1.5, 2] }[essence] ?? [1, 1.5];
        expect(h, `${essence}, ${width} px`).toBeGreaterThan(mini - 0.08);
        expect(h, `${essence}, ${width} px`).toBeLessThan(maxi + 0.08);
      }
    }
  });
  test("tourner la maison ne fait repeindre aucune pièce du décor (#438)", async ({ page }) => {
    await page.goto('pages/univers.html?saison=ete');
    // l'angle n'est pas hérité : ni le style ni l'image des descendants ne sont recalculés quand il change
    await page.locator('.maison').evaluate((e) => e.style.setProperty('--ry', '10deg', 'important'));
    const lire = (sel) => page.locator(sel).first().evaluate((e) => getComputedStyle(e).getPropertyValue('--ry'));
    expect(await lire('.maison')).toBe('10deg');
    for (const sel of ['.chalet-sol', '.chalet-decor', '.piece', '.meuble']) expect(await lire(sel), sel).toBe('0deg');
    // les montagnes glissent par leur boîte : l'image elle-même ne reçoit aucune transformation
    expect(await page.locator('.chalet-monts[data-plan="monts"]').evaluate((e) => [getComputedStyle(e).transform, getComputedStyle(e.parentElement).transform !== 'none'])).toEqual(['none', true]);
  });
  test('téléphone : les feuilles du Dracaena longent le voilage sans le traverser, le pot dans la pièce (#436, #438)', async ({ page }) => {
    await page.setViewportSize({ width: 412, height: 839 });
    await page.goto('pages/univers.html?saison=ete');
    const m = await page.locator('.piece-commune').evaluate((e) => {
      const plante = e.querySelector('.meuble-dracaena'), pli = e.querySelector('.voilage-g > .voilage-pli');
      return { feuilles: plante.offsetLeft + plante.offsetWidth * (66 + 8) / 336, voilage: pli.offsetWidth * 0.87,   // dessins : voilage à x = 66 dans un cadre de -8 à 328 ; pli opaque sur 87 % de sa largeur
        image: getComputedStyle(plante).backgroundImage, fond: -new DOMMatrix(getComputedStyle(plante).transform).m43 / parseFloat(getComputedStyle(e).getPropertyValue('--p')) };
    });
    expect(m.image).toContain('dracaena-rideau.webp');
    expect(m.feuilles).toBeGreaterThanOrEqual(m.voilage);
    expect(m.feuilles - m.voilage, 'contre le voilage').toBeLessThan(14);
    expect(m.fond, 'pot décollé du mur du fond').toBeLessThan(0.7);
  });
  test("Dracaena à la place du sapin, bûche neuve l'été, feu allumé sinon (#418, #419)", async ({ page }) => {
    for (const [saison, sapin, foyer] of [['hiver:sapin', true, 'cheminee-feu'], ['hiver', false, 'cheminee-feu'], ['printemps', false, 'cheminee-feu'], ['ete', false, 'cheminee-buche'], ['automne', false, 'cheminee-feu']]) {
      await page.goto(`pages/univers.html?saison=${saison}`);
      await expect(page.locator('.meuble-sapin'), saison).toBeVisible({ visible: sapin });
      await expect(page.locator('.meuble-dracaena'), saison).toBeVisible({ visible: !sapin });
      expect(await page.locator('.cheminee-feu').evaluate((e) => getComputedStyle(e).backgroundImage), saison).toContain(foyer);
    }
  });
  test('lampadaire en relief, tourné vers la caméra ; sapins détaillés (#283)', async ({ page }) => {
    await fixerDate(page, '2026-12-26T18:00:00');
    await page.goto('pages/univers.html');
    const lampe = page.locator('.chalet-lampe');
    await expect(lampe).toBeAttached();
    // fonte ombrée en cylindre, bagues avec leur dessus elliptique
    expect(await page.locator('.chalet-lampadaire .fonte').first().evaluate((e) => getComputedStyle(e).fill)).toContain('chalet-cyl');
    expect(await page.locator('.chalet-lampadaire .dessus').count()).toBeGreaterThanOrEqual(6);
    // la maison tourne : le lampadaire tourne en sens inverse et reste face à nous
    await page.locator('.univers-scene').scrollIntoViewIfNeeded();
    await page.addStyleTag({ content: '.maison, .chalet-lampe { --ry: 10deg !important }' });   // le script pose l'angle sur les deux (#438)
    const tr = await lampe.evaluate((e) => new DOMMatrix(getComputedStyle(e).transform));
    expect(Math.asin(tr.m31) * 180 / Math.PI).toBeCloseTo(-10, 0);  // rotateY(-10deg)
    // neige sur le haut du lampadaire (#285)
    expect(await page.locator('.chalet-lampadaire .neige').count()).toBeGreaterThanOrEqual(3);
    // rondins des côtés de la façade peints avec les bouts sciés, même taille (#285)
    const angle = await page.locator('.maison-pieces').evaluate((e) => {
      const a = getComputedStyle(e, '::after'), b = getComputedStyle(e, '::before');
      return { img: a.backgroundImage, taille: a.backgroundSize, rep: a.backgroundRepeat, bord: b.borderImageWidth };
    });
    expect(angle.img).toContain('cotes-nuit.webp');
    expect(new Set(angle.taille.split(',').map((t) => t.trim().split(' ')[1])).size).toBe(1);   // même hauteur de motif
    expect(angle.rep).toContain('no-repeat round');
    expect(angle.bord.replace(/\s+/g, ' ')).toBe('1 0');
    // sapins isolés à l'image élargie (144 × 240)
    const s = await page.locator('.chalet-sapin').first().evaluate((e) => e.offsetWidth / e.offsetHeight);
    expect(s).toBeCloseTo(0.6, 1);
  });

  test('ciel de nuit : un calque de constellations, non répété, qui suit les étoiles (#287)', async ({ page }) => {
    await fixerDate(page, '2026-12-26T22:00:00');
    await page.goto('pages/univers.html');
    const scene = page.locator('.univers-scene');
    await expect.poll(() => scene.evaluate((e) => e.style.getPropertyValue('--constellations'))).toContain('data:image/png');
    const fond = await page.locator('.univers-voute').evaluate((e) => ({ img: getComputedStyle(e).backgroundImage, rep: getComputedStyle(e).backgroundRepeat }));
    expect(fond.img.match(/data:image\/png/g).length).toBe(2);              // étoiles + constellations
    expect(fond.rep.split(',')[1].trim()).toBe('no-repeat');               // constellations : une seule fois (après l'astre, #312)
    expect(fond.rep.split(',')[2].trim()).toBe('repeat');                  // champ d'étoiles : motif répété
  });

  test('ordinateur : tout le chalet tient à l\'écran, le paysage va jusqu\'aux bords (#293)', async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 657 });
    await fixerDate(page, '2026-12-26T22:00:00');
    await page.goto('pages/univers.html');
    await page.waitForTimeout(600);
    const m = await page.evaluate(() => {
      const maison = document.querySelector('.maison');
      const haut = () => Math.min(...[maison, ...maison.querySelectorAll('.chalet-pente, .neige-manteau')].map((e) => e.getBoundingClientRect().top));
      window.scrollBy({ top: (haut() + maison.getBoundingClientRect().bottom) / 2 - innerHeight / 2, behavior: 'instant' });
      const barres = [...document.querySelectorAll('.barre')].map((e) => e.getBoundingClientRect());
      const sc = document.querySelector('.univers-scene').getBoundingClientRect();
      return { haut: haut(), bas: maison.getBoundingClientRect().bottom, sousBarre: barres[0].bottom, surBarre: barres[1].top,
        gauche: sc.left, droite: sc.right, page: document.documentElement.clientWidth,
        debord: document.documentElement.scrollWidth - document.documentElement.clientWidth };
    });
    expect(m.haut).toBeGreaterThanOrEqual(m.sousBarre - 1);
    expect(m.bas).toBeLessThanOrEqual(m.surBarre + 1);
    expect(Math.round(m.gauche)).toBe(0);
    expect(Math.round(m.droite)).toBe(m.page);
    expect(m.debord).toBe(0);
  });

  test('sellerie : photos des chevaux au mur et en galerie dans le cartel (#303)', async ({ page }) => {
    await fixerDate(page, '2026-06-15T12:00:00');
    await page.goto('pages/univers.html');
    const piece = page.locator('.piece-sellerie');
    await expect(piece).toHaveAttribute('data-avec-image', '');
    expect(await piece.locator('.face-fond').evaluate((e) => getComputedStyle(e).backgroundImage)).toContain('sellerie.webp');
    await expect(piece.locator('.cartel-galerie-titre')).toHaveCount(3);                         // un groupe par équidé
    const vignettes = piece.locator('.cartel-galerie img');
    await expect(vignettes).toHaveCount(5);
    for (const img of await vignettes.all()) {
      expect((await img.getAttribute('alt')).length).toBeGreaterThan(20);              // texte de remplacement réel
      expect(await img.evaluate(async (e) => { e.loading = 'eager'; await e.decode().catch(() => {}); return e.naturalWidth; })).toBeGreaterThan(300);
    }
    const liens = await piece.locator('.cartel-galerie a').evaluateAll((l) => l.map((a) => a.getAttribute('href')));
    for (const href of liens) expect((await page.request.get(new URL(href, page.url()).href)).status()).toBe(200);
  });

  test('pièce ouverte : un clic en dehors ramène à la vue d\'ensemble (#305)', async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 657 });
    await fixerDate(page, '2026-12-26T15:00:00');
    await page.goto('pages/univers.html');
    const piece = page.locator('.piece-sellerie');
    await piece.locator('.piece-ouvrir').click();
    await expect(piece).toHaveClass(/ouverte/);
    await page.waitForTimeout(1800);                                   // fin du zoom sur la pièce
    // un clic dans la pièce elle-même (hors pastilles) la referme aussi, comme un interrupteur (#359)
    const r = await piece.boundingBox();
    await page.mouse.click(r.x + r.width * 0.08, r.y + r.height * 0.5);
    await expect(piece).not.toHaveClass(/ouverte/);
    await piece.locator('.piece-ouvrir').click({ force: true });
    await expect(piece).toHaveClass(/ouverte/);
    await page.waitForTimeout(2500);
    // un clic sur le paysage (point de la scène hors de la pièce et de tout bouton) la referme
    const point = await page.evaluate(() => {
      const sc = document.querySelector('.univers-scene').getBoundingClientRect();
      const p = document.querySelector('.piece.ouverte').getBoundingClientRect();
      for (let y = sc.top + 20; y < sc.bottom - 20; y += 15) for (let x = sc.left + 10; x < sc.right - 10; x += 15) {
        if (x >= p.left && x <= p.right && y >= p.top && y <= p.bottom) continue;
        const e = document.elementFromPoint(x, y);
        if (e && e.classList.contains('univers-scene')) return { x, y };
      }
      return null;
    });
    expect(point).not.toBeNull();
    await page.mouse.click(point.x, point.y);
    await expect(piece).not.toHaveClass(/ouverte/);
    await expect(page.locator('.piece.ouverte')).toHaveCount(0);
    await expect(page.locator('#cartel')).toBeHidden();
  });

  test('pièce ouverte sur grand écran : posée de face, sans inclinaison, pour une image nette (#307)', async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 657 });
    await fixerDate(page, '2026-12-26T15:00:00');
    await page.goto('pages/univers.html');
    await page.locator('.piece-sellerie .piece-ouvrir').click();
    await page.mouse.move(900, 300);
    await page.mouse.move(1000, 200, { steps: 5 });
    await expect.poll(() => page.locator('.maison').evaluate((m) => [m.style.getPropertyValue('--rx'), m.style.getPropertyValue('--ry')].join(' ')),
      { timeout: 6000 }).toBe('0.000deg 0.000deg');
  });

  test('zoom sur grand écran : la maison n’est redessinée qu’une fois posée, et le paysage jamais en grand (#465)', async ({ page }) => {
    await page.setViewportSize({ width: 1400, height: 850 });
    await page.goto('pages/univers.html?saison=hiver');
    const maison = page.locator('.maison');
    const calque = (sel) => page.locator(sel).first().evaluate((e) => getComputedStyle(e).willChange);
    const redessins = await maison.evaluate(async (m) => {                  // images où toute la maison serait redessinée, pendant un zoom
      document.querySelector('[data-loupe="plus"]').click();
      let n = 0;
      for (let i = 0; i < 30; i++) {
        await new Promise((r) => requestAnimationFrame(() => r()));
        if (i > 1 && getComputedStyle(m).willChange === 'auto') n++;
      }
      return n;
    });
    expect(redessins).toBe(0);
    await expect(maison).not.toHaveAttribute('data-anime', { timeout: 15_000 });
    expect(await calque('.maison')).toBe('auto');                            // posée : nette
    for (const sel of ['.chalet-plan', '.chalet-sol', '.neige-toit']) expect(await calque(sel), sel).toBe('transform');
  });
  test('« Pause » : explication au survol, au clavier et sur écran tactile, en français et en anglais (#466)', async ({ page }) => {
    for (const [adresse, avant, apres] of [['pages/univers.html', /Immobilise la maison/, /Remet la maison en mouvement/], ['en/my-world.html', /Holds the house still/, /Sets the house moving/]]) {
      await page.goto(adresse);
      const b = page.locator('[data-action="pause"]');
      const bulle = () => b.evaluate((e) => { const c = getComputedStyle(e, '::after'); return { texte: c.content, vue: c.opacity }; });
      await b.scrollIntoViewIfNeeded();
      expect((await bulle()).texte).toMatch(avant);
      if (await page.evaluate(() => matchMedia('(hover: none)').matches)) await expect(page.locator('#aide-pause')).toBeVisible();
      else {
        await expect(page.locator('#aide-pause')).toBeHidden();
        await b.hover();
        await expect.poll(async () => (await bulle()).vue).toBe('1');
      }
      await b.click();
      expect((await bulle()).texte).toMatch(apres);
      await expect(page.locator('#aide-pause')).toContainText(apres.source.slice(1));
    }
  });
  test('Pâques : poules et poussins dorment la nuit, lapins et œufs restent (#467)', async ({ page }) => {
    await page.goto('pages/univers.html?saison=printemps:paques');
    for (const theme of ['clair', 'sombre', 'clair']) {
      await page.evaluate((t) => { document.documentElement.dataset.theme = t; }, theme);
      const vus = await page.evaluate(() => ['.chalet-poule', '.chalet-lapin', '.chalet-oeufs'].map((q) => [...document.querySelectorAll(q)].every((e) => getComputedStyle(e).display !== 'none')));
      expect(vus, theme).toEqual([theme === 'clair', true, true]);
    }
  });
  test('pétales : naissent dans les arbres en fleurs, en grandissant et en fondu ; plus sombres la nuit (#468)', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('pages/univers.html?saison=printemps:paques');
    await page.locator('.maison').evaluate((e) => scrollBy({ top: e.getBoundingClientRect().bottom - innerHeight + 40, behavior: 'instant' }));
    const petale = page.locator('.saison-petales .petale').first();
    await expect(petale).toBeAttached({ timeout: 15_000 });
    const nait = await petale.evaluate((e) => {
      const r = e.getBoundingClientRect();
      const arbres = [...document.querySelectorAll('.chalet-sapin:is([data-essence="pommier"], [data-essence="cerisier"])')].map((a) => a.getBoundingClientRect());
      return { dansUnArbre: arbres.some((a) => r.left > a.left - 40 && r.left < a.right + 40 && r.top > a.top - 5 && r.top < a.bottom), opacite: +e.style.opacity };
    });
    expect(nait.dansUnArbre).toBe(true);
    expect(nait.opacite).toBeLessThan(0.9);
    await expect.poll(() => petale.evaluate((e) => +e.style.opacity), { timeout: 15_000 }).toBe(1);
    await page.evaluate(() => { document.documentElement.dataset.theme = 'sombre'; });
    expect(await petale.locator('svg').evaluate((e) => getComputedStyle(e).filter)).toContain('brightness(0.46)');
  });
  test('menu de test des saisons : printemps et Pâques, puis retour à la date du jour (#311)', async ({ page }) => {
    await fixerDate(page, '2026-10-15T15:00:00');
    await page.goto('pages/univers.html');
    const menu = page.locator('.saison-test select');
    await expect(menu).toHaveValue('auto');
    await expect(page.locator('html')).toHaveAttribute('data-saison', 'automne');
    await menu.selectOption('printemps:paques');
    await expect(page).toHaveURL(/saison=printemps(%3A|:)paques/);
    await expect(page.locator('html')).toHaveAttribute('data-saison', 'printemps');
    await expect(page.locator('html')).toHaveAttribute('data-fete', 'paques');
    await expect(page.locator('.chalet-poule')).toHaveCount(2);
    const part = await page.locator('.chalet-poule, .chalet-lapin').evaluateAll((l) => Math.max(...l.map((e) => e.offsetHeight / document.querySelector('.piece-commune').offsetHeight)));
    expect(part).toBeLessThan(0.36);                                                          // à l'échelle de la maison (#451)
    await page.goto('pages/projets.html');                                   // gardée pendant la visite
    await expect(page.locator('html')).toHaveAttribute('data-fete', 'paques');
    await expect(page.locator('.saison-test')).toBeHidden();                 // le menu n'est que dans le lampadaire (#312)
    await page.goto('pages/univers.html');
    await expect(page.locator('.chalet-lampe .saison-test select')).toHaveCount(1);
    await page.locator('.saison-test select').selectOption('auto');
    await expect(page.locator('html')).toHaveAttribute('data-saison', 'automne');
    await expect(page.locator('html')).not.toHaveAttribute('data-fete', /./);
  });

  test('temps forts : lampions le 14 juillet, traîneau la nuit de Noël, étoile du berger jusqu\'à l\'Épiphanie (#312)', async ({ page }) => {
    test.slow();                                                                     // une douzaine de rechargements : 30 s ne suffisaient pas sur une machine lente
    await fixerDate(page, '2027-07-14T15:00:00');
    await page.goto('pages/univers.html');
    await expect(page.locator('html')).toHaveAttribute('data-saison', 'ete');
    await expect(page.locator('html')).toHaveAttribute('data-fete', 'lampions');
    await expect(page.locator('.chalet-lampions')).toHaveCount(4);
    await expect(page.locator('.chalet-guirlande svg')).toHaveCount(3);                      // jusqu'au lampadaire et au premier arbre à gauche (#426)
    const vagues = await page.locator('.chalet-lampions-avant').evaluate((e) => (e.offsetWidth / parseFloat(getComputedStyle(e).backgroundSize)) * 3);
    expect(Math.abs(vagues - Math.round(vagues))).toBeLessThan(0.02);                        // vagues entières : aucun lampion coupé
    const flamme = () => page.locator('.chalet-lampions-avant').evaluate((e) => getComputedStyle(e, '::after').backgroundImage);
    await page.evaluate(() => { document.documentElement.dataset.theme = 'sombre'; });
    expect(await flamme()).toContain('lampions-lueur-b.webp');                               // la nuit seulement (#426)
    await page.evaluate(() => { document.documentElement.dataset.theme = 'clair'; });
    expect(await flamme()).toBe('none');
    await expect(page.locator('.chalet-lampe')).toHaveCount(1);                       // le lampadaire, toute l'année
    await fixerDate(page, '2027-07-22T15:00:00');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-saison', 'ete');
    await expect(page.locator('.chalet-lampions')).toHaveCount(0);
    for (const [date, fete, traineau] of [['2026-12-05T20:00:00', null, 0], ['2026-12-06T20:00:00', 'sapin', 0], ['2026-12-24T16:00:00', 'sapin', 0], ['2026-12-24T18:00:00', 'nuit-de-noel', 1], ['2026-12-25T03:00:00', 'jour-de-noel', 1], ['2026-12-25T20:00:00', 'jour-de-noel', 0], ['2026-12-26T20:00:00', 'berger', 0], ['2027-01-03T07:00:00', 'berger', 0], ['2027-01-03T09:00:00', null, 0], ['2034-01-08T07:00:00', 'berger', 0], ['2034-01-08T09:00:00', null, 0]]) {
      await fixerDate(page, date);
      await page.reload();
      await expect(page.locator('html')).toHaveAttribute('data-saison', 'hiver');
      if (fete) await expect(page.locator('html'), date).toHaveAttribute('data-fete', fete);
      else await expect(page.locator('html'), date).not.toHaveAttribute('data-fete', /./);
      await expect(page.locator('.chalet-ciel'), date).toHaveCount(traineau);            // le ciel où passe le traîneau
    }
    await fixerDate(page, '2026-12-28T20:00:00');
    await page.reload();
    expect(await page.locator('.univers-voute').evaluate((e) => getComputedStyle(e).backgroundImage)).toContain('radial-gradient');   // l'étoile du berger
  });

  test('Pâques : le dimanche et le lundi seulement ; intitulés du menu (#455)', async ({ page }) => {
    for (const [date, paques] of [['2027-03-27T15:00:00', false], ['2027-03-28T15:00:00', true], ['2027-03-29T15:00:00', true], ['2027-03-30T15:00:00', false]]) {
      await fixerDate(page, date);
      await page.goto('pages/univers.html');
      const fete = await page.evaluate(() => document.documentElement.dataset.fete ?? null);
      expect(fete, date).toBe(paques ? 'paques' : null);
    }
    expect(await page.locator('.saison-test option').allTextContents()).toEqual(['Saison : du jour', 'Hiver', 'Hiver avec sapin', 'Nuit de Noël', 'Noël', 'De Noël à l\'Épiphanie',
      'Printemps', 'Pâques', 'Été', 'Fête Nationale française', 'Fête de la musique et solstice d\'été', 'Fête Nationale belge', 'Automne', 'Halloween']);
  });

  test('effet drone : le ciel glisse avec la maison, moins que le paysage (#271, #299)', async ({ page }) => {
    await fixerDate(page, '2026-12-26T18:00:00');
    await page.goto('pages/univers.html');
    const scene = page.locator('.univers-scene');
    await scene.scrollIntoViewIfNeeded();
    const b = await scene.boundingBox();
    // ciel : décalage des étoiles ; paysage : centre du décor 3D à l'écran
    const releve = () => page.evaluate(() => {
      const r = document.querySelector('.chalet-decor').getBoundingClientRect();
      return { ciel: new DOMMatrix(getComputedStyle(document.querySelector('.univers-voute')).transform).m41, decor: r.left + r.width / 2 };   // voûte déplacée par transformation (#359)
    });
    const stable = async () => { let a = await releve(); for (;;) { await page.waitForTimeout(400); const c = await releve(); if (Math.abs(c.ciel - a.ciel) < 0.5) return c; a = c; } };
    await page.mouse.move(b.x + b.width * 0.97, b.y + b.height * 0.4);      // maison tournée d'un côté…
    const droite = await stable();
    await page.mouse.move(b.x + b.width * 0.03, b.y + b.height * 0.4);      // … puis de l'autre
    const gauche = await stable();
    const dCiel = gauche.ciel - droite.ciel, dDecor = gauche.decor - droite.decor;
    expect(Math.abs(dCiel)).toBeGreaterThan(5);                              // le ciel suit…
    expect(Math.sign(dCiel)).toBe(Math.sign(dDecor));                       // …dans le même sens…
    expect(Math.abs(dCiel)).toBeLessThan(Math.abs(dDecor));                 // …mais moins que le paysage
    await expect(page.locator('.maison > .chalet-decor')).toBeAttached();
  });
});


test.describe('pelouse sans trouée de ciel (#326)', () => {
  for (const [largeur, hauteur] of [[1366, 768], [2560, 1300]]) {
    test(`le sol couvre toute la largeur du paysage, sur fond opaque (${largeur} px)`, async ({ page }) => {
      await page.setViewportSize({ width: largeur, height: hauteur });
      await page.goto('pages/univers.html?saison=ete');
      const sol = page.locator('.chalet-sol'), decor = page.locator('.chalet-decor');
      await expect.poll(async () => (await sol.evaluate((e) => e.offsetWidth)) >= (await decor.evaluate((e) => e.offsetWidth))).toBe(true);
      const fond = await sol.evaluate((e) => getComputedStyle(e).backgroundColor);
      expect(fond).not.toMatch(/rgba\(0, 0, 0, 0\)|transparent/);
    });
  }
});

test.describe('salle commune meublée (#330)', () => {
  test('sur téléphone : deux fauteuils écartés face à face, sans fauteuil devant la porte, le tapis dessous (#374, #380)', async ({ page }) => {
    for (const width of [360, 412]) {
      await page.setViewportSize({ width, height: 840 });
      await page.goto('pages/univers.html');
      await expect(page.locator('.piece-commune .meuble-fauteuil-droite')).toBeAttached();
      const m = await page.evaluate(() => {
        const e = (s) => { const x = document.querySelector(`.piece-commune ${s}`); return [x.offsetLeft, x.offsetLeft + x.offsetWidth]; };
        const sol = document.querySelector('.piece-commune .face-sol'), css = getComputedStyle(sol), i = css.backgroundImage.split('url(')[0].split('gradient(').length - 1;
        const l = sol.offsetWidth * parseFloat(css.backgroundSize.split(', ')[i]) / 100, x = (sol.offsetWidth - l) * parseFloat(css.backgroundPosition.split(', ')[i]) / 100;
        return { l: sol.offsetWidth, tapis: [x, x + l], g: e('.meuble-fauteuil-gauche'), d: e('.meuble-fauteuil-droite') };
      });
      expect(m.d[0] - m.g[1]).toBeGreaterThan(m.l * 0.12);                     // de la place entre les deux
      for (const [a, b] of [m.g, m.d]) {                                  // l'assise de chacun est au-dessus du tapis
        expect((a + b) / 2).toBeGreaterThan(m.tapis[0]);
        expect((a + b) / 2).toBeLessThan(m.tapis[1]);
      }
      expect(m.g[0]).toBeGreaterThan(m.tapis[0] - 4);
      await expect(page.locator('.piece-commune .meuble-fauteuil')).toBeHidden();
      const z = await page.evaluate(() => {                                      // le voilage reste derrière le dossier du fauteuil (#393)
        const c = document.querySelector('.piece-commune'), v = c.querySelector('.voilage-d'), t = (e) => new DOMMatrix(getComputedStyle(e).transform).m43;
        return { rideau: Math.max(...[...v.children].map((e) => t(v) + t(e))), fauteuil: t(c.querySelector('.meuble-fauteuil-droite')) };
      });
      expect(z.rideau).toBeLessThan(z.fauteuil);
      expect(await page.locator('.table-vapeur').evaluateAll((v) => v.filter((x) => getComputedStyle(x).display !== 'none').length)).toBe(2);   // une par tasse
      expect(await page.locator('.meuble-fauteuil-droite').evaluate((x) => getComputedStyle(x).backgroundImage)).toContain('plaid');
    }
  });

  test('plafonds : le taupe de la salle commune dans toutes les salles, de jour comme de nuit (#407)', async ({ page }) => {
    for (const theme of ['clair', 'sombre']) {
      await page.addInitScript((t) => localStorage.setItem('theme', t), theme);
      await page.goto('pages/univers.html');
      const teintes = await page.locator('.piece:not(.piece-grenier) .face-plafond').evaluateAll((l) => l.map((e) => getComputedStyle(e).backgroundColor));
      expect(teintes.length).toBeGreaterThan(8);
      expect(new Set(teintes), theme).toEqual(new Set(['rgb(203, 186, 174)']));
    }
  });

  test('salle commune : fond grenade, côtés et plafond taupe, de jour comme de nuit (#397)', async ({ page }) => {
    const vues = [];
    for (const theme of ['clair', 'sombre']) {
      await page.goto('pages/univers.html');
      await page.evaluate((t) => { document.documentElement.dataset.theme = t; }, theme);
      vues.push(await page.evaluate(() => ['fond', 'gauche', 'droite', 'plafond'].map((f) => {
        const c = getComputedStyle(document.querySelector(`.piece-commune .face-${f}`));
        return c.backgroundImage + c.backgroundColor;
      })));
    }
    expect(vues[0]).toEqual(vues[1]);                                          // mêmes nuances dans les deux thèmes
    expect(vues[0][0]).toContain('rgb(156, 53, 57)');                          // grenade
    for (const cote of vues[0].slice(1)) expect(cote).toContain('rgb(203, 186, 174)');   // taupe chaud
  });

  test('sur grand écran : les fauteuils laissent la porte libre (#380)', async ({ page }) => {
    for (const width of [1100, 1366, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('pages/univers.html');
      await expect(page.locator('.piece-commune .meuble-fauteuil-droite')).toBeAttached();
      const [fauteuil, porte] = await page.evaluate(() => {
        const r = (s) => document.querySelector(`.piece-commune ${s}`).getBoundingClientRect();
        return [r('.meuble-fauteuil-droite').right, r('.porte-fond').left];
      });
      expect(fauteuil, `${width}`).toBeLessThanOrEqual(porte + 2);
      // pieds arrière du fauteuil de face (dessinés à 18/340 du bas) : sur le sol, pas sur le mur (#389)
      const [pieds, mur] = await page.evaluate(() => {
        const r = (s) => document.querySelector(`.piece-commune ${s}`).getBoundingClientRect(), f = r('.meuble-fauteuil');
        return [f.bottom - f.height * (18 / 340), r('.face-fond').bottom];
      });
      expect(pieds, `${width}`).toBeGreaterThan(mur);
    }
  });

  test('tapis et fauteuil toute l\'année ; sapin du 6 décembre à l\'Épiphanie ; cadeau le 25/12 seulement', async ({ page }) => {
    test.setTimeout(60_000);   // cinq chargements complets de la page : 25 à 30 s sur les serveurs de GitHub (#453)
    await page.setViewportSize({ width: 1600, height: 900 });
    for (const [q, sapin, cadeau] of [['ete', false, false], ['hiver:sapin', true, false], ['hiver:nuit-de-noel', true, false], ['hiver:jour-de-noel', true, true], ['hiver:berger', true, false]]) {
      await page.goto(`pages/univers.html?saison=${q}`);
      await expect(page.locator('.piece-commune .meuble-fauteuil'), q).toBeVisible();
      await expect(page.locator('.piece-commune .meuble-table'), q).toBeVisible();
      await expect(page.locator('.piece-commune .meuble-fauteuil-gauche'), q).toBeVisible();   // coin de conversation (#351)
      await expect(page.locator('.piece-commune .meuble-fauteuil-droite'), q).toBeVisible();
      expect(await page.locator('.piece-commune .face-sol').evaluate((e) => getComputedStyle(e).backgroundImage), q).toContain('tapis');
      await expect(page.locator('.table-vapeur'), q).toHaveCount(3);                            // une par tasse (#362)
      // le portrait au-dessus de la cheminée n'est pas caché par le plafond (#359)
      const [portrait, piece] = await page.evaluate(() => ['.cheminee-portrait', '.piece-commune'].map((s) => document.querySelector(s).getBoundingClientRect().top));
      expect(portrait, q).toBeGreaterThan(piece);
      // lustre et poinsettia : l'hiver seulement (#403) ; plafonnier simple le reste de l'année
      const hiver = q.startsWith('hiver');
      expect((await page.locator('.piece-commune .plafonnier').evaluate((e) => getComputedStyle(e).backgroundImage)).includes('lustre'), q).toBe(hiver);
      if (!hiver) await expect(page.locator('.cheminee-poinsettia'), q).toBeHidden();
      else {   // la plante, sur le coin gauche du rebord, ne cache qu'un coin du portrait (#399)
        const [fleur, cadre, foyer] = await page.evaluate(() => ['.cheminee-poinsettia', '.cheminee-portrait', '.meuble-cheminee'].map((s) => { const r = document.querySelector(s).getBoundingClientRect(); return { g: r.left, d: r.right, h: r.top, b: r.bottom, l: r.width, t: r.height }; }));
        expect(Math.abs(fleur.b - (foyer.h + foyer.t * 0.533)), q).toBeLessThan(4);
        const cache = Math.max(0, fleur.d - cadre.g) * Math.max(0, cadre.b - fleur.h);
        expect(cache / ((cadre.d - cadre.g) * (cadre.b - cadre.h)), q).toBeLessThan(0.12);
      }
      if (sapin) await expect(page.locator('.meuble-sapin'), q).toBeVisible(); else await expect(page.locator('.meuble-sapin'), q).toBeHidden();
      if (cadeau) await expect(page.locator('.meuble-cadeau'), q).toBeVisible(); else await expect(page.locator('.meuble-cadeau'), q).toBeHidden();
    }
    await page.goto('pages/univers.html?saison=hiver:jour-de-noel');
    await page.locator('.piece-commune .piece-ouvrir').click({ force: true });
    await page.locator('.meuble-cadeau').click();
    await expect(page.getByRole('dialog')).toContainText('La façon de donner vaut mieux que ce qu’on donne');
    await expect(page.getByRole('dialog')).toContainText('Corneille');
    await page.keyboard.press('Escape');
    await expect(page.locator('.billet')).toHaveCount(0);
    // déballé, le cadeau reste ouvert, même en quittant la salle ; seul un rechargement le referme (#407)
    const cadeau = page.locator('.meuble-cadeau');
    await expect(cadeau).toHaveAttribute('data-ouvert', 'oui');
    await page.keyboard.press('Escape');
    await expect(page.locator('.piece-commune')).not.toHaveClass(/ouverte/);
    await expect(cadeau.locator('.cadeau-dessin')).toHaveCount(1);
    await cadeau.evaluate((e) => e.click());
    await expect(page.locator('.billet')).toHaveCount(1);
    await expect(cadeau.locator('.cadeau-dessin')).toHaveCount(1);
    await page.reload();
    await expect(page.locator('.meuble-cadeau')).not.toHaveAttribute('data-ouvert', /./);
    await page.goto('pages/univers.html?saison=auto');
  });
});

test('photos de personnes : pas de clic droit ni de glisser (#340)', async ({ page }) => {
  await page.goto('index.html');
  const bloque = await page.locator('img[data-protege]').first().evaluate((e) => { const ev = new MouseEvent('contextmenu', { bubbles: true, cancelable: true }); e.dispatchEvent(ev); return ev.defaultPrevented; });
  expect(bloque).toBe(true);
  await page.goto('pages/univers.html?saison=ete');
  for (const sel of ['.piece-sellerie', '.cartel-galerie img', '.cheminee-portrait']) {
    const b = await page.locator(sel).first().evaluate((e) => { const ev = new MouseEvent('contextmenu', { bubbles: true, cancelable: true }); e.dispatchEvent(ev); return ev.defaultPrevented; });
    expect(b, sel).toBe(true);
  }
  await page.goto('pages/univers.html?saison=auto');
});

test('neige : un clic traverse les flocons (#340)', async ({ page }) => {
  await page.goto('index.html?saison=hiver');
  await expect(page.locator('.saison-neige')).toHaveCSS('pointer-events', 'none');
  await page.goto('index.html?saison=auto');
});

test.describe('loupe sur la maison et le paysage (#342)', () => {
  for (const [w, h] of [[1280, 800], [390, 844]]) {
    test(`jusqu'aux deux tiers d'une pièce à l'écran (${w} px)`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await page.goto('pages/univers.html?saison=hiver:jour-de-noel');
      await page.locator('.univers-scene').scrollIntoViewIfNeeded();
      const plus = page.locator('[data-loupe="plus"]');
      await expect(plus).toBeVisible();
      await expect(page.locator('[data-loupe="moins"]')).toHaveAttribute('aria-disabled', 'true');
      for (let i = 0; i < 10 && await plus.getAttribute('aria-disabled') !== 'true'; i++) await plus.click();
      await expect(plus).toHaveAttribute('aria-disabled', 'true');
      await expect(page.locator('.maison')).toHaveAttribute('data-loupe', '');
      // le zoom glisse jusqu'à sa cible : on attend qu'il soit posé
      await expect.poll(async () => page.evaluate(() => {
        const piece = document.querySelector('.maison-pieces .piece:not(.piece-grenier):not(.piece-large)');
        return Math.round(100 * piece.getBoundingClientRect().width / document.querySelector('.univers-scene').clientWidth);
      }), { timeout: 5000 }).toBeGreaterThan(140);
      const ratio = await page.evaluate(() => {
        const piece = document.querySelector('.maison-pieces .piece:not(.piece-grenier):not(.piece-large)');
        return piece.getBoundingClientRect().width / document.querySelector('.univers-scene').clientWidth;
      });
      expect(ratio).toBeLessThan(1.56);                 // l'écran montre les deux tiers de la pièce, pas moins
      expect(await page.locator('.cheminee-portrait').evaluate((e) => getComputedStyle(e).filter)).toBe('none');   // net sous la loupe (#381)
      await page.locator('[data-loupe="normal"]').click();
      await expect(page.locator('.maison')).not.toHaveAttribute('data-loupe', '');
      await expect(page.locator('[data-loupe="moins"]')).toHaveAttribute('aria-disabled', 'true');
      await page.goto('pages/univers.html?saison=auto');
    });
  }
});

test('CV vidéo : page « vidéo seule » avec le bouton vers le site, et bouton Partager (#356)', async ({ page }) => {
  await page.goto('pages/cv-video-seule.html?t=90');
  await expect(page.locator('.vs-portfolio')).toHaveAttribute('href', '../index.html');
  await page.goto('en/video-cv-alone.html');
  await expect(page.locator('.vs-portfolio')).toHaveText('Open the e-portfolio');
  await page.route('**/pages/cv-video.html', async (route) => {
    const r = await route.fetch();
    let h = await r.text();
    const k = h.lastIndexOf('<div class="video-cadre video-attente">');
    h = `${h.slice(0, k)}<figure class="video-cadre"><video controls></video></figure>${h.slice(k)}`;
    await route.fulfill({ response: r, body: h });
  });
  await page.goto('pages/cv-video.html');
  await page.locator('.video-partage-plus').click();
  await page.locator('.video-partage-temps').fill('1:30');
  await page.locator('.video-partage-copier').click();
  await expect(page.locator('.video-partage')).toHaveAttribute('data-lien', /cv-video-seule\.html\?t=90$/);
});

test('« let it snow » : stalactites sur la seule barre de navigation, cassables ; givre qui se reforme ; maison épargnée (#361)', async ({ page }) => {
  test.setTimeout(60_000);   // l'attente du givre seule peut prendre 25 s
  await page.goto('pages/univers.html');
  await page.locator('#formulaire-contact textarea[name="message"]').fill('let it snow');
  await expect(page.locator('.ng-givre')).toBeAttached();
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  await page.addStyleTag({ content: '.ng-stalactites { animation-duration: 0.01s !important; animation-delay: 0s !important; }' });
  const boutons = page.locator('.navigation-liste > li > :is(a, button)');
  await expect(page.locator('.ng-stalactites')).toHaveCount(await boutons.count());
  await expect.poll(() => page.locator('.ng-givre').evaluate((e) => e.style.clipPath)).toContain('evenodd');
  const alpha = (x, y) => page.evaluate(([a, b]) => { const c = document.querySelector('.ng-givre'), k = c.width / innerWidth; return c.getContext('2d').getImageData(a * k, b * k, 1, 1).data[3]; }, [x, y]);
  const cassees = () => page.evaluate(() => [...document.querySelectorAll('.ng-pointe')].filter((e) => e.getBoundingClientRect().height < 1).length);
  const r = await boutons.nth(1).boundingBox(), y = r.y + r.height + 4;
  await page.waitForTimeout(200);
  expect(await cassees()).toBe(0);
  await page.mouse.move(r.x, y); await page.mouse.down(); await page.mouse.move(r.x + r.width, y, { steps: 5 }); await page.mouse.up();
  expect(await cassees()).toBeGreaterThan(0);
  expect(await alpha(r.x + r.width / 2, y)).toBeLessThan(60);
  await expect.poll(cassees, { timeout: 12000 }).toBe(0);                                      // elles repoussent
  await expect.poll(() => alpha(r.x + r.width / 2, y), { timeout: 25000 }).toBeGreaterThan(120);   // le givre aussi
  await page.keyboard.press('Escape');
  await expect(page.locator('.ng-canevas, .ng-calque')).toHaveCount(0);
});

test('salle commune : bandes satinées sur le seul mur grenade, murs taupe unis (#409)', async ({ page }) => {
  for (const [width, height] of [[1366, 768], [390, 844]]) {
    await page.setViewportSize({ width, height });
    await page.goto('pages/univers.html');
    const fond = (face) => page.locator(`.piece-commune .face-${face}`).evaluate((e) => getComputedStyle(e).backgroundImage);
    expect(await fond('fond')).toContain('bandes-satinees.webp');
    for (const face of ['gauche', 'droite', 'plafond']) expect(await fond(face), face).not.toContain('bandes-satinees');
  }
});

test('sellerie : la porte extérieure monte aussi haut que les portes de box (#410)', async ({ page }) => {
  for (const [width, height] of [[1366, 768], [390, 844]]) {
    await page.setViewportSize({ width, height });
    await page.goto('pages/univers.html');
    // portes de box : 850 des 900 px de l'image du fond ; porte extérieure : 270 des 280 px de son image
    const part = await page.locator('.piece-sellerie .face-gauche').evaluate((e) => parseFloat(getComputedStyle(e).backgroundSize.split(',')[1].trim().split(' ')[1]));
    expect(Math.abs((part / 100) * (270 / 280) - 850 / 900)).toBeLessThan(0.01);
  }
});

test('paysage en plans séparés : plus un plan est loin, moins il glisse quand la maison tourne (#411)', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await fixerDate(page, '2026-12-26T18:00:00');
  await page.goto('pages/univers.html');
  const scene = page.locator('.univers-scene');
  await scene.scrollIntoViewIfNeeded();
  const b = await scene.boundingBox();
  const centres = () => page.evaluate(() => ['.chalet-decor', ...['collines', 'monts', 'loin'].map((p) => `.chalet-monts[data-plan="${p}"]`)].map((sel) => {
    const e = document.querySelector(sel), r = document.createElement('i');       // le milieu du plan, à l'écran
    r.style.cssText = 'position:absolute;left:50%;top:50%;width:0;height:0'; e.append(r);
    const x = r.getBoundingClientRect().left; r.remove(); return x;
  }));
  const ry = () => page.locator('.maison').evaluate((e) => parseFloat(e.style.getPropertyValue('--ry')));
  await page.mouse.move(b.x + b.width * 0.99, 400);
  await expect.poll(ry, { timeout: 15000 }).toBeGreaterThan(11.5);
  const droite = await centres();
  expect(await ry()).toBeLessThan(13);                                         // mouvement moins ample
  await page.mouse.move(b.x + b.width * 0.01, 400);
  await expect.poll(ry, { timeout: 15000 }).toBeLessThan(-11.5);
  const gauche = await centres();
  const glisse = droite.map((x, i) => Math.abs(x - gauche[i]));
  for (let i = 1; i < 4; i++) expect(glisse[i], `plan ${i}`).toBeLessThan(glisse[i - 1] - 4);
});

test('ordinateur : toit tassé, maison entière entre les deux bandes fixes, avec une marge de parvis (#413)', async ({ page }) => {
  for (const saison of ['hiver', 'ete']) for (const [width, height] of [[1366, 657], [1920, 945]]) {
    await page.setViewportSize({ width, height });
    await page.goto(`pages/univers.html?saison=${saison}`);
    await page.waitForTimeout(500);
    const m = await page.evaluate(() => {
      const maison = document.querySelector('.maison'), bas = maison.getBoundingClientRect().bottom;
      const haut = Math.min(...[...maison.querySelectorAll('.chalet-pente, .neige-manteau, .chalet-souche')].filter((e) => e.offsetHeight).map((e) => e.getBoundingClientRect().top));
      const barres = [...document.querySelectorAll('.barre')].reduce((t, e) => t + e.offsetHeight, 0);
      const toit = document.querySelector('.maison-toit');
      return { maison: bas - haut, dispo: innerHeight - barres, pente: toit.offsetHeight / toit.offsetWidth, parvis: document.querySelector('.univers-scene').getBoundingClientRect().bottom - bas };
    });
    expect(m.dispo - m.maison, `${saison} ${width}`).toBeGreaterThan(30);     // souche et neige comprises
    expect(m.parvis).toBeGreaterThan(30);
    expect(m.pente).toBeCloseTo(0.262, 2);
  }
});

test('cheminée en relief : façade décollée du mur, flancs et tablette en épaisseur (#414)', async ({ page }) => {
  for (const [width, height] of [[1366, 768], [390, 844]]) {
    await page.setViewportSize({ width, height });
    await page.goto('pages/univers.html');
    const z = (sel) => page.locator(sel).evaluateAll((l) => l.map((e) => new DOMMatrix(getComputedStyle(e).transform).m43));
    const [facade] = await z('.meuble-cheminee'), p = await page.locator('.maison').evaluate((e) => parseFloat(e.style.getPropertyValue('--p')));
    expect(facade / p).toBeCloseTo(-0.8, 1);
    for (const t of await z('.cv-tranche')) { expect(t).toBeLessThan(facade); expect(t).toBeGreaterThan(-p); }   // entre la façade et le mur
    for (const t of await z('.cv-tablette')) expect(t).toBeGreaterThan(facade);                                    // en avant
  }
});
