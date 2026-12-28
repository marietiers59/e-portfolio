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
for k, (a, b) in enumerate([('LES VISITEURS', '6,50'), ('DA VINCI CODE', '6,50'), ('HARRY POTTER', '6,50'), ('TOY STORY', '6,50'), ('READY PLAYER ONE', '6,50'), ('POPCORN', '3,20')]):
    d.text((90, 108 + k * 57), a, font=po(44, True), fill=g); d.text((910, 108 + k * 57), b, font=po(44), fill=g, anchor='ra')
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
# affichages de chaque pièce : mots courts et gros, le détail est dans la fiche de la pièce
def ardoise(l, h, fond=(46, 58, 54)):
    """ardoise d'écolier : fond mat, traces d'éponge"""
    im, d = feuille(l, h, fond); v = Image.new('L', (l, h), 0); dv = ImageDraw.Draw(v)
    for k in range(26): x, y, a = R.uniform(-.2, 1) * l, R.uniform(0, 1) * h, R.uniform(.2, .6) * l; dv.line([(x, y), (x + a, y - R.uniform(-.1, .1) * h)], fill=R.randint(14, 34), width=R.randint(30, 80))
    im.paste((214, 220, 214), mask=v.filter(ImageFilter.GaussianBlur(22))); return im, ImageDraw.Draw(im)
def tableau(nom, l, h, titre, rangs, papier=None, t=78, tt=92, marge=60):
    """titre souligné puis une ligne par rang : (texte, couleur, gras) ou (texte à gauche, couleur, gras, texte à droite)"""
    im, d = (feuille(l, h, papier) if papier else ardoise(l, h)); c = (70, 56, 50) if papier else (248, 246, 236)
    while d.textlength(titre, font=po(tt, True)) > l - 2 * marge: tt -= 2
    mil(d, l / 2, 40 + tt * .6, titre, po(tt, True), c); y = 40 + tt * 1.28
    P_ = [(marge + (l - 2 * marge) * k / 30, y + 5 * math.sin(k * .7)) for k in range(31)]; d.line(P_, fill=(196, 96, 70) if papier else (238, 190, 96), width=8, joint='curve'); y += 26
    pas = (h - y - 34) / len(rangs)
    for k, r in enumerate(rangs):
        u = t; droite = r[3] if len(r) > 3 else ''
        while d.textlength(r[0], font=po(u, r[2])) + (d.textlength(droite, font=po(u)) + 40 if droite else 0) > l - 2 * marge: u -= 2
        yy = y + pas * (k + .5)
        if droite: d.text((marge, yy), r[0], font=po(u, r[2]), fill=r[1], anchor='lm'); d.text((l - marge, yy), droite, font=po(u), fill=c, anchor='rm')
        else: mil(d, l / 2, yy, r[0], po(u, r[2]), r[1])
    im.save(T + nom)
