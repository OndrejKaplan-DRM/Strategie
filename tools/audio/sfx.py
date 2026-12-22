"""Zvuky hry. Každá funkce vrací mono signál; na konci se srovná hlasitost a složí jeden soubor + tabulka."""
import sys, json, os, subprocess; from dsp import *; import dsp
P2 = 'Percussion/'
S = {}
def snd(name, n=1, db=-16.0):
    def w(f): S[name] = (f, n, db); return f
    return w
def r(a, b): return dsp.rng.uniform(a, b)
def crackle(d, rate=60, lo=900, hi=6000):
    n = int(d * SR); x = np.zeros(n)
    for i in dsp.rng.integers(0, n - 400, int(rate * d)): k = int(r(30, 380)); x[i:i + k] += dsp.rng.standard_normal(k) * np.exp(-np.arange(k) / (k * .25)) * r(.2, 1) ** 2
    return bp(x, lo, hi)
def debris(d, n=18, f=(300, 1600), dec=.05, kind=metal):
    o = np.zeros(int(d * SR) + SR)
    for i in range(n): t0 = d * r(0, 1) ** 1.5 * .9; q = kind(.3, r(*f), 7, dec * r(.6, 1.6)) * r(.15, .8) * (1 - t0 / d * .7); j = int(t0 * SR); o[j:j + len(q)] += q
    return o
def boom(size=1.0, crack=1.0, low=1.0):
    d = .8 + size * .9; t = T(d); b = sweep(t, 150 / size ** .4, 34, .06 + .05 * size) * exp(t, .16 + .2 * size) * 1.2 * low; nz = tvlp(brown(d) * .8 + noise(d) * .5, 220 + 5200 * np.exp(-t / (.05 + .05 * size))) * ad(t, .002, .14 + .2 * size) * 1.5; cr = hp(noise(.012), 1500) * np.linspace(1, 0, int(.012 * SR)) * crack; rum = lp(brown(d), 130) * ad(t, .05, .35 * size) * .7
    body = bp(noise(d), 240, 1500) * ad(t, .003, .09 + .09 * size) * 1.1
    return sat(mix((b,), (nz,), (body,), (cr,), (rum,), (crackle(d * .7, 70) * .35 * np.linspace(1, 0, int(d * .7 * SR)), .08)), 1.7)

# ── Huť ──
@snd('nyt', 4, -17)
def _():
    t = T(.17); f = r(270, 330); return mix((hp(noise(.004), 1800) * .9,), (sweep(t, f * 2.4, 95, .012) * exp(t, .028) * 1.1,), (metal(.16, r(1250, 1500), 8, .05) * .33,), (bp(noise(.16), 3800, 9000) * ad(T(.16), .012, .035) * .16, .012))
@snd('nyt2', 3, -15)
def _():
    t = T(.34); return outdoor(mix((hp(noise(.006), 1200),), (sweep(t, 560, 62, .02) * exp(t, .06) * 1.3,), (metal(.3, r(620, 700), 10, .09) * .36,), (bp(noise(.3), 2600, 8000) * ad(T(.3), .02, .07) * .2, .02)), .12)
@snd('houfnice', 2, -11)
def _():
    x = boom(1.15, 1.5, 1.35); return outdoor(mix((x,), (smp(P2 + 'BrakeDrum1_Hammer_v2_Sum.wav', .5, .52) * .3, .21), (bp(noise(.5), 2500, 7000) * ad(T(.5), .08, .12) * .14, .3)), .42)
@snd('lava', 2, -16)
def _(): t = T(.75); return mix((tvlp(brown(.75), 300 + 1500 * bell(t, .16, .12)) * ad(t, .06, .22),), (sweep(t, 210, 70, .12) * ad(t, .03, .16) * .8,), (crackle(.7, 90, 500, 4000) * .5 * ad(T(.7), .02, .2),))
@snd('svist', 1, -24)
def _(): t = T(1.0); return np.sin(glide(t, [(0, 1500), (.9, 640), (1, 600)]) + .5 * np.sin(2 * np.pi * 6 * t)) * np.minimum(1, t / .2) * np.linspace(.4, 1, len(t)) * .6 + bp(noise(1.0), 900, 2400) * t * .22
@snd('plamen', 4, -19)
def _(): d = .6; t = T(d); m = 1 + .5 * np.interp(t, np.arange(0, d + .03, .028), dsp.rng.uniform(-1, 1, int(d / .028) + 3)[:len(np.arange(0, d + .03, .028))]); return mix((tvlp(pink(d), 500 + 3600 * bell(t, .12, .12)) * ad(t, .035, .19) * m,), (lp(brown(d), 160) * ad(t, .03, .2) * .9,), (crackle(d, 110) * .28 * ad(t, .03, .2),))
@snd('pist', 2, -20)
def _(): return mix((bp(noise(.2), 1800, 7500) * ad(T(.2), .02, .05) * .5,), (metal(.3, r(190, 220), 9, .08) * .8, .1), (sweep(T(.15), 260, 70, .03) * exp(T(.15), .05), .1))
@snd('rozbeh', 2, -15)
def _():
    o = np.zeros(int(1.1 * SR)); at = 0.0; g = .13
    for i in range(9): c = bp(pink(.14), 180, 2600) * ad(T(.14), .008, .035) + sweep(T(.14), 170, 60, .03) * exp(T(.14), .05) * .9 + metal(.14, 330, 6, .04) * .18; o = add(o, c, at, .5 + i * .07); at += g; g *= .87
    return o
