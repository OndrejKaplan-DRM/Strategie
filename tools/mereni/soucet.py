import json,sys
from collections import defaultdict
V=defaultdict(lambda:[0,0,0]); T=[]
for f in sys.argv[1:]:
    for l in open(f):
        if l.startswith('{') and l.rstrip().endswith('}'):
            d=json.loads(l); T.append(d['t'])
            for k in (d['q'],'vse',d['map']): V[k][d['v']]+=1
T.sort(); print({k:v for k,v in V.items()}, 'medián', round(T[len(T)//2]/60,1))
