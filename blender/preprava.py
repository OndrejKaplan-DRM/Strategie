# Přeprava: stroje a tvorové, kteří nesou vojsko vzduchem. Molot Dural, Benthos Nautilus, Pluton Tesseract. Každý má osm světel, jedno za každé obsazené místo.
import organika, chor
from hut_c import *
from hut_d import KREMOVA, UHEL, b, chrom, hlinik, nb, obruc, tymova
from organika import Org, bunky, hladit, krunyr, kuze, normaly, oko, osten, sum3
from chor import N, prsten, strep


# ── Molot ─────────────────────────────────────────────────────────────────────────────────────────
@cached
def dural_(seed=0):
    """Nýtovaný duralový plech: světlý kov s olejovými šmouhami, špína mezi žebry."""
    return ocel('Metal038', 1.3, (.66, .68, .7), .62, .1, metal=.4, seed=seed)


def tram(m, mat, a, b, w, h, top=(1, 1), **k):
    """Nosník z bodu a do b: w = šířka v rovině XY, h = hloubka v ose Z, top = zúžení na konci b. Vrátí matici, ve které osa y běží po nosníku."""
    a, b = Vector(a), Vector(b); d = b - a; q = Vector((0, 1, 0)).rotation_difference(d.normalized()).to_matrix().to_4x4(); M_ = T(a) @ q; m.st.append(m.st[-1] @ M_)
    m.box(w, d.length, h, mat, (0, d.length / 2, 0), top=top, **k); m.st.pop(); return M_, d.length


