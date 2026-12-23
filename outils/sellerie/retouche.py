"""Retouche des photos de chevaux de la sellerie (#303), avec une grande fidélité aux originaux :
légère rotation, recadrage, blancs et niveaux corrigés en partie, débruitage léger, 1600 px sur le grand
côté (Lanczos, sans invention de détails), netteté douce ; plus une vignette de 560 px.
Les originaux restent hors du dépôt :
    python3 outils/sellerie/retouche.py <dossier des originaux> medias/univers/sellerie
"""
import sys
import numpy as np, cv2
from PIL import Image, ImageFilter, ImageEnhance

ORIGINAUX, SORTIE = (sys.argv[1:3] + ['.', '.'])[:2]

# Recadrages vérifiés (#303) : aucun bout d'animal coupé, ni oreille, ni sabot, ni crin.
# nom : (rotation en degrés (+ = sens antihoraire), recadrage (g, h, d, b) en px de l'original,
#        correction des blancs (part), niveaux (part), saturation, débruitage)
REGLAGES = {
  'arabe-trot.png':     (-1.5, (60, 28, 1840, 1076), 0.7, 0.5, 1.05, 0),
  'shetland.png':       (0,    (40, 50, 1721, 1094), 0.6, 0.7, 1.10, 4),
  'reitpony-calin.jpg': (0,    (0, 0, 1527, 1836), 0.5, 0.6, 1.05, 3),
  'arabe-calin.jpg':    (0,    (0, 0, 720, 945), 0.0, 0.3, 1.03, 2),
  'reitpony-galop.jpg': (0,    (230, 70, 1830, 1060), 0.4, 0.5, 1.04, 0),
}
NOMS = {'arabe-trot.png': 'arabe-trot', 'shetland.png': 'shetland', 'reitpony-calin.jpg': 'reitpony-calin',
        'arabe-calin.jpg': 'arabe-calin', 'reitpony-galop.jpg': 'reitpony-galop'}

for src, (rot, box, wb, niv, sat, debruit) in REGLAGES.items():
    im = Image.open(f'{ORIGINAUX}/{src}').convert('RGB')
    if rot:
        im = im.rotate(rot, resample=Image.BICUBIC, expand=False)
    im = im.crop(box)
    a = np.asarray(im).astype(np.float32)
    # débruitage léger (photos compressées ou image de vidéo)
    if debruit:
        a = cv2.fastNlMeansDenoisingColored(a.astype(np.uint8), None, debruit, debruit, 7, 21).astype(np.float32)
    L = a.mean(2)
    # blancs : gains par canal d'après les 2 % de pixels les plus clairs, appliqués en partie
    hi = a[L > np.percentile(L, 98)].mean(0)
    gains = 1 + wb * (hi.mean() / hi - 1)
    a = a * gains
    # niveaux : même étirement sur les trois canaux (la teinte ne bouge pas), appliqué en partie
    L = a.mean(2)
    lo, top = np.percentile(L, 0.8), np.percentile(L, 99.7)
    etire = (a - lo) * (248 - 6) / max(1, top - lo) + 6
    a = a + niv * (etire - a)
    im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
    im = ImageEnhance.Color(im).enhance(sat)
    # taille : 1600 px sur le grand côté (Lanczos) ; netteté douce
    k = 1600 / max(im.size)
    im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    im = im.filter(ImageFilter.UnsharpMask(radius=1.2, percent=55 if k > 1 else 35, threshold=3))
    nom = NOMS[src]
    im.save(f'{SORTIE}/{nom}.webp', quality=86, method=6)
    v = im.copy(); v.thumbnail((560, 560), Image.LANCZOS)
    v.save(f'{SORTIE}/{nom}-vignette.webp', quality=82, method=6)
    print(nom, im.size, f'agrandie ×{k:.2f}' if k > 1 else f'réduite ×{k:.2f}', 'gains', gains.round(3))
