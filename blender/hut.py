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


MODELY = dict(houfnice=houfnice)
