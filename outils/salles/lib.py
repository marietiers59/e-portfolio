"""Boîte à outils des salles de « Mon univers » : formes, matières, lumière et rendus (Blender, module bpy)."""
import bpy, bmesh, math, random, json, os
from mathutils import Vector, Matrix, Euler
H = 2.6; W = H * 5 / 3; D = 1.85          # salle d'étage : 5 sur 3, en mètres
ICI = os.path.dirname(os.path.abspath(__file__)); TEX = ICI + '/tex/'
R = random.Random(7)
_mat = {}; _groupe = ['fond']; objets = []

def neuf():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    _mat.clear(); objets.clear(); _groupe[0] = 'fond'; R.seed(7)
def groupe(g): _groupe[0] = g
def _hsl(c):
    import colorsys
    h, s, l = c; r = colorsys.hls_to_rgb(h / 360, l / 100, s / 100)
    return tuple((x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4) for x in r) + (1,)

# ---------- matières ----------
def _base(nom, rough=.6, metal=0):
    m = bpy.data.materials.new(nom); m.use_nodes = True
    n = m.node_tree.nodes; b = n['Principled BSDF']
    b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    return m, m.node_tree, b
def uni(h, s, l, rough=.6, metal=0, grain=0.0, emi=0):
    k = ('u', h, s, l, rough, metal, grain, emi)
    if k in _mat: return _mat[k]
    m, t, b = _base(str(k), rough, metal); c = _hsl((h, s, l))
    b.inputs['Base Color'].default_value = c
    if emi: b.inputs['Emission Color'].default_value = c; b.inputs['Emission Strength'].default_value = emi
    if grain:
        tc = t.nodes.new('ShaderNodeTexCoord'); no = t.nodes.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 190
        bu = t.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = grain * .6; bu.inputs['Distance'].default_value = .006
        t.links.new(tc.outputs['Object'], no.inputs['Vector']); t.links.new(no.outputs[0], bu.inputs['Height']); t.links.new(bu.outputs[0], b.inputs['Normal'])
    _mat[k] = m; return m
BOIS = {'chene': ((33, 47, 58), (29, 42, 38)), 'clair': ((36, 50, 70), (31, 42, 52)), 'noyer': ((24, 38, 34), (20, 42, 20)),
        'miel': ((31, 58, 52), (26, 55, 33)), 'gris': ((34, 14, 60), (30, 14, 40)), 'rouge': ((14, 48, 36), (10, 50, 22)), 'blanchi': ((38, 26, 82), (34, 20, 66))}
