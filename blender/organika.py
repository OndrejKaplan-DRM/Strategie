# Živé tvary: hladce spojené elipsoidy a kužely → síť, jemný povrch, váhy kostí. Materiály mokrého krunýře, kůže a blan.
from dilna import *
from scipy import ndimage
from scipy.spatial import cKDTree
from skimage import measure

_L = np.random.default_rng(7).random((48, 48, 48)).astype(np.float32)


def sum3(P, f, okt=4, seed=0., r=.5):
    """Fraktální šum 0–1 v bodech P."""
    P = np.asarray(P, np.float32); out = np.zeros(len(P), np.float32); a, s = 1., 0.
    for i in range(okt): q = (P * f * 2 ** i + seed * 7.13 + i * 11.7).T; out += a * ndimage.map_coordinates(_L, q, order=1, mode='grid-wrap'); s += a; a *= r
    return out / s


def bunky(P, f, seed=0):
    """Worleyho buňky: vzdálenost k nejbližšímu a druhému bodu, číslo buňky."""
    P = np.asarray(P) * f; a, b = np.floor(P.min(0)).astype(int) - 1, np.ceil(P.max(0)).astype(int) + 1; g = np.stack(np.meshgrid(*[np.arange(x, y) for x, y in zip(a, b)], indexing='ij'), -1).reshape(-1, 3); r = np.random.default_rng(seed + 1).random((len(g), 3)); t = cKDTree(g + r); d, i = t.query(P, 2, workers=-1); return d[:, 0], d[:, 1], i[:, 0]


def ell(P, c, r, M=None):
    q = P - np.asarray(c, np.float32); q = q @ M if M is not None else q; r = np.asarray(r, np.float32); k0 = np.sqrt(((q / r) ** 2).sum(1)); k1 = np.sqrt(((q / r ** 2) ** 2).sum(1)); return k0 * (k0 - 1) / np.maximum(k1, 1e-6)


def kuz(P, a, b, ra, rb):
    a, b = np.asarray(a, np.float32), np.asarray(b, np.float32); ba = b - a; h = np.clip(((P - a) @ ba) / max(1e-9, float(ba @ ba)), 0, 1); return np.sqrt((((P - a) - h[:, None] * ba) ** 2).sum(1)) - (ra + (rb - ra) * h)


def smin(a, b, k):
    if k <= 0: return np.minimum(a, b)
    h = np.maximum(k - np.abs(a - b), 0) / k; return np.minimum(a, b) - h * h * k * .25


