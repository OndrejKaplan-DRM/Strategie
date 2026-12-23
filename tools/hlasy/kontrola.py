#!/usr/bin/env python3
"""Rozstříhá nahrávky na repliky a každou ověří přepisem. python3 -I tools/hlasy/kontrola.py <složka nahrávek> [--bez-prepisu]
Druhý režim ověří, jestli je rozumět hotovým souborům hry i po efektech: kontrola.py --hra <vysledek.json> [--jen-spatne] [hlas_hut hlas_chor …]

S --bez-prepisu jen stříhá a dřívější výsledky přepisu nechá být (nahrávky z větve `hlasy`).

Výstup <složka>/cut/<id>.wav a <složka>/kontrola.json: {id: {s, f0, hnr, rms, shoda, slyseno, text}}.
Přepisuje se celá dávka najednou (časy slov rozdělí slova do replik), jinak by to trvalo hodinu.
"""
import json, sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import numpy as np, soundfile as sf
import strih, usi
from davka import repliky, mluvene

SR = 44100


def main(slozka, prepis=True):
    D = Path(slozka)
    (D / 'cut').mkdir(exist_ok=True)
    T = {r['id']: r for r in repliky()}
    vysl = json.loads((D / 'kontrola.json').read_text()) if (D / 'kontrola.json').exists() else {}
    for cj in sorted(D.glob('*_casy.json')):
        for davka, C in json.loads(cj.read_text()).items():
            cesky = davka.endswith('_cs')
            ids = [i + ('_cs' if cesky else '') for i in C['radky']]
            if prepis and all(i in vysl and 'shoda' in vysl[i] for i in ids):
                continue
            a = usi.zvuk(D / f'{davka}.mp3', SR)
            U = strih.useky('', C['alignment'])
            H, _ = strih.hranice(a, SR, U)
            assert len(H) == len(ids), davka
            r0 = T[C['radky'][0]]
            j = 'cs' if cesky or r0['narod'] in ('hut', 'tazeni') or r0['role'].startswith('por_') else {'priliv': 'la', 'chor': 'en'}[r0['narod']]
            slova = []
            if prepis:
                b = usi.zvuk(D / f'{davka}.mp3', 16000)
                _, S = usi.prepis(b, j, slova=True)
                slova = [(w.start, w.end, w.word) for s in S for w in (s.words or [])]
            for (z, k), i, u in zip(H, ids, U):
                p = D / 'cut' / f'{i}.wav'
                sf.write(p, a[int(z * SR):int(k * SR)], SR)
                if not prepis and i in vysl: continue  # jen střih; co v nahrávce zazní, je ověřené z dřívějška
                m = usi.mereni(p)
                r = T[i[:-3] if cesky else i]
                m['text'] = r['cesky'] if cesky else r['text']
                if prepis:
                    sl = ' '.join(w for s, e, w in slova if z - .15 <= (s + e) / 2 < k + .15).strip()
                    m['slyseno'], m['shoda'] = sl, round(usi.shoda(mluvene(m['text'], j), sl), 2)
                vysl[i] = m
            (D / 'kontrola.json').write_text(json.dumps(vysl, ensure_ascii=False, indent=0))
            sp = [i for i in ids if vysl[i].get('shoda', 1) < .8]
            print(f'{davka:16} {len(ids):2} replik, {len(a) / SR:5.1f} s, podezřelých {len(sp)}', *[f"\n     {i}: „{vysl[i]['text']}“ → „{vysl[i]['slyseno']}“ {vysl[i]['shoda']}" for i in sp], flush=True)


def hra(vystup, soubory, znovu=False):
    A = Path(__file__).resolve().parents[2] / 'assets/audio'
    TAB = json.loads((A / 'tabulka.json').read_text())
    T = {r['id']: r for r in repliky()}
    V = json.loads(Path(vystup).read_text()) if Path(vystup).exists() else {}
    for f in soubory or [k for k in TAB if k.startswith('hlas_')]:
        a = usi.zvuk(A / f'{f}.mp3', 16000)
        j = 'cs' if f.endswith('_cs') else {'hlas_priliv': 'la', 'hlas_chor': 'en'}.get(f, 'cs')
        # Whisper čte okna po 30 s: repliky se skládají za sebe po nejvýš 27 s, poradci Benthosu a Plutonu mluví česky
        okna = []
        for i, (t, d) in TAB[f].items():
            jz = 'cs' if i.startswith('por_') else j
            if znovu and V.get(f'{f}/{i}', {}).get('shoda', 0) >= .7: continue
            if not okna or okna[-1][0] != jz or t + d - okna[-1][1] > 27:
                okna.append([jz, t, t + d, []])
            okna[-1][2] = t + d; okna[-1][3].append((i, t, t + d))
        zle = []
        for jz, z, k, L in okna:
            z0 = max(0, z - .05)
            _, S = usi.prepis(a[int(z0 * 16000):int((k + .05) * 16000)], jz, slova=True)
            W = [(w.start + z0, w.end + z0, w.word) for s in S for w in (s.words or [])]
            for i, t, e in L:
                r = T[i]; text = r['cesky'] if f.endswith('_cs') else r['text']
                sl = ' '.join(w for s, q, w in W if t - .12 <= (s + q) / 2 < e + .12).strip()
                q = usi.shoda(mluvene(text, jz), sl)
                if q < .7:  # Whisper občas přeskočí kus okna nebo rozdělí slova jinam: podruhé jen tahle věta mezi tichem
                    n = np.zeros(8000, np.float32)
                    s2, _ = usi.prepis(np.concatenate([n, a[int(max(0, t - .02) * 16000):int((e + .02) * 16000)], n]), jz)
                    if usi.shoda(mluvene(text, jz), s2) > q: sl, q = s2, usi.shoda(mluvene(text, jz), s2)
                V[f'{f}/{i}'] = {'text': text, 'slyseno': sl, 'shoda': round(q, 2)}
                if q < .7: zle.append(i)
        Path(vystup).write_text(json.dumps(V, ensure_ascii=False, indent=0))
        n = [V[f'{f}/{i}']['shoda'] for i in TAB[f]]
        print(f'{f:16} {len(n)} replik, průměr {np.mean(n):.2f}, pod 0,7: {len(zle)}', *[f"\n     {i}: „{V[f'{f}/{i}']['text']}“ → „{V[f'{f}/{i}']['slyseno']}“ {V[f'{f}/{i}']['shoda']}" for i in zle], flush=True)


if __name__ == '__main__':
    if sys.argv[1] == '--hra':
        hra(sys.argv[2], [x for x in sys.argv[3:] if x[0] != '-'], '--jen-spatne' in sys.argv)
    else:
        main(sys.argv[1], '--bez-prepisu' not in sys.argv)
