# Rozbor kandidátů: rozstříhání na jednotlivé zvuky, měření kvality a „neuronové ucho“ (shoda s popisem skupiny).
from cesty import Z, REPO
import numpy as np, soundfile as sf, scipy.signal as ss, json, os, sys, time, glob, re, subprocess, pickle
import clap
from kategorie import K
SR=48000; F=Z+'fs/'; R=Z+'surove/'
KK={k[0]:k for k in K}; KOD=list(KK); T=[]; TI=[]
for n,k in enumerate(K):
    for q in k[6]: T.append('the sound of '+q); TI.append(n)
TX=clap.text(T); TI=np.array(TI)
def nacti(p,mx=75):
    try:
        with sf.SoundFile(p) as s:
            sr=s.samplerate; n=min(len(s),int(mx*sr)); x=[]
            for _ in range(0,n,sr*5):
                try: y=s.read(sr*5,dtype='float32',always_2d=True)
                except Exception: break
                if not len(y): break
                x.append(y)
                if sum(map(len,x))>=n: break
            x=np.concatenate(x)
    except Exception:
        b=subprocess.run(['ffmpeg','-nostdin','-v','error','-t',str(mx),'-i',p,'-f','f32le','-ac','2','-ar',str(SR),'-'],capture_output=True).stdout; x=np.frombuffer(b,np.float32).reshape(-1,2); sr=SR
    if x.shape[1]>2: x=x[:,:2]
    if sr!=SR:
        g=np.gcd(sr,SR); x=ss.resample_poly(x,SR//g,sr//g,axis=0).astype(np.float32)
    return x
def obalka(m,h=240):
    n=len(m)//h; e=np.sqrt((m[:n*h].reshape(n,h)**2).mean(1)+1e-12); return 20*np.log10(e)
def udalosti(m,a,b,mez=.25):
    e=obalka(m); mx=e.max(); fl=np.percentile(e,8); th=max(mx-36,fl+7); on=e>th; out=[]; i=0; H=240/SR; n=len(e); g=int(mez/H)
    while i<n:
        if not on[i]: i+=1; continue
        j=i; last=i
        while j<n and j-last<=g:
            if on[j]: last=j
            j+=1
        s,z=max(0,i-1),min(n,last+2); k=z
        while k<n and e[k]>max(mx-54,fl+2.5) and k-z<int(.6/H): k+=1
        out.append((s*240,k*240,e[s:z].max())); i=max(last+1,z)
    r=[]
    for s,z,p in out:
        d=(z-s)/SR
        if d<a*.8 or p<mx-14: continue
        if d>b: z=s+int(b*SR)
        r.append((s,z,p))
    r.sort(key=lambda q:-q[2]); return r,mx,fl
def mereni(x):
    m=x.mean(1); pk=float(np.abs(x).max()+1e-9); e=obalka(m); n=min(len(m),SR*8); sp=np.abs(np.fft.rfft(m[:n]*np.hanning(n)))**2; f=np.fft.rfftfreq(n,1/SR); cs=np.cumsum(sp); cs/=cs[-1]+1e-20
    k=int(np.argmax(e)); at=k*5; cl=float((np.abs(m)>=np.abs(m).max()*.995).mean()); st=0. if x.shape[1]<2 else float(1-abs(np.corrcoef(x[:,0],x[:,1])[0,1])) if x[:,0].std()>1e-6 and x[:,1].std()>1e-6 else 0.
    return dict(d=round(len(x)/SR,3),pk=round(20*np.log10(pk),1),rms=round(float(10*np.log10((m**2).mean()+1e-12)),1),mx=round(float(e.max()),1),cen=int((sp*f).sum()/(sp.sum()+1e-20)),r50=int(f[np.searchsorted(cs,.5)]),r99=int(f[min(len(f)-1,np.searchsorted(cs,.99))]),at=at,clip=round(cl,4),st=round(st,2))
def kusy(p,skup):
    """Úseky vhodné pro danou skupinu: u smyček klidný úsek, jinak jednotlivé události."""
    k=KK[skup]; x=nacti(p)
    if len(x)<SR*.03: return []
    x=x-x.mean(0); m=x.mean(1)
    if np.abs(m).max()<1e-3: return []
    a,b=k[3],k[4]
    if k[7]=='smycka':
        if len(x)<a*SR: return []
        L=int(min(len(x)/SR,24 if a>=8 else 12)*SR); e=obalka(m,2400); w=L//2400; best=None
        for s in range(0,max(1,len(e)-w+1),4):
            q=e[s:s+w]; v=q.std()+max(0,q.max()-np.median(q)-8)*.6-.03*np.median(q)
            if best is None or v<best[0]: best=(v,s*2400)
        s=best[1]; y=x[s:s+L]; z=mereni(y); z.update(s=s,e=s+len(y),snr=99,kol=round(float(best[0]),1)); return [(y,z)]
    ev,mx,fl=udalosti(m,a,b); o=[]
    for s,z,pk in ev[:3]:
        y=x[s:z]; q=mereni(y); q.update(s=int(s),e=int(z),snr=round(float(mx-fl),1),n=len(ev)); o.append((y,q))
    return o
def posud(D,davka=8):
    """D: seznam (klíč, zvuk) → vložení a shody se všemi skupinami."""
    o=[]
    for i in range(0,len(D),davka):
        E=clap.audio([y.mean(1) for _,y in D[i:i+davka]]); S=E@TX.T
        for (kl,_),e,s in zip(D[i:i+davka],E,S): o.append((kl,e.astype(np.float16),np.array([s[TI==n].max() for n in range(len(K))],dtype=np.float32)))
    return o
if __name__=='__main__':
    V=json.load(open(Z+'kandidati.json')); OUT=Z+'rozbor.pkl'; DB=pickle.load(open(OUT,'rb')) if os.path.exists(OUT) else {}
    U=[]
    for g,l in V.items():
        for p,(s,i,t,u,id) in enumerate(l): U.append((p/len(l),g,id,t,u))
    U.sort(); mx=float(sys.argv[1]) if len(sys.argv)>1 else 1e9; t0=time.time(); B=[]; n=0; M={}
    def vyplach():
        for (kl,e,s) in posud(B): DB[kl]=dict(M.pop(kl),emb=e,sim=s)
        B.clear()
    for p,g,id,t,u in U:
        f=F+f'{id}.flac'; kl0=f'fs{id}|{g}'
        if any((kl0,j) in DB for j in range(3)) or not os.path.exists(f): continue
        try: q=kusy(f,g)
        except Exception as e: print('chyba',id,str(e)[:80],flush=True); continue
        for j,(y,z) in enumerate(q):
            if z['clip']>.02 and z['d']>.3: continue
            z.update(nazev=t,autor=u,id=id,g=g,src='fs'); M[(kl0,j)]=z; B.append(((kl0,j),y))
        if len(B)>=24: vyplach()
        n+=1
        if n%200==0: pickle.dump(DB,open(OUT+'.t','wb')); os.replace(OUT+'.t',OUT); print(n,len(DB),round(time.time()-t0),'s',flush=True)
        if time.time()-t0>mx: break
    vyplach(); pickle.dump(DB,open(OUT,'wb')); print('HOTOVO',n,len(DB),round(time.time()-t0))
