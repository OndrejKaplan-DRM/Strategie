"""Huť: těžké nýtované stroje."""
from sada import *


def houfnice():
    """Samohybná houfnice: pásový podvozek, otočná lafeta se štítem, zákluzová hlaveň, opěrné radlice."""
    m, mt = Model('houfnice', 768), M(); m.bone('telo')
    kr = [(-.66, .22, .15), (.68, .25, .15), (-.42, .15, .115), (.42, .15, .115), (.0, .15, .115)]
    for k in (1, -1): pasy(m, mt, k * .43, kr, .25, .05, 44, 18)
    # vana
    m.plate([(-.72, .2), (-.8, .42), (-.7, .56), (.42, .56), (.82, .38), (.84, .27), (.7, .16)], .58, mt.lak, (0, 0, 0), (0, -PI / 2, 0), bev=.03, lobev=.02)
    for k in (1, -1):
        m.box(.27, .035, 1.5, mt.tym, (k * .43, .475, -.02), bev=.012); m.box(.27, .03, .24, mt.tym, (k * .43, .43, .84), (rad(32), 0, 0), bev=.01); m.box(.27, .03, .2, mt.tym, (k * .43, .43, -.84), (rad(-34), 0, 0), bev=.01)
        m.box(.02, .15, 1.16, mt.tym, (k * .562, .39, 0), bev=.008, lo=True)
        for z in (-.45, 0, .45): nyty(m, mt, (k * .56, .492, z - .16), (k * .56, .492, z + .16), 5, .011)
        m.box(.2, .13, .34, mt.pisek, (k * .43, .555, -.34), bev=.015); m.box(.21, .015, .06, mt.tm_ocel, (k * .43, .555, -.26), lo=False); m.box(.21, .015, .06, mt.tm_ocel, (k * .43, .555, -.44), lo=False); m.scan('barrel_03', .26, (k * .43, .49, -.03), (0, .6, 0), lo=60, sat=.6, val=.6) if k > 0 else m.box(.17, .1, .3, mt.lak, (k * .43, .54, .02), bev=.02)
        lampa(m, mt, (k * .3, .5, .72), (0, 0, 0), .05); m.tube([(k * .22, .3, .86), (k * .22, .3, .93), (k * .1, .3, .93), (k * .1, .3, .86)], .018, mt.tm_ocel, n=16, lo=False)
        vyfuk(m, mt, (k * .2, .52, -.66), .045, .3, (rad(-12), 0, 0))
    with m.at((0, .565, -.5)): m.greeble(.46, .36, [mt.tmavy, mt.tm_ocel, mt.lak], 14, .05, 3)
    mriz(m, mt, .34, .16, (0, .36, -.79), (rad(-14), PI, 0), 6); m.box(.62, .06, .05, mt.prouzky, (0, .27, .86), bev=.01)
    with m.at((0, .4, .73), (rad(26), 0, 0)): m.greeble(.4, .14, [mt.tm_ocel, mt.tmavy], 6, .04, 8)
    for i, z in enumerate((-.66, -.42, 0., .42, .68)):
        r = (.15, .115, .115, .115, .15)[i]; y = (.22, .15, .15, .15, .25)[i]
        if i in (0, 1): m.bone(f'k{i}', 'telo', (.45, y, z)); kolo(m, mt, r, .2, (0, 0, 0), 1, 1 if i == 0 else 0)
        else: m.bone(f'k{i}', 'telo', (.45, y, z)); m.repeat('k0' if i == 4 else 'k1', f'k{i}')
    for i, z in enumerate((-.66, -.42, 0., .42, .68)): m.bone(f'l{i}', 'telo', (-.45, (.22, .15, .15, .15, .25)[i], z)); m.repeat('k0' if i in (0, 4) else 'k1', f'l{i}', True)
    # opěrné radlice
    for k, n in ((1, 'rP'), (-1, 'rL')):
        m.bone(n, 'telo', (k * .2, .3, -.78)); m.box(.1, .09, .46, mt.lak, (0, 0, -.2), bev=.02); m.plate([(-.17, -.15), (.17, -.15), (.2, .1), (.12, .15), (-.12, .15), (-.2, .1)], .04, mt.prouzky, (0, -.03, -.44), (rad(18), 0, 0), bev=.012); pist(m, mt, (0, .14, -.02), (0, .07, -.36), .03)
    # lafeta
    m.bone('vez', 'telo', (0, .56, .02)); m.lathe([(.29, 0), (.29, .05), (.27, .06), (.27, .1), (.2, .1)], mt.tm_ocel, lprof=[(.29, 0), (.28, .1), (0, .1)], lseg=14, seg=44)
    m.mir(lambda k: m.plate([(-.2, 0), (.2, 0), (.13, .3), (.03, .36), (-.09, .33), (-.17, .14)], .05, mt.lak, (.17, .08, -.04), (0, -PI / 2, 0), bev=.014))
    # štít ze dvou lomených plátů
    m.mir(lambda k: m.plate([(.07, .02), (.36, .06), (.44, .24), (.4, .5), (.24, .58), (.07, .54)], .035, mt.tym, (0, .08, .2), (rad(-16), rad(16), 0), bev=.012))
    m.mir(lambda k: m.rivets([(.13 + i * .07, .12 + i * .012, .235 - i * .02) for i in range(4)] , .012, mt.tm_ocel)); m.mir(lambda k: m.plate([(0, 0), (.22, .02), (.22, .3), (0, .36)], .03, mt.tym, (.43, .18, .06), (0, rad(78), 0), bev=.01))
    m.box(.2, .16, .22, mt.tmavy, (.2, .2, -.24), bev=.02); m.box(.16, .2, .16, mt.lak, (-.22, .2, -.2), bev=.02); lampa(m, mt, (-.33, .66, .1), (0, 0, 0), .045)
    hadice(m, mt, [(.2, .28, -.28), (.24, .4, -.2), (.16, .36, -.05), (.1, .32, .0)], .016)
    m.bone('kanon', 'vez', (0, .33, .0)); m.cyl(.07, .07, .4, mt.tm_ocel, (-.2, 0, 0), (0, 0, -PI / 2), lseg=8); m.box(.2, .13, .56, mt.tmavy, (0, -.06, .06), bev=.02)
    m.mir(lambda k: m.cyl(.035, .035, .66, mt.lak, (.07, .115, -.16), (PI / 2, 0, 0), lseg=7)); m.mir(lambda k: m.cyl(.022, .022, .16, mt.chrom, (.07, .115, .5), (PI / 2, 0, 0), lseg=5))
    m.bone('hlaven', 'kanon', (0, .02, 0)); m.box(.19, .2, .2, mt.tm_ocel, (0, 0, -.32), bev=.03, lobev=.025); m.box(.12, .05, .08, mt.chrom, (.09, .0, -.4), lo=False)
    m.lathe([(.098, -.24), (.098, .1), (.086, .14), (.078, .5), (.07, .54), (.066, .92), (.074, .93), (.074, .97), (.1, 1.), (.1, 1.06), (.082, 1.07), (.082, 1.1), (.1, 1.11), (.1, 1.17), (.082, 1.18), (.05, 1.18), (.048, .9), (0, .9)], mt.ocel, (0, 0, 0), (PI / 2, 0, 0), lseg=12, seg=36, lprof=[(.098, -.24), (.09, .12), (.072, .54), (.066, .94), (.1, 1.), (.1, 1.17), (.05, 1.18), (.045, 1.02), (0, 1.02)])
    m.mir(lambda k: m.box(.03, .1, .055, mt.cerna, (.085, 0, 1.085), lo=False, bev=0)); m.box(.22, .05, .1, mt.tmavy, (0, .02, .2), lo=False)
    return m


