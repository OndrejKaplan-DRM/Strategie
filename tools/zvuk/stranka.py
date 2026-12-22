# Stránka k poslechu databáze: jeden soubor zvuku na skupinu, průběhy vln a data vložená v HTML.
from cesty import Z, REPO
import json, os, subprocess, sys, html, collections
import numpy as np, soundfile as sf
P=Z+'databaze/'; O=Z+'stranka/'; os.makedirs(O+'zvuk',exist_ok=True)
KAT=json.load(open(P+'katalog.json')); HRA=json.load(open(sys.argv[1])) if len(sys.argv)>1 else {}
vh=collections.defaultdict(list)
for k,l in HRA.items():
    for q in l: vh[q].append(k)
NAZ=dict(q.split('=') for q in """nyt=Kordit, výstřel;nyt2=Bastion, výstřel;plamen=Thermit, plamen;pist=Impaktor, náprah;rozbeh=Impaktor, rozjezd;uder=Impaktor, úder;houfnice=Megaton, výstřel;vybuch=dopad granátu;vybuch1=výbuch stroje;vybuch2=výbuch obra;vybuch_velky=miny;svist=pád bomby;lava=Tokamak, výstřel;lavadopad=Tokamak, dopad;odpich=Tokamak, výlev;magnet=Solenoid, přitažení;oblouk=Solenoid, výboj;srot=sběr šrotu;krumpac=těžba;kladivo=stavba;osten=Diadema, osten;kous=Chauliodus, kousnutí;chnap=Archelon, čelisti;natah=Alpheus, náprah;bublina=Alpheus, výstřel;kapka=Mobula, střela;chapadlo=chapadlo;velryba=Cetus, útok;zpevhlubin=Cetus, zpěv;zpevdopad=Cetus, dopad;vabeni=Chironex, vábení;mlha=Chironex, mlha;smrt_tvor=smrt tvora;smrt_tvor2=smrt velkého tvora;cepel=Paragon, čepel;sklo=úlomky krystalu;sopran=Refractor;flazolet=Vector;fuga=Slipstream;kanonnab=Pulsar, nabití;kanon=Pulsar, výstřel;requiem=Eclipse, výstřel;finale=Eclipse, Final Light;cocka=Focal Array;souzvuk=Catalyst, obnova štítů;ticho=Catalyst, nulové pole;imploze=Pulsar, imploze;cink=výběr Plutonu;smrt_sklo=smrt krystalu;smrt_sklo2=smrt velkého krystalu;zasah_stit=zásah do štítu;polozit=stavba Molotu;zasad=stavba Benthosu;zaloz=stavba Plutonu;hotovo_hut=hotová stavba Molotu;hotovo_priliv=hotová stavba Benthosu;hotovo_chor=hotová stavba Plutonu;zrusit=zrušená stavba;zboreni_hut=zboření Molotu;zboreni_priliv=zboření Benthosu;zboreni_chor=zboření Plutonu;naraz=dopad vraku;cvak=výběr Molotu;kroky=kroky obrů;servo=výběr Molotu;rev_male=výběr Benthosu;misto=otevření mlhy;nalez=nález;strazce=Prastarý, probuzení;strazce_utok=Prastarý, útok;meteor=let meteoritu;dopad=dopad meteoritu;anaer=boj bez kyslíku;enzym=enzymy;dal_tvor=tvorové v dálce;dal_kov=kov v dálce;dal_dunit=dunění v dálce;houfnice_dal=Megaton z dálky;vybuch_dal=výbuch z dálky;ui_klik=klik;ui_najeti=najetí na tlačítko;ui_ne=nejde to;ui_polozit=položení stavby;ui_poplach=poplach;ui_rozkaz=rozkaz;ui_vyber=potvrzení;ui_zpet=zpět;ui_zahada=událost;ui_vypadek=výpadek zrcadel;amb_vitr=vítr;amb_noc=noc;amb_noc2=noc na Ossariu;amb_sul=solná pláň;amb_sopka=Kaldera ve dne;amb_sopka2=Kaldera v noci;amb_boure=písečná bouře;amb_mlha=zahalené místo;smyc_stroje=hučení strojů;smyc_tvorove=hemžení tvorů;smyc_pole=pole Plutonu""".split(';'))
ODD=[('zbrane','Zbraně'),('vybuchy','Výbuchy'),('zasahy','Zásahy'),('stroje','Stroje'),('tvorove','Tvorové'),('energie','Energie'),('prostredi','Prostředí'),('rozhrani','Rozhraní'),('pohyb','Pohyb'),('film','Film')]
sk=collections.OrderedDict()
for r in KAT: sk.setdefault(r['skupina'],[]).append(r)
SR=44100; GAP=int(.12*SR); D=[]; Z='0123456789abcdefghijklmnopqrstuvwxyz'
for g,l in sk.items():
    casti=[np.zeros((GAP,2),np.float32)]; pos=GAP; it=[]
    for r in l:
        x,s=sf.read(P+f"flac/{r['id']}.flac",dtype='float32',always_2d=True)
        if x.shape[1]==1: x=np.repeat(x,2,1)
        import scipy.signal as ss
        x=ss.resample_poly(x,147,160,axis=0).astype(np.float32)
        m=np.abs(x).max(1); n=44; w=np.array([q.max() for q in np.array_split(m,n)]); w=(w/(w.max()+1e-9))**.7
        it.append([r['id'].rsplit('_',1)[1],r['popis'],r['delka'],round(pos/SR,3),''.join(Z[int(round(v*35))] for v in w),r['puvodni'][:70],r['autor'][:40],r['odkaz'].replace('https://freesound.org/s/','f:').rstrip('/'),', '.join(dict.fromkeys(NAZ[k] for k in vh.get(r['id'],[]))),1 if r['smycka'] else 0]); casti+=[x,np.zeros((GAP,2),np.float32)]; pos+=len(x)+GAP
    kod=g.replace('/','_'); wv=f'/tmp/{kod}.wav'; sf.write(wv,np.concatenate(casti),SR,subtype='PCM_16'); subprocess.run(['ffmpeg','-nostdin','-y','-loglevel','error','-i',wv,'-map_metadata','-1','-c:a','libmp3lame','-b:a','88k','-joint_stereo','1',O+f'zvuk/{kod}.mp3'],check=True); os.remove(wv); D.append([kod,g.split('/')[0],l[0]['nazev'],it]); print(kod,len(l),flush=True)
n=len(KAT); mi=round(sum(r['delka'] for r in KAT)/60); nh=len([1 for r in KAT if r['id'] in vh])
T=open(REPO+'tools/zvuk/stranka.html').read(); T=T.replace('__N__',str(n)).replace('__MIN__',str(mi)).replace('__NH__',str(nh)).replace('__SK__',str(len(D))).replace('__ODD__',json.dumps(ODD,ensure_ascii=False)).replace('__D__',json.dumps(D,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c'))
open(O+'index.html','w').write(T); print('HOTOVO',n,'zvuků',sum(os.path.getsize(O+'zvuk/'+f) for f in os.listdir(O+'zvuk'))>>20,'MB, stránka',os.path.getsize(O+'index.html')>>10,'kB')
