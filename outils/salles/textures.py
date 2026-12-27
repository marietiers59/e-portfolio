"""Images posées sur les objets : ticket, timbre, carte, affiches, planning, partition, certificats…"""
import math, random, os
from PIL import Image, ImageChops, ImageDraw, ImageFont, ImageFilter
T = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'tex/'); R = random.Random(3)
S = os.environ['SAE_BYCLOWATT'].rstrip('/') + '/'                 # dossier de la SAÉ BycloWatt (affiches, police), hors du dépôt; OLD = S + 'autre brouillons versions éditables etc/OLD/'; IMG = S + 'SAE_COM_final/SAE_COM/img/'
F = S + 'SAE_COM_final/SAE_COM/style/font/'
def po(t, g=False, i=False): return ImageFont.truetype(F + ('Trebuchet MS Bold.ttf' if g else 'Trebuchet MS Italic.ttf' if i else 'Trebuchet MS.ttf'), t)
def feuille(l, h, c=(250, 246, 234)): im = Image.new('RGB', (l, h), c); return im, ImageDraw.Draw(im)
def mil(d, x, y, t, f, c): d.text((x, y), t, font=f, fill=c, anchor='mm')
def lignes(d, x0, x1, y0, n, pas, c, w=2):
    for k in range(n): d.line([(x0, y0 + k * pas), (x0 + (x1 - x0) * R.uniform(.72, 1), y0 + k * pas)], fill=c, width=w)
# ticket de caisse : l'écran de cinéma
im, d = feuille(1000, 620, (252, 251, 246)); g = (120, 118, 122)
mil(d, 500, 60, 'MERCI DE VOTRE VISITE', po(44, True), g); 
for k, (a, b) in enumerate([('1 SEANCE COMEDIE', '6,50'), ('1 POPCORN', '3,20'), ('2 AVENTURES', '13,00'), ('1 FANTASTIQUE', '6,50'), ('1 ANIMATION', '6,50')]):
    d.text((90, 130 + k * 62), a, font=po(40), fill=g); d.text((910, 130 + k * 62), b, font=po(40), fill=g, anchor='ra')
d.line([(80, 455), (920, 455)], fill=g, width=4); d.text((90, 470), 'TOTAL', font=po(50, True), fill=g); d.text((910, 470), '35,70', font=po(50, True), fill=g, anchor='ra')
x = 180
while x < 820: w = R.choice((4, 6, 10)); d.rectangle([x, 548, x + w, 604], fill=g); x += w + R.choice((5, 8, 11))
im.save(T + 'ticket.png')
# timbre-poste : le plateau de jeu
im, d = feuille(700, 700, (250, 247, 238)); d.rectangle([50, 50, 650, 650], fill=(196, 222, 186))
d.rectangle([50, 50, 650, 300], fill=(178, 212, 232)); d.polygon([(50, 330), (220, 170), (330, 270), (470, 130), (650, 320), (650, 420), (50, 420)], fill=(140, 168, 160)); d.ellipse([90, 300, 760, 720], fill=(150, 190, 120)); d.rectangle([650, 0, 700, 700], fill=(250, 247, 238)); d.rectangle([0, 650, 700, 700], fill=(250, 247, 238))
P = [(110 + 60 * i, 600 - 55 * math.sin(i * .9)) for i in range(9)] + [(560 - 58 * i, 440 - 40 * math.sin(i * .8)) for i in range(8)]
for i, (a, b) in enumerate(P): d.ellipse([a - 24, b - 24, a + 24, b + 24], fill=[(214, 90, 80), (246, 214, 110), (250, 246, 236), (92, 140, 190)][i % 4], outline=(90, 70, 50), width=4)
d.text((640, 62), '1,00', font=po(74, True), fill=(120, 60, 50), anchor='ra'); d.text((66, 66), 'POSTES', font=po(46, True), fill=(120, 60, 50))
im = im.convert('RGBA'); m = Image.new('L', im.size, 255); dm = ImageDraw.Draw(m)
for k in range(15):
    for a, b in ((k * 50, 0), (k * 50, 700), (0, k * 50), (700, k * 50)): dm.ellipse([a - 14, b - 14, a + 14, b + 14], fill=0)
