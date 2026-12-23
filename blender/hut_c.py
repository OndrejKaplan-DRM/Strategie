# Molot, druhá sada staveb: konstrukce z hut_b, ale každá stavba má vlastní barvu, nádrže, potrubí a znak, aby se poznala na první pohled.
# Původní vypečené modely jsou v assets/mod/puvodni a dají se zapnout v nastavení.
import hut_b, sada
from sada import *

ZLUTA, BILA, CERVENA, ORANZ = (.62, .34, .02), (.6, .6, .57), (.52, .032, .018), (.66, .18, .012)
MODRA, OLIVA, TYRKYS, OCEL = (.13, .32, .52), (.105, .118, .035), (.03, .4, .38), (.045, .062, .085)
FIALOVA = (.62, .22, 1.)
NAPISY = dict(KOVARNA='ARZENAL', VALCOVNA='KOMBINAT')


def nat(c, odreni=.42, rez=.3, spina=.5, seed=0, hrub=.42): return lambda: lak(c, odreni, rez, spina, .5, rough=hrub, seed=seed)
def chrom(): return ocel('Metal038', 1.5, (.93, .94, .96), .18, .03, metal=.5)      # čistý kov by ve hře odrážel jen tmavou zem a zčernal
@cached
def barva(c, spina=.35, rough=.5, seed=0):
    """Nátěr na tenkých deskách a značkách: skvrny, oděrky a špína, ale bez odřených hran (u tenkého plechu by odřely celou plochu)."""
    g = G('barva'); o = (seed * 1.7, seed * 2.9, seed); big = g.noise(1.8, 5, .62, o); mid = g.noise(9., 5, .64, o); cav = g.ao(.12, False, 8); q = g.mix(g.mul(g.step(big, .42, .74), spina), c, tuple(v * .45 for v in c)); q = g.mix(g.mul(g.step(mid, .66, .74), .55), q, (.07, .05, .036)); q = g.mix(g.mul(g.step(cav, .9, .35), .7), q, (.018, .015, .012)); return g.done(q, g.fmix(g.step(mid, .4, .7), rough, .78), 0., g.bump(mid, .25, .006))
def okna_bar(c): return {f'okn{i}': (lambda k=k: okno(k, c)) for i, k in enumerate((.08, .42, .7, .95))}


def nova(jmeno, paleta, navic, p=1.2):
    """Postaví stavbu z hut_b s jinými materiály a přidá na ni nové díly."""
    def f():
        sada.PALETA.clear(); sada.PALETA.update(paleta); puv, T_ = hut_b.sken, hut_b.Model; npis = T_.text; T_.text = lambda s, t, *a, **k: npis(s, NAPISY.get(t, t), *a, **k)
        if 'zed' in paleta: hut_b.sken = lambda ident, *a, **k: paleta['zed']() if ident == 'factory_wall' else puv(ident, *a, **k)
        try: m = hut_b.MODELY[jmeno](); m.use('telo'); navic(m, M(p))
        finally: hut_b.sken = puv; T_.text = npis; sada.PALETA.clear()
        return m
    return f


# ── znaky ─────────────────────────────────────────────────────────────────────────────────────────
def kruh(r, n=28, x=0., y=0., a0=0.): return [(x + math.cos(a0 + t) * r, y + math.sin(a0 + t) * r) for t in np.linspace(0, 2 * PI, n, endpoint=False)]
def otoc(P, a, x=0., y=0.): return [(x + p * math.cos(a) - q * math.sin(a), y + p * math.sin(a) + q * math.cos(a)) for p, q in P]
def ozubene(r, n=10, z=.2): return [(math.cos(2 * PI * (i + d) / n) * q, math.sin(2 * PI * (i + d) / n) * q) for i in range(n) for d, q in ((-.3, r), (-.2, r * (1 + z)), (.2, r * (1 + z)), (.3, r))]
KLADIVO = [[(-.62, .2), (-.5, .62), (.36, .62), (.62, .42), (.62, .2)], [(-.13, .22), (.13, .22), (.16, -.72), (-.16, -.72)]]
BLESK = [[(.14, .82), (-.46, -.08), (-.06, -.08), (-.2, -.82), (.46, .16), (.06, .16), (.34, .82)]]
NABOJ = [[(-.17, -.76), (.17, -.76), (.17, .06), (-.17, .06)], [(-.17, .17), (.17, .17), (.17, .32), (.1, .62), (0, .8), (-.1, .62), (-.17, .32)]]   # nábojnice a střela
NABOJE = [[(x + p, q * s) for p, q in t] for x, s in ((-.45, .72), (0, 1.), (.45, .72)) for t in NABOJ]                                              # tři vedle sebe; zkřížené vypadaly jako „zrušit“
BANKA = [[(-.17, .74), (.17, .74), (.17, .66), (.12, .66), (.12, .2), (.56, -.52), (.46, -.72), (-.46, -.72), (-.56, -.52), (-.12, .2), (-.12, .66), (-.17, .66)]]
VRTULE = [otoc([(0, .1), (.2, .3), (.17, .74), (0, .82), (-.13, .7), (-.08, .3)], q) for q in (0, 2 * PI / 3, 4 * PI / 3)]
STIT = [[(-.56, .62), (0, .76), (.56, .62), (.52, -.06), (.3, -.5), (0, -.76), (-.3, -.5), (-.52, -.06)]]


