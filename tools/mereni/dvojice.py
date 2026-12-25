# podíly dvojic vážené po buňkách otevření, aby neúplná data nenadržovala tomu, kdo je psaný první
import json,sys
from collections import defaultdict
S=['vyrovnany','spech','hospodar']; W={'vyrovnany':.5,'spech':.25,'hospodar':.25}
B=defaultdict(lambda:[0,0])
for f in sys.argv[1:]:
    for l in open(f):
        if not l.strip().endswith('}'): continue
        p=json.loads(l)
        if p['vitez'] in (p['a'],p['b']):
            b=B[(p['a'],p['b'],p['sa'],p['sb'])]; b[1]+=1; b[0]+=p['vitez']==p['a']
for a,b in (('hut','priliv'),('priliv','chor'),('chor','hut')):
    c={(x,y):B[(a,b,x,y)] for x in S for y in S}
    k=sum(v[0] for v in c.values()); n=sum(v[1] for v in c.values())
    ok=[(x,y) for x in S for y in S if c[(x,y)][1] and c[(y,x)][1]] # jen souměrné buňky
    prosty=sum(c[q][0]/c[q][1] for q in ok)/max(1,len(ok)); w=sum(W[x]*W[y] for x,y in ok) or 1
    vah=sum(W[x]*W[y]*c[(x,y)][0]/c[(x,y)][1] for x,y in ok)/w
    print(f'{a}-{b}: {k}/{n} {100*k/max(1,n):.0f} % · souměrné buňky {len(ok)}/9: prostý {100*prosty:.0f} %, vážený {100*vah:.0f} %')