@snd('naraz', 2, -10)
def _(): return outdoor(sat(mix((metal(1.0, r(92, 104), 16, .55, 1.05) * .8,), (smp(P2 + 'Anvil_Hit1_v3_Sum.wav', .8, .5) * .55,), (sweep(T(.5), 240, 42, .04) * exp(T(.5), .13) * 1.4,), (noise(.09) * exp(T(.09), .02) * .8,), (debris(.6, 14, (380, 1500)) * .22, .06)), 1.4), .25)
@snd('magnet', 1, -14)
def _(): d = 1.2; t = T(d); f = glide(t, [(0, 48), (.45, 140), (.7, 210), (1.2, 70)]); y = np.sin(f) + .6 * signal.sawtooth(f) + .4 * np.sign(np.sin(f * 2)); return mix((tvlp(y, 250 + 2600 * bell(t, .5, .3)) * bell(t, .5, .32) * .7,), (np.sin(glide(t, [(0, 900), (.5, 2400), (1.2, 500)])) * bell(t, .5, .2) * .13,), (metal(.6, 210, 12, .25) * .7, .62), (smp(P2 + 'BrakeDrum1_Hammer_v3_Sum.wav', .5, .7) * .5, .62))
@snd('odpich', 1, -10)
def _(): d = 2.6; t = T(d); return mix((tvlp(brown(d) + .4 * pink(d), 260 + 1700 * bell(t, .5, .5)) * ad(t, .12, .9) * 1.2,), (sweep(t, 130, 40, .3) * ad(t, .03, .6),), (crackle(d, 130, 400, 5000) * .7 * ad(t, .2, .8),), (smp('VSCO 1 Percussion/varMetal/Gong/' + GONG, 2.4, .6) * .4,))
@snd('lavadopad', 2, -13)
def _(): d = 1.2; t = T(d); return mix((boom(.75, .6) * .8,), (hp(noise(d), 3200) * ad(t, .05, .32) * .22,), (crackle(d, 120, 500, 6000) * .6 * ad(t, .02, .3),))
@snd('vybuch', 4, -11)
def _(): return outdoor(mix((boom(r(.8, 1.05)),), (debris(.8, 12, (260, 1200)) * .16, .12)), .3)
@snd('vybuch1', 3, -14)
def _(): return outdoor(mix((boom(.5, 1.1, .9),), (debris(.5, 12, (500, 2400), .05) * .24, .05), (metal(.5, r(340, 420), 10, .16) * .3,)), .22)
@snd('vybuch2', 2, -9)
def _(): return outdoor(mix((boom(1.5, 1.2, 1.2),), (boom(.8, .7) * .7, .16), (debris(1.4, 26, (180, 1300), .09) * .22, .15), (smp(P2 + 'gongscrape1_Sum.wav', 1.2, .5) * .1 if os.path.exists(VS + P2 + 'gongscrape1_Sum.wav') else np.zeros(10), .1)), .45)
@snd('cink', 4, -26)
def _(): t = T(.35); f = r(2600, 4300); return mix((np.sin(glide(t, [(0, f), (.35, f * r(.55, .8))])) * exp(t, .07) * .7,), (metal(.2, r(1700, 2600), 6, .05) * .5,))
@snd('kladivo', 4, -21)
def _(): return mix((smp(P2 + ['Anvil_Hit1_v1_Sum.wav', 'Anvil_Hit1_v2_Sum.wav'][int(r(0, 2))], .5, r(.95, 1.25)) * .8,), (sweep(T(.08), 400, 90, .01) * exp(T(.08), .02) * .6,))
@snd('srot', 3, -21)
def _(): return mix((debris(.4, 13, (600, 2600), .05),), (metal(.3, 480, 8, .08) * .4,))
@snd('polozit', 1, -15)
def _(): return mix((metal(.8, 120, 14, .3) * .9,), (sweep(T(.3), 200, 50, .04) * exp(T(.3), .09) * 1.2,), (smp(P2 + 'Ratchet1-Fast_v1_Sum.wav', .45, 1.0) * .28 if os.path.exists(VS + P2 + 'Ratchet1-Fast_v1_Sum.wav') else np.zeros(9), .18), (smp(P2 + 'BrakeDrum1_Hammer_v1_Sum.wav', .5, .8) * .45, .34))
@snd('hotovo_hut', 1, -15)
def _(): d = 1.5; t = T(d); w = sum(np.sin(glide(t, [(0, f * .9), (.12, f), (1.1, f), (1.5, f * .93)])) for f in (587, 740, 880)) * (bell(t, .55, .42)) * .3; return verb(mix((w + bp(noise(d), 1200, 6000) * bell(t, .5, .4) * .22,), (smp(P2 + 'Anvil_Hit1_v3_Sum.wav', 1.0, .8) * .6,), (smp(P2 + 'Anvil_Hit1_v2_Sum.wav', 1.0, 1.0) * .4, .22)), .3, .16, tail=.5)

