# podíl výher vážený tím, jak často si soupeř otevření opravdu vybírá (vyrovnané 1/2, útok 1/4, hospodářství 1/4)
import json,sys,math
N={'hut':'Molot','priliv':'Benthos','chor':'Pluton'}; S=['vyrovnany','spech','hospodar']; w=[.5,.25,.25]
P=[p for p in (json.loads(l) for f in sys.argv[1:] for l in open(f) if l.endswith('}\n')) if p['vitez']]
for a,b in (('hut','priliv'),('priliv','chor'),('chor','hut')):
    m=v=0; r=[]
    for i,sa in enumerate(S):
        rr=[]
        for j,sb in enumerate(S):
            q=[p['vitez']==a for p in P if p['a']==a and p['b']==b and p['sa']==sa and p['sb']==sb]; n=len(q); k=sum(q)
            p=(k+1)/(n+2); m+=w[i]*w[j]*p; v+=(w[i]*w[j])**2*p*(1-p)/max(1,n); rr.append(f"{k:2d}/{n:2d}")
        r.append(' '.join(rr))
    q=[p['vitez']==a for p in P if p['a']==a and p['b']==b]
    print(f"{N[a]:8s}–{N[b]:8s} vážené {100*m:.0f} % (±{196*math.sqrt(v):.0f}) | prosté {100*sum(q)/len(q):.0f} % z {len(q)} | "+' | '.join(r))
