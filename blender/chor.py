"""Chór: černé sklo, tmavý titan a studené vnitřní světlo. Stroje, které znějí."""
from dilna import *
from sada import TYM


class N:
    """Materiály Chóru."""
    def __getattr__(s, k):
        return dict(sklo=lambda: sklo(), sklo2=lambda: sklo((.1, .07, .19), .6, 1.7, 2), cire=lambda: sklo((.16, .26, .42), .8, 2.4, 3, .34), titan=lambda: titan(), titan2=lambda: titan((.085, .08, .088), .42, 2), svetly=lambda: titan((.5, .48, .47), .24, 3, 0.), tym=lambda: smalt(), jadro=lambda: svetlo((.62, .86, 1.), 1.), jadro2=lambda: jadro(), zlab=lambda: G('zlab').done((.006, .006, .008), .7, 0.), kamen=lambda: kamen())[k]()


@cached
def sklo(col=(.05, .065, .12), zar=.42, sc=1.6, seed=0, kov=.14):
    """Obsidián: skoro zrcadlo, hluboko uvnitř lomy, po kterých běží světlo."""
    g = G('sklo'); o = (seed * 3.3, seed * 1.7, seed * 2.9); n = g.noise(2.2 * sc, 5, .6, o); v = g.n('ShaderNodeTexVoronoi', feature='DISTANCE_TO_EDGE'); w = g.n('ShaderNodeVectorMath', operation='ADD'); g.l(g.map((2.1 * sc, 1.1 * sc, 2.1 * sc), o), w.inputs[0]); nn = g.n('ShaderNodeTexNoise'); g.l(g.map(1.7 * sc), nn.inputs['Vector']); nn.inputs['Scale'].default_value = 1.; g.l(nn.outputs['Color'], w.inputs[1]); g.l(w.outputs[0], v.inputs['Vector']); v.inputs['Scale'].default_value = 1.; e = g.edge(.014); cav = g.ao(.2, False, 8)
    lom = g.mul(g.step(v.outputs['Distance'], .02, .0), g.step(n, .44, .62)); mlha = g.mul(g.step(n, .5, .8), .16); em = g.mul(g.add(g.add(lom, mlha), g.mul(e, .3)), zar); c = g.mix(g.step(n, .3, .7), tuple(x * .5 for x in col), col); c = g.mix(g.mul(e, .7), c, (.42, .6, .8)); c = g.mix(g.math('MINIMUM', g.mul(em, 2.), 1.), c, (.45, .72, 1.)); gm = g.step(cav, .8, .25); c = g.mix(g.mul(gm, .7), c, (.008, .008, .012)); sm = g.noise(16. * sc, 4, .6, o)
    return g.done(c, g.fmix(sm, .03, .13), kov, g.bump(g.add(g.mul(sm, .12), g.mul(lom, -.3)), .35, .015, g.bevel(.01)), 0., em)


@cached
def titan(col=(.15, .145, .155), rough=.32, seed=0, svit=.7):
    """Kartáčovaný tmavý titan s rytými linkami a zalomenými světlými hranami."""
    g = G('titan'); o = (seed * 1.3, seed * 2.1, seed * .7); k = g.tex('Metal027', 'rough', 1.5, o); d = g.tex('Metal058A', 'diff', 1.4, o); n = g.noise(3., 5, .6, o); e = g.edge(.018); cav = g.ao(.16, False, 8); gr, sh = spary(g, .36, o, .012); c = g.mix(1., col, g.mix(1., (1, 1, 1), g.add(.62, g.add(g.mul(n, .5), g.mul(sh, .22))), 'MULTIPLY'), 'MULTIPLY'); c = g.mix(.25, c, g.mix(1., d, col, 'MULTIPLY')); c = g.mix(g.mul(e, .6), c, (.7, .7, .72)); gm = g.math('MAXIMUM', g.mul(g.step(cav, .9, .3), .85), g.mul(gr, .8)); c = g.mix(gm, c, (.012, .012, .015))
    em = g.mul(g.mul(g.step(gr, .5, .9), g.step(g.noise(1.5, 3, .5, (seed + 2, 7, 1)), .5, .56)), svit) if svit else 0.; c = g.mix(em, c, (.5, .8, 1.)) if svit else c
    return g.done(c, g.fmix(gm, g.add(rough - .12, g.mul(n, .24)), .7), g.fmix(gm, .95, .2), g.bump(g.add(g.mul(gr, -1.), g.mul(k, .06)), .7, .012, g.bevel(.014)), 0., em)


@cached
def smalt(col=TYM, seed=0):
    """Lesklý smalt v barvě hráče, na hranách proškrábaný na titan."""
    g = G('smalt'); n = g.noise(4., 5, .6); m_ = g.noise(13., 4, .6, (3, 1, 2)); e = g.edge(.014); cav = g.ao(.16, False, 8); w = g.step(g.add(g.mul(e, .8), g.mul(m_, .45)), .86, .98); gm = g.mul(g.step(cav, .9, .3), .7); c = g.mix(1., col, g.mix(1., (1, 1, 1), g.add(.82, g.mul(n, .34)), 'MULTIPLY'), 'MULTIPLY'); c = g.mix(w, c, (.5, .49, .5)); c = g.mix(gm, c, (.012, .012, .015)); return g.done(c, g.fmix(w, g.add(.16, g.mul(n, .16)), .3), g.mul(w, .95), g.bump(g.mul(w, -.2), .5, .01, g.bevel(.014)), g.mul(g.math('SUBTRACT', 1., w), g.math('SUBTRACT', 1., gm)))


