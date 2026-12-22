# Chór: stavby. Katedrály z černého skla a titanu, píšťaly, prstence a ladičky.
from chor import *


def podstavec(m, n, r, h=.1, hran=8, stupnu=2, w=None, seed=0):
    """Stupňovitý základ z leštěného kamene s titanovou obrubou a zářícími spárami."""
    for i in range(stupnu):
        q = r * (1 - i * .09); y = i * h; sh = [(math.sin(a) * q / math.cos(PI / hran), math.cos(a) * q / math.cos(PI / hran)) for a in np.linspace(0, 2 * PI, hran + 1)[:-1] + PI / hran]; m.plate(sh, h + (.35 if i == 0 else .02), n.kamen, (0, y + h / 2 - (.175 if i == 0 else .01), 0), (-PI / 2, 0, 0), bev=.02, lobev=.018)
        for a, b in zip(sh, sh[1:] + sh[:1]): A, B = Vector((a[0], 0, -a[1])) * .985, Vector((b[0], 0, -b[1])) * .985; c = (A + B) / 2; m.box((B - A).length * .94, .02, .035, n.titan, (c.x, y + h + .002, c.z), (0, math.atan2(c.x, c.z), 0), bev=.005, lo=False); m.box((B - A).length * .5, .008, .014, n.jadro, (c.x * .955, y + h + .004, c.z * .955), (0, math.atan2(c.x, c.z), 0), bev=0, lo=False)
    return h * stupnu


def oblouk(m, n, mat, a, w, y0, y1, d, r=.05, sp=0., lseg=5, ln=9):
    """Lomený gotický oblouk v rovině natočené o a."""
    s, c = math.sin(a), math.cos(a); P = [(-w, y0, d), (-w * .98, y0 + (y1 - y0) * .5, d), (-w * .6, y0 + (y1 - y0) * .86, d), (0, y1, d), (w * .6, y0 + (y1 - y0) * .86, d), (w * .98, y0 + (y1 - y0) * .5, d), (w, y0, d)]
    with m.at((0, 0, 0), (0, a, 0)): m.tube(P, r, mat, n=30, seg=12, lseg=lseg, ln=ln)
    return m


def pistala(m, mat, at, h, r, rot=(0, 0, 0), lseg=7, jad=None):
    with m.at(at, rot): m.lathe([(r * .45, 0), (r, r * 2.4), (r, h - r * .5), (r * 1.14, h - r * .4), (r * 1.14, h), (r * .82, h), (r * .78, h - r * 2), (0, h - r * 2)], mat, lprof=[(r * .45, 0), (r, r * 2.4), (r * 1.06, h), (r * .8, h), (0, h - r * 2)], lseg=lseg, seg=26); (m.box(r * 1.1, r * .5, r * .3, jad, (0, r * 3.6, r * .92), bev=0, lo=False) if jad else None)
    return m


def koberec(m, n, w, l, at):
    """Cesta z tmavého skla lemovaná a členěná tenkými proužky světla (celá svítící plocha byla ve dne bílý flek)."""
    x, y, z = at; m.box(w, .012, l, n.cire, (x, y, z), bev=0, lo=False); m.mir(lambda k: m.box(.02, .014, l, n.jadro, (x + k * w * .46, y + .003, z), bev=0, lo=False)); k = max(2, round(l / .34)); [m.box(w * .8, .014, .012, n.jadro, (x, y + .003, z - l / 2 + l * (i + .5) / k), bev=0, lo=False) for i in range(k)]


