# Změří skladby v assets/audio/hudba_*.mp3: délka, hlasitost, tempo a začátek prvního taktu. Zapíše je do tabulka.json, podle toho hra přechází.
# python3 tools/zvuk/hudba.py
import glob, json, os, re, subprocess, sys
import numpy as np
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/audio/')
SR = 22050


def nacti(f):
    b = subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout
    return np.frombuffer(b, np.float32)


def hlasitost(f):
    e = subprocess.run(['ffmpeg', '-nostdin', '-i', f, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', e)[-1])


def tempo(x):
    """Tempo z nástupů: autokorelace síly změn ve spektru; vrací tempo, začátek taktu a jistotu 0..1."""
    H, N = 512, 2048
    n = (len(x) - N) // H
    if n < 400:
        return None
    w = np.hanning(N)
    S = np.stack([np.log1p(200 * np.abs(np.fft.rfft(x[i * H:i * H + N] * w))[:400]) for i in range(n)])
    o = np.maximum(0, np.diff(S, axis=0)).mean(1)
    o -= np.convolve(o, np.ones(43) / 43, 'same')
    o = np.maximum(0, o)
    ac = np.correlate(o, o, 'full')[len(o) - 1:]
    ac /= ac[0] + 1e-9
    best = (0, 0)
    for bpm in np.arange(60, 185, 0.25):
        L = 60 / bpm * SR / H
        v = sum(np.interp(L * k, np.arange(len(ac)), ac) for k in (1, 2, 4, 8)) / 4 * np.exp(-0.5 * (np.log2(bpm / 112) / 0.75) ** 2)
        if v > best[0]:
            best = (v, bpm)
    bpm = best[1]
    takt = 4 * 60 / bpm * SR / H
    # začátek taktu: posun, na kterém leží nejvíc silných nástupů (první doba váží víc)
    f = [sum(o[int(round(p + k * takt / 4))] * (2 if k % 4 == 0 else 1) for k in range(int((len(o) - p - 2) / (takt / 4)))) for p in np.arange(0, takt, 1)]
    return round(float(bpm), 2), round(float(np.argmax(f) * H / SR), 3), round(float(best[0]), 2)


T = json.load(open(A + 'tabulka.json'))
T['hudba'] = {}
for f in sorted(glob.glob(A + 'hudba_*.mp3')):
    k = os.path.basename(f)[6:-4]
    x = nacti(f)
    q = {'d': round(len(x) / SR, 1), 'gain': round(min(1, 10 ** ((-16 - hlasitost(f)) / 20)), 2)}
    t = tempo(x)
    if t and t[2] > 0.16:
        q |= {'bpm': t[0], 'takt': t[1]}
    T['hudba'][k] = q
    print(k.ljust(16), q, 'jistota', t and t[2])
json.dump(T, open(A + 'tabulka.json', 'w'), separators=(',', ':'))
