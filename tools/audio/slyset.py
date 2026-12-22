"""Srozumitelnost: rozpoznávač řeči přepíše zpracované hlášky, porovná se se scénářem."""
import sys, os, json, subprocess, re, unicodedata, numpy as np, soundfile as sf
from scipy import signal; from faster_whisper import WhisperModel
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..'); J = json.loads(subprocess.check_output(['node', '-e', "import('" + os.path.abspath(ROOT) + "/src/data/hlasy.js').then(m=>console.log(JSON.stringify(m)))"]))
m = WhisperModel('small', device='cpu', compute_type='int8', cpu_threads=2); only = sys.argv[1].split(',')
norm = lambda s: re.sub(r'[^a-z0-9 ]', '', ''.join(c for c in unicodedata.normalize('NFD', s.lower()) if unicodedata.category(c) != 'Mn')).strip()
def cer(a, b):
    d = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        p, d[0] = d[0], i
        for j, y in enumerate(b, 1): p, d[j] = d[j], min(d[j] + 1, d[j - 1] + 1, p + (x != y))
    return d[-1] / max(1, len(a))
for u in only:
    L = [(f'{k}{i}', t) for k, l in J['HLASKY'][u].items() for i, t in enumerate(l)] if u in J['HLASKY'] else [(k, t) for k, (w, t) in J['TAZENI'].items()] if u == 'taz' else [(k, t) for k, t in J['PORADCI'][u[4:]]['l'].items()]; e = []; bad = []
    for k, t in L[:int(sys.argv[2]) if len(sys.argv) > 2 else 99]:
        x, s = sf.read(f'{ROOT}/out/hlas/{u}_{k}.wav'); x = signal.resample_poly(x, 160, 441).astype(np.float32); x = np.concatenate([np.zeros(4000), x, np.zeros(8000)]).astype(np.float32); seg, _ = m.transcribe(x, language='cs', beam_size=3, vad_filter=False, condition_on_previous_text=False); r = ' '.join(q.text for q in seg); c = cer(norm(t), norm(r)); e.append(min(1, c)); c > .3 and bad.append(f'{t} → {r.strip()}')
    print(f'{u:12s} chyba znaků {np.mean(e):.2f}  medián {np.median(e):.2f} | ' + ' ; '.join(bad[:4]), flush=True)