def klenba():
    """Klenba: žebrová kupole z černého skla nad plovoucím srdcem, kolem věnec věží."""
    m, n = Model('klenba', 1280), N(); m.bone('telo'); h = podstavec(m, n, 2.4, .11, 8, 3)
    for i in range(8):
        a = i / 8 * 2 * PI; s, c = math.sin(a), math.cos(a); m.tube([(s * 1.95, h, c * 1.95), (s * 2.0, 1.2, c * 2.0), (s * 1.6, 2.5, c * 1.6), (s * .75, 3.45, c * .75), (0, 3.85, 0)], lambda t: .1 - .045 * t, n.titan, n=26, seg=14, lseg=6, ln=8); m.tube([(s * 2.06, h, c * 2.06), (s * 2.1, 1.2, c * 2.1), (s * 1.69, 2.55, c * 1.69), (s * .8, 3.54, c * .8)], .018, n.jadro, n=22, seg=8, lseg=3, ln=6, lo=i % 2 == 0)
        b = a + PI / 8; s2, c2 = math.sin(b), math.cos(b)
        # výplně kupole
        if i not in (0, 7): m.emit(lambda hi, a=a: pole(a + .06, a + PI / 4 - .06, 10 if hi else 3, 14 if hi else 4), n.sklo, bev=0, smooth=30)
        strep(m, n.sklo if i % 2 else n.sklo2, (s2 * 2.2, h - .1, c2 * 2.2), (s2 * 2.32, 2.05 - .35 * (i % 2), c2 * 2.32), .17, 6, 20 + i, (.15, .32)); m.box(.34, .3, .3, n.titan2, (s2 * 2.2, h + .1, c2 * 2.2), (0, b, 0), top=(.8, .8), bev=.03); m.plate([(-.12, 0), (.12, 0), (.08, .7), (0, .86), (-.08, .7)], .04, n.tym, (s * 2.12, .55, c * 2.12), (rad(-3), a, 0), bev=.012) if i % 2 == 0 else None
    m.lathe([(.3, 3.68), (.4, 3.8), (.3, 3.95), (.16, 4.05), (.1, 4.4), (0, 4.42)], n.titan, lprof=[(.3, 3.68), (.38, 3.84), (.14, 4.06), (0, 4.42)], lseg=10, seg=40); strep(m, n.cire, (0, 4.2, 0), (0, 5.3, 0), .13, 6, 3, (.2, .6)); prsten(m, n.svetly, .46, .035, (0, 4.05, 0), lseg=16); [strep(m, n.cire, (math.sin(a) * .46, 4.05, math.cos(a) * .46), (math.sin(a) * .72, 4.5, math.cos(a) * .72), .045, 5, i) for i, a in enumerate(np.linspace(0, 2 * PI, 7)[:-1])]
    # vstup
    m.box(.9, .06, 1.0, n.titan, (0, h + .02, 1.75), bev=.01); m.mir(lambda k: m.box(.12, .9, .16, n.titan2, (k * .5, h + .45, 2.0), top=(.8, .8), bev=.02)); koberec(m, n, .7, .9, (0, h + .055, 1.7))
    for i in range(5): pistala(m, n.svetly, (-.5 + i * .25, h + .1, -1.7), 1.5 + .35 * (2 - abs(i - 2)), .1, jad=n.jadro)
    m.bone('srdce', 'telo', (0, 1.55, 0)); strep(m, n.jadro2, (0, -.85, 0), (0, .95, 0), .34, 6, 8, (.42, .42)); prsten(m, n.titan, .74, .045, rot=(.25, 0, .1), lseg=18); prsten(m, n.svetly, .95, .025, rot=(-.35, 0, .2), lseg=20); m.pec = dict(ext=.07, aod=1.1); return m


