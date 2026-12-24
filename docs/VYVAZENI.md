# Vyvážení národů

Zadání (Ondřej, 22. 12. 2026): „dobre odlad, aby vsechny byly na bitevnim poli v dlouhych bitvach rovnocenne a zadna neziskala univerzalni
prevazujici vyhodu“, a znovu 23. 12.: „porovnani sil vsech ras, aby nektera nemela ultimatni univerzalni vyhodu nad vsemi ostatnimi“. Jedno
měření na to nestačí, každé umí něco zakrýt. Měří se proto čtyři věci a musí vyjít všechny.

| Co                                       | Nástroj              | Co by jiné měření zakrylo                  | Jak dlouho   |
| ---------------------------------------- | -------------------- | ------------------------------------------ | ------------ |
| rané střety prvních jednotek bez výzkumu | `tools/rane.mjs`     | bezmocný začátek                           | čtvrt minuty |
| dlouhé bitvy vybraných vojsk s posilami  | `tools/vojska.mjs`   | vojsko, na které není odpověď              | 4 minuty     |
| nejlepší vojska, **na která je helium**  | `tools/smesi.mjs`    | národ, který má dobrá vojska jen na papíře | 12 minut     |
| celé partie počítačů na všech mapách     | `tools/otevreni.mjs` | hospodářství, mapy, stavby, výsadky        | 40 minut     |

**Jak číst čísla v prvních třech tabulkách.** Obě strany mají vojsko za stejné peníze. Číslo říká, o kolik lépe z bitvy vyšla strana v řádku:
0 je rovnost, ±1 naprostá převaha. **Rovnováha** je výsledek, když si obě strany vybírají složení co nejlíp (řešení maticové hry). Cíl
v dlouhých bitvách je do ±0,15. Univerzální vojsko by poznal řádek bez jediného záporného čísla nebo sloupec bez kladného.

## 1. Rané střety

Směsi prvních dvou jednotek každého národa, skupiny za 500, 1 000 a 1 600 rudy, světlo i tma.

Na začátku tvoří národy kolečko: Molot má navrch proti Benthosu, Benthos proti Plutonu a Pluton proti Molotu. Nikdo tedy nemá výhodu proti
oběma. Dotahovat ta čísla až k nule by celým partiím neprospělo: Molot staví dělníky, kteří mezitím netěží, a v páté minutě má vojsko
o 10–15 % menší, takže za stejnou cenu musí být o něco silnější. O výsledku rozhoduje kapitola 4.

<!-- tab:rane -->

| Dvojice          | Rovnováha | Průměr všech směsí |
| ---------------- | --------- | ------------------ |
| Molot – Benthos  | **+0,31** | +0,24              |
| Benthos – Pluton | **+0,14** | −0,09              |
| Pluton – Molot   | **+0,23** | +0,30              |

**Molot proti Benthos** (řádek: podíl jednotky Kordit, zbytek Thermit; sloupec: podíl Ocypode, zbytek Diadema)

|       | 0 %   | 25 %  | 50 %  | 75 %  | 100 % |
| ----- | ----- | ----- | ----- | ----- | ----- |
| 0 %   | +0,32 | +0,27 | +0,35 | +0,33 | +0,39 |
| 25 %  | +0,46 | +0,34 | +0,38 | +0,30 | +0,32 |
| 50 %  | +0,34 | +0,20 | +0,25 | +0,05 | −0,10 |
| 75 %  | +0,36 | +0,31 | +0,28 | +0,06 | −0,16 |
| 100 % | +0,46 | +0,44 | +0,38 | +0,05 | −0,31 |

**Benthos proti Pluton** (řádek: podíl jednotky Ocypode, zbytek Diadema; sloupec: podíl Paragon, zbytek Vector)

