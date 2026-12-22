# Huť: stavby. Těžký průmysl: pece, haly, potrubí, jeřáby.
from sada import *


def pec():
    """Vysoká pec: šachta se sazebnou, šikmý výtah na vsázku, tři ohřívače větru, licí hala se žlabem."""
    m, mt = Model('pec', 1280), M(1.5); m.bone('telo'); zaklad(m, mt, 4.86, 4.86, .09, .5, rosty=((1.75, 1.7, .5, .9), (-1.9, 1.9, .5, .5)))
    # šachta
    with m.at((-.2, .09, -.25)):
        m.box(1.9, .5, 1.9, mt.beton, (0, .25, 0), top=(.92, .92), bev=.05, lobev=.04); m.lathe([(.78, .5), (.8, .75), (.74, .8), (.86, 1.1), (.86, 1.3), (.8, 1.38), (.72, 2.3), (.56, 3.1), (.5, 3.2), (.56, 3.24), (.56, 3.4), (.44, 3.46), (.4, 3.75)], mt.lak, lprof=[(.78, .5), (.86, 1.15), (.84, 1.34), (.72, 2.3), (.52, 3.18), (.56, 3.36), (.4, 3.75)], lseg=16, seg=72)
        for y, r in ((1.42, .805), (1.7, .78), (2., .752), (2.3, .725), (2.6, .665), (2.9, .605)): m.tube([(math.sin(t) * r, y, math.cos(t) * r) for t in np.linspace(0, 2 * PI, 49)], .026, mt.tm_ocel, seg=8, lo=False); m.rivets([(math.sin(t) * (r + .01), y + .06, math.cos(t) * (r + .01)) for t in np.linspace(0, 2 * PI, 41)[:-1]], .015, mt.tm_ocel)
        m.lathe([(.742, 2.2), (.7, 2.42)], mt.tym, lseg=16, seg=72) if False else m.lathe([(.765, 1.95), (.735, 2.28)], mt.tym, lseg=16, seg=72)
        ring = lambda n: [(math.sin(t) * 1.08, 1.32, math.cos(t) * 1.08) for t in np.linspace(0, 2 * PI, n)]; m._obj(g_tube(ring(49), .1, 16, False), mt.rez, False, 0., 70); m._obj(g_tube(ring(17), .1, 6, False), mt.rez, True, 0., 70)
        for t in np.linspace(0, 2 * PI, 13)[:-1]: m.tube([(math.sin(t) * 1.08, 1.27, math.cos(t) * 1.08), (math.sin(t) * 1.06, 1.05, math.cos(t) * 1.06), (math.sin(t) * .84, .98, math.cos(t) * .84)], .035, mt.tmavy, n=10, seg=10, lo=False); m.cyl(.045, .045, .06, mt.vyhen, (math.sin(t) * .83, .98, math.cos(t) * .83), (PI / 2, t, 0), lo=False, bev=0)
        for y, r in ((1.55, .98), (2.62, .86), (3.42, .78)):
            m.lathe([(r - .24, y), (r, y), (r, y + .02), (r - .24, y + .02)], mt.plech, lseg=14, seg=48, bev=0); zabradli(m, mt, [(math.sin(t) * (r - .01), y + .02, math.cos(t) * (r - .01)) for t in np.linspace(0, 2 * PI, 19)], .17, .008, lo=False)
        # sazebna a odvod plynu
        m.lathe([(.4, 3.75), (.46, 3.78), (.46, 3.86), (.2, 4.06), (.14, 4.1), (.14, 4.22), (0, 4.24)], mt.tmavy, lseg=12, seg=44, lprof=[(.42, 3.75), (.46, 3.86), (.14, 4.1), (0, 4.24)])
        for k in (-1, 1): trubka(m, mt, [(k * .3, 3.7, .05), (k * .5, 4.15, .05), (k * .36, 4.62, .02)], .075, prir=False, n=14, ln=5); m.lathe([(.09, 0), (.13, .02), (.13, .08), (.05, .11), (0, .11)], mt.tm_ocel, (k * .36, 4.6, .02), lseg=8, seg=24)
        trubka(m, mt, [(.05, 4.35, -.05), (.55, 4.5, -.3), (1.15, 4.1, -.7), (1.5, 2.95, -1.05)], .12, n=26, ln=8, prir=False); m.tube([(-.36, 4.3, .02), (.05, 4.42, -.02), (.36, 4.3, .02)], .08, mt.rez, n=12, ln=4, seg=14, lseg=6)
    # prašník
    m.lathe([(.06, .55), (.3, .95), (.36, 1.1), (.36, 2.3), (.14, 2.75), (.12, 2.95)], mt.pisek, (1.3, 0, -1.3), lprof=[(.08, .55), (.36, 1.08), (.36, 2.3), (.12, 2.9)], lseg=12, seg=44); [m.box(.05, 1.1, .05, mt.tmavy, (1.3 + a * .3, .6, -1.3 + b * .3), bev=.008) for a in (-1, 1) for b in (-1, 1)]; m.tube([(1.3 + math.sin(t) * .365, 1.7, -1.3 + math.cos(t) * .365) for t in np.linspace(0, 2 * PI, 33)], .02, mt.tm_ocel, seg=8, lo=False)
    # ohřívače větru
    for i, (x, z) in enumerate(((-1.95, -.6), (-1.95, -1.42), (-1.2, -1.95))): nadrz(m, mt, (x, .09, z), .34, 2.35 - i * .02, mt.lak, 12, .5, 5, i == 0, True); vyfuk(m, mt, (x + .12, 2.75, z - .05), .05, .35, lseg=6) if i == 1 else None
    trubka(m, mt, [(-1.95, 1.75, -.26), (-1.55, 1.78, -.2), (-1.2, 1.41, -.25)], .085, n=14, ln=5, prir=False); trubka(m, mt, [(-1.95, .75, -1.02), (-1.6, .75, -1.02)], .06); trubka(m, mt, [(-1.55, .62, -1.75), (-1.58, .62, -1.6)], .06, prir=False)
    # šikmý výtah
    a, b = Vector((1.62, .1, 1.05)), Vector((.12, 3.95, -.16)); prihrada(m, mt, a, b, .3, 15, mt.tmavy, .014); d = (b - a).normalized(); [m.box(.05, .02, .02, mt.ocel, a.lerp(b, t), lo=False) for t in np.linspace(.05, .95, 30)]; prihrada(m, mt, (1.02, .1, .56), (1.02, 1.62, .56), .16, 6, mt.tmavy, .01)
    # licí hala vpředu
    hala(m, mt, 1.75, 1.35, .72, (-.75, .09, 1.55), 'sedlo', stresni=mt.tym, okn=False); mriz(m, mt, 1.3, .16, (-.75, .62, 2.24), (0, 0, 0), 10, svit=mt.pisvit); vrata(m, mt, .72, .42, (-.85, .09, 2.2), otevr=.55); [vyfuk(m, mt, (x, 1.1, 1.55), .07, .3, lseg=7) for x in (-1.15, -.4)]
    # žlab s železem a kokily
    m.box(.3, .1, 1.3, mt.tmavy, (.42, .16, 1.42), bev=.02); m.box(.16, .02, 1.26, mt.zar, (.42, .212, 1.42), bev=0, lobev=0); m.box(.26, .1, .9, mt.tmavy, (.85, .15, 1.95), (0, PI / 2 - .2, 0), bev=.02); m.box(.13, .02, .86, mt.zar, (.85, .202, 1.95), (0, PI / 2 - .2, 0), bev=0, lobev=0)
    for i in range(3): m.box(.2, .13, .3, mt.rez, (1.2 + i * .26, .15, 2.12), bev=.016); m.box(.13, .012, .22, mt.vyhen if i < 2 else mt.zar, (1.2 + i * .26, .218, 2.12), bev=0, lobev=0)
    # velín, haldy, světla
    m.box(.7, .46, .5, mt.pisek, (1.95, .55, -.25), bev=.03, lobev=.024); [m.box(.07, .4, .07, mt.tmavy, (1.95 + a * .28, .25, -.25 + b * .18), bev=.008) for a in (-1, 1) for b in (-1, 1)]; okna(m, mt, .56, .17, (1.95, .62, .008), nx=5); okna(m, mt, .36, .17, (1.592, .62, -.25), (0, -PI / 2, 0), nx=3); m.box(.78, .04, .58, mt.tym, (1.95, .8, -.25), bev=.012); m.scan('exterior_aircon_unit', .24, (2.05, .82, -.3), (0, .4, 0), lo=50, sat=.3, val=.6); zebrik(m, mt, (1.8, .09, .03), .4)
    m.scan('barrel_03', .24, (2.0, .09, .9), (0, 0, 0), lo=60, sat=.5, val=.5); m.scan('barrel_03', .24, (2.14, .09, 1.06), (0, 1, 0), lo=60, sat=.5, val=.5); m.scan('utility_box_01', .46, (2.08, .08, .42), (0, -PI / 2, 0), lo=70, sat=.4, val=.6); [m.cyl(.055, .055, .5, mt.cerv if i else mt.pisek, (1.72 + i * .13, .34, .62), lseg=8, seg=22) for i in range(2)]; stozar(m, mt, (2.15, .09, 1.6), 1.5, -2.3); stozar(m, mt, (-2.2, .09, .5), 1.4, 1.2)
    m.pec = dict(ext=.08, aod=1.1); return m