@cached
def jadro(col=(.6, .84, 1.), sc=3.):
    """Proudící světlo pod sklem."""
    g = G('jadro'); n = g.noise((sc, sc * .4, sc), 5, .62); f = g.step(n, .34, .66); return g.done(g.mix(f, tuple(x * .16 for x in col), col), .12, 0., None, 0., g.add(.25, g.mul(f, .75)))


@cached
def kamen(seed=0):
    """Leštěný černý mramor základů."""
    return sken('Marble006', .5, (.12, .115, .13), .3, None, 0., .7, .3, .01)


def strep(m, mat, a, b, r, hran=5, seed=1, spice=(.28, .22), k=(1, 1), lo=True, bev=.012, vr=.2, **kw):
    """Krystal z bodu a do b: nepravidelný hranol se dvěma lomenými hroty."""
    a, b = Vector(a), Vector(b); d = b - a; L = d.length; Q = Vector((0, 1, 0)).rotation_difference(d.normalized()).to_matrix().to_4x4(); q = random.Random(seed); an = [i / hran * 2 * PI + q.uniform(-.24, .24) for i in range(hran)]; rr = [r * q.uniform(1 - vr, 1 + vr) for _ in an]
    def mk(hi):
        vs = [(q0, 0, q1) for q0, q1 in ((r * .1, 0),)]; V = [(math.sin(t) * p * .04, 0, math.cos(t) * p * .04) for t, p in zip(an, rr)]; V += [(math.sin(t) * p * .86 * k[0], L * spice[0], math.cos(t) * p * .86 * k[1]) for t, p in zip(an, rr)]; V += [(math.sin(t) * p * k[0], L * (1 - spice[1]), math.cos(t) * p * k[1]) for t, p in zip(an, rr)]; V += [(math.sin(t) * p * .05, L, math.cos(t) * p * .05) for t, p in zip(an, rr)]; n = hran; F = [tuple(reversed(range(n))), tuple(range(3 * n, 4 * n))] + [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(3) for i in range(n)]; B = g_bm(V, F); bmesh.ops.recalc_face_normals(B, faces=B.faces[:]); return B
    m.st.append(m.st[-1] @ T(a) @ Q); m.emit(mk, mat, lo=lo, bev=min(bev, r * .3), bseg=2, smooth=24, ang=12, **kw); m.st.pop(); return m


def g_bm(V, F): import dilna; return dilna._bm(V, F)


def cepel(m, mat, pts, w, d, lo=True, bev=.01, **kw):
    """Zahnutá čepel podél křivky v rovině YZ: hřbet a ostří, w(t) šířka, d tloušťka."""
    P = spline(pts, 15); Pl = spline(pts, 7)
    def mk(hi):
        q = P if hi else Pl; n = len(q); V, F = [], []
        for i, p in enumerate(q): t = i / (n - 1); tg = (q[min(n - 1, i + 1)] - q[max(0, i - 1)]).normalized(); s = Vector((1, 0, 0)); u = tg.cross(s).normalized(); ww = w(t); V += [p - u * ww * .45, p + s * d * (1 - t * .7), p + u * ww * .55, p - s * d * (1 - t * .7)]
        for i in range(n - 1): F += [(i * 4 + j, i * 4 + (j + 1) % 4, i * 4 + 4 + (j + 1) % 4, i * 4 + 4 + j) for j in range(4)]
        F += [(3, 2, 1, 0), tuple((n - 1) * 4 + j for j in range(4))]; B = g_bm(V, F); bmesh.ops.recalc_face_normals(B, faces=B.faces[:]); return B
    return m.emit(mk, mat, lo=lo, bev=bev * .5, smooth=40, ang=35, **kw)


def prsten(m, mat, R0, r, at=(0, 0, 0), rot=(0, 0, 0), a0=0., a1=2 * PI, prof=None, lseg=20, seg=80, k=(1, 1), lo=True, **kw):
    """Prstenec hranatého průřezu (r = polovina výšky a šířky)."""
    pr = prof or [(-1, -.5), (-.5, -1), (.5, -1), (1, -.5), (1, .5), (.5, 1), (-.5, 1), (-1, .5)]; pl = [(-1, -.8), (1, -.8), (1, .8), (-1, .8)]; full = a1 - a0 > 6.27
    def mk(hi):
        n = seg if hi else lseg; p = pr if hi else pl; V, F = [], []; c = len(p); m_ = n if full else n + 1
        for i in range(m_):
            a = a0 + (a1 - a0) * i / n
            for x, y in p: V.append((math.sin(a) * (R0 + x * r * k[0]), y * r * k[1], math.cos(a) * (R0 + x * r * k[0])))
        for i in range(n): j = (i + 1) % m_ if full else i + 1; F += [(i * c + q, i * c + (q + 1) % c, j * c + (q + 1) % c, j * c + q) for q in range(c)]
        if not full: F += [tuple(range(c)), tuple(reversed([(m_ - 1) * c + q for q in range(c)]))]
        B = g_bm(V, F); bmesh.ops.recalc_face_normals(B, faces=B.faces[:]); return B
    with m.at(at, rot): return m.emit(mk, mat, lo=lo, bev=0, smooth=34, **kw)


