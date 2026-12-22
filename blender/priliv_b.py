# Příliv: stavby. Živé útesy, líhně, blány na žebrech, komíny černých kuřáků.
from organika import *

UT = dict(a=(.034, .03, .028), b=(.115, .086, .07), c=(.36, .3, .23)); NA = ((.2, .055, .04), (.19, .14, .055), (.07, .1, .075))


def koral(sc=.7, e=.6, team=0., seed=1, **k): return krunyr(UT['a'], UT['b'], UT['c'], sc, .42, (.1, .95, .75), e, team, seed, .55, 1.4, porost=NA, **k)


def hrbol(f=2.2, s=.1, seed=0):
    """Povrch útesu: laloky, mozkové záhyby a drobné přisedlíky."""
    def d(P, N):
        z = sum3(P, f * .5, 3, seed); w = np.abs(np.sin((sum3(P, f * .9, 2, seed + 4) * 30))) ** .6; b = np.maximum(0, .42 - bunky(P, f * 3.2, seed)[0]) * 2.2 * (sum3(P, f * .7, 2, seed + 9) > .53); return s * (z - .5) * 1.6 + s * .5 * w * np.clip((z - .44) * 12, 0, 1) + s * .8 * b + s * .16 * (sum3(P, f * 7, 3, seed) - .5)
    return d


def pata(m, mat, r, h, n=7, seed=1, k=.3, lo=420, vox=.045, vyb=1.35, extra=None, disp=None):
    """Rozlezlá pata útesu s kořeny do země."""
    q = random.Random(seed); o = Org(m, k); o.el((0, h * .05, 0), (r, h, r))
    for i in range(n): a = i / n * 2 * PI + q.uniform(-.3, .3); L = r * q.uniform(1., vyb); o.sp([(math.sin(a) * r * .5, h * .45, math.cos(a) * r * .5), (math.sin(a + .1) * r * .9, h * .25, math.cos(a + .1) * r * .9), (math.sin(a + q.uniform(-.2, .3)) * L, -.02, math.cos(a + .1) * L)], [r * .22, r * .15, r * .05], 7)
    if extra: extra(o)
    o.hotovo(mat, vox, lo, disp or hrbol(1.7, .13, seed)); return o


def trubice(m, mat, sv, body, lseg=6, n=10, ln=3, lo=True, r_=1.): 
    """Trubicovití: (x, y, z, dx, h, dz, r) s hořícím ústím."""
    for x, y, z, dx, h, dz, r in body: m.tube([(x, y - .06, z), (x + dx * .35, y + h * .5, z + dz * .35), (x + dx, y + h, z + dz)], lambda t: r * (.86 + .5 * t ** 3), mat, n=n, seg=14, lseg=lseg, ln=ln, lo=lo); m.cyl(r * 1.05, r * 1.05, .012, sv, (x + dx, y + h - .012, z + dz), lseg=lseg, seg=16, bev=0, lo=lo)
    return m


def zebra(m, mat, body, r, lseg=6, n=18, ln=7): 
    for P in body: m.tube(P, lambda t: r * (1 - t) ** .7 + r * .08, mat, n=n, seg=14, lseg=lseg, ln=ln)
    return m


