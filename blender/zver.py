# Zvěř: volně žijící potomci tvorů, kteří kdysi utekli z chovů Benthosu. Matný přírodní krunýř, žádné vlastní světlo.
from organika import *

# Maska „barvy hráče“ u zvěře nese přírodní pigment podle biomu (rez, sůl, kost, popel), viz src/data/zver.js.


@cached
def krun(a, b, c, sc=1.6, rough=.5, seed=0, skv=1., bump=1., team=.8, tecky=.6, hrana=.03):
    """Matný přírodní krunýř: tmavý základ, skvrny, bledé odřené lemy plátů, špína ve spárách. Maska pigmentu je na hřbetě a má měkké okraje."""
    g = G('srst'); o = (seed * 3.1, seed * 1.7, seed * 2.3); big = g.noise(2.1 * sc * skv, 5, .6, o); mid = g.noise(9. * sc, 5, .62, o); jem = g.noise(38. * sc, 3, .6, o); sk = g.tex('Leather037', 'disp', 2.6 * sc, o); ed = g.edge(hrana); cav = g.ao(.13, False, 8); nz = g.n('ShaderNodeSeparateXYZ'); g.l(g.n('ShaderNodeNewGeometry').outputs['Normal'], nz.inputs[0])
    col = g.mix(g.step(g.add(g.mul(big, .7), g.mul(mid, .4)), .46, .7), a, b); col = g.mix(1., col, g.mix(1., (1, 1, 1), g.add(.55, g.mul(jem, .9)), 'MULTIPLY'), 'MULTIPLY'); vv = g.n('ShaderNodeTexVoronoi', feature='F1'); g.l(g.map(26. * sc, o), vv.inputs['Vector']); vv.inputs['Scale'].default_value = 1.; zr = g.mul(g.step(vv.outputs['Distance'], .36, .1), g.step(big, .42, .6)); col = g.mix(g.mul(zr, tecky), col, c)
    w = g.step(g.add(g.mul(ed, .8), g.mul(mid, .45)), .66, .98); gm = g.step(cav, .93, .35); q = g.noise((1.9 * sc * skv, 3.1 * sc * skv, 1.9 * sc * skv), 4, .58, (seed + 3, 1, 7)); f = g.mul(g.step(g.add(g.mul(q, .8), g.mul(mid, .24)), .42, .64), g.step(nz.outputs[2], -.05, .55)); tm = g.mul(g.mul(f, g.math('SUBTRACT', 1., g.mul(gm, .9))), g.mul(g.math('SUBTRACT', 1., g.mul(w, .7)), team))
    col = g.mix(tm, col, g.mix(1., (.33, .33, .33), g.add(.45, g.mul(g.add(g.mul(mid, .6), g.mul(jem, .4)), 1.1)), 'MULTIPLY')); col = g.mix(g.mul(w, .7), col, c); col = g.mix(g.mul(gm, .9), col, (.006, .0055, .005)); ro = g.fmix(mid, rough + .12, rough - .1)
    return g.done(col, g.fmix(gm, ro, .8), 0., g.bump(g.add(g.add(g.mul(sk, .7), g.mul(zr, .5)), g.add(g.mul(mid, .6), g.mul(jem, .25))), .95 * bump, .022, g.bevel(.01)), tm)


@cached
def cerne(col=(.016, .015, .014), sc=60.):
    """Složené oko: tmavé, s jemným zrnem plošek a měkkým leskem."""
    g = G('cerne'); v = g.n('ShaderNodeTexVoronoi', feature='F1'); g.l(g.map(sc), v.inputs['Vector']); v.inputs['Scale'].default_value = 1.; return g.done(g.mix(g.step(v.outputs['Distance'], .1, .7), tuple(x * 2.4 for x in col), col), .2, 0., g.bump(v.outputs['Distance'], .5, .004))


def plat(m, mat, z0, z1, w0, w1, h0, h1, tl=.012, lu=8, lv=2, cip=.05, mocnina=2.4, zvedni=.022, zub=0., disp=None, y=0., hi=(46, 12)):
    """Klenutý plát článku přes celou šířku těla: vpředu se zasouvá pod předchozí, vzadu lehce odstává, cípy míří dozadu."""
    def f(u, v):
        s = u * 2 - 1; a = np.abs(s); w = w0 + (w1 - w0) * v; h = h0 + (h1 - h0) * v
        return np.stack([s * w * (1 + .035 * v), y + h * (1 - a ** mocnina) - .16 * h * a ** 6 + zvedni * v * (1 - a ** 4), z0 + (z1 - z0) * v - cip * a ** 3 * (.35 + v) - zub * np.exp(-(s / .1) ** 2) * v ** 3], 0)
    d = disp or (lambda P, N: .006 * (sum3(P, 34) - .5) + .012 * np.maximum(0, sum3(P, 15, 3, 2) - .52)); return plocha(m, mat, f, hi[0], hi[1], lu, lv, lambda u, v: tl * (1 - .45 * v) * (1 - .5 * np.abs(u * 2 - 1) ** 6), d)


