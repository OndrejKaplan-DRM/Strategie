# Společné díly Hutě: pásy, kola, písty, výfuky, lampy, mřížky, zábradlí, hadice.
from dilna import *

TYM = (.36, .36, .36)                                    # neutrální lak, který hra přebarví podle hráče


PALETA = {}                                              # náhradní materiály druhé sady staveb (hut_c.py)


class M:
    """Materiály Hutě (vznikají až při použití, aby se nepočítaly zbytečně). p = násobek velikosti plátů, 0 bez spár."""
    def __init__(s, p=1.): s.__dict__['p'] = p
    def __getattr__(s, k):
        if k in PALETA: return PALETA[k]()
        p = s.p; f = dict(
            lak=lambda: lak((.105, .11, .1), .5, .45, .7, .5 * p), tmavy=lambda: lak((.05, .052, .052), .55, .4, .7, .42 * p, seed=2), tym=lambda: lak(TYM, .42, .32, .62, .62 * p, seed=1, team=1.),
            pisek=lambda: lak((.2, .165, .11), .5, .5, .75, .5 * p, seed=3), cerv=lambda: lak((.17, .045, .025), .5, .5, .7, .45 * p, seed=4), kuze=lambda: sken('Leather037', 2.2, (.2, .15, .11), .7, None, 0., .7), ocel=lambda: ocel('Metal053B', 1.3, (.62, .61, .6), .7), tm_ocel=lambda: ocel('Metal046A', 1.2, (.34, .33, .33), .75, .04), lit=lambda: ocel('Metal055A', 1.6, (.3, .29, .28), .7, .12, metal=.85),
            chrom=lambda: ocel('Metal038', 1.5, (.8, .79, .77), .35, -.08), rez=lambda: ocel('Rust004', 1.5, (.62, .55, .5), .7, .05, metal=.25), mosaz=lambda: ocel('Metal053B', 1.4, (.62, .42, .17), .7, .02), pas=lambda: ocel('Metal046A', 1.6, (.2, .185, .17), .9, .14, metal=.8),
            guma=lambda: guma(), prouzky=lambda: vystraha(), plech=lambda: ocel('DiamondPlate008C', 1.6, (.4, .39, .38), .8, .06), vlnity=lambda: sken('corrugated_iron_02', 1.2, (.6, .58, .56), .7), beton=lambda: beton(), sklo=lambda: G('sklo').done((.012, .016, .02), .09, 0.),
            lampa=lambda: svetlo((1., .72, .36), 1.), cervena=lambda: svetlo((1., .1, .03), .9), zar=lambda: zhave(), okn0=lambda: okno(.05), okn1=lambda: okno(.36), okn2=lambda: okno(.62), okn3=lambda: okno(.92), vnitrek=lambda: vnitrek(), vyhen=lambda: svetlo((1., .4, .08), 1.), cerna=lambda: G('cerna').done((.008, .007, .006), .95, 0.), pisvit=lambda: svetlo((1., .5, .14), .8))[k]
        return f()


@cached
def okno(k=.7, col=(.46, .215, .07)):
    """Tabulka okna dílny: zakouřené sklo, k = jak silně za ním svítí. Světlá barva je schválně tmavá, ve dne nesmí vypadat jako oranžový nátěr."""
    g = G('okno'); n = g.noise(4., 4, .6); p = g.noise(26., 3, .6); spi = g.step(g.add(g.mul(n, .75), g.mul(p, .35)), .42, .8); f = g.math('SUBTRACT', 1., g.mul(spi, .55)); return g.done(g.mix(g.mul(f, k), (.014, .017, .02), col), g.fmix(spi, .1, .55), 0., None, 0., g.mul(f, k))