class Org:
    """Sbírá tvary s čísly kostí, pak z nich udělá jednu síť (jemnou i hrubou)."""
    def __init__(s, m, k=.05): s.m, s.k, s.p = m, k, []
    def _q(s, bone): return s.m.bi[bone] if bone is not None else s.m.cur
    def _g(s, p): M = T(s.m.bones[s.m.cur]['a']) @ s.m.st[-1]; return np.array(M @ Vector(p)), M
    def el(s, c, r, rot=(0, 0, 0), bone=None, k=None, minus=False):
        c, M = s._g(c); q = np.array((M @ R(*rot)).to_3x3()); sc = np.linalg.norm(q[:, 0]); s.p.append(('e', c, np.array(r) * sc, q / np.linalg.norm(q, axis=0), s._q(bone), k, minus)); return s
    def ko(s, a, b, ra, rb, bone=None, k=None, minus=False): s.p.append(('k', s._g(a)[0], s._g(b)[0], (ra, rb), s._q(bone), k, minus)); return s
    def sp(s, pts, r, n=10, bone=None, k=None, kosti=None):
        """Hadice kuželů přes křivku; r = funkce t → poloměr nebo seznam; kosti = seznam jmen podél délky."""
        P = spline(pts, n); f = r if callable(r) else (lambda t: float(np.interp(t, np.linspace(0, 1, len(r)), r)))
        for i in range(n - 1): t0, t1 = i / (n - 1), (i + 1) / (n - 1); s.ko(P[i], P[i + 1], f(t0), f(t1), kosti[min(len(kosti) - 1, int((t0 + t1) / 2 * len(kosti)))] if kosti else bone, k)
        return s
    def mir(s, fn):
        for k in (1, -1): s.m.st.append(s.m.st[-1] @ S(k, 1, 1)); fn(k); s.m.st.pop()
    def _d(s, q, P):
        t, a, b, c = q[:4]; return ell(P, a, b, c.astype(np.float32)) if t == 'e' else kuz(P, a, b, *c)
    def pole(s, P):
        d = None
        for q in s.p:
            if q[6]: continue
            e = s._d(q, P); d = e if d is None else smin(d, e, s.k if q[5] is None else q[5])
        for q in s.p:
            if q[6]: d = -smin(-d, s._d(q, P), s.k * .5 if q[5] is None else q[5])
        return d
    def sit(s, vox):
        lo, hi = np.full(3, 1e9), np.full(3, -1e9)
        for q in s.p:
            if q[6]: continue
            for c, r in (((q[1], q[2].max()),) if q[0] == 'e' else ((q[1], q[3][0]), (q[2], q[3][1]))): lo, hi = np.minimum(lo, c - r), np.maximum(hi, c + r)
        lo, hi = lo - vox * 4, hi + vox * 4; n = np.ceil((hi - lo) / vox).astype(int) + 1; ax = [lo[i] + np.arange(n[i]) * vox for i in range(3)]; D = np.empty(n, np.float32)
        for i in range(0, n[0], 12): G_ = np.stack(np.meshgrid(ax[0][i:i + 12], ax[1], ax[2], indexing='ij'), -1).reshape(-1, 3).astype(np.float32); D[i:i + 12] = s.pole(G_).reshape(-1, n[1], n[2])
        V, F, _, _ = measure.marching_cubes(D, 0., spacing=(vox,) * 3); V = V + lo; F = F[:, ::-1] if _obj(V, F) < 0 else F; return hladit(V, F, 6), F
    def hotovo(s, mat, vox=.016, lo=900, disp=None, skin=False, wav=0., smooth=180, lovox=None, uzav=True, matfn=None):
        """disp(P, N) → posun ven; skin = hladké váhy mezi dvěma nejbližšími kostmi."""
        m = s.m; V, F = s.sit(vox); H = V
        if disp: N = normaly(V, F); H = V + N * np.asarray(disp(V, N))[:, None]
        s.V, s.F = H, F; keep = m.st; m.st = [Matrix.Identity(4)]; cur = m.cur; a = np.array(m.bones[cur]['a']); o = m.sit(H - a, F, mat, None, smooth=smooth)
        if lo:
            W, E = (V, F) if (lovox or vox * 1.9) <= vox else s.sit(lovox or vox * 1.9)
            if disp: N = normaly(W, E); W = W + N * np.asarray(disp(W, N))[:, None] * .6
            m.sit(W - a, E, mat, lo, wav=wav, smooth=smooth, hi=False); l = m.lo[-1]
            if skin: s.vahy(l)
        m.st = keep; return o
    def _bvh(s):
        from mathutils.bvhtree import BVHTree
        if not hasattr(s, 'T'): s.T = BVHTree.FromPolygons([tuple(v) for v in s.V], [tuple(int(i) for i in f) for f in s.F])
        return s.T
    def na(s, x, z, y=9.):
        """Bod a normála povrchu shora nad (x, z)."""
        p, n, _, _ = s._bvh().ray_cast(Vector((x, y, z)), Vector((0, -1, 0))); return (p, n) if p else (Vector((x, 0, z)), Vector((0, 1, 0)))
    def bok(s, a, y, r=9., c=(0, 0)):
        """Bod a normála povrchu zboku: úhel a kolem svislice, výška y."""
        d = Vector((math.sin(a), 0, math.cos(a))); p, n, _, _ = s._bvh().ray_cast(Vector((c[0], y, c[1])) + d * r, -d); return (p, n) if p else (None, None)
    def vahy(s, l, sir=.09):
        me = l.data; n = len(me.vertices); V = np.zeros(n * 3, np.float32); me.vertices.foreach_get('co', V); V = V.reshape(-1, 3); P = np.stack([V[:, 0], V[:, 2], -V[:, 1]], 1); D = {}
        for q in s.p:
            if q[6]: continue
            e = s._d(q, P); D[q[4]] = np.minimum(D[q[4]], e) if q[4] in D else e
        k = np.array(list(D)); M = np.stack([D[i] for i in k], 1); o = np.argsort(M, 1); b0 = k[o[:, 0]]; b1 = k[o[:, 1]] if M.shape[1] > 1 else b0; d0 = np.take_along_axis(M, o[:, :1], 1)[:, 0]; d1 = np.take_along_axis(M, o[:, 1:2], 1)[:, 0] if M.shape[1] > 1 else d0 + 9; w = .5 + .5 * np.clip((d1 - d0) / sir, 0, 1); w = np.where(w > .97, 1., w)
        for nm, v, t in (('bon', b0, np.int32), ('bo2', b1, np.int32), ('vah', w, np.float32)): me.attributes[nm].data.foreach_set('value', np.ascontiguousarray(v.astype(t)))
        s.m.skin = True