def nozka(m, mat, k, z, w, dx, y1, y2, sklon, r, lseg=3, lem=None):
    """Tenká článkovaná noha: krátká kyčel, stehno nahoru ke kolenu, rovná holeň s drápem. lem = (x, y) okraje krunýře, pod kterým noha vylézá ven."""
    A, B, C_, D = Vector((k * w * .55, -.012, z)), Vector((k * (w + dx * .5), y1, z + sklon * .45)), Vector((k * (w + dx * .82), y1 * .3 + y2 * .42, z + sklon * .8)), Vector((k * (w + dx), y2, z + sklon)); P = [A, A.lerp(B, .5), B.lerp(A, .06), B, B.lerp(C_, .12), C_, D]; q = (1.05, .82, .8, 1., .74, .5, .1)
    if lem: R = Vector((k * lem[0], lem[1], z + sklon * .12)); A = Vector((k * lem[0] * .5, lem[1], z)); P = [A, R, R.lerp(B, .75), B, B.lerp(C_, .12), C_, D]
    def rr(t): i = min(5, int(t * 6)); f = t * 6 - i; return r * (q[i] * (1 - f) + q[i + 1] * f)
    b = lambda hi: g_tube(P if hi else ([R, B, D] if lem else [A, B, D]), rr if hi else (lambda t: r * (1. if t < .6 else .16)), 8 if hi else lseg); m.emit(b, mat, bev=0, smooth=50)


def stinka(ident, tex, L, W, H, y, bar, seed, noh, tyk, oci, ocas, cip, lu=8):
    """Stejnonožec z překrytých plátů: sedm článků hrudi, pět zadečku a ocasní plát. Nohy ve dvou střídavých skupinách."""
    m = Model(ident, tex); kr = krun(*bar, seed=seed, sc=2. / L, hrana=.03 * L); nh = krun(bar[0], tuple(x * .75 for x in bar[1]), tuple(x * .7 for x in bar[2]), 3.4 / L, .5, seed + 3, bump=.6, team=0., hrana=.012 * L); m.bone('telo', None, (0, y, 0))
    sir = lambda t: W * (max(0., 1 - abs(t * 2 - 1.02) ** 2.7)) ** .55; vys = lambda t: H * (max(.02, 1 - abs(t * 2 - .92) ** 2.6)) ** .5   # t = 0 hlava, 1 ocas
    Z = lambda t: L * (.5 - t); o = Org(m, .04 * L); o.el((0, H * .16, Z(.44)), (W * .87, H * .66, L * .44)); o.hotovo(nh, .02 * L, 130)   # tělo vyplní krunýř, jinak je zespodu vidět dutina
    T_ = [.1, .2, .295, .39, .48, .57, .655, .73]
    for i in range(7): a, b = T_[i] - .03, T_[i + 1] + .012; plat(m, kr, Z(a), Z(b), sir(a), sir(b), vys(a) * .95, vys(b) * 1.05, .022 * L, lu, 2, cip * L * (.5 + i * .12), zvedni=.03 * L)
    # hlava s očima a tykadly
    h = Org(m, .03 * L); h.el((0, H * .42, Z(.075)), (W * .5, H * .46, L * .085)); h.el((0, H * .24, Z(.035)), (W * .34, H * .3, L * .05)); h.hotovo(kr, .011 * L, 90, lambda P, N: .006 * L * (sum3(P, 16 / L) - .5)); oci(m, kr, Z)
    for n, k in (('tyL', 1), ('tyP', -1)):
        m.bone(n, 'telo', (k * W * .26, H * .34, Z(.02)))
        if k > 0: tyk(m, nh)
    m.repeat('tyL', 'tyP', True)
    for n, sk in (('nA', 1), ('nB', 0)):
        m.bone(n, 'telo', (0, 0, 0))
        for i in range(7):
            for k in (1, -1):
                if (i + (k > 0)) % 2 == sk: t = .16 + i * .083; nozka(m, nh, k, Z(t), sir(t) * .93, noh[0] * L * (.85 + .1 * i), noh[1] * L, -y, (.06 - .034 * i) * L, noh[2] * L, lem=(sir(t) * 1.02, -.16 * vys(t) - noh[2] * L * 1.3))
    m.bone('zad', 'telo', (0, 0, Z(.72))); q = Z(.72)
    o = Org(m, .035 * L); o.el((0, H * .1, Z(.77) - q), (W * .66, H * .5, L * .14)); o.hotovo(nh, .02 * L, 60)
    for i in range(4): a, b = (.73 + i * .042 if i else .645), .79 + i * .042; plat(m, kr, Z(a) - q, Z(b) - q, sir(a) * .93, sir(b) * .93, vys(a) * .84, vys(b) * .87, .018 * L, max(6, lu - 2), 2, cip * L * 1.25, zvedni=.022 * L)
    ocas(m, kr, nh, lambda t: Z(t) - q, sir, vys); m.pec = dict(ext=.03 * L, aod=.28 * L); return m