# ── Příliv ──
def bub(f=500, d=.09, up=2.2): t = T(d); return np.sin(glide(t, [(0, f), (d, f * up)])) * np.minimum(1, t / .004) * exp(t, d * .35)
def bubbles(d, n=14, f=(260, 1100)):
    o = np.zeros(int((d + .3) * SR))
    for i in range(n): o = add(o, bub(r(*f), r(.04, .12), r(1.4, 2.6)), d * r(0, 1), r(.2, .9))
    return o
def whale(d, pts, br=.5, vib=5): t = T(d); f = glide(t, pts) + .35 * np.sin(2 * np.pi * vib * t); return sum(np.sin(f * k) * g for k, g in ((1, 1), (2, .5 * br), (3, .34 * br), (4, .16 * br), (5, .12 * br)))
@snd('osten', 4, -19)
def _(): t = T(.2); return mix((tvlp(noise(.2), 900 + 7000 * exp(t, .03)) * ad(t, .003, .035) * .7,), (sweep(t, r(820, 960), 300, .02) * exp(t, .035) * .7,), (glass(.15, 2500, 4, .04) * .16,))
@snd('cvak', 3, -12)
def _(): return outdoor(mix((hp(noise(.0025), 2500) * 1.5,), (noise(.03) * exp(T(.03), .006) * .8,), (sweep(T(.3), 420, 46, .025) * exp(T(.3), .07) * 1.2,), (bubbles(.25, 9) * .25, .03)), .2)
@snd('natah', 2, -28)
def _(): return mix((bp(noise(.02), 1200, 5000) * exp(T(.02), .004),), (bp(noise(.02), 900, 4000) * exp(T(.02), .004) * .8, .07), (sweep(T(.05), 700, 300, .01) * exp(T(.05), .012) * .5, .07))
@snd('bublina', 3, -14)
def _(): t = T(.09); s = lp(noise(.09), 1800) * (t / .09) ** 3; return mix((s * .5,), (sweep(T(.5), 380, 44, .035) * exp(T(.5), .11) * 1.3, .085), (lp(noise(.4), 3400) * ad(T(.4), .004, .08) * .8, .085), (bubbles(.5, 16) * .4, .1))
@snd('kapka', 4, -21)
def _(): return mix((bub(r(520, 720), .1, 2.4),), (bub(r(900, 1300), .05, 1.8) * .5, .03), (lp(noise(.12), 5000) * ad(T(.12), .003, .02) * .25,))
@snd('velryba', 3, -17)
def _(): a = r(.92, 1.1); y = whale(1.1, [(0, 170 * a), (.25, 330 * a), (.6, 250 * a), (1.1, 140 * a)]) * bell(T(1.1), .45, .34); return verb(lp(y, 1700), .75, .4, tail=.9)
@snd('zpevdopad', 2, -13)
def _(): t = T(.9); return mix((sweep(t, 130, 38, .16) * exp(t, .26) * 1.3,), (np.sin(glide(t, [(0, 520), (.9, 190)])) * bell(t, .15, .16) * .4 * (1 + .6 * np.sin(2 * np.pi * 17 * t)),), (bubbles(.6, 16) * .32, .05), (lp(noise(.6), 1800) * ad(T(.6), .02, .14) * .6,))
@snd('kous', 4, -21)
def _(): return mix((bp(noise(.05), 900, 5200) * exp(T(.05), .012),), (bp(noise(.05), 700, 4200) * exp(T(.05), .014) * .8, .045), (sweep(T(.07), 480, 130, .015) * exp(T(.07), .02) * .8,))
@snd('chnap', 2, -16)
def _(): return mix((sweep(T(.25), 330, 58, .025) * exp(T(.25), .06) * 1.3,), (smp(P2 + 'LogDrumLo_MedM_v3_rr1_Sum.wav', .3, .8) * .8,), (bp(noise(.08), 500, 3000) * exp(T(.08), .02) * .7,))
@snd('uder', 4, -18)
def _(): return mix((metal(.3, r(280, 380), 10, .08) * .7,), (sweep(T(.12), 420, 90, .015) * exp(T(.12), .035),), (noise(.02) * exp(T(.02), .005) * .5,))
@snd('chapadlo', 3, -18)
def _(): t = T(.32); return mix((tvlp(noise(.32), 500 + 3200 * bell(t, .11, .06)) * bell(t, .11, .07) * .9,), (bub(330, .1, .5) * .7, .12), (bp(noise(.05), 800, 3000) * exp(T(.05), .012) * .6, .15))
def vow(t, ph, F, B, G):
    """Zpívaná samohláska: impulzy hlasivek přes formanty."""
    src = signal.sawtooth(ph, .12) + .12 * dsp.rng.standard_normal(len(t)); return sum(g * signal.sosfilt(signal.butter(1, [max(60, f - b), f + b], 'band', fs=SR, output='sos'), src) for f, b, g in zip(F, B, G))