def nohy(m, mt, w, hy, L1, L2, r, z0=0., tlap=(.13, .07, .26), lak_=None, stit=None):
    """Dvojice nohou strojní zbroje: stehno, holeň s botou. Kosti stehP, holP, stehL, holL."""
    a = lak_ or mt.lak; root = 'panev'
    for k, s in ((-1, 'P'), (1, 'L')):
        m.bone('steh' + s, root, (k * w, hy, z0))
        if s == 'P':
            m.ball(r * 1.15, mt.tm_ocel, seg=18, lseg=6); m.cyl(r * .95, r * .8, L1, mt.tmavy, (0, 0, 0), (PI, 0, 0), lseg=7); m.box(r * 2.3, L1 * .78, r * 2.2, stit or a, (0, -L1 * .46, r * .2), top=(.92, .9), bev=.02, lobev=.018); nyty(m, mt, (-r * .7, -L1 * .2, r * 1.36), (r * .7, -L1 * .2, r * 1.36), 3, .008); pist(m, mt, (0, -L1 * .15, -r * 1.25), (0, -L1 * .92, -r * 1.05), .018)
        m.bone('hol' + s, 'steh' + s, (0, -L1, 0))
        if s == 'P':
            m.cyl(r * 1.0, r * 1.0, r * 2.4, mt.tm_ocel, (-r * 1.2, 0, 0), (0, 0, -PI / 2), lseg=8); m.box(r * 2.5, L2 * .82, r * 2.4, a, (0, -L2 * .5, 0), top=(.86, .9), bev=.024, lobev=.02); m.box(r * 1.9, r * 1.7, r * .7, stit or a, (0, -r * .1, r * 1.2), top=(.7, .8), bev=.018); hadice(m, mt, [(r * 1.1, -L2 * .1, -r * .6), (r * 1.6, -L2 * .4, -r * 1.), (r * 1.1, -L2 * .75, -r * .8)], .013, lo=False)
            m.box(tlap[0], tlap[1], tlap[2], mt.tm_ocel, (0, -L2 - tlap[1] * .1, tlap[2] * .16), top=(.86, .82), sh=(0, -tlap[2] * .06), bev=.018, lobev=.015); m.box(tlap[0] * 1.06, tlap[1] * .4, tlap[2] * 1.05, mt.guma, (0, -L2 - tlap[1] * .45, tlap[2] * .16), bev=.008, lo=False); [m.box(tlap[0] * .94, .012, .02, mt.tmavy, (0, -L2 + tlap[1] * .42, tlap[2] * (.1 + i * .16)), lo=False, bev=.004) for i in range(3)]
    m.repeat('stehP', 'stehL', True); m.repeat('holP', 'holL', True); return m


def paze(m, mt, a, b, c, r=.05, lak_=None, ruk=True):
    """Paže z ramene a přes loket b do rukavice c."""
    a, b, c = Vector(a), Vector(b), Vector(c); q = lak_ or mt.lak
    for p, s, k in ((a, b, 1.), (b, c, .95)):
        d = s - p; L = d.length; Q = Vector((0, 1, 0)).rotation_difference(d.normalized()).to_matrix().to_4x4(); m.st.append(m.st[-1] @ T(p) @ Q); m.cyl(r * .8 * k, r * .72 * k, L, mt.tmavy, lseg=6); m.lathe([(r * 1.0 * k, L * .14), (r * 1.22 * k, L * .2), (r * 1.18 * k, L * .78), (r * .96 * k, L * .84)], q, lseg=7, seg=22); m.st.pop()
    m.ball(r * 1.05, mt.tm_ocel, b, seg=16, lseg=6)
    if ruk: m.box(r * 1.9, r * 1.6, r * 2.1, mt.guma, tuple(c), bev=.018, lobev=.014)
    return m


def nytar():
    """Nýtař: pěšák v nýtované zbroji, svářečská maska se štěrbinou, na zádech kompresor, v rukou dvouhlavňová nýtovačka."""
    m, mt = Model('nytar', 512), M(0); m.bone('panev', None, (0, .56, 0)); m.box(.25, .13, .19, mt.tmavy, (0, 0, 0), top=(1.05, 1), bev=.03, lobev=.02); m.plate([(-.09, .04), (.09, .04), (.075, -.2), (-.075, -.2)], .025, mt.tym, (0, 0, .115), (rad(-7), 0, 0)); m.mir(lambda k: m.plate([(-.07, .04), (.07, .04), (.06, -.13), (-.06, -.13)], .022, mt.lak, (k * .15, 0, .0), (0, k * PI / 2, rad(0))))
    m.box(.29, .05, .22, mt.guma, (0, .065, 0), bev=.012); m.box(.06, .05, .02, mt.mosaz, (0, .065, .118), bev=.006, lo=False); m.mir(lambda k: m.box(.07, .08, .05, mt.pisek, (k * .11, .04, -.12), bev=.012)); m.uvk = .9; nohy(m, mt, .105, -.03, .235, .245, .058); m.uvk = 1.
    m.bone('trup', 'panev', (0, .09, 0)); m.lathe([(.115, 0), (.125, .03), (.112, .05), (.128, .08), (.115, .1), (.13, .13)], mt.guma, lprof=[(.118, 0), (.128, .13)], lseg=8, seg=26)
    m.box(.35, .3, .26, mt.lak, (0, .25, .0), top=(1.08, .86), sh=(0, -.02), bev=.05, lobev=.045); m.box(.27, .2, .05, mt.tym, (0, .27, .135), (rad(-9), 0, 0), top=(1.08, 1), bev=.02, lobev=.016); mriz(m, mt, .12, .07, (0, .2, .165), (rad(-9), 0, 0), 4, svit=mt.vyhen)
    nyty(m, mt, (-.115, .345, .157), (.115, .345, .157), 6, .009); m.lathe([(.11, .38), (.13, .4), (.12, .43), (.095, .44)], mt.tm_ocel, lseg=9, seg=28, lprof=[(.125, .38), (.1, .44)])
    # kompresor a vzdušník na zádech
    m.scan('propane_tank', .34, (-.09, .1, -.22), (0, 0, 0), lo=90, sat=.2, val=.42); m.scan('propane_tank', .34, (.09, .1, -.22), (0, 1.2, 0), lo=90, sat=.2, val=.42); m.box(.3, .07, .1, mt.tmavy, (0, .2, -.17), bev=.015); m.box(.14, .1, .1, mt.pisek, (0, .43, -.17), bev=.016); vyfuk(m, mt, (.1, .4, -.2), .024, .16, (rad(-10), 0, 0), lseg=6); m.cyl(.02, .02, .03, mt.mosaz, (-.05, .48, -.17), lo=False)
    # ramenní pláty, levý s barvou
    m.ball(.13, mt.tym, (.215, .385, 0), (0, 0, rad(-24)), (1.0, .8, 1.12), y0=-.25, lseg=9); m.ball(.105, mt.lak, (-.205, .37, 0), (0, 0, rad(22)), (1.0, .8, 1.1), y0=-.25, lseg=8); m.mir(lambda k: m.tube([(k * .21 + math.sin(t) * .13 * k, .375 - math.cos(t) * 0. , math.cos(t) * .13) for t in np.linspace(0, PI, 7)], .012, mt.tm_ocel, seg=8, lo=False))
    m.bone('hlava', 'trup', (0, .45, .015)); m.st.append(m.st[-1] @ S(.84)); m.ball(.098, mt.lak, (0, .065, -.005), (0, 0, 0), (1, 1.12, 1.12), y0=-.75, lseg=10); m.plate([(-.075, -.05), (.075, -.05), (.088, .03), (.082, .105), (.0, .13), (-.082, .105), (-.088, .03)], .045, mt.tm_ocel, (0, .045, .092), (rad(-6), 0, 0), bev=.016, lobev=.014); m.box(.118, .019, .012, mt.vyhen, (0, .083, .118), (rad(-6), 0, 0), bev=.003); m.box(.135, .04, .02, mt.tmavy, (0, .083, .112), (rad(-6), 0, 0), lo=False, bev=.006)
    [m.cyl(.0055, .0055, .01, mt.cerna, (x, .02 + y * .016, .118), (PI / 2, 0, 0), seg=8, lo=False, bev=0) for x in (-.03, -.01, .01, .03) for y in (0, 1)]; m.box(.024, .03, .16, mt.tym, (0, .17, .0), bev=.008); lampa(m, mt, (.1, .13, .05), (0, .1, 0), .024, lseg=6); m.lathe([(.075, -.03), (.085, 0), (.075, .03)], mt.guma, lseg=8, seg=22); m.st.pop()
    # obě paže s nýtovačkou jsou jedna kost, míří a kope celá
    m.bone('ruce', 'trup', (0, .33, .0)); paze(m, mt, (-.22, .02, 0), (-.25, -.17, .1), (-.09, -.17, .24), .046); paze(m, mt, (.22, .02, 0), (.24, -.15, .16), (.07, -.12, .4), .046)
    with m.at((-.03, -.12, .3)):
        m.box(.085, .12, .3, mt.tmavy, (0, 0, 0), top=(.9, .94), bev=.018, lobev=.014); m.box(.07, .05, .16, mt.tym, (0, .078, -.02), bev=.012); m.lathe([(.05, 0), (.055, .02), (.055, .1), (.045, .12)], mt.pisek, (0, -.085, .02), (0, 0, 0), lseg=8, seg=24); m.box(.05, .09, .05, mt.guma, (0, -.09, -.11), (rad(16), 0, 0), bev=.012)
        for k in (-1, 1): m.lathe([(.024, 0), (.024, .05), (.019, .06), (.019, .17), (.026, .175), (.026, .24), (.014, .24), (.013, .2), (0, .2)], mt.ocel, (k * .024, .008, .15), (PI / 2, 0, 0), lseg=7, seg=22, lprof=[(.024, 0), (.019, .07), (.026, .18), (.026, .24), (0, .235)])
        m.cyl(.016, .016, .2, mt.chrom, (0, -.045, .14), (PI / 2, 0, 0), lseg=5); m.box(.016, .04, .02, mt.tmavy, (0, .12, .05), lo=False)
    hadice(m, mt, [(-.07, -.13, .18), (-.2, -.27, .1), (-.24, -.16, -.12), (-.13, .02, -.24)], .016, ln=6); m.pec = dict(ext=.03, aod=.4); return m