def ligia():
    """Ligia: plochá rychlá stínka s dlouhými tykadly a vidličnatými štěty. Žije v houfu a při otřesu prchá."""
    L = .78
    def oci(m, kr, Z): m.mir(lambda k: m.ball(.036, cerne(), (.116, .072, Z(.09)), k3=(.75, .75, 1.2), seg=16, lseg=6))
    def tyk(m, nh): m.tube([(0, 0, 0), (.06, .035, .09), (.13, .07, .13)], lambda t: .017 - .005 * t, nh, n=8, seg=8, lseg=4, ln=3); m.tube([(.13, .07, .13), (.26, .1, .16), (.42, .07, .06), (.5, .0, -.1)], lambda t: .011 * (1 - t) + .002, nh, n=22, seg=6, lseg=3, ln=6)
    def ocas(m, kr, nh, Z, sir, vys):
        plat(m, kr, Z(.89), Z(.985), .15, .06, .06, .025, .01, 6, 2, .02, zub=.02)
        for k in (1, -1): m.tube([(k * .05, .02, Z(.95)), (k * .07, .015, Z(1.03))], .016, nh, seg=8, lseg=4); [m.tube([(k * .07, .015, Z(1.03)), (k * (.07 + e * .5), .02, Z(1.12)), (k * (.07 + e), -.02, Z(1.24))], lambda t: .009 * (1 - t) + .002, nh, n=8, seg=6, lseg=3, ln=3) for e in (.03, .1)]
    return stinka('ligia', 512, L, .235, .12, .095, ((.03, .026, .022), (.1, .085, .066), (.33, .29, .23)), 3, (.2, .115, .0165), tyk, oci, ocas, .075)


def bathynomus():
    """Bathynomus: obří stejnonožec, pomalý mrchožrout s klenutým hřbetem a velkýma lesklýma očima."""
    L = 1.3
    def oci(m, kr, Z): m.mir(lambda k: m.ball(.066, cerne((.03, .032, .03), 46.), (.172, .115, Z(.056)), (.25, k * .55, -k * .2), (1.1, .5, .8), seg=20, lseg=7)); m.mir(lambda k: m.tube([(.06, .06, Z(.0)), (.12, .03, Z(-.05)), (.15, -.03, Z(-.06))], .017, kr, n=7, seg=8, lo=False))
    def tyk(m, nh): m.tube([(0, 0, 0), (.09, .0, .07), (.17, -.03, .1)], lambda t: .026 - .008 * t, nh, n=8, seg=9, lseg=4, ln=3); m.tube([(.17, -.03, .1), (.33, -.05, .12), (.5, -.1, .02), (.6, -.15, -.14)], lambda t: .015 * (1 - t) + .003, nh, n=22, seg=7, lseg=3, ln=6)
    def ocas(m, kr, nh, Z, sir, vys):
        plat(m, kr, Z(.88), Z(1.035), .27, .16, .15, .06, .018, 8, 2, -.02, 3.2, .0)
        [osten(m, nh, (x * .15, .045, Z(1.03) + abs(x) * .03), (x * .165, .04, Z(1.03) - .075 + abs(x) * .035), .014, lseg=3) for x in np.linspace(-1, 1, 9)]
        for k in (1, -1): [plocha(m, kr, lambda u, v: np.stack([k * (.16 + e * .07 + (u - .5) * .15 * np.sin(np.clip(v * 1.15 + .12, 0, 1) * PI) ** .6 + v * (.05 + e * .07)), .05 - .022 * e + .015 * v - .05 * (u - .5) ** 2, Z(.93) - v * (.2 - e * .03)], 0), 16, 18, 3, 3, lambda u, v: .011 * (1 - .6 * v) + .003) for e in (0, 1)]
    m = stinka('bathynomus', 768, L, .36, .27, .17, ((.036, .034, .036), (.125, .115, .115), (.4, .37, .34)), 8, (.16, .075, .019), tyk, oci, ocas, .06, 9); return m


