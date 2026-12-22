"""Hlasy jednotek: český TTS → rozklad hlasu (WORLD) → postava → efekty. Chór hlášky skutečně zpívá v akordech."""
import sys, os, json, hashlib, subprocess, numpy as np, soundfile as sf, pyworld as pw, sherpa_onnx
from scipy import signal
from pedalboard import Pedalboard, Reverb, Distortion, Chorus, Phaser, HighpassFilter, LowpassFilter, PeakFilter, Compressor, Bitcrush, Delay
import pyloudnorm
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..'); DL = ROOT + '/dl/'; RAW = ROOT + '/out/hlas_raw'; OUT = ROOT + '/out/hlas'; SR = 44100; FS = 22050
os.makedirs(RAW, exist_ok=True); os.makedirs(OUT, exist_ok=True); rng = np.random.default_rng(5); _t = {}
def engine(v, ls):
    k = (v, ls)
    if k not in _t:
        kw = dict(model=DL + 'jirka/cs_CZ-jirka-medium.onnx', tokens=DL + 'jirka/tokens.txt', data_dir=DL + 'jirka/espeak-ng-data', noise_scale=.55, noise_scale_w=.7, length_scale=ls) if v == 'm' else dict(model=DL + 'coqui_cs/model.onnx', tokens=DL + 'coqui_cs/tokens.txt', data_dir='', noise_scale=.6, noise_scale_w=.7, length_scale=ls)
        _t[k] = sherpa_onnx.OfflineTts(sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(vits=sherpa_onnx.OfflineTtsVitsModelConfig(**kw), num_threads=2)))
    return _t[k]
def tts(text, v='m', speed=1.0):
    h = hashlib.md5(f'{v}|{speed}|{text}'.encode()).hexdigest()[:16]; p = f'{RAW}/{h}.wav'
    if not os.path.exists(p):
        g = engine(v, 1.0).generate(text, sid=0, speed=speed); x = np.array(g.samples, np.float32); a = np.abs(x); i = np.where(a > .012 * a.max())[0]; x = x[max(0, i[0] - 500):i[-1] + 1400]; sf.write(p, x, g.sample_rate)
    x, s = sf.read(p); assert s == FS; return x.astype(np.float64)
def analyze(x): f0, t = pw.harvest(x, FS, f0_floor=65, f0_ceil=420); f0 = pw.stonemask(x, f0, t, FS); return f0, t, pw.cheaptrick(x, f0, t, FS), pw.d4c(x, f0, t, FS)
def warp(sp, k):
    if abs(k - 1) < .01: return sp
    n = sp.shape[1]; q = np.clip(np.arange(n) / k, 0, n - 1); i = q.astype(int); j = np.minimum(i + 1, n - 1); f = q - i; return np.maximum(sp[:, i] * (1 - f) + sp[:, j] * f, 1e-16)