def utes():
    """Mateřský útes: točitý komín černého kuřáka, kostěná žebra, plodové vaky a tlama, z níž lezou krabi."""
    m = Model('utes', 1280); kr = koral(.55, .7, 0., 1); kt = kost((.4, .33, .24), .6); bl = blana(k=.3, team=.0, seed=3); sv = svit((.12, 1., .75), 1., 3.); m.bone('telo')
    def ex(o):
        o.sp([(0, .3, -.3), (.25, 1.3, -.45), (-.15, 2.4, -.2), (.1, 3.5, -.4)], [1.15, .82, .56, .34], 14, k=.4); o.sp([(-.7, .3, .3), (-1.05, 1.2, .35), (-.85, 2.1, .1)], [.6, .4, .22], 9); o.sp([(.9, .3, .1), (1.2, 1.1, -.1), (1.05, 1.9, .1), (1.2, 2.5, .0)], [.6, .4, .28, .17], 9); o.sp([(.2, .2, -1.2), (.45, 1.2, -1.45), (.3, 1.9, -1.3)], [.6, .36, .2], 9); o.el((0, .62, 1.15), (.62, .5, .5)); o.el((0, .5, 1.62), (.4, .33, .5), minus=True, k=.12); o.el((.1, 3.7, -.4), (.2, .4, .2), minus=True, k=.08); o.el((1.2, 2.62, .0), (.1, .22, .1), minus=True, k=.05); o.el((-.85, 2.2, .1), (.13, .25, .13), minus=True, k=.05)
    u = pata(m, kr, 1.75, .8, 9, 3, .34, 2300, .045, 1.38, ex, hrbol(1.5, .2, 2)); m.cyl(.22, .22, .02, sv, (.1, 3.42, -.4), lseg=8, seg=20, bev=0); m.cyl(.12, .12, .02, sv, (1.2, 2.46, 0), lseg=6, seg=16, bev=0); m.cyl(.15, .15, .02, sv, (-.85, 2.04, .1), lseg=6, seg=16, bev=0); m.ball(.34, sv, (0, .42, 1.2), k3=(1, .8, .5), lseg=9)
    # tlama
    zuby(m, kt, [(math.sin(t) * .42, .5 + math.cos(t) * .35, 1.62 - abs(math.sin(t)) * .06) for t in np.linspace(-1.9, 1.9, 13)], .3, .05, (0, -.3, .5), 5, True, 3)
    # žebra objímající komín
    for i, a in enumerate(np.linspace(0, 2 * PI, 8)[:-1] + .35): s, c = math.sin(a), math.cos(a); zebra(m, kt, [[(s * 1.7, .1, c * 1.7 - .2), (s * 1.75, 1.3, c * 1.75 - .25), (s * 1.25, 2.3 + (i % 3) * .2, c * 1.25 - .3), (s * .6, 2.95 + (i % 3) * .25, c * .6 - .35)]], .12) if abs(a - 2 * PI) > .5 and c < .86 else None
    # snůšky jiker mezi žebry: hrozny nestejných vajíček zapuštěné do útesu
    qj = random.Random(21); ji = blana((.05, .022, .014), (.2, .085, .04), (.55, .27, .1), .2, 1.4, .24, .0, 3)
    for x, y, z, r in ((-1.15, .62, .95, .4), (1.25, .55, .85, .44), (-1.45, .5, -.5, .4), (1.5, .55, -.75, .38), (-.55, .5, -1.65, .36), (.62, 1.6, .28, .28)):
        o = Org(m, .018); d0 = Vector((x, .55, z)).normalized()
        for i in range(13):
            e = Vector((qj.gauss(0, 1), qj.gauss(0, 1), qj.gauss(0, 1))).normalized(); e = (e + d0 * .8).normalized() * r * qj.uniform(.55, .92); s_ = r * qj.uniform(.24, .44); o.el((x + e.x, y + e.y, z + e.z), (s_, s_ * qj.uniform(1., 1.25), s_), (qj.uniform(-.4, .4), 0, qj.uniform(-.4, .4)))
        o.hotovo(ji, .024, 210, lambda P, N: .006 * (sum3(P, 12) - .5), wav=.05)
    q = random.Random(5); tr = krunyr((.06, .03, .035), (.2, .085, .075), (.42, .3, .24), 1.5, .4, (.12, 1., .75), 0., 1., 8, 1.4); porost(m, u, tr, sv, 34, q, 1.95, (.05, .1), (.22, .62)); porost(m, u, koral(1.6, 0., 0., 9), sv, 46, q, 2.0, (.03, .055), (.06, .18), lo=0.)
    m.scan('root_cluster_01', 1.5, (-1.5, -.05, 1.35), (0, .5, 0), lo=170, tint=(.45, .4, .4), sat=.4, val=.45, wet=.4); m.scan('root_cluster_02', 1.4, (1.7, -.05, -1.35), (0, 2.4, 0), lo=170, tint=(.45, .4, .4), sat=.4, val=.45, wet=.4); m.scan('rock_09', .9, (1.75, -.1, 1.35), (0, 1, 0), (1, .7, 1), lo=110, tint=(.42, .42, .42), sat=.4, val=.5, wet=.3); m.scan('stone_01', .8, (-1.9, -.12, -1.3), (0, 2, 0), (1, .8, 1), lo=90, tint=(.42, .42, .42), sat=.4, val=.5, wet=.3); m.pec = dict(ext=.09, aod=1.); return m


