"""Fête de la musique (21 juin) : pupitre et partitions, tabouret de bois, violon 4/4 et son archet, pour la salle commune.
python musique.py <medias/univers> [échantillons] — écrit musique.webp"""
import sys, os, math, tempfile
from lib import *
from lib import _rendu, _pose
from PIL import Image, ImageDraw, ImageFilter
PPM, PL, L, HT = 330, 24, 1.9, 1.9                                       # plongée plus forte qu'ailleurs : la salle commune, tout en bas, se voit d'en haut
SORTIE = sys.argv[1]; NS = int(sys.argv[2]) if len(sys.argv) > 2 else 48

def courbe(pts, t):
    """interpolation douce (Catmull-Rom) de points (abscisse, valeur)"""
    i = max(0, min(len(pts) - 2, next((k for k in range(len(pts) - 1) if t <= pts[k + 1][0]), len(pts) - 2)))
    p = [pts[max(0, min(len(pts) - 1, i + k))] for k in (-1, 0, 1, 2)]; u = (t - p[1][0]) / (p[2][0] - p[1][0]); a, b, c, d = (q[1] for q in p)
    return .5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3)
def largeur(t):
    """demi-largeur de la caisse d'un violon entier (35,6 cm) à t mètres du bas : hanche, échancrure à coins vifs, épaule"""
    if t < .132: return courbe([(-.03, .0), (0, .038), (.012, .068), (.04, .094), (.075, .1035), (.11, .097), (.132, .088), (.15, .082)], t)
    if t < .222: return courbe([(.11, .1), (.132, .084), (.142, .064), (.176, .0545), (.21, .06), (.222, .076), (.24, .09)], t)
    return courbe([(.2, .07), (.222, .076), (.25, .0815), (.285, .083), (.32, .073), (.342, .052), (.356, .022), (.37, 0)], t)

def violon(x, d, z, rot):
    n = len(objets); v = uni(21, 82, 38, .22); fonce = uni(14, 70, 17, .3); ebene = uni(20, 14, 9, .32); e = .034
    def nappe(z0, bombe, signe):                                        # table ou fond, voûté
        bm = bmesh.new(); N, M = 90, 16; g = []
        for i in range(N + 1):
            t = .356 * i / N; w = max(.002, largeur(t)) + .0025; b = math.sin(math.pi * min(1, max(0, (t + .01) / .376))) ** .5
            g.append([bm.verts.new((t, (2 * j / M - 1) * w, z0 + signe * bombe * b * (1 - (2 * j / M - 1) ** 2) ** 1.3)) for j in range(M + 1)])
        for i in range(N):
            for j in range(M): bm.faces.new((g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1]))
        me = bpy.data.meshes.new('v'); bm.to_mesh(me); bm.free(); return _pose(me, v, (0, 0, 0), (0, 0, 0), lisse=True)
    nappe(.014 + e, .015, 1); nappe(.014, .012, -1)
    bm = bmesh.new(); bord = [(.356 * i / 90, max(.002, largeur(.356 * i / 90))) for i in range(91)]; bord += [(t, -w) for t, w in reversed(bord)]      # éclisses
    a = [bm.verts.new((t, w, .014)) for t, w in bord]; b = [bm.verts.new((t, w, .014 + e)) for t, w in bord]
    for i in range(len(bord)): j = (i + 1) % len(bord); bm.faces.new((a[i], a[j], b[j], b[i]))
    me = bpy.data.meshes.new('e'); bm.to_mesh(me); bm.free(); _pose(me, uni(19, 78, 31, .28), (0, 0, 0), (0, 0, 0), lisse=False)
    haut = .014 + e
    for s in (-1, 1): tube([(t, -(s * (largeur(t) - .003)), haut + .0012) for t in [.004 + .348 * i / 60 for i in range(61)]], .0011, fonce)           # filets
    boite(.41, 0, .03, .14, .026, .026, uni(24, 62, 44, .35), bis=.01)                                           # manche
    boite(.355, 0, haut + .014, .27, .034, .008, ebene, bis=.003)                                                 # touche
    boite(.515, 0, .032, .075, .026, .024, v, bis=.006); cyl(.562, .017, .044, .021, .034, v, rot=(90, 0, 0)); cyl(.562, .024, .044, .012, .048, v, rot=(90, 0, 0)); cyl(.562, .027, .044, .005, .054, fonce, rot=(90, 0, 0))      # cheviller, volute
    for k, s in enumerate((1, -1, 1, -1)): barre((.492 + k * .015, 0, .047), (.492 + k * .015, s * .045, .05), .0032, ebene); balle(.492 + k * .015, s * .048, .05, .0085, ebene, (1, .8, .55))
    boite(.198, 0, haut + .013, .005, .042, .032, uni(38, 50, 66, .6), bis=.002)                                   # chevalet
    boite(.085, 0, haut + .016, .11, .036, .007, ebene, bis=.003); balle(.045, -.05, haut + .016, .034, ebene, (1, .85, .28))                              # cordier, mentonnière
    for k in range(4): o = (k - 1.5) * .0105; barre((.14, o * .8, haut + .024), (.198, o, haut + .046), .0009, ACIER()); barre((.198, o, haut + .046), (.488, o * .55, haut + .024), .0009, ACIER())
    for s in (-1, 1):                                                   # ouïes
        tube([(.168, s * .052, haut + .0085), (.172, s * .046, haut + .0105), (.18, s * .044, haut + .0115), (.198, s * .038, haut + .013), (.216, s * .031, haut + .0135), (.224, s * .029, haut + .0135), (.227, s * .023, haut + .0145)], .0026, ebene)
        for t, w in ((.168, .052), (.227, .023)): balle(t, s * w, haut + (.0085 if w > .04 else .0145), .0052, ebene, (1, 1, .5))
    centrer(objets[n:], .19, x, d, z, rot, 0, 13)
