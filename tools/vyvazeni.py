# Vloží naměřené tabulky do docs/VYVAZENI.md (mezi značky <!-- tab:… --> a <!-- /tab -->).
#   node tools/rane.mjs --json docs/mereni/rane.json
#   node tools/vojska.mjs vse --json docs/mereni/vojska.json
#   node tools/smesi.mjs hut-priliv,priliv-chor,chor-hut 1500 1 > out/smesi_1.jsonl   (a druhé vlákno se semínkem 2)
#   node tools/smesi.mjs --model out/smesi_*.jsonl --json docs/mereni/smesi.json --zapis
#   node tools/otevreni.mjs hraz,zebra,acheron,kotel 1 > docs/mereni/partie_1.jsonl   (a totéž pro zrcadlo,lethe,lambda)
#   python3 tools/vyvazeni.py
import collections, glob, json, math, pathlib, re

KOREN = pathlib.Path(__file__).resolve().parent.parent
MER, DOK = KOREN / 'docs/mereni', KOREN / 'docs/VYVAZENI.md'
J = {'hut': 'Molot', 'priliv': 'Benthos', 'chor': 'Pluton'}
DVOJICE = [('hut', 'priliv'), ('priliv', 'chor'), ('chor', 'hut')]
MAPA = {'hraz': 'Přehrada Sigma', 'zrcadlo': 'Solné zrcadlo', 'zebra': 'Ossarium', 'kotel': 'Kaldera', 'acheron': 'Acheron',
        'lethe': 'Lethe', 'lambda': 'Relé Lambda'}
STYL = {'vyrovnany': 'vyrovnané', 'spech': 'rychlý útok', 'hospodar': 'hospodářské'}
PRVNI = {'hut': ('Kordit', 'Thermit'), 'priliv': ('Ocypode', 'Diadema'), 'chor': ('Paragon', 'Refractor')}
SLOZENI = {'hut': ['pěchota', 'obrněnci', 'dělostřelba', 'obři', 'vzduch', 'protiletadlo', 'směs'],
           'priliv': ['roj', 'krunýře', 'výstřely', 'obři', 'vzduch', 'směs'],
           'chor': ['úder', 'paprsky', 'pulsary', 'obři', 'vzduch', 'směs']}


def cislo(x):
    return ('+' if x >= 0.005 else '−' if x <= -0.005 else '') + f'{abs(x):.2f}'.replace('.', ',')


def tabulka(hlava, radky):
    return '\n'.join('| ' + ' | '.join(map(str, r)) + ' |' for r in [hlava, ['---'] * len(hlava), *radky])


def wilson(k, n, z=1.96):
    p, d = k / n, 1 + z * z / n
    s, r = p + z * z / 2 / n, z * math.sqrt(p * (1 - p) / n + z * z / 4 / n / n)
    return f'{100 * (s - r) / d:.0f}–{100 * (s + r) / d:.0f} %'


def rane():
    d = json.loads((MER / 'rane.json').read_text())
    t = tabulka(['Dvojice', 'Rovnováha', 'Průměr všech směsí'],
                [[f'{J[a]} – {J[b]}', f"**{cislo(d[f'{a}-{b}']['v'])}**", cislo(d[f'{a}-{b}']['prumer'])] for a, b in DVOJICE])
    dily = [0, 25, 50, 75, 100]
    for a, b in DVOJICE:
        t += f'\n\n**{J[a]} proti {J[b]}** (řádek: podíl jednotky {PRVNI[a][0]}, zbytek {PRVNI[a][1]}; sloupec: podíl {PRVNI[b][0]}, zbytek {PRVNI[b][1]})\n\n'
        t += tabulka([''] + [f'{q} %' for q in dily], [[f'{q} %'] + [cislo(v) for v in r] for q, r in zip(dily, d[f'{a}-{b}']['M'])])
    return t


