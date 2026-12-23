# Obydlená zem tří národů: betonové panely Molotu, vrásčitý biofilm Benthosu a sklo slinuté z prachu u Plutonu.
"""Výstup assets/zem/{panely,povlak,sklo}_{a,d}.webp ve stejném tvaru jako blender/zeme.py. Spuštění: python3 -I blender/zeme_narody.py [jméno]"""
import cv2, numpy as np, os, sys
ZD = os.environ.get('ZDROJ', '/home/claude/cc0/zdroj') + '/tex/'; OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'assets/zem'); S = 1024
F = np.float32; lin = lambda a: np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4).astype(F); srgb = lambda x: np.where(x <= .0031308, x * 12.92, 1.055 * np.power(np.maximum(x, 1e-6), 1 / 2.4) - .055)
R = np.random.default_rng(11); step = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
mix = lambda a, b, t: a + (b - a) * (t[..., None] if np.ndim(a) == 3 or np.ndim(b) == 3 or (np.ndim(b) == 1 and np.ndim(t) == 2) else t)


def rozmaz(a, s): p = int(s * 3) + 1; return cv2.GaussianBlur(cv2.copyMakeBorder(a, p, p, p, p, cv2.BORDER_WRAP), (0, 0), s)[p:-p, p:-p]


def sum_(okt, seed, sklon=.5):
    """Bezešvý šum 0..1: součet vyhlazených náhodných mřížek s celým počtem buněk na dlaždici."""
    r = np.random.default_rng(seed); o = np.zeros((S, S), F); k = 1.; c = 0.
    for n in okt:
        g = r.random((n, n), dtype=F); g = np.pad(g, 3, mode='wrap'); q = cv2.resize(g, None, fx=S / n, fy=S / n, interpolation=cv2.INTER_CUBIC); p = int(3 * S / n); o += q[p:p + S, p:p + S] * k; c += k; k *= sklon
    return np.clip(o / c, 0, 1)


def sken(n, jas, tint=(1, 1, 1), sat=1., flat=.7):
    f = lambda k, m=cv2.IMREAD_COLOR: cv2.resize(cv2.imread(f'{ZD}{n}/{k}.jpg', m), (S, S), interpolation=cv2.INTER_AREA)
    a = lin(f('diff').astype(F)[..., ::-1] / 255); g = a @ np.array([.3, .59, .11], F); a = g[..., None] + (a - g[..., None]) * sat; a = a * np.array(tint, F); a *= (a.mean((0, 1)) / np.maximum(rozmaz(a, 80), 1e-3)) ** flat; h = f('disp', 0).astype(F) / 255; h -= rozmaz(h, 90) * .8
    return a * jas / a.mean(), (h - h.min()) / (h.max() - h.min()), f('rough', 0).astype(F) / 255