def topic():
    """Topič: ohnivzdorná zbroj, kotel s roštem na zádech, kulaté průzory, plamenomet na hadici."""
    m, mt = Model('topic', 512), M(0); m.bone('panev', None, (0, .56, 0)); m.box(.32, .15, .25, mt.tmavy, bev=.035, lobev=.025); m.plate([(-.13, .05), (.13, .05), (.12, -.26), (.0, -.3), (-.12, -.26)], .03, mt.tym, (0, 0, .15), (rad(-6), 0, 0)); m.uvk = .9; nohy(m, mt, .13, -.03, .23, .245, .072, tlap=(.17, .085, .31), stit=mt.kuze); m.uvk = 1.
    m.bone('trup', 'panev', (0, .08, 0)); m.lathe([(.16, 0), (.185, .05), (.2, .12), (.215, .22), (.21, .34), (.18, .42), (.12, .46), (0, .47)], mt.lak, lprof=[(.16, 0), (.205, .14), (.21, .34), (.15, .45), (0, .47)], lseg=11, seg=38); [m.tube([(math.sin(t) * R_, y, math.cos(t) * R_) for t in np.linspace(0, 2 * PI, 33)], .011, mt.tm_ocel, seg=8, lo=False) for y, R_ in ((.05, .19), (.2, .216), (.35, .21))]
    m.box(.22, .19, .06, mt.tym, (0, .22, .2), (rad(-4), 0, 0), bev=.022, lobev=.018); mriz(m, mt, .13, .09, (0, .215, .238), (rad(-4), 0, 0), 5, svit=mt.vyhen, sm=1)
    # kotel a palivo na zádech
    with m.at((0, .06, -.27)):
        m.lathe([(.12, 0), (.14, .02), (.14, .34), (.11, .4), (.05, .43)], mt.cerv, lprof=[(.13, 0), (.14, .33), (.06, .43), (0, .43)], lseg=10, seg=32); mriz(m, mt, .13, .12, (0, .13, -.137), (0, PI, 0), 5, svit=mt.vyhen); vyfuk(m, mt, (0, .4, 0), .045, .3, (rad(-8), 0, 0)); [m.tube([(math.sin(t) * .145, y, math.cos(t) * .145) for t in np.linspace(0, 2 * PI, 25)], .009, mt.tm_ocel, seg=8, lo=False) for y in (.05, .3)]
    m.mir(lambda k: m.lathe([(.03, 0), (.062, .02), (.065, .06), (.065, .24), (.055, .29), (.02, .31)], mt.pisek, (k * .2, .12, -.2), (0, 0, rad(-6 * k)), lprof=[(.05, 0), (.065, .05), (.065, .25), (.02, .31)], lseg=8, seg=26)); m.mir(lambda k: m.cyl(.015, .015, .05, mt.mosaz, (k * .19, .43, -.2), lo=False)); hadice(m, mt, [(-.19, .44, -.2), (-.12, .5, -.24), (-.05, .4, -.2)], .013, lo=False)
    m.ball(.15, mt.tym, (.27, .37, 0), (0, 0, rad(-26)), (.95, .78, 1.05), y0=-.25, lseg=9); m.ball(.15, mt.tmavy, (-.27, .37, 0), (0, 0, rad(26)), (.95, .78, 1.05), y0=-.25, lseg=9)
    m.bone('hlava', 'trup', (0, .45, .03)); m.ball(.098, mt.kuze, (0, .055, -.012), (0, 0, 0), (1.02, 1.12, 1.16), y0=-.75, lseg=10); m.lathe([(.1, -.05), (.125, -.03), (.118, .01)], mt.kuze, lseg=10, seg=30); m.box(.03, .035, .19, mt.tm_ocel, (0, .16, -.01), (rad(4), 0, 0), bev=.008)
    m.plate([(-.075, -.03), (-.05, -.075), (.05, -.075), (.075, -.03), (.08, .045), (.05, .085), (-.05, .085), (-.08, .045)], .05, mt.tmavy, (0, .062, .082), (rad(-4), 0, 0), bev=.016, lobev=.014)
    for k in (-1, 1): m.lathe([(.027, 0), (.028, .02), (.021, .022), (.02, .012), (0, .012)], mt.tm_ocel, (k * .036, .085, .104), (PI / 2, k * .2, 0), lseg=8, seg=22, lprof=[(.028, 0), (.026, .02), (0, .018)]); m.cyl(.019, .019, .004, mt.pisvit, (k * .0405, .085, .122), (PI / 2, k * .2, 0), lseg=8, seg=20, bev=0)
    m.lathe([(.032, 0), (.04, .02), (.04, .07), (.03, .08), (0, .08)], mt.lit, (0, .012, .095), (PI / 2 + .3, 0, 0), lseg=8, seg=22); m.mir(lambda k: m.lathe([(.026, 0), (.03, .01), (.03, .05), (.02, .055), (0, .055)], mt.pisek, (k * .05, .015, .09), (PI / 2 + .2, k * .7, 0), lseg=7, seg=20)); hadice(m, mt, [(0, -.03, .16), (.09, -.1, .17), (.17, -.12, .02), (.15, -.1, -.16)], .02, ln=5)
    m.bone('ruce', 'trup', (0, .33, 0)); paze(m, mt, (-.27, .02, 0), (-.32, -.17, .08), (-.17, -.24, .24), .06, mt.kuze); paze(m, mt, (.27, .02, 0), (.3, -.18, .14), (.04, -.2, .38), .06, mt.kuze)
    with m.at((-.1, -.2, .3)):
        m.lathe([(.05, -.12), (.055, -.1), (.055, .1), (.045, .14)], mt.tmavy, (0, 0, 0), (PI / 2, 0, 0), lseg=9, seg=28); m.cyl(.03, .03, .34, mt.ocel, (0, 0, .12), (PI / 2, 0, 0), lseg=7); m.cyl(.014, .014, .38, mt.mosaz, (0, .05, .05), (PI / 2, 0, 0), lseg=4)
        m.lathe([(.035, 0), (.06, .03), (.068, .13), (.06, .14), (.05, .05), (0, .04)], mt.rez, (0, 0, .42), (PI / 2, 0, 0), lprof=[(.035, 0), (.062, .04), (.066, .135), (.048, .06), (0, .05)], lseg=9, seg=28); [m.cyl(.007, .007, .012, mt.cerna, (math.sin(q) * .064, math.cos(q) * .064, .51), (0, 0, -q), lo=False, bev=0, seg=8) for q in np.linspace(0, 2 * PI, 9)[:-1]]; m.cyl(.008, .008, .02, mt.vyhen, (0, .068, .5), (PI / 2, 0, 0), lseg=5, bev=0); m.box(.05, .11, .05, mt.guma, (0, -.07, -.05), bev=.012)
    hadice(m, mt, [(-.1, -.2, .17), (-.3, -.38, .02), (-.36, -.2, -.2), (-.12, -.08, -.32)], .021, ln=7); m.pec = dict(ext=.03, aod=.45); return m


