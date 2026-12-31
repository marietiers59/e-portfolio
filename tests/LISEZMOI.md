# tests de bout en bout

Les tests ouvrent le site dans un vrai navigateur (Chromium, avec **Playwright**) et vérifient ce
qu'un visiteur verrait. Ils tournent sur un petit serveur local (`tests/serveur.mjs`), qui sert le
dépôt à la racine comme `https://marietiers.eu/`, **sans aucun appel réseau extérieur** : polices,
GoatCounter, ipapi.is et dns.google sont interceptés (`tests/fixtures.mjs`).

| fichier | ce qui est vérifié |
| --- | --- |
| `rideau.spec.mjs` | coordonnées et CV complet absents du code ; rideau baissé par défaut et si le serveur d'accès est injoignable ; laissez-passer (lien `?via=`, provenance LinkedIn ou site d'annonces, réseau d'entreprise, QR code, lien d'accès reçu par e-mail, lien expiré) ; demande d'un code par e-mail (messageries grand public acceptées, adresses jetables et mal écrites refusées, refus du serveur affiché), bon et mauvais code, champ du code conservé au rechargement, y compris depuis le formulaire de contact ; boutons CV vers le CV complet ; passe conservé d'une page à l'autre. Le serveur d'accès est simulé dans `fixtures.mjs`. |
| `theme-zoom.spec.mjs` | thème selon l'appareil, posé avant l'affichage, bascule et mémorisation ; zoom : boutons, limites, mémorisation, plafond sur écran étroit |
| `pages.spec.mjs` | chacune des 21 pages : langue, titre, liens et images internes valides, aucune erreur JavaScript ; drapeau de langue ; nuage de compétences |
| `plan.spec.mjs` | plan du site : chaque ligne est un lien vers une page et une ancre qui existent, toutes les pages et tous les projets y figurent, aucun débordement sur téléphone |
| `recherche.spec.mjs` | recherche du site : index complet et sans contenu masqué, accents et majuscules ignorés, clavier, index injoignable, pièce de « Mon univers » ouverte à l'arrivée ; outils des deux barres sans chevauchement de 288 à 1366 px |
| `minitel.spec.mjs` | 3615 TIERS : connexion et sommaire dans les deux langues, Suite et Retour d'un bout à l'autre du service, chiffre + Envoi, erreur en ligne 0, Correction, Guide, Connexion/Fin, affichage progressif à 1200 bauds, accès par « 3615 » au clavier et par le formulaire de contact, taille des XML et absence de coordonnées |
| `smartphone.spec.mjs` | actualiser ramène à l'accueil ; arrivée animée après un balayage |

Chaque test échoue aussi si la page déclenche une erreur JavaScript.

## lancer les tests

Une fois pour toutes : `npm install`, puis `npx playwright install chromium`.

```
npm test               tous les tests (≈ 1 minute)
npm run test:voir      interface de Playwright : lancer un test, le voir pas à pas
npx playwright test rideau     seulement les tests du rideau
```

Avec un Chrome déjà installé, on peut se passer du Chromium de Playwright :
`CHROME=/usr/bin/google-chrome npm test`.

## rapports

- `rapport-tests/index.html` : rapport détaillé (réussites, échecs, captures et traces des échecs) ;
- `couverture/index.html` : part du code des scripts exécutée pendant les tests ;
  `couverture/lcov.info` est lu par SonarQube (`sonar-project.properties`).

Ces dossiers sont régénérés à chaque lancement et ne sont pas suivis par Git. Sur GitHub, chaque
*merge request* lance les tests (workflow « vérifications ») et garde le rapport 14 jours
(onglet *Actions*, artefact `rapport-tests`).