BL, JA, RO, VE, BU = (248, 246, 236), (250, 216, 120), (246, 172, 160), (178, 222, 160), (164, 208, 236)       # craies
tableau('a-lectures.png', 820, 1000, 'Mes lectures', [('Dan Brown', (150, 52, 46), True), ('Harry Potter', (44, 84, 130), True), ('Tolkien', (62, 104, 62), True), ('Astérix, Tintin, Gaston', (120, 76, 30), True), ('Science & Vie', (106, 60, 120), True), ('atlas, encyclopédies', (40, 104, 108), True)], (250, 243, 222), 88, 104, 46)
tableau('a-jeux.png', 820, 960, 'À vous de jouer !', [('ambiance', JA, True), ('culture générale', RO, True), ('plateau', VE, True), ('cartes', BU, True), ('énigmes', BL, True)], None, 104, 104, 46)
tableau('a-musique.png', 960, 920, 'Ma musique', [('flûte à bec', JA, True, '4 ans'), ('batterie', RO, True, '2 ans'), ('violon', VE, True, '2 ans'), ('piano', BU, True, '1 an'), ('solfège', BL, True, '1er cycle'), ('karaoké', JA, True, 'solo, groupe')], None, 100, 112, 50)
tableau('a-langues.png', 900, 540, '22 pays et territoires', [('anglais, espagnol', (150, 52, 46), True), ('italien, allemand', (44, 84, 130), True), ('néerlandais, chinois', (62, 104, 62), True)], (250, 243, 222), 84, 96, 36)
im, d = feuille(1240, 300, (244, 232, 200)); mil(d, 620, 92, '88 départements', po(130, True), (150, 52, 46)); mil(d, 620, 218, '22 pays et territoires', po(108, True), (62, 104, 62)); im.save(T + 'a-voyages.png')
# planche du chevalet : ce que Marie dessine, un pictogramme au crayon par sujet
im, d = feuille(760, 900, (252, 249, 238)); g = (88, 80, 90); mil(d, 380, 62, 'Je dessine', po(92, True), (150, 60, 80)); mil(d, 380, 134, 'depuis mes 2 ans', po(56, i=True), g); d.line([(60, 176), (700, 176)], fill=(196, 150, 160), width=6)
def seg(*p, w=7): d.line(p, fill=g, width=w, joint='curve')
def rond(x, y, r, w=7, plein=False): d.ellipse([x - r, y - r, x + r, y + r], outline=g, width=w, fill=g if plein else None)
for k, (nom, c) in enumerate([('personnages', (170, 70, 60)), ('paysages', (70, 120, 70)), ('mécanismes', (60, 96, 150)), ('squelettes', (110, 84, 130)), ('exosquelettes', (170, 110, 40)), ('véhicules', (40, 120, 124))]):
    y = 238 + k * 118; x = 110; d.text((205, y), nom, font=po(80, True), fill=c, anchor='lm')
    if k == 0: rond(x, y - 26, 20); seg((x, y - 6), (x, y + 24)); seg((x - 30, y + 6), (x + 30, y + 6)); seg((x - 22, y + 48), (x, y + 24), (x + 22, y + 48))
    if k == 1: seg((x - 55, y + 38), (x - 18, y - 24), (x + 8, y + 16), (x + 26, y - 8), (x + 55, y + 38), (x - 55, y + 38)); rond(x + 34, y - 34, 11)
    if k == 2:
        rond(x, y, 28); rond(x, y, 9)
        for a in range(8): a *= math.pi / 4; seg((x + 30 * math.cos(a), y + 30 * math.sin(a)), (x + 45 * math.cos(a), y + 45 * math.sin(a)), w=15)
    if k in (3, 4):
        rond(x, y - 32, 16); seg((x, y - 14), (x, y + 18)); [seg((x - 20, y - 8 + j * 11), (x + 20, y - 8 + j * 11), w=5) for j in range(3)]; seg((x - 16, y + 48), (x, y + 18), (x + 16, y + 48))
        if k == 4: seg((x - 38, y + 50), (x - 38, y - 14), (x - 20, y - 22), w=9); seg((x + 38, y + 50), (x + 38, y - 14), (x + 20, y - 22), w=9); [rond(x + s * 38, y + 16, 10, plein=True) for s in (-1, 1)]
    if k == 5: seg((x - 55, y + 20), (x - 50, y - 4), (x - 26, y - 8), (x - 8, y - 32), (x + 26, y - 32), (x + 42, y - 6), (x + 55, y), (x + 55, y + 20), (x - 55, y + 20)); [rond(x + s * 30, y + 24, 13, plein=True) for s in (-1, 1)]
im.save(T + 'a-dessin.png')
# plan bleu de l'inventeuse : la sellerie mobile et le robot du labyrinthe
im, d = feuille(860, 960, (44, 88, 140)); b = (236, 244, 250)
for k in range(0, 960, 40): d.line([(k, 0), (k, 960)], fill=(62, 106, 156), width=2); d.line([(0, k), (860, k)], fill=(62, 106, 156), width=2)
d.rectangle([22, 22, 838, 938], outline=b, width=6); mil(d, 430, 86, 'Mes inventions', po(100, True), b)
d.rectangle([80, 180, 370, 620], outline=b, width=8); d.line([(225, 180), (225, 440)], fill=b, width=6); d.line([(80, 440), (370, 440)], fill=b, width=6); d.line([(80, 530), (370, 530)], fill=b, width=6)      # armoire sur roulettes
for x in (125, 325): d.ellipse([x - 24, 626, x + 24, 674], outline=b, width=8)
d.line([(98, 258), (112, 246), (140, 262), (172, 258), (204, 236), (206, 262), (180, 282), (128, 284), (98, 258)], fill=b, width=7, joint='curve'); d.line([(134, 284), (126, 340), (170, 344), (174, 284)], fill=b, width=7, joint='curve'); d.line([(150, 344), (150, 380)], fill=b, width=5); d.rounded_rectangle([134, 380, 166, 408], 8, outline=b, width=6)      # selle, étrier
d.arc([258, 220, 338, 300], 180, 360, fill=b, width=8); d.line([(250, 262), (350, 262)], fill=b, width=8); d.line([(276, 330), (276, 408), (322, 408), (322, 390), (300, 382), (300, 330), (276, 330)], fill=b, width=6)      # bombe, botte
L_ = [((460, 180), (790, 180)), ((790, 180), (790, 610)), ((460, 180), (460, 610)), ((460, 610), (700, 610)), ((540, 180), (540, 440)), ((620, 260), (620, 530)), ((620, 260), (710, 260)), ((710, 350), (790, 350)), ((700, 440), (700, 610)), ((460, 530), (620, 530))]
for p, q in L_: d.line([p, q], fill=b, width=10)
Q = [(500, 490), (580, 480), (580, 220), (750, 220), (750, 305), (665, 305), (665, 395), (745, 395), (745, 650)]
for (x0, y0), (x1, y1) in zip(Q, Q[1:]):
    n = max(1, int(math.hypot(x1 - x0, y1 - y0) / 26))
    for k in range(n): x, y = x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n; d.ellipse([x - 5, y - 5, x + 5, y + 5], fill=(255, 206, 96))
