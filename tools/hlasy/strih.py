"""Rozstříhá nahrávku víc hlášek podle časů znaků. Hranice doladí podle ticha (nejtišší místo mezi větami)."""
import re, numpy as np

def useky(text, al):
    """[(začátek, konec, text bez značek)] pro odstavce oddělené prázdným řádkem."""
    ch, t0, t1 = al['characters'], al['character_start_times_seconds'], al['character_end_times_seconds']
    cely = ''.join(ch)
    out, pos = [], 0
    for odst in cely.split('\n\n'):
        i0 = cely.index(odst, pos); pos = i0 + len(odst)
        idx = list(range(i0, pos))
        # znaky uvnitř hranatých závorek nemluví
        v, uvnitr = [], False
        for i in idx:
            if ch[i] == '[': uvnitr = True
            if not uvnitr and ch[i].strip(): v.append(i)
            if ch[i] == ']': uvnitr = False
        out.append((t0[v[0]], t1[v[-1]], re.sub(r'\[[^\]]*\]\s*', '', odst).strip()))
    return out

def obalka(a, sr, okno=0.01):
    n = int(sr * okno); m = len(a) // n
    return 20 * np.log10(np.sqrt((a[:m * n].reshape(m, n) ** 2).mean(1)) + 1e-7)

def hranice(a, sr, U):
    """Střihy v nejtišším místě mezi koncem jedné a začátkem další hlášky; pak ořez ticha na krajích."""
    e = obalka(a, sr); f = 100
    B = [0.0]
    for (s0, k0, _), (s1, k1, _) in zip(U, U[1:]):
        i, j = int(max(s0, k0 - 0.12) * f), int(min(k1, s1 + 0.12) * f)
        j = max(j, i + 3); okno = e[i:j]
        # nejtišší 60ms úsek
        k = 6 if len(okno) > 8 else 2
        p = np.convolve(okno, np.ones(k) / k, 'valid')
        B.append((i + int(p.argmin()) + k / 2) / f)
    B.append(len(a) / sr)
    out = []
    for (x, y) in zip(B, B[1:]):
        q = e[int(x * f):int(y * f)]
        prah = max(q.max() - 38, -58)
        hl = np.where(q > prah)[0]
        s, k = (hl[0], hl[-1] + 1) if len(hl) else (0, len(q))
        out.append((max(x, x + s / f - 0.03), min(y, x + k / f + 0.09)))
    return out, B