def synth(A, pitch=1.0, form=1.0, flat=0.0, notes=None, breath=0.0, vib=0.0, slow=1.0, glide=0.05):
    """notes: řada půltónů (MIDI); hlas je drží jako zpěv, mění je po slabikách."""
    f0, t, sp, ap = A; v = f0 > 0; med = np.median(f0[v]) if v.any() else 150; g = f0.copy()
    if notes is not None:
        n = len(f0); env = np.log(sp[:, 3:60].sum(1) + 1e-12); env = np.convolve(env, np.hanning(17) / np.hanning(17).sum(), 'same'); pk = signal.find_peaks(env * v, distance=26, prominence=.35)[0]; pk = pk if len(pk) else [n // 2]; ed = [0] + [int((a + b) / 2) for a, b in zip(pk[:-1], pk[1:])] + [n]; tgt = np.zeros(n)
        for i in range(len(ed) - 1): tgt[ed[i]:ed[i + 1]] = notes[i % len(notes)] if i < len(ed) - 2 else notes[-1]
        k = int(glide / .005) | 1; tgt = np.convolve(np.pad(tgt, k // 2, 'edge'), np.ones(k) / k, 'valid')[:n]; tt = np.arange(n) * .005; g = np.where(v, 440 * 2 ** ((tgt - 69 + .22 * np.sin(2 * np.pi * 5.4 * tt) * np.minimum(1, tt / .3)) / 12), 0)
        vi = np.where(v)[0]
        if len(vi): g = np.where(v, g, 0)
    else: g = np.where(v, (med * (f0 / med) ** (1 - flat)) * pitch, 0); g = np.where(v, g * 2 ** (vib * np.sin(2 * np.pi * 5.5 * np.arange(len(g)) * .005) / 12), 0)
    s2 = warp(sp, form); a2 = np.clip(warp(ap, form) + breath * (1 - ap), 0, 1); y = pw.synthesize(g, np.ascontiguousarray(s2), np.ascontiguousarray(a2), FS, 5.0 * slow); return signal.resample_poly(y, 2, 1)
def T(n): return np.arange(n) / SR
def add(a, b, at=0, g=1.0): i = int(at * SR); n = max(len(a), i + len(b)); o = np.zeros(n); o[:len(a)] += a; o[i:i + len(b)] += b * g; return o
def rms(x): return np.sqrt((x ** 2).mean() + 1e-12)
def nz(x, d=0.0): return x / (rms(x) + 1e-9) * .1
def fx(x, *b, tail=.0): return Pedalboard(list(b))(np.concatenate([x, np.zeros(int(tail * SR))]).astype(np.float32), SR).astype(np.float64)
def band(x, a, b, o=2): return signal.sosfilt(signal.butter(o, [a, b], 'band', fs=SR, output='sos'), x)
def env(x, ms=18): k = int(ms * SR / 1000); return np.sqrt(np.convolve(x * x, np.ones(k) / k, 'same'))
def ring(x, f, d): return x * (1 - d + d * np.sin(2 * np.pi * f * T(len(x))))
def comb(x, ms, g, n=5): o = x.copy(); [o.__setitem__(slice(int(ms * k * SR / 1000), None), o[int(ms * k * SR / 1000):] + x[:-int(ms * k * SR / 1000)] * g ** k) for k in range(1, n)]; return o
def hiss(d, a=.01, r=.12): n = int(d * SR); t = T(n); return band(rng.standard_normal(n), 2600, 9500) * np.minimum(1, t / a) * np.exp(-np.maximum(0, t - d + r) / (r * .4))
def click(f=1500, d=.05): t = T(int(d * SR)); return np.sin(2 * np.pi * f * t) * np.exp(-t / .006) + rng.standard_normal(len(t)) * np.exp(-t / .002) * .5
def bub(f, d): t = T(int(d * SR)); return np.sin(2 * np.pi * np.cumsum(f * (1 + 1.3 * t / d)) / SR) * np.minimum(1, t / .003) * np.exp(-t / (d * .35))
def bubbles(x, n, g, f=(300, 1100)):
    o = np.concatenate([x, np.zeros(int(.12 * SR))])
    for _ in range(n): o = add(o, bub(rng.uniform(*f), rng.uniform(.03, .09)), rng.uniform(0, max(.05, len(x) / SR - .05)), g * rng.uniform(.4, 1))[:len(o)]
    return o
def metalbody(x, fs, q=40, g=.35):
    o = x.copy()
    for f in fs: b, a = signal.iirpeak(f, q, SR); o += signal.lfilter(b, a, x) * g
    return o
# ── Huť: plech, pára, membrána ──
def robot(x, lo=230, hi=5200, r=34, d=.16, drive=5, body=(420, 780, 1330, 2150), h=.05): y = metalbody(ring(nz(x), r, d), body, 22, .3); y = fx(y, HighpassFilter(lo), LowpassFilter(hi), Distortion(drive), PeakFilter(1700, 4, .9)); return add(nz(y), hiss(.16), max(0, len(y) / SR - .05), h)
def radio(x, lo=420, hi=3300, drive=9): y = fx(nz(x), HighpassFilter(lo), HighpassFilter(lo), LowpassFilter(hi), Distortion(drive), Compressor(-24, 4)); y = nz(y) + band(rng.standard_normal(len(y)), 900, 3000) * .004; return add(add(click(1900) * .06, y, .035), click(1300) * .05, .035 + len(y) / SR)
V = {}
def voice(*names):
    def w(f): [V.__setitem__(n, f) for n in names]; return f
    return w
@voice('kovar')
def _(t, k): return robot(synth(analyze(tts(t, 'm', 1.08)), .88, .94, .25), 200, 5600, 30, .12, 4)
@voice('nytar')
def _(t, k): return radio(robot(synth(analyze(tts(t, 'm', 1.14)), 1.04, 1.03, .3), 300, 4800, 42, .14, 4, h=0), 380, 3900, 7)
@voice('topic')
def _(t, k): y = synth(analyze(tts(t, 'm', 1.0)), .74, .86, .15, breath=.35); y = robot(y, 160, 4600, 26, .2, 10, (310, 640, 1100)); e = env(y); return add(y, band(rng.standard_normal(len(y)), 400, 3200) * e * .5, 0, .8)
@voice('beran')
def _(t, k): y = synth(analyze(tts(t, 'm', .96)), .58, .76, .3); return fx(robot(y, 90, 3900, 21, .22, 9, (180, 360, 610, 1250)), Reverb(room_size=.25, wet_level=.12, dry_level=.9), tail=.25)
@voice('houfnice')
def _(t, k): return radio(robot(synth(analyze(tts(t, 'f', 1.05)), .93, .97, .35), 320, 4600, 50, .1, 3, h=0), 420, 3500, 8)
@voice('magnet')
def _(t, k):
    x = nz(synth(analyze(tts(t, 'f', 1.0)), .9, .95, .75)); n = len(x); t_ = T(n); car = signal.sawtooth(2 * np.pi * 100 * t_) + .6 * signal.sawtooth(2 * np.pi * 150.3 * t_) + .3 * rng.standard_normal(n); o = np.zeros(n); ed = np.geomspace(140, 7200, 19)
    for a, b in zip(ed[:-1], ed[1:]): o += band(car, a, b) * env(band(x, a, b), 12)
    return fx(nz(o) * .75 + x * .62, Chorus(rate_hz=1.4, depth=.18, mix=.3), PeakFilter(2300, 3), HighpassFilter(130))
@voice('vzducholod')
def _(t, k): y = synth(analyze(tts(t, 'm', 1.05)), 1.12, .95, 0); return fx(radio(nz(y), 330, 3000, 6), Delay(delay_seconds=.09, feedback=.18, mix=.16), tail=.2)
@voice('vyhen')
def _(t, k): A = analyze(tts(t, 'm', .86)); y = nz(synth(A, .44, .66, .3, slow=1.05)) + nz(synth(A, .88, .7, .3, slow=1.05)) * .35; y = metalbody(nz(y), (95, 150, 240, 410, 720), 18, .5); y = y + band(rng.standard_normal(len(y)), 90, 700) * env(y) * .9; return fx(fx(nz(y), Distortion(8), LowpassFilter(3800), PeakFilter(1500, 5, .8)), Reverb(room_size=.55, damping=.4, wet_level=.24, dry_level=.85), tail=.7)
# ── Příliv: voda v hlase ──
def wet(x, room=.45, w=.2, rate=.9, depth=.25, mix=.35, tail=.5): return fx(nz(x), Chorus(rate_hz=rate, depth=depth, centre_delay_ms=9, mix=mix), Reverb(room_size=room, damping=.75, wet_level=w, dry_level=.88), tail=tail)
@voice('poustevnik')
def _(t, k): y = synth(analyze(tts(t, 'm', 1.12)), 1.55, 1.28, .1); y = nz(y) * (1 + .22 * np.sin(2 * np.pi * 27 * T(len(y)))); return wet(bubbles(nz(y), 7, .045), .25, .1, 1.6, .15, .25, .2)
@voice('hejno')
def _(t, k):
    o = np.zeros(10)
    for i, (p, f, d, g, v) in enumerate(((1.0, 1.05, 0, 1, 'm'), (1.18, 1.16, .028, .75, 'f'), (.86, .98, .05, .7, 'm'), (1.42, 1.24, .075, .5, 'f'), (1.1, 1.1, .1, .5, 'm'), (1.3, 1.2, .018, .45, 'm'))): o = add(o, nz(synth(analyze(tts(t, v, 1.08)), p, f, .3)), d, g)
    return wet(o, .3, .14, 2.2, .2, .3, .3)
@voice('jezovka')
def _(t, k): y = synth(analyze(tts(t, 'f', 1.0)), 1.12, 1.18, .45, breath=.72); y = nz(y) * (1 + .3 * np.sign(np.sin(2 * np.pi * 19 * T(len(y))))); return wet(fx(y, HighpassFilter(320), PeakFilter(3600, 6)), .35, .16, .6, .3, .3, .35)
@voice('zelva')
def _(t, k): y = synth(analyze(tts(t, 'f', .84)), .6, .78, .15, slow=1.1, breath=.15); return wet(bubbles(nz(y), 4, .05, (160, 420)), .5, .18, .5, .2, .3, .5)
@voice('pistolnice')
def _(t, k): y = synth(analyze(tts(t, 'f', 1.26)), 1.36, 1.22, 0); y = nz(y); y = add(add(click(2600, .06) * .16, y, .09), click(2900, .06) * .12, .11 + len(y) / SR); return wet(y, .25, .1, 1.8, .15, .25, .25)
@voice('sirena')
def _(t, k): A = analyze(tts(t, 'f', .9)); y = nz(synth(A, 1.1, 1.05, 0, breath=.3, vib=.35)) + nz(synth(A, 1.65, 1.08, .1, breath=.45, vib=.4)) * .28; return wet(y, .85, .34, .35, .35, .4, 1.1)
@voice('manta')
def _(t, k): y = synth(analyze(tts(t, 'f', .97)), .88, .95, .2, breath=.28); return fx(wet(y, .6, .22, .4, .3, .3, .5), Phaser(rate_hz=.7, depth=.6, mix=.45))
@voice('leviatan')
def _(t, k):
    A = analyze(tts(t, 'm', .82)); y = nz(synth(A, .4, .64, .1, slow=1.12)) + nz(synth(A, .8, .68, .1, slow=1.12)) * .4; n = len(y) + int(.5 * SR); t_ = T(n); f = 92 + 38 * np.sin(2 * np.pi * .55 * t_) + 16 * np.sin(2 * np.pi * 1.3 * t_); w = sum(np.sin(2 * np.pi * np.cumsum(f * q) / SR) / q for q in (1, 2, 3)) * np.sin(np.pi * np.minimum(1, t_ / (n / SR))) ** .7; return wet(add(y, w * .035), .95, .32, .3, .4, .35, 1.3)
# ── Chór: hlášky se zpívají ──
def chant(t, v, notes, form=1.0, gs=(1, .7, .6), speed=.95, breath=.04, spread=.0, slow=1.0):
    A = analyze(tts(t, v, speed)); o = np.zeros(10)
    for i, (n, g) in enumerate(zip(notes, gs)): o = add(o, nz(synth(A, 1, form * (1 + .015 * i), notes=n, breath=breath, slow=slow)), i * spread, g)
    return o
def crystal(x, room=.7, w=.26, tail=.9, sh=.12): y = nz(x); e = env(y, 30); b = band(y, 2500, 9000); y = y + b * .5 + sum(band(y, f * .97, f * 1.03) for f in (1175, 1760, 2349, 3520)) * sh * 4; return fx(nz(y), Chorus(rate_hz=.8, depth=.1, centre_delay_ms=6, mix=.22), Reverb(room_size=room, damping=.2, wet_level=w, dry_level=.86), tail=tail)
N = {'v': 0, 'r': 1, 'u': 2, 's': 1, 'z': 3, 'o': 0}                       # obrat melodie podle druhu hlášky
def tune(k, a): return [a[0], a[1], a[2], a[1] if N[k[0]] == 0 else a[2]] if N[k[0]] in (0, 1) else [a[2], a[2], a[1], a[2]] if N[k[0]] == 2 else [a[0], a[1], a[2], a[3]]
@voice('stripek')
def _(t, k): return crystal(chant(t, 'f', [tune(k, (74, 76, 81, 86)), tune(k, (78, 81, 86, 90))], 1.26, (1, .3), 1.05), .5, .2, .6, .2)
@voice('tenor')
def _(t, k): return crystal(chant(t, 'm', [tune(k, (50, 52, 57, 62)), tune(k, (57, 59, 64, 69))], .98, (1, .42), 1.02), .55, .2, .7)
@voice('sopran')
def _(t, k): return crystal(chant(t, 'f', [tune(k, (69, 71, 74, 78)), tune(k, (74, 76, 81, 83))], 1.08, (1, .4), .95), .75, .3, 1.0, .16)
@voice('fuga')
def _(t, k): return crystal(chant(t, 'f', [tune(k, (64, 67, 71, 74)), tune(k, (71, 74, 78, 81)), tune(k, (76, 79, 83, 86))], 1.02, (1, .5, .32), 1.18, spread=.13), .4, .16, .6)
@voice('kanon')
def _(t, k): return crystal(chant(t, 'm', [tune(k, (45, 47, 50, 52)), tune(k, (52, 54, 57, 59)), tune(k, (57, 59, 62, 64))], .9, (1, .5, .4), .95, spread=.22), .6, .2, .8, .08)
@voice('flazolet')
def _(t, k): return crystal(chant(t, 'f', [tune(k, (76, 78, 83, 88))], 1.18, (1,), 1.1, breath=.3), .6, .28, .8, .3)
@voice('kantor')
def _(t, k): return crystal(chant(t, 'm', [tune(k, (50, 52, 54, 57)), tune(k, (57, 57, 62, 62)), tune(k, (62, 64, 66, 69)), tune(k, (66, 69, 69, 74))], 1.0, (1, .5, .46, .26), .9), .85, .3, 1.1)
@voice('requiem')
def _(t, k):
    y = chant(t, 'm', [tune(k, (38, 38, 41, 38)), tune(k, (45, 45, 48, 45)), tune(k, (50, 50, 53, 50)), tune(k, (53, 53, 57, 53)), tune(k, (57, 57, 60, 57))], .86, (1, .8, .7, .5, .4), .82, slow=1.08); n = len(y); t_ = T(n); org = sum(np.sin(2 * np.pi * f * h * t_) / h for f in (73.4, 110, 146.8) for h in (1, 2, 3, 4, 6)) * env(y, 90) * .35; return crystal(y + org, .95, .34, 1.7, .05)
@voice('por_hut')
def _(t, k): y = synth(analyze(tts(t, 'f', 1.0)), .9, .94, 0); return fx(fx(nz(y), HighpassFilter(380), LowpassFilter(3700), Distortion(7), PeakFilter(1500, 4, .8), Compressor(-22, 4)), Delay(delay_seconds=.075, feedback=.22, mix=.2), Reverb(room_size=.4, damping=.4, wet_level=.14, dry_level=.9), tail=.4)
@voice('por_priliv')
def _(t, k): A = analyze(tts(t, 'f', .88)); y = nz(synth(A, .74, .86, 0, breath=.18)) + nz(synth(A, .37, .8, 0, breath=.1)) * .4; return wet(bubbles(y, 3, .03, (200, 500)), .85, .3, .4, .25, .35, .9)
@voice('por_chor')
def _(t, k): return crystal(chant(t, 'm', [[52, 52, 54, 52, 50], [59, 59, 61, 59, 57], [64, 64, 66, 64, 62]], 1.0, (1, .42, .3), .95), .9, .28, 1.0)
METER = pyloudnorm.Meter(SR, block_size=.2)
def final(y, lufs=-17):
    y = signal.sosfilt(signal.butter(2, 70, 'high', fs=SR, output='sos'), np.nan_to_num(y)); a = env(y, 10); i = np.where(a > a.max() * .012)[0]; y = y[max(0, i[0] - 200):i[-1] + 1]; f = min(len(y), int(.05 * SR)); y[-f:] *= np.linspace(1, 0, f); l = METER.integrated_loudness(np.pad(y, (0, max(0, int(.45 * SR) - len(y))))); y = y * 10 ** ((lufs - l) / 20); p = np.abs(y).max(); return np.tanh(y / .9 * 1.0) * .9 if p > .88 else y
if __name__ == '__main__':
    J = json.loads(subprocess.check_output(['node', '-e', "import('" + os.path.abspath(ROOT) + "/src/data/hlasy.js').then(m=>console.log(JSON.stringify(m)))"])); only = sys.argv[1].split(',') if len(sys.argv) > 1 else None; n = 0; tot = 0
    jobs = [(u, f'{k}{i}', t) for u, L in J['HLASKY'].items() for k, l in L.items() for i, t in enumerate(l)] + [('por_' + f, k, t) for f, p in J['PORADCI'].items() for k, t in p['l'].items()]
    for u, k, t in jobs:
        if only and u not in only: continue
        p = f'{OUT}/{u}_{k}.wav'; h = p + '.txt'; sig = t + '|' + hashlib.md5(open(__file__, 'rb').read()).hexdigest()
        rng = np.random.default_rng(abs(hash(u + k)) % 2 ** 31 if 0 else sum(map(ord, u + k)) * 7919); y = final(V[u](t, k), -16 if u.startswith('por') else -17); sf.write(p, y.astype(np.float32), SR, subtype='PCM_16'); n += 1; tot += len(y) / SR
    print(n, 'hlášek', round(tot, 1), 's')