@snd('vabeni', 1, -13)
def _():
    d = 2.0; t = T(d); o = 0
    for k, g in ((1, 1), (1.25, .6), (1.5, .55)): ph = glide(t, [(0, 392 * k), (.5, 440 * k), (.9, 587 * k), (1.4, 523 * k), (2, 440 * k)]) + .5 * np.sin(2 * np.pi * 5.2 * t); o = o + g * vow(t, ph, (760, 1180, 2700, 3500), (90, 110, 160, 200), (1, .55, .28, .16))
    return verb(o * np.minimum(1, t / .25) * np.minimum(1, (d - t) / .5), .85, .45, .3, 1.5)
@snd('mlha', 1, -17)
def _(): d = 2.6; t = T(d); return mix((tvlp(pink(d), 300 + 1500 * bell(t, 1.0, .8)) * bell(t, 1.0, .75),), (whale(d, [(0, 90), (1.2, 120), (2.6, 80)], .6) * bell(t, 1.1, .7) * .22,), (bubbles(1.6, 20, (300, 900)) * .2, .3))
@snd('zpevhlubin', 1, -8)
def _(): d = 3.2; t = T(d); y = whale(d, [(0, 60), (.5, 118), (1.2, 88), (2.2, 150), (3.2, 52)], .9, 4) * np.minimum(1, t / .12) * np.minimum(1, (d - t) / 1.2); s = tvlp(pink(d), 250 + 3200 * bell(t, .7, .5)) * bell(t, .8, .65); return verb(mix((lp(y, 1400) * .8,), (s * .9,), (sweep(t, 110, 30, .3) * ad(t, .02, .8) * 1.1,), (bubbles(2.2, 40) * .28, .3)), .8, .3, tail=1.2)
@snd('zasad', 2, -17)
def _(): return mix((bubbles(.6, 16, (180, 700)),), (tvlp(noise(.5), 1600 * exp(T(.5), .12) + 200) * ad(T(.5), .02, .13) * .8,), (sweep(T(.4), 190, 60, .08) * exp(T(.4), .11) * .9,))
@snd('hotovo_priliv', 1, -15)
def _(): d = 1.8; t = T(d); h = lp(whale(d, [(0, 220), (.3, 294), (1.2, 294), (1.8, 262)], 1.2, 4.5) + .6 * whale(d, [(0, 330), (.3, 440), (1.2, 440), (1.8, 392)], .8, 5), 1500) * bell(t, .8, .5) * .4; return verb(mix((h,), (bubbles(1.0, 26) * .5,), (glass(1.0, 1568, 5, .3) * .1, .5)), .6, .3, tail=.7)