def ladicka_(m, mat, at, h, w, r, rot=(0, 0, 0), lseg=5, lo=True):
    """Ladička: dva hroty na společném krku."""
    with m.at(at, rot): m.tube([(-w, h, 0), (-w, h * .42, 0), (-w * .72, h * .27, 0), (0, h * .2, 0), (w * .72, h * .27, 0), (w, h * .42, 0), (w, h, 0)], r, mat, n=30, seg=12, lseg=lseg, ln=9, lo=lo); m.tube([(0, 0, 0), (0, h * .22, 0)], r * 1.15, mat, seg=12, lseg=lseg, lo=lo)
    return m


def stripek():
    """Střípek: plovoucí dělník, krystal v rotujícím prstenci, dvě ladičky drží náklad."""
    m, n = Model('stripek', 448, zem=False), N(); m.bone('telo', None, (0, .55, 0)); strep(m, n.sklo, (0, -.3, -.02), (0, .3, .0), .12, 6, 3, (.42, .3)); m.lathe([(.06, -.05), (.135, -.045), (.15, 0), (.135, .045), (.06, .05)], n.titan, lseg=9, seg=36); m.ball(.05, n.jadro, (0, .03, .125), lseg=6); m.mir(lambda k: m.plate([(0, -.02), (.05, -.05), (.16, .1), (.12, .22), (.04, .14)], .03, n.tym, (.1, .0, -.02), (0, .3, 0), bev=.008)); m.box(.05, .14, .06, n.titan2, (0, .02, -.13), bev=.012); strep(m, n.sklo2, (0, .05, -.15), (0, .24, -.24), .03, 4, 5)
    m.bone('prst', 'telo', (0, 0, 0)); prsten(m, n.titan, .235, .018, rot=(.18, 0, 0), lseg=16); [m.box(.03, .05, .05, n.jadro, (math.sin(a) * .235, -math.cos(a) * .235 * .18, math.cos(a) * .235), (0, a, 0), bev=.006, lo=i % 2 == 0) for i, a in enumerate(np.linspace(0, 2 * PI, 7)[:-1])]; [strep(m, n.cire, (math.sin(a) * .235, .0, math.cos(a) * .235), (math.sin(a) * .33, .01, math.cos(a) * .33), .02, 4, i) for i, a in enumerate(np.linspace(.5, 2 * PI + .5, 4)[:-1])]
    for s, k in (('L', 1), ('P', -1)):
        m.bone('ram' + s, 'telo', (k * .13, -.05, .06))
        if k > 0: m.ball(.035, n.titan2, lseg=6); m.tube([(0, 0, 0), (.07, -.06, .1), (.03, -.08, .22)], .019, n.titan, n=8, seg=10, lseg=5, ln=3); ladicka_(m, n.svetly, (.03, -.08, .2), .15, .028, .009, (PI / 2, 0, 0), 3); m.ball(.012, n.jadro, (.03, -.08, .29), lseg=4)
    m.repeat('ramL', 'ramP', True); m.bone('naklad', 'telo', (0, -.12, .36)); m.scan('rock_07', .17, (0, -.05, 0), (0, .4, 0), lo=60, tint=(.62, .42, .33), sat=.5, val=.5); m.pec = dict(ext=.02, aod=.25); return m


