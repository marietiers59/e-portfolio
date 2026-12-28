"""Les neuf salles : murs, sols et meubles. python salles.py <salle|toutes> [ppm] [échantillons] [parties]"""
import sys
from lib import *
import lib
def etagere(x, d, z, l, p=.2, b='chene'):
    boite(x, d + p / 2, z, l, p, .035, bois(b, 'x'))
    for s in (-1, 1): boite(x + s * l * .38, d + p * .35, z - .13, .03, p * .6, .13, bois(b, 'z'))
def meuble_biblio(x, d, l, p, h, rayons, b='chene', fond='noyer'):
    e = .04
    boite(x, d + .01, 0, l, .02, h, bois(fond, 'z'))
    for s in (-1, 1): boite(x + s * (l / 2 - e / 2), d + p / 2, 0, e, p, h, bois(b, 'z'))
    boite(x, d + p / 2, h, l + .08, p + .05, .05, bois(b, 'x'), bis=.015); boite(x, d + p / 2, 0, l, p - .02, .09, bois(b, 'x'))
    zs = [.09 + i * (h - .09) / rayons for i in range(rayons)]
    for z in zs: boite(x, d + p / 2, z - .001, l - e, p - .01, .028, bois(b, 'x'))
    return [z + .028 for z in zs], (h - .09) / rayons - .04

def bibliotheque():
    mur(118, 20, 78, ('lambris', 'chene')); sol('chene')
    cadre(1.8, 0, 1.54, .72, .878, 'a-lectures.png', 'miel', .045); cadre(1.28, 0, 1.66, .2, .272, 'sonnet.png', 'noyer', .03)
    tapis(1.55, 1.15, 1.7, .95, ton=(6, 42, 42), bord=(40, 42, 80))
    groupe('fond'); x = .66
    zs, h = meuble_biblio(x, 0, .98, .32, 2.12, 6)
    for i, z in enumerate(zs):
        if i == 2: livres(x - .44, x + .06, .2, z, h); pot(x + .22, .2, z, .07, .13, uni(18, 45, 52, .8), (14, .17, 105, .03))
        elif i == 4: livres(x - .1, x + .44, .2, z, h); balle(x - .3, .2, z + .09, .085, uni(205, 30, 55, .3)); cyl(x - .3, .2, z, .05, .015, LAITON())
        else: livres(x - .44, x + .44, .2, z, h)
    pile(x - .2, .18, 2.17, 3); panier(x + .28, .18, 2.17, .13, .15)
    groupe('avant'); X = 1.72; d = .95                      # table d'écriture : manuscrit, pile de romans, recueil, lampe-dé
    table(X, d, 1.14, .56, .76, 'chene')
    plaque(X - .02, d + .16, .765, .42, .3, image('manuscrit.png'), rot=(-84, 0, 4))
    z = pile(X - .42, d - .02, .76, 6, .25, .19)
    boite(X + .24, d + .08, .76, .19, .15, .03, uni(350, 45, 40, .6), rot=(0, 0, -14)); boite(X + .24, d + .08, .79, .02, .15, .004, uni(42, 60, 60, .4, .6), rot=(0, 0, -14))
    cyl(X + .09, d - .12, .76, .035, .055, verre((220, 60, 20), .85)); tube([(X + .09, d - .12, .8), (X + .13, d - .13, .95), (X + .2, d - .14, 1.06)], .005, uni(42, 30, 90)); feuille((X + .12, d - .13, .9), 0, .2, .1, uni(42, 25, 92), .05)
    # lampe : punaise retournée coiffée d'un dé à coudre
    lx = X + .42; tour(lx, d - .08, .76, [(0, 0), (.1, 0), (.1, .012), (.03, .03), (.012, .05), (.004, .34), (0, .34)], ACIER())
    tour(lx, d - .08, 1.04, [(.1, 0), (.107, 0), (.107, .018), (.096, .024), (.082, .15), (.06, .185), (0, .195)], LAITON())
    for k in range(4):
        for a in range(16): t = a * math.pi / 8 + k * .2; r = .1 - k * .005; balle(lx + r * math.cos(t), d - .08 - r * math.sin(t), 1.09 + k * .03, .0045, uni(40, 55, 40, .5, .6))
    balle(lx, d - .08, 1.05, .05, uni(44, 95, 82, .5, emi=2.2))
    groupe('chaise'); chaise(X, 1.42, 'chene', 180)
    groupe('appoint'); fauteuil(2.72, .55)
def fauteuil(x, d, tissu=(12, 38, 52)):
    n = len(objets); m = uni(*tissu, .95, grain=1); b = bois('noyer', 'z')
    boite(0, 0, .22, .62, .58, .2, m, bis=.06); boite(0, .02, .4, .5, .5, .1, uni(tissu[0], tissu[1], tissu[2] + 5, .95, grain=1), bis=.045)
    boite(0, -.26, .3, .62, .14, .74, m, rot=(8, 0, 0), bis=.06)
    for s in (-1, 1): boite(s * .3, 0, .24, .12, .56, .38, m, bis=.05); barre((s * .26, .24, .24), (s * .28, .27, 0), .022, b); barre((s * .26, -.24, .24), (s * .28, -.27, 0), .022, b)
    boite(.05, -.1, .5, .3, .1, .3, uni(42, 45, 74, .95, grain=1), rot=(18, 6, 0), bis=.05)
    tourner(objets[n:], x, d, 0)

def projection():
    mur(234, 20, 82, 'chene'); sol('miel')
    # écran : ticket de caisse déroulé, pendu à une perche
    x = 1.42; barre((x - .82, .1, 2.38), (x + .82, .1, 2.38), .024, bois('noyer', 'x'))
    for s in (-1, 1): balle(x + s * .84, .1, 2.38, .042, LAITON()); boite(x + s * .6, .05, 2.36, .03, .1, .04, FER())
    plaque(x, .09, 1.3, 1.44, 1.07, image('ticket.png', emi=.12), bombe=lambda u, v: .05 * (1 - v) ** 6 + .012 * math.sin(v * 9)); cyl(x - .72, .13, 1.3, .035, 1.44, uni(48, 20, 95), rot=(0, 90, 0))
    cadre(.36, 0, 1.52, .36, .52, 'film.png', 'noyer')
    tapis(1.5, 1.2, 1.9, .8, ton=(232, 24, 42), bord=(38, 45, 78))
    groupe('fond'); x = 1.35; d = .3                       # table de montage : écran, clavier, bobines, clap
    table(x, d, 1.72, .5, .74, 'chene'); boite(x, d, .2, 1.56, .4, .035, bois('chene', 'x'))
    boite(x + .18, d - .08, .74, .26, .16, .02, FER()); boite(x + .18, d - .1, .76, .05, .04, .1, FER()); boite(x + .18, d - .06, .82, .66, .035, .41, uni(225, 12, 16, .4), bis=.012); plaque(x + .18, d - .04, .838, .625, .37, image('montage.png', emi=.55))
    boite(x + .16, d + .15, .74, .4, .13, .02, uni(40, 12, 88, .6)); 
    for i in range(4): boite(x + .16, d + .11 + i * .027, .758, .37, .018, .008, uni(220, 8, 60), bis=.002)
    balle(x + .45, d + .15, .75, .035, uni(40, 12, 88, .4), (1, 1.4, .7))
    def bobine(bx, bd, bz, r, rot, ton):
        n = len(objets); m = uni(*ton, .35, .75)
        for e in (-.028, .028):
            anneau(0, e, 0, r, .009, m); anneau(0, e, 0, r * .3, .012, m)
            for k in range(5): a = k * 2 * math.pi / 5; barre((r * .3 * math.cos(a), e, r * .3 * math.sin(a)), (r * math.cos(a), e, r * math.sin(a)), .012, m)
        cyl(0, .027, 0, r * .78, .054, uni(24, 30, 18, .35), rot=(90, 0, 0)); bpy.context.view_layer.update()
        M = Matrix.Translation((bx, -bd, bz)) @ Euler([math.radians(a) for a in rot]).to_matrix().to_4x4()
        for o in objets[n:]: o.matrix_world = M @ o.matrix_world
    bobine(x - .5, d + .02, .97, .21, (-6, 0, 12), (215, 6, 66)); bobine(x - .68, d + .12, .9, .14, (-4, 0, -14), (42, 45, 56))
    for k in range(3): bobine(x - .5, d, .27 + k * .064, .19, (90, 0, 0), [(8, 40, 42), (42, 40, 58), (200, 25, 42)][k])
    livres(x + .0, x + .66, d, .235, .3, tons=[(355, 45, 36), (210, 38, 34), (42, 50, 62), (150, 28, 32)])
    n = len(objets); boite(0, 0, 0, .34, .02, .22, uni(240, 6, 15, .5)); plaque(0, .012, .005, .33, .21, image('clap.png')); boite(0, 0, .225, .34, .022, .04, uni(240, 6, 15)); boite(-.02, 0, .3, .34, .022, .04, uni(240, 6, 15), rot=(0, -14, 0))
    for k in range(4): boite(-.12 + k * .08, .013, .227, .035, .004, .036, uni(42, 20, 94), rot=(0, 22, 0), bis=0); boite(-.14 + k * .08, .013, .302 + (-.02 + k * .08 - .1) * .25, .035, .004, .036, uni(42, 20, 94), rot=(0, 8, 0), bis=0)
    tourner(objets[n:], x + .7, d + .12, -8); [setattr(o, 'location', o.location + Vector((0, 0, .75))) for o in objets[n:]]
    groupe('avant'); x = .42; d = 1.15                     # projecteur sur trépied de bois
    for a in (90, 215, 325): c, s = math.cos(math.radians(a)), math.sin(math.radians(a)); barre((x + c * .05, d + s * .05, .95), (x + c * .3, d + s * .26, 0), .021, bois('chene', 'z'))
    cyl(x, d, .93, .1, .035, LAITON()); boite(x, d, .965, .2, .3, .26, uni(150, 14, 34, .4, .2), bis=.03); cyl(x + .03, d - .15, 1.1, .05, .14, LAITON(), rot=(90, 0, 0))
    n = len(objets); bobine(x + .115, d + .1, 1.4, .17, (0, 0, 62), (215, 6, 62)); bobine(x + .1, d - .15, 1.32, .13, (0, 0, 62), (215, 6, 62)); boite(x, d + .16, 1.03, .13, .01, .12, uni(38, 20, 30, .5, .5)); cyl(x - .02, d + .17, 1.07, .02, .02, LAITON(), rot=(90, 0, 0))
    groupe('siege')                                          # banc rustique, coussins, popcorn
    x = 1.72; d = 1.2; boite(x, d, .38, 1.1, .34, .05, bois('miel', 'x'), bis=.015); pieds(x, d, 1.0, .3, .38, .055, 'miel', .03)
    boite(x - .27, d, .43, .42, .33, .09, uni(8, 45, 52, .95, grain=1), bis=.04); boite(x + .2, d, .43, .4, .33, .09, uni(42, 50, 66, .95, grain=1), bis=.04)
    groupe('appoint'); x = 2.72; d = .4; tabouret(x, d, .5, .17); tour(x, d, .5, [(0, 0), (.075, 0), (.11, .2), (.1, .2), (0, .19)], uni(4, 62, 52, .7), 8)
    for k in range(50): a = R.uniform(0, 6.3); r = R.uniform(0, .1); balle(x + r * math.cos(a), d + r * math.sin(a), .7 + R.uniform(0, .07) * (1 - r * 5), R.uniform(.015, .024), uni(46, 60, 86, .9))