def kovar():
    """Kovář: kráčející bagr. Vlevo kabina s obsluhou, vpravo motor, sbíječka, drapák a vzadu korba na rudu."""
    m, mt = Model('kovar', 512), M(.6); m.bone('panev', None, (0, .45, 0)); m.box(.26, .11, .22, mt.tm_ocel, bev=.03, lobev=.022); m.cyl(.12, .12, .07, mt.tmavy, (0, .03, 0), lseg=11); m.uvk = .85; nohy(m, mt, .155, 0, .19, .205, .052, tlap=(.17, .07, .3), stit=mt.pisek); m.uvk = 1.
    m.bone('trup', 'panev', (0, .1, 0)); m.box(.5, .07, .42, mt.tmavy, (0, .035, -.02), bev=.02, lobev=.016); m.box(.48, .03, .05, mt.prouzky, (0, .035, .2), bev=.008)
    # kabina
    with m.at((.115, .07, .05)):
        m.box(.23, .3, .28, mt.tym, (0, .15, 0), top=(.94, .8), sh=(0, -.03), bev=.026, lobev=.022); m.box(.18, .15, .01, mt.sklo, (0, .19, .122), (rad(-12), 0, 0), bev=0); m.box(.01, .14, .15, mt.sklo, (.113, .19, .0), (0, 0, rad(1.5)), bev=0); m.box(.26, .024, .27, mt.pisek, (0, .312, -.02), bev=.01)
        [m.box(.012, .17, .018, mt.tmavy, (x, .19, .128), (rad(-12), 0, 0), lo=False, bev=.003) for x in (-.09, 0, .09)]; m.box(.2, .014, .02, mt.tmavy, (0, .11, .142), (rad(-12), 0, 0), lo=False, bev=.003); m.mir(lambda k: m.box(.014, .17, .02, mt.tmavy, (.114, .19, k * .078), lo=False, bev=.003)); m.tube([(.125, .06, .1), (.14, .1, .1), (.14, .24, .06), (.125, .27, .05)], .007, mt.tm_ocel, n=12, lo=False)
        lampa(m, mt, (-.06, .345, .08), (.1, 0, 0), .024, lseg=6); m.box(.05, .04, .05, mt.tmavy, (.06, .34, -.06), bev=.01, lo=False)
    # motor
    with m.at((-.13, .07, 0)):
        m.box(.21, .2, .34, mt.pisek, (0, .1, -.02), top=(.92, .94), bev=.03, lobev=.024); mriz(m, mt, .15, .11, (-.02, .1, .155), (0, 0, 0), 6); mriz(m, mt, .2, .1, (-.106, .1, -.03), (0, -PI / 2, 0), 7, svit=mt.pisvit); m.lathe([(.05, 0), (.06, .02), (.06, .2), (.045, .22)], mt.rez, (0, .235, -.13), (PI / 2, 0, 0), lseg=9, seg=28); vyfuk(m, mt, (-.03, .19, -.1), .027, .24, (rad(-6), 0, 0), lseg=7)
        with m.at((.02, .2, .05)): m.greeble(.15, .16, [mt.tmavy, mt.tm_ocel, mt.mosaz], 9, .035, 4)
    m.box(.1, .18, .3, mt.tmavy, (-.0, .16, -.03), bev=.015); hadice(m, mt, [(-.05, .27, .12), (-.02, .33, .0), (.0, .27, -.14)], .013, lo=False)
    # korba na rudu
    with m.at((0, .1, -.2), (rad(-8), 0, 0)):
        m.plate([(-.19, 0), (.19, 0), (.235, .22), (-.235, .22)], .02, mt.vlnity, (0, 0, -.22), (rad(-12), 0, 0)); m.mir(lambda k: m.plate([(0, 0), (.2, 0), (.24, .22), (0, .2)], .018, mt.vlnity, (k * .21, 0, 0), (0, rad(-90) if k < 0 else rad(-90), 0))); m.box(.42, .02, .22, mt.tmavy, (0, 0, -.11), bev=.006); m.tube([(-.23, .21, .02), (-.24, .22, -.27), (.24, .22, -.27), (.23, .21, .02)], .013, mt.tm_ocel, seg=8, lseg=4)
    m.bone('naklad', 'trup', (0, .22, -.32)); m.scan('rock_07', .4, (0, -.07, 0), (0, .4, 0), (1, .6, .62), lo=120, tint=(.62, .42, .33), sat=.5, val=.5)
    # hydraulická sbíječka (pravá)
    m.bone('ramP', 'trup', (-.28, .17, .06)); m.cyl(.06, .06, .11, mt.tm_ocel, (-.055, 0, 0), (0, 0, -PI / 2), lseg=9); m.box(.075, .24, .09, mt.pisek, (0, -.09, .02), (rad(-14), 0, 0), top=(1, 1.3), bev=.02, lobev=.016); pist(m, mt, (-.052, .0, -.06), (-.052, -.17, .03), .017)
    m.bone('predP', 'ramP', (0, -.2, .05)); m.cyl(.048, .048, .11, mt.tm_ocel, (-.055, 0, 0), (0, 0, -PI / 2), lseg=8); m.box(.09, .1, .3, mt.tmavy, (0, 0, .13), bev=.02, lobev=.016); m.mir(lambda k: m.box(.012, .11, .28, mt.tym, (k * .05, 0, .13), bev=.005)); m.mir(lambda k: m.cyl(.012, .012, .2, mt.chrom, (k * .03, .06, .08), (PI / 2, 0, 0), lseg=4)); m.box(.1, .11, .03, mt.prouzky, (0, 0, .26), bev=.006, lo=False)
    m.bone('buchar', 'predP', (0, 0, .28)); m.lathe([(.034, -.06), (.034, .14), (.03, .16), (.006, .25), (0, .25)], mt.ocel, (0, 0, 0), (PI / 2, 0, 0), lseg=7, seg=22, lprof=[(.034, -.02), (.032, .15), (0, .25)])
    # drapák (levý)
    m.bone('ramL', 'trup', (.28, .15, .08)); m.cyl(.055, .055, .1, mt.tm_ocel, (-.05, 0, 0), (0, 0, -PI / 2), lseg=9); m.box(.07, .22, .08, mt.pisek, (0, -.08, .02), (rad(-14), 0, 0), top=(1, 1.3), bev=.018, lobev=.014); pist(m, mt, (.05, .0, -.055), (.05, -.16, .03), .015)
    m.bone('predL', 'ramL', (0, -.19, .05)); m.cyl(.042, .042, .1, mt.tm_ocel, (-.05, 0, 0), (0, 0, -PI / 2), lseg=8); m.box(.07, .075, .2, mt.lak, (0, 0, .1), bev=.016, lobev=.013); m.lathe([(.04, 0), (.05, .02), (.05, .05), (.03, .06)], mt.tm_ocel, (0, 0, .19), (PI / 2, 0, 0), lseg=8, seg=24)
    for i in range(3):
        with m.at((0, 0, .22), (0, 0, i * 2 * PI / 3 + .5)): m.plate([(0, 0), (.05, .02), (.085, .1), (.045, .19), (.022, .185), (.05, .1), (.025, .05), (0, .04)], .034, mt.tm_ocel, (0, .02, 0), (PI / 2, 0, PI / 2), bev=.01)
    hadice(m, mt, [(.02, .03, -.02), (.0, .09, -.1), (-.06, .08, -.14)], .012, lo=False); m.pec = dict(ext=.03, aod=.4); return m


MODELY = dict(houfnice=houfnice, nytar=nytar, topic=topic, kovar=kovar)


