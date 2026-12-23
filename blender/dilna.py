# Dílna modelů: z popisu dílů vyrobí hrubý model pro hru a jemný model pro vypečení textur.
"""Dílna modelů: z popisu dílů vyrobí hrubý model pro hru a jemný model pro vypečení textur.

Souřadnice jako ve hře: x vpravo, y nahoru, z dopředu. Jednotka = jedno pole mapy.
Každý tvar vzniká dvakrát: jemně (zkosené hrany, nýty, trubky) a hrubě (jen silueta). Vypečení přenese
barvu, drsnost, kovovost, zastínění a normály z jemného na hrubý.
"""
import bpy, bmesh, json, math, os, random, sys, time
import numpy as np
from mathutils import Matrix, Vector, Euler
from mathutils.bvhtree import BVHTree

ZD = os.environ.get('ZDROJ', '/home/claude/cc0/zdroj')
KOREN = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
C = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))        # hra → Blender
PI = math.pi


def T(x, y=0, z=0): return Matrix.Translation(Vector((x, y, z) if not hasattr(x, '__len__') else x))
def R(rx=0, ry=0, rz=0): return Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X') @ Matrix.Rotation(rz, 4, 'Z')
def S(sx, sy=None, sz=None): return Matrix.Diagonal((sx, sx if sy is None else sy, sx if sz is None else sz, 1))
def rad(d): return d * PI / 180


def uklid():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.use_denoising = False; s.render.threads_mode = 'AUTO'
    s.world = bpy.data.worlds.new('W'); s.unit_settings.system = 'NONE'; s.view_settings.view_transform = 'Standard'


# ── tvary (bmesh v souřadnicích hry) ──────────────────────────────────────────────────────────────
def _bm(vs, fs):
    b = bmesh.new(); V = [b.verts.new(v) for v in vs]
    for f in fs:
        try: b.faces.new([V[i] for i in f])
        except ValueError: pass
    b.normal_update(); return b


def _bevel(b, w, seg, ang=30, prof=.6):
    b.normal_update(); E = [e for e in b.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > rad(ang)]
    if E and w > 0: bmesh.ops.bevel(b, geom=E, offset=w, offset_type='OFFSET', segments=seg, profile=prof, affect='EDGES', clamp_overlap=True)
    return b


def g_box(w, h, d, top=(1, 1), sh=(0, 0)):
    X, Y, Z = w / 2, h / 2, d / 2; kx, kz = top; sx, sz = sh
    v = [(-X, -Y, -Z), (X, -Y, -Z), (X, -Y, Z), (-X, -Y, Z), (-X * kx + sx, Y, -Z * kz + sz), (X * kx + sx, Y, -Z * kz + sz), (X * kx + sx, Y, Z * kz + sz), (-X * kx + sx, Y, Z * kz + sz)]
    return _bm(v, [(0, 1, 2, 3), (7, 6, 5, 4), (4, 5, 1, 0), (5, 6, 2, 1), (6, 7, 3, 2), (7, 4, 0, 3)])


def g_lathe(prof, seg, a0=0., a1=2 * PI, fn=None):
    full = a1 - a0 > 6.28; n = seg if full else seg + 1; vs, fs, rows = [], [], []
    for r, y in prof:
        if abs(r) < 1e-5: rows.append([len(vs)]); vs.append((0, y, 0)); continue
        row = []
        for j in range(n):
            a = a0 + (a1 - a0) * j / seg; q, yy = fn(a, r, y) if fn else (r, y); row.append(len(vs)); vs.append((math.sin(a) * q, yy, math.cos(a) * q))
        rows.append(row)
    for A, B in zip(rows, rows[1:]):
        for j in range(seg):
            k = (j + 1) % n if full else j + 1
            if len(A) == 1 and len(B) == 1: continue
            if len(A) == 1: fs.append((A[0], B[k], B[j]))
            elif len(B) == 1: fs.append((A[j], A[k], B[0]))
            else: fs.append((A[j], A[k], B[k], B[j]))
    if len(rows[0]) > 1 and full: fs.append(tuple(reversed(rows[0])))
    if len(rows[-1]) > 1 and full: fs.append(tuple(rows[-1]))
    b = _bm(vs, fs)
    if full: bmesh.ops.recalc_face_normals(b, faces=b.faces[:])                  # uzavřené těleso: normály ven bez ohledu na směr profilu
    return b


