# Surové hlasy Dinferna

Nahrávky ElevenLabs (Eleven v4, 23. 12. 2026) bez efektů, tak jak přišly: jedna nahrávka = všechny hlášky jedné role za sebou. Hra je
rozstříhá a zpracuje podle národa. Větev existuje proto, aby změna efektů nestála žádné kredity a aby hra měla zálohu, kdyby majitel
některý hlas z knihovny stáhl.

- `nahravky-1`: všechny role, `<role>.mp3` v řeči národa, `<role>_cs.mp3` česky, `m1_…` až `m4_…` příběh tažení.
- `nahravky-2`: vypravěč zadání misí a tři hlášky poradců, které nahradily starší (mají přednost před složkou 1).
- `nahravky-3`: patnáct rolí novými hlasy, které Ondřej vybral poslechem 23. 12. 2026 (mají přednost před oběma). Starší hlasy zůstaly ve složce 1,
  návrat nic nestojí.
- `*_casy.json`: text s pokyny a čas každého znaku, podle nich se stříhá. `kontrola.json`: co v nahrávce opravdu zazní (přepis Whisperem).

Použití ve větvi `main` (podrobně `docs/ZVUK.md`, část Hlasy):

    git clone --depth 1 --branch hlasy https://github.com/OndrejKaplan-DRM/Strategie.git /tmp/hlasy
    python3 tools/hlasy/kontrola.py /tmp/hlasy/nahravky-1 --bez-prepisu     # rozstříhá do cut/ (totéž pro nahravky-2 a 3)
    python3 tools/hlasy/sestav.py /tmp/hlasy/nahravky-1 /tmp/hlasy/nahravky-2 /tmp/hlasy/nahravky-3

Kdo kterou roli mluví, je v `tools/hlasy/rezie.py`. Hlasy vytvořil model, nejde o nahrávky herců. Nahrávky patří ke hře a nejsou volně
k použití jinde, ani k výrobě kopií hlasů.