def _obj(V, F): a, b, c = V[F[:, 0]], V[F[:, 1]], V[F[:, 2]]; return float((a * np.cross(b, c)).sum())


def normaly(V, F):
    n = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); N = np.zeros_like(V); [np.add.at(N, F[:, i], n) for i in range(3)]; return N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)


def hladit(V, F, it=6):
    from scipy import sparse
    n = len(V); i = np.concatenate([F[:, 0], F[:, 1], F[:, 2], F[:, 1], F[:, 2], F[:, 0]]); j = np.concatenate([F[:, 1], F[:, 2], F[:, 0], F[:, 0], F[:, 1], F[:, 2]]); A = sparse.csr_matrix((np.ones(len(i), np.float32), (i, j)), (n, n)); A.data[:] = 1; D = sparse.diags(1 / np.maximum(np.asarray(A.sum(1)).ravel(), 1)); L = D @ A
    for k in range(it): V = V + .5 * (L @ V - V); V = V - .52 * (L @ V - V)
    return V


# ── materiály ─────────────────────────────────────────────────────────────────────────────────────
@cached
def krunyr(a=(.018, .022, .02), b=(.085, .06, .04), c=(.24, .19, .13), sc=1., rough=.28, emi=(.1, 1., .72), e=0., team=0., seed=0, pruh=1.6, bump=1., mokro=.6, porost=()):
    """Mokrý chitin: a tmavý základ, b skvrny, c odřené hrany, emi světélkující tečky, team = pruhy v barvě hráče na hřbetě."""
    g = G('krunyr'); o = (seed * 3.1, seed * 1.7, seed * 2.3); big = g.noise(2.6 * sc, 5, .6, o); mid = g.noise(9. * sc, 5, .62, o); jem = g.noise(34. * sc, 3, .6, o); sk = g.tex('Leather037', 'disp', 2.4 * sc, o); ed = g.edge(.045); cav = g.ao(.14, False, 8); col = g.mix(g.step(g.add(g.mul(big, .7), g.mul(mid, .4)), .5, .72), a, b); col = g.mix(1., col, g.mix(1., (1, 1, 1), g.add(.62, g.mul(jem, .76)), 'MULTIPLY'), 'MULTIPLY')
    for i, pc in enumerate(porost):                                       # nárosty: řasy, houby, koralinky
        q = g.step(g.add(g.mul(g.noise((1.7 + i * .5) * sc, 5, .62, (seed + 3.3 * i, 5 + i, 2)), .8), g.mul(mid, .3)), .6, .68); col = g.mix(g.mul(q, .85), col, g.mix(jem, tuple(x * .45 for x in pc), tuple(min(1, x * 1.5) for x in pc)))
    vv = g.n('ShaderNodeTexVoronoi', feature='F1'); g.l(g.map(24. * sc, o), vv.inputs['Vector']); vv.inputs['Scale'].default_value = 1.; hrb = g.mul(g.step(vv.outputs['Distance'], .42, .08), g.step(big, .38, .55)); col = g.mix(g.mul(hrb, .5), col, c); por = g.step(g.noise(70. * sc, 2, .5, o), .62, .72); col = g.mix(g.mul(por, .55), col, (.008, .007, .007))
    w = g.step(g.add(g.mul(ed, .75), g.mul(mid, .5)), .72, 1.02); col = g.mix(g.mul(w, .75), col, c); gm = g.step(cav, .92, .3); tm = 0.
    if team:
        nz = g.n('ShaderNodeSeparateXYZ'); g.l(g.n('ShaderNodeNewGeometry').outputs['Normal'], nz.inputs[0]); q = g.noise((pruh * 1.1, pruh * 2.6, pruh * 1.1), 3, .5, (seed + 3, 1, 7)); f = g.mul(g.step(q, .5, .57), g.step(nz.outputs[2], .15, .55)); f = g.mul(f, g.math('SUBTRACT', 1., g.mul(gm, .9))); tm = g.mul(f, team); col = g.mix(tm, col, g.mix(1., (.33, .33, .33), g.add(.6, g.mul(mid, .8)), 'MULTIPLY'))
    col = g.mix(g.mul(gm, .88), col, (.006, .006, .007)); ro = g.fmix(g.mul(mid, mokro), rough + .16, rough - .12); ro = g.fmix(w, ro, .5); em = 0.
    if e:
        v = g.n('ShaderNodeTexVoronoi', feature='F1'); g.l(g.map(11. * sc, o), v.inputs['Vector']); v.inputs['Scale'].default_value = 1.; t = g.mul(g.step(v.outputs['Distance'], .2, .07), g.step(g.noise(3.2 * sc, 3, .5, (seed, 9, 4)), .5, .58)); em = g.mul(t, e); col = g.mix(t, col, emi); ro = g.fmix(t, ro, .3)
    return g.done(col, ro, 0., g.bump(g.add(g.add(g.mul(sk, .7), g.mul(hrb, .5)), g.add(g.mul(mid, .6), g.add(g.mul(jem, .22), g.mul(por, -.2)))), .95 * bump, .024, g.bevel(.012)), tm, em)


