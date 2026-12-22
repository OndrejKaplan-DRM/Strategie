# Rozbor balíčků z OpenGameArt: skupinu napoví název souboru, rozhodne neuronová síť. Výsledek stejný jako u analyza.py.
from cesty import Z, REPO
import os, re, sys, glob, pickle, time, json
import numpy as np
from analyza import kusy, clap, TX, TI, KK, K, KOD, nacti, SR
R=Z+'surove/'; OUT=Z+'oga.pkl'; FS=pickle.load(open(Z+'rozbor.pkl','rb'))
S=np.array([v['sim'] for v in FS.values()]); mu,sd=S.mean(0),S.std(0)+1e-6
DB=pickle.load(open(OUT,'rb')) if os.path.exists(OUT) else {}; hot={k[0].split('|')[0] for k in DB}
L=[]
for d in sorted(os.listdir(R)):
    ok=f'{R}{d}/.ok'
    if os.path.exists(ok): n,a,u=(open(ok).read().strip().split('\t')+['',''])[:3]
    elif 'firearm' in d: n,a,u='The Free Firearm Sound Library','Ben Jaszczak a kol.','https://opengameart.org/content/the-free-firearm-sound-library'
    else: continue
    for f in sorted(glob.glob(R+d+'/**/*',recursive=True)):
        if re.search(r'\.(wav|ogg|mp3|flac|aif+)$',f,re.I) and '__MACOSX' not in f: L.append((f,n,a,u))
print('souborů',len(L),flush=True); t0=time.time(); n=0
for f,pn,a,u in L:
    kl='oga:'+f[len(R):]; n+=1
    if kl in hot: continue
    jm=re.sub(r'[_\-./]+',' ',os.path.basename(f).rsplit('.',1)[0]); tx=jm+' '+pn
    try:
        x=nacti(f,12)
        if len(x)<SR*.04: continue
        e=clap.audio([x.mean(1)[:SR*10]])[0]; s=e@TX.T; si=np.array([s[TI==i].max() for i in range(len(K))]); z=(si-mu)/sd
        for i,k in enumerate(K):
            if re.search(k[5],tx,re.I): z[i]+=1.1
        dl=len(x)/SR
        for i,k in enumerate(K):
            if k[7]=='smycka' and dl<k[3]: z[i]=-9
            if k[7]!='smycka' and dl>11.5 and not re.search(k[5],tx,re.I): z[i]-=1
        for g in np.argsort(-z)[:2]:
            if z[g]<.6: continue
            q=kusy(f,KOD[g])
            if not q: continue
            E=clap.audio([y.mean(1) for y,_ in q]); SS=E@TX.T
            for j,((y,m),ee,ss_) in enumerate(zip(q,E,SS)):
                if m['clip']>.02 and m['d']>.3: continue
                m.update(nazev=jm,autor=a,id=f[len(R):],g=KOD[g],src='oga',bal=pn,url=u); DB[(f'{kl}|{KOD[g]}',j)]=dict(m,emb=ee.astype(np.float16),sim=np.array([ss_[TI==i].max() for i in range(len(K))],dtype=np.float32))
    except Exception as ex: print('chyba',f[-60:],str(ex)[:80],flush=True); continue
    if n%100==0: pickle.dump(DB,open(OUT,'wb')); print(n,len(DB),round(time.time()-t0),'s',flush=True)
pickle.dump(DB,open(OUT,'wb')); print('HOTOVO',n,len(DB),round(time.time()-t0),flush=True)
