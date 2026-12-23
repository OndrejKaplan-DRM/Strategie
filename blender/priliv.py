# Příliv: tvorové z temné hlubiny. Mokrý krunýř, blány, zuby, vlastní světlo.
from organika import *
from svet import naklad


def clanek(m, mat, b0, b1, r0, r1, bone=None, parent=None, vox=.011, lo=70, disp=None, k=.02, extra=None):
    """Jeden tuhý článek končetiny mezi body (v rámci aktuální kosti)."""
    o = Org(m, k); o.ko(b0, b1, r0, r1)
    if extra: extra(o)
    o.hotovo(mat, vox, lo, disp); return o


def noha_kraba(m, mat, kt, i, x, y, z, ps, r1, y1, r2, y2, t0, t1, lo=(60, 60), spic=True, prvni=True, jm='n'):
    """Kráčivá noha do boku: stehno a holeň s drápem. ps = směr, koleno (r1, y1), chodidlo (r2, y2) od kyčle."""
    s, c = math.sin(ps), math.cos(ps); m.bone(f'{jm}{i}a', 'telo', (x, y, z)); K = (s * r1, y1, c * r1); E_ = (s * r2, y2, c * r2)
    if prvni:
        o = Org(m, .03); o.ko((0, 0, 0), (K[0] * .5, K[1] * .62, K[2] * .5), t0, t0 * 1.16); o.ko((K[0] * .5, K[1] * .62, K[2] * .5), K, t0 * 1.16, t0 * .74); o.hotovo(mat, .01, lo[0], lambda P, N: .004 * (sum3(P, 22) - .5) + .006 * np.maximum(0, sum3(P, 9, 2) - .55)); [osten(m, kt, (K[0] * u, K[1] * (u + .1), K[2] * u), (K[0] * u + s * .02, K[1] * (u + .1) + .06, K[2] * u + c * .02), .011, lo=False) for u in (.55, .8)]
    m.bone(f'{jm}{i}b', f'{jm}{i}a', K)
    if prvni:
        D = (E_[0] - K[0], E_[1] - K[1], E_[2] - K[2]); o = Org(m, .02); o.ko((0, 0, 0), (D[0] * .45 + s * .02, D[1] * .45, D[2] * .45 + c * .02), t0 * .72, t1 * 1.2); o.ko((D[0] * .45 + s * .02, D[1] * .45, D[2] * .45 + c * .02), (D[0] * .9, D[1] * .88, D[2] * .9), t1 * 1.2, t1 * .6); o.hotovo(mat, .009, lo[1], lambda P, N: .003 * (sum3(P, 26) - .5)); osten(m, kt, (D[0] * .84, D[1] * .82, D[2] * .84), D, t1 * .8, lseg=4)
    return m


def poustevnik():
    """Poustevník: krab s ostnatou ulitou, silnější klepeto drtí rudu, ulita slouží jako zásobník."""
    m = Model('poustevnik', 640); kr = krunyr((.03, .018, .014), (.13, .045, .028), (.34, .22, .15), 1.3, .3, e=.0, team=1., seed=3, pruh=3.); kt = kost((.3, .22, .15)); m.bone('telo', None, (0, .3, 0))
    o = Org(m, .05); o.el((0, .02, .1), (.17, .1, .2)); o.el((0, .05, .2), (.12, .075, .12)); o.el((0, .03, -.08), (.13, .11, .16)); o.mir(lambda k: o.el((.09, .05, .24), (.05, .04, .06))); o.hotovo(kr, .011, 420, lambda P, N: .012 * (sum3(P, 12) - .5) + .008 * np.maximum(0, sum3(P, 30, 2) - .5)); m.mir(lambda k: osten(m, kt, (.11, .08, .24), (.16, .1, .36), .018)); osten(m, kt, (0, .1, .28), (0, .12, .42), .018)
    # oči na stopkách, tykadla
    m.mir(lambda k: m.tube([(.05, .09, .28), (.075, .17, .33), (.08, .21, .35)], .013, kr, n=8, seg=8, lseg=4, ln=3)); m.mir(lambda k: m.ball(.022, oko((1., .45, .08)), (.082, .22, .355), seg=16, lseg=6)); m.mir(lambda k: m.tube([(.03, .06, .3), (.12, .16, .5), (.3, .1, .66), (.44, .0, .66)], lambda t: .009 * (1 - t) + .002, kr, n=18, seg=6, lseg=3, ln=6)); [m.mir(lambda k: m.tube([(.02 + i * .022, .02, .28), (.03 + i * .024, -.06, .34), (.02 + i * .02, -.1, .31)], .009, kt, n=6, seg=7, lo=False)) for i in range(3)]
    # ulita ze skenu
    m.scan('lambis_shell', .86, (0, .0, -.22), (rad(-24), rad(180), 0), (1, 1, 1), lo=480, tint=(.62, .54, .48), sat=.75, val=.62, rough=None, wet=.35); m.box(.001, .001, .001, kr, (0, .1, -.2), lo=False, bev=0)
    m.bone('naklad', 'telo', (0, .1, .46)); naklad(m, .082)
    # klepeta
    for n, k, v in (('klP', -1, 1.32), ('klL', 1, .92)):
        m.bone(n, 'telo', (k * .13, .05, .2)); o = Org(m, .03); o.ko((0, 0, 0), (k * .12, .03, .08), .04 * v, .05 * v); o.ko((k * .12, .03, .08), (k * .14, .02, .16), .045 * v, .06 * v); o.hotovo(kr, .01, 80, lambda P, N: .006 * (sum3(P, 20) - .5))
        m.bone(n + 'b', n, (k * .14, .02, .17)); o = Org(m, .035); o.el((0, 0, .09 * v), (.07 * v, .085 * v, .13 * v)); o.ko((0, -.04 * v, .16 * v), (-k * .035 * v, -.035 * v, .32 * v), .045 * v, .012); o.hotovo(kr, .01, 170, lambda P, N: .014 * np.maximum(0, sum3(P, 16, 2) - .48) + .006 * (sum3(P, 30) - .5)); [osten(m, kt, (0, .07 * v, (.03 + i * .05) * v), (k * .01, .115 * v, (.02 + i * .05) * v), .014, lo=False) for i in range(3)]
        m.bone(n + 'c', n + 'b', (0, .035 * v, .17 * v)); o = Org(m, .02); o.sp([(0, 0, 0), (k * .02 * v, .04 * v, .07 * v), (-k * .02 * v, .0, .16 * v)], [.036 * v, .03 * v, .008], 7); o.hotovo(kr, .009, 60, lambda P, N: .005 * (sum3(P, 24) - .5))
    for i, (z, ps) in enumerate(((.12, 1.1), (.02, 1.55), (-.08, 2.0))): noha_kraba(m, kr, kt, i, .1, .02, z, ps, .22, .13, .4, -.31, .03, .02, (70, 60))
    for i, (z, ps) in enumerate(((.12, 1.1), (.02, 1.55), (-.08, 2.0))): noha_kraba(m, kr, kt, i, -.1, .02, z, -ps, .22, .13, .4, -.31, .03, .02, prvni=False, jm='m'); m.repeat(f'n{i}a', f'm{i}a', True); m.repeat(f'n{i}b', f'm{i}b', True)
    m.pec = dict(ext=.03, aod=.3); return m