def tabule(m, mt, at, tvary, r=.42, deska=None, znak=None, ram=None, sklon=-42, otoceni=0., kulata=True, tl=.06):
    """Velký znak obrácený ke kameře: deska s obrubou a vystouplý tvar."""
    with m.at(at, (rad(sklon), otoceni, 0)):
        P = kruh(r, 14 if kulata else 4, a0=0 if kulata else PI / 4); H = kruh(r, 40) if kulata else P; import dilna
        m.emit(lambda hi: dilna.g_plate(H if hi else P, tl), deska, bev=.012); m.tube([(x, y, tl / 2) for x, y in kruh(r * .985, 45, a0=0)[:-1] + [(r * .985, 0)]], .02, ram, seg=8, lo=False) if kulata else None
        for t in tvary: m.plate([(x * r * .92, y * r * .92) for x, y in t], .03, znak, (0, 0, tl / 2 + .012), bev=.006, lo=False)


def mezikruzi(m, mat, r0, r1, at, n=64):
    """Malovaný kruh na zemi: ploché mezikruží bez víka."""
    import dilna; t = np.linspace(0, 2 * PI, n, endpoint=False); V = [(math.sin(a) * r, y, math.cos(a) * r) for r, y in ((r0, 0), (r1, 0), (r1, .006), (r0, .006)) for a in t]; F = [(k * n + i, k * n + (i + 1) % n, (k + 1) % 4 * n + (i + 1) % n, (k + 1) % 4 * n + i) for k in range(4) for i in range(n)]
    with m.at(at): b = dilna._bm(V, F); bmesh.ops.recalc_face_normals(b, faces=b.faces); m._obj(b, mat, False)


def pruhy(m, mat, x, z, y0, y1, r0, r1, n, seg=44, prvni=0):
    """Pruhy kolem svislého válce nebo mírného kužele (malované, jen v textuře)."""
    for i in range(prvni, n, 2): a, b = i / n, (i + 1) / n; m.lathe([(r0 + (r1 - r0) * a + .004, y0 + (y1 - y0) * a), (r0 + (r1 - r0) * b + .004, y0 + (y1 - y0) * b)], mat, (x, 0, z), seg=seg, lo=False)


# ── stavby ────────────────────────────────────────────────────────────────────────────────────────
def pec_(m, mt):
    """Konvertor: rez, žár a kladivo. Šachta dostane bílé pásy a prstenec roztaveného kovu."""
    b = barva(BILA, seed=7); m.lathe([(.742, 2.42), (.715, 2.62)], b, (-.2, .09, -.25), seg=72, lo=False); m.lathe([(.8, 1.56), (.785, 1.72)], b, (-.2, .09, -.25), seg=72, lo=False)
    m.lathe([(.85, .82), (.885, .86), (.885, .94), (.85, .98)], mt.vyhen, (-.2, .09, -.25), lprof=[(.85, .82), (.88, .9), (.85, .98)], lseg=14, seg=60)
    tabule(m, mt, (-.2, 2.05, .78), KLADIVO, .5, barva((.035, .03, .028), seed=5), barva((.72, .7, .64), seed=6), mt.rez, -30)
    [m.tube([(-.2 + k * .3, 1.75, .3), (-.2 + k * .3, 1.95, .72)], .025, mt.tmavy, seg=8, lseg=4) for k in (-1, 1)]