def beran():
    """Beran: obrněný buldozer s beranidlem na pístech, šest ocelových kol, kabina vzadu, výfuky po bocích."""
    m, mt = Model('beran', 640), M(); m.bone('telo'); R_ = .27
    m.plate([(-.95, .3), (-1.0, .62), (-.86, .74), (.3, .74), (.62, .58), (.66, .34), (.5, .22), (-.8, .22)], .62, mt.lak, (0, 0, 0), (0, -PI / 2, 0), bev=.04, lobev=.03)
    for k in (1, -1):
        m.plate([(-.98, .5), (-.98, .7), (.44, .7), (.62, .5), (.5, .46), (-.9, .46)], .14, mt.tym, (k * .41, 0, 0), (0, -PI / 2, 0), bev=.025, lobev=.02)
        for z in (-.66, -.06, .5): m.plate([(-.24, .1), (-.17, .25), (.17, .25), (.24, .1), (.2, .1), (.13, .2), (-.13, .2), (-.2, .1)], .04, mt.tmavy, (k * .5, .27, z - .03), (0, -PI / 2, 0), bev=.008)
        nyty(m, mt, (k * .47, .71, -.9), (k * .47, .71, .38), 16, .013); nyty(m, mt, (k * .35, .71, -.9), (k * .35, .71, .38), 16, .013)
        for i, z in enumerate((-.52, -.28, -.04)): vyfuk(m, mt, (k * .3, .66, z), .042, .26 + i * .02, (rad(-16), 0, rad(-22 * k)), klapka=False, lseg=7)
        m.tube([(k * .3, .7, -.6), (k * .3, .7, .05)], .05, mt.rez, seg=16, lseg=6); lampa(m, mt, (k * .24, .69, .52), (.1, 0, 0), .05); hadice(m, mt, [(k * .1, .72, .3), (k * .16, .78, .44), (k * .2, .62, .6), (k * .2, .48, .7)], .022, ln=5)
    # kotel uprostřed, kabina vzadu
    m.lathe([(.17, -.5), (.2, -.46), (.2, .1), (.17, .16), (.08, .19), (0, .19)], mt.tmavy, (0, .74, .02), (PI / 2, 0, 0), lprof=[(.2, -.5), (.2, .1), (.1, .19), (0, .19)], lseg=12, seg=40); [m.tube([(math.cos(t) * .206, .74 + math.sin(t) * .206, z) for t in np.linspace(-.2, PI + .2, 21)], .014, mt.tm_ocel, seg=8, lo=False) for z in (-.38, -.16, .08)]
    m.box(.5, .3, .32, mt.tym, (0, .86, -.72), top=(.86, .8), sh=(0, -.02), bev=.04, lobev=.032); m.box(.36, .06, .02, mt.sklo, (0, .92, -.565), (rad(-6), 0, 0), bev=0); [m.box(.014, .075, .02, mt.tm_ocel, (x, .92, -.555), (rad(-6), 0, 0), lo=False, bev=0) for x in (-.09, 0, .09)]; m.box(.42, .03, .06, mt.lak, (0, .975, -.555), (rad(14), 0, 0), bev=.008); m.mir(lambda k: m.box(.02, .06, .14, mt.sklo, (k * .235, .92, -.71), (0, 0, k * .09), bev=0)); m.cyl(.07, .07, .03, mt.tm_ocel, (.08, 1.01, -.74), lseg=8); m.tube([(-.16, 1.0, -.82), (-.16, 1.34, -.86)], .006, mt.tmavy, seg=6, lseg=3)
    mriz(m, mt, .4, .2, (0, .52, -.985), (rad(-8), PI, 0), 7); m.box(.5, .07, .07, mt.prouzky, (0, .3, -1.0), bev=.012); m.scan('barrel_03', .26, (.17, .74, -.95), (0, 0, 0), lo=60, sat=.4, val=.5); m.text('07', .15, mt.pisek, (.485, .6, -.62), (0, PI / 2, 0))
    # beranidlo
    m.bone('beran', 'telo', (0, .42, .62)); m.mir(lambda k: m.cyl(.05, .05, .5, mt.chrom, (k * .19, 0, -.34), (PI / 2, 0, 0), lseg=7)); m.mir(lambda k: m.cyl(.075, .075, .12, mt.tmavy, (k * .19, 0, .06), (PI / 2, 0, 0), lseg=8)); m.box(.54, .3, .12, mt.tmavy, (0, 0, .16), bev=.03)
    m.plate([(-.17, -.26), (.13, -.26), (.26, -.14), (.15, .02), (.2, .16), (.04, .27), (-.17, .24)], .98, mt.tm_ocel, (0, 0, .36), (0, -PI / 2, 0), bev=.035, lobev=.03); m.mir(lambda k: m.plate([(-.2, -.28), (.17, -.28), (.31, -.14), (.2, .02), (.25, .18), (.06, .3), (-.2, .26)], .07, mt.prouzky, (k * .5, 0, .36), (0, -PI / 2, 0), bev=.018))
    for x in (-.36, -.18, 0, .18, .36): m.lathe([(.05, 0), (.045, .03), (.0, .15)], mt.ocel, (x, -.13, .6), (PI / 2 + .1, 0, 0), lseg=6, seg=18); m.cyl(.035, .035, .03, mt.tm_ocel, (x, .15, .54), (PI / 2 - .3, 0, 0), lo=False, seg=6)
    for i, z in enumerate((-.66, -.06, .5)):
        m.bone(f'k{i}', 'telo', (.46, R_, z - .03))
        if i == 0: kolo(m, mt, R_, .2, (0, 0, 0), 1, 2, lseg=16); [m.box(.05, .21, .03, mt.tm_ocel, (0, math.cos(q) * R_, math.sin(q) * R_), (q, 0, PI / 2), lo=False, bev=.006) for q in np.linspace(0, 2 * PI, 21)[:-1]]
        else: m.repeat('k0', f'k{i}')
    for i, z in enumerate((-.66, -.06, .5)): m.bone(f'l{i}', 'telo', (-.46, R_, z - .03)); m.repeat('k0', f'l{i}', True)
    m.pec = dict(ext=.05, aod=.6); return m


