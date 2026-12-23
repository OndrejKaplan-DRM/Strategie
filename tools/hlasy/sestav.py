#!/usr/bin/env python3
"""Z rozstříhaných nahrávek udělá hlasy hry: zpracování podle národa, soubory assets/audio/hlas_*.mp3 a zápis do tabulka.json.

    python3 tools/hlasy/sestav.py <složka s cut/> [<další složka, má přednost> …] [--jen role,role] [--mezi <složka>]

Soubory: hlas_hut, hlas_priliv, hlas_chor (jednotky a poradce), hlas_priliv_cs, hlas_chor_cs (jednotky česky), hlas_m1–m4 (tažení).
Hotové repliky se ukládají do mezisložky podle otisku vstupu a verze efektů, takže další běh přepočítá jen změny.
"""
import argparse, hashlib, json, subprocess, sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import numpy as np, soundfile as sf
import efekty
from davka import repliky

REPO, SR, MEZERA = Path(__file__).resolve().parents[2], 44100, .09
POSTAVA = {'berta': ('hut', 'berta'), 'rez': ('hut', 'rez'), 'matka': ('priliv', 'matka'), 'hejno': ('priliv', 'legio'), 'ut': ('chor', 'ut'), 'vypravec': ('hut', 'vypravec')}


def efekt(r):
    if r['narod'] == 'tazeni':
        return POSTAVA[r['role']]
    return r['narod'], 'por' if r['role'].startswith('por_') else r['role']


def hlasitost(r):
    if r['druh'] == 'u' or r['druh'] in ('zakladna', 'delnici', 'boj') or r['id'] in ('m4f', 'm4h', 'm4k'):
        return -16.8
    return -19.2 if r['role'] == 'jezovka' else -18.0


def uprav(q):
    vstup, vystup, nar, typ, cil = q
    a, sr = sf.read(vstup)
    efekty.JASNE = Path(vstup).stem.endswith('_cs')
    efekty.rng = np.random.default_rng(int(hashlib.md5(Path(vstup).stem.encode()).hexdigest()[:8], 16))
    y = efekty.hotovo(efekty.NAROD[nar](a.astype(np.float64), typ), cil)
    sf.write(vystup, y, SR)
    return vystup


def main():
    p = argparse.ArgumentParser()
    p.add_argument('slozky', nargs='+'); p.add_argument('--jen'); p.add_argument('--mezi', default='/home/claude/hlasy/hotove')
    p.add_argument('--bez-baleni', action='store_true')
    a = p.parse_args()
    M = Path(a.mezi); M.mkdir(parents=True, exist_ok=True)
    verze = hashlib.md5(Path(efekty.__file__).read_bytes()).hexdigest()
    najdi = lambda i: next((d for d in (Path(s) / 'cut' / f'{i}.wav' for s in reversed(a.slozky)) if d.exists()), None)
    texty = {str(Path(s)): json.loads((Path(s) / 'kontrola.json').read_text()) for s in a.slozky}  # co v nahrávce opravdu zazní
    prace, plan, znelo = [], {}, {}
    for r in repliky():
        for cs in ('', '_cs') if r.get('cesky') else ('',):
            i = r['id'] + cs; v = najdi(i)
            if not v:
                print('chybí nahrávka', i); continue
            znelo[i] = texty[str(v.parent.parent)][i]['text']
            n, t = efekt(r)
            ot = hashlib.md5(v.read_bytes() + f'{verze}{n}{t}{hlasitost(r)}'.encode()).hexdigest()[:10]
            o = M / f'{i}.{ot}.wav'
            soubor = f"hlas_{r['id'][:2]}" if r['narod'] == 'tazeni' else f"hlas_{r['narod']}{cs}"
            plan.setdefault(soubor, []).append((r['id'], o))
            if not o.exists() and (not a.jen or r['role'] in a.jen.split(',')):
                for s in M.glob(f'{i}.*.wav'): s.unlink()
                prace.append((str(v), str(o), n, t, hlasitost(r)))
    with ProcessPoolExecutor(2) as P:
        for k, _ in enumerate(P.map(uprav, prace, chunksize=4), 1):
            if k % 60 == 0: print(f'  {k}/{len(prace)}', flush=True)
    print('zpracováno', len(prace))
    if a.bez_baleni: return
    tj = REPO / 'assets/audio/tabulka.json'; T = json.loads(tj.read_text())
    for s in [s for s in T if s.startswith('hlas_')]: del T[s]
    for soubor, L in plan.items():
        x, t, cas = [], {}, MEZERA
        x.append(np.zeros(int(MEZERA * SR)))
        for i, o in L:
            y, _ = sf.read(o); t[i] = [round(cas, 3), round(len(y) / SR, 3)]
            x += [y, np.zeros(int(MEZERA * SR))]; cas += len(y) / SR + int(MEZERA * SR) / SR
        w = M / f'{soubor}.wav'; sf.write(w, np.concatenate(x), SR)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(w), '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '64k', '-map_metadata', '-1', str(REPO / f'assets/audio/{soubor}.mp3')], check=True)
        w.unlink(); T[soubor] = t
        print(f"{soubor}: {len(L)} replik, {cas:.0f} s, {(REPO / f'assets/audio/{soubor}.mp3').stat().st_size / 1024:.0f} kB")
    tj.write_text(json.dumps(T, separators=(',', ':')))
    (REPO / 'zvuky/hlasy/namluveno.json').write_text(json.dumps(znelo, ensure_ascii=False, indent=2) + '\n')


if __name__ == '__main__':
    main()