@cached
def vnitrek(col=(.62, .25, .06)):
    """Pohled do dílny: tma, odlesk pece u země a pár světel."""
    g = G('vnitrek'); q = g.n('ShaderNodeSeparateXYZ'); g.l(g.co(), q.inputs[0]); z = q.outputs[2]; n = g.noise((3., 3., 1.2), 4, .6); a = g.noise(9., 3, .5, (4, 2, 1)); f = g.mul(g.step(z, 1.15, .1), g.step(n, .36, .68)); f = g.math('MAXIMUM', f, g.mul(g.step(a, .7, .76), .9)); return g.done(g.mix(f, (.006, .005, .005), col), .9, 0., None, 0., g.mul(f, .75))
@cached
def beton(sc=.42, seed=0):
    """Zaolejovaný tovární beton: skvrny, saze, praskliny a rez od okrajů."""
    g = G('beton'); o = (seed * 2.1, seed, seed * 3.3); c = g.hsv(g.tex('Concrete034', 'diff', sc, o), .5, .5); big = g.noise(.9, 5, .62, o); mid = g.noise(3.4, 5, .6, o); oil = g.step(g.add(g.mul(big, .7), g.mul(mid, .45)), .6, .74); cav = g.ao(.5, False, 8); gm = g.step(cav, .95, .35); rz = g.step(g.add(g.mul(mid, .7), g.mul(g.noise(1.6, 4, .6, (5, 1, 2)), .5)), .68, .82)
    c = g.mix(1., c, g.mix(1., (.34, .325, .3), g.add(.55, g.mul(big, .9)), 'MULTIPLY'), 'MULTIPLY'); c = g.mix(g.mul(oil, .8), c, (.016, .014, .013)); c = g.mix(g.mul(rz, .5), c, (.09, .045, .022)); c = g.mix(g.mul(gm, .85), c, (.014, .012, .011)); ro = g.fmix(oil, .8, .42); return g.done(c, ro, 0., g.bump(g.add(g.mul(g.tex('Concrete034', 'disp', sc, o), .6), g.mul(oil, -.05)), .6, .02, g.bevel(.02)))


def draha(kruhy, n=64):
    """Vnější obrys pásu kolem kol [(z, y, r)…] jako uzavřená křivka."""
    from scipy.spatial import ConvexHull
    P = np.array([(z + r * math.cos(a), y + r * math.sin(a)) for z, y, r in kruhy for a in np.linspace(0, 2 * PI, 72, endpoint=False)]); h = P[ConvexHull(P).vertices]; d = np.linalg.norm(np.roll(h, -1, 0) - h, axis=1); s = np.concatenate([[0], np.cumsum(d)]); t = np.linspace(0, s[-1], n, endpoint=False); q = np.vstack([h, h[:1]]); return np.stack([np.interp(t, s, q[:, 0]), np.interp(t, s, q[:, 1])], 1)


def pasy(m, mt, x, kruhy, sir, tl=.045, clanku=40, lon=16, mat=None):
    """Článkový pás: jemně jednotlivé články s ostruhami, hrubě hladká smyčka."""
    mat = mat or mt.pas; H = draha(kruhy, clanku); L = np.linalg.norm(H[1] - H[0]); n = len(H)
    for i in range(n):
        a, b = H[i], H[(i + 1) % n]; c = (a + b) / 2; t = (b - a) / np.linalg.norm(b - a); ang = math.atan2(-t[1], t[0]); out = R(ang, 0, 0)
        with m.at((x, c[1], c[0])):
            m.st[-1] = m.st[-1] @ out
            m.box(sir, tl * .62, L * .84, mat, (0, -tl * .3, 0), bev=.008, lo=False); m.box(sir * .94, tl * .55, L * .2, mat, (0, -tl * .78, -L * .18), bev=.006, lo=False); m.box(sir * .3, tl * .5, L * .3, mat, (sir * .28, -tl * .75, L * .16), bev=.006, lo=False); m.box(sir * .3, tl * .5, L * .3, mat, (-sir * .28, -tl * .75, L * .16), bev=.006, lo=False)
            for k in (-1, 1): m.cyl(tl * .24, tl * .24, sir * 1.06, mat, (-sir * .53, -tl * .3, L * .5), (0, 0, -PI / 2), seg=8, lo=False, bev=0) if k > 0 else None
    # hrubá smyčka: vnější plocha a boky
    Q = draha([(z, y, r + tl * .72) for z, y, r in kruhy], 128); W = draha([(z, y, max(.01, r - tl * .5)) for z, y, r in kruhy], 128); ii = zjednodus(Q, lon); q, w = Q[ii], np.array([W[np.argmin(((W - p) ** 2).sum(1))] for p in Q[ii]]); V, F = [], []; k = len(ii)
    for (z, y), (z2, y2) in zip(q, w): V += [(x - sir / 2, y, z), (x + sir / 2, y, z), (x - sir / 2, y2, z2), (x + sir / 2, y2, z2)]
    for i in range(k): a, b = i * 4, (i + 1) % k * 4; F += [(a, a + 1, b + 1, b), (a, b, b + 2, a + 2), (a + 1, a + 3, b + 3, b + 1)]
    b = _bmz(V, F, (x, np.mean(q[:, 1]), np.mean(q[:, 0]))); m._obj(b, mat, True, 0., 32)
    k = 1 if x > 0 else -1; m.plate([(z, y) for z, y in w], .02, mt.tmavy, (x - k * sir * .32, 0, 0), (0, -PI / 2, 0), bev=0, lobev=0)          # stěna podvozku, aby nebylo vidět skrz
    return m