@cached
def krab_krunyr(seed=0):
    """Krunýř malého kraba: hřbet v barvě hráče, bledé okraje a břicho, tečkovaná kresba, mokrý lesk."""
    g = G('krab'); o = (seed, 2 * seed, 3 * seed); nz = g.n('ShaderNodeSeparateXYZ'); g.l(g.n('ShaderNodeNewGeometry').outputs['Normal'], nz.inputs[0]); mid = g.noise(26., 5, .62, o); jem = g.noise(90., 3, .6, o); cav = g.ao(.03, False, 8); ed = g.edge(.01); hr = g.step(nz.outputs[2], .2, .55); c = g.mix(hr, (.42, .36, .27), g.mix(1., (.44, .44, .44), g.add(.55, g.mul(mid, .9)), 'MULTIPLY')); c = g.mix(g.mul(g.step(jem, .6, .7), .6), c, (.05, .04, .035)); c = g.mix(g.mul(ed, .6), c, (.62, .56, .44)); gm = g.step(cav, .92, .4); c = g.mix(g.mul(gm, .8), c, (.012, .01, .01))
    return g.done(c, g.fmix(mid, .22, .44), 0., g.bump(g.add(g.mul(mid, .5), g.mul(jem, .3)), .7, .006, g.bevel(.004)), g.mul(hr, g.math('SUBTRACT', 1., g.mul(gm, .9))))


def hejno():
    """Roj dvanácti krabů rychlonožců (Ocypode): hranatý krunýř, oči na stopkách, jedno klepeto větší. Jeden tvar, dvanáct těl po třech kostech."""
    m = Model('hejno', 448, zem=False); kr = krab_krunyr(); nh = krunyr((.02, .017, .016), (.075, .055, .04), (.34, .27, .18), 4., .32, seed=3, bump=.6); kl = krunyr((.2, .15, .1), (.42, .33, .22), (.6, .52, .38), 4., .3, seed=5, bump=.7); m.bone('stred', None, (0, 0, 0)); m.bone('r0', 'stred', (0, .088, 0))
    o = Org(m, .022); o.mir(lambda k: o.el((.024, 0, .002), (.05, .036, .058))); o.el((0, .006, .012), (.07, .034, .05)); o.mir(lambda k: o.ko((.052, .008, .048), (.03, -.012, .058), .016, .013)); o.hotovo(kr, .0055, 66, lambda P, N: .0016 * (sum3(P, 60) - .5))
    m.mir(lambda k: m.tube([(.022, .02, .054), (.031, .052, .066)], .0062, nh, seg=7, lseg=3)); m.mir(lambda k: m.ball(.0135, oko((.9, .75, .5), .3), (.032, .063, .069), seg=12, lseg=4))
    # klepeta: pravé velké, levé malé
    for k, z in ((1, 1.35), (-1, .85)):
        m.tube([(k * .05, -.004, .045), (k * .088, .012, .078), (k * .07, .006, .118)], .0125 * z, nh, n=9, seg=9, lseg=3, ln=3); o = Org(m, .012); o.el((k * .062, .008, .135), (.017 * z, .021 * z, .034 * z), (0, -k * .35, 0)); o.hotovo(kl, .005, 22)
        for q, d in ((1, .012), (-1, -.008)): m.tube([(k * .056, .008 + d * z, .158), (k * (.056 - .004 * z), .012 + d * 1.9 * z, .158 + .024 * z), (k * (.05 - .012 * z), .01 + d * .5 * z, .158 + .046 * z)], lambda t: .0088 * z * (1 - t) + .0012, kl, n=8, seg=8, lseg=3, ln=2)
    # nohy ve dvou skupinách, které se střídají
    m.bone('a0', 'r0', (0, 0, 0)); N_ = [(.034, .85), (.01, 1.02), (-.016, 1.), (-.042, .88)]
    def noha(k, i): z, L = N_[i]; u = (z - .0) * 1.5; m.tube([(k * .056, -.006, z), (k * (.056 + .058 * L), .034, z + u * .7), (k * (.056 + .1 * L), .012, z + u * 1.35), (k * (.056 + .132 * L), -.086, z + u * 1.8)], lambda t: .0098 * (1 - t) + .0022, nh, n=13, seg=8, lseg=3, ln=3)
    [noha(k, i) for k in (1, -1) for i in range(4) if (i + (k > 0)) % 2]; m.bone('b0', 'r0', (0, 0, 0)); [noha(k, i) for k in (1, -1) for i in range(4) if (i + (k > 0)) % 2 == 0]
    for i in range(1, 12): m.bone(f'r{i}', 'stred', (0, .088, 0)); m.repeat('r0', f'r{i}'); m.bone(f'a{i}', f'r{i}', (0, 0, 0)); m.repeat('a0', f'a{i}'); m.bone(f'b{i}', f'r{i}', (0, 0, 0)); m.repeat('b0', f'b{i}')
    m.pec = dict(ext=.01, aod=.09); return m


