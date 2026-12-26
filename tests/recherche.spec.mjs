/* Recherche dans le site (#434) : scripts/recherche.js, index de outils/pages/recherche.mjs */
import { readFileSync } from 'node:fs';
import { test, expect } from './fixtures.mjs';

const index = (langue) => JSON.parse(readFileSync(new URL(`../scripts/recherche-${langue}.json`, import.meta.url), 'utf8'));
const lire = (chemin) => readFileSync(new URL(`../${chemin}`, import.meta.url), 'utf8');
const saisie = (page) => page.locator('.recherche-saisie');
const liens = (page) => page.locator('.recherche-lien');

for (const langue of ['fr', 'en']) {
  test(`index ${langue} : adresses existantes, tous les projets, aucun contenu masqué`, () => {
    const fiches = index(langue);
    for (const [, , titre, adresse] of fiches) {
      const [fichier, ancre] = adresse.split('#');
      const contenu = lire(fichier);
      if (ancre) {
        const repere = ancre.startsWith('piece-') ? `data-piece="${ancre.slice(6)}"` : `id="${ancre}"`;
        expect(contenu, titre).toContain(repere);
      }
    }
    const cartes = lire(langue === 'fr' ? 'pages/projets.html' : 'en/projects.html').match(/carte-emplacement"/g).length;
    expect(fiches.filter(([sorte]) => sorte === 'projet')).toHaveLength(cartes);
    expect(JSON.stringify(fiches)).not.toMatch(/MongoDB|Docker|\bReact\b|MySQL|espace\.html/);
  });
}

test('accents et majuscules ignorés, le projet cherché arrive en tête et s\'ouvre avec Entrée', async ({ page }) => {
  await page.goto('index.html');
  await saisie(page).fill('GEOCODAGE');
  await expect(liens(page).first()).toContainText('Géocodage Flask');
  await expect(page.locator('.recherche-bilan')).toContainText('résultat');
  await saisie(page).press('Enter');
  await expect(liens(page).first()).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/pages\/projets\.html#geocodage-flask$/);
  await expect(page.locator('#geocodage-flask')).toBeVisible();
});

test('en anglais, depuis une sous-page', async ({ page }) => {
  await page.goto('en/skills.html');
  await saisie(page).fill('internship');
  await expect(page.locator('.recherche-bilan')).toContainText('results');
  for (const lien of await liens(page).evaluateAll((as) => as.map((a) => a.getAttribute('href')))) {
    expect(lien).toMatch(/\/e-portfolio\/(en\/|medias\/|cv-)/);
  }
});

test('clavier : flèches, puis Échap referme et rend le focus', async ({ page }) => {
  await page.goto('index.html');
  await saisie(page).fill('java');
  await expect(liens(page).nth(1)).toBeVisible();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await expect(liens(page).nth(1)).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowUp');
  await expect(saisie(page)).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('.recherche-volet')).toBeHidden();
  await expect(page.locator('.recherche-lancer')).toBeFocused();
});

test('aucun résultat, puis index injoignable : le visiteur est prévenu', async ({ page }) => {
  await page.goto('index.html');
  await saisie(page).fill('zzzz');
  await expect(page.locator('.recherche-bilan')).toContainText('Aucun résultat');
  await page.route(/recherche-fr\.json/, (route) => route.abort());
  await page.reload();
  await saisie(page).fill('java');
  await expect(page.locator('.recherche-bilan')).toContainText('indisponible');
});

test('ce qui est tapé n\'est jamais interprété comme du HTML', async ({ page }) => {
  await page.goto('index.html');
  await saisie(page).fill('<img src=x onerror=alert(1)>');
  await expect(page.locator('.recherche-bilan')).toBeVisible();
  await expect(page.locator('.recherche-volet img')).toHaveCount(0);
});

test('une pièce de « Mon univers » s\'ouvre à l\'arrivée', async ({ page }) => {
  await page.goto('index.html');
  await saisie(page).fill('sellerie');
  await liens(page).filter({ hasText: 'La sellerie' }).first().click();
  await expect(page.locator('#cartel .cartel-titre')).toHaveText('La sellerie');
});

for (const adresse of ['index.html', 'en/index.html', 'pages/univers.html']) {
  test(`${adresse} : les outils des deux barres tiennent sans se chevaucher, thème en bas à droite du zoom`, async ({ page }) => {
    for (const largeur of [288, 320, 360, 390, 412, 768, 1366]) {
      await page.setViewportSize({ width: largeur, height: 800 });
      await page.goto(adresse);
      await expect(page.locator('.barre-bas .zoom + .theme')).toBeVisible();
      await expect(page.locator('.barre-haut .recherche')).toBeVisible();
      for (const barre of ['.barre-haut', '.barre-bas']) {
        const cadres = await page.locator(`${barre} > :visible`).evaluateAll((els) => els.map((el) => el.getBoundingClientRect()).map(({ left, right }) => ({ left, right })));
        expect(cadres[0].left).toBeGreaterThanOrEqual(0);
        expect(cadres.at(-1).right).toBeLessThanOrEqual(largeur);
        for (let i = 1; i < cadres.length; i += 1) {
          expect(cadres[i].left, `${barre} à ${largeur} px, élément ${i}`).toBeGreaterThanOrEqual(cadres[i - 1].right - 0.5);
        }
      }
    }
  });
}

test('sur téléphone, le champ s\'étend à toute la barre puis se replie', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('index.html');
  await page.locator('.recherche-lancer').click();
  await expect(saisie(page)).toBeFocused();
  expect(await page.locator('.recherche').evaluate((el) => el.getBoundingClientRect().width)).toBe(390);
  await saisie(page).fill('java');
  await expect(liens(page).first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.locator('.recherche-fermer').click();
  await expect(page.locator('.recherche-volet')).toBeHidden();
  expect(await page.locator('.recherche').evaluate((el) => el.getBoundingClientRect().width)).toBeLessThan(200);
});
