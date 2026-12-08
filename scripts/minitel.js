/* =====================================================================
   minitel.js — page « 3615 TIERS » : le portfolio sur un Minitel (#234)
   ---------------------------------------------------------------------
   La page lit le MÊME fichier que le vrai service Minitel
   (minitel/tiers.xml, ou tiers-en.xml), écrit pour l'interpréteur XMLint
   de la passerelle MiniPavi (www.minipavi.fr, Jean-Arthur Silve).
   Une analogie : une seule partition, deux instruments. MiniPavi la joue
   sur les vrais Minitel ; ce script la joue dans le navigateur.

   Trois étages, comme la vraie chaîne :
   1. Service : le XML est traduit en octets vidéotex, à l'identique de
      XMLint (XMLint/index.php et XMLfunctions.php, licence GNU GPL) ;
   2. Passerelle : saisie du choix, touches de fonction, débit simulé
      (1200 bauds comme en 1985, 9600 bauds, ou instantané) ;
   3. Terminal : décodeur vidéotex (norme Télétel) qui dessine l'écran
      de 40 × 25 caractères dans un <canvas>.

   Intégration :
     <div class="minitel" data-xml="../minitel/tiers.xml"> … </div>
     <script src="../scripts/minitel.js?v=1" defer></script>
   Mode test : window.minitel3615 donne accès au service et au terminal.
   ===================================================================== */
