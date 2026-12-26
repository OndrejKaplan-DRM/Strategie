# Pomocné skripty měření

Jednorázové sondy z ladění verze 2.4, psané rychle a bez úpravy vzhledu (ESLint ani Prettier je nehlídá). Cesty čekají repo v `/home/claude/svetlolom`, některé
přijmou jiné zdrojáky přes proměnnou `SRC`. Trvalé nástroje jsou o složku výš.

| Skript | Otázka |
| --- | --- |
| `rozpar.mjs`, `rozpzak.mjs`, `rozpocet.mjs` | kolik kdo vytěží a za co utratí |
| `procne.mjs`, `procstoji.mjs`, `vyrobny.mjs` | proč stojí dílny a leží suroviny |
| `casova.mjs`, `milniky.mjs` | průběh partie po minutách |
| `vlny.mjs`, `staryAI.mjs` | útoky a síla nového soupeře proti starému |
| `arena.mjs`, `boje.mjs` | skutečné bitvy z partií přehrané na rovině |
| `vazene.py`, `prubeh.py`, `regrese.py`, `rozpad.py` | čtení výsledků `tools/otevreni.mjs` |
| `ab.mjs`, `soucet.py` | dvě chování soupeře proti sobě: `node ab.mjs hut-hut,chor-chor hraz,zebra 301,302 '{"takt":1}' '{}'` (přepíše položky z `DIFFS`, umí i posun haly `techOd`) |
| `bitvy.mjs`, `prubeh_zaklad.mjs` | partie bez výzkumu: kde a s jakými vojsky se bojovalo, průběh po minutách |
