import json,sys,collections
P=[json.loads(l) for f in sys.argv[1:] for l in open(f) if l.endswith('}\n')]
P=[p for p in P if p['vitez']]
N={'hut':'Molot','priliv':'Benthos','chor':'Pluton'}; S=['vyrovnany','spech','hospodar']
for a,b in (('hut','priliv'),('priliv','chor'),('chor','hut')):
    Q=[p for p in P if p['a']==a and p['b']==b]
    print(N[a],'×',N[b],f"{sum(p['vitez']==a for p in Q)}/{len(Q)}")
    for sa in S: print('  ',sa.ljust(10),'  '.join(f"{sb[:4]} {sum(p['vitez']==a for p in Q if p['sa']==sa and p['sb']==sb):2d}/{sum(1 for p in Q if p['sa']==sa and p['sb']==sb):2d}" for sb in S))
    r=[]
    for lo,hi in ((0,420),(420,540),(540,660),(660,780),(780,960),(960,1200),(1200,1500),(1500,9999)):
        q=[p for p in Q if lo<=p['t']<hi]; r.append(f"{lo//60}–{hi//60}: {sum(p['vitez']==a for p in q)}/{len(q)}")
    print('   minuty', '  '.join(r)); print('   mapy', {m:f"{sum(p['vitez']==a for p in Q if p['map']==m)}/{sum(1 for p in Q if p['map']==m)}" for m in sorted({p['map'] for p in Q})}, 'strana', {o:f"{sum(p['vitez']==a for p in Q if p['obr']==o)}/{sum(1 for p in Q if p['obr']==o)}" for o in (0,1)})
