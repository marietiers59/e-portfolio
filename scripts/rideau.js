/* =====================================================================
   rideau.js — coordonnées et CV complet réservés aux recruteurs
   ---------------------------------------------------------------------
   Un « rideau » cache l'e-mail, le téléphone et le CV complet. Ils ne sont
   plus dans ce code : un petit serveur (dépôt privé cv-acces-recruteurs,
   hébergé sur Vercel) les remet à qui présente un laissez-passer :
     1. lien personnel reçu par e-mail (?acces=…), demandé avec un e-mail
        professionnel dans la partie Contact : il prouve l'adresse ;
     2. code QR remis en main propre (?cle=…) ;
     3. lien marqué que Marie diffuse (?via=linkedin, ?via=annonce…) ;
     4. arrivée depuis LinkedIn, France Travail ou un site d'annonces ;
     5. réseau d'entreprise ou d'administration (adresse IP, vue par le serveur) ;
     6. appareil de Marie (case « ne pas me compter » de son espace).
   Le serveur rend un passe signé (gardé jusqu'à la fermeture du navigateur),
   les coordonnées et l'adresse du CV complet. Sans serveur joignable,
   le rideau reste baissé et le CV public reste en place.
   Ce fichier doit être chargé AVANT script.js (attribut defer).
   Textes en français ou en anglais britannique, selon <html lang="…">.
   ===================================================================== */