def polyp():
    """Polyp: trs láčkovců s věnci chapadel na laločnaté patě."""
    m = Model('polyp', 896); kr = koral(.8, .6, 0., 2); st = kuze((.05, .03, .045), (.17, .085, .12), 1.1, .25, (.15, 1., .8), .9, 1., 7); sv = svit((.12, 1., .75), 1., 5.); m.bone('telo'); u = pata(m, kr, .82, .34, 7, 4, .2, 420, .03, 1.45, None, hrbol(2.6, .12, 3)); porost(m, u, koral(1.6, 0., 0., 9), svit((.12, 1., .75), 1., 5.), 16, random.Random(8), 1.2, (.03, .05), (.08, .2), lo=.3); q = random.Random(2)
    for i, (x, z, h, r, dx, dz) in enumerate(((0, -.05, 1.35, .25, .08, .1), (.55, .3, .95, .19, .22, .1), (-.5, .38, .82, .17, -.2, .16), (.38, -.6, 1.02, .19, .12, -.2), (-.55, -.42, 1.12, .2, -.18, -.14), (.05, .78, .55, .14, .02, .16))):
        m.bone(f'p{i}', 'telo', (x, .16, z)); o = Org(m, .06); o.sp([(0, -.05, 0), (dx * .3, h * .5, dz * .3), (dx, h, dz)], [r * 1.05, r * .78, r * 1.15], 10); o.el((dx, h + .06, dz), (r * .8, r * .6, r * .8), minus=True, k=.05); o.hotovo(st, .02, 230, lambda P, N: .02 * (sum3(P, 7) - .5) + .008 * np.sin(np.arctan2(P[:, 0] - x, P[:, 2] - z) * 12)); m.ball(r * .62, sv, (dx, h - .02, dz), seg=22, lseg=8, k3=(1, .6, 1)); n = 11
        for j in range(n): a = j / n * 2 * PI + i; L = r * q.uniform(1.5, 2.2); m.tube([(dx + math.sin(a) * r * .9, h + .03, dz + math.cos(a) * r * .9), (dx + math.sin(a) * r * 1.7, h + .2 + L * .3, dz + math.cos(a) * r * 1.7), (dx + math.sin(a + .3) * (r + L * .72), h + .1 + L * .32, dz + math.cos(a + .3) * (r + L * .72))], lambda t: r * .15 * (1 - t * .65), st, n=10, seg=9, lseg=4, ln=4, wav=.25); m.ball(r * .1, sv, (dx + math.sin(a + .3) * (r + L * .72), h + .1 + L * .32, dz + math.cos(a + .3) * (r + L * .72)), seg=9, lseg=4, lo=False)
    m.pec = dict(ext=.045, aod=.6); return m


