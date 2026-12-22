# Krajina: ložisko rudy, parní průduch, skály ze skenů, vraky, kosti, ruiny. Skály přebírají barvu krajiny ve hře.
from organika import *
from sada import M, prihrada, kolo, vyfuk, mriz, hadice, trubka, pasy, nyty

SK = dict(sat=.45, obarvi=True)


def skala_(ident, size, lo, tex, k=(1, 1, 1), r=(0, 0, 0), y=-.12, extra=None):
    def f():
        m = Model(f.jm, tex); m.bone('telo'); m.scan(ident, size, (0, y * size, 0), r, k, lo=lo, **SK)
        if extra: extra(m)
        m.pec = dict(ext=.05 * size, aod=.5 * size, qa=82, qd=76); return m
    return f


def ruda():
    """Ložisko: tmavé balvany prorostlé krychlemi kyzu a měděnou žilou; krystaly s těžbou mizí po skupinách."""
    m = Model('ruda', 832); kz = ocel('Metal053B', 2.2, (.86, .5, .17), .75, .04); md = ocel('Metal046A', 1.6, (1.15, .5, .26), .7, .12); rz = ocel('Rust004', 1.6, (.8, .55, .42), .6, .05, metal=.3); m.bone('telo'); m.scan('rock_07', 1.35, (-.12, -.16, -.12), (0, .5, 0), (1, .72, .95), lo=260, tint=(.62, .44, .35), sat=.6, val=.62, rough=.82); m.scan('stone_01', .85, (.5, -.14, .32), (0, 2.2, 0), (1, .75, 1), lo=130, tint=(.6, .44, .36), sat=.55, val=.6, rough=.82); m.scan('rock_09', .7, (-.6, -.12, .5), (0, 1.1, 0), (1, .8, 1), lo=110, tint=(.6, .43, .35), sat=.55, val=.6, rough=.82)
    b = [o for o in m.hi]; T_ = [BVHTree.FromObject(o, bpy.context.evaluated_depsgraph_get()) for o in b]; q = random.Random(12)
    def na(x, z):
        best = None
        for t in T_:
            p, n, _, _ = t.ray_cast(Vector((x, -z, 9)), Vector((0, 0, -1)))
            if p and (best is None or p.z > best[0].z): best = (p, n)
        return (Vector((best[0].x, best[0].z, -best[0].y)), Vector((best[1].x, best[1].z, -best[1].y))) if best else (Vector((x, 0, z)), Vector((0, 1, 0)))
    for i in range(16): a = q.uniform(0, 6.28); r = .72 * math.sqrt(q.random()); p, n = na(math.sin(a) * r, math.cos(a) * r); s = q.uniform(.1, .24); m.box(s * 1.6, .03, s, md if i % 3 else rz, tuple(p), (q.uniform(-.6, .6), q.uniform(0, 3), q.uniform(-.6, .6)), bev=.01, lo=False)
    C_ = [(-.25, -.2), (.2, .05), (.52, .38), (-.55, .42), (.05, .52), (-.5, -.35), (.35, -.4)]
    for g_, (cx, cz) in enumerate(C_):
        p0, n0 = na(cx, cz); m.bone(f'g{g_}', 'telo', tuple(p0 - n0 * .03))
        for j in range(13 if g_ < 5 else 9):
            d = Vector((q.gauss(0, .11), 0, q.gauss(0, .11))); p, n = na(cx + d.x, cz + d.z); s = q.uniform(.045, .125) * (1.45 if j == 0 else 1.); m.box(s, s * q.uniform(.8, 1.7), s * q.uniform(.8, 1.1), kz if (j + g_) % 4 else md, tuple(p + n * s * .1 - (p0 - n0 * .03)), (q.uniform(-.7, .7), q.uniform(0, 3), q.uniform(-.7, .7)), bev=.007, lobev=0, lo=s > .066)
    m.pec = dict(ext=.035, aod=.5); return m