(() => {
  'use strict';

  const ANGLAIS = document.documentElement.lang.toLowerCase().startsWith('en');
  const t = (fr, en) => (ANGLAIS ? en : fr);
  const LANGUE = ANGLAIS ? 'en' : 'fr';

  /* ---------- 1. Réglages ---------- */
  // Adresse du serveur d'accès (fonctions Vercel du dépôt privé cv-acces-recruteurs)
  const API = 'https://cv-acces-recruteurs.vercel.app/api';
  // Nom du fichier téléchargé par le visiteur (CV public ; le serveur nomme lui-même le CV complet)
  const NOM_CV = t('CV_TIERS_MARIE_BUT_IT.pdf', 'CV_TIERS_MARIE_BUT_IT_EN.pdf');
  // Le rideau reste levé jusqu'à la fermeture du navigateur (cookie de session), sauf sur l'appareil
  // de Marie, reconnu par la case « ne pas me compter » de son espace personnel : toujours levé.
  const CLE_STOCKAGE = 'portfolio-rideau';
  const CLE_APPAREIL_MARIE = 'portfolio-ne-pas-me-compter';
  const MESSAGE_MERCI = t('Merci de votre intérêt ! Mes coordonnées et mon CV complet sont maintenant disponibles.',
                          'Thank you for your interest! My contact details and full CV are now available.');
  const DUREE_MERCI = 6000;                       // la fenêtre de remerciement disparaît après 6 s
  const LINKEDIN = document.querySelector('.coordonnees a[href*="linkedin.com"]')?.href
    || 'https://www.linkedin.com/in/marie-tiers-1991-59-France';

  // Messageries grand public et adresses jetables : refusées tout de suite (le serveur vérifie aussi)
  // (orange.fr est personnel, orange.com est l'adresse des salariés d'Orange : d'où deux listes)
  const PERSO_EXACTS = new Set([
    'orange.fr', 'wanadoo.fr', 'free.fr', 'sfr.fr', 'neuf.fr', 'club-internet.fr', 'cegetel.net',
    'aliceadsl.fr', 'laposte.net', 'bbox.fr', 'numericable.fr', 'voila.fr', 'me.com', 'mac.com',
    'icloud.com', 'mail.com', 'email.com', 'web.de', 'pm.me', 'hey.com', 'mailo.com', 'netcourrier.com',
    'zoho.com', 'zohomail.com',
  ]);
  const PERSO_TOUTES_EXTENSIONS = new RegExp('^(' + [
    'gmail', 'googlemail', 'hotmail', 'outlook', 'live', 'msn', 'yahoo', 'ymail', 'aol', 'gmx',
    'proton', 'protonmail', 'tutanota', 'tuta', 'yandex',
    'yopmail', 'mailinator', 'guerrillamail', 'temp-mail', 'tempmail', '10minutemail', 'trashmail', 'jetable',
  ].join('|') + ')\\.[a-z.]+$');
  const estPerso = (domaine) => PERSO_EXACTS.has(domaine) || PERSO_TOUTES_EXTENSIONS.test(domaine);

  /* ---------- 2. Outils ---------- */
  const appareilDeMarie = () => { try { return localStorage.getItem(CLE_APPAREIL_MARIE) === '1'; } catch { return false; } };
  try { localStorage.removeItem(CLE_STOCKAGE); } catch { /* ancienne mémorisation de 30 jours : effacée */ }

  const RACINE_SITE = new URL('../', document.currentScript.src).pathname;   // /e-portfolio/ en ligne
  const SECURISE = location.protocol === 'https:' ? '; Secure' : '';
  function lireStockage() {
    const morceau = document.cookie.split('; ').find((c) => c.startsWith(`${CLE_STOCKAGE}=`));
    return morceau ? decodeURIComponent(morceau.split('=')[1]) : null;
  }
  function ecrireStockage(passe) {
    // Sans date d'expiration : le cookie disparaît à la fermeture du navigateur
    document.cookie = `${CLE_STOCKAGE}=${encodeURIComponent(passe)}; path=${RACINE_SITE}; SameSite=Lax${SECURISE}`;
  }
  function effacerStockage() {
    document.cookie = `${CLE_STOCKAGE}=; path=${RACINE_SITE}; max-age=0; SameSite=Lax${SECURISE}`;
  }

  /** Signale à GoatCounter quel laissez-passer a servi (si le compteur est chargé). */
  function compter(passe, essais = 12) {
    if (window.goatcounter?.count) {
      window.goatcounter.count({ path: `rideau/${passe}`, title: `Rideau levé : ${passe}`, event: true });
    } else if (essais > 0) {
      setTimeout(() => compter(passe, essais - 1), 500);
    }
  }

  /** Appel au serveur d'accès ; ne lève jamais d'exception (serveur injoignable : { ok: false }). */
  async function appelerApi(chemin, corps) {
    const controle = new AbortController();
    const minuteur = setTimeout(() => controle.abort(), 10000);
    try {
      const reponse = await fetch(`${API}/${chemin}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(corps),
        signal: controle.signal,
      });
      const donnees = await reponse.json().catch(() => ({}));
      return { ...donnees, ok: reponse.ok && donnees.ok !== false };
    } catch {
      return { ok: false, horsLigne: true };
    } finally { clearTimeout(minuteur); }
  }

  /** Échange un laissez-passer contre { passe, etiquette, coordonnees }, ou null. */
  async function demanderPasse(type, valeur = '') {
    const reponse = await appelerApi('passe', { type, valeur });
    return reponse.ok && reponse.passe && reponse.coordonnees ? reponse : null;
  }

  /* ---------- 3. Laissez-passer portés par l'adresse de la page ---------- */
  const adresse = new URL(location.href);
  const jetonLien = adresse.searchParams.get('acces');
  const cleQr = adresse.searchParams.get('cle');
  const via = (adresse.searchParams.get('via') || '').toLowerCase();
  if (jetonLien || cleQr || via) {                 // on retire les marqueurs de la barre d'adresse
    ['acces', 'cle', 'via'].forEach((p) => adresse.searchParams.delete(p));
    history.replaceState(history.state, '', adresse.pathname + adresse.search + adresse.hash);
  }

  function hoteProvenance() {
    try {
      const origine = new URL(document.referrer);
      const hote = origine.hostname.toLowerCase() || origine.href.replace(/^android-app:\/\//, '').split('/')[0];
      return hote && hote !== location.hostname ? hote : null;
    } catch { return null; }
  }

  /* ---------- 4. E-mail professionnel (contrôle immédiat ; le serveur vérifie aussi le domaine) ---------- */
  /** Renvoie un message d'erreur, ou null si l'adresse peut recevoir un lien d'accès. */
  function verifierEmailPro(valeur) {
    const email = valeur.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(email)) return t('Cette adresse ne semble pas valide.', 'This address does not look valid.');
    if (estPerso(email.split('@').pop())) {
      return t('Merci d’indiquer une adresse professionnelle (pas une messagerie personnelle), ou de me contacter via LinkedIn.',
               'Please enter a work address (not a personal mailbox), or contact me via LinkedIn.');
    }
    return null;
  }

  /** Demande au serveur d'envoyer le lien d'accès ; renvoie { ok, message }. */
  async function envoyerLien(valeur) {
    const email = valeur.trim();
    const reponse = await appelerApi('lien', { email, langue: LANGUE, page: location.href });
    if (reponse.ok) {
      compter('lien-demande');
      return { ok: true, message: t(
        `C’est envoyé ! Ouvrez le lien reçu à ${email} (valable 7 jours) : mes coordonnées et mon CV complet s’afficheront. Pensez à regarder dans les indésirables.`,
        `Sent! Open the link sent to ${email} (valid for 7 days) to see my contact details and full CV. Please check your spam folder too.`) };
    }
    return { ok: false, message: reponse.erreur || t(
      'Le service ne répond pas pour le moment : écrivez-moi sur LinkedIn.',
      'The service is not responding right now: please message me on LinkedIn.') };
  }

  /* ---------- 5. Affichage ---------- */
  const lignesEmail = document.querySelectorAll('[data-rideau="email"]');
  const lignesTel = document.querySelectorAll('[data-rideau="tel"]');
  const formulaire = document.getElementById('formulaire-contact');
  const SELECTEUR_CV = 'a[href$="cv-marie-tiers.pdf"], a[href$="cv-marie-tiers-en.pdf"]';

  /* Sous-menu « CV » de la barre de navigation : télécharger le PDF ou l'ouvrir dans un nouvel onglet.
     Il s'ouvre au survol (souris) ou au clic (doigt, clavier) ; Échap ou un clic ailleurs le referme. */
  let entrerSurvolCv = () => {}, quitterSurvolCv = () => {};

  /* La notice « Recruteur ? » se place à gauche du sous-menu « CV », jamais derrière lui.
     Écran trop étroit pour les mettre côte à côte (smartphone) : elle se place sous le sous-menu. */
  function placerNotice(m) {
    const n = document.querySelector('.notice-recruteur');
    const texte = n?.querySelector('p');
    if (!texte) return;
    const c = n.getBoundingClientRect();
    if (m.left - c.left - 16 >= 240) {
      n.dataset.place = 'gauche';
      texte.style.marginRight = `${Math.max(0, c.right - m.left + 16)}px`;
      texte.style.paddingTop = '';
    } else {
      n.dataset.place = 'dessous';
      texte.style.marginRight = '';
      texte.style.paddingTop = `${Math.max(8, m.bottom - c.top + 10)}px`;
    }
  }
  function construireSousMenuCv() {
    const lienNav = document.querySelector(`.navigation-liste ${SELECTEUR_CV.split(', ').join(', .navigation-liste ')}`);
    const li = lienNav?.closest('li');
    if (!li) return;
    const pdf = lienNav.getAttribute('href');
    li.classList.add('nav-cv');
    li.innerHTML = `
      <button type="button" class="nav-cv-bouton" aria-expanded="false" aria-controls="sous-menu-cv">
        CV <span class="nav-cv-fleche" aria-hidden="true">▾</span></button>
      <ul class="sous-menu-cv" id="sous-menu-cv">
        <li><a href="${pdf}" type="application/pdf" data-cv="telecharger">${t('Télécharger le PDF', 'Download the PDF')}</a></li>
        <li><a href="${pdf}" type="application/pdf" data-cv="ouvrir" target="_blank" rel="noopener">${t('Ouvrir dans un nouvel onglet', 'Open in a new tab')}</a></li>
      </ul>`;
    const bouton = li.querySelector('button');
    const menu = li.querySelector('.sous-menu-cv');
    // Garde le sous-menu dans l'écran, quel que soit l'emplacement du bouton CV (menu sur deux lignes sur mobile)
    const ajuster = () => requestAnimationFrame(() => {
      // Sous-menu fermé (simple focus) : on le mesure quand même, invisible, pour placer la notice à côté
      const cache = getComputedStyle(menu).display === 'none';
      if (cache) { menu.style.visibility = 'hidden'; menu.style.display = 'block'; }
      menu.style.left = ''; menu.style.right = '';
      if (menu.getBoundingClientRect().right > innerWidth - 8) { menu.style.left = 'auto'; menu.style.right = '0'; }
      if (menu.getBoundingClientRect().left < 8) { menu.style.left = `${8 - li.getBoundingClientRect().left}px`; menu.style.right = 'auto'; }
      // La queue de la bulle pointe vers le milieu du bouton « CV », où que soit le menu
      const b = bouton.getBoundingClientRect();
      menu.style.setProperty('--queue-x', `${b.left + b.width / 2 - menu.getBoundingClientRect().left}px`);
      placerNotice(menu.getBoundingClientRect());
      if (cache) { menu.style.display = ''; menu.style.visibility = ''; }
    });
    addEventListener('resize', ajuster);
    const basculer = (ouvert) => {
      li.classList.toggle('ouvert', ouvert);
      bouton.setAttribute('aria-expanded', String(ouvert));
      if (ouvert) { li.classList.remove('replie'); ajuster(); }
    };
    // Souris : le survol du bouton « CV » ouvre le sous-menu et fait apparaître la notice « Recruteur ? » ;
    // un court délai laisse le temps de passer sur la notice (ses liens restent cliquables) ou sur le menu.
    let minuteurSurvol;
    entrerSurvolCv = (evt) => {
      if (evt.pointerType !== 'mouse') return;
      clearTimeout(minuteurSurvol);
      li.classList.remove('replie');                    // nouveau survol après Échap : on réaffiche
      if (!li.classList.contains('survol')) { li.classList.add('survol'); ajuster(); }
    };
    quitterSurvolCv = (evt) => {
      if (evt.pointerType !== 'mouse') return;
      clearTimeout(minuteurSurvol);
      minuteurSurvol = setTimeout(() => li.classList.remove('survol'), 300);
    };
    li.addEventListener('pointerenter', entrerSurvolCv);
    li.addEventListener('pointerleave', quitterSurvolCv);
    bouton.addEventListener('focus', ajuster);
    bouton.addEventListener('click', () => basculer(!li.classList.contains('ouvert')));
    li.querySelectorAll('.sous-menu-cv a').forEach((a) => a.addEventListener('click', () => basculer(false)));
    document.addEventListener('click', (evt) => { if (!li.contains(evt.target)) basculer(false); });
    // Échap referme tout ce qui est apparu (sous-menu, notice), même au simple survol (RGAA 10.13)
    document.addEventListener('keydown', (evt) => {
      if (evt.key !== 'Escape') return;
      const actif = li.classList.contains('ouvert') || li.classList.contains('survol') || li.contains(document.activeElement);
      if (!actif) return;
      const avaitFocus = li.contains(document.activeElement) && li.classList.contains('ouvert');
      clearTimeout(minuteurSurvol);
      li.classList.remove('survol');
      basculer(false);
      li.classList.add('replie');
      if (avaitFocus) bouton.focus();
    });
    li.addEventListener('focusout', (evt) => {
      if (!li.contains(evt.relatedTarget)) { basculer(false); li.classList.remove('replie'); }
    });
    li.addEventListener('focusin', (evt) => { if (!li.contains(evt.relatedTarget)) li.classList.remove('replie'); });
  }
  construireSousMenuCv();

  /* Ailleurs dans les pages (boutons « Mon CV », « Lire mon CV »…) : même choix que dans la barre,
     télécharger le PDF ou l'ouvrir dans un nouvel onglet, dans une bulle qui s'ouvre sous le bouton. */
  function construireChoixCv(lien, n) {
    const pdf = lien.getAttribute('href');
    const id = `choix-cv-${n}`;
    const enveloppe = document.createElement('span');
    enveloppe.className = 'choix-cv';
    enveloppe.innerHTML = `
      <button type="button" class="${lien.className} choix-cv-bouton" aria-expanded="false" aria-controls="${id}">
        ${lien.innerHTML} <span class="nav-cv-fleche" aria-hidden="true">▾</span></button>
      <ul class="sous-menu-cv" id="${id}">
        <li><a href="${pdf}" type="application/pdf" data-cv="telecharger">${t('Télécharger le PDF', 'Download the PDF')}</a></li>
        <li><a href="${pdf}" type="application/pdf" data-cv="ouvrir" target="_blank" rel="noopener">${t('Ouvrir dans un nouvel onglet', 'Open in a new tab')}</a></li>
      </ul>`;
    lien.replaceWith(enveloppe);
    const bouton = enveloppe.querySelector('button');
    const menu = enveloppe.querySelector('.sous-menu-cv');
    const ajuster = () => requestAnimationFrame(() => {
      if (getComputedStyle(menu).display === 'none') return;
      menu.style.left = ''; menu.style.right = '';
      if (menu.getBoundingClientRect().right > innerWidth - 8) { menu.style.left = 'auto'; menu.style.right = '0'; }
      if (menu.getBoundingClientRect().left < 8) { menu.style.left = `${8 - enveloppe.getBoundingClientRect().left}px`; menu.style.right = 'auto'; }
      const b = bouton.getBoundingClientRect();
      menu.style.setProperty('--queue-x', `${b.left + b.width / 2 - menu.getBoundingClientRect().left}px`);
    });
    const basculer = (ouvert) => {
      enveloppe.classList.toggle('ouvert', ouvert);
      bouton.setAttribute('aria-expanded', String(ouvert));
      if (ouvert) { enveloppe.classList.remove('replie'); ajuster(); }
    };
    let minuteur;
    enveloppe.addEventListener('pointerenter', (evt) => {
      if (evt.pointerType !== 'mouse') return;
      clearTimeout(minuteur);
      enveloppe.classList.remove('replie');
      if (!enveloppe.classList.contains('survol')) { enveloppe.classList.add('survol'); ajuster(); }
    });
    enveloppe.addEventListener('pointerleave', (evt) => {
      if (evt.pointerType !== 'mouse') return;
      clearTimeout(minuteur);
      minuteur = setTimeout(() => enveloppe.classList.remove('survol'), 300);
    });
    addEventListener('resize', ajuster);
    bouton.addEventListener('click', () => basculer(!enveloppe.classList.contains('ouvert')));
    menu.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => {
      basculer(false); enveloppe.classList.remove('survol');
    }));
    document.addEventListener('click', (evt) => { if (!enveloppe.contains(evt.target)) basculer(false); });
    document.addEventListener('keydown', (evt) => {
      if (evt.key !== 'Escape') return;
      if (!enveloppe.classList.contains('ouvert') && !enveloppe.classList.contains('survol')) return;
      const avaitFocus = enveloppe.contains(document.activeElement);
      clearTimeout(minuteur);
      enveloppe.classList.remove('survol');
      basculer(false);
      enveloppe.classList.add('replie');
      if (avaitFocus) bouton.focus();
    });
    enveloppe.addEventListener('focusout', (evt) => {
      if (!enveloppe.contains(evt.relatedTarget)) { basculer(false); enveloppe.classList.remove('replie'); }
    });
  }
  document.querySelectorAll(SELECTEUR_CV).forEach((lien, n) => {
    if (!lien.closest('.navigation-liste, .sous-menu-cv')) construireChoixCv(lien, n);
  });

  const liensCv = document.querySelectorAll(SELECTEUR_CV);
  // Le CV (public ou complet) se télécharge toujours sous le nom choisi ; le lien « ouvrir » l'affiche dans un onglet
  liensCv.forEach((a) => { if (a.dataset.cv !== 'ouvrir') a.download = NOM_CV; });
  let leve = false;
  let blocRideau = null;

  function remplirLigne(li, icone, lien, texte) {
    li.replaceChildren();
    const pastille = document.createElement('span');
    pastille.className = 'coordonnees-icone';
    pastille.setAttribute('aria-hidden', 'true');
    pastille.textContent = icone;
    li.append(pastille);
    if (lien) {
      const a = document.createElement('a');
      a.href = lien;
      a.textContent = texte;
      li.append(a);
    } else {
      const masque = document.createElement('span');
      masque.className = 'rideau-masque';
      masque.textContent = texte;
      li.append(masque);
    }
  }

  /** Les boutons CV ouvrent ou téléchargent désormais le CV complet, remis par le serveur. */
  function brancherCvComplet(passe) {
    liensCv.forEach((a) => {
      const mode = a.dataset.cv === 'ouvrir' ? 'ouvrir' : 'telecharger';
      a.href = `${API}/cv?langue=${LANGUE}&mode=${mode}&passe=${encodeURIComponent(passe)}`;
      a.removeAttribute('download');               // le serveur nomme le fichier lui-même
    });
  }

  /** Notice « Recruteur ? » sous le menu, visible seulement tant que le rideau est baissé. */
  let notice = null;
  function afficherNotice() {
    const navigation = document.querySelector('.navigation');
    if (!navigation) return;
    // Volet : conteneur (hauteur animée) > cadre qui rogne > texte qui glisse
    notice = document.createElement('div');
    notice.className = 'conteneur notice-recruteur';
    notice.id = 'notice-recruteur';
    notice.innerHTML = '<div class="notice-volet"><p></p></div>';
    notice.querySelector('p').innerHTML = t(
      `<strong>Recruteur ?</strong> Mon CV complet et mes coordonnées s’affichent grâce à un lien envoyé
       à votre <a href="#rideau-email">e-mail professionnel</a>, ou écrivez-moi sur <a href="${LINKEDIN}">LinkedIn</a>.`,
      `<strong>Recruiter?</strong> My full CV and contact details appear through a link sent
       to your <a href="#rideau-email">work email</a>, or message me on <a href="${LINKEDIN}">LinkedIn</a>.`);
    notice.querySelector('a[href="#rideau-email"]').addEventListener('click', (evt) => {
      const champ = document.getElementById('rideau-email');
      if (!champ) return;
      evt.preventDefault();
      champ.scrollIntoView({ block: 'center', behavior: 'smooth' });
      champ.focus({ preventScroll: true });
    });
    (navigation.closest('.entete-nav') || navigation).after(notice);   // sous la ligne « nom + boutons », sans la déranger
    // Cachée tant qu'on ne survole pas « CV » ; le bouton la décrit aux lecteurs d'écran
    notice.addEventListener('pointerenter', entrerSurvolCv);
    notice.addEventListener('pointerleave', quitterSurvolCv);
    document.querySelector('.nav-cv-bouton')?.setAttribute('aria-describedby', 'notice-recruteur');
  }

  /** Petite fenêtre de remerciement, qui disparaît seule (pause au survol ou au clavier). */
  function remercier() {
    const fenetre = document.createElement('div');
    fenetre.className = 'rideau-merci';
    fenetre.setAttribute('role', 'status');
    fenetre.innerHTML = `<p>${MESSAGE_MERCI}</p>
      <button type="button" class="rideau-merci-fermer" aria-label="${t('Fermer ce message', 'Close this message')}">×</button>`;
    document.body.append(fenetre);
    requestAnimationFrame(() => fenetre.classList.add('visible'));
    let minuteur;
    const fermer = () => {
      clearTimeout(minuteur);
      fenetre.classList.remove('visible');
      setTimeout(() => fenetre.remove(), 400);
    };
    const lancer = () => { clearTimeout(minuteur); minuteur = setTimeout(fermer, DUREE_MERCI); };
    fenetre.querySelector('button').addEventListener('click', fermer);
    fenetre.addEventListener('mouseenter', () => clearTimeout(minuteur));
    fenetre.addEventListener('mouseleave', lancer);
    fenetre.addEventListener('focusin', () => clearTimeout(minuteur));
    fenetre.addEventListener('focusout', lancer);
    lancer();
  }

  function lever(acces, nouveau = true) {
    if (leve) return;
    leve = true;
    const c = acces.coordonnees;
    lignesEmail.forEach((li) => remplirLigne(li, '✉︎', `mailto:${c.email}`, c.email));
    lignesTel.forEach((li) => remplirLigne(li, '☎︎', `tel:${c.telLien}`, c.tel));
    if (formulaire) {
      formulaire.dataset.destinataire = c.email;
      formulaire.classList.remove('rideau-ferme');
    }
    blocRideau?.remove();
    notice?.remove();
    document.querySelector('.nav-cv-bouton')?.removeAttribute('aria-describedby');
    brancherCvComplet(acces.passe);
    ecrireStockage(acces.passe);
    if (nouveau) { compter(acces.etiquette); remercier(); }
  }

  function afficherRideau() {
    lignesEmail.forEach((li) => remplirLigne(li, '✉︎', null, t('adresse e-mail masquée', 'email address hidden')));
    lignesTel.forEach((li) => remplirLigne(li, '☎︎', null, t('numéro masqué', 'phone number hidden')));
    formulaire?.classList.add('rideau-ferme');
    afficherNotice();

    const liste = lignesEmail[0]?.closest('ul');
    if (!liste) return;
    blocRideau = document.createElement('form');
    blocRideau.className = 'rideau';
    blocRideau.noValidate = true;
    blocRideau.innerHTML = t(`
      <p class="rideau-texte">Mon <strong>e-mail</strong>, mon <strong>téléphone</strong> et mon <strong>CV complet</strong>
        sont réservés aux recruteurs : indiquez votre <strong class="kw">e-mail professionnel</strong>,
        vous recevrez un lien pour les afficher. Ou écrivez-moi sur <a href="${LINKEDIN}">LinkedIn</a>.</p>
      <p class="rideau-ligne">
        <label class="sr" for="rideau-email">E-mail professionnel</label>
        <input id="rideau-email" type="email" autocomplete="email" placeholder="prenom.nom@entreprise.fr" required>
        <button class="bouton bouton-second" type="submit">Recevoir le lien</button>
      </p>`, `
      <p class="rideau-texte">My <strong>email address</strong>, <strong>phone number</strong> and <strong>full CV</strong>
        are for recruiters only: enter your <strong class="kw">work email</strong>
        and you will receive a link to reveal them. Or message me on <a href="${LINKEDIN}">LinkedIn</a>.</p>
      <p class="rideau-ligne">
        <label class="sr" for="rideau-email">Work email</label>
        <input id="rideau-email" type="email" autocomplete="email" placeholder="firstname.lastname@company.co.uk" required>
        <button class="bouton bouton-second" type="submit">Email me the link</button>
      </p>`) + `
      <p class="rideau-aide" role="status" aria-live="polite"></p>`;
    liste.after(blocRideau);

    const champ = blocRideau.querySelector('input');
    const aide = blocRideau.querySelector('.rideau-aide');
    const bouton = blocRideau.querySelector('button');
    blocRideau.addEventListener('submit', async (evt) => {
      evt.preventDefault();
      const erreur = verifierEmailPro(champ.value);
      if (erreur) { aide.textContent = erreur; aide.dataset.etat = 'erreur'; champ.focus(); return; }
      bouton.disabled = true;
      aide.dataset.etat = '';
      aide.textContent = t('Envoi du lien…', 'Sending the link…');
      const { ok, message } = await envoyerLien(champ.value);
      bouton.disabled = false;
      aide.textContent = message;
      aide.dataset.etat = ok ? 'ok' : 'erreur';
      if (!ok) { champ.focus(); return; }
      // Pré-remplit le formulaire de contact avec la même adresse
      const champContact = formulaire?.querySelector('input[type="email"]');
      if (champContact && !champContact.value) champContact.value = champ.value.trim();
    });
  }

  /** Message affiché dans la zone du rideau quand le lien reçu par e-mail n'est plus valable. */
  function signalerLienExpire() {
    const aide = blocRideau?.querySelector('.rideau-aide');
    if (!aide) return;
    aide.textContent = t('Ce lien d’accès n’est plus valable : indiquez à nouveau votre e-mail professionnel pour en recevoir un autre.',
                         'This access link is no longer valid: enter your work email again to receive a new one.');
    aide.dataset.etat = 'erreur';
  }

  // Formulaire de contact : tant que le rideau est baissé, mon adresse n'est pas connue de la page.
  // L'envoi demande donc d'abord le lien d'accès (l'e-mail reçu vient de moi : il suffit d'y répondre).
  // Écouteur en phase de capture sur document : il passe avant celui de script.js.
  document.addEventListener('submit', async (evt) => {
    if (leve || evt.target !== formulaire) return;
    evt.preventDefault();
    evt.stopImmediatePropagation();
    const champ = formulaire.querySelector('input[type="email"]');
    const statut = formulaire.querySelector('.formulaire-statut');
    const afficher = (texte, etat) => { if (statut) { statut.textContent = texte; statut.dataset.etat = etat; } };
    const erreur = verifierEmailPro(champ?.value || '');
    if (erreur) { afficher(erreur, 'erreur'); champ?.focus(); return; }
    afficher(t('Envoi du lien…', 'Sending the link…'), '');
    const { ok, message } = await envoyerLien(champ.value);
    afficher(ok ? `${message} ${t('Vous pouvez aussi répondre directement à cet e-mail.', 'You can also simply reply to that email.')}` : message,
             ok ? 'ok' : 'erreur');
  }, true);

  /* ---------- 6. Démarrage ---------- */
  afficherRideau();
  (async () => {
    // Passe déjà obtenu dans cette session : on le fait simplement reconnaître
    const stocke = lireStockage();
    if (stocke) {
      const acces = await demanderPasse('jeton', stocke);
      if (acces) { lever(acces, false); return; }
      effacerStockage();                              // passe expiré : on repart de zéro
    }
    const hote = hoteProvenance();
    const essais = [
      jetonLien && ['lien', jetonLien],
      appareilDeMarie() && ['appareil'],
      via && ['via', via],
      hote && ['origine', hote],
      cleQr && ['qr', cleQr],
      ['reseau'],
    ].filter(Boolean);
    for (const [type, valeur] of essais) {
      const acces = await demanderPasse(type, valeur);
      if (acces) { lever(acces, type !== 'appareil'); return; }
      if (type === 'lien') signalerLienExpire();
    }
  })();
})();
