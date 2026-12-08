/* 3615 TIERS : le service Minitel (#233) et la page qui le joue sur le site (#234) */
import { test, expect } from './fixtures.mjs';

const ORDRE = ['profil', 'recherche', 'competences', 'parcours', 'projets1', 'projets2', 'contact', 'apropos', 'sommaire'];

/** Ouvre le Minitel en affichage instantané et attend le sommaire. */
async function ouvrir(page, url = 'pages/minitel.html') {
  await page.addInitScript(() => localStorage.setItem('minitel-vitesse', '0'));
  await page.goto(url);
  await page.waitForFunction(() => window.minitel3615?.etat().page === 'sommaire');
}
const etat = (page) => page.evaluate(() => window.minitel3615.etat());

for (const [url, accueil] of [['pages/minitel.html', 'Bonjour, je suis Marie'], ['en/minitel.html', 'Hello, I am Marie']]) {
  test(`${url} : le Minitel compose le 3615 TIERS et affiche le sommaire`, async ({ page }) => {
    await ouvrir(page, url);
    const e = await etat(page);
    expect(e.connecte).toBe(true);
    expect(e.texte).toContain('3615 TIERS');
    expect(e.texte).toContain(accueil);
    await page.locator('.minitel-texte summary').click();
    await expect(page.locator('.minitel-texte-ecran')).toContainText('3615 TIERS');
  });

  test(`${url} : Suite lit tout le portfolio puis revient au sommaire, Retour repart en arrière`, async ({ page }) => {
    await ouvrir(page, url);
    for (const attendue of ORDRE) {
      await page.getByRole('button', { name: 'Suite', exact: true }).click();
      expect((await etat(page)).page).toBe(attendue);
    }
    await page.keyboard.press('ArrowLeft');
    expect((await etat(page)).page).toBe('apropos');
    await page.keyboard.press('Escape');
    expect((await etat(page)).page).toBe('sommaire');
  });

  test(`${url} : chaque page du service se traduit en vidéotex sans erreur`, async ({ page }) => {
    await ouvrir(page, url);
    const tailles = await page.evaluate(async (pages) => {
      const r = {};
      for (const nom of [...pages, 'guide']) r[nom] = (await window.minitel3615.videotex(nom)).length;
      return r;
    }, ORDRE);
    for (const [nom, taille] of Object.entries(tailles)) expect(taille, nom).toBeGreaterThan(100);
  });
}

test('un chiffre puis Envoi ouvre la rubrique ; un mauvais chiffre affiche l\'erreur en ligne 0', async ({ page }) => {
  await ouvrir(page);
  await page.getByRole('button', { name: '5', exact: true }).click();
  await page.getByRole('button', { name: 'Envoi' }).click();
  expect((await etat(page)).page).toBe('projets1');
  await page.getByRole('button', { name: 'Sommaire' }).click();
  await page.keyboard.press('9');
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await etat(page)).ligneZero).toContain('Tapez un chiffre de 1 à 7');
  expect((await etat(page)).page).toBe('sommaire');
  // Correction efface le chiffre tapé
  await page.keyboard.press('3');
  expect((await etat(page)).saisie).toBe('3');
  await page.keyboard.press('Backspace');
  expect((await etat(page)).saisie).toBe('');
});

test('Guide explique les touches, Connexion/Fin raccroche puis rappelle', async ({ page }) => {
  await ouvrir(page);
  await page.getByRole('button', { name: 'Guide' }).click();
  expect((await etat(page)).page).toBe('guide');
  expect((await etat(page)).texte).toContain('page suivante');
  await page.getByRole('button', { name: 'Connexion/Fin' }).click();
  expect((await etat(page)).connecte).toBe(false);
  await page.getByRole('button', { name: 'Connexion/Fin' }).click();
  await page.waitForFunction(() => window.minitel3615.etat().page === 'sommaire');
});

test('à 1200 bauds, la page s\'affiche peu à peu', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('minitel-vitesse', '1200'));
  await page.goto('pages/minitel.html');
  await page.waitForFunction(() => window.minitel3615?.etat().file > 0);
  await page.waitForTimeout(500);
  const pendant = await etat(page);
  expect(pendant.file).toBeGreaterThan(0);                  // il reste des octets à afficher
  await page.evaluate(() => window.minitel3615.vider());
  expect((await etat(page)).texte).toContain('3615 TIERS');
});

test('« 3615 » tapé au clavier sur l\'accueil ouvre le Minitel', async ({ page }) => {
  await page.goto('index.html');
  await page.locator('body').click({ position: { x: 5, y: 300 } });
  await page.keyboard.type('3615');
  await expect(page).toHaveURL(/\/pages\/minitel\.html$/);
});

test('le message « 3615 tiers » du formulaire de contact ouvre le Minitel', async ({ page }) => {
  await page.goto('en/index.html');
  await page.locator('#formulaire-contact textarea[name="message"]').fill('3615 TIERS');
  await expect(page).toHaveURL(/\/en\/minitel\.html$/, { timeout: 5000 });
});

test('les deux services XML restent sous la limite de MiniPavi et sans coordonnées personnelles', async ({ request }) => {
  for (const fichier of ['minitel/tiers.xml', 'minitel/tiers-en.xml']) {
    const texte = await (await request.get(fichier)).text();
    expect(texte.length, fichier).toBeLessThan(55000);
    const sansMiniPavi = texte.replaceAll('09 72 10 17 21', '');       // le numéro public de la passerelle MiniPavi
    expect(sansMiniPavi, fichier).not.toMatch(/[\w.+-]+@[a-z0-9-]+\.[a-z]{2,}|(?:\+33|\b0)[1-9](?:[ .]?\d{2}){4}/i);
  }
});
