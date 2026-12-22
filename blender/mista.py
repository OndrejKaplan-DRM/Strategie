# Zahalená místa: opuštěný sklad výpravy, úlomek orbitálního zrcadla, hnízdo a Prastarý, který ho hlídá.
from organika import *
from sada import M, prihrada, kolo, nadrz, hadice, trubka, nyty, lampa, mriz


def _kontejner(m, mt, w, h, d, barva, at, r=(0, 0, 0), otevr=0., seed=1, pismo=None):
    """Přepravní skříň: žebrované boky, rám, vrata se závorami."""
    sk = lak(barva, .75, 1., .8, .3, 1.2, seed=seed); rm = ocel('Rust004', 1.4, (.7, .55, .46), .8, .05, metal=.2)
    with m.at(at, r):
        m.box(w, h, d, sk, (0, h / 2, 0), bev=.012, lobev=0)
        for s in (-1, 1):
            for i in range(int(w / .13)): m.box(.055, h * .84, .025, sk, (-w / 2 + .1 + i * .13, h / 2, s * (d / 2 + .008)), bev=.008, lo=False)
            for y in (.025, h - .025): m.box(w + .03, .05, .05, rm, (0, y, s * d / 2), bev=.008, lobev=0)
            for x in (-1, 1): m.box(.055, h + .01, .055, rm, (x * w / 2, h / 2, s * d / 2), bev=.008, lobev=0)
        for i in range(int(d / .13)): m.box(.025, h * .84, .05, sk, (-w / 2 - .008, h / 2, -d / 2 + .1 + i * .13), bev=.006, lo=False)
        for s in (-1, 1):
            with m.at((w / 2 + .012, h / 2, s * d / 2), (0, s * otevr, 0)):
                m.box(.03, h * .9, d * .47, sk, (0, 0, -s * d * .24), bev=.008, lobev=0); [m.cyl(.011, .011, h * .88, mt.ocel, (.025, -h * .44, -s * d * q), seg=8, bev=0, lo=False) for q in (.12, .34)]; m.box(.02, .03, .14, mt.ocel, (.035, -.02, -s * d * .23), bev=.004, lo=False)
        if pismo: m.text(pismo, h * .3, lak((.62, .58, .5), .8, .3, .6, 0, seed=4), (-w * .28, h * .42, d / 2 + .026), (0, 0, 0))
    return m