def pramen():
    """Parní průduch: popraskaný kužel s minerálními terasami a rozžhavenou puklinou v jícnu."""
    m = Model('pramen', 896); ka = sken('rock_boulder_dry', .5, (.34, .31, .28), .35, None, 0., .7, 1.1, .05); vp = krunyr((.075, .062, .052), (.19, .155, .115), (.42, .35, .23), .7, .46, 0., 0., 0., 21, .5, 1.1, .45, ((.36, .22, .05), (.2, .085, .04))); m.bone('telo'); o = Org(m, .3)
    o.el((0, -.04, 0), (1.5, .24, 1.42)); o.ko((0, -.12, 0), (.03, .5, -.02), 1.02, .4, k=.34); q0 = random.Random(3)
    for i in range(11): a = i / 11 * 2 * PI + q0.uniform(-.24, .24); h = .5 + .2 * math.sin(a * 2 + 1) + q0.uniform(-.12, .14); o.ko((math.sin(a) * .34, h, math.cos(a) * .34), (math.sin(a) * (.7 + q0.uniform(0, .3)), .04, math.cos(a) * (.7 + q0.uniform(0, .3))), q0.uniform(.09, .15), q0.uniform(.16, .26), k=.14)
    for i in range(5): a = q0.uniform(0, 6.28); r = q0.uniform(.95, 1.2); h = q0.uniform(.22, .4); o.ko((math.sin(a) * r, 0, math.cos(a) * r), (math.sin(a) * r * .97, h, math.cos(a) * r * .97), .2, .09, k=.16)
    o.el((.02, .3, -.01), (.255, .95, .225), minus=True, k=.09)
    def ter(P, N): y = P[:, 1]; t = y * 16 + sum3(P, 2.5) * 3; d1, d2, _ = bunky(P * [1, .4, 1], 3.1, 4); return .04 * (t - np.floor(t)) ** 2 * (N[:, 1] > .2) * (y > .05) + .34 * (sum3(P, 1.5, 4) - .5) + .1 * (sum3(P, 5) - .5) + .03 * (sum3(P, 14) - .5) - .07 * np.clip(1 - (d2 - d1) * 9, 0, 1)
    o.hotovo(vp, .03, 620, ter); zh = zhave((1., .3, .05), (.02, .01, .008), 6., .9); m.cyl(.3, .24, .02, zh, (0, .02, 0), lseg=9, seg=30, bev=0); q = random.Random(5)
    for i in range(6): a = i * 1.05 + q.uniform(-.2, .2); r = q.uniform(1.15, 1.42); p_, _n = o.na(math.sin(a) * r, math.cos(a) * r); m.scan(('rock_07', 'stone_01', 'rock_09')[i % 3], q.uniform(.26, .5), (p_.x, p_.y - .07, p_.z), (0, a * 3, 0), (1, .75, 1), lo=50, tint=(.5, .45, .4), sat=.4, val=.6)
    m.pec = dict(ext=.05, aod=.7); return m