def kotelna():
    """Kotelna: dva ležaté kotle s armaturami, komín, zásobník uhlí a rozvod páry."""
    m, mt = Model('kotelna', 896), M(1.2); m.bone('telo'); zaklad(m, mt, 2.9, 2.9, .08, .3, rosty=((.95, 1.0, .5, .5),))
    for i, x in enumerate((-.62, .3)):
        with m.at((x, .72, .12), (PI / 2, 0, 0)):
            m.lathe([(0, -1.02), (.2, -1.0), (.36, -.9), (.4, -.8), (.4, .8), (.36, .9), (.2, 1.0), (0, 1.02)], mt.lak if i else mt.cerv, lprof=[(0, -1.02), (.34, -.93), (.4, -.8), (.4, .8), (.34, .93), (0, 1.02)], lseg=14, seg=52); [m.tube([(math.sin(t) * .405, y, math.cos(t) * .405) for t in np.linspace(0, 2 * PI, 41)], .02, mt.tm_ocel, seg=8, lo=False) for y in (-.72, -.36, 0, .36, .72)]; [m.rivets([(math.sin(t) * .408, y + .06, math.cos(t) * .408) for t in np.linspace(0, 2 * PI, 33)[:-1]], .012, mt.tm_ocel) for y in (-.72, 0, .66)]
            m.lathe([(.408, .1), (.408, .3)], mt.tym, lseg=14, seg=52)
        [m.box(.62, .34, .12, mt.tmavy, (x, .24, z), top=(.8, 1), bev=.02) for z in (-.5, .7)]; m.lathe([(.13, 0), (.15, .04), (.15, .16), (.08, .22), (0, .22)], mt.mosaz if i else mt.tm_ocel, (x, 1.08, .3), lseg=10, seg=32)
        m.cyl(.24, .24, .06, mt.tm_ocel, (x, .72, 1.1), (PI / 2, 0, 0), lseg=12); mriz(m, mt, .22, .16, (x, .68, 1.175), (0, 0, 0), 5, svit=mt.vyhen, sm=1); m.cyl(.05, .05, .03, mt.pisvit, (x + .13, .9, 1.13), (PI / 2, 0, 0), lseg=7, bev=0)
        trubka(m, mt, [(x, 1.28, .3), (x, 1.62, .3), (x, 1.62, -.5), (-.15, 1.62, -.85)], .06, mt.rez, lseg=6)
    # komín a odtah
    m.lathe([(.3, 0), (.3, .5), (.22, .62), (.185, 2.3), (.21, 2.33), (.21, 2.42), (.17, 2.42), (.16, 2.2), (0, 2.2)], mt.rez, (-.95, .08, -.95), lprof=[(.3, 0), (.3, .5), (.21, .66), (.185, 2.3), (.21, 2.42), (.16, 2.42), (.15, 2.2), (0, 2.2)], lseg=12, seg=44); [m.tube([(-.95 + math.sin(t) * r, y, -.95 + math.cos(t) * r) for t in np.linspace(0, 2 * PI, 33)], .016, mt.tm_ocel, seg=8, lo=False) for y, r in ((1., .212), (1.5, .202), (2., .195))]; m.lathe([(.2, 1.72), (.196, 1.95)], mt.tym, (-.95, .08, -.95), lseg=12, seg=44); m.box(.4, .3, .5, mt.tmavy, (-.72, .62, -.8), (0, .6, 0), bev=.03); zebrik(m, mt, (-.95, .6, -.72), 1.75)
    # zásobník uhlí s dopravníkem
    with m.at((.85, .08, -.82)):
        [m.box(.06, .8, .06, mt.tmavy, (a * .36, .4, b * .32), bev=.008) for a in (-1, 1) for b in (-1, 1)]; m.box(.86, .5, .78, mt.vlnity, (0, 1.05, 0), bev=.02, lobev=0); m.box(.8, .3, .72, mt.tm_ocel, (0, .66, 0), (PI, 0, 0), top=(.35, .35), bev=.02); m.box(.92, .06, .84, mt.tmavy, (0, 1.31, 0), bev=.012); m.box(.8, .12, .72, mt.cerna, (0, 1.33, 0), top=(.55, .5), bev=.03); m.scan('rock_07', .62, (0, 1.32, 0), (0, .3, 0), (1, .4, 1), lo=90, tint=(.2, .2, .21), sat=.1, val=.4); m.box(.8, .18, .02, mt.tym, (0, 1.12, .4), bev=.008)
    prihrada(m, mt, (.85, .1, 1.35), (.85, 1.55, -.62), .2, 9, mt.pisek, .011); m.box(.16, .03, 2.44, mt.guma, (.85, .86, .37), (rad(36.4), 0, 0), bev=.004)
    m.scan('small_lpg_tank', .5, (1.05, .08, .35), (0, 0, 0), lo=120, sat=.4, val=.55) if False else None; m.scan('utility_box_01', .34, (-1.2, .08, .95), (0, PI / 2, 0), lo=60, sat=.4, val=.55); m.scan('barrel_03', .23, (-1.22, .08, .35), lo=60, sat=.4, val=.5); stozar(m, mt, (1.25, .08, 1.28), 1.15, -2.4, 1); lavka(m, mt, [(-.16, .95, -.75), (-.16, .95, 1.0)], .2, 1); m.pec = dict(ext=.06, aod=.9); return m


