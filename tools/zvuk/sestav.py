# Sestaví databázi: vyřízne zvuk z originálu, očistí okraje, srovná hlasitost, smyčky slije, zapíše FLAC a katalog s českým popisem.
from cesty import Z, REPO
import sys, os, json, pickle, re, csv
import numpy as np, soundfile as sf, scipy.signal as ss, clap
from kategorie import K
from analyza import nacti, mereni, obalka, SR
P=Z; V=json.load(open(P+'vyber.json')); D={}
for f in ('rozbor.pkl','oga.pkl'):
    if os.path.exists(P+f): D.update(pickle.load(open(P+f,'rb')))
KK={k[0]:k for k in K}; OUT=P+'databaze/'; os.makedirs(OUT+'flac',exist_ok=True)
PARY=[('hluboký','jasný','a deep low bass sound','a bright high-pitched sound'),('suchý','s dozvukem','a dry close recording without reverb','a sound with long echo and reverberation'),('kovový','','a metallic ringing sound','a non-metallic sound'),('mokrý','','a wet watery slimy sound','a dry sound'),('elektronický','','an electronic synthetic sound','a natural acoustic recording'),('praskavý','','a crackling sound','a smooth sound'),('drsný','jemný','a harsh distorted aggressive sound','a soft gentle quiet sound'),('duté','','a hollow resonant sound','a solid thick sound')]
TA=clap.text([x for p in PARY for x in p[2:]]).reshape(len(PARY),2,-1)
B,A=ss.butter(2,28/(SR/2),'high')
def uprav(x,sm):
    x=ss.lfilter(B,A,x,axis=0).astype(np.float32)
    if sm:
        L=len(x); f=int(min(1.5*SR,L*.18)); n=L-f; y=x[:n].copy(); t=np.linspace(0,np.pi/2,f)[:,None]; y[:f]=x[:f]*np.sin(t)+x[n:n+f]*np.cos(t); r=np.sqrt((y.mean(1)**2).mean()+1e-12); g=10**(-23/20)/r; g=min(g,.89/(np.abs(y).max()+1e-9)); return y*g
    m=np.abs(x).max(1); k=np.argmax(m>m.max()*.004); x=x[max(0,k-96):]; e=obalka(x.mean(1)); mx=e.max(); z=len(e)
    while z>8 and e[z-1]<mx-58: z-=1
    x=x[:min(len(x),z*240+2400)].copy(); a=min(96,len(x)//8); x[:a]*=np.linspace(0,1,a)[:,None]; o=int(min(len(x)*.3,SR*.12 if len(x)<SR else SR*.35)); x[-o:]*=(np.cos(np.linspace(0,np.pi,o))[:,None]*.5+.5)
    w=int(.05*SR); q=np.sqrt(np.convolve((x.mean(1)**2),np.ones(w)/w,'same').max()+1e-12) if len(x)>w else np.sqrt((x.mean(1)**2).mean()+1e-12); g=10**(-11/20)/q; pk=np.abs(x).max()+1e-9
    # špičky nad −1 dB se jen zakulatí, nejvýš o 5 dB; zbytek se ztiší
    if g*pk>.89: g=min(g,.89/pk*1.75)
    y=x*g; t=.7; h=np.abs(y); return np.where(h>t,np.sign(y)*(t+(.89-t)*np.tanh((h-t)/(.89-t))),y).astype(np.float32)
def popis(g,z,emb,sm):
    s=[]; r=z['r50']; s.append('hluboký' if r<260 else 'nižší' if r<900 else 'střední' if r<2600 else 'jasný' if r<6000 else 'ostrý'); e=emb/np.linalg.norm(emb); c=np.einsum('pqd,d->pq',TA,e)
    d=c[:,0]-c[:,1]
    if not sm: s.append('dlouhý dozvuk' if d[1]<-.055 else 'suchý' if d[1]>.05 else '')
    for i,m in ((2,.075),(3,.07),(4,.075),(5,.07)):
        if d[i]>m: s.append(PARY[i][0])
    if d[6]>.06: s.append('drsný')
    elif d[6]<-.06: s.append('jemný')
    if not sm: s.append('prudký nástup' if z['at']<25 else 'pozvolný nástup' if z['at']>350 else '')
    return ', '.join(q for q in s if q)
R=[]; n=0; soub={}
for g,v in V.items():
    k=KK[g]; sm=k[7]=='smycka'; kod=g.replace('/','_')
    for j,(a,b,sk,vl) in enumerate(v):
        q=D[(a,b)]; p=P+f"fs/{q['id']}.flac" if q['src']=='fs' else P+'surove/'+q['id']; x=nacti(p); x=x-x.mean(0); x=x[q['s']:q['e']]
        if sm and len(x)>17.5*SR: x=x[:int(17.5*SR)]
        if x.shape[1]==1: x=np.repeat(x,2,1)
        y=uprav(x,sm); st=y.shape[1]>1 and np.abs(y[:,0]-y[:,1]).max()>.004
        if not st: y=y[:,:1]
        z=mereni(np.repeat(y,2,1) if y.shape[1]<2 else y); id_=f'{kod}_{j+1:02d}'; sf.write(OUT+f'flac/{id_}.flac',y,SR,subtype='PCM_16')
        R.append(dict(id=id_,skupina=g,nazev=k[1],popis=popis(g,z,q['emb'].astype(np.float32),sm),delka=round(len(y)/SR,2),kanaly=y.shape[1],stred_hz=z['r50'],nabeh_ms=int(z['at']),smycka=sm,puvodni=q['nazev'],autor=q['autor'],zdroj='Freesound' if q['src']=='fs' else 'OpenGameArt',odkaz=f"https://freesound.org/s/{q['id']}/" if q['src']=='fs' else q['url'],balik=q.get('bal',''),licence='CC0 1.0',shoda=vl)); n+=1
        if n%100==0: print(n,flush=True)
json.dump(R,open(OUT+'katalog.json','w'),ensure_ascii=False,indent=0)
with open(OUT+'katalog.csv','w',newline='',encoding='utf-8-sig') as f: w=csv.DictWriter(f,list(R[0]),delimiter=';'); w.writeheader(); w.writerows(R)
print('HOTOVO',n,round(sum(r['delka'] for r in R)/60,1),'min',sum(os.path.getsize(OUT+f"flac/{r['id']}.flac") for r in R)>>20,'MB')