@cached
def kuze(a=(.03, .045, .05), b=(.12, .1, .085), sc=1., rough=.3, emi=(.12, .95, .8), zil=0., team=0., seed=0, bump=.8, brich=None):
    """Hladká mokrá kůže se skvrnami a světélkujícími žilkami; brich = světlejší barva zespodu."""
    g = G('kuze'); o = (seed * 2.7, seed * 1.3, seed * 3.9); big = g.noise(1.9 * sc, 6, .62, o); mid = g.noise(8. * sc, 5, .6, o); jem = g.noise(40. * sc, 3, .6, o); sk = g.tex('Leather030', 'disp', 2. * sc, o); cav = g.ao(.18, False, 8); nz = g.n('ShaderNodeSeparateXYZ'); g.l(g.n('ShaderNodeNewGeometry').outputs['Normal'], nz.inputs[0]); col = g.mix(g.step(g.add(g.mul(big, .8), g.mul(mid, .3)), .46, .68), a, b)
    if brich: col = g.mix(g.step(nz.outputs[2], .1, -.6), col, brich)
    col = g.mix(1., col, g.mix(1., (1, 1, 1), g.add(.66, g.mul(jem, .68)), 'MULTIPLY'), 'MULTIPLY'); gm = g.step(cav, .9, .3); tm = 0.
    if team: q = g.noise((2.2 * sc, 5. * sc, 2.2 * sc), 3, .5, (seed + 5, 2, 1)); tm = g.mul(g.mul(g.step(q, .51, .58), g.step(nz.outputs[2], .1, .5)), team); tm = g.mul(tm, g.math('SUBTRACT', 1., g.mul(gm, .9))); col = g.mix(tm, col, g.mix(1., (.33, .33, .33), g.add(.6, g.mul(mid, .8)), 'MULTIPLY'))
    col = g.mix(g.mul(gm, .85), col, (.008, .007, .008)); ro = g.fmix(mid, rough + .14, rough - .12); em = 0.
    if zil:
        v = g.n('ShaderNodeTexVoronoi', feature='DISTANCE_TO_EDGE'); w = g.n('ShaderNodeVectorMath', operation='ADD'); g.l(g.map(4.2 * sc, o), w.inputs[0]); nn = g.n('ShaderNodeTexNoise'); g.l(g.map(5. * sc), nn.inputs['Vector']); nn.inputs['Scale'].default_value = 1.; g.l(nn.outputs['Color'], w.inputs[1]); g.l(w.outputs[0], v.inputs['Vector']); v.inputs['Scale'].default_value = 1.; t = g.mul(g.step(v.outputs['Distance'], .03, .004), g.mul(g.step(big, .5, .64), g.step(mid, .4, .6))); sp = g.n('ShaderNodeTexVoronoi', feature='F1'); g.l(g.map(15. * sc, o), sp.inputs['Vector']); sp.inputs['Scale'].default_value = 1.; t = g.math('MAXIMUM', t, g.mul(g.step(sp.outputs['Distance'], .16, .06), g.step(g.noise(2.4 * sc, 3, .5, (seed, 5, 8)), .54, .62))); em = g.mul(t, zil); col = g.mix(t, col, emi)
    return g.done(col, ro, 0., g.bump(g.add(g.mul(sk, .6), g.add(g.mul(mid, .4), g.mul(jem, .12))), .85 * bump, .022, g.bevel(.01)), tm, em)