def jimka():
    """Jímka: kondenzační věž nad parním průduchem, kulová nádrž na vodu a čerpadla."""
    m, mt = Model('jimka', 896), M(1.2); m.bone('telo'); zaklad(m, mt, 2.9, 2.9, .08, .5)
    # límec průduchu a žebrovaný chladič
    m.lathe([(.86, .05), (.9, .2), (.8, .34), (.74, .34), (.72, .1), (.4, .02)], mt.tm_ocel, (-.35, .05, -.2), lprof=[(.88, .05), (.88, .22), (.78, .34), (.7, .3), (.4, .02)], lseg=16, seg=56); [m.box(.05, 1.15, .09, mt.tmavy, (-.35 + math.sin(t) * .72, .85, -.2 + math.cos(t) * .72), (0, t, 0), bev=.01) for t in np.linspace(0, 2 * PI, 9)[:-1]]
    m.lathe([(.8, 0), (.8, .1), (.62, .32), (.52, .62), (.52, .8), (.58, .86), (.58, .92), (.46, .92), (.44, .5), (.6, .1), (0, .12)], mt.lak, (-.35, 1.38, -.2), lprof=[(.8, 0), (.8, .1), (.54, .58), (.58, .9), (.46, .92), (.4, .5), (0, .3)], lseg=16, seg=60); m.lathe([(.71, .235), (.6, .37)], mt.tym, (-.35, 1.38, -.2), lseg=16, seg=60)
    for i in range(7): y = .5 + i * .125; m.lathe([(.5, y), (.8, y), (.8, y + .022), (.5, y + .022)], mt.ocel if i % 2 else mt.tm_ocel, (-.35, 0, -.2), lseg=14, seg=48, bev=0, lo=i % 2 == 0)
    m.lathe([(.44, .4), (.44, 1.4)], mt.mosaz, (-.35, 0, -.2), lseg=10, seg=48); [m.tube([(-.35 + math.sin(t) * .5, .42, -.2 + math.cos(t) * .5), (-.35 + math.sin(t) * .5, 1.36, -.2 + math.cos(t) * .5)], .026, mt.mosaz, seg=8, lo=False) for t in np.linspace(0, 2 * PI, 17)[:-1]]
    # kulová nádrž
    with m.at((.92, .08, .82)):
        m.ball(.42, mt.pisek, (0, .82, 0), seg=44, lseg=14); [m.tube([(math.sin(t) * .36, 0, math.cos(t) * .36), (math.sin(t) * .4, .8, math.cos(t) * .4)], .032, mt.tmavy, seg=10, lseg=5) for t in np.linspace(.4, 2 * PI + .4, 7)[:-1]]; m.tube([(math.sin(t) * .425, .82, math.cos(t) * .425) for t in np.linspace(0, 2 * PI, 41)], .022, mt.tm_ocel, seg=8, lo=False); m.lathe([(.424, .76), (.412, .92)], mt.tym, seg=44, lseg=14) if False else None; m.cyl(.07, .07, .08, mt.tm_ocel, (0, 1.22, 0), lseg=7); m.box(.2, .1, .02, mt.pisvit, (-.0, .82, .43), bev=0)
    trubka(m, mt, [(-.35, 1.0, .5), (-.35, 1.0, .95), (.52, 1.0, .95)], .06, mt.mosaz); trubka(m, mt, [(.92, .42, .5), (.92, .2, .1), (.7, .2, -.6), (.3, .24, -.75)], .055, mt.rez, n=20, ln=7, prir=False)
    # čerpadla
    for i, z in enumerate((-.95, -.45)):
        with m.at((1.0, .08, z)): m.box(.56, .08, .3, mt.tmavy, (0, .04, 0), bev=.014); m.cyl(.13, .13, .3, mt.tym, (-.02, .22, 0), (0, 0, -PI / 2), lseg=10); m.cyl(.16, .16, .1, mt.tm_ocel, (-.2, .22, 0), (0, 0, -PI / 2), lseg=12); m.cyl(.045, .045, .12, mt.pisek, (-.15, .34, 0), lseg=6); [m.box(.28, .012, .02, mt.tmavy, (.12, .22 + math.sin(q) * .135, math.cos(q) * .135), (q, 0, 0), lo=False, bev=0) for q in np.linspace(0, 2 * PI, 13)[:-1]]
    trubka(m, mt, [(.85, .42, -.95), (.85, .62, -.7), (.4, .62, -.5), (.15, .55, -.45)], .045, mt.rez, n=18, ln=6, prir=False); m.scan('utility_box_01', .36, (-1.2, .08, 1.05), (0, .3, 0), lo=60, sat=.4, val=.5); lavka(m, mt, [(-1.2, 1.36, -.95), (-1.2, 1.36, .6)], .2, -1) if False else None; stozar(m, mt, (-1.22, .08, .55), 1.2, 1.9, 1); m.scan('caged_hanging_light', .1, (.0, .4, 1.2), lo=0) if False else None
    m.pec = dict(ext=.06, aod=.9); return m


