#!/usr/bin/env python3
"""ElevenLabs z GitHub Actions: jediné místo, kde se používá klíč (tajná proměnná repa).

    python3 tools/hlasy/eleven.py hlasy/ukol.json vystup

Úkol je seznam kroků. `pruzkum` ověří klíč a vypíše účet, modely a hlasy; výsledek je zašifrovaný veřejným klíčem sešny,
protože repo i záznamy běhů jsou veřejné. `namluvit` udělá nahrávky podle seznamu replik. Klíč se nikdy nevypisuje.
"""
import base64, json, os, subprocess, sys, time, urllib.error, urllib.parse, urllib.request
from pathlib import Path

API = 'https://api.elevenlabs.io'
JMENA = ['ELEVENLABS_API_KEY', 'ELEVENLABS_KEY', 'ELEVENLABS', 'ELEVEN_LABS_API_KEY', 'ELEVENLABS_API', 'ELEVEN_API_KEY', 'XI_API_KEY']


def klic():
    """Najde klíč pod některým z obvyklých jmen. Vrací (jméno, hodnota); hodnota se nesmí nikam zapsat."""
    for j in JMENA:
        v = (os.environ.get(j) or '').strip()
        if v:
            return j, v
    return None, None


def dotaz(cesta, k, data=None, hlavicky=None, pokusy=4):
    """Jeden dotaz na API. Vrací (stav, tělo, hlavičky); při přetížení chvíli počká a zkusí to znovu."""
    h = {'xi-api-key': k, 'accept': '*/*'}
    telo = None
    if data is not None:
        telo = json.dumps(data, ensure_ascii=False).encode()
        h['content-type'] = 'application/json'
    h.update(hlavicky or {})
    for i in range(pokusy):
        try:
            with urllib.request.urlopen(urllib.request.Request(API + cesta, data=telo, headers=h), timeout=180) as r:
                return r.status, r.read(), dict(r.headers)
        except urllib.error.HTTPError as e:
            b = e.read()
            if e.code in (429, 500, 502, 503) and i < pokusy - 1:
                time.sleep(4 * (i + 1))
                continue
            return e.code, b, dict(e.headers)
        except (urllib.error.URLError, TimeoutError) as e:
            if i == pokusy - 1:
                return 0, str(e).encode(), {}
            time.sleep(4 * (i + 1))


def zasifruj(obsah, kam):
    """AES s náhodným klíčem, ten zašifrovaný veřejným RSA klíčem sešny. Přečte jen ten, kdo má soukromý klíč."""
    tady = Path(__file__).parent
    tajne = base64.b64encode(os.urandom(32))
    kam.with_suffix('.aes').write_bytes(
        subprocess.run(['openssl', 'enc', '-aes-256-cbc', '-pbkdf2', '-pass', 'env:P'], input=obsah,
                       env={**os.environ, 'P': tajne.decode()}, capture_output=True, check=True).stdout)
    kam.with_suffix('.klic').write_bytes(
        subprocess.run(['openssl', 'pkeyutl', '-encrypt', '-pubin', '-inkey', str(tady / 'verejny.pem'), '-pkeyopt',
                        'rsa_padding_mode:oaep'], input=tajne, capture_output=True, check=True).stdout)


def pruzkum(krok, k, kam):
    V = {}
    for jm, c in krok['dotazy'].items():
        s, b, _ = dotaz(c, k)
        try:
            V[jm] = {'stav': s, 'data': json.loads(b)}
        except ValueError:
            V[jm] = {'stav': s, 'text': b[:400].decode(errors='replace')}
        print(f'  {jm}: {s}')
    zasifruj(json.dumps(V, ensure_ascii=False).encode(), kam / krok.get('jmeno', 'pruzkum'))


def main():
    ukol, kam = json.loads(Path(sys.argv[1]).read_text()), Path(sys.argv[2])
    kam.mkdir(parents=True, exist_ok=True)
    jm, k = klic()
    stav = {'ukol': ukol.get('id'), 'klic': jm or 'chybí', 'kroky': []}
    if k:
        for krok in ukol['kroky']:
            print(krok['druh'], krok.get('jmeno', ''))
            {'pruzkum': pruzkum}[krok['druh']](krok, k, kam)
            stav['kroky'].append(krok['druh'])
    else:
        print('Klíč v tajných proměnných není.')
    (kam / 'stav.json').write_text(json.dumps(stav, ensure_ascii=False, indent=1))


if __name__ == '__main__':
    main()