def _bmz(V, F, c):
    """Síť s plochami otočenými ven od středu c."""
    b = dilna_bm(V, F); c = Vector(c)
    for f in b.faces:
        p = f.calc_center_median(); d = p - c
        if abs(f.normal.x) > .7: d = Vector((p.x - c.x, 0, 0))
        if f.normal.dot(d) < 0: f.normal_flip()
    return b


def dilna_bm(V, F):
    import dilna; return dilna._bm(V, F)


def zjednodus(P, n):
    """Vybere n bodů uzavřené křivky s nejmenší odchylkou."""
    ii = list(range(len(P)))
    while len(ii) > n:
        best = None
        for k in range(len(ii)):
            a, b, c = P[ii[k - 1]], P[ii[k]], P[ii[(k + 1) % len(ii)]]; e = abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]))
            if best is None or e < best[0]: best = (e, k)
        ii.pop(best[1])
    return ii


def kolo(m, mt, r, w, at, strana=1, typ=0, lseg=12, mat=None):
    """Pojezdové kolo čelem ven (strana ±1). typ 0 disk s dírami, 1 ozubené, 2 paprskové."""
    a = mat or mt.tm_ocel
    with m.at(at, (0, 0, -PI / 2 * strana)):
        m.lathe([(r * .2, w * .5), (r * .24, w * .42), (r * .3, w * .3), (r * .72, w * .16), (r * .82, w * .4), (r * .98, w * .42), (r, w * .36), (r, -w * .36), (r * .98, -w * .42), (r * .8, -w * .42)], a, lprof=[(0, w * .4), (r * .3, w * .32), (r * .74, w * .18), (r * .84, w * .42), (r, w * .38), (r, -w * .42)], lseg=lseg, seg=40)
        m.lathe([(0, w * .62), (r * .14, w * .6), (r * .19, w * .5), (r * .19, w * .3)], mt.ocel, lo=False, seg=20)
        for i in range(8): q = i / 8 * 2 * PI; m.cyl(r * .035, r * .035, w * .1, mt.ocel, (math.cos(q) * r * .27, w * .32, math.sin(q) * r * .27), seg=6, lo=False, bev=0)
        for i in range(6):
            q = i / 6 * 2 * PI
            if typ == 0: m.cyl(r * .11, r * .11, w * .1, mt.cerna, (math.cos(q) * r * .53, w * .15, math.sin(q) * r * .53), seg=16, lo=False, bev=0)
            elif typ == 2: m.box(r * .5, w * .16, r * .12, a, (math.cos(q) * r * .52, w * .26, math.sin(q) * r * .52), (0, -q, 0), lo=False, bev=.008)
        if typ == 1:
            for i in range(16): q = i / 16 * 2 * PI; m.box(r * .16, w * .5, r * .16, a, (math.cos(q) * r * 1.02, 0, math.sin(q) * r * 1.02), (0, -q, 0), top=(.6, .8), lo=False, bev=.006)
    return m


