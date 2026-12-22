# Ikona programu a úvodní obrázek balíčku: planeta s pásem světla v kovovém rámu.
"""Ikona programu a úvodní obrázek balíčku: planeta s pásem světla v kovovém rámu.
python3 tools/ikona.py → desktop/ikona.ico, desktop/ikona.png, desktop/rozbaluji.bmp"""
import math, os
import cairocffi as c
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
N = 1024


def planeta(n, r, cx, cy):
    """Koule v šikmém světle: kráterovaný povrch, úzký žhnoucí pás svítání a modravá noc."""
    y, x = np.mgrid[0:n, 0:n].astype(np.float32)
    x = (x + .5 - cx) / r; y = (y + .5 - cy) / r
    d2 = x * x + y * y; m = d2 < 1; z = np.sqrt(np.clip(1 - d2, 0, 1))
    rng = np.random.default_rng(7); h = np.zeros((n, n), np.float32)
    for o in range(3, 9):
        k = 2 ** o; g = rng.random((k + 1, k + 1)).astype(np.float32)
        im = np.asarray(Image.fromarray(g).resize((n, n), Image.BICUBIC)); h += (im - .5) * 1.9 ** -(o - 3)
    gy, gx = np.gradient(h); kx, ky = -gx * n * .032, -gy * n * .032
    nx, ny, nz = x + kx, y + ky, z + .02; l = np.sqrt(nx * nx + ny * ny + nz * nz) + 1e-6
    L = np.array([.80, -.42, -.18]); L /= np.linalg.norm(L); s = (nx * L[0] + ny * L[1] + nz * L[2]) / l; s0 = x * L[0] + y * L[1] + z * L[2]
    day = np.clip(s, 0, 1)[..., None] * np.array([1.0, .70, .42]) * (1.25 + h[..., None] * .55)
    band = np.exp(-((s0 - .03) / .075) ** 2)[..., None] * np.array([2.6, .95, .18]) * np.clip(.55 + h[..., None] * .9, .1, 2)
    night = (np.clip(-s0, 0, 1)[..., None] * .05 + .012) * np.array([.45, .75, 1.3]) * (1 + h[..., None])
    rim = np.clip(1 - z, 0, 1)[..., None] ** 3 * np.array([.32, .5, .8]) * np.clip(s0[..., None] + .55, 0, 1)
    col = (day * .85 + band + night + rim) * m[..., None]
    halo = np.exp(-np.clip(np.sqrt(d2) - 1, 0, 9) * 9) * np.clip(x * .8 - y * .42 + .25, 0, 1) * (~m); col += halo[..., None] * np.array([1.3, .62, .22]) * .55
    a = np.clip((1 - np.sqrt(d2)) * r + .5, 0, 1)
    col = 1 - np.exp(-col * 1.25)
    return np.clip(col, 0, 1) ** (1 / 2.2), a, halo


def kov(ctx, x, y, w, h, r, a, b):
    ctx.new_sub_path()
    for i, (px, py) in enumerate([(x + w - r, y + r), (x + w - r, y + h - r), (x + r, y + h - r), (x + r, y + r)]): ctx.arc(px, py, r, (i - 1) * math.pi / 2, i * math.pi / 2)
    ctx.close_path(); g = c.LinearGradient(x, y, x + w * .35, y + h)
    for t, v in a: g.add_color_stop_rgb(t, *v)
    ctx.set_source(g); ctx.fill_preserve(); ctx.set_source_rgba(0, 0, 0, .8); ctx.set_line_width(b); ctx.stroke()


def ikona():
    s = c.ImageSurface(c.FORMAT_ARGB32, N, N); k = c.Context(s)
    kov(k, 40, 40, N - 80, N - 80, 190, [(0, (.52, .50, .47)), (.18, (.27, .26, .25)), (.5, (.40, .37, .33)), (.72, (.17, .16, .16)), (1, (.36, .31, .26))], 8)
    kov(k, 104, 104, N - 208, N - 208, 138, [(0, (.05, .05, .06)), (1, (.015, .017, .025))], 10)
    for px, py in [(122, 122), (N - 122, 122), (122, N - 122), (N - 122, N - 122)]:
        px += 26 * (1 if px < 500 else -1); py += 26 * (1 if py < 500 else -1)
        g = c.RadialGradient(px - 8, py - 9, 2, px, py, 26); g.add_color_stop_rgb(0, .85, .8, .72); g.add_color_stop_rgb(.5, .42, .39, .36); g.add_color_stop_rgb(1, .1, .1, .1); k.set_source(g); k.arc(px, py, 24, 0, 7); k.fill()
    im = np.frombuffer(bytes(s.get_data()), np.uint8).reshape(N, N, 4)[..., [2, 1, 0, 3]].astype(np.float32) / 255
    col, a, halo = planeta(N, 368, N / 2, N / 2); al = np.maximum(a, np.clip(halo * .9, 0, 1) * (np.abs(np.mgrid[0:N, 0:N] - N / 2).max(0) < N / 2 - 116))[..., None]
    im[..., :3] = im[..., :3] * (1 - al) + col * al
    return Image.fromarray((np.clip(im, 0, 1) * 255).astype(np.uint8), 'RGBA')


if __name__ == '__main__':
    i = ikona(); d = os.path.join(HERE, 'desktop'); i.resize((512, 512), Image.LANCZOS).save(os.path.join(d, 'ikona.png'))
    i.save(os.path.join(d, 'ikona.ico'), sizes=[(256, 256), (128, 128), (64, 64), (48, 48), (32, 32), (24, 24), (16, 16)])