def kovarna():
    """Kovárna: hala s pilovou střechou a rozžhavenými světlíky, vrata, dva komíny, parní buchar na dvoře."""
    m, mt = Model('kovarna', 1024), M(1.3); m.bone('telo'); zaklad(m, mt, 3.9, 3.9, .09, .4, rosty=((1.45, 1.2, .5, .7),)); hala(m, mt, 2.7, 2.5, 1.35, (-.38, .09, -.45), 'pila', 3, stresni=mt.lak)
    m.box(2.74, .16, .02, mt.tym, (-.38, 1.3, .815), bev=.006); vrata(m, mt, 1.0, .92, (-.55, .09, .83), otevr=.42); m.text('KOVARNA', .16, mt.pisek, (-.55, 1.3, .83)); m.box(1.3, .05, .5, mt.tym, (-.55, 1.24, 1.05), (rad(16), 0, 0), bev=.012) if False else None
    for x, z, h in ((.95, -1.35, 1.75), (.95, -.75, 1.3)): m.lathe([(.24, 0), (.24, .9), (.17, 1.05), (.15, 1.05 + h * .75), (.18, 1.08 + h * .75), (.18, 1.16 + h * .75), (.13, 1.16 + h * .75), (.12, 1.), (0, 1.)], mt.rez, (x + .32, .09, z), lprof=[(.24, 0), (.24, .9), (.16, 1.08), (.15, 1.05 + h * .75), (.18, 1.14 + h * .75), (.12, 1.16 + h * .75), (.11, 1 + h * .6), (0, 1 + h * .6)], lseg=11, seg=40); [m.tube([(x + .32 + math.sin(t) * .162, y, z + math.cos(t) * .162) for t in np.linspace(0, 2 * PI, 31)], .014, mt.tm_ocel, seg=8, lo=False) for y in (1.4, 1.75)]; m.box(.3, .26, .3, mt.tmavy, (x + .12, .8, z), bev=.02)
    # parní buchar
    with m.at((1.35, .09, .55)):
        m.box(.86, .16, .62, mt.beton, (0, .08, 0), bev=.03); m.mir(lambda k: m.plate([(-.15, 0), (.15, 0), (.08, .95), (-.08, .95)], .13, mt.lak, (k * .3, .16, 0), (0, PI / 2, 0), bev=.02, lobev=.016)); m.box(.78, .2, .3, mt.tym, (0, 1.18, 0), bev=.03, lobev=.024); m.lathe([(.14, 0), (.15, .03), (.15, .4), (.16, .42), (.1, .5), (0, .5)], mt.tmavy, (0, 1.26, 0), lseg=10, seg=32); m.cyl(.045, .045, .4, mt.chrom, (0, .86, 0), lseg=7); m.box(.26, .22, .24, mt.tm_ocel, (0, .72, 0), bev=.02); m.box(.3, .2, .26, mt.tm_ocel, (0, .26, 0), top=(.8, .8), bev=.02); m.box(.12, .06, .16, mt.vyhen, (0, .385, 0), bev=.008); trubka(m, mt, [(.1, 1.6, 0), (.1, 1.78, -.1), (-.1, 1.78, -.62)], .032, mt.mosaz, n=12, ln=4, prir=False)
    # dvůr: ingoty, materiál, světla
    for i in range(3): m.box(.13, .1, .46, mt.rez, (.75 + i * .15, .14, 1.55), bev=.014); m.box(.12, .09, .44, mt.vyhen if i == 1 else mt.rez, (.82 + i * .15 - .0, .24, 1.55), bev=.014) if i < 2 else None
    m.scan('drill_press_01', .62, (-1.62, .09, 1.35), (0, 2.4, 0), lo=180, sat=.4, val=.5); m.scan('barrel_stove', .4, (-1.2, .09, 1.55), (0, .4, 0), lo=110, sat=.5, val=.5); m.scan('utility_box_02', .3, (1.0, .09, -1.0), (0, 0, 0), lo=0); stozar(m, mt, (-1.72, .09, .62), 1.5, 1.7, 2); [m.scan('exterior_aircon_unit', .26, (-1.1 + i * .7, 1.44, .55), (0, PI, 0), lo=0) for i in range(0)]; [vyfuk(m, mt, (-1.45 + i * .75, 1.75, -.02), .06, .2, lseg=6) for i in range(3)]
    trubka(m, mt, [(1.27, 1.55, -.75), (.9, 1.62, -.6), (.9, 1.2, .1), (1.25, 1.0, .35)], .05, mt.rez, n=20, ln=7, prir=False); m.pec = dict(ext=.07, aod=1.); return m