def tenor():
    """Tenor: skelný šermíř na lomených nohách, místo předloktí dlouhé čepele, hlava jako ladička."""
    m, n = Model('tenor', 640), N(); m.bone('panev', None, (0, .74, 0)); m.box(.16, .1, .13, n.titan, top=(1.2, 1), bev=.025, lobev=.018); strep(m, n.sklo, (0, .03, .08), (0, -.22, .1), .045, 4, 2); m.mir(lambda k: strep(m, n.tym, (.09, .06, 0), (.14, -.2, .02), .05, 4, 3, k=(.5, 1.2)))
    # nohy: stehno dopředu, holeň dozadu, nárt
    for k, s in ((-1, 'P'), (1, 'L')):
        m.bone('steh' + s, 'panev', (k * .1, -.03, 0))
        if s == 'P': m.ball(.05, n.titan2, lseg=6); cepel(m, n.titan, [(0, .02, 0), (0, -.14, .06), (0, -.3, .13)], lambda t: .11 - .04 * t, .035); strep(m, n.sklo, (0, .0, .06), (0, -.26, .19), .038, 4, 7, k=(1, .6))
        m.bone('hol' + s, 'steh' + s, (0, -.3, .13))
        if s == 'P': m.ball(.035, n.titan2, lseg=5); cepel(m, n.sklo, [(0, .06, .03), (0, -.14, -.05), (0, -.27, -.13)], lambda t: .085 - .045 * t, .026); m.tube([(0, 0, -.02), (0, -.26, -.14)], .014, n.svetly, seg=9, lseg=4)
        m.bone('nart' + s, 'hol' + s, (0, -.27, -.13))
        if s == 'P': m.ball(.026, n.titan2, lseg=5); cepel(m, n.titan, [(0, .03, -.03), (0, -.07, .04), (0, -.13, .19)], lambda t: .06 - .04 * t, .024)
    for q in ('steh', 'hol', 'nart'): m.repeat(q + 'P', q + 'L', True)
    m.bone('trup', 'panev', (0, .07, 0)); m.tube([(0, 0, 0), (0, .12, -.02), (0, .3, -.01)], .035, n.titan2, n=8, seg=12, lseg=6, ln=3); [m.lathe([(.05, 0), (.055, .012), (.05, .024)], n.svetly, (0, .03 + i * .045, -.01), lseg=7, seg=20, lo=False) for i in range(4)]
    strep(m, n.sklo, (0, .06, .05), (0, .5, .09), .11, 5, 11, (.35, .3), (1.05, .6)); m.mir(lambda k: strep(m, n.sklo, (.05, .16, .0), (.15, .46, -.01), .07, 5, 12, (.3, .3), (1, .8))); m.ball(.045, n.jadro, (0, .29, .125), lseg=7); prsten(m, n.titan, .06, .012, (0, .29, .125), (PI / 2, 0, 0), lseg=9); m.mir(lambda k: m.plate([(0, 0), (.1, -.03), (.21, .06), (.17, .19), (.05, .15)], .05, n.tym, (.1, .36, -.0), (0, .25, 0), bev=.014, lobev=.01)); m.mir(lambda k: strep(m, n.cire, (.2, .48, -.02), (.3, .68, -.1), .036, 4, 9)); m.box(.12, .22, .06, n.titan, (0, .3, -.07), top=(1.3, 1), bev=.016)
    m.bone('hlava', 'trup', (0, .53, .01)); m.lathe([(.03, -.04), (.04, 0), (.03, .03)], n.titan2, lseg=6, seg=16); strep(m, n.sklo, (0, -.02, .02), (0, .17, .03), .055, 6, 21, (.4, .34), (.8, 1.1)); m.box(.075, .012, .02, n.jadro, (0, .075, .075), bev=.003); ladicka_(m, n.svetly, (0, .08, -.03), .26, .05, .011, (-.18, 0, 0), 4)
    for s, k in (('P', -1), ('L', 1)):
        m.bone('ram' + s, 'trup', (k * .2, .42, 0))
        if s == 'P': m.ball(.055, n.titan2, lseg=7); m.tube([(0, 0, 0), (-.05, -.13, .02), (-.05, -.24, .05)], lambda t: .034 - .008 * t, n.titan, n=8, seg=12, lseg=6, ln=3); strep(m, n.sklo, (-.06, -.02, 0), (-.09, -.22, .05), .036, 4, 31)
        m.bone('cep' + s, 'ram' + s, (k * .05, -.24, .05))
        if s == 'P': m.ball(.036, n.svetly, lseg=6); m.box(.06, .1, .1, n.titan, (0, -.02, .05), bev=.014, lobev=.01); m.mir(lambda j: None); cepel(m, n.cire, [(0, .0, .05), (0, -.03, .35), (0, .03, .66), (0, .16, .9)], lambda t: .13 * (1 - t) ** .6 + .006, .02, bev=.006); m.tube([(0, .045, .06), (0, .02, .35), (0, .08, .62)], .008, n.jadro, n=12, seg=8, lseg=3, ln=4)
    m.repeat('ramP', 'ramL', True); m.repeat('cepP', 'cepL', True); m.pec = dict(ext=.022, aod=.3); return m


def sopran():
    """Soprán: vznášející se postava v plášti ze skelných střepů, před sebou nese dlouhou čočkovou trubici."""
    m, n = Model('sopran', 640, zem=False), N(); m.bone('telo', None, (0, .82, 0)); m.lathe([(.05, -.1), (.12, -.06), (.1, .06), (.055, .14), (.075, .24), (.1, .34), (.07, .4), (.03, .42)], n.titan, lprof=[(.05, -.1), (.12, -.05), (.055, .14), (.1, .33), (.03, .42)], lseg=8, seg=32); strep(m, n.sklo, (0, .1, .05), (0, .42, .07), .075, 5, 4, (.35, .3), (1.05, .6)); m.ball(.03, n.jadro, (0, .29, .11), lseg=6); m.mir(lambda k: m.plate([(0, 0), (.09, -.03), (.14, .06), (.04, .12)], .05, n.tym, (.07, .29, -.01), (0, .3, 0), bev=.012)); m.mir(lambda k: strep(m, n.sklo2, (.13, .33, -.02), (.22, .56, -.12), .028, 4, 3))
    for i in range(6):
        a = i / 6 * 2 * PI + PI / 6; s, c = math.sin(a), math.cos(a); m.bone(f's{i}', 'telo', (s * .09, -.05, c * .09))
        if i < 2: strep(m, n.sklo if i else n.tym, (0, .05, 0), (s * .16, -.62 + .1 * (i % 2), c * .16), .085, 5, 7 + i, (.22, .5), (1.1, .5) if i == 0 else (.55, 1.1), vr=.12)
        else: pass
    m.toc = [(f's{i % 2}', f's{i}', (i - i % 2) / 6 * 2 * PI) for i in range(2, 6)]
    m.bone('hlava', 'telo', (0, .45, .01)); strep(m, n.sklo, (0, -.04, .02), (0, .17, .03), .052, 6, 8, (.4, .34), (.85, 1.1)); m.box(.012, .07, .02, n.jadro, (0, .075, .082), bev=.003); prsten(m, n.svetly, .15, .009, (0, .11, -.06), (PI / 2 - .2, 0, 0), lseg=16, seg=56); [strep(m, n.cire, (math.sin(a) * .15, .11 + math.cos(a) * .148, -.06), (math.sin(a) * .24, .12 + math.cos(a) * .24, -.08), .016, 4, i) for i, a in enumerate((-1.1, -.55, 0, .55, 1.1))]
    m.bone('zbran', 'telo', (0, .2, .1)); paz = lambda k: m.tube([(k * .14, .12, -.1), (k * .2, -.03, .02), (k * .05, -.03, .16)], .024, n.titan, n=10, seg=10, lseg=5, ln=4); m.mir(lambda k: m.tube([(.14, .12, -.1), (.2, -.03, .02), (.05, -.03, .16)], .024, n.titan, n=10, seg=10, lseg=5, ln=4)); m.lathe([(.028, -.18), (.04, -.14), (.03, 0), (.03, .3), (.05, .32), (.05, .36), (.028, .38), (.028, .62), (.06, .66), (.07, .7), (.05, .72), (.045, .68), (0, .68)], n.titan2, (0, 0, .05), (PI / 2, 0, 0), lprof=[(.035, -.18), (.03, .3), (.045, .34), (.028, .4), (.028, .62), (.068, .7), (0, .69)], lseg=7, seg=26); m.ball(.045, n.jadro, (0, 0, .735), k3=(1, 1, .5), lseg=7); m.tube([(0, .05, .08), (0, .05, .62)], .008, n.jadro, seg=8, lseg=3); [m.lathe([(.05, 0), (.055, .01), (.05, .02)], n.tym, (0, 0, .16 + i * .1), (PI / 2, 0, 0), lseg=7, seg=24, lo=False) for i in range(3)]; strep(m, n.cire, (0, .02, .34), (0, .16, .2), .024, 4, 5); m.pec = dict(ext=.022, aod=.3); return m