def pole(a0, a1, nu, nv):
    """Skelná výplň kupole mezi dvěma žebry."""
    P = spline([(1.9, .4), (1.94, 1.2), (1.55, 2.44), (.73, 3.36), (.12, 3.72)], nv + 1); V, F = [], []
    for q in (0., .045):
        for i in range(nu + 1):
            a = a0 + (a1 - a0) * i / nu
            for j in range(nv + 1): r = P[j][0] - q + .06 * math.sin(PI * i / nu) * math.sin(PI * j / nv); V.append((math.sin(a) * r, P[j][1], math.cos(a) * r))
    k = nv + 1; o = (nu + 1) * k
    for i in range(nu):
        for j in range(nv): F += [(i * k + j, (i + 1) * k + j, (i + 1) * k + j + 1, i * k + j + 1), (o + i * k + j, o + i * k + j + 1, o + (i + 1) * k + j + 1, o + (i + 1) * k + j)]
    for j in range(nv): F += [(j, j + 1, o + j + 1, o + j), (nu * k + j, o + nu * k + j, o + nu * k + j + 1, nu * k + j + 1)]
    for i in range(nu): F += [(i * k, o + i * k, o + (i + 1) * k, (i + 1) * k), (i * k + nv, (i + 1) * k + nv, o + (i + 1) * k + nv, o + i * k + nv)]
    B = g_bm(V, F); bmesh.ops.recalc_face_normals(B, faces=B.faces[:]); return B


def majak():
    """Maják: trojboká věž, v koruně rotující zrcadla kolem světelného jádra."""
    m, n = Model('majak', 832), N(); m.bone('telo'); h = podstavec(m, n, .92, .1, 6, 2)
    for i in range(3):
        a = i / 3 * 2 * PI; s, c = math.sin(a), math.cos(a); m.tube([(s * .62, h, c * .62), (s * .42, 1.0, c * .42), (s * .27, 2.1, c * .27), (s * .4, 3.1, c * .4)], lambda t: .085 - .03 * t, n.titan, n=22, seg=14, lseg=6, ln=7); m.tube([(s * .7, h, c * .7), (s * .5, 1.0, c * .5), (s * .345, 2.1, c * .345)], .014, n.jadro, n=16, seg=8, lseg=3, ln=5); m.plate([(-.1, 0), (.1, 0), (.06, .6), (-.06, .6)], .03, n.tym, (s * .6, .45, c * .6), (rad(-13), a, 0), bev=.01); b = a + PI / 3; strep(m, n.sklo2, (math.sin(b) * .66, h - .05, math.cos(b) * .66), (math.sin(b) * .7, .95 + .2 * i, math.cos(b) * .7), .1, 5, 7 + i, (.15, .35))
    strep(m, n.sklo, (0, h, 0), (0, 2.75, 0), .23, 6, 4, (.1, .2)); [prsten(m, n.svetly, r, .022, (0, y, 0), lseg=14) for y, r in ((.95, .5), (1.55, .4), (2.15, .33))]; m.lathe([(.12, 2.65), (.42, 2.85), (.44, 2.92), (.3, 2.98), (0, 2.98)], n.titan2, lprof=[(.12, 2.65), (.43, 2.88), (0, 2.98)], lseg=12, seg=44)
    m.bone('korun', 'telo', (0, 3.45, 0)); m.ball(.17, n.jadro, lseg=9); [m.plate([(-.17, -.36), (.17, -.36), (.23, 0), (.14, .42), (-.14, .42), (-.23, 0)], .035, n.cire, (math.sin(a) * .4, 0, math.cos(a) * .4), (rad(-6), a + .3, 0), bev=.01) for a in (0, PI)]; prsten(m, n.titan, .42, .025, (0, -.4, 0), lseg=16); prsten(m, n.titan, .34, .022, (0, .46, 0), lseg=14); m.mir(lambda k: m.tube([(k * .42, -.4, 0), (k * .34, .46, 0)], .016, n.svetly, seg=8, lseg=4)); strep(m, n.cire, (0, .4, 0), (0, .85, 0), .07, 5, 5, (.3, .5)); m.pec = dict(ext=.04, aod=.6); return m


