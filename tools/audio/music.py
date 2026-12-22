"""Hudba hry. Jeden motiv (D–A–C–B–A: světlo vystoupá a zlomí se) v sedmi podobách."""
import sys, os
from score import *
PR = 'Percussion/'; V1 = 'VSCO 1 Percussion/'
BD, BDS, ANV, BRK = P(PR + 'BDrumNewhit_v5*.wav') + P(PR + 'BDrumNewhit_v6*.wav'), P(PR + 'BDrumNewhit_v3*.wav'), P(PR + 'Anvil_Hit1_v[12]*.wav'), P(PR + 'BrakeDrum1_Hammer_v[12]*.wav')
GIANT, TEN, SN, SNP = P(V1 + 'drums/bass/bdrum_fff_*.wav'), P(V1 + 'drums/tenor/tenor_lower/tenor_ff_*.wav'), P(PR + 'Snare2-HitSN_v[34]*.wav') or P(PR + 'Snare2-HitSN*.wav'), P(PR + 'Snare2-taps*.wav')
CAB, TMB, LOGL, LOGH = P(V1 + 'varMetal/various/cabasa_*.wav'), P(PR + 'Tamb1-Hit_v1*.wav'), P(PR + 'LogDrumLo_MedM_v2*.wav'), P(PR + 'LogDrumHi_MedM_v2*.wav')
CON, QUI, TUM, SLIT = P(PR + 'Conga-HitN_v2*.wav'), P(PR + 'Quinto-HitN_v2*.wav'), P(PR + 'Tumba-HitN_v3*.wav'), P(V1 + 'varWood/log_drum/slitdrum[01]_mp_*.wav')
CRASH, CRASHM, SWELL, SWELLM, GONG, GONGP = PR + 'cymbal-crash1_ff_rr1.wav', PR + 'cymbal-crash1_mf_rr1.wav', PR + 'susCymb1-cresc-Long_v1.wav', PR + 'susCymb1-cresc-Median_v1.wav', PR + 'gongHit_f.wav', PR + 'gongHit_p.wav'
BOW = P(PR + 'susCymb1-bow-*.wav'); BTREE = P(PR + 'BellTree_Stroke*.wav'); TRI = P(PR + 'Triangle6-Hit_v1*.wav'); ROLL = V1 + 'drums/bass/bdrum_roll1.wav'; WIND = V1 + 'varMetal/various/windchimes_slowAsc1.wav'; TBELL = {60: PR + 'TB_hit_C4_v4_rr1.wav', 67: PR + 'TB_hit_G4_v4_rr1.wav', 72: PR + 'TB_hit_C5_v4_rr1.wav'}
def tbell(p, beat, note, g=.6): m = N(note); k = min(TBELL, key=lambda q: abs(q - m)); p.hit(beat, TBELL[k], g, 0, 2 ** ((m - k) / 12), None, .7)
def swell(p, end, sec=60, g=.6, path=None):
    """Zesilující činel, který vrcholí přesně na dobu end."""
    path = path or SWELL; x = load(VS + path); pk = int(np.argmax(np.convolve(np.abs(x).max(1), np.ones(2000) / 2000, 'same'))) / SR; p.hit(max(0, end - pk * p.bpm / 60), path, g, 0, 1, None, .5)
def orch(p, **g):
    """Základní rozsazení orchestru; g mění hlasitost stop."""
    S = dict(vln=('vln', .62, -.42, .35, .10, .05, .42), vla=('vla', .6, .18, .35, .10, .05, .42), vc=('vc', .72, .42, .32, .08, .05, .38), cb=('cb', .8, .55, .3, .06, .05, .3), harp=('harp', .5, -.55, .9, 0, 0, .45), hn=('hn', .62, -.3, .22, .04, .04, .55), tbn=('tbn', .6, .38, .2, .03, .03, .5), tpt=('tpt', .5, .15, .18, .02, .03, .5), tuba=('tuba', .62, .45, .2, .03, .03, .45), fl=('fl', .5, -.12, .2, .03, .04, .5), ob=('ob', .5, .05, .16, .02, .03, .48), cl=('cl', .55, .1, .18, .03, .04, .48), bsn=('bsn', .66, .22, .16, .02, .03, .42), glock=('glock', 1.35, -.35, 1.2, 0, 0, .55), mar=('mar', .55, -.25, .6, 0, 0, .42), solo=('solo', .58, -.2, .22, .03, .05, .5), organ=('organ', .42, 0, .3, .02, 0, .6))
    for k, (i, gn, pan, rel, atk, lead, send) in S.items(): p.track(k, i, gn * g.get(k, 1), pan, rel, atk, lead, send)
    return p
def pads(p, b0, per, chords, voice, vel=.5, leg=1.04):
    """chords: jméno → tóny; voice: { stopa: indexy tónů }."""
    for i, ch in enumerate(chords):
        for tr, idx in voice.items():
            for j in ([idx] if isinstance(idx, int) else idx):
                if j < len(ch): p[tr].add(b0 + i * per, per * leg, ch[j], vel)
def tn(s, k): return ' '.join(w if w[0] in '|r' else ':'.join([str(N(w.split(':')[0]) + k)] + w.split(':')[1:]) for w in s.split())

TH = 'D4:1.5 A4:.5 A4:2 | C5:1 Bb4:1 A4:2 | F4:1.5 D5:.5 D5:2 | E5:1 D5:1 C5:1 Bb4:1 | Bb4:1.5 G4:.5 D5:2 | C5:1 Bb4:1 A4:1 G4:1 | A4:3 G4:.5 F4:.5 | E4:2 C#4:1 E4:1'
THD = 'D4:1.5 A4:.5 A4:2 | C#5:1 B4:1 A4:2 | G4:1.5 D5:.5 D5:2 | E5:1 D5:1 C#5:2 | F#5:1.5 D5:.5 B4:2 | G5:1 F#5:1 E5:1 D5:1 | E5:2 A4:1 C#5:1 | D5:4'