# ── Chór ──
@snd('cepel', 4, -20)
def _(): t = T(.3); return mix((hp(tvlp(noise(.3), 2500 + 9000 * bell(t, .09, .05)), 1800) * bell(t, .09, .045) * .8,), (glass(.3, r(2100, 2600), 5, .1) * .22, .06))
@snd('sklo', 4, -20)
def _(): return mix((glass(.5, r(1500, 2200), 9, .14),), (hp(noise(.008), 3500) * .6,), (glass(.3, r(3200, 4300), 5, .06) * .4, .015))
def sung(f, d, a=.02, dec=.2, F=(820, 1250, 2900, 3700)): t = T(d); return vow(t, 2 * np.pi * f * t + .3 * np.sin(2 * np.pi * 6 * t), F, (110, 130, 200, 260), (1, .7, .45, .3)) * ad(t, a, dec)
@snd('sopran', 1, -19)
def _(): t = T(.55); f = 880; return verb(mix((sung(f, .55, .012, .16) * .8,), (sum(np.sin(2 * np.pi * f * k * t) * exp(t, .16 / k) / k ** 1.1 for k in (1, 2, 3, 4, 6)) * .5,), (hp(noise(.02), 5000) * exp(T(.02), .006) * .25,)), .5, .25, tail=.4)
@snd('flazolet', 1, -21)
def _(): t = T(.42); f = 1318.5; return verb(mix((sum(np.sin(2 * np.pi * f * k * t + .4 * np.sin(2 * np.pi * 7 * t)) * exp(t, .13) / k ** 1.6 for k in (1, 2, 3)),), (bp(noise(.3), 2500, 6000) * ad(T(.3), .01, .05) * .14,)), .5, .25, tail=.35)
@snd('fuga', 2, -17)
def _():
    o = np.zeros(10); b = [1174.7, 1396.9, 1760, 2093] if r(0, 1) < .5 else [1046.5, 1318.5, 1568, 2093]
    for i, f in enumerate(b): o = add(o, modes(.3, (f, f * 2.01, f * 3.02), (.1, .06, .04), (1, .4, .2)), i * .035, .8 - i * .08)
    t = T(.3); return mix((o * .8,), (hp(tvlp(noise(.3), 3000 + 8000 * bell(t, .1, .07)), 2200) * bell(t, .1, .06) * .7,))
@snd('kanonnab', 1, -21)
def _(): d = .6; t = T(d); return sum(np.sin(glide(t, [(0, f * .5), (d, f)])) * g for f, g in ((293.7, 1), (440, .7), (587.3, .5), (880, .3))) * (t / d) ** 2 * np.minimum(1, (d - t) / .03)
@snd('kanon', 1, -13)
def _(): d = .9; t = T(d); y = sum(signal.sawtooth(2 * np.pi * f * t + 2.2 * exp(t, .07) * np.sin(2 * np.pi * f * 2 * t)) * g for f, g in ((293.7, 1), (440, .8), (587.3, .7), (740, .45))); return verb(mix((tvlp(y, 600 + 7500 * exp(t, .13)) * exp(t, .2),), (sweep(t, 300, 60, .04) * exp(t, .12) * 1.2,), (glass(.8, 2349, 6, .2) * .35,)), .6, .25, tail=.7)
@snd('requiem', 2, -15)
def _(): d = .8; t = T(d); ch = (220, 261.6, 329.6, 440, 523.3) if r(0, 1) < .5 else (196, 246.9, 293.7, 392, 493.9); y = sum(sum(np.sin(2 * np.pi * f * k * t) / k ** .8 for k in (1, 2, 3, 4, 6, 8)) for f in ch); return verb(mix((y * ad(t, .008, .2) * .2,), (glass(.6, 1760, 6, .18) * .5,), (hp(noise(.02), 4000) * .3 * exp(T(.02), .006),)), .7, .3, tail=.8)
@snd('cocka', 1, -23)
def _(): d = .5; t = T(d); return (np.sin(2 * np.pi * 440 * t + 3 * np.sin(2 * np.pi * 220 * t)) + .5 * np.sin(2 * np.pi * 1320 * t + 2 * np.sin(2 * np.pi * 110 * t))) * np.minimum(1, t / .03) * np.minimum(1, (d - t) / .12) + hp(noise(d), 5000) * .06
@snd('finale', 1, -7)
def _():
    d = 3.8; t = T(d); up = np.minimum(1, t / .5) * np.minimum(1, (d - t) / .7); y = sum(sum(np.sin(2 * np.pi * f * k * t + r(0, 6)) / k ** .75 for k in (1, 2, 3, 4, 5, 6, 8)) for f in (110, 146.8, 220, 293.7, 370, 440)); v = sum(vow(t, 2 * np.pi * f * t + .4 * np.sin(2 * np.pi * 5.4 * t + f), (800, 1200, 2800, 3600), (100, 120, 200, 240), (1, .6, .35, .2)) for f in (293.7, 440, 587.3)); br = tvlp(noise(d), 800 + 5200 * up) * up * (1 + .4 * np.sin(2 * np.pi * 23 * t))
    return verb(mix((y * up * .16,), (v * up * .7,), (br * .55,), (sweep(t, 90, 36, .5) * ad(t, .1, 1.2) * 1.0,), (glass(2, 1174.7, 8, .7) * .5, 3.0)), .85, .28, tail=1.6)