def vrak():
    """Vyhořelý vrak stroje, zapadlý v zemi."""
    m, mt = Model('vrak', 768), M(1.); r_ = ocel('Rust004', 1.3, (.7, .55, .46), .85, .06, metal=.2); sp = lak((.045, .04, .035), .6, .9, .9, .5, seed=6); m.bone('telo')
    with m.at((0, -.12, 0), (rad(6), .5, rad(9))):
        kr = [(-.8, .24, .17), (.8, .28, .17), (-.5, .16, .13), (.5, .16, .13)]; pasy(m, mt, .5, kr, .26, .05, 40, 14, r_); m.plate([(-.9, .2), (-.95, .46), (-.8, .6), (.45, .6), (.9, .4), (.92, .28), (.8, .16)], .7, sp, (0, 0, 0), (0, -PI / 2, 0), bev=.03, lobev=.02); [kolo(m, mt, .13, .2, (.5, .16, z), 1, 0, 9, r_) for z in (-.5, 0., .5)]; m.box(.28, .03, 1.5, r_, (-.5, .3, -.1), (.1, 0, -.35), bev=.01); m.lathe([(.32, 0), (.32, .06), (.26, .08), (.24, .02), (0, -.05)], r_, (0, .6, -.05), lseg=12, seg=40); mriz(m, mt, .4, .2, (.0, .615, -.6), (-PI / 2, 0, 0), 6, r_); m.box(.3, .02, .3, mt.cerna, (.16, .605, .35), bev=0, lo=False)
    with m.at((-.75, .06, .75), (rad(-14), 1.2, rad(68))): m.plate([(-.36, .05), (.3, .05), (.4, .2), (.3, .42), (-.3, .42), (-.4, .25)], .52, sp, (0, 0, 0), (0, -PI / 2, 0), bev=.03, lobev=.024); m.lathe([(.07, 0), (.055, .4), (.05, .95), (.075, .97), (.075, 1.08), (.045, 1.08), (.04, .8), (0, .8)], r_, (0, .22, .3), (PI / 2, 0, 0), lprof=[(.07, 0), (.05, .95), (.075, 1.0), (.075, 1.08), (0, 1.06)], lseg=8, seg=28)
    q = random.Random(3); [m.box(q.uniform(.1, .3), .02, q.uniform(.08, .2), r_, (q.uniform(-1.1, 1.1), .02, q.uniform(-1., 1.)), (q.uniform(-.3, .3), q.uniform(0, 3), q.uniform(-.3, .3)), bev=.004) for _ in range(8)]; m.scan('rusted_wheel_rim_01', .34, (.95, .0, -.5), (.3, 0, .2), lo=90, sat=.6, val=.5); m.scan('old_tyre', .42, (.8, -.06, .85), (.2, 0, 1.2), lo=110, sat=.5, val=.5); m.pec = dict(ext=.045, aod=.6); return m


def kost_():
    """Lebka a žebra prastarého tvora v písku."""
    m = Model('kost', 704); kt = kost((.42, .37, .29), .6, 5); m.bone('telo'); o = Org(m, .1); o.el((0, .22, .5), (.27, .22, .42)); o.el((0, .12, .92), (.15, .11, .3)); o.mir(lambda k: o.el((.2, .26, .62), (.1, .1, .12), minus=True, k=.04)); o.mir(lambda k: o.el((.05, .2, 1.16), (.03, .05, .08), minus=True, k=.03)); o.mir(lambda k: o.sp([(.2, .1, .3), (.34, .12, .55), (.22, .08, .85)], [.05, .05, .03], 7)); o.mir(lambda k: o.sp([(.18, .38, .3), (.34, .62, .05), (.32, .8, -.3)], [.09, .06, .012], 9)); o.hotovo(kt, .018, 520, lambda P, N: .03 * (sum3(P, 6) - .5) + .012 * (sum3(P, 20) - .5)); zuby(m, kt, [(k * (.13 - .04 * t), .05, .75 + t * .4) for t in np.linspace(0, 1, 5) for k in (-1, 1)], .13, .024, (0, -1, .1), 4)
    for i in range(7): z = .1 - i * .24; o = Org(m, .03); o.el((0, .13 - i * .012, z), (.075, .075, .08)); o.ko((0, .15, z), (0, .32 - i * .02, z - .06), .035, .018); o.hotovo(kt, .014, 50, lambda P, N: .012 * (sum3(P, 14) - .5)); m.mir(lambda k: m.tube([(.05, .12, z), (.36 - i * .02, .42 - i * .04, z - .04), (.58 - i * .05, .2, z - .06), (.56 - i * .05, -.06, z - .06)], lambda t: .036 - .018 * t, kt, n=14, seg=10, lseg=5, ln=5)) if i < 6 and i != 3 else None
    m.pec = dict(ext=.03, aod=.5); return m