def talitrus():
    """Talitrus: skákavý blešivec zploštělý ze stran, dlouhá dolní tykadla, zadní nohy a ocas jako pružina."""
    m = Model('talitrus', 512); kr = krun((.045, .038, .03), (.16, .135, .1), (.42, .37, .29), 3.2, .42, 5, hrana=.016); nh = krun((.04, .032, .025), (.13, .1, .075), (.3, .25, .19), 5., .45, 6, bump=.5, team=0., hrana=.01); m.bone('telo', None, (0, .2, 0))
    # oblouk hřbetu: vysoké úzké pláty hrudi, pod nimi tělo
    o = Org(m, .03); o.el((0, .02, .19), (.055, .07, .07)); o.el((0, .015, .04), (.055, .1, .18)); o.el((0, .02, -.12), (.05, .09, .1)); o.hotovo(nh, .011, 110); Hh = (.1, .135, .16, .172, .172, .16, .145, .125); Wh = (.055, .07, .079, .083, .083, .079, .072, .064)
    for i in range(7): z = .205 - i * .055; plat(m, kr, z, z - .076, Wh[i], Wh[i + 1], Hh[i], Hh[i + 1] * 1.05, .009, 7, 2, .02, 2.1, .012, y=-.03, hi=(34, 10))
    o = Org(m, .025); o.mir(lambda k: [o.el((k * 0 + .056 + .012 * (i in (2, 3)), -.035 - .008 * (i in (1, 2, 3)), .165 - i * .056), (.014, .042, .026)) for i in range(6)]); o.hotovo(kr, .008, 120, lambda P, N: .003 * (sum3(P, 40) - .5))
    o = Org(m, .02); o.el((0, .02, .225), (.05, .068, .062)); o.el((0, -.01, .25), (.035, .04, .04)); o.hotovo(kr, .008, 90, lambda P, N: .003 * (sum3(P, 40) - .5)); m.mir(lambda k: m.ball(.02, cerne(), (.046, .042, .25), k3=(.55, 1, 1), seg=14, lseg=5))
    # tykadla: krátké horní, silné dolní
    for n, k in (('tyL', 1), ('tyP', -1)):
        m.bone(n, 'telo', (k * .028, .03, .26))
        if k > 0: m.tube([(0, .03, 0), (.03, .07, .08), (.05, .08, .13)], lambda t: .008 * (1 - t) + .002, nh, n=8, seg=7, lseg=3, ln=2); m.tube([(0, 0, 0), (.035, .02, .09), (.06, .05, .19)], lambda t: .015 - .004 * t, nh, n=8, seg=8, lseg=4, ln=3); m.tube([(.06, .05, .19), (.11, .04, .3), (.18, -.03, .4)], lambda t: .01 * (1 - t) + .002, nh, n=14, seg=6, lseg=3, ln=4)
    m.repeat('tyL', 'tyP', True)
    # nohy: přední pár k hrabání, dvě skupiny k chůzi, poslední tři míří dozadu a do stran
    for n, sk in (('nA', 0), ('nB', 1)):
        m.bone(n, 'telo', (0, -.03, 0))
        for i in range(6):
            for k in (1, -1):
                if (i + (k > 0)) % 2 != sk: continue
                z = .15 - i * .055; s = (.07, .05, .01, -.09, -.15, -.2)[i]; d = (.05, .06, .08, .14, .17, .19)[i]; m.tube([(k * .05, -.02, z), (k * (.06 + d * .55), .03 + (i > 2) * .05, z + s * .45), (k * (.06 + d * .85), -.07, z + s * .75), (k * (.06 + d), -.168, z + s)], lambda t: .0125 * (1 - t) ** .7 + .003, nh, n=14, seg=8, lseg=3, ln=4)
    # zadeček se stáčí pod tělo
    m.bone('zad', 'telo', (0, .03, -.17)); o = Org(m, .025); o.el((0, -.0, -.05), (.072, .1, .075)); o.el((0, -.045, -.12), (.06, .08, .07)); o.el((0, -.1, -.16), (.045, .055, .055)); o.hotovo(kr, .008, 150, lambda P, N: .012 * np.abs(np.sin((P[:, 2] - P[:, 1] * .8) * 34)) ** .5 - .008)
    [m.mir(lambda k: m.tube([(.03, -.11 - i * .02, -.16 - i * .012), (.05, -.15 - i * .018, -.2 - i * .02), (.055, -.165, -.27 - i * .025)], lambda t: .013 * (1 - t) + .003, nh, n=8, seg=7, lseg=3, ln=2)) for i in range(2)]; m.pec = dict(ext=.022, aod=.2); return m


def limulus():
    """Limulus: ostrorep. Podkovovitý štít s hřebeny a očima, šestiboký zadek s ostny a dlouhý ocasní trn. Porostlý svijonožci."""
    m = Model('limulus', 768); kr = krun((.026, .019, .012), (.1, .073, .042), (.3, .24, .15), 1.3, .42, 12, bump=.9); nh = krun((.028, .019, .013), (.09, .06, .037), (.24, .17, .11), 3., .5, 13, bump=.6, team=0., hrana=.012); kt = kost((.3, .25, .18), 1.4, 2); m.bone('telo', None, (0, .13, 0))
    hrb = lambda P, N: .013 * (sum3(P, 6) - .5) + .006 * (sum3(P, 24) - .5) + .012 * np.maximum(0, sum3(P, 11, 3, 4) - .55)
    # štít: skořápka z půlelipsoidu, ostrý okraj, hřeben uprostřed a dva oční
    def stit(u, v):
        a = (u - .5) * 2 * PI; b = np.abs(a); r = np.clip(v, 0, 1); k = np.clip((b - 2.22) / .42, 0, 1); k = k * k * (3 - 2 * k); R0 = (.555 + .075 * np.exp(-((b - 2.2) / .17) ** 2)) * (1 - k) + (.3 + .03 * np.cos(a * 3)) * k; x = np.sin(a) * R0 * r; z = np.cos(a) * R0 * r * 1.02 - .02; h = .27 * ((1 - r ** 2.5) ** .72 * (1 - k) + (1 - .2 * r * r) * k)
        g = .05 * np.exp(-(x / .035) ** 2) * (1 - r ** 3) + .06 * np.exp(-((np.abs(x) - .2 - .03 * z) / .032) ** 2) * np.exp(-((z - .02) / .26) ** 2); return np.stack([x, h + g - .012 * r ** 8 * (1 - k), z + .09], 0)
    plocha(m, kr, stit, 190, 60, 29, 7, lambda u, v: .017 * (1 - .5 * v ** 6) + .001, lambda P, N: hrb(P, N) * np.clip((N[:, 1] + .3), 0, 1))
    m.mir(lambda k: m.ball(.036, cerne(), (.236, .25, .13), k3=(.6, .75, 1.25), seg=16, lseg=6)); m.mir(lambda k: osten(m, kt, (.205, .25, -.02), (.225, .3, -.08), .016, lo=False)); [osten(m, kt, (0, .3 - i * .012, .2 - i * .16), (0, .345 - i * .012, .15 - i * .16), .017, lo=False) for i in range(3)]
    o = Org(m, .05); o.el((0, .07, .1), (.3, .09, .34)); o.hotovo(nh, .02, 60)
    # nohy pod štítem ve dvou střídavých skupinách
    for n, sk in (('nA', 0), ('nB', 1)):
        m.bone(n, 'telo', (0, 0, 0))
        for i in range(5):
            for k in (1, -1):
                if (i + (k > 0)) % 2 == sk: a = .45 + i * .42; d = Vector((math.sin(a) * k, 0, math.cos(a))); c = Vector((0, .06, .08)); m.tube([c + d * .16, c + d * .36 + Vector((0, .02, 0)), c + d * .5 + Vector((0, -.06, 0)), c + d * .56 + Vector((0, -.185, 0))], lambda t: .026 * (1 - t) ** .7 + .006, nh, n=12, seg=9, lseg=4, ln=4)
    # zadeček: šestiboký štít s pohyblivými ostny
    m.bone('zad', 'telo', (0, .045, -.2))
    def zst(u, v):
        s = u * 2 - 1; a = np.abs(s); w = .39 - .235 * v ** 1.3; h = .135 * (1 - .55 * v); return np.stack([s * w, h * (1 - a ** 2.6) + .03 * np.exp(-(s / .1) ** 2) - .03 * a ** 4, .06 - .5 * v - .03 * a ** 2 + .05 * (1 - v) * a ** 2], 0)
    plocha(m, kr, zst, 90, 44, 12, 5, lambda u, v: .02 * (1 - .4 * np.abs(u * 2 - 1) ** 6), hrb); [m.mir(lambda k: osten(m, kt, (.37 - i * .041, -.005, -.06 - i * .07), (.47 - i * .045, -.03, -.15 - i * .08), .019, lseg=3, lo=i % 2 == 0)) for i in range(6)]
    m.bone('trn', 'zad', (0, .03, -.45)); m.tube([(0, 0, .04), (0, .0, -.12), (0, -.015, -.45), (0, -.03, -.8)], lambda t: .042 * (1 - t) ** .75 + .005, kr, n=18, seg=9, lseg=4, ln=5, flat=.85); [osten(m, kt, (0, .03 - i * .003, -.06 - i * .07), (0, .055 - i * .004, -.09 - i * .07), .01, lo=False) for i in range(6)]
    # svijonožci a mušle na štítu
    m.use('telo'); q = random.Random(9); sv = krun((.1, .09, .075), (.36, .32, .26), (.6, .56, .48), 6., .6, 4, team=0.)
    for i in range(22):
        a = q.uniform(-2.2, 2.2); r = q.uniform(.12, .48); u, v = np.array([(a / PI + 1) / 2]), np.array([r / .56]); p = Vector([float(t[0]) for t in stit(u, v)]); e = Vector((p.x * .8, .9, (p.z - .09) * .8)).normalized(); h = q.uniform(.012, .025); m.lathe([(h * 1.5, -.012), (h * 1.05, h * .7), (h * .62, h * 1.05), (h * .5, h * .5), (0, h * .45)], sv, tuple(p), (math.atan2(e.z, e.y), 0, -math.asin(max(-1, min(1, e.x)))), seg=11, lseg=5, lo=i < 4)
    m.pec = dict(ext=.03, aod=.34); return m


