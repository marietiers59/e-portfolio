/* =====================================================================
   fixtures.mjs — base commune des tests (#200)
   ---------------------------------------------------------------------
   · Aucun appel réseau extérieur : polices, GoatCounter, dns.google et
     le serveur d'accès au CV (cv-acces-recruteurs, voir rideau.js) sont
     interceptés. Le faux serveur applique les mêmes règles que le vrai :
     par défaut, le visiteur est chez un fournisseur d'accès grand public
     (le rideau reste baissé) et l'envoi du lien réussit ; chaque test peut
     changer ces réponses avec reseau.organisation(…), reseau.lien(…) ou
     reseau.mx(…). reseau.appels garde la trace des appels au serveur.
   · Les erreurs JavaScript de la page font échouer le test.
   · Couverture des scripts du site (Chromium), réunie par monocart-reporter.
   ===================================================================== */
import { test as base, expect } from '@playwright/test';
import { addCoverageReport } from 'monocart-reporter';

export const PAGES = {
  fr: ['index.html', 'pages/projets.html', 'pages/competences.html', 'pages/univers.html', 'pages/cv-video.html',
    'pages/accessibilite.html', 'pages/calendrier-alternance.html', 'pages/formulaire-convention.html', 'pages/espace.html'],
  en: ['en/index.html', 'en/projects.html', 'en/skills.html', 'en/my-world.html', 'en/video-cv.html',
    'en/accessibility.html', 'en/work-study-calendar.html', 'en/internship-form.html'],
};

export const API = 'https://cv-acces-recruteurs.vercel.app/api';
export const COORDONNEES_ESSAI = { email: 'marie.essai@exemple.fr', tel: '07 00 00 00 00', telLien: '+33700000000' };
export const JETON_LIEN_VALIDE = 'lien-valide';
export const CODE_ESSAI = 'K7P2QX';
const VIA = ['linkedin', 'annonce', 'francetravail', 'candidature'];
const ORIGINES = ['linkedin.com', 'indeed.com', 'indeed.fr', 'welcometothejungle.com', 'francetravail.fr'];

export const test = base.extend({
  reseau: [async ({ context }, use) => {
    const reglages = {
      organisation: false,                                      // box à la maison
      lien: { status: 200, json: { ok: true, defi: 'defi-essai' } },
      mx: { Status: 0, Answer: [{ type: 15, data: '10 mx.exemple.fr.' }] },
    };
    const appels = [];
    /** Faux serveur d'accès : mêmes règles que api/passe.js, sans signature. */
    const passe = ({ type, valeur = '', code }) => {
      const hote = String(valeur).toLowerCase();
      const etiquette = {
        jeton: valeur === 'passe-essai' && 'email-pro',
        lien: valeur === JETON_LIEN_VALIDE && 'email-pro',
        code: valeur === 'defi-essai' && String(code ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '') === CODE_ESSAI && 'email-generique',
        via: VIA.includes(hote) && `via-${hote}`,
        origine: ORIGINES.some((d) => hote === d || hote.endsWith(`.${d}`)) && `origine-${hote}`,
        qr: valeur === 'CLE-ESSAI' && 'qr-essai',
        reseau: reglages.organisation && 'reseau-organisation',
        appareil: 'appareil-de-marie',
      }[type];
      return etiquette
        ? { status: 200, json: { ok: true, passe: 'passe-essai', etiquette, coordonnees: COORDONNEES_ESSAI } }
        : { status: 401, json: { ok: false } };
    };
    await context.route(/^https?:\/\/(?!127\.0\.0\.1)/, async (route) => {
      const requete = route.request();
      const url = requete.url();
      if (url.startsWith(API)) {
        const chemin = new URL(url).pathname.split('/').pop();
        const corps = requete.method() === 'POST' ? requete.postDataJSON() : null;
        if (requete.method() === 'POST') appels.push({ chemin, ...corps });
        const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type' };
        if (requete.method() === 'OPTIONS') await route.fulfill({ status: 204, headers: cors });
        else if (chemin === 'passe') await route.fulfill({ ...passe(corps), headers: cors });
        else if (chemin === 'lien') await route.fulfill({ ...reglages.lien, headers: cors });
        else await route.fulfill({ status: 200, contentType: 'application/pdf', body: '%PDF-1.4 essai' });
      } else if (url.startsWith('https://dns.google/')) {
        await route.fulfill({ json: reglages.mx });
      } else {
        await route.abort();                                      // polices, compteur, liens sortants
      }
    });
    await use({
      organisation: (oui) => { reglages.organisation = oui; },
      lien: (reponse) => { reglages.lien = reponse; },
      mx: (reponse) => { reglages.mx = reponse; },
      appels,
    });
  }, { auto: true }],

  page: async ({ page, browserName }, use, testInfo) => {
    const erreurs = [];
    page.on('pageerror', (erreur) => erreurs.push(erreur.message));
    const couverture = browserName === 'chromium';
    if (couverture) {
      await page.coverage.startJSCoverage({ resetOnNavigation: false });
    }
    await use(page);
    if (couverture) {
      // « scripts/zoom.js?v=2 » → « scripts/zoom.js » : un seul fichier par script dans le rapport
      const entrees = (await page.coverage.stopJSCoverage())
        .map((entree) => ({ ...entree, url: entree.url.replace(/\?v=\d+$/, '') }));
      await addCoverageReport(entrees, testInfo);
    }
    expect(erreurs, 'erreurs JavaScript dans la page').toEqual([]);
  },
});

/** Thème lu au moment où le <body> apparaît : prouve qu'il est posé avant l'affichage. */
export async function espionnerThemeAuPremierAffichage(page) {
  await page.addInitScript(() => {
    new MutationObserver((_, observateur) => {
      if (document.body) {
        window.themeAuPremierAffichage = document.documentElement.dataset.theme ?? null;
        window.zoomAuPremierAffichage = document.documentElement.style.getPropertyValue('--zoom-page');
        observateur.disconnect();
      }
    }).observe(document, { childList: true, subtree: true });
  });
}

export { expect };
