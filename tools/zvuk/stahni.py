# Stáhne kandidáty (nejvýš prvních 14 MB z každého) přes veřejné rozhraní datové sady; co už je na disku, přeskočí.
from cesty import Z, REPO
import json, os, sys, time, subprocess, urllib.request, urllib.error, concurrent.futures as cf, random, threading
O=Z+'fs/'; os.makedirs(O,exist_ok=True)
V=json.load(open(Z+'kandidati.json')); U={}
for g,l in V.items():
    for p,(s,i,t,u,id) in enumerate(l): U.setdefault(i,(p,id))
L=sorted(U.items(),key=lambda a:a[1][0]); print(len(L),'souborů',flush=True)
stop=[0.]; zam=threading.Lock(); st={'ok':0,'ne':0,'429':0,'B':0}
def url(i):
    for k in range(7):
        w=stop[0]-time.time()
        if w>0: time.sleep(w+random.random())
        try:
            d=json.load(urllib.request.urlopen(f'https://datasets-server.huggingface.co/rows?dataset=benjamin-paine/freesound-laion-640k&config=default&split=train&offset={i}&length=1',timeout=60))
            r=d['rows'][0]['row']; return r['audio'][0]['src'],r['freesound_id'],r['license']
        except urllib.error.HTTPError as e:
            if e.code==429: st['429']+=1; stop[0]=time.time()+15*(k+1)
            else: time.sleep(2+2*k)
        except Exception: time.sleep(2+2*k)
    return None
def jeden(a):
    i,(p,id)=a; f=f'{O}{id}.flac'
    if os.path.exists(f): return
    q=url(i)
    if not q or q[1]!=id or q[2]!=0: st['ne']+=1; return
    r=subprocess.run(['curl','-s','-m','180','--retry','2','-r','0-14680063','-o',f+'.t',q[0]])
    if r.returncode or not os.path.exists(f+'.t') or os.path.getsize(f+'.t')<900: st['ne']+=1; return
    os.replace(f+'.t',f); st['ok']+=1; st['B']+=os.path.getsize(f)
t=time.time()
with cf.ThreadPoolExecutor(int(sys.argv[1]) if len(sys.argv)>1 else 8) as ex:
    for n,_ in enumerate(ex.map(jeden,L)):
        if n%100==0: print(n,round(time.time()-t),'s',{**st,'B':round(st['B']/1e6)},flush=True)
print('HOTOVO',round(time.time()-t),st)
