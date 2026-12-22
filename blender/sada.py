"""Společné díly Hutě: pásy, kola, písty, výfuky, lampy, mřížky, zábradlí, hadice."""
from dilna import *

TYM = (.36, .36, .36)                                    # neutrální lak, který hra přebarví podle hráče


class M:
    """Materiály Hutě (vznikají až při použití, aby se nepočítaly zbytečně)."""
    def __getattr__(s, k):
        f = dict(
            lak=lambda: lak((.105, .11, .1), .5, .45, .7, .5), tmavy=lambda: lak((.05, .052, .052), .55, .4, .7, .42, seed=2), tym=lambda: lak(TYM, .42, .32, .62, .62, seed=1, team=1.),
            pisek=lambda: lak((.2, .165, .11), .5, .5, .75, .5, seed=3), cerv=lambda: lak((.17, .045, .025), .5, .5, .7, .45, seed=4), ocel=lambda: ocel('Metal053B', 1.3, (.62, .61, .6), .7), tm_ocel=lambda: ocel('Metal046A', 1.2, (.34, .33, .33), .75, .04), lit=lambda: ocel('Metal055A', 1.6, (.3, .29, .28), .7, .12, metal=.85),
            chrom=lambda: ocel('Metal038', 1.5, (.8, .79, .77), .35, -.08), rez=lambda: ocel('Rust004', 1.5, (.62, .55, .5), .7, .05, metal=.25), mosaz=lambda: ocel('Metal053B', 1.4, (.62, .42, .17), .7, .02), pas=lambda: ocel('Metal046A', 1.6, (.2, .185, .17), .9, .14, metal=.8),
            guma=lambda: guma(), prouzky=lambda: vystraha(), plech=lambda: ocel('DiamondPlate008C', 1.6, (.4, .39, .38), .8, .06), vlnity=lambda: sken('corrugated_iron_02', 1.2, (.6, .58, .56), .7), beton=lambda: sken('Concrete034', .6, (.5, .49, .47), .6), sklo=lambda: G('sklo').done((.012, .016, .02), .09, 0.),
            lampa=lambda: svetlo((1., .72, .36), 1.), cervena=lambda: svetlo((1., .1, .03), .9), zar=lambda: zhave(), vyhen=lambda: svetlo((1., .4, .08), 1.), cerna=lambda: G('cerna').done((.008, .007, .006), .95, 0.), pisvit=lambda: svetlo((1., .5, .14), .8))[k]
        return f()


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