def valcovna():
    """Válcovna: oblouková hala, portálový jeřáb s háky, válečkový dopravník se žhavými bramami."""
    m, mt = Model('valcovna', 1152), M(1.4); m.bone('telo'); zaklad(m, mt, 3.92, 3.92, .09, .35, rosty=((1.5, .3, .3, 2.2),)); hala(m, mt, 2.35, 3.1, 1.55, (-.65, .09, -.3), 'oblouk', stresni=mt.lak); m.box(2.4, .2, .02, mt.tym, (-.65, 1.5, 1.265), bev=.006); vrata(m, mt, 1.45, 1.12, (-.65, .09, 1.28), otevr=.5); m.text('VALCOVNA', .17, mt.pisek, (-.65, 1.5, 1.28))
    for i, z in enumerate((-1.45, -.95)): m.lathe([(.2, 0), (.2, 1.5), (.14, 1.62), (.125, 2.75 - i * .4), (.155, 2.78 - i * .4), (.155, 2.88 - i * .4), (.11, 2.88 - i * .4), (.1, 2.3), (0, 2.3)], mt.rez, (.78, .09, z), lprof=[(.2, 0), (.2, 1.5), (.135, 1.64), (.125, 2.75 - i * .4), (.155, 2.86 - i * .4), (.1, 2.88 - i * .4), (.09, 2.5 - i * .4), (0, 2.5 - i * .4)], lseg=11, seg=36); [m.tube([(.78 + math.sin(t) * .14, y, z + math.cos(t) * .14) for t in np.linspace(0, 2 * PI, 27)], .014, mt.tm_ocel, seg=8, lo=False) for y in (1.95, 2.3)]
    # portálový jeřáb nad dvorem
    for z in (-.95, 1.15): m.mir(lambda k: None); [prihrada(m, mt, (x, .09, z), (x, 1.95, z), .13, 7, mt.pisek, .01) for x in (.98, 1.78)]; m.box(1.02, .13, .13, mt.tym, (1.38, 2.0, z), bev=.018, lobev=.014)
    [m.box(.07, .1, 2.35, mt.tmavy, (x, 2.1, .1), bev=.012) for x in (.98, 1.78)]; m.box(.96, .16, .3, mt.pisek, (1.38, 2.22, .25), bev=.022, lobev=.018); m.box(.3, .16, .26, mt.tmavy, (1.3, 2.36, .25), bev=.02); m.box(.92, .05, .04, mt.prouzky, (1.38, 2.22, .41), bev=.006); [m.tube([(1.38 + a, 2.14, .25), (1.38 + a * .5, 1.12, .25)], .008, mt.tm_ocel, seg=6, lseg=3) for a in (-.08, .08)]; m.box(.2, .14, .12, mt.prouzky, (1.38, 1.08, .25), bev=.02); m.box(.44, .1, .62, mt.vyhen, (1.38, .92, .25), bev=.012); [m.tube([(1.38, 1.04, .25), (1.38 + a, .97, .25 + b)], .008, mt.tm_ocel, seg=6, lseg=3) for a in (-.19, .19) for b in (-.26, .26)]
    # válečky a bramy
    [m.box(.05, .12, 2.9, mt.tmavy, (x, .2, .12), bev=.012) for x in (1.08, 1.68)]; [m.cyl(.045, .045, .56, mt.ocel, (1.1, .24, -1.25 + i * .16), (0, 0, -PI / 2), lseg=6, seg=16, lo=i % 2 == 0, bev=0) for i in range(18)]; [m.box(.4, .08, .52, q, (1.38, .325, z), bev=.012) for z, q in ((-.95, mt.vyhen), (-.25, mt.zar), (1.1, mt.rez))]
    m.box(.7, .55, .34, mt.lak, (1.38, .37, -1.55), bev=.03, lobev=.024); mriz(m, mt, .4, .2, (1.38, .36, -1.375), (0, 0, 0), 5, svit=mt.vyhen); m.box(.74, .06, .38, mt.tym, (1.38, .66, -1.55), bev=.012)
    m.scan('old_military_compressor', .66, (.72, .09, 1.5), (0, .3, 0), lo=200, sat=.4, val=.5); m.scan('barrel_03', .23, (-1.7, .09, 1.62), lo=60, sat=.4, val=.5); m.scan('barrel_03', .23, (-1.52, .09, 1.72), (0, 2, 0), lo=60, sat=.4, val=.5); stozar(m, mt, (1.75, .09, 1.7), 1.6, -2.4); m.pec = dict(ext=.07, aod=1.1); return m