def jezovka():
    """Ježovka: černá koule s lesem ostnů, mezi nimi světélkují póry. Chodí po ostnech."""
    m = Model('jezovka', 640); kr = krunyr((.008, .008, .012), (.035, .02, .045), (.12, .08, .13), 1.6, .26, (.5, .22, 1.), 1., 0., 5); kt = krunyr((.01, .009, .014), (.05, .03, .06), (.3, .24, .34), 2.2, .3, seed=6); ts = kuze((.02, .02, .02), (.05, .05, .05), 2., .35, team=1., seed=7); m.bone('telo', None, (0, .5, 0))
    o = Org(m, .06); o.el((0, 0, 0), (.27, .23, .27)); o.el((0, -.12, 0), (.16, .14, .16)); o.hotovo(kr, .012, 340, lambda P, N: .016 * np.maximum(0, .5 - bunky(P, 11, 3)[0]) * 2 + .006 * (sum3(P, 20) - .5)); [m.tube([(math.sin(a) * math.sin(b) * .285, math.cos(b) * .245, math.cos(a) * math.sin(b) * .285) for b in np.linspace(.3, 2.2, 9)], .012, ts, n=18, seg=8, lseg=4, ln=5) for a in np.linspace(0, 2 * PI, 6)[:-1]]
    zuby(m, kost((.5, .42, .3)), [(math.sin(a) * .07, -.24, math.cos(a) * .07) for a in np.linspace(0, 2 * PI, 6)[:-1]], .12, .02, (0, -1, 0), 4)
    q = random.Random(4); D = []; n = 84
    for i in range(n): y = 1 - (i + .5) / n * 1.86; r = math.sqrt(max(0, 1 - y * y)); a = i * 2.399963; D.append((math.cos(a) * r, y, math.sin(a) * r))
    for g_ in range(5):
        m.bone(f'g{g_}', 'telo', (0, 0, 0))
        for i, d in enumerate(D):
            if i % 5 != g_: continue
            L = q.uniform(.34, .62) * (1.12 if d[1] > .2 else .86); L = min(L, (.47 / max(.01, -d[1])) - .24) if d[1] < -.25 else L; e = Vector(d) * Vector((1, .88, 1)); osten(m, kt, e * .22, e * (.24 + L), .021, lseg=4, rb=.05)
            if i % 7 == 0: m.ball(.016, svit((.5, .25, 1.), 1.), e * (.24 + L), seg=10, lseg=4, lo=False)
    m.pec = dict(ext=.02, aod=.3); return m