def kotelna_(m, mt):
    """Energoblok: žluté kotle, blesk a červenobílý komín."""
    r = barva(CERVENA, seed=2); pruhy(m, r, -.95, -.95, .82, 2.38, .206, .186, 5); m.lathe([(.214, 2.41), (.214, 2.505)], r, (-.95, 0, -.95), seg=44, lo=False)
    tabule(m, mt, (-.16, 1.42, .72), BLESK, .46, barva((.02, .02, .022), seed=3), svetlo((1., .74, .06), .85), mt.tm_ocel, -40)
    [m.tube([(-.16 + k * .26, .9, .45), (-.16 + k * .26, 1.28, .68)], .024, mt.tmavy, seg=8, lseg=4) for k in (-1, 1)]


def jimka_(m, mt):
    """Kondenzátor: chromová koule a kolena, fialové průzory a jádro helia-3."""
    v = svetlo(FIALOVA, .95); x, y, z = .92, .9, .82
    m.lathe([(.424, -.07), (.43, 0), (.424, .07)], v, (x, y, z), seg=48, lseg=14, lprof=[(.424, -.07), (.424, .07)]) if False else m.tube([(x + math.sin(t) * .43, y + .13, z + math.cos(t) * .43) for t in np.linspace(0, 2 * PI, 49)], .02, v, seg=8, lo=False)
    for k in (-.5, .1, .7): m.cyl(.085, .085, .02, v, (x + math.sin(k) * .415, y - .08, z + math.cos(k) * .415), (PI / 2, k, 0), seg=20, lo=False)
    m.tube([(-.35 + math.sin(t) * .52, 2.312, -.2 + math.cos(t) * .52) for t in np.linspace(0, 2 * PI, 49)], .017, v, seg=8, lo=False); m.lathe([(0, .3), (.16, .3), (.2, .34)], svetlo((.42, .12, .8), .55), (-.35, 1.4, -.2), seg=40, lo=False)
    # tři kuličky jádra na tabuli
    tabule(m, mt, (-.42, 1.18, .82), [], .42, barva((.03, .022, .045), seed=4), v, chrom(), -36)
    with m.at((-.42, 1.18, .82), (rad(-36), 0, 0)):
        for q, c in ((PI / 2, 1), (PI / 2 + 2.09, 1), (PI / 2 - 2.09, 0)): m.ball(.13, v if c else chrom(), (math.cos(q) * .135, math.sin(q) * .135, .05), seg=26, lo=False)
        m.tube([(math.cos(t) * .33, math.sin(t) * .15, .06) for t in np.linspace(0, 2 * PI, 41)], .014, v, seg=8, lo=False, r=(0, 0, .5))


def kovarna_(m, mt):
    """Arzenál: olivová hala, tři náboje na tabuli a naskládané granáty."""
    tabule(m, mt, (.36, 1.62, .98), NABOJE, .44, barva((.55, .52, .4), seed=5), barva((.4, .03, .015), seed=6), mt.tmavy, -36)
    [m.tube([(.36 + k * .24, 1.25, .8), (.36 + k * .24, 1.5, .95)], .024, mt.tmavy, seg=8, lseg=4) for k in (-1, 1)]
    hrot = barva((.42, .035, .015), seed=8)
    for i in range(2):
        for j in range(4): a = (-1.62 + j * .215, .09, 1.24 + i * .24); m.lathe([(.075, 0), (.085, .02), (.085, .34), (.078, .36)], mt.mosaz, a, seg=20, lseg=6, lprof=[(.085, 0), (.08, .36)]); m.lathe([(.078, .36), (.07, .44), (.04, .54), (0, .58)], hrot, a, seg=20, lseg=6, lprof=[(.08, .36), (.055, .5), (0, .58)])
    for i, (x, z, h) in enumerate(((1.1, 1.52, 0), (1.5, 1.52, 0), (1.3, 1.5, .2))): m.box(.36, .19, .3, barva(OLIVA, seed=9), (x, .19 + h, z), bev=.014); m.box(.26, .05, .01, barva(ZLUTA, seed=1), (x, .2 + h, z + .152), lo=False)