def magnet():
    """Magnet: kolový vyprošťovací jeřáb s měděnou cívkou na ramenu, agregát a kabely, opravářské rameno."""
    m, mt = Model('magnet', 640), M(); m.bone('telo'); R_ = .2
    m.plate([(-.74, .24), (-.78, .4), (-.7, .46), (.3, .46), (.74, .42), (.76, .28), (.66, .2), (-.66, .2)], .5, mt.lak, (0, 0, 0), (0, -PI / 2, 0), bev=.03, lobev=.022); m.box(.86, .03, 1.42, mt.tmavy, (0, .47, -.02), bev=.01)
    # kabina vpředu
    m.box(.5, .3, .32, mt.tym, (0, .62, .54), top=(.9, .7), sh=(0, -.04), bev=.035, lobev=.028); m.box(.4, .13, .012, mt.sklo, (0, .67, .665), (rad(-17), 0, 0), bev=0); [m.box(.014, .15, .02, mt.tmavy, (x, .67, .67), (rad(-17), 0, 0), lo=False, bev=.003) for x in (-.2, 0, .2)]; m.mir(lambda k: m.box(.012, .12, .15, mt.sklo, (k * .238, .67, .52), (0, 0, k * .09), bev=0)); m.mir(lambda k: lampa(m, mt, (k * .2, .45, .77), (0, 0, 0), .045)); m.box(.62, .07, .06, mt.prouzky, (0, .32, .78), bev=.012); m.cyl(.03, .035, .05, mt.cervena, (.12, .77, .46), lseg=7)
    # agregát, skříně, cívky na korbě
    m.scan('portable_generator', .46, (-.18, .485, -.52), (0, PI / 2, 0), lo=220, sat=.5, val=.55); m.scan('utility_box_02', .3, (.26, .485, -.6), (0, PI, 0), lo=70, sat=.3, val=.6)
    for i, x in enumerate((.17, .33)): m.lathe([(.075, 0), (.075, .02), (.055, .025), (.055, .13), (.075, .135), (.075, .155)], mt.tm_ocel, (x, .485, -.28), lseg=8, seg=24); m.lathe([(.068, .027), (.068, .128)], mt.mosaz, (x, .485, -.28), lseg=8, seg=30); m.cyl(.02, .02, .05, mt.pisvit, (x, .64, -.28), lseg=5)
    for k in (1, -1):
        m.box(.1, .05, 1.36, mt.tym, (k * .4, .47, -.02), bev=.014); nyty(m, mt, (k * .4, .497, -.6), (k * .4, .497, .55), 12, .012)
        for z in (-.5, 0, .5): m.plate([(-.24, .08), (-.17, .22), (.17, .22), (.24, .08), (.2, .08), (.14, .18), (-.14, .18), (-.2, .08)], .18, mt.tmavy, (k * .4, .22, z), (0, -PI / 2, 0), bev=.01)
        with m.at((k * .31, .3, -.05), (0, 0, -k * PI / 2)): m.greeble(.16, .5, [mt.tmavy, mt.tm_ocel], 7, .04, 5)
    # otoč a rameno
    m.bone('vez', 'telo', (0, .48, .04)); m.lathe([(.2, 0), (.2, .05), (.17, .06), (.15, .16)], mt.tm_ocel, lseg=12, seg=40); m.mir(lambda k: m.plate([(-.14, 0), (.14, 0), (.06, .3), (-.06, .3)], .045, mt.pisek, (k * .1, .1, 0), (0, -PI / 2, 0), bev=.012)); m.box(.16, .14, .2, mt.tmavy, (0, .16, -.17), bev=.02); m.cyl(.05, .05, .2, mt.mosaz, (-.1, .3, -.16), (0, 0, -PI / 2), lseg=8); hadice(m, mt, [(.04, .2, -.24), (.02, .12, -.38), (-.1, .03, -.46)], .02, ln=5)
    m.bone('ramen', 'vez', (0, .36, 0)); m.cyl(.045, .045, .28, mt.tm_ocel, (-.14, 0, 0), (0, 0, -PI / 2), lseg=8); m.plate([(-.1, -.05), (-.1, .06), (.5, .07), (.86, .035), (.86, -.03), (.5, -.05)], .1, mt.pisek, (0, 0, 0), (0, -PI / 2, 0), bev=.018, lobev=.014); [m.plate([(-.07, 0), (.07, 0), (0, .05)], .106, mt.tmavy, (0, -.02, z), (0, -PI / 2, 0), lo=False, bev=.004) for z in (.1, .28, .46, .64)]; m.box(.105, .03, .4, mt.tym, (0, .065, .28), (rad(-1), 0, 0), bev=.008); pist(m, mt, (0, -.16, -.02), (0, -.04, .42), .035); hadice(m, mt, [(.04, .06, -.05), (.05, .1, .3), (.04, .06, .75)], .014, ln=5); lampa(m, mt, (0, -.07, .56), (.6, 0, 0), .03, lseg=6)
    # elektromagnet
    m.bone('disk', 'ramen', (0, 0, .85)); m.cyl(.035, .035, .16, mt.tm_ocel, (-.08, 0, 0), (0, 0, -PI / 2), lseg=7); m.cyl(.014, .014, .14, mt.chrom, (0, -.14, 0), lseg=5)
    m.lathe([(.04, -.12), (.1, -.14), (.2, -.17), (.25, -.18), (.25, -.21), (.235, -.215), (.235, -.27), (.25, -.275), (.25, -.31), (.2, -.31), (.2, -.29), (.09, -.29), (.09, -.31), (0, -.31)], mt.tm_ocel, lprof=[(.04, -.12), (.25, -.18), (.25, -.31), (0, -.31)], lseg=14, seg=44); m.lathe([(.241, -.268), (.241, -.217)], mt.mosaz, lseg=14, seg=60, lo=False); [m.box(.02, .1, .02, mt.prouzky, (math.sin(q) * .245, -.245, math.cos(q) * .245), (0, q, 0), bev=.004, lo=False) for q in np.linspace(0, 2 * PI, 7)[:-1]]; m.lathe([(.14, -.312), (.18, -.312)], mt.pisvit, lseg=12, seg=40, bev=0)
    [m.tube([(0, -.03, 0), (math.sin(q) * .17, -.165, math.cos(q) * .17)], .009, mt.chrom, seg=6, lseg=3) for q in (0.5, 2.6, 4.7)]
    for i, z in enumerate((-.5, 0, .5)):
        m.bone(f'k{i}', 'telo', (.4, R_, z))
        if i == 0: m.lathe([(.09, .1), (.15, .1), (.19, .085), (.2, .05), (.2, -.05), (.19, -.085), (.15, -.1), (.09, -.1)], mt.guma, (0, 0, 0), (0, 0, -PI / 2), lprof=[(.1, .1), (.18, .095), (.2, .05), (.2, -.05), (.18, -.095)], lseg=14, seg=44); kolo(m, mt, .115, .17, (.012, 0, 0), 1, 0, lseg=9); [m.box(.03, .2, .028, mt.guma, (0, math.cos(q) * .197, math.sin(q) * .197), (q, 0, PI / 2 + (.25 if j % 2 else -.25)), lo=False, bev=.004) for j, q in enumerate(np.linspace(0, 2 * PI, 23)[:-1])]
        else: m.repeat('k0', f'k{i}')
    for i, z in enumerate((-.5, 0, .5)): m.bone(f'l{i}', 'telo', (-.4, R_, z)); m.repeat('k0', f'l{i}', True)
    m.pec = dict(ext=.045, aod=.55); return m


MODELY.update(beran=beran, magnet=magnet)


