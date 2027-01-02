/* Smartphone : actualisation et arrivée après un balayage (scripts/tete.js, balayage.js) — #200 */
import { test, expect } from './fixtures.mjs';

test('actualiser une sous-page la laisse en place (#346)', async ({ page }) => {
  await page.goto('pages/projets.html');
  await page.reload();
  await expect(page).toHaveURL(/\/pages\/projets\.html$/);

  await page.goto('en/skills.html');
  await page.reload();
  await expect(page).toHaveURL(/\/en\/skills\.html$/);
});

test('actualiser la page Accessibilité la laisse en place', async ({ page }) => {
  await page.goto('pages/accessibilite.html');
  await page.reload();
  await expect(page).toHaveURL(/accessibilite\.html$/);
});

test('actualiser l\'accueil repart du haut de la page', async ({ page }) => {
  await page.goto('index.html');
  await page.reload();
  expect(await page.evaluate(() => history.scrollRestoration)).toBe('manual');
});

test('l\'arrivée après un balayage reprend le sens du geste', async ({ page }) => {
  await page.goto('index.html');
  await page.evaluate(() => sessionStorage.setItem('balayage', 'gauche'));
  await page.goto('pages/competences.html');
  await expect(page.locator('html')).toHaveAttribute('data-arrivee', 'gauche');
  expect(await page.evaluate(() => sessionStorage.getItem('balayage'))).toBeNull();
});

for (const [adresse, calendriers, formulaire] of [
  ['index.html', /pages\/calendrier-alternance\.html$/, /pages\/formulaire-convention\.html$/],
  ['en/index.html', /en\/work-study-calendar\.html$/, /en\/internship-form\.html$/],
]) {
  test(`${adresse} : documents de stage visibles sous les brèves, icône du plan détachée de ses voisins`, async ({ page }) => {
    await page.goto(adresse);
    const liens = page.locator('.documents-stage a');
    await expect(liens).toHaveCount(2);
    for (const [i, cible] of [calendriers, formulaire].entries()) {
      await expect(liens.nth(i)).toBeVisible();
      expect(await liens.nth(i).evaluate((a) => a.href)).toMatch(cible);
    }
    for (const largeur of [320, 360, 412]) {
      await page.setViewportSize({ width: largeur, height: 800 });
      const [visite, plan, menu] = await page.evaluate(() => ['.visite-lancer-barre svg', '.plan-icone', '.barre-haut .barre-lien']
        .map((s) => document.querySelector(s).getBoundingClientRect()).map(({ left, right }) => ({ left, right })));
      expect(plan.left - visite.right, `visite et plan à ${largeur} px`).toBeGreaterThanOrEqual(9);
      expect(menu.left - plan.right, `plan et Menu à ${largeur} px`).toBeGreaterThanOrEqual(9);
    }
  });
}
