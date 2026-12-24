# průběžný stav: podíl podle dvojic a otevření, bez pádu na prázdných políčkách
import json,sys
N={'hut':'Molot','priliv':'Benthos','chor':'Pluton'}; S=['vyrovnany','spech','hospodar']
P=[p for p in (json.loads(l) for f in sys.argv[1:] for l in open(f) if l.endswith('}\n'))]
for a,b in (('hut','priliv'),('priliv','chor'),('chor','hut')):
    Q=[p for p in P if p['a']==a and p['b']==b and p['vitez']]; k=sum(p['vitez']==a for p in Q)
    r=' | '.join(f"{sa[:4]}×{sb[:4]} {sum(p['vitez']==a for p in Q if p['sa']==sa and p['sb']==sb)}/{sum(1 for p in Q if p['sa']==sa and p['sb']==sb)}" for sa in S for sb in S if any(p['sa']==sa and p['sb']==sb for p in Q))
    m=' '.join(f"{mp}:{sum(p['vitez']==a for p in Q if p['map']==mp)}/{sum(1 for p in Q if p['map']==mp)}" for mp in dict.fromkeys(p['map'] for p in Q))
    print(f"{N[a]}–{N[b]} {k}/{len(Q)} = {100*k/max(1,len(Q)):.0f} %  [{r}]  {m}")
T=sorted(p['t'] for p in P); print(len(P),'partií, medián',round(T[len(T)//2]/60,1),'průměr',round(sum(T)/len(T)/60,1), {m:round(sorted(p['t'] for p in P if p['map']==m)[len([p for p in P if p['map']==m])//2]/60,1) for m in dict.fromkeys(p['map'] for p in P)})