@snd('souzvuk', 1, -14)
def _(): d = 2.4; t = T(d); o = np.zeros(len(t));  o = sum(np.sin(2 * np.pi * f * t + 1.1 * np.sin(2 * np.pi * 4.6 * t + f)) * np.interp(t, [0, i * .06, i * .06 + .12, d], [0, 0, 1, 0]) ** 1.3 / (1 + i * .15) for i, f in enumerate((293.7, 370, 440, 587.3, 740, 880, 1174.7))); return verb(mix((o * .4,), (smp(P2 + 'BellTree_Stroke1_v1_Sum.wav', 2.0) * .22, .1)), .85, .4, tail=1.2)
@snd('ticho', 1, -14)
def _(): g = verb(glass(1.2, 880, 8, .5), .8, .5, tail=.6)[::-1]; t = T(1.2); s = tvlp(pink(1.2), 6000 * (1 - t / 1.2) ** 2 + 60) * (t / 1.2) ** 2; return mix((g[-int(1.3 * SR):] * .9,), (s * .9,), (sweep(T(.6), 90, 34, .1) * exp(T(.6), .2) * 1.0, 1.24))
@snd('zaloz', 2, -17)
def _():
    o = np.zeros(10)
    for i, f in enumerate((587.3, 880, 1174.7)): o = add(o, modes(1.0, (f, f * 2.76, f * 5.4), (.35, .14, .07), (1, .35, .18)), i * .09, .8)
    return verb(o, .5, .25, tail=.5)
@snd('hotovo_chor', 1, -15)
def _():
    o = np.zeros(10)
    for i, f in enumerate((587.3, 740, 880, 1174.7, 1480)): o = add(o, modes(1.4, (f, f * 2.76, f * 5.4), (.5, .2, .09), (1, .35, .15)), i * .085, .9 - i * .07)
    return verb(mix((o,), (sung(587.3, 1.3, .25, .4) * .4, .1)), .75, .33, tail=1)

# ── společné ──
@snd('krumpac', 4, -26)
def _(): return mix((metal(.16, r(1500, 2300), 9, .035) * .5,), (bp(noise(.05), 500, 3800) * exp(T(.05), .011) * 1.1,), (bp(noise(.09), 180, 700) * exp(T(.09), .02) * .7,), (debris(.35, 9, (900, 3400), .03) * .35, .03))
@snd('zrusit', 1, -17)
def _(): return mix((debris(.6, 16, (200, 900), .08) * .8,), (sweep(T(.5), 160, 42, .08) * exp(T(.5), .14),), (lp(noise(.5), 1600) * ad(T(.5), .02, .12) * .7,))
def rubble(d, k=1.0): return lp(sum(add(np.zeros(int(d * SR)), bp(noise(.25), r(120, 400), r(700, 2200)) * exp(T(.25), r(.03, .08)), d * r(0, .75), r(.3, 1) * k)[:int(d * SR)] for _ in range(26)), 2600)
@snd('zboreni_hut', 1, -8)
def _(): return outdoor(mix((boom(1.6, 1.2, 1.2),), (boom(1.0) * .8, .3), (boom(.7) * .6, .62), (rubble(2.6) * .7, .2), (debris(2.4, 46, (110, 1100), .16) * .24, .15), (smp('VSCO 1 Percussion/varMetal/Gong/' + GONG, 2.5, .5) * .3, .1)), .35)
@snd('zboreni_priliv', 1, -9)
def _(): d = 2.8; t = T(d); return mix((boom(1.2, .5, 1.1) * .8,), (rubble(d) * .8, .1), (tvlp(pink(d), 300 + 2600 * bell(t, .5, .4)) * bell(t, .6, .5) * 1.1,), (bubbles(2.2, 60, (160, 900)) * .5, .2), (whale(d, [(0, 190), (.6, 150), (2.8, 48)], 1.0) * ad(t, .1, .8) * .35,))
@snd('zboreni_chor', 1, -9)
def _():
    o = np.zeros(int(3 * SR))
    for i in range(80): at = 2.2 * r(0, 1) ** 1.9; o = add(o, glass(.6, r(700, 4600), 8, r(.05, .2)), at, r(.1, .6) * (1 - at / 3))
    return verb(mix((o * .7,), (hp(noise(.5), 2600) * ad(T(.5), .004, .1) * .8,), (boom(1.0, .8, 1.0) * .7,), (modes(2.5, (146.8, 220, 293.7, 311), (1, .8, .6, .5), (1, .7, .6, .5)) * .35, .05)), .6, .22, tail=1)