def kalich():
    """Kalich: skelný pohár nad průduchem, ladičky sráží páru na vodu."""
    m, n = Model('kalich', 896), N(); m.bone('telo'); prsten(m, n.kamen, 1.1, .2, (0, .05, 0), lseg=18, seg=64, k=(1.1, .9)); prsten(m, n.titan, 1.1, .05, (0, .25, 0), lseg=18, seg=64, k=(2.6, .5)); [m.box(.24, .012, .02, n.jadro, (math.sin(a) * 1.1, .278, math.cos(a) * 1.1), (0, a, 0), bev=0, lo=False) for a in np.linspace(0, 2 * PI, 13)[:-1]]
    for i in range(6): a = i / 6 * 2 * PI; s, c = math.sin(a), math.cos(a); m.tube([(s * 1.08, .2, c * 1.08), (s * .75, .6, c * .75), (s * .45, .95, c * .45)], lambda t: .06 - .02 * t, n.titan, n=14, seg=12, lseg=5, ln=4); ladicka_(m, n.svetly, (s * 1.12, .22, c * 1.12), .95, .11, .026, (0, a + PI / 2, 0), 5) if i % 2 == 0 else strep(m, n.sklo2, (s * 1.12, .12, c * 1.12), (s * 1.28, .95, c * 1.28), .085, 5, i, (.2, .4)); m.plate([(-.09, 0), (.09, 0), (.06, .42), (-.06, .42)], .03, n.tym, (s * .98, .32, c * .98), (rad(-40), a, 0), bev=.009) if i % 2 else None
    m.lathe([(.16, .82), (.3, .95), (.58, 1.2), (.86, 1.62), (.98, 2.05), (1.02, 2.06), (.92, 1.62), (.6, 1.12), (.3, 1.0), (0, .98)], n.sklo, lprof=[(.16, .82), (.4, 1.03), (.86, 1.62), (1.0, 2.06), (.88, 1.6), (.4, 1.04), (0, .98)], lseg=16, seg=60, smooth=50); prsten(m, n.svetly, 1.0, .03, (0, 2.06, 0), lseg=20, seg=70); m.cyl(.84, .84, .015, G('voda').done((.01, .05, .07), .03, 0., None, 0., 0.), (0, 1.6, 0), lseg=16, seg=48, bev=0); [m.tube([(math.sin(a) * .2, .86, math.cos(a) * .2), (math.sin(a) * .62, 1.2, math.cos(a) * .62), (math.sin(a) * .92, 1.64, math.cos(a) * .92), (math.sin(a) * 1.03, 2.06, math.cos(a) * 1.03)], .026, n.titan, n=16, seg=9, lseg=4, ln=5) for a in np.linspace(0, 2 * PI, 7)[:-1] + .5]; m.bone('jadro', 'telo', (0, 1.95, 0)); strep(m, n.jadro2, (0, -.3, 0), (0, .36, 0), .12, 6, 3, (.42, .42)); m.pec = dict(ext=.045, aod=.8); return m


def zkusebna():
    """Zkušebna: dvě řady lomených oblouků, mezi nimi plošina s rezonujícími deskami."""
    m, n = Model('zkusebna', 1152), N(); m.bone('telo'); h = podstavec(m, n, 1.92, .1, 8, 2); m.box(1.5, .05, 2.9, n.titan, (0, h + .02, 0), bev=.012); koberec(m, n, .56, 2.7, (0, h + .05, 0))
    for i, z in enumerate((-1.25, -.62, 0, .62, 1.25)):
        y = 2.7 - abs(i - 2) * .22 + (.3 if i == 2 else 0); oblouk(m, n, n.titan, 0, 1.25, h, y, z, .075, lseg=6, ln=11); oblouk(m, n, n.jadro, 0, 1.17, h, y - .1, z, .014, lseg=3, ln=9) if i % 2 == 0 else None
        if i < 4: m.mir(lambda k: m.plate([(z + .07, h), (z + .55, h), (z + .55, 1.35), (z + .31, 1.85), (z + .07, 1.35)], .04, n.sklo if i % 2 else n.sklo2, (1.24, 0, 0), (0, -PI / 2, 0), bev=.012)); m.mir(lambda k: m.plate([(z + .05, 0), (z + .57, 0), (z + .57, 1.2), (z + .05, 1.2)], .035, n.sklo, (1.16, 1.75, 0), (0, -PI / 2, 0), bev=.01) if False else m.emit(lambda hi: panel([(1.2, 1.6), (.98, 2.02), (.72, 2.28)], z + .05, z + .57), n.sklo, bev=0, smooth=30))
        strep(m, n.cire, (0, y - .05, z), (0, y + .55, z), .055, 5, i, (.2, .55))
    m.mir(lambda k: [strep(m, n.sklo2, (1.62, h - .1, z), (1.72, h + 1.15 - abs(z) * .3, z), .13, 5, int(z * 10) + 20, (.15, .35)) for z in (-.95, 0, .95)]); m.mir(lambda k: [m.plate([(-.13, 0), (.13, 0), (.09, .75), (0, .9), (-.09, .75)], .035, n.tym, (1.36, .55, z), (0, PI / 2, 0), bev=.01) for z in (-.62, .62)]); m.box(1.7, .5, .2, n.titan2, (0, h + .25, -1.45), top=(.92, .7), bev=.03, lobev=.024); [pistala(m, n.svetly, ((i - 3) * .22, h + .45, -1.5), 1.2 + .22 * (3 - abs(i - 3)), .085, jad=n.jadro) for i in range(7)]; m.mir(lambda k: ladicka_(m, n.svetly, (.62, h, 1.52), 1.0, .11, .028, lseg=5)); m.pec = dict(ext=.055, aod=.9); return m