def fuga():
    """Fuga: nízký skelný běžec, dva srpy vpředu, za sebou dvojice hlasů, která opakuje každý pohyb."""
    m, n = Model('fuga', 512, zem=False), N(); m.bone('telo', None, (0, .46, 0)); strep(m, n.sklo, (0, 0, -.3), (0, .02, .42), .12, 5, 2, (.45, .5), (1.2, .62)); m.box(.1, .06, .3, n.titan, (0, .06, -.04), top=(.7, .8), bev=.018, lobev=.014); m.ball(.04, n.jadro, (0, .1, .08), lseg=6); m.mir(lambda k: m.plate([(-.18, 0), (.14, 0), (.02, .16), (-.16, .2)], .03, n.tym, (.06, .04, -.02), (PI / 2 - .5, 0, -PI / 2), bev=.008)); [m.box(.012, .02, .06, n.jadro, (k * .05, .045, .22), (0, k * .2, 0), bev=.003) for k in (-1, 1)]
    for s, k in (('L', 1), ('P', -1)):
        m.bone('cep' + s, 'telo', (k * .1, .0, .1))
        if k > 0: m.ball(.045, n.titan2, lseg=6); m.st.append(m.st[-1] @ R(0, .55, -PI / 2 + .25)); cepel(m, n.cire, [(0, .0, .0), (0, .1, .22), (0, .06, .46), (0, -.1, .62)], lambda t: .15 * (1 - t) ** .55 + .006, .02, bev=.006); m.tube([(0, .06, .02), (0, .14, .22), (0, .09, .42)], .008, n.jadro, n=10, seg=8, lseg=3, ln=4); m.st.pop()
    m.repeat('cepL', 'cepP', True)
    for i, (x, z, q) in enumerate(((.2, -.36, .78), (-.2, -.36, .78), (0, -.62, .6))):
        m.bone(f'h{i}', 'telo', (x, .0, z))
        if i == 0: strep(m, n.sklo2, (0, 0, -.17), (0, .02, .24), .075, 5, 5, (.45, .5), (1.3, .5)); m.ball(.022, n.jadro, (0, .045, .02), lseg=5); m.mir(lambda k: strep(m, n.cire, (.04, 0, .02), (.17, .0, -.16), .022, 4, 6))
        else: m.repeat('h0', f'h{i}')
    m.pec = dict(ext=.02, aod=.25); return m


