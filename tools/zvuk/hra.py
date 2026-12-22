# Složí zvuky hry podle hra_vyber.py: vrstvy, výška, hlasitost, zkrácení, smyčky; výstup zvuky.mp3 (mono) a smycky.mp3 (stereo) + tabulka.json.
from cesty import Z, REPO
import sys, os, json, re, subprocess, collections
import numpy as np, soundfile as sf, scipy.signal as ss
from hra_vyber import H, L
P=Z+'databaze/'; SR=44100; GAP=int(.09*SR); KAT=json.load(open(P+'katalog.json')); ID={r['id']:r for r in KAT}
AL={'zvoda':'zasahy_voda','pvoda':'prostredi_voda','zstit':'zasahy_stit','estit':'energie_stit','energie':'vybuchy_energie'}; SK={}
for r in KAT:
    k=r['id'].rsplit('_',1)[0]; z=k.split('_',1)[1]
    if z not in ('voda','stit'): SK[z]=k
SK.update(AL); SK['energie']='vybuchy_energie'
def kod(q):
    if q[0]=='~':
        for r in KAT:
            if re.search(q[1:],r['puvodni'],re.I): return r['id']
        raise SystemExit('nenalezeno '+q)
    a,b=q.rsplit('_',1); i=f'{SK[a]}_{b}'; assert i in ID,q; return i
def vrstva(t):
    m=re.match(r'\s*(~[^*@<>]+|[a-z_]+_\d+)(.*)',t); q=kod(m[1].strip()); d=dict(re.findall(r'([*@<>])(-?[\d.]+)',m[2])); return q,float(d.get('*',1)),float(d.get('@',0)),float(d.get('<',0)),float(d.get('>',0))
def nac(q,v,od,mono):
    x,s=sf.read(P+f'flac/{q}.flac',dtype='float32',always_2d=True); x=x[int(od*s):]
    x=x.mean(1,keepdims=True) if mono else (np.repeat(x,2,1) if x.shape[1]==1 else x); a,b=SR,int(round(48000*v)); g=np.gcd(a,b); a//=g; b//=g
    if max(a,b)>4000: k=max(a,b)/4000; a,b=max(1,round(a/k)),max(1,round(b/k))
    return ss.resample_poly(x,a,b,axis=0).astype(np.float32)
hl=lambda x:(lambda m,w:np.sqrt(np.convolve(m**2,np.ones(w)/w,'same').max()+1e-12) if len(m)>w else np.sqrt((m**2).mean()+1e-12))(x.mean(1),int(.06*SR))
def slozit(name,pol,br,ch):
    casti,pos,t=[np.zeros((GAP,ch),np.float32)],GAP,collections.OrderedDict()
    for k,x,lp in pol: e=int(.2*SR); y=np.concatenate([x[-e:],x,x[:e]]) if lp else x; off=pos+(e if lp else 0); t.setdefault(k,[]).append([round(off/SR,4),round(len(x)/SR,4)]); casti+=[y,np.zeros((GAP,ch),np.float32)]; pos+=len(y)+GAP
    w=f'/tmp/{name}.wav'; sf.write(w,np.concatenate(casti),SR,subtype='PCM_16'); o=f'{REPO}assets/audio/{name}.mp3'; subprocess.run(['ffmpeg','-nostdin','-y','-loglevel','error','-i',w,'-map_metadata','-1','-ac',str(ch),'-c:a','libmp3lame','-b:a',br,'-compression_level','0',o],check=True); os.remove(w); print(name,len(t),'jmen',round(pos/SR,1),'s',os.path.getsize(o)>>10,'kB'); return t
plan=collections.OrderedDict(); pol=[]
for l in H.strip().split('\n'):
    h,*var=[q.strip() for q in l.split('|')]; n,mx,db=h.split(); mx,db=float(mx),float(db); plan[n]=[]
    for v in var:
        y=np.zeros((int(mx*SR),1),np.float32); uz=0
        for i,t in enumerate(v.split('+')):
            q,ry,g,od,zp=vrstva(t); x=nac(q,ry,od,True); x*=10**(g/20)*.1/hl(x[:len(y)]); z=int(zp*SR); m=min(len(x),len(y)-z); y[z:z+m]+=x[:m]; uz=max(uz,z+m); plan[n].append(q) if q not in plan[n] else 0
            cel=z+len(x)
        x=y[:uz].copy(); k=int(min(uz*.45,SR*.5)) if cel>uz or uz>=len(y) else int(min(uz*.2,SR*.03)); x[-k:]*=(np.cos(np.linspace(0,np.pi,k))[:,None]*.5+.5)**1.3; g=10**((db-14)/20)/hl(x); pk=np.abs(x).max()
        if g*pk>.9: g=min(g,.9/pk*1.5)
        x=x*g; h_=np.abs(x); x=np.where(h_>.72,np.sign(x)*(.72+.2*np.tanh((h_-.72)/.2)),x).astype(np.float32); pol.append((n,x,False))
zv=slozit('zvuky',pol,'112k',1); pol=[]
for l in L.strip().split('\n'):
    h,v=[q.strip() for q in l.split('|')]; n,mx=h.split(); mx=float(mx); q,ry,g,od,zp=vrstva(v); plan[n]=[q]; x=nac(q,ry,od,False); N=int(mx*SR); f=int(1.2*SR)
    if len(x)>N+f: t=np.linspace(0,np.pi/2,f)[:,None]; y=x[:N].copy(); y[:f]=x[:f]*np.sin(t)+x[N:N+f]*np.cos(t); x=y
    x*=min(10**(-20/20)/np.sqrt((x**2).mean()+1e-12),.89/np.abs(x).max()); pol.append((n,x,True))
sm=slozit('smycky',pol,'112k',2); T=json.load(open(REPO+'assets/audio/tabulka.json')); json.dump({'zvuky':zv,'smycky':{k:v[0] for k,v in sm.items()},'hudba':T.get('hudba',{})},open(REPO+'assets/audio/tabulka.json','w'),separators=(',',':'))
os.makedirs(REPO+'zvuky',exist_ok=True); json.dump(plan,open(REPO+'zvuky/hra.json','w'),ensure_ascii=False,indent=1); print('různých zvuků z databáze',len({q for v in plan.values() for q in v}))
