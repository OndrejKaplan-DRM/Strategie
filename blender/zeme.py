# Povrchy země ze skenů CC0: barva + mozaika (výška, normála x, y, drsnost). Výstup assets/zem/<id>_{a,d}.webp, 1024 px.
"""Povrchy země ze skenů CC0: barva + mozaika (výška, normála x, y, drsnost). Výstup assets/zem/<id>_{a,d}.webp, 1024 px.
Spuštění: python3 -I blender/zeme.py"""
import cv2, numpy as np, os
ZD = os.environ.get('ZDROJ', '/home/claude/cc0/zdroj') + '/tex/'; OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'assets/zem'); S = 1024
# id: (sken, barevný nádech, sytost, cílový jas lineárně, síla vyrovnání velkých skvrn)
L = dict(
    hlina=('dirt_aerial_03', (1., .93, .86), .62, .135, .55), sterk=('terrain_red_01', (1., .96, .92), .7, .085, .3), spalene=('burned_ground_01', (1., .97, .94), .55, .06, .4), skala=('dark_rock_02', (1., .96, .92), .8, .07, .5),
    prach=('ground_grey', (.97, .98, 1.), .6, .2, .6), sul=('mud_cracked_dry_riverbed_002', (.92, .97, 1.04), .22, .34, .5), utes=('rock_boulder_dry', (.92, .97, 1.), .45, .13, .5), regolit=('moon_macro_01', (.95, .98, 1.02), .5, .17, .3),
    koral=('coral_gravel', (1., .86, .88), .7, .1, .4), bahno=('brown_mud_dry', (1., .86, .84), .5, .09, .4), ruda=('tiger_rock', (1., .86, .84), .6, .075, .4),
    cedic=('seaside_rock', (.98, .98, 1.), .4, .05, .3), lava=('dark_rock', (1., .96, .94), .6, .032, .5), sut=('gray_rocks', (1., .97, .93), .5, .11, .2), suma=('aerial_ground_rock', (1., .95, .9), .55, .115, .4), ulita=('Rock035', (.9, 1., .98), .9, .035, .3), struska=('burned_ground_01', (1., .84, .72), .4, .042, .5))
rd = lambda n, k, f=cv2.IMREAD_COLOR: next((cv2.imread(f'{ZD}{n}/{k}.{e}', f) for e in ('jpg', 'png') if os.path.exists(f'{ZD}{n}/{k}.{e}')), None)
lin = lambda a: np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4); srgb = lambda x: np.where(x <= .0031308, x * 12.92, 1.055 * np.power(np.maximum(x, 1e-6), 1 / 2.4) - .055)
rs = lambda a: cv2.resize(a, (S, S), interpolation=cv2.INTER_AREA)


def rozmaz(a, s): p = int(s * 3); return cv2.GaussianBlur(cv2.copyMakeBorder(a, p, p, p, p, cv2.BORDER_WRAP), (0, 0), s)[p:-p, p:-p]


os.makedirs(OUT, exist_ok=True); tot = 0
for k, (n, tint, sat, jas, flat) in L.items():
    a = lin(rs(rd(n, 'diff')).astype(np.float32)[..., ::-1] / 255.).astype(np.float32); g = a @ np.array([.3, .59, .11], np.float32); a = g[..., None] + (a - g[..., None]) * sat; a *= np.array(tint, np.float32); lo = rozmaz(a, 90); a = a * (a.mean((0, 1)) / np.maximum(lo, 1e-3)) ** flat; a = np.maximum(a, 0) * jas / a.mean()
    ao = rd(n, 'ao', 0); a = a * (.45 + .55 * rs(ao).astype(np.float32)[..., None] / 255.) if ao is not None else a; h = rd(n, 'disp', cv2.IMREAD_GRAYSCALE | cv2.IMREAD_ANYDEPTH).astype(np.float32); h = rs(h); h = h - rozmaz(h, 120) * .7; p, q = np.percentile(h, (1, 99)); h = np.clip((h - p) / (q - p), 0, 1); no = rs(rd(n, 'nor')).astype(np.float32); ro = rs(rd(n, 'rough', 0)).astype(np.float32)
    A = np.clip(srgb(a) * 255, 0, 255).astype(np.uint8); M = np.vstack([np.hstack([(h * 255).astype(np.uint8), no[..., 2].astype(np.uint8)]), np.hstack([no[..., 1].astype(np.uint8), ro.astype(np.uint8)])]); cv2.imwrite(f'{OUT}/{k}_a.webp', A[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, 82]); cv2.imwrite(f'{OUT}/{k}_d.webp', cv2.cvtColor(M, cv2.COLOR_GRAY2BGR), [cv2.IMWRITE_WEBP_QUALITY, 76]); s = os.path.getsize(f'{OUT}/{k}_a.webp') // 1024, os.path.getsize(f'{OUT}/{k}_d.webp') // 1024; tot += sum(s); print(k, n, s, 'jas', a.mean((0, 1)).round(3))
print('celkem', tot, 'kB')