def panel(P, z0, z1):
    """Lomený skleněný panel střechy z profilu [(x, y)…]."""
    V, F = [], []; k = len(P)
    for q in (0, .035):
        for z in (z0, z1): V += [(x - q * .6, y - q, z) for x, y in P]
    for j in range(k - 1): F += [(j, j + 1, k + j + 1, k + j), (2 * k + j, 3 * k + j, 3 * k + j + 1, 2 * k + j + 1), (j, 2 * k + j, 2 * k + j + 1, j + 1), (k + j, k + j + 1, 3 * k + j + 1, 3 * k + j)]
    F += [(0, k, 3 * k, 2 * k), (k - 1, 3 * k - 1, 4 * k - 1, 2 * k - 1)]; B = g_bm(V, F); bmesh.ops.recalc_face_normals(B, faces=B.faces[:]); return B


def kur():
    """Kůr: obří varhany ve třech vlnách píšťal, před nimi hrací stůl ze světla."""
    m, n = Model('kur', 1152), N(); m.bone('telo'); h = podstavec(m, n, 1.92, .1, 8, 2)
    for r, (R0, H0, k, w) in enumerate(((1.45, 3.7, 13, .13), (1.12, 2.7, 11, .11), (.82, 1.8, 9, .09))):
        for i in range(k): t = i / (k - 1) * 2 - 1; a = PI + t * 1.25; hh = H0 * (1 - .42 * abs(t) ** 1.3) * (1 if i % 2 else .93); pistala(m, n.svetly if (i + r) % 3 == 0 else n.titan if (i + r) % 3 == 1 else n.titan2, (math.sin(a) * R0, h + .2, math.cos(a) * R0), hh, w * (1.1 - .3 * abs(t)), (0, a + PI, 0), 7, n.jadro)
        prsten(m, n.titan2, R0, .09, (0, h + .22, 0), a0=PI - 1.35, a1=PI + 1.35, lseg=10, seg=50, k=(1.5, 1)); prsten(m, n.jadro, R0 - .13, .012, (0, h + .3, 0), a0=PI - 1.3, a1=PI + 1.3, lseg=10, seg=50)
    m.mir(lambda k: strep(m, n.sklo, (1.55, h - .1, -.15), (1.75, 3.1, -.35), .24, 6, 8, (.12, .3))); m.mir(lambda k: m.plate([(-.18, 0), (.18, 0), (.12, 1.3), (0, 1.55), (-.12, 1.3)], .05, n.tym, (1.42, .6, .12), (rad(-4), .5, 0), bev=.014)); m.mir(lambda k: strep(m, n.sklo2, (1.5, h - .1, .75), (1.62, 1.35, .8), .15, 5, 4, (.15, .35))); m.box(.85, .34, .36, n.titan, (0, h + .3, .62), top=(.9, .7), bev=.03, lobev=.024); m.box(.76, .03, .2, n.jadro, (0, h + .485, .66), (.35, 0, 0), bev=0); m.box(.92, .16, .5, n.kamen, (0, h + .08, .66), bev=.02); [m.box(.02, .012, .13, n.titan2, ((i - 8) * .042, h + .505, .68), (.35, 0, 0), lo=False, bev=0) for i in range(17)]
    m.bone('prst', 'telo', (0, 2.3, .55)); prsten(m, n.titan, .52, .035, rot=(PI / 2 - .3, 0, 0), lseg=18); prsten(m, n.jadro, .47, .01, rot=(PI / 2 - .3, 0, 0), lseg=16); strep(m, n.jadro2, (0, -.3, 0), (0, .34, 0), .13, 6, 4, (.42, .42)); m.pec = dict(ext=.055, aod=1.); return m