def g_tube(pts, rad_, seg, cap=True, flat=1.):
    P = [Vector(p) for p in pts]; n = len(P); f = rad_ if callable(rad_) else (lambda t: rad_); vs, fs = [], []; up = None
    for i in range(n):
        t = (P[min(n - 1, i + 1)] - P[max(0, i - 1)]).normalized()
        if up is None: up = Vector((0, 1, 0)) if abs(t.y) < .9 else Vector((1, 0, 0))
        s = up.cross(t).normalized(); up = t.cross(s).normalized(); r = f(i / (n - 1))
        for j in range(seg): a = 2 * PI * j / seg; vs.append(P[i] + s * math.cos(a) * r + up * math.sin(a) * r * flat)
    for i in range(n - 1):
        for j in range(seg): k = (j + 1) % seg; fs.append((i * seg + j, i * seg + k, (i + 1) * seg + k, (i + 1) * seg + j))
    if cap: fs.append(tuple(reversed(range(seg)))); fs.append(tuple((n - 1) * seg + j for j in range(seg)))
    return _bm(vs, fs)


def g_plate(shape, d):
    n = len(shape); a = sum(shape[i][0] * shape[(i + 1) % n][1] - shape[(i + 1) % n][0] * shape[i][1] for i in range(n)); sh = shape if a > 0 else shape[::-1]
    vs = [(x, y, d / 2) for x, y in sh] + [(x, y, -d / 2) for x, y in sh]
    return _bm(vs, [tuple(range(n)), tuple(reversed(range(n, 2 * n)))] + [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)])


def spline(pts, n):
    """Catmull–Rom přes zadané body."""
    P = [Vector(p) for p in pts]; P = [P[0] * 2 - P[1]] + P + [P[-1] * 2 - P[-2]]; out = []; m = len(P) - 3
    for i in range(n):
        u = i / (n - 1) * m; k = min(m - 1, int(u)); t = u - k; a, b, c, d = P[k:k + 4]
        out.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return out


# ── materiály ─────────────────────────────────────────────────────────────────────────────────────
INFO = {}


class G:
    """Zkratky pro stavbu uzlů."""
    def __init__(s, name):
        s.m = bpy.data.materials.new(name); s.m.use_nodes = True; s.t = s.m.node_tree; s.t.nodes.clear()
        s.out = s.t.nodes.new('ShaderNodeOutputMaterial'); s.b = s.t.nodes.new('ShaderNodeBsdfPrincipled'); s.t.links.new(s.b.outputs[0], s.out.inputs[0])
    def n(s, typ, **p):
        q = s.t.nodes.new(typ)
        for k, v in p.items(): setattr(q, k, v)
        return q
    def l(s, a, b):
        if isinstance(a, (int, float)): b.default_value = a
        elif isinstance(a, (tuple, list)): b.default_value = tuple(a) + ((1,) if len(a) == 3 and len(b.default_value) == 4 else ())
        else: s.t.links.new(a, b)
    def math(s, op, a, b=0., c=0., clamp=False):
        q = s.n('ShaderNodeMath', operation=op, use_clamp=clamp); s.l(a, q.inputs[0]); s.l(b, q.inputs[1]); s.l(c, q.inputs[2]); return q.outputs[0]
    def mul(s, a, b): return s.math('MULTIPLY', a, b)
    def add(s, a, b): return s.math('ADD', a, b)
    def step(s, x, lo, hi, a=0., b=1.):
        q = s.n('ShaderNodeMapRange', interpolation_type='SMOOTHSTEP'); s.l(x, q.inputs[0])
        for i, v in enumerate((lo, hi, a, b)): q.inputs[i + 1].default_value = v
        return q.outputs[0]
    def mix(s, f, a, b, mode='MIX'):
        q = s.n('ShaderNodeMix', data_type='RGBA', blend_type=mode); s.l(f, q.inputs[0]); s.l(a, q.inputs[6]); s.l(b, q.inputs[7]); return q.outputs[2]
    def fmix(s, f, a, b): q = s.n('ShaderNodeMix', data_type='FLOAT'); s.l(f, q.inputs[0]); s.l(a, q.inputs[2]); s.l(b, q.inputs[3]); return q.outputs[0]
    def co(s):
        if not hasattr(s, '_co'): s._co = s.n('ShaderNodeTexCoord').outputs['Object']
        return s._co
    def map(s, sc, loc=(0, 0, 0)): q = s.n('ShaderNodeMapping'); s.l(s.co(), q.inputs[0]); q.inputs['Location'].default_value = loc; q.inputs['Scale'].default_value = sc if hasattr(sc, '__len__') else (sc,) * 3; return q.outputs[0]
    def noise(s, sc, det=4, rough=.55, loc=(0, 0, 0)): q = s.n('ShaderNodeTexNoise'); s.l(s.map(sc, loc), q.inputs['Vector']); q.inputs['Scale'].default_value = 1; q.inputs['Detail'].default_value = det; q.inputs['Roughness'].default_value = rough; return q.outputs[0]
    def tex(s, ident, kind, sc, loc=(0, 0, 0)):
        p = next((f'{ZD}/tex/{ident}/{kind}.{e}' for e in ('jpg', 'png') if os.path.exists(f'{ZD}/tex/{ident}/{kind}.{e}')), None)
        if not p: return None
        im = bpy.data.images.get(p) or bpy.data.images.load(p); im.name = p; im.colorspace_settings.name = 'sRGB' if kind == 'diff' else 'Non-Color'
        q = s.n('ShaderNodeTexImage', projection='BOX', projection_blend=.25); q.image = im; s.l(s.map(sc, loc), q.inputs[0]); return q.outputs[0]
    def bw(s, c): q = s.n('ShaderNodeRGBToBW'); s.l(c, q.inputs[0]); return q.outputs[0]
    def hsv(s, c, h=.5, sat=1., v=1.): q = s.n('ShaderNodeHueSaturation'); q.inputs['Hue'].default_value = h; q.inputs['Saturation'].default_value = sat; s.l(v, q.inputs['Value']); s.l(c, q.inputs['Color']); return q.outputs[0]
    def ao(s, dist, inside=False, n=6): q = s.n('ShaderNodeAmbientOcclusion', samples=n, inside=inside); q.inputs['Distance'].default_value = dist; return q.outputs['AO']
    def bevel(s, r, n=4): q = s.n('ShaderNodeBevel', samples=n); q.inputs['Radius'].default_value = r; return q.outputs[0]
    def edge(s, r):
        """Ostré vypouklé hrany (1 = hrana)."""
        return s.step(s.ao(r, True, 6), 1., .55)
    def bump(s, h, k=1., dist=.02, normal=None):
        q = s.n('ShaderNodeBump'); q.inputs['Strength'].default_value = k; q.inputs['Distance'].default_value = dist; s.l(h, q.inputs['Height'])
        if normal is not None: s.l(normal, q.inputs['Normal'])
        return q.outputs[0]
    def done(s, col, rough, metal=0., normal=None, team=0., emis=0.):
        INFO[s.m.name] = dict(team=team, emis=emis); s.l(col, s.b.inputs['Base Color']); s.l(rough, s.b.inputs['Roughness']); s.l(metal, s.b.inputs['Metallic'])
        if normal is not None: s.l(normal, s.b.inputs['Normal'])
        return s.m