def sklad():
    """Sklad výpravy: tři přepravní skříně, sudy, bedna s rudou a stožár s majákem, který ještě bliká."""
    m, mt = Model('sklad', 1024), M(1.); m.bone('telo'); rz = ocel('Rust004', 1.3, (.75, .58, .48), .85, .05, metal=.25); q = random.Random(4)
    _kontejner(m, mt, 1.7, .66, .68, (.2, .075, .025), (-.55, -.03, -.45), (0, .12, .02), 0., 3, 'D-07'); _kontejner(m, mt, 1.35, .6, .62, (.05, .085, .095), (.72, -.04, .42), (.03, -.62, -.03), 1.1, 6); _kontejner(m, mt, 1.25, .56, .6, (.1, .1, .085), (-.62, .62, -.4), (0, .34, .02), 0., 9)
    for i, (x, z, r) in enumerate(((.55, -.75, 0), (.83, -.58, 0), (.62, -.42, 0), (-.95, .5, 0), (-.7, .72, 1))):
        b = lak([(.18, .1, .02), (.06, .07, .065), (.16, .03, .02)][i % 3], .8, 1., .8, 0, 1.5, seed=i + 2)
        with m.at((x, .13 if r else -.02, z), (PI / 2 if r else q.uniform(-.05, .05), q.uniform(0, 6), .8 if r else 0)): m.lathe([(0, 0), (.125, 0), (.13, .02), (.125, .05), (.125, .14), (.133, .155), (.125, .17), (.125, .26), (.133, .275), (.125, .29), (.125, .38), (.13, .41), (.12, .41), (.115, .395), (0, .395)], b, seg=30, lseg=9, lprof=[(0, 0), (.13, 0), (.13, .41), (0, .4)])
    # otevřená bedna s rudou
    with m.at((-.2, 0, .62), (0, .5, 0)):
        dr = lak((.09, .085, .06), .7, .6, .8, 0, 1., seed=8); m.box(.62, .04, .44, dr, (0, .02, 0), bev=.006, lobev=0); [m.box(.62, .26, .03, dr, (0, .14, s * .21), bev=.006, lobev=0) for s in (-1, 1)]; [m.box(.03, .26, .44, dr, (s * .3, .14, 0), bev=.006, lobev=0) for s in (-1, 1)]; kz = ocel('Metal053B', 2.2, (.9, .52, .18), .6, .04)
        for i in range(9): m.scan(('rock_07', 'rock_09', 'stone_01')[i % 3], q.uniform(.14, .2), (q.uniform(-.22, .22), .2, q.uniform(-.13, .13)), (q.uniform(0, 3), q.uniform(0, 6), 0), lo=26, tint=(.66, .44, .34), sat=.6, val=.65)
        for i in range(16): s = q.uniform(.03, .06); m.box(s, s * 1.3, s, kz, (q.uniform(-.22, .22), .27, q.uniform(-.14, .14)), (q.uniform(-.7, .7), q.uniform(0, 3), q.uniform(-.7, .7)), bev=.004, lo=i < 6)
    with m.at((.35, .08, 1.02), (.12, .9, .06)): m.box(.62, .03, .44, lak((.09, .085, .06), .7, .6, .8, 0, 1., seed=8), bev=.006, lobev=0)
    prihrada(m, mt, (1.3, -.1, -.95), (1.24, 1.75, -.9), .15, 8, rz, .012); m.box(.2, .03, .2, rz, (1.24, 1.76, -.9), bev=.005, lobev=0); m.lathe([(.05, 0), (.055, .05), (.05, .1), (0, .125)], svetlo((.25, .85, 1.), 2.4), (1.24, 1.78, -.9), seg=16, lseg=7); m.cyl(.006, .004, .5, mt.ocel, (1.18, 1.78, -.96), seg=6, lseg=3, bev=0); hadice(m, mt, [(1.24, 1.7, -.86), (1.0, .8, -.6), (.75, .05, -.15), (.6, .02, .1)], .014)
    # potrhaná plachta přes hranu skříně
    def pl(u, v): x = -1.28 + u * 1.15; z = -.78 + v * .98; s = max(0., v - .62) / .38; return (x + .03 * math.sin(v * 9), 1.24 - .9 * s ** 1.5 - .05 * math.sin(u * 7) * (1 - s) + .02 * math.sin(u * 19 + v * 7), z - .12 * s + .05 * math.sin(u * 9) * s)
    m.box(.001, .001, .001, rz, (0, .1, 0), lo=False)
    [m.box(q.uniform(.12, .4), .018, q.uniform(.08, .2), rz, (q.uniform(-1.4, 1.4), .02, q.uniform(-1.2, 1.2)), (q.uniform(-.2, .2), q.uniform(0, 3), q.uniform(-.2, .2)), bev=.004, lobev=0) for _ in range(7)]
    m.pec = dict(ext=.045, aod=.6); return m