def jeux():
    mur(0, 0, 97, 'chene'); plaque(W / 2, .002, -.1, 4.94, 2.9, image('gouttelettes.png', rough=.95)); sol('tomettes')      # papier peint à gouttelettes
    x0 = 1.98; cadre(1.87, 0, 1.36, .84, .98, 'a-jeux.png', 'miel', .045)
    tapis_rond(1.5, 1.15, .82, [(66, 30, 58), (42, 44, 76), (24, 45, 56)])
    groupe('fond'); x = .82; zs, h = meuble_biblio(x, 0, 1.24, .36, 1.62, 4, 'miel')
    def bt(bx, z, l, h_, k, dd=.2): boite(bx, dd, z, l, .27, h_, uni(*[(6, 48, 48), (200, 38, 40), (104, 24, 40), (300, 24, 34), (34, 66, 52), (218, 36, 32)][k], .6), bis=.006); plaque(bx, dd + .137, z + .006, l - .02, h_ - .012, image(f'jeu{k}.png'))
    for i, z in enumerate(zs):
        if i == 0: panier(x - .36, .2, z, .16, .22); panier(x + .02, .2, z, .16, .22); [balle(x + .02 + a, .22, z + .23, .05, uni(c, 60, 55, .5)) for a, c in ((-.07, 5), (.02, 205), (.09, 44))]; bt(x + .4, z, .36, .1, 5); bt(x + .4, z + .1, .34, .11, 2)
        if i == 1: bt(x - .32, z, .48, .11, 0); bt(x - .3, z + .11, .44, .1, 4); bt(x - .33, z + .21, .4, .09, 1); bt(x + .26, z, .5, .12, 3); bt(x + .28, z + .12, .46, .1, 2)
        if i == 2: bt(x - .34, z, .42, .12, 1); bt(x - .33, z + .12, .4, .11, 5); bt(x + .3, z, .46, .1, 4); bt(x + .3, z + .1, .42, .12, 0)
        if i == 3: livres(x - .56, x - .1, .22, z, h); bt(x + .26, z, .5, .11, 3); bt(x + .26, z + .11, .46, .1, 5)
    # sur le meuble : la console de poche, sur un petit chevalet de bois, et une plante
    n = len(objets); m = uni(40, 6, 78, .45); boite(0, 0, 0, .25, .06, .42, m, bis=.018); boite(0, .031, .2, .2, .004, .18, uni(230, 10, 36), bis=.002); plaque(0, .035, .222, .145, .135, uni(76, 40, 52, .4, emi=.25))
    boite(-.06, .034, .1, .07, .01, .022, uni(230, 10, 16)); boite(-.06, .034, .076, .022, .01, .07, uni(230, 10, 16)); [cyl(a, .032, b, .02, .014, uni(335, 60, 42), rot=(90, 0, 0)) for a, b in ((.045, .09), (.09, .115))]
    tourner(objets[n:], x + .3, .2, -10, 1); [setattr(o, 'location', o.location + Vector((0, 0, 1.68))) for o in objets[n:]]
    pot(x - .34, .2, 1.67, .1, .17, uni(18, 48, 52, .85), (26, .34, 100, .045))
    groupe('avant'); x = 1.55; d = 1.0                     # table ronde : timbre en plateau, dés, pions, cartes
    cyl(x, d, .7, .56, .05, bois('miel', 'x'), n=64, bis=.015); tour(x, d, 0, [(0, 0), (.24, 0), (.24, .04), (.08, .1), (.06, .3), (.09, .45), (.06, .6), (.14, .7), (0, .7)], 'miel')
    plaque(x - .02, d + .28, .757, .56, .56, image('timbre.png'), rot=(-90, 0, 0))
    for a, b, c in ((-.12, .1, 4), (.05, .02, 205), (.16, .16, 44), (-.02, -.1, 110)): tour(x + a, d + b, .758, [(0, 0), (.028, 0), (.03, .01), (.012, .03), (.012, .055), (0, .056)], uni(c, 62, 48, .35)); balle(x + a, d + b, .828, .022, uni(c, 62, 48, .35))
    def d20(bx, bd, bz, r, ton):
        bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=1, radius=r); me = bpy.data.meshes.new('d'); bm.to_mesh(me); bm.free(); lib._pose(me, uni(*ton, .25), (bx, bd, bz), (20, 32, 15), bis=.004)
    d20(x + .4, d + .08, .815, .068, (284, 40, 42)); d20(x + .31, d + .3, .8, .052, (4, 60, 46)); d20(x - .42, d + .12, .806, .056, (196, 55, 40))
    for i in range(5): boite(x - .2 + i * .035, d + .42, .756 + i * .002, .08, .11, .003, uni(44, 30, 94) if i % 2 else uni(4, 50, 50), rot=(0, 0, 24 - i * 12), bis=0)
    groupe('sieges'); tabouret(.86, 1.12, .46, .17, 'miel'); tabouret(2.2, 1.12, .46, .17, 'miel')
    groupe('appoint'); x = 2.74; d = .4; b = 'chene'                                    # porte-manteau d'arbre et plaid
    tour(x, d, 0, [(0, 0), (.2, 0), (.2, .04), (.05, .07), (.03, .2), (.026, 1.7), (0, 1.74)], 'miel')
    for a, z in ((0, 1.62), (180, 1.5), (70, 1.4)): c = math.cos(math.radians(a)); s = math.sin(math.radians(a)); tube([(x, d, z - .1), (x + c * .1, d + s * .1, z - .06), (x + c * .19, d + s * .15, z + .07)], .017, 'miel')
    tour(x + .19, d, 1.63, [(.2, 0), (.2, .008), (.1, .015), (.095, .11), (.05, .125), (0, .115)], uni(42, 44, 66, .95, grain=1), rot=(0, 14, 0)); rideau_tissu(x - .18, d + .04, .72, .22, .8, uni(8, 40, 48, .98, grain=1), 3, .03)