def kanon():
    """Kánon: těžké dělo na čtyřech opěrách, tři prstence se zvětšují směrem k ústí a zesilují týž paprsek."""
    m, n = Model('kanon', 768), N(); m.bone('telo', None, (0, .38, 0)); m.lathe([(.12, -.12), (.3, -.08), (.34, 0), (.3, .08), (.16, .13), (0, .13)], n.titan, lprof=[(.12, -.12), (.33, -.03), (.32, .06), (.16, .13), (0, .13)], lseg=11, seg=44); m.ball(.09, n.jadro2, (0, -.1, 0), lseg=8); [m.plate([(-.09, 0), (.09, 0), (.05, .22), (-.05, .22)], .04, n.tym, (math.sin(a) * .3, -.02, math.cos(a) * .3), (rad(62), a, 0) if False else (rad(-58), a, 0), bev=.012) for a in (PI / 2, -PI / 2, PI)]
    P = [(.74, .75), (2.4, .75), (-.74, .75), (-2.4, .75)]
    for i, (a, L) in enumerate(P):
        s, c = math.sin(a), math.cos(a); m.bone(f'n{i}a', 'telo', (s * .26, .0, c * .26))
        if i == 0: O_ = m.st[-1] @ R(0, a, 0); m.st.append(O_); m.ball(.07, n.titan2, lseg=7); cepel(m, n.titan, [(0, -.02, -.02), (0, .15, .14), (0, .17, .3)], lambda t: .12 - .03 * t, .045); strep(m, n.sklo, (0, .08, .0), (0, .27, .3), .05, 5, 3, (.3, .3), (1.1, .6)); m.st.pop()
        m.bone(f'n{i}b', f'n{i}a', (s * .3, .17, c * .3))
        if i == 0: m.st.append(m.st[-1] @ R(0, a, 0)); m.ball(.05, n.titan2, lseg=6); cepel(m, n.sklo, [(0, .05, -.02), (0, -.2, .14), (0, -.55, .16)], lambda t: .13 * (1 - t) ** .7 + .02, .04); m.tube([(0, 0, .03), (0, -.3, .12), (0, -.52, .15)], .02, n.svetly, n=8, seg=10, lseg=4, ln=3); m.st.pop()
    m.toc = [(f'n0{p}', f'n{i}{p}', P[i][0] - P[0][0]) for i in (1, 2, 3) for p in 'ab']
    m.bone('vez', 'telo', (0, .14, 0)); m.lathe([(.17, 0), (.19, .02), (.17, .06), (.1, .08)], n.titan2, lseg=10, seg=36); m.mir(lambda k: m.plate([(-.14, 0), (.14, 0), (.07, .24), (-.07, .24)], .04, n.titan, (.13, .03, 0), (0, PI / 2, 0), bev=.012)); m.bone('hlaven', 'vez', (0, .2, 0)); m.lathe([(.05, -.42), (.09, -.36), (.1, -.1), (.075, .0), (.075, .12)], n.titan2, (0, 0, 0), (PI / 2, 0, 0), lseg=9, seg=32); strep(m, n.sklo, (0, .0, -.52), (0, .0, .12), .1, 6, 14, (.3, .3)); m.mir(lambda k: m.box(.025, .05, .9, n.titan, (.085, 0, .42), bev=.008, lobev=0)); m.box(.03, .025, .9, n.titan, (0, .1, .42), bev=.006); m.mir(lambda k: m.plate([(-.3, 0), (.1, 0), (.02, .1), (-.26, .12)], .025, n.tym, (.1, .02, -.05), (0, -PI / 2, 0), bev=.007)); m.tube([(0, 0, .1), (0, 0, .95)], .012, n.jadro, seg=9, lseg=4)
    for i, (z, r) in enumerate(((.26, .13), (.55, .165), (.86, .205))): m.bone(f'r{i}', 'hlaven', (0, 0, z)); prsten(m, n.titan, r, .028, rot=(PI / 2, 0, 0), lseg=14, seg=60, k=(.7, 1.4)); prsten(m, n.jadro, r - .02, .008, rot=(PI / 2, 0, 0), lseg=12, seg=48); [strep(m, n.cire, (math.sin(a) * r, math.cos(a) * r, 0), (math.sin(a) * (r + .1), math.cos(a) * (r + .1), -.06), .022, 4, j) for j, a in enumerate(np.linspace(0, 2 * PI, 4 + i)[:-1])]
    m.pec = dict(ext=.03, aod=.4); return m


def flazolet():
    """Flažolet: štíhlý stíhač, trup jako flétna, šípová skelná křídla."""
    m, n = Model('flazolet', 640, zem=False), N(); m.bone('telo', None, (0, .1, 0)); m.lathe([(.0, -.62), (.045, -.6), (.07, -.4), (.085, -.1), (.08, .2), (.055, .45), (.03, .62), (0, .8)], n.titan, (0, 0, 0), (PI / 2, 0, 0), lprof=[(0, -.62), (.06, -.5), (.085, -.1), (.075, .25), (.03, .62), (0, .8)], lseg=8, seg=36); [m.cyl(.018, .018, .02, n.jadro, (0, .075, .32 - i * .11), lseg=5, seg=14, bev=0, lo=i % 2 == 0) for i in range(6)]; strep(m, n.sklo, (0, .05, -.42), (0, .1, .2), .055, 5, 3, (.35, .4), (1, .8)); m.cyl(.05, .045, .02, n.jadro2, (0, 0, -.61), (PI / 2, 0, 0), lseg=8); prsten(m, n.svetly, .075, .012, (0, 0, -.5), (PI / 2, 0, 0), lseg=9)
    for s, k in (('L', 1), ('P', -1)):
        m.bone('kr' + s, 'telo', (k * .06, 0, -.05))
        if k > 0: m.plate([(.0, .3), (.12, .24), (.78, -.42), (.8, -.56), (.42, -.34), (.1, -.3), (.0, -.34)], .026, n.sklo, (0, 0, 0), (-PI / 2, 0, 0), bev=.01, lobev=0); m.plate([(.06, .2), (.16, .15), (.62, -.32), (.4, -.27), (.1, -.22)], .034, n.tym, (0, .0, 0), (-PI / 2, 0, 0), bev=.008); m.tube([(.02, .0, .3), (.13, .0, .24), (.79, .0, -.44)], .012, n.svetly, seg=9, lseg=4); m.lathe([(.02, -.16), (.03, -.1), (.028, .12), (.018, .2), (0, .2)], n.titan2, (.36, -.03, -.06), (PI / 2, 0, 0), lseg=6, seg=20); m.ball(.018, n.jadro, (.36, -.03, .15), lseg=5); strep(m, n.cire, (.74, .0, -.46), (.84, .06, -.74), .02, 4, 3)
    m.repeat('krL', 'krP', True); m.mir(lambda k: m.plate([(0, 0), (.16, 0), (.05, .22), (-.05, .24)], .016, n.tym, (.05, .05, -.5), (0, PI / 2, .35) if False else (0, PI / 2, 0), bev=.005)); m.pec = dict(ext=.02, aod=.25); return m


