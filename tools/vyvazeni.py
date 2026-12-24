# Vloží naměřené tabulky do docs/VYVAZENI.md (mezi značky <!-- tab:… --> a <!-- /tab -->).
#   node tools/rane.mjs --json docs/mereni/rane.json
#   node tools/orakulum.mjs vse --kol 4 --json docs/mereni/orakulum.json --zapis out/orakulum.jsonl   (asi 40 minut)
#   node tools/vyzkum.mjs 900 1 > out/vyzkum_1.jsonl   (a druhé vlákno se semínkem 2), pak --vysledek … --json docs/mereni/vyzkum.json
#   node tools/smesi.mjs --model out/orakulum.jsonl out/smesi_*.jsonl --zapis   (tabulka, podle které nakupuje soupeř)
#   node tools/otevreni.mjs hraz,zebra,acheron,kotel 1 > docs/mereni/partie_1.jsonl   (a totéž pro zrcadlo,lethe,lambda)
#   node tools/souboje.mjs zaklad hraz,lethe 1 --styl vyrovnany > docs/mereni/souboje_1.jsonl   (a totéž pro zebra,zrcadlo; úrovně: uroven:3-2 kotel)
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
JEDNOTKY = dict(re.findall(r"^  (\w+): \{\n(?:    .*\n)*?    name: '([^']+)'", (KOREN / 'src/data/units.js').read_text(), re.M))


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


def vojsko(m):
    return ', '.join(f'{JEDNOTKY[t]} {round(100 * q)}' for t, q in sorted(m.items(), key=lambda q: -q[1]))


def orakulum():
    d = json.loads((MER / 'orakulum.json').read_text())
    r, t = [], ''
    for jm, faze in (('stredni', 'střední'), ('pozdni', 'pozdní')):
        for a, b in DVOJICE:
            q = d[f'{a}-{b} {jm}']
            r.append([f'{J[a]} – {J[b]}', faze, f"**{cislo(q['v'])}**", f"{len(q['A'])} × {len(q['B'])}"])
    for jm, faze in (('stredni', 'střední'), ('pozdni', 'pozdní')):
        for a, b in DVOJICE:
            q = d[f'{a}-{b} {jm}']
            M, l = q['M'], []
            for i in sorted(range(len(q['A'])), key=lambda i: -q['x'][i]):
                if q['x'][i] >= 0.08:
                    j = min(range(len(q['B'])), key=lambda j: M[i][j])
                    l.append([J[a], vojsko(q['A'][i]), vojsko(q['B'][j]), cislo(-M[i][j])])
            for j in sorted(range(len(q['B'])), key=lambda j: -q['y'][j]):
                if q['y'][j] >= 0.08:
                    i = max(range(len(q['A'])), key=lambda i: M[i][j])
                    l.append([J[b], vojsko(q['B'][j]), vojsko(q['A'][i]), cislo(M[i][j])])
            t += f'\n\n**{J[a]} a {J[b]}, {faze} fáze**\n\n' + tabulka(['Kdo', 'Silné vojsko', 'Co na něj platí', 'O kolik'], l)
    return tabulka(['Dvojice', 'Fáze', 'Rovnováha', 'Vojsk v tabulce'], r) + t


def vyzkum():
    d = json.loads((MER / 'vyzkum.json').read_text())
    r = []
    for f in J:
        a, b = [g for g in J if g != f]
        for q in d[f][:6]:
            r.append([J[f], q['jmeno'], q['cena'], f"{J[a]} {cislo(q[a])}, {J[b]} {cislo(q[b])}"])
    return tabulka(['Národ', 'Výzkum', 'Cena', 'O kolik posune bitvu'], r)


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
        # soupeř si vybírá vyrovnané otevření v polovině partií, rychlý útok a hospodářské ve čtvrtině
        vaz = {'vyrovnany': 0.5, 'spech': 0.25, 'hospodar': 0.25}
        ve_hre = 0
        for sa in STYL:
            for sb in STYL:
                H = [q for q in Q if (q['sa'], q['sb']) == (sa, sb)]
                ve_hre += vaz[sa] * vaz[sb] * (sum(q['vitez'] == a for q in H) + 1) / (len(H) + 2)
        r.append([f'{J[a]} – {J[b]}', f'{k} : {len(Q) - k}', f'{100 * k / len(Q):.0f} %', wilson(k, len(Q)), f'{100 * ve_hre:.0f} %'])
    t = tabulka(['Dvojice', 'Výhry', 'Podíl prvního', '95% interval', 'Podíl podle četnosti otevření'], r) + '\n\n'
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


def souboje():
    P = [json.loads(l) for f in sorted(glob.glob(str(MER / 'souboje_[0-9]*.jsonl'))) for l in open(f)]
    urovne = ['Rekrut', 'Důstojník', 'Velitel', 'Stratég']
    podil = lambda Q: f"{sum(q['vyhra'] == 1 for q in Q)} z {len(Q)}" if Q else '–'
    t = ''
    for druh in dict.fromkeys(q['druh'] for q in P):
        Q = [q for q in P if q['druh'] == druh and q['vyhra'] is not None]
        x, y = (druh.split(':')[1].split('-') + ['', ''])[:2] if ':' in druh else ('', '')
        jm = 'jen základní jednotky bez výzkumu proti normální hře' if druh == 'zaklad' else f'{urovne[int(x)]} proti úrovni {urovne[int(y)]}'
        T = sorted(q['t'] for q in P if q['druh'] == druh)
        t += f"**Výhry první strany: {jm}** ({', '.join(MAPA[m] for m in MAPA if any(q['map'] == m for q in Q))})\n\n"
        t += tabulka(['První strana', *[f'proti {J[b]}' for b in J]], [[J[a], *[podil([q for q in Q if (q['a'], q['b']) == (a, b)]) for b in J]] for a in J])
        useky = [('do 9 minut', 0, 540), ('9 až 11', 540, 660), ('11 až 15', 660, 900), ('nad 15', 900, 1e9)]
        t += '\n\n' + tabulka(['Partie skončila', *[u[0] for u in useky], 'celkem', 'obvyklá délka'],
                              [['výhry první strany', *[podil([q for q in Q if u[1] <= q['t'] < u[2]]) for u in useky], podil(Q), f'{T[len(T) // 2] / 60:.0f} minut']]) + '\n\n'
    return t.strip()


s = DOK.read_text()
for jm, fn in (('rane', rane), ('orakulum', orakulum), ('vyzkum', vyzkum), ('partie', partie), ('souboje', souboje)):
    s, n = re.subn(rf'(<!-- tab:{jm} -->\n).*?(<!-- /tab -->)', lambda m: m[1] + '\n' + fn() + '\n\n' + m[2], s, flags=re.S)
    assert n == 1, jm
DOK.write_text(s)
print('docs/VYVAZENI.md má nové tabulky')
