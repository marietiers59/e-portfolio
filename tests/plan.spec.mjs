/* Plan du site façon « tree » (#432) : complet, et chaque ligne mène quelque part */
import { readFileSync } from 'node:fs';
import { test, expect } from './fixtures.mjs';

const lire = (chemin) => readFileSync(new URL(`../${chemin}`, import.meta.url), 'utf8');
const pages = Object.entries(JSON.parse(lire('modeles/pages.json'))).filter(([id]) => !id.startsWith('_')).map(([, page]) => page);

for (const [langue, plan, projets] of [['fr', 'pages/plan-du-site.html', 'pages/projets.html'], ['en', 'en/site-map.html', 'en/projects.html']]) {
  test(`${plan} : chaque ligne est un lien vers une page et une ancre existantes`, async ({ page, request }) => {
    await page.goto(plan);
    const sansLien = await page.locator('.arbre li:not(.sous-menu-cv li)').evaluateAll((lignes) => lignes.filter((li) => !li.querySelector(':scope > a[href], :scope > .choix-cv > button')).length);
    expect(sansLien).toBe(0);
    const liens = await page.locator('.arbre a').evaluateAll((as) => as.map((a) => a.href));
    const contenus = new Map();
    for (const lien of liens) {
      const [adresse, ancre] = lien.split('#');
      if (!contenus.has(adresse)) {
        const reponse = await request.get(adresse);
        expect(reponse.status(), lien).toBe(200);
        contenus.set(adresse, adresse.endsWith('.pdf') ? '' : await reponse.text());
      }
      if (ancre) {
        expect(contenus.get(adresse), lien).toContain(`id="${ancre}"`);
      }
    }
  });

  test(`${plan} : toutes les pages publiques et tous les projets y sont`, async ({ page }) => {
    await page.goto(plan);
    const liens = await page.locator('.arbre a').evaluateAll((as) => as.map((a) => a.href.slice(location.origin.length + 1)));
    for (const attendue of pages.filter((p) => p.plan !== false && p[langue])) {
      expect(liens).toContain(attendue[langue]);
    }
    for (const exclue of pages.filter((p) => p.plan === false && p[langue])) {
      expect(liens).not.toContain(exclue[langue]);
    }
    const cartes = lire(projets).match(/carte-emplacement"/g).length;
    expect(liens.filter((l) => l.startsWith(`${projets}#`)).length).toBeGreaterThanOrEqual(cartes);
  });

  test(`${plan} : l'icône de la barre du haut y mène depuis l'accueil, sans rien chevaucher à 320 px`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await page.goto(langue === 'fr' ? 'index.html' : 'en/index.html');
    await expect(page.locator('.visite-lancer-barre')).toBeVisible();
    const cadres = await page.locator('.barre-haut > :visible').evaluateAll((els) => els.map((el) => el.getBoundingClientRect()).map(({ left, right }) => ({ left, right })));
    for (let i = 1; i < cadres.length; i += 1) {
      expect(cadres[i].left).toBeGreaterThanOrEqual(cadres[i - 1].right);
    }
    expect(cadres[0].left).toBeGreaterThanOrEqual(0);
    expect(cadres.at(-1).right).toBeLessThanOrEqual(320);
    await page.locator('.plan-lien').click();
    await expect(page).toHaveURL(new RegExp(`${plan}$`));
  });

  test(`${plan} : pas de débordement à 320 px de large`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await page.goto(plan);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  });
}