def zelva():
    """Želva: obrněný kolos s hákovitým zobákem, na krunýři nese kus útesu s trubicemi a korály."""
    m = Model('zelva', 1024); kr = krunyr((.022, .02, .014), (.085, .062, .035), (.26, .21, .13), .8, .42, (.1, 1., .7), .0, 1., 2, 1.); kz = kuze((.028, .028, .02), (.09, .075, .05), .9, .46, seed=3, bump=1.3); kt = kost((.34, .27, .18)); m.bone('telo', None, (0, .52, 0)); vz = lambda P: np.array(P) - np.array([0, .52, 0])
    def stity(P, N):
        x, y, z = (P - [0, .52, 0]).T; d1, d2, _ = bunky(np.stack([x * 1.0, z * 1.0], 1).dot(np.eye(2)) @ np.array([[1, 0], [0, 1]]) if False else np.stack([x, np.zeros_like(x), z], 1), 3.1, 5); up = np.clip(N[:, 1] * 2, 0, 1); hr = np.clip((d2 - d1) * 3.2, 0, 1) ** .6; kyl = np.maximum(0, 1 - np.abs(np.abs(x) - .3) / .09) + np.maximum(0, 1 - np.abs(x) / .08); return up * (.07 * hr - .05 + .06 * kyl * (.5 + .5 * np.cos(z * 13)) * (y > .05)) + .02 * (sum3(P, 7) - .5) + .008 * (sum3(P, 26) - .5)
    o = Org(m, .12); o.el((0, .1, -.05), (.72, .4, .92)); o.el((0, .0, -.05), (.78, .16, .98)); o.hotovo(kr, .026, 900, stity)
    o = Org(m, .1); o.el((0, -.12, 0), (.6, .16, .82)); o.ko((0, .0, .7), (0, .03, 1.0), .24, .2); o.hotovo(kz, .024, 200, lambda P, N: .02 * (sum3(P, 14) - .5))
    # okraj krunýře: trny
    for i, a in enumerate(np.linspace(-2.5, 2.5, 17)): e = Vector((math.sin(a) * .76, .0, math.cos(a + PI) * -.96 * 1.0 - .05)); osten(m, kt, (math.sin(a) * .7, .02, -math.cos(a) * .9 - .05), (math.sin(a) * .95, .02 + .05 * (i % 2), -math.cos(a) * 1.14 - .05), .06, lseg=5)
    # útes na hřbetě
    m.scan('rock_09', .5, (.2, .36, -.35), (0, .6, 0), (1, .75, 1), lo=130, tint=(.5, .55, .5), sat=.5, val=.55, wet=.3); m.scan('stone_01', .36, (-.28, .38, .0), (0, 2., 0), (1, .8, 1), lo=90, tint=(.55, .5, .46), sat=.5, val=.55, wet=.3); tr = krunyr((.05, .03, .045), (.16, .07, .11), (.36, .24, .26), 2., .4, (.15, 1., .8), 0., 0., 8); q = random.Random(3)
    for i in range(13):
        x, z = q.uniform(-.42, .42), q.uniform(-.6, .4); y = .1 + .4 * math.sqrt(max(0, 1 - (x / .72) ** 2 - ((z + .05) / .92) ** 2)) + .02; h, r = q.uniform(.14, .34), q.uniform(.028, .05); dx, dz = x * .3 + q.uniform(-.06, .06), z * .2 + q.uniform(-.06, .06); m.tube([(x, y - .05, z), (x + dx * .4, y + h * .55, z + dz * .4), (x + dx, y + h, z + dz)], lambda t: r * (.8 + .5 * t * t), tr, n=10, seg=12, lseg=5, ln=3); m.cyl(r * 1.02, r * 1.02, .01, svit((.12, 1., .75), 1., 9.), (x + dx, y + h - .004, z + dz), lseg=5, seg=14, bev=0)
    # hlava a čelist
    m.bone('hlava', 'telo', (0, .06, .98)); o = Org(m, .09); o.el((0, .04, .14), (.2, .15, .26)); o.el((0, .06, .32), (.12, .11, .16)); o.sp([(0, .1, .38), (0, .05, .48), (0, -.06, .5)], [.09, .06, .012], 8); o.mir(lambda k: o.el((.13, .12, .16), (.07, .06, .1))); o.hotovo(kr, .016, 430, lambda P, N: .022 * np.maximum(0, sum3(P, 9, 3) - .45) + .008 * (sum3(P, 26) - .5)); m.mir(lambda k: m.ball(.034, oko((1., .5, .08)), (.165, .12, .27), seg=16, lseg=6)); [m.mir(lambda k: osten(m, kt, (.1 + i * .04, .15 - i * .02, .1 - i * .08), (.17 + i * .05, .26 - i * .03, -.02 - i * .08), .035)) for i in range(3)]
    m.bone('celist', 'hlava', (0, -.05, .12)); o = Org(m, .06); o.el((0, -.03, .1), (.15, .06, .18)); o.sp([(0, -.03, .24), (0, .0, .32), (0, .05, .335)], [.07, .045, .01], 7); o.hotovo(kr, .015, 170, lambda P, N: .012 * (sum3(P, 14) - .5)); m.box(.16, .012, .24, maso(), (0, .02, .13), bev=0)
    for n, x, z, k in (('nPP', -.55, .52, -1), ('nPL', .55, .52, 1), ('nZP', -.52, -.6, -1), ('nZL', .52, -.6, 1)):
        q_ = 1 if z > 0 else -1; m.bone(n, 'telo', (x, -.06, z))
        if k > 0: o = Org(m, .07); o.ko((0, 0, 0), (k * .2, -.06, q_ * .1), .17, .15); o.ko((k * .2, -.06, q_ * .1), (k * .27, -.36, q_ * .16), .14, .12); o.el((k * .29, -.4, q_ * .16 + .05), (.13, .07, .16)); o.hotovo(kz, .018, 230, lambda P, N: .018 * np.maximum(0, .55 - bunky(P, 13, 2)[0]) + .012 * (sum3(P, 18) - .5)); [osten(m, kt, (k * .29 + j * .07, -.41, q_ * .16 + .16), (k * .29 + j * .095, -.45, q_ * .16 + .31), .032) for j in (-1, 0, 1)]
        else: m.repeat(n[:2] + 'L', n, True) if False else None
    m.repeat('nPL', 'nPP', True); m.repeat('nZL', 'nZP', True); m.bone('ocas', 'telo', (0, -.02, -.92)); o = Org(m, .05); o.sp([(0, 0, .05), (0, -.05, -.2), (0, -.14, -.46)], [.13, .09, .02], 9); o.hotovo(kz, .018, 110, lambda P, N: .016 * (sum3(P, 15) - .5)); [osten(m, kt, (0, .07 - i * .03, -.05 - i * .11), (0, .17 - i * .035, -.11 - i * .11), .03) for i in range(3)]
    m.pec = dict(ext=.05, aod=.6); return m


