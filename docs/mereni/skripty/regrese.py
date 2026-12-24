# síla dvojic očištěná o otevření a stranu (logistická regrese s malou pokutou): python3 regrese.py soubory…
import json,sys,math
import numpy as np
P=[json.loads(l) for f in sys.argv[1:] for l in open(f) if l.endswith('}\n')]
P=[p for p in P if p['vitez']]
D=[('hut','priliv'),('priliv','chor'),('chor','hut')]; S=['vyrovnany','spech','hospodar']; N={'hut':'Molot','priliv':'Benthos','chor':'Pluton'}
kl=[('d',i) for i in range(3)]+[('s',s) for s in S[1:]]+[('ns',n,s) for n in N for s in S[1:]]+[('obr',)]
ix={k:i for i,k in enumerate(kl)}
X=[];y=[]
for p in P:
    r=np.zeros(len(kl)); r[ix[('d',D.index((p['a'],p['b'])))]]=1
    for n,s,z in ((p['a'],p['sa'],1),(p['b'],p['sb'],-1)):
        if s!='vyrovnany': r[ix[('s',s)]]+=z; r[ix[('ns',n,s)]]+=z
    r[ix[('obr',)]]=1 if p['obr'] else -1
    X.append(r); y.append(p['vitez']==p['a'])
X=np.array(X); y=np.array(y,float); w=np.zeros(len(kl)); L=np.array([0.05]*3+[0.1]*2+[1.0]*6+[0.3])
for _ in range(60):
    q=1/(1+np.exp(-X@w)); g=X.T@(y-q)-L*w; H=(X.T*(q*(1-q)))@X+np.diag(L); w+=np.linalg.solve(H,g)
C=np.linalg.inv(H)
print(len(P),'partií')
# podíl výher zprůměrovaný přes všech 9 dvojic otevření
for i,(a,b) in enumerate(D):
    def pr(v):
        t=0
        for sa in S:
            for sb in S:
                e=v[i]
                for n,s,z in ((a,sa,1),(b,sb,-1)):
                    if s!='vyrovnany': e+=z*(v[ix[('s',s)]]+v[ix[('ns',n,s)]])
                t+=1/(1+math.exp(-e))
        return t/9
    m=pr(w); G=np.array([(pr(w+1e-4*np.eye(len(w))[k])-m)/1e-4 for k in range(len(w))]); se=math.sqrt(G@C@G)
    print(f"{N[a]} – {N[b]}: {100*m:.0f} % (±{196*se:.0f})")
print('otevření proti vyrovnanému:', {s:f"{100/(1+math.exp(-w[ix[('s',s)]])):.0f} %" for s in S[1:]}, '| po národech', {N[n]+' '+s:round(float(w[ix[('ns',n,s)]]),2) for n in N for s in S[1:]})
