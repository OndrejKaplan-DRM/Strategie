# „Neuronové ucho“: popis zvuku slovy a porovnání se skutečným zvukem (model LAION CLAP, larger_clap_general, přes onnxruntime).
from cesty import Z, REPO
import numpy as np, onnxruntime as ort
from tokenizers import Tokenizer
D=Z+'clap/'; SR=48000
def _hz(m): m=np.asarray(m,float); f=200/3*m; k=m>=15; f[k]=1000*np.exp(np.log(6.4)/27*(m[k]-15)); return f
def _mel(f): return f/(200/3) if f<1000 else 15+np.log(f/1000)/(np.log(6.4)/27)
def banka():
    fr=np.linspace(0,SR/2,513); p=_hz(np.linspace(_mel(50.),_mel(14000.),66)); d=np.diff(p); s=p[:,None]-fr[None]
    w=np.maximum(0,np.minimum(-s[:-2]/d[:-1,None],s[2:]/d[1:,None])); return (w*(2/(p[2:]-p[:-2]))[:,None]).astype(np.float32)
B=banka(); W=(0.5-0.5*np.cos(2*np.pi*np.arange(1024)/1024)).astype(np.float32)
def mel(x):
    n=480000
    if len(x)>n: x=x[:n]
    elif len(x)<n: k=max(1,n//max(1,len(x))); x=np.tile(x,k); x=np.pad(x,(0,n-len(x)))
    x=np.pad(x.astype(np.float32),512,mode='reflect'); i=np.arange(0,len(x)-1024+1,480)
    fr=np.lib.stride_tricks.sliding_window_view(x,1024)[i]*W; P=np.abs(np.fft.rfft(fr,axis=1)).astype(np.float32)**2
    return 10*np.log10(np.maximum(1e-10,P@B.T))
_a=_t=None
def audio(X):
    global _a
    if _a is None: o=ort.SessionOptions(); o.intra_op_num_threads=2; _a=ort.InferenceSession(D+'audio_model.onnx',o,providers=['CPUExecutionProvider'])
    e=_a.run(None,{'input_features':np.stack([mel(x) for x in X])[:,None].astype(np.float32)})[0]; return e/np.linalg.norm(e,axis=1,keepdims=True)
def text(L):
    global _t
    if _t is None: _t=(ort.InferenceSession(D+'text_model.onnx',providers=['CPUExecutionProvider']),Tokenizer.from_file(D+'tokenizer.json'))
    s,t=_t; o=[]
    for q in L:
        i=np.array([t.encode(q).ids],dtype=np.int64); f={'input_ids':i}
        if len(s.get_inputs())>1: f['attention_mask']=np.ones_like(i)
        o.append(s.run(None,f)[0][0])
    e=np.array(o); return e/np.linalg.norm(e,axis=1,keepdims=True)
if __name__=='__main__':
    import soundfile as sf, glob, time, scipy.signal as ss
    R=Z+'surove/'
    def nacti(p):
        x,s=sf.read(p,dtype='float32',always_2d=True); x=x.mean(1); return ss.resample_poly(x,SR,s) if s!=SR else x
    F=[R+'o2_bear-growls/'+__import__('os').listdir(R+'o2_bear-growls')[0]]+glob.glob(R+'o2_rain-long-thunder/*.ogg')+glob.glob(R+'o_chunky-explosion/*.mp3')+glob.glob(R+'o2_electric-buzz/*.ogg')+glob.glob(R+'o_gunshots/*.wav')+glob.glob(R+'o2_water-drops/*.mp3')+glob.glob(R+'o2_insect*/*')[:1]
    F=[f for f in F if f.lower().endswith(('wav','ogg','mp3','flac'))]
    T=['a bear growling','thunder and rain','an explosion','an electric buzz','a pistol shot','water drops','an insect alien scream']
    t=time.time(); A=audio([nacti(f) for f in F]); print('zvuk',round((time.time()-t)/len(F),2),'s/kus'); X=text(T); S=A@X.T
    for f,s in zip(F,S): print(f.split('/')[-1][:34].ljust(35),' '.join(f'{v:5.2f}' for v in s),'→',T[int(s.argmax())])
