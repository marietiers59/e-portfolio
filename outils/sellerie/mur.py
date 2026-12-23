"""Image de la sellerie (#303) : mur de planches et les cinq photos retouchées, encadrées et accrochées,
dans la zone centrale (la pièce, en 4:3 sur téléphone, n'en montre que le milieu).
    python3 outils/sellerie/mur.py medias/univers/sellerie medias/univers/sellerie.webp
"""
import sys
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFilter
PHOTOS, SORTIE = (sys.argv[1:3] + ['.', 'sellerie.webp'])[:2]
W, H = 1600, 900
rng = np.random.default_rng(7)
# mur de planches verticales : veinage étiré, teintes un peu différentes d'une planche à l'autre
mur = np.zeros((H, W, 3), np.float32)
x = 0
while x < W:
    l = int(rng.integers(84, 112))
    base = np.array([112, 74, 44], np.float32) * rng.uniform(0.86, 1.1)
    bruit = cv2.resize(rng.normal(0, 1, (H // 40, max(2, l // 6))).astype(np.float32), (l, H), interpolation=cv2.INTER_CUBIC)
    fibres = cv2.resize(rng.normal(0, 1, (H // 3, max(2, l // 2))).astype(np.float32), (l, H), interpolation=cv2.INTER_LINEAR)
    bande = base[None, None, :] * (1 + 0.07 * bruit[..., None] + 0.035 * fibres[..., None])
    xx = np.linspace(-1, 1, l)[None, :, None]
    bande *= (1 - 0.1 * xx ** 6)                      # bords de planche un peu plus sombres
    mur[:, x:x + l] = bande[:, :min(l, W - x)]
    mur[:, x:x + 2] *= 0.45                           # joint
    # nœud de temps en temps
    if rng.random() < 0.5:
        cy, cx = int(rng.integers(80, H - 80)), x + l // 2
        Y, X = np.ogrid[:H, x:min(x + l, W)]
        d = ((Y - cy) / 16.0) ** 2 + ((X - cx) / 9.0) ** 2
        mur[:, x:min(x + l, W)] *= (1 - 0.35 * np.exp(-d))[..., None]
    x += l
# lumière douce venue d'en haut à gauche
Y, X = np.mgrid[:H, :W]
mur *= (1.08 - 0.22 * (Y / H) - 0.08 * (X / W))[..., None]
fond = Image.fromarray(np.clip(mur, 0, 255).astype(np.uint8)).convert('RGBA')

def cadre(nom, largeur, angle):
    ph = Image.open(f'{PHOTOS}/{nom}.webp').convert('RGB')
    k = largeur / ph.width
    ph = ph.resize((largeur, round(ph.height * k)), Image.LANCZOS)
    passe, bois = 12, 9
    c = Image.new('RGB', (ph.width + 2 * (passe + bois), ph.height + 2 * (passe + bois)), (52, 33, 20))
    d = ImageDraw.Draw(c)
    d.rectangle([bois, bois, c.width - bois - 1, c.height - bois - 1], fill=(244, 239, 228))   # passe-partout
    d.rectangle([0, 0, c.width - 1, 2], fill=(92, 62, 38)); d.rectangle([0, 0, 2, c.height - 1], fill=(92, 62, 38))   # arêtes éclairées
    c.paste(ph, (bois + passe, bois + passe))
    c = c.convert('RGBA').rotate(angle, resample=Image.BICUBIC, expand=True)
    ombre = Image.new('RGBA', c.size, (0, 0, 0, 0))
    ombre.putalpha(c.getchannel('A').point(lambda a: int(a * 0.55)))
    return c, ombre.filter(ImageFilter.GaussianBlur(7))

from PIL import ImageFont
POLICE = '/usr/share/fonts/truetype/dejavu/DejaVuSerifCondensed-Bold.ttf'

def plaque(nom, officiel, cx, cy):
    """Plaque de box en laiton, vissée : nom d'usage gravé en grand, nom officiel dessous (objet 1)."""
    f, f2 = ImageFont.truetype(POLICE, 30), ImageFont.truetype(POLICE, 17)
    l = int(max(f.getlength(nom), f2.getlength(officiel))) + 64
    h = 70
    a = np.zeros((h, l, 3), np.float32)
    t = np.linspace(0, 1, h)[:, None]
    for c, v in enumerate([205, 168, 92]):
        a[..., c] = v * (1.1 - 0.32 * t) + 6 * np.sin(np.linspace(0, 60, l))[None, :]
    p = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).convert('RGBA')
    d = ImageDraw.Draw(p)
    d.rectangle([0, 0, l - 1, h - 1], outline=(110, 82, 36), width=2)
    for vx in (13, l - 14):                                       # vis
        d.ellipse([vx - 5, h // 2 - 5, vx + 5, h // 2 + 5], fill=(150, 120, 60), outline=(90, 66, 28))
        d.line([vx - 3, h // 2, vx + 3, h // 2], fill=(80, 58, 24), width=1)
    for texte, police, y in ((nom, f, 25), (officiel, f2, 52)):
        d.text((l // 2, y + 1), texte, font=police, anchor='mm', fill=(250, 226, 160))   # reflet de la gravure
        d.text((l // 2, y), texte, font=police, anchor='mm', fill=(70, 48, 18))
    o = Image.new('RGBA', p.size, (0, 0, 0, 0)); o.putalpha(Image.new('L', p.size, 120))
    fond.alpha_composite(o.filter(ImageFilter.GaussianBlur(4)), (cx - l // 2 + 3, cy - h // 2 + 5))
    fond.alpha_composite(p, (cx - l // 2, cy - h // 2))

# Groupé par équidé (#303) : les deux photos de la pur-sang arabe à gauche, le shetland au centre, les
# deux de la Deutsches Reitpony à droite ; une plaque de box sous chaque groupe (#303) : Chipie
# (Volka de Venoy), Uno (Uno d'Argent), Lily (Liberty Lily). Tout dans la zone
# centrale x 210-1390 ; 13 % de marge en haut (sur téléphone, la poutre cache le haut du mur).
# (photo, largeur de l'image, angle, centre x, centre y)
PLACES = [('arabe-trot', 300, 1.6, 378, 268), ('arabe-calin', 190, -1.4, 378, 565),
          ('shetland', 300, -1.2, 800, 330),
          ('reitpony-galop', 300, -1.5, 1222, 268), ('reitpony-calin', 205, 1.3, 1222, 565)]
for nom, l, a, cx, cy in PLACES:
    c, o = cadre(nom, l, a)
    fond.alpha_composite(o, (cx - c.width // 2 + 7, cy - c.height // 2 + 10))
    fond.alpha_composite(c, (cx - c.width // 2, cy - c.height // 2))
    d = ImageDraw.Draw(fond)                         # le clou qui le tient
    d.ellipse([cx - 5, cy - c.height // 2 - 4, cx + 5, cy - c.height // 2 + 6], fill=(150, 146, 140), outline=(60, 58, 55))
plaque('Chipie', 'Volka de Venoy', 378, 772)
plaque('Uno', 'Uno d’Argent', 800, 505)
plaque('Lily', 'Liberty Lily', 1222, 772)
fond.convert('RGB').save(SORTIE, quality=86, method=6)
print('ok')
