# Listy snímků ohně, kouře a prachu: spustí simulaci (dym.c) a sbalí ji do assets/fx/ohen.webp (3 vrstvy pod sebou, RGBA = světlo zboku, světlo shora, žár, krytí).
"""Listy snímků ohně, kouře a prachu: spustí simulaci (dym.c) a sbalí ji do assets/fx/ohen.webp (3 vrstvy pod sebou, RGBA = světlo zboku, světlo shora, žár, krytí).
python3 tools/fx/sbal.py [--jen-sbal]"""
import subprocess, sys, os, numpy as np, cv2
from PIL import Image
D = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(D, '../../assets/fx'); os.makedirs(OUT, exist_ok=True)
if '--jen-sbal' not in sys.argv:
    subprocess.check_call(['gcc', '-O3', '-march=native', '-ffast-math', '-fopenmp', D + '/dym.c', '-o', '/tmp/dym', '-lm'])
    for k in (0, 2, 3): subprocess.check_call(['/tmp/dym', str(k), f'/tmp/dym{k}.raw'])
V = []
for k in (0, 2, 3):
    a = np.fromfile(f'/tmp/dym{k}.raw', np.float32).reshape(1024, 1024, 4); al = np.clip(a[..., 3], 0, 1); h = np.clip(a[..., 2], 0, 1)
    if k == 2:  # plamen: krytí nese i žár, okraje snímku do ztracena
        al = np.clip(np.maximum(al, h * 1.1), 0, 1)
    yy, xx = np.mgrid[0:1024, 0:1024]; fx = (xx % 128 + .5) / 128; fy = (yy % 128 + .5) / 128; e = np.clip(np.minimum(fx, 1 - fx) / .07, 0, 1) * np.clip(np.minimum(fy / (.2 if k == 2 else .07), (1 - fy) / .04), 0, 1); al *= e; h = h * e
    w = al[..., None] + 1e-4; c = a[..., :2]; b = c * w  # barva pod průhledným okrajem se rozlije z okolí, jinak by lem ztmavl
    for s in (3, 9, 27): b = b + cv2.GaussianBlur(c * al[..., None], (0, 0), s) * .02; w = w + cv2.GaussianBlur(al, (0, 0), s)[..., None] * .02
    V.append(np.dstack([np.clip(b / w, 0, 1), h ** .5, al]))
im = (np.vstack(V) * 255 + .5).astype(np.uint8); Image.fromarray(im, 'RGBA').save(OUT + '/ohen.webp', quality=84, alpha_quality=88, method=6, exact=True); print(im.shape, os.path.getsize(OUT + '/ohen.webp') // 1024, 'kB')
