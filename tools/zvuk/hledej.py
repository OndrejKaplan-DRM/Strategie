# Vybere kandidáty z popisů: pro každou skupinu nejlepší shody názvu, štítků a popisu, nejvýš několik od jednoho autora.
from cesty import Z, REPO
import duckdb, sys, json, re
from kategorie import K, N
c=duckdb.connect(Z+'fs.db',read_only=True)
DOBRI={'craigsmith':2.2,'kyles':1.2,'felix.blume':1.0,'qubodup':1.2,'unfa':1.0,'matrixxx_':1.0,'nox_sound':1.4,'florianreichelt':1.2,'samuelgremaud':1.0,'newagesoup':.8,'jarredgibb':.6,'szegvari':.6,'badoink':.4,'sheyvan':.6,'joao_janz':.6,'spankmyfilth':.3,'humanoide9000':1.0,'eponn':.8,'tomattka':.5,'bolkmar':.6,'erokia':.6,'magnuswaker':1.0,'deleted_user_4397472':.4,'studiomandragore':.8,'eardeer':.6,'nettimato':.8,'audiopapkin':1.0,'brickdeveloper171':.3,'lyd4tuna':.4,'uzbazur':.3,'rubberduck':1.}
ZLI="('modularsamples','samulis','phonosupf','strangehorizon','mrfossy','cabled_mess','deadrobotmusic','reitanna','kathakaku','sieuamthanh','trp','suicidity','gis_sweden','cognito perceptu','univ_lyon3')"
def hledej(k,n):
    code,jm,_,(a,b),rx,_,sm=[k[0],k[1],k[2],(k[3],k[4]),k[5],k[6],k[7]]
    q=f"""SELECT i,title,u,id,t,g FROM (SELECT *, (CASE WHEN regexp_matches(t,$1) THEN 3.0 ELSE 0 END)+(CASE WHEN regexp_matches(g,$1) THEN 1.2 ELSE 0 END)+(CASE WHEN regexp_matches(d,$1) THEN .5 ELSE 0 END)
      - (CASE WHEN regexp_matches(t,$2) THEN 4.0 ELSE 0 END) - (CASE WHEN regexp_matches(g,$2) THEN 1.6 ELSE 0 END) s FROM z WHERE lower(u) NOT IN {ZLI}) WHERE s>=3.0"""
    R=c.execute(q,[rx,N]).fetchall(); out=[]
    import random; rr=random.Random(code)
    for i,title,u,id,t,g in R:
        s=3.0+(1.2 if re.search(rx,g) else 0)+DOBRI.get(u.lower(),0)+rr.random()*1.2-(0.6 if len(title)>60 else 0)
        out.append((s,i,title,u,id))
    out.sort(reverse=True); po={}; v=[]
    lim=max(4,int(n*.12))
    for o in out:
        m=lim*3 if o[3].lower() in('craigsmith','kyles') else lim
        if po.get(o[3],0)>=m: continue
        po[o[3]]=po.get(o[3],0)+1; v.append(o)
        if len(v)>=n: break
    return len(R),v
if __name__=='__main__':
    tot=0; V={}
    for k in K:
        n=max(24,int(k[2]*3.4)); nn,v=hledej(k,n); tot+=len(v); V[k[0]]=v
        print(f'{k[0]:26s} shod {nn:6d} vybráno {len(v):4d}  '+' | '.join(o[2][:26]+'~'+o[3][:9] for o in v[:5]))
    json.dump(V,open(Z+'kandidati.json','w')); u={o[1] for v in V.values() for o in v}; print(tot,'kandidátů,',len(u),'různých')
