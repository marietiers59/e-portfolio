/* video-partage.js — bouton Partager sous la vidéo du CV (#356)
   Copie dans le presse-papier le lien de la page « vidéo seule » (la vidéo, seule dans l'onglet, avec un
   bouton qui ramène au site). Le triangle déplie des options, comme sur YouTube : démarrer à un moment précis.
   Sans vidéo dans la page (tournage en préparation), rien ne s'affiche. */
(() => {
  'use strict';
  const video = document.querySelector('.video-cadre video');
  if (!video) return;
  const anglais = document.documentElement.lang.startsWith('en');
  const t = (fr, en) => (anglais ? en : fr);
  const lienBase = new URL(anglais ? 'video-cv-alone.html' : 'cv-video-seule.html', location.href);
  const format = (s) => { s = Math.max(0, Math.floor(s)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, r = s % 60;
    return (h ? `${h}:${String(m).padStart(2, '0')}` : `${m}`) + `:${String(r).padStart(2, '0')}`; };
  const lire = (texte) => {
    const v = String(texte).trim();
    if (/^\d+$/.test(v)) return Number(v);
    if (/^\d+(:\d{1,2}){1,2}$/.test(v)) return v.split(':').reduce((s, n) => s * 60 + Number(n), 0);
    return NaN;
  };

  const bloc = document.createElement('div');
  bloc.className = 'video-partage';
  bloc.innerHTML = `<div class="video-partage-groupe">
      <button class="video-partage-copier" type="button"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1"/></svg>${t('Partager le lien', 'Share the link')}</button>
      <button class="video-partage-plus" type="button" aria-expanded="false" aria-controls="video-partage-options" aria-label="${t('Options de partage', 'Sharing options')}"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 9h12l-6 7z"/></svg></button>
    </div>
    <div class="video-partage-options" id="video-partage-options" hidden>
      <label><input class="video-partage-debut" type="checkbox"> ${t('Démarrer à', 'Start at')}</label>
      <input class="video-partage-temps" type="text" value="0:00" inputmode="numeric" size="7" aria-label="${t('Moment de départ, en minutes et secondes', 'Start time, in minutes and seconds')}">
    </div>
    <p class="video-partage-message" role="status" aria-live="polite"></p>`;
  (video.closest('.video-cadre') || video).after(bloc);

  const plus = bloc.querySelector('.video-partage-plus');
  const options = bloc.querySelector('.video-partage-options');
  const debut = bloc.querySelector('.video-partage-debut');
  const temps = bloc.querySelector('.video-partage-temps');
  const message = bloc.querySelector('.video-partage-message');
  plus.addEventListener('click', () => {
    const ouvrir = options.hidden;
    options.hidden = !ouvrir;
    plus.setAttribute('aria-expanded', String(ouvrir));
    if (ouvrir && !debut.checked) temps.value = format(video.currentTime || 0);   // comme YouTube : là où on en est
  });
  temps.addEventListener('input', () => { debut.checked = true; });

  function lien() {
    const u = new URL(lienBase);
    if (!options.hidden && debut.checked) {
      const s = lire(temps.value);
      if (Number.isFinite(s) && s > 0) u.searchParams.set('t', String(s));
    }
    return u.href;
  }
  async function copier(texte) {
    try { await navigator.clipboard.writeText(texte); return true; } catch { /* repli ci-dessous */ }
    const zone = document.createElement('textarea');
    zone.value = texte; zone.setAttribute('readonly', ''); zone.style.cssText = 'position:fixed;opacity:0';
    document.body.append(zone); zone.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    zone.remove();
    return ok;
  }
  let effacer = 0;
  bloc.querySelector('.video-partage-copier').addEventListener('click', async () => {
    if (debut.checked && !Number.isFinite(lire(temps.value))) { message.textContent = t('Moment de départ à écrire ainsi : 1:30', 'Write the start time like this: 1:30'); return; }
    const adresse = lien();
    const ok = await copier(adresse);
    message.textContent = ok ? t('Lien copié dans le presse-papier.', 'Link copied to the clipboard.') : adresse;
    bloc.dataset.lien = adresse;
    clearTimeout(effacer);
    effacer = setTimeout(() => { message.textContent = ''; }, 5000);
  });
})();
