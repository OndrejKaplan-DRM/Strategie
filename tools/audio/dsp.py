"""Základní stavebnice pro zvuky: obálky, šumy, filtry, modální kov a sklo, dozvuk."""
import numpy as np, soundfile as sf, os
from scipy import signal
from pedalboard import Pedalboard, Reverb, Compressor, Limiter, HighpassFilter, LowpassFilter, Distortion, Chorus, Delay, PitchShift
SR = 44100
VS = os.path.join(os.path.dirname(__file__), '../../dl/vsco/')
rng = np.random.default_rng(7)
def seed(s):
    global rng; rng = np.random.default_rng(s)
def T(d): return np.arange(int(d * SR)) / SR
def noise(d): return rng.standard_normal(int(d * SR))
def pink(d):
    n = int(d * SR); X = np.fft.rfft(rng.standard_normal(n)); f = np.arange(len(X)); f[0] = 1; y = np.fft.irfft(X / np.sqrt(f), n); return y / (np.std(y) + 1e-9)
def brown(d):
    n = int(d * SR); X = np.fft.rfft(rng.standard_normal(n)); f = np.arange(len(X)); f[0] = 1; q = f * SR / n; w = np.minimum(1, (q / 55) ** 3); y = np.fft.irfft(X / f * w, n); return y / (np.std(y) + 1e-9)
def exp(t, d): return np.exp(-t / d)
def ad(t, a, d): return np.minimum(1, t / max(a, 1e-4)) * np.exp(-np.maximum(0, t - a) / d)
def bell(t, c, w): return np.exp(-((t - c) / w) ** 2)
def sweep(t, f0, f1, k): f = f1 + (f0 - f1) * np.exp(-t / k); return np.sin(2 * np.pi * np.cumsum(f) / SR)
def glide(t, pts): f = np.interp(t, [p[0] for p in pts], [p[1] for p in pts]); return 2 * np.pi * np.cumsum(f) / SR
def lp(x, f, o=2): return signal.sosfilt(signal.butter(o, min(f, SR * .45), 'low', fs=SR, output='sos'), x)
def hp(x, f, o=2): return signal.sosfilt(signal.butter(o, f, 'high', fs=SR, output='sos'), x)
def bp(x, a, b, o=2): return signal.sosfilt(signal.butter(o, [a, min(b, SR * .45)], 'band', fs=SR, output='sos'), x)
def tvlp(x, fc, res=0.3):
    """Dolní propust s proměnnou mezí (stavový filtr po blocích)."""
    n = len(x); out = np.zeros(n); B = 128; zi = np.zeros((2, 2)); fc = np.broadcast_to(fc, (n,))
    for i in range(0, n, B):
        s = signal.butter(4, float(np.clip(fc[i], 30, SR * .44)), 'low', fs=SR, output='sos'); out[i:i + B], zi = signal.sosfilt(s, x[i:i + B], zi=zi)
    return out
def modes(d, fs, ds, gs, jitter=0.0):
    t = T(d); y = np.zeros(len(t))
    for f, q, g in zip(fs, ds, gs): y += g * np.sin(2 * np.pi * f * (1 + jitter * rng.uniform(-1, 1)) * t + rng.uniform(0, 6.28)) * np.exp(-t / q)
    return y
def metal(d, f=300, n=14, dec=.25, spread=1.0, br=1.0):
    r = np.array([1, 1.59, 2.14, 2.65, 2.92, 3.5, 4.06, 4.6, 5.13, 5.94, 6.7, 7.4, 8.3, 9.6, 10.9, 12.2])[:n] ** spread; return modes(d, f * r, dec / (1 + r * .28), br ** np.arange(n) / (1 + r * .25), .02)
def glass(d, f=1800, n=9, dec=.35):
    r = np.array([1, 2.32, 4.25, 6.63, 9.38, 1.51, 3.11, 5.4, 7.9])[:n]; return modes(d, f * r, dec / (1 + r * .32), 1 / (1 + r * .55), .015)
def add(a, b, at=0.0, g=1.0):
    i = int(at * SR); n = max(len(a), i + len(b)); o = np.zeros(n); o[:len(a)] += a; o[i:i + len(b)] += b * g; return o
def mix(*l):
    o = np.zeros(1)
    for e in l: o = add(o, e[0], e[1] if len(e) > 1 else 0, e[2] if len(e) > 2 else 1)
    return o
def sat(x, k=1.5): return np.tanh(x * k) / np.tanh(k)
def verb(x, size=.4, wet=.25, damp=.5, tail=1.0, width=0): y = np.concatenate([x, np.zeros(int(tail * SR))]).astype(np.float32); return Pedalboard([Reverb(room_size=size, damping=damp, wet_level=wet, dry_level=1 - wet * .4, width=width)])(y, SR).astype(np.float64)
def outdoor(x, wet=.3):
    """Ozvěna v kaňonu: rozmazané odrazy, které temní se vzdáleností."""
    y = np.concatenate([x, np.zeros(int(.95 * SR))]); o = y.copy()
    for d, g, f, w in ((.058, .5, 2800, .012), (.121, .4, 1900, .022), (.206, .3, 1300, .035), (.34, .2, 900, .055), (.5, .13, 650, .08)):
        i = int(d * SR); nb = rng.standard_normal(int(w * 5 * SR)) * np.exp(-np.arange(int(w * 5 * SR)) / (w * SR)); nb /= np.sqrt((nb ** 2).sum()); e = signal.fftconvolve(lp(y, f), nb)[:len(y)]; o[i:] += e[:-i] * g * wet * 2
    return o
def trim(x, th=.0012, fade=.012):
    a = np.abs(x); i = np.where(a > th * a.max())[0]; x = x[max(0, i[0] - 40):i[-1] + 1].copy() if len(i) else x; n = min(len(x), int(fade * SR)); x[-n:] *= np.linspace(1, 0, n) ** 1.5; return x
def norm(x, peak=.89): return x / (np.abs(x).max() + 1e-9) * peak
def loud(x, db=-16.0, peak=.92):
    """Srovná vnímanou hlasitost: nejsilnějších 60 ms na danou úroveň, špička omezená."""
    k = int(.06 * SR); y = hp(x, 90); e = np.sqrt(np.convolve(y * y, np.ones(k) / k, 'same') + 1e-12).max(); x = x * 10 ** (db / 20) / e; p = np.abs(x).max()
    if p > peak: x = np.tanh(x / peak * .98) * peak if p < peak * 2.2 else np.tanh(x * (2.2 / p)) / np.tanh(2.2) * peak
    return x
_c = {}
def smp(path, dur=None, rate=1.0, start=0.0):
    k = path
    if k not in _c:
        x, s = sf.read(os.path.join(VS, path), always_2d=True); x = x.mean(1)
        if s != SR: x = signal.resample_poly(x, SR, s)
        a = np.abs(x); i = np.where(a > .02 * a.max())[0]; _c[k] = x[max(0, i[0] - 60):] / a.max()
    x = _c[k][int(start * SR):]
    if rate != 1: x = np.interp(np.arange(0, len(x) - 1, rate), np.arange(len(x)), x)
    if dur: n = min(len(x), int(dur * SR)); x = x[:n].copy(); f = min(n, int(.06 * SR)); x[-f:] *= np.linspace(1, 0, f)
    return x
