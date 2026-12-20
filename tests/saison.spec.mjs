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
      expect(nombre, adresse).toBeGreaterThanOrEqual(6);
      expect(nombre, adresse).toBeLessThanOrEqual(16);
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

  test('la souris fait tourbillonner les flocons proches, qui reprennent ensuite leur chute', async ({ page }) => {
    await fixerDate(page, '2026-12-25T10:00:00');
    await page.goto('index.html');
    await expect(flocons(page).first()).toBeAttached();
    // On fige les flocons (animations en pause) pour viser l'un d'eux
    const cible = await page.evaluate(() => {
      document.getAnimations().filter((a) => a.effect?.target?.closest?.('.saison-neige')).forEach((a) => a.pause());
      const f = [...document.querySelectorAll('.saison-neige .sn-flocon')].map((e) => e.getBoundingClientRect())
        .find((b) => b.top > 80 && b.bottom < innerHeight - 80 && b.left > 160 && b.right < innerWidth - 160);
      return f && { x: f.left + f.width / 2, y: f.top + f.height / 2 };
    });
    test.skip(!cible, 'aucun flocon au milieu de l\'écran à cet instant');
    await page.mouse.move(cible.x - 140, cible.y + 6);
    await page.mouse.move(cible.x + 20, cible.y + 6, { steps: 6 });
    await expect.poll(() => page.evaluate(() => [...document.querySelectorAll('.saison-neige .sn-remous')]
      .some((r) => r.style.translate !== ''))).toBe(true);
    // Puis le remous s'éteint : retour sur la trajectoire normale
    await expect.poll(() => page.evaluate(() => [...document.querySelectorAll('.saison-neige .sn-remous')]
      .every((r) => r.style.translate === '')), { timeout: 15000 }).toBe(true);
  });
});