im.putalpha(m); im.save(T + 'timbre.png')
# carte annotée
im, d = feuille(1200, 800, (238, 232, 206))
def bosse(x, y): return sum(a * math.exp(-((x - p) ** 2 + (y - q) ** 2) / s) for p, q, a, s in BO)
BO = [(300, 260, 1, 30000), (820, 480, 1.2, 50000), (980, 130, .7, 18000), (420, 640, .8, 26000), (120, 560, .5, 16000)]
px = im.load(); V = [[bosse(x, y) for x in range(1200)] for y in range(800)]
for y in range(800):
    for x in range(1200):
        v = V[y][x]; c = (204, 220, 170) if v > .28 else (234, 230, 200); 
        if v > .75: c = (214, 206, 160)
        if int(v * 11) != int(V[y - 1][x] * 11) or int(v * 11) != int(V[y][x - 1] * 11): c = (186, 146, 96)
        px[x, y] = c
riv = [(x, 400 + 90 * math.sin(x / 130) + 40 * math.sin(x / 50)) for x in range(0, 1201, 10)]; d.line(riv, fill=(104, 158, 200), width=14, joint='curve')
d.line([(60, 760), (260, 430), (520, 520), (700, 250), (1130, 90)], fill=(250, 250, 244), width=16, joint='curve'); d.line([(60, 760), (260, 430), (520, 520), (700, 250), (1130, 90)], fill=(220, 150, 70), width=8, joint='curve')
rg = (196, 48, 48); pts = [(180, 250), (330, 330), (470, 300), (620, 420), (800, 380), (940, 560)]
for a, b in zip(pts, pts[1:]):
    for k in range(0, 10, 2): d.line([(a[0] + (b[0] - a[0]) * k / 10, a[1] + (b[1] - a[1]) * k / 10), (a[0] + (b[0] - a[0]) * (k + 1.2) / 10, a[1] + (b[1] - a[1]) * (k + 1.2) / 10)], fill=rg, width=10)