_M = {}
def cached(f):
    def g(*a, **k):
        key = f.__name__ + repr(a) + repr(sorted(k.items()))
        if key not in _M or _M[key].name not in bpy.data.materials: _M[key] = f(*a, **k)
        return _M[key]
    return g


def spary(g, sc, off=(0, 0, 0), w=.018):
    """Spáry mezi pláty: 1 v drážce. Mřížka se bere v rovině kolmé k převládající normále."""
    q = g.n('ShaderNodeSeparateXYZ'); g.l(g.map(1. / sc, off), q.inputs[0]); n = g.n('ShaderNodeSeparateXYZ'); g.l(g.n('ShaderNodeNewGeometry').outputs['True Normal'], n.inputs[0])
    ax, ay, az = (g.math('ABSOLUTE', n.outputs[i]) for i in range(3)); isx = g.mul(g.math('GREATER_THAN', ax, ay), g.math('GREATER_THAN', ax, az)); isz = g.mul(g.math('GREATER_THAN', az, ax), g.math('GREATER_THAN', az, ay))
    u = g.fmix(isx, q.outputs[0], q.outputs[1]); v = g.fmix(isz, q.outputs[2], q.outputs[1]); c = g.n('ShaderNodeCombineXYZ'); g.l(u, c.inputs[0]); g.l(v, c.inputs[1])
    b = g.n('ShaderNodeTexBrick', offset=.37, offset_frequency=2, squash=1.4, squash_frequency=3); g.l(c.outputs[0], b.inputs['Vector'])
    for k, val in (('Scale', 1.), ('Mortar Size', w), ('Mortar Smooth', .35), ('Bias', 0.), ('Brick Width', 1.), ('Row Height', .62)): b.inputs[k].default_value = val
    b.inputs['Color1'].default_value = (0, 0, 0, 1); b.inputs['Color2'].default_value = (1, 1, 1, 1); b.inputs['Mortar'].default_value = (.5, .5, .5, 1)
    return b.outputs['Fac'], g.bw(b.outputs['Color'])