def piste():
    mur(342, 34, 82, ('lambris', 'miel')); sol('miel')
    cadre(1.12, 0, 1.45, .96, .9, 'a-musique.png', 'miel', .045); cadre(1.98, 0, 2.2, .5, .23, 'billet.png', 'noyer')
    # violon et archet au mur
    vx, vz = 1.86, 1.5; mv = uni(18, 66, 34, .25)
    for a, b, l in ((.0, .1, .1), (0, .27, .082)): tour(vx, .045, vz + a + b, [(0, 0), (l - .01, 0), (l, .006), (l, .036), (l - .01, .042), (0, .05)], mv, rot=(90, 0, 0), ech=(1, 1.05, 1))
    boite(vx, .05, vz + .13, .115, .04, .12, mv, bis=.02); boite(vx, .1, vz + .2, .028, .02, .38, uni(20, 20, 14, .35)); boite(vx, .1, vz + .56, .032, .03, .07, mv, bis=.012); boite(vx, .1, vz + .03, .035, .015, .1, uni(20, 20, 14, .35))
    for k in range(-1, 2): barre((vx + k * .007, .115, vz + .06), (vx + k * .007, .115, vz + .57), .0016, ACIER())
    for s in (-1, 1): boite(vx + s * .05, .097, vz + .15, .006, .004, .07, uni(20, 20, 10), rot=(0, s * 8, 0), bis=0)
    barre((vx + .2, .03, vz + .02), (vx + .17, .03, vz + .62), .007, bois('noyer', 'z')); barre((vx + .215, .03, vz + .04), (vx + .185, .03, vz + .6), .003, uni(44, 30, 90))
    barre((.55, .0, 1.94), (.55, .07, 1.95), .012, LAITON())                         # chaussons de danse pendus par leurs rubans
    for s, dz in ((-1, 0), (1, .05)):
        balle(.55 + s * .05, .05, 1.5 + dz, .05, uni(350, 55, 80, .5), (.8, .7, 2.2)); balle(.55 + s * .05, .085, 1.53 + dz, .034, uni(350, 40, 62, .7), (.8, .5, 1.7))
        for e in (-1, 1): tube([(.55, .06, 1.95), (.55 + s * .05 + e * .02, .06, 1.8), (.55 + s * .05 + e * .025, .06, 1.6 + dz)], .006, uni(350, 60, 86))
    tapis(1.55, 1.2, 1.6, .8, ton=(346, 36, 44), bord=(40, 44, 80))
    groupe('fond'); x = 1.62; b = 'noyer'                   # piano droit, partition
    boite(x, .22, 0, 1.4, .3, 1.18, bois(b, 'x'), bis=.015); boite(x, .22, 1.18, 1.48, .36, .04, bois(b, 'x'), bis=.012); boite(x, .46, .62, 1.4, .28, .06, bois(b, 'x')); boite(x, .5, .68, 1.24, .17, .02, uni(44, 24, 94, .25), bis=.002)
    for k in range(36):
        if k % 7 not in (2, 6): boite(x - .6 + (k + .5) * 1.24 / 37, .46, .7, .016, .1, .014, uni(240, 8, 12, .3), bis=.002)
    for s in (-1, 1): boite(x + s * .67, .48, 0, .06, .24, .72, bois(b, 'z')); boite(x + s * .33, .375, .8, .5, .012, .3, bois('noyer', 'x'), bis=.01)
    boite(x, .4, .8, .6, .02, .03, bois(b, 'x')); plaque(x, .42, .83, .46, .3, image('partition.png'), rot=(-8, 0, 0))
    for s in (-.05, .05): boite(x + s, .4, .05, .03, .1, .015, LAITON())
    lampe(x + .52, .2, 1.22, .1, .3); pile(x - .5, .2, 1.22, 3, .26, .2)
    # juke-box : boîte d'allumettes peinte, grattoir sur le côté
    x = .5; boite(x, .3, 0, .62, .34, 1.2, uni(4, 52, 42, .55), bis=.01); plaque(x, .474, .62, .54, .5, image('jukebox.png', emi=.15)); boite(x, .3, 1.2, .56, .3, .05, uni(40, 40, 82, .9), bis=.004)
    for k in range(4): barre((x - .2 + k * .13, .36, 1.22), (x - .17 + k * .13, .4, 1.4 - .03 * (k % 2)), .014, uni(40, 45, 80, .8)); balle(x - .17 + k * .13, .4, 1.41 - .03 * (k % 2), .03, uni(6, 62, 46, .7))
    boite(x + .312, .3, .1, .006, .28, 1.0, uni(20, 25, 26, 1, grain=1), bis=0); boite(x, .474, .1, .5, .01, .4, uni(20, 22, 26, 1, grain=1), bis=0)
    groupe('batterie'); x = 1.5; d = 1.1; f = uni(200, 45, 44, .3); peau = uni(42, 22, 92, .6)          # petite batterie
    def fut(x, d, z, r, h, rot): cyl(x, d, z, r, h, f, rot=rot); m = Euler([math.radians(a) for a in rot]).to_matrix(); [cyl(x + (m @ Vector((0, 0, t))).x, d - (m @ Vector((0, 0, t))).y, z + (m @ Vector((0, 0, t))).z, r * 1.03, .02, ACIER() if False else LAITON(), rot=rot) for t in (0, h - .02)]; t = h + .001; v = m @ Vector((0, 0, t)); cyl(x + v.x, d - v.y, z + v.z, r * .95, .004, peau, rot=rot)
    fut(x, d - .2, .28, .27, .36, (90, 0, 0)); fut(x - .17, d - .04, .6, .125, .16, (14, 0, 0)); fut(x + .15, d - .04, .6, .14, .17, (14, 0, 0)); fut(x + .44, d, .3, .16, .3, (0, 0, 0)); 
    for a in (30, 150, 270): c, s = math.cos(math.radians(a)), math.sin(math.radians(a)); barre((x + .44 + c * .15, d + s * .15, .4), (x + .44 + c * .19, d + s * .19, 0), .009, ACIER())
    fut(x - .44, d, .44, .16, .13, (0, 0, 0)); [barre((x - .44, d, .44), (x - .44 + math.cos(a) * .19, d + math.sin(a) * .17, 0), .009, ACIER()) for a in (.5, 2.6, 4.7)]
    for sx, hz, r in ((-.56, .98, .17), (.6, 1.04, .19)): barre((x + sx, d - .15, 0), (x + sx, d - .15, hz), .01, ACIER()); [barre((x + sx, d - .15, .25), (x + sx + math.cos(a) * .17, d - .15 + math.sin(a) * .15, 0), .008, ACIER()) for a in (.5, 2.6, 4.7)]; tour(x + sx, d - .15, hz, [(r, 0), (r * .3, .022), (r * .2, .045), (0, .05)], LAITON(), rot=(12, 0, 0))
    groupe('micro'); x = 2.2; d = 1.3; tour(x, d, 0, [(0, 0), (.15, 0), (.15, .02), (.02, .04), (0, .04)], FER()); barre((x, d, .03), (x, d, 1.32), .011, ACIER()); boite(x, d, 1.3, .035, .05, .04, FER()); tour(x, d + .02, 1.33, [(0, 0), (.018, 0), (.026, .13), (0, .13)], uni(240, 6, 16, .4), rot=(16, 0, 0)); balle(x, d - .01, 1.49, .045, uni(220, 5, 60, .4, .8)); tube([(x, d + .02, 1.34), (x + .05, d + .03, .9), (x + .03, d + .05, .3), (x + .18, d + .1, .012), (x + .3, d + .05, .012)], .007, uni(240, 6, 14))
    groupe('appoint'); x = 2.78; d = .42                    # pupitre et chaussons de danse sur un tabouret
    barre((x, d, .02), (x, d, 1.05), .014, FER()); [barre((x, d, .22), (x + math.cos(a) * .24, d + math.sin(a) * .2, 0), .01, FER()) for a in (.5, 2.6, 4.7)]; boite(x, d + .04, 1.0, .5, .012, .34, uni(240, 6, 18, .5), rot=(-16, 0, 0)); boite(x, d + .06, .99, .5, .06, .012, uni(240, 6, 18, .5)); plaque(x, d + .058, 1.01, .44, .3, image('partition.png'), rot=(-16, 0, 0))

