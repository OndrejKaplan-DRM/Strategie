"""Vzorkový přehrávač nad VSCO 2 CE: výšky si změří ze zvuku, ne z názvu souboru."""
import os, re, json, glob, numpy as np, soundfile as sf
from scipy import signal
SR = 44100
VS = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../dl/vsco/')
CACHE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../out/vsco_index.json')
PC = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
INST = {
 'vln': 'Strings/Violin Section/susVib', 'vlnsp': 'Strings/Violin Section/Spic', 'vlntr': 'Strings/Violin Section/Trem', 'vla': 'Strings/Viola Section/susvib', 'vlasp': 'Strings/Viola Section/spic', 'vc': 'Strings/Cello Section/susvib', 'vcsp': 'Strings/Cello Section/spic', 'vcpz': 'Strings/Cello Section/pizzT', 'vctr': 'Strings/Cello Section/trem',
 'cb': 'Strings/Solo Contrabass/SusVib', 'cbpz': 'Strings/Solo Contrabass/Pizz', 'cbsp': 'Strings/Solo Contrabass/Spic', 'solo': 'Strings/Solo Violin/Arco Vib', 'harp': 'Strings/Harp',
 'hn': 'Brass/F Horn/sus', 'hnst': 'Brass/F Horn/stac', 'tbn': 'Brass/Tenor Trombone/sus', 'tbnst': 'Brass/Tenor Trombone/stac', 'tpt': 'Brass/Trumpet/sus', 'tptst': 'Brass/Trumpet/stac', 'tuba': 'Brass/Tuba/sus', 'tubast': 'Brass/Tuba/stac',
 'bsn': 'Woodwinds/Bassoon/sus', 'bsnst': 'Woodwinds/Bassoon/stac', 'cl': 'Woodwinds/Clarinet/susLong', 'fl': 'Woodwinds/Flute/susvib', 'ob': 'Woodwinds/Oboe/Vib',
 'organ': 'Keys/Organ/Quiet', 'organf': 'Keys/Organ/Loud', 'glock': 'Percussion/Glock', 'mar': 'Percussion/Marimba', 'xylo': 'Percussion/Xylo', 'timp': 'Percussion/Timpani',
}
LOW = {'cb', 'cbpz', 'cbsp', 'tuba', 'tubast', 'vc', 'vcsp', 'vcpz', 'vctr', 'tbn', 'tbnst', 'bsn', 'bsnst', 'timp', 'organ', 'organf', 'mar'}
def load(p):
    x, s = sf.read(p, always_2d=True, dtype='float32'); x = x if x.shape[1] == 2 else np.repeat(x, 2, 1)
    if s != SR: x = signal.resample_poly(x, SR, s, axis=0).astype(np.float32)
    return x
def pitch(x, pc=None, lo=28, hi=2600):
    """Základní tón: shoda řady harmonických ve spektru, volitelně omezená na třídu tónu z názvu."""
    m = x.mean(1); a = np.abs(m); i = np.argmax(a > .15 * a.max()); s = m[i + int(.08 * SR):i + int(.08 * SR) + 65536]
    if len(s) < 4096: s = m[i:i + 65536]
    n = 1 << 18; S = np.abs(np.fft.rfft(s * np.hanning(len(s)), n)); f = np.fft.rfftfreq(n, 1 / SR); L = np.log1p(S / S.max() * 300); best = None
    for midi in range(18, 112):
        if pc is not None and midi % 12 != pc: continue
        for c in np.arange(-50, 51, 5):
            f0 = 440 * 2 ** ((midi - 69 + c / 100) / 12)
            if f0 < lo or f0 > hi: continue
            h = np.arange(1, 11) * f0; h = h[h < 12000]; w = 1 / np.arange(1, len(h) + 1) ** .5; v = np.interp(h, f, L); mid = np.interp((np.arange(len(h)) + .5) * f0, f, L); sc = (v * w).sum() / w.sum() - .8 * (mid * w).sum() / w.sum() - (0 if v[0] > .5 else .35)
            if best is None or sc > best[0]: best = (sc, midi, c)
    return best
def index():
    if os.path.exists(CACHE): return json.load(open(CACHE))
    out = {}
    for k, d in INST.items():
        l = []
        for p in sorted(glob.glob(VS + d + '/*.wav')):
            b = os.path.basename(p); m = re.search(r'_([A-G])(#?)(-?\d)(?=[_.])', b); pc = (PC[m[1]] + (1 if m[2] else 0)) % 12 if m else None; v = re.search(r'_v(\d)', b); v = int(v[1]) if v else {'p': 1, 'mp': 1, 'mf': 2, 'f': 3}.get((re.search(r'_(p|mp|mf|f)\.wav', b) or [0, 'mf'])[1], 2); x = load(p); a = np.abs(x).max(1); r = pitch(x, pc); pk = a.max(); on = int(np.argmax(a > .06 * pk)); l.append(dict(p=os.path.relpath(p, VS), m=int(r[1]), c=float(r[2]), s=float(r[0]), v=v, on=on, n=len(x), pk=float(pk), name=(m[0][1:] if m else '')))
        nm = lambda q: PC[q['name'][0]] + (1 if '#' in q['name'] else 0) + 12 * (int(re.search(r'-?\d', q['name'])[0]) + 1)
        if l and l[0]['name']:
            of = [q['m'] - nm(q) for q in l if q['name']]; mo = 12 if k in ('glock', 'xylo') else max(set(of), key=of.count)
            for q in l:
                t = nm(q) + mo
                if t != q['m']: q['m'] = t; q['c'] = float((pitch(load(VS + q['p']), t % 12, 440 * 2 ** ((t - 69.8) / 12), 440 * 2 ** ((t - 68.2) / 12)) or (0, 0, 0))[2])
        if k == 'timp':                                             # hlavní mód bubnu, ne nejsilnější částečný tón
            F = {1: 89.7, 2: 122.1, 3: 142.5, 4: 168.9, 5: 191.3}
            for q in l: e = 69 + 12 * np.log2(F[int(re.search(r'Timpani(\d)', q['p'])[1])] / 440); q['m'] = int(round(e)); q['c'] = float((e - round(e)) * 100)
        if k in ('organ', 'organf'):                                # číslo v názvu roste po půltónech
            for q in l:
                nn = int(re.findall(r'\d+', os.path.basename(q['p']))[-2 if k == 'organ' else -1]); t = (nn - 86 if nn > 120 else nn - 28) if k == 'organ' else nn + 23
                if t != q['m']: q['m'] = t; q['c'] = 0.0
        out[k] = l
    os.makedirs(os.path.dirname(CACHE), exist_ok=True); json.dump(out, open(CACHE, 'w')); return out
if __name__ == '__main__':
    I = index()
    for k, l in I.items():
        ms = sorted({q['m'] for q in l}); of = [q['m'] - (PC[q['name'][0]] + (1 if '#' in q['name'] else 0) + 12 * (int(re.search(r'-?\d', q['name'])[0]) + 1)) for q in l if q['name']]; print(f"{k:7s} {len(l):3d} vzorků  {ms[0]}–{ms[-1]}  posun názvu {sorted(set(of))}  délka {min(q['n'] for q in l) / SR:.1f}–{max(q['n'] for q in l) / SR:.1f} s  vrstvy {sorted({q['v'] for q in l})}  ladění {np.mean([q['c'] for q in l]):+.0f}")