|       | 0 %   | 25 %  | 50 %  | 75 %  | 100 % |
| ----- | ----- | ----- | ----- | ----- | ----- |
| 0 %   | −0,08 | −0,27 | −0,51 | −0,48 | −0,27 |
| 25 %  | +0,05 | −0,25 | −0,52 | −0,50 | −0,28 |
| 50 %  | +0,18 | −0,15 | −0,47 | −0,45 | −0,15 |
| 75 %  | +0,46 | +0,17 | −0,21 | −0,20 | +0,19 |
| 100 % | +0,50 | +0,40 | +0,14 | +0,16 | +0,40 |

**Pluton proti Molot** (řádek: podíl jednotky Paragon, zbytek Vector; sloupec: podíl Kordit, zbytek Thermit)

|       | 0 %   | 25 %  | 50 %  | 75 %  | 100 % |
| ----- | ----- | ----- | ----- | ----- | ----- |
| 0 %   | +0,35 | +0,17 | +0,24 | +0,14 | −0,07 |
| 25 %  | +0,63 | +0,49 | +0,52 | +0,40 | +0,08 |
| 50 %  | +0,62 | +0,61 | +0,59 | +0,46 | +0,23 |
| 75 %  | +0,45 | +0,49 | +0,51 | +0,38 | +0,10 |
| 100 % | +0,14 | +0,12 | +0,19 | +0,02 | −0,24 |

<!-- /tab -->

## 2. Dlouhé bitvy

Dvě vojska, k tomu pět vln posil, světlo se střídá s tmou, tři stupně výzkumu. Každé složení jednoho národa se utká s každým složením
druhého v devíti podmínkách a se střídáním stran. Sloupce podle výzkumu jsou prosté průměry přes všechna složení.

<!-- tab:vojska -->

| Dvojice          | Rovnováha | Bez výzkumu | Půlka výzkumů | Všechny výzkumy |
| ---------------- | --------- | ----------- | ------------- | --------------- |
| Molot – Benthos  | **+0,14** | −0,12       | +0,24         | −0,02           |
| Benthos – Pluton | **−0,02** | +0,01       | −0,18         | +0,08           |
| Pluton – Molot   | **−0,05** | +0,06       | −0,06         | +0,04           |

**Molot proti Benthos**

| Molot ↓ Benthos → | roj   | krunýře | výstřely | obři  | vzduch | směs  |
| ----------------- | ----- | ------- | -------- | ----- | ------ | ----- |
| pěchota           | +0,60 | −0,04   | −0,31    | −0,08 | +0,65  | −0,20 |
| obrněnci          | −0,07 | −0,30   | +0,06    | +0,14 | +0,62  | 0,00  |
| dělostřelba       | +0,15 | +0,08   | −0,08    | −0,19 | +0,08  | −0,20 |
| obři              | +0,54 | +0,24   | +0,34    | +0,46 | −0,06  | +0,26 |
| vzduch            | −0,04 | −0,85   | +0,42    | −0,11 | +0,51  | −0,68 |
| protiletadlo      | −0,15 | −0,80   | −0,76    | +0,40 | +0,50  | −0,55 |
| směs              | +0,21 | −0,04   | +0,22    | +0,13 | +0,27  | +0,03 |

**Benthos proti Pluton**

| Benthos ↓ Pluton → | úder  | paprsky | pulsary | obři  | vzduch | směs  |
| ------------------ | ----- | ------- | ------- | ----- | ------ | ----- |
| roj                | +0,01 | +0,62   | −0,66   | +0,07 | +0,69  | −0,07 |
| krunýře            | −0,30 | +0,18   | −0,38   | +0,26 | +0,43  | −0,20 |
| výstřely           | +0,71 | +0,68   | −0,08   | −0,42 | −0,54  | −0,14 |
| obři               | −0,23 | −0,42   | +0,09   | −0,12 | −0,53  | −0,04 |
| vzduch             | −0,72 | −0,76   | +0,27   | +0,18 | −0,12  | +0,38 |
| směs               | −0,09 | +0,02   | +0,01   | +0,09 | +0,14  | −0,11 |

**Pluton proti Molot**

