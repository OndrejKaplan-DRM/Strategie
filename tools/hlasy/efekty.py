"""Zpracování hlasů podle národa. Vstup i výstup mono float 44,1 kHz.

Molot = vysílačka a reproduktory strojů, Benthos = hlas z hloubky (šepot přes hlas, spodní vrstva, voda),
Pluton = mysl v krystalu (vyrovnaná výška, sbor z vokodéru, skleněné rezonance).
"""
import numpy as np
from scipy import signal
import pedalboard as pb
import pyworld as pw

SR = 44100
JASNE = False  # sestav.py zapíná pro české verze jednotek
rng = np.random.default_rng(11)
db = lambda x: 10 ** (x / 20)


def rms(a):
    """Hlasitost jen z míst, kde se mluví."""
    n = int(SR * .02); m = len(a) // n
    if m < 2: return float(np.sqrt((a ** 2).mean()) + 1e-9)
    e = np.sqrt((a[:m * n].reshape(m, n) ** 2).mean(1)); e = e[e > e.max() * .12]
    return float(np.sqrt((e ** 2).mean()) + 1e-9)


def na(a, cil=-19.0):
    return a * (db(cil) / rms(a))


def secti(*v):
    """Součet různě dlouhých vrstev."""
    y = np.zeros(max(len(q) for q in v))
    for q in v: y[:len(q)] += q
    return y


def pasmo(a, lo=None, hi=None, rad=4):
    if lo: a = signal.sosfilt(signal.butter(rad, lo, 'hp', fs=SR, output='sos'), a)
    if hi: a = signal.sosfilt(signal.butter(rad, hi, 'lp', fs=SR, output='sos'), a)
    return a


def pik(a, f, g, q=1.0):
    return pb.Pedalboard([pb.PeakFilter(f, g, q)])(a.astype(np.float32), SR)


def obal(a, nabeh=.004, dobeh=.09):
    e = np.abs(a); k1, k2 = np.exp(-1 / (SR * nabeh)), np.exp(-1 / (SR * dobeh))
    # jednoduchý sledovač po blocích 1 ms
    b = 44; m = len(e) // b + 1
    x = np.array([e[i * b:(i + 1) * b].max() if i * b < len(e) else 0 for i in range(m)])
    y = np.zeros(m); s = 0.0; k1, k2 = k1 ** b, k2 ** b
    for i, v in enumerate(x):
        s = v + (s - v) * (k1 if v > s else k2); y[i] = s
    return np.interp(np.arange(len(a)), np.arange(m) * b, y)


def posun(a, pul, form=None):
    """Posun výšky v půltónech přes WORLD; form = násobek formantů (menší = větší tělo)."""
    x = a.astype(np.float64)
    f0, t = pw.harvest(x, SR, f0_floor=50, f0_ceil=600)
    sp, ap = pw.cheaptrick(x, f0, t, SR), pw.d4c(x, f0, t, SR)
    if form and form != 1:
        n = sp.shape[1]; i = np.arange(n) / form
        sp = np.stack([np.interp(i, np.arange(n), q) for q in sp]); ap = np.stack([np.interp(i, np.arange(n), q) for q in ap])
        sp, ap = np.ascontiguousarray(sp), np.ascontiguousarray(ap)
    y = pw.synthesize(f0 * 2 ** (pul / 12), sp, ap, SR)
    return np.pad(y, (0, max(0, len(a) - len(y))))[:len(a)]


def rb(a, pul):
    """Posun výšky bez rozboru řeči (chraplavé hlasy, kde WORLD tón nenajde)."""
    return pb.Pedalboard([pb.PitchShift(pul)])(a.astype(np.float32), SR)[:len(a)]


def septem(a):
    """Tentýž text šeptem: buzení nahradí šum."""
    x = a.astype(np.float64)
    f0, t = pw.harvest(x, SR, f0_floor=50, f0_ceil=600)
    sp, ap = pw.cheaptrick(x, f0, t, SR), pw.d4c(x, f0, t, SR)
    y = pw.synthesize(np.zeros_like(f0) + 0.0, sp, np.ones_like(ap), SR)
    y = np.pad(y, (0, max(0, len(a) - len(y))))[:len(a)]
    return pasmo(y, 900, None, 2)