def bois(nom='chene', axe='x', ech=1.0, rough=.5):
    k = ('b', nom, axe, ech, rough)
    if k in _mat: return _mat[k]
    m, t, b = _base(str(k), rough); N = t.nodes.new; L = t.links.new
    tc = N('ShaderNodeTexCoord'); oi = N('ShaderNodeObjectInfo'); mp = N('ShaderNodeMapping')
    s = {'x': (1.5, 22, 22), 'y': (22, 1.5, 22), 'z': (22, 22, 1.5)}[axe]
    mp.inputs['Scale'].default_value = [v * ech for v in s]
    mu = N('ShaderNodeVectorMath'); mu.operation = 'SCALE'; mu.inputs['Scale'].default_value = 37
    co = N('ShaderNodeCombineXYZ'); [L(oi.outputs['Random'], co.inputs[i]) for i in range(3)]
    L(co.outputs[0], mu.inputs[0]); L(mu.outputs[0], mp.inputs['Location']); L(tc.outputs['Object'], mp.inputs['Vector'])
    no = N('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 1.6; no.inputs['Detail'].default_value = 7; no.inputs['Distortion'].default_value = .7
    L(mp.outputs[0], no.inputs['Vector'])
    cr = N('ShaderNodeValToRGB'); c1, c2 = BOIS[nom]
    cr.color_ramp.elements[0].position = .26; cr.color_ramp.elements[0].color = _hsl(c2)
    cr.color_ramp.elements[1].position = .62; cr.color_ramp.elements[1].color = _hsl(c1)
    L(no.outputs[0], cr.inputs[0])
    hs = N('ShaderNodeHueSaturation'); ma = N('ShaderNodeMapRange'); ma.inputs['To Min'].default_value = .84; ma.inputs['To Max'].default_value = 1.14
    L(oi.outputs['Random'], ma.inputs[0]); L(ma.outputs[0], hs.inputs['Value']); L(cr.outputs[0], hs.inputs['Color']); L(hs.outputs[0], b.inputs['Base Color'])
    bu = N('ShaderNodeBump'); bu.inputs['Strength'].default_value = .25; bu.inputs['Distance'].default_value = .01
    L(no.outputs[0], bu.inputs['Height']); L(bu.outputs[0], b.inputs['Normal'])
    _mat[k] = m; return m
def enduit(h, s, l):                       # enduit à la chaux, taloché : nuances et léger relief
    k = ('e', h, s, l)
    if k in _mat: return _mat[k]
    m, t, b = _base(str(k), .92); N = t.nodes.new; L = t.links.new
    tc = N('ShaderNodeTexCoord'); a = N('ShaderNodeTexNoise'); a.inputs['Scale'].default_value = 1.7; a.inputs['Detail'].default_value = 8; a.inputs['Distortion'].default_value = 1.2
    cr = N('ShaderNodeValToRGB'); cr.color_ramp.elements[0].position = .3; cr.color_ramp.elements[0].color = _hsl((h, s, l - 5)); cr.color_ramp.elements[1].position = .7; cr.color_ramp.elements[1].color = _hsl((h, s, min(l + 4, 97)))
    f = N('ShaderNodeTexNoise'); f.inputs['Scale'].default_value = 16; f.inputs['Detail'].default_value = 6
    bu = N('ShaderNodeBump'); bu.inputs['Strength'].default_value = .22; bu.inputs['Distance'].default_value = .02
    L(tc.outputs['Object'], a.inputs[0]); L(tc.outputs['Object'], f.inputs[0]); L(a.outputs[0], cr.inputs[0]); L(cr.outputs[0], b.inputs['Base Color']); L(f.outputs[0], bu.inputs['Height']); L(bu.outputs[0], b.inputs['Normal'])
    _mat[k] = m; return m
def verre(teinte=(200, 20, 92), a=.22):
    k = ('v', teinte, a)
    if k in _mat: return _mat[k]
    m, t, b = _base(str(k), .05); b.inputs['Base Color'].default_value = _hsl(teinte); b.inputs['Alpha'].default_value = a
    _mat[k] = m; return m
def image(f, emi=0, rough=.75):
    k = ('i', f, emi)
    if k in _mat: return _mat[k]
    m, t, b = _base(str(k), rough); i = t.nodes.new('ShaderNodeTexImage'); i.image = bpy.data.images.load(f if f.startswith('/') else TEX + f)
    t.links.new(i.outputs[0], b.inputs['Base Color'])
    if emi: t.links.new(i.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = emi
    _mat[k] = m; return m
LAITON = lambda: uni(42, 62, 55, .28, 1); FER = lambda: uni(220, 6, 22, .45, .8); ACIER = lambda: uni(210, 6, 72, .3, 1)

# ---------- formes ; repère : x vers la droite, d = distance au mur du fond (vers nous), z vers le haut ----------
def _pose(me, mat, loc, rot, lisse=False, bis=0, seg=2):
    o = bpy.data.objects.new('o', me); bpy.context.scene.collection.objects.link(o)
    o.location = (loc[0], -loc[1], loc[2]); o.rotation_euler = [math.radians(a) for a in rot]
    if mat: me.materials.append(mat)
    if lisse:
        for p in me.polygons: p.use_smooth = True
    if bis:
        b = o.modifiers.new('b', 'BEVEL'); b.width = bis; b.segments = seg; b.limit_method = 'ANGLE'
    o['g'] = _groupe[0]; objets.append(o); return o
def boite(x, d, z, l, p, h, mat, rot=(0, 0, 0), bis=.008):
    """centre en x et d, posée sur z ; l = largeur, p = profondeur, h = hauteur"""
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=(l, p, h), verts=bm.verts); bmesh.ops.translate(bm, vec=(0, 0, h / 2), verts=bm.verts)
    me = bpy.data.meshes.new('b'); bm.to_mesh(me); bm.free()
    if isinstance(mat, str): mat = bois(mat, 'xyz'[[l, p, h].index(max(l, p, h))])
    return _pose(me, mat, (x, d, z), rot, bis=min(bis, min(l, p, h) * .3))
def tour(x, d, z, profil, mat, n=40, rot=(0, 0, 0), ech=(1, 1, 1)):
    """solide de révolution : profil = [(rayon, hauteur)…]"""
    bm = bmesh.new(); vs = [bm.verts.new((r, 0, h)) for r, h in profil]
    es = [bm.edges.new((vs[i], vs[i + 1])) for i in range(len(vs) - 1)]
    bmesh.ops.spin(bm, geom=vs + es, cent=(0, 0, 0), axis=(0, 0, 1), angle=2 * math.pi, steps=n)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new('t'); bm.to_mesh(me); bm.free()
    if isinstance(mat, str): mat = bois(mat, 'z')
    o = _pose(me, mat, (x, d, z), rot, lisse=True); o.scale = ech
    e = o.modifiers.new('e', 'EDGE_SPLIT'); e.split_angle = math.radians(38); return o
def cyl(x, d, z, r, h, mat, rot=(0, 0, 0), n=32, bis=.004):
    b = min(bis, r * .3, h * .3); return tour(x, d, z, [(0, 0), (r - b, 0), (r, b), (r, h - b), (r - b, h), (0, h)], mat, n, rot)
def balle(x, d, z, r, mat, ech=(1, 1, 1)):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=36, v_segments=20, radius=r)
    me = bpy.data.meshes.new('s'); bm.to_mesh(me); bm.free(); o = _pose(me, mat, (x, d, z), (0, 0, 0), True); o.scale = ech; return o