def pist(m, mt, a, b, r=.04, k=.55, lseg=6):
    """Hydraulický válec z bodu a do b (pevný)."""
    a, b = Vector(a), Vector(b); d = b - a; L = d.length; q = Vector((0, 1, 0)).rotation_difference(d.normalized()).to_matrix().to_4x4(); m.st.append(m.st[-1] @ T(a) @ q)
    m.lathe([(r * .7, 0), (r, r * .3), (r, L * k - r * .3), (r * 1.18, L * k - r * .3), (r * 1.18, L * k), (r * .55, L * k)], mt.tmavy, lprof=[(r, 0), (r * 1.08, L * k)], lseg=lseg, seg=20); m.cyl(r * .5, r * .5, L * (1 - k), mt.chrom, (0, L * k, 0), seg=16, lseg=5); m.cyl(r * .8, r * .8, r * 1.6, mt.tm_ocel, (-r * .8, L, 0), (0, 0, -PI / 2), seg=14, lo=False); m.st.pop(); return m


def vyfuk(m, mt, at, r=.06, h=.4, r_=(0, 0, 0), mat=None, klapka=True, lseg=8):
    with m.at(at, r_):
        a = mat or mt.rez; m.lathe([(r * 1.35, 0), (r * 1.35, r * .5), (r, r * .8), (r, h * .5), (r * 1.12, h * .5 + r * .1), (r * 1.12, h * .5 + r * .5), (r, h * .5 + r * .6), (r, h - r * .5), (r * 1.15, h - r * .4), (r * 1.15, h), (r * .86, h), (r * .8, h - r * 1.6), (0, h - r * 1.6)], a, lprof=[(r * 1.25, 0), (r * 1.02, r), (r * 1.08, h), (r * .82, h), (r * .7, h - r), (0, h - r)], lseg=lseg, seg=28)
        m.cyl(r * .78, r * .78, .004, mt.cerna, (0, h - r * 1.5, 0), seg=20, lo=False, bev=0)
        if klapka: m.cyl(r * 1.05, r * 1.05, r * .16, a, (0, h + r * .3, -r * .5), (rad(38), 0, 0), seg=20, lseg=6)
    return m


def lampa(m, mt, at, r=(0, 0, 0), s=.06, mat=None, lseg=8):
    """Reflektor čelem k +z."""
    with m.at(at, r):
        with m.at((0, 0, 0), (PI / 2, 0, 0)):
            m.lathe([(s * .5, -s * 1.1), (s * .9, -s * .5), (s, 0), (s, s * .35), (s * .84, s * .4), (s * .8, s * .16)], mt.tmavy, lprof=[(s * .4, -s * 1.1), (s, 0), (s, s * .3)], lseg=lseg, seg=24); m.cyl(s * .86, s * .86, .008, mat or mt.lampa, (0, s * .2, 0), seg=24, lseg=lseg, bev=0)
            for i in (-1, 0, 1): m.box(s * .08, s * .1, s * 1.8, mt.tmavy, (i * s * .5, s * .42, 0), lo=False, bev=0)
    return m


def mriz(m, mt, w, h, at, r=(0, 0, 0), n=8, mat=None, hl=None, ram=.02, svit=None, sm=0):
    """Žaluzie nebo rošt v rovině XY čelem k +z; svit = materiál za roštem."""
    with m.at(at, r):
        m.box(w, h, .02, svit or mt.cerna, (0, 0, 0), bev=0, lobev=0); a = mat or mt.tm_ocel
        for k in (-1, 1): m.box(w + ram, ram, .05, a, (0, k * h / 2, .02), lo=False, bev=.005); m.box(ram, h, .05, a, (k * w / 2, 0, .02), lo=False, bev=.005)
        for i in range(n):
            if sm: m.box(w / n * .42, h, .03, a, ((i + .5) / n * w - w / 2, 0, .022), lo=False, bev=.004)
            else: m.box(w, h / n * .5, .012, a, (0, (i + .5) / n * h - h / 2, .022), (rad(-42), 0, 0), lo=False, bev=0)
    return m