def mixopterus():
    """Mixopterus: mořský štír. Hrabavá ostnitá ramena, klenutá hlava, články zadku zúžené do zahnutého trnu."""
    m = Model('mixopterus', 896); kr = krun((.02, .015, .012), (.085, .055, .036), (.3, .22, .15), 1.15, .42, 21); nh = krun((.022, .016, .012), (.09, .058, .037), (.24, .175, .12), 2.4, .45, 22, bump=.7, team=0., hrana=.014); kt = kost((.36, .29, .2), 1.3, 3); m.bone('telo', None, (0, .3, 0))
    hrb = lambda P, N: .012 * (sum3(P, 9) - .5) + .005 * (sum3(P, 30) - .5) + .014 * np.maximum(0, .42 - bunky(P, 17, 3)[0])
    # hlavohruď
    o = Org(m, .05); o.el((0, .03, .3), (.27, .13, .27)); o.el((0, .0, .46), (.2, .09, .16)); o.mir(lambda k: o.el((.16, .02, .36), (.12, .09, .2))); o.hotovo(kr, .013, 460, hrb); m.mir(lambda k: m.ball(.058, cerne(sc=40.), (.15, .115, .45), (0, k * .5, -k * .35), (.72, .62, 1.25), seg=18, lseg=7)); m.mir(lambda k: m.ball(.014, cerne(), (.03, .15, .36), seg=10, lo=False))
    m.mir(lambda k: m.tube([(.05, -.02, .58), (.075, -.035, .68), (.04, -.06, .74)], lambda t: .034 * (1 - t) + .006, nh, n=8, seg=9, lseg=4, ln=3))
    # širší články zad
    W = [.29, .325, .34, .34, .325, .295, .255]
    for i in range(7):
        if i in (0, 4): m.bone('t1' if not i else 't2', 'telo' if not i else 't1', (0, 0, .1) if not i else (0, 0, -.36))
        z = -.015 - (i % 4) * .092 if i < 4 else -.012 - (i - 4) * .092; plat(m, kr, z + .02, z - .1, W[i] * .985, W[min(6, i + 1)] if i < 6 else .235, .142 - .006 * i, .16 - .006 * i, .026, 8, 2, .06, 2.6, .034, .03, lambda P, N: hrb(P, N) * .7)
    o = Org(m, .04); o.el((0, .02, -.1), (.24, .07, .2)); o.hotovo(nh, .02, 50); m.use('t1'); o = Org(m, .04); o.el((0, .02, -.18), (.28, .07, .25)); o.hotovo(nh, .02, 50)
    # úzké články ocasu a trn
    p = 't2'; at = (0, .035, -.3)
    for i in range(5):
        m.bone(f'o{i}', p, at); r = .15 - i * .022; l = .11 + i * .012; o = Org(m, .02); o.ko((0, 0, .01), (0, 0, -l * .5), r * .86, r); o.ko((0, 0, -l * .5), (0, 0, -l), r, r * .8); o.hotovo(kr, .011, 84, lambda P, N: hrb(P, N) * .6 - .012 * np.clip(N[:, 1] * -1, 0, 1)); m.mir(lambda k: osten(m, kt, (r * .85, .0, -l * .55), (r * 1.45, .01, -l * 1.15), .024, lseg=3)); p = f'o{i}'; at = (0, .004, -l + .012)
    m.bone('trn', 'o4', (0, 0, -.15)); o = Org(m, .02); o.sp([(0, 0, .03), (0, .015, -.08), (0, .08, -.24), (0, .2, -.36), (0, .33, -.39)], [.058, .07, .042, .024, .005], 14); o.hotovo(kr, .009, 130, lambda P, N: .004 * (sum3(P, 26) - .5))
    # hrabavá ramena s dlouhými ostny
    for n, k in (('ruL', 1), ('ruP', -1)):
        m.bone(n, 'telo', (k * .17, .0, .5))
        if k > 0: o = Org(m, .03); o.ko((0, 0, 0), (.2, .07, .12), .05, .058); o.hotovo(nh, .011, 60, lambda P, N: .006 * (sum3(P, 22) - .5))
        m.bone(n + 'b', n, (k * .2, .07, .12))
        if k > 0: o = Org(m, .03); o.ko((0, 0, 0), (.1, -.01, .22), .055, .05); o.ko((.1, -.01, .22), (.04, -.09, .42), .048, .026); o.hotovo(kr, .011, 90, lambda P, N: .006 * (sum3(P, 22) - .5)); [osten(m, kt, (.05 + .05 * math.sin(i * .6), -.0 - i * .016, .06 + i * .075), (-.02 - .03 * i + side * .05, -.13 - i * .012, .16 + i * .09), .021, lseg=3, ohyb=(.02, -.01, .03)) for i in range(5) for side in (0, 1) if side == 0 or i % 2]; osten(m, kt, (.04, -.09, .41), (-.05, -.16, .58), .026, lseg=4, ohyb=(.03, .02, .02))
    m.repeat('ruL', 'ruP', True); m.repeat('ruLb', 'ruPb', True)
    # tři páry kráčivých noh, poslední pár s veslem
    L = ((.42, .95), (.3, 1.45), (.18, 1.95))
    for i, (z, ps) in enumerate(L): noha(m, nh, kt, i, .19, -.02, z, ps, .3, .15, .56, -.28, .036, .022, (56, 50))
    for i, (z, ps) in enumerate(L): noha(m, nh, kt, i, -.19, -.02, z, -ps, .3, .15, .56, -.28, .036, .022, prvni=False, jm='m'); m.repeat(f'n{i}a', f'm{i}a', True); m.repeat(f'n{i}b', f'm{i}b', True)
    for n, k in (('veL', 1), ('veP', -1)):
        m.bone(n, 'telo', (k * .2, -.03, .1))
        if k > 0: o = Org(m, .03); o.ko((0, 0, 0), (.26, .03, -.1), .05, .055); o.hotovo(nh, .012, 50); plocha(m, kr, lambda u, v: np.stack([.24 + u * .36, .03 - .1 * u + .02 * np.sin(v * PI), -.08 - u * .24 + (v - .5) * -(.1 + .15 * np.sin(u * PI * .8))], 0), 40, 22, 6, 3, lambda u, v: .02 * np.sin(np.clip(v, 0, 1) * PI) ** .6 + .005, lambda P, N: .006 * (sum3(P, 18) - .5))
    m.repeat('veL', 'veP', True); m.pec = dict(ext=.03, aod=.36); return m


