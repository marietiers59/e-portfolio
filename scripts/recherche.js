/* =====================================================================
   recherche.js — recherche dans tout le site (#434)
   ---------------------------------------------------------------------
   · Champ et loupe dans la barre du haut, après la langue. Sur un écran
     étroit, le champ s'élargit à toute la barre dès qu'on le touche.
   · Résultats pendant la frappe ; Entrée ou la loupe mène au premier,
     ↑ et ↓ passent de l'un à l'autre, Échap ou × referme.
   · Aucun serveur : l'index scripts/recherche-<langue>.json, généré avec
     les pages (outils/pages/recherche.mjs), est chargé au premier usage.
     Rien de ce qui est tapé ne quitte l'appareil.
   · Accents et majuscules ignorés ; chaque mot tapé doit figurer dans la
     fiche, au début d'un mot (ou à l'intérieur à partir de 4 lettres).
   ===================================================================== */
(() => {
  'use strict';

  const barre = document.querySelector('.barre-haut');
  const ceScript = document.currentScript;
  if (!barre || !ceScript) return;

  const anglais = document.documentElement.lang.startsWith('en');
  const t = (fr, en) => (anglais ? en : fr);
  const racineSite = new URL('../', ceScript.src);
  const MAXIMUM = 12;                            // résultats affichés
  const SORTES = {
    page: t('page', 'page'), rubrique: t('rubrique', 'section'), projet: t('projet', 'project'),
    piece: t('pièce', 'room'), document: t('document', 'document'),
  };

  /* ----- Champ, loupe, volet des résultats ----- */
  const formulaire = document.createElement('form');
  formulaire.className = 'recherche';
  formulaire.setAttribute('role', 'search');
  formulaire.setAttribute('aria-label', t('Recherche dans le site', 'Site search'));
  formulaire.dataset.pasDeBalayage = '';
  formulaire.innerHTML = `
    <div class="recherche-champ">
      <button class="recherche-lancer" type="submit" aria-label="${t('Lancer la recherche', 'Search')}">
        <svg class="recherche-loupe" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.3 15.3 5.2 5.2"/></svg>
      </button>
      <input class="recherche-saisie" type="search" enterkeyhint="search" autocomplete="off" autocapitalize="none" spellcheck="false"
        placeholder="${t('Rechercher', 'Search')}" aria-label="${t('Rechercher dans le site', 'Search this site')}" aria-controls="recherche-volet">
      <button class="recherche-fermer" type="button" aria-label="${t('Fermer la recherche', 'Close search')}">×</button>
    </div>
    <div class="recherche-volet" id="recherche-volet" hidden>
      <p class="recherche-bilan" role="status"></p>
      <ul class="recherche-liste" role="list"></ul>
    </div>`;
  const langue = barre.querySelector('.langue');
  if (langue) langue.after(formulaire);
  else barre.prepend(formulaire);

  const saisie = formulaire.querySelector('.recherche-saisie');
  const loupe = formulaire.querySelector('.recherche-lancer');
  const volet = formulaire.querySelector('.recherche-volet');
  const bilan = formulaire.querySelector('.recherche-bilan');
  const liste = formulaire.querySelector('.recherche-liste');

  /* ----- Index ----- */
  // Sans accents ni majuscules, à longueur égale : une position trouvée vaut aussi dans le texte d'origine
  const simplifier = (texte) => Array.from({ length: texte.length },
    (_, i) => texte[i].normalize('NFD')[0].toLowerCase()[0]).join('').replaceAll('’', '\'');

  let chargement = null;
  function chargerIndex() {
    chargement ??= fetch(new URL(`recherche-${anglais ? 'en' : 'fr'}.json`, ceScript.src), { cache: 'no-cache' })
      .then((reponse) => {
        if (!reponse.ok) throw new Error(String(reponse.status));
        return reponse.json();
      })
      .then((fiches) => fiches.map(([sorte, page, titre, adresse, texte]) => ({
        sorte, page, titre, adresse, texte, titreSimple: simplifier(titre), texteSimple: simplifier(texte),
      })))
      .catch((erreur) => { chargement = null; throw erreur; });   // hors ligne : on réessaiera à la prochaine frappe
    return chargement;
  }

  /* ----- Recherche ----- */
  const estLettre = (c) => c !== undefined && /[\p{L}\p{N}]/u.test(c);

  /** Position d'un mot : au début d'un mot de préférence, sinon à l'intérieur s'il a au moins 4 lettres ; -1 si absent. */
  function chercherMot(texte, mot, depart = 0) {
    for (let i = texte.indexOf(mot, depart); i >= 0; i = texte.indexOf(mot, i + 1)) {
      if (!estLettre(texte[i - 1])) return i;
    }
    return mot.length >= 4 ? texte.indexOf(mot, depart) : -1;
  }

  function noter(fiche, mots) {
    let note = 0;
    for (const mot of mots) {
      const dansTitre = chercherMot(fiche.titreSimple, mot);
      const dansTexte = chercherMot(fiche.texteSimple, mot);
      if (dansTitre < 0 && dansTexte < 0) return 0;
      if (dansTitre >= 0) {
        const entier = !estLettre(fiche.titreSimple[dansTitre + mot.length]);
        note += 20 + (dansTitre === 0 ? 10 : 0) + (entier ? 10 : 0);
      }
      if (dansTexte >= 0) {
        note += estLettre(fiche.texteSimple[dansTexte + mot.length]) ? 3 : 6;   // « java » avant « javascript »
      }
    }
    return note + (fiche.sorte === 'page' ? 2 : 0);
  }

  const decouperMots = (texte) => [...new Set(simplifier(texte).split(/[\s,;:!?'"()«»/]+/).filter(Boolean))];

  /** Texte dont les mots trouvés sont surlignés (sans innerHTML : rien d'interprété). */
  function surligner(texte, mots) {
    const simple = simplifier(texte);
    const morceaux = document.createDocumentFragment();
    let i = 0;
    while (i < texte.length) {
      let debut = -1;
      let taille = 0;
      for (const mot of mots) {
        const ici = chercherMot(simple, mot, i);
        if (ici >= 0 && (debut < 0 || ici < debut || (ici === debut && mot.length > taille))) {
          debut = ici;
          taille = mot.length;
        }
      }
      if (debut < 0) break;
      const marque = document.createElement('mark');
      marque.textContent = texte.slice(debut, debut + taille);
      morceaux.append(texte.slice(i, debut), marque);
      i = debut + taille;
    }
    morceaux.append(texte.slice(i));
    return morceaux;
  }

  /** Passage du texte autour du premier mot trouvé, coupé entre deux mots. */
  function extrait({ texte, texteSimple }, mots) {
    const TAILLE = 130;
    const positions = mots.map((mot) => chercherMot(texteSimple, mot)).filter((p) => p >= 0);
    const position = positions.length ? Math.min(...positions) : 0;   // mot présent dans le titre seul : début du texte
    const debut = position > 45 ? texte.lastIndexOf(' ', position - 35) + 1 : 0;
    let fin = debut + TAILLE;
    if (fin >= texte.length) fin = texte.length;
    else fin = Math.max(texte.lastIndexOf(' ', fin), debut + 1);
    return `${debut > 0 ? '… ' : ''}${texte.slice(debut, fin)}${fin < texte.length ? ' …' : ''}`;
  }

  function element(nom, classe, contenu) {
    const el = document.createElement(nom);
    el.className = classe;
    el.append(contenu);
    return el;
  }

  function ligne(fiche, mots) {
    const lien = document.createElement('a');
    lien.className = 'recherche-lien';
    lien.href = new URL(fiche.adresse, racineSite).href;
    const lieu = fiche.titre === fiche.page ? SORTES[fiche.sorte] : `${SORTES[fiche.sorte]} · ${fiche.page}`;
    lien.append(element('span', 'recherche-titre', surligner(fiche.titre, mots)), ' ', element('span', 'recherche-lieu', lieu));
    if (fiche.texte) lien.append(' ', element('span', 'recherche-extrait', surligner(extrait(fiche, mots), mots)));
    const li = document.createElement('li');
    li.append(lien);
    return li;
  }

  let demande = 0;                               // seule la dernière frappe affiche ses résultats
  async function chercher() {
    const numero = ++demande;
    const mots = decouperMots(saisie.value);
    if (mots.length === 0) {
      volet.hidden = true;
      liste.replaceChildren();
      bilan.textContent = '';
      return;
    }
    let fiches;
    try {
      fiches = await chargerIndex();
    } catch {
      if (numero !== demande) return;
      liste.replaceChildren();
      bilan.textContent = t('Recherche indisponible : vérifiez votre connexion, puis réessayez.', 'Search is unavailable: check your connection, then try again.');
      volet.hidden = false;
      return;
    }
    if (numero !== demande) return;
    const trouvees = fiches.map((fiche) => ({ fiche, note: noter(fiche, mots) }))
      .filter(({ note }) => note > 0)
      .sort((a, b) => b.note - a.note);          // tri stable : à égalité, l'ordre du site
    liste.replaceChildren(...trouvees.slice(0, MAXIMUM).map(({ fiche }) => ligne(fiche, mots)));
    const n = trouvees.length;
    if (n === 0) bilan.textContent = t('Aucun résultat. Essayez un seul mot, par exemple « Java » ou « stage ».', 'No results. Try a single word, such as “Java” or “internship”.');
    else if (n > MAXIMUM) bilan.textContent = t(`${n} résultats, les ${MAXIMUM} plus proches :`, `${n} results, the ${MAXIMUM} closest:`);
    else bilan.textContent = n === 1 ? t('1 résultat', '1 result') : t(`${n} résultats`, `${n} results`);
    volet.scrollTop = 0;
    volet.hidden = false;
  }

  /* ----- Ouvrir, fermer ----- */
  function ouvrir() {
    formulaire.classList.add('ouverte');         // écran étroit : le champ occupe toute la barre
    chargerIndex().catch(() => { /* signalé à la première frappe */ });
  }
  function fermer({ vider = false } = {}) {
    demande += 1;
    formulaire.classList.remove('ouverte');
    volet.hidden = true;
    if (vider) saisie.value = '';
  }

  saisie.addEventListener('focus', () => {
    const dejaOuverte = formulaire.classList.contains('ouverte');
    ouvrir();
    if (!dejaOuverte && saisie.value) chercher();   // retour dans le champ : les résultats reviennent
  });
  saisie.addEventListener('input', chercher);
  formulaire.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!saisie.value.trim()) { saisie.focus(); return; }
    ouvrir();
    await chercher();
    liste.querySelector('a')?.focus();
  });
  formulaire.querySelector('.recherche-fermer').addEventListener('click', () => {
    fermer({ vider: true });
    loupe.focus();
  });

  formulaire.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!formulaire.classList.contains('ouverte')) return;
      e.stopPropagation();                       // Échap ne referme que la recherche
      e.preventDefault();
      fermer();
      loupe.focus();
      return;
    }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const liens = [...liste.querySelectorAll('a')];
    if (volet.hidden || liens.length === 0) return;
    e.preventDefault();
    const suivant = liens.indexOf(document.activeElement) + (e.key === 'ArrowDown' ? 1 : -1);
    if (suivant < 0) saisie.focus();
    else liens[Math.min(suivant, liens.length - 1)].focus();
  });

  // Résultat choisi, clic ailleurs ou focus parti plus loin : la recherche se replie
  liste.addEventListener('click', (e) => {
    if (e.target.closest('a') && !e.ctrlKey && !e.metaKey && !e.shiftKey) fermer();
  });
  document.addEventListener('pointerdown', (e) => {
    if (formulaire.classList.contains('ouverte') && !formulaire.contains(e.target)) fermer();
  });
  formulaire.addEventListener('focusout', (e) => {
    if (e.relatedTarget && !formulaire.contains(e.relatedTarget)) fermer();
  });
})();
