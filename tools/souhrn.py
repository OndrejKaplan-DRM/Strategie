# Sečte série partií počítačů: python3 tools/souhrn.py [--md] out/serie_*.log
# U dvojic uvádí i 95% interval (Wilson): z padesáti partií se rozdíl pod 14 procentních bodů poznat nedá.
import collections, math, re, sys
JMENO = {'hut': 'Molot', 'priliv': 'Benthos', 'chor': 'Pluton', 'nikdo': 'nikdo'}
MAPA = {'hraz': 'Přehrada Sigma', 'zrcadlo': 'Solné zrcadlo', 'zebra': 'Ossarium', 'kotel': 'Kaldera'}
DVOJICE = [('hut', 'priliv'), ('priliv', 'chor'), ('chor', 'hut')]


def nacti(soubory):
    P, videl = [], set()
    for f in soubory:
        for l in open(f):
            m = re.match(r'(\w+) sem (\d+) (\w+)–(\w+)\s+vítěz (\w+)\s+(\d+):(\d+)', l)
            if m and m.group(1, 2, 3, 4) not in videl:
                videl.add(m.group(1, 2, 3, 4))
                P.append((m[1], m[3], m[4], m[5], int(m[6]) + int(m[7]) / 60))
    return P


def wilson(k, n, z=1.96):
    if not n: return 0, 0
    p, d = k / n, 1 + z * z / n
    s, r = p + z * z / 2 / n, z * math.sqrt(p * (1 - p) / n + z * z / 4 / n / n)
    return 100 * (s - r) / d, 100 * (s + r) / d


def main():
    md = '--md' in sys.argv
    P = nacti([a for a in sys.argv[1:] if not a.startswith('--')])
    T = sorted(p[4] for p in P)
    radky = []
    for a, b in DVOJICE:
        Q = [p for p in P if {p[1], p[2]} == {a, b}]
        ka, kb = sum(p[3] == a for p in Q), sum(p[3] == b for p in Q)
        lo, hi = wilson(ka, ka + kb)
        radky.append((JMENO[a], JMENO[b], ka, kb, len(Q) - ka - kb, 100 * ka / max(1, ka + kb), lo, hi))
    celkem = {f: (sum(p[3] == f for p in P), sum(f in p[1:3] for p in P)) for f in ('hut', 'priliv', 'chor')}
    mapy = {m: collections.Counter(p[3] for p in P if p[0] == m) for m in MAPA}
    prvni = sum(p[3] == p[1] for p in P)
    if md:
        print('| Dvojice | Výhry | Podíl prvního | 95% interval |\n| --- | --- | --- | --- |')
        for a, b, ka, kb, n, p, lo, hi in radky:
            print(f'| {a} – {b} | {ka} : {kb}{f" (nerozhodně {n})" if n else ""} | {p:.0f} % | {lo:.0f}–{hi:.0f} % |')
        print('\n| Národ | Výhry z partií | Podíl |\n| --- | --- | --- |')
        for f, (k, n) in celkem.items(): print(f'| {JMENO[f]} | {k} z {n} | {100 * k / max(1, n):.0f} % |')
        print('\n| Mapa | Molot | Benthos | Pluton |\n| --- | --- | --- | --- |')
        for m, c in mapy.items(): print(f'| {MAPA[m]} | {c["hut"]} | {c["priliv"]} | {c["chor"]} |')
        print()
    else:
        for r in radky: print('%-8s %-8s %3d : %-3d nerozhodně %d  %.0f %% (%.0f–%.0f)' % r)
        for f, (k, n) in celkem.items(): print(f'{JMENO[f]:8} {k} z {n} = {100 * k / max(1, n):.0f} %')
        for m, c in mapy.items(): print(f'{MAPA[m]:15}', dict((JMENO[k], v) for k, v in c.items()))
    print(f'Partií {len(P)}, délka obvykle {T[len(T) // 2]:.0f} min (od {T[0]:.0f} do {T[-1]:.0f}), první pozice vyhrála {100 * prvni / len(P):.0f} %.')


main()