def tube(pts, r, mat, ferme=False, lisse=True):
    c = bpy.data.curves.new('c', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 4; c.use_fill_caps = True
    s = c.splines.new('NURBS' if lisse and len(pts) > 2 else 'POLY'); s.points.add(len(pts) - 1)
    for p, q in zip(s.points, pts): p.co = (q[0], -q[1], q[2], 1)
    s.use_endpoint_u = not ferme; s.use_cyclic_u = ferme; s.order_u = 3
    if isinstance(mat, str): mat = bois(mat, 'z')
    c.materials.append(mat); o = bpy.data.objects.new('c', c); bpy.context.scene.collection.objects.link(o); o['g'] = _groupe[0]; objets.append(o); return o
def barre(p, q, r, mat): return tube([p, q], r, mat)
def anneau(x, d, z, R_, r, mat, rot=(90, 0, 0)):
    m = Euler([math.radians(a) for a in rot]).to_matrix()
    pts = [Vector((x, -d, z)) + m @ Vector((R_ * math.cos(a), R_ * math.sin(a), 0)) for a in [i * math.pi / 8 for i in range(16)]]
    return tube([(p.x, -p.y, p.z) for p in pts], r, mat, ferme=True)
def plaque(x, d, z, l, h, mat, rot=(0, 0, 0), bombe=None, n=24):
    """feuille face à nous, bas au milieu en (x, z) ; bombe(u, v) → avancée"""
    bm = bmesh.new(); uv = bm.loops.layers.uv.new(); nv = n if bombe else 1; nu = n if bombe else 1
    g = [[bm.verts.new(((u / nu - .5) * l, -(bombe(u / nu, v / nv) if bombe else 0), v / nv * h)) for u in range(nu + 1)] for v in range(nv + 1)]
    for v in range(nv):
        for u in range(nu):
            f = bm.faces.new((g[v][u], g[v][u + 1], g[v + 1][u + 1], g[v + 1][u]))
            for lo, (a, b) in zip(f.loops, ((u, v), (u + 1, v), (u + 1, v + 1), (u, v + 1))): lo[uv].uv = (a / nu, b / nv)
    me = bpy.data.meshes.new('p'); bm.to_mesh(me); bm.free(); return _pose(me, mat, (x, d, z), rot, lisse=bool(bombe))
def cadre(x, d, z, l, h, f, b='chene', e=.035, marge=0, rot=(0, 0, 0)):
    """cadre au mur : image f, passe-partout éventuel"""
    m = image(f) if isinstance(f, str) else f
    if marge: plaque(x, d + .012, z, l, h, uni(44, 30, 92, .9)); plaque(x, d + .016, z + marge, l - 2 * marge, h - 2 * marge, m)
    else: plaque(x, d + .012, z, l, h, m)
    for s in (-1, 1):
        boite(x + s * (l / 2 + e / 2 - .004), d + .015, z - e, e, .03, h + 2 * e, bois(b, 'z'), bis=.005)
        boite(x, d + .015, z + (h - .004 if s > 0 else -e + .004), l + e, .03, e, bois(b, 'x'), bis=.005)
def pieds(x, d, l, p, h, e, b, ev=0):
    for sx in (-1, 1):
        for sd in (-1, 1):
            barre((x + sx * (l / 2 - e / 2), d + sd * (p / 2 - e / 2), h), (x + sx * (l / 2 - e / 2 + ev), d + sd * (p / 2 - e / 2 + ev), 0), e / 2, b) if ev else boite(x + sx * (l / 2 - e / 2), d + sd * (p / 2 - e / 2), 0, e, e, h, bois(b, 'z'))
def table(x, d, l, p, h, b='chene', ep=.05, e=.07, ceinture=True):
    pieds(x, d, l - .08, p - .06, h - ep, e, b); boite(x, d, h - ep, l, p, ep, bois(b, 'x'), bis=.012)
    if ceinture:
        boite(x, d + p / 2 - .06, h - ep - .1, l - .16, .025, .1, bois(b, 'x'))
def tabouret(x, d, h, r=.16, b='chene'):
    cyl(x, d, h - .045, r, .045, bois(b, 'x'), bis=.012)
    for a in (45, 135, 225, 315):
        c, s = math.cos(math.radians(a)), math.sin(math.radians(a)); barre((x + c * r * .6, d + s * r * .6, h - .04), (x + c * r * 1.05, d + s * r * 1.05, 0), .017, bois(b, 'z'))
    anneau(x, d, h * .4, r * .88, .009, bois(b, 'z'), rot=(0, 0, 0))
def chaise(x, d, b='chene', rot=0, h=.46, dos=.5):
    """chaise paillée ; rot : 0 = dossier vers le mur, 180 = dossier vers nous"""
    n = len(objets); s = .2
    for sx in (-1, 1): barre((sx * s, -s, 0), (sx * s, -s - .05, h + dos), .019, bois(b, 'z')); barre((sx * s, s, 0), (sx * s, s, h), .019, bois(b, 'z')); barre((sx * s, -s, .2), (sx * s, s, .2), .011, bois(b, 'y'))
    barre((-s, s, .25), (s, s, .25), .011, bois(b, 'x'))
    boite(0, 0, h - .03, .45, .44, .045, uni(42, 48, 62, .95, grain=.8), bis=.018)
    for z in (.18, .31, .44): boite(0, -s - .035, h + z - .06, .37, .018, .06, bois(b, 'x'))
    tourner(objets[n:], x, d, rot)
def tourner(os_, x, d, rot, ech=1):
    M = Matrix.Translation((x, -d, 0)) @ Matrix.Rotation(math.radians(rot), 4, 'Z') @ Matrix.Scale(ech, 4)
    bpy.context.view_layer.update()
    for o in os_: o.matrix_world = M @ o.matrix_world
TONS = [(355, 45, 36), (210, 38, 34), (150, 28, 32), (28, 55, 42), (42, 50, 62), (270, 18, 40), (190, 32, 40), (14, 55, 45), (40, 30, 80), (220, 15, 25), (95, 25, 40), (335, 30, 45)]
def livres(x0, x1, d, z, hmax, p=.17, penche=True, tons=TONS):
    x = x0
    while x < x1 - .02:
        l = R.uniform(.024, .055); h = hmax * R.uniform(.68, .96); t = R.choice(tons)
        if x + l > x1: break
        m = uni(t[0], t[1], t[2] + R.choice((-4, 0, 5)), .65)
        inc = R.random() < .07 and penche and x + l + h * .2 < x1
        boite(x + l / 2 + (h * .09 if inc else 0), d, z, l, p, h, m, rot=(0, 10 if inc else 0, 0), bis=.004)
        if not inc and R.random() < .6:
            for zz in (.15, .8): boite(x + l / 2, d + p / 2, z + h * zz, l * .92, .004, .012, uni(42, 55, 62, .4, .6), bis=0)
        x += l + .003 + (h * .18 if inc else 0) + (R.uniform(.03, .1) if R.random() < .05 else 0)
def pile(x, d, z, n, l=.24, p=.18, tons=TONS):
    for i in range(n):
        h = R.uniform(.03, .05); t = R.choice(tons); a = R.uniform(-9, 9); ll = l * R.uniform(.85, 1.05)
        boite(x, d, z, ll, p, h, uni(*t, .65), rot=(0, 0, a), bis=.005); boite(x + .006, d + .004, z + .006, ll - .006, p + .002, h - .012, uni(42, 32, 86, .9), rot=(0, 0, a), bis=0)
        z += h
    return z
def lampe(x, d, z, r=.09, h=.3, ton=(42, 55, 75)):
    tour(x, d, z, [(0, 0), (r * .8, 0), (r * .8, .015), (.012, .035), (.012, h - .1), (0, h - .1)], LAITON())
    tour(x, d, z + h - .14, [(r, 0), (r * .6, .14)], uni(*ton, .8, emi=.9))
def pot(x, d, z, r, h, mat, plante=None):
    tour(x, d, z, [(0, 0), (r * .7, 0), (r, h * .85), (r * 1.08, h * .87), (r * 1.08, h), (r * .9, h), (r * .85, h * .85), (0, h * .85)], mat)
    if plante:
        for i in range(plante[0]):
            a = R.uniform(0, 6.3); L_ = plante[1] * R.uniform(.6, 1); e = R.uniform(.2, .8) * L_
            feuille((x, d, z + h * .85), a, L_, e, uni(plante[2] + R.uniform(-8, 8), 34, R.uniform(28, 42), .55), plante[3] if len(plante) > 3 else .03)
def feuille(o, a, L_, e, mat, l=.03):
    bm = bmesh.new(); n = 7; ca, sa = math.cos(a), math.sin(a); pr = []
    for i in range(n + 1):
        t = i / n; r = e * t; z = L_ * (t - .45 * t * t * e / L_ * 1.4); w = l * math.sin(math.pi * min(1, t * .92 + .08)) ** .8 / 2
        pr.append([bm.verts.new((ca * r - sa * s * w, sa * r + ca * s * w, z)) for s in (-1, 1)])
    for i in range(n): bm.faces.new((pr[i][0], pr[i][1], pr[i + 1][1], pr[i + 1][0]))
    me = bpy.data.meshes.new('f'); bm.to_mesh(me); bm.free(); return _pose(me, mat, o, (0, 0, 0), True)
def panier(x, d, z, r, h, ton=(34, 48, 48)):
    n = 9
    for i in range(n):
        t = i / (n - 1); anneau(x, d, z + .012 + t * (h - .02), r * (.82 + .18 * math.sin(t * 2)), h / n * .62, uni(ton[0], ton[1], ton[2] + (4 if i % 2 else -3), .85, grain=1), rot=(0, 0, 0))
    cyl(x, d, z, r * .8, .02, uni(*ton, .9))
def rideau_tissu(x, d, z, l, h, mat, plis=7, amp=.035):
    return plaque(x, d, z, l, h, mat, bombe=lambda u, v: amp * math.sin(u * plis * 2 * math.pi) * (1.15 - .35 * v) + .01 * math.sin(u * 23), n=110)

# ---------- murs et sols ----------
def mur(h, s, l, soub=None, hs=.85, larg=W, haut=H):
    groupe('mur')
    boite(larg / 2, -.05, 0, larg + .6, .1, haut + .3, enduit(h, s, l), bis=0)
    if soub == 'lambris' or (isinstance(soub, tuple) and soub[0] == 'lambris'):
        b = soub[1] if isinstance(soub, tuple) else 'chene'; e = .13; x = -.02
        while x < larg + .1: boite(x + e / 2, .008, 0, e - .004, .016, hs, bois(b, 'z'), bis=.004); x += e
        boite(larg / 2, .02, hs, larg + .3, .045, .045, bois(b, 'x')); boite(larg / 2, .018, 0, larg + .3, .036, .12, bois(b, 'x'))
    elif isinstance(soub, tuple) and soub[0] == 'planches':
        z = 0; e = .2
        while z < haut: 
            boite(larg / 2, .006, z, larg + .3, .014, e - .005, bois(soub[1], 'x', .7), bis=.004); z += e
        boite(larg / 2, .018, 0, larg + .3, .03, .1, bois('chene', 'x'))
    elif isinstance(soub, tuple) and soub[0] == 'pierre':
        boite(larg / 2, .0, 0, larg + .3, .02, hs, uni(38, 16, 74, .95, grain=.6), bis=0); z = .02
        while z < hs - .05:
            e = R.uniform(.09, .15); x = -.1
            while x < larg + .1:
                l_ = R.uniform(.14, .36); boite(x + l_ / 2, .012, z, l_ - .018, .05, min(e, hs - z) - .016, uni(R.choice((34, 38, 30, 210)), R.uniform(6, 20), R.uniform(58, 76), .95, grain=.9), bis=.018); x += l_
            z += e
        boite(larg / 2, .03, hs, larg + .3, .08, .05, bois('chene', 'x'))
    else: boite(larg / 2, .015, 0, larg + .3, .03, .11, bois(soub or 'chene', 'x'))
def sol(genre='chene', larg=W, prof=D):
    groupe('sol')
    if genre == 'tomettes':
        boite(larg / 2, prof / 2, -.06, larg + .5, prof + .3, .05, uni(30, 20, 66, .95), bis=0); r = .098; j = 0; d = 0
        while d < prof + .15:
            x = (r * .866 if j % 2 else 0)
            while x < larg + .2:
                tour(x, d, -.02, [(0, 0), (r * .97, 0), (r * .97, .015), (r * .93, .02), (0, .02)], uni(R.uniform(13, 20), R.uniform(38, 48), R.uniform(46, 57), .5), 6, rot=(0, 0, 30)); x += r * 1.732
            d += r * 1.5; j += 1
    elif genre == 'dalles':
        boite(larg / 2, prof / 2, -.06, larg + .5, prof + .3, .05, uni(38, 14, 62, .95), bis=0); d = -.05
        while d < prof + .1:
            e = R.uniform(.3, .42); x = -R.uniform(0, .3)
            while x < larg + .1:
                l_ = R.uniform(.35, .7); boite(x + l_ / 2, d + e / 2, -.02, l_ - .02, e - .02, .02, uni(R.choice((36, 40, 32)), R.uniform(12, 22), R.uniform(66, 78), .85, grain=.5), bis=.01); x += l_
            d += e
    else:
        d = -.02; e = {'chene': .16, 'clair': .2, 'miel': .13, 'gris': .24, 'noyer': .15, 'blanchi': .2}[genre]
        while d < prof + .1:
            x = -R.uniform(0, 1.2)
            while x < larg + .2: l_ = R.uniform(1.1, 2.1); boite(x + l_ / 2, d + e / 2, -.03, l_ - .004, e - .005, .03, bois(genre, 'x', .8), bis=.003); x += l_
            d += e
    groupe('mur')                                          # ce qui suit (cadres…) va au mur
def tapis_rond(x, d, r, tons):
    groupe('sol'); n = len(tons) * 3
    for i in range(n): r1 = r * (n - i) / n; cyl(x, d, .002 + i * .0008, r1, .008, uni(*tons[i % len(tons)], .98, grain=1), n=64, bis=.002)
    groupe('mur')
def tapis(x, d, l, p, f=None, ton=(10, 40, 45), bord=(40, 40, 82)):
    groupe('sol')
    if f:
        o = plaque(x, d + p / 2, .012, l, p, image(f), rot=(-90, 0, 0)); o.rotation_euler = (math.radians(-90), 0, 0)
    else:
        boite(x, d, 0, l, p, .012, uni(*ton, .98, grain=1), bis=.004)
        for s in (-1, 1): boite(x + s * l * .42, d, .003, l * .05, p, .012, uni(*bord, .98, grain=1), bis=.002); boite(x + s * l * .34, d, .003, l * .015, p, .012, uni(*bord, .98, grain=1), bis=.002)
        for i in range(int(p / .02)):
            for s in (-1, 1): boite(x + s * (l / 2 + .02), d - p / 2 + i * .02 + .01, 0, .05, .006, .005, uni(*bord, .98), bis=0)
    groupe('mur')

# ---------- rendus ----------
def eclairer(larg=W, haut=H):
    s = bpy.context.scene; w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = _hsl((38, 40, 92)); w.node_tree.nodes['Background'].inputs[1].default_value = .72
    def aire(x, d, z, t, e, c, vers):
        l = bpy.data.lights.new('l', 'AREA'); l.size = t; l.energy = e; l.color = _hsl(c)[:3]; o = bpy.data.objects.new('l', l); s.collection.objects.link(o)
        o.location = (x, -d, z); o.rotation_euler = (Vector((vers[0], -vers[1], vers[2])) - o.location).to_track_quat('-Z', 'Y').to_euler()
    k = larg / W
    aire(larg * .5, 1.25, haut + 1.5, 1.7, 48 * k, (38, 90, 88), (larg * .5, .5, 0))      # plafonnier, blanc chaud
    aire(-1.2, 3.6, 3.2, 1.8, 85 * k, (40, 70, 90), (larg * .5, .2, 1))                    # jour doux, de la gauche
def _rendu(f, cam, rx, ry, ech, ns, transp=True):
    s = bpy.context.scene; r = s.render; r.engine = 'CYCLES'; c = s.cycles
    c.samples = ns; c.use_denoising = True; c.max_bounces = 5; c.use_adaptive_sampling = True; c.adaptive_threshold = .03
    r.film_transparent = transp; r.resolution_x, r.resolution_y = int(rx), int(ry); r.resolution_percentage = 100
    r.use_persistent_data = True; r.threads_mode = 'AUTO'
    s.view_settings.view_transform = 'Standard'; s.view_settings.look = 'None'; s.view_settings.exposure = EXPO[0]
    r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'; r.filepath = f; s.camera = cam; bpy.ops.render.render(write_still=True)
EXPO = [0.0]
def camera(loc, rot, larg):
    c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = larg; c.clip_end = 100; o = bpy.data.objects.new('c', c); bpy.context.scene.collection.objects.link(o)
    o.location = loc; o.rotation_euler = [math.radians(a) for a in rot]; return o
def rendre(nom, sortie, ppm=250, ns=48, larg=W, haut=H, prof=D, parties=None, plonge=10, ombres=True):
    """mur, sol, puis chaque groupe de meubles détouré (ombres : les groupes qui en jettent sur le mur) ; écrit aussi les places (mètres) dans nom.json"""
    eclairer(larg, haut); os.makedirs(sortie, exist_ok=True); gs = sorted({o['g'] for o in objets}); info = {}
    def voir(visible, present):
        for o in objets: o.hide_render = o['g'] not in present; o.visible_camera = o['g'] in visible
    tous = set(gs)
    if not parties or 'mur' in parties:
        voir({'mur'}, ombres if isinstance(ombres, set) else tous if ombres else {'mur', 'sol'}); _rendu(f'{sortie}/{nom}-mur.png', camera((larg / 2, -20, haut / 2), (90, 0, 0), larg), larg * ppm, haut * ppm, 1, ns, False)
    if not parties or 'sol' in parties:
        voir({'sol'}, tous if ombres else {'mur', 'sol'}); m = max(larg, prof); _rendu(f'{sortie}/{nom}-sol.png', camera((larg / 2, -prof / 2, 20), (0, 0, 0), m), larg * ppm, prof * ppm, 1, max(8, ns * 2 // 3), False)
    pl = math.radians(plonge); marge = .5
    for g in gs:
        if g in ('mur', 'sol') or (parties and g not in parties): continue
        voir({g}, {g, 'mur', 'sol'}); L_ = larg + 2 * marge; Ht = haut + 2 * marge
        dist = 20; cz = haut / 2                                   # l'œil vise (larg/2, mur, haut/2)
        cam = camera((larg / 2, -dist * math.cos(pl), cz + dist * math.sin(pl)), (90 - plonge, 0, 0), max(L_, Ht))
        f = f'{sortie}/{nom}-{g}.png'; _rendu(f, cam, L_ * ppm, Ht * ppm, 1, ns)
        info[g] = 1
    return info
