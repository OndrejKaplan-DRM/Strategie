# Stáhne zdrojové materiály CC0 (Poly Haven, ambientCG) podle seznam.json do složky mimo repo a zapíše evidenci původu.
"""Stáhne zdrojové materiály CC0 (Poly Haven, ambientCG) podle seznam.json do složky mimo repo a zapíše evidenci původu.
Spuštění: python3 -I blender/stahni.py [cílová složka, výchozí ~/cc0/zdroj]"""
import concurrent.futures as cf, io, json, os, sys, urllib.request, zipfile
D = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else '/home/claude/cc0/zdroj'); L = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'seznam.json')))
UA = {'User-Agent': 'Mozilla/5.0 (Svetlolom build)'}
def get(u, t=120): return urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=t).read()
def save(p, u):
    if os.path.exists(p) and os.path.getsize(p): return os.path.getsize(p)
    os.makedirs(os.path.dirname(p), exist_ok=True); b = get(u); open(p, 'wb').write(b); return len(b)
def tex(i, res):
    f = json.loads(get(f'https://api.polyhaven.com/files/{i}')); n = 0
    for m, k in (('diff', 'Diffuse'), ('nor', 'nor_gl'), ('rough', 'Rough'), ('ao', 'AO'), ('disp', 'Displacement'), ('metal', 'Metal')):
        if k in f and res in f[k]: e = f[k][res].get('jpg') or f[k][res].get('png'); n += save(f'{D}/tex/{i}/{m}.{e["url"].rsplit(".", 1)[1]}', e['url'])
    return i, n
def mod(i, res):
    f = json.loads(get(f'https://api.polyhaven.com/files/{i}'))['gltf'][res]['gltf']; n = save(f'{D}/mod/{i}/{i}.gltf', f['url'])
    for p, e in f['include'].items(): n += save(f'{D}/mod/{i}/{p}', e['url'])
    return i, n
def hdr(i, res): f = json.loads(get(f'https://api.polyhaven.com/files/{i}')); return i, save(f'{D}/hdr/{i}.hdr', f['hdri'][res]['hdr']['url'])
def acg(i, res):
    p = f'{D}/tex/{i}'
    if os.path.isdir(p) and len(os.listdir(p)) > 2: return i, 0
    b = get(f'https://ambientcg.com/get?file={i}_1K-JPG.zip'); z = zipfile.ZipFile(io.BytesIO(b)); os.makedirs(p, exist_ok=True)
    for n in z.namelist():
        for m, k in (('diff', '_Color.jpg'), ('nor', '_NormalGL.jpg'), ('rough', '_Roughness.jpg'), ('ao', '_AmbientOcclusion.jpg'), ('disp', '_Displacement.jpg'), ('metal', '_Metalness.jpg'), ('alpha', '_Opacity.jpg')):
            if n.endswith(k): open(f'{p}/{m}.jpg', 'wb').write(z.read(n))
    return i, len(b)
J = [(tex, i, '2k') for i in L['ph_tex_2k']] + [(tex, i, '1k') for i in L['ph_tex_1k']] + [(mod, i, '1k') for i in L['ph_mod_1k']] + [(hdr, i, '1k') for i in L['ph_hdr_1k']] + [(acg, i, '1k') for i in L['acg_1k']]
bad, tot = [], 0
with cf.ThreadPoolExecutor(6) as ex:
    fs = {ex.submit(f, i, r): i for f, i, r in J}
    for q in cf.as_completed(fs):
        try: tot += q.result()[1]
        except Exception as e: bad.append((fs[q], str(e)[:80]))
print('staženo', len(J) - len(bad), 'z', len(J), round(tot / 1e6), 'MB; chyby:', bad)