def vak():
    """Vodní vak: kostěné prsty nad průduchem drží napjatou blánu, v níž se sráží voda."""
    m = Model('vak', 896); kr = koral(.8, .5, 0., 4); kt = kost((.42, .35, .26), .8); bl = blana((.03, .05, .055), (.1, .17, .165), (.14, .7, .78), .2, 1.7, .22, .85, 6); m.bone('telo')
    o = Org(m, .16)
    for i in range(14): a = i / 14 * 2 * PI; o.ko((math.sin(a) * .98, .08, math.cos(a) * .98), (math.sin(a + .45) * .98, .1, math.cos(a + .45) * .98), .2 + .05 * (i % 3), .22)
    for a in np.linspace(0, 2 * PI, 8)[:-1]: o.sp([(math.sin(a) * 1., .1, math.cos(a) * 1.), (math.sin(a + .1) * 1.35, .02, math.cos(a + .1) * 1.35)], [.16, .04], 5)
    o.hotovo(kr, .032, 520, hrbol(2.5, .13, 5)); porost(m, o, krunyr((.06, .03, .035), (.2, .085, .075), (.42, .3, .24), 1.6, .4, team=1., seed=8), svit((.12, 1., .75), 1., 5.), 15, random.Random(4), 1.42, (.035, .06), (.14, .36), vyska=(.02, .6), od=1.06); zebra(m, kt, [[(math.sin(a) * 1.0, .1, math.cos(a) * 1.0), (math.sin(a) * 1.2, .85, math.cos(a) * 1.2), (math.sin(a + .1) * .85, 1.65, math.cos(a + .1) * .85), (math.sin(a + .2) * .3, 2.05, math.cos(a + .2) * .3)] for a in np.linspace(0, 2 * PI, 8)[:-1]], .085)
    m.bone('mech', 'telo', (0, .95, 0)); o = Org(m, .2); o.el((0, 0, 0), (.82, .72, .82)); o.sp([(0, .5, 0), (0, .85, 0), (.05, 1.08, 0)], [.34, .16, .1], 6); o.ko((0, -.5, 0), (0, -.75, 0), .4, .5); o.hotovo(bl, .028, 620, lambda P, N: .035 * np.cos(np.arctan2(P[:, 0], P[:, 2]) * 7) * np.exp(-((P[:, 1] - .95) / .6) ** 2) + .016 * (sum3(P, 5) - .5), wav=.05); m.pec = dict(ext=.05, aod=.7); return m


def lihen():
    """Líheň: snůška průsvitných vajec v hnízdě pod obloukem žeber, tunel do hloubi."""
    m = Model('lihen', 1152); kr = koral(.65, .6, 0., 6); kt = kost((.4, .33, .24), .7); bl = blana((.09, .06, .03), (.3, .2, .08), (.8, .75, .25), .34, 1.6, .26, .0, 8); sv = svit((.5, 1., .35), 1., 4.); m.bone('telo')
    def ex(o): o.el((0, .5, -.75), (.95, .72, .75)); o.el((0, .42, -.05), (.52, .42, .6), minus=True, k=.15); o.el((0, .75, .85), (1.15, .55, .8), minus=True, k=.25); o.sp([(-1.2, .2, -.2), (-1.25, .9, -.6), (-.9, 1.4, -.95)], [.4, .28, .16], 8); o.sp([(1.2, .2, -.2), (1.3, 1., -.7), (.95, 1.6, -1.05)], [.4, .28, .15], 8)
    u = pata(m, kr, 1.4, .62, 9, 7, .28, 1300, .04, 1.35, ex, hrbol(1.9, .17, 6)); m.ball(.42, sv, (0, .4, -.62), k3=(1, .9, .4), lseg=9)
    zebra(m, kt, [[(k * 1.55, .05, z), (k * 1.6, 1.0, z - .05), (k * .95, 1.85 + i * .06, z - .15), (k * .1, 2.1 + i * .06, z - .2)] for i, z in enumerate((-1.1, -.6, -.1, .4)) for k in (1, -1)], .095); m.tube([(0, 2.1, .3), (0, 2.2, -.3), (0, 2.25, -.9), (0, 1.9, -1.5)], .07, kt, n=16, seg=12, lseg=5, ln=5)
    q = random.Random(11); E_ = [(0, .52, .72, .3), (.5, .44, .55, .26), (-.48, .45, .6, .27), (.3, .4, 1.12, .25), (-.28, .4, 1.15, .24), (.78, .36, .98, .22), (-.78, .36, 1.0, .23), (.05, .3, 1.5, .2), (-.95, .34, .4, .2), (.98, .34, .42, .2)]
    for i, (x, y, z, r) in enumerate(E_): m.bone(f'v{i}', 'telo', (x, y - .1, z)); o = Org(m, .02); o.el((0, .1, 0), (r, r * 1.3, r), (q.uniform(-.2, .2), 0, q.uniform(-.2, .2))); o.hotovo(bl, .02, 90, lambda P, N: .008 * (sum3(P, 9) - .5)); m.ball(r * .55, sv, (0, .1, r * .5), seg=14, lseg=5, lo=False)
    m.use('telo'); tr = krunyr((.06, .03, .035), (.2, .085, .075), (.42, .3, .24), 1.5, .4, team=1., seed=8, pruh=1.4); q = random.Random(6); porost(m, u, tr, svit((.12, 1., .75), 1., 5.), 20, q, 1.75, (.045, .08), (.18, .5)); porost(m, u, koral(1.6, 0., 0., 9), sv, 30, q, 1.8, (.03, .05), (.06, .16), lo=0.); m.pec = dict(ext=.06, aod=.8); return m


