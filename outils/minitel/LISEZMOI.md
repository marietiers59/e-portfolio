# minitel : le service « 3615 TIERS »

Le portfolio existe aussi en **service Minitel** (#233, #234). Il tient dans deux fichiers XML,
au format **XMLint** de la passerelle bénévole [MiniPavi](https://www.minipavi.fr) (Jean-Arthur Silve) :

```
minitel/tiers.xml           le service en français (fichier généré)
minitel/tiers-en.xml        le service en anglais (fichier généré)
outils/minitel/construire.mjs   les textes et la mise en page : c'est ici qu'on modifie
pages/minitel.html, en/minitel.html   la page du site qui joue le même fichier (scripts/minitel.js)
```

Une analogie : le XML est une **partition**, jouée par deux instruments. MiniPavi la joue sur les
vrais Minitel (par téléphone ou par internet) ; `scripts/minitel.js` la joue dans le navigateur, en
traduisant chaque balise en octets vidéotex exactement comme l'interpréteur XMLint.

## modifier le service

1. Modifier les textes dans `outils/minitel/construire.mjs` (section 4, objets `FR` et `EN`).
2. Régénérer : `node outils/minitel/construire.mjs`
3. Vérifier sur `pages/minitel.html` (vitesse « instantané » pour aller vite), puis committer le script
   **et** les deux XML.

Le script refuse un texte qui déborde de l'écran (40 colonnes, 20 en double largeur), un caractère
que le Minitel ne sait pas afficher (« », —, …, €, majuscules accentuées autres que É È À Ê Â), et un
fichier de plus de 55 Ko : MiniPavi garde le XML dans un contexte coupé à 65 000 caractères.
Le *hook* `pre-commit` et la vérification de chaque *merge request* refusent un XML pas à jour :
`node outils/minitel/construire.mjs --verifier`.

### rappels vidéotex

- Écran de 40 × 25 : la ligne 0 sert aux messages, les lignes 1 à 24 à la page.
- Un positionnement remet les attributs à zéro : chaque ligne redonne sa couleur.
- La couleur de fond ne s'applique qu'à partir d'un **espace** : les textes sur fond coloré commencent
  par une espace.
- La double hauteur s'étend **vers le haut** : un titre en double hauteur placé en ligne 6 occupe les
  lignes 5 et 6.

## ouvrir le service sur un vrai Minitel

**Attention :** MiniPavi appelle en POST l'adresse qu'on lui donne directement, comme un programme PHP.
GitHub Pages refuse le POST (erreur `ERR #03 Réponse non JSON`, `405 Not Allowed`, #236). Il faut donc
toujours passer par l'**interpréteur XMLint** de MiniPavi, avec l'adresse du fichier en paramètre `xurl` :

```
http://www.minipavi.fr/XMLint/?xurl=https://marietiers59.github.io/e-portfolio/minitel/tiers.xml
```

- **Émulateur en ligne** (testé le 08/12/2026) :
  <https://www.minipavi.fr/emulminitel/index.php?url=http%3A%2F%2Fwww.minipavi.fr%2FXMLint%2F%3Fxurl%3Dhttps%3A%2F%2Fmarietiers59.github.io%2Fe-portfolio%2Fminitel%2Ftiers.xml>
  (`tiers-en.xml` pour l'anglais).
- **Minitel sur une ligne fixe** : composer le 09 72 10 17 21, appuyer sur Connexion/Fin, taper le code
  `XML` puis Envoi (accueil de l'interpréteur XMLint), puis l'adresse du fichier XML et Envoi.
- **Code d'accès court** (à faire une fois, par Marie) : sur l'accueil de MiniPavi, créer un
  « profil créateur » ; MiniPavi lui donne un identifiant à 4 chiffres. Y déclarer le code `TIERS` avec
  l'adresse **de l'interpréteur** ci-dessus (avec `?xurl=`), pas celle du fichier seul. Le service devient
  alors `xxxx*TIERS` (xxxx : l'identifiant). Reporter ce code sur la page du site et dans le service.

XMLint charge le fichier à la connexion : une modification se voit après avoir raccroché et rappelé.

## ce qui a été vérifié, et ce qui reste à vérifier

- Tests de bout en bout (`tests/minitel.spec.mjs`) : chaque page se traduit en vidéotex sans erreur,
  Suite lit tout le service, choix et erreurs du sommaire, Correction, Connexion/Fin, débit à 1200
  bauds, accès par « 3615 » au clavier et par le formulaire de contact, taille et absence de coordonnées.
- La traduction en vidéotex suit le code source de XMLint ; elle n'a pas pu être comparée octet par
  octet à l'interpréteur officiel (code PHP sous licence GNU GPL, non exécuté dans l'environnement de
  développement). Le 08/12/2026, Marie a ouvert le service dans l'émulateur de MiniPavi (par
  l'interpréteur XMLint) : le sommaire s'affiche.
