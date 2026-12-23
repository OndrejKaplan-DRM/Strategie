#!/usr/bin/env python3
"""Složí úkol pro namluvení z replik (vypis.mjs) a režie (rezie.py).

    python3 tools/hlasy/davka.py [--jen role,role] [--cesky] [--id a,b,c] [--semeno 7] > zvuky/hlasy/ukol.json

Jedna nahrávka = všechny hlášky jedné role za sebou: hlas drží charakter a krátká slova mají kontext. Rozstříhá je strih.py
podle časů znaků. --id udělá jen vybrané repliky (opravy), --cesky překlady jednotek Benthosu a Plutonu.
"""
import argparse, json, re, subprocess, sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import rezie as R

REPO = Path(__file__).resolve().parents[2]
KRIK = re.compile('shout|loud|growl|fierce|thunder|alarmed|sharp, sudden|aggressive')


def repliky():
    return json.loads(subprocess.run(['node', str(REPO / 'tools/hlasy/vypis.mjs')], capture_output=True, check=True, cwd=REPO).stdout)


def mluvene(s, jazyk):
    for a, b in {'cs': R.VYSLOVNOST_CS, 'la': R.VYSLOVNOST_LA}.get(jazyk, []):
        s = s.replace(a, b)
    return s


def pokyn(r):
    """Nálada repliky podle režie."""
    if r['narod'] == 'tazeni':
        return R.TAZENI[r['id']]
    if r['role'].startswith('por_'):
        n = ''
        for d, t in R.PORADCE:
            n = t or n
            if d == r['druh']:
                return n
        raise KeyError(r['id'])
    return R.OBSAZENI[r['role']][2][r['druh']]


def poradi(r):
    if r['narod'] == 'tazeni':
        return r['id']
    if r['role'].startswith('por_'):
        return [d for d, _ in R.PORADCE].index(r['druh'])
    return R.PORADI.index(r['druh']) * 100 + int(r['id'][-1])


def zapis(L, cesky=False):
    """Text pro model: odstavce, značka jen při změně nálady."""
    out, ted = [], None
    for r in L:
        s = r['cesky'] if cesky else r['text']
        j = 'cs' if cesky or r['narod'] in ('hut', 'tazeni') or r['role'].startswith('por_') else {'priliv': 'la', 'chor': 'en'}[r['narod']]
        s, p = mluvene(s, j), pokyn(r)
        if KRIK.search(p) and 'quiet' not in p and s.endswith('.') and not s.endswith('..'):
            s = s[:-1] + '!'  # vykřičník pomáhá modelu křičet, titulek zůstává
        if '|' in p:
            a, b = p.split('|')
            i = s.index(R.ZLOM[r['id']])
            s = f'{s[:i]}[{b}] {s[i:]}'
            ted, p = b, a
            out.append(f'[{p}] {s}')
            continue
        out.append(s if p == ted else f'[{p}] {s}')
        ted = p
    return '\n\n'.join(out)


def ukol(jen=None, cesky=False, ids=None, semeno=7, jmeno='davka', strop=9000):
    skup = {}
    for r in repliky():
        if ids and r['id'] not in ids or jen and r['role'] not in jen:
            continue
        if cesky and not r.get('cesky'):
            continue
        k = f"{r['id'][:2]}_{r['role']}" if r['narod'] == 'tazeni' and r['role'] != 'vypravec' else r['role']
        skup.setdefault(k, []).append(r)
    N = []
    for k, L in skup.items():
        L.sort(key=poradi)
        role = L[0]['role']
        if L[0]['narod'] == 'tazeni' and role == 'hejno':
            role = 'hejno_cs'
        q = {'id': k + ('_cs' if cesky else ''), 'hlas': R.OBSAZENI[role][0], 'text': zapis(L, cesky), 'radky': [r['id'] for r in L], 'semeno': semeno}
        j = 'cs' if cesky or L[0]['narod'] in ('hut', 'tazeni') or role.startswith('por_') else {'chor': 'en'}.get(L[0]['narod'])
        if j:
            q['jazyk'] = j
        N.append(q)
    return {'id': jmeno, 'kroky': [{'druh': 'namluvit', 'jmeno': jmeno, 'strop': strop, 'repliky': N}]}


if __name__ == '__main__':
    a = argparse.ArgumentParser()
    a.add_argument('--jen'); a.add_argument('--id'); a.add_argument('--cesky', action='store_true')
    a.add_argument('--semeno', type=int, default=7); a.add_argument('--jmeno', default='davka'); a.add_argument('--strop', type=int, default=9000)
    a = a.parse_args()
    U = ukol(a.jen and a.jen.split(','), a.cesky, a.id and set(a.id.split(',')), a.semeno, a.jmeno, a.strop)
    print(json.dumps(U, ensure_ascii=False, indent=2))
    n = sum(len(q['text']) for q in U['kroky'][0]['repliky'])
    print(f"{len(U['kroky'][0]['repliky'])} nahrávek, {n} znaků", file=sys.stderr)