def pistolnice():
    """Pistolnice: kreveta s jedním obřím klepetem, které tlakem vystřelí hroutící se bublinu."""
    m = Model('pistolnice', 768); kr = krunyr((.014, .024, .026), (.03, .075, .075), (.2, .28, .24), 1.2, .22, (.1, .85, 1.), .9, 1., 4, 2.2); kt = kost((.34, .28, .2)); m.bone('telo', None, (0, .36, 0))
    def hrb(P, N): return .014 * (sum3(P, 9) - .5) + .006 * (sum3(P, 30) - .5)
    o = Org(m, .06); o.el((0, .05, .12), (.17, .17, .3)); o.ko((0, .06, .3), (0, .1, .46), .1, .03); o.el((0, -.04, .15), (.12, .1, .24)); o.hotovo(kr, .013, 420, hrb); osten(m, kt, (0, .15, .34), (0, .2, .62), .03, ohyb=(0, .03, 0)); [osten(m, kt, (0, .2 - i * .004, .24 - i * .09), (0, .27, .28 - i * .09), .018, lo=False) for i in range(4)]
    m.mir(lambda k: m.tube([(.06, .1, .38), (.1, .17, .43), (.12, .2, .46)], .02, kr, n=6, seg=9, lseg=5, ln=2)); m.mir(lambda k: m.ball(.042, oko((.4, 1., .75)), (.125, .21, .47), seg=18, lseg=7)); m.mir(lambda k: m.tube([(.05, .04, .42), (.18, .2, .72), (.42, .22, .9), (.7, .06, .86)], lambda t: .013 * (1 - t) + .002, kr, n=22, seg=6, lseg=3, ln=7)); m.mir(lambda k: m.plate([(0, 0), (.05, .04), (.05, .2), (0, .22), (-.03, .1)], .012, kr, (.07, -.0, .4), (rad(70), .3, 0), bev=.003))
    # zadeček z článků
    p = 'telo'; at = (0, .05, -.12)
    for i in range(5):
        m.bone(f'z{i}', p, at); r = .165 - i * .02; o = Org(m, .03); o.el((0, 0, -.05), (r, r * .96, .105)); o.ko((-r * .8, -.05, -.05), (-r * .9, -.13, -.06), .03, .012); o.ko((r * .8, -.05, -.05), (r * .9, -.13, -.06), .03, .012); o.hotovo(kr, .012, 130, lambda P, N: hrb(P, N) + .012 * np.clip(N[:, 2] * -2, 0, 1)); m.mir(lambda k: m.tube([(r * .4, -r * .8, -.05), (r * .5, -r * 1.25, -.09)], .013, kr, seg=7, lseg=3)); p = f'z{i}'; at = (0, -.012 * i, -.125 + i * .004)
    m.bone('vejir', 'z4', (0, -.03, -.11)); [m.plate([(-.03, 0), (.03, 0), (.075, -.2), (.03, -.26), (-.03, -.26), (-.075, -.2)], .016, kr, (x * .06, -.01, 0), (-PI / 2 + .25, x * .42 * 1.0, 0), bev=.005) for x in (-1.5, -.75, 0, .75, 1.5)]
    # obří klepeto vpravo, malé vlevo
    m.bone('klP', 'telo', (-.13, .02, .3)); o = Org(m, .04); o.ko((0, 0, 0), (-.1, .02, .1), .06, .075); o.ko((-.1, .02, .1), (-.12, .03, .2), .07, .085); o.hotovo(kr, .012, 110, hrb); m.bone('klPb', 'klP', (-.12, .03, .2)); o = Org(m, .06); o.el((0, .02, .2), (.12, .15, .26)); o.ko((0, -.06, .34), (.02, -.07, .62), .085, .024); o.el((0, .06, .4), (.05, .06, .1), minus=True); o.hotovo(kr, .014, 330, lambda P, N: .02 * np.maximum(0, sum3(P, 8, 3) - .48) + hrb(P, N)); m.ball(.05, svit((.12, .8, 1.), 1., 7.), (0, .07, .39), seg=18, lseg=7); [osten(m, kt, (-.02, .15, .06 + i * .08), (-.05, .22, .04 + i * .08), .022, lo=i % 2 == 0) for i in range(4)]
    m.bone('klPc', 'klPb', (0, .08, .4)); o = Org(m, .03); o.sp([(0, 0, 0), (0, .07, .1), (.0, .04, .23), (.015, -.05, .29)], [.055, .06, .04, .012], 9); o.hotovo(kr, .012, 120, hrb); m.bone('klL', 'telo', (.13, .02, .3)); o = Org(m, .03); o.ko((0, 0, 0), (.08, .0, .12), .035, .04); o.el((.09, 0, .19), (.045, .05, .1)); o.ko((.09, -.02, .26), (.07, -.02, .37), .024, .007); o.ko((.1, .03, .25), (.075, .02, .36), .02, .007); o.hotovo(kr, .01, 140, hrb)
    L = ((.2, .95), (.08, 1.35), (-.04, 1.8), (-.14, 2.25))
    for i, (z, ps) in enumerate(L): noha_kraba(m, kr, kt, i, .1, -.02, z, ps, .22, .12, .42, -.34, .026, .018, (60, 56))
    for i, (z, ps) in enumerate(L): noha_kraba(m, kr, kt, i, -.1, -.02, z, -ps, .22, .12, .42, -.34, .026, .018, prvni=False, jm='m'); m.repeat(f'n{i}a', f'm{i}a', True); m.repeat(f'n{i}b', f'm{i}b', True)
    m.pec = dict(ext=.03, aod=.35); return m


