"""Réunit les meubles rendus en deux plans par salle (la mémoire graphique est comptée), les détoure, les convertit en WebP
et écrit leurs places. python exporter.py <dossier des rendus> <medias/univers/salles> [scripts/univers.js]"""
import sys, os, glob, math
from PIL import Image, ImageStat, ImageChops, ImageFilter
src, dst = sys.argv[1:3]; JS = sys.argv[3] if len(sys.argv) > 3 else None
PPM, M, PL, H = 230, .5, math.radians(10), 2.6                        # comme dans lib.rendre ; H : hauteur d'un étage, en mètres
RECUL = {'piste': .12, 'jeux': .1, 'cabinet': .13}                                 # mètres : salles vues de la gauche, meuble d'appoint écarté de la porte
COUPE = 2.4                                                            # téléphone : au-delà, c'est la porte
GRENIER = {'gauche': (['planning', 'espalier', 'ballon', 'velo'], 'pc'), 'droite': (['halteres', 'banc', 'poids', 'panier', 'bouton'], 'pc'),
           # sous la pente étroite du téléphone, quatre objets à part : [x, échelle]
           'planning': (['planning'], (-.365, .62)), 'ballon': (['ballon'], (-.44, .7)), 'panier': (['panier'], (.2, .8)), 'bouton': (['bouton'], (.37, .8))}
def eclaircir(im, papier=None):
    """Derrière un meuble posé contre le mur, l'image calculée est noire : vu de biais, ce noir dépasserait.
    On y remet la teinte du mur, prise sur la même rangée (ou le papier peint), un peu ombrée."""
    noir = im.convert('L').point(lambda v: 255 if v < 48 else 0).filter(ImageFilter.MinFilter(15)).filter(ImageFilter.MaxFilter(15))
    if not noir.getbbox(): return im
    zone = noir.filter(ImageFilter.MaxFilter(41)).filter(ImageFilter.GaussianBlur(6))
    if papier: fond = papier
    else:                                                              # médiane de chaque rangée, hors du noir
        px, n, fond = im.load(), noir.load(), Image.new('RGB', (1, im.height))
        for y in range(im.height):
            r = [px[x, y] for x in range(0, im.width, 3) if not n[x, y]] or [(128, 128, 128)]
            fond.putpixel((0, y), tuple(sorted(c)[len(r) // 2] for c in zip(*r)))
        fond = fond.resize(im.size)
    return Image.composite(ImageChops.lighter(im, fond.point(lambda v: int(v * .8))), im, zone)
PAPIER = {'jeux': os.path.join(os.path.dirname(os.path.abspath(src)), 'tex/gouttelettes.png')}      # papiers peints, tirés de textures.py
os.makedirs(dst, exist_ok=True); groupes = {}; P = {}
for f in sorted(glob.glob(src + '/*.png')):
    salle, part = os.path.basename(f)[:-4].split('-'); im = Image.open(f)
    if part == 'mur':
        im = im.convert('RGB'); papier = PAPIER.get(salle)
        if papier:                                                     # papier peint à fond blanc pur : la lumière chaude est neutralisée, les ombres des meubles restent
            im = Image.merge('RGB', [c.point(lambda v, m=ImageStat.Stat(c).median[0]: min(255, round(v * 257 / m))) for c in im.split()])
            feuille = Image.open(papier).convert('RGB'); k = feuille.width / 4.94; x0, y1 = (4.94 - H * 5 / 3) / 2 * k, feuille.height - .1 * k      # la partie visible du papier
            im = eclaircir(im, feuille.crop((int(x0), int(y1 - H * k), int(x0 + H * 5 / 3 * k), int(y1))).resize(im.size, Image.LANCZOS))
        else: im = eclaircir(im)
        im.save(f'{dst}/{salle}-mur.webp', quality=86 if papier else 80, method=6)
        if papier: Image.open(papier).convert('RGB').crop((0, 0, 851, 1196)).resize((426, 598), Image.LANCZOS).save(f'{dst}/{salle}-cote.webp', quality=84, method=6); continue
        im.crop((int(im.width * .8), 0, int(im.width * .985), im.height)).resize((240, 400), Image.LANCZOS).save(f'{dst}/{salle}-cote.webp', quality=78, method=6)
    elif part == 'sol':                                                # sous les meubles, pas de noir : l'ombre reste douce
        im = im.convert('RGB'); med = ImageStat.Stat(im).median; im = ImageChops.lighter(im, Image.new('RGB', im.size, tuple(int(v * .5) for v in med)))
        im.resize((im.width * 3 // 4, im.height * 3 // 4), Image.LANCZOS).save(f'{dst}/{salle}-sol.webp', quality=78, method=6)
    else: groupes.setdefault(salle, {})[part] = im.convert('RGBA')
def pied(im, haut): bb = im.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox(); return bb, (-(im.height / 2 - bb[3]) / PPM - haut / 2 * math.cos(PL)) / math.sin(PL)   # du pied avant, la profondeur
for salle, g in groupes.items():
    gr = salle == 'grenier'; haut = 2.9 if gr else H; larg = 10.4 if gr else H * 5 / 3; prof = 1.5 if gr else 1.85
    plans = GRENIER if gr else {'fond': (['fond', 'appoint'], 0), 'avant': ([p for p in g if p not in ('fond', 'appoint')], 0)}
    for nom, (parts, ou) in plans.items():
        parts = sorted((p for p in parts if p in g), key=lambda p: pied(g[p], haut)[1])          # du fond vers l'avant
        im = Image.new('RGBA', g[parts[0]].size)
        bas = pied(g['fond'], haut)[0][3] if nom == 'fond' else None                                      # contre le mur : tous les pieds sur la même ligne
        for p in parts: im.alpha_composite(ImageChops.offset(g[p], -int(RECUL.get(salle, 0) * PPM) if p == 'appoint' else 0, bas - pied(g[p], haut)[0][3]) if bas else g[p])
        (x0, y0, x1, y1), d = pied(im, haut); im.crop((x0, y0, x1, y1)).save(f'{dst}/{salle}-{nom}.webp', quality=84, method=6, alpha_quality=90)
        z = min(.96, max(.03, 1 - (1 if ou == 'pc' else 1.25 if gr else d) / prof))
        x = x0 / PPM - M - (larg / 2 if gr else 0); h = (y1 - y0) / PPM / H; tel = 1                       # tel : 1 = pareil sur téléphone
        if nom == 'fond' and 'appoint' in parts: tel = round((COUPE - {'piste': .03, 'bibliotheque': .07, 'cabinet': .21}.get(salle, RECUL.get(salle, 0)) - x) * PPM / (x1 - x0), 4)              # part de l'image gardée
        if ou == 'pc': tel = 0
        elif ou: x, h = ou[0] * H, h * ou[1]; tel = -1                                                    # téléphone seulement
        P.setdefault(salle, []).append((nom, round(x / H, 4), round(h, 4), f'{x1 - x0} / {y1 - y0}', round(z, 3), tel)); print(salle, P[salle][-1])
if JS:
    def js(v): return f"'{v}'" if isinstance(v, str) else f'{v:g}'
    t = '  const MOBILIER = {\n' + ''.join(f"    {s}: [{', '.join('[' + ', '.join(map(js, p)) + ']' for p in ps)}],\n" for s, ps in P.items()) + '  };\n'
    s = open(JS, encoding='utf-8').read(); a, b = s.index('  // <mobilier>\n') + len('  // <mobilier>\n'), s.index('  // </mobilier>'); open(JS, 'w', encoding='utf-8').write(s[:a] + t + s[b:])