def hlubina():
    """Hlubina: propast lemovaná zuby, tmavá voda uvnitř a chapadla, která přidržují okraj."""
    m = Model('hlubina', 1152); kr = koral(.65, .8, 0., 8); kt = kost((.42, .35, .26), .7); ch = kuze((.03, .02, .035), (.12, .055, .09), 1., .2, (.15, .95, .9), .9, 1., 9); voda = G('voda').done((.004, .02, .026), .04, 0., None, 0., 0.); m.bone('telo'); o = Org(m, .3); n = 16
    for i in range(n): a = i / n * 2 * PI; b = a + 2 * PI / n; h = .42 + .22 * math.sin(a * 3 + 1) + (.5 if math.cos(a) < -.4 else 0.); o.ko((math.sin(a) * 1.38, h * .5, math.cos(a) * 1.38), (math.sin(b) * 1.38, h * .5, math.cos(b) * 1.38), .36 + h * .25, .36 + h * .25)
    for a in np.linspace(0, 2 * PI, 10)[:-1]: o.sp([(math.sin(a) * 1.5, .25, math.cos(a) * 1.5), (math.sin(a + .08) * 1.95, .0, math.cos(a + .08) * 1.95)], [.24, .06], 5)
    o.el((0, .3, 0), (1.0, 1.1, 1.0), minus=True, k=.2); o.hotovo(kr, .04, 1300, hrbol(1.9, .17, 9)); porost(m, o, krunyr((.06, .03, .035), (.2, .085, .075), (.42, .3, .24), 1.5, .4, team=1., seed=8, pruh=1.4), svit((.12, 1., .75), 1., 5.), 20, random.Random(3), 1.85, (.045, .08), (.18, .46), vyska=(.32, 3)); m.cyl(1.12, 1.12, .02, voda, (0, .26, 0), lseg=16, seg=48, bev=0); m.lathe([(.94, .285), (1.1, .285)], svit((.1, .8, .8), .5, 6.), lseg=16, seg=48, bev=0, lo=False)
    zuby(m, kt, [(math.sin(a) * 1.06, .55 + .1 * math.sin(a * 3 + 1) + (.18 if math.cos(a) < -.4 else 0), math.cos(a) * 1.06) for a in np.linspace(0, 2 * PI, 23)[:-1]], .42, .07, (0, 1, 0), 5, True, 6); q = random.Random(4)
    for i, a in enumerate((.5, 1.5, 2.4, 3.3, 4.3, 5.4)):
        s, c = math.sin(a), math.cos(a); p = 'telo'; P = [(s * .7, .1, c * .7), (s * .85, 1.05 + .2 * (i % 2), c * .85), (s * 1.35, 1.45 + .2 * (i % 2), c * 1.35), (s * 1.8, 1.0, c * 1.8), (s * 2.0, .45, c * 2.0)]
        for j in range(3): A = Vector(P[j]); m.bone(f'c{i}{j}', p, tuple(A - m.bones[m.bi[p]]['a'])); p = f'c{i}{j}'
        m.use(f'c{i}0'); O_ = m.bones[m.cur]['a']; o = Org(m, .05); o.sp([Vector(x) - O_ for x in P], [.17, .145, .115, .08, .02], 16, kosti=[f'c{i}0', f'c{i}1', f'c{i}2', f'c{i}2']); o.hotovo(ch, .024, 230, lambda P_, N: .016 * (sum3(P_, 9) - .5), skin=True)
        pp = spline(P, 15); [m.ball(.042 * (1 - k_ / 17), kuze((.12, .08, .08), (.25, .16, .15), 1., .3, seed=3), tuple(pp[k_] - O_ + Vector((s * -.1 * (1 - k_ / 16), -.06, c * -.1 * (1 - k_ / 16)))), seg=10, lo=False) for k_ in range(4, 14)]
    m.use('telo'); m.scan('rock_09', .8, (1.45, .5, -.95), (0, 2, 0), (1, .8, 1), lo=100, tint=(.42, .42, .42), sat=.4, val=.5, wet=.3); m.pec = dict(ext=.06, aod=.8); return m