def archet(x, d, z, rot, pente=0):
    n = len(objets); b = uni(14, 66, 24, .3)
    tube([(0, 0, .024), (.2, 0, .018), (.4, 0, .015), (.6, 0, .02), (.735, 0, .03)], .0042, b); boite(.055, 0, .002, .045, .011, .021, uni(20, 14, 9, .3), bis=.003); cyl(-.004, 0, .024, .005, .016, ACIER(), rot=(0, 90, 0))
    boite(.732, 0, .006, .008, .009, .026, b, bis=.002); boite(.4, 0, .004, .66, .009, .0022, uni(44, 34, 90, .7), bis=0); boite(.105, 0, .019, .06, .0105, .0105, ACIER(), bis=.004)
    centrer(objets[n:], .37, x, d, z, rot, pente)
def centrer(os_, c, x, d, z, rot, pente=0, roulis=0):
    M = Matrix.Translation((x, -d, z)) @ Matrix.Rotation(math.radians(rot), 4, 'Z') @ Matrix.Rotation(math.radians(pente), 4, 'Y') @ Matrix.Rotation(math.radians(roulis), 4, 'X') @ Matrix.Translation((-c, 0, 0)); bpy.context.view_layer.update()
    for o in os_: o.matrix_world = M @ o.matrix_world
def pupitre(x, d):
    b = 'chene'; tour(x, d, .2, [(0, 0), (.03, 0), (.034, .05), (.02, .09), (.02, .4), (.03, .44), (.02, .48), (.017, .82), (0, .82)], b)      # colonne tournée
    for a in (90, 210, 330): c, s = math.cos(math.radians(a)), math.sin(math.radians(a)); tube([(x + c * .02, d + s * .02, .29), (x + c * .13, d + s * .13, .22), (x + c * .2, d + s * .2, .07), (x + c * .25, d + s * .25, .016)], .016, bois(b, 'z'))
    n = len(objets); l, h = .56, .36                                    # tablette ajourée, inclinée
    for s in (-1, 1): boite(s * (l / 2 - .015), 0, 0, .03, .016, h, bois(b, 'z'), bis=.004)
    for k in range(4): boite(0, 0, .0 + k * (h - .035) / 3, l - .05, .014, .035, bois(b, 'x'), bis=.004)
    boite(0, .035, -.014, l, .075, .014, bois(b, 'x'), bis=.004); boite(0, .07, -.004, l, .01, .022, bois(b, 'x'), bis=.003)
    for s, r in ((-1, .8), (1, -.6)): plaque(s * .122, .013, .004, .235, .325, image('partition.png'), rot=(0, r, 0), bombe=lambda u, v, s=s: .003 + .012 * math.sin(math.pi * (u if s > 0 else 1 - u)) ** 2)
    plaque(.02, .0105, .012, .24, .33, uni(42, 30, 88, .9), rot=(0, 4, 0))
    M = Matrix.Translation((x, -d, .98)) @ Matrix.Rotation(math.radians(-20), 4, 'X'); bpy.context.view_layer.update()
    for o in objets[n:]: o.matrix_world = M @ o.matrix_world

def siege(x, d, h, r):
    cyl(x, d, h - .045, r, .045, bois('miel', 'x'), bis=.012)
    for a in (45, 135, 225, 315): c, s = math.cos(math.radians(a)), math.sin(math.radians(a)); barre((x + c * r * .62, d + s * r * .62, h - .04), (x + c * r * .98, d + s * r * .98, 0), .018, bois('miel', 'z'))

def scene(nom, xp, dp, xt, dt):
    neuf(); groupe('musique'); pupitre(xp, dp); h = .5; siege(xt, dt, h, .19)
    violon(xt - .01, dt - .035, h + .012, 12); archet(xt + .03, dt + .125, h, 5)
    eclairer(L, 2.6); pl = math.radians(PL); f = os.path.join(tempfile.mkdtemp(), 'r.png')
    cam = camera((L / 2, -20 * math.cos(pl), .7 + 20 * math.sin(pl)), (90 - PL, 0, 0), max(L, HT)); _rendu(f, cam, L * PPM, HT * PPM, 1, NS)
    im = Image.open(f).convert('RGBA'); y = lambda d, z=0: HT * PPM / 2 - ((z - .7) * math.cos(pl) - d * math.sin(pl)) * PPM
    o = Image.new('L', im.size, 0); dr = ImageDraw.Draw(o)              # ombres au sol, douces
    for x, d, r in ((xp, dp, .27), (xt, dt, .22)): dr.ellipse([(x - r) * PPM, y(d - r), (x + r) * PPM, y(d + r)], fill=95)
    fond = Image.new('RGBA', im.size, (30, 16, 10, 0)); fond.putalpha(o.filter(ImageFilter.GaussianBlur(12))); fond.alpha_composite(im)
    bb = fond.getchannel('A').point(lambda v: 255 if v > 6 else 0).getbbox(); fond = fond.crop(bb); fond.save(f'{SORTIE}/{nom}.webp', quality=86, method=6, alpha_quality=92)
    print('FAIT', nom, fond.size, 'mètres :', round(fond.width / PPM, 3), round(fond.height / PPM, 3), flush=True)
scene('musique', .5, .25, .86, .56)
