# Krajina: ložisko iridia, heliový průduch, skály ze skenů, vraky, kosti, ruiny. Skály přebírají barvu krajiny ve hře.
from organika import *
from sada import M, prihrada, kolo, vyfuk, mriz, hadice, trubka, pasy, nyty

SK = dict(sat=.45, obarvi=True)


def skala_(ident, size, lo, tex, k=(1, 1, 1), r=(0, 0, 0), y=-.12, extra=None):
    def f():
        m = Model(f.jm, tex); m.bone('telo'); m.scan(ident, size, (0, y * size, 0), r, k, lo=lo, **SK)
        if extra: extra(m)
        m.pec = dict(ext=.05 * size, aod=.5 * size, qa=82, qd=76); return m
    return f


@cached
def krystal(dole=(.026, .0015, .003), nahore=(.62, .022, .018), nadech=(.92, .2, .025), k=1., y1=1.05, seed=0, hrana=(1., .38, .22)):
    """Žhnoucí krystal: u paty tmavý a zakalený, ke špičce jasný; uvnitř závoje a trhliny, napříč růstové rýhy, hrany svítí nejvíc. Výchozí barvy jsou granát, ve kterém rezavě žhne jádro."""
    g = G('krystal'); o = (seed * 1.7, seed * 2.9, seed * .7); q = g.n('ShaderNodeSeparateXYZ'); g.l(g.co(), q.inputs[0]); vys = g.step(q.outputs[2], .02, y1); zav = g.noise((6., 6., 2.6), 6, .66, o); jem = g.noise((17., 17., 9.), 5, .62, o); ryh = g.noise((4., 4., 70.), 3, .6, o); duha = g.noise(2.3, 2, .5, (seed + 4, 2, 9)); e = g.edge(.02)
    v = g.n('ShaderNodeTexVoronoi', feature='DISTANCE_TO_EDGE'); w = g.n('ShaderNodeVectorMath', operation='ADD'); g.l(g.map((4.6, 4.6, 2.4), o), w.inputs[0]); nn = g.n('ShaderNodeTexNoise'); g.l(g.map(3.4), nn.inputs['Vector']); nn.inputs['Scale'].default_value = 1.; g.l(nn.outputs['Color'], w.inputs[1]); g.l(w.outputs[0], v.inputs['Vector']); v.inputs['Scale'].default_value = 1.; trh = g.mul(g.step(v.outputs['Distance'], .05, .0), g.step(jem, .36, .6))
    jas = g.math('MAXIMUM', g.mul(g.add(g.mul(vys, .8), .12), g.step(g.add(g.mul(zav, .8), g.mul(jem, .3)), .34, .78)), g.mul(trh, g.add(.4, g.mul(vys, .6)))); c = g.mix(g.math('MINIMUM', g.mul(jas, 1.25), 1.), dole, nahore); c = g.mix(g.mul(g.step(duha, .52, .66), .6), c, g.mix(jas, tuple(x * .12 for x in nadech), nadech)); c = g.mix(g.mul(e, .55), c, hrana)
    f = g.math('MAXIMUM', jas, g.mul(e, g.add(.25, g.mul(vys, .7)))); return g.done(c, g.fmix(jem, .06, .34), 0., g.bump(g.add(g.mul(ryh, .5), g.mul(jem, .5)), .5, .008, g.bevel(.004)), 0., g.mul(f, k))


@cached
def cedic_krusta():
    """Čedič průduchu: tmavý kámen, nahoře a kolem puklin světlá šeříková krusta."""
    g = G('krusta'); c = g.hsv(g.tex('rock_boulder_dry', 'diff', .55), .5, .25); hh = g.tex('rock_boulder_dry', 'disp', .55); q = g.n('ShaderNodeSeparateXYZ'); g.l(g.co(), q.inputs[0]); mid = g.noise(5., 5, .62); jem = g.noise(19., 4, .6); cav = g.ao(.2, False, 8); c = g.mix(1., c, (.17, .16, .19), 'MULTIPLY'); kr = g.mul(g.step(g.add(q.outputs[2], g.mul(g.add(mid, -.5), .9)), .34, .74), g.step(jem, .3, .62)); c = g.mix(g.mul(kr, .8), c, (.42, .33, .5)); c = g.mix(g.mul(g.step(cav, .9, .3), .85), c, (.006, .005, .008)); return g.done(c, g.fmix(kr, .8, .5), 0., g.bump(g.add(g.mul(hh, .8), g.mul(jem, .3)), .9, .03, g.bevel(.02)))


