"""Zápis a vykreslení hudby: stopy, noty v dobách, dynamika, sál, mistrování."""
import numpy as np, os, re, glob, soundfile as sf
from scipy import signal
from sampler import index, load, VS, SR, PC
import pyloudnorm
from pedalboard import Pedalboard, Compressor, Limiter, HighpassFilter, LowShelfFilter, HighShelfFilter, PeakFilter
IDX = index(); R = np.random.default_rng(3); _raw = {}
def N(s):
    if isinstance(s, (int, float)): return int(s)
    if re.fullmatch(r'\d+', s): return int(s)
    m = re.fullmatch(r'([A-Ga-g])([#b]*)(-?\d)', s); return PC[m[1].upper()] + m[2].count('#') - m[2].count('b') + 12 * (int(m[3]) + 1)
def raw(q):
    k = q['p']
    if k not in _raw:
        x = load(VS + k); a = max(0, q['on'] - int(.012 * SR)); x = x[a:].copy(); n = min(len(x), int(1.2 * SR)); r = np.sqrt((x[:n] ** 2).mean()) + 1e-9; pk = np.abs(x).max(); _raw[k] = (x / max(r * 9, pk * .8)).astype(np.float32)
        if len(_raw) > 420: _raw.pop(next(iter(_raw)))
    return _raw[k]
class Track:
    """inst = klíč rejstříku nebo funkce(midi, délka, síla) → mono."""
    def __init__(s, inst, gain=1.0, pan=0.0, rel=.22, atk=.0, lead=.0, send=.3, layer=None, auto=None, width=.7): s.inst, s.gain, s.pan, s.rel, s.atk, s.lead, s.send, s.layer, s.auto, s.width, s.n = inst, gain, pan, rel, atk, lead, send, layer, auto or [], width, []
    def add(s, beat, dur, note, vel=.7): s.n.append((beat, dur, N(note), vel))
    def mel(s, beat, text, vel=.7, leg=1.0, tr=0):
        """'D4:1.5 A4:.5 r:1 [D3,F3]:2 E4:1:.9' – výška:doby[:síla], svislítka jen pro oko."""
        for w in text.split():
            if w == '|': continue
            p = w.split(':'); d = float(p[1]); v = vel * (float(p[2]) if len(p) > 2 else 1)
            if p[0] != 'r':
                for q in p[0].strip('[]').split(','): s.n.append((beat, d * leg, N(q) + tr, v))
            beat += d
        return beat