@cached
def lak(col=(.11, .12, .11), wear=.5, rust=.4, dirt=.6, panel=.55, sc=1.1, rough=.46, seed=0, team=0.):
    """Natřený plech: barva, z hran odřená ocel, rez kolem odřenin, špína v koutech, spáry mezi pláty."""
    g = G('lak'); o = (seed * 3.7, seed * 1.9, seed * 5.3)
    steel = g.tex('Metal046A', 'diff', sc * .9, o); srough = g.tex('Metal046A', 'rough', sc * .9, o); rs = g.tex('Rust004', 'diff', sc * 1.3, o); skr = g.tex('PaintedMetal004', 'metal', sc * .75, o); odl = g.tex('PaintedMetal012', 'metal', sc * .62, o); rz = g.tex('PaintedMetal010', 'diff', sc * .7, o); fine = g.tex('green_metal_rust', 'rough', sc * 1.2, o); smou = g.tex('rusty_painted_metal', 'diff', sc * .55, o)
    big = g.noise(1.7, 5, .6, o); mid = g.noise(7., 5, .62, o); e = g.edge(.05); cav = g.ao(.22, False, 8); gr, shade = spary(g, panel, o) if panel else (0., .5)
    w = g.step(g.add(g.add(g.mul(e, .8), g.mul(mid, .5)), g.mul(big, .25)), 1.02 - wear * .42, 1.12 - wear * .42); w = g.math('MAXIMUM', w, g.mul(g.step(g.bw(skr), .4, .6), g.step(big, .66 - wear * .3, .74 - wear * .3))); w = g.math('MAXIMUM', w, g.mul(g.step(g.bw(odl), .62, .72), g.step(mid, .7 - wear * .34, .76 - wear * .34)))
    r = g.mul(g.step(g.bw(rz), .62, .4), g.step(big, .62 - rust * .3, .7 - rust * .3)); r = g.math('MAXIMUM', r, g.mul(g.step(g.add(g.add(g.mul(e, .5), g.mul(mid, .6)), g.mul(big, .4)), 1.04 - rust * .42, 1.2 - rust * .42), .85)); r = g.math('MAXIMUM', r, g.mul(gr, rust * .8) if panel else 0.)
    streak = g.mul(g.step(g.bw(smou), .24, .1), g.step(big, .38, .6)); var = g.add(.8, g.mul(g.add(g.mul(big, .5), g.mul(shade, .24)), .75)); paint = g.mix(1., col, g.mix(1., (1, 1, 1), var, 'MULTIPLY'), 'MULTIPLY')
    paint = g.mix(g.mul(streak, .7 * dirt), paint, (.07, .042, .025)); base = g.mix(r, paint, g.mix(.2, rs, (.05, .03, .02))); w = g.mul(w, g.math('SUBTRACT', 1., g.mul(r, .8))); base = g.mix(w, base, g.mix(1., steel, (.95, .94, .92), 'MULTIPLY'))
    gm = g.mul(g.step(cav, .9, .3), dirt); gm = g.math('MAXIMUM', gm, g.mul(gr, .75) if panel else 0.); base = g.mix(g.mul(gm, .82), base, (.018, .015, .012))
    ro = g.fmix(w, g.add(rough - .12, g.mul(fine, .3)), g.add(.2, g.mul(srough, .5))); ro = g.fmix(r, ro, .86); ro = g.fmix(gm, ro, .88); me = g.mul(w, g.math('SUBTRACT', 1., g.mul(gm, .8))); iv = lambda x, k=1.: g.math('SUBTRACT', 1., g.mul(x, k)); tm = g.mul(g.mul(iv(w), iv(r)), g.mul(iv(gm, .9), team)) if team else 0.
    h = g.add(g.mul(gr, -1.) if panel else 0., g.add(g.mul(w, -.16), g.add(g.mul(r, .12), g.mul(mid, .08)))); return g.done(base, ro, me, g.bump(h, .8, .016, g.bevel(.022)), tm)


@cached
def ocel(ident='Metal053B', sc=1.2, tint=(1, 1, 1), dirt=.6, rough=0., panel=0., seed=0, metal=1.):
    """Holý kov podle skenu, zašpiněný v koutech."""
    g = G('ocel'); o = (seed * 2.3, seed * 4.1, seed * 1.7); c = g.mix(1., g.tex(ident, 'diff', sc, o), tint, 'MULTIPLY'); ro = g.tex(ident, 'rough', sc, o); mt = g.tex(ident, 'metal', sc, o); hh = g.tex(ident, 'disp', sc, o)
    cav = g.ao(.2, False, 8); e = g.edge(.04); big = g.noise(2.4, 5, .6, o); gm = g.mul(g.step(cav, .95, .35), dirt); gm = g.math('MAXIMUM', gm, g.mul(g.step(big, .5, .72), dirt * .4)); gr = 0.
    if panel: gr, _ = spary(g, panel, o); gm = g.math('MAXIMUM', gm, g.mul(gr, .8))
    c = g.mix(g.mul(gm, .8), c, (.02, .016, .013)); c = g.mix(g.mul(e, .35), c, (.62, .6, .57)); ro = g.math('ADD', g.fmix(gm, ro if ro else .4, .85), rough, clamp=True); mt = g.mul(mt, metal) if mt else metal
    h = g.add(g.mul(hh, .5) if hh else 0., g.mul(gr, -1.) if panel else 0.); return g.done(c, ro, g.mul(mt, g.math('SUBTRACT', 1., g.mul(gm, .7))), g.bump(h, .6, .015, g.bevel(.018)))


