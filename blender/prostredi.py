# Odrazy okolí pro kovy: z panoramat CC0 (Poly Haven) složí den a noc a předpočítá je po drsnosti do osmistěnné mapy.
"""Odrazy okolí pro kovy: z panoramat CC0 (Poly Haven) složí den a noc a předpočítá je po drsnosti do osmistěnné mapy.
Výstup assets/env/{den,noc}.bin: úrovně 128…4 px, každý bod RGB9E5. Spuštění: python3 -I blender/prostredi.py"""
import cv2, math, numpy as np, os, sys
ZD = os.environ.get('ZDROJ', '/home/claude/cc0/zdroj') + '/hdr/'; OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'assets/env'); W, H = 512, 256


def pano(n, mx): a = cv2.imread(ZD + n + '.hdr', cv2.IMREAD_UNCHANGED)[..., ::-1].astype(np.float32); return cv2.resize(np.minimum(a, mx), (W, H), interpolation=cv2.INTER_AREA)


el = (0.5 - (np.arange(H) + .5) / H) * math.pi; E = np.repeat(el[:, None], W, 1)[..., None].astype(np.float32); sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
mraky = pano('kloofendal_48d_partly_cloudy_puresky', 9.); zapad = pano('industrial_sunset_02_puresky', 7.); hala = pano('industrial_workshop_foundry', 14.); mesic = pano('moonlit_golf', 12.)
lum = lambda a: a.mean(2, keepdims=True)
# den: kontrastní mraky zabarvené zaprášeným vzduchem, tmavý pás obzoru, hnědá zem
nebe = mraky * np.array([1.06, .98, .9], np.float32); nebe = lum(nebe) * .45 + nebe * .55; nebe = nebe * (.62 + .5 * sm(.0, .5, E)); zem = np.array([.2, .165, .135], np.float32) * (.55 + .5 * sm(-1.4, -.05, E)); opar = np.array([1.35, 1.12, .88], np.float32) * np.exp(-(E / .13) ** 2)
den = np.where(E > 0, nebe * (1 - np.exp(-(E / .1) ** 2)) + opar, zem); obzor = (.5 + .5 * np.sin(np.arange(W) * .09) * np.sin(np.arange(W) * .021 + 1)) * .09 + .03; den = np.where((E > 0) & (E < obzor[None, :, None]), den * .16, den)
# noc: modré nebe s Měsícem, na obzoru oranžové lampy a světla haly
m = mesic * np.array([.55, .78, 1.25], np.float32); m = m * .5; svetla = hala * np.array([1.3, .74, .34], np.float32) * np.exp(-((E - .16) / .24) ** 2) * .3; noc = np.where(E > 0, m * (.4 + .7 * sm(.0, .8, E)) + svetla, np.array([.035, .034, .04], np.float32) + svetla * .22)


def dirs(n):
    """Směry středů bodů osmistěnné mapy: +y uprostřed, −y v rozích."""
    u = (np.arange(n) + .5) / n * 2 - 1; x, z = np.meshgrid(u, u); y = 1 - np.abs(x) - np.abs(z); f = y < 0; x2 = np.where(f, (1 - np.abs(z)) * np.where(x >= 0, 1, -1), x); z2 = np.where(f, (1 - np.abs(x)) * np.where(z >= 0, 1, -1), z); d = np.stack([x2, y, z2], 2).reshape(-1, 3); return (d / np.linalg.norm(d, axis=1, keepdims=True)).astype(np.float32)


def vzorek(img, d):
    u = (np.arctan2(d[:, 2], d[:, 0]) / (2 * math.pi) + .5) * img.shape[1] - .5; v = (.5 - np.arcsin(np.clip(d[:, 1], -1, 1)) / math.pi) * img.shape[0] - .5; out = []
    for i in range(0, len(u), 30000): out.append(cv2.remap(img, u[i:i + 30000, None].astype(np.float32), v[i:i + 30000, None].astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_WRAP)[:, 0])
    return np.concatenate(out)


def predpocitej(img, n, r, S=384):
    N = dirs(n)
    if r <= .02: return vzorek(img, N)
    a = r * r; k = np.arange(S) + .5; u1 = k / S; ph = k * 2.399963; c = np.sqrt((1 - u1) / (1 + (a * a - 1) * u1)); s = np.sqrt(1 - c * c); h = np.stack([np.cos(ph) * s, c, np.sin(ph) * s], 1); L = np.stack([2 * h[:, 1] * h[:, 0], 2 * h[:, 1] ** 2 - 1, 2 * h[:, 1] * h[:, 2]], 1); L = L[L[:, 1] > 0]; w = L[:, 1]
    src = cv2.resize(cv2.GaussianBlur(img, (0, 0), 1 + r * 5), (256, 128), interpolation=cv2.INTER_AREA); up = np.where(np.abs(N[:, 1:2]) < .95, [[0, 1, 0]], [[1, 0, 0]]); T = np.cross(up, N); T /= np.linalg.norm(T, axis=1, keepdims=True); B = np.cross(N, T); acc = np.zeros((len(N), 3), np.float32)
    for l, q in zip(L, w): acc += vzorek(src, (T * l[0] + N * l[1] + B * l[2]).astype(np.float32)) * q
    return acc / w.sum()


def rgb9e5(c):
    c = np.clip(c, 0, 65408.); m = c.max(1); e = np.maximum(-16, np.floor(np.log2(np.maximum(m, 1e-9)))) + 1; d = 2. ** (e - 9); f = np.floor(m / d + .5) == 512; e = np.where(f, e + 1, e); d = 2. ** (e - 9); q = np.floor(c / d[:, None] + .5).astype(np.uint32); return q[:, 0] | (q[:, 1] << 9) | (q[:, 2] << 18) | ((e + 15).astype(np.uint32) << 27)


os.makedirs(OUT, exist_ok=True); prev = []
for name, img in (('den', den), ('noc', noc)):
    img = img.astype(np.float32); out = []; n = 128
    for i in range(6): r = [0., .2, .38, .56, .76, 1.][i]; c = predpocitej(img, n, r); out.append(rgb9e5(c).astype('<u4').tobytes()); (prev.append(cv2.resize(c.reshape(n, n, 3), (200, 200), interpolation=cv2.INTER_NEAREST)) if i in (0, 2, 4) else 0); n //= 2
    open(f'{OUT}/{name}.bin', 'wb').write(b''.join(out)); print(name, 'průměr nahoře', img[:H // 2].mean((0, 1)).round(2), 'dole', img[H // 2:].mean((0, 1)).round(2), sum(map(len, out)), 'B')
if len(sys.argv) > 1: v = np.vstack([np.hstack(prev[:3]), np.hstack(prev[3:])]); v = np.vstack([cv2.resize(np.hstack([den, noc]).astype(np.float32), (600, 150)), v]); cv2.imwrite(sys.argv[1], (np.clip(v / (1 + v) * 1.5, 0, 1) ** (1 / 2.2) * 255).astype(np.uint8)[..., ::-1])
