# Seznam použitých CC0 podkladů do CREDITS.md: projde blender/*.py a najde, co se z blender/seznam.json opravdu používá.
"""Seznam použitých CC0 podkladů do CREDITS.md: projde blender/*.py a najde, co se z blender/seznam.json opravdu používá.
python3 tools/kredity.py            # přepíše oddíl mezi značkami v CREDITS.md"""
import json, glob, re, os
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); S = json.load(open(R + '/blender/seznam.json')); src = '\n'.join(open(f).read() for f in glob.glob(R + '/blender/*.py') if not f.endswith('stahni.py'))
def used(l): return sorted({n for n in l if re.search(r"['\"/]" + re.escape(n) + r"['\"/_.]", src)}, key=str.lower)
ph = lambda k: used([n for q in S if q.startswith(k) for n in S[q]])
tex, mod, hdr = ph('ph_tex'), ph('ph_mod'), ph('ph_hdr'); acg = used([n for q in S if q.startswith('acg') for n in S[q]])
L = lambda l, u: ', '.join(f'[{n}]({u}{n})' for n in l)
out = f"""<!-- kredity:začátek (vyrábí tools/kredity.py) -->
**Poly Haven** (CC0 1.0, polyhaven.com)

- povrchy ({len(tex)}): {L(tex, 'https://polyhaven.com/a/')}
- skenované modely ({len(mod)}): {L(mod, 'https://polyhaven.com/a/')}
- oblohy ({len(hdr)}): {L(hdr, 'https://polyhaven.com/a/')}

**ambientCG** (CC0 1.0, ambientcg.com)

- povrchy ({len(acg)}): {L(acg, 'https://ambientcg.com/a/')}
<!-- kredity:konec -->"""
p = R + '/CREDITS.md'; t = open(p).read(); t = re.sub(r'<!-- kredity:začátek.*?<!-- kredity:konec -->', lambda m: out, t, flags=re.S); open(p, 'w').write(t); print(len(tex), len(mod), len(hdr), len(acg), 'z', sum(len(v) for v in S.values()))