def vzducholod():
    """Vzducholoď: pancéřovaný trup z plátů na žebrech, čtyři motorové gondoly, pumovnice a kabina pod břichem."""
    m, mt = Model('vzducholod', 1024, zem=False), M(1.15); m.bone('telo'); L = 1.62
    prof = lambda u: .56 * (max(0., 1 - abs(u) ** 2.35)) ** .62 * (1 - .12 * u)            # u −1 záď … 1 příď
    P = [(prof(u), u * L) for u in np.linspace(-.985, .985, 25)]; Q = [(prof(u), u * L) for u in (-.985, -.86, -.62, -.3, 0, .3, .62, .84, .95, .985)]
    with m.at((0, .32, 0), (PI / 2, 0, 0)):
        zeb = lambda a, r, y: (r * (1 + .012 * max(0, math.cos(a * 8)) ** 12), y)
        with m.at(k=(1, 1, .84)):
            m.lathe(P, mt.lak, lprof=Q, seg=96, lseg=14, fn=zeb, smooth=60); [m.lathe([(prof(u) + .004, u * L - .018), (prof(u) + .016, u * L - .012), (prof(u) + .016, u * L + .012), (prof(u) + .004, u * L + .018)], mt.tm_ocel, seg=80, lo=False) for u in (-.8, -.6, -.4, -.2, 0, .2, .4, .6, .8)]
            [m.rivets([(math.sin(t) * (prof(u) + .012), u * L, math.cos(t) * (prof(u) + .012))], .011, mt.tm_ocel) for u in (-.6, -.2, .2, .6) for t in np.linspace(0, 2 * PI, 41)[:-1]]
            m.lathe([(0, L * 1.02), (.1, L * 1.0), (.2, L * .955), (.27, L * .9), (.275, L * .885)], mt.tm_ocel, lprof=[(0, L * 1.02), (.14, L * .985), (.275, L * .89)], lseg=12, seg=48); m.lathe([(.0, L * 1.1), (.03, L * 1.08), (.035, L * 1.0)], mt.ocel, lseg=6, seg=16)
    # barevné pásy, hřbetní lávka
    for u0, u1 in ((.42, .6), (-.52, -.36)):
        with m.at((0, .32, 0), (PI / 2, 0, 0), (1, 1, .84)): m.lathe([(prof(u) + .007, u * L) for u in np.linspace(u0, u1, 5)], mt.tym, lprof=[(prof(u0) + .007, u0 * L), (prof(u1) + .007, u1 * L)], seg=80, lseg=14)
    top = lambda z: .32 + prof(z / L) * .84
    m.box(.15, .03, 1.7, mt.tmavy, (0, top(0) + .005, -.1), bev=.008); zabradli(m, mt, [(-.075, top(0) + .01, z) for z in (-.9, -.5, -.1, .3, .7)], .07, .005, lo=False); zabradli(m, mt, [(.075, top(0) + .01, z) for z in (-.9, -.5, -.1, .3, .7)], .07, .005, lo=False)
    for z in (-.55, .1, .55): m.lathe([(.07, 0), (.08, .02), (.08, .05), (.05, .07), (0, .075)], mt.tm_ocel, (0, top(z) + .0, z), lseg=9, seg=28)
    # ocasní plochy
    for a in (0, PI / 2, PI, -PI / 2):
        with m.at((0, .32, 0), (0, 0, a)): m.plate([(-1.42, .12), (-1.72, .3), (-1.78, .58), (-1.5, .62), (-1.12, .4), (-.98, .3)], .035, mt.tym if a in (0, PI) else mt.lak, (0, 0, 0), (0, -PI / 2, 0), bev=.012, lobev=.0); m.plate([(-1.76, .3), (-1.88, .32), (-1.92, .56), (-1.8, .57)], .026, mt.tm_ocel, (0, 0, 0), (0, -PI / 2, 0), bev=.008); m.tube([(0, .33, -1.18), (0, .58, -1.62)], .012, mt.tm_ocel, seg=8, lo=False)
    # gondola s kabinou a pumovnicí
    m.box(.36, .2, 1.3, mt.tmavy, (0, -.19, .05), top=(1.12, 1.04), bev=.04, lobev=.03); m.box(.34, .22, .36, mt.lak, (0, -.22, .72), top=(1.05, 1.05), sh=(0, .05), bev=.05, lobev=.04); m.box(.3, .1, .012, mt.sklo, (0, -.19, .925), (rad(-12), 0, 0), bev=0); m.mir(lambda k: m.box(.012, .09, .22, mt.sklo, (k * .176, -.19, .72), bev=0)); [m.box(.012, .12, .02, mt.tm_ocel, (x, -.19, .935), (rad(-12), 0, 0), lo=False, bev=.003) for x in (-.075, 0, .075)]
    m.mir(lambda k: mriz(m, mt, .8, .1, (k * .195, -.17, .0), (0, k * PI / 2, 0), 9, sm=1)); m.box(.24, .03, .9, mt.prouzky, (0, -.3, .0), bev=.008); [m.lathe([(0, 0), (.04, .02), (.055, .07), (.055, .2), (.03, .26), (.05, .3), (0, .3)], mt.rez, (x, -.32, z), (PI, 0, 0), lprof=[(0, 0), (.055, .08), (.055, .2), (.02, .3)], lseg=7, seg=20) for z in (-.3, 0, .3) for x in (-.07, .07)]
    m.mir(lambda k: m.tube([(k * .15, -.1, .5), (k * .22, .0, .5)], .014, mt.tm_ocel, seg=6, lseg=3)); lampa(m, mt, (0, -.36, .74), (.7, 0, 0), .055)
    # motorové gondoly
    for i, (x, z) in enumerate(((.64, .5), (.6, -.62))):
        for k in (1, -1):
            m.bone(f'mot{i}{"L" if k > 0 else "P"}', 'telo', (k * x, .1, z))
            if k > 0 and i == 0:
                m.lathe([(.05, -.3), (.1, -.24), (.13, -.1), (.135, .08), (.115, .18), (.12, .2), (.1, .22), (0, .22)], mt.lak, (0, 0, 0), (PI / 2, 0, 0), lprof=[(.05, -.3), (.13, -.08), (.13, .1), (.11, .21), (0, .22)], lseg=10, seg=32); m.tube([(math.sin(q) * .11, math.cos(q) * .11, .21) for q in np.linspace(0, 2 * PI, 25)], .014, mt.mosaz, seg=8, lo=False); [m.box(.03, .05, .1, mt.tmavy, (math.sin(q) * .125, math.cos(q) * .125, .1), (0, 0, -q), lo=False, bev=.006) for q in np.linspace(0, 2 * PI, 8)[:-1]]
                m.box(.36, .035, .16, mt.tm_ocel, (-.24, .07, -.02), (0, 0, rad(-18)), bev=.012); m.tube([(0, -.05, .06), (-.3, .1, .06)], .013, mt.tm_ocel, seg=8, lseg=3); vyfuk(m, mt, (.06, .1, -.1), .022, .1, (rad(-50), 0, 0), klapka=False, lseg=5); m.box(.012, .1, .2, mt.tym, (.13, .0, -.02), bev=.004)
            else: m.repeat('mot0L', m.bones[m.cur]['n'], k < 0)
    for i, (x, z) in enumerate(((.64, .5), (.6, -.62))):
        for k in (1, -1):
            m.bone(f'vrt{i}{"L" if k > 0 else "P"}', f'mot{i}{"L" if k > 0 else "P"}', (0, 0, -.32))
            if k > 0 and i == 0: m.lathe([(.05, .03), (.05, -.02), (.0, -.08)], mt.ocel, (0, 0, 0), (PI / 2, 0, 0), lseg=7, seg=20); [m.plate([(-.03, 0), (.035, 0), (.05, .16), (.03, .3), (-.02, .3), (-.035, .14)], .014, mt.tm_ocel, (0, 0, 0), (0, .45, q), bev=.004) for q in (0, 2 * PI / 3, 4 * PI / 3)]
            else: m.repeat('vrt0L', m.bones[m.cur]['n'], k < 0)
    m.pec = dict(ext=.05, aod=.6); return m