def zabradli(m, mt, pts, h=.16, r=.008, mat=None, lo=True):
    a = mat or mt.pisek
    for p in pts: m.cyl(r, r, h, a, p, seg=8, lseg=3, lo=lo, bev=0)
    for k in (1., .55):
        for p, q in zip(pts, pts[1:]): m.tube([(p[0], p[1] + h * k, p[2]), (q[0], q[1] + h * k, q[2])], r, a, seg=8, lseg=3, lo=lo and k == 1.)
    return m


def hadice(m, mt, pts, r=.018, mat=None, n=18, lo=True, ln=5): return m.tube(pts, r, mat or mt.guma, n=n, seg=10, lseg=4, ln=ln, lo=lo)


def nyty(m, mt, a, b, n, r=.012, mat=None):
    """Řada nýtů mezi body a a b na ploše s normálou +y místního rámu."""
    a, b = Vector(a), Vector(b); return m.rivets([a.lerp(b, i / max(1, n - 1)) for i in range(n)], r, mat or mt.tm_ocel)


# ── stavby ────────────────────────────────────────────────────────────────────────────────────────
def zaklad(m, mt, w, d, h=.08, rez=.35, mat=None, pruh=True, rosty=(), seed=1):
    """Betonová deska se zkosenými rohy, ocelovým lemem, výstražnými pruhy a rošty."""
    X, Z = w / 2, d / 2; sh = [(-X + rez, -Z), (X - rez, -Z), (X, -Z + rez), (X, Z - rez), (X - rez, Z), (-X + rez, Z), (-X, Z - rez), (-X, -Z + rez)]
    m.plate([(x, -z) for x, z in sh], .4 + h, mat or mt.beton, (0, (h - .4) / 2, 0), (-PI / 2, 0, 0), bev=.03, lobev=.026)
    k = .93; q = [(x * k, z * k) for x, z in sh]; q.append(q[0])
    if pruh: [m.box(.045, .008, math.dist(a, b) - .1, mt.prouzky, ((a[0] + b[0]) / 2, h + .002, (a[1] + b[1]) / 2), (0, math.atan2(b[0] - a[0], b[1] - a[1]), 0), lo=False, bev=.002) for a, b in zip(q, q[1:])]
    for x, z, a, b in rosty: m.box(a, .012, b, mt.cerna, (x, h, z), lo=False, bev=0); [m.box(.014, .02, b, mt.tm_ocel, (x - a / 2 + a * (i + .5) / int(a / .05), h + .006, z), lo=False, bev=.002) for i in range(int(a / .05))]; [m.box(a, .02, .02, mt.tm_ocel, (x, h + .006, z + s * b / 2), lo=False, bev=.003) for s in (-1, 0, 1)]
    r = random.Random(seed)
    for i in range(int(w * d * .9)): x, z = r.uniform(-X, X) * .86, r.uniform(-Z, Z) * .86; t = r.random(); (m.cyl(.05, .05, .015, mt.tm_ocel, (x, h - .004, z), lo=False, bev=.004, seg=16) if t < .4 else m.box(r.uniform(.08, .3), .012, r.uniform(.08, .3), mt.tm_ocel, (x, h, z), (0, r.uniform(0, 3), 0), lo=False, bev=.004))
    return m


def trubka(m, mt, pts, r, mat=None, prir=True, n=0, lseg=7, ln=0, lo=True):
    """Potrubí přes body s přírubami v kolenech."""
    a = mat or mt.rez; m.tube(pts, r, a, n=n, seg=18, lseg=lseg, ln=ln, lo=lo)
    if prir:
        P = [Vector(p) for p in pts]
        for p, q in zip(P, P[1:]):
            d = q - p; L = d.length; Q = Vector((0, 1, 0)).rotation_difference(d.normalized()).to_matrix().to_4x4()
            for t in ([.5] if L < r * 9 else [r * 2.6 / L, .5, 1 - r * 2.6 / L]): m.st.append(m.st[-1] @ T(p + d * t) @ Q); m.cyl(r * 1.42, r * 1.42, r * .5, mt.tm_ocel, (0, -r * .25, 0), seg=20, lo=False, bev=r * .08); [m.cyl(r * .12, r * .12, r * .7, mt.ocel, (math.cos(u) * r * 1.24, -r * .35, math.sin(u) * r * 1.24), seg=6, lo=False, bev=0) for u in np.linspace(0, 2 * PI, 9)[:-1]]; m.st.pop()
    return m