def valcovna_(m, mt):
    """Kombinát: tmavá ocel, oranžový jeřáb, mosazné potrubí a ozubené kolo na střeše."""
    o = barva(ORANZ, seed=5); t = barva((.02, .024, .03), seed=6)
    with m.at((-.65, 2.2, -.1), (rad(-90), 0, 0)):
        import dilna
        m.emit(lambda hi: dilna.g_plate(ozubene(.62, 12, .2) if hi else kruh(.72, 12), .12), o, bev=.014); m.cyl(.3, .3, .02, t, (0, 0, .052), (PI / 2, 0, 0), seg=36, lo=False); m.cyl(.13, .13, .05, mt.mosaz, (0, 0, .05), (PI / 2, 0, 0), seg=24, lo=False)
        for q in np.linspace(0, 2 * PI, 7)[:-1]: m.cyl(.075, .075, .02, t, (math.cos(q) * .45, math.sin(q) * .45, .052), (PI / 2, 0, 0), seg=18, lo=False)
    m.box(1.3, .1, .9, mt.tmavy, (-.65, 2.1, -.1), bev=.02)
    trubka(m, mt, [(.62, 1.7, -1.62), (.62, 2.0, -1.2), (.62, 2.0, .6), (.62, 1.3, 1.0)], .075, mt.mosaz, n=26, ln=8); trubka(m, mt, [(.46, .5, 1.42), (.62, .6, 1.42), (.62, 1.2, 1.2)], .06, mt.mosaz, n=12, ln=4, prir=False)


def dok_(m, mt):
    """Aerodok: bílá a modrá, přistávací kruh, červenobílé šachovnice a větrný rukáv."""
    b, r, y = barva(BILA, seed=3), barva(CERVENA, seed=4), barva(ZLUTA, seed=2)
    mezikruzi(m, y, 1.2, 1.56, (0, .104, 0)); mezikruzi(m, b, 1.02, 1.12, (0, .104, 0))
    for k in (-1, 1): m.box(.12, .008, 1.0, b, (k * .34, .108, 0), lo=False, bev=0)
    m.box(.6, .008, .12, b, (0, .108, 0), lo=False, bev=0)
    for k in (1, -1):
        for i in range(4):
            for j in range(3):
                if (i + j) % 2: m.box(.152, .115, .01, r, (k * 1.25 - .228 + i * .152, 3.505 + j * .115, .105), lo=False, bev=0); m.box(.152, .01, .2, r, (k * 1.25 - .228 + i * .152, 3.848, -.4 + j * .2), lo=False, bev=0)
    # rukáv na stožáru
    m.tube([(-1.72, .1, 1.72), (-1.72, 1.9, 1.72)], .024, b, seg=10, lseg=5)
    for i in range(5): a, c = .15 - i * .016, .134 - i * .016; m.lathe([(a, 0), (c, .15)], r if i % 2 == 0 else b, (-1.70 + i * .143, 1.78 - i * .045, 1.72), (0, 0, -PI / 2 - .3), seg=22, lseg=7)


def rysovna_(m, mt):
    """Blok VX: bílá laboratoř, tyrkysové sklo, baňka a tenké chromové trubky."""
    c = chrom(); v = svetlo((.1, 1., .86), .9)
    tabule(m, mt, (-.35, 1.62, .82), BANKA, .44, barva((.62, .63, .61), seed=5), svetlo((.03, .62, .55), .75), c, -38)
    [m.tube([(-.35 + k * .24, 1.32, .66), (-.35 + k * .24, 1.5, .78)], .022, mt.tmavy, seg=8, lseg=4) for k in (-1, 1)]
    for i in range(3): trubka(m, mt, [(.66, .3 + i * .16, .72), (1.02 + i * .05, .3 + i * .16, .5), (1.02 + i * .05, .3 + i * .16, -.7), (.66, .5 + i * .16, -1.0)], .036, c, n=22, ln=7, prir=False)
    for i, x in enumerate((.98, 1.24)): m.lathe([(.12, 0), (.13, .03), (.13, .42), (.09, .52), (.03, .56)], c, (x, .1, -.45), seg=26, lseg=8, lprof=[(.13, 0), (.13, .44), (0, .56)]); m.lathe([(.133, .14), (.133, .3)], v, (x, .1, -.45), seg=26, lo=False)