d.rounded_rectangle([476, 462, 528, 514], 10, fill=(255, 206, 96)); d.ellipse([486, 474, 498, 486], fill=(44, 88, 140)); d.ellipse([506, 474, 518, 486], fill=(44, 88, 140))
mil(d, 225, 734, 'sellerie', po(74, True), b); mil(d, 225, 806, 'mobile', po(74, True), b); mil(d, 625, 734, 'robot', po(74, True), (255, 214, 120)); mil(d, 625, 806, 'Arduino', po(74, True), (255, 214, 120)); mil(d, 430, 892, 'domotique, couture, tricot', po(58), b)
im.save(T + 'a-plan.png')
# grenier : une planche peinte par sport
for k, (nom, det, fond, c) in enumerate([('Mes sports', '', (74, 138, 150), (255, 255, 255)), ('pilates', '1 h par semaine, à l’IUT', (248, 222, 160), (110, 70, 30)), ('gym d’entretien', '1 h 30 par semaine, en club', (206, 226, 184), (56, 86, 50)), ('marche rapide', 'chaque jour', (244, 200, 184), (130, 56, 44)), ('petite randonnée', 'le week-end', (200, 222, 234), (44, 78, 112)), ('bike and run', 'finisher, en duo', (222, 208, 236), (82, 56, 118))]):
    im, d = feuille(860, 190, fond)
    for j in range(40): y = R.uniform(0, 190); x = R.uniform(-200, 860); d.line([(x, y), (x + R.uniform(150, 500), y + R.uniform(-3, 3))], fill=tuple(int(v * R.uniform(.93, 1.0)) for v in fond), width=2)
    if det: mil(d, 430, 62, nom, po(98, True) if k < 5 else ImageFont.truetype(F + 'Trebuchet MS Italic.ttf', 104), c); mil(d, 430, 146, det, po(60), c)
    else: mil(d, 430, 92, nom, po(128, True), c)
    im.save(T + f'a-sport{k}.png')
# album d'herbier (A3, 69 pages) : une plante séchée, son étiquette
im, d = feuille(600, 850, (246, 240, 218)); d.rectangle([14, 14, 586, 836], outline=(196, 178, 140), width=5); v = (98, 122, 74); mil(d, 300, 80, 'Herbier', po(118, True), (92, 66, 44))
d.line([(300, 660), (292, 500), (306, 340), (298, 190)], fill=v, width=11, joint='curve')
for k in range(6):
    y = 620 - k * 74; r = 128 - k * 13
    for s in (-1, 1): d.line([(300, y), (300 + s * r, y - 56)], fill=v, width=6); d.polygon([(300 + s * 26, y - 12), (300 + s * r * .7, y - 76), (300 + s * (r + 16), y - 66), (300 + s * r * .8, y - 20)], fill=(120 + k * 6, 146, 90))
