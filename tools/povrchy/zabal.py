"""Složí roviny jedné vrstvy do šedého obrázku a uloží WebP: zabal.py vstup.raw velikost kvalita vystup.webp"""
import sys, numpy as np
from PIL import Image
src, S, q, dst = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]; G = 16; C = S + 2 * G
a = np.fromfile(src, np.uint8).reshape(S, S, 4); m = np.zeros((2 * C, 2 * C), np.uint8)
for c in range(4): m[(c >> 1) * C:(c >> 1) * C + C, (c & 1) * C:(c & 1) * C + C] = np.pad(a[:, :, c], G, mode='wrap')
Image.fromarray(m).convert('RGB').save(dst, 'WEBP', quality=q, method=6)
b = np.asarray(Image.open(dst).convert('RGB'))[:, :, 1].astype(int); e = [np.abs(b[(c >> 1) * C + G:(c >> 1) * C + G + S, (c & 1) * C + G:(c & 1) * C + G + S] - a[:, :, c]).mean() for c in range(4)]
import os; print(dst, os.path.getsize(dst) // 1024, 'kB, průměrná chyba rovin', [round(float(x), 2) for x in e])