def kantor():
    """Kantor: vysoký dirigent, za ním kruh plovoucích ladiček, v ruce hůl s jádrem."""
    m, n = Model('kantor', 768, zem=False), N(); m.bone('telo', None, (0, 1.0, 0)); m.lathe([(.06, -.12), (.14, -.08), (.12, .06), (.065, .18), (.09, .3), (.13, .42), (.09, .5), (.04, .52)], n.titan, lprof=[(.06, -.12), (.14, -.06), (.065, .18), (.13, .41), (.04, .52)], lseg=9, seg=36); strep(m, n.sklo, (0, .14, .06), (0, .54, .08), .09, 5, 6, (.35, .3), (1.1, .6)); m.ball(.045, n.jadro, (0, .37, .135), lseg=7); prsten(m, n.svetly, .06, .009, (0, .37, .135), (PI / 2, 0, 0), lseg=10); m.mir(lambda k: m.plate([(0, 0), (.12, -.05), (.2, .06), (.13, .2), (.02, .14)], .05, n.tym, (.09, .36, -.01), (0, .25, 0), bev=.014, lobev=.01)); m.mir(lambda k: strep(m, n.sklo2, (.18, .46, -.03), (.3, .8, -.16), .04, 5, 3))
    for i in range(8):
        a = i / 8 * 2 * PI + PI / 8; s, c = math.sin(a), math.cos(a); m.bone(f's{i}', 'telo', (s * .1, -.07, c * .1))
        if i < 2: strep(m, n.sklo if i else n.tym, (0, .06, 0), (s * .22, -.78 + .12 * i, c * .22), .1, 5, 9 + i, (.2, .5), (1.1, .5), vr=.12)
    m.toc = [(f's{i % 2}', f's{i}', (i - i % 2) / 8 * 2 * PI) for i in range(2, 8)]
    m.bone('hlava', 'telo', (0, .55, .02)); strep(m, n.sklo, (0, -.05, .02), (0, .24, .04), .064, 6, 5, (.36, .42), (.85, 1.1)); m.box(.09, .012, .02, n.jadro, (0, .085, .1), bev=.003); m.box(.012, .07, .02, n.jadro, (0, .1, .1), bev=.003); [strep(m, n.svetly, (k * .03, .16, -.03), (k * (.05 + .05 * j), .42 - .06 * j, -.12), .014, 4, j) for j in range(3) for k in (-1, 1)]
    m.bone('kruh', 'telo', (0, .46, -.22)); prsten(m, n.titan, .42, .016, rot=(PI / 2, 0, 0), lseg=22, seg=80); prsten(m, n.jadro, .395, .005, rot=(PI / 2, 0, 0), lseg=18, seg=64); [ladicka_(m, n.svetly, (math.sin(a) * .42, math.cos(a) * .42, 0), .26, .045, .012, (0, 0, -a), 4) for a in np.linspace(-1.9, 1.9, 7)]
    m.bone('ruka', 'telo', (-.2, .4, .02)); m.tube([(0, 0, 0), (-.07, -.16, .08), (-.02, -.18, .26)], .028, n.titan, n=10, seg=10, lseg=5, ln=4); m.tube([(-.02, -.7, .24), (-.02, .42, .32)], .016, n.titan2, seg=10, lseg=5); prsten(m, n.svetly, .085, .013, (-.02, .52, .325), (PI / 2, 0, 0), lseg=12, seg=44); m.ball(.05, n.jadro, (-.02, .52, .325), lseg=7); strep(m, n.cire, (-.02, .6, .33), (-.02, .8, .345), .024, 4, 2)
    m.bone('rukaL', 'telo', (.2, .4, .02)); m.tube([(0, 0, 0), (.09, -.14, .1), (.12, -.04, .28)], .027, n.titan, n=10, seg=10, lseg=5, ln=4); [m.tube([(.12, -.04, .28), (.12 + a, .04, .36)], lambda t: .01 * (1 - t) + .002, n.svetly, seg=7, lseg=3) for a in (-.05, 0, .05)]; m.pec = dict(ext=.025, aod=.35); return m