def zrcadlo():
    """Úlomek orbitálního zrcadla: šestiúhelníková zrcátka na příhradovém rámu, zabořená do země, pořád svádějí světlo."""
    m, mt = Model('zrcadlo', 1024), M(1.); m.bone('telo'); zr = ocel('Metal053B', .5, (.93, .95, 1.), .12, .02); zl = ocel('Metal046A', 1.4, (1.05, .82, .5), .5, .1); rz = ocel('Metal053B', 1.4, (.42, .4, .4), .7, .3); q = random.Random(7); R_ = .46
    with m.at((0, .72, .1), (rad(-52), .5, rad(6))):
        for i, (a, b) in enumerate(((0, 0), (1, 0), (0, 1), (-1, 1), (-1, 0), (0, -1), (1, -1), (2, -1), (1, 1), (-1, 2), (2, 0))):
            x, y = R_ * 1.5 * a * 1.02, R_ * math.sqrt(3) * (b + a / 2) * 1.02; k = .985 - .02 * (i % 3); prask = i in (3, 7, 9)
            sh = [(x + R_ * k * math.cos(t * PI / 3), y + R_ * k * math.sin(t * PI / 3)) for t in range(6)]
            if prask: sh = [sh[0], sh[1], (x - R_ * .1, y + R_ * .35), (x - R_ * .42, y - R_ * .1), sh[4], sh[5]]
            with m.at((0, 0, .035 * (abs(a) + abs(b))), (q.uniform(-.045, .045), q.uniform(-.045, .045), 0)):
                m.plate(sh, .035, zr, (0, 0, 0), bev=.012, lobev=.01); m.plate([((px - x) * .8 + x, (py - y) * .8 + y) for px, py in sh], .05, rz, (0, 0, -.05), bev=.01, lobev=0); [m.box(.05, .05, .012, zl, (px * .93 + x * .07, py * .93 + y * .07, .02), (0, 0, t), bev=.004, lo=False) for t, (px, py) in enumerate(sh)]
        for a, b in (((-1.25, -1., -.14), (1.45, -.55, -.14)), ((-1.3, .3, -.14), (1.5, .25, -.14)), ((-.9, -1.1, -.16), (-.75, 1.35, -.16)), ((.55, -1.1, -.16), (.6, 1.2, -.16))): prihrada(m, mt, a, b, .13, 8, rz, .012)
        m.lathe([(.2, 0), (.24, -.12), (.17, -.3), (.1, -.34), (0, -.34)], zl, (0, 0, -.16), (PI / 2, 0, 0), seg=28, lseg=10)
    for i in range(7): a = i * .9 + .3; s = q.uniform(.5, .95); m.scan(('rock_07', 'stone_01', 'rock_09')[i % 3], s, (math.sin(a) * 1.02, -.12, math.cos(a) * .72 - .35), (0, a * 3, 0), (1, .6, 1), lo=70, tint=(.52, .46, .4), sat=.45, val=.62)
    hadice(m, mt, [(.5, .3, -.6), (1.1, .02, -.8), (1.55, .02, -.2), (1.4, .02, .6)], .022); hadice(m, mt, [(-.5, .4, -.5), (-1.2, .03, -.7), (-1.5, .02, .1)], .018)
    for i in range(5): a = q.uniform(0, 6.28); r = q.uniform(1.1, 1.6); m.plate([(-.16, -.1), (.05, -.16), (.18, .02), (.02, .17), (-.14, .1)], .02, zr, (math.sin(a) * r, .03, math.cos(a) * r), (rad(-90) + q.uniform(-.25, .25), q.uniform(0, 6), 0), bev=.006, lobev=0)
    m.pec = dict(ext=.045, aod=.7); return m


def hnizdo():
    """Hnízdo: prstenec žeber zarostlý blánou, uprostřed teplá vejce."""
    m = Model('hnizdo', 960); m.bone('telo'); kt = kost((.4, .34, .26), .5, 5); kr = krunyr((.024, .02, .018), (.085, .06, .045), (.27, .2, .14), .8, .42, (1., .34, .06), .7, 0., 6); bl = blana((.16, .06, .03), (.42, .2, .09), (1., .42, .1), .5, 1.6, .3, 0., 3); q = random.Random(9)
    o = Org(m, .22); o.el((0, -.1, 0), (1.15, .24, 1.05)); [o.el((math.sin(a) * 1.0, .02, math.cos(a) * .92), (.34, .26, .34)) for a in np.linspace(0, 2 * PI, 12)[:-1]]; o.el((0, .22, 0), (.74, .22, .68), minus=True, k=.2)
    o.hotovo(kr, .03, 700, lambda P, N: .07 * (sum3(P, 3.) - .5) + .05 * np.maximum(0, .5 - bunky(P, 5, 3)[0]) + .02 * (sum3(P, 14) - .5))
    for i in range(13):
        a = i / 13 * 2 * PI + q.uniform(-.1, .1); s, c = math.sin(a), math.cos(a); h = q.uniform(.75, 1.25) * (1.25 if i % 4 == 0 else 1.); m.tube([(s * 1.12, -.1, c * 1.04), (s * 1.3, h * .5, c * 1.2), (s * 1.02, h * .92, c * .94), (s * .62, h, c * .56)], lambda t: .075 * (1 - t) ** .7 + .008, kt, n=14, seg=11, lseg=5, ln=5)
    for i in range(9): a = i * 2.4; r = .17 * math.sqrt(i); s = q.uniform(.15, .21); o = Org(m, .02); o.el((math.sin(a) * r * 1.2, .16 + s * .8, math.cos(a) * r * 1.1), (s * .82, s * 1.2, s * .82), rot=(q.uniform(-.25, .25), 0, q.uniform(-.25, .25))); o.hotovo(bl, .016, 90, lambda P, N: .008 * (sum3(P, 16) - .5) + .008 * np.maximum(0, .4 - bunky(P, 14, 2)[0]))
    for i in range(6): a = q.uniform(0, 6.28); m.tube([(math.sin(a) * .9, .2, math.cos(a) * .85), (math.sin(a + .5) * .5, .26 + .1 * (i % 2), math.cos(a + .5) * .5), (math.sin(a + 1.2) * .85, .18, math.cos(a + 1.2) * .8)], .02, bl, n=12, seg=8, lseg=4, ln=5)
    m.scan('rock_09', .6, (-1.25, -.1, .5), (0, 1, 0), (1, .7, 1), lo=70, tint=(.5, .45, .4), sat=.4, val=.55); m.scan('stone_01', .5, (1.2, -.1, -.6), (0, 2, 0), (1, .7, 1), lo=60, tint=(.5, .45, .4), sat=.4, val=.55); m.pec = dict(ext=.05, aod=.6); return m


