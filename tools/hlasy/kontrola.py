#!/usr/bin/env python3
"""Rozstříhá nahrávky na repliky a každou ověří přepisem. python3 -I tools/hlasy/kontrola.py <složka nahrávek> [--bez-prepisu]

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


if __name__ == '__main__':
    main(sys.argv[1], '--bez-prepisu' not in sys.argv)