def sirena():
    """Siréna: vznášející se lovkyně, kostěná maska pod průsvitným zvonem, světelná vábnička, chapadla až k zemi."""
    m = Model('sirena', 768, zem=False); kz = kuze((.02, .016, .035), (.075, .04, .1), 1.6, .2, (.2, .9, 1.), .9, 0., 2, 1., None); zv = kuze((.03, .035, .05), (.1, .1, .14), 2., .22, (.25, .95, 1.), .7, 1., 5, .7); kt = kost((.5, .45, .36), 1.6); m.bone('telo', None, (0, 1.0, 0))
    o = Org(m, .07); o.sp([(0, .28, .02), (0, .14, .0), (0, -.06, -.03), (0, -.28, .0), (0, -.42, .02)], [.1, .115, .08, .12, .15], 12); o.el((0, .1, .05), (.13, .1, .1)); [o.ko((k * .02, .16 - i * .06, .09), (k * .12, .1 - i * .06, .03), .02, .014) for i in range(4) for k in (-1, 1)]; o.hotovo(kz, .013, 330, lambda P, N: .012 * (sum3(P, 11) - .5) + .005 * (sum3(P, 30) - .5)); m.ball(.05, svit((.25, .9, 1.), 1., 8.), (0, .1, .115), seg=16, lseg=7)
    # hlava: podlouhlá maska
    m.bone('hlava', 'telo', (0, .34, .04)); o = Org(m, .05); o.el((0, .08, .02), (.075, .13, .1)); o.el((0, .0, .08), (.05, .08, .07)); o.el((0, .16, -.06), (.07, .1, .13)); o.mir(lambda k: o.el((.034, .075, .115), (.02, .03, .03), (0, 0, .4), minus=True, k=.015)); o.hotovo(kt, .009, 330, lambda P, N: .006 * (sum3(P, 14) - .5) + .003 * (sum3(P, 40) - .5)); m.mir(lambda k: m.ball(.013, oko((.3, 1., 1.), 1.), (.034, .074, .095), seg=12, lseg=5)); zuby(m, kt, [(math.sin(t) * .034, -.05, .08 + math.cos(t) * .045) for t in np.linspace(-1.2, 1.2, 7)], .07, .008, (0, -1, .12), 3)
    # límec: vějíř blány na ostnech za hlavou
    m.bone('limec', 'hlava', (0, .02, -.08))
    def lim(u, v): a = (u * 2 - 1) * 2.35; r = .07 + v * (.36 + .1 * np.abs(np.cos(a * 4.05)) ** 6 + .07 * np.cos(a * .8)); return np.stack([np.sin(a) * r, np.cos(a) * r * 1.05 + .06, -.1 * v - .22 * v * v + .02 * np.sin(a * 13) * v], 0)
    plocha(m, zv, lim, 130, 40, 17, 4, lambda u, v: .009 - .004 * v, lambda P, N: .006 * (sum3(P, 16) - .5), wav=.12)
    for a in (np.linspace(0, 1, 7) * 2 - 1) * 2.35: q = lambda v, y=.012: (math.sin(a) * (.07 + v * .53), math.cos(a) * (.07 + v * .53) * 1.05 + .06, -.1 * v - .22 * v * v + y); osten(m, kt, q(.0), q(1.12), .017, lseg=3, ohyb=(0, 0, .03)); m.ball(.017, svit((.25, .95, 1.), 1., 6.), q(.86, .03), seg=10, lseg=4)
    # vábnička
    m.bone('vab', 'hlava', (0, .27, -.02)); m.tube([(0, -.04, 0), (0, .16, .1), (0, .2, .3)], lambda t: .017 * (1 - t) + .006, kz, n=14, seg=9, lseg=4, ln=5); m.bone('vab2', 'vab', (0, .2, .3)); m.tube([(0, 0, 0), (0, -.02, .12), (0, -.1, .17)], .006, kz, n=9, seg=8, lseg=3, ln=4); m.ball(.045, svit((.5, 1., .9), 1., 9.), (0, -.13, .175), seg=18, lseg=7); m.tube([(0, -.15, .175), (.01, -.27, .17)], lambda t: .01 * (1 - t) + .001, kz, seg=7, lseg=3)
    # ruce se srpy
    for n, k in (('rP', -1), ('rL', 1)):
        m.bone(n, 'telo', (k * .12, .17, .03)); 
        if k > 0: o = Org(m, .03); o.ko((0, 0, 0), (.2, -.12, .08), .034, .024); o.hotovo(kz, .009, 50, lambda P, N: .005 * (sum3(P, 18) - .5))
        m.bone(n + 'b', n, (k * .2, -.12, .08))
        if k > 0: o = Org(m, .03); o.ko((0, 0, 0), (.05, -.13, .22), .026, .018); o.hotovo(kz, .009, 50, lambda P, N: .005 * (sum3(P, 18) - .5)); [osten(m, kt, (.05, -.13, .22), (.05 + a, -.34 + abs(a) * .5, .34), .014, ohyb=(0, .03, .07)) for a in (-.07, 0, .07)]
    m.repeat('rL', 'rP', True); m.repeat('rLb', 'rPb', True)
    # chapadla: tři články
    for i, a in enumerate(np.linspace(0, 2 * PI, 8)[:-1]):
        s, c = math.sin(a), math.cos(a); L = (.2, .22, .24); x, z = s * .1, c * .1; 
        for j in range(3):
            m.bone(f'c{i}{j}', 'telo' if j == 0 else f'c{i}{j - 1}', (x, -.38, z) if j == 0 else (s * .05, -L[j - 1], c * .05)); r0 = .042 - j * .012; o = Org(m, .02); o.ko((0, .02, 0), (s * .05, -L[j], c * .05), r0, r0 - .011)
            if i < 2: o.hotovo(kz, .008, 46, lambda P, N: .006 * (sum3(P, 20) - .5)); [m.ball(.012, svit((.25, .9, 1.), .9, 6.), (s * (.04 + .02 * q), -.05 - q * .06, c * (.04 + .02 * q)), seg=9, lo=False) for q in range(3)] if j < 2 else None
            elif i % 2 == 0: m.rep.append((m.bi[f'c0{j}'], m.cur, (1, 1, 1)))
            else: m.rep.append((m.bi[f'c1{j}'], m.cur, (1, 1, 1)))
    m.pec = dict(ext=.025, aod=.3); return m


