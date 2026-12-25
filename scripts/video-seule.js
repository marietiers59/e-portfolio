/* video-seule.js — page « vidéo seule » (#356) : démarrage à la seconde demandée (?t=90, ?t=1m30s, #t=90),
   pas de clic droit ni de glisser sur la vidéo, message d'attente tant que le fichier n'est pas en ligne. */
(() => {
  'use strict';
  const video = document.querySelector('.vs-video');
  if (!video) return;
  /** « 90 », « 1:30 », « 1m30s », « 1h2m3s » → secondes. */
  function secondes(texte) {
    if (!texte) return 0;
    const t = String(texte).trim();
    if (/^\d+(\.\d+)?$/.test(t)) return Number(t);
    if (/^\d+(:\d{1,2}){1,2}$/.test(t)) return t.split(':').reduce((s, n) => s * 60 + Number(n), 0);
    const m = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/.exec(t);
    return m ? (Number(m[1] || 0) * 3600 + Number(m[2] || 0) * 60 + Number(m[3] || 0)) : 0;
  }
  const depart = secondes(new URLSearchParams(location.search).get('t') || new URLSearchParams(location.hash.slice(1)).get('t'));
  if (depart > 0) {
    const poser = () => { video.currentTime = Math.min(depart, Math.max(0, (video.duration || depart) - 0.5)); };
    if (video.readyState >= 1) poser(); else video.addEventListener('loadedmetadata', poser, { once: true });
  }
  const bloquer = (e) => { if (e.target.closest('[data-protege]')) e.preventDefault(); };
  document.addEventListener('contextmenu', bloquer, true);
  document.addEventListener('dragstart', bloquer, true);
  const source = video.querySelector('source');
  (source || video).addEventListener('error', () => {
    document.querySelector('.vs-attente').hidden = false;
    video.removeAttribute('controls');
  });
})();