@cached
def blana(a=(.1, .05, .04), b=(.34, .17, .1), emi=(1., .5, .22), k=.22, sc=1., rough=.3, team=0., seed=0):
    """Napjatá blána prosvícená zevnitř: tmavé cévy, světlejší místa."""
    g = G('blana'); o = (seed * 2.1, seed * 3.7, seed); big = g.noise(1.8 * sc, 5, .6, o); mid = g.noise(8. * sc, 5, .6, o); v = g.n('ShaderNodeTexVoronoi', feature='DISTANCE_TO_EDGE'); w = g.n('ShaderNodeVectorMath', operation='ADD'); g.l(g.map(3.4 * sc, o), w.inputs[0]); nn = g.n('ShaderNodeTexNoise'); g.l(g.map(3.5 * sc), nn.inputs['Vector']); nn.inputs['Scale'].default_value = 1.; g.l(nn.outputs['Color'], w.inputs[1]); g.l(w.outputs[0], v.inputs['Vector']); v.inputs['Scale'].default_value = 1.; ceva = g.step(v.outputs['Distance'], .07, .01); cav = g.ao(.2, False, 8); f = g.step(g.add(g.mul(big, .7), g.mul(mid, .35)), .4, .68); col = g.mix(f, a, b); col = g.mix(g.mul(ceva, .75), col, tuple(x * .3 for x in a)); gm = g.step(cav, .85, .3); tm = 0.
    if team: nz = g.n('ShaderNodeSeparateXYZ'); g.l(g.n('ShaderNodeNewGeometry').outputs['Normal'], nz.inputs[0]); tm = g.mul(g.mul(g.step(g.noise(2.6 * sc, 3, .5, (seed + 5, 2, 1)), .52, .58), g.step(nz.outputs[2], .1, .5)), team); col = g.mix(tm, col, g.mix(1., (.33, .33, .33), g.add(.6, g.mul(mid, .8)), 'MULTIPLY'))
    em = g.mul(g.mul(g.add(.2, g.mul(f, .8)), g.math('SUBTRACT', 1., g.mul(ceva, .85))), k); em = g.mul(em, g.math('SUBTRACT', 1., tm)) if team else em; col = g.mix(.45, col, g.mix(f, tuple(x * .3 for x in emi), emi)) if not team else col; col = g.mix(g.mul(gm, .7), col, (.012, .006, .006)); return g.done(col, g.fmix(mid, rough - .1, rough + .14), 0., g.bump(g.add(g.mul(ceva, .5), g.mul(mid, .5)), .7, .02, g.bevel(.012)), tm, em)