class Piece:
    def __init__(s, bpm, beats, tail=4.0): s.bpm, s.beats, s.tail, s.t = bpm, beats, tail, {}; s.perc = []
    def track(s, name, *a, **k): s.t[name] = Track(*a, **k); return s.t[name]
    def __getitem__(s, k): return s.t[k]
    def hit(s, beat, path, g=.7, pan=0.0, rate=1.0, dur=None, send=.3): s.perc.append((beat, path, g, pan, rate, dur, send))
    def grid(s, beat, pat, paths, step=.5, g=.7, pan=0.0, rate=1.0, rep=1, dur=None, send=.3):
        """Rytmus po krocích: X silně, x středně, o slabě, . nic."""
        pat = pat.replace(' ', '').replace('|', ''); L = paths if isinstance(paths, list) else [paths]
        for k in range(rep):
            for i, c in enumerate(pat):
                if c != '.': s.perc.append((beat + (k * len(pat) + i) * step, L[(k * 7 + i) % len(L)], g * {'X': 1.0, 'x': .68, 'o': .36}[c] * R.uniform(.9, 1.06), pan, rate * R.uniform(.985, 1.015), dur, send))
    def render(s, ir, wet=.32, lufs=-17.0, eq=(), name=''):
        if os.environ.get('LINT'): lint(s, name); return np.zeros((10, 2))
        sec = 60 / s.bpm; total = int((s.beats * sec + s.tail) * SR); dry = np.zeros((total, 2), np.float32); wetb = np.zeros((total, 2), np.float32); cnt = 0; stems = []
        for nm, T in s.t.items():
            bus = np.zeros((total, 2), np.float32); last = {}
            for b, d, m, v in sorted(T.n):
                t0 = b * sec - T.lead + R.uniform(-.006, .006); du = max(.05, d * sec); v = float(np.clip(v * R.uniform(.94, 1.05), .05, 1)); st = int(max(0, t0) * SR); cnt += 1
                if callable(T.inst): y = T.inst(m, du + T.rel * 2, v); y = np.repeat(y[:, None], 2, 1) if y.ndim == 1 else y; y = y * v
                else:
                    L = IDX[T.inst]; dm = min(abs(q['m'] - m) for q in L); c = [q for q in L if abs(q['m'] - m) <= dm + .01]; ls = sorted({q['v'] for q in c}); lay = T.layer or ls[min(len(ls) - 1, int(v * len(ls) * .999))]; lay = min(ls, key=lambda q: abs(q - lay)); c = [q for q in c if q['v'] == lay]; q = c[(last.get(m, R.integers(0, 9)) + 1) % len(c)]; last[m] = last.get(m, 0) + 1
                    x = raw(q); rate = 2 ** ((m - q['m'] - q['c'] / 100 + R.uniform(-.03, .03)) / 12); need = int((du + T.rel * 5) * SR); src = np.arange(need) * rate; src = src[src < len(x) - 2]; i = src.astype(np.int64); f = (src - i)[:, None].astype(np.float32); y = x[i] * (1 - f) + x[i + 1] * f
                    if len(y) < need * .98 and len(x) > 3 * SR:                       # dlouhý tón: smyčka s prolnutím
                        while len(y) < need: k = int(1.2 * SR); body = y[int(.35 * len(y)):]; h = np.linspace(0, 1, k)[:, None].astype(np.float32); y = np.concatenate([y[:-k], y[-k:] * (1 - h) + body[:k] * h, body[k:]])
                        y = y[:need]
                    y = y * (v ** 2.0)
                n = len(y); e = np.ones(n, np.float32); g = int(du * SR)
                if g < n: e[g:] = np.exp(-np.arange(n - g) / (T.rel * SR))
                if T.atk > 0: k = min(n, int(T.atk * SR)); e[:k] *= np.sin(np.linspace(0, np.pi / 2, k)) ** 1.5
                k = min(n, 400); e[-k:] *= np.linspace(1, 0, k); y = y * e[:, None]; en = min(total, st + n); bus[st:en] += y[:en - st].astype(np.float32)
            if T.auto: tt = np.arange(total) / SR / sec; bus *= np.interp(tt, [a[0] for a in T.auto], [a[1] for a in T.auto])[:, None].astype(np.float32)
            w = T.width; mid = bus.mean(1, keepdims=True); bus = mid + (bus - mid) * w; p = (T.pan + 1) * np.pi / 4; bus *= np.array([np.cos(p), np.sin(p)], np.float32) * 1.414 * T.gain; dry += bus; wetb += bus * T.send
            if os.environ.get('STEMS'):
                B = SR // 2; e = (bus[:len(bus) // B * B] ** 2).mean(1).reshape(-1, B).mean(1); on = e > e.max() * .003; stems.append((nm, 10 * np.log10(e[on].mean() + 1e-12), on.mean()))
        for b, path, g, pan, rate, du, send in s.perc:
            if callable(path): x = path(); x = np.repeat(x[:, None], 2, 1) if x.ndim == 1 else x
            else:
                k = ('P', path)
                if k not in _raw: z = load(VS + path); a = np.abs(z).max(1); i = int(np.argmax(a > .04 * a.max())); _raw[k] = z[max(0, i - 200):] / a.max()
                x = _raw[k]
            if abs(rate - 1) > .001: src = np.arange(0, len(x) - 2, rate); i = src.astype(np.int64); f = (src - i)[:, None].astype(np.float32); x = x[i] * (1 - f) + x[i + 1] * f
            if du: n = min(len(x), int(du * SR)); x = x[:n].copy(); k = min(n, int(.08 * SR)); x[-k:] *= np.linspace(1, 0, k)[:, None]
            st = int(max(0, b * sec + R.uniform(-.004, .004)) * SR); en = min(total, st + len(x)); p = (pan + 1) * np.pi / 4; y = x[:max(0, en - st)] * np.array([np.cos(p), np.sin(p)], np.float32) * 1.414 * g * .5; dry[st:en] += y; wetb[st:en] += y * send
        if stems: ph = np.zeros_like(dry); print(name, ' '.join(f'{n}:{v:.0f}({int(a * 100)}%)' for n, v, a in sorted(stems, key=lambda q: -q[1])))
        rv = np.stack([signal.fftconvolve(wetb[:, c], ir[:, c])[:total] for c in (0, 1)], 1); mixd = dry + rv * wet / .32; return master(mixd, lufs, eq, s, name, cnt)