def baterie_(m, mt):
    """Bastion: světlý beton, žlutočerný věnec a zaměřovací kříž."""
    m.lathe([(.845, .1), (.87, .12), (.862, .2), (.84, .22)], mt.prouzky, seg=60, lo=False); mezikruzi(m, mt.prouzky, .57, .7, (0, .56, 0))


# ── nový bunkr ────────────────────────────────────────────────────────────────────────────────────
def kasemata():
    """Kasemata: nízký osmiboký bunkr. Zkosený beton, pancéřové štíty v barvě hráče, žhnoucí střílny dokola, vrata a na střeše kontrolka za každého muže posádky."""
    m, mt = Model('kasemata', 1024), M(1.2); m.bone('telo'); zaklad(m, mt, 2.92, 2.92, .08, .62, pruh=False)
    be, tm = beton(.5, 1), lak((.045, .05, .045), .5, .4, .7, .4, seed=5); O = PI / 8
    osm = lambda r, a=O: [(math.cos(a + i * PI / 4) * r, math.sin(a + i * PI / 4) * r) for i in range(8)]
    # zkosený sokl, prstenec se střílnami, převislá střecha a kopule
    m.lathe([(1.45, 0), (1.4, .1), (1.27, .34), (1.22, .38), (1.02, .84), (.98, .88), (.8, .98), (.7, .98)], be, (0, .06, 0), (0, O, 0), seg=8, lseg=8, smooth=20, lprof=[(1.45, 0), (1.4, .1), (1.24, .38), (1., .88), (.8, .98), (0, .98)])
    m.lathe([(.8, .96), (.82, 1.02), (.74, 1.2), (.5, 1.34), (0, 1.38)], mt.tym, (0, .1, 0), (0, O, 0), seg=48, lseg=16, lprof=[(.82, .98), (.74, 1.2), (.48, 1.34), (0, 1.38)]); m.lathe([(.83, .98), (.88, 1.0), (.88, 1.05), (.82, 1.07)], mt.tm_ocel, (0, .1, 0), seg=60, lo=False); m.rivets([(math.sin(t) * .8, 1.17, math.cos(t) * .8) for t in np.linspace(0, 2 * PI, 33)[:-1]], .016, mt.tm_ocel)
    zar = svetlo((1., .5, .12), .95)
    for i in range(8):
        t = i * PI / 4
        with m.at((0, 0, 0), (0, t, 0)):
            # sloupek na hraně, střílna uprostřed stěny
            if i == 4: continue                                                               # vzadu jsou vrata
            with m.at((0, .69, 1.035), (rad(-24), 0, 0)):                                      # rám střílny leží na zkosené stěně
                m.box(.66, .27, .1, tm, (0, 0, 0), bev=.022, lobev=.018); m.box(.52, .13, .02, zar, (0, -.005, .048), bev=0, lobev=0); m.plate([(-.36, 0), (.36, 0), (.33, .12), (-.33, .12)], .045, mt.tym, (0, .075, .05), (rad(58), 0, 0), bev=.012, lobev=.0); m.box(.6, .05, .1, tm, (0, -.105, .06), bev=.012, lo=False); [m.box(.035, .14, .05, tm, (k * .13, 0, .05), bev=.008, lo=False) for k in (-1, 1)]; [m.cyl(.018, .018, .02, mt.tm_ocel, (x, y, .05), (PI / 2, 0, 0), lo=False, bev=.003, seg=8) for x in (-.295, .295) for y in (-.08, .06)]
            m.box(.62, .035, .12, mt.prouzky if i % 2 == 0 else tm, (0, .43, 1.27), (rad(20), 0, 0), bev=.008, lo=False)
    # vrata vzadu na straně, aby byla vidět z boku
    with m.at((0, 0, 0), (0, PI, 0)): m.box(.76, .72, .34, be, (0, .42, 1.1), bev=.03, lobev=.024); m.box(.52, .54, .04, tm, (0, .36, 1.28), bev=.012); m.box(.6, .09, .06, mt.prouzky, (0, .69, 1.28), bev=.01); m.cyl(.07, .07, .04, mt.chrom, (0, .38, 1.3), (PI / 2, 0, 0), seg=20, lo=False)
    # poklop, periskop, větrák, anténa
    m.cyl(.2, .2, .05, mt.tm_ocel, (-.3, 1.4, -.12), (0, 0, .2), seg=28, lseg=9); m.tube([(-.38, 1.46, -.12), (-.22, 1.49, -.12)], .014, mt.ocel, seg=8, lo=False); m.cyl(.04, .04, .34, tm, (.32, 1.34, -.3), seg=16, lseg=6); m.box(.1, .12, .13, tm, (.32, 1.71, -.29), bev=.014); m.box(.075, .06, .012, mt.sklo, (.32, 1.72, -.222), lo=False, bev=0); m.tube([(.12, 1.36, -.5), (.12, 2.2, -.56)], .01, mt.tmavy, seg=6, lseg=3); vyfuk(m, mt, (-.42, 1.18, -.55), .06, .26, mat=chrom(), lseg=6)
    # čtyři kontrolky posádky vpředu na kopuli: tmavá objímka v těle, světlo je vlastní kost
    for i in range(4):
        t = (i - 1.5) * .36; q = (math.sin(t) * .62, 1.352, math.cos(t) * .62)
        m.use('telo'); m.cyl(.085, .075, .05, tm, q, (rad(34) * math.cos(t), 0, -rad(34) * math.sin(t)), seg=22, lseg=8)
        if i == 0: m.bone('sv0', 'telo', q); m.lathe([(.056, .03), (.056, .06), (.036, .075), (0, .08)], svetlo((.42, 1., .3), 1.), (0, 0, 0), (rad(34) * math.cos(t), 0, -rad(34) * math.sin(t)), seg=20, lseg=8, lprof=[(.056, .03), (.05, .065), (0, .08)])
        else: m.bone(f'sv{i}', 'telo', q); m.repeat('sv0', f'sv{i}')
    m.use('telo'); m.pec = dict(ext=.05, aod=.8); return m