def noha(m, mat, kt, i, x, y, z, ps, r1, y1, r2, y2, t0, t1, lo=(60, 60), prvni=True, jm='n', trny=1):
    """Kráčivá noha do boku bez ozdob: stehno, holeň a dráp. Koleno (r1, y1), chodidlo (r2, y2) od kyčle."""
    s, c = math.sin(ps), math.cos(ps); m.bone(f'{jm}{i}a', 'telo', (x, y, z)); K = (s * r1, y1, c * r1); E_ = (s * r2, y2, c * r2)
    if prvni: o = Org(m, .02); o.ko((0, 0, 0), (K[0] * .5, K[1] * .6, K[2] * .5), t0 * 1.05, t0 * 1.1); o.ko((K[0] * .5, K[1] * .6, K[2] * .5), K, t0 * 1.1, t0 * .82); o.el(K, (t0 * .95,) * 3); o.hotovo(mat, .01 * max(1, r1 / .4), lo[0], lambda P, N: .004 * (sum3(P, 24) - .5) + .006 * np.maximum(0, sum3(P, 10, 2) - .55))
    m.bone(f'{jm}{i}b', f'{jm}{i}a', K)
    if prvni: D = Vector((E_[0] - K[0], E_[1] - K[1], E_[2] - K[2])); V = Vector((s, .35, c)); o = Org(m, .02); o.ko((0, 0, 0), D * .48 + V * r1 * .07, t0 * .78, t1 * 1.15); o.ko(D * .48 + V * r1 * .07, D * .88, t1 * 1.15, t1 * .62); o.hotovo(mat, .009 * max(1, r1 / .4), lo[1], lambda P, N: .003 * (sum3(P, 28) - .5)); osten(m, kt, D * .84, D, t1 * .78, lseg=4); [osten(m, kt, D * (.25 + .2 * j) + V * .02, D * (.3 + .2 * j) + V * (t1 * 2.6), t1 * .42, lo=False) for j in range(trny * 2)]
    return m