def nadrz(m, mt, at, r, h, mat=None, lseg=12, kopule=.35, pasu=3, zebr=True, tym=False):
    """Stojatá nádrž s kopulí, obručemi, žebříkem a barevným pásem."""
    a = mat or mt.lak
    with m.at(at):
        k = [(r, 0), (r, h)] + [(r * math.cos(t), h + r * kopule * 2 * math.sin(t)) for t in np.linspace(.12, PI / 2, 7)]; k[-1] = (0, k[-1][1]); m.lathe(k, a, lprof=[(r, 0), (r, h), (r * .72, h + r * kopule * 1.35), (0, h + r * kopule * 2)], lseg=lseg, seg=48)
        for i in range(pasu): y = h * (i + .6) / pasu; m.tube([(math.sin(t) * r, y, math.cos(t) * r) for t in np.linspace(0, 2 * PI, 41)], r * .03 + .006, mt.tm_ocel, seg=8, lo=False)
        if tym: m.lathe([(r + .006, h * .56), (r + .006, h * .8)], mt.tym, lseg=lseg, seg=48)
        if zebr: zebrik(m, mt, (0, 0, r + .03), h + r * kopule)
        m.cyl(r * .16, r * .16, .06, mt.tm_ocel, (0, h + r * kopule * 1.98, 0), lseg=6)
    return m


def zebrik(m, mt, at, h, r=(0, 0, 0), w=.13):
    with m.at(at, r):
        for k in (-1, 1): m.box(.014, h, .014, mt.pisek, (k * w / 2, h / 2, 0), bev=0, lo=False)
        for i in range(int(h / .075)): m.box(w, .01, .01, mt.pisek, (0, .05 + i * .075, 0), bev=0, lo=False)
    return m


