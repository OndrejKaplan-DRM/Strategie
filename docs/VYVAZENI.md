# Vyvážení národů

Zadání (Ondřej, 22. 12. 2026): „dobre odlad, aby vsechny byly na bitevnim poli v dlouhych bitvach rovnocenne a zadna neziskala univerzalni
prevazujici vyhodu“. Jedno měření na to nestačí: národ může být v dlouhé bitvě vyrovnaný, a přitom bezmocný v páté minutě. Měří se proto
tři věci a musí vyjít všechny.

| Co | Nástroj | Jak dlouho |
| --- | --- | --- |
| rané střety prvních jednotek bez výzkumu | `tools/rane.mjs` | čtvrt minuty |
| dlouhé bitvy celých vojsk s posilami | `tools/vojska.mjs` | 4 minuty |
| celé partie počítačů na všech mapách | `tools/otevreni.mjs` | hodina a víc |

**Jak číst čísla v prvních dvou tabulkách.** Obě strany mají vojsko za stejné peníze. Číslo říká, o kolik lépe z bitvy vyšla strana v řádku:
0 je rovnost, ±1 naprostá převaha. **Rovnováha** je výsledek, když si obě strany vybírají složení co nejlíp (řešení maticové hry); cíl je
do ±0,15. Univerzální vojsko by poznal řádek bez jediného záporného čísla nebo sloupec bez kladného.

## 1. Rané střety

Směsi prvních dvou jednotek každého národa, skupiny za 500, 1 000 a 1 600 rudy, světlo i tma.

<!-- tab:rane -->
<!-- /tab -->

## 2. Dlouhé bitvy

Dvě vojska, k tomu pět vln posil, světlo se střídá s tmou, tři stupně výzkumu. Každé složení jednoho národa se utká s každým složením
druhého v devíti podmínkách a se střídáním stran. Sloupce podle výzkumu jsou prosté průměry přes všechna složení.

<!-- tab:vojska -->
<!-- /tab -->

## 3. Celé partie počítačů

Obě strany hraje Velitel. Každá dvojice hraje každé otevření proti každému, z obou míst, se zahalenými místy a událostmi.

<!-- tab:partie -->
<!-- /tab -->

**Co z partií plyne a co ne**

- Interval počítá s nezávislými partiemi. Partie se stejným otevřením na stejné mapě se ale podobají, skutečná nejistota je o něco větší.
- Počítač nehraje jako člověk: neumí číhat, obcházet ani přesně načasovat útok podle světla. Kdo to umí, bude mít s Benthosem a Plutonem
  víc než podíl v tabulce. Proti lidem zatím vyvážení nikdo neměřil.
- Mise tažení se vyvažují zvlášť, tam rovnováha není cílem.

## Co se kvůli číslům měnilo ve verzi 2.1

| Nález | Úprava |
| --- | --- |
| Mobula nezraňovala pozemní cíle (chyba v dopadu střely od verze 1) | opraveno, hlídá `test/pravidla.mjs` |
| Rané střety: Benthos za stejnou cenu prohrával s Molotem o 0,72 a s Plutonem o 0,40 | nová čísla všech šesti prvních jednotek, Thermit nepálí celou řadu plnou silou |
| Plný výzkum: Benthos vedl nad Molotem o 0,40 | výzkum útoku má každý národ jinak silný a Wolframové jádro proráží pancíř |
| Aerostat prohrával v každém složení | víc zdraví, pancíře i škody, rychlejší |
| Kolosové (Tokamak, Cetus, Eclipse) bez protiváhy | o něco slabší; Solenoid, Mobula a Vector jsou na letce silnější |
| Anaerobiosis a Hydrolasis dělaly z Benthosu jasného vítěze | vteřina boje po smrtelném zásahu místo dvou, slabší hojení |
| Rozptyl Molotu bral víc, než velké ráže dávaly | větší škoda Kordit, Megaton, Impaktor |
| Rychlý útok Benthosu nevyhrál ani jednou | soupeř vyráží s menší první vlnou a loví těžaře |
| Partie se stejným začátkem dopadaly skoro stejně | soupeř vyráží pokaždé jindy a s jinak velkým vojskem |

## Když chceš ladit dál

1. Čísla zkoušej nejdřív bez zápisu: `node tools/rane.mjs --zkus '{"topic.hp": 95}'`. Když nevíš, kterým směrem, nech je hledat:
   `node tools/rane.mjs --hledej 300` zkouší změny, hodnotí všechny tři dvojice najednou a vypisuje každé zlepšení.
2. Zapiš do `src/data/units.js` a pusť `node tools/duely.mjs`: přepočítá tabulku, podle které soupeř vybírá protiváhy.
3. Přeměř všechny tři vrstvy (příkazy jsou v hlavičce `tools/vyvazeni.py`) a pusť `python3 tools/vyvazeni.py`, vloží tabulky sem.
4. `npm test`, projdi boty tažení (`node test/mise.mjs pec 1 1` a další tři mise), zvedni `RULES` v `src/game/ukladani.js`.

Slepé cesty jsou v deníku (`.std/journal.jsonl`) a v `docs/PREDAVKA_2026-12-22.md`.