def rovna_vyska(a, mira=.6, ladit=None):
    """Stlačí melodii řeči k jejímu středu (mira 1 = monotónní), případně přiladí na tóny."""
    x = a.astype(np.float64)
    f0, t = pw.harvest(x, SR, f0_floor=50, f0_ceil=600)
    sp, ap = pw.cheaptrick(x, f0, t, SR), pw.d4c(x, f0, t, SR)
    z = f0 > 0
    if z.sum() > 4:
        m = np.median(np.log2(f0[z])); l = np.log2(f0[z]); l = m + (l - m) * (1 - mira)
        if ladit is not None:
            l = np.round((l - np.log2(ladit)) * 12) / 12 + np.log2(ladit)
        f0 = f0.copy(); f0[z] = 2 ** l
    y = pw.synthesize(f0, sp, ap, SR)
    return np.pad(y, (0, max(0, len(a) - len(y))))[:len(a)]


def vokoder(a, tony, pasem=22, lo=140, hi=7800):
    """Sbor: řeč tvaruje akord z pilových kmitů."""
    n = len(a); t = np.arange(n) / SR
    nos = sum(signal.sawtooth(2 * np.pi * f * t * (1 + .0016 * np.sin(2 * np.pi * (.7 + i * .23) * t + i)) + i * 1.7) for i, f in enumerate(tony))
    nos = nos + rng.normal(0, .35, n)
    F = np.geomspace(lo, hi, pasem + 1); y = np.zeros(n)
    for f1, f2 in zip(F, F[1:]):
        s = signal.butter(2, [f1, f2], 'bp', fs=SR, output='sos')
        b = signal.sosfilt(s, a); e = np.abs(b)
        e = signal.sosfilt(signal.butter(2, 28, 'lp', fs=SR, output='sos'), e)
        y += signal.sosfilt(s, nos) * np.maximum(e, 0)
    return na(y, 20 * np.log10(rms(a)))


def dozvuk(a, delka=1.0, tlum=2600, mokro=.2, pred=.012, ocas=.8, husto=1.0, sirka=0):
    """Umělý prostor: šum s dozníváním, zatlumený ve výškách. Prodlouží zvuk o ocas."""
    n = int(SR * delka); t = np.arange(n) / SR
    ir = rng.normal(0, 1, n) * np.exp(-6.9 * t / delka)
    ir = pasmo(ir, 160, tlum, 2); ir[:int(SR * .004)] *= .3
    ir = np.concatenate([np.zeros(int(SR * pred)), ir]); ir /= np.sqrt((ir ** 2).sum())
    x = np.concatenate([a, np.zeros(int(SR * ocas))])
    w = signal.fftconvolve(x, ir)[:len(x)]
    y = x * (1 - mokro * .4) + w * mokro * 1.6
    k = int(SR * .12); y[-k:] *= np.linspace(1, 0, k) ** 1.5
    return y


def odrazy(a, casy, zisky):
    y = np.concatenate([a, np.zeros(int(SR * max(casy)) + 1)])
    for c, g in zip(casy, zisky):
        i = int(SR * c); y[i:i + len(a)] += a * g
    return y


def rezonance(a, F, q=28):
    """Úzké rezonance: sklo a kov, které řeč rozezní."""
    y = np.zeros(len(a))
    for i, f in enumerate(F):
        b, c = signal.iirpeak(f, q, fs=SR); y += signal.lfilter(b, c, a) * (.9 ** i)
    return y


def sbor(a, hloubka=.0025, rychlost=.6, mix=.5, hlasu=3):
    n = len(a); t = np.arange(n) / SR; y = a * (1 - mix * .5); i = np.arange(n)
    for h in range(hlasu):
        d = (.012 + .006 * h + hloubka * np.sin(2 * np.pi * rychlost * (1 + .31 * h) * t + h * 2.1)) * SR
        y = y + np.interp(i - d, i, a, left=0) * mix / hlasu ** .5
    return y


def stlac(a, prah=-24, pomer=4, nabeh=3, dobeh=80):
    return pb.Pedalboard([pb.Compressor(prah, pomer, nabeh, dobeh)])(a.astype(np.float32), SR).astype(np.float64)