def hall(t60=2.4, bright=.5, pre=.022, seed=1, dens=1.0):
    """Syntetický sál: šum tlumený po pásmech, výšky doznívají dřív."""
    g = np.random.default_rng(seed); n = int(t60 * 1.35 * SR); t = np.arange(n) / SR; out = np.zeros((n, 2))
    for lo, hi, k in ((60, 250, 1.12), (250, 1000, 1.0), (1000, 3500, .55 + .5 * bright), (3500, 11000, .22 + .42 * bright)):
        sos = signal.butter(2, [lo, hi], 'band', fs=SR, output='sos')
        for c in (0, 1): out[:, c] += signal.sosfilt(sos, g.standard_normal(n)) * 10 ** (-3 * t / (t60 * k)) * (1 if hi < 3000 else .5 + .6 * bright)
    out *= np.minimum(1, t / .035)[:, None] ** .6; p = int(pre * SR); ir = np.zeros((n + p, 2)); ir[p:] = out
    for d, a in ((.011, .5), (.017, .42), (.026, .36), (.037, .3), (.052, .22)): i = int(d * SR); ir[i, 0] += a * 9; ir[i + int(g.uniform(20, 160)), 1] += a * 9
    return (ir / np.sqrt((ir ** 2).sum(0)).mean() * .55).astype(np.float32)
def limiter(x, ceil=-1.4, look=.004, rel=.09):
    """Omezovač s předstihem; na rozdíl od hotového nepřidává hlasitost."""
    from scipy.ndimage import maximum_filter1d
    c = 10 ** (ceil / 20); p = np.abs(x).max(1); L = int(look * SR); p = maximum_filter1d(p, 2 * L + 1); g = np.minimum(1, c / np.maximum(p, 1e-9)); a = np.exp(-1 / (rel * SR)); db = np.log(g)
    from scipy.signal import lfilter
    idx = np.where(db < -1e-4)[0]
    if len(idx) == 0: return x
    rele = db.copy()                                                    # pomalé uvolnění po blocích
    B = 64; n = len(db) // B + 1; q = np.pad(db, (0, n * B - len(db))).reshape(n, B).min(1); ab = a ** B; s_ = 0.0
    for i in range(n): s_ = min(q[i], s_ * ab); q[i] = s_
    rele = np.minimum(db, np.interp(np.arange(len(db)), np.arange(n) * B + B / 2, q)); w = np.hanning(2 * L + 1); w /= w.sum(); g = np.exp(np.convolve(rele, w, 'same')); y = x * g[:, None]; return np.clip(y, -c * 1.02, c * 1.02)