def atelier():
    mur(278, 20, 85, 'clair'); sol('blanchi')
    for x, f, l, h in ((.52, 'aff-carrousel.png', .42, .56), (.98, 'aff-velo.png', .4, .435), (1.42, 'aff-danse.png', .4, .435)):
        plaque(x, .012, 1.62 if h < .5 else 1.56, l, h, image(f), bombe=lambda u, v: .008 * math.sin(u * 5) + .02 * (1 - v) ** 5); zt = (1.62 if h < .5 else 1.56) + h
        for s in (-1, 1): boite(x + s * l * .36, .03, zt - .035, .022, .025, .06, bois('miel', 'z'))
    barre((.24, .03, 2.12), (1.68, .03, 2.12), .008, uni(40, 40, 60)); 
    cadre(1.9, 0, 1.66, .3, .4, 'croquis.png', 'miel', marge=.03)
    groupe('fond'); x = .86; d = .3                        # établi de peintre : pots à pinceaux, tiroirs, carnet
    boite(x, d, .74, 1.36, .5, .05, bois('clair', 'x'), bis=.012); boite(x - .36, d, .06, .56, .44, .68, bois('clair', 'z')); boite(x - .36, d, 0, .5, .4, .06, bois('noyer', 'x'))
    for k in range(4): boite(x - .36, d + .225, .1 + k * .16, .5, .02, .145, bois('blanchi', 'x')); balle(x - .36, d + .245, .175 + k * .16, .017, LAITON())
    for sd in (-1, 1): boite(x + .62, d + sd * .19, 0, .06, .06, .74, bois('clair', 'z'))
    boite(x + .28, d, .24, .7, .4, .03, bois('clair', 'x'))
    TP = [(355, 60, 50), (28, 75, 55), (48, 80, 58), (140, 35, 45), (205, 55, 48), (270, 30, 52), (335, 50, 66)]
    for k in range(5): cyl(x + .04 + k * .115, d, .27, .05, .12, uni(*TP[k], .45)); cyl(x + .04 + k * .115, d, .39, .052, .015, ACIER())
    for k, (px, r, h, t) in enumerate(((x - .54, .055, .13, (18, 45, 54)), (x - .38, .05, .15, (200, 25, 66)), (x + .5, .055, .14, (42, 38, 74)))):
        tour(px, d - .08, .79, [(0, 0), (r * .85, 0), (r, h), (r * .88, h), (r * .8, .02), (0, .02)], uni(*t, .5))
        for j in range(8): a = R.uniform(0, 6.3); e = R.uniform(.02, .07); L_ = R.uniform(.24, .34); q = (px + math.cos(a) * e, d - .08 + math.sin(a) * e, .8 + L_); barre((px, d - .08, .8), q, .006, bois('miel', 'z') if j % 2 else uni(*TP[j % 7], .4)); balle(*q, .014, uni(*TP[(j + k) % 7], .8) if j % 2 else uni(30, 30, 28, .9), (.8, .8, 1.8))
    for j in range(7): a = j * .9; cyl(x + .1 + .13 * math.cos(a), d + .1 + .09 * math.sin(a), .806, .024, .006, uni(*TP[j], .4))
    boite(x + .1, d + .1, .79, .36, .25, .014, bois('miel', 'x'), bis=.006)
    # le crayon plus grand que la porte
    n = len(objets); cr = uni(46, 78, 55, .35); tour(0, 0, .12, [(0, 0), (.062, 0), (.062, 1.86), (.012, 2.1), (0, 2.1)], cr, 6); tour(0, 0, 1.97, [(.0625, 0), (.0165, .19), (0, .19)], bois('blanchi', 'z'), 24); tour(0, 0, 2.14, [(.02, 0), (0, .09)], uni(240, 6, 18, .4), 24)
    cyl(0, 0, .06, .066, .1, uni(42, 30, 68, .3, .9)); cyl(0, 0, 0, .06, .07, uni(350, 50, 66, .9)); tourner(objets[n:], 2.2, .5, 0); M = Matrix.Translation((2.2, -.5, 0)) @ Matrix.Rotation(math.radians(2.5), 4, 'Y') @ Matrix.Rotation(math.radians(-9), 4, 'X') @ Matrix.Translation((-2.2, .5, 0)); bpy.context.view_layer.update()
    for o in objets[n:]: o.matrix_world = M @ o.matrix_world
    groupe('avant'); chevalet(1.86, 1.15, 'a-dessin.png', .72, .853); groupe('siege'); tabouret(1.22, 1.38, .5, .17, 'clair'); plaque(1.22, 1.52, .515, .34, .24, image('carnet.png'), rot=(-88, 0, 12)); barre((1.28, 1.42, .525), (1.38, 1.48, .525), .007, uni(4, 60, 48))
    groupe('appoint'); x = 2.78; d = .4; tour(x, d, 0, [(0, 0), (.15, 0), (.19, .48), (.175, .48), (.14, .03), (0, .03)], uni(38, 26, 78, .7))
    for k in range(6): a = R.uniform(0, 6.3); e = R.uniform(.03, .13); n = len(objets); cyl(x + math.cos(a) * e, d + math.sin(a) * e, .05, .034, R.uniform(.72, 1.0), uni(44, 24, 93, .9), rot=(R.uniform(-6, 6), R.uniform(-8, 8), 0))
    boite(x, d - .28, .0, .5, .03, .7, uni(40, 20, 92, .9), rot=(-10, 0, 0))
def chevalet(x, d, f='peinture.png', l=.715, h=.555):
    b = bois('chene', 'z')
    for s in (-1, 1): barre((x + s * .3, d + .1, 0), (x + s * .05, d - .06, 1.62), .019, b)
    barre((x, d - .34, 0), (x, d - .06, 1.5), .017, b); boite(x, d + .09, .62, .62, .13, .035, bois('chene', 'x')); boite(x, d, 1.28, .2, .04, .035, bois('chene', 'x'))
    boite(x, d + .125, .655, l + .005, .02, h + .005, uni(42, 24, 90, .9), rot=(-5, 0, 0)); plaque(x, d + .14, .657, l, h, image(f), rot=(-5, 0, 0))