def manta():
    """Manta: ďábelský rejnok s ostnatým hřbetem, zářícími žaberními štěrbinami a bičem."""
    m = Model('manta', 896, zem=False); kz = kuze((.012, .016, .022), (.045, .055, .065), .9, .24, (.1, .85, 1.), .55, 1., 6, 1., (.2, .19, .17)); kt = kost((.4, .34, .25)); m.bone('telo'); m.bone('kL1', 'telo', (.3, 0, 0)); m.bone('kL2', 'kL1', (.5, 0, -.06)); m.bone('kP1', 'telo', (-.3, 0, 0)); m.bone('kP2', 'kP1', (-.5, 0, -.06)); m.use('telo'); b = m.bi
    vh = lambda P: [np.where(P[:, 0] >= 0, x, y) for x, y in zip(dvojvaha(np.abs(P[:, 0]), (.32, .82), (b['telo'], b['kL1'], b['kL2']), .14), dvojvaha(np.abs(P[:, 0]), (.32, .82), (b['telo'], b['kP1'], b['kP2']), .14))]
    def kr(u, v):
        x = (u * 2 - 1) * 1.34; a = np.abs(x) / 1.34; zl = .5 - .3 * a - .62 * a ** 2.6; zt = zl - (.93 * np.maximum(0, 1 - a) ** 1.02 * (1 - .12 * np.sin(PI * a)) + .02); return np.stack([x, .05 * np.cos(a * PI) - .02, zl + (zt - zl) * v], 0)
    plocha(m, kz, kr, 190, 70, 21, 7, lambda u, v: (.115 * np.exp(-(np.abs(u * 2 - 1) / .3) ** 2) + .05 * (1 - np.abs(u * 2 - 1)) + .006) * np.sin(np.clip(v, .0, 1) * PI) ** .55 + .003, lambda P, N: .014 * (sum3(P, 7) - .5) + .004 * (sum3(P, 30) - .5), vahy=vh)
    o = Org(m, .06); o.el((0, .05, .1), (.2, .1, .42)); o.ko((0, .04, -.2), (0, .02, -.48), .1, .04); o.mir(lambda k: o.sp([(.13, .02, .42), (.17, .0, .58), (.12, -.05, .72)], [.05, .035, .012], 7)); o.hotovo(kz, .014, 300, lambda P, N: .012 * (sum3(P, 9) - .5) + .005 * (sum3(P, 32) - .5)); [osten(m, kt, (0, .13 - i * .012, .22 - i * .11), (0, .24 - i * .016, .13 - i * .115), .024) for i in range(6)]
    m.mir(lambda k: m.ball(.03, oko((.4, 1., 1.), .8), (.2, .06, .42), seg=14, lseg=6)); [m.mir(lambda k: m.tube([(.07, .115 - i * .01, .27 - i * .075), (.13, .11 - i * .01, .25 - i * .08), (.19, .075 - i * .008, .25 - i * .08)], .011, svit((.12, .85, 1.), 1., 9.), n=7, seg=8, lo=False)) for i in range(5)]; m.mir(lambda k: [osten(m, kt, (x_, .04, .5 - .3 * x_ / 1.34 - .62 * (x_ / 1.34) ** 2.6), (x_ + .05, .04, .6 - .3 * x_ / 1.34 - .62 * (x_ / 1.34) ** 2.6), .018, lseg=3) for x_ in (.42, .58)])
    p = 'telo'; at = (0, .015, -.46)
    for i in range(4): m.bone(f'o{i}', p, at); L = .26; o = Org(m, .02); o.ko((0, 0, .03), (0, 0, -L), .04 - i * .009, .031 - i * .009); o.hotovo(kz, .008, 46, lambda P, N: .004 * (sum3(P, 22) - .5)); p = f'o{i}'; at = (0, 0, -L)
    [osten(m, kt, (k * .008, .0, -.1), (k * .05, .06, -.3), .013, lseg=3) for k in (-1, 0, 1)]; m.pec = dict(ext=.03, aod=.35); return m