def macrocheira():
    """Macrocheira: velekrab. Hruškovité ostnaté tělo vysoko na osmi dlouhých nohách a dvě tenká klepeta."""
    m = Model('macrocheira', 896); kr = krun((.034, .018, .012), (.15, .06, .03), (.42, .31, .2), 1.4, .46, 31, bump=1.2, tecky=.85); nh = krun((.045, .022, .014), (.17, .068, .034), (.34, .22, .13), 1.7, .44, 32, bump=.8, team=.5, tecky=.7, hrana=.014); kt = kost((.42, .3, .18), 1.2, 4); m.bone('telo', None, (0, .86, 0))
    hrb = lambda P, N: .034 * np.maximum(0, .46 - bunky(P, 9, 6)[0]) + .012 * (sum3(P, 14) - .5) + .005 * (sum3(P, 34) - .5)
    o = Org(m, .1); o.el((0, .03, -.1), (.36, .23, .35)); o.el((0, .02, .16), (.21, .16, .22)); o.ko((0, .0, .28), (0, -.01, .43), .095, .045); o.mir(lambda k: o.el((.19, .1, -.1), (.14, .1, .22))); o.mir(lambda k: o.el((.09, .12, .1), (.08, .06, .12))); o.el((0, -.1, -.02), (.22, .08, .24)); o.hotovo(kr, .015, 560, hrb)
    q = random.Random(5)
    for i in range(17): a = i * 2.39996; r = .06 + .265 * math.sqrt(i / 17); p, N = o.na(math.sin(a) * r, math.cos(a) * r - .07); p = p - m.bones[0]['a']; osten(m, kt, p - N * .02, p + (N + Vector((math.sin(a) * .5, .1, math.cos(a) * .4))).normalized() * q.uniform(.05, .09), .021, lseg=3, lo=i % 2 == 0)
    m.mir(lambda k: osten(m, kt, (.03, .0, .37), (.075, .02, .54), .022, lseg=4)); m.mir(lambda k: m.tube([(.07, .02, .34), (.105, .04, .38)], .018, nh, seg=8, lseg=4)); m.mir(lambda k: m.ball(.028, cerne(), (.112, .045, .388), seg=14, lseg=6)); m.mir(lambda k: osten(m, kt, (.25, .02, .1), (.36, .04, .18), .03, lseg=3)); [m.mir(lambda k: m.tube([(.03, -.06, .3 + i * .02), (.045, -.12, .36 + i * .02), (.02, -.17, .34)], .014, nh, n=6, seg=7, lo=False)) for i in range(2)]
    L = ((.12, .82), (.03, 1.3), (-.09, 1.78), (-.2, 2.3))
    for i, (z, ps) in enumerate(L): noha(m, nh, kt, i, .2, -.02, z, ps, .72, .4, 1.22, -.84, .043, .029, (84, 84), trny=0)
    for i, (z, ps) in enumerate(L): noha(m, nh, kt, i, -.2, -.02, z, -ps, .72, .4, 1.22, -.84, .043, .029, prvni=False, jm='m', trny=0); m.repeat(f'n{i}a', f'm{i}a', True); m.repeat(f'n{i}b', f'm{i}b', True)
    # klepeta: tenká, dlouhá
    for n, k in (('klL', 1), ('klP', -1)):
        m.bone(n, 'telo', (k * .13, -.04, .3))
        if k > 0: o = Org(m, .03); o.ko((0, 0, 0), (.3, .13, .16), .044, .05); o.el((.3, .13, .16), (.052,) * 3); o.hotovo(nh, .012, 80, lambda P, N: .006 * (sum3(P, 20) - .5))
        m.bone(n + 'b', n, (k * .3, .13, .16))
        if k > 0: o = Org(m, .03); o.ko((0, 0, 0), (.03, -.2, .34), .046, .055); o.ko((.03, -.2, .34), (.0, -.26, .52), .055, .062); o.ko((-.01, -.285, .52), (-.05, -.37, .76), .036, .01); o.hotovo(nh, .012, 130, lambda P, N: .006 * (sum3(P, 20) - .5))
        m.bone(n + 'c', n + 'b', (k * .0, -.24, .53))
        if k > 0: o = Org(m, .02); o.sp([(0, 0, 0), (.03, .0, .1), (.0, -.07, .22), (-.045, -.12, .25)], [.034, .032, .02, .008], 9); o.hotovo(nh, .01, 60)
    [m.repeat('klL' + e, 'klP' + e, True) for e in ('', 'b', 'c')]; m.pec = dict(ext=.03, aod=.5); return m