(() => {
  'use strict';

  /* =================================================================
     1. Service : XML → vidéotex, comme XMLint
     ================================================================= */
  const ESC = '\x1B';
  const VDT = {
    POS: '\x1F', CLR: '\x0C', G0: '\x0F', G1: '\x0E', G2: '\x19', REP: '\x12',
    CURON: '\x11', CUROFF: '\x14', CLRLN: '\x18', CRLF: '\r\n',
    SZNORM: `${ESC}L`, SZDBLH: `${ESC}M`, SZDBLW: `${ESC}N`, SZDBLHW: `${ESC}O`,
    BLINK: `${ESC}H`, FIXED: `${ESC}I`, STOPUL: `${ESC}Y`, STARTUL: `${ESC}Z`,
    FDNORM: `${ESC}\\`, FDINV: `${ESC}]`,
  };
  const PRO_MIN = `${ESC}\x3A\x69\x45`;
  const PRO_LOCALECHO_OFF = `${ESC}\x3B\x60\x58\x51`;
  const COULEURS = ['noir', 'rouge', 'vert', 'jaune', 'bleu', 'magenta', 'cyan', 'blanc'];
  const TOUCHES = { sommaire: 1, annulation: 2, retour: 4, repetition: 8, guide: 16, correction: 32, suite: 64, envoi: 128 };

  const setPos = (col, ligne) => VDT.POS + String.fromCharCode(64 + ligne) + String.fromCharCode(64 + col);
  const repeatChar = (car, n) => car + VDT.REP + String.fromCharCode(63 + n);
  const clearScreen = () => setPos(1, 0) + ' ' + repeatChar(' ', 39) + setPos(1, 1) + VDT.CLR + VDT.CUROFF;

  // Conversion des lettres accentuées en séquences G2, dans l'ordre exact de MiniPaviCli::toG2
  const G2 = (s) => VDT.G2 + s;
  const ACCENTS = [
    ['é', G2('Be')], ['è', G2('Ae')], ['à', G2('Aa')], ['ç', G2('Kc')], ['ê', G2('Ce')],
    ['É', G2('BE')], ['È', G2('AE')], ['À', G2('AA')], ['Ç', G2('Kc')], ['Ê', G2('CE')],
    ['β', G2('{')], ['ß', G2('{')], ['œ', G2('z')], ['Œ', G2('j')],
    ['ü', G2('Hu')], ['û', G2('Cu')], ['ú', G2('Bu')], ['ù', G2('Au')],
    ['ö', G2('Ho')], ['ô', G2('Co')], ['ó', G2('Bo')], ['ò', G2('Ao')],
    ['ï', G2('Hi')], ['î', G2('Ci')], ['í', G2('Bi')], ['ì', G2('Ai')],
    ['ë', G2('He')], ['ä', G2('Ha')], ['â', G2('Ca')], ['á', G2('Ba')],
    ['£', G2('#')], ['°', G2('0')], ['±', G2('1')], ['←', G2(',')], ['↑', G2('-')], ['→', G2('.')], ['↓', G2('/')],
    ['¼', G2('<')], ['½', G2('=')], ['¾', G2('>')], ['Â', G2('CA')],
    ['Î', 'I'], ['ō', 'o'], ['’', "'"], [' ', ' '], ['ň', 'n'], ['ć', 'c'], ['ř', 'r'], ['ý', 'y'], ['š', 's'], ['ą', 'a'], ['ā', 'a'],
  ];
  function toG2(texte) {
    let s = String(texte).replace(/[\x00-\x1F\x81\x8D\x8F\x90\x9D]/g, ' ');
    for (const [lettre, code] of ACCENTS) s = s.split(lettre).join(code);
    return s;
  }
  /** MiniPavi envoie le flux en « 7 bits » : tout caractère restant hors ASCII devient « ? ». */
  const septBits = (s) => s.replace(/[^\x00-\x7F]/g, '?');

  const writeLine0 = (texte) => setPos(1, 0) + toG2(texte) + VDT.FIXED + VDT.CLRLN + '\n';
  const entier = (v) => { const n = parseInt(v, 10); return Number.isNaN(n) ? 0 : n; };
  /** Comparaison « == » de PHP entre deux chaînes (deux nombres écrits différemment sont égaux). */
  function egalPhp(a, b) {
    const num = /^\s*[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?\s*$/;
    return num.test(a) && num.test(b) ? Number(a) === Number(b) : a === b;
  }
  const deuxChiffres = (n) => String(n).padStart(2, '0');

  class ErreurXml extends Error {}

  /** Traduit un élément <ecran> en vidéotex (processEcranElement de XMLint). */
  function ecranVersVideotex(ecran) {
    let vdt = '';
    for (const n of ecran.children) {
      const a = (nom) => n.getAttribute(nom);
      const existe = (nom) => n.hasAttribute(nom);
      switch (n.tagName) {
        case 'position': {
          if (!existe('ligne') || !existe('col')) throw new ErreurXml('Position : ligne/col manquant');
          const l = entier(a('ligne')), c = entier(a('col'));
          if (l < 0 || l > 24 || c < 1 || c > 40) throw new ErreurXml('Position : valeur incorrecte');
          vdt += setPos(c, l);
          break;
        }
        case 'curseur': vdt += a('mode') === 'visible' ? VDT.CURON : VDT.CUROFF; break;
        case 'clignote': vdt += a('mode') === 'actif' ? VDT.BLINK : VDT.FIXED; break;
        case 'souligne': vdt += a('mode') === 'actif' ? VDT.STARTUL : VDT.STOPUL; break;
        case 'inversion': vdt += a('mode') === 'actif' ? VDT.FDINV : VDT.FDNORM; break;
        case 'ecrit':
          if (!existe('texte')) throw new ErreurXml('Ecrit : texte manquant');
          vdt += toG2(a('texte'));
          break;
        case 'couleur': {
          if (!existe('texte') && !existe('fond')) throw new ErreurXml('Couleur : texte/fond manquant');
          const t = COULEURS.indexOf(a('texte')), f = COULEURS.indexOf(a('fond'));
          if (t >= 0) vdt += ESC + String.fromCharCode(0x40 + t);
          if (f >= 0) vdt += ESC + String.fromCharCode(0x50 + f);
          break;
        }
        case 'doublehauteur': vdt += VDT.SZDBLH; break;
        case 'doublelargeur': vdt += VDT.SZDBLW; break;
        case 'doubletaille': vdt += VDT.SZDBLHW; break;
        case 'taillenormale': vdt += VDT.SZNORM; break;
        case 'effacefindeligne': vdt += VDT.CLRLN; break;
        case 'graphique': vdt += VDT.G1; break;
        case 'texte': vdt += VDT.G0; break;
        case 'efface': vdt += clearScreen(); break;
        case 'date': { const d = new Date(); vdt += `${deuxChiffres(d.getDate())}/${deuxChiffres(d.getMonth() + 1)}/${d.getFullYear()}`; break; }
        case 'heure': { const d = new Date(); vdt += `${deuxChiffres(d.getHours())}:${deuxChiffres(d.getMinutes())}`; break; }
        case 'pin': vdt += '0000'; break;
        case 'repete': {
          if (!existe('caractere') || !existe('nombre')) throw new ErreurXml('Repete : car/nbr manquant');
          const n2 = entier(a('nombre'));
          if (n2 > 63) throw new ErreurXml('Repete : répétition incorrecte');
          vdt += repeatChar(a('caractere').slice(0, 1), n2);
          break;
        }
        case 'rectangle': {
          const t = COULEURS.indexOf(a('couleur'));
          if (t < 0) throw new ErreurXml('Rectangle : couleur incorrecte');
          const l = entier(a('ligne')), c = entier(a('col')), larg = entier(a('largeur')), haut = entier(a('hauteur'));
          if (l < 0 || l > 24 || c < 1 || c > 40 || larg < 1 || larg > 40 || haut < 1 || haut + (l - 1) > 24) {
            throw new ErreurXml('Rectangle : valeur incorrecte');
          }
          for (let i = 0; i < haut; i++) vdt += setPos(c, l + i) + ESC + String.fromCharCode(0x40 + t) + VDT.FDINV + repeatChar(' ', larg);
          break;
        }
        // <affiche> (page vidéotex externe) et <webmedia> ne sont pas gérés ici : le service n'en utilise pas.
        default: break;
      }
    }
    return vdt;
  }

  /** Lit l'élément <entree> : la zone de saisie et les touches qui la valident (processEntreeElement). */
  function lireEntree(entree) {
    let zone = null, validation = 0;
    for (const n of entree.children) {
      if (n.tagName === 'zonesaisie' && !zone) {
        const l = entier(n.getAttribute('ligne')), c = entier(n.getAttribute('col')), len = entier(n.getAttribute('longueur'));
        if (l < 0 || l > 24 || c < 1 || c > 40 || len < 1 || len > 41 - c) throw new ErreurXml('Zonesaisie : valeur incorrecte');
        zone = { x: c, y: l, l: len, curseur: n.getAttribute('curseur') === 'visible' };
      } else if (n.tagName === 'zonemessage' && !zone) {
        const l = entier(n.getAttribute('ligne')), h = entier(n.getAttribute('hauteur'));
        zone = { x: 1, y: l, l: 40, h, message: true, curseur: n.getAttribute('curseur') === 'visible' };
      } else if (n.tagName === 'validation') {
        const masque = TOUCHES[n.getAttribute('touche')];
        if (!masque) throw new ErreurXml('Validation : touche incorrecte');
        validation += masque;
      }
    }
    if (!zone || !validation) throw new ErreurXml('Entree : zonesaisie et validation manquantes');
    return { ...zone, validation };
  }

  /** Cherche la page suivante d'après la touche et la saisie (processActionElement). */
  function resoudreAction(action, saisie, touche) {
    for (const n of action.children) {
      if (n.tagName !== 'saisie') continue;
      if (!n.hasAttribute('touche') || !n.hasAttribute('suivant')) throw new ErreurXml('Saisie : touche ou suivant manquant');
      if (n.getAttribute('touche').toUpperCase() !== touche) continue;
      if (!n.hasAttribute('choix') || egalPhp(n.getAttribute('choix'), saisie.trim())) return { suivant: n.getAttribute('suivant') };
    }
    if (!action.hasAttribute('defaut')) throw new ErreurXml('Saisie : defaut absent');
    return { defaut: action.getAttribute('defaut') };
  }

  /** Le service : un fichier XML chargé une fois par connexion, comme XMLint. */
  class Service {
    constructor(texteXml) {
      const doc = new DOMParser().parseFromString(texteXml, 'application/xml');
      if (doc.querySelector('parsererror')) throw new ErreurXml('Format XML invalide');
      this.racine = doc.documentElement;
      if (this.racine.tagName !== 'service') throw new ErreurXml('Element « service » introuvable');
      const debut = [...this.racine.children].find((n) => n.tagName === 'debut');
      if (!debut || !debut.getAttribute('nom')?.trim()) throw new ErreurXml('Aucun élément « debut » valide');
      this.debut = debut.getAttribute('nom');
    }

    page(nom) {
      const p = [...this.racine.children].find((n) => n.tagName === 'page' && n.getAttribute('nom') === nom);
      if (!p) throw new ErreurXml(`Page [${nom}] indéfinie`);
      const el = (t) => [...p.children].find((n) => n.tagName === t);
      const ecran = el('ecran'), entree = el('entree'), action = el('action');
      if (!ecran || !entree || !action) throw new ErreurXml(`Page [${nom}] incomplète`);
      return { ecran, entree, action };
    }

    /** Ce qu'affiche une page, et sa zone de saisie. */
    afficher(nom) {
      const p = this.page(nom);
      return { vdt: ecranVersVideotex(p.ecran), zone: lireEntree(p.entree), page: nom };
    }

    /** Réponse à une touche de fonction : la page suivante, ou le message d'erreur en ligne 0. */
    repondre(nom, saisie, touche) {
      const p = this.page(nom);
      const r = resoudreAction(p.action, saisie, touche);
      if (r.suivant) return this.afficher(r.suivant);
      return { vdt: writeLine0(r.defaut), zone: lireEntree(p.entree), page: nom };
    }
  }

  /** Écran d'erreur, dans le style de XMLint. */
  const ecranErreur = (message) => VDT.CLR + VDT.G0 + setPos(1, 2) + VDT.SZDBLH + ESC + 'G' + ESC + 'Q' + ' XML ' + ESC + '@' + '}'
    + ESC + 'G' + ESC + 'T' + toG2(` ${message}`) + VDT.CLRLN;

  /* =================================================================
     2. Terminal : décodeur vidéotex et écran de 40 × 25
     ================================================================= */
  const COLS = 40, LIGNES = 25, LARG = 16, HAUT = 20;          // une case : 16 × 20 (le Minitel : 8 × 10 points)
  // Couleurs du vidéotex, et niveaux de gris du Minitel 1 noir et blanc (rangés par luminosité)
  const PALETTE = ['#000000', '#ff2a2a', '#22e33a', '#ffff3c', '#2f3cff', '#ff3cf2', '#3cf2ff', '#ffffff'];
  const GRIS = ['#000000', '#6d6d6d', '#a4a4a4', '#e3e3e3', '#4d4d4d', '#8a8a8a', '#c2c2c2', '#ffffff'];
  // Jeu G2 : caractères spéciaux et accents (diacritiques combinants)
  const G2_SPECIAUX = { 0x23: '£', 0x24: '$', 0x26: '#', 0x27: '§', 0x2C: '←', 0x2D: '↑', 0x2E: '→', 0x2F: '↓', 0x30: '°', 0x31: '±', 0x38: '÷', 0x3C: '¼', 0x3D: '½', 0x3E: '¾', 0x6A: 'Œ', 0x7A: 'œ', 0x7B: 'ß' };
  const G2_ACCENTS = { 0x41: '̀', 0x42: '́', 0x43: '̂', 0x48: '̈', 0x4B: '̧' };
  const G0_PARTICULIERS = { 0x5E: '↑', 0x60: '–', 0x7E: '‾', 0x7F: '█' };

  const caseVide = () => ({ car: ' ', g1: false, encre: 7, fond: 0, inverse: false, clignote: false, souligne: false, taille: 0, couvre: null });

  class Terminal {
    constructor() {
      this.reinitialiser();
    }

    reinitialiser() {
      this.cases = Array.from({ length: LIGNES }, () => Array.from({ length: COLS + 1 }, caseVide));
      this.ligne = 1; this.col = 1;
      this.curseurVisible = false;
      this.sauvegarde = null;                                  // position avant un passage en ligne 0
      this.dernier = null;                                     // dernier caractère écrit, pour REP
      this.attente = [];                                       // octets d'une séquence en cours
      this.attributsParDefaut();
      this.change = true;
    }

    attributsParDefaut() {
      this.a = { g1: false, encre: 7, fond: 0, fondAttente: 0, inverse: false, clignote: false, souligne: false, soulAttente: false, taille: 0 };
    }

    /** Efface les lignes 1 à 24 (FF), la ligne 0 garde son message. */
    effacerEcran() {
      for (let l = 1; l < LIGNES; l++) for (let c = 1; c <= COLS; c++) this.cases[l][c] = caseVide();
      this.ligne = 1; this.col = 1;
      this.attributsParDefaut();
    }

    effacerFinDeLigne() {
      for (let c = this.col; c <= COLS; c++) this.cases[this.ligne][c] = caseVide();
    }

    allerA(ligne, col) {
      if (ligne === 0 && this.ligne !== 0) this.sauvegarde = { ligne: this.ligne, col: this.col };
      this.ligne = Math.max(0, Math.min(24, ligne));
      this.col = Math.max(1, Math.min(COLS, col));
      this.attributsParDefaut();                               // un positionnement remet les attributs à zéro
    }

    nouvelleLigne() {
      if (this.ligne === 0) { this.col = COLS; return; }
      this.ligne = this.ligne >= 24 ? 1 : this.ligne + 1;
      this.col = 1;
      this.attributsParDefaut();                               // attributs « série » : remis à zéro à chaque rangée
    }

    /** Écrit un caractère (texte ou semi-graphique) avec les attributs courants. */
    poser(car, g1) {
      const a = this.a;
      // Fond et soulignement sont des attributs « de zone » : en mode texte, un espace (le délimiteur) les valide ;
      // en semi-graphique, chaque caractère les applique.
      if (g1 || car === ' ') { a.fond = a.fondAttente; a.souligne = a.soulAttente; }
      let taille = a.taille;
      if (this.ligne <= 1 && (taille === 1 || taille === 3)) taille = taille === 3 ? 2 : 0;   // pas de double hauteur en ligne 0 ou 1
      if (this.ligne === 0) taille = 0;
      const large = taille === 2 || taille === 3 ? 2 : 1;
      const haut = taille === 1 || taille === 3 ? 2 : 1;
      const cellule = { car, g1, encre: a.encre, fond: a.fond, inverse: !g1 && a.inverse, clignote: a.clignote, souligne: a.souligne, taille, couvre: null };
      this.cases[this.ligne][this.col] = cellule;
      for (let dl = 0; dl < haut; dl++) {
        for (let dc = 0; dc < large; dc++) {
          if (!dl && !dc) continue;
          const l = this.ligne - dl, c = this.col + dc;
          if (l >= 0 && c <= COLS) this.cases[l][c] = { ...caseVide(), fond: a.fond, couvre: [this.ligne, this.col] };
        }
      }
      this.dernier = { car, g1 };
      this.col += large;
      if (this.col > COLS) this.nouvelleLigne();
      this.change = true;
    }

    /** Reçoit un octet du flux vidéotex. */
    recevoir(octet) {
      const att = this.attente;
      if (att.length) {
        att.push(octet);
        this.sequence(att);
        return;
      }
      if (octet === 0x1B || octet === 0x1F || octet === 0x12 || octet === 0x19 || octet === 0x13) { att.push(octet); return; }
      switch (octet) {
        case 0x08: this.col = Math.max(1, this.col - 1); return;
        case 0x09: this.col = Math.min(COLS, this.col + 1); return;
        case 0x0A:
          if (this.ligne === 0 && this.sauvegarde) { this.ligne = this.sauvegarde.ligne; this.col = this.sauvegarde.col; this.attributsParDefaut(); }
          else this.ligne = Math.min(24, this.ligne + 1);
          return;
        case 0x0B: this.ligne = Math.max(1, this.ligne - 1); return;
        case 0x0C: this.effacerEcran(); this.change = true; return;
        case 0x0D: this.col = 1; return;
        case 0x0E: this.a.g1 = true; return;
        case 0x0F: this.a.g1 = false; return;
        case 0x11: this.curseurVisible = true; this.change = true; return;
        case 0x14: this.curseurVisible = false; this.change = true; return;
        case 0x18: this.effacerFinDeLigne(); this.change = true; return;
        case 0x1E: this.allerA(1, 1); return;
        default:
          if (octet >= 0x20 && octet <= 0x7F) {
            if (this.a.g1 && (octet < 0x40 || octet >= 0x60)) this.poser(octet, true);
            else this.poser(G0_PARTICULIERS[octet] ?? String.fromCharCode(octet), false);
          }
      }
    }

    /** Séquences de plusieurs octets : ESC…, positionnement, répétition, G2. */
    sequence(att) {
      const [premier, b1, b2, b3] = att;
      const fini = () => { this.attente = []; };
      if (premier === 0x1F) {                                  // US ligne colonne
        if (att.length < 3) return;
        fini();
        this.allerA(b1 - 0x40, b2 - 0x40);
        return;
      }
      if (premier === 0x12) {                                  // REP n : répète le dernier caractère
        fini();
        if (this.dernier) for (let i = 0; i < b1 - 0x40; i++) this.poser(this.dernier.car, this.dernier.g1);
        return;
      }
      if (premier === 0x13) { fini(); return; }                // SEP : touches du clavier, sans effet ici
      if (premier === 0x19) {                                  // SS2 : caractère du jeu G2
        if (G2_ACCENTS[b1]) {
          if (att.length < 3) return;
          fini();
          this.poser((String.fromCharCode(b2) + G2_ACCENTS[b1]).normalize('NFC'), false);
          return;
        }
        fini();
        this.poser(G2_SPECIAUX[b1] ?? ' ', false);
        return;
      }
      // ESC
      if (b1 === 0x39) { if (att.length >= 3) fini(); return; }        // PRO1
      if (b1 === 0x3A) { if (att.length >= 4) fini(); return; }        // PRO2
      if (b1 === 0x3B) { if (att.length >= 5) fini(); return; }        // PRO3
      if (b1 === 0x23) { if (att.length >= 4) fini(); return; }        // masquage
      fini();
      const a = this.a;
      if (b1 >= 0x40 && b1 <= 0x47) a.encre = b1 - 0x40;
      else if (b1 >= 0x50 && b1 <= 0x57) { a.fondAttente = b1 - 0x50; if (a.g1) a.fond = a.fondAttente; }
      else if (b1 === 0x48) a.clignote = true;
      else if (b1 === 0x49) a.clignote = false;
      else if (b1 >= 0x4C && b1 <= 0x4F) a.taille = b1 - 0x4C;           // 0 normale, 1 double hauteur, 2 double largeur, 3 double taille
      else if (b1 === 0x59) a.soulAttente = false;
      else if (b1 === 0x5A) a.soulAttente = true;
      else if (b1 === 0x5C) a.inverse = false;
      else if (b1 === 0x5D) a.inverse = true;
      void b2; void b3;
    }

    /** Texte des lignes 1 à 24 (version lisible par les lecteurs d'écran). */
    texte() {
      const lignes = [];
      for (let l = 1; l < LIGNES; l++) {
        let s = '';
        for (let c = 1; c <= COLS; c++) {
          const k = this.cases[l][c];
          if (k.couvre) continue;
          s += k.g1 ? ' ' : k.car;
        }
        lignes.push(s.replace(/\s+/g, ' ').trim());
      }
      return lignes.filter(Boolean).join('\n');
    }

    ligneZero() {
      let s = '';
      for (let c = 1; c <= COLS; c++) s += this.cases[0][c].g1 ? ' ' : this.cases[0][c].car;
      return s.trim();
    }
  }

  /** Dessine le terminal dans un <canvas>. */
  class Ecran {
    constructor(canvas, terminal) {
      this.canvas = canvas;
      this.t = terminal;
      this.ctx = canvas.getContext('2d');
      this.gris = false;
      this.allume = true;
      this.etat = '';
      const police = getComputedStyle(canvas).getPropertyValue('--minitel-police').trim();
      this.police = police || '"DejaVu Sans Mono", Menlo, Consolas, "Liberation Mono", "Courier New", monospace';
      canvas.width = COLS * LARG * 2;
      canvas.height = LIGNES * HAUT * 2;
    }

    couleur(i) { return (this.gris ? GRIS : PALETTE)[i]; }

    dessiner(phase) {
      const ctx = this.ctx, t = this.t;
      ctx.setTransform(2, 0, 0, 2, 0, 0);
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, COLS * LARG, LIGNES * HAUT);
      if (!this.allume) return;
      const grandes = [];
      for (let l = 0; l < LIGNES; l++) {
        for (let c = 1; c <= COLS; c++) {
          const k = t.cases[l][c];
          if (k.couvre) {
            const [la, ca] = k.couvre;
            const ancre = t.cases[la][ca];
            const large = ancre.taille === 2 || ancre.taille === 3 ? 2 : 1;
            const haut = ancre.taille === 1 || ancre.taille === 3 ? 2 : 1;
            if (!ancre.couvre && la - l < haut && c - ca < large && la >= l && c >= ca) continue;   // dessinée par son ancre
          }
          if (k.taille) { grandes.push([l, c, k]); continue; }
          this.caseDessin(l, c, 1, 1, k, phase);
        }
      }
      for (const [l, c, k] of grandes) {
        const large = k.taille === 2 || k.taille === 3 ? 2 : 1;
        const haut = k.taille === 1 || k.taille === 3 ? 2 : 1;
        this.caseDessin(l - haut + 1, c, large, haut, k, phase);
      }
      // Témoin de connexion du Minitel, en haut à droite : C (connecté) ou F (fin)
      if (this.etat && t.cases[0][COLS].car === ' ') {
        ctx.fillStyle = this.couleur(7);
        ctx.font = `bold ${HAUT * 0.72}px ${this.police}`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(this.etat, (COLS - 0.5) * LARG, HAUT * 0.55);
      }
      // Curseur : un trait clignotant sous la case
      if (t.curseurVisible && phase.curseur) {
        ctx.fillStyle = this.couleur(7);
        ctx.fillRect((t.col - 1) * LARG + 1, t.ligne * HAUT + HAUT - 3, LARG - 2, 2);
      }
    }

    caseDessin(l, c, large, haut, k, phase) {
      const ctx = this.ctx;
      const x = (c - 1) * LARG, y = l * HAUT, w = large * LARG, h = haut * HAUT;
      const encre = k.inverse ? k.fond : k.encre;
      const fond = k.inverse ? k.encre : k.fond;
      ctx.fillStyle = this.couleur(fond);
      ctx.fillRect(x, y, w, h);
      if (k.clignote && !phase.clignote) return;
      ctx.fillStyle = this.couleur(encre);
      if (k.g1) {
        const code = typeof k.car === 'number' ? k.car : 0x20;
        const bits = [code & 1, code & 2, code & 4, code & 8, code & 16, code & 64];
        const sw = w / 2, sh = h / 3, ecart = k.souligne ? 1 : 0;   // souligné en semi-graphique = mosaïque disjointe
        bits.forEach((b, i) => {
          if (b) ctx.fillRect(x + (i % 2) * sw + ecart, y + Math.floor(i / 2) * sh + ecart, Math.ceil(sw) - ecart * 2, Math.ceil(sh) - ecart * 2);
        });
        return;
      }
      if (k.car !== ' ') {
        ctx.save();
        ctx.translate(x + w / 2, y + h * 0.54);
        ctx.scale(large * 1.22, haut);            // glyphes élargis : le Minitel remplit mieux ses cases qu'une police à chasse fixe
        ctx.font = `bold ${HAUT * 0.74}px ${this.police}`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(k.car, 0, 0);
        ctx.restore();
      }
      if (k.souligne) ctx.fillRect(x, y + h - 2, w, 1.5);
    }
  }

  /* =================================================================
     3. Passerelle et page
     ================================================================= */
  const boite = document.querySelector('.minitel');
  if (!boite) return;
  const canvas = boite.querySelector('.minitel-ecran');
  const ANGLAIS = document.documentElement.lang.startsWith('en');
  const MOINS_DE_MOUVEMENT = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const TEXTES = ANGLAIS
    ? { ecran: 'Minitel screen', vide: 'The Minitel is switched off. Press Connexion/Fin to dial 3615 TIERS.', erreur: 'The service could not be loaded.' }
    : { ecran: 'Écran du Minitel', vide: 'Le Minitel est éteint. Appuyez sur Connexion/Fin pour composer le 3615 TIERS.', erreur: 'Le service n\'a pas pu être chargé.' };

  const terminal = new Terminal();
  const ecran = new Ecran(canvas, terminal);
  const sortieTexte = document.querySelector('.minitel-texte-ecran');
  const annonce = document.querySelector('[data-minitel-annonce]');
  const reglageVitesse = document.querySelector('[data-minitel-reglage="vitesse"]');
  const reglageCouleur = document.querySelector('[data-minitel-reglage="ecran"]');

  /* ---------- Réglages mémorisés ---------- */
  function lire(cle) { try { return localStorage.getItem(cle); } catch { return null; } }
  function ecrire(cle, valeur) { try { localStorage.setItem(cle, valeur); } catch { /* stockage indisponible */ } }
  if (reglageVitesse) {
    reglageVitesse.value = lire('minitel-vitesse') ?? (MOINS_DE_MOUVEMENT ? '0' : '9600');
    reglageVitesse.addEventListener('change', () => ecrire('minitel-vitesse', reglageVitesse.value));
  }
  if (reglageCouleur) {
    reglageCouleur.value = lire('minitel-ecran') ?? 'couleur';
    ecran.gris = reglageCouleur.value === 'gris';
    reglageCouleur.addEventListener('change', () => {
      ecrire('minitel-ecran', reglageCouleur.value);
      ecran.gris = reglageCouleur.value === 'gris';
      terminal.change = true;
    });
  }

  /* ---------- Débit : octets envoyés au rythme du modem ---------- */
  let file = [];                     // octets en attente d'affichage
  let reste = 0;                     // fraction d'octet accumulée entre deux images
  let precedent = performance.now();
  function envoyer(vdt) {
    // Une nouvelle page (qui commence par effacer l'écran) n'attend pas la fin de l'ancienne
    if (file.length && vdt.includes('\x0C')) vider();
    for (const ch of septBits(vdt)) file.push(ch.charCodeAt(0));
  }
  function vider() {
    while (file.length) terminal.recevoir(file.shift());
  }
  function debit() {
    const v = Number(reglageVitesse?.value ?? 9600);
    return v > 0 ? v / 10 : Infinity;                // 1 octet = 10 bits (départ, 7 bits, parité, arrêt)
  }

  /* ---------- Connexion et saisie ---------- */
  let service = null, xml = null;
  let connecte = false;
  let courant = null;                // { page, zone }
  let saisie = '';

  async function chargerXml() {
    if (xml) return xml;
    const r = await fetch(boite.dataset.xml, { cache: 'no-cache' });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    xml = await r.text();
    return xml;
  }

  /** Arme la zone de saisie, comme la commande InputTxt de MiniPavi. */
  function armerZone(zone) {
    saisie = '';
    envoyer(setPos(zone.x, zone.y) + repeatChar(' ', zone.l) + setPos(zone.x, zone.y) + (zone.curseur ? VDT.CURON : VDT.CUROFF));
  }

  function montrer(reponse) {
    courant = { page: reponse.page, zone: reponse.zone };
    envoyer(reponse.vdt);
    armerZone(reponse.zone);
  }

  async function connecter() {
    connecte = true;
    ecran.etat = 'C';
    terminal.reinitialiser();
    boite.classList.add('est-connecte');
    try {
      service = new Service(await chargerXml());           // XMLint relit le fichier à chaque connexion
      const accueil = service.afficher(service.debut);
      envoyer(clearScreen() + PRO_MIN + PRO_LOCALECHO_OFF + writeLine0('Interpreteur XML MiniPAVI 1.0'));
      montrer(accueil);
    } catch (e) {
      envoyer(e instanceof ErreurXml ? ecranErreur(e.message) : clearScreen() + writeLine0(TEXTES.erreur));
      courant = null;
    }
    annoncer();
  }

  function deconnecter() {
    connecte = false;
    courant = null;
    file = [];
    terminal.reinitialiser();
    ecran.etat = 'F';
    boite.classList.remove('est-connecte');
    annoncer();
  }

  /** Une touche de fonction : locale (Correction, Annulation) ou envoyée au service. */
  function touche(nom) {
    if (nom === 'connexion') { connecte ? deconnecter() : connecter(); return; }
    if (!connecte || !courant || !service) return;
    const zone = courant.zone;
    if (nom === 'correction') {
      if (!saisie) return;
      saisie = saisie.slice(0, -1);
      envoyer(setPos(zone.x + saisie.length, zone.y) + ' ' + setPos(zone.x + saisie.length, zone.y) + (zone.curseur ? VDT.CURON : ''));
      return;
    }
    if (nom === 'annulation') { armerZone(zone); return; }
    if (!(zone.validation & TOUCHES[nom])) return;          // touche non prévue par la page : la passerelle l'ignore
    try {
      montrer(service.repondre(courant.page, saisie, nom.toUpperCase()));
    } catch (e) {
      envoyer(ecranErreur(e.message));
      courant = null;
    }
  }

  /** Un caractère tapé : écho dans la zone de saisie. */
  function taper(car) {
    if (!connecte || !courant) return;
    const zone = courant.zone;
    if (saisie.length >= zone.l) return;
    envoyer(setPos(zone.x + saisie.length, zone.y) + toG2(car));
    saisie += car;
  }

  /* ---------- Boucle d'affichage ---------- */
  let dernierTexte = '';
  let attenteAnnonce = 0;
  function annoncer() {
    // Version texte de l'écran, une fois la page affichée (lecteurs d'écran, et bloc « texte de l'écran »)
    clearTimeout(attenteAnnonce);
    attenteAnnonce = setTimeout(() => {
      if (file.length) { annoncer(); return; }
      const texte = connecte ? [terminal.ligneZero(), terminal.texte()].filter(Boolean).join('\n') : TEXTES.vide;
      if (texte === dernierTexte) return;
      dernierTexte = texte;
      if (sortieTexte) sortieTexte.textContent = texte;
      // Annonce courte pour les lecteurs d'écran : le titre de la page (et le message de la ligne 0) ;
      // le texte complet se lit dans « Lire le texte de l'écran »
      const resume = texte.split('\n').slice(0, 2).join(' · ');
      canvas.setAttribute('aria-label', `${TEXTES.ecran} : ${resume}`);
      if (annonce) annonce.textContent = resume;
    }, 250);
  }

  function boucle(maintenant) {
    const ecoule = Math.min(250, maintenant - precedent);
    precedent = maintenant;
    if (file.length) {
      const d = debit();
      if (d === Infinity) vider();
      else {
        reste += (d * ecoule) / 1000;
        while (reste >= 1 && file.length) { terminal.recevoir(file.shift()); reste -= 1; }
        if (!file.length) reste = 0;
      }
      if (!file.length) annoncer();
    }
    const phase = {
      clignote: MOINS_DE_MOUVEMENT || Math.floor(maintenant / 500) % 2 === 0,
      curseur: MOINS_DE_MOUVEMENT || Math.floor(maintenant / 400) % 2 === 0,
    };
    ecran.dessiner(phase);
    requestAnimationFrame(boucle);
  }
  requestAnimationFrame(boucle);

  /* ---------- Touches à l'écran et clavier ---------- */
  boite.addEventListener('click', (e) => {
    const b = e.target.closest('[data-touche], [data-car]');
    if (!b) return;
    // Clic à la souris ou au doigt : la touche rend le focus, pour que Entrée tapée ensuite au clavier
    // veuille dire Envoi, et non « appuyer encore sur la dernière touche cliquée »
    if (e.detail > 0) b.blur();
    if (b.dataset.touche) touche(b.dataset.touche);
    else taper(b.dataset.car);
  });

  const RACCOURCIS = {
    Enter: 'envoi', Backspace: 'correction', Delete: 'annulation',
    ArrowRight: 'suite', PageDown: 'suite', ArrowLeft: 'retour', PageUp: 'retour',
    Home: 'sommaire', Escape: 'sommaire', End: 'repetition', F1: 'guide',
  };
  document.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    // Dans un champ, sur un lien ou un bouton, le clavier garde son rôle habituel ;
    // sur une touche du Minitel, seules Entrée et Espace la « cliquent », les autres raccourcis restent actifs.
    if (e.target.closest('input, select, textarea, a, summary, button:not([data-touche]):not([data-car])')) return;
    if (e.target.closest('[data-touche], [data-car]') && (e.key === 'Enter' || e.key === ' ')) return;
    const nom = RACCOURCIS[e.key];
    if (nom) {
      e.preventDefault();
      touche(nom);
    } else if (e.key === '?') {
      e.preventDefault();
      touche('guide');
    } else if (e.key.length === 1 && /[\p{L}\p{N} *#.,'-]/u.test(e.key)) {
      if (!connecte && e.key === ' ') return;
      e.preventDefault();
      taper(e.key);
    }
  });

  /* ---------- Plein écran (pratique sur téléphone, à l'horizontale) ---------- */
  const pleinEcran = document.querySelector('[data-minitel-plein-ecran]');
  if (pleinEcran && document.fullscreenEnabled) {
    pleinEcran.hidden = false;
    pleinEcran.addEventListener('click', () => {
      if (document.fullscreenElement) document.exitFullscreen();
      else boite.requestFullscreen().catch(() => { /* refusé par le navigateur : on reste comme on est */ });
    });
    document.addEventListener('fullscreenchange', () => pleinEcran.setAttribute('aria-pressed', String(Boolean(document.fullscreenElement))));
  }

  /* ---------- Démarrage : le Minitel compose le 3615 TIERS ---------- */
  ecran.etat = 'F';
  annoncer();
  setTimeout(connecter, MOINS_DE_MOUVEMENT ? 0 : 700);

  window.minitel3615 = {
    Service, Terminal, toG2,
    /** Octets vidéotex envoyés pour une page (tests). */
    videotex: async (nom) => septBits(new Service(await chargerXml()).afficher(nom).vdt),
    etat: () => ({ connecte, page: courant?.page ?? null, saisie, file: file.length, texte: terminal.texte(), ligneZero: terminal.ligneZero() }),
    touche, taper, vider,
  };
})();