def prebud(a, g):
    """Zkreslení zesilovače, hlasitost zůstane."""
    r = rms(a); x = np.tanh(a / r * .22 * db(g)); return x * (r / rms(x))


# ── Molot ──
def vysilacka(a, lo=320, hi=3500, zkr=8, sum_=-34, pik_=(1700, 5), cisty=.10, cvak=True):
    x = na(a, -18)
    y = pasmo(x, lo, hi, 4); y = pik(y, *pik_).astype(np.float64); y = stlac(prebud(y, zkr), -26, 5)
    y = na(y, -18) + na(x, -18) * cisty
    n0, n1 = int(.045 * SR), int(.11 * SR)
    y = np.concatenate([np.zeros(n0), y, np.zeros(n1)])
    s = pasmo(rng.normal(0, 1, len(y)), lo * 1.6, hi * 1.15, 2); s /= np.sqrt((s ** 2).mean())
    br = np.ones(len(y)); br[:int(.01 * SR)] = np.linspace(0, 1, int(.01 * SR)); k = int(.02 * SR); br[-k:] = np.linspace(1, 0, k)
    # šum se při řeči stáhne, v mezerách vyleze
    e = obal(y, .01, .12); br = br * (1.0 - .55 * np.clip(e / (rms(y) * 1.2), 0, 1))
    y = y + s * db(sum_) * br
    if cvak:
        c = pasmo(rng.normal(0, 1, int(.022 * SR)), 500, 3800, 2) * np.exp(-np.arange(int(.022 * SR)) / (SR * .005)); c *= db(-15) / (np.abs(c).max() + 1e-9)
        y[int(.006 * SR):int(.006 * SR) + len(c)] += c
        m = int(.075 * SR); q = pasmo(rng.normal(0, 1, m), 700, 4200, 2) * np.concatenate([np.linspace(0, 1, m // 8), np.exp(-np.arange(m - m // 8) / (SR * .028))]); q *= db(-21) / (np.sqrt((q ** 2).mean()) + 1e-9)
        i = len(y) - m - int(.012 * SR); y[i:i + m] += q
    return y


def maska(a):
    """Hlas z ochranné masky: dutina před ústy a pryž."""
    y = pasmo(a, 120, 5200, 2); y = pik(y, 620, 7, 2.2); y = pik(y, 1250, 4, 2.5); y = pik(y, 3000, -5, 1).astype(np.float64)
    return odrazy(y, [.0011, .0023, .0041], [.35, -.22, .16])


def obr(a, pul=-3, form=.88, sub=-9, dl=.9, mokro=.16):
    """Velký stroj: hlubší tělo, spodní oktáva a hala."""
    x = posun(a, pul, form); s = pasmo(posun(a, pul - 12, form), 40, 700, 2)
    y = na(x, -18) + na(s, -18 + sub)
    return dozvuk(y, dl, 2200, mokro, .02, .45)


def hut(a, typ):
    if typ == 'kovar': return vysilacka(odrazy(a, [.007], [.3]), 260, 4200, 7, -36, (1500, 4), .16)
    if typ == 'nytar': return vysilacka(secti(maska(a) * .5, a * .6), 330, 3500, 9)
    if typ == 'topic': return vysilacka(maska(a), 200, 3000, 10, -33, (1100, 4), .14)
    if typ == 'beran': return vysilacka(na(a, -18) + na(pasmo(posun(a, -12, .9), 40, 600, 2), -27), 150, 4200, 11, -34, (1400, 4), .22)
    if typ == 'houfnice': return vysilacka(a, 380, 3100, 13, -31, (1900, 6), .10)
    if typ == 'magnet':
        t = np.arange(len(a)) / SR
        return vysilacka(a * (1 + .16 * np.sin(2 * np.pi * 100 * t)) / 1.1, 280, 4300, 5, -35, (2200, 4), .2)
    if typ == 'vzducholod': return dozvuk(vysilacka(a, 190, 5200, 5, -37, (1500, 3), .3), .5, 3000, .12, .03, .25)
    if typ == 'dural': return vysilacka(odrazy(a, [.004, .011], [.22, .16]), 300, 3400, 8, -30, (1700, 4), .14)  # pilot v kabině, za zády rotory
    if typ == 'vyhen': return vysilacka(obr(a), 70, 4600, 6, -37, (900, 3), .5, False)
    if typ == 'por': return na(vysilacka(a, 210, 6200, 4, -42, (2400, 3), .35), -18)
    if typ == 'berta': return vysilacka(a, 200, 5600, 4, -41, (2000, 2.5), .4)
    if typ == 'vypravec':
        y = pik(pasmo(na(a, -18), 55, 12000, 2), 150, 3, .8); y = pik(y, 3200, 1.5, .8).astype(np.float64)
        return dozvuk(stlac(y, -22, 2.5), 1.3, 3000, .1, .02, .6)
    if typ == 'rez': return vysilacka(posun(a, -1, .95), 170, 5000, 7, -39, (1300, 3), .35)
    raise KeyError(typ)


# ── Benthos ──
def voda(a, mira=.5):
    """Pomalu dýchající dolní propust a plavání: hlas prochází vodou."""
    n = len(a); t = np.arange(n) / SR
    tma, sv = pasmo(a, None, 1500, 2), a
    m = mira * (.5 + .5 * np.sin(2 * np.pi * 1.3 * t + rng.uniform(0, 6)) * .7)
    return sbor(sv * (1 - m * .6) + tma * m * .9, .0016, .8, .32)


def bytost(a, pul=0, form=1.0, spod=-10, sept=-13, vd=.4, dl=1.4, mokro=.22, tlum=2600, chrapl=False, ocas=.7):
    if JASNE:  # čeština: hráč čeká, že rozumí každému slovu
        mokro, dl, vd, tlum = mokro * .6, dl * .8, vd * .6, max(tlum, 3000)
        sept, spod = sept and sept - 3, spod and spod - 2
    x = na(a, -18)
    z = rb(x, pul).astype(np.float64) if chrapl and pul else (posun(x, pul, form) if pul or form != 1 else x)
    y = na(z, -18)
    if spod is not None:
        d = rb(x, pul - 12).astype(np.float64) if chrapl else posun(x, pul - 12, form * .92)
        d = np.concatenate([np.zeros(int(.014 * SR)), d])[:len(y)]
        y = y + na(pasmo(d, 35, 1400, 2), -18 + spod)
    if sept is not None:
        w = septem(x); w = np.concatenate([np.zeros(int(.022 * SR)), w])[:len(y)]
        y = y + na(w, -18 + sept)
    y = voda(y, vd)
    return dozvuk(stlac(y, -20, 3), dl, tlum, mokro, .018, ocas)


def roj(a, hlasu=((-2, 0, 0), (-5, .012, -4), (1.5, .03, -7), (4.5, .022, -9), (-9, .008, -7)), **k):
    y = np.zeros(len(a) + int(.06 * SR))
    for p, d, g in hlasu:
        g -= 3 * (JASNE and g < 0)
        v = rb(a, p).astype(np.float64) if p else a; i = int(d * SR); v = na(v, -18 + g); y[i:i + len(v)] += v
    return bytost(y, spod=None, sept=-12, vd=.3, dl=.9, mokro=.18, **k)


def priliv(a, typ):
    if typ == 'poustevnik': return bytost(a, 2, 1, -12, None, .35, .7, .16, 2800, True)
    if typ == 'hejno': return roj(a)
    if typ == 'jezovka': return bytost(a, -1, 1, -14, None, .2, 1.0, .17, 4600, True)
    if typ == 'zelva': return bytost(a, -2.5, .9, -8, -15, .35, 1.8, .22, 1900)
    if typ == 'pistolnice': return bytost(a, -1.5, .95, -10, -15, .3, .9, .15, 3000)
    if typ == 'sirena': return bytost(a, 0, 1, -16, -11, .3, 1.7, .2, 4200)
    if typ == 'manta': return bytost(a, 1, 1.05, None, -8, .5, 1.6, .28, 4600)
    if typ == 'nautilus': return bytost(a, -1, .97, -13, -13, .45, 1.9, .24, 3400, False, .9)  # hlas zní schránkou
    if typ == 'leviatan': return bytost(a, -2.5, .88, -6, -18, .35, 2.6, .22, 2100, False, 1.2)
    if typ in ('por', 'matka'): return bytost(a, -1.2, .96, -14, -14, .18, 1.2, .16, 3200, False, .5)
    if typ == 'legio': return roj(a, ((-3, 0, 0), (0, .016, -3), (2.5, .03, -7), (-7, .012, -8)))
    raise KeyError(typ)


# ── Pluton ──
def krystal(a, mira=.5, ladit=None, sb=(110, 165), sb_g=-13, F=(1320, 1980, 2970, 4455), rez=-20, dl=.8, mokro=.14, pul=0, form=1.0, chrapl=False, ocas=.4, kov=.007):
    x = na(a, -18)
    y = x if chrapl else rovna_vyska(x, mira, ladit)
    if pul or form != 1: y = rb(y, pul).astype(np.float64) if chrapl else posun(y, pul, form)
    y = na(y, -18)
    if sb: y = y + na(vokoder(x, sb), -18 + sb_g)
    if rez is not None: y = y + na(rezonance(x, F), -18 + rez)
    if kov: y = odrazy(y, [kov, kov * 2.03], [.28, .12])
    return dozvuk(stlac(y, -20, 3), dl, 7000, mokro, .006, ocas)


def chor(a, typ):
    if typ == 'stripek': return krystal(a, .55, 220, (220, 330), -15, (1760, 2640, 3960, 5280), -17, .5, .12, 2, 1.06)
    if typ == 'tenor': return krystal(a, .45, None, (98, 147), -14, rez=-21, dl=.6, mokro=.12)
    if typ == 'sopran': return krystal(a, .35, None, (196, 294), -17, (2200, 3300, 4950, 6600), -17, .9, .16)
    if typ == 'fuga': return krystal(sbor(a, .0009, 3.1, .4), .3, None, (165, 247), -17, (1500, 2600, 4200), -20, .45, .12, 1, kov=.0035)
    if typ == 'kanon': return krystal(a, .8, 110, (82, 123, 165), -9, (880, 1320, 1980), -19, .7, .14, -1, .97, kov=.009)
    if typ == 'flazolet': return krystal(vysilacka(a, 240, 6500, 3, -44, (2300, 2), .4, False), .25, None, (147, 220), -19, rez=-22, dl=.6, mokro=.1)
    if typ == 'tesseract': return krystal(vysilacka(a, 200, 7000, 3, -46, (2100, 2), .5, False), .2, None, (110, 165, 220), -20, rez=-20, dl=.8, mokro=.13, kov=.011)
    if typ == 'kantor': return krystal(a, .5, None, (73, 110, 147), -10, (990, 1480, 2220, 3330), -18, 1.5, .22, -2, .95, True, .7)
    if typ == 'requiem': return krystal(na(a, -18) + na(posun(a, -12, .85), -26) + na(posun(a, 7, 1.05), -31), .5, None, (73, 110, 147, 220), -9, (1100, 1650, 2470, 3700), -17, 2.4, .28, 0, 1, False, 1.1)
    if typ == 'por': return krystal(a, .45, None, (110, 165), -17, rez=-23, dl=.5, mokro=.1)
    if typ == 'ut': return krystal(a, .3, None, (98, 147, 196), -17, rez=-22, dl=.9, mokro=.14)
    raise KeyError(typ)


NAROD = {'hut': hut, 'priliv': priliv, 'chor': chor}


def hotovo(a, cil=-17.5):
    """Srovná hlasitost, ohlídá špičky a ořízne ticho."""
    y = na(np.asarray(a, dtype=np.float64), cil); y = signal.sosfilt(signal.butter(2, 45, 'hp', fs=SR, output='sos'), y)
    y = na(y, cil)
    h = np.abs(y); y = np.where(h > .5, np.sign(y) * (.5 + .38 * np.tanh((h - .5) / .38)), y)
    e = np.abs(y); p = np.where(e > db(-52))[0]
    y = y[max(0, p[0] - 200):min(len(y), p[-1] + 900)]
    k = 180; y[:k] *= np.linspace(0, 1, k); k = min(1200, len(y) // 4); y[-k:] *= np.linspace(1, 0, k)
    return y