def vir():
    """Vír: stočená schránka obřího plže, kterou proudí voda vzhůru."""
    m = Model('vir', 1152); kr = koral(.6, .6, 0., 10); sk = krunyr((.05, .042, .036), (.16, .12, .085), (.42, .34, .25), .7, .3, (.12, .9, 1.), .0, .8, 12, .5, 1.1); sv = svit((.12, .85, 1.), 1., 4.); kt = kost((.42, .35, .26), .7); m.bone('telo'); u = pata(m, kr, 1.25, .5, 8, 9, .25, 620, .04, 1.5, None, hrbol(2., .16, 11)); o = Org(m, .09); P, R_ = [], []
    for i in range(72): t = i / 71; a = t * 2 * PI * 3.4 + .8; r = .95 * (1 - t) ** .8 + .12; P.append((math.sin(a) * r * .62, .5 + 3.35 * t ** 1.02, math.cos(a) * r * .62)); R_.append(.62 * (1 - t) ** .85 + .13)
    for i in range(71): o.ko(P[i], P[i + 1], R_[i], R_[i + 1])
    o.sp([P[0], (P[0][0] * 1.5, .62, P[0][2] + .55), (.5, .75, 1.35)], [.6, .56, .6], 7); o.el((.55, .82, 1.75), (.46, .5, .62), minus=True, k=.1); o.el((P[-1][0], P[-1][1] + .22, P[-1][2]), (.14, .4, .14), minus=True, k=.04)
    def zeb(Q, N): a = np.arctan2(Q[:, 0], Q[:, 2]); return .035 * np.abs(np.sin(a * 8 + Q[:, 1] * 3)) ** 3 + .035 * (sum3(Q, 4) - .5) + .012 * (sum3(Q, 16) - .5)
    o.hotovo(sk, .042, 1500, zeb); m.ball(.42, sv, (.52, .8, 1.32), k3=(1, 1.05, .4), lseg=9); m.cyl(.13, .13, .02, sv, (P[-1][0], P[-1][1] + .03, P[-1][2]), lseg=7, seg=18, bev=0)
    for i in range(8, 66, 5): a = i / 71 * 2 * PI * 3.4 + .8; p = Vector(P[i]); e = Vector((math.sin(a), .15, math.cos(a))); osten(m, kt, p + e * R_[i] * .9, p + e * (R_[i] * 1.0 + .16 + .3 * (1 - i / 71)) + Vector((0, .1, 0)), .07 * (1 - i / 95), lseg=5)
    [m.tube([Vector(P[i]) + Vector((math.sin(b), .1, math.cos(b))) * (R_[i] + .0) for i, b in ((j, j / 71 * 2 * PI * 3.4 + .8) for j in range(s0, s0 + 9))], .022, sv, seg=8, lo=False) for s0 in (4, 20, 36, 50)]; porost(m, u, krunyr((.06, .03, .035), (.2, .085, .075), (.42, .3, .24), 1.5, .4, team=1., seed=8, pruh=1.4), sv, 22, random.Random(9), 1.75, (.045, .08), (.2, .55), vyska=(.1, .8)); m.pec = dict(ext=.06, aod=.8); return m