def leviatan():
    """Leviatan: obří velryba s pancéřovou lebkou, rozeklanou čelistí, třemi páry očí a zářícím hrdlem."""
    m = Model('leviatan', 1280, zem=False); kz = kuze((.016, .02, .024), (.06, .064, .064), .55, .34, (.1, .9, .8), .8, 1., 9, 1.5, (.16, .15, .13)); kr = krunyr((.02, .021, .019), (.09, .075, .05), (.3, .25, .17), .6, .4, (.1, 1., .8), .0, .8, 11, .8, 1.2); kt = kost((.42, .36, .26), .7); m.bone('telo', None, (0, .3, 0)); m.bone('zad1', 'telo', (0, 0, -.9)); m.bone('zad2', 'zad1', (0, -.02, -.8)); m.bone('fluk', 'zad2', (0, -.02, -.72)); m.use('telo'); b = m.bi
    vz = lambda P: dvojvaha(-P[:, 2], (.9, 1.7, 2.42), (b['telo'], b['zad1'], b['zad2'], b['fluk']), .3)
    def ryhy(P, N): x, y, z = P.T; dn = np.clip(-N[:, 1] * 1.6 - .1, 0, 1); return -.035 * dn * (np.abs(np.sin(x * 26)) < .34) * (z > -1.) + .05 * (sum3(P, 2.6) - .5) + .02 * (sum3(P, 9) - .5) + .02 * np.maximum(0, .5 - bunky(P, 6, 4)[0]) * (sum3(P, 1.7, 2, 3) > .52)
    o = Org(m, .3); o.sp([(0, .02, .9), (0, .1, .2), (0, .06, -.8), (0, .0, -1.7), (0, -.03, -2.5)], [.62, .76, .58, .28, .11], 16); o.el((0, -.16, .5), (.6, .44, .95)); o.hotovo(kz, .042, 900, ryhy); l = m.lo[-1]
    _vahuj(m, l, vz)
    # hrdlo: zářící vak mezi rýhami
    for i in range(7): x = (i - 3) * .13; m.tube([(x * 1.0, -.56 + abs(x) * .3, 1.05), (x * 1.1, -.6 + abs(x) * .32, .5), (x, -.5 + abs(x) * .3, -.1)], .03, svit((.1, 1., .8), 1., 4.), n=10, seg=9, lseg=3, ln=3)
    # lebka z plátů a horní čelist
    m.bone('hlava', 'telo', (0, .06, .95)); o = Org(m, .16); o.el((0, .1, .3), (.52, .36, .66)); o.el((0, .02, .85), (.34, .19, .42)); o.mir(lambda k: o.el((.34, .18, .28), (.2, .16, .36), (0, .2, 0))); o.mir(lambda k: o.ko((.2, .12, .75), (.16, .06, 1.22), .12, .05)); o.ko((0, .16, .6), (0, .1, 1.24), .13, .05); o.hotovo(kr, .03, 760, lambda P, N: .05 * np.clip((lambda d: (d[1] - d[0]) * 3)(bunky(P, 2.7, 6)), 0, 1) ** .5 - .02 + .03 * (sum3(P, 6) - .5) + .01 * (sum3(P, 22) - .5)); zuby(m, kt, [(k * (.32 - .14 * t), -.1 - .02 * t, .45 + t * .72) for t in np.linspace(0, 1, 8) for k in (-1, 1)] + [(x, -.1, 1.2) for x in (-.08, .08)], .26, .036, (0, -1, .1), 4, True, 2, .2)
    for i, (x, y, z, r) in enumerate(((.47, .16, .42, .062), (.44, .24, .22, .048), (.4, .1, .62, .04))): m.mir(lambda k: m.ball(r, oko((.35, 1., .85), 1.), (x, y, z), seg=16, lseg=7))
    [m.mir(lambda k: osten(m, kt, (.18 + i * .07, .4 - i * .05, .2 - i * .12), (.34 + i * .13, .8 - i * .1, -.3 - i * .14), .08, lseg=6, ohyb=(.02, .05, .05))) for i in range(3)]
    m.bone('celist', 'telo', (0, -.24, .9)); o = Org(m, .1); o.sp([(-.4, .0, .05), (-.36, -.06, .6), (-.16, -.04, 1.12), (0, -.03, 1.24)], [.17, .14, .1, .1], 10); o.sp([(.4, .0, .05), (.36, -.06, .6), (.16, -.04, 1.12), (0, -.03, 1.24)], [.17, .14, .1, .1], 10); o.el((0, -.06, .45), (.36, .1, .6)); o.hotovo(kr, .028, 460, lambda P, N: .04 * np.clip((lambda d: (d[1] - d[0]) * 3)(bunky(P, 3.1, 8)), 0, 1) ** .5 + .02 * (sum3(P, 9) - .5)); zuby(m, kt, [(k * (.36 - .2 * t), .04, .35 + t * .78) for t in np.linspace(0, 1, 8) for k in (-1, 1)], .28, .036, (0, 1, .06), 4, True, 5, .1); m.box(.5, .02, .9, maso(), (0, .02, .55), bev=0)
    # hřbet: ostny, útes a přisedlíci
    m.use('telo'); [osten(m, kt, (0, .76 - i * .015, .3 - i * .28), (0, 1.12 + .1 * math.sin(i) - i * .02, -.05 - i * .3), .075, lseg=5, ohyb=(0, .04, .06)) for i in range(4)]; m.scan('rock_09', .62, (.28, .5, -.25), (.2, .6, -.4), (1, .6, 1), lo=110, tint=(.5, .52, .47), sat=.5, val=.5, wet=.3); q = random.Random(8); tr = krunyr((.05, .03, .045), (.16, .07, .11), (.36, .24, .26), 1.6, .4, (.15, 1., .8), 0., 0., 8)
    for i in range(12): a = q.uniform(-.8, .8); z = q.uniform(-.6, .5); r0 = .72 - abs(z) * .08; x, y = math.sin(a) * r0, math.cos(a) * r0 + .06; h, r = q.uniform(.12, .3), q.uniform(.03, .06); e = Vector((math.sin(a), math.cos(a), q.uniform(-.4, .1))).normalized(); p0 = Vector((x, y, z)); m.tube([p0 - e * .08, p0 + e * h * .5, p0 + e * h + Vector((0, .02, -.04))], lambda t: r * (.85 + .4 * t * t), tr, n=9, seg=11, lseg=5, ln=3); p1 = p0 + e * h + Vector((0, .02, -.04)); m.ball(r * .9, svit((.12, 1., .75), .9, 8.), tuple(p1), seg=12, lseg=5, k3=(1, .6, 1))
    m.use('zad1'); [osten(m, kt, (0, .5 - i * .1, -.05 - i * .3), (0, .84 - i * .12, -.36 - i * .32), .06, lseg=4, ohyb=(0, .03, .05)) for i in range(3)]
    # prsní ploutve a ocas
    for n, k in (('plL', 1), ('plP', -1)):
        m.bone(n, 'telo', (k * .5, -.2, .35))
        if k > 0: plocha(m, kz, lambda u, v: np.stack([.1 + u * 1.55, -.18 * u - .1 * u * u, .28 - .5 * u - .6 * u ** 2 + (v - .5) * -(.62 * (1 - u) ** .55 + .1) + .03 * np.cos(u * 22) * v], 0), 90, 34, 9, 5, lambda u, v: (.075 * (1 - u) + .018) * np.sin(np.clip(v, 0, 1) * PI) ** .6 + .004, lambda P, N: .02 * (sum3(P, 6) - .5) + .008 * (sum3(P, 20) - .5)); [osten(m, kt, (.5 + i * .28, -.12 - i * .07, .32 - i * .3), (.6 + i * .29, -.13 - i * .07, .46 - i * .3), .03, lseg=3) for i in range(4)]
    m.repeat('plL', 'plP', True); m.use('fluk'); plocha(m, kz, lambda u, v: np.stack([(u * 2 - 1) * .95, .1 * np.abs(u * 2 - 1) ** 2, .1 - .5 * np.abs(u * 2 - 1) ** 1.4 - v * (.42 * (1 - np.abs(u * 2 - 1)) ** .5 + .07) + .1 * np.exp(-((u * 2 - 1) / .1) ** 2) * v], 0), 90, 28, 13, 4, lambda u, v: (.05 * (1 - np.abs(u * 2 - 1)) + .014) * np.sin(np.clip(v, 0, 1) * PI) ** .6 + .003, lambda P, N: .014 * (sum3(P, 7) - .5)); m.pec = dict(ext=.07, aod=.8); return m


def _vahuj(m, l, f):
    me = l.data; n = len(me.vertices); Q = np.zeros(n * 3, np.float32); me.vertices.foreach_get('co', Q); Q = Q.reshape(-1, 3); a, b, w = f(np.stack([Q[:, 0], Q[:, 2], -Q[:, 1]], 1)); [me.attributes[k].data.foreach_set('value', np.ascontiguousarray(np.asarray(v, t))) for k, v, t in (('bon', a, np.int32), ('bo2', b, np.int32), ('vah', w, np.float32))]; m.skin = True


MODELY = dict(sirena=sirena, manta=manta, leviatan=leviatan, poustevnik=poustevnik, hejno=hejno, jezovka=jezovka, zelva=zelva, pistolnice=pistolnice)