def strazce():
    """Prastarý: čtyřnohý obr s lebkou stejnou, jaké leží v písku. Kamenná kůra, kostěný hřeben a žár ve spárách."""
    m = Model('strazce', 1024); ZR = (1., .33, .05); kr = krunyr((.02, .018, .017), (.07, .058, .05), (.24, .19, .15), .7, .5, ZR, 1.1, 0., 11, 1.6, 1.25); kz = kuze((.028, .022, .019), (.09, .066, .05), .9, .5, ZR, .55, 0., 4, 1.2); kt = kost((.42, .36, .27), .45, 9); m.bone('telo', None, (0, .82, 0))
    def desky(P, N):
        d1, d2, _ = bunky(P * [1, .7, 1.25], 2.7, 5); up = np.clip(N[:, 1] * 1.6 + .35, 0, 1); hr = np.clip((d2 - d1) * 3.4, 0, 1) ** .55
        return up * (.085 * hr - .05) + .05 * (sum3(P, 2.2) - .5) + .022 * (sum3(P, 8) - .5) + .008 * (sum3(P, 26) - .5)
    o = Org(m, .17); o.el((0, .14, .3), (.52, .44, .62)); o.el((0, .02, -.46), (.4, .34, .56)); o.el((0, .32, .16), (.36, .28, .5)); o.ko((0, .06, .66), (0, -.04, 1.0), .31, .25); o.hotovo(kr, .03, 980, desky)
    # hřeben a žebra vystupující z boků
    for i in range(8): z = .82 - i * .25; h = (.3, .44, .52, .5, .42, .34, .26, .18)[i]; y = .5 - .035 * (i - 2) ** 2 * .5; m.mir(lambda k: m.tube([(.09, y - .1, z), (.15, y + h * .55, z - .1), (.1, y + h, z - .3)], lambda t: .062 * (1 - t) ** .8 + .006, kt, n=11, seg=10, lseg=5, ln=4))
    for i in range(4): z = .42 - i * .27; r = .5 - i * .035; m.mir(lambda k: m.tube([(r * .5, .34, z), (r + .03, .16, z + .02), (r * .98, -.12, z + .05), (r * .55, -.3, z + .06)], lambda t: .04 * math.sin(PI * min(1, t * .8 + .15)) + .008, kt, n=14, seg=9, lseg=4, ln=5))
    # hlava: lebka s rohy a kly
    m.bone('hlava', 'telo', (0, -.02, 1.02)); o = Org(m, .07); o.el((0, .08, .2), (.26, .2, .3)); o.el((0, .0, .56), (.145, .1, .34)); o.el((0, -.02, .84), (.12, .085, .12)); o.el((0, .2, .1), (.2, .1, .22)); o.ko((0, .17, .34), (0, .06, .84), .05, .035, k=.05); o.mir(lambda k: o.sp([(.2, .02, .06), (.31, -.01, .28), (.17, -.05, .58)], [.06, .062, .035], 8)); o.mir(lambda k: o.ko((.05, .235, .46), (.27, .2, .26), .035, .055, k=.03)); o.mir(lambda k: o.el((.185, .115, .37), (.075, .055, .12), rot=(0, k * .35, k * -.35), minus=True, k=.02)); o.mir(lambda k: o.el((.055, .045, .86), (.026, .034, .09), minus=True, k=.015)); o.mir(lambda k: o.el((.2, -.02, .3), (.05, .035, .13), minus=True, k=.03)); o.hotovo(kt, .016, 560, lambda P, N: .02 * (sum3(P, 7) - .5) + .012 * (sum3(P, 18) - .5) - .014 * np.clip(1 - (bunky(P, 6, 4)[1] - bunky(P, 6, 4)[0]) * 9, 0, 1))
    m.mir(lambda k: m.ball(.034, zhave(ZR, (.5, .12, .02), 9., 3.2), (.148, .105, .35), seg=16, lseg=6)); m.mir(lambda k: m.tube([(.17, .2, .1), (.4, .36, .0), (.56, .3, .28), (.5, .16, .52)], lambda t: (.1 + .007 * math.sin(t * 74)) * (1 - t) ** .75 + .008, kt, n=46, seg=14, lseg=7, ln=8)); m.mir(lambda k: m.tube([(.16, .24, .02), (.26, .46, -.2), (.22, .56, -.46)], lambda t: .055 * (1 - t) ** .8 + .006, kt, n=14, seg=10, lseg=5, ln=5)); zuby(m, kt, [(k * (.135 - j * .011), -.07, .42 + j * .072) for k in (-1, 1) for j in range(7)], .12, .021, (0, -1, .12), 4)
    m.bone('celist', 'hlava', (0, -.1, .1)); o = Org(m, .05); o.mir(lambda k: o.sp([(.17, .0, .0), (.17, -.07, .26), (.07, -.06, .66)], [.06, .055, .04], 9)); o.el((0, -.07, .68), (.095, .05, .1)); o.hotovo(kt, .016, 200, lambda P, N: .012 * (sum3(P, 14) - .5)); m.box(.2, .02, .44, zhave(ZR, (.08, .02, .008), 6., 1.1), (0, -.035, .3), bev=0); zuby(m, kt, [(k * (.135 - j * .014), -.025, .3 + j * .078) for k in (-1, 1) for j in range(6)], .11, .019, (0, 1, .15), 4)
    for n, x, z, pr in (('nPL', .5, .46, 1), ('nZL', .4, -.62, 0)):
        m.bone(n, 'telo', (x, .0, z)); q_ = 1 if pr else -1; o = Org(m, .09); o.el((.02, .02, 0), (.2, .24, .24)); o.ko((0, 0, 0), (.2, -.2, q_ * .1), .2, .15); o.ko((.2, -.2, q_ * .1), (.24, -.58, q_ * .02 + .06), .14, .105); o.el((.25, -.7, .13 if pr else .04), (.17, .09, .2)); o.hotovo(kr if pr else kz, .022, 330, lambda P, N: .04 * np.maximum(0, .55 - bunky(P, 6, 2)[0]) + .02 * (sum3(P, 12) - .5))
        for j in (-1, 0, 1): m.tube([(.25 + j * .1, -.7, .24 if pr else .15), (.25 + j * .125, -.71, .4 if pr else .3), (.25 + j * .13, -.8, .49 if pr else .38)], lambda t: .05 * (1 - t) ** .8 + .006, kt, n=8, seg=9, lseg=5, ln=3)
        osten(m, kt, (.24, -.12, -.06), (.44, .12, -.24), .06, lseg=5)
    for a, b, x, z in (('nPL', 'nPP', -.5, .46), ('nZL', 'nZP', -.4, -.62)): m.bone(b, 'telo', (x, .0, z)); m.repeat(a, b, True)
    m.bone('ocas', 'telo', (0, .0, -.95)); o = Org(m, .06); o.sp([(0, .0, .1), (0, -.03, -.25), (0, -.14, -.62), (0, -.16, -.95)], [.24, .17, .11, .06], 14); o.hotovo(kz, .024, 210, lambda P, N: .03 * (sum3(P, 8) - .5) + .02 * np.maximum(0, .5 - bunky(P, 8, 2)[0])); [m.mir(lambda k: osten(m, kt, (.05, .1 - i * .06, -.12 - i * .24), (.13, .3 - i * .085, -.26 - i * .24), .038 - i * .005, lseg=4)) for i in range(4)]; m.scan('rock_09', .34, (0, -.16, -1.02), (0, .5, 0), (1, .8, 1), lo=70, tint=(.42, .36, .32), sat=.4, val=.5)
    m.pec = dict(ext=.055, aod=.6); return m


MODELY = dict(sklad=sklad, zrcadlo=zrcadlo, hnizdo=hnizdo, strazce=strazce)