def menu():
    p = orch(Piece(66, 176, 6)); H = hall(3.2, .5); c = p.track('choir', choir('a', 5), .5, 0, .5, 0, .08, .6); u = p.track('hum', choir('o', 5), .5, 0, .6, 0, .08, .6); g = p.track('sklo', harmonica, .32, .3, .6, 0, 0, .7)
    Dm, Bb, Gm, Am, As = ['D2', 'D3', 'F3', 'A3', 'E4', 'A4'], ['Bb1', 'Bb2', 'F3', 'A3', 'D4', 'A4'], ['G1', 'G2', 'F3', 'Bb3', 'D4', 'A4'], ['A1', 'A2', 'E3', 'G3', 'C4', 'E4'], ['A1', 'A2', 'E3', 'G3', 'D4', 'E4']
    hp = {'Dm': 'D3 A3 D4 E4 F4 A4 F4 E4', 'Bb': 'Bb2 F3 Bb3 D4 F4 A4 F4 D4', 'Gm': 'G2 D3 G3 Bb3 D4 A4 D4 Bb3', 'Am': 'A2 E3 G3 C4 E4 G4 E4 C4', 'As': 'A2 E3 A3 D4 E4 G4 E4 C#4', 'D': 'D3 A3 D4 F#4 A4 D5 A4 F#4', 'DF': 'F#2 A3 D4 F#4 A4 D5 A4 F#4', 'G': 'G2 D3 B3 D4 G4 B4 G4 D4', 'A': 'A2 E3 A3 C#4 E4 A4 E4 C#4', 'Bm': 'B2 F#3 B3 D4 F#4 B4 F#4 D4', 'C': 'C3 G3 C4 E4 G4 C5 G4 E4', 'A7': 'A2 E3 G3 C#4 E4 G4 E4 C#4'}
    def harp(b, l, v=.5):
        for i, k in enumerate(l): p['harp'].mel(b + i * 4, ' '.join(f'{q}:.5' for q in hp[k].split()), v, 2.2)
    seq = ['Dm', 'Dm', 'Bb', 'Bb', 'Gm', 'Gm', 'Am', 'As']; A = [Dm, Dm, Bb, Bb, Gm, Gm, Am, As]
    # A: tma
    pads(p, 0, 8, [Dm, Bb, Gm, Am], {'cb': 0, 'vc': 1}, .42); harp(0, seq, .42); pads(p, 16, 4, A[4:], {'vla': [2, 3], 'vln': 4}, .3); p['glock'].mel(3, 'A6:4 E6:4 r:4 D6:4 A6:4 F6:4 r:4 E6:3', .35); p.hit(0, GONGP, .35, .1); p.hit(14, BOW[0], .22, -.5); p.hit(26, BOW[1], .2, .5); u.mel(16, 'D3:8 E3:4 D3:4', .35)
    # B: housle samy
    pads(p, 32, 4, A, {'cb': 0, 'vc': 1, 'vla': [2, 3]}, .4); harp(32, seq, .4); p['solo'].mel(32, TH, .72, 1.05); pads(p, 48, 4, A[4:], {'vln': 4}, .3); p['hn'].mel(48, 'D3:8 E3:4 E3:4', .25); swell(p, 64, g=.55); p['timp'] if 'timp' in p.t else p.track('timp', 'timp', .7, .1, .8, 0, 0, .5); p['timp'].mel(60, 'A2:.5 A2:.5 A2:.5 A2:.5 A2:.25 A2:.25 A2:.25 A2:.25 A2:.25 A2:.25 A2:.25 A2:.25', .5)
    # C: světlo
    D, DF, G, Am_, Bm, As2 = ['D2', 'D3', 'A3', 'F#4', 'A4', 'D5'], ['F#1', 'F#2', 'A3', 'D4', 'A4', 'D5'], ['G1', 'G2', 'B3', 'D4', 'B4', 'D5'], ['A1', 'A2', 'A3', 'C#4', 'E4', 'E5'], ['B1', 'B2', 'B3', 'D4', 'F#4', 'D5'], ['A1', 'A2', 'A3', 'D4', 'E4', 'E5']
    C = [D, DF, G, Am_, Bm, G, As2, D]; pads(p, 64, 4, C, {'cb': 0, 'vc': [1, 2], 'vla': [3, 4]}, .68); pads(p, 64, 4, C, {'tbn': [1, 2], 'tuba': 0}, .42); harp(64, ['D', 'DF', 'G', 'A', 'Bm', 'G', 'A', 'D'], .62); p['hn'].mel(64, THD, .72, 1.03); p['vln'].mel(64, THD, .8, 1.03, 12); p['tpt'].mel(80, 'F#5:1.5 D5:.5 B4:2 | G5:1 F#5:1 E5:1 D5:1 | E5:2 A4:1 C#5:1 | D5:4', .55); c.mel(64, '[A3,D4,F#4]:4 [A3,D4,F#4]:4 [B3,D4,G4]:4 [A3,C#4,E4]:4 [B3,D4,F#4]:4 [B3,D4,G4]:4 [A3,D4,E4]:4 [A3,D4,F#4]:4', .55, 1.05); p.hit(64, CRASH, .5, -.2); p.hit(64, BD[0], .7); p['timp'].mel(64, 'D3:4 r:4 G2:4 A2:4 B2:4 G2:4 A2:3 A2:.5 A2:.5 D3:4', .6); p.hit(80, CRASHM, .4, .2); p['glock'].mel(64, 'D6:1 F#6:1 A6:2 r:4 B6:1 D7:1 G6:2 r:4 F#6:1 B6:1 D7:2 r:4 E6:2 A6:2 D7:4', .4)
    # D: dozvuk
    D2 = [Bb, ['C2', 'C3', 'G3', 'C4', 'E4', 'G4'], Dm, Dm, Gm, ['A1', 'A2', 'E3', 'G3', 'C#4', 'E4'], Dm, Dm]; pads(p, 96, 4, D2, {'cb': 0, 'vc': 1, 'vla': [2, 3], 'vln': 4}, .42); harp(96, ['Bb', 'C', 'Dm', 'Dm', 'Gm', 'A7', 'Dm', 'Dm'], .45); p['fl'].mel(96, 'A5:1 F5:1 D5:2 | G5:1 E5:1 C5:2 | F5:1.5 E5:.5 D5:2 | A4:4 | Bb4:1 D5:1 A5:2 | G5:1 E5:1 C#5:2 | D5:3 E5:1 | F5:4', .6, 1.04); p['cl'].mel(104, 'r:2 A4:1 G4:1 | F4:4 | r:2 D4:1 F4:1 | E4:4 | A4:2 G4:2 | F4:4', .5, 1.03); g.mel(112, 'D6:4 C#6:4 D6:4 A5:4', .5)
    # E: violoncello a sbor, světlo odchází
    pads(p, 128, 4, A, {'cb': 0, 'vla': [2, 3]}, .36); harp(128, seq, .36); p['vc'].mel(128, TH, .68, 1.05, -12); u.mel(128, '[D3,A3]:8 [D3,F3]:8 [D3,G3]:8 [E3,A3]:8', .5); p['glock'].mel(130, 'A6:8 F6:8 D6:8 E6:6', .3); p['vln'].mel(144, 'A5:8 G5:4 E5:4', .22, 1.05)
    pads(p, 160, 8, [Dm, ['D2', 'D3', 'A3', 'D4', 'A4']], {'cb': 0, 'vc': 1, 'vla': [2, 3]}, .34); harp(160, ['Dm', 'Dm', 'D'], .3); p['hn'].mel(160, 'D3:1.5 A3:.5 A3:2 | C4:1 B3:1 A3:6', .34); p['harp'].mel(172, 'D3:.5 A3:.5 D4:.5 F#4:.5 A4:.5 D5:.5 F#5:.5 A5:2', .4, 3); g.mel(168, 'F#5:8', .5); p.hit(172, WIND, .16, .3)
    p['cb'].auto = p['vc'].auto = [(0, .5), (12, 1), (176, .9)]
    return p.render(H, .36, -18, (HighShelfFilter(5200, 1.5),), 'menu')

def riff(root, kind='a'):
    """Nýtovací spodek 3+2+3 osmin."""
    r = N(root); t, q = {4: (3, 1), 9: (3, 2), 11: (4, 1)}.get(r % 12, (4, 2)); return [(0, r), (3, r), (5, r + t), (6, r + q)] if kind == 'a' else [(0, r), (3, r), (5, r - 2), (6, r)]
