/* Neige saisonnière du 20 décembre au 3 janvier (scripts/tete.js, scripts/saison.js) — #251 */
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
      expect(nombre, adresse).toBeGreaterThanOrEqual(8);
      expect(nombre, adresse).toBeLessThanOrEqual(22);
      await expect(page.locator('.saison-neige')).toHaveAttribute('aria-hidden', 'true');
    }
  });

  for (const [date, attendu] of [
    ['2026-12-19T23:55:00', false], ['2026-12-20T00:05:00', true],
    ['2027-01-03T23:55:00', true], ['2027-01-04T00:05:00', false], ['2027-06-15T12:00:00', false],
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
    await fixerDate(page, '2027-01-04T12:00:00');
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
    // Thème sombre d'hiver : paysage de nuit et motif d'étoiles en arrière-plans de la scène (#259)
    const fond = await page.locator('.univers-scene').evaluate((e) => getComputedStyle(e).backgroundImage);
    expect(fond).toContain('paysage-nuit.svg');
    expect(fond).toContain('data:image/png');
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
    expect(fond).toContain('paysage.svg');
    expect(fond).not.toContain('data:image/png');                                 // pas d'étoiles le jour
    await expect(page.locator('.chalet-halo')).toBeHidden();
    await expect(page.locator('[data-total-lettres]')).toHaveText('eleven');
  });

  test('hors saison : la maquette sur sa table, quatorze indices', async ({ page }) => {
    await fixerDate(page, '2027-02-10T12:00:00');
    await page.goto('pages/univers.html');
    await expect(page.locator('.chalet-lampe')).toHaveCount(0);
    expect(await page.locator('.univers-scene').evaluate((e) => getComputedStyle(e).backgroundImage)).not.toContain('paysage');
    await expect(page.locator('.maison-socle')).toBeVisible();
    await expect(page.locator('[data-total]')).toHaveText('14');
    await expect(page.locator('[data-total-lettres]')).toHaveText('quatorze');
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
      return { gauche: pieces.left - scene.left, droite: scene.right - pieces.right, bas: scene.bottom - pieces.bottom, chevauche };
    });
    expect(mesures.gauche).toBeGreaterThan(16);
    expect(mesures.droite).toBeGreaterThan(16);
    expect(mesures.bas).toBeGreaterThan(16);
    expect(mesures.chevauche).toBe(false);
  });

  test('sur téléphone : balancement suspendu pendant le défilement, murs du fond sans grain (#261)', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await fixerDate(page, '2026-12-26T18:00:00');
    await page.goto('pages/univers.html');
    await page.locator('.univers-scene').scrollIntoViewIfNeeded();
    const angle = () => page.locator('.maison').evaluate((e) => e.style.getPropertyValue('--ry'));
    await page.waitForTimeout(300);
    const releves = [];
    for (let i = 0; i < 8; i++) {                  // défilement continu : l'angle ne bouge plus
      await page.mouse.wheel(0, 60);
      await page.waitForTimeout(90);
      if (i >= 2) releves.push(await angle());
    }
    expect(new Set(releves).size).toBe(1);
    await page.waitForTimeout(1200);               // défilement fini : le balancement reprend
    expect(await angle()).not.toBe(releves[0]);
    const fond = await page.locator('.face-fond').first().evaluate((e) => getComputedStyle(e).backgroundImage);
    expect(fond).not.toContain('svg');
  });

  test('easter egg : le traîneau du Père Noël passe au-dessus du toit, avec ses étoiles dorées (#263)', async ({ page }) => {
    await fixerDate(page, '2026-12-24T22:00:00');
    await page.goto('pages/univers.html');
    await page.locator('.univers-scene').scrollIntoViewIfNeeded();
    const traineau = page.locator('.chalet-ciel .chalet-traineau');
    await expect(traineau).toBeAttached({ timeout: 10000 });            // premier passage peu après l'arrivée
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

  test('fond couleur des murs derrière les pièces : un mur peint en retard ne montre pas le ciel (#265)', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await fixerDate(page, '2026-12-26T18:00:00');
    await page.goto('pages/univers.html');
    await expect(page.locator('.chalet-lampe')).toBeAttached();
    const zones = await page.evaluate(() => {
      const scene = document.querySelector('.univers-scene');
      const v = (n) => parseFloat(scene.style.getPropertyValue(n));
      const rel = (e) => { let x = 0, y = 0; for (let n = e; n && n !== scene; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; } return { x, y, l: e.offsetWidth, h: e.offsetHeight }; };
      return {
        mur: { x: v('--mur-x'), y: v('--mur-y'), l: v('--mur-l'), h: v('--mur-h') },
        pieces: rel(document.querySelector('.maison-pieces')),
        grenier: { x: v('--grenier-x'), l: v('--grenier-l') },
        fond: getComputedStyle(scene).backgroundImage,
      };
    });
    // la teinte couvre presque toute la zone des étages, sans en dépasser
    expect(zones.mur.x).toBeGreaterThanOrEqual(zones.pieces.x);
    expect(zones.mur.x + zones.mur.l).toBeLessThanOrEqual(zones.pieces.x + zones.pieces.l);
    expect(zones.mur.l).toBeGreaterThan(zones.pieces.l * 0.85);
    expect(zones.mur.h).toBeGreaterThan(zones.pieces.h * 0.9);
    expect(zones.grenier.l).toBeGreaterThan(0);
    expect(zones.fond.match(/linear-gradient/g).length).toBeGreaterThanOrEqual(3);   // murs, grenier, ciel
  });
});