def vyhen():
    """Výheň: kráčející vysoká pec na čtyřech hydraulických nohách, lávová pánev na rameni, komíny a potrubí kolem pláště."""
    m, mt = Model('vyhen', 1024), M(1.1); m.bone('telo', None, (0, 1.35, 0))
    m.lathe([(.35, -.3), (.62, -.22), (.7, -.05), (.7, .05), (.64, .12), (.66, .5), (.6, .9), (.5, 1.25), (.42, 1.42), (.46, 1.44), (.46, 1.54), (.36, 1.58), (.33, 1.72)], mt.lak, lprof=[(.35, -.3), (.66, -.18), (.7, .02), (.64, .14), (.62, .8), (.43, 1.4), (.46, 1.5), (.33, 1.72)], lseg=16, seg=64)
    for y, r in ((.2, .665), (.42, .668), (.66, .642), (.9, .61), (1.1, .56), (1.3, .485)): m.tube([(math.sin(t) * r, y, math.cos(t) * r) for t in np.linspace(0, 2 * PI, 49)], .022, mt.tm_ocel, seg=8, lo=False); [m.rivets([(math.sin(t) * (r + .012), y + .045, math.cos(t) * (r + .012))], .013, mt.tm_ocel) for t in np.linspace(0, 2 * PI, 37)[:-1]]
    # prstencové potrubí s výfučnami
    m.tube([(math.sin(t) * .86, .16, math.cos(t) * .86) for t in np.linspace(0, 2 * PI, 41)], .075, mt.rez, seg=16, lseg=6, n=0, lo=False); m._obj(g_tube([(math.sin(t) * .86, .16, math.cos(t) * .86) for t in np.linspace(0, 2 * PI, 15)], .075, 6, False), mt.rez, True, 0., 70)
    for t in np.linspace(0, 2 * PI, 11)[:-1] + .15: m.tube([(math.sin(t) * .86, .13, math.cos(t) * .86), (math.sin(t) * .84, .0, math.cos(t) * .84), (math.sin(t) * .7, -.04, math.cos(t) * .7)], .026, mt.tmavy, n=10, seg=8, lo=False); m.cyl(.04, .04, .05, mt.vyhen, (math.sin(t) * .69, -.04, math.cos(t) * .69), (PI / 2, t, 0), lo=False, bev=0)
    # odpichový otvor a žhavé škvíry
    m.box(.44, .4, .14, mt.tmavy, (0, .3, .62), top=(.9, .9), bev=.03, lobev=.024); mriz(m, mt, .28, .24, (0, .3, .7), (0, 0, 0), 6, svit=mt.zar, sm=1, ram=.035); [mriz(m, mt, .09, .22, (math.sin(t) * .655, .3, math.cos(t) * .655), (0, t, 0), 5, svit=mt.vyhen) for t in (1.05, -1.05, 2.1, -2.1)]
    # sazebna a komíny
    m.lathe([(.33, 0), (.36, .03), (.2, .16), (.1, .2), (.1, .28), (0, .28)], mt.tmavy, (0, 1.72, 0), lseg=12, seg=40); [vyfuk(m, mt, (x, .95, z), .085, h, (0, 0, 0), lseg=9) for x, z, h in ((-.5, -.42, 1.25), (-.24, -.62, 1.05))]; m.mir(lambda k: m.box(.06, .5, .06, mt.tmavy, (k * .36, 1.4, -.3), (rad(8), 0, 0), lo=False)); m.tube([(.3, 1.62, -.1), (.52, 1.6, -.3), (.6, 1.3, -.4), (.62, .8, -.42), (.56, .3, -.6)], .07, mt.rez, n=24, seg=16, lseg=6, ln=7)
    m.lathe([(.05, -.3), (.2, -.2), (.22, 0), (.22, .4), (.16, .52), (0, .56)], mt.pisek, (.5, .55, -.58), lprof=[(.06, -.3), (.22, -.12), (.22, .4), (0, .56)], lseg=10, seg=32); zabradli(m, mt, [(math.sin(t) * .64, 1.04, math.cos(t) * .64) for t in np.linspace(-1.3, 1.3, 9)], .15, .008, lo=False); m.lathe([(.5, 0), (.66, 0), (.66, .02), (.5, .02)], mt.plech, (0, 1.02, 0), a0=0) if False else None
    m.mir(lambda k: m.plate([(-.22, -.12), (.22, -.12), (.17, .3), (-.17, .3)], .05, mt.tym, (k * .7, .34, .0), (0, k * PI / 2, 0), bev=.016, lobev=.012)); m.plate([(-.2, 0), (.2, 0), (.15, .34), (-.15, .34)], .045, mt.tym, (0, .68, .635), (rad(-10), 0, 0), bev=.016, lobev=.012); m.text('3', .22, mt.tmavy, (0, .84, .635), (rad(-10), 0, 0)); m.box(.3, .2, .24, mt.pisek, (-.42, .82, .46), (0, -.7, 0), bev=.026, lobev=.02); m.box(.22, .07, .012, mt.sklo, (-.505, .86, .555), (0, -.7, 0), bev=0); lampa(m, mt, (.36, .98, .5), (.25, .5, 0), .06); lampa(m, mt, (-.3, 1.02, .55), (.25, -.3, 0), .05)
    m.lathe([(.7, 0), (.78, .03), (.78, .1), (.4, .16)], mt.tm_ocel, (0, -.36, 0), lseg=14, seg=48)
    # nohy: stehno, holeň, chodidlo
    up = [(.56, .5), (.56, -.5), (-.56, .5), (-.56, -.5)]
    for i, (x, z) in enumerate(up):
        k = 1 if x > 0 else -1; q = 1 if z > 0 else -1; yaw = math.atan2(x, z); m.bone(f'st{i}', 'telo', (x, -.22, z))
        if i == 0:
            with m.at((0, 0, 0), (0, yaw, 0)): m.cyl(.13, .13, .34, mt.tm_ocel, (-.17, 0, 0), (0, 0, -PI / 2), lseg=9); m.plate([(-.12, -.12), (.1, -.14), (.72, .12), (.74, .26), (.6, .3), (-.08, .14)], .2, mt.lak, (0, 0, 0), (0, -PI / 2, 0), bev=.035, lobev=.028); m.plate([(.06, .08), (.5, .27), (.62, .28), (.62, .34), (.1, .2)], .24, mt.tym, (0, 0, 0), (0, -PI / 2, 0), bev=.02); m.mir(lambda s: pist(m, mt, (s * .13, -.14, .02), (s * .13, .1, .58), .04))
        m.bone(f'ho{i}', f'st{i}', (k * .5, .2, q * .5) if False else (math.sin(yaw) * .68, .2, math.cos(yaw) * .68))
        if i == 0:
            with m.at((0, 0, 0), (0, yaw, 0)): m.cyl(.12, .12, .32, mt.tm_ocel, (-.16, 0, 0), (0, 0, -PI / 2), lseg=9); m.plate([(-.1, .1), (.1, .1), (.14, -.5), (.1, -1.06), (-.05, -1.06), (-.12, -.5)], .19, mt.tmavy, (0, 0, 0), (0, -PI / 2, 0), bev=.03, lobev=.024); m.box(.22, .5, .07, mt.pisek, (0, -.4, .13), top=(.9, 1), bev=.02, lobev=.016); m.mir(lambda s: pist(m, mt, (s * .12, .02, -.09), (s * .11, -.84, -.07), .036)); hadice(m, mt, [(.1, .1, .08), (.17, -.2, .13), (.12, -.7, .1)], .022, ln=5)
    for i, (x, z) in enumerate(up):
        yaw = math.atan2(x, z); m.bone(f'ch{i}', f'ho{i}', (0, -1.06, 0))
        if i == 0:
            with m.at((0, 0, 0), (0, yaw, 0)): m.ball(.12, mt.tm_ocel, seg=20, lseg=8); m.lathe([(.12, .03), (.3, -.05), (.33, -.09), (.33, -.14), (0, -.14)], mt.tm_ocel, lprof=[(.12, .03), (.33, -.08), (.33, -.14), (0, -.14)], lseg=10, seg=36); [m.box(.1, .07, .2, mt.tmavy, (math.sin(t) * .3, -.1, math.cos(t) * .3), (0, t, 0), top=(.8, .8), bev=.014) for t in np.linspace(0, 2 * PI, 7)[:-1]]
    for i, (x, z) in enumerate(up[1:]):                                                   # ostatní nohy jsou zrcadlové kopie první
        for p in ('st', 'ho', 'ch'): m.repeat(p + '0', f'{p}{i + 1}', (1 if x > 0 else -1, 1, 1 if z > 0 else -1))
    # ramena: lávová pánev (pravé) a svěrák (levé)
    m.bone('ramP', 'telo', (-.74, .52, .2)); m.ball(.17, mt.tm_ocel, seg=24, lseg=9); m.plate([(-.1, -.1), (-.1, .1), (.62, .08), (.62, -.08)], .16, mt.pisek, (-.06, 0, 0), (rad(18), -PI / 2, 0), bev=.03, lobev=.024); pist(m, mt, (-.06, -.18, .0), (-.06, -.3, .52), .04)
    m.bone('panev', 'ramP', (-.06, -.2, .62)); m.cyl(.07, .07, .62, mt.tm_ocel, (-.31, 0, 0), (0, 0, -PI / 2), lseg=8); m.lathe([(0, -.36), (.16, -.35), (.24, -.26), (.29, .06), (.33, .08), (.33, .13), (.27, .13), (.25, .06)], mt.rez, lprof=[(0, -.36), (.2, -.31), (.29, .06), (.33, .12), (.26, .12), (.25, .04)], lseg=12, seg=44); m.cyl(.255, .255, .012, mt.zar, (0, .035, 0), lseg=12, seg=40, bev=0); [m.box(.05, .34, .06, mt.tm_ocel, (math.sin(t) * .27, -.12, math.cos(t) * .27), (0, t, 0), lo=False, bev=.01) for t in np.linspace(0, 2 * PI, 9)[:-1]]
    m.bone('ramL', 'telo', (.74, .52, .2)); m.ball(.17, mt.tm_ocel, seg=24, lseg=9); m.plate([(-.1, -.1), (-.1, .1), (.6, .07), (.6, -.07)], .15, mt.pisek, (.06, 0, 0), (rad(24), -PI / 2, 0), bev=.03, lobev=.024); pist(m, mt, (.06, -.18, .0), (.06, -.34, .48), .036)
    m.bone('klest', 'ramL', (.06, -.27, .58)); m.cyl(.08, .08, .2, mt.tm_ocel, (-.1, 0, 0), (0, 0, -PI / 2), lseg=8); m.mir(lambda k: m.plate([(0, -.05), (.14, -.16), (.42, -.13), (.5, 0), (.42, -.04), (.18, -.05), (.08, .05), (0, .06)], .12, mt.tm_ocel, (0, 0, 0), (0, -PI / 2, PI / 2 * k + PI / 2), bev=.022, lobev=.018))
    m.pec = dict(ext=.07, aod=.9); return m


MODELY.update(vzducholod=vzducholod, vyhen=vyhen)