def dok():
    """Dok vzducholodí: dvě příhradové věže s kotvicími rameny, stapel se žebry rozestavěného trupu, jeřáb a kulové zásobníky plynu."""
    m, mt = Model('dok', 1024), M(1.3); m.bone('telo'); zaklad(m, mt, 3.92, 3.92, .1, .55, rosty=((0, 1.45, .9, .4), (0, -1.45, .9, .4)))
    for k in (1, -1):
        prihrada(m, mt, (k * 1.42, .1, -.2), (k * 1.25, 3.5, -.2), .46, 12, mt.lak, .02); m.box(.62, .4, .62, mt.beton, (k * 1.42, .2, -.2), top=(.9, .9), bev=.03, lobev=.024); lavka(m, mt, [(k * 1.32, 2.0, -.62), (k * 1.32, 2.0, .24)], .5, k); m.box(.6, .34, .6, mt.pisek, (k * 1.25, 3.62, -.2), bev=.035, lobev=.028); okna(m, mt, .44, .12, (k * 1.25, 3.66, .108), nx=4, ny=1); okna(m, mt, .44, .12, (k * .945, 3.66, -.2), (0, -k * PI / 2, 0), nx=4, ny=1); m.box(.68, .05, .68, mt.tym, (k * 1.25, 3.82, -.2), bev=.012); m.cyl(.03, .035, .06, mt.cervena, (k * 1.25, 3.85, -.2), lseg=6); m.tube([(k * 1.4, 3.84, -.36), (k * 1.4, 4.3, -.36)], .009, mt.tmavy, seg=6, lseg=3)
        with m.at((k * .98, 2.72, -.2)): m.box(.5, .13, .16, mt.tym, (-k * .1, 0, 0), bev=.02, lobev=.016); m.plate([(0, -.18), (.05, -.2), (.09, 0), (.05, .2), (0, .18), (.035, 0)], .3, mt.prouzky, (-k * .34, 0, 0), (0, 0 if k < 0 else PI, 0), bev=.012); pist(m, mt, (k * .2, -.42, 0), (-k * .16, -.05, 0), .04)
    # stapel s žebry trupu
    for z in (-1.35, -.9, -.45, 0, .45, .9, 1.35):
        s = math.cos(z / 1.95 * 1.45) ** .5 * .72; P = [(math.sin(t) * s, 1.18 - math.cos(t) * s * .92, z) for t in np.linspace(-2.2, 2.2, 25)]; m.tube(P, .026, mt.tm_ocel, seg=8, lo=False); m.tube(P[::4], .026, mt.tm_ocel, seg=8, lseg=4)
    for a in (-1.5, -.8, 0, .8, 1.5): m.tube([(math.sin(a) * math.cos(z / 1.95 * 1.45) ** .5 * .72, 1.18 - math.cos(a) * math.cos(z / 1.95 * 1.45) ** .5 * .66, z) for z in np.linspace(-1.35, 1.35, 9)], .02, mt.pisek, seg=8, lseg=3)
    for z0, z1 in ((-1.3, -.5), (.02, .42)): m.emit(lambda hi: g_plate2([(math.sin(t) * math.cos(z / 1.95 * 1.45) ** .5 * .735, 1.18 - math.cos(t) * math.cos(z / 1.95 * 1.45) ** .5 * .676, z) for z in (z0, (z0 + z1) / 2, z1) for t in np.linspace(-1.35, 1.35, 13 if hi else 7)], 13 if hi else 7), mt.lak, bev=0, smooth=60)
    for z in (-1.1, -.37, .37, 1.1): m.mir(lambda k: m.plate([(.18, 0), (.95, 0), (.9, .1), (.62, .62), (.52, .62), (.3, .16), (.18, .12)], .09, mt.tmavy, (0, .1, z), (0, 0 if k > 0 else 0, 0), bev=.014))
    m.box(.3, .05, 3., mt.prouzky, (0, .12, 0), bev=.008) if False else None
    # jeřáb vzadu a zásobníky plynu
    m.lathe([(.16, 0), (.16, .05), (.1, .1), (.1, 2.2)], mt.pisek, (1.42, .1, -1.4), lseg=9, seg=28); prihrada(m, mt, (1.42, 2.36, -1.62), (.05, 2.62, -.75), .15, 9, mt.pisek, .01); m.box(.3, .3, .36, mt.tym, (1.45, 2.36, -1.44), (0, -1., 0), bev=.03, lobev=.024); m.tube([(.12, 2.58, -.8), (.12, 1.72, -.8)], .008, mt.tm_ocel, seg=6, lseg=3); m.box(.1, .1, .08, mt.prouzky, (.12, 1.68, -.8), bev=.014)
    for x, z, r in ((-1.45, -1.42, .36), (-1.42, 1.42, .32)): m.ball(r, mt.pisek, (x, .1 + r * 1.35, z), seg=44, lseg=13); [m.tube([(x + math.sin(t) * r * .8, .08, z + math.cos(t) * r * .8), (x + math.sin(t) * r * .95, .1 + r * 1.3, z + math.cos(t) * r * .95)], .024, mt.tmavy, seg=8, lseg=4) for t in np.linspace(0, 2 * PI, 7)[:-1]]; m.tube([(x + math.sin(t) * (r + .006), .1 + r * 1.35, z + math.cos(t) * (r + .006)) for t in np.linspace(0, 2 * PI, 41)], .02, mt.tym, seg=8, lo=False)
    trubka(m, mt, [(-1.45, .5, -1.05), (-1.45, .22, -.6), (-1.42, .22, .7), (-1.42, .42, 1.1)], .045, mt.rez, n=24, ln=8, prir=False); m.scan('portable_generator', .5, (1.4, .1, 1.42), (0, -.8, 0), lo=180, sat=.4, val=.5); stozar(m, mt, (.75, .1, 1.7), 1.2, PI, 2); m.pec = dict(ext=.06, aod=1.); return m


def g_plate2(P, n):
    """Pás z bodů po řádcích o n bodech (oboustranný plech)."""
    r = len(P) // n; F = [(i * n + j, i * n + j + 1, (i + 1) * n + j + 1, (i + 1) * n + j) for i in range(r - 1) for j in range(n - 1)]; k = len(P); import dilna; return dilna._bm(list(P) + [Vector(p) * 1.0 + Vector((0, .012, 0)) for p in P], F + [tuple(reversed([a + k for a in f])) for f in F])


