"""Uši: přepis řeči a měření hlasu. python3 -I usi.py <složka> <jazyk> [model]  → tabulka."""
import sys, json, subprocess, re, unicodedata, difflib
from pathlib import Path
import numpy as np
_M = {}

def zvuk(p, sr=16000):
    b = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(p), '-ac', '1', '-ar', str(sr), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(b, np.float32).copy()

def model(n='large-v3-turbo'):
    if n not in _M:
        from faster_whisper import WhisperModel
        _M[n] = WhisperModel(n, device='cpu', compute_type='int8', cpu_threads=2)
    return _M[n]

def prepis(a, jazyk, n='large-v3-turbo', napoveda=None, slova=False):
    s, i = model(n).transcribe(a, language=jazyk, beam_size=5, initial_prompt=napoveda, condition_on_previous_text=False, word_timestamps=slova)
    s = list(s)
    return ' '.join(x.text.strip() for x in s), s

def cisty(t):
    t = re.sub(r'\[[^\]]*\]', ' ', t)
    t = unicodedata.normalize('NFD', t.lower())
    t = ''.join(c for c in t if unicodedata.category(c) != 'Mn')
    return re.sub(r'[^a-z0-9]+', ' ', t).strip()

def shoda(a, b):
    """Podobnost textu po písmenech, bez diakritiky a mezer (0–1)."""
    a, b = cisty(a).replace(' ', ''), cisty(b).replace(' ', '')
    return difflib.SequenceMatcher(None, a, b, autojunk=False).ratio() if a or b else 1.0

def mereni(p):
    import parselmouth
    from parselmouth.praat import call
    a = zvuk(p, 44100).astype(np.float64)
    s = parselmouth.Sound(a, 44100)
    f = s.to_pitch_ac(time_step=0.01, pitch_floor=45, pitch_ceiling=600)
    h = f.selected_array['frequency']; h = h[h > 0]
    ha = s.to_harmonicity_cc(0.01, 60)
    hv = ha.values[ha.values > -100]
    S = np.abs(np.fft.rfft(a * np.hanning(len(a)))) ** 2
    fr = np.fft.rfftfreq(len(a), 1 / 44100)
    m = (fr > 60) & (fr < 12000)
    cent = float((S[m] * fr[m]).sum() / S[m].sum())
    rms = 20 * np.log10(np.sqrt((a ** 2).mean()) + 1e-9)
    return {'s': round(len(a) / 44100, 2), 'f0': round(float(np.median(h)), 1) if len(h) else 0,
            'rozsah': round(float(12 * np.log2(np.percentile(h, 90) / np.percentile(h, 10))), 1) if len(h) > 5 else 0,
            'hnr': round(float(np.mean(hv)), 1) if len(hv) else 0, 'teziste': round(cent), 'rms': round(float(rms), 1),
            'znele': round(len(h) / max(1, len(f.selected_array['frequency'])), 2)}

if __name__ == '__main__':
    for p in sorted(Path(sys.argv[1]).glob('*.mp3')):
        t, _ = prepis(zvuk(p), sys.argv[2])
        print(p.stem, mereni(p), '|', t)