def perlorodka():
    """Perlorodka: zéva s rýhovanými lasturami, uvnitř plášť a zářící perla."""
    m = Model('perlorodka', 1024); kr = koral(.8, .4, 0., 12); la = krunyr((.06, .052, .045), (.2, .165, .13), (.46, .4, .32), .8, .4, (.1, 1., .8), 0., .8, 13, .5, 1.2); pl = kuze((.03, .05, .09), (.09, .16, .2), 1.6, .16, (.2, .9, 1.), .9, 0., 14, .8); m.bone('telo'); u = pata(m, kr, .95, .3, 7, 12, .2, 320, .03, 1.4, None, hrbol(2.5, .12, 13)); porost(m, u, krunyr((.06, .03, .035), (.2, .085, .075), (.42, .3, .24), 1.6, .4, team=1., seed=8), svit((.12, 1., .75), 1., 5.), 14, random.Random(2), 1.35, (.035, .06), (.14, .36))
    HH = .62
    def last(s, od=0., k=1.):
        def f(u, v): v = od + v * (1 - od); a = (u * 2 - 1) * 1.5; e = np.abs(u * 2 - 1); r = 1.5 * v * (1 - .2 * e ** 2.6); w = np.cos(a * 8.4); y = HH * np.sin(PI * np.clip(v, 0, 1) ** .72) * (1 - .35 * e ** 2) * k + .085 * w * v ** 1.6 + .06 * v; return np.stack([np.sin(a) * r, s * y, np.cos(a) * r + .07 * w * v ** 4], 0)
        return f
    tl = lambda u, v: .03 + .028 * v; ds = lambda P, N: .016 * np.sin(np.hypot(P[:, 0], P[:, 2] + .8) * 46) + .024 * (sum3(P, 6) - .5) + .02 * np.maximum(0, .4 - bunky(P, 9, 3)[0])
    with m.at((0, .74, -.82), (.05, 0, 0)): plocha(m, la, last(-1), 170, 70, 31, 8, tl, ds); plocha(m, pl, lambda u, v: last(-1, .3, .55)(u, v) + np.stack([0 * u, .05 + .045 * np.sin(u * 46) * v, 0 * u], 0), 150, 30, 25, 5, lambda u, v: .03 + 0 * u, lambda P, N: .024 * (sum3(P, 9) - .5))
    m.ball(.29, svit((.75, .95, 1.), 1., 2.5), (0, .66, .06), seg=36, lseg=13); m.bone('viko', 'telo', (0, .78, -.82)); plocha(m, la, last(1), 170, 70, 31, 8, tl, ds); plocha(m, pl, lambda u, v: last(1, .3, .55)(u, v) - np.stack([0 * u, .05 + .045 * np.sin(u * 46) * v, 0 * u], 0), 150, 30, 25, 5, lambda u, v: .03 + 0 * u, lambda P, N: .024 * (sum3(P, 9) - .5)); q = random.Random(5); vk = krunyr((.06, .03, .035), (.2, .085, .075), (.42, .3, .24), 1.6, .4, team=1., seed=8)
    for x, z, h, r in ((-.42, .62, .3, .055), (-.24, .5, .42, .06), (.5, .7, .28, .05), (.64, .56, .36, .055), (.1, .85, .24, .045)): e = abs(math.atan2(x, z)) / 1.5; v = math.hypot(x, z) / 1.5 / (1 - .2 * e ** 2.6); y = HH * math.sin(PI * v ** .72) * (1 - .35 * e * e) + .06 * v; m.tube([(x, y - .02, z), (x * 1.05, y + h * .5, z), (x * 1.12, y + h, z - .04)], lambda t: r * (.84 + .55 * t ** 3), vk, n=9, seg=13, lseg=5, ln=3); m.cyl(r, r, .01, svit((.12, 1., .75), 1., 5.), (x * 1.12, y + h - .006, z - .04), lseg=5, seg=14, bev=0, lo=False)
    m.use('telo'); m.scan('rock_09', .6, (-1.05, -.05, .75), (0, 1, 0), (1, .8, 1), lo=90, tint=(.42, .42, .42), sat=.4, val=.5, wet=.3); m.scan('stone_01', .5, (1.05, -.05, .8), (0, 2, 0), lo=80, tint=(.42, .42, .42), sat=.4, val=.5, wet=.3); m.pec = dict(ext=.06, aod=.6); return m