def lint(p, name, step=.5):
    """Hledá ostré souzvuky (malá sekunda, velká septima) delší než půl doby."""
    ev = [(b, b + d, m, k) for k, T in p.t.items() for b, d, m, v in T.n if d >= .45 and v > .25 and k not in ('harp', 'mar', 'glock')]; bad = {}
    for t in np.arange(.25, p.beats, step):
        on = [(m, k) for b, e, m, k in ev if b <= t < e - .05]
        for i in range(len(on)):
            for j in range(i):
                iv = abs(on[i][0] - on[j][0])
                if iv % 12 in (1, 11) and iv < 26 and on[i][1] != on[j][1]: bad.setdefault(int(t // 4), set()).add((min(on[i], on[j]), max(on[i], on[j])))
    nn = 'C C# D Eb E F F# G Ab A Bb B'.split(); print(f'{name}: taktů {p.beats / 4:.0f}, sporných {len(bad)}')
    for k in sorted(bad): print('  takt', k, '; '.join(f"{nn[a[0] % 12]}{a[0] // 12 - 1}({a[1]})–{nn[b[0] % 12]}{b[0] // 12 - 1}({b[1]})" for a, b in sorted(bad[k])[:6]))
def master(x, lufs, eq, s, name, cnt):
    pb = Pedalboard([HighpassFilter(32), *eq, Compressor(threshold_db=-18, ratio=1.55, attack_ms=25, release_ms=280)]); m = pyloudnorm.Meter(SR); x = x / (np.abs(x).max() + 1e-9) * .5; x = pb(x.T.astype(np.float32), SR).T; l = m.integrated_loudness(x); x = x * 10 ** ((lufs - l) / 20); x = limiter(x, -1.4); f = int(.02 * SR); x[:f] *= np.linspace(0, 1, f)[:, None]; e = np.abs(x).max(1); z = np.where(e > 10 ** (-58 / 20))[0]; x = x[:z[-1] + int(.1 * SR)]; k = min(len(x), int(1.2 * SR)); x[-k:] *= np.linspace(1, 0, k)[:, None] ** 1.3
    print(f"{name:14s} {len(x) / SR:6.1f} s  not {cnt}  úderů {len(s.perc)}  hlasitost {m.integrated_loudness(x):.1f} LUFS  špička {20 * np.log10(np.abs(x).max()):.1f} dB", flush=True); return x
# ── syntetické nástroje ──
def _t(d): return np.arange(int(d * SR)) / SR
def harmonica(m, d, v):
    """Skleněná harmonika."""
    f = 440 * 2 ** ((m - 69) / 12); t = _t(d); y = 0
    for k, g in ((1, 1), (2, .16), (3.01, .09), (4.2, .035)): y = y + g * np.sin(2 * np.pi * f * k * t + .22 * np.sin(2 * np.pi * 4.3 * t + k) + k)
    a = min(.35, d * .4); return (y * np.minimum(1, t / a) ** 1.4 * (1 + .1 * np.sin(2 * np.pi * 4.3 * t)) * .2).astype(np.float32)
def choir(vowel='a', n=5, br=.05):
    F = {'a': ((730, 1090, 2700, 3400), (1, .5, .22, .14)), 'o': ((450, 820, 2650, 3400), (1, .42, .1, .07)), 'u': ((320, 750, 2300, 3200), (1, .26, .05, .03)), 'm': ((250, 900, 2200, 3000), (1, .1, .03, .02))}[vowel]
    def f(m, d, v):
        f0 = 440 * 2 ** ((m - 69) / 12); t = _t(d); src = np.zeros((len(t), 2))
        for i in range(n):
            det = R.uniform(-.12, .12); vib = .1 * np.sin(2 * np.pi * R.uniform(4.8, 6) * t + R.uniform(0, 6)) * np.minimum(1, t / .7); ph = 2 * np.pi * np.cumsum(f0 * 2 ** ((det + vib + .05 * np.cumsum(R.standard_normal(len(t))) / np.sqrt(np.arange(1, len(t) + 1)) * .1) / 12)) / SR + R.uniform(0, 6); K = int(min(28, 9000 / f0)); s = sum(np.sin(ph * k) / k ** 1.15 for k in range(1, K + 1)); p = R.uniform(.15, .85); src[:, 0] += s * np.sqrt(1 - p); src[:, 1] += s * np.sqrt(p)
        src += R.standard_normal(src.shape) * br * n * .6; o = np.zeros_like(src)
        for fr, g in zip(*F): b = 70 + fr * .07; sos = signal.butter(1, [max(60, fr - b), fr + b], 'band', fs=SR, output='sos'); o += g * signal.sosfilt(sos, src, axis=0)
        a = min(.45, d * .35); return (o * (np.minimum(1, t / a) ** 1.3)[:, None] * .16 / n ** .6).astype(np.float32)
    return f
def P(g): l = sorted(glob.glob(VS + g)); assert l, g; return [os.path.relpath(p, VS) for p in l]