def rozeta():
    """Rozeta: stojaté kruhové okno do oblohy, vitráž z tmavého skla, uprostřed průchod."""
    m, n = Model('rozeta', 1152), N(); m.bone('telo'); h = podstavec(m, n, 1.92, .1, 8, 2); m.mir(lambda k: m.plate([(.55, 0), (1.55, 0), (1.45, .5), (1.2, 1.1), (1.0, .95), (.75, .55)], .62, n.titan2, (0, h, 0), (0, 0, 0), bev=.04, lobev=.032)); m.mir(lambda k: strep(m, n.sklo, (1.65, h - .1, 0), (1.95, 3.1, 0), .26, 6, 5, (.12, .32), (.8, 1.2))); m.mir(lambda k: m.plate([(-.14, 0), (.14, 0), (.1, 1.0), (0, 1.2), (-.1, 1.0)], .04, n.tym, (1.28, .35, .34), (rad(-3), .3, 0), bev=.012)); m.mir(lambda k: strep(m, n.sklo2, (1.25, h - .1, -.75), (1.4, 1.5, -.85), .17, 5, 9, (.15, .35))); m.box(1.2, .05, 1.5, n.titan, (0, h + .02, .75), bev=.012); koberec(m, n, .56, 1.4, (0, h + .05, .75))
    m.bone('okno', 'telo', (0, 2.55, 0)); prsten(m, n.titan, 1.5, .13, rot=(PI / 2, 0, 0), lseg=26, seg=96, k=(1, 1.7)); prsten(m, n.svetly, 1.34, .03, rot=(PI / 2, 0, 0), lseg=22, seg=80, k=(1, 4)); prsten(m, n.titan2, .5, .06, rot=(PI / 2, 0, 0), lseg=16, seg=60, k=(1, 1.8)); prsten(m, n.jadro, .43, .014, rot=(PI / 2, 0, 0), lseg=14, seg=50)
    for i in range(12):
        a = i / 12 * 2 * PI; b = a + PI / 12; s, c = math.sin(a), math.cos(a); m.tube([(s * .52, c * .52, 0), (s * 1.34, c * 1.34, 0)], .03, n.titan, seg=12, lseg=5); s2, c2 = math.sin(b), math.cos(b); w = .2; L_ = [(s2 * .62 - c2 * .07, c2 * .62 + s2 * .07), (s2 * .62 + c2 * .07, c2 * .62 - s2 * .07), (s2 * 1.1 + c2 * w, c2 * 1.1 - s2 * w), (s2 * 1.29, c2 * 1.29), (s2 * 1.1 - c2 * w, c2 * 1.1 + s2 * w)]; m.plate(L_, .05, (n.cire, n.sklo2, n.jadro2)[i % 3], (0, 0, 0), (0, 0, 0), bev=.012)
        if i % 2 == 0: strep(m, n.cire, (s * 1.55, c * 1.55, 0), (s * 1.92, c * 1.92, 0), .07, 5, i, (.2, .55)) if c > -.6 else None
    m.pec = dict(ext=.055, aod=.9); return m