def sasanka():
    """Sasanka: svalnatý kmen s věncem žahavých chapadel kolem jícnu."""
    m = Model('sasanka', 832); kr = koral(1., .5, 0., 14); st = kuze((.05, .025, .04), (.2, .07, .1), 1.1, .22, (1., .5, .9), .9, 1., 15); sv = svit((1., .45, .85), 1., 6.); kt = kost((.42, .35, .26)); m.bone('telo'); u = pata(m, kr, .55, .26, 7, 14, .15, 260, .024, 1.55, None, hrbol(3.4, .09, 15)); porost(m, u, krunyr((.06, .03, .035), (.2, .085, .075), (.42, .3, .24), 2., .4, team=1., seed=8), svit((.12, 1., .75), 1., 5.), 10, random.Random(2), .85, (.025, .045), (.1, .26)); o = Org(m, .1); o.sp([(0, .05, 0), (.04, .45, .02), (0, .85, 0)], [.46, .34, .4], 9); o.hotovo(st, .02, 300, lambda P, N: .022 * np.cos(np.arctan2(P[:, 0], P[:, 2]) * 14) + .02 * (sum3(P, 7) - .5))
    m.bone('hlava', 'telo', (0, .86, 0)); o = Org(m, .1); o.el((0, .08, 0), (.5, .2, .5)); o.el((0, .3, 0), (.26, .2, .26), minus=True, k=.1); o.hotovo(st, .018, 260, lambda P, N: .02 * (sum3(P, 9) - .5)); m.ball(.2, sv, (0, .12, 0), k3=(1, .7, 1), lseg=9); zuby(m, kt, [(math.sin(a) * .23, .2, math.cos(a) * .23) for a in np.linspace(0, 2 * PI, 13)[:-1]], .13, .022, (0, 1, 0), 4)
    for i in range(12):
        a = i / 12 * 2 * PI; s, c = math.sin(a), math.cos(a); v = i % 2; P = [(s * .4, .1, c * .4), (s * .62, .5 + v * .1, c * .62), (s * .72, .95 + v * .16, c * .72), (s * .98, 1.3 + v * .16, c * .98)]; m.bone(f't{i}a', 'hlava', P[0])
        if i < 2: O_ = Vector(P[0]); o = Org(m, .03); o.sp([Vector(p) - O_ for p in P[:3]], [.075, .062, .05], 8); o.hotovo(st, .013, 96, lambda P_, N: .01 * (sum3(P_, 14) - .5)); [m.ball(.017, sv, tuple(p - O_ - Vector((s, 0, c)) * .05), seg=8, lo=False) for p in spline(P[:3], 7)[1:]]
        m.bone(f't{i}b', f't{i}a', tuple(Vector(P[2]) - Vector(P[0])))
        if i < 2: D = Vector(P[3]) - Vector(P[2]); o = Org(m, .02); o.sp([(0, 0, 0), D * .5 + Vector((0, .05, 0)), D], [.05, .038, .026], 7); o.hotovo(st, .012, 60, lambda P_, N: .008 * (sum3(P_, 16) - .5)); m.ball(.05, sv, tuple(D), seg=14, lseg=5); osten(m, kt, D, D * 1.35 + Vector((0, .06, 0)), .02, lseg=3)
    # ostatní chapadla jsou otočené kopie prvních dvou
    m.toc = [(f't{i % 2}{p}', f't{i}{p}', (i - i % 2) / 12 * 2 * PI) for i in range(2, 12) for p in 'ab']; m.pec = dict(ext=.04, aod=.45); return m


MODELY = dict(utes=utes, polyp=polyp, vak=vak, lihen=lihen, hlubina=hlubina, vir=vir, perlorodka=perlorodka, sasanka=sasanka)