@cached
def kost(col=(.42, .36, .27), sc=1., seed=0):
    """Kost, zuby, ostny: světlé špičky, hnědé kořeny, praskliny."""
    g = G('kost'); o = (seed, seed * 2, seed * 3); mid = g.noise((9 * sc, 9 * sc, 3 * sc), 5, .6, o); cav = g.ao(.16, False, 8); c = g.mix(g.step(mid, .45, .7), col, (.16, .1, .06)); c = g.mix(g.step(cav, .95, .4), c, (.035, .022, .016)); return g.done(c, g.fmix(mid, .3, .55), 0., g.bump(mid, .5, .012, g.bevel(.008)))
@cached
def svit(col=(.12, 1., .75), k=1., sc=5., seed=0):
    """Světélkující orgán s temnějšími žilkami."""
    g = G('svit'); n = g.noise(sc, 4, .6, (seed, 1, 2)); f = g.step(n, .3, .62); return g.done(g.mix(f, tuple(x * .22 for x in col), col), .18, 0., g.bump(n, .4, .01), 0., g.mul(g.add(.35, g.mul(f, .65)), k))
@cached
def oko(col=(.9, .6, .1), k=.4):
    """Tmavé lesklé oko s kalným vnitřním světlem."""
    g = G('oko'); n = g.noise(38., 3, .5); f = g.step(n, .42, .7); return g.done(g.mix(f, tuple(x * .05 for x in col), tuple(x * .8 for x in col)), .05, 0., None, 0., g.mul(f, k))
@cached
def tma(): g = G('tma'); return g.done((.012, .004, .006), .25, 0.)
@cached
def maso(col=(.22, .035, .04)):
    g = G('maso'); n = g.noise(12., 5, .6); return g.done(g.mix(n, (.06, .008, .012), col), .2, 0., g.bump(n, .6, .014))


def zuby(m, mat, pts, h, r, smer=(0, -1, 0), lseg=4, lo=True, seed=1, ohyb=.0):
    """Řada zubů (kuželů) v bodech, špičkou ve směru smer."""
    q = random.Random(seed); d = Vector(smer).normalized()
    for i, p in enumerate(pts):
        k = q.uniform(.7, 1.25); p = Vector(p); e = (d + Vector((q.uniform(-.12, .12), 0, q.uniform(-.12, .12)))).normalized(); m.tube([p - e * h * .15, p + e * h * .45 * k + Vector((0, 0, ohyb * h * .3)), p + e * h * k + Vector((0, 0, ohyb * h))], lambda t: r * (1 - t) ** .8 + r * .04, mat, seg=9, lseg=lseg, lo=lo)
    return m


def osten(m, mat, a, b, r, lseg=4, n=0, lo=True, ohyb=None, rb=.06):
    a, b = Vector(a), Vector(b); P = [a, (a + b) / 2 + Vector(ohyb or (0, 0, 0)), b]; return m.tube(P if ohyb else [a, b], lambda t: r * (1 - t) + r * rb, mat, n=max(n, 8) if ohyb else 0, ln=3, seg=10, lseg=lseg, lo=lo)