def hranol(m, mat, p, smer, h, r, q, lo=True, stran=6):
    """Jeden krystal: nepravidelný hranol se šikmo seříznutou špičkou, patou v zemi."""
    d = Vector(smer).normalized(); Q = Vector((0, 1, 0)).rotation_difference(d).to_matrix().to_4x4(); f1, f2, sk = q.uniform(0, 6.28), q.uniform(0, 6.28), q.uniform(.25, .7)
    def fn(a, rr, y): return rr * (1 + .13 * math.sin(2 * a + f1)), y + (r * sk * math.sin(a + f2) if .5 * h < y < .93 * h else 0.)
    m.st.append(m.st[-1] @ T(p) @ Q @ R(0, q.uniform(0, 6.28), 0)); m.lathe([(r * .8, -.08), (r, h * .14), (r * .93, h * q.uniform(.68, .8)), (r * .2, h * .97), (0, h)], mat, lseg=stran, seg=stran, bev=.007, smooth=14, fn=fn, lo=lo); m.st.pop()


def _skala(m, kusy, tint=(.5, .5, .56), val=.42, sat=.3):
    """Tmavé podloží a funkce, která najde jeho povrch shora."""
    for ident, size, at, r, k, lo in kusy: m.scan(ident, size, at, r, k, lo=lo, tint=tint, sat=sat, val=val, rough=.8)
    T_ = [BVHTree.FromObject(o, bpy.context.evaluated_depsgraph_get()) for o in m.hi]
    def na(x, z):
        best = None
        for t in T_:
            p, n, _, _ = t.ray_cast(Vector((x, -z, 9)), Vector((0, 0, -1)))
            if p and (best is None or p.z > best[0].z): best = (p, n)
        return (Vector((best[0].x, best[0].z, -best[0].y)), Vector((best[1].x, best[1].z, -best[1].y))) if best else (Vector((x, 0, z)), Vector((0, 1, 0)))
    return na


def ruda():
    """Ložisko iridia: tmavá skála prorostlá granátově červenými krystaly; trsy s těžbou mizí jeden po druhém."""
    m = Model('ruda', 832); m.bone('telo'); na = _skala(m, (('rock_07', 1.5, (-.1, -.12, -.1), (0, .5, 0), (1, .62, .95), 210), ('stone_01', .95, (.5, -.1, .34), (0, 2.2, 0), (1, .7, 1), 90), ('rock_09', .8, (-.6, -.1, .46), (0, 1.1, 0), (1, .75, 1), 80))); K = [krystal(seed=i, nadech=n) for i, n in enumerate(((.42, .005, .024), (.88, .2, .026), (.56, .014, .014)))]; q = random.Random(21)
    # střed, výška hlavního krystalu, poloměr, počet vedlejších
    for g_, (cx, cz, h, r, n) in enumerate(((-.2, -.24, .92, .1, 7), (.2, .06, 1.12, .115, 8), (.54, .36, .74, .085, 6), (-.54, .38, .72, .085, 6), (.02, .52, .62, .08, 6), (-.6, -.3, .58, .075, 5), (.42, -.42, .68, .08, 6))):
        p0, n0 = na(cx, cz); p0 = p0 - Vector((0, .05, 0)); m.bone(f'g{g_}', 'telo', tuple(p0)); ven = Vector((cx, 0, cz)); ven = ven / max(.3, ven.length); kr = K[g_ % 3]
        hranol(m, kr, (0, 0, 0), Vector((0, 1, 0)) + ven * (.1 + .26 * min(1., math.hypot(cx, cz) * 1.6)), h, r, q)
        for j in range(n):
            a = j / n * 2 * PI + q.uniform(-.4, .4); d = Vector((math.sin(a), 0, math.cos(a))); k = q.uniform(.34, .8); hranol(m, K[(g_ + j) % 3], d * r * q.uniform(.7, 1.5), Vector((0, 1, 0)) + d * q.uniform(.22, .85) + ven * .2, h * k, r * q.uniform(.4, .78), q, lo=j < 4, stran=6 if j < 2 else 5)
        for j in range(12): a = q.uniform(0, 6.28); d = Vector((math.sin(a), 0, math.cos(a))); hranol(m, K[j % 3], d * r * q.uniform(1.3, 3.) - Vector((0, .02, 0)), Vector((0, 1, 0)) + d * q.uniform(.2, 1.1), h * q.uniform(.1, .26), r * q.uniform(.16, .36), q, lo=False, stran=5)
    m.pec = dict(ext=.03, aod=.45); return m