for a in range(8): a *= math.pi / 4; d.ellipse([298 + 34 * math.cos(a) - 17, 190 + 34 * math.sin(a) - 17, 298 + 34 * math.cos(a) + 17, 190 + 34 * math.sin(a) + 17], fill=(176, 120, 158))
d.ellipse([280, 172, 316, 208], fill=(222, 184, 90)); [d.rectangle([266, y, 336, y + 16], fill=(252, 250, 240), outline=(200, 190, 166)) for y in (440, 600)]
d.rectangle([90, 690, 510, 806], fill=(255, 253, 244), outline=(150, 120, 84), width=5); mil(d, 300, 748, '69 pages', po(92, True), (92, 66, 44)); im.save(T + 'a-herbier.png')
# panneau de liège de la salle commune : une fiche par engagement (image à plat, sans 3D)
def liege(l, h):
    im, d = feuille(l, h, (198, 152, 100))
    for k in range(l * h // 90): x, y, r = R.uniform(0, l), R.uniform(0, h), R.uniform(1, 4); d.ellipse([x - r, y - r, x + r, y + r], fill=R.choice([(182, 134, 84), (212, 170, 118), (170, 122, 74), (206, 160, 108)]))
    return im.filter(ImageFilter.GaussianBlur(1.2))
im = liege(1000, 760); e = 38; d = ImageDraw.Draw(im)
def fiche(x, y, l, h, t, c, a, punaise, u=78):
    global im
    f = Image.new('RGBA', (l, h), c + (255,)); q = ImageDraw.Draw(f); n = t.split('\n')
    while max(q.textlength(m, font=po(u, True)) for m in n) > l - 44: u -= 2
    for k, m in enumerate(n): mil(q, l / 2, h / 2 + 4 + (k - (len(n) - 1) / 2) * u * .98, m, po(u, True), (66, 52, 60))
    f = f.rotate(a, expand=True, resample=Image.BICUBIC); o = Image.new('RGBA', im.size, (0, 0, 0, 0)); o.paste((50, 30, 16, 120), (x + 8, y + 12), f.getchannel('A')); o.putalpha(o.getchannel('A').point(lambda v: v * 110 // 255)); o = o.filter(ImageFilter.GaussianBlur(7))
    im = im.convert('RGBA'); im.alpha_composite(o); im.alpha_composite(f, (x, y)); im = im.convert('RGB'); q = ImageDraw.Draw(im); cx = x + f.width // 2; q.ellipse([cx - 15, y + 6, cx + 15, y + 36], fill=punaise); q.ellipse([cx - 9, y + 11, cx - 1, y + 19], fill=(255, 255, 255))
fiche(70, 66, 380, 190, 'BDE', (250, 226, 130), 3, (190, 50, 50), 120); fiche(500, 60, 430, 200, 'conseil\nd’IUT', (252, 250, 240), -2, (60, 110, 170), 84)
fiche(66, 290, 420, 190, 'éco-\ndélégué·e·s', (196, 226, 170), -2, (60, 130, 70), 82); fiche(530, 290, 400, 190, 'cafés\nlangues', (246, 196, 182), 2, (220, 160, 40), 86)
fiche(72, 510, 410, 180, 'chantiers\nbénévoles', (186, 214, 236), 2, (190, 50, 50), 82); fiche(530, 512, 400, 178, 'jumelage\nBuxton', (252, 250, 240), -3, (60, 130, 70), 80)
d = ImageDraw.Draw(im)
for k in range(e): c = tuple(int(v * (1.12 - .5 * abs(k / e - .35))) for v in (146, 98, 56)); d.rectangle([k, k, 999 - k, 759 - k], outline=c)      # cadre de bois
im.resize((500, 380), Image.LANCZOS).save(T + 'panneau-commune.webp', quality=84, method=6)
# tenue franc-comtoise : tissu du tablier (petites fleurs violettes, motif répété) et châle à bandes de motifs cachemire
im, d = feuille(400, 400, (244, 241, 246))
for x, y in ((60, 50), (190, 20), (320, 70), (120, 150), (250, 130), (380, 170), (50, 250), (180, 240), (310, 270), (110, 340), (240, 350), (365, 360)):
    d.line([(x, y + 34), (x + 4, y + 8)], fill=(132, 126, 160), width=5)
    for a, b, r in ((-10, 0, 10), (9, -4, 10), (2, -15, 9), (-9, 22, 7), (13, 19, 7)): d.ellipse([x + a - r, y + b - r, x + a + r, y + b + r], fill=R.choice([(112, 74, 158), (134, 98, 178), (92, 62, 140)]))
im.save(T + 'a-tablier.png')
im, d = feuille(600, 1000, (112, 48, 32)); cr, ro, no = (206, 160, 118), (158, 70, 44), (46, 28, 26)
def palme(x, y, r, s=1, c=cr, c2=ro):
    q = [(x + s * r * .62 * math.exp(-t * .28) * math.cos(t * 1.1), y - r * .5 + t * r * .34 - r * .5 * math.sin(t * 1.1) * math.exp(-t * .3)) for t in [k * .2 for k in range(18)]]; d.ellipse([x - r * .55, y - r * .2, x + r * .55, y + r * .9], fill=c); d.polygon([(x - r * .5, y + r * .1), (x + s * r * .55, y - r), (x + r * .5, y + r * .2)], fill=c); d.ellipse([x - r * .32, y + r * .05, x + r * .32, y + r * .68], fill=c2); d.ellipse([x - r * .12, y + r * .24, x + r * .12, y + r * .48], fill=no)
for j in range(6):
    for i in range(5): palme(70 + i * 120 + (j % 2) * 50, 60 + j * 82, 40, 1 if (i + j) % 2 else -1)
for y0, h, f in ((540, 66, no), (612, 96, ro), (714, 62, no), (782, 96, (92, 40, 30))):
    d.rectangle([0, y0, 600, y0 + h], fill=f); d.line([(0, y0), (600, y0)], fill=cr, width=5); d.line([(0, y0 + h), (600, y0 + h)], fill=cr, width=5)
    for i in range(12 if h < 80 else 8):
        x = 25 + i * (50 if h < 80 else 76)
        if h < 80: d.polygon([(x - 17, y0 + h - 12), (x, y0 + 12), (x + 17, y0 + h - 12)], fill=cr); d.ellipse([x - 6, y0 + h - 30, x + 6, y0 + h - 16], fill=ro)
        else: palme(x + 10, y0 + 38, 30, -1, cr, (112, 48, 32))
d.rectangle([0, 884, 600, 1000], fill=no); im.save(T + 'a-chale.png')
# robe d'apparât : devant écru entre deux galons rouille et or, côtés bordeaux ; l'image couvre toute la largeur de la robe, à chaque hauteur
def galon(d, x, y, l, h, vert=True):
    d.rectangle([x, y, x + l, y + h], fill=(152, 76, 44)); o = (226, 178, 112)
    if vert: d.rectangle([x, y, x + 5, y + h], fill=o); d.rectangle([x + l - 5, y, x + l, y + h], fill=o)
    else: d.rectangle([x, y, x + l, y + 5], fill=o); d.rectangle([x, y + h - 5, x + l, y + h], fill=o)
def robe(l=900, h=1200, haut=1.84, bas=.62):
    im, d = feuille(l, h, (94, 26, 54)); o = (226, 178, 112); LARG = [(1.84, .1), (1.79, .165), (1.62, .138), (1.38, .108), (1.2, .15), (.62, .225)]; OUV = [(1.84, .062), (1.7, .064), (1.38, .04), (1.2, .05), (.62, .098)]
    def v(t, z):
        k = next((i for i in range(len(t) - 1) if t[i + 1][0] <= z), len(t) - 2); a, b = t[k], t[k + 1]; u = (z - a[0]) / (b[0] - a[0]); u = u * u * (3 - 2 * u) if t is LARG else u; return a[1] + (b[1] - a[1]) * u
    for y in range(h):
        z = haut - (haut - bas) * y / h; k = l / 2 / v(LARG, z); a = v(OUV, z) * k; g = .03 * k
        d.line([(l / 2 - a, y), (l / 2 + a, y)], fill=(62, 18, 36) if z > 1.7 else (242, 235, 216))
        for s in (-1, 1):
            q = sorted((l / 2 + s * a, l / 2 + s * (a + g))); d.line([(q[0], y), (q[1], y)], fill=(152, 76, 44)); [d.line([(x - 3, y), (x + 3, y)], fill=o) for x in (q[0] + 3, q[1] - 3)]
            m = (y % 34) / 34 * 2 * math.pi; x = l / 2 + s * (a + g / 2) + g * .26 * math.sin(m); d.line([(x - 5, y), (x + 5, y)], fill=o)
            if 12 < y % 34 < 20: x = l / 2 + s * (a + g / 2) - g * .24 * math.sin(m); d.line([(x - 6, y), (x + 6, y)], fill=o)
    y = int((haut - 1.715) / (haut - bas) * h); k = l / 2 / v(LARG, 1.7); a = .064 * k; galon(d, l / 2 - a, y, 2 * a, 30, False); [d.ellipse([x - 7, y + 9, x + 7, y + 21], outline=o, width=4) for x in range(int(l / 2 - a) + 14, int(l / 2 + a), 24)]
    im.save(T + 'a-robe.png')
robe()
im, d = feuille(300, 80, (152, 76, 44)); galon(d, 0, 0, 299, 79, False); [d.ellipse([x - 13, 27, x + 13, 53], outline=(226, 178, 112), width=6) for x in range(20, 300, 37)]; im.save(T + 'a-galon.png')