@snd('smrt_tvor', 4, -18)
def _(): a = r(.85, 1.3); return mix((lp(noise(.3), 2400) * ad(T(.3), .006, .06) * .9,), (bubbles(.35, 9) * .5,), (whale(.45, [(0, 520 * a), (.12, 690 * a), (.45, 260 * a)], 1.1, 11) * bell(T(.45), .15, .12) * .34,))
@snd('smrt_tvor2', 2, -12)
def _(): a = r(.9, 1.1); d = 1.8; t = T(d); return verb(mix((whale(d, [(0, 210 * a), (.3, 260 * a), (1.0, 130 * a), (1.8, 60 * a)], 1.3, 6) * bell(t, .5, .5) * .5,), (lp(noise(.7), 1700) * ad(T(.7), .02, .18) * .9,), (sweep(T(.8), 130, 36, .1) * exp(T(.8), .25),), (bubbles(1.2, 26) * .4, .1)), .6, .2, tail=.5)
def shatter(d, n, f=(1600, 6000)):
    o = np.zeros(int((d + .4) * SR))
    for i in range(n): at = d * r(0, 1) ** 2.2; o = add(o, glass(.3, r(*f), 7, r(.03, .1)), at, r(.15, .8) * (1 - .6 * at / d))
    return o
@snd('smrt_sklo', 4, -18)
def _(): return mix((shatter(.5, 20),), (hp(noise(.12), 3000) * exp(T(.12), .03) * .8,), (glass(.5, r(900, 1200), 6, .16) * .5,))
@snd('smrt_sklo2', 2, -11)
def _(): return verb(mix((shatter(1.2, 60, (900, 5200)),), (hp(noise(.35), 2000) * exp(T(.35), .07),), (boom(.6, .8) * .6,), (modes(1.6, (220, 311, 466, 622), (.7, .5, .4, .3), (1, .8, .6, .4)) * .4,)), .6, .25, tail=.8)
# ── rozhraní ──
@snd('ui_klik', 1, -26)
def _(): return mix((sweep(T(.05), 1500, 700, .006) * exp(T(.05), .009),), (bp(noise(.01), 2500, 7000) * exp(T(.01), .002) * .6,))
@snd('ui_najeti', 1, -36)
def _(): return sweep(T(.04), 2100, 1700, .01) * exp(T(.04), .007)
@snd('ui_vyber', 1, -20)
def _(): return verb(mix((modes(.6, (587.3, 1174.7, 1762), (.16, .1, .06), (1, .5, .25)),), (modes(.6, (880, 1760, 2640), (.2, .12, .07), (1, .5, .25)), .07), (smp(P2 + 'LogDrumHi_MedM_v1_rr1_Sum.wav', .2, 1.2) * .4,)), .4, .2, tail=.3)
@snd('ui_zpet', 1, -24)
def _(): return mix((modes(.3, (880, 1760), (.08, .05), (1, .4)),), (modes(.35, (587.3, 1174), (.11, .06), (1, .4)), .06))
@snd('ui_ne', 1, -21)
def _(): b = lambda: lp(signal.square(2 * np.pi * 118 * T(.09)), 900) * exp(T(.09), .035) + sweep(T(.09), 260, 90, .02) * exp(T(.09), .03); return mix((b(),), (b() * .9, .11))
@snd('ui_rozkaz', 1, -28)
def _(): return mix((sweep(T(.07), 900, 1300, .02) * exp(T(.07), .016),), (bp(noise(.02), 2000, 6000) * exp(T(.02), .004) * .4,))
@snd('ui_polozit', 1, -19)
def _(): return mix((smp(P2 + 'LogDrumLo_MedM_v2_rr1_Sum.wav', .3, .9),), (metal(.3, 260, 8, .08) * .4,))
@snd('ui_poplach', 1, -15)
def _(): t = T(.7); return verb(sum(mix((signal.sawtooth(2 * np.pi * f * T(.16)) * np.minimum(1, T(.16) / .01) * exp(T(.16), .08), a))[:int(.7 * SR)] if len(mix((T(.16), a))) >= int(.7 * SR) else np.pad(mix((signal.sawtooth(2 * np.pi * f * T(.16)) * np.minimum(1, T(.16) / .01) * exp(T(.16), .08), a)), (0, int(.7 * SR) - len(mix((T(.16), a))))) for f, a in ((440, 0), (587.3, .16), (440, .34))) * .5, .4, .2, tail=.2)

# ── prostředí: smyčky, které na sebe přesně navazují ──
AMB = {}
def ring_noise(n, shape):
    """Šum daný spektrem je z principu periodický, smyčka proto nemá šev."""
    f = np.fft.rfftfreq(n, 1 / SR); X = (dsp.rng.standard_normal(len(f)) + 1j * dsp.rng.standard_normal(len(f))) * shape(f); y = np.fft.irfft(X, n); return y / np.std(y)
