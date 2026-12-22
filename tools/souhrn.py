# Sečte výsledky sérií: python3 tools/souhrn.py out/g?.log
import re, sys, collections
W = collections.defaultdict(collections.Counter); T = []
for f in sys.argv[1:]:
    for l in open(f):
        m = re.match(r'(\w+) sem (\d+) (\w+)–(\w+)\s+vítěz (\w+)\s+(\d+):(\d+)', l)
        if m: W['–'.join(sorted([m[3], m[4]]))][m[5]] += 1; W['mapa ' + m[1]][m[5]] += 1; W['celkem'][m[5]] += 1; T.append(int(m[6]) + int(m[7]) / 60)
for k in sorted(W): print(k, dict(W[k]))
T.sort(); print('partií', len(T), 'medián', round(T[len(T) // 2], 1), 'min, od', round(T[0], 1), 'do', round(T[-1], 1))