def dural():
    """Dural: vlnitý duralový trup se zadní rampou. Čtyři mohutné rotory nesou nosníky, které stoupají z hřbetu nad trup; listy zasahují nad střechu. Levou a pravou stranu spojuje most, přední a zadní rotor hřídel."""
    m, mt = Model('dural', 1152, zem=False), M(1.); m.bone('telo'); du, tm, ty = dural_(), nat((.05, .053, .06), .45, .3, .6, 4)(), tymova(.75, 2); zl = b(ZLUTA, .3, .4, 2); bi = b(BILA, .3, .35, 4); tz = tymova(.45, 5)
    tr = [(-.35, -.3), (.35, -.3), (.42, -.22), (.42, .15), (.3, .33), (-.3, .33), (-.42, .15), (-.42, -.22)]; vet = lambda k: [(x * k, .015 + (y - .015) * k) for x, y in tr]
    m.plate(tr, 1.72, du, (0, 0, -.12), bev=.03, lobev=.026)
    # vlny plechu, žebra a pásy v barvě hráče
    [m.box(.016, .02, 1.66, du, (x, .331, -.12), bev=.006, lo=False) for x in np.arange(-.272, .28, .034)]; m.mir(lambda k: [m.box(.02, .016, 1.66, du, (.421, y, -.12), bev=.006, lo=False) for y in np.arange(-.195, .14, .034)]); m.mir(lambda k: [m.box(.02, .016, 1.66, du, (.42 - .12 * t, .15 + .18 * t, -.12), (0, 0, rad(56)), bev=.006, lo=False) for t in (.2, .36, .52, .68, .84)])
    for z in (-.95, -.32, .3, .71): m.plate(vet(1.035), .045, tm, (0, 0, z), bev=.008, lo=z in (-.95, .71)); [m.rivets([(x, .345, z + a) for x in np.linspace(-.27, .27, 9)], .0075, mt.tm_ocel) for a in (-.014, .014)]
    m.plate(vet(1.028), .5, ty, (0, 0, -.02), bev=.006, lobev=0)
    # kabina: zkosený nos, čelní sklo, světla
    nos = [(.7, -.3), (1.08, -.29), (1.27, -.19), (1.31, -.06), (1.2, .08), (1.0, .29), (.7, .325)]; m.plate(nos, .7, tm, r=(0, -PI / 2, 0), bev=.05, lobev=.04); m.plate([(.72, -.27), (1.06, -.26), (1.22, -.17), (1.25, -.07), (1.17, .05), (.98, .05), (.72, .05)], .745, du, r=(0, -PI / 2, 0), bev=.03, lobev=.024)
    with m.at((0, .185, 1.108), (rad(-43), 0, 0)): m.box(.6, .21, .02, mt.sklo, bev=0); [m.box(.018, .23, .03, tm, (x, 0, .004), bev=.004, lo=False) for x in (-.3, -.1, .1, .3)]; m.box(.64, .018, .03, tm, (0, -.11, .004), bev=.004, lo=False)
    m.mir(lambda k: m.plate([(.76, .09), (1.1, .09), (.97, .24), (.76, .26)], .012, mt.sklo, (.354, 0, 0), (0, -PI / 2, 0), bev=0, lo=False)); m.box(.56, .07, .02, mt.prouzky, (0, -.12, 1.297), (rad(8), 0, 0), bev=.004, lo=False); m.mir(lambda k: lampa(m, mt, (.2, -.24, 1.2), (.55, 0, 0), .055, lseg=7)); m.box(.5, .035, .2, zl, (0, .312, .86), (rad(3), 0, 0), bev=.006, lo=False)
    # záď: tmavý nákladový prostor, stříška, boky a dvě nízké směrovky pod rovinou zadních rotorů
    m.box(.72, .56, .03, mt.vnitrek, (0, .0, -.975), bev=0, lobev=0); m.mir(lambda k: m.plate([(-.96, -.3), (-.96, .33), (-1.3, .33), (-1.32, .2)], .05, du, (.375, 0, 0), (0, -PI / 2, 0), bev=.012)); m.box(.76, .04, .38, du, (0, .315, -1.14), bev=.012, lobev=.0); m.mir(lambda k: m.plate([(-1.32, .3), (-.98, .3), (-1.24, .53), (-1.44, .56)], .04, ty, (.36, 0, 0), (0, -PI / 2, 0), bev=.01)); m.box(.72, .035, .14, ty, (0, .535, -1.36), (rad(-6), 0, 0), bev=.01)
    # střecha mezi mosty: číslo, poklop, anténa
    m.text('8', .3, bi, (0, .345, -.06), (-PI / 2, 0, 0), .004); m.cyl(.09, .09, .03, tm, (0, .33, .37), seg=28, lseg=8); m.tube([(-.045, .368, .37), (.045, .368, .37)], .01, mt.ocel, seg=8, lo=False); m.tube([(.0, .33, .98), (.0, .52, .9)], .007, tm, seg=6, lseg=3)
    # lyžiny
    def lyz(k):
        m.tube([(.4, -.47, -.95), (.4, -.48, .0), (.4, -.47, .8), (.4, -.38, 1.02)], .026, mt.tm_ocel, n=14, ln=4, seg=10, lseg=5); [m.tube([(.33, -.28, z), (.4, -.47, z + .04)], .02, tm, seg=8, lseg=4) for z in (-.7, .0, .6)]
    m.mir(lyz); m.box(.12, .1, .16, tm, (0, -.34, .1), bev=.012, lo=False)
    # nosníky: z hřbetu nahoru a ven k motorům, pod nimi vzpěra a píst; příčný most drží levou a pravou stranu pohromadě
    X, KDE = .76, ((.37, .64), (.47, -.72))
    for y, z in KDE:
        m.box(.72, .09, .2, tm, (0, .36, z), bev=.014, lobev=.012); m.box(.5, .02, .12, zl if z > 0 else ty, (0, .412, z), bev=.005, lo=False); [m.rivets([(x, .41, z + a) for x in np.linspace(-.32, .32, 11)], .009, mt.tm_ocel) for a in (-.082, .082)]
        def bok(k, y=y, z=z):
            Q, L = tram(m, tm, (.3, .3, z), (X, y + .06, z), .15, .19, (.8, .84), bev=.016, lobev=.014)
            with m.at():
                m.st[-1] = m.st[-1] @ Q
                for a, r in ((.15, .042), (.27, .036), (.375, .03)):
                    for q in (-1, 1): m.cyl(r + .012, r + .012, .012, mt.tm_ocel, (0, a, q * .0925 - .006), (PI / 2, 0, 0), seg=26, bev=.003, lo=False); m.cyl(r, r, .016, mt.cerna, (0, a, q * .0925 - .008), (PI / 2, 0, 0), seg=24, bev=0, lo=False)
                m.box(.012, L * .8, .13, ty, (-.076, L * .46, 0), bev=.004, lo=False)
            m.tube([(.41, -.12, z), (X - .05, y - .1, z)], .034, tm, seg=12, lseg=5); m.box(.06, .16, .16, tm, (.425, -.12, z), bev=.012, lo=False); pist(m, mt, (.4, .08, z + .1), (X - .06, y - .02, z + .09), .026, .5, lseg=5)
        m.mir(bok)
    # spojovací hřídel předního a zadního rotoru: když jeden motor zhasne, točí ho druhý
    def hridel(k):
        a, c = Vector((X, KDE[0][0] + .02, KDE[0][1] - .1)), Vector((X, KDE[1][0] + .02, KDE[1][1] + .1)); m.tube([a, c], .036, tm, seg=14, lseg=6)
        for t in (.12, .5, .88): q = a.lerp(c, t); m.cyl(.055, .055, .05, mt.tm_ocel, (q.x, q.y, q.z - .025), (PI / 2, 0, 0), seg=18, lseg=6, lo=t == .5)
        m.tube([a.lerp(c, .5) + Vector((0, -.02, 0)), (.41, .1, a.lerp(c, .5).z)], .022, tm, seg=10, lseg=4)
    m.mir(hridel)
    # osm kontrolek po hranách střechy: objímky v těle, světlo je vlastní kost
    for i in range(8):
        k, z = (1 if i % 2 else -1), .34 - (i // 2) * .3; q = (k * .335, .29, z); m.use('telo'); m.cyl(.05, .044, .03, tm, q, (0, 0, -k * .6), seg=20, lseg=7)
        if i == 0: m.bone('sv0', 'telo', q); m.lathe([(.034, .02), (.034, .036), (.02, .05), (0, .053)], svetlo((.42, 1., .3), 1.), (0, 0, 0), (0, 0, -k * .6), seg=18, lseg=7, lprof=[(.034, .02), (.03, .044), (0, .053)])
        else: m.bone(f'sv{i}', 'telo', q); m.repeat('sv0', f'sv{i}', bool(i % 2))
    # rampa: závěs dole, žebrovaná uvnitř, výstražné pruhy zvenku
    m.bone('rampa', 'telo', (0, -.29, -.975)); u = math.atan2(.35, .49)
    with m.at((0, 0, 0), (-u, 0, 0)): m.box(.7, .59, .035, du, (0, .295, 0), bev=.008); m.box(.7, .1, .012, mt.prouzky, (0, .53, -.022), bev=.002, lo=False); m.box(.5, .24, .01, ty, (0, .29, -.022), bev=.002, lo=False); [m.box(.62, .022, .016, tm, (0, .08 + i * .085, .024), bev=.004, lo=False) for i in range(6)]
    # motory: jeden vymodelovaný, ostatní zrcadlené. Soudek turbíny, kryt v barvě hráče, sání vpředu, dva výfuky ven, převodovka nahoře
    P_ = ((1, 0), (-1, 0), (1, 1), (-1, 1))
    for i, (k, l) in enumerate(P_):
        m.bone(f'mot{i}', 'telo', (k * X, KDE[l][0], KDE[l][1]))
        if i: m.repeat('mot0', f'mot{i}', k < 0); continue
        m.lathe([(0, -.27), (.06, -.265), (.1, -.23), (.125, -.17), (.13, -.12), (.15, -.1), (.155, .08), (.13, .105), (.115, .15), (.085, .2), (.062, .235), (.062, .27), (0, .27)], tm, lprof=[(0, -.27), (.11, -.21), (.153, -.1), (.153, .08), (.07, .22), (.06, .27)], seg=34, lseg=9)
        m.lathe([(.16, -.085), (.172, -.075), (.172, .05), (.16, .062)], ty, lprof=[(.166, -.085), (.172, .055)], seg=40, lseg=9); obruc(m, zl, .1735, -.075, -.045, seg=40); [m.lathe([(.128, y), (.15, y + .004), (.15, y + .012), (.128, y + .016)], mt.tm_ocel, seg=34, lo=False) for y in np.arange(-.2, -.11, .024)]
        [m.box(.012, .07, .02, tm, (math.sin(t) * .173, 0, math.cos(t) * .173), (0, t, 0), bev=.003, lo=False) for t in np.linspace(0, 2 * PI, 13)[:-1]]
        with m.at((0, -.01, .15), (PI / 2, 0, 0)): m.lathe([(.05, 0), (.072, .012), (.08, .05), (.07, .058), (.058, .035), (0, .03)], chrom(), lprof=[(.075, 0), (.078, .055), (0, .035)], seg=28, lseg=7); m.cyl(.056, .056, .006, mt.cerna, (0, .034, 0), seg=24, bev=0, lo=False); [m.box(.1, .006, .006, mt.tm_ocel, (0, .042, 0), (0, q, 0), bev=0, lo=False) for q in (0, PI / 3, 2 * PI / 3)]
        [vyfuk(m, mt, (.09, -.1 + a, -.09), .036, .2, (rad(-72), rad(-38), 0), mat=mt.rez, klapka=False, lseg=5) for a in (0, .085)]
        m.rivets([(math.sin(t) * .118, .148, math.cos(t) * .118) for t in np.linspace(0, 2 * PI, 13)[:-1]], .011, mt.tm_ocel)
    # rotor: pět širokých listů na mohutné hlavě, žluté konce
    for i, (k, l) in enumerate(P_):
        m.bone(f'vrt{i}', f'mot{i}', (0, .285, 0))
        if i: m.repeat('vrt0', f'vrt{i}', (k < 0) != (l > 0)); continue
        m.lathe([(.095, -.03), (.105, -.02), (.105, .02), (.08, .035), (.066, .06), (.03, .078), (0, .08)], mt.tm_ocel, lprof=[(.1, -.03), (.1, .025), (.05, .07), (0, .08)], seg=30, lseg=8); m.cyl(.03, .024, .03, zl, (0, .075, 0), seg=16, lo=False)
        for q in np.linspace(0, 2 * PI, 6)[:-1]:
            with m.at((0, 0, 0), (0, q, 0)):
                m.box(.07, .05, .13, tm, (0, 0, .125), bev=.01, lo=False); [m.cyl(.012, .012, .066, chrom(), (a, -.033, .16), seg=10, lo=False) for a in (-.018, .018)]
                with m.at((0, .004, 0), (0, 0, rad(15))):
                    with m.at((0, 0, 0), (PI / 2, 0, 0)): m.plate([(-.03, .15), (.034, .15), (.076, .26), (.086, .42), (.074, .6), (.03, .635), (-.046, .635), (-.056, .42), (-.05, .26)], .022, nb((.2, .205, .215), .35, 6)(), bev=.006)
                    m.box(.128, .0265, .055, zl, (.012, 0, .565), bev=.003, lo=False); m.box(.132, .0262, .018, mt.cerna, (.013, 0, .525), bev=.002, lo=False)
    m.pec = dict(ext=.03, aod=.5); return m


# ── Benthos ───────────────────────────────────────────────────────────────────────────────────────
@cached
def perlet(seed=0):
    """Schránka loděnky: slonovinový porcelán s růstovými čarami, zašlý a porostlý řasou u píštěle."""
    g = G('perlet'); o = (seed * 2.1, seed * 1.4, seed * 3.); big = g.noise(1.7, 5, .6, o); mid = g.noise(7., 5, .62, o); jem = g.noise((60., 14., 14.), 3, .55, o); cav = g.ao(.16, False, 8); ed = g.edge(.03); c = g.mix(g.step(big, .36, .68), (.4, .33, .235), (.235, .165, .1)); c = g.mix(g.mul(g.step(jem, .52, .7), .4), c, (.12, .07, .038)); q = g.step(g.add(g.mul(big, .75), g.mul(mid, .4)), .62, .74); c = g.mix(g.mul(q, .75), c, g.mix(mid, (.03, .042, .022), (.1, .1, .055))); c = g.mix(g.mul(ed, .5), c, (.6, .55, .45)); gm = g.step(cav, .92, .35); c = g.mix(g.mul(gm, .85), c, (.014, .01, .009))
    return g.done(c, g.fmix(q, g.fmix(mid, .14, .34), .62), 0., g.bump(g.add(g.mul(jem, .35), g.add(g.mul(mid, .25), g.mul(q, .3))), .6, .01, g.bevel(.008)))


@cached
def pruh_tym(seed=0):
    """Plamenné pruhy schránky v barvě hráče: hladká glazura, místy prošoupaná."""
    g = G('pruh_tym'); mid = g.noise(8., 5, .62, (seed, 2, 5)); big = g.noise(2., 4, .6, (seed + 3, 1, 2)); f = g.mul(g.step(g.add(g.mul(mid, .7), g.mul(big, .3)), .56, .66), .8); k = g.mul(g.step(g.ao(.12, False, 8), .92, .4), .8); c = g.mix(g.step(big, .35, .7), (.38, .38, .38), (.24, .24, .24)); c = g.mix(f, c, (.24, .17, .11)); c = g.mix(k, c, (.012, .01, .009)); m1 = lambda x: g.math('SUBTRACT', 1., x)
    return g.done(c, g.fmix(mid, .14, .32), 0., g.bump(mid, .2, .006), g.mul(m1(f), m1(k)))


NB, NK, NA_ = math.log(3.1) / (2 * PI), .93, .9                        # rozvíjení závitu, šířka trubice vůči poloměru, zploštění


def zavit(th, psi, R=.98, fi1=.42, d=0.):
    """Bod schránky: th = úhel zpět od ústí (0 u ústí), psi = kolem trubice (0 na hřbetě). Logaritmická spirála v rovině YZ."""
    f = fi1 - th; rc = R / (1 + NK) * np.exp(-NB * th); ro = rc * NK; c, s = np.cos(psi), np.sin(psi); q = rc + (ro + d) * c * np.where(c > 0, 1., 1.04); return np.stack([(ro * NA_ + d) * s, -np.cos(f) * q, np.sin(f) * q], -1)


def vlny(a, p):
    """Růstové hrbolky schránky v místě (úhel závitu, úhel kolem trubice)."""
    return np.exp(-NB * a) * (.012 * np.sin(a * 34 + .5 * np.sin(p * 2)) * (np.cos(p) > -.6) + .012 * np.sin(a * 11 + 1.) * np.exp(-a / .6))


def nautilus():
    """Nautilus: loděnka, která se vznáší na plynu v komorách. Stočená schránka s plamennými pruhy, kožnatá kápě, veliké oko a trs chapadel."""
    m = Model('nautilus', 1152, zem=False); sch, tyk = perlet(1), pruh_tym(1); kz = kuze((.06, .028, .024), (.2, .1, .075), 1.4, .3, (.1, .9, .75), .5, 0., 3, 1.1); kb = krunyr((.07, .035, .026), (.2, .12, .08), (.42, .32, .22), 1.7, .4, (.1, 1., .75), 0., .0, 5, 1., 1.4); sv = organika.svit((.12, 1., .75), 1., 6.); m.bone('telo', None, (0, .06, -.12)); TH = 2 * PI * 1.62
    def mriz_(n, k, dis):
        th = TH * np.linspace(0, 1, n) ** 1.0; ps = np.linspace(0, 2 * PI, k, endpoint=False); A, B_ = np.meshgrid(th, ps, indexing='ij'); a, p = A.ravel(), B_.ravel(); P = zavit(a, p, d=dis * vlny(a, p)); I = np.arange(n * k).reshape(n, k); J = np.roll(I, -1, 1); F = np.concatenate([np.stack([I[:-1], J[:-1], J[1:]], -1).reshape(-1, 3), np.stack([I[:-1], J[1:], I[1:]], -1).reshape(-1, 3)])
        c0, c1 = len(P), len(P) + 1; P = np.concatenate([P, P[:k].mean(0)[None], P[-k:].mean(0)[None]]); F = np.concatenate([F, np.stack([np.full(k, c0), J[0], I[0]], -1), np.stack([np.full(k, c1), I[-1], J[-1]], -1)]); return P, (F if organika._obj(P, F) > 0 else F[:, ::-1])
    V, F = mriz_(620, 120, 1.); N_ = normaly(V, F); V = V + N_ * (.006 * (sum3(V, 7) - .5) + .003 * (sum3(V, 26) - .5))[:, None]; m.sit(V, F, sch, mriz_(30, 12, .0), smooth=180); m.lo[-1].data.set_sharp_from_angle(angle=rad(70))
    # plamenné pruhy: od hřbetu k píštěli, zadní dvě třetiny schránky
    q = random.Random(4)
    for i in range(13):
        t0 = .95 + i * .46; w0 = .125 * (1 + .25 * q.random()) ; fz = q.uniform(0, 6); pm = 2.05 + q.uniform(-.25, .2); u = np.linspace(-1, 1, 150); v = np.linspace(-1, 1, 41); U, W = np.meshgrid(u, v, indexing='ij'); p = U.ravel() * pm; s_ = np.abs(U.ravel()); w = w0 * np.clip(1.15 - s_ ** 2.6, .02, 1) * (1 + .3 * np.sin(p * 5 + fz) + .16 * np.sin(p * 13 + fz * 2)); th = t0 + .16 * np.sin(p * 1.7 + fz) + .1 * s_ + W.ravel() * w; P = zavit(th, p, d=vlny(th, p)); I = np.arange(150 * 41).reshape(150, 41); F = np.concatenate([np.stack([I[:-1, :-1], I[1:, :-1], I[1:, 1:]], -1).reshape(-1, 3), np.stack([I[:-1, :-1], I[1:, 1:], I[:-1, 1:]], -1).reshape(-1, 3)]); n = normaly(P, F); C_ = zavit(th, p, d=-.3); k = ((P - C_) * n).sum() > 0; F, n = (F, n) if k else (F[:, ::-1], -n); m.sit(P + n * (.0035 + .006 * (sum3(P, 7) - .5) + .003 * (sum3(P, 26) - .5))[:, None], F, tyk, None)
    # osm světel po bocích schránky (objímky z perleti)
    for i in range(8):
        k, t = (1 if i % 2 else -1), .62 + (i // 2) * .52; p = zavit(np.array([t]), np.array([k * 1.06]), d=-.012)[0]; m.use('telo'); m.ball(.052, kb, tuple(p), seg=18, lo=False)
        if i == 0: m.bone('sv0', 'telo', tuple(p)); m.ball(.047, sv, (k * .022, .004, 0), seg=18, lseg=6)
        else: m.bone(f'sv{i}', 'telo', tuple(p)); m.repeat('sv0', f'sv{i}', bool(i % 2))
    # hlava v ústí: hmota těla, kápě, oči, nálevka
    ust = zavit(np.array([0., 0.]), np.array([0., PI])); st = ust.mean(0); m.use('telo'); m.bone('hlava', 'telo', tuple(st + np.array([0, .0, -.04]))); o = Org(m, .08); o.el((0, 0, .0), (.35, .4, .2), (-.42, 0, 0)); o.el((0, -.06, .16), (.25, .27, .2)); o.mir(lambda k: o.el((.24, .03, .1), (.1, .13, .13))); o.hotovo(kz, .016, 330, lambda P, N: .016 * (sum3(P, 8) - .5) + .006 * (sum3(P, 30) - .5)); m.mir(lambda k: (m.ball(.088, oko((1., .62, .16), .5), (.31, .035, .13), seg=26, lseg=9), m.tube([(.338, .035 + math.sin(t) * .1, .13 + math.cos(t) * .1) for t in np.linspace(0, 2 * PI, 33)], .024, kb, seg=10, lo=False)))
    m.tube([(0, -.26, .06), (0, -.4, .1), (0, -.47, .02)], lambda t: .085 - .02 * t, kz, n=10, seg=14, lseg=6, ln=3)
    m.bone('kapa', 'hlava', (0, .3, -.1)); o = Org(m, .09); o.el((0, .02, .2), (.34, .13, .3), (.5, 0, 0)); o.el((0, -.08, .4), (.22, .07, .14), (.75, 0, 0)); o.hotovo(kb, .016, 190, lambda P, N: .022 * np.clip((lambda d: (d[1] - d[0]) * 3)(bunky(P, 9, 3)), 0, 1) ** .5 - .01 + .01 * (sum3(P, 20) - .5))
    # chapadla ve čtyřech svazcích, aby se mohla hýbat proti sobě
    for i, (k, l) in enumerate(((1, 1), (-1, 1), (1, -1), (-1, -1))):
        m.bone(f'ch{i}', 'hlava', (k * .1, l * .07 - .08, .24))
        if k < 0: m.repeat(f'ch{i - 1}', f'ch{i}', True); continue
        q = random.Random(11 + i)
        for j in range(5):
            a = (.1 + j * .34) * PI / 2 * 1.1; sx, sy = math.sin(a), math.cos(a) * l; L = q.uniform(.42, .62) * (1.35 if j == 2 and l < 0 else 1.); r0 = q.uniform(.026, .036); m.tube([(sx * .05, sy * .05, -.06), (sx * .14, sy * .12, L * .3), (sx * .24 + q.uniform(-.04, .04), sy * .15 - .05, L * .68), (sx * .22 + q.uniform(-.08, .1), sy * .1 - .16 - q.random() * .12, L)], lambda t: r0 * (1 - t * .72), kz, n=14, seg=10, lseg=4, ln=5, wav=.22)
    m.pec = dict(ext=.045, aod=.5); return m


# ── Pluton ────────────────────────────────────────────────────────────────────────────────────────
def cip(m, n):
    """Fotonický čip na stěně jádra: uprostřed zdroj, kolem čtyři prstencové rezonátory a vlnovody, po kterých běží světlo. Leží v rovině XY, líc míří k +Z."""
    pas = lambda w, h, x, y, mat=n.jadro, z=.008: m.box(w, h, .014, mat, (x, y, z), bev=.003, lo=False)
    pas(.42, .42, 0, 0, n.titan2, .001); pas(.115, .115, 0, 0, n.jadro2, .012); obv = .165
    for k in (-1, 1): pas(2 * obv, .011, 0, k * obv); pas(.011, 2 * obv, k * obv, 0); pas(.012, .1, k * .02, k * .108); pas(.1, .012, k * .108, -k * .02)
    for k in (-1, 1):
        for l in (-1, 1): prsten(m, n.jadro2 if k == l else n.jadro, .034, .0055, (k * .106, l * .106, .009), (PI / 2, 0, 0), seg=40, lo=False)


def tesseract():
    """Tesseract: krychle v krychli. Titanový rám s nárožníky v barvě hráče, uvnitř se vznáší skleněné jádro, do kterého se vojsko uloží jako světlo."""
    m, n = Model('tesseract', 1024, zem=False), N(); m.bone('telo'); a = .66; H = [(x, y, z) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]
    # dvanáct hran: osmihranné nosníky se světelnou drážkou
    osm = [(math.cos(t) * .058, math.sin(t) * .058) for t in np.linspace(0, 2 * PI, 9)[:-1] + PI / 8]
    for ax in range(3):
        for s in (-1, 1):
            for t in (-1, 1):
                p = [0, 0, 0]; p[(ax + 1) % 3] = s * a; p[(ax + 2) % 3] = t * a; rot = ((0, PI / 2, 0), (PI / 2, 0, 0), (0, 0, 0))[ax]
                with m.at(tuple(p), rot): m.plate(osm, 2 * a - .2, n.titan, bev=.008, lobev=0)
                e = Vector(p).normalized() * .056; q = [.0, .0, .0]; d = [.018, .018, .018]; d[ax] = 2 * a - .5; m.box(*d, n.jadro, tuple(Vector(p) + e), (0, 0, 0), bev=.004, lo=False)
    # nárožníky: na každé stěně čtyři trojúhelníky ze smaltu, uprostřed zůstane hvězdicový otvor
    for ax in range(3):
        for s in (-1, 1):
            rot = ((0, s * PI / 2, 0), (-s * PI / 2, 0, 0), (0, 0 if s > 0 else PI, 0))[ax]; c = [0, 0, 0]; c[ax] = s * (a + .012)
            with m.at(tuple(c), rot):
                for i in range(4):
                    with m.at((0, 0, 0), (0, 0, i * PI / 2)): w = a + .02; m.plate([(w, w), (w - .5, w), (w - .36, w - .14), (w - .14, w - .36), (w, w - .5)], .045, n.tym, bev=.012, lobev=0); m.plate([(w - .52, w - .05), (w - .37, w - .2), (w - .2, w - .37), (w - .05, w - .52), (w - .09, w - .56), (w - .25, w - .41), (w - .41, w - .25), (w - .56, w - .09)], .03, n.svetly, bev=.006, lo=False)
    # diagonály z rohů dovnitř
    for i, h in enumerate(H): v = Vector(h); strep(m, n.sklo2 if i % 2 else n.cire, tuple(v * (a * .94)), tuple(v * (a * .56)), .062, 5, i, (.3, .5)); m.box(.15, .15, .15, n.titan2, tuple(v * (a - .005)), bev=.03, lobev=.026)
    # osm světel v rozích
    for i, h in enumerate(H):
        v = Vector(h) * (a + .075); m.bone(f'sv{i}', 'telo', tuple(v))
        if i == 0: [strep(m, n.jadro, (0, -.075, 0), (0, .075, 0), .062, 6, 3, (.5, .5), vr=.02)]
        else: m.repeat('sv0', f'sv{i}')
    # jádro: menší krychle ze skla se svítícími hranami
    m.bone('jadro', 'telo', (0, 0, 0)); j = .32; m.box(2 * j, 2 * j, 2 * j, n.sklo, bev=.03, lobev=.024)
    for ax in range(3):
        for s in (-1, 1):
            for t in (-1, 1): p = [0, 0, 0]; p[(ax + 1) % 3] = s * j; p[(ax + 2) % 3] = t * j; d = [.05, .05, .05]; d[ax] = 2 * j + .05; m.box(*d, n.titan2, tuple(p), bev=.01, lo=False); d = [.024, .024, .024]; d[ax] = 2 * j - .06; m.box(*d, n.jadro, tuple(Vector(p) * 1.075), bev=.004, lo=False)
    for ax in range(3):
        for s in (-1, 1):
            rot = ((0, s * PI / 2, 0), (-s * PI / 2, 0, 0), (0, 0 if s > 0 else PI, 0))[ax]; c = [0, 0, 0]; c[ax] = s * j
            with m.at(tuple(c), rot, j / .27): cip(m, n)
    m.pec = dict(ext=.03, aod=.45); return m


MODELY = dict(dural=dural, nautilus=nautilus, tesseract=tesseract)
