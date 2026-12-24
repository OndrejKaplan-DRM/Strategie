import json,sys
P=[json.loads(l) for f in sys.argv[1:] for l in open(f) if l.endswith('}\n')]
N={'hut':'Molot','priliv':'Benthos','chor':'Pluton'}
for a,b in (('hut','priliv'),('priliv','chor'),('chor','hut')):
    Q=[p for p in P if (p['a'],p['b'])==(a,b)]; V=[p for p in Q if p['vitez']]
    k=sum(p['vitez']==a for p in V); n=len(V); se=50/max(1,n)**.5
    print(f"{N[a]} – {N[b]}: {k}/{n} = {100*k/max(1,n):.0f} % (±{1.96*se:.0f})  bez vítěze {len(Q)-n}")
for f in N:
    m={}
    for p in P:
        if p['vitez'] and f in (p['a'],p['b']):
            q=m.setdefault(p['map'],[0,0]); q[1]+=1; q[0]+=p['vitez']==f
    print(N[f].ljust(8), sum(q[0] for q in m.values()),'/',sum(q[1] for q in m.values()), {k:f"{q[0]}/{q[1]}" for k,q in sorted(m.items())})
S=['vyrovnany','spech','hospodar']
for f in N:
    o=[]
    for s in S:
        v=n=0
        for p in P:
            for r,x,y in ((p['a'],p['sa'],p['sb']),(p['b'],p['sb'],p['sa'])):
                if r==f and x==s and y!=s and p['vitez']: n+=1; v+=p['vitez']==f
        o.append(f"{s} {v}/{n}")
    print(N[f].ljust(8),o)
for lo,hi in ((0,600),(600,900),(900,1300),(1300,2401)):
    r=[]
    for a,b in (('hut','priliv'),('priliv','chor'),('chor','hut')):
        Q=[p for p in P if (p['a'],p['b'])==(a,b) and p['vitez'] and lo<=p['t']<hi]
        r.append(f"{N[a][0]}-{N[b][0]} {sum(p['vitez']==a for p in Q)}/{len(Q)}")
    print(f"{lo//60}–{hi//60} min", r)