def requiem():
    """Requiem: létající varhany. Kýl z černého skla, řady píšťal na zádi, čtyři paprskové věže."""
    m, n = Model('requiem', 1152, zem=False), N(); m.bone('telo', None, (0, 0, 0)); m.plate([(-1.35, -.05), (-1.2, .3), (-.5, .42), (.5, .34), (1.25, .12), (1.75, -.02), (1.2, -.14), (.3, -.3), (-.7, -.34), (-1.25, -.24)], .56, n.titan, (0, 0, 0), (0, -PI / 2, 0), bev=.07, lobev=.055); m.mir(lambda k: m.plate([(-1.3, .05), (-1.1, .42), (-.2, .62), (.75, .4), (1.35, .06), (.7, -.05), (-.8, -.1)], .07, n.sklo, (.3, -.02, 0), (0, -PI / 2, 0), bev=.03, lobev=.024)); strep(m, n.sklo, (0, -.18, -1.2), (0, -.52, .75), .3, 6, 4, (.5, .5), (.9, 1.3)); m.box(.2, .04, 1.1, n.jadro2, (0, -.31, -.1), bev=0)
    # přídový hrot a křídla
    strep(m, n.cire, (0, .0, 1.35), (0, -.06, 2.2), .13, 5, 9, (.3, .6)); prsten(m, n.svetly, .24, .03, (0, .02, 1.28), (PI / 2, 0, 0), lseg=14, seg=48); m.mir(lambda k: m.plate([(.0, .75), (.35, .55), (1.15, -.35), (1.2, -.95), (.75, -.7), (.35, -.85), (.0, -.8)], .07, n.titan2, (.26, .05, -.1), (-PI / 2, .12, 0), bev=.02, lobev=.015)); m.mir(lambda k: m.plate([(.1, .55), (.34, .42), (.98, -.32), (.98, -.62), (.6, -.46), (.12, -.52)], .09, n.tym, (.26, .055, -.1), (-PI / 2, .12, 0), bev=.016)); m.mir(lambda k: [strep(m, n.sklo2, (.55 + i * .28, .02 - i * .035, -.62 + i * -.06), (.72 + i * .32, .03 - i * .04, -1.3 + i * .02), .07, 5, i) for i in range(3)])
    # píšťaly
    for r in range(2):
        for i in range(9):
            x = (i - 4) * .125; h = (1.55 - abs(i - 4) * .17) * (1 - r * .24); z = -.95 + r * .24; q = .052 - r * .008; m.lathe([(q * .5, 0), (q, .12), (q, h - .03), (q * 1.12, h - .02), (q * 1.12, h), (q * .8, h), (q * .75, h - .2), (0, h - .2)], n.svetly if (i + r) % 2 else n.titan, (x, .3 + r * .02, z), (-.14, 0, -x * .3), lprof=[(q * .5, 0), (q, .12), (q * 1.05, h), (q * .8, h), (0, h - .15)], lseg=7, seg=24); m.box(q * 1.1, .03, .02, n.jadro, (x + .3 * .2 * x, .3 + .24, z + q * .9 - .034), (-.14, 0, 0), bev=0, lo=False)
    [m.greeble(.3, .9, [n.titan2, n.titan], 10, .035, 5) for _ in [0] if not m.st.append(m.st[-1] @ T(0, .36, -.05))]; m.st.pop(); m.box(1.3, .18, .52, n.titan2, (0, .36, -.86), bev=.035, lobev=.028); m.box(1.2, .035, .03, n.jadro, (0, .42, -.595), bev=0); m.mir(lambda k: m.plate([(-.32, 0), (.32, 0), (.12, .9), (-.2, 1.1)], .05, n.tym, (.66, .36, -.85), (0, PI / 2, 0), bev=.016, lobev=.012)); m.box(.26, .1, .4, n.sklo, (0, .42, .28), top=(.6, .7), bev=.03, lobev=.024); [m.box(.14, .02, .03, n.jadro, (0, .435 - i * .02, .49 + i * .03), bev=0, lo=False) for i in range(2)]
    for i, (x, z) in enumerate(((.42, .62), (-.42, .62), (.86, -.3), (-.86, -.3))):
        m.bone(f'v{i}', 'telo', (x, .3 if i < 2 else .16, z))
        if i == 0: m.lathe([(.12, -.05), (.14, 0), (.1, .06), (0, .08)], n.titan2, lseg=9, seg=32); m.ball(.07, n.jadro, (0, .09, 0), lseg=7); [cepel(m, n.cire, [(math.sin(a) * 0, .0, .08), (0, .14, .13), (0, .27, .05)], lambda t: .07 * (1 - t) + .008, .018) if False else strep(m, n.cire, (math.sin(a) * .1, .03, math.cos(a) * .1), (math.sin(a) * .07, .26, math.cos(a) * .07), .022, 4, j) for j, a in enumerate(np.linspace(0, 2 * PI, 5)[:-1])]
        else: m.repeat('v0', f'v{i}')
    m.bone('prst', 'telo', (0, -.05, -.2)); prsten(m, n.titan, 1.5, .035, rot=(0, 0, 0), a0=.45, a1=PI - .45, lseg=12, seg=60, k=(1.4, .8)); prsten(m, n.titan, 1.5, .035, rot=(0, PI, 0), a0=.45, a1=PI - .45, lseg=12, seg=60, k=(1.4, .8)); [m.box(.05, .05, .14, n.jadro, (math.sin(a) * 1.5, .02, math.cos(a) * 1.5), (0, a + PI / 2, 0), bev=.01) for a in (.8, 1.57, 2.34, -.8, -1.57, -2.34)]; m.pec = dict(ext=.05, aod=.6); return m


MODELY = dict(stripek=stripek, tenor=tenor, sopran=sopran, fuga=fuga, kanon=kanon, flazolet=flazolet, kantor=kantor, requiem=requiem)
