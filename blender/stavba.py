# Postaví modely: python3 -I blender/stavba.py <jméno>… [--jemny] [--nahled] [--ss 2] [--spp 4] [--puvodni]; poslední volba vynechá druhou sadu staveb a strojů Molotu
import importlib, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from dilna import *
import dilna, peceni

A = [a for a in sys.argv[1:] if not a.startswith('--')]; O = {a[2:] for a in sys.argv[1:] if a.startswith('--') and '=' not in a}; K = dict(a[2:].split('=') for a in sys.argv[1:] if a.startswith('--') and '=' in a)
ALL = {}
for q in ('hut', 'hut_b') + (() if 'puvodni' in O else ('hut_c', 'hut_d')) + ('priliv', 'priliv_b', 'chor', 'chor_b', 'preprava', 'svet', 'mista', 'zver'):
    if os.path.exists(f'{os.path.dirname(os.path.abspath(__file__))}/{q}.py'): ALL.update(importlib.import_module(q).MODELY)
for n in (A or list(ALL)):
    uklid(); dilna._M.clear(); dilna._SK.clear(); dilna.INFO.clear(); f = ALL[n]; m = f(); od = K.get('out', '/tmp/nahled'); os.makedirs(od, exist_ok=True); az = float(K.get('az', 35)); el = float(K.get('el', 38))
    if 'jemny' in O or 'hrubyn' in O:
        peceni.opakuj(m); hi = [peceni.spoj(m.hi, 'HI')]; lo = [peceni.spoj(m.lo, 'LO')]
        w = [int(v) for v in K.get('size', '760x560').split('x')]
        if 'jemny' in O: peceni.nahled(f'{od}/{n}_hi.jpg', hi, w, az, el, spp=int(K.get('nspp', 20)), leti=not m.zem)
        if 'hrubyn' in O: peceni.nahled(f'{od}/{n}_lo.jpg', lo, w, az, el, spp=8)
        lo[0].data.calc_loop_triangles(); print(n, 'hrubá', len(lo[0].data.loop_triangles), 'jemná', sum(len(p.vertices) - 2 for p in hi[0].data.polygons)); continue
    peceni.hotovo(m, int(K.get('ss', 2)), int(K.get('spp', 4)), **getattr(m, 'pec', {}))