def etabli():
    mur(40, 22, 84, ('planches', 'blanchi')); sol('dalles')
    # panneau à outils
    x = 1.42; boite(x, .02, 1.3, 1.44, .03, .86, bois('miel', 'x')); m = bois('noyer', 'z'); ac = ACIER(); y = .06
    def out(px, z, k):
        if k == 'marteau': barre((px, y, z), (px, y, z + .32), .015, m); boite(px, y, z + .31, .15, .04, .045, ac)
        if k == 'scie': plaque_tri(px, z); boite(px - .17, y, z + .01, .1, .03, .13, m, bis=.015)
        if k == 'cle': barre((px, y, z), (px, y, z + .28), .012, ac); anneau(px, y, z, .025, .01, ac); anneau(px, y, z + .29, .034, .012, ac)
        if k == 'tournevis': cyl(px, y, z + .2, .019, .12, uni(8, 65, 48, .4)); barre((px, y, z), (px, y, z + .2), .006, ac)
        if k == 'pince': tube([(px - .035, y, z), (px - .03, y, z + .12), (px + .012, y, z + .2), (px + .008, y, z + .27)], .011, uni(205, 55, 42, .5), lisse=True); tube([(px + .035, y, z), (px + .03, y, z + .12), (px - .012, y, z + .2), (px - .008, y, z + .27)], .011, uni(205, 55, 42, .5))
        if k == 'equerre': boite(px, y, z, .03, .012, .3, ac); boite(px + .09, y, z, .2, .016, .035, m)
    def plaque_tri(px, z):
        bm = bmesh.new(); v = [bm.verts.new(p) for p in ((-.12, 0, .01), (.3, 0, .07), (.3, 0, .11), (-.12, 0, .15))]; bm.faces.new(v); me = bpy.data.meshes.new('s'); bm.to_mesh(me); bm.free(); lib._pose(me, ac, (px, y, z), (0, 0, 0))
    for px, z, k in ((.8, 1.72, 'marteau'), (.93, 1.76, 'cle'), (1.03, 1.76, 'tournevis'), (1.11, 1.76, 'tournevis'), (1.21, 1.76, 'pince'), (.93, 1.42, 'scie')): out(px, z, k)
    cadre(1.77, .04, 1.27, .82, .915, 'a-plan.png', 'noyer', .03)      # le plan des inventions
    groupe('fond'); x = 1.35; d = .36                      # établi massif, étau-pince à linge, fer à souder, carnet
    boite(x, d, .78, 1.72, .56, .09, bois('chene', 'x'), bis=.012); pieds(x, d, 1.6, .5, .78, .11, 'chene'); boite(x, d, .2, 1.5, .44, .04, bois('chene', 'x')); boite(x, d + .2, .66, 1.46, .03, .1, bois('chene', 'x'))
    for k, t in enumerate(((8, 45, 46), (200, 30, 46), (42, 45, 60))): boite(x - .5 + k * .42, d, .24, .36, .36, .24, bois('miel', 'x')); boite(x - .5 + k * .42, d + .185, .34, .1, .01, .05, uni(*t, .6))
    # étau : pince à linge géante
    n = len(objets); b = bois('clair', 'z')
    for s in (-1, 1): boite(s * .035, 0, 0, .042, .07, .36, b, rot=(0, s * 5, 0)); 
    anneau(0, .036, .2, .035, .009, ac); anneau(0, -.036, .2, .035, .009, ac); tourner(objets[n:], x - .66, d + .08, 0); [setattr(o, 'location', o.location + Vector((0, 0, .87))) for o in objets[n:]]
    # fer à souder sur son support, composants
    sx = x + .58; boite(sx, d + .05, .87, .24, .16, .03, FER()); tube([(sx - .06 + .025 * math.cos(t), d + .05 + .025 * math.sin(t), .92 + t * .006) for t in [k * .7 for k in range(27)]], .004, ac); barre((sx - .06, d + .05, .95), (sx - .02, d + .05, 1.1), .008, ac); barre((sx - .02, d + .05, 1.1), (sx + .04, d + .05, 1.28), .02, uni(24, 80, 50, .4)); tube([(sx + .04, d + .05, 1.28), (sx + .14, d, 1.34), (sx + .22, d - .04, 1.1), (sx + .2, d - .1, .88)], .006, uni(240, 6, 14))
    boite(sx - .28, d + .14, .87, .2, .13, .01, uni(150, 45, 30, .4)); [boite(sx - .35 + (k % 4) * .045, d + .1 + (k // 4) * .06, .88, .025, .02, .016, uni([240, 4, 42, 205][k % 4], 40, [15, 45, 60, 45][k % 4], .4), bis=.002) for k in range(8)]
    plaque(x - .16, d + .22, .88, .42, .28, image('carnet.png'), rot=(-84, 0, -5)); barre((x + .06, d + .2, .89), (x + .16, d + .12, .89), .008, uni(46, 78, 55))
    for k, t in enumerate(((42, 60, 60), (210, 10, 60), (20, 50, 45))): cyl(x - .38 + k * .14, d - .17, .87, .05, .13, verre()); cyl(x - .38 + k * .14, d - .17, .875, .045, .08, uni(*t, .5, .3)); cyl(x - .38 + k * .14, d - .17, 1.0, .052, .025, uni(8, 50, 45, .4))
    groupe('avant'); x = .56; d = 1.15; rg = uni(6, 62, 44, .35, .2)                        # caisse à outils ouverte sur un billot
    cyl(x, d, 0, .27, .4, bois('gris', 'z'), bis=.02); cyl(x, d, .395, .25, .01, uni(36, 42, 66, .8))
    boite(x, d, .405, .52, .26, .18, rg); boite(x, d - .16, .585, .52, .02, .16, rg, rot=(18, 0, 0)); boite(x, d, .58, .48, .22, .008, uni(6, 30, 22))
    barre((x - .2, d, .54), (x - .24, d + .02, .78), .013, m); boite(x - .245, d + .02, .77, .12, .035, .04, ac); barre((x - .06, d + .03, .55), (x - .02, d + .03, .78), .01, ac); anneau(x - .017, d + .03, .8, .03, .011, ac); cyl(x + .08, d + .03, .62, .02, .13, uni(44, 80, 52, .4), rot=(0, 10, 0)); cyl(x + .17, d + .02, .6, .02, .13, uni(205, 60, 45, .4), rot=(0, 16, 0))
    groupe('siege'); tabouret(1.62, 1.25, .52, .18, 'chene')
    groupe('appoint'); x = 2.76; d = .36                   # planches, seau, lanterne
    for k, (h, b, a) in enumerate(((1.7, 'clair', 5), (1.5, 'miel', 3), (1.32, 'chene', 6))): boite(x - .14 + k * .14, d - .1 + k * .035, 0, .13, .025, h, bois(b, 'z'), rot=(-5, a - 5, 0))
    tour(x, d + .22, 0, [(0, 0), (.12, 0), (.155, .28), (.145, .28), (.11, .02), (0, .02)], ACIER()); [barre((x - .06 + k * .05, d + .22, .1), (x - .1 + k * .08, d + .2, .42 + .05 * (k % 2)), .012, bois('miel', 'z')) for k in range(3)]

def refuge():
    mur(96, 18, 80, ('pierre',), hs=.95); sol('chene')
    x = 1.08; cadre(x, 0, 1.24, 1.2, .79, 'carte.png', 'chene', e=.045)
    cadre(1.98, 0, 1.52, .3, .42, 'herbier.png', 'miel', marge=.03)
    cadre(x, 0, 2.12, 1.0, .242, 'a-voyages.png', 'chene', .03)
    tapis(1.45, 1.2, 1.7, .8, ton=(140, 22, 36), bord=(36, 42, 72))
    groupe('fond'); x = 1.24; d = .32                      # coffre-banc : jumelles, loupe, appareil photo, bottes
    boite(x, d, .06, 1.2, .46, .4, bois('chene', 'x'), bis=.012); boite(x, d, .46, 1.26, .5, .05, bois('chene', 'x'), bis=.014); [boite(x + s * .45, d + .235, .06, .05, .012, .44, FER()) for s in (-1, 1)]; boite(x, d + .24, .38, .1, .015, .1, LAITON()); pieds(x, d, 1.1, .4, .06, .08, 'noyer')
    n = len(objets); nr = uni(150, 12, 18, .45)
    for s in (-1, 1): tour(s * .062, 0, 0, [(0, 0), (.058, 0), (.056, .1), (.036, .17), (.036, .22), (.042, .225), (.042, .26), (0, .26)], nr); cyl(s * .062, 0, -.002, .048, .004, verre((210, 40, 30), .9))
    cyl(0, 0, .1, .018, .11, LAITON()); tourner(objets[n:], x - .34, d + .06, 12); [setattr(o, 'location', o.location + Vector((0, 0, .515))) for o in objets[n:]]
    n = len(objets); boite(0, 0, 0, .24, .09, .15, uni(26, 34, 26, .7, grain=.5), bis=.012); boite(0, 0, .125, .24, .09, .035, ACIER(), bis=.008); boite(0, 0, .16, .08, .07, .035, ACIER(), bis=.01); cyl(0, .04, .075, .062, .09, uni(240, 6, 14, .4), rot=(90, 0, 0)); cyl(0, .126, .075, .048, .006, verre((215, 50, 26), .9), rot=(90, 0, 0)); cyl(.08, 0, .16, .017, .018, LAITON()); tourner(objets[n:], x + .02, d + .04, -10); [setattr(o, 'location', o.location + Vector((0, 0, .512))) for o in objets[n:]]
    anneau(x + .34, d + .12, .6, .085, .011, LAITON(), rot=(80, 0, 20)); cyl(x + .34, d + .125, .6, .08, .006, verre((195, 30, 90), .35), rot=(80, 0, 20)); barre((x + .38, d + .1, .525), (x + .5, d + .16, .53), .014, bois('noyer', 'x'))
    pile(x + .4, d - .12, .51, 3, .2, .16, tons=[(110, 28, 32), (32, 46, 42), (200, 30, 36)])
    # arbre en lichen
    x = .36; d = .42; cyl(x, d, 0, .2, .07, bois('miel', 'z')); balle(x, d, .07, .17, uni(92, 30, 36, .98, grain=1), (1, 1, .25)); tube([(x, d, .05), (x + .02, d, .5), (x - .02, d, 1.0)], .035, bois('gris', 'z'))
    for a, z, e in ((.4, .62, .2), (2.7, .72, .22), (1.2, .85, .15), (4.2, .8, .15)): tube([(x, d, z), (x + math.cos(a) * e * .6, d + math.sin(a) * e * .5, z + .1), (x + math.cos(a) * e, d + math.sin(a) * e * .6, z + .24)], .016, bois('gris', 'z'))
    import mathutils
    for k in range(46):
        a = R.uniform(0, 6.3); t = R.uniform(-1, 1); r = .25 * math.sqrt(1 - t * t) * R.uniform(.55, 1); o = balle(x + r * math.cos(a), d + r * .7 * math.sin(a), 1.14 + t * .27, R.uniform(.06, .1), uni(82 + R.randint(-14, 14), 34, R.choice((38, 46, 54)), 1, grain=1)); tx = bpy.data.textures.get('li') or bpy.data.textures.new('li', 'CLOUDS'); tx.noise_scale = .035; md = o.modifiers.new('d', 'DISPLACE'); md.texture = tx; md.strength = .07
    groupe('avant'); x = 1.42; d = 1.2; v = uni(96, 26, 32, .9, grain=.8); c = uni(26, 48, 36, .7)                     # sac à dos, bottes, gourde
    boite(x, d, .02, .4, .24, .52, v, bis=.07); boite(x, d + .13, .06, .28, .1, .24, uni(96, 24, 37, .9, grain=.8), bis=.045); boite(x, d + .02, .47, .42, .28, .13, uni(96, 26, 27, .9, grain=.8), bis=.055); cyl(x - .28, d + .02, .64, .085, .56, uni(16, 52, 46, .95, grain=1), rot=(0, 90, 0))
    for s in (-1, 1): boite(x + s * .1, d + .155, .3, .03, .02, .28, c); boite(x + s * .1, d + .175, .36, .045, .012, .04, LAITON()); boite(x + s * .24, d + .02, .08, .1, .16, .24, uni(96, 24, 35, .9, grain=.8), bis=.04); anneau(x + s * .13, d + .02, .64, .092, .012, c, rot=(90, 0, 90))
    for s in (0, 1): bx = x - .62 + s * .17; tour(bx, d, .05, [(0, 0), (.055, 0), (.06, .1), (.068, .2), (.055, .2), (.05, .05), (0, .05)], uni(28, 46, 34, .7)); balle(bx, d + .09, .07, .066, uni(28, 46, 34, .7), (.95, 1.7, .85)); boite(bx, d + .06, 0, .125, .3, .032, uni(28, 20, 18, .8), bis=.012); [boite(bx, d + .06 + k * .018, .13 + k * -.012 + .06, .07, .008, .008, uni(4, 55, 50)) for k in range(4)]
    groupe('lunette'); x = 2.08; d = .85; b = bois('miel', 'z')                             # lunette astronomique
    for a in (90, 215, 325): cc, s = math.cos(math.radians(a)), math.sin(math.radians(a)); barre((x + cc * .04, d + s * .04, 1.05), (x + cc * .27, d + s * .22, 0), .019, b)
    cyl(x, d, 1.03, .055, .07, LAITON()); n = len(objets); tour(0, 0, -.3, [(0, 0), (.028, 0), (.028, .1), (.04, .12), (.04, .3), (.052, .32), (.052, .72), (.062, .73), (.062, .8), (0, .8)], uni(40, 26, 90, .35)); cyl(0, 0, .0, .043, .03, LAITON()); cyl(0, 0, .4, .056, .03, LAITON()); cyl(0, 0, -.33, .032, .05, LAITON()); bpy.context.view_layer.update(); M = Matrix.Translation((x, -d, 1.15)) @ Euler((math.radians(20), math.radians(-46), 0)).to_matrix().to_4x4()
    for o in objets[n:]: o.matrix_world = M @ o.matrix_world
    groupe('appoint'); x = 2.78; d = .36; tour(x, d, 0, [(0, 0), (.13, 0), (.15, .5), (.138, .5), (.12, .02), (0, .02)], uni(26, 40, 40, .7, grain=.4)); [tube([(x + a, d, .05), (x + a * 1.4, d + .01, .7), (x + a * 1.9, d + .02, 1.18 + .08 * (k % 2))], .014, bois(['miel', 'noyer', 'gris'][k], 'z')) for k, a in enumerate((-.06, .02, .09))]
    for k in range(3): feuille((x - .02, d, .45), 2 + k * 1.7, .5, .2, uni(110, 26, 30), .08)

def etoffe(pts, mat, plis=0, amp=.012, d=.06, nu=90, nv=60, ph=0, pente=0, motif=None):
    """tissu suspendu : pts = [(hauteur, milieu, demi-largeur, bombé)…] de haut en bas ; plis de plus en plus marqués vers le bas ;
    pente : le bas descend d'un côté ; motif : largeur en mètres d'un motif répété, ou 0 pour étirer l'image"""
    bm = bmesh.new(); g = []; uv = bm.loops.layers.uv.new(); lm = max(p[2] for p in pts)
    for j in range(nv + 1):
        z = pts[0][0] + (pts[-1][0] - pts[0][0]) * j / nv; k = next((i for i in range(len(pts) - 1) if pts[i + 1][0] <= z + 1e-9), len(pts) - 2)
        a, b = pts[k], pts[k + 1]; t = (z - a[0]) / (b[0] - a[0]); t = t * t * (3 - 2 * t); c, l, e = (a[i] + (b[i] - a[i]) * t for i in (1, 2, 3)); v = j / nv; rg = []
        for i in range(nu + 1):
            u = i / nu * 2 - 1; pl = math.sin(u * plis * math.pi + ph + .5 * math.sin(u * 5)) * amp * (.25 + v) if plis else 0
            rg.append(bm.verts.new((c + u * l + pl * .3, -(d + e * math.sqrt(max(0, 1 - u * u)) + pl), z + .006 * math.cos(u * plis * math.pi) * v + pente * u * v)))
        g.append(rg)
    for j in range(nv):
        for i in range(nu):
            f = bm.faces.new((g[j + 1][i], g[j + 1][i + 1], g[j][i + 1], g[j][i]))
            for b, (a, e) in zip(f.loops, ((i, j + 1), (i + 1, j + 1), (i + 1, j), (i, j))): b[uv].uv = (a / nu * 2 * lm / motif, (pts[0][0] - pts[-1][0]) * (1 - e / nv) / motif) if motif else (a / nu, 1 - e / nv)
    me = bpy.data.meshes.new('e'); bm.to_mesh(me); bm.free(); lib._pose(me, mat, (0, 0, 0), (0, 0, 0), True)
def sabot(x, d, z):
    """sabot de bois de profil, pointe relevée vers la droite, bride de cuir"""
    m = bois('miel', 'x'); tour(x - .1, d, z + .045, [(0, 0), (.034, .012), (.046, .05), (.046, .1), (.05, .15), (.036, .2), (.014, .235), (0, .245)], m, rot=(0, 86, 0), ech=(.95, 1, 1))
    balle(x - .062, d, z + .058, .046, m, (1, 1, .95)); balle(x - .045, d + .006, z + .094, .04, uni(26, 40, 14, .9), (1.25, .95, .28)); balle(x + .137, d, z + .068, .016, m, (1.2, 1, 1.1))
    tube([(x + .015, d + .05, z + .03), (x + .022, d + .042, z + .085), (x + .025, d, z + .108), (x + .022, d - .042, z + .085)], .013, uni(20, 58, 24, .6))
def tenues(x, pas=.365):
    """patère : robe médiévale réaliste, tenue franc-comtoise (danse folklorique) et robe d'apparât à lacet, d'après celles de Marie"""
    boite(x, .015, 1.9, 1.2, .03, .1, bois('chene', 'x'), bis=.008)
    def ti(h, s, l): return uni(h, s, l, .95, grain=.8)
    for px in (x - pas, x, x + pas):
        barre((px, .02, 1.945), (px, .1, 1.965), .011, bois('noyer', 'y')); balle(px, .105, 1.967, .02, bois('noyer', 'y'))
        tube([(px, .1, 1.95), (px + .02, .1, 1.92), (px, .1, 1.89), (px, .1, 1.865)], .005, ACIER()); tube([(px - .15, .07, 1.8), (px, .09, 1.865), (px + .15, .07, 1.8)], .011, bois('miel', 'x'))
    # tenue franc-comtoise, d'après celle de Marie : coiffe à volant, col de dentelle, châle cachemire frangé, chemise, tablier à bavette fleuri, jupe vieux rose foncé
    c = x; bl = ti(40, 16, 93); ta = image('a-tablier.png', rough=.95); fr = ti(8, 28, 13)
    for s in (-1, 1): etoffe([(1.8, c + s * .125, .04, .035), (1.6, c + s * .185, .058, .055), (1.3, c + s * .195, .055, .05), (1.24, c + s * .195, .03, .03), (1.21, c + s * .195, .04, .035)], bl, 3, .007, .05, 36, 40)
    etoffe([(1.84, c, .075, .03), (1.79, c, .15, .06), (1.6, c, .13, .08), (1.34, c, .1, .08)], bl, 0, 0, .06)
    etoffe([(1.37, c, .105, .09), (1.2, c, .165, .11), (.62, c, .22, .12)], ti(347, 34, 41), 9, .012, .055)
    etoffe([(1.56, c, .08, .05), (1.37, c, .088, .06)], ta, 2, .003, .1, 40, 30, motif=.16)
    etoffe([(1.375, c, .095, .06), (1.2, c, .14, .075), (.76, c, .178, .088)], ta, 7, .009, .124, motif=.16); etoffe([(1.385, c, .1, .062), (1.36, c, .1, .062)], bl, 0, 0, .118, 30, 4)
    for s in (-1, 1):
        ch = [(1.835, c + s * .085, .04, .03), (1.76, c + s * .105, .075, .05), (1.6, c + s * .108, .108, .06), (1.5, c + s * .11, .112, .055)]
        etoffe(ch, image('a-chale.png', rough=.95), 3, .004, .1, 50, 40, pente=-s * .045)
        for k in range(26): u = -1 + (k + .5) / 13; fx = c + s * .11 + u * .11; fz = 1.5 - s * .045 * u; fy = .1 + .055 * math.sqrt(max(0, 1 - u * u)); barre((fx, fy, fz + .004), (fx + .002 * math.sin(k * 3), fy + .004, fz - .016 - .005 * math.sin(k * 5)), .0018, fr)
        etoffe([(1.855, c + s * .04, .03, .02), (1.785, c + s * .062, .062, .03)], bl, 5, .006, .155, 60, 20, pente=s * .02)
        tube([(c + s * .008, .19, 1.82), (c + s * .02, .195, 1.74), (c + s * .012, .19, 1.66)], .004, bl)
    # coiffe blanche à volant, brodée, accrochée à la patère
    balle(c, .1, 2.005, .075, bl, (1, .75, .92)); vo = [(c + (.078 + .007 * math.sin(k * 1.57)) * math.cos(k * math.pi / 40), .15 + .006 * math.cos(k * 1.57), 2.0 + (.075 + .007 * math.sin(k * 1.57)) * math.sin(k * math.pi / 40)) for k in range(80)]; tube(vo, .009, bl, ferme=True)
    for k in range(24): a = k * 2.4; q = .06 * math.sqrt((k + .5) / 24); balle(c + q * math.cos(a), .1 + .0565 * math.sqrt(1 - (q / .075) ** 2), 2.005 + q * math.sin(a), .0036, uni(262, 20, 66, .8))
    for s in (-1, 1): tube([(c + s * .06, .15, 1.965), (c + s * .075, .155, 1.92), (c + s * .06, .15, 1.87)], .006, bl)
    # robe réaliste : longue cotte écrue, surcot brun-roux sans manches, camail vert à surpiqûres claires
    c = x - pas; ec = ti(42, 30, 82); br = ti(15, 52, 27); ve = ti(150, 26, 24); fi = uni(44, 42, 72, .8)
    for s in (-1, 1): etoffe([(1.8, c + s * .13, .04, .035), (1.55, c + s * .18, .05, .05), (1.24, c + s * .2, .036, .035)], ec, 1, .004, .05, 30, 30)
    etoffe([(1.78, c, .12, .06), (1.35, c, .13, .08), (.6, c, .205, .1)], ec, 6, .01, .055)
    etoffe([(1.8, c, .13, .07), (1.45, c, .118, .09), (.78, c, .2, .115)], br, 3, .008, .068)
    ca = [(1.9, c, .062, .045), (1.85, c, .07, .05), (1.8, c, .165, .075), (1.68, c, .205, .08), (1.52, c, .225, .085)]; etoffe(ca, ve, 3, .005, .085)
    for k in range(30): u = -.97 + k * .0669; px = c + u * .225; y = .092 + .085 * math.sqrt(max(0, 1 - u * u)) + .005 * math.sin(u * 3 * math.pi + .5 * math.sin(u * 5)); barre((px - .002, y, 1.521), (px + .002, y, 1.538), .0022, fi)
    for k in range(13):
        z = 1.86 - k * .026; l = .009
        for s in (-1, 1): y = .085 + (.05 if z > 1.83 else .078 if z > 1.72 else .09) + .006; barre((c + .045 - s * l, y, z), (c + .045 + s * l, y, z - .022), .0022, fi)
    # robe d'apparât : bordeaux et écru, galons rouille et or, lacet croisé à longs cordons, ceinture de médaillons
    c = x + pas; bo = ti(335, 56, 23); la = uni(335, 52, 24, .7); ec = ti(42, 34, 88); ga = image('a-galon.png', rough=.6)
    for s in (-1, 1):
        etoffe([(1.8, c + s * .135, .045, .035), (1.52, c + s * .178, .05, .045), (1.36, c + s * .19, .056, .045), (1.14, c + s * .195, .092, .05)], ec, 2, .006, .05, 36, 40, pente=s * .02)
        etoffe([(1.815, c + s * .142, .04, .04), (1.69, c + s * .152, .052, .05)], bo, 0, 0, .056, 24, 16); etoffe([(1.525, c + s * .178, .053, .05), (1.485, c + s * .181, .054, .05)], ga, 0, 0, .054, 24, 4)
    etoffe([(1.84, c, .1, .035), (1.79, c, .165, .07), (1.62, c, .138, .09), (1.38, c, .108, .085), (1.2, c, .15, .1), (.62, c, .225, .12)], image('a-robe.png', rough=.9), 7, .009, .06)
    y = .152
    for k in range(5):
        z = 1.585 - k * .044; l = .062 - k * .004
        for s in (-1, 1): tube([(c - s * l, y + .004, z), (c, y + .012, z - .022), (c + s * l, y + .004, z - .044)], .0046, la)
    for s in (-1, 1): tube([(c + s * .038, .152, 1.365), (c + s * .004, .17, 1.315), (c + s * .007, .176, 1.15), (c + s * .008, .186, 1.0), (c + s * .014, .192, .8)], .0045, la)
    balle(c, .172, 1.312, .009, la)
    for k in range(-3, 4): u = k / 3.3; px = c + u * .112; dy = .072 + .087 * math.sqrt(1 - u * u); z = 1.385 - .006 * (3 - abs(k)); cyl(px, dy + .004, z, .0175, .005, uni(220, 5, 74, .35, .7), rot=(90, 0, 0)); anneau(px, dy + .007, z, .011, .0025, uni(220, 5, 40, .4, .7)); balle(px, dy + .007, z, .004, uni(220, 5, 40, .4, .7))
def cabinet():
    mur(204, 34, 83, 'chene'); sol('chene')
    for x, z, f, c in ((1.27, 2.15, 'c-fce.png', 'miel'), (1.55, 2.15, 'c-dele.png', 'miel'), (1.27, 1.94, 'c-cles.png', 'miel'), (1.55, 1.94, 'papillons.png', 'noyer')): cadre(x, 0, z, .25, .178, f, c, .02)
    cadre(2.11, 0, 1.97, .6, .36, 'a-langues.png', 'chene', .03); n = len(objets); tenues(1.785); bpy.context.view_layer.update()
    for o in objets[n:]: o.matrix_world = Matrix.Translation((0, 0, -.1)) @ o.matrix_world
    tapis(1.45, 1.15, 1.75, .9, ton=(212, 34, 36), bord=(40, 44, 80))
    groupe('fond'); x = .6; b = 'miel'; zs, h = meuble_biblio(x, 0, 1.0, .34, 2.05, 5, b)               # vitrine
    LG = [(212, 50, 34), (4, 55, 42), (44, 66, 54), (24, 66, 50), (2, 60, 38), (140, 34, 32)]                       # dictionnaires
    for i, z in enumerate(zs):
        if i == 2:
            for k, t in enumerate(LG): boite(x - .36 + k * .1, .2, z, .085, .2, .29 - .02 * (k % 2), uni(*t, .6)); [boite(x - .36 + k * .1, .302, z + zz, .08, .004, .014, uni(42, 60, 66, .4, .6), bis=0) for zz in (.05, .22)]
            boite(x + .34, .2, z, .05, .16, .2, uni(120, 40, 40, .6), rot=(0, 9, 0))
        if i == 1: 
            tour(x - .28, .2, z, [(0, 0), (.11, 0), (.11, .02), (0, .02)], 'noyer'); tour(x - .28, .2, z + .02, [(.1, 0), (.1, .16), (.07, .25), (0, .28)], verre()); balle(x - .28, .2, z + .1, .055, uni(190, 40, 50, .2)); balle(x - .28, .2, z + .18, .035, uni(280, 30, 55, .2))
            am = uni(28, 40, 52, .6); [balle(x + .1 + .078 * math.exp(-t * .16) * math.cos(t), .24, z + .1 + .078 * math.exp(-t * .16) * math.sin(t), .034 * math.exp(-t * .14) + .004, am) for t in [k * .32 for k in range(44)]]
            for k in range(6): n = R.uniform(.09, .19); tour(x + .3 + (k % 3) * .045, .16 + (k // 3) * .06, z, [(0, 0), (.028, 0), (.028, n * .7), (0, n)], verre((285, 45, 62), .85), 6, rot=(R.uniform(-9, 9), R.uniform(-14, 14), 0))
        if i == 3:
            for s in (0, .24): cyl(x - .32 + s * .0, .2, z + s, .075, .022, bois('noyer', 'x'))
            for a in range(3): barre((x - .32 + .06 * math.cos(a * 2.1), .2 + .06 * math.sin(a * 2.1), z), (x - .32 + .06 * math.cos(a * 2.1), .2 + .06 * math.sin(a * 2.1), z + .25), .006, LAITON())
            tour(x - .32, .2, z + .022, [(0, 0), (.055, .01), (.05, .06), (.008, .11), (.05, .16), (.055, .21), (0, .218)], verre((200, 30, 86), .35)); tour(x - .32, .2, z + .024, [(0, 0), (.048, 0), (.03, .05), (0, .075)], uni(36, 60, 62))
            livres(x - .16, x + .16, .2, z, h, penche=False); balle(x + .31, .22, z + .06, .07, uni(24, 34, 74, .35), (1.3, .9, .85))
            [tour(x + .24 + k * .035, .27, z + .03, [(0, 0), (.014, .02), (0, .07)], uni(24, 40, 68 - k * 3, .4), rot=(90, 0, 0)) for k in range(5)]
        if i == 0: panier(x - .3, .2, z, .14, .2); livres(x - .1, x + .44, .2, z, h)
        if i == 4: pile(x - .28, .2, z, 4, .26, .2); lampe(x + .02, .2, z, .08, .28); pot(x + .3, .2, z, .07, .13, uni(200, 25, 62, .5), (14, .17, 110))
    for s in (-1, 1):
        boite(x + s * .245, .352, .1, .47, .006, 1.93, verre((200, 25, 94), .045), bis=0)
        for e in (-1, 1): boite(x + s * .245 + e * .225, .357, .09, .035, .02, 1.95, bois(b, 'z'))
        for z in (.09, 2.01): boite(x + s * .245, .357, z, .47, .02, .035, bois(b, 'x'))
        balle(x + s * .035, .375, 1.0, .018, LAITON())
    sabot(x - .1, .16, 2.1); sabot(x + .12, .24, 2.1)      # les sabots de la tenue franc-comtoise, sur la vitrine
    # la pièce de un euro, grande comme un tableau
    n = len(objets); cyl(0, 0, 0, .34, .035, uni(42, 55, 58, .35, .8), rot=(90, 0, 0), n=96); plaque(0, .04, -.34, .68, .68, image('euro.png', rough=.4)); m = lib._mat[('i', 'euro.png', 0)]; t = m.node_tree; im_ = [q for q in t.nodes if q.type == 'TEX_IMAGE'][0]; t.links.new(im_.outputs['Alpha'], t.nodes['Principled BSDF'].inputs['Alpha']); t.nodes['Principled BSDF'].inputs['Metallic'].default_value = .5
    bpy.context.view_layer.update(); M = Matrix.Translation((1.86, -.26, .34)) @ Matrix.Rotation(math.radians(-13), 4, 'X') @ Matrix.Rotation(math.radians(6), 4, 'Y')
    for o in objets[n:]: o.matrix_world = M @ o.matrix_world; o.visible_shadow = o.visible_diffuse = False      # pas d'ombre sur le bas des tenues
    groupe('avant'); x = 1.27; d = 1.0                     # grand globe sur pied
    b = 'noyer'
    for a in (90, 210, 330): c, s = math.cos(math.radians(a)), math.sin(math.radians(a)); tube([(x, d, .36), (x + c * .12, d + s * .1, .3), (x + c * .24, d + s * .2, 0)], .022, b)
    tour(x, d, .3, [(0, 0), (.035, 0), (.05, .1), (.03, .2), (.045, .26), (0, .26)], b); anneau(x, d, .86, .335, .014, LAITON(), rot=(90, 0, 0)); anneau(x, d, .86, .36, .022, bois(b, 'x'), rot=(0, 0, 0))
    bm = bmesh.new(); uv = bm.loops.layers.uv.new(); bmesh.ops.create_uvsphere(bm, u_segments=48, v_segments=24, radius=.31)
    for f in bm.faces:
        us = [(math.atan2(l.vert.co.y, l.vert.co.x) / (2 * math.pi)) % 1 for l in f.loops]; mx = max(us)
        for l, u in zip(f.loops, us): l[uv].uv = (u + (1 if mx - u > .5 else 0), .5 + math.asin(max(-1, min(1, l.vert.co.z / .31))) / math.pi)
    me = bpy.data.meshes.new('g'); bm.to_mesh(me); bm.free(); lib._pose(me, image('globe.png', rough=.35), (x, d, .86), (16, 14, 100), True)
    groupe('siege'); x = .63; d = 1.22; table(x, d, .72, .44, .58, 'chene', .04, .05); pile(x - .18, d, .58, 3, .24, .18); boite(x + .16, d + .02, .582, .31, .03, .43, uni(96, 26, 30, .7), rot=(-12, 0, 0)); plaque(x + .16, d + .04, .588, .297, .42, image('a-herbier.png'), rot=(-12, 0, 0)); boite(x + .16, d + .07, .58, .34, .05, .025, bois('noyer', 'x'))      # herbier A3 sur son lutrin
    groupe('appoint'); fauteuil(2.74, .55, (40, 34, 60))

GL, GH, GD = 17.0, 4.25, 1.28
def grenier():
    """grand grenier : mur de lambris, meubles de part et d'autre de la porte (x = 0 à gauche, porte au centre)"""
    larg = 10.4; c = larg / 2; mur(188, 20, 84, ('planches', 'blanchi'), larg=larg, haut=2.9)
    sol('clair', larg, 1.5)
    def tapis_gym(x, d, l, p, t): groupe('sol'); boite(x, d, 0, l, p, .018, uni(*t, .95, grain=.6), bis=.006)
    0 and tapis_gym(c - 2.6, .86, 1.75, .56, (186, 38, 46)); 0 and tapis_gym(c + 2.4, .9, 1.7, .56, (330, 34, 60))
    groupe('planning'); x = c - 1.1; ro = uni(38, 30, 58, .95)      # pancarte : une planche peinte par sport, deux cordes
    for s in (-1, 1): barre((x + s * .3, .035, .85), (x + s * .3, .035, 2.02), .011, ro); barre((x + s * .3, .035, 2.02), (x, .035, 2.14), .011, ro)
    balle(x, .05, 2.14, .026, FER())
    for k in range(6): z = 1.83 - k * .2; boite(x, .035, z, .8, .03, .178, bois('miel', 'x'), bis=.008); plaque(x, .053, z + .006, .785, .166, image(f'a-sport{k}.png'))
    groupe('espalier'); x = c - 2.35; b = 'miel'                          # espalier de bois
    for s in (-1, 0, 1): boite(x + s * .52, .07, 0, .05, .12, 1.72 + (0 if s else 0), bois(b, 'z'))
    for k in range(9): barre((x - .54, .13, .16 + k * .18), (x + .54, .13, .16 + k * .18), .018, bois('clair', 'x'))
    rideau_tissu(x + .28, .16, .92, .3, .5, uni(12, 48, 62, .98, grain=1), 2, .02)
    groupe('ballon'); balle(c - 3.42, .5, .36, .36, uni(24, 62, 58, .4)); [anneau(c - 3.42, .5, .36 + z, math.sqrt(.36 ** 2 - z * z), .006, uni(24, 60, 50, .5), rot=(0, 0, 0)) for z in (-.2, -.1, 0, .1, .2)]
    groupe('halteres'); x = c + 1.45; d = .4                             # râtelier : boutons de chemise sur allumettes
    for s in (-1, 1): boite(x + s * .56, d - .1, 0, .06, .08, .86, bois(b, 'z')); boite(x + s * .56, d, 0, .06, .46, .05, bois(b, 'y'))
    for z in (.32, .7): boite(x, d - .04, z, 1.16, .05, .05, bois(b, 'x')); boite(x, d + .1, z - .03, 1.16, .05, .05, bois(b, 'x'))
    def halt(px, z, r, t, t2, dd=d + .03):
        barre((px - .17, dd, z), (px + .17, dd, z), .017, bois('clair', 'x')); balle(px + .19, dd, z, .028, uni(6, 62, 46, .7), (1.3, 1, 1))
        for s in (-1, 1):
            cyl(px + s * .1 - .0125, dd, z, r, .025, uni(*t, .3), rot=(0, 90, 0)); anneau(px + s * .1, dd, z, r * .93, .012, uni(*t2, .3), rot=(0, 90, 0))
    n = len(objets)
    for px, z, r, t, t2 in ((x - .28, .47, .13, (204, 45, 52), (204, 45, 40)), (x + .26, .47, .13, (42, 60, 62), (42, 55, 48)), (x - .28, .85, .11, (350, 46, 60), (350, 46, 46)), (x + .26, .85, .11, (150, 26, 52), (150, 28, 38))): halt(px, z, r, t, t2)
    # un grand haltère-bouton de face, avec ses quatre trous
    px = x + .02; r = .17
    groupe('bouton'); px = c + 1.45
    n = len(objets); cyl(0, 0, 0, r, .03, uni(42, 34, 84, .25), rot=(90, 0, 0), n=64); anneau(0, .03, 0, r * .9, .016, uni(42, 34, 76, .25)); [cyl(a * .045, .031, bb * .045, .02, .004, uni(30, 20, 26), rot=(90, 0, 0)) for a in (-1, 1) for bb in (-1, 1)]; barre((0, -.34, 0), (0, .1, 0), .018, bois('clair', 'y')); balle(0, .11, 0, .03, uni(6, 62, 46, .7)); cyl(0, -.24, 0, r, .03, uni(42, 34, 84, .25), rot=(90, 0, 0), n=64); tourner(objets[n:], px, d + .5, 38); [setattr(o, 'location', o.location + Vector((0, 0, r))) for o in objets[n:]]
    groupe('banc'); x = c + 2.98; d = .45; boite(x, d, .42, 1.05, .3, .08, uni(8, 40, 46, .7), bis=.03); boite(x, d, .37, 1.0, .26, .05, bois(b, 'x')); pieds(x, d, .9, .26, .38, .06, b, .04); boite(x - .28, d, .5, .3, .24, .07, uni(40, 34, 84, .98, grain=1), bis=.03); tour(x + .28, d, .5, [(0, 0), (.04, 0), (.042, .17), (.02, .2), (.02, .23), (0, .23)], uni(196, 50, 46, .3)); cyl(x + .28, d, .72, .024, .03, uni(42, 30, 88))
    groupe('panier'); x = c + 4.72; d = .45; panier(x, d, 0, .22, .36); [cyl(x + a, d + e, .08, .062, .56, uni(*t, .95), rot=(r1, r2, 0)) for a, e, t, r1, r2 in ((-.08, 0, (186, 38, 46), 4, -8), (.07, .02, (330, 34, 60), -3, 7), (0, -.09, (96, 26, 48), 8, 2))]
    groupe('poids')                                                     # poids à poignée et corde à sauter
    for dx, r, t in ((0, .13, (204, 40, 40)), (.3, .105, (42, 58, 56)), (.53, .085, (350, 42, 52))):
        balle(c + 3.72 + dx, .45, r * .93, r, uni(*t, .4), (1, 1, .95)); anneau(c + 3.72 + dx, .45, r * 2.05, r * .55, .017, FER())
    groupe('velo'); x = c - 4.55; d = .45; ca = uni(186, 34, 40, .35); fe = FER()      # vélo d'appartement
    for s in (-1, 1): boite(x + s * .42, d, 0, .07, .46, .05, bois(b, 'y'))
    boite(x, d, .05, .9, .08, .06, bois(b, 'x')); anneau(x + .3, d, .37, .25, .024, ca); anneau(x + .3, d, .37, .2, .02, fe); [barre((x + .3, d, .37), (x + .3 + .24 * math.cos(k * math.pi / 4), d, .37 + .24 * math.sin(k * math.pi / 4)), .006, ACIER()) for k in range(8)]; cyl(x + .3, d + .04, .37, .04, .08, LAITON(), rot=(90, 0, 0))
    barre((x + .3, d + .05, .08), (x + .38, d + .05, 1.02), .024, ca); barre((x - .1, d, .1), (x - .24, d, .84), .026, ca); barre((x - .06, d + .03, .32), (x + .34, d + .03, .62), .024, ca)
    tube([(x + .38, d - .2, 1.02), (x + .5, d - .18, 1.12), (x + .38, d, 1.04), (x + .5, d + .18, 1.12), (x + .38, d + .2, 1.02)], .018, uni(20, 30, 22, .7)); boite(x + .37, d + .03, 1.06, .05, .16, .12, fe, rot=(0, -20, 0))
    balle(x - .25, d, .89, .13, uni(20, 44, 30, .6), (1.2, .85, .42)); anneau(x + .0, d + .07, .33, .1, .014, fe); barre((x, d + .1, .33), (x + .1, d + .1, .19), .014, ACIER()); boite(x + .11, d + .15, .16, .1, .09, .03, uni(20, 30, 22))
    return larg
SALLES = dict(bibliotheque=bibliotheque, projection=projection, jeux=jeux, piste=piste, atelier=atelier, etabli=etabli, refuge=refuge, cabinet=cabinet, grenier=grenier)
if __name__ == '__main__':
    qui = sys.argv[1]; ppm = int(sys.argv[2]) if len(sys.argv) > 2 else 120; ns = int(sys.argv[3]) if len(sys.argv) > 3 else 24; pa = sys.argv[4].split(',') if len(sys.argv) > 4 else None; s = ICI + f'/rendus{ppm}'
    for n in (SALLES if qui == 'toutes' else qui.split(',')):
        neuf(); g = SALLES[n]()
        if n == 'grenier': rendre(n, s, ppm, ns, g, 2.9, 1.5, pa, ombres=False)
        else: rendre(n, s, ppm, ns, parties=pa, ombres={'mur', 'sol', 'fond'} if n == 'cabinet' else True)      # cabinet : l'ombre du fauteuil couperait les tenues
        print('FAIT', n, sorted({o['g'] for o in objets}), flush=True)