def plocha(m, mat, f, nu, nv, lu, lv, tl, disp=None, wav=0., vahy=None, smooth=180, hi=True):
    """Tenká uzavřená plocha (ploutev, křídlo, blána): f(u, v) → bod středu, tl(u, v) → poloviční tloušťka. u, v 0–1; vahy(P) → (kost, kost, váha)."""
    assert min(nu, nv, lu, lv) > 1, 'plocha: počty jsou vrcholy na stranu, s jednou řadou by v hrubé síti nevznikla žádná plocha'
    def mk(n, k, dz):
        U, W = np.meshgrid(np.linspace(0, 1, n), np.linspace(0, 1, k), indexing='ij'); u, w = U.ravel(), W.ravel(); P = np.asarray(f(u, w), np.float64).T if np.asarray(f(u, w)).shape[0] == 3 else np.asarray(f(u, w)); I = np.arange(n * k).reshape(n, k); F = np.concatenate([np.stack([I[:-1, :-1], I[1:, :-1], I[1:, 1:]], -1).reshape(-1, 3), np.stack([I[:-1, :-1], I[1:, 1:], I[:-1, 1:]], -1).reshape(-1, 3)]); N = normaly(P, F); t = np.asarray(tl(u, w)); d = np.asarray(disp(P, N)) * dz if disp else 0.
        A, B = P + N * (t + d)[:, None], P - N * (t + d * .5)[:, None]; q = len(P); b = np.concatenate([I[0, :], I[1:, -1], I[-1, -2::-1], I[-2:0:-1, 0]]); c = np.roll(b, -1); R_ = np.concatenate([np.stack([b, c, c + q], 1), np.stack([b, c + q, b + q], 1)]); FF = np.concatenate([F, F[:, ::-1] + q, R_]); V = np.concatenate([A, B]); return (V, FF) if _obj(V, FF) > 0 else (V, FF[:, ::-1])
    if hi: V, F = mk(nu, nv, 1.); m.sit(V, F, mat, None, smooth=smooth)
    V, F = mk(lu, lv, .6); m.sit(V, F, mat, (V, F), wav=wav, smooth=smooth, hi=False)
    if vahy:
        me = m.lo[-1].data; n = len(me.vertices); Q = np.zeros(n * 3, np.float32); me.vertices.foreach_get('co', Q); Q = Q.reshape(-1, 3); a, b, w = vahy(np.stack([Q[:, 0], Q[:, 2], -Q[:, 1]], 1)); [me.attributes[k].data.foreach_set('value', np.ascontiguousarray(np.asarray(v, t))) for k, v, t in (('bon', a, np.int32), ('bo2', b, np.int32), ('vah', w, np.float32))]; m.skin = True
    return m


def dvojvaha(X, meze, kosti, sir):
    """Váhy podle jedné souřadnice: kosti[i] platí do meze[i], přechod šířky sir."""
    X = np.asarray(X); a = np.zeros(len(X), np.int32); b = np.zeros(len(X), np.int32); w = np.ones(len(X), np.float32); a[:] = b[:] = kosti[0]
    for i, h in enumerate(meze): t = np.clip((X - (h - sir)) / (2 * sir), 0, 1); f = t > 0; k = f & (t < 1); a[f] = kosti[i + 1]; b[f] = kosti[i]; w[f] = 1; w[k] = t[k]; q = f & (w < .5); a[q], b[q], w[q] = kosti[i], kosti[i + 1], 1 - w[q]
    return a, b, w


def porost(m, o, mt, sv, n, q, dosah, r=(.04, .09), h=(.2, .6), lseg=5, lo=1., vyska=(0, 9), od=0.):
    """Trubice, houby a svijonožci rozsetí po povrchu tělesa o (podle skutečné polohy a sklonu)."""
    k = 0
    for i in range(n * 6):
        if k >= n: break
        a = q.uniform(0, 2 * PI); R0 = math.sqrt(od * od + (dosah * dosah - od * od) * q.random()); p, N = o.na(math.sin(a) * R0, math.cos(a) * R0)
        if p.y < .04 or not vyska[0] <= p.y <= vyska[1] or N.y < .15: continue
        k += 1; e = (N * .55 + Vector((0, 1, 0)) * .8).normalized(); rr, hh = q.uniform(*r), q.uniform(*h); b = p + e * hh + Vector((q.uniform(-.06, .06), 0, q.uniform(-.06, .06))); L = q.random() < lo; m.tube([p - e * .06, p + e * hh * .5, b], lambda t: rr * (.84 + .55 * t ** 3), mt, n=9, seg=13, lseg=lseg, ln=3, lo=L); m.cyl(rr * .95, rr * .95, .01, sv, tuple(b - Vector((0, .004, 0))), lseg=lseg, seg=14, bev=0, lo=False)
        for j in range(q.randint(1, 3)): c = p + Vector((q.uniform(-.16, .16), .0, q.uniform(-.16, .16))); c, N2 = o.na(c.x, c.z); m.lathe([(rr * .7, -.02), (rr * .45, rr * .7), (rr * .28, rr * .75), (rr * .22, rr * .4), (0, rr * .4)], mt, tuple(c), seg=10, lo=False)
    return m
