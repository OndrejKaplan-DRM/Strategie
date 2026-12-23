# Molot, druhá sada strojů: konstrukce z hut.py, každý stroj má vlastní výrazné díly (barva, kov, pruhy), aby se neslévaly do jedné olivové.
import hut, sada
from hut_c import *

KREMOVA, UHEL, PISEK, MED = (.5, .46, .36), (.035, .036, .04), (.4, .31, .17), (.78, .34, .16)


def med(): return ocel('Metal053B', 1.4, MED, .4, -.06)
def vinuti(): return ocel('Metal053B', 1.4, (.66, .17, .04), .3, -.04, metal=.5)            # měď, která má i z výšky zůstat oranžová


@cached
def tymova(spina=.8, seed=0):
    """Barva hráče na tenkých plechách (blatníky, lišty): jako barva(), bez odřených hran, které by z ní na tenkém plechu nic nenechaly."""
    g = G('tymova'); o = (seed * 1.7, seed * 2.9, seed); big = g.noise(1.8, 5, .62, o); mid = g.noise(9., 5, .64, o); f = g.mul(g.step(g.add(g.mul(mid, .7), g.mul(big, .35)), .56, .68), .72); k = g.mul(g.step(g.ao(.14, False, 8), .95, .4), .75)
    q = g.mix(g.mul(g.step(big, .36, .66), spina), tuple(v * .74 for v in sada.TYM), tuple(v * .3 for v in sada.TYM)); q = g.mix(f, q, (.07, .05, .036)); q = g.mix(k, q, (.018, .015, .012)); m1 = lambda x: g.math('SUBTRACT', 1., x)
    return g.done(q, g.fmix(g.step(mid, .4, .7), .5, .78), 0., g.bump(mid, .25, .006), g.mul(m1(f), m1(k)))


def hlinik(): return ocel('Metal038', 1.5, (.74, .75, .76), .34, .05, metal=.45)


def stroj(jmeno, paleta, navic=None, p=1., skeny=None):
    """Postaví stroj z hut.py s jinými materiály; navic(m, mt) přidává díly do už hotových kostí."""
    def f():
        sada.PALETA.clear(); sada.PALETA.update(paleta); T_ = hut.Model; puv = T_.scan
        def scan(s, ident, *a, **k): k.update((skeny or {}).get(ident, {})); return puv(s, ident, *a, **k)
        T_.scan = scan
        try:
            m = hut.MODELY[jmeno]()
            if navic: navic(m, M(p))
        finally: T_.scan = puv; sada.PALETA.clear()
        return m
    return f


def nb(c, spina=.45, seed=0, hrub=.5): return lambda: barva(c, spina, hrub, seed)                   # malé díly: nátěr bez odřených hran, jinak by z barvy nic nezbylo
def b(c, odreni=.35, spina=.4, seed=0): return barva(c, spina * .8, seed=seed)
def obruc(m, mat, r, y0, y1, at=(0, 0, 0), rot=(0, 0, 0), k=.003, seg=40): m.lathe([(r + k, y0), (r + k, y1)], mat, at, rot, seg=seg, lo=False)


def kovar_(m, mt):
    """Karbid: stavební žlutá, maják na kabině, výstražné hrany korby."""
    m.use('trup'); m.lathe([(.034, 0), (.034, .012), (.027, .014), (.027, .045), (.012, .056), (0, .056)], svetlo((1., .5, .05), 1.), (.17, .395, .02), seg=20, lseg=7, lprof=[(.034, 0), (.03, .045), (0, .056)])
    m.box(.44, .03, .012, mt.prouzky, (0, .3, -.475), (rad(-20), 0, 0), lo=False, bev=.002); m.mir(lambda k: m.box(.05, .012, .3, mt.prouzky, (.13, .275, 0) if k > 0 else (.13, .276, -.02), lo=False, bev=.002)); m.text('RX', .085, b(UHEL), (-.13, .275, -.02), (-PI / 2, 0, 0))


def nytar_(m, mt):
    """Kordit: bílé vzdušníky s oranžovou obručí, mosazný buben, chromové hlavně, světlá přilba."""
    m.use('trup'); o = b(ORANZ, seed=3)
    for k in (-1, 1): obruc(m, o, .07, .16, .22, (k * .09, .1, -.22), seg=26)
    m.use('hlava'); m.mir(lambda k: m.box(.012, .05, .11, b(BILA, seed=4), (k * .087, .1, -.01), (0, 0, k * -.25), lo=False, bev=.004))
    m.use('ruce'); m.box(.074, .012, .06, o, (-.03, -.014, .33), lo=False, bev=.003)
    with m.at((-.03, -.12, .3)): [obruc(m, o, .055, y, y + .02, (0, -.085, .02), seg=24) for y in (.03, .07)]