for a, b in pts: d.ellipse([a - 17, b - 17, a + 17, b + 17], outline=rg, width=8)
for a, b, l, h in ((850, 620, 170, 100), (70, 60, 190, 110), (560, 90, 150, 90)): d.rectangle([a, b, a + l, b + h], fill=(250, 226, 120)); lignes(d, a + 12, a + l - 12, b + 24, 3, 24, (90, 80, 90), 5)
d.rectangle([0, 0, 1199, 799], outline=(120, 100, 70), width=14); im.save(T + 'carte.png')
# affiches BycloWatt (dessins de Marie), sur papier
def affiche(nom, f, fond, titre=''):
    im, d = feuille(600, 800, fond); a = Image.open(f).convert('RGBA'); a.thumbnail((560, 700))
    b = Image.new('RGBA', a.size, fond + (255,)); b.alpha_composite(a); im.paste(b.convert('RGB'), ((600 - a.width) // 2, 40 + (700 - a.height) // 2 - 30))
    if titre: mil(d, 300, 725, titre, po(54, True), (70, 60, 90))
    im.save(T + nom)
affiche('aff-carrousel.png', OLD + 'carrousel_dessin.png', (255, 255, 255), 'Le carrousel')
def remplir(nom, f, l=600, h=600, titre=''):
    a = Image.open(f).convert('RGB'); k = max(l / a.width, h / a.height); a = a.resize((int(a.width * k) + 1, int(a.height * k) + 1)); x = (a.width - l) // 2; y = (a.height - h) // 2
    im, d = feuille(l + 60, h + 200, (250, 247, 240)); im.paste(a.crop((x, y, x + l, y + h)), (30, 30)); mil(d, l // 2 + 30, h + 110, titre, po(56, True), (70, 60, 90)); im.save(T + nom)
remplir('aff-velo.png', IMG + 'velomix.png', 640, 560, 'Le vélo mixeur'); remplir('aff-danse.png', IMG + 'danceFloor.webp', 640, 560, 'La piste de danse')
# planche de croquis : mécanisme, visage, plante, au crayon
def croquis(nom, l, h, page=False):
    im, d = feuille(l, h, (248, 243, 230)); c = (92, 84, 88)
    def cercle(x, y, r, w=4): d.ellipse([x - r, y - r, x + r, y + r], outline=c, width=w)
    x, y = l * .3, h * .36; r = l * .17
    for k in range(12):
        a = k * math.pi / 6; d.line([(x + r * math.cos(a), y + r * math.sin(a)), (x + r * 1.2 * math.cos(a), y + r * 1.2 * math.sin(a))], fill=c, width=int(l / 40))
    cercle(x, y, r, 6); cercle(x, y, r * .35); cercle(x + r * 1.9, y + r * .8, r * .6, 5)
    for k in range(9): a = k * .7; d.line([(x + r * 1.9 + r * .6 * math.cos(a), y + r * .8 + r * .6 * math.sin(a)), (x + r * 1.9 + r * .78 * math.cos(a), y + r * .8 + r * .78 * math.sin(a))], fill=c, width=int(l / 60))
    d.line([(l * .7, h * .92), (l * .72, h * .6), (l * .66, h * .45)], fill=c, width=6)
    for k in range(6): yy = h * (.55 + k * .06); s = 1 if k % 2 else -1; d.ellipse([l * .71 + (0 if s > 0 else -l * .16), yy, l * .71 + (l * .16 if s > 0 else 0), yy + h * .045], outline=c, width=4)
    lignes(d, l * .08, l * .5, h * .72, 5, h * .045, (150, 140, 140), 3)
    im.save(T + nom)
croquis('croquis.png', 600, 800); croquis('carnet.png', 700, 500)
im, d = feuille(700, 500, (250, 245, 230)); lignes(d, 50, 320, 60, 12, 34, (90, 84, 110), 3); lignes(d, 385, 655, 60, 12, 34, (90, 84, 110), 3); d.line([(350, 0), (350, 500)], fill=(200, 190, 170), width=6); im.save(T + 'manuscrit.png')
im, d = feuille(500, 680, (252, 248, 236)); mil(d, 250, 60, 'Sonnet', po(50, i=True), (90, 60, 70))
y = 120
for n in (4, 4, 3, 3): lignes(d, 80, 420, y, n, 28, (90, 80, 90), 4); y += n * 28 + 26
im.save(T + 'sonnet.png')
# paysage peint : cadre et chevalet
im, d = feuille(800, 600, (196, 218, 232))
for y in range(300): d.line([(0, y), (800, y)], fill=(150 + y // 4, 190 + y // 8, 226))
for k, (b, a, c) in enumerate([(300, 60, (150, 170, 186)), (350, 45, (138, 170, 140)), (420, 30, (166, 186, 112)), (500, 18, (214, 190, 96))]):
    d.polygon([(0, 600)] + [(x, b + a * math.sin(x / (150 - 20 * k) + k * 2)) for x in range(0, 801, 8)] + [(800, 600)], fill=c)
d.rectangle([520, 330, 640, 410], fill=(236, 224, 204)); d.polygon([(505, 335), (580, 275), (655, 335)], fill=(178, 92, 66)); d.rectangle([570, 365, 595, 410], fill=(110, 76, 54))
for x, y, r in ((130, 350, 60), (190, 372, 44), (710, 390, 50)): d.rectangle([x - 6, y + r - 10, x + 6, y + r + 46], fill=(100, 74, 54)); d.ellipse([x - r, y - r, x + r, y + r], fill=(92, 134, 84)); d.ellipse([x - r * .7, y - r * .9, x + r * .4, y + r * .1], fill=(120, 160, 98))
im = im.filter(ImageFilter.ModeFilter(9)); im.save(T + 'peinture.png')
# planning
im, d = feuille(700, 900, (252, 250, 244)); d.rectangle([0, 0, 700, 130], fill=(74, 138, 150)); mil(d, 350, 66, 'Planning sport', po(64, True), (255, 255, 255))
J = 'lun mar mer jeu ven sam dim'.split(); C = {1: ('Pilates 1 h', (246, 206, 130)), 3: ('Gym 1 h', (186, 216, 160)), 5: ('Fitness 1 h 30', (236, 168, 150))}
for k, j in enumerate(J):
    y = 160 + k * 102; d.rectangle([30, y, 670, y + 88], outline=(150, 160, 164), width=4); d.ellipse([70, y + 26, 106, y + 62], outline=(120, 130, 134), width=5)
    if k in C: d.rounded_rectangle([200, y + 10, 650, y + 78], 16, fill=C[k][1]); mil(d, 425, y + 44, C[k][0], po(46, True), (70, 60, 56))
im.save(T + 'planning.png')
# partition, billet, montage, clap, certificats, pièce
im, d = feuille(700, 480, (252, 249, 238)); 
for p in (0, 350):
    for r in range(4):
        y = 60 + r * 105
        for k in range(5): d.line([(p + 30, y + k * 11), (p + 320, y + k * 11)], fill=(70, 66, 70), width=2)
        for k in range(8): x = p + 60 + k * 33; yy = y + R.randint(0, 5) * 9; d.ellipse([x, yy, x + 16, yy + 12], fill=(40, 36, 40)); d.line([(x + 15, yy + 5), (x + 15, yy - 30)], fill=(40, 36, 40), width=3)
im.save(T + 'partition.png')
im, d = feuille(900, 400, (248, 226, 150)); d.rectangle([0, 0, 900, 400], outline=(180, 60, 90), width=22); mil(d, 400, 90, 'Stars 80 vs Stars 90', po(66, True), (150, 40, 80)); mil(d, 400, 180, 'La Grande Battle', po(60, i=True), (90, 50, 110)); mil(d, 400, 300, '7 juin 2025, premier rang', po(48), (80, 60, 60))
for y in range(20, 400, 26): d.ellipse([770, y, 782, y + 12], fill=(180, 60, 90))
im.save(T + 'billet.png')
im, d = feuille(960, 560, (44, 48, 60)); a = Image.open(OLD + 'carrousel_3D_2.png').convert('RGB').resize((470, 300)); im.paste(a, (440, 24)); d.rectangle([24, 24, 416, 324], fill=(66, 72, 88))
for k in range(6): d.rectangle([44 + (k % 3) * 124, 44 + (k // 3) * 140, 154 + (k % 3) * 124, 164 + (k // 3) * 140], fill=[(214, 150, 110), (130, 170, 200), (160, 190, 130)][k % 3])
for r, c in enumerate([(222, 130, 90), (110, 160, 210), (130, 190, 130)]):
    x = 24
    while x < 900: w = R.randint(60, 220); d.rounded_rectangle([x, 356 + r * 64, min(x + w, 936), 410 + r * 64], 8, fill=c); x += w + R.choice((6, 6, 40))
d.line([(520, 340), (520, 556)], fill=(255, 240, 160), width=6); im.save(T + 'montage.png')
im, d = feuille(700, 440, (38, 38, 44)); b = (236, 234, 226)
for k, t in enumerate(('FILM  Mon univers', 'SCÈNE  4   PRISE  2', 'RÉAL.  M. Tiers')): d.text((40, 50 + k * 130), t, font=po(62, True), fill=b); d.line([(30, 150 + k * 130), (670, 150 + k * 130)], fill=b, width=5)
im.save(T + 'clap.png')
def certif(nom, titre, c):
    im, d = feuille(800, 580, (252, 249, 240)); d.rectangle([22, 22, 778, 558], outline=c, width=12); d.rectangle([44, 44, 756, 536], outline=c, width=3); mil(d, 400, 130, titre, po(82, True), c)
    for k in range(4): d.line([(200 + 30 * (k % 2), 220 + k * 48), (600 - 30 * (k % 2), 220 + k * 48)], fill=(130, 126, 130), width=7)
    d.ellipse([610, 400, 710, 500], fill=c); im.save(T + nom)
certif('c-fce.png', 'Cambridge FCE', (52, 88, 130)); certif('c-cles.png', 'CLES 2', (120, 84, 130)); certif('c-dele.png', 'DELE B2', (176, 84, 60))
im, d = feuille(700, 700, (0, 0, 0)); im = Image.new('RGBA', (700, 700), (0, 0, 0, 0)); d = ImageDraw.Draw(im); d.ellipse([0, 0, 699, 699], fill=(214, 176, 92, 255)); d.ellipse([105, 105, 595, 595], fill=(196, 198, 202, 255))
for k in range(12): a = k * math.pi / 6; x = 350 + 296 * math.cos(a); y = 350 + 296 * math.sin(a); d.regular_polygon((x, y, 20), 5, fill=(240, 212, 140, 255))
d.text((235, 350), '1', font=po(400, True), fill=(140, 142, 150, 255), anchor='mm'); d.text((440, 390), 'EURO', font=po(92, True), fill=(140, 142, 150, 255), anchor='mm'); im.save(T + 'euro.png')
# herbier, papillons, globe, cible
im, d = feuille(500, 680, (246, 240, 222)); d.line([(250, 600), (240, 330), (270, 110)], fill=(96, 112, 66), width=9)
for k in range(9): y = 540 - k * 48; s = 1 if k % 2 else -1; w = 130 - k * 9; d.polygon([(250, y), (250 + s * w * .5, y - 62), (250 + s * w, y - 52), (250 + s * w * .6, y - 14)], fill=(112 + k * 3, 136, 78))
lignes(d, 280, 450, 610, 2, 26, (110, 90, 70), 4); im.save(T + 'herbier.png')
im, d = feuille(700, 520, (248, 244, 232))
for k, c in enumerate([(70, 120, 180), (222, 140, 60), (150, 90, 140), (110, 150, 90), (200, 80, 70), (230, 190, 90)]):
    x = 125 + (k % 3) * 225; y = 140 + (k // 3) * 240
    for s in (-1, 1): d.polygon([(x, y), (x + s * 84, y - 72), (x + s * 92, y - 6), (x + s * 14, y + 14)], fill=c); d.polygon([(x, y), (x + s * 62, y + 20), (x + s * 48, y + 72), (x + s * 8, y + 44)], fill=tuple(int(v * .82) for v in c)); d.ellipse([x + s * 60 - 9, y - 42, x + s * 60 + 9, y - 24], fill=(250, 244, 226))
    d.line([(x, y - 34), (x, y + 52)], fill=(50, 40, 40), width=11)
im.save(T + 'papillons.png')
im, d = feuille(1024, 512, (128, 176, 206))
for cs in ([(470, 90), (560, 70), (640, 60), (820, 70), (900, 130), (840, 220), (760, 270), (700, 210), (620, 190), (560, 180), (500, 160)], [(480, 190), (580, 190), (640, 260), (590, 390), (550, 400), (520, 290), (460, 250)], [(120, 70), (280, 60), (330, 130), (260, 180), (220, 240), (160, 180), (90, 120)], [(260, 250), (350, 300), (320, 380), (285, 460), (260, 360)], [(820, 330), (900, 330), (920, 390), (840, 400)]):
    d.polygon(cs, fill=(222, 200, 144)); d.line(cs + cs[:1], fill=(170, 136, 84), width=4)
for k in range(1, 12): d.line([(k * 85, 0), (k * 85, 512)], fill=(150, 190, 212), width=1)
d.rectangle([462, 128, 500, 158], fill=(206, 90, 70)); im.save(T + 'globe.png')
# affiche de film dessinée (aventure), étiquettes de jeux
im, d = feuille(500, 720, (232, 172, 96)); d.ellipse([120, 90, 380, 350], fill=(250, 220, 150)); d.polygon([(0, 520), (130, 300), (230, 440), (350, 250), (500, 500), (500, 720), (0, 720)], fill=(120, 74, 66)); d.polygon([(0, 720), (0, 600), (250, 540), (500, 610), (500, 720)], fill=(70, 50, 56)); d.ellipse([222, 470, 278, 526], fill=(44, 34, 40)); d.rectangle([232, 520, 268, 596], fill=(44, 34, 40)); d.ellipse([200, 470, 300, 492], fill=(44, 34, 40)); mil(d, 250, 660, 'L’aventure', po(70, True), (250, 226, 170)); im.save(T + 'film.png')
for k, (n, a, b) in enumerate([('Rire', (206, 84, 70), (250, 222, 140)), ('Mimes', (70, 124, 150), (246, 238, 214)), ('Énigmes', (96, 130, 84), (248, 226, 150)), ('Donjons', (110, 72, 112), (236, 196, 110)), ('Défis', (222, 156, 64), (90, 54, 50)), ('Contes', (60, 84, 120), (240, 210, 170))]):
    im, d = feuille(600, 150, a); mil(d, 300, 72, n, po(100, True), b); d.rectangle([8, 8, 592, 142], outline=b, width=6); im.save(T + f'jeu{k}.png')
im, d = feuille(400, 260, (160, 60, 66)); d.rectangle([16, 16, 384, 244], outline=(246, 214, 130), width=10); mil(d, 200, 90, 'Juke-box', po(74, True), (250, 226, 150)); 
for k in range(5): d.rounded_rectangle([44 + k * 66, 150, 96 + k * 66, 216], 10, fill=[(250, 200, 90), (110, 180, 190), (236, 130, 110), (150, 190, 110), (240, 230, 200)][k])
im.save(T + 'jukebox.png')
print('textures', len(os.listdir(T)))
# papier peint de la salle de jeux : projections de peinture multicolores sur blanc pur. Chaque « coup de pinceau » a sa teinte,
# sa direction et sa force : grosses gouttes près du point d'impact, éclats allongés dans le sens du jet, bruine de plus en plus fine.
def projections(nom, larg=4.94, haut=2.9, ppm=460, coups=250, graine=5):
    r = random.Random(graine); s = 2; k = ppm * s; L, H = int(larg * ppm) * s, int(haut * ppm) * s; im = Image.new('RGB', (L, H), 'white')
    teintes = [(240, 24, 62), (252, 214, 16), (252, 128, 22), (232, 26, 176), (48, 58, 232), (22, 196, 226), (150, 214, 60), (66, 140, 236)]
    def goutte(d, x, y, t, a, e):                                       # tache de rayon t, étirée e fois dans la direction a ; bord irrégulier, langues d'un seul côté
        ca, sa = math.cos(a), math.sin(a); p = [r.uniform(0, 6.28) for _ in range(4)]; q = [r.uniform(0, .11) for _ in range(4)]; pts = []
        for i in range(56):
            b = i * math.pi / 28; v = 1 + sum(q[j] * math.sin((j + 2) * b + p[j]) for j in range(4)) * min(1, t / (.006 * k))
            u, w = t * v * math.cos(b) * e, t * v * math.sin(b) / e ** .5; pts.append((x + u * ca - w * sa, y + u * sa + w * ca))
        d.polygon(pts, fill=255)
        if t > .011 * k:
            for _ in range(r.choice((0, 1, 2, 3, 4, 6))):
                b = a + r.gauss(0, 1.1); l = t * r.uniform(1.2, 2.6) * (e if abs(b - a) < .6 else 1); g = t * r.uniform(.05, .2); cb, sb = math.cos(b), math.sin(b)
                d.polygon([(x + t * .7 * cb - g * 2 * sb, y + t * .7 * sb + g * 2 * cb), (x + l * cb, y + l * sb), (x + t * .7 * cb + g * 2 * sb, y + t * .7 * sb - g * 2 * cb)], fill=255)
                g *= r.uniform(.6, 1.5); d.ellipse([x + l * cb - g, y + l * sb - g, x + l * cb + g, y + l * sb + g], fill=255)
    def poser(c, tirer):                                                # encre translucide : les teintes se mêlent où elles se croisent
        nonlocal im
        m = Image.new('L', (L, H), 0); tirer(ImageDraw.Draw(m)); im = ImageChops.multiply(im, Image.composite(Image.new('RGB', (L, H), c), Image.new('RGB', (L, H), 'white'), m))
    jets = [[] for _ in teintes]
    for n in range(coups): jets[n % 8].append((*max(((r.uniform(-.1, larg + .1), r.uniform(-.1, haut + .1)) for _ in range(3)), key=lambda p: min([(p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 for j in jets for q in j] or [0])), r.uniform(0, 6.28), r.lognormvariate(0, .55)))
    for c, js in zip(teintes, jets):
        def tirer(d):
            for x, y, a, f in js:
                if r.random() < .45: goutte(d, x * k, y * k, min(.032, .014 * f * r.uniform(.8, 1.5)) * k, a, r.uniform(1, 1.25))
                for _ in range(int(r.uniform(14, 60) * f ** .5)):
                    l = abs(r.gauss(0, .3)) * f ** .4 + .02; b = a + r.gauss(0, .55 if r.random() < .7 else 2)
                    t = min(.024, r.lognormvariate(-5.75, .75)) * (1.15 - min(.8, l)); goutte(d, (x + l * math.cos(b)) * k, (y + l * math.sin(b)) * k, max(.0009, t) * k, b, r.choice((1, 1, 1.05, 1.15, 1.4, 1.9)))
            for _ in range(int(larg * haut * 45)): t = r.uniform(.0008, .0028) * k; x, y = r.uniform(0, L), r.uniform(0, H); d.ellipse([x - t, y - t, x + t, y + t], fill=255)
        poser(c, tirer)
    im.resize((L // s, H // s), Image.LANCZOS).save(T + nom)
projections('gouttelettes.png')
