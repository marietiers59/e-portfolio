"""Papier peint du mur grenade de la salle commune (Mon univers) : bandes satinées ton sur ton.

Écrit medias/univers/bandes-satinees.webp, un carreau raccordable, transparent, posé sur la couleur du mur :
bandes satinées à peine plus claires, bandes mates à peine plus sombres, grain de papier intissé.
Contraste volontairement faible. Usage : python3 outils/chalet/murs.py [contraste] [fichier]
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image

N = 512                                        # côté du carreau, en pixels ; douze bandes
CONTRASTE = float(sys.argv[1]) if len(sys.argv) > 1 else 0.032
SORTIE = Path(sys.argv[2]) if len(sys.argv) > 2 else Path(__file__).parents[2] / 'medias/univers/bandes-satinees.webp'
hasard = np.random.default_rng(5)
fx = np.fft.fftfreq(N)[None, :] * N
fy = np.fft.fftfreq(N)[:, None] * N


def bruit(sx, sy):
    """Bruit raccordable, de longueurs caractéristiques sx et sy en pixels."""
    n = np.fft.ifft2(np.fft.fft2(hasard.normal(size=(N, N))) * np.exp(-((fx * sx) ** 2 + (fy * sy) ** 2) / N ** 2 * 4)).real
    return n / n.std()


x = np.mgrid[0:N, 0:N][1]
bandes = np.clip(np.sin(2 * np.pi * x * 6 / N) * 6, -1, 1)
s = bandes * 0.75 + bruit(1, 1) * 0.22 + bruit(0.9, 27) * 0.18
image = np.zeros((N, N, 4), np.uint8)
image[..., :3] = np.where(s > 0, 255, 0)[..., None]     # clair : satin ; sombre : mat
image[..., 3] = np.round(np.clip(np.abs(s) * CONTRASTE, 0, 0.6) * 255)
Image.fromarray(image).save(SORTIE, quality=60, alpha_quality=90, method=6)