def topic_(m, mt):
    """Thermit: hliníkový žáruvzdorný oblek, oranžový kotel a žluté nádrže s černými pruhy."""
    m.use('trup'); c = b(UHEL, seed=5)
    with m.at((0, .06, -.27)): [obruc(m, c, .14, y, y + .035, seg=32) for y in (.11, .19, .27)]
    for k in (-1, 1):
        with m.at((k * .2, .12, -.2), (0, 0, rad(-6 * k))): [obruc(m, c, .065, y, y + .032, seg=26) for y in (.07, .14, .21)]
    m.use('ruce')
    with m.at((-.1, -.2, .3)): obruc(m, b(ORANZ, seed=3), .055, -.08, -.02, (0, 0, 0), (PI / 2, 0, 0), seg=26); obruc(m, b(ORANZ, seed=3), .055, .03, .08, (0, 0, 0), (PI / 2, 0, 0), seg=26)


def beran_(m, mt):
    """Impaktor: chromové výfuky, oranžový kotel, šípy na beranidle."""
    m.use('telo'); o = b(ORANZ, .45, .5, 3); [obruc(m, o, .2, y0, y1, (0, .74, .02), (PI / 2, 0, 0), seg=44) for y0, y1 in ((-.36, -.18), (-.12, .06))]
    m.use('beran'); z = b(ZLUTA, .5, .5, 2); c = b(UHEL, seed=5)
    with m.at((0, .262, .25), (rad(-90), 0, 0)): m.box(.86, .16, .008, z, (0, -.0, 0), lo=False, bev=0); [m.plate([(-.09, -.08), (0, -.08), (.075, 0), (0, .08), (-.09, .08), (-.015, 0)], .012, c, (-.34 + i * .17, 0, .002), lo=False, bev=0) for i in range(5)]
    with m.at((0, .11, .565), (rad(-23), 0, 0)): m.box(.9, .2, .012, z, (0, 0, 0), lo=False, bev=0); [m.plate([(-.1, -.1), (-.02, -.1), (.08, 0), (-.02, .1), (-.1, .1), (0, 0)], .016, c, (x, 0, .002), (0, 0 if x > 0 else PI, 0) if False else (0, 0, 0 if x > 0 else PI), lo=False, bev=0) for x in (-.36, -.2, .2, .36)]


def houfnice_(m, mt):
    """Megaton: olivový podvozek, bílé měrné pruhy na hlavni a žlutá úsťová brzda."""
    m.use('hlaven'); w = b(BILA, .3, .35, 4); [obruc(m, w, r, z, z + d, (0, 0, 0), (PI / 2, 0, 0), .003, 34) for z, d, r in ((.18, .07, .083), (.32, .07, .081), (.6, .06, .07), (.72, .06, .068))]
    y = b(ZLUTA, .4, .4, 2); [obruc(m, y, .1, z, z + .058, (0, 0, 0), (PI / 2, 0, 0), .002, 34) for z in (1.001, 1.111)]
    m.use('vez'); m.text('155', .1, w, (.2, .285, -.24), (-PI / 2, 0, 0)) if False else None


def magnet_(m, mt):
    """Solenoid: měděné vinutí nahoře na elektromagnetu, bílé rameno, izolátory a modrý výboj."""
    c = vinuti(); e = svetlo((.2, .62, 1.), 1.); w = b(BILA, .25, .3, 4); m.use('disk')
    [m.tube([(math.sin(t) * r, y, math.cos(t) * r) for t in np.linspace(0, 2 * PI, 41)], .017, c, seg=10, lo=False) for r, y in ((.232, -.168), (.198, -.158), (.164, -.148), (.13, -.138))]; m.lathe([(.252, -.3), (.252, -.287)], e, seg=44, lo=False)
    m.use('telo')
    for x in (.17, .33): [obruc(m, w, .058, y, y + .012, (x, .485, -.28), k=.014, seg=22) for y in (.14, .16)]
    m.use('ramen'); [m.box(.108, .13, .05, b(UHEL, seed=5), (0, .008, z), lo=False, bev=.002) for z in (.2, .38, .56, .74)]
    [m.box(.126, .15, .017, c, (0, .008, z0 + i * .0205), bev=.0075, lo=False) for z0 in (.241, .421, .601) for i in range(6)]      # vinutí na rameni, poznávací znamení stroje


def vzducholod_(m, mt):
    """Aerostat: světlý plášť, modré pruhy, oranžový čumák a ocas, kokarda na hřbetě."""
    L = 1.62; prof = lambda u: .56 * (max(0., 1 - abs(u) ** 2.35)) ** .62 * (1 - .12 * u); m.use('telo'); o = b(ORANZ, .4, .4, 3); d = b(MODRA, .35, .4, 6)
    with m.at((0, .32, 0), (PI / 2, 0, 0), (1, 1, .84)):
        for u0, u1, q in ((.72, .86, o), (.02, .1, d), (.14, .18, d), (-.86, -.74, o)): m.lathe([(prof(u) + .0075, u * L) for u in np.linspace(u0, u1, 5)], q, seg=80, lo=False)
    m.mir(lambda k: m.plate([(-1.7, .34), (-1.74, .56), (-1.6, .58), (-1.56, .36)], .04, o, (0, .32, 0), (0, -PI / 2, 0), bev=0, lo=False)) if False else None