def rysovna():
    """Rýsovna: cihlová a ocelová budova konstrukční kanceláře s prosklenou střechou, anténa a zkušební stav s motorem."""
    m, mt = Model('rysovna', 896), M(1.2); m.bone('telo'); zaklad(m, mt, 2.92, 2.92, .08, .3); zd = sken('factory_wall', .55, (.5, .44, .42), .22, None, 0., .75)
    with m.at((-.35, .08, -.3)):
        m.box(1.9, 1.25, 1.8, zd, (0, .625, 0), bev=.02, lobev=0); m.box(1.98, .1, 1.88, mt.beton, (0, .05, 0), bev=.02); m.box(1.98, .1, 1.88, mt.tmavy, (0, 1.27, 0), bev=.016); m.box(1.96, .09, .02, mt.tym, (0, 1.12, .905), bev=.005)
        for i in range(4): okna(m, mt, .34, .56, (-.72 + i * .48, .66, .905), nx=2, ny=4)
        for i in range(3): okna(m, mt, .36, .56, (.955, .66, -.6 + i * .52), (0, PI / 2, 0), nx=2, ny=4)
        # skleněná střecha
        m.plate([(-.78, 0), (.78, 0), (.78, .22), (.1, .66), (-.1, .66), (-.78, .22)], 1.4, mt.tmavy, (0, 1.32, -.05), bev=.012); [okna(m, mt, 1.3, .72, (k * .45, 1.78, -.05), (rad(0), 0, 0), nx=1) if False else None for k in (1,)]
        for k in (-1, 1):
            with m.at((k * .445, 1.775, -.05), (0, 0, -k * .574)): m.st[-1] = m.st[-1] @ R(-PI / 2, 0, 0); okna(m, mt, .74, 1.32, (0, 0, .012), nx=3, ny=6)
        m.box(.26, .1, 1.44, mt.tym, (0, 2.0, -.05), bev=.02)
    # anténa na věžičce
    prihrada(m, mt, (1.02, .08, -1.02), (1.02, 1.6, -1.02), .24, 6, mt.pisek, .012); m.cyl(.14, .14, .08, mt.tm_ocel, (1.02, 1.6, -1.02), lseg=9)
    m.bone('parab', 'telo', (1.02, 1.7, -1.02)); m.mir(lambda k: m.box(.04, .3, .1, mt.tmavy, (k * .13, .12, 0), bev=.01)); 
    with m.at((0, .24, .0), (rad(55), 0, 0)): m.lathe([(0, -.1), (.2, -.07), (.4, .02), (.52, .12), (.54, .12), (.53, .14), (.4, .045), (.2, -.04), (0, -.07)], mt.pisek, lprof=[(0, -.1), (.36, .0), (.53, .13), (.36, .03), (0, -.07)], lseg=14, seg=52); [m.tube([(math.sin(t) * .42, .06, math.cos(t) * .42), (0, .42, 0)], .009, mt.tm_ocel, seg=6, lseg=3) for t in (0, 2.1, 4.2)]; m.lathe([(.05, .38), (.05, .48), (0, .5)], mt.tm_ocel, lseg=6, seg=16); m.lathe([(.53, .118), (.545, .128), (.535, .145)], mt.tym, seg=52, lo=False)
    m.use('telo'); m.scan('old_military_compressor', .86, (.86, .2, .92), (0, PI / 2 + .2, 0), lo=260, sat=.5, val=.55); m.box(1.05, .12, .62, mt.tmavy, (.86, .14, .92), bev=.018); m.box(1.0, .02, .04, mt.prouzky, (.86, .21, 1.22), bev=.004); trubka(m, mt, [(1.2, .5, .8), (1.3, .9, .4), (.85, 1.0, .1)], .04, mt.rez, n=14, ln=5, prir=False)
    m.scan('vintage_spacecraft_instrument', .3, (-1.1, .08, 1.12), (0, .5, 0), lo=130, sat=.5, val=.6); m.scan('drill_press_01', .56, (-.62, .08, 1.1), (0, .3, 0), lo=160, sat=.4, val=.5); vyfuk(m, mt, (-1.12, 1.35, -1.0), .06, .55, lseg=7); m.scan('exterior_aircon_unit', .28, (.3, 1.4, -1.02), (0, PI, 0), lo=60, sat=.3, val=.55); stozar(m, mt, (-1.25, .08, .72), 1.2, 1.6, 1); m.pec = dict(ext=.06, aod=.9); return m


def baterie():
    """Baterie: betonový kruh s pancéřem, otočná věž se dvěma těžkými nýtovačkami a reflektorem."""
    m, mt = Model('baterie', 768), M(.9); m.bone('telo'); zaklad(m, mt, 1.94, 1.94, .08, .45, pruh=False); m.lathe([(.82, .02), (.86, .1), (.8, .5), (.7, .56), (.56, .56), (.54, .3), (0, .3)], mt.beton, lprof=[(.84, .02), (.8, .5), (.7, .56), (.55, .56), (.53, .32), (0, .32)], lseg=12, seg=48)
    for i, t in enumerate(np.linspace(0, 2 * PI, 9)[:-1]):
        with m.at((math.sin(t) * .84, .3, math.cos(t) * .84), (0, t, 0)): m.plate([(-.26, -.26), (.26, -.26), (.21, .28), (-.21, .28)], .05, mt.tym if i % 2 == 0 else mt.lak, (0, 0, 0), (rad(-7), 0, 0), bev=.014, lobev=.012); m.rivets([], .01, mt.ocel); [m.cyl(.016, .016, .02, mt.tm_ocel, (x, y, .03), (PI / 2, 0, 0), lo=False, bev=.003, seg=8) for x in (-.19, .19) for y in (-.18, .0, .2)]
    zebrik(m, mt, (0, .1, -.9), .45, (0, PI, 0)); m.box(.3, .16, .2, mt.pisek, (.68, .14, -.7), (0, .8, 0), bev=.016); m.scan('barrel_03', .22, (-.72, .08, -.72), lo=50, sat=.4, val=.5)
    m.bone('vez', 'telo', (0, .56, 0)); m.lathe([(.46, 0), (.48, .03), (.48, .1), (.4, .13), (.3, .13)], mt.tm_ocel, lprof=[(.47, 0), (.47, .1), (.38, .13), (0, .13)], lseg=14, seg=52); m.plate([(-.36, .1), (.3, .1), (.42, .26), (.34, .56), (.1, .68), (-.3, .66), (-.42, .4)], .5, mt.lak, (0, 0, 0), (0, -PI / 2, 0), bev=.035, lobev=.028); m.mir(lambda k: m.plate([(-.3, .14), (.24, .14), (.34, .27), (.27, .5), (.08, .6), (-.25, .58), (-.34, .4)], .05, mt.tym, (k * .27, 0, 0), (0, -PI / 2, 0), bev=.016, lobev=.012)); m.mir(lambda k: nyty(m, mt, (k * .3, .2, .1), (k * .3, .5, .1), 5, .012))
    m.cyl(.11, .12, .06, mt.tm_ocel, (-.08, .67, -.12), lseg=9); m.box(.2, .06, .02, mt.sklo, (0, .5, .37), (rad(-40), 0, 0), bev=0); lampa(m, mt, (.18, .74, .05), (.1, 0, 0), .075); m.box(.34, .24, .16, mt.tmavy, (0, .36, -.44), bev=.02); mriz(m, mt, .24, .14, (0, .36, -.53), (0, PI, 0), 5); vyfuk(m, mt, (.14, .5, -.42), .03, .18, lseg=6); m.tube([(-.2, .66, -.26), (-.2, 1.1, -.3)], .007, mt.tmavy, seg=6, lseg=3)
    for k, n in ((1, 'hlL'), (-1, 'hlP')):
        m.bone(n, 'vez', (k * .37, .36, .08))
        if k > 0: m.cyl(.09, .09, .1, mt.tm_ocel, (-.07, 0, 0), (0, 0, -PI / 2), lseg=9); m.box(.15, .19, .42, mt.tmavy, (.03, 0, .02), bev=.024, lobev=.02); m.lathe([(.11, 0), (.12, .02), (.12, .1), (.11, .12)], mt.pisek, (.03, -.1, -.02), (0, 0, -PI / 2), lseg=10, seg=30); [m.lathe([(.034, 0), (.034, .16), (.026, .18), (.026, .52), (.036, .53), (.036, .66), (.02, .66), (.018, .5), (0, .5)], mt.ocel, (.03 + a * .038, .03, .22), (PI / 2, 0, 0), lprof=[(.034, 0), (.026, .2), (.036, .55), (.036, .66), (0, .65)], lseg=6, seg=20) for a in (-1, 1)]; m.box(.13, .03, .2, mt.prouzky, (.03, .1, .05), bev=.006, lo=False); m.cyl(.016, .016, .34, mt.chrom, (.03, -.03, .2), (PI / 2, 0, 0), lseg=4)
        else: m.repeat('hlL', 'hlP', True)
    m.pec = dict(ext=.05, aod=.6); return m