def ladirna():
    """Ladírna: obří ladičky v kruhu, uprostřed brusný kotouč a paprsek."""
    m, n = Model('ladirna', 896), N(); m.bone('telo'); h = podstavec(m, n, 1.42, .1, 6, 2)
    for i, a in enumerate((.5, 2.1, 3.7, 5.3)): s, c = math.sin(a), math.cos(a); H = (2.75, 2.2, 2.5, 1.95)[i]; m.box(.3, .22, .3, n.titan2, (s * 1.0, h + .1, c * 1.0), (0, a, 0), top=(.75, .75), bev=.03); ladicka_(m, n.svetly if i % 2 else n.titan, (s * 1.0, h + .15, c * 1.0), H, .17, .05, (0, a + PI / 2, 0), 6); m.plate([(-.09, 0), (.09, 0), (.06, .5), (-.06, .5)], .03, n.tym, (s * 1.18, h + .1, c * 1.18), (rad(-6), a, 0), bev=.009)
    for i, a in enumerate((1.3, 2.9, 4.5, 6.1)): strep(m, n.sklo2 if i % 2 else n.sklo, (math.sin(a) * 1.12, h - .1, math.cos(a) * 1.12), (math.sin(a) * 1.24, 1.15 + .25 * (i % 2), math.cos(a) * 1.24), .13, 5, 3 + i, (.15, .35))
    m.lathe([(.5, 0), (.44, .1), (.3, .22), (.26, .5), (.34, .56), (.34, .62), (0, .62)], n.titan, (0, h, 0), lprof=[(.5, 0), (.28, .22), (.34, .6), (0, .62)], lseg=12, seg=44); m.bone('kotouc', 'telo', (0, h + .74, 0)); m.lathe([(.0, -.05), (.3, -.05), (.62, -.02), (.64, 0), (.62, .02), (.3, .05), (0, .05)], n.sklo, lprof=[(0, -.05), (.62, -.02), (.62, .02), (0, .05)], lseg=18, seg=64); prsten(m, n.svetly, .6, .02, lseg=18, seg=64); [m.box(.03, .02, .22, n.jadro, (math.sin(a) * .42, .045, math.cos(a) * .42), (0, a, 0), bev=0) for a in np.linspace(0, 2 * PI, 9)[:-1]]; m.bone('jadro', 'telo', (0, 1.85, 0)); strep(m, n.jadro2, (0, -.36, 0), (0, .44, 0), .15, 6, 5, (.42, .42)); prsten(m, n.titan, .36, .025, rot=(.3, 0, 0), lseg=14); m.pec = dict(ext=.045, aod=.8); return m