def vojska():
    d = json.loads((MER / 'vojska.json').read_text())
    t = tabulka(['Dvojice', 'Rovnováha', 'Bez výzkumu', 'Půlka výzkumů', 'Všechny výzkumy'],
                [[f'{J[a]} – {J[b]}', f"**{cislo(d[f'{a}-{b}']['v'])}**", *map(cislo, d[f'{a}-{b}']['tech'])] for a, b in DVOJICE])
    for a, b in DVOJICE:
        t += f'\n\n**{J[a]} proti {J[b]}**\n\n'
        t += tabulka([f'{J[a]} ↓ {J[b]} →', *SLOZENI[b]],
                     [[n, *map(cislo, r)] for n, r in zip(SLOZENI[a], d[f'{a}-{b}']['M'])])
    return t


def smesi():
    d = json.loads((MER / 'smesi.json').read_text())
    r = [[f'{J[a]} – {J[b]}', q['jm'].replace('fáze', '').strip(' ,'), f"{round(100 * q['helium'])} %", f"**{cislo(q['v'])}**", q['a'], q['b']]
         for a, b in DVOJICE for q in d['dvojice'][f'{a}-{b}']['faze']]
    return (tabulka(['Dvojice', 'Fáze', 'Helia nejvýš', 'Rovnováha', 'Nejlepší vojsko prvního', 'Nejlepší vojsko druhého'], r)
            + f"\n\nBitev {d['bitev']}, model vysvětlí {min(round(100 * q['r2']) for q in d['dvojice'].values())} až "
            + f"{max(round(100 * q['r2']) for q in d['dvojice'].values())} % rozdílů mezi nimi.")


def partie():
    P = {}
    for f in sorted(glob.glob(str(MER / 'partie*.jsonl'))):
        for l in open(f):
            q = json.loads(l)
            P[tuple(q[k] for k in ('map', 's', 'a', 'b', 'sa', 'sb', 'obr'))] = q
    P = list(P.values())
    hotove = [q for q in P if q['vitez']]
    r = []
    for a, b in DVOJICE:
        Q = [q for q in hotove if (q['a'], q['b']) == (a, b)]
        k = sum(q['vitez'] == a for q in Q)
        r.append([f'{J[a]} – {J[b]}', f'{k} : {len(Q) - k}', f'{100 * k / len(Q):.0f} %', wilson(k, len(Q))])
    t = tabulka(['Dvojice', 'Výhry', 'Podíl prvního', '95% interval'], r) + '\n\n'
    r = []
    for f in J:
        Q = [q for q in hotove if f in (q['a'], q['b'])]
        st = []
        for s in STYL:
            H = [q for q in Q if q['sa' if q['a'] == f else 'sb'] == s]
            st.append(f"{100 * sum(q['vitez'] == f for q in H) / max(1, len(H)):.0f} %")
        r.append([J[f], f"{sum(q['vitez'] == f for q in Q)} z {len(Q)}", f"{100 * sum(q['vitez'] == f for q in Q) / len(Q):.0f} %", *st])
    t += tabulka(['Národ', 'Výhry', 'Podíl', *[f'otevření {s}' for s in STYL.values()]], r) + '\n\n'
    C = collections.defaultdict(collections.Counter)
    for q in hotove: C[q['map']][q['vitez']] += 1
    t += tabulka(['Mapa', *J.values()], [[MAPA[m], *(C[m][f] for f in J)] for m in MAPA if m in C])
    T = sorted(q['t'] for q in P)
    return t + f'\n\nPartií {len(P)}, z toho {len(P) - len(hotove)} bez vítěze do 40 minut. Obvyklá délka {T[len(T) // 2] / 60:.0f} minut.'


s = DOK.read_text()
for jm, fn in (('rane', rane), ('vojska', vojska), ('smesi', smesi), ('partie', partie)):
    s, n = re.subn(rf'(<!-- tab:{jm} -->\n).*?(<!-- /tab -->)', lambda m: m[1] + '\n' + fn() + '\n\n' + m[2], s, flags=re.S)
    assert n == 1, jm
DOK.write_text(s)
print('docs/VYVAZENI.md má nové tabulky')