@cached
def sken(ident, sc=1., tint=(1, 1, 1), sat=1., rough=None, metal=None, dirt=.4, bump=.8, dist=.03, seed=0, wet=0.):
    """Povrch rovnou podle skenu (beton, vlnitý plech, kámen, kůže)."""
    g = G('sken'); o = (seed * 2.1, seed * 3.3, seed * 1.1); c = g.mix(1., g.hsv(g.tex(ident, 'diff', sc, o), .5, sat), tint, 'MULTIPLY'); ro = g.tex(ident, 'rough', sc, o) if rough is None else rough; mt = metal if metal is not None else (g.tex(ident, 'metal', sc, o) or 0.); hh = g.tex(ident, 'disp', sc, o)
    cav = g.ao(.3, False, 8); gm = g.mul(g.step(cav, .92, .3), dirt); big = g.noise(1.3, 5, .6, o); c = g.mix(1., c, g.mix(1., (1, 1, 1), g.add(.72, g.mul(big, .56)), 'MULTIPLY'), 'MULTIPLY'); c = g.mix(g.mul(gm, .85), c, (.016, .013, .011)); ro = g.fmix(gm, ro if ro is not None else .7, .9)
    if wet: ro = g.fmix(wet, ro, .16)
    return g.done(c, ro, mt, g.bump(hh, bump, dist, g.bevel(.02)) if hh else g.bevel(.02))


@cached
def svetlo(col=(1., .55, .18), k=1.):
    """Svítící plocha: barva jde do albeda, síla do vlastní vrstvy."""
    g = G('svetlo'); return g.done(col, .35, 0., None, 0., k)
@cached
def zhave(col=(1., .36, .06), dark=(.05, .02, .012), sc=5., k=1., seed=0):
    """Žhavý povrch s chladnoucí strusku: jas podle šumu."""
    g = G('zhave'); n = g.noise(sc, 5, .62, (seed, 0, seed)); f = g.step(n, .42, .62); return g.done(g.mix(f, dark, col), .8, 0., g.bump(n, .8, .03), 0., g.mul(f, k))
@cached
def guma(sc=2.): return sken('Rubber004', sc, (.5, .48, .46), 1., None, 0., .6)
@cached
def vystraha(sc=1.2, seed=0):
    """Žlutočerné výstražné pruhy, odřené."""
    g = G('vystraha'); o = (seed * 1.3, seed, 0); w = g.n('ShaderNodeTexWave', wave_type='BANDS', bands_direction='DIAGONAL', wave_profile='SAW'); g.l(g.map(sc, o), w.inputs['Vector']); w.inputs['Scale'].default_value = 1.; w.inputs['Distortion'].default_value = 0.
    p = g.step(w.outputs['Fac'], .49, .51); mid = g.noise(7., 5, .62, o); big = g.noise(1.9, 5, .6, o); e = g.edge(.05); cav = g.ao(.2, False, 8); c = g.mix(p, (.02, .02, .02), (.52, .3, .02)); wr = g.step(g.add(g.mul(e, .7), g.add(g.mul(mid, .6), g.mul(big, .3))), .86, 1.); c = g.mix(g.mul(big, .3), c, (.07, .045, .03)); c = g.mix(wr, c, g.tex('Metal053B', 'diff', 1.2, o)); gm = g.step(cav, .92, .35); c = g.mix(g.mul(gm, .8), c, (.018, .015, .012))
    return g.done(c, g.fmix(wr, .55, .38), g.mul(wr, .9), g.bump(g.mul(wr, -.2), .6, .012, g.bevel(.02)))