| Pluton ↓ Molot → | pěchota | obrněnci | dělostřelba | obři  | vzduch | protiletadlo | směs  |
| ---------------- | ------- | -------- | ----------- | ----- | ------ | ------------ | ----- |
| úder             | −0,28   | −0,24    | +0,02       | −0,38 | +0,35  | +0,60        | 0,00  |
| paprsky          | −0,28   | −0,58    | −0,38       | −0,36 | +0,49  | +0,74        | −0,05 |
| pulsary          | +0,43   | 0,00     | −0,19       | −0,18 | +0,01  | +0,66        | +0,08 |
| obři             | +0,11   | −0,17    | +0,45       | +0,14 | +0,24  | −0,02        | +0,42 |
| vzduch           | −0,66   | −0,83    | +0,11       | +0,38 | −0,20  | −0,57        | +0,02 |
| směs             | +0,17   | +0,04    | +0,23       | −0,19 | +0,17  | +0,17        | +0,11 |

<!-- /tab -->

## 3. Nejlepší vojska, na která je helium

Tabulka nahoře počítá s vojskem za stejné peníze, jenže v partii je helia málo: na vojsko z něj připadne asi pětina ceny. Kolosů, Pulsarů
a Megatonů si proto nikdo nemůže koupit, kolik chce, a rozhoduje, co národ postaví hlavně z iridia. Tohle měření odehraje tisíce bitev
úplně náhodných směsí, naučí se z nich, co která jednotka smíšenému vojsku přidá, a najde nejlepší vojska obou stran s touhle mezí.

<!-- tab:smesi -->

<!-- /tab -->

Podle stejných tabulek (`src/data/souhra.js`) nakupuje i soupeř: vyjde ze základního vojska, uhne k tomu, co platí na jednotky, které viděl,
a helium si rozděluje do přihrádek, aby se dostalo i na drahé stroje.

## 4. Celé partie počítačů

Obě strany hraje Velitel. Každá dvojice hraje každé otevření proti každému, z obou míst, se zahalenými místy a událostmi.

<!-- tab:partie -->

| Dvojice          | Výhry     | Podíl prvního | 95% interval |
| ---------------- | --------- | ------------- | ------------ |
| Molot – Benthos  | 111 : 105 | 51 %          | 45–58 %      |
| Benthos – Pluton | 102 : 112 | 48 %          | 41–54 %      |
| Pluton – Molot   | 99 : 111  | 47 %          | 41–54 %      |

| Národ   | Výhry     | Podíl | otevření vyrovnané | otevření rychlý útok | otevření hospodářské |
| ------- | --------- | ----- | ------------------ | -------------------- | -------------------- |
| Molot   | 222 z 426 | 52 %  | 59 %               | 35 %                 | 63 %                 |
| Benthos | 207 z 430 | 48 %  | 62 %               | 36 %                 | 47 %                 |
| Pluton  | 211 z 424 | 50 %  | 56 %               | 48 %                 | 45 %                 |

| Mapa           | Molot | Benthos | Pluton |
| -------------- | ----- | ------- | ------ |
| Přehrada Sigma | 35    | 31      | 41     |
| Solné zrcadlo  | 40    | 34      | 30     |
| Ossarium       | 31    | 39      | 37     |
| Kaldera        | 30    | 39      | 38     |
| Acheron        | 40    | 36      | 31     |
| Lethe          | 46    | 28      | 34     |

Partií 648, z toho 8 bez vítěze do 40 minut. Obvyklá délka 12 minut.

<!-- /tab -->

**Co z partií plyne a co ne**

- Interval počítá s nezávislými partiemi. Partie se stejným otevřením na stejné mapě se ale podobají, skutečná nejistota je o něco větší.
- Každá partie má vlastní semínko. Dřívější měření používala jedno pro všechny mapy a dvojice, takže se v nich opakovala stejná povaha
  soupeře (jak brzy a s jak velkým vojskem vyráží) a výsledek uhýbal o 6 až 12 bodů.