sada.PALETA.clear()
MODELY = dict(
    pec=nova('pec', dict(lak=nat((.19, .05, .022), .55, .8, .6, 1), pisek=nat((.3, .23, .13), .5, .5, .6, 3)), pec_, 1.5),
    kotelna=nova('kotelna', dict(lak=nat(ZLUTA, .4, .3, .5, 2), cerv=nat(ZLUTA, .4, .3, .5, 4), rez=nat(BILA, .4, .35, .5, 5), pisek=nat((.3, .24, .12), .5, .4, .6, 3)), kotelna_),
    jimka=nova('jimka', dict(lak=nat((.13, .17, .21), .4, .15, .5, 2), pisek=chrom, rez=chrom, mosaz=lambda: ocel('Metal053B', 1.4, (.62, .34, .2), .5, 0.), pisvit=lambda: svetlo(FIALOVA, .9)), jimka_),
    kovarna=nova('kovarna', dict(lak=lambda: barva((.15, .17, .04), .5, .55, 2), pisek=nat((.36, .31, .18), .4, .3, .5, 3), rez=nat((.05, .052, .046), .5, .5, .6, 5), vlnity=nat((.17, .175, .07), .4, .35, .6, 6)), kovarna_, 1.3),
    valcovna=nova('valcovna', dict(lak=nat(OCEL, .45, .3, .55, 2), pisek=nat(ORANZ, .45, .3, .5, 3), rez=lambda: ocel('Metal053B', 1.4, (.66, .42, .15), .6, 0.), vlnity=nat((.085, .1, .125), .4, .4, .6, 6)), valcovna_, 1.4),
    dok=nova('dok', dict(lak=nat(BILA, .4, .25, .5, 2), pisek=nat(MODRA, .4, .25, .5, 3), rez=chrom), dok_, 1.3),
    rysovna=nova('rysovna', dict(zed=nat((.6, .61, .6), .25, .12, .4, 2, .3), pisek=nat((.55, .56, .55), .3, .15, .4, 3), rez=chrom, tmavy=nat((.09, .11, .12), .4, .2, .5, 4), **okna_bar((.02, .5, .46))), rysovna_),
    baterie=nova('baterie', dict(lak=nat((.075, .08, .086), .4, .3, .5, 2)), baterie_, .9),
    kasemata=kasemata,
)