def wrap_add(o, x, at): i = (int(at * SR) + np.arange(len(x))) % len(o); np.add.at(o, i, x)
def cyc(f, D): return round(f * D) / D
def amb_den(D=18):
    n = int(D * SR); t = np.arange(n) / SR; w = ring_noise(n, lambda f: np.where(f > 40, 1 / np.maximum(f, 60) ** .9, 0) * np.exp(-f / 2600)); m = .55 + .3 * np.sin(2 * np.pi * cyc(.11, D) * t) + .2 * np.sin(2 * np.pi * cyc(.27, D) * t + 1.3); o = w * m * .5; sh = sum(np.sin(2 * np.pi * cyc(f, D) * t + p) * (.5 + .5 * np.sin(2 * np.pi * cyc(q, D) * t + p)) ** 3 for f, q, p in ((587, .17, 0), (880, .11, 2), (1175, .23, 4), (1480, .17, 1))); o += sh * .035
    for _ in range(9):                                                 # cosi v trávě
        f = r(1500, 2700); k = int(r(2, 6)); at = r(0, D)
        for j in range(k): q = T(.07); wrap_add(o, np.sin(glide(q, [(0, f), (.035, f * 1.25), (.07, f * .95)])) * np.sin(np.pi * q / .07) * .10, at + j * r(.09, .13))
    return o
def amb_noc(D=20):
    n = int(D * SR); t = np.arange(n) / SR; w = ring_noise(n, lambda f: np.where(f > 35, 1 / np.maximum(f, 50) ** 1.15, 0) * np.exp(-f / 900)); o = w * (.6 + .3 * np.sin(2 * np.pi * cyc(.09, D) * t)) * .5; o += sum(np.sin(2 * np.pi * cyc(f, D) * t + .8 * np.sin(2 * np.pi * cyc(.1, D) * t + p)) * g for f, g, p in ((73.4, .22, 0), (110, .16, 1), (146.8, .09, 2), (220.5, .05, 3))); cr = ring_noise(n, lambda f: np.exp(-((f - 4300) / 260) ** 2)); o += cr * (np.sin(2 * np.pi * cyc(11, D) * t) > .2) * (.5 + .5 * np.sin(2 * np.pi * cyc(.15, D) * t)) ** 2 * .035
    for _ in range(12): f = r(900, 1900); wrap_add(o, modes(1.6, (f, f * 2.01, f * 3.4), (.5, .25, .12), (1, .3, .12)) * .05, r(0, D))   # krystaly
    for _ in range(3): a = r(.8, 1.2); wrap_add(o, lp(whale(2.6, [(0, 95 * a), (1.0, 150 * a), (2.6, 80 * a)], .5, 3), 900) * bell(T(2.6), 1.3, .8) * .12, r(0, D))
    return o
if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else 'out/sfx'; only = set(sys.argv[2].split(',')) if len(sys.argv) > 2 else None; os.makedirs(out, exist_ok=True)
    import glob; g = sorted(glob.glob(VS + 'VSCO 1 Percussion/varMetal/Gong/*.wav')); GONG = os.path.basename(g[-1]) if g else ''
    rep = []
    for i, (n, (f, k, db)) in enumerate(S.items()):
        if only and n not in only: continue
        for j in range(k):
            dsp.seed(1000 + i * 37 + j); x = np.nan_to_num(np.asarray(f(), float)); x = trim(hp(x, 34, 3)); x = loud(x, db); nm = f'{n}{"_" + str(j) if k > 1 else ""}'; sf.write(f'{out}/{nm}.wav', x.astype(np.float32), SR, subtype='PCM_16'); X = np.abs(np.fft.rfft(x)) ** 2; fr = np.fft.rfftfreq(len(x), 1 / SR); rep.append((nm, len(x) / SR, np.abs(x).max(), (X * fr).sum() / X.sum()))
    if not only:
        for i, (nm, f) in enumerate((('amb_den', amb_den), ('amb_noc', amb_noc))): dsp.seed(50 + i); x = f(); x = x / np.sqrt((hp(x, 60) ** 2).mean()) * 10 ** (-27 / 20); sf.write(f'{out}/{nm}.wav', np.clip(x, -.9, .9).astype(np.float32), SR, subtype='PCM_16'); rep.append((nm, len(x) / SR, np.abs(x).max(), 0))
    for q in rep: print('%-18s %5.2f s  špička %.2f  těžiště %5.0f Hz' % q)
    print(len(rep), 'souborů', round(sum(q[1] for q in rep), 1), 's')