- Startovní místo: na mapách pro dva je vyrovnané (39 až 59 % pro první místo). Na Kaldeře vyhrávalo první místo 70 % partií, když oba
  začínali v sousedních rozích; proti sobě je to 27 z 53 a na Relé Lambda 26 z 48. Hra proto dva hráče na mapě pro čtyři staví proti sobě.
- Počítač nehraje jako člověk: neumí číhat, obcházet ani přesně načasovat útok podle světla. Kdo to umí, bude mít s Benthosem a Plutonem
  víc než podíl v tabulce. Proti lidem zatím vyvážení nikdo neměřil.

## Tažení

Mise se vyvažují zvlášť, rovnost národů v nich není cílem. Za hráče hraje jednoduchý bot (`test/mise.mjs`), který neumí schopnosti ani
obcházení, takže je to spodní odhad pozorného hráče. Výhry z osmi partií na misi a obtížnost, v závorce verze 2.1:

| Mise          | Lehká | Střední | Těžká |
| ------------- | ----- | ------- | ----- |
| Studený start | 8 (8) | 8 (8)   | 8 (8) |
| Čtyři světla  | 8 (8) | 8 (8)   | 5 (4) |
| Rezonance     | 8 (8) | 8 (8)   | 6 (7) |
| Zlom          | 8 (8) | 8 (8)   | 7 (7) |

Chytřejší soupeř by z posledního _Zlomu_ na těžkou udělal zeď (jedna výhra z osmi). Vossova garda proto přišla o přídavek k těžbě.
_Čtyři světla_ na těžkou jsou záměrně nejtvrdší: útok proti času, vlny každých 78 vteřin.

## Co se kvůli číslům měnilo ve verzi 2.4

Měřilo se už s transportéry a zvěří. První kolo (23. 12. večer) spravilo vojska bez odpovědi, druhé (24. 12. v noci) to, co tabulka
vybraných vojsk neviděla. V závorce je číslo z verze 2.3.

| Nález                                                                          | Úprava                                                                                                            |
| ------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| Vojsko kolosů Molotu nemělo u Benthosu odpověď                                 | Alpheus dává kolosům o 36 víc (nic); Tokamak 800 zdraví (860) a škoda 45 (48)                                     |
| Ani kolosy Benthosu a Plutonu nesměly zůstat bez odpovědi                      | Solenoid proti kolosům +18 (14); Cetus 950 zdraví (860), aby se vyplatil; Eclipse škoda 14 (15), 440 zdraví (430) |
| Impaktory vyhrávaly nad vším, co Pluton postavil                               | Paragon +4 proti těžkým (nic), Pulsar škoda 15,5 (14) a +8 proti těžkým (6)                                       |
| Smíšené vojsko Molotu porážel Benthos jen o vlásek                             | Archelon 370 zdraví (355) a +5 proti těžkým (nic), Diadema +4,5 (4)                                               |
| Pěchota Molotu neměla na Pluton nic zvláštního                                 | oheň vyřadí štíty Plutonu o polovinu rychleji                                                                     |
| **Hromada Korditů porážela všechno, na co má Pluton helium** (rovnováha −0,29) | střepiny Korditu berou okolí 15 % rány (40), Refractor +4 proti strojům (nic)                                     |
| Molotu se nevyplácelo nic kromě Korditu                                        | Impaktor 320 zdraví (290), Thermit škoda 10 (9), Megaton 57 (52)                                                  |
| Samotné hejno Ocypodů bylo na začátku nejlepší vojsko proti oběma              | Ocypode 70 zdraví (77)                                                                                            |

**Čtyři chyby, které vypadaly jako síla národa.** Stojí za zapamatování, protože každá pohnula výsledkem partií o desítky bodů a žádná
nebyla v číslech jednotek:

1. Benthos nemohl založit základnu vedle dravců, ale soupeř to nevěděl a zkoušel to donekonečna. Partie ukazovaly, že prohrává s Molotem
   41 : 59.
