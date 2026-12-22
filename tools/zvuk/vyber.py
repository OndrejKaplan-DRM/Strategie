# Výběr zhruba 1024 zvuků: shoda s popisem skupiny, čistota nahrávky, pestrost (nic dvakrát), nejvýš pár od jednoho autora.
from cesty import Z, REPO
import sys, os, pickle, json, re, collections
import numpy as np, clap
from kategorie import K
CIL=int(sys.argv[1]) if len(sys.argv)>1 else 1024
P=Z; D={}
for f in ('rozbor.pkl','oga.pkl'):
    if os.path.exists(P+f): D.update(pickle.load(open(P+f,'rb')))
KL=list(D); I={k[0]:n for n,k in enumerate(K)}; E=np.array([D[k]['emb'] for k in KL],dtype=np.float32); E/=np.linalg.norm(E,axis=1,keepdims=True)+1e-9
S=np.array([D[k]['sim'] for k in KL]); mu,sd=S.mean(0),S.std(0)+1e-6; Z=(S-mu)/sd; G=np.array([I[D[k]['g']] for k in KL]); vl=Z[np.arange(len(KL)),G]
NEG=['a person speaking words','a man talking','a woman talking','people singing','pop music with drums and melody','a melody played on a piano','only white noise hiss','a microphone being bumped, handling noise','a crowd of people','a car horn in street traffic','8-bit retro video game chiptune beep','a cartoon comedy sound effect']
TN=clap.text(NEG); SN=E@TN.T; zn=(SN-SN.mean(0))/(SN.std(0)+1e-6); neg=zn.max(1); nk=zn.argmax(1)
POV={'tvorove/smrt':(0,1,2,3),'rozhrani/radio':(0,1,2,11),'prostredi/noc':(6,),'prostredi/vitr':(6,),'energie/krystal':(5,),'film/stoupani':(4,5),'film/hloubka':(4,),'prostredi/dron':(4,6),'rozhrani/odmena':(5,10,4),'rozhrani/klik':(10,7),'rozhrani/potvrzeni':(10,5),'rozhrani/chyba':(10,),'rozhrani/poplach':(9,10),'zbrane/laser':(10,),'prostredi/bourka':(6,),'prostredi/voda':(6,),'stroje/para':(6,),'prostredi/prumysl':(6,),'stroje/huceni':(6,),'energie/pole':(6,5)}
sk=np.full(len(KL),-9.)
for n,k in enumerate(KL):
    q=D[k]; g=K[G[n]]; sm=g[7]=='smycka'
    if q['d']<g[3]*.75 or q['clip']>.012: continue
    if not sm and q['snr']<16: continue
    if q['r99']<2500 and not re.search('hloubka|vzdaleny|sopka|dron|huceni|podzemi|delo|velky',g[0]): continue
    if q['mx']<-46: continue
    poz=int((Z[n]>vl[n]).sum())
    if vl[n]<.15 or poz>22: continue
    if neg[n]>2.1 and nk[n] not in POV.get(g[0],()): continue
    s=vl[n]-.045*poz+.012*min(45,q['snr'] if not sm else 45)+.18*np.log(min(20000,q['r99'])/9000)-.25*max(0,neg[n]-1.2)*(nk[n] not in POV.get(g[0],()))-.4*(q['clip']>.004)
    if sm: s-=.03*q.get('kol',0); s+=.12*min(12,q['d'])/6
    if q['src']=='oga': s+=.12
    sk[n]=s
skaz=CIL/sum(k[2] for k in K); out={}; obs=collections.Counter()
def vyber(n,kolik,maji=()):
    ix=[i for i in np.where((G==n)&(sk>-5))[0] if i not in maji]; v=list(maji); au=collections.Counter(D[KL[i]]['autor'] for i in v); so=collections.Counter(str(D[KL[i]]['id']) for i in v)
    while len(v)<kolik and ix:
        C=E[ix]@E[v].T if v else np.zeros((len(ix),1)); r=sk[ix]-2.3*np.maximum(0,C.max(1)-.62)-3.5*np.maximum(0,C.max(1)-.86)
        r-=np.array([.9*so[str(D[KL[i]]['id'])]+.28*max(0,au[D[KL[i]]['autor']]-max(2,kolik*.18)) for i in ix]); j=int(np.argmax(r))
        if r[j]<-.2: break
        i=ix.pop(j); v.append(i); au[D[KL[i]]['autor']]+=1; so[str(D[KL[i]]['id'])]+=1
    return v
pouz=set()
for n,k in enumerate(K): out[k[0]]=vyber(n,round(k[2]*skaz))
# stejný úsek ve dvou skupinách jen jednou (nechá se tam, kde sedí líp), pak se doplní, co chybí; opakuje se do cíle
zak=set()
def bez_dvojic():
    vid={}
    for k,v in out.items():
        for i in list(v):
            q=D[KL[i]]; m=(q['src'],str(q['id']),round(q['s']/9600))
            if m in vid:
                a,b=vid[m]; h=i if vl[i]<=vl[b] else b; out[k if h==i else a].remove(h); sk[h]=-9.; zak.add(h)
                if h==b: vid[m]=(k,i)
            else: vid[m]=(k,i)
for _ in range(14):
    bez_dvojic(); ch=CIL-sum(map(len,out.values()))
    if ch<=0: break
    p=[(sum((G==I[k])&(sk>.35))-len(v),k) for k,v in out.items()]; p=[q for q in p if q[0]>1]; p.sort(reverse=True); p=p[:max(1,min(len(p),ch))]
    for z,k in p: out[k]=vyber(I[k],len(out[k])+max(1,ch//len(p)),out[k])
bez_dvojic()
n=sum(map(len,out.values())); print('vybráno',n,'z',len(KL)); d=sum(D[KL[i]]['d'] for v in out.values() for i in v); print('délka',round(d/60,1),'min')
print(' '.join(f'{k.split("/")[1]}:{len(v)}' for k,v in out.items()))
json.dump({k:[[list(KL[i][:1])[0],KL[i][1],round(float(sk[i]),2),round(float(vl[i]),2)] for i in v] for k,v in out.items()},open(P+'vyber.json','w'),ensure_ascii=False)