def okna(m, mt, w, h, at, r=(0, 0, 0), nx=4, ny=2, svit=True):
    """Osvětlené okno s rámy (rovina XY čelem k +z)."""
    with m.at(at, r):
        q = random.Random(int(abs(at[0] * 311 + at[1] * 173 + at[2] * 71 + w * 53 + r[1] * 19) * 100)); pw, ph = w / nx, h / ny
        for i in range(nx * ny):                                                          # každá tabulka zvlášť: svítí jinak a trochu jinak se leskne
            z = q.random(); m.box(pw, ph, .016, (mt.okn0 if z < .3 else mt.okn1 if z < .58 else mt.okn2 if z < .86 else mt.okn3) if svit else mt.sklo, (-w / 2 + pw * (i % nx + .5), -h / 2 + ph * (i // nx + .5), 0), (q.uniform(-.015, .015), q.uniform(-.02, .02), 0), bev=0, lo=False)
        m.box(w + .05, .03, .05, mt.tmavy, (0, h / 2 + .01, .01), lo=False, bev=.006); m.box(w + .07, .03, .07, mt.tmavy, (0, -h / 2 - .01, .015), lo=False, bev=.006)
        for i in range(nx + 1): m.box(.018, h, .034, mt.tmavy, (-w / 2 + w * i / nx, 0, .008), lo=False, bev=.003)
        for i in range(1, ny): m.box(w, .014, .03, mt.tmavy, (0, -h / 2 + h * i / ny, .008), lo=False, bev=.003)
    return m


def prihrada(m, mt, a, b, s=.16, n=6, mat=None, r=.012, lo=True):
    """Příhradový nosník z bodu a do b, čtvercový průřez s."""
    a, b = Vector(a), Vector(b); d = b - a; L = d.length; Q = Vector((0, 1, 0)).rotation_difference(d.normalized()).to_matrix().to_4x4(); q = mat or mt.pisek; m.st.append(m.st[-1] @ T(a) @ Q); c = [(-s / 2, -s / 2), (s / 2, -s / 2), (s / 2, s / 2), (-s / 2, s / 2)]
    for x, z in c: m.box(r * 2.2, L, r * 2.2, q, (x, L / 2, z), bev=.003, lobev=0, lo=lo)
    for i in range(n):
        y0, y1 = L * i / n, L * (i + 1) / n
        for j in range(4): p, u = c[j], c[(j + 1) % 4]; f = i % 2; m.tube([(p[0], y0 if f else y1, p[1]), (u[0], y1 if f else y0, u[1])], r, q, seg=6, lseg=3, lo=lo and (i + j) % 1 == 0); m.tube([(p[0], y1, p[1]), (u[0], y1, u[1])], r * .9, q, seg=6, lseg=3, lo=False)
    m.st.pop(); return m


def lavka(m, mt, pts, w=.22, zab=1):
    """Pochozí rošt se zábradlím podél lomené čáry."""
    for p, q in zip(pts, pts[1:]):
        p, q = Vector(p), Vector(q); d = q - p; L = d.length; yaw = math.atan2(d.x, d.z); pit = -math.asin(d.y / L)
        with m.at((p + q) / 2, (0, yaw, 0)):
            m.st[-1] = m.st[-1] @ R(pit, 0, 0); m.box(w, .018, L, mt.plech, bev=.004, lobev=0)
            for k in ((-1, 1) if zab == 2 else (zab,)): zabradli(m, mt, [(k * w / 2, 0, -L / 2 + L * i / max(1, int(L / .3))) for i in range(int(L / .3) + 1)], .15, .007, lo=False); m.box(.008, .15, L, mt.pisek, (k * w / 2, .08, 0), lo=False, bev=0) if False else None
    return m


def stozar(m, mt, at, h, yaw=0., n=2):
    """Stožár s reflektory."""
    with m.at(at, (0, yaw, 0)): prihrada(m, mt, (0, 0, 0), (0, h, 0), .1, max(3, int(h / .25)), mt.tmavy, .008); m.box(.34, .04, .06, mt.tmavy, (0, h + .02, 0), bev=.008); [lampa(m, mt, ((i - (n - 1) / 2) * .16, h + .09, .04), (.55, 0, 0), .06, lseg=7) for i in range(n)]
    return m


def hala(m, mt, w, d, h, at=(0, 0, 0), strecha='pila', zuby=3, sten=None, stresni=None, okn=True, seed=1):
    """Tovární hala: sokl, vlnité stěny mezi sloupy, střecha pilová (se světlíky), sedlová nebo oblouková."""
    st, sr = sten or mt.vlnity, stresni or mt.lak
    with m.at(at):
        m.box(w, h, d, st, (0, h / 2, 0), bev=.012, lobev=0); m.box(w + .05, .26, d + .05, mt.beton, (0, .13, 0), bev=.02)
        nx, nz = max(2, round(w / .75)), max(2, round(d / .75))
        for i in range(nx + 1): [m.box(.075, h + .02, .05, mt.tmavy, (-w / 2 + w * i / nx, h / 2, s * (d / 2 + .02)), bev=.01, lo=False) for s in (-1, 1)]
        for i in range(nz + 1): [m.box(.05, h + .02, .075, mt.tmavy, (s * (w / 2 + .02), h / 2, -d / 2 + d * i / nz), bev=.01, lo=False) for s in (-1, 1)]
        m.box(w + .09, .06, d + .09, mt.tmavy, (0, h, 0), bev=.012)
        if okn:
            for i in range(nx): okna(m, mt, w / nx * .66, .2, (-w / 2 + w * (i + .5) / nx, h * .74, d / 2 + .012), nx=4)
            for i in range(nz): [okna(m, mt, d / nz * .66, .2, (s * (w / 2 + .012), h * .74, -d / 2 + d * (i + .5) / nz), (0, s * PI / 2, 0), nx=4) for s in (-1, 1)]
        if strecha == 'pila':
            t = d / zuby; H = t * .52
            m.st.append(m.st[-1] @ R(0, PI, 0))                                           # světlíky míří ke kameře
            for i in range(zuby):
                z0 = -d / 2 + t * i
                with m.at((0, h + .03, z0)):
                    m.plate([(0, 0), (t, 0), (t, .03), (.05, H), (0, H)], w * .99, st, (0, 0, 0), (0, -PI / 2, 0), bev=0); a = math.atan2(H, t); m.box(w + .05, .035, math.hypot(t, H) + .03, sr, (0, H / 2 + .02, t / 2 + .01), (a, 0, 0), bev=.008); okna(m, mt, w * .9, H * .7, (0, H * .52, -.004), (0, PI, 0), nx=int(w / .16), ny=2)
                    [m.box(.03, .04, math.hypot(t, H), mt.tmavy, (-w / 2 + w * j / nx, H / 2 + .045, t / 2 + .01), (a, 0, 0), lo=False, bev=.006) for j in range(nx + 1)]
            m.st.pop()
        elif strecha == 'oblouk':
            H = w * .22; P = [(-w / 2 + w * j / 24, H * math.sin(PI * j / 24)) for j in range(25)]; Q = [(-w / 2 + w * j / 8, H * math.sin(PI * j / 8)) for j in range(9)]; m.emit(lambda hi: g_plate(P if hi else Q, d * .985), sr, bev=0, smooth=50) if False else None
            m.st.append(m.st[-1] @ T(0, h, 0)); m.emit(lambda hi: g_plate(P if hi else Q, d + .04), sr, bev=0, smooth=30)
            for j in range(nz * 2 + 1): z = -d / 2 + d * j / (nz * 2); m.tube([(x, y + .012, z) for x, y in P], .018 if j % 2 else .03, mt.tmavy, seg=8, lo=False)
            m.box(w * .22, .1, d * .8, mt.tmavy, (0, H + .02, 0), bev=.02); [okna(m, mt, d * .74, .07, (s * w * .112, H + .03, 0), (0, s * PI / 2, 0), nx=14, ny=1) for s in (-1, 1)]; m.st.pop()
        else:
            H = w * .24; m.plate([(-w / 2 - .05, 0), (w / 2 + .05, 0), (.1, H), (-.1, H)], d + .06, sr, (0, h + .02, 0), bev=.014); [m.box(w * .2, .05, d * .96, mt.tmavy, (0, h + H + .03, 0), bev=.01)]
    return m


def vrata(m, mt, w, h, at, r=(0, 0, 0), otevr=.0, svit=True):
    """Ocelová vrata s výstražným rámem; za nimi žhne dílna."""
    with m.at(at, r):
        m.box(w + .2, h + .14, .12, mt.tmavy, (0, h / 2 + .03, 0), bev=.02); m.box(w + .16, .09, .15, mt.prouzky, (0, h + .05, .01), bev=.014); m.mir(lambda k: m.box(.08, h, .15, mt.prouzky, (k * (w / 2 + .05), h / 2, .01), bev=.012)); m.box(w, h, .02, mt.vnitrek if svit else mt.cerna, (0, h / 2, .062), bev=0, lobev=0)
        g = w * otevr / 2; b = w / 2 - g
        for k in (-1, 1): m.box(b - .006, h - .02, .04, mt.tym if k > 0 else mt.pisek, (k * (g + b / 2), h / 2, .085), bev=.01); [m.box(b * .86, .02, .02, mt.tm_ocel, (k * (g + b / 2), h * t, .108), lo=False, bev=.005) for t in (.18, .42, .66, .9)]; m.box(.02, .12, .02, mt.tm_ocel, (k * (g + .05), h * .45, .115), lo=False, bev=.004)
        lampa(m, mt, (0, h + .17, .1), (.5, 0, 0), .05, lseg=6)
    return m
