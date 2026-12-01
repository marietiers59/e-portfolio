/* Rideau sur les coordonnées et le CV complet (scripts/rideau.js) — #200, #226 */
import { readFileSync, existsSync } from 'node:fs';
import { test, expect, PAGES, API, COORDONNEES_ESSAI, JETON_LIEN_VALIDE, CODE_ESSAI } from './fixtures.mjs';

const coordonnees = (page) => page.locator('.coordonnees');
const champRideau = (page) => page.locator('#rideau-email');
const boutonLien = (page) => page.getByRole('button', { name: 'Recevoir le code', exact: true });
const champCode = (page) => page.locator('#rideau-code');

async function attendreRideauBaisse(page) {
  await expect(champRideau(page)).toBeVisible();
  await expect(coordonnees(page).locator('a[href^="mailto:"]')).toHaveCount(0);
  await expect(coordonnees(page).locator('a[href^="tel:"]')).toHaveCount(0);
}

async function attendreRideauLeve(page) {
  await expect(coordonnees(page).locator('a[href^="mailto:"]').first()).toBeVisible();
  await expect(coordonnees(page).locator('a[href^="tel:"]').first()).toBeVisible();
  await expect(champRideau(page)).toHaveCount(0);
}

test.describe('rideau baissé', () => {
  test('par défaut, e-mail et téléphone sont masqués', async ({ page }) => {
    await page.goto('index.html');
    await attendreRideauBaisse(page);
    await expect(coordonnees(page)).toContainText('adresse e-mail masquée');
    await expect(coordonnees(page)).toContainText('numéro masqué');
    await expect(page.locator('#notice-recruteur')).toBeAttached();      // volet ouvert au survol du CV
  });

  test('version anglaise : textes du rideau traduits', async ({ page }) => {
    await page.goto('en/index.html');
    await attendreRideauBaisse(page);
    await expect(coordonnees(page)).toContainText('email address hidden');
    await expect(page.getByRole('button', { name: 'Email me a code', exact: true })).toBeVisible();
  });

  test('aucune coordonnée ni CV complet dans le code du site', () => {
    for (const fichier of [...PAGES.fr, ...PAGES.en, 'scripts/rideau.js']) {
      const source = readFileSync(fichier, 'utf8');
      expect(source, fichier).not.toMatch(/mailto:[^$`'"{]/);
      expect(source, fichier).not.toMatch(/tel:\+?\d/);
      expect(source, fichier).not.toMatch(/(?:\+33|0)\s?[67](?:[\s.]?\d{2}){4}/);
    }
    const rideau = readFileSync('scripts/rideau.js', 'utf8');
    expect(rideau).not.toMatch(/COORDONNEES|CLE_CV|CLE_BROUILLAGE|cv\.bin/);
    expect(existsSync('medias/cv.bin') || existsSync('medias/cv-en.bin')).toBe(false);
  });

  test('un lien sans paramètre reconnu ne lève rien', async ({ page }) => {
    await page.goto('index.html?via=inconnu');
    await attendreRideauBaisse(page);
  });

  test('une connexion d\'école ou de fournisseur d\'accès ne lève rien', async ({ page, reseau }) => {
    reseau.organisation(false);
    await page.goto('index.html');
    await attendreRideauBaisse(page);
    await expect.poll(() => reseau.appels.some((a) => a.type === 'reseau')).toBe(true);
  });

  test('serveur injoignable : rideau baissé et CV public', async ({ page }) => {
    await page.route(`${API}/**`, (route) => route.abort());
    await page.goto('index.html');
    await attendreRideauBaisse(page);
    await expect(page.locator('a[data-cv="telecharger"]').first()).toHaveAttribute('href', /cv-marie-tiers\.pdf$/);
  });
});

test.describe('laissez-passer', () => {
  test('lien LinkedIn (?via=linkedin) : coordonnées affichées et adresse nettoyée', async ({ page }) => {
    await page.goto('index.html?via=linkedin');
    await attendreRideauLeve(page);
    expect(new URL(page.url()).searchParams.has('via')).toBe(false);
    await expect(coordonnees(page)).toContainText(COORDONNEES_ESSAI.email);
  });

  test('arrivée depuis LinkedIn (provenance)', async ({ page }) => {
    await page.goto('index.html', { referer: 'https://www.linkedin.com/feed/' });
    await attendreRideauLeve(page);
  });

  test('arrivée depuis un site d\'annonces (sous-domaine)', async ({ page }) => {
    await page.goto('index.html', { referer: 'https://fr.indeed.com/viewjob?jk=123' });
    await attendreRideauLeve(page);
  });

  test('connexion depuis le réseau d\'une entreprise', async ({ page, reseau }) => {
    reseau.organisation(true);
    await page.goto('index.html');
    await attendreRideauLeve(page);
  });

  test('code QR remis en main propre', async ({ page }) => {
    await page.goto('index.html?cle=CLE-ESSAI');
    await attendreRideauLeve(page);
    expect(new URL(page.url()).searchParams.has('cle')).toBe(false);
  });

  test('le laissez-passer suit le visiteur sur les autres pages', async ({ page, reseau }) => {
    await page.goto('index.html?via=annonce');
    await attendreRideauLeve(page);
    await page.goto('pages/projets.html');
    await attendreRideauLeve(page);
    await page.goto('en/skills.html');
    await attendreRideauLeve(page);
    expect(reseau.appels.filter((a) => a.type === 'jeton').length).toBeGreaterThanOrEqual(2);
  });

  test('le rideau levé, les boutons CV visent le CV complet du serveur', async ({ page }) => {
    await page.goto('en/index.html?via=linkedin');
    await attendreRideauLeve(page);
    const telecharger = page.locator('a[data-cv="telecharger"]').first();
    await expect(telecharger).toHaveAttribute('href', `${API}/cv?langue=en&mode=telecharger&passe=passe-essai`);
    await expect(telecharger).not.toHaveAttribute('download', /.*/);
    await expect(page.locator('a[data-cv="ouvrir"]').first()).toHaveAttribute('href', /mode=ouvrir/);
  });
});

test.describe('e-mail, code et lien d\'accès', () => {
  test('une adresse jetable est refusée sans appeler le serveur', async ({ page, reseau }) => {
    await page.goto('index.html');
    await champRideau(page).fill('prenom.nom@yopmail.com');
    await boutonLien(page).click();
    await expect(page.locator('.rideau-aide').first()).toContainText('jetables');
    await attendreRideauBaisse(page);
    expect(reseau.appels.some((a) => a.chemin === 'lien')).toBe(false);
  });

  test('une messagerie grand public (Gmail) reçoit un code ; le bon code lève le rideau', async ({ page, reseau }) => {
    await page.goto('index.html');
    await expect(champCode(page)).toBeHidden();
    await champRideau(page).fill('association.exemple@gmail.com');
    await boutonLien(page).click();
    await expect(page.locator('.rideau-aide').first()).toContainText('C’est envoyé');
    await expect(champCode(page)).toBeFocused();
    await champCode(page).fill('AAAAAA');
    await page.getByRole('button', { name: 'Valider', exact: true }).click();
    await expect(page.locator('.rideau-code .rideau-aide')).toContainText('n’est pas le bon');
    await attendreRideauBaisse(page);
    await champCode(page).fill(` ${CODE_ESSAI.slice(0, 3).toLowerCase()}-${CODE_ESSAI.slice(3)} `);
    await page.getByRole('button', { name: 'Valider', exact: true }).click();
    await attendreRideauLeve(page);
    expect(reseau.appels.find((a) => a.type === 'code')).toMatchObject({ valeur: 'defi-essai' });
  });

  test('le champ du code reste disponible après un rechargement de la page', async ({ page }) => {
    await page.goto('index.html');
    await champRideau(page).fill('rh@entreprise.fr');
    await boutonLien(page).click();
    await expect(champCode(page)).toBeVisible();
    await page.reload();
    await expect(champCode(page)).toBeVisible();
    await champCode(page).fill(CODE_ESSAI);
    await page.getByRole('button', { name: 'Valider', exact: true }).click();
    await attendreRideauLeve(page);
  });

  test('une adresse mal écrite est refusée', async ({ page }) => {
    await page.goto('index.html');
    await champRideau(page).fill('recruteur@entreprise');
    await boutonLien(page).click();
    await expect(page.locator('.rideau-aide').first()).toContainText('ne semble pas valide');
  });

  test('le refus du serveur (domaine sans messagerie) est affiché', async ({ page, reseau }) => {
    reseau.lien({ status: 400, json: { ok: false, erreur: 'Le domaine « domaine-inexistant.fr » ne reçoit pas d’e-mails : vérifiez l’adresse.' } });
    await page.goto('index.html');
    await champRideau(page).fill('rh@domaine-inexistant.fr');
    await boutonLien(page).click();
    await expect(page.locator('.rideau-aide').first()).toContainText('ne reçoit pas d’e-mails');
    await attendreRideauBaisse(page);
  });

  test('une adresse d\'entreprise reçoit le code, sans lever le rideau tout de suite', async ({ page, reseau }) => {
    await page.goto('index.html');
    await champRideau(page).fill('  Recrutement@Entreprise.fr ');
    await boutonLien(page).click();
    await expect(page.locator('.rideau-aide').first()).toContainText('C’est envoyé');
    await attendreRideauBaisse(page);
    const appel = reseau.appels.find((a) => a.chemin === 'lien');
    expect(appel).toMatchObject({ email: 'Recrutement@Entreprise.fr', langue: 'fr' });
    await expect(page.locator('#formulaire-contact input[type="email"]')).toHaveValue('Recrutement@Entreprise.fr');
  });

  test('le lien reçu par e-mail lève le rideau et se retire de l\'adresse', async ({ page }) => {
    await page.goto(`pages/projets.html?acces=${JETON_LIEN_VALIDE}`);
    await attendreRideauLeve(page);
    expect(new URL(page.url()).searchParams.has('acces')).toBe(false);
  });

  test('un lien expiré le dit et laisse le rideau baissé', async ({ page }) => {
    await page.goto('index.html?acces=lien-expire');
    await expect(page.locator('.rideau-aide').first()).toContainText('n’est plus valable');
    await attendreRideauBaisse(page);
  });

  test('formulaire de contact, rideau baissé : il envoie le code d\'accès', async ({ page, reseau }) => {
    await page.goto('index.html');
    const formulaire = page.locator('#formulaire-contact');
    await formulaire.locator('input[type="email"]').fill('rh@entreprise.fr');
    await formulaire.locator('input[name="nom"]').fill('Jeanne Recruteuse');
    await formulaire.locator('textarea').fill('Bonjour, votre profil nous intéresse.');
    await formulaire.locator('button[type="submit"]').click();
    await expect(formulaire.locator('.formulaire-statut')).toContainText('répondre directement');
    await expect(champCode(page)).toBeVisible();
    expect(reseau.appels.some((a) => a.chemin === 'lien' && a.email === 'rh@entreprise.fr')).toBe(true);
  });
});
