"""Přehled spektrogramů: python3 spek.py výstup.png soubor…"""
import sys, numpy as np, soundfile as sf; from PIL import Image, ImageDraw; from scipy import signal
o, fs = sys.argv[1], sys.argv[2:]; W, H = 230, 150; c = 8; S = Image.new('RGB', (W * c, (H + 14) * (-(-len(fs) // c))))
for k, f in enumerate(fs):
    x, sr = sf.read(f); x = x if x.ndim == 1 else x.mean(1); n = 1024; hop = max(1, len(x) // W); q, t, Z = signal.stft(np.pad(x, 512), sr, nperseg=n, noverlap=max(0, n - hop)); D = 20 * np.log10(np.abs(Z) + 1e-6); fr = np.geomspace(40, 16000, H); I = np.array([np.interp(fr, q, D[:, i]) for i in range(D.shape[1])]).T; I = np.clip((I + 95) / 75, 0, 1); im = (np.stack([I ** 1.1, I ** 2, I ** .7 * .55], 2) * 255).astype(np.uint8)[::-1]; m = Image.fromarray(im).resize((W - 4, H)); X, Y = (k % c) * W, (k // c) * (H + 14); S.paste(m, (X, Y + 12)); ImageDraw.Draw(S).text((X + 3, Y), f"{f.split('/')[-1][:-4]} {len(x) / sr:.2f}s", fill=(255, 220, 160))
S.save(o)
