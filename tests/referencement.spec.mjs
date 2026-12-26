/* Référencement (#428) : adresses canoniques, plan du site, fiche d'identité de l'accueil */
import { readFileSync } from 'node:fs';
import { test, expect, PAGES } from './fixtures.mjs';

const SITE = 'https://marietiers59.github.io/e-portfolio/';
const lire = (chemin) => readFileSync(new URL(`../${chemin}`, import.meta.url), 'utf8');
const publique = (url) => SITE + url.replace(/index\.html$/, '');
const toutes = [...PAGES.fr, ...PAGES.en];
const indexables = toutes.filter((url) => !lire(url).includes('name="robots" content="noindex"'));

test('chaque page indexable déclare sa propre adresse canonique', () => {
  for (const url of indexables) {
    const canoniques = [...lire(url).matchAll(/<link rel="canonical" href="([^"]+)">/g)].map((m) => m[1]);
    expect(canoniques, url).toEqual([publique(url)]);
  }
});

test('le plan du site liste exactement les pages indexables', () => {
  const adresses = [...lire('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  expect(adresses.sort()).toEqual(indexables.map(publique).sort());
});

for (const url of ['index.html', 'en/index.html']) {
  test(`${url} : fiche d'identité valide, sans coordonnées`, async ({ page }) => {
    await page.goto(url);
    const texte = await page.locator('script[type="application/ld+json"]').textContent();
    const fiche = JSON.parse(texte);
    expect(fiche['@type']).toBe('ProfilePage');
    expect(fiche.url).toBe(publique(url));
    expect(fiche.mainEntity.name).toBe('Marie Tiers');
    expect(fiche.mainEntity.alternateName).toContain('Tiers Marie');
    expect(texte).not.toMatch(/telephone|email|mailto|[\w.]+@[\w-]+\.\w|(?:\+33|0)[67][\s\d]{8,}/i);
    await expect(page.locator('.une-surtitre')).toContainText('Marie Tiers');
  });
}