def zebro():
    """Obří žebro trčící ze země."""
    m = Model('zebro', 640); kt = kost((.42, .36, .28), .28, 7); m.bone('telo'); o = Org(m, .1); o.sp([(-1.3, -.4, 0), (-1.45, 1.3, .1), (-.85, 3.1, .15), (.35, 4.35, .05), (1.3, 4.5, -.1)], [.42, .36, .3, .22, .05], 16); o.hotovo(kt, .055, 260, lambda P, N: .09 * (sum3(P, 2.2) - .5) + .03 * (sum3(P, 8) - .5)); m.scan('rock_09', 1.1, (-1.1, -.2, .5), (0, 1, 0), (1, .6, 1), lo=90, **SK); m.scan('stone_01', .9, (-1.8, -.2, -.4), (0, 2, 0), (1, .6, 1), lo=80, **SK); m.pec = dict(ext=.06, aod=1.); return m


def ruina():
    """Zborcený příhradový stožár staré důlní tratě s betonovou patkou a kabely."""
    m, mt = Model('fulgurit', 704), M(1.); r_ = ocel('Rust004', 1.3, (.72, .56, .47), .8, .05, metal=.25); m.bone('telo'); m.box(.9, .5, .9, mt.beton, (0, .02, 0), (.05, .3, .04), top=(.8, .8), bev=.05, lobev=.04); prihrada(m, mt, (0, .2, 0), (.22, 2.3, .1), .42, 7, r_, .02); prihrada(m, mt, (.22, 2.28, .1), (1.35, 3.0, .75), .3, 5, r_, .018); [m.tube([(.22 + x, 2.32, .1), (.6 + x, 2.0 - i * .2, .8), (1.0 + x * 2, .05, 1.3 + i * .2)], .014, mt.guma, n=16, seg=7, lseg=3, ln=6) for i, x in enumerate((-.1, .12))]; m.box(1.0, .08, .12, r_, (.24, 2.36, .1), (0, .4, .25), bev=.014); m.mir(lambda k: [m.lathe([(.035, 0), (.05, .02), (.035, .05), (.05, .07), (.03, .1)], sken('Concrete034', 2., (.55, .5, .45), .3), (.24 + k * .4, 2.42 + k * .1, .1 - k * .16), lseg=6, seg=16)]); m.scan('concrete_road_barrier', .95, (-.75, -.1, .55), (.1, .9, .2), lo=60, tint=(.6, .56, .5), sat=.4, val=.6); q = random.Random(2); [m.box(q.uniform(.1, .34), .025, .06, r_, (q.uniform(-.9, .9), .03, q.uniform(-.8, .9)), (0, q.uniform(0, 3), .1), bev=.004) for _ in range(7)]; m.pec = dict(ext=.04, aod=.6); return m


MODELY = dict(ruda=ruda, pramen=pramen, vrak=vrak, kost=kost_, zebro=zebro, fulgurit=ruina,
    skala=skala_('namaqualand_boulder_02', 2.5, 420, 640), skala2=skala_('boulder_01', 2.5, 420, 640), skala3=skala_('namaqualand_boulder_05', 2.6, 420, 640),
    kamen1=skala_('namaqualand_boulder_03', 1.3, 170, 384), kamen2=skala_('namaqualand_boulder_04', 1.2, 170, 384), kamen3=skala_('namaqualand_boulder_05', 1.2, 170, 384), kamen4=skala_('namaqualand_boulder_06', 1.25, 170, 384),
    utes1=skala_('namaqualand_cliff_01', 3.4, 420, 768, y=-.2), utes2=skala_('namaqualand_cliff_02', 3.4, 420, 768, y=-.2), utes3=skala_('rock_face_02', 3.2, 380, 768, y=-.2))
for k, f in MODELY.items(): f.jm = k
