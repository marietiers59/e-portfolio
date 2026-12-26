"""Image de la sellerie (#303, #317) : mur de planches, trois portes de box coupées en deux dans la hauteur
(vantail du haut, vantail du bas, loquets à barre), et sur chacune la plaque et les photos de son cheval.
Tout dans la zone centrale x 200-1400 (la pièce, en 4:3, n'en montre que le milieu).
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
    base = np.array([146, 104, 66], np.float32) * rng.uniform(0.86, 1.1)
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

# Trois portes de box (#317), centrées sur x = 412, 800, 1188 : Chipie, Uno, Lily. Chambranles compris, elles font
# 344 de large : une marge de 44 du même bois que le mur reste visible de part et d'autre de chacune.
PORTE_L, HAUT, COUPE, BAS = 320, 66, 478, 900
def porte(cx, graine):
    r = np.random.default_rng(graine)
    x0, x1 = cx - PORTE_L // 2, cx + PORTE_L // 2
    # bois de la porte : planches verticales plus claires et plus étroites que le mur
    l_tot, y_tot = x1 - x0, BAS - HAUT
    bois = np.zeros((y_tot, l_tot, 3), np.float32)
    x = 0
    while x < l_tot:
        l = int(r.integers(52, 64))
        base = np.array([150, 104, 62], np.float32) * r.uniform(0.9, 1.08)
        fib = cv2.resize(r.normal(0, 1, (y_tot // 3, max(2, l // 2))).astype(np.float32), (l, y_tot), interpolation=cv2.INTER_LINEAR)
        bande = base[None, None, :] * (1 + 0.045 * fib[..., None])
        bois[:, x:x + l] = bande[:, :min(l, l_tot - x)]
        bois[:, x:x + 2] *= 0.5
        x += l
    Y = np.arange(y_tot)[:, None, None]
    bois *= (1.06 - 0.16 * Y / y_tot)
    img = Image.fromarray(np.clip(bois, 0, 255).astype(np.uint8)).convert('RGBA')
    d = ImageDraw.Draw(img)
    cadre_c, ferr = (98, 64, 36), (30, 28, 27)
    for (ya, yb) in ((0, COUPE - HAUT), (COUPE - HAUT, y_tot)):
        # cadre de chaque vantail (montants et traverses), écharpe en biais, ombre sous la traverse haute
        d.rectangle([0, ya, l_tot - 1, ya + 26], fill=cadre_c); d.rectangle([0, yb - 26, l_tot - 1, yb - 1], fill=cadre_c)
        d.rectangle([0, ya, 24, yb - 1], fill=cadre_c); d.rectangle([l_tot - 25, ya, l_tot - 1, yb - 1], fill=cadre_c)
        d.line([24, yb - 30, l_tot - 26, ya + 30], fill=cadre_c, width=26)
        d.rectangle([24, ya + 26, l_tot - 26, ya + 31], fill=(60, 38, 22, 150))
        d.line([0, ya, l_tot - 1, ya], fill=(176, 130, 84), width=2)                     # arête éclairée
        # pentures (gonds à gauche) et loquet à barre (à droite)
        for yh in (ya + 13, yb - 13):
            d.rounded_rectangle([-6, yh - 7, 120, yh + 7], 6, fill=ferr); d.ellipse([110, yh - 9, 128, yh + 9], fill=ferr)
            for vx in (20, 60, 100): d.ellipse([vx - 3, yh - 3, vx + 3, yh + 3], fill=(96, 92, 88))
        ym = (ya + yb) // 2
        d.rounded_rectangle([l_tot - 96, ym - 14, l_tot - 40, ym + 14], 4, fill=ferr)                 # platine du verrou
        d.rounded_rectangle([l_tot - 110, ym - 6, l_tot + 4, ym + 6], 5, fill=(58, 56, 54))            # la barre, qui entre dans la gâche
        d.line([l_tot - 104, ym - 5, l_tot - 6, ym - 5], fill=(120, 118, 114), width=2)
        d.rounded_rectangle([l_tot - 82, ym - 30, l_tot - 72, ym - 6], 4, fill=(58, 56, 54))           # la poignée de la barre
    d.rectangle([0, COUPE - HAUT - 4, l_tot - 1, COUPE - HAUT + 2], fill=(24, 14, 8))                   # jour entre les vantaux
    d.rectangle([-2, COUPE - HAUT + 2, l_tot + 2, COUPE - HAUT + 12], fill=(170, 122, 76))              # rebord du vantail du bas
    # chambranle et ombre portée de la porte sur le mur
    o = Image.new('RGBA', (l_tot + 24, y_tot + 10), (0, 0, 0, 0)); ImageDraw.Draw(o).rectangle([10, 6, l_tot + 14, y_tot + 10], fill=(0, 0, 0, 55))
    fond.alpha_composite(o.filter(ImageFilter.GaussianBlur(5)), (x0 - 4, HAUT - 2))
    dd = ImageDraw.Draw(fond)
    dd.rectangle([x0 - 12, HAUT - 16, x1 + 12, BAS], fill=(58, 37, 22)); dd.rectangle([x0 - 12, HAUT - 16, x1 + 12, HAUT - 12], fill=(120, 84, 50))
    for gx in (x1 + 2, x1 + 14):                                                                         # gâches du verrou
        pass
    fond.alpha_composite(img, (x0, HAUT))
    for ym in ((HAUT + COUPE) // 2, (COUPE + BAS) // 2):
        dd.rounded_rectangle([x1 - 2, ym - 10, x1 + 10, ym + 10], 3, fill=(30, 28, 27))
for cx, g in ((412, 11), (800, 12), (1188, 13)):
    porte(cx, g)

# Sur chaque porte (#317) : une photo sur le vantail du haut, la plaque de box en haut du vantail du bas,
# puis la seconde photo (pur-sang arabe à gauche, shetland au centre, Deutsches Reitpony à droite). Sur
# téléphone, le plafond cache le haut du mur : les plaques restent bien visibles plus bas.
# (photo, largeur de l'image, angle, centre x, centre y)
PLACES = [('arabe-trot', 232, 1.4, 412, 290), ('arabe-calin', 150, -1.2, 412, 738),
          ('shetland', 232, -1.0, 800, 290),
          ('reitpony-galop', 232, -1.3, 1188, 290), ('reitpony-calin', 156, 1.2, 1188, 738)]
for nom, l, a, cx, cy in PLACES:
    c, o = cadre(nom, l, a)
    fond.alpha_composite(o, (cx - c.width // 2 + 7, cy - c.height // 2 + 10))
    fond.alpha_composite(c, (cx - c.width // 2, cy - c.height // 2))
    d = ImageDraw.Draw(fond)                         # le clou qui le tient
    d.ellipse([cx - 5, cy - c.height // 2 - 4, cx + 5, cy - c.height // 2 + 6], fill=(150, 146, 140), outline=(60, 58, 55))
plaque('Chipie', 'Volka de Venoy', 412, 556)
plaque('Uno', 'Uno d’Argent', 800, 556)
plaque('Lily', 'Liberty Lily', 1188, 556)

# Objets des bulles 2 et 3 (#319), sur le vantail du bas de la porte d'Uno : les flots de classement à un
# clou (bulle 2, vers x 728), la bombe à un crochet et les bottes au pied de la porte (bulle 3, vers x 872).
# Dessinés trois fois plus grands puis réduits, pour des bords lisses.
import math
K = 3
calque = Image.new('RGBA', (W * K, H * K), (0, 0, 0, 0))
dc = ImageDraw.Draw(calque)
def P(*v): return [round(x * K) for x in v]
def flot(cx, cy, r, couleur, sombre, rang):
    for q, dx in ((-1, -0.42), (1, 0.42)):                     # deux flammes, coupées en V
        x0 = cx + dx * r
        dc.polygon(P(x0 - 0.3 * r, cy + 0.2 * r, x0 + 0.3 * r, cy + 0.2 * r, x0 + 0.36 * r + q * 0.1 * r, cy + 2.3 * r,
                     x0 + q * 0.06 * r, cy + 2.0 * r, x0 - 0.36 * r + q * 0.1 * r, cy + 2.3 * r), fill=sombre)
        dc.line(P(x0, cy + 0.3 * r, x0 + q * 0.06 * r, cy + 2.0 * r), fill=couleur, width=K * 3)
    n = 22                                                      # couronne plissée
    for k in range(n):
        a0, a1 = 2 * math.pi * k / n, 2 * math.pi * (k + 1) / n
        dc.polygon(P(cx, cy, cx + r * math.cos(a0), cy + r * math.sin(a0), cx + r * math.cos(a1), cy + r * math.sin(a1)),
                   fill=couleur if k % 2 else sombre)
    dc.ellipse(P(cx - 0.62 * r, cy - 0.62 * r, cx + 0.62 * r, cy + 0.62 * r), fill=(238, 214, 140), outline=(150, 116, 50), width=K * 2)
    f = ImageFont.truetype(POLICE, int(0.62 * r * K))
    dc.text((cx * K, cy * K), str(rang), font=f, anchor='mm', fill=(96, 68, 24))
dc.ellipse(P(722, 628, 732, 638), fill=(150, 146, 140), outline=(60, 58, 55))        # le clou
dc.line(P(727, 634, 706, 668), fill=(200, 40, 40), width=K * 2); dc.line(P(727, 634, 748, 698), fill=(30, 70, 170), width=K * 2)
dc.line(P(727, 634, 712, 744), fill=(220, 180, 30), width=K * 2)
flot(748, 712, 30, (40, 86, 196), (24, 54, 140), 1)
flot(706, 680, 27, (214, 48, 46), (150, 28, 30), 2)
flot(712, 756, 25, (236, 196, 46), (184, 146, 22), 3)
# la bombe, pendue à un crochet par sa jugulaire : la mentonnière la fait pendre à l'envers, la calotte de
# velours noir en bas, l'ouverture (doublure) en haut, la visière qui pointe vers le haut
hx = 858
dc.arc(P(hx - 8, 618, hx + 8, 634), 180, 360, fill=(40, 38, 36), width=K * 3); dc.line(P(hx + 8, 626, hx + 8, 640), fill=(40, 38, 36), width=K * 3)
dc.line(P(hx + 8, 638, hx - 36, 690), fill=(54, 40, 30), width=K * 3); dc.line(P(hx + 8, 638, hx + 40, 690), fill=(54, 40, 30), width=K * 3)   # jugulaire
dc.line(P(hx - 36, 690, hx - 20, 700), fill=(54, 40, 30), width=K * 3); dc.line(P(hx + 40, 690, hx + 24, 700), fill=(54, 40, 30), width=K * 3)
dc.pieslice(P(hx - 46, 648, hx + 46, 748), 0, 180, fill=(26, 26, 30))                          # calotte, en bas
dc.ellipse(P(hx - 46, 690, hx + 46, 708), fill=(60, 44, 34))                                   # l'ouverture : doublure
dc.ellipse(P(hx - 38, 693, hx + 38, 705), fill=(36, 26, 20))
dc.ellipse(P(hx - 26, 716, hx - 4, 730), fill=(74, 74, 84))                                    # reflet du velours
dc.polygon(P(hx - 34, 700, hx - 46, 694, hx - 70, 668, hx - 62, 664, hx - 40, 690), fill=(14, 14, 16))   # visière, vers le haut, côté gauche (loin du verrou)
dc.ellipse(P(hx - 4, 740, hx + 4, 748), fill=(44, 44, 50))                                     # bouton, au fond
# les bottes d'équitation, posées au pied de la porte : tige haute, cheville, pied, talon
for bx, decale in ((822, 0), (870, 6)):
    tige = [(bx, 778 + decale), (bx + 36, 778 + decale), (bx + 33, 846), (bx + 31, 860), (bx + 66, 866), (bx + 72, 878),
            (bx + 66, 888), (bx + 12, 888), (bx + 2, 884), (bx + 2, 846)]
    dc.polygon([(round(x * K), round(y * K)) for x, y in tige], fill=(22, 20, 20))
    dc.rectangle(P(bx + 2, 884, bx + 20, 894), fill=(44, 32, 24))                               # talon
    dc.ellipse(P(bx - 1, 774 + decale, bx + 37, 784 + decale), fill=(34, 30, 30))               # ouverture de la tige
    dc.line(P(bx + 9, 786 + decale, bx + 8, 852), fill=(86, 86, 92), width=K * 3)                # reflet du cuir
    dc.line(P(bx + 40, 870, bx + 62, 872), fill=(76, 76, 82), width=K * 2)
petit = calque.resize((W, H), Image.LANCZOS)
ombre = Image.new('RGBA', (W, H), (0, 0, 0, 0)); ombre.putalpha(petit.getchannel('A').point(lambda v: int(v * 0.5)))
fond.alpha_composite(ombre.filter(ImageFilter.GaussianBlur(5)), (5, 7))
fond.alpha_composite(petit)
fond.convert('RGB').save(SORTIE, quality=86, method=6)
print('ok')