def cocka():
    """Čočka: obranná věž, broušená čočka v kardanovém závěsu."""
    m, n = Model('cocka', 768), N(); m.bone('telo'); h = podstavec(m, n, .92, .1, 6, 2); m.lathe([(.5, 0), (.42, .14), (.2, .3), (.15, .8), (.26, .98), (.28, 1.05), (0, 1.05)], n.titan, (0, h, 0), lprof=[(.5, 0), (.2, .28), (.15, .8), (.28, 1.02), (0, 1.05)], lseg=11, seg=44); [strep(m, n.sklo if i % 2 else n.sklo2, (math.sin(a) * .66, h - .08, math.cos(a) * .66), (math.sin(a) * .74, .72 + .12 * (i % 2), math.cos(a) * .74), .1, 5, i, (.18, .36)) for i, a in enumerate(np.linspace(0, 2 * PI, 7)[:-1] + .5)]; [m.plate([(-.08, 0), (.08, 0), (.05, .4), (-.05, .4)], .03, n.tym, (math.sin(a) * .42, h + .08, math.cos(a) * .42), (rad(-32), a, 0), bev=.009) for a in (0, 2 * PI / 3, 4 * PI / 3)]
    m.bone('vidlice', 'telo', (0, h + 1.05, 0)); m.lathe([(.2, 0), (.22, .03), (.14, .08), (0, .08)], n.titan2, lseg=10, seg=34); m.mir(lambda k: m.tube([(.05, .04, 0), (.4, .16, 0), (.5, .55, 0)], .04, n.titan, n=12, seg=12, lseg=5, ln=4)); m.bone('cocka', 'vidlice', (0, .58, 0)); prsten(m, n.titan, .43, .045, rot=(PI / 2, 0, 0), lseg=18, seg=64, k=(.8, 1.5)); m.lathe([(0, -.11), (.2, -.085), (.38, -.02), (.38, .02), (.2, .085), (0, .11)], n.cire, (0, 0, 0), (PI / 2, 0, 0), lprof=[(0, -.11), (.38, -.015), (.38, .015), (0, .11)], lseg=16, seg=52, smooth=60); m.ball(.09, n.jadro, (0, 0, -.3), lseg=7); [m.tube([(math.sin(a) * .42, math.cos(a) * .42, -.03), (math.sin(a) * .2, math.cos(a) * .2, -.3), (0, 0, -.34)], .018, n.svetly, n=8, seg=8, lseg=4, ln=3) for a in (.6, 2.7, 4.8)]; [strep(m, n.cire, (math.sin(a) * .47, math.cos(a) * .47, 0), (math.sin(a) * .64, math.cos(a) * .64, -.08), .028, 4, i) for i, a in enumerate((-.7, 0, .7))]; m.pec = dict(ext=.035, aod=.5); return m


def ladicka():
    """Ladička: prastará ladička z černého kovu, popraskaná, s rytými prstenci a jádrem v krku."""
    m, n = Model('ladicka', 1024), N(); st = sken('dark_rock_02', .5, (.8, .8, .85), .4, None, 0., .7); m.bone('telo'); m.lathe([(1.35, -.3), (1.4, .02), (1.2, .16), (1.0, .2), (.9, .38), (.6, .5), (0, .5)], st, lprof=[(1.35, -.3), (1.38, .04), (1.0, .2), (.6, .5), (0, .5)], lseg=11, seg=60); [strep(m, n.sklo2, (math.sin(a) * 1.1, -.05, math.cos(a) * 1.1), (math.sin(a) * 1.3, .5 + .2 * (i % 3), math.cos(a) * 1.3), .11, 5, i, (.2, .4)) for i, a in enumerate(np.linspace(0, 2 * PI, 9)[:-1])]; m.mir(lambda k: None)
    m.tube([(-.62, 5.4, 0), (-.62, 2.6, 0), (-.5, 1.75, 0), (0, 1.35, 0), (.5, 1.75, 0), (.62, 2.6, 0), (.62, 5.4, 0)], .2, n.titan2, n=44, seg=18, lseg=8, ln=13); m.lathe([(.4, .4), (.26, .7), (.2, 1.0), (.26, 1.3), (.3, 1.42)], n.titan2, lseg=10, seg=40); [prsten(m, n.svetly, .225, .03, (k * .62, y, 0), lseg=10, seg=40) for k in (-1, 1) for y in (2.7, 3.5, 4.3, 5.1)]; [m.box(.05, .5, .02, n.jadro, (k * .62, y, .195), bev=0) for k in (-1, 1) for y in (3.1, 3.9, 4.7)]; prsten(m, n.titan, .34, .05, (0, 1.0, 0), lseg=12); m.ball(.17, n.jadro2, (0, 1.38, .16), lseg=8); [strep(m, n.cire, (k * .62, 5.35, 0), (k * .66, 5.86, 0), .1, 5, 3 + k, (.2, .6)) for k in (-1, 1)]; m.pec = dict(ext=.05, aod=.9); return m


MODELY = dict(klenba=klenba, majak=majak, kalich=kalich, zkusebna=zkusebna, kur=kur, rozeta=rozeta, ladirna=ladirna, cocka=cocka, ladicka=ladicka)
