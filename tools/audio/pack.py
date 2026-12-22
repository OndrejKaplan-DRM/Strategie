"""Složí zvuky do několika MP3 a tabulky výřezů: python3 pack.py"""
import os, re, json, glob, subprocess, numpy as np, soundfile as sf
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..')); O = ROOT + '/out'; A = ROOT + '/assets/audio'; SR = 44100; GAP = int(.09 * SR); os.makedirs(A, exist_ok=True); tab = {}
def mp3(wav, out, br, ch): subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-map_metadata', '-1', '-ac', str(ch), '-c:a', 'libmp3lame', '-b:a', br, '-compression_level', '0', out], check=True); return os.path.getsize(out)
def sprite(name, items, br):
    """items: klíč → soubor; smyčky dostanou okolí, aby šev nezněl."""
    parts, pos, t = [np.zeros(GAP)], GAP, {}
    for k, f, loop in items:
        x, s = sf.read(f); assert s == SR; x = x if x.ndim == 1 else x.mean(1); e = int(.2 * SR); y = np.concatenate([x[-e:], x, x[:e]]) if loop else x; off = pos + (e if loop else 0); t[k] = [round(off / SR, 4), round(len(x) / SR, 4)]; parts += [y, np.zeros(GAP)]; pos += len(y) + GAP
    w = f'{O}/{name}.wav'; sf.write(w, np.concatenate(parts).astype(np.float32), SR, subtype='PCM_16'); b = mp3(w, f'{A}/{name}.mp3', br, 1); os.remove(w); print(f'{name:14s} {len(t):4d} úseků  {pos / SR:6.1f} s  {b / 1024:7.0f} kB'); return t, b
tot = 0; g = {}
for f in sorted(glob.glob(O + '/sfx/*.wav')): n = os.path.basename(f)[:-4]; m = re.fullmatch(r'(.+)_(\d)', n); g.setdefault(m[1] if m else n, []).append(f)
t, b = sprite('zvuky', [(f'{k}|{i}', f, k.startswith('amb_')) for k, l in g.items() for i, f in enumerate(l)], '96k'); tot += b; tab['zvuky'] = {}
for k, v in t.items(): tab['zvuky'].setdefault(k.split('|')[0], []).append(v)
J = json.loads(subprocess.check_output(['node', '-e', f"import('{ROOT}/src/data/hlasy.js').then(async m=>{{const u=await import('{ROOT}/src/data/units.js');console.log(JSON.stringify({{H:m.HLASKY,P:m.PORADCI,T:m.TAZENI||{{}},U:Object.fromEntries(Object.values(u.UNITS).map(q=>[q.id,q.f]))}}))}})"]))
for f in ('hut', 'priliv', 'chor'):
    L = [(f'{u}_{k}{i}', f'{O}/hlas/{u}_{k}{i}.wav', False) for u, q in J['H'].items() if J['U'][u] == f for k, l in q.items() for i in range(len(l))] + [(f'por_{f}_{k}', f'{O}/hlas/por_{f}_{k}.wav', False) for k in J['P'][f]['l']]; t, b = sprite('hlas_' + f, L, '64k'); tab['hlas_' + f] = t; tot += b
L = [(k, f'{O}/hlas/taz_{k}.wav', False) for k in sorted(J['T'])]
if L: t, b = sprite('hlas_tazeni', L, '64k'); tab['hlas_tazeni'] = t; tot += b
for f in sorted(glob.glob(O + '/hudba/*.wav')): n = os.path.basename(f)[:-4]; b = mp3(f, f'{A}/hudba_{n}.mp3', '112k' if n in ('menu',) else '96k', 2); tot += b; print(f'hudba_{n:14s} {sf.info(f).duration:6.1f} s  {b / 1024:7.0f} kB')
json.dump(tab, open(A + '/tabulka.json', 'w'), separators=(',', ':')); print('celkem', round(tot / 1048576, 2), 'MB')