# ── model ─────────────────────────────────────────────────────────────────────────────────────────
class Model:
    def __init__(s, ident, tex=512, seed=1, zem=True):
        s.id, s.tex, s.zem = ident, tex, zem; s.bones, s.bi, s.hi, s.lo, s.extra, s.rep = [], {}, [], [], [], []; s.st = [Matrix.Identity(4)]; s.cur = 0; s.uvk = 1.; s.skin = False; s.rnd = random.Random(seed)
    def bone(s, name, parent=None, at=(0, 0, 0)):
        p = s.bi[parent] if parent is not None else -1; a = Vector(at) + (s.bones[p]['a'] if p >= 0 else Vector((0, 0, 0))); s.bones.append(dict(n=name, p=p, o=[round(v, 5) for v in at], a=a)); s.bi[name] = s.cur = len(s.bones) - 1; return s
    def use(s, name): s.cur = s.bi[name]; return s
    class _At:
        def __init__(q, m, M): q.m, q.M = m, M
        def __enter__(q): q.m.st.append(q.m.st[-1] @ q.M); return q.m
        def __exit__(q, *a): q.m.st.pop()
    def at(s, t=(0, 0, 0), r=(0, 0, 0), k=1.): return s._At(s, T(t) @ R(*r) @ (S(k) if not hasattr(k, '__len__') else S(*k)))
    def mir(s, fn):
        for k in (1, -1):
            with s.at(k=(k, 1, 1)): fn(k)
    def _obj(s, bm, mat, lo, wav=0., smooth=40):
        M = C @ T(s.bones[s.cur]['a'] if s.bones else (0, 0, 0)) @ s.st[-1]; bm.transform(M)
        if M.determinant() < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
        me = bpy.data.meshes.new('d'); bm.to_mesh(me); n = len(me.vertices); bm.free(); me.shade_smooth(); me.set_sharp_from_angle(angle=rad(smooth)); ob = bpy.data.objects.new('d', me); bpy.context.collection.objects.link(ob); me.materials.append(mat)
        if lo:
            for nm, val, typ in (('bon', s.cur, 'INT'), ('bo2', s.cur, 'INT'), ('vah', 1., 'FLOAT'), ('vln', float(wav), 'FLOAT'), ('duv', s.uvk, 'FLOAT')): a = me.attributes.new(nm, typ, 'POINT'); a.data.foreach_set('value', np.full(n, val, np.int32 if typ == 'INT' else np.float32))
            s.lo.append(ob)
        else: s.hi.append(ob)
        ob['kost'] = s.cur; return ob
    def emit(s, make, mat, lo=True, wav=0., smooth=40, bev=.02, bseg=2, lobev=0., ang=30):
        """make(jemně) → bmesh. Jemný díl dostane zkosené hrany, hrubý jen je-li lobev > 0."""
        b = make(True); s._obj(_bevel(b, bev, bseg, ang) if bev else b, mat, False, smooth=smooth)
        if lo: b = make(False); s._obj(_bevel(b, lobev, 1, ang) if lobev else b, mat, True, wav, 46 if lobev else smooth)
        return s
    # základní díly
    def box(s, w, h, d, mat, at=(0, 0, 0), r=(0, 0, 0), top=(1, 1), sh=(0, 0), bev=.03, lobev=None, **k):
        bev = min(bev, w * .3, h * .3, d * .3); lb = (bev * 1.1 if min(w, h, d) > .28 and bev > .03 else 0.) if lobev is None else lobev
        with s.at(at, r): return s.emit(lambda hi: g_box(w, h, d, top, sh), mat, bev=bev, lobev=lb, **k)
    def cyl(s, r0, r1, h, mat, at=(0, 0, 0), r=(0, 0, 0), seg=28, lseg=10, bev=.015, **k):
        with s.at(at, r): return s.emit(lambda hi: g_lathe([(r0, 0), (r1, h)], seg if hi else lseg), mat, bev=min(bev, h * .3, max(r0, r1) * .4), smooth=50, **k)
    def lathe(s, prof, mat, at=(0, 0, 0), r=(0, 0, 0), seg=36, lseg=12, lprof=None, bev=0., fn=None, **k):
        k.setdefault('smooth', 45)
        with s.at(at, r): return s.emit(lambda hi: g_lathe(prof if hi or not lprof else lprof, seg if hi else lseg, fn=fn), mat, bev=bev, **k)
    def tube(s, pts, rr, mat, n=0, seg=14, lseg=6, ln=0, at=(0, 0, 0), r=(0, 0, 0), flat=1., **k):
        k.setdefault('smooth', 70)
        with s.at(at, r): return s.emit(lambda hi: g_tube(spline(pts, n if hi else (ln or max(3, n // 3))) if n else pts, rr, seg if hi else lseg, flat=flat), mat, bev=0, **k)
    def plate(s, shape, d, mat, at=(0, 0, 0), r=(0, 0, 0), bev=.025, **k):
        with s.at(at, r): return s.emit(lambda hi: g_plate(shape, d), mat, bev=min(bev, d * .35), **k)
    def ball(s, rx, mat, at=(0, 0, 0), r=(0, 0, 0), k3=(1, 1, 1), seg=24, lseg=10, y0=-1., **k):
        def mk(hi):
            n = (seg if hi else lseg) // 2; p = [];
            for i in range(n + 1): a = math.asin(y0) + (PI / 2 - math.asin(y0)) * i / n; p.append((max(0., math.cos(a)) * rx if i < n else 0., math.sin(a) * rx))
            if y0 <= -1: p[0] = (0, -rx)
            return g_lathe(p, seg if hi else lseg)
        k.setdefault('smooth', 70)
        with s.at(at, r, k3): return s.emit(mk, mat, bev=0, **k)
    # drobnosti jen do textury
    def rivets(s, pts, rr, mat):
        for p in pts:
            with s.at(p): s.emit(lambda hi: g_lathe([(rr, -.01), (rr, rr * .3), (rr * .6, rr * .75), (0, rr * .85)], 8), mat, lo=False, bev=0, smooth=70)
        return s
    def greeble(s, w, d, mats, n=14, h=.05, seed=0):
        """Náhodné krabičky, žebra a trubky na ploše w × d (v rovině XZ, ven = +y)."""
        q = random.Random(seed * 77 + 5)
        for i in range(n):
            a, b = q.uniform(.08, .32) * w, q.uniform(.08, .3) * d; x, z = q.uniform(-.5, .5) * (w - a), q.uniform(-.5, .5) * (d - b); t = q.random(); m = q.choice(mats); hh = h * q.uniform(.35, 1.)
            if t < .55: s.box(a, hh, b, m, (x, hh / 2, z), bev=.008, lo=False)
            elif t < .8: s.cyl(min(a, b) * .42, min(a, b) * .38, hh, m, (x, 0, z), seg=18, lo=False, bev=.008)
            else: s.tube([(x - a / 2, 0, z), (x - a / 2, hh, z), (x + a / 2, hh, z + b * .3), (x + a / 2, 0, z + b * .3)], hh * .28, m, n=14, seg=8, lo=False)
        return s
    def text(s, txt, size, mat, at=(0, 0, 0), r=(0, 0, 0), d=.006):
        """Šablonový nápis (písmo je v rovině XY, čelem k +z)."""
        cu = bpy.data.curves.new('t', 'FONT'); cu.body = txt; cu.size = size; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.extrude = d
        f = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
        if os.path.exists(f): cu.font = bpy.data.fonts.load(f, check_existing=True)
        o = bpy.data.objects.new('t', cu); bpy.context.collection.objects.link(o); me = o.to_mesh(); b = bmesh.new(); b.from_mesh(me); o.to_mesh_clear(); bpy.data.objects.remove(o)
        with s.at(at, r): s._obj(b, mat, False); return s
    def sit(s, V, F, mat, lo=None, wav=0., smooth=180, hi=True):
        """Vlastní síť (numpy pole v souřadnicích hry). lo = (V, F) hrubé sítě nebo počet trojúhelníků pro zjednodušení."""
        def bmf(V, F): return _bm([tuple(v) for v in V], [tuple(int(i) for i in f) for f in F])
        o = s._obj(bmf(V, F), mat, False, smooth=smooth) if hi else None
        if lo is not None:
            if isinstance(lo, int): l = s._obj(bmf(V, F), mat, True, wav, smooth); decim(l, lo)
            else: l = s._obj(bmf(*lo), mat, True, wav, smooth)
        return o
    def scan(s, ident, size=1., at=(0, 0, 0), r=(0, 0, 0), k=(1, 1, 1), lo=300, pick=None, tint=None, sat=1., val=1., axis='max', rough=None, wet=0., obarvi=False):
        """Díl ze skenu Poly Haven: vystředí, zmenší na velikost size a připraví hrubou verzi o lo trojúhelnících."""
        me0, mats = nacti(ident, pick, tint, sat, val, rough, wet, obarvi); b = bmesh.new(); b.from_mesh(me0); b.transform(C.inverted()); V = np.array([v.co for v in b.verts]); a, z = V.min(0), V.max(0); q = (z - a); L = q.max() if axis == 'max' else q['xyz'.index(axis)]
        M = S(size / L) @ T(-(a[0] + z[0]) / 2, -a[1], -(a[2] + z[2]) / 2); b.transform(M); lb = b.copy() if lo else None
        with s.at(at, r, k):
            o = s._obj(b, mats[0], False, smooth=60); o.data.materials.clear(); [o.data.materials.append(m) for m in mats]
            if lo: l = s._obj(lb, mats[0], True, 0., 60); l.data.materials.clear(); l.data.materials.append(mats[0]); decim(l, lo)
        return s
    def repeat(s, src, dst, mirror=False):
        """Kost dst dostane stejné díly (i texturu) jako src, případně zrcadlově."""
        s.rep.append((s.bi[src], s.bi[dst], mirror)); return s


def decim(o, tris):
    me = o.data; me.calc_loop_triangles(); n = len(me.loop_triangles)
    if n <= tris: return
    bpy.context.view_layer.objects.active = o; w = o.modifiers.new('w', 'WELD'); w.merge_threshold = 1e-4; m = o.modifiers.new('d', 'DECIMATE'); m.ratio = tris / n; m.use_collapse_triangulate = True
    for x in ('w', 'd'): _apply(o, x)
    me.shade_smooth(); me.set_sharp_from_angle(angle=rad(60))


def _apply(o, name):
    with bpy.context.temp_override(object=o, active_object=o, selected_objects=[o], selected_editable_objects=[o]): bpy.ops.object.modifier_apply(modifier=name)


_SK = {}
def nacti(ident, pick, tint, sat, val, rough, wet, obarvi=False):
    """Načte model ze skenu, sloučí ho do jedné sítě a srovná barvu materiálů."""
    key = repr((ident, pick, tint, sat, val, rough, wet, obarvi))
    if key in _SK: return _SK[key]
    old = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f'{ZD}/mod/{ident}/{ident}.gltf'); new = [o for o in bpy.data.objects if o not in old]; ms = [o for o in new if o.type == 'MESH' and (pick is None or any(p in o.name for p in ([pick] if isinstance(pick, str) else pick)))]
    if not ms: raise RuntimeError(f'{ident}: žádná síť pro {pick}; jsou tu ' + ', '.join(o.name for o in new if o.type == 'MESH'))
    b = bmesh.new(); mats = []; b.loops.layers.uv.new('UVMap')
    for o in ms:
        me = o.data.copy(); me.transform(o.matrix_world); base = len(mats); mats += [m for m in o.data.materials]
        me.polygons.foreach_set('material_index', np.array([p.material_index for p in me.polygons], np.int32) + base)
        if me.uv_layers: me.uv_layers[0].name = 'UVMap'
        b.from_mesh(me)
    me = bpy.data.meshes.new(ident); b.to_mesh(me); b.free()
    for o in new: bpy.data.objects.remove(o)
    done = {}
    for i, m in enumerate(mats):
        if m.name in done: mats[i] = done[m.name]; continue
        q = m.copy(); done[m.name] = q; mats[i] = q; t = q.node_tree; p = next(n for n in t.nodes if n.type == 'BSDF_PRINCIPLED'); s = p.inputs['Base Color']; INFO[q.name] = dict(team=1. if obarvi else 0., emis=0.)
        if obarvi:                                            # jas skenu srovnat na .36, barvu dodá krajina ve hře
            im = next((n.image for n in t.nodes if n.type == 'TEX_IMAGE' and n.image and 'diff' in n.image.filepath.lower()), None); px = np.empty(im.size[0] * im.size[1] * 4, np.float32); im.pixels.foreach_get(px); c_ = px.reshape(-1, 4)[::37, :3]; c_ = np.where(c_ <= .04045, c_ / 12.92, ((c_ + .055) / 1.055) ** 2.4); val = .36 / float(c_.mean())
        if s.is_linked:
            f = s.links[0].from_socket
            if f.node.type == 'MIX' and any(l.from_node.type == 'VERTEX_COLOR' for i in f.node.inputs for l in i.links): f = next(l.from_socket for i in f.node.inputs for l in i.links if l.from_node.type == 'TEX_IMAGE')   # barvy vrcholů se sloučením ztratí a násobily by nulou
            h = t.nodes.new('ShaderNodeHueSaturation'); h.inputs['Saturation'].default_value = sat; h.inputs['Value'].default_value = val; t.links.new(f, h.inputs['Color']); x = t.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1.; x.inputs[7].default_value = tuple(tint or (1, 1, 1)) + (1,); t.links.new(h.outputs[0], x.inputs[6]); t.links.new(x.outputs[2], s)
        if rough is not None:
            for l in list(p.inputs['Roughness'].links): t.links.remove(l)
            p.inputs['Roughness'].default_value = rough
        if wet and p.inputs['Roughness'].is_linked: a = p.inputs['Roughness'].links[0].from_socket; k = t.nodes.new('ShaderNodeMath'); k.operation = 'MULTIPLY'; k.inputs[1].default_value = 1 - wet; t.links.new(a, k.inputs[0]); t.links.new(k.outputs[0], p.inputs['Roughness'])
    _SK[key] = (me, mats); return _SK[key]
