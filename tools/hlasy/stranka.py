#!/usr/bin/env python3
"""Stránka na poslech hlasů: portréty, všechny repliky (soubory z assets/audio) a náhradní hlasy z obsazovacího kola.

    python3 tools/hlasy/stranka.py <složka> [--ukazky <složka s cut/k_<role>_<n>_<q>.wav>] [--nahravky <složka s cut/>]

Portréty bere ze <složka>/obr/<id>.webp (udělá je scénář test/scen/portrety.mjs). Výstup: index.html, audio/*.mp3, obr/*.webp.
"""
import argparse, json, shutil, subprocess, sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import numpy as np, soundfile as sf
import efekty, rezie as R
from davka import repliky, poradi
from sestav import POSTAVA

REPO, SR = Path(__file__).resolve().parents[2], 44100
NAHRADNI = json.loads((Path(__file__).parent / 'nahradni.json').read_text())  # {role: [[hlas, jméno]]} z obsazovacího kola
JEDNOTKY = json.loads(subprocess.run(['node', '-e', "import('./src/data/units.js').then(({UNITS})=>console.log(JSON.stringify(Object.values(UNITS).map(u=>[u.id,u.name,u.role]))))"], capture_output=True, check=True, cwd=REPO).stdout)
JM = {i: (n, p) for i, n, p in JEDNOTKY}
DALSI = {  # role: (jméno, čím je, národ, portrét)
    'por_hut': ('Centrála', 'Hlášení pro hráče Molotu', 'hut', 'pec'), 'berta': ('Halden', 'Velitelka, příběh tažení', 'hut', 'nytar'),
    'rez': ('Voss', 'Konstruktér, příběh tažení', 'hut', 'topic5'), 'vypravec': ('Vypravěč', 'Čte zadání misí', 'hut', 'brzda'),
    'por_priliv': ('Mater', 'Hlášení pro hráče Benthosu', 'priliv', 'utes'), 'matka': ('Mater', 'Příběh tažení', 'priliv', 'sirena'),
    'hejno_t': ('Legio', 'Příběh tažení', 'priliv', 'hejno'), 'por_chor': ('Core', 'Hlášení pro hráče Plutonu', 'chor', 'klenba'),
    'ut': ('Seven', 'Příběh tažení', 'chor', 'kantor'),
}
NAROD = [['hut', 'Molot', 'mluví česky, přes vysílačku a reproduktory strojů'], ['priliv', 'Benthos', 'mluví latinsky, z hloubky a přes šepot'],
         ['chor', 'Pluton', 'mluví anglicky, mysl v krystalu']]
DRUH = {'v': 'Když ji vybereš', 'r': 'Rozkaz', 's': 'Stavba', 'z': 'Zrození', 'o': 'Když na ni klikáš moc', 'u': 'Útok', 'P': 'Zprávy', 'T': 'Příběh'}
UKAZKA = {'por_priliv': 'mater', 'matka': 'mater', 'por_chor': 'core'}


def main():
    p = argparse.ArgumentParser(); p.add_argument('ven'); p.add_argument('--ukazky'); p.add_argument('--nahravky'); a = p.parse_args()
    O = Path(a.ven); (O / 'audio').mkdir(parents=True, exist_ok=True); (O / 'obr').mkdir(exist_ok=True)
    T = json.loads((REPO / 'assets/audio/tabulka.json').read_text())
    for f in O.glob('audio/*.mp3'): f.unlink()
    for s in T:
        if s.startswith('hlas_'): shutil.copy(REPO / f'assets/audio/{s}.mp3', O / 'audio')
    sk = {}
    for r in repliky():
        k = 'hejno_t' if r['narod'] == 'tazeni' and r['role'] == 'hejno' else r['role']
        sk.setdefault(k, []).append(r)
    ukazky, cas, rad = [np.zeros(int(.09 * SR))], .09, []
    for k, L in sk.items():
        L.sort(key=poradi)
        jed = k in JM
        jm, co, nar, obr = (*JM[k], L[0]['narod'], k) if jed else DALSI[k]
        radky = []
        for r in L:
            f = f"hlas_{r['id'][:2]}" if r['narod'] == 'tazeni' else f"hlas_{r['narod']}"
            cz = T.get(f + '_cs', {}).get(r['id'])
            radky.append([r['id'], r['druh'] if jed else 'T' if r['narod'] == 'tazeni' else 'P', r['text'], r.get('cesky') or '', [f, *T[f][r['id']]], [f + '_cs', *cz] if cz else 0])
        alt = []
        u = UKAZKA.get(k, k)
        if a.ukazky:
            muj = R.OBSAZENI[{'hejno_t': 'hejno_cs'}.get(k, k)]
            kdo = [(v, j, [Path(a.ukazky) / f'cut/k_{u}_{n}_{q}.wav' for q in range(3)]) for n, (v, j) in enumerate(NAHRADNI.get(u, []))]
            if kdo and muj[0] not in [v for v, _, _ in kdo]:  # hlas vybraný až po obsazovacím kole: ukázka z hotových hlášek
                kdo.insert(0, (muj[0], muj[1], [Path(a.nahravky) / f'cut/{k}_{d}0.wav' for d in 'vou']))
            for vid, jmeno, W in kdo:
                n_, t_ = POSTAVA[k] if k in POSTAVA else (nar, 'por' if k.startswith('por_') else k)
                x = []
                for w in W:
                    if w.exists():
                        y, _ = sf.read(w); x += [efekty.hotovo(efekty.NAROD[n_](y.astype(np.float64), t_), -18), np.zeros(int(.25 * SR))]
                if not x: continue
                x = np.concatenate(x); alt.append([vid == muj[0], jmeno, round(cas, 3), round(len(x) / SR, 3)])
                ukazky += [x, np.zeros(int(.09 * SR))]; cas += len(x) / SR + int(.09 * SR) / SR
            alt.sort(key=lambda z: not z[0]); alt = [z[1:] for z in alt] if any(z[0] for z in alt) else []
        rad.append({'id': k, 'jm': jm, 'co': co, 'narod': nar, 'hlas': R.OBSAZENI[{'hejno_t': 'hejno_cs'}.get(k, k)][1], 'obr': f'obr/{obr}.webp', 'radky': radky, 'alt': alt})
        print(k, len(radky), len(alt), flush=True)
    sf.write(O / 'u.wav', np.concatenate(ukazky), SR)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(O / 'u.wav'), '-ac', '1', '-b:a', '64k', '-map_metadata', '-1', str(O / 'audio/ukazky.mp3')], check=True); (O / 'u.wav').unlink()
    J = lambda x: json.dumps(x, ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c')
    n = sum(len(r['radky']) + sum(1 for l in r['radky'] if l[5]) for r in rad)
    H = (Path(__file__).parent / 'stranka.html').read_text()
    for z, v in (('__ROLE__', J(rad)), ('__NAROD__', J(NAROD)), ('__DRUH__', J(DRUH)), ('__N__', str(n)), ('__R__', str(len(rad)))): H = H.replace(z, v)
    (O / 'index.html').write_text(H); print('HOTOVO', n, 'replik,', len(rad), 'rolí')


if __name__ == '__main__':
    main()