2. Oprava mu stavbu vedle dravců dovolila, takže měl třetí základnu o minutu a půl dřív než ostatní a vyhrával 80 %. Dravce teď čistí každý.
3. Vojsko Benthosu na doupě sice došlo, ale dravci si ho nevšímají a ono jich taky ne, takže se vrátilo s prázdnou. Brzy vyhrával, pozdě
   hladověl.
4. Stavební plány soupeře se lišily národ od národa a nákup vojska šel podle soubojů dvojic. Partie pak měřily, jak dobře je napsaný plán.

Proto se před laděním čísel vždycky nejdřív porovná hospodářství v míru (kolik kdo do osmé minuty vytěžil): když se liší o víc než pár
procent, není na vině žádná jednotka.

## Co se kvůli číslům měnilo ve verzi 2.1

| Nález                                                                               | Úprava                                                                               |
| ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Mobula nezraňovala pozemní cíle (chyba v dopadu střely od verze 1)                  | opraveno, hlídá `test/pravidla.mjs`                                                  |
| Rané střety: Benthos za stejnou cenu prohrával s Molotem o 0,72 a s Plutonem o 0,40 | nová čísla všech šesti prvních jednotek, Thermit nepálí celou řadu plnou silou       |
| Celé partie: Molot vyhrával jen 44 %                                                | Konvertor vytaví z rudy o 6 % víc (dřív o 3 %); sílu bitev za stejnou cenu to nemění |
| Kaldera a Relé Lambda ve dvou: první místo mělo výhodu                              | dva hráči začínají proti sobě                                                        |
| Plný výzkum: Benthos vedl nad Molotem o 0,40                                        | výzkum útoku má každý národ jinak silný a Wolframové jádro proráží pancíř            |
| Aerostat prohrával v každém složení                                                 | víc zdraví, pancíře i škody, rychlejší                                               |
| Kolosové (Tokamak, Cetus, Eclipse) bez protiváhy                                    | o něco slabší; Solenoid, Mobula a Vector jsou na letce silnější                      |
| Anaerobiosis a Hydrolasis dělaly z Benthosu jasného vítěze                          | vteřina boje po smrtelném zásahu místo dvou, slabší hojení                           |
| Rozptyl Molotu bral víc, než velké ráže dávaly                                      | větší škoda Kordit, Megaton, Impaktor                                                |
| Rychlý útok Benthosu nevyhrál ani jednou                                            | soupeř vyráží s menší první vlnou a loví těžaře                                      |
| Partie se stejným začátkem dopadaly skoro stejně                                    | soupeř vyráží pokaždé jindy a s jinak velkým vojskem                                 |

## Když chceš ladit dál

1. Podívej se, jestli partie nerozhoduje hospodářství nebo rozum soupeře, viz čtyři chyby výš.
2. Zjisti, co která změna udělá, všechny naráz: do souboru zapiš čísla a rozsahy, ve kterých se smějí hýbat
   (`{"nytar.strepiny": [0.1, 0.4], "beran.hp": [278, 335]}`), pusť `node tools/ladeni.mjs hraj` (12 minut na dvou jádrech) a
   `node tools/ladeni.mjs hledej`. Vypíše účinek každého čísla a nejmenší sadu změn, po které jsou národy vyrovnané. Je to návrh:
   zaokrouhli ho, ověř přes `zkus` a potom **novými bitvami** (`tools/smesi.mjs`), model se ve svých vlastních datech plete ve svůj prospěch.
3. Zapiš čísla do `src/data/units.js`, pusť `node tools/duely.mjs` (tabulka protiváh v nápovědě) a `tools/smesi.mjs --model … --zapis`
   (podle ní nakupuje soupeř).
4. Přeměř všechny čtyři vrstvy (příkazy jsou v hlavičce `tools/vyvazeni.py`) a pusť `python3 tools/vyvazeni.py`, vloží tabulky sem.
5. `npm test`, projdi boty tažení (`npm run tazeni`, asi minuta), zvedni `RULES` v `src/game/ukladani.js`.

Slepé cesty jsou v deníku (`.std/journal.jsonl`) a v `docs/PREDAVKA_2026-12-22.md`.