def uloz(k, a, h, ro, sila):
    """Normála z výšky (sila = kolik výšky na bod), pak barva a mozaika výška | nx / ny | drsnost."""
    P = lambda x, d, o: np.roll(x, d, o); dx = (P(h, -1, 1) - P(h, 1, 1)) * sila; dy = (P(h, -1, 0) - P(h, 1, 0)) * sila; l = np.sqrt(dx * dx + dy * dy + 1); nx, ny = -dx / l, dy / l
    b = lambda x: np.clip(x * 255, 0, 255).astype(np.uint8); M = np.vstack([np.hstack([b(h), b(nx * .5 + .5)]), np.hstack([b(ny * .5 + .5), b(ro)])]); A = b(srgb(a))
    cv2.imwrite(f'{OUT}/{k}_a.webp', A[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, 84]); cv2.imwrite(f'{OUT}/{k}_d.webp', cv2.cvtColor(M, cv2.COLOR_GRAY2BGR), [cv2.IMWRITE_WEBP_QUALITY, 78])
    print(k, os.path.getsize(f'{OUT}/{k}_a.webp') // 1024, os.path.getsize(f'{OUT}/{k}_d.webp') // 1024, 'kB, jas', a.mean((0, 1)).round(3)); cv2.imwrite(f'/tmp/zem/{k}.jpg', np.hstack([A[..., ::-1], cv2.cvtColor(b(h), cv2.COLOR_GRAY2BGR), np.dstack([b(ro)] * 3)]), [1, 90])


def panely():
    """Silniční panely 2 × 1 pole kladené do čtverců střídavě napříč (dlaždice = 8 polí): otlučené hrany, spáry s popelem, zapuštěná oka, praskliny, olej a vyjeté pruhy."""
    a0, h0, r0 = sken('Concrete034', .175, (1., .97, .925), .5); y, x = np.mgrid[0:S, 0:S].astype(F); B = 256; bx, by = (x // B).astype(int), (y // B).astype(int); sv = (bx + by) % 2 == 1; lx, ly = x % B, y % B
    u = np.where(sv, ly, lx); v = np.where(sv, lx, ly); pul = (v // 128).astype(int); v = v % 128; idx = (by * 4 + bx) * 2 + pul; W, V = 256, 128
    nah = R.random((40, 10)).astype(F); hrub = sum_((16, 32, 64, 128), 3); jem = sum_((64, 128, 256), 4); a = np.empty_like(a0); h = np.empty_like(h0); ro = np.empty_like(r0)
    for i in range(32):
        m = idx == i; dx, dy = (nah[i, :2] * S).astype(int); fl = nah[i, 2] > .5; q = lambda z: np.roll(z[::-1] if fl else z, (dy, dx), (0, 1)); k = .74 + .5 * nah[i, 3]; t = np.array([1 + (nah[i, 4] - .5) * .09, 1, 1 - (nah[i, 4] - .5) * .1], F)
        a[m] = q(a0)[m] * k * t; h[m] = (.66 + (q(h0) - .5) * .16 + (nah[i, 8] - .5) * .07 + (u / W - .5) * (nah[i, 5] - .5) * .16 + (v / V - .5) * (nah[i, 6] - .5) * .14)[m]; ro[m] = (.62 + q(r0) * .3)[m]
    d = np.minimum(np.minimum(u, W - 1 - u), np.minimum(v, V - 1 - v)); roh = np.minimum(np.minimum(np.hypot(u, v), np.hypot(W - u, v)), np.minimum(np.hypot(u, V - v), np.hypot(W - u, V - v)))
    ulom = step(.5, .72, sum_((9, 18, 36), 14)) * 20; kraj = step(1.6, 5.5, d + (hrub - .5) * 9 + (jem - .5) * 6 - np.clip(22 - roh, 0, 22) * .5 * (.2 + hrub) - np.clip(ulom - d * .8, 0, 20) * (hrub > .5) * .55); spara = 1 - kraj; pop, hp, _ = sken('burned_ground_01', .045, (1., .95, .9), .5)
    pr = np.abs(sum_((5, 11, 23, 47, 95), 21, .6) - .5); pm = (nah[idx, 7] > .6).astype(F); pra = (1 - step(.0015, .007, pr)) * pm * step(.42, .6, hrub * .5 + sum_((4, 9), 5) * .5)
    oka = np.zeros((S, S), F); rez = oka.copy()
    for ox, oy in ((44, 34), (W - 44, V - 34)): q = np.hypot((u - ox) * .55, v - oy); oka = np.maximum(oka, 1 - step(3.2, 5.2, q)); rez = np.maximum(rez, (1 - step(4, 22, np.hypot(u - ox - 5, v - oy))) * (.2 + .8 * jem) * (nah[idx, 9] > .55))
    ole = step(.68, .76, sum_((6, 13, 27, 54), 8)) * .6; hl = step(.42, .8, sum_((3, 7, 15, 31), 9, .6)); vl = 10 * np.sin(x / S * 2 * np.pi); pruh = np.maximum(np.exp(-((y - 300 + vl) / 24) ** 2), np.exp(-((y - 404 + vl) / 24) ** 2)) * (.4 + .6 * hrub)
    a = mix(a, a * np.array([.55, .48, .41], F), hl * .7); a = mix(a, np.broadcast_to(np.array([.1, .042, .017], F), a.shape), np.clip(rez, 0, 1) * .5); a = mix(a, a * .36, ole); a = mix(a, a * .5, pruh * .65); a = mix(a, pop, np.maximum(spara, pra * .85)); a = mix(a, np.broadcast_to(np.array([.03, .02, .014], F), a.shape), oka)
    h = h - spara * .46 + (hp - .5) * .1 * spara - pra * .22 - oka * .2; ro = np.where(spara > .5, .95, ro); ro = mix(ro, np.full_like(ro, .34), ole * .9); ro = mix(ro, np.full_like(ro, .5), pruh * .6); uloz('panely', a, np.clip(h, 0, 1), np.clip(ro, 0, 1), 9.)


def povlak():
    """Vrásčitý biofilm (jako u Bacillus subtilis) na mokrém bahně: vrásky z reakce a difuze, mezi nimi hladká kluzká kůže, tu a tam schránky (dlaždice = 7 polí)."""
    n = 384; r = np.random.default_rng(5); U = np.ones((n, n), F); V = np.zeros((n, n), F); V[r.random((n, n)) > .94] = .5; V = rozmaz(V, 2.) * 2; Ls = lambda z: (np.roll(z, 1, 0) + np.roll(z, -1, 0) + np.roll(z, 1, 1) + np.roll(z, -1, 1)) * .2 + (np.roll(z, (1, 1), (0, 1)) + np.roll(z, (1, -1), (0, 1)) + np.roll(z, (-1, 1), (0, 1)) + np.roll(z, (-1, -1), (0, 1))) * .05 - z
    f = .037; k_ = .0605
    for _ in range(4200): q = U * V * V; U += .21 * 1. * Ls(U) - q + f * (1 - U); V += .105 * Ls(V) + q - (f + k_) * V
    v = cv2.resize(np.pad(V, 3, mode='wrap'), None, fx=S / n, fy=S / n, interpolation=cv2.INTER_CUBIC)[8:8 + S, 8:8 + S]; v = np.clip((v - np.percentile(v, 2)) / (np.percentile(v, 98) - np.percentile(v, 2)), 0, 1); vr = rozmaz(v, 1.6)
    a0, h0, r0 = sken('brown_mud_dry', .05, (.8, 1., .97), .3); vel = sum_((3, 6, 12, 24), 31, .55); mok = step(.42, .62, vel); jem = sum_((48, 96, 192), 33); hust = step(.34, .62, sum_((4, 8, 16), 35))
    kuze = np.array([.030, .044, .044], F); hreb = np.array([.070, .090, .080], F); a = mix(np.broadcast_to(kuze, (S, S, 3)), np.broadcast_to(hreb, (S, S, 3)), vr ** 1.6 * (.35 + .65 * hust)); a = a * (.75 + .5 * jem)[..., None]; a = mix(a, a0, (1 - hust) * .16); a = mix(a, a * np.array([1.35, .86, .98], F), step(.6, .8, sum_((5, 10, 20), 37)) * .7)
    h = .42 + vr * .34 * (.3 + .7 * hust) + h0 * .04 + (vel - .5) * .2; ro = .46 - vr * .08 - mok * .16 + jem * .1
    for _ in range(46):
        x, y, s, an = r.random() * S, r.random() * S, 3.5 + r.random() * 6, r.random() * 6.28; yy, xx = np.mgrid[-16:17, -16:17].astype(F); c, d = np.cos(an), np.sin(an); q = np.hypot((xx * c + yy * d) / s, (yy * c - xx * d) / (s * .62)); m = 1 - step(.8, 1.1, q); ii = (np.arange(-16, 17) + int(y)) % S; jj = (np.arange(-16, 17) + int(x)) % S; X = np.ix_(ii, jj)
        zeb = .75 + .25 * np.cos(q * 9); a[X] = mix(a[X], np.array([.3, .285, .25], F) * zeb[..., None], m); h[X] = np.where(m > .02, np.maximum(h[X], .5 + .4 * np.sqrt(np.maximum(0, 1 - q * q))), h[X]); ro[X] = mix(ro[X], np.full((33, 33), .35, F), m)
    uloz('povlak', a, np.clip(h, 0, 1), np.clip(ro, 0, 1), 8.)


def sklo():
    """Prach slinutý světlem do šestiúhelníků: tmavé sklo, každá deska trochu jinak skloněná, vlasové spáry, žilky a pár vypadlých desek (dlaždice = 8 polí)."""
    nx, ny = 8, 10; sx, sy = S / nx, S / ny; y, x = np.mgrid[0:S, 0:S].astype(F); bd = np.full((S, S), 1e9, F); b2 = bd.copy(); bi = np.zeros((S, S), int); u = np.zeros((S, S), F); w = u.copy()
    for j in range(-1, ny + 1):
        for i in range(-1, nx + 1):
            cx, cy = (i + (.5 if j % 2 else 0) + .25) * sx, (j + .5) * sy; d = (x - cx) ** 2 + ((y - cy) * (.8660254 * sx / sy)) ** 2; m = d < bd; b2 = np.where(m, bd, np.minimum(b2, d)); bi = np.where(m, (j % ny) * nx + i % nx, bi); u = np.where(m, (x - cx) / sx, u); w = np.where(m, (y - cy) / sy, w); bd = np.minimum(bd, d)
    hrana = (b2 - bd) / (2 * sx); nah = R.random((nx * ny, 6)).astype(F); a0, h0, r0 = sken('Onyx015', .05, (.86, .92, 1.12), .35); vel = sum_((3, 6, 12, 24), 51, .55); jem = sum_((64, 128, 256), 52)
    svet = nah[bi, 0]; zil = 1 - step(.004, .03, np.abs(sum_((4, 9, 19, 41), 53, .6) - .5)); a = a0 * (.62 + .55 * svet)[..., None]; a = mix(a, np.broadcast_to(np.array([.10, .115, .15], F), a.shape), zil * .35 * (.4 + .6 * vel)); vyp = (nah[bi, 1] > .95).astype(F)
    sp = 1 - step(1.1, 3.4, hrana + (jem - .5) * 1.2); zk = 1 - step(3., 9., hrana); a = mix(a, np.broadcast_to(np.array([.012, .013, .017], F), a.shape), sp); a = mix(a, a * 1.55 + .012, zk * (1 - sp) * .6)
    pr, hp, _ = sken('ground_grey', .07, (.95, .97, 1.05), .3); a = mix(a, pr, np.clip(vyp + step(.7, .86, vel) * .65, 0, 1)); sklon = ((nah[bi, 2] - .5) * u + (nah[bi, 3] - .5) * w) * .2 + (nah[bi, 4] - .5) * .05
    h = .62 + sklon * (1 - vyp) - sp * .24 - zk * .05 - vyp * .2 + hp * .12 * vyp + jem * .015; ro = .17 + svet * .1 + jem * .06 + zil * .1; ro = mix(ro, np.full_like(ro, .8), np.clip(vyp + step(.7, .86, vel) * .75 + sp * .7, 0, 1)); uloz('sklo', a, np.clip(h, 0, 1), np.clip(ro, 0, 1), 10.)


os.makedirs('/tmp/zem', exist_ok=True)
for q in (sys.argv[1:] or ('panely', 'povlak', 'sklo')): globals()[q]()