def vyhen_(m, mt):
    """Tokamak: bílá keramika kolem jádra, měděné cívky dokola a výstražný znak záření."""
    m.use('telo'); w = b(BILA, .3, .4, 4); c = med(); z = b(ZLUTA, .35, .35, 2); u = b(UHEL, seed=5)
    m.lathe([(.655, .5), (.63, .7)], w, seg=64, lo=False); m.lathe([(.56, 1.12), (.515, 1.28)], w, seg=60, lo=False); m.lathe([(.465, 1.445), (.465, 1.535)], svetlo((1., .42, .1), .9), seg=56, lo=False)
    m.lathe([(.372, 1.752), (.212, 1.884)], tymova(.8, 1), seg=52, lo=False)                                                    # límec sazebny v barvě hráče: shora je vidět nejvíc
    for t in np.linspace(0, 2 * PI, 11)[:-1] + .46: m._obj(g_tube([(math.sin(t) * (.86 + math.cos(q) * .1), .16 + math.sin(q) * .1, math.cos(t) * (.86 + math.cos(q) * .1)) for q in np.linspace(0, 2 * PI, 17)], .028, 8, False), c, False, 0., 70)
    with m.at((0, .86, .665), (rad(-10), 0, 0)):
        m.cyl(.15, .15, .02, z, (0, 0, -.01), (PI / 2, 0, 0), seg=34, lo=False); m.cyl(.03, .03, .012, u, (0, 0, .01), (PI / 2, 0, 0), seg=18, lo=False)
        for q in (PI / 2, PI / 2 + 2.094, PI / 2 + 4.189): m.plate([(math.cos(q + a) * r, math.sin(q + a) * r) for a, r in [(-.5, .045), (.5, .045)] + [(.5 - i * .2, .125) for i in range(6)]], .012, u, (0, 0, .012), lo=False, bev=0)


MODELY = dict(
    kovar=stroj('kovar', dict(pisek=nb(ZLUTA, .5, 3), lak=nat(UHEL, .5, .3, .5, 2), vlnity=lambda: ocel('Rust004', 1.5, (.8, .5, .32), .6, .05, metal=.25), rez=chrom), kovar_, .6),
    nytar=stroj('nytar', dict(pisek=lambda: ocel('Metal053B', 1.4, (.72, .5, .2), .5, 0.), lak=nb((.4, .355, .25), .55, 2), ocel=chrom, guma=lambda: sken('Leather037', 2.2, (.42, .27, .15), .8, None, 0., .5), tmavy=nat((.05, .055, .065), .5, .3, .6, 4)), nytar_, 0., dict(propane_tank=dict(sat=0., val=1.5, tint=(.92, .9, .84)))),
    topic=stroj('topic', dict(kuze=hlinik, cerv=nb(ORANZ, .5, 4), pisek=nb(ZLUTA, .45, 3), lak=nat((.05, .05, .054), .5, .3, .6, 2), rez=med), topic_, 0.),
    beran=stroj('beran', dict(lak=nat((.06, .068, .078), .5, .4, .6, 2), rez=chrom, pisek=nat(BILA, .3, .2, .4, 3)), beran_),
    houfnice=stroj('houfnice', dict(tym=lambda: tymova(.8, 1), lak=nat((.17, .2, .055), .3, .15, .4, 2), pisek=nb(PISEK, .5, 3), tmavy=nat((.075, .088, .04), .42, .08, .35, 4)), houfnice_),
    magnet=stroj('magnet', dict(tym=lambda: tymova(.8, 1), pisek=nb(BILA, .45, 3), mosaz=vinuti, lak=nat((.045, .095, .15), .35, .12, .4, 2), tmavy=nb((.034, .085, .145), .65, 4), pisvit=lambda: svetlo((.2, .62, 1.), 1.)), magnet_),
    vzducholod=stroj('vzducholod', dict(tym=lambda: tymova(.8, 1), lak=nat((.4, .42, .42), .35, .25, .5, 2), rez=nb(ZLUTA, .45, 5), mosaz=med), vzducholod_, 1.15),
    vyhen=stroj('vyhen', dict(tym=lambda: tymova(.8, 1), lak=nat((.06, .062, .07), .5, .4, .6, 2), pisek=nat(ORANZ, .3, .25, .45, 3), rez=lambda: ocel('Metal046A', 1.2, (.3, .29, .3), .6, 0.)), vyhen_, 1.1),
)