def eunice():
    """Eunice: olihnatý číhavý červ v noře. Z trychtýře ztvrdlého slizu trčí pět tykadel, tělo se vymrští a čelisti sklapnou do stran."""
    m = Model('eunice', 896); ze = sken('brown_mud_dry', .9, (.62, .56, .5), .8, .8, 0., .7, 1., .05, 3); kz = krunyr((.022, .012, .014), (.1, .045, .04), (.3, .2, .16), 1.5, .24, (0, 0, 0), 0., .6, 41, 2.6, .8, .7); kt = kost((.4, .32, .22), 1.6, 5); st = krun((.03, .016, .016), (.13, .06, .05), (.34, .24, .18), 4., .35, 42, team=0.); m.bone('zem', None, (0, 0, 0))
    # nora: val z bahna a slizu, kolem kamínky a úlomky krunýřů
    def val(a, r, y): q = 1 + .1 * math.sin(a * 3 + 1) + .06 * math.sin(a * 7); return r * (q if r > .3 else 1 + (q - 1) * .4), y * (1 + .28 * math.sin(a * 2 + .6) + .14 * math.sin(a * 5))
    m.lathe([(.74, -.03), (.6, .035), (.45, .11), (.35, .155), (.29, .14), (.255, .06), (.24, -.06), (.23, -.2)], ze, seg=60, lseg=16, fn=val, smooth=70); m.lathe([(.26, .035), (0, .03)], tma(), seg=20, lseg=8); q = random.Random(12)
    for i in range(20): a, r = q.uniform(0, 2 * PI), q.uniform(.36, .7); s = q.uniform(.05, .13); m.scan('stone_01' if i % 3 else 'rock_09', s, (math.sin(a) * r, .13 - (r - .36) * .33, math.cos(a) * r), (q.uniform(-1, 1), q.uniform(0, 6), 0), (1, .7, 1), lo=14 if i < 7 else None, tint=(.6, .55, .5), sat=.6, val=.6)
    for i in range(6): a = i * 1.13 + .4; m.tube([(math.sin(a) * .26, .02, math.cos(a) * .26), (math.sin(a) * .34, .17, math.cos(a) * .34), (math.sin(a) * .47, .11, math.cos(a) * .47)], lambda t: .026 * (1 - t) + .008, st, n=8, seg=8, lo=False)
    # tělo: řetěz šesti kloubů, měkké váhy
    N = 6; l = .26; [m.bone(f'c{i}', f'c{i - 1}' if i else 'zem', (0, l if i else -.42, 0)) for i in range(N)]; m.use('c0'); rr = lambda t: .15 + .035 * math.sin(t * 2.6) - .03 * t; H_ = l * N
    kr_ = lambda P, N_: .017 * np.abs(np.sin((P[:, 1] + .42) * 62)) ** .6 - .012 + .006 * (sum3(P, 26) - .5)
    o = Org(m, .03); o.sp([(0, i * H_ / 8 - .05, 0) for i in range(9)], rr, 22, kosti=[f'c{i}' for i in range(N)]); o.hotovo(kz, .013, 620, kr_, skin=True)
    # panožky se štětinami po stranách
    for i in range(N):
        m.use(f'c{i}')
        for j in range(4):
            y = (j + .3) * l / 4; r = rr((i + j / 4) / N)
            for k in (1, -1): m.tube([(k * r * .9, y, 0), (k * (r + .045), y + .012, .01), (k * (r + .075), y - .008, .015)], lambda t: .022 * (1 - t) + .006, st, n=6, seg=7, lseg=3, ln=2, lo=j % 2 == 0); [m.tube([(k * (r + .03), y, .01), (k * (r + .11), y + e, .03)], .0035, kt, seg=5, lo=False) for e in (-.03, 0, .03)]
    # hlava, čelisti do stran, pět tykadel
    m.bone('hlava', f'c{N - 1}', (0, l, 0)); o = Org(m, .05); o.el((0, .02, 0), (.15, .13, .15)); o.el((0, .11, .03), (.12, .09, .12)); o.el((0, .19, .07), (.05, .09, .045), minus=True); o.hotovo(kz, .012, 240, lambda P, N_: .01 * (sum3(P, 12) - .5)); [m.tube([(k * .035, .1, .06), (k * .05, .17, .085), (k * .03, .215, .08)], lambda t: .016 * (1 - t) + .005, maso((.16, .03, .03)), n=7, seg=8, lo=False) for k in (1, -1)]
    for n, k in (('ceL', 1), ('ceP', -1)):
        m.bone(n, 'hlava', (k * .07, .1, .07))
        if k > 0: o = Org(m, .02); o.sp([(0, 0, 0), (.13, .1, .02), (.13, .25, .04), (.02, .34, .05)], [.04, .044, .03, .008], 12); o.hotovo(kt, .009, 110, lambda P, N_: .004 * (sum3(P, 24) - .5)); [osten(m, kt, (.12 - .012 * i, .14 + i * .05, .035), (.05 - .012 * i, .16 + i * .052, .045), .013, lseg=3) for i in range(4)]
    m.repeat('ceL', 'ceP', True)
    for i in range(5): a = (i - 2) * .52; m.bone(f't{i}', 'hlava', (math.sin(a) * .09, .08, -.05 - .02 * math.cos(a))); s = math.sin(a); m.tube([(0, 0, 0), (s * .07, .14, -.05), (s * .17, .3, -.06), (s * .26, .4 - abs(i - 2) * .03, -.02)], lambda t: .017 * (1 - t) + .006, st, n=14, seg=8, lseg=4, ln=4)
    m.pec = dict(ext=.03, aod=.4); return m


MODELY = dict(ligia=ligia, talitrus=talitrus, limulus=limulus, bathynomus=bathynomus, mixopterus=mixopterus, macrocheira=macrocheira, eunice=eunice)