def hut_klid():
    p = orch(Piece(92, 224, 5)); H = hall(1.7, .32, .014, 5); st = p.track('bs', 'bsnst', .42, .2, .1, 0, 0, .3); cp = p.track('cp', 'cbpz', .78, .3, .35, 0, 0, .25); vp = p.track('vp', 'vcpz', .6, .45, .3, 0, 0, .3); oo = p.track('muzi', choir('o', 6, .08), .55, 0, .4, 0, .06, .5); vs = p.track('vs', 'vlasp', .3, .1, .1, 0, 0, .35); ts = p.track('ts', 'tbnst', .42, .35, .1, 0, 0, .4)
    A, B, Cb = ['E2', 'E2', 'F2', 'E2', 'C2', 'D2', 'E2', 'E2'], ['A1', 'E2', 'F2', 'C2', 'A1', 'B1', 'E2', 'E2'], ['E2', 'C2', 'G2', 'D2', 'A1', 'F2', 'B1', 'B1']
    def bed(b, roots, v=.7, bs=True):
        for i, r in enumerate(roots):
            for e, m in riff(r, 'ab'[i % 2]): cp.add(b + i * 4 + e * .5, .45, m, v if e == 0 else v * .8); vp.add(b + i * 4 + e * .5, .4, m + 12, v * .75); (bs and st.add(b + i * 4 + e * .5, .25, m + 12, v * .6))
    def beat(b, n, lvl=2):
        p.grid(b, 'x..... x.|x..x..x.', BDS, .5, .75, 0, .95, n // 2); p.grid(b, '..o...x.|..o..ox.', ANV, .5, .16, .35, 1.0, n // 2, .5, .5)
        if lvl > 1: p.grid(b, 'o.x.o.xoo.x.o.xo', CAB, .25, .16, -.5, 1, n, None, .2); p.grid(b, '...x....|...x.x..', BRK, .5, .17, -.3, .9, n // 2, .4, .5)
        if lvl > 2: p.grid(b, 'x..x..x.x.x..xx.', LOGL, .25, .3, .5, .9, n)
    beat(0, 4, 1); bed(8, A[:2], .55, False); p.hit(0, GONGP, .3, -.2)
    mA = 'E3:1.5 B3:.5 B3:2 | D4:1 C4:1 B3:2 | A3:1.5 C4:.5 A3:1 G3:1 | G3:1 F3:1 E3:2 | G3:1.5 C4:.5 E4:2 | D4:1 C4:1 A3:1 F#3:1 | G3:1.5 F3:.5 E3:2 | r:2 B2:.5 D3:.5 E3:1'
    mB = 'A3:1 C4:1 E4:2 | D4:1 B3:1 G3:2 | C4:1 A3:1 F3:1 A3:1 | G3:3 E3:1 | C4:1.5 B3:.5 A3:2 | F#3:1 B3:1 D#4:2 | E4:3 D4:1 | B3:4'
    bed(16, A); beat(16, 8); p['bsn'].mel(16, mA, .74, 1.0)
    bed(48, B); beat(48, 8); p['hn'].mel(48, mB, .55, 1.02); p['cl'].mel(48, mB, .5, 1.02, 12); pads(p, 48, 4, [['A2', 'E3', 'C4'], ['B2', 'E3', 'G3'], ['C3', 'F3', 'A3'], ['C3', 'E3', 'G3'], ['A2', 'E3', 'C4'], ['B2', 'F#3', 'A3'], ['B2', 'E3', 'G3'], ['B2', 'E3', 'G3']], {'vla': [1, 2], 'vc': 0}, .34)
    bed(80, A); beat(80, 8, 3); p['ob'].mel(80, mA, .7, 1.0, 12); p['bsn'].mel(80, mA, .6)
    for i, r in enumerate(['E3', 'E3', 'F3', 'E3', 'E3', 'D3', 'E3', 'E3']): vs.mel(80 + i * 4, ' '.join(f'{N(r) + q}:.25:{a}' for q, a in zip((0, 0, 7, 0, 0, 7, 0, 0) * 2, (1, .5, .8, .5) * 4)), .5); ts.mel(80 + i * 4, f'r:1.5 [{N(r) - 12},{N(r) - 5}]:.25 r:1.75 [{N(r) - 12},{N(r) - 5}]:.25 r:.25', .5)
    # chorál dělníků
    CH = [['E2', 'B2', 'E3', 'G3', 'B3'], ['C2', 'C3', 'E3', 'G3', 'C4'], ['G2', 'B2', 'D3', 'G3', 'D4'], ['D2', 'A2', 'D3', 'F#3', 'D4'], ['A1', 'A2', 'E3', 'A3', 'C4'], ['F2', 'A2', 'C3', 'F3', 'A3'], ['B1', 'B2', 'F#3', 'A3', 'D#4'], ['B1', 'B2', 'F#3', 'B3', 'D#4']]
    pads(p, 112, 4, CH, {'tuba': 0, 'tbn': [1, 2]}, .45, .98); pads(p, 112, 4, CH, {'muzi': [2, 3, 4]}, .62, 1.0); pads(p, 112, 4, CH, {'cb': 0, 'vc': [1, 2]}, .4); p.grid(112, 'x...x...x...x...', ANV, .5, .2, .3, .9, 4, .7, .6); p.grid(112, 'x.......x.......', BD, .5, .5, 0, .9, 4); p['glock'].mel(114, 'B5:4 G5:4 D6:4 A5:4 E6:4 C6:4 F#5:4 B5:2', .3)
    bed(144, B); beat(144, 8, 3); p['hn'].mel(144, mB, .72, 1.02); p['vln'].mel(144, mB, .62, 1.03, 12); p['vla'].mel(144, tn('E3:4 E3:4 F3:4 E3:4 E3:4 F#3:4 G3:4 G3:4', 0), .5, 1.03); p['tbn'].mel(144, 'A2:4 E2:4 F2:4 C3:4 A2:4 B2:4 E2:4 E2:4', .4); p['tpt'].mel(168, 'E4:3 D4:1 | B3:4', .4)
    bed(176, A, .6); beat(176, 8, 2); p['bsn'].mel(176, mA, .66); vp.mel(178, 'B3:.5 r:3.5 G3:.5 r:3.5 C4:.5 r:3.5 B3:.5 r:3.5 E4:.5 r:3.5', .5)
    beat(208, 2, 1); bed(208, ['E2', 'E2'], .5, False); p['bsn'].mel(208, 'E3:1.5 B3:.5 B3:2 | D4:1 C4:1 B3:2 | E3:6', .5); p['cb'].mel(216, 'E1:6', .45); p.hit(216, GONGP, .35); p.hit(218, ANV[0], .16, .3, .8, None, .7)
    return p.render(H, .3, -18, (LowShelfFilter(110, 1.0), PeakFilter(420, -1.5, .8)), 'hut_klid')

def hut_boj():
    p = orch(Piece(138, 256, 4), hn=1.2, tpt=1.6, tbn=1.1, vln=1.25); H = hall(1.6, .4, .012, 6); lo = p.track('lo', 'vcsp', .8, .35, .12, 0, 0, .28); lc = p.track('lc', 'cbsp', .95, .45, .14, 0, 0, .22); hs = p.track('hs', 'vlnsp', .8, -.35, .1, 0, 0, .35); vs = p.track('vs', 'vlasp', .72, .1, .1, 0, 0, .33); ts = p.track('ts', 'tbnst', .85, .3, .12, 0, 0, .4); us = p.track('us', 'tubast', .9, .4, .12, 0, 0, .35); hst = p.track('hst', 'hnst', .75, -.3, .12, 0, 0, .45); tst = p.track('tst', 'tptst', .55, .1, .1, 0, 0, .42); tr = p.track('tr', 'vlntr', .8, -.35, .3, .1, .04, .4); tm = p.track('timp', 'timp', .6, .05, .5, 0, 0, .4); mz = p.track('muzi', choir('a', 6, .1), .95, 0, .3, 0, .05, .5)
    def low(b, roots, v=.72):
        for i, r in enumerate(roots):
            r = N(r); f = 4 if r % 12 in (0, 2, 5, 11, 7) else 3; pat = [0, 0, 7, 0, f, 0, 2 if r % 12 not in (4,) else 1, 0] if i % 2 == 0 else [0, 0, 7, 0, 12, 7, f, 2 if r % 12 != 4 else 1]
            for k, q in enumerate(pat): a = v * (1 if k in (0, 3, 6) else .72); lo.add(b + i * 4 + k * .5, .3, r + q, a); lc.add(b + i * 4 + k * .5, .3, r + q - 12 if r + q - 12 >= 28 else r + q, a)
    def drum(b, n, lvl=2):
        p.grid(b, 'X..x..X.|X..x.xx.', BD, .5, .95, 0, 1, n // 2); p.grid(b, '..X...X.', ANV, .5, .27, .35, .95, n, .6, .4)
        if lvl > 1: p.grid(b, 'o.ooX.ooo.ooX.oo|o.ooX.oooxooX.xx', SN, .25, .34, -.15, 1, n // 2, .4, .3); p.grid(b, '.x.x.x.x', BRK, .5, .16, -.45, 1.1, n, .3, .3)
        if lvl > 2: p.grid(b, 'x..x..x.x..x..xx', TEN, .25, .42, .25, 1, n)
    A = ['E2', 'E2', 'C2', 'D2', 'E2', 'E2', 'F2', 'B1']; T1 = 'E4:1.5 B4:.5 B4:2 | D5:1 C5:1 B4:2 | G4:1.5 E5:.5 E5:2 | F#5:1 E5:1 D5:1 A4:1 | G5:1.5 F#5:.5 E5:2 | B4:1 D5:1 E5:2 | F5:1.5 E5:.5 C5:1 A4:1 | B4:2 D#5:2'
    def stab(b, roots, v=.8):
        for i, r in enumerate(roots):
            r = N(r); r = r if r < 38 else r - 12
            for e in ((0, 1.5, 3) if i % 2 == 0 else (0, 1.5, 2.5, 3.5)): us.add(b + i * 4 + e, .3, max(29, r), v); [ts.add(b + i * 4 + e, .3, r + q, v * .9) for q in (12, 19)]; hst.add(b + i * 4 + e, .3, r + 24, v * .75)
    # nástup
    low(0, ['E2'] * 4, .6); p.grid(0, 'X.......X.....x.', BD, .5, .8, 0, 1, 2); swell(p, 16, g=.7, path=SWELLM); tm.mel(12, 'E3:.5 ' * 4 + 'E3:.25 ' * 8, .6); p.hit(0, GONG, .4)
    low(16, A); drum(16, 8); stab(16, A); p.hit(16, CRASH, .5, -.2)
    low(48, A); drum(48, 8); p['hn'].mel(48, T1, .82, 1.0); p['tpt'].mel(48, T1, .62, 1.0); p['tbn'].mel(48, 'E3:4 E3:4 C3:4 D3:4 E3:4 G3:4 F3:4 B2:4', .55); p['vla'].mel(48, '[G3,B3]:8 [G3,C4]:4 [F#3,A3]:4 [G3,B3]:4 [G3,D4]:4 [A3,C4]:4 [F#3,B3]:4', .55); p.hit(48, CRASHM, .45, .2)
    # mezihra: jen kov a kůže, smyčce stoupají
    p.grid(80, 'X..x..x.X.x..xx.', BD, .25, .8, 0, .95, 8); p.grid(80, 'x.xxo.xxx.xxo.xx', LOGL, .25, .5, .4, 1, 8); p.grid(80, '..x...x...x..xx.', ANV, .25, .2, -.3, 1.05, 8, .4, .4); lc.mel(80, 'E2:.5 r:3.5 ' * 8, .7); us.mel(80, 'E2:.4 r:3.1 E2:.4 r:.1 ' * 8, .6)
    for i, (a, b2) in enumerate([('E4', 'B4'), ('F4', 'C5'), ('G4', 'D5'), ('G#4', 'D5'), ('A4', 'E5'), ('Bb4', 'F5'), ('B4', 'F#5'), ('D#5', 'B5')]): tr.mel(80 + i * 4, f'[{a},{b2}]:4', .3 + i * .07, 1.02)
    swell(p, 112, g=.75); tm.mel(108, 'B2:.25 ' * 16, .6)
    # běhy
    Bh = ['E2', 'F2', 'E2', 'G2', 'A2', 'G2', 'F2', 'B1']; low(112, Bh); drum(112, 8, 3); p.hit(112, CRASH, .5)
    run = 'E4 F4 G4 A4 B4 C5 B4 A4 G4 A4 B4 C5 D5 C5 B4 A4'.split(); 
    for i in range(8):
        q = [0, 1, 0, 3, 5, 3, 1, -1][i]; hs.mel(112 + i * 4, ' '.join(f'{N(m) + q}:.25:{1 if k % 4 == 0 else .72}' for k, m in enumerate(run)), .7); vs.mel(112 + i * 4, ' '.join(f'{N(m) + q - 12}:.25:{1 if k % 4 == 0 else .7}' for k, m in enumerate(run)), .6)
    tst.mel(112, 'E5:.5 r:1 E5:.5 r:1 E5:.5 r:.5 | F5:.5 r:1 F5:.5 r:1 F5:.5 G5:.5 | E5:.5 r:1 E5:.5 r:1 E5:.5 r:.5 | D5:.5 r:1 D5:.5 r:1 G5:.5 r:.5 | C5:.5 r:1 E5:.5 r:1 A5:.5 r:.5 | G5:.5 r:1 D5:.5 r:1 B4:.5 r:.5 | C5:.5 r:1 F5:.5 r:1 A5:.5 r:.5 | B4:.5 D#5:.5 F#5:.5 A5:.5 B5:1 r:1', .7); stab(112, Bh, .7)
    # téma podruhé, plný zvuk
    low(144, A, .8); drum(144, 8, 3); p['hn'].mel(144, T1, .9); p['tpt'].mel(144, T1, .72); p['vln'].mel(144, T1, .8, 1.02, 12); mz.mel(144, '[E3,B3,E4]:8 [E3,G3,C4]:4 [D3,F#3,A3]:4 [E3,B3,E4]:4 [D3,G3,B3]:4 [F3,A3,C4]:4 [D#3,F#3,B3]:4', .7, .98); stab(144, A, .7); p.hit(144, CRASH, .55); p.hit(160, CRASHM, .4); swell(p, 176, g=.6, path=SWELLM)
    # půlové tempo, celá huť
    L = [['E2', 'B2', 'E3', 'G3', 'B3', 'E4'], ['C2', 'G2', 'E3', 'G3', 'C4', 'E4'], ['A1', 'A2', 'E3', 'A3', 'C4', 'E4'], ['B1', 'B2', 'F#3', 'A3', 'D#4', 'F#4']]; pads(p, 176, 8, L, {'tuba': 0, 'tbn': [1, 2], 'hn': [3, 4], 'cb': 0, 'vc': [1, 2], 'vla': [3, 4], 'vln': 5}, .82, .98); mz.mel(176, '[E3,G3,B3]:8 [E3,G3,C4]:8 [E3,A3,C4]:8 [F#3,A3,D#4]:8', .8); p['tpt'].mel(176, 'E4:3 B4:1 B4:4 | D5:2 C5:2 B4:4 | C5:3 B4:1 A4:4 | B4:2 A4:2 F#4:2 D#5:2', .7); p.grid(176, 'X.......x.......', GIANT, .5, 1.0, 0, 1, 4); p.grid(176, '....X.......X...', ANV, .5, .34, .3, .8, 4, .9, .6); p.grid(176, 'x.x.x.x.x.x.x.xx', TEN, .5, .4, -.2, .95, 4)
    for q in (0, 8, 16, 24): p.hit(176 + q, GONG if q % 16 == 0 else CRASHM, .5, .1)
    low(208, A, .8); drum(208, 8, 3); stab(208, A, .85); p['hn'].mel(208, 'E4:1.5 B4:.5 B4:2 | r:4 | G4:1.5 E5:.5 E5:2 | r:4 | G4:1.5 E5:.5 E5:2 | r:4 | F4:1.5 C5:.5 C5:2 | B4:4', .85); p['tpt'].mel(208, 'r:4 | D5:1 C5:1 B4:2 | r:4 | F#5:1 E5:1 D5:2 | r:4 | G5:1 F#5:1 E5:2 | r:4 | D#5:2 F#5:2', .7); hs.mel(224, ' '.join(['E5:.25:1 G5:.25:.7 B5:.25:.7 G5:.25:.7'] * 8 + ['F5:.25:1 A5:.25:.7 C6:.25:.7 A5:.25:.7'] * 4 + ['D#5:.25:1 F#5:.25:.7 B5:.25:.7 F#5:.25:.7'] * 4), .62); p.hit(208, CRASH, .5)
    for b in (240, 241.5, 243, 244, 248): [t.add(b, .35 if b < 248 else 3, m, .95) for t, m in ((us if b < 248 else p['tuba'], 'E2'), (ts if b < 248 else p['tbn'], 'E3'), (ts if b < 248 else p['tbn'], 'B3'), (hst if b < 248 else p['hn'], 'E4'), (tst if b < 248 else p['tpt'], 'B4'))]; p.hit(b, BD[0], 1.0); p.hit(b, ANV[1], .3, .2, .9)
    p.hit(248, CRASH, .6); p.hit(248, GONG, .5); tm.mel(244, 'E3:.25 ' * 16 + 'E3:2', .7); p['cb'].mel(248, 'E2:4', .8); p['vc'].mel(248, 'E2:4', .8); p['vln'].mel(248, '[E5,B5]:4', .75)
    return p.render(H, .27, -15.5, (LowShelfFilter(95, 1.2), PeakFilter(380, -1.8, .8), HighShelfFilter(6000, 1.2)), 'hut_boj')

def priliv_klid():
    p = orch(Piece(162, 366, 7)); H = hall(4.2, .3, .03, 9); m = p['mar']; u = p.track('hloubka', choir('u', 6, .16), .6, 0, .8, 0, .1, .6); tr = p.track('tr', 'vlntr', 1.0, -.3, .9, .5, .1, .55); ct = p.track('ct', 'vctr', 1.0, .4, .9, .5, .1, .5); g = p.track('sklo', harmonica, .26, .4, .9, 0, 0, .7)  # doba = osmina, takt 6
    W = {'Am': 'A2 E3 B3 C4 B3 E3', 'F': 'F2 C3 A3 B3 A3 C3', 'Dm': 'D3 A3 E4 F4 E4 A3', 'E': 'E2 B2 F3 G#3 F3 B2', 'C': 'C3 G3 B3 E4 B3 G3', 'Bb': 'Bb2 F3 C4 E4 C4 F3', 'G': 'G2 D3 A3 B3 A3 D3'}; RT = {'Am': 'A1', 'F': 'F1', 'Dm': 'D2', 'E': 'E1', 'C': 'C2', 'Bb': 'Bb1', 'G': 'G1'}; HI = {'Am': 'E5', 'F': 'E5', 'Dm': 'F5', 'E': 'F5', 'C': 'E5', 'Bb': 'E5', 'G': 'D5'}
    A, B = ['Am', 'Am', 'F', 'F', 'Dm', 'Dm', 'E', 'E'], ['Am', 'C', 'Bb', 'F', 'Dm', 'G', 'E', 'Am']
    def wave(b, l, v=.5, two=False):
        for i, k in enumerate(l): q = W[k].split(); m.mel(b + i * 6, ' '.join(f'{x}:1:{a}' for x, a in zip(q, (1, .7, .75, .85, .7, .62))), v, 1.8); (two and p['harp'].mel(b + i * 6, ' '.join(f'{N(x) + 12}:1' for x in q[::-1]), v * .62, 2.4)); p['cb'].add(b + i * 6, 6.2, N(RT[k]) + (12 if N(RT[k]) < 28 else 0), .4); p['vc'].add(b + i * 6, 6.2, N(RT[k]) + 12, .3)
    def heart(b, n, g_=.3): p.grid(b, 'x..o..', SLIT, 1, g_, .3, .8, n); p.grid(b, 'o.....', BDS, 1, .5, 0, .85, n)
    for i, b in enumerate((0, 21, 44, 95, 140, 190, 236, 290, 330)): p.hit(b, BOW[i % len(BOW)], .2, (-1) ** i * .6, .8, None, .8)
    p.hit(0, GONGP, .35, 0, .8); wave(0, ['Am'] * 4 + ['F'] * 2 + ['Am'] * 2, .4); tr.mel(24, 'E5:24', .3); heart(24, 4, .2)
    f1 = 'E5:5 D5:1 | E5:6 | C5:3 B4:3 | A4:6 | F5:4 E5:2 | D5:3 A4:3 | B4:3 D5:3 | G#4:6'; o1 = 'r:3 E5:3 | A4:3 G4:1.5 A4:1.5 | B4:3 C5:3 | A4:6 | r:3 F5:3 | A4:3 B4:1.5 C5:1.5 | D5:3 B4:3 | E5:6'
    wave(48, A, .5); heart(48, 8); p['fl'].mel(48, f1, .62, 1.05); [tr.add(48 + i * 6, 6.3, HI[k], .28) for i, k in enumerate(A)]; wave(96, A, .5, True); heart(96, 8); p['ob'].mel(96, o1, .6, 1.03); p['fl'].mel(96, 'E5:6 r:6 E5:6 r:6 A5:6 r:6 G#5:6 B5:6', .4, 1.05); u.mel(96, '[A2,E3]:12 [F2,C3]:12 [D3,A3]:12 [E3,B3]:12', .5)
    c1 = 'A3:3 E3:3 | G3:3 C4:3 | D4:2 C4:2 Bb3:2 | A3:6 | F3:3 A3:3 | B3:2 D4:2 G3:2 | G#3:3 B3:3 | A3:6'
    wave(144, B, .48); heart(144, 8, .34); p['vc'].mel(144, c1, .62, 1.05); p['cl'].mel(144, c1, .42, 1.04, 12); [ct.add(144 + i * 6, 6.3, N(HI[k]) - 24, .3) for i, k in enumerate(B)]; p.hit(143, BTREE[0], .15, -.4); wave(192, B, .5, True); heart(192, 8, .34); p['hn'].mel(192, c1, .42, 1.05); p['vln'].mel(192, 'E5:6 E5:3 G5:3 F5:6 E5:6 F5:3 A5:3 G5:6 F5:3 D5:3 E5:6', .4, 1.05); u.mel(192, '[A2,E3]:6 [C3,G3]:6 [Bb2,F3]:6 [F2,C3]:6 [D3,A3]:6 [G2,D3]:6 [E3,B3]:6 [A2,E3]:6', .55); g.mel(195, 'B5:9 E6:12 C6:12 A5:12', .4)
    wave(240, A, .5, True); heart(240, 8); p['fl'].mel(240, f1, .62, 1.05); p['ob'].mel(240, 'r:3 A4:3 | C5:3 B4:3 | A4:3 E4:3 | F4:6 | A4:4 C5:2 | F4:3 E4:3 | G#4:3 F4:3 | E4:6', .48, 1.04); [tr.add(240 + i * 6, 6.3, HI[k], .3) for i, k in enumerate(A)]; p.hit(239, BTREE[1], .14, .4); p.hit(264, GONGP, .25, .3, .75)
    wave(288, ['Am', 'C', 'Bb', 'F', 'Dm', 'E', 'Am', 'Am'], .42); heart(288, 6, .22); u.mel(288, '[A2,E3]:12 [Bb2,F3]:12 [D3,A3]:6 [E3,B3]:6 [A2,E3]:12', .5); p['cl'].mel(288, 'E4:3 A3:3 | G3:2 A3:2 B3:2 | C4:6 | A3:6 | F4:3 A3:3 | B3:3 G#3:3 | A3:12', .5, 1.05)
    m.mel(336, 'A2:1 E3:1 B3:1 C4:1 B3:1 E3:1 A2:1 E3:1 B3:1 C4:1 E4:1 B4:6', .32, 2.2); g.mel(342, 'E5:12 A5:12', .4); p['cb'].mel(336, 'A1:20', .32); p.hit(350, WIND, .12, .4, .8)
    return p.render(H, .4, -18.5, (HighShelfFilter(4500, -1.5), LowShelfFilter(120, 1.2)), 'priliv_klid')

def priliv_boj():
    p = orch(Piece(124, 224, 5), hn=1.2, ob=1.7, cl=1.5, vln=1.25, fl=1.3, mar=.8); H = hall(2.6, .3, .02, 11); lo = p.track('lo', 'vcsp', .75, .35, .12, 0, 0, .3); lc = p.track('lc', 'cbsp', .9, .45, .14, 0, 0, .25); tr = p.track('tr', 'vlntr', .85, -.35, .4, .12, .05, .45); hs = p.track('hs', 'vlnsp', .8, -.35, .1, 0, 0, .38); vs = p.track('vs', 'vlasp', .75, .1, .1, 0, 0, .35); u = p.track('hloubka', choir('o', 7, .2), 1.15, 0, .4, 0, .06, .55); ts = p.track('ts', 'tbnst', .8, .3, .15, 0, 0, .42); tm = p.track('timp', 'timp', .75, .05, .6, 0, 0, .45)
    def drums(b, n, lvl=2):
        p.grid(b, 'X..x..x.|X..x.x..', BD, .5, 1.0, 0, .9, n // 2); p.grid(b, 'x.oxx.oxx.oxx.xo', TUM, .25, .5, .4, .92, n)
        if lvl > 1: p.grid(b, 'o.xo.xo.o.xo.xxo', CON, .25, .4, -.4, 1, n); p.grid(b, 'x..x..x.', LOGL, .5, .5, .55, .85, n)
        if lvl > 2: p.grid(b, '..x...x...x..xxo', QUI, .25, .4, -.6, 1.05, n); p.grid(b, 'x...x...', TMB, .5, .14, .1, 1, n)
    def ost(b, roots, v=.68):
        for i, r in enumerate(roots):
            r = N(r); q = (0, 0, 0, 1, 0, 0, -2, 0) if i % 2 == 0 else (0, 0, 0, 1, 4, 1, 0, -2)
            for k, x in enumerate(q): a = v * (1 if k in (0, 3, 6) else .7); lo.add(b + i * 4 + k * .5, .32, r + 12 + x, a); lc.add(b + i * 4 + k * .5, .32, r + x if r + x >= 28 else r + x + 12, a)
    drums(0, 4, 1); p.hit(0, GONG, .45, 0, .85); p.hit(10, BOW[2], .3, .5, .7); swell(p, 16, g=.65, path=SWELLM); u.mel(8, '[A2,E3]:8', .5)
    A = ['A1'] * 4 + ['Bb1'] * 2 + ['A1'] * 2; ost(16, A); drums(16, 8)
    pads(p, 16, 8, [['A2', 'E3', 'A3'], ['A2', 'E3', 'G3'], ['Bb2', 'F3', 'Bb3'], ['A2', 'E3', 'A3']], {'tbn': [0, 1], 'hn': 2, 'tuba': 0}, .62, .95)
    sn = 'A4:1 Bb4:.5 C#5:.5 D5:1 C#5:.5 Bb4:.5 | A4:3 r:1 | E5:1 F5:.5 E5:.5 D5:1 C#5:1 | D5:.5 C#5:.5 Bb4:1 A4:2 | F5:1.5 E5:.5 D5:1 F5:1 | D5:1 C#5:.5 Bb4:.5 D5:2 | C#5:1 Bb4:.5 A4:.5 G4:1 Bb4:1 | A4:4'
    ost(48, A); drums(48, 8); p['ob'].mel(48, sn, .78, 1.0); p['cl'].mel(48, sn, .6, 1.0); tr.mel(48, '[A4,E5]:16 [Bb4,F5]:8 [A4,E5]:8', .3)
    ost(80, ['D2', 'D2', 'A1', 'A1', 'G1', 'Bb1', 'A1', 'A1']); drums(80, 8, 3); p['hn'].mel(80, 'E4:3 F4:1 | D4:4 | A4:2 G4:1 F4:1 | E4:4 | G4:3 F4:1 | D4:2 Bb3:2 | C#4:2 E4:2 | A3:4', .82, 1.0); tr.mel(80, '[D5,F5,A5]:8 [C#5,E5,A5]:8 [Bb4,D5,G5]:4 [Bb4,D5,F5]:4 [A4,C#5,E5]:8', .5); u.mel(80, '[D3,A3]:8 [A2,E3]:8 [G2,D3]:4 [Bb2,F3]:4 [A2,E3]:8', .7)
    # pod hladinou: bubny a dřevo
    drums(112, 8, 3); mr = ['A3 E4 A4 Bb4 A4 E4 Bb3 C#4 D4 C#4 Bb3 A3 G3 A3 Bb3 A3'.split(), 'A3 E4 A4 C#5 Bb4 A4 G4 E4 F4 E4 D4 C#4 Bb3 C#4 A3 G3'.split()]; [p['mar'].mel(112 + i * 4, ' '.join(f'{x}:.25:{1 if k % 4 == 0 else .7}' for k, x in enumerate(mr[i % 2])), .72, 1.5) for i in range(8)]; lc.mel(112, 'A1:.4 r:3.6 ' * 8, .8); ts.mel(112, 'r:14 A2:.5 Bb2:.5 A2:1 ' * 2, .8); p['bsn'].mel(120, 'A2:4 Bb2:2 G2:2 A2:8 Bb2:4 A2:4', .6); [p.hit(112 + q, BOW[(q // 8) % 4], .28, .5 * (-1) ** (q // 8), .75) for q in (0, 8, 16, 24)]; swell(p, 144, g=.7)
    # lov
    B = ['A1', 'A1', 'Bb1', 'Bb1', 'D2', 'G1', 'Bb1', 'A1']; ost(144, B, .8); drums(144, 8, 3); T2 = 'E4:1.5 A3:.5 A3:2 | Bb3:1 C#4:1 D4:2 | F4:1.5 Bb3:.5 Bb3:2 | C#4:1 D4:1 F4:2 | A4:1.5 D4:.5 D4:2 | G4:1 F4:1 D4:2 | F4:1 E4:1 D4:1 C#4:1 | E4:4'; p['hn'].mel(144, T2, .92, 1.0); p['tbn'].mel(144, T2, .75, 1.0, -12); p['tpt'].mel(160, 'A4:1.5 D4:.5 D4:2 | G4:1 F4:1 D4:2 | F4:1 E4:1 D4:1 C#4:1 | E4:4', .6, 1.0, 12); p.hit(144, CRASH, .5)
    for i, r in enumerate(['A4', 'A4', 'Bb4', 'Bb4', 'A4', 'G4', 'Bb4', 'A4']): r = N(r); hs.mel(144 + i * 4, ' '.join(f'{r + q}:.25:{1 if k % 4 == 0 else .7}' for k, q in enumerate((0, 1, 4, 5, 7, 5, 4, 1) * 2)), .62); vs.mel(144 + i * 4, ' '.join(f'{r + q - 12}:.25:{1 if k % 4 == 0 else .7}' for k, q in enumerate((7, 5, 4, 1, 0, 1, 4, 5) * 2)), .56)
    u.mel(144, '[A2,E3,A3]:8 [Bb2,F3,Bb3]:8 [D3,A3]:4 [G2,D3]:4 [Bb2,F3]:4 [A2,E3]:4', .85)
    ost(176, A, .8); drums(176, 8, 3); p['ob'].mel(176, sn, .8, 1, 0); p['fl'].mel(176, sn, .7, 1, 12); p['vln'].mel(176, sn, .72, 1.02, 0); p['hn'].mel(176, 'A3:4 E4:4 A4:2 G4:2 E4:4 F4:4 D4:4 E4:4 A3:4', .7); p['tbn'].mel(176, '[A2,E3]:16 [Bb2,F3]:8 [A2,E3]:8', .6); p.hit(176, CRASHM, .5)
    for b in (208, 209.5, 211, 212): [ts.add(b, .35, x, .95) for x in ('A2', 'E3', 'A3')]; lc.add(b, .4, 'A1', .95); p.hit(b, BD[1], 1.0, 0, .85); p.hit(b, TUM[0], .6)
    p.hit(214, GONG, .6, 0, .8); [p[t].mel(214, n, .85) for t, n in (('tuba', 'A1:5'), ('tbn', '[A2,E3]:5'), ('hn', 'A3:5'), ('cb', 'A1:6'), ('vc', 'A2:6'))]; tm.mel(212, 'A2:.25 ' * 8 + 'A2:3', .7); u.mel(214, '[A2,E3,A3]:7', .7)
    return p.render(H, .32, -15.5, (LowShelfFilter(100, 1.5), PeakFilter(400, -1.5, .8)), 'priliv_boj')

def chor_klid():
    p = orch(Piece(76, 192, 7)); H = hall(4.8, .62, .034, 13); g = p.track('sklo', harmonica, .2, .35, .7, 0, 0, .7); g2 = p.track('sklo2', harmonica, .2, -.4, .7, 0, 0, .7); c = p.track('sbor', choir('a', 6, .04), .42, 0, .7, 0, .1, .7); u = p.track('sborou', choir('u', 6, .05), .5, 0, .8, 0, .1, .7); cp = p.track('cp', 'cbpz', .6, .3, .5, 0, 0, .3)
    CH = {'D': ['D2', 'D3', 'A3', 'F#4', 'A4', 'E5'], 'Bm': ['B1', 'B2', 'F#3', 'D4', 'A4', 'D5'], 'G': ['G1', 'G2', 'B3', 'D4', 'F#4', 'B4'], 'A': ['A1', 'A2', 'E3', 'C#4', 'E4', 'A4'], 'Em': ['E2', 'E3', 'G3', 'B3', 'D4', 'G4'], 'F#m': ['F#2', 'F#3', 'A3', 'C#4', 'E4', 'A4'], 'A7': ['A1', 'A2', 'E3', 'G3', 'C#4', 'E4']}
    HP = {k: [v[1], v[2], v[3], v[4], v[5], v[4], v[3], v[2]] for k, v in CH.items()}; LP = ['D', 'Bm', 'G', 'A']
    PH = ['A4:2 D5:1 E5:1 | F#5:3 E5:1 | D5:2 B4:2 | C#5:2 A4:2', 'F#5:1 E5:1 D5:2 | B4:2 D5:2 | G5:1 F#5:1 D5:2 | E5:3 C#5:1', 'A5:4 | B5:2 A5:2 | B5:1 A5:1 G5:2 | A5:3 E5:1', 'D5:1 F#5:1 A5:2 | F#5:2 B4:2 | D5:4 | C#5:1 D5:1 E5:2']
    def bed(b, l, org=.4, hv=.4, st=0):
        for i, k in enumerate(l):
            q = CH[k]; [p['organ'].add(b + i * 4, 4.1, x, org) for x in q[1:4]]; cp.add(b + i * 4, 2, q[0] if N(q[0]) >= 28 else q[1], .5); hv and p['harp'].mel(b + i * 4, ' '.join(f'{x}:.5' for x in HP[k]), hv, 2.4)
            if st: p['vc'].add(b + i * 4, 4.15, q[1], st); [p['vla'].add(b + i * 4, 4.15, x, st * .9) for x in q[2:4]]
    bed(0, LP, .36, 0); p['glock'].mel(0, 'A5:1.5 E6:1.5 F#6:1 | D6:1.5 F#6:1.5 B5:1 | G6:1.5 F#6:1.5 D6:1 | E6:1.5 C#6:1.5 A5:1', .34); p.hit(0, TRI[0], .1, .4); tbell(p, 0, 'D4', .22)
    v = [(p['fl'], .6, 0), (p['ob'], .52, 0), (p['cl'], .55, -12)]
    def canon(b, start, voices, amp=1.0):
        for i, (t, a, tr) in enumerate(voices):
            for k in range(4):
                if start + k - i >= 0: t.mel(b + k * 16, PH[(start + k - i) % 4], a * amp, 1.04, tr)
    # kánon po čtyřech taktech: každý další hlas opakuje předchozí
    for k in range(4): bed(16 + k * 16, LP, .38, .36 + .03 * k, .0 if k < 1 else .26)
    canon(16, 0, v); u.mel(32, '[D3,A3]:4 [D3,F#3]:4 [D3,G3]:4 [E3,A3]:4 ' * 3, .42, 1.03); p['glock'].mel(48, 'r:3 A6:1 r:3 F#6:1 r:3 D6:1 r:3 E6:1 ' * 2, .28)
    # střed: sbor
    M = ['Em', 'A', 'F#m', 'Bm', 'G', 'Em', 'A', 'A7']; bed(80, M, .42, .42, .36); c.mel(80, '[G3,B3,E4]:4 [A3,C#4,E4]:4 [A3,C#4,F#4]:4 [B3,D4,F#4]:4 [B3,D4,G4]:4 [B3,E4,G4]:4 [A3,E4,A4]:4 [G3,C#4,E4]:4', .62, 1.03); p['vln'].mel(80, 'B4:2 D5:2 | C#5:3 E5:1 | A5:2 G5:1 F#5:1 | F#5:2 B4:2 | D5:2 G5:2 | B5:2 A5:1 G5:1 | A5:3 E5:1 | G5:2 E5:1 C#5:1', .62, 1.04); p['hn'].mel(96, 'G3:4 E3:4 A3:4 A3:4', .36); swell(p, 112, g=.35); p.hit(79, BTREE[2], .14, .3)
    # kánon ve smyčcích a skle
    for k in range(4): bed(112 + k * 16, LP, .42 if k < 3 else .34, .42, .32)
    canon(112, 0, [(p['vln'], .56, 0), (p['fl'], .55, 0), (g, .8, 0)]); g2.mel(128, 'A5:4 F#5:4 G5:4 E5:4 ' * 3, .42, 1.05); c.mel(144, '[A3,D4,F#4]:4 [B3,D4,F#4]:4 [B3,D4,G4]:4 [A3,C#4,E4]:4', .5, 1.03); tbell(p, 112, 'D4', .24); tbell(p, 144, 'A4', .18); p['glock'].mel(144, 'F#6:.5 E6:.5 D6:1 A6:2 | B5:1 D6:1 F#6:2 | G6:.5 F#6:.5 D6:3 | E6:2 A6:2', .34)
    pads(p, 176, 16, [CH['D']], {'cb': 0, 'vc': 1, 'vla': [2, 3]}, .3); [p['organ'].add(176, 14, x, .36) for x in ('D3', 'A3', 'E4', 'F#4')]; g.mel(176, 'A5:4 F#5:4 E5:8', .5); p['harp'].mel(184, 'D3:.5 A3:.5 E4:.5 F#4:.5 A4:.5 E5:.5 F#5:.5 A5:4', .34, 3); u.mel(176, '[D3,A3]:14', .4)
    return p.render(H, .42, -18.5, (HighShelfFilter(6500, 1.5), PeakFilter(300, -1.5, .7)), 'chor_klid')

# ── fuga ──
MIN, MAJ = (0, 2, 3, 5, 7, 8, 10), (0, 2, 4, 5, 7, 9, 11)
def deg(key, sc, d): d -= 1; return N(key) + 12 * (d // 7) + sc[d % 7]
SUB = [(1, 1), (5, 1), (7, .5), (6, .5), (5, 1), (4, .5), (3, .5), (2, .5), (4, .5), (3, .25), (2, .25), (1, .25), (2, .25), (1, 1)]
CSU = [(1, .5), (2, .5), (3, .5), (4, .5), (5, .5), (4, .5), (3, .5), (2, .25), (1, .25), (6, .5), (5, .5), (4, .5), (2, .5), (1, 1), (1, .5), (0, .25), (-1, .25)]
BAS = [(1, 1), (3, 1), (5, 1), (1, 1), (4, 1), (5, 1), (1, 1), (1, 1)]
def chor_boj():
    p = orch(Piece(132, 212, 6), tpt=1.35, vln=1.2); H = hall(2.9, .55, .02, 17); S = {'vn': p.track('vn', 'vlnsp', .95, -.42, .13, 0, 0, .34), 'va': p.track('va', 'vlasp', .85, .12, .13, 0, 0, .33), 'ce': p.track('ce', 'vcsp', .64, .42, .14, 0, 0, .3), 'ba': p.track('ba', 'cbsp', .6, .5, .16, 0, 0, .26)}; F = p.track('var', 'organf', .52, 0, .16, 0, 0, .5); tm = p.track('timp', 'timp', .6, .05, .5, 0, 0, .42); c = p.track('sbor', choir('a', 6, .05), .92, 0, .35, 0, .06, .6); pz = p.track('pz', 'vcpz', .7, .3, .3, 0, 0, .35); tst = p.track('tst', 'tptst', .6, .12, .12, 0, 0, .42); hst = p.track('hst', 'hnst', .55, -.28, .13, 0, 0, .45); ts = p.track('ts', 'tbnst', .72, .32, .13, 0, 0, .42)
    def line(t, b, L, key, sc=MIN, v=.7, leg=.9, oc=0):
        T = t if isinstance(t, Track) else S.get(t) or p[t]
        for d, u in L: m = deg(key, sc, d) + 12 * oc; m += 1 if sc is MIN and d % 7 == 0 and L is CSU and u == .25 and 0 else 0; T.add(b, u * leg, m, v * (1 if b % 1 == 0 else .82)); b += u
    def sus(t, b, L, key, sc=MIN, v=.4, oc=0): line(p[t], b, L, key, sc, v, 1.02, oc)
    def org(b, chs, v=.55, d=2):
        for i, ch in enumerate(chs): [F.add(b + i * d, d * .94, x, v) for x in ch]
    b = 0; line('va', b, SUB, 'D4'); sus('vla', b, SUB, 'D4', MIN, .3)                                                                                       # 1. nástup
    b = 8; line('vn', b, SUB, 'A4'); sus('vln', b, SUB, 'A4', MIN, .3); line('va', b, CSU, 'A3', MIN, .6)
    b = 16; line('ce', b, SUB, 'D3', MIN, .78); sus('vc', b, SUB, 'D3', MIN, .36); line('vn', b, CSU, 'D5', MIN, .6); p['vla'].mel(b, 'F4:2 F4:1 A4:1 Bb4:1 A4:1 A4:2', .36)
    b = 24; line('ba', b, SUB, 'A1', MIN, .85); line(ts, b, SUB, 'A2', MIN, .6); line('ce', b, CSU, 'A3', MIN, .62); p['vln'].mel(b, 'E5:2 G5:1 E5:1 F5:1 E5:1 E5:2', .42); p['vla'].mel(b, 'C5:2 C5:1 A4:1 A4:1 G#4:1 A4:2', .36); p.grid(b, 'x...x...x...x.xx', BDS, .5, .6, 0, 1, 1)
    # sekvence po kvintách
    seq = [('A5 G5 F5 E5 F5 D5', 'D', 'D3 F3 A3'), ('D5 C5 Bb4 A4 Bb4 G4', 'G', 'Bb2 D3 G3'), ('G5 F5 E5 D5 E5 C5', 'C', 'C3 E3 G3'), ('C5 Bb4 A4 G4 A4 F4', 'F', 'A2 C3 F3'), ('F5 E5 D5 C5 D5 Bb4', 'Bb', 'Bb2 D3 F3'), ('Bb4 A4 G4 F4 G4 E4', 'E', 'G2 Bb2 E3'), ('E5 D5 C#5 B4 C#5 A4', 'A', 'A2 C#3 E3'), ('G5 F5 E5 D5 E5 C#5', 'A', 'G2 C#3 E3')]
    for i, (n, r, ch) in enumerate(seq):
        q = n.split(); bb = 32 + i * 2; S['vn'].mel(bb, f'{q[0]}:.25 {q[1]}:.25:.8 {q[2]}:.25:.8 {q[3]}:.25:.8 {q[4]}:.5 {q[5]}:.5', .72, .9); S['va'].mel(bb + 1, f'{N(q[0]) - 12}:.25 {N(q[1]) - 12}:.25:.8 {N(q[2]) - 12}:.25:.8 {N(q[3]) - 12}:.25:.8', .62, .9); lo = N(r + '2'); S['ce'].mel(bb, f'{lo}:.5 {lo + 12}:.5 {lo}:.5 {lo + 12}:.5', .7, .85); S['ba'].mel(bb, f'{lo if lo < 40 else lo - 12}:1 {lo if lo < 40 else lo - 12}:1', .7, .8); [p['hn'].add(bb, 1.95, N(x) + 12, .34 + i * .02) for x in ch.split()[1:]]
    p.grid(32, 'X...x...X...x.x.', BDS, .5, .7, 0, 1, 2); p.grid(32, '..x...x...x...x.', TMB, .5, .18, .3, 1, 2); swell(p, 48, g=.5, path=SWELLM)
    # F dur a C dur: světlo
    b = 48; line(tst, b, SUB, 'F4', MAJ, .8); sus('tpt', b, SUB, 'F4', MAJ, .4); line('vn', b, CSU, 'F5', MAJ, .62); line('ba', b, BAS, 'F1', MAJ, .8, .9, 0); line('ce', b, BAS, 'F2', MAJ, .7); org(b, [('F3', 'A3', 'C4'), ('F3', 'A3', 'C4'), ('F3', 'Bb3', 'D4'), ('F3', 'A3', 'C4')], .42); p.hit(b, CRASHM, .42)
    b = 56; line(hst, b, SUB, 'C4', MAJ, .9); sus('hn', b, SUB, 'C4', MAJ, .5); line('va', b, CSU, 'C5', MAJ, .62); S['vn'].mel(b, ' '.join(['C6:.25 G5:.25:.7 E5:.25:.7 G5:.25:.7'] * 4 + ['A5:.25 F5:.25:.7 C5:.25:.7 F5:.25:.7'] + ['G5:.25 D5:.25:.7 B4:.25:.7 D5:.25:.7'] + ['C6:.25 G5:.25:.7 E5:.25:.7 G5:.25:.7'] * 2), .56, .9); line('ba', b, BAS, 'C2', MAJ, .8); line('ce', b, BAS, 'C3', MAJ, .7); org(b, [('G3', 'C4', 'E4'), ('G3', 'C4', 'E4'), ('A3', 'C4', 'F4'), ('G3', 'C4', 'E4')], .42)
    # těsna nad prodlevou A
    b = 64
    for i, (t, k, oc) in enumerate((('ce', 5, -2), ('va', 1, 0), ('vn', 2, 0), ('va', 3, 0), ('vn', 4, 0), (tst, 5, 0), ('vn', 6, 0))): line(t, b + i * 2, [(d + k - 1, u) for d, u in SUB[:5]], 'D4', MIN, .6 + i * .045, .9, oc)
    tst.mel(b + 14, 'C#5:.5 E5:.5 G5:.5 E5:.5', .85)
    S['ba'].mel(b, 'A1:.5 A1:.5 ' * 16, .62, .8); tm.mel(b, 'A2:2 ' * 4 + 'A2:1 ' * 4 + 'A2:.25 ' * 16, .55); [p['tbn'].add(b + i * 4, 3.9, x, .35 + i * .08) for i, x in enumerate(('A2', 'Bb2', 'C#3', 'E3'))]; [F.add(b + 8, 7.8, x, .4) for x in ('A2', 'E3', 'A3')]; swell(p, 80, g=.7)
    # tutti
    b = 80; line('vn', b, SUB, 'D5', MIN, .85); line(tst, b, SUB, 'D5', MIN, .8); sus('vln', b, SUB, 'D5', MIN, .62); line('va', b, CSU, 'D4', MIN, .72); line('ce', b, CSU, 'D3', MIN, .7); line('ba', b, BAS, 'D2', MIN, .9); org(b, [('D3', 'F3', 'A3', 'D4'), ('F3', 'A3', 'C4', 'F4'), ('G3', 'Bb3', 'D4', 'G4'), ('A3', 'D4', 'F4', 'A4')], .72); p.hit(b, CRASH, .55); p.hit(b, BD[0], .9); p.grid(b, 'X...X...X...X.X.', BD, .5, .8, 0, 1, 2); p.grid(b, '..x...x...x..xx.', SN, .5, .32, -.1, 1, 2, .4); tm.mel(b, 'D3:1 r:1 A2:1 D3:1 G2:1 A2:1 D3:1 D3:1', .7); c.mel(b, '[D3,A3,D4]:4 [D3,Bb3,D4]:2 [D3,A3,F4]:2', .7)
    b = 88; line('vn', b, SUB, 'G4', MIN, .85, .9, 1); line(hst, b, SUB, 'G3', MIN, .9); line(tst, b, SUB, 'G4', MIN, .72); line('va', b, CSU, 'G4', MIN, .7); line('ce', b, BAS, 'G2', MIN, .8); line('ba', b, BAS, 'G1', MIN, .9); org(b, [('G3', 'Bb3', 'D4'), ('Bb3', 'D4', 'F4'), ('G3', 'C4', 'Eb4'), ('G3', 'Bb3', 'D4')], .66); c.mel(b, '[G3,Bb3,D4]:4 [G3,C4,Eb4]:2 [G3,Bb3,D4]:2', .7); tm.mel(b, 'G2:1 r:1 D3:1 G2:1 C3:1 D3:1 G2:2', .7)
    # tichý střed: pizzicato, zvonkohra, sbor
    b = 96; line(pz, b, SUB, 'A2', MIN, .66, 1.2); p['glock'].mel(b, 'A5:.5 B5:.5 C6:.5 D6:.5 E6:.5 D6:.5 C6:.5 B5:.25 A5:.25 F6:.5 E6:.5 D6:.5 B5:.5 A5:2', .42); c.mel(b, '[A3,C4,E4]:4 [A3,D4,F4]:1 [G#3,B3,E4]:1 [A3,C4,E4]:2', .5); p['cb'].mel(b, 'A1:4 D2:1 E2:1 A1:2', .35)
    b = 104; line(pz, b, CSU, 'A2', MIN, .6, 1.2); p['fl'].mel(b, 'A4:1 E5:1 G5:.5 F5:.5 E5:1 D5:.5 C5:.5 B4:.5 D5:.5 C5:.25 B4:.25 A4:.25 B4:.25 A4:1', .6, .98, 12); p['harp'].mel(b, 'A3:.5 C4:.5 E4:.5 A4:.5 ' * 2 + 'D4:.5 F4:.5 E4:.5 G#4:.5 A3:.5 C4:.5 E4:.5 A4:.5', .42, 2); c.mel(b, '[A3,C4,E4]:4 [A3,D4,F4]:1 [G#3,B3,E4]:1 [A3,C4,E4]:2', .46)
    b = 112; line('va', b, SUB, 'D4', MIN, .6); line('ce', b + 4, SUB, 'D3', MIN, .66); line('vn', b + 8, SUB, 'D5', MIN, .7); line('ba', b + 12, SUB, 'D2', MIN, .8); line('va', b + 12, CSU[:9], 'D4', MIN, .6); p['cb'].mel(b, 'D2:8 D2:8', .4); p.grid(b, 'o...o...o...o.o.x...x...x...xxxx', BDS, .5, .6, 0, 1, 1); tm.mel(b + 14, 'A2:.25 ' * 8, .55); swell(p, 128, g=.6)
    # závěr
    b = 128; line('vn', b, SUB, 'D5', MIN, .92); line('va', b, SUB, 'D4', MIN, .85); line(tst, b, SUB, 'D5', MIN, .85); line('ce', b, CSU, 'D3', MIN, .85); line(hst, b, CSU, 'D4', MIN, .7); line('ba', b, BAS, 'D2', MIN, .95); org(b, [('D2', 'D3', 'F3', 'A3', 'D4'), ('F2', 'F3', 'A3', 'C4', 'F4'), ('G2', 'G3', 'Bb3', 'D4', 'G4'), ('D2', 'A3', 'D4', 'F4', 'A4')], .8); c.mel(b, '[D3,A3,D4,F4]:4 [G3,Bb3,D4]:1 [A3,C#4,E4]:1 [A3,D4,F4]:2', .82); p.hit(b, CRASH, .55); p.grid(b, 'X...X...X...X.X.', BD, .5, .9, 0, 1, 2); p.grid(b, 'o.x.o.x.o.x.oxxx', SN, .5, .34, -.1, 1, 2, .4)
    b = 136; line('vn', b, SUB, 'Bb4', MAJ, .9); line(tst, b, SUB, 'Bb4', MAJ, .85); line('va', b, CSU, 'Bb3', MAJ, .8); line('ce', b, BAS, 'Bb2', MAJ, .85); line('ba', b, BAS, 'Bb1', MAJ, .95); sus('hn', b, SUB, 'Bb3', MAJ, .6); org(b, [('Bb2', 'D3', 'F3', 'Bb3', 'D4'), ('F3', 'Bb3', 'D4', 'F4'), ('G3', 'Bb3', 'Eb4', 'G4'), ('F3', 'Bb3', 'D4', 'F4')], .78); c.mel(b, '[D3,F3,Bb3]:4 [Eb3,G3,Bb3]:1 [F3,A3,C4]:1 [F3,Bb3,D4]:2', .8); p.hit(b, CRASHM, .45, .2)
    for i, (n, r, ch) in enumerate(seq):
        q = n.split(); bb = 144 + i * 2; S['vn'].mel(bb, f'{q[0]}:.25 {q[1]}:.25:.8 {q[2]}:.25:.8 {q[3]}:.25:.8 {q[4]}:.5 {q[5]}:.5', .86, .9); S['va'].mel(bb, f'{N(q[0]) - 12}:.25 {N(q[1]) - 12}:.25:.8 {N(q[2]) - 12}:.25:.8 {N(q[3]) - 12}:.25:.8 {N(q[4]) - 12}:.5 {N(q[5]) - 12}:.5', .78, .9); tst.mel(bb, f'{q[4]}:.5 r:.5 {q[5]}:.5 r:.5', .7); lo = N(r + '2'); lb = lo if lo < 40 else lo - 12; S['ce'].mel(bb, f'{lo}:.5 {lo + 12}:.5 {lo}:.5 {lo + 12}:.5', .82, .85); S['ba'].mel(bb, f'{lb}:.5 {lb}:.5 {lb}:.5 {lb}:.5', .85, .8); [F.add(bb, 1.9, x, .66) for x in [lo] + [N(z) + 12 for z in ch.split()]]; [p['hn'].add(bb, 1.95, N(x) + 12, .55) for x in ch.split()[1:]]
    p.grid(144, 'X..xX..xX..xX.xx', BD, .5, .85, 0, 1, 2); p.grid(144, 'o.xoo.xoo.xoo.xx', SN, .5, .34, -.1, 1, 2, .4); swell(p, 160, g=.7)
    # D dur: hlavní téma v žestích nad běžícím protihlasem
    b = 160; TM = 'D4:1.5 A4:.5 A4:2 | C#5:1 B4:1 A4:2 | G4:1.5 D5:.5 D5:2 | E5:1 D5:1 C#5:2 | F#5:1.5 D5:.5 B4:2 | G5:1 F#5:1 E5:1 D5:1 | E5:2 A4:1 C#5:1 | D5:4'; p['hn'].mel(b, TM, .9, 1.0); p['tpt'].mel(b, TM, .7, 1.0); p['tbn'].mel(b, 'D3:4 F#3:4 G3:4 A3:4 B2:4 G2:4 A2:4 D3:4', .66); ch = [('D', 'D5 F#5 A5'), ('D', 'F#5 A5 D6'), ('G', 'D5 G5 B5'), ('A', 'E5 A5 C#6'), ('B', 'D5 F#5 B5'), ('G', 'D5 G5 B5'), ('A', 'E5 A5 C#6'), ('D', 'F#5 A5 D6')]
    for i, (r, q) in enumerate(ch): q = q.split(); S['vn'].mel(b + i * 4, ' '.join([f'{q[2]}:.25 {q[1]}:.25:.7 {q[0]}:.25:.7 {q[1]}:.25:.7'] * 4), .72, .9); S['va'].mel(b + i * 4, ' '.join([f'{N(q[0]) - 12}:.25 {N(q[1]) - 12}:.25:.7 {N(q[2]) - 12}:.25:.7 {N(q[1]) - 12}:.25:.7'] * 4), .66, .9); lo = N(r + '2'); lo = lo if lo < 46 else lo - 12; S['ce'].mel(b + i * 4, f'{lo}:.5 {lo + 12}:.5 ' * 4, .75, .85); lb = lo if lo < 40 else lo - 12; S['ba'].mel(b + i * 4, f'{lb}:1 ' * 4, .85, .85); [F.add(b + i * 4, 3.9, x, .72) for x in [lo] + [N(z) - 12 for z in q]]
    c.mel(b, '[A3,D4,F#4]:8 [B3,D4,G4]:4 [A3,C#4,E4]:4 [B3,D4,F#4]:4 [B3,D4,G4]:4 [A3,C#4,E4]:4 [A3,D4,F#4]:4', .85); p.hit(b, CRASH, .6); p.hit(b + 16, CRASHM, .5); p.grid(b, 'X...x...X...x.x.', BD, .5, .85, 0, 1, 4); tbell(p, b, 'D4', .5); tbell(p, b + 8, 'D4', .4); tbell(p, b + 16, 'D4', .45); tbell(p, b + 28, 'D4', .5); tm.mel(b, 'D3:4 r:4 G2:4 A2:4 B2:4 G2:4 ' + 'A2:.25 ' * 16 + 'D3:2', .66)
    b = 192
    for q in (0, 1.5, 3, 4): [t.add(b + q, .4, m, .95) for t, m in ((tst, 'A5'), (tst, 'F#5'), (hst, 'D4'), (hst, 'A4'), (ts, 'D3'), (ts, 'A3'), (S['vn'], 'D6'), (S['va'], 'A4'), (S['ce'], 'D2'), (S['ba'], 'D2'))]; [F.add(b + q, .4, m, .8) for m in ('D2', 'D3', 'F#3', 'A3', 'D4')]; p.hit(b + q, BD[1], 1)
    b = 198; [F.add(b, 6, m, .8) for m in ('D2', 'A2', 'D3', 'F#3', 'A3', 'D4', 'F#4')]; c.mel(b, '[D3,A3,D4,F#4,A4]:6', .9); [p[t].mel(b, n, .85) for t, n in (('vln', '[D5,F#5]:6'), ('vla', '[A4,D4]:6'), ('vc', 'D3:6'), ('cb', 'D2:6'), ('hn', '[D4,A3]:6'), ('tpt', 'F#5:6'), ('tbn', '[D3,A2]:6'), ('tuba', 'D2:6'))]; p.hit(b, CRASH, .6); p.hit(b, GONG, .4); tbell(p, b, 'D4', .6); tm.mel(b - 1, 'A2:.25 ' * 4 + 'D3:4', .75)
    return p.render(H, .33, -15.5, (PeakFilter(330, -1.5, .8), HighShelfFilter(6500, 1.2)), 'chor_boj')

def vitezstvi():
    p = orch(Piece(92, 20, 5)); H = hall(2.8, .55); c = p.track('sbor', choir('a', 6), .55, 0, .5, 0, .06, .6); tm = p.track('timp', 'timp', .8, 0, .6, 0, 0, .45); swell(p, 2, g=.6, path=SWELLM); tm.mel(0, 'A2:.25 ' * 8 + 'D3:2 r:2 G2:2 A2:2 D3:4', .7); T_ = 'r:2 D4:1.5 A4:.5 A4:2 | C#5:1 B4:1 A4:2 | D5:6'
    p['hn'].mel(0, T_, .92); p['tpt'].mel(0, T_, .74); p['vln'].mel(0, T_, .8, 1.03, 12); pads(p, 2, 4, [['D2', 'D3', 'A3', 'F#4', 'A4'], ['A1', 'A2', 'E3', 'C#4', 'E4']], {'tuba': 0, 'tbn': [1, 2], 'cb': 0, 'vc': [1, 2], 'vla': [3, 4]}, .8); pads(p, 10, 7, [['D2', 'D3', 'A3', 'F#4', 'A4', 'D5']], {'tuba': 0, 'tbn': [1, 2], 'cb': 0, 'vc': [1, 2], 'vla': [3, 4]}, .85); c.mel(2, '[D3,A3,D4,F#4]:4 [E3,A3,C#4,E4]:4 [D3,A3,D4,F#4]:7', .85); p.hit(2, CRASH, .6); p.hit(10, CRASH, .6); p.hit(2, BD[0], .9); p.hit(10, BD[0], .9); tbell(p, 10, 'D4', .5); p['harp'].mel(9, 'D3:.125 F#3:.125 A3:.125 D4:.125 F#4:.125 A4:.125 D5:.125 F#5:.125 A5:.25 D6:.25 F#6:.25 A6:3', .7, 6); p['glock'].mel(10, 'D6:1 F#6:1 A6:1 D7:3', .5)
    return p.render(H, .34, -15.5, (), 'vitezstvi')
def porazka():
    p = orch(Piece(60, 16, 6)); H = hall(4.0, .3); u = p.track('sbor', choir('o', 7, .1), .6, 0, .8, 0, .1, .6); p.hit(0, GONGP, .5, 0, .8); tbell(p, 0, 'D4', .4); tbell(p, 4, 'D4', .34); tbell(p, 8, 'D4', .28); p['vc'].mel(0, 'D3:1.5 A3:.5 A3:2 | C4:1 Bb3:1 A3:1 F3:1 | E3:2 D3:5', .74, 1.05); p['cb'].mel(0, 'D2:4 Bb1:3 G1:1 A1:2 D2:6', .55); p['vla'].mel(0, '[F3,A3]:4 [F3,D4]:3 [G3,Bb3]:1 [E3,G3]:1 [E3,C#4]:1 [F3,A3]:6', .45, 1.03); p['bsn'].mel(8, 'E3:2 D3:5', .5); u.mel(0, '[D3,A3]:4 [D3,Bb3]:4 [E3,A3]:2 [D3,A3]:6', .6); p.hit(10, BDS[0], .7)
    return p.render(H, .4, -17, (HighShelfFilter(4000, -2),), 'porazka')
ALL = dict(menu=menu, hut_klid=hut_klid, hut_boj=hut_boj, priliv_klid=priliv_klid, priliv_boj=priliv_boj, chor_klid=chor_klid, chor_boj=chor_boj, vitezstvi=vitezstvi, porazka=porazka)
if __name__ == '__main__':
    out = '../../out/hudba'; os.makedirs(out, exist_ok=True)
    for k in (sys.argv[1:] or ALL): x = ALL[k](); sf.write(f'{out}/{k}.wav', x.astype(np.float32), SR, subtype='PCM_16')