def brzda():
    """Brzda: Rezův stroj. Obří ozubený buben sevřený hydraulickými čelistmi mezi dvěma věžemi."""
    m, mt = Model('brzda', 1280), M(1.7); m.bone('telo'); zaklad(m, mt, 4.86, 4.86, .12, .6, rosty=((0, 1.9, 1.6, .5), (0, -1.9, 1.6, .5)))
    for k in (1, -1):
        m.plate([(-1.25, .1), (1.25, .1), (.95, 1.4), (.62, 3.9), (-.62, 3.9), (-.95, 1.4)], .5, mt.lak, (k * 1.35, 0, 0), (0, -PI / 2, 0), bev=.05, lobev=.04); m.plate([(-1.0, .3), (1.0, .3), (.74, 1.5), (-.74, 1.5)], .1, mt.tym, (k * 1.63, 0, 0), (0, -PI / 2, 0), bev=.03, lobev=.024); [m.box(.6, .16, 2.3 - i * .36, mt.tmavy, (k * 1.35, .5 + i * .95, 0), bev=.03) for i in range(4)]; [nyty(m, mt, (k * 1.61, .5 + i * .95, -.9 + i * .14), (k * 1.61, .5 + i * .95, .9 - i * .14), 14, .022) for i in range(4)]
        m.lathe([(.5, 0), (.52, .05), (.52, .2), (.36, .26), (.3, .34), (0, .34)], mt.tm_ocel, (k * 1.58, 3.1, 0), (0, 0, -k * PI / 2), lprof=[(.52, 0), (.52, .2), (.3, .34), (0, .34)], lseg=14, seg=48); m.box(.7, .5, 1.4, mt.pisek, (k * 1.35, 4.12, 0), bev=.05, lobev=.04); okna(m, mt, 1.1, .16, (k * 1.71, 4.16, 0), (0, k * PI / 2, 0), nx=8, ny=1); [vyfuk(m, mt, (k * 1.35, 4.36, z), .12, .8, lseg=8) for z in (-.4, .4)]
        nadrz(m, mt, (k * 1.9, .12, -1.85), .38, 1.7, mt.pisek, 12, .4, 4, False, True); trubka(m, mt, [(k * 1.9, 1.3, -1.45), (k * 1.8, 1.6, -1.0), (k * 1.66, 2.3, -.6)], .08, mt.rez, n=14, ln=5, prir=False); stozar(m, mt, (k * 2.1, .12, 1.9), 1.8, PI + k * .7, 2); zebrik(m, mt, (k * 1.35, .2, 1.1), 1.2, (rad(-13), 0, 0))
        for s in (1, -1): m.plate([(0, -.4), (.34, -.62), (.5, -.2), (.5, .5), (.3, .8), (0, .5)], 1.5, mt.prouzky if False else mt.tm_ocel, (0, 2.2, s * 1.72), (0, 0 if s < 0 else PI, 0), bev=.05, lobev=.04) if False else None
    for s in (1, -1): m.box(2.1, 1.5, .34, mt.tm_ocel, (0, 2.7, s * 1.55), bev=.05, lobev=.04); m.box(2.1, .2, .4, mt.prouzky, (0, 3.36, s * 1.56), bev=.03); m.box(2.1, .2, .4, mt.prouzky, (0, 2.04, s * 1.56), bev=.03); [pist(m, mt, (x, .5, s * 2.0), (x, 2.3, s * 1.75), .12, lseg=8) for x in (-.7, 0, .7)]
    m.bone('kolo', 'telo', (0, 3.1, 0)); m.lathe([(.35, .85), (.45, .8), (1.0, .55), (1.12, .8), (1.32, .82), (1.32, -.82), (1.12, -.8), (1.0, -.55), (.45, -.8), (.35, -.85)], mt.rez, (0, 0, 0), (0, 0, -PI / 2), lprof=[(.35, .85), (1.0, .55), (1.14, .82), (1.32, .82), (1.32, -.82), (1.14, -.82), (1.0, -.55), (.35, -.85)], lseg=20, seg=80)
    for t in np.linspace(0, 2 * PI, 21)[:-1]: m.box(1.5, .2, .2, mt.tm_ocel, (0, math.cos(t) * 1.4, math.sin(t) * 1.4), (t, 0, 0), top=(1, .7), bev=.024)
    [m.box(.08, .74, .2, mt.tmavy, (k * .62, math.cos(t) * .72, math.sin(t) * .72), (t, 0, 0), bev=.02, lo=False) for k in (-1, 1) for t in np.linspace(0, 2 * PI, 9)[:-1]]; m.mir(lambda k: m.lathe([(.86, 0), (.96, 0), (.96, .03), (.86, .03)], mt.vyhen, (k * .56, 0, 0), (0, 0, -k * PI / 2), lseg=16, seg=60, bev=0)); m.pec = dict(ext=.08, aod=1.2); return m


MODELY = dict(pec=pec, kotelna=kotelna, jimka=jimka, kovarna=kovarna, valcovna=valcovna, dok=dok, rysovna=rysovna, baterie=baterie, brzda=brzda)