def pramen():
    """Heliový průduch: čedičový kužel se světlou minerální krustou, široký jícen a rozeklané pukliny plné ionizovaného plynu."""
    m = Model('pramen', 896); vp = cedic_krusta(); m.bone('telo'); o = Org(m, .26); q0 = random.Random(3)
    o.el((0, -.05, 0), (1.46, .24, 1.4)); o.ko((0, -.12, 0), (.03, .46, -.02), 1.04, .52, k=.34)
    for i in range(9): a = i / 9 * 2 * PI + q0.uniform(-.24, .24); h = .52 + .16 * math.sin(a * 2 + 1) + q0.uniform(-.1, .14); o.ko((math.sin(a) * .47, h, math.cos(a) * .47), (math.sin(a) * (.82 + q0.uniform(0, .3)), .04, math.cos(a) * (.82 + q0.uniform(0, .3))), q0.uniform(.09, .15), q0.uniform(.16, .26), k=.14)
    for i in range(5): a = q0.uniform(0, 6.28); r = q0.uniform(1.02, 1.24); h = q0.uniform(.2, .36); o.ko((math.sin(a) * r, 0, math.cos(a) * r), (math.sin(a) * r * .97, h, math.cos(a) * r * .97), .18, .08, k=.16)
    o.el((.0, .34, .02), (.4, 1., .37), minus=True, k=.09); pk = [(i / 6 * 2 * PI + q0.uniform(-.25, .25), q0.uniform(.95, 1.35)) for i in range(6)]
    for a, r in pk: o.ko((math.sin(a) * .34, .66, math.cos(a) * .34), (math.sin(a + .1) * r, .1, math.cos(a + .1) * r), .062, .03, minus=True, k=.03)
    def ter(P, N): y = P[:, 1]; t = y * 16 + sum3(P, 2.5) * 3; d1, d2, _ = bunky(P * [1, .4, 1], 3.1, 4); return .04 * (t - np.floor(t)) ** 2 * (N[:, 1] > .2) * (y > .05) + .3 * (sum3(P, 1.5, 4) - .5) + .1 * (sum3(P, 5) - .5) + .03 * (sum3(P, 14) - .5) - .07 * np.clip(1 - (d2 - d1) * 9, 0, 1)
    o.hotovo(vp, .03, 620, ter); zh = zhave((.86, .2, 1.), (.05, .012, .075), 6., 1.); m.lathe([(.5, .1), (.4, .3), (.2, .38), (0, .4)], zh, (0, .0, .02), lseg=10, seg=34, bev=0)
    for a, r in pk:                                       # plyn v puklinách leží těsně pod povrchem
        P_ = [o.na(math.sin(a + .1 * t) * (.42 + (r - .42) * t), math.cos(a + .1 * t) * (.42 + (r - .42) * t))[0] + Vector((0, .008, 0)) for t in np.linspace(0, 1, 9)]; m.tube(P_, lambda t: .045 * (1 - t) + .012, zh, seg=8, lo=False)
    kr = krystal((.09, .02, .12), (.8, .26, 1.), (1., .5, .9), 1., .8, 5, (.62, .9, 1.)); q = random.Random(9)
    for i in range(15): a = pk[i % 5][0] + q.uniform(-.2, .2); r = q.uniform(.95, 1.28); p_, n_ = o.na(math.sin(a) * r, math.cos(a) * r); d = Vector((math.sin(a), 0, math.cos(a))); hranol(m, kr, p_ - Vector((0, .02, 0)), Vector((0, 1, 0)) + d * q.uniform(.1, .7), q.uniform(.1, .3), q.uniform(.022, .045), q, lo=i < 5, stran=5)
    m.pec = dict(ext=.05, aod=.7); return m


def naklad(m, r=.12, seed=4):
    """Kus ložiska, který nese dělník: trs krystalů iridia."""
    q = random.Random(seed); kr = krystal((.11, .004, .007), (.7, .028, .024), (.92, .2, .026), 1., .24, 2)
    for i in range(6): a = i / 6 * 2 * PI + q.uniform(-.3, .3); d = Vector((math.sin(a), 0, math.cos(a))); k = 0. if i == 0 else 1.; hranol(m, kr, d * r * .3 * k, Vector((0, 1, 0)) + d * k * q.uniform(.5, 1.), r * (2.3 if i == 0 else q.uniform(1.2, 1.9)), r * (.36 if i == 0 else q.uniform(.2, .3)), q, lo=i < 4, stran=5)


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
