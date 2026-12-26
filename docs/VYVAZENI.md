# Vyvážení národů

Zadání (Ondřej, 22. 12. 2026): „dobre odlad, aby vsechny byly na bitevnim poli v dlouhych bitvach rovnocenne a zadna neziskala univerzalni
prevazujici vyhodu“, a znovu 23. 12.: „porovnani sil vsech ras, aby nektera nemela ultimatni univerzalni vyhodu nad vsemi ostatnimi“. Jedno
měření na to nestačí, každé umí něco zakrýt. Měří se proto tři věci a musí vyjít všechny, čtvrtá (výzkum) hlídá, aby jedna z nich
nestála na jediném vylepšení. Pátou si Ondřej vyžádal 24. 12.: nesmí platit „vykašli se na upgrady, stav jen základní jednotky – vyhraješ“.

| Co                                              | Nástroj              | Co by jiné měření zakrylo             | Jak dlouho   |
| ----------------------------------------------- | -------------------- | ------------------------------------- | ------------ |
| rané střety prvních jednotek bez výzkumu        | `tools/rane.mjs`     | bezmocný začátek                      | čtvrt minuty |
| **vojska, na která by nebyla odpověď**, hledaná | `tools/orakulum.mjs` | silné vojsko, které nikoho nenapadlo  | 45 minut     |
| co přidá který výzkum                           | `tools/vyzkum.mjs`   | jedno vylepšení, které rozhoduje samo | 9 minut      |
| celé partie počítačů na všech mapách            | `tools/otevreni.mjs` | hospodářství, mapy, stavby, výsadky   | 60 minut     |
| nerovné souboje: bez výzkumu, různé obtížnosti  | `tools/souboje.mjs`  | výzkum, který se nevyplatí            | 15 minut     |

**Jak číst čísla v prvních třech tabulkách.** Obě strany mají vojsko za stejné peníze. Číslo říká, o kolik lépe z bitvy vyšla strana v řádku:
0 je rovnost, ±1 naprostá převaha. **Rovnováha** je výsledek, když si obě strany vybírají složení co nejlíp (řešení maticové hry). Cíl
v dlouhých bitvách je do ±0,1. Výjimka je Pluton proti Benthosu, viz konec kapitoly 2.

## 1. Rané střety

Směsi prvních dvou jednotek každého národa, skupiny za 500, 1 000 a 1 600 rudy, světlo i tma.

Na začátku tvoří národy kolečko: Molot má navrch proti Benthosu, Benthos proti Plutonu a Pluton proti Molotu. Nikdo tedy nemá výhodu proti
oběma. Dotahovat ta čísla až k nule by celým partiím neprospělo, o výsledku rozhoduje kapitola 4.

<!-- tab:rane -->

| Dvojice          | Rovnováha | Průměr všech směsí |
| ---------------- | --------- | ------------------ |
| Molot – Benthos  | **+0,43** | +0,30              |
| Benthos – Pluton | **+0,10** | −0,13              |
| Pluton – Molot   | **+0,30** | +0,21              |

**Molot proti Benthos** (řádek: podíl jednotky Kordit, zbytek Thermit; sloupec: podíl Ocypode, zbytek Diadema)

|       | 0 %   | 25 %  | 50 %  | 75 %  | 100 % |
| ----- | ----- | ----- | ----- | ----- | ----- |
| 0 %   | +0,38 | +0,35 | +0,46 | +0,42 | +0,51 |
| 25 %  | +0,49 | +0,43 | +0,46 | +0,45 | +0,48 |
| 50 %  | +0,36 | +0,30 | +0,29 | +0,17 | 0,00  |
| 75 %  | +0,35 | +0,33 | +0,33 | +0,10 | −0,10 |
| 100 % | +0,46 | +0,43 | +0,39 | +0,05 | −0,31 |

**Benthos proti Pluton** (řádek: podíl jednotky Ocypode, zbytek Diadema; sloupec: podíl Paragon, zbytek Refractor)

|       | 0 %   | 25 %  | 50 %  | 75 %  | 100 % |
| ----- | ----- | ----- | ----- | ----- | ----- |
| 0 %   | −0,07 | −0,28 | −0,50 | −0,46 | −0,26 |
| 25 %  | −0,07 | −0,30 | −0,53 | −0,47 | −0,28 |
| 50 %  | −0,03 | −0,28 | −0,48 | −0,46 | −0,16 |
| 75 %  | +0,34 | +0,09 | −0,28 | −0,26 | +0,20 |
| 100 % | +0,44 | +0,30 | +0,10 | +0,14 | +0,40 |

**Pluton proti Molot** (řádek: podíl jednotky Paragon, zbytek Refractor; sloupec: podíl Kordit, zbytek Thermit)

|       | 0 %   | 25 %  | 50 %  | 75 %  | 100 % |
| ----- | ----- | ----- | ----- | ----- | ----- |
| 0 %   | +0,30 | +0,24 | +0,28 | +0,07 | −0,08 |
| 25 %  | +0,51 | +0,46 | +0,51 | +0,40 | +0,14 |
| 50 %  | +0,37 | +0,52 | +0,55 | +0,47 | +0,30 |
| 75 %  | +0,16 | +0,25 | +0,34 | +0,28 | +0,14 |
| 100 % | −0,20 | −0,29 | −0,17 | −0,08 | −0,19 |

<!-- /tab -->

## 2. Vojska, na která by nebyla odpověď

Dvě vojska za stejné peníze, k tomu pět vln posil, světlo se střídá s tmou. Střední fáze je bez letectva a kolosů a bez výzkumu nebo s půlkou,
pozdní má všechno. Helia smí být ve vojsku nejvýš asi pětina ceny, víc ho v partii na vojsko nezbude.

Vojska nevybírá člověk. Obě strany začnou třemi, odehrají je každé s každým a pak každá hledá nové, které porazí to, co druhá právě hraje:
zkusí dvacet dva kandidátů, pět nejlepších znovu, a co vyhraje, přidá do tabulky. Pořád dokola, dokud se dá něco najít. Vybraná vojska
tu do 24. 12. byla taky, jenže mezi nimi chybělo to nejlepší: **Diadema s Archelony a trochou Alpheů porážela v náhledu 2.4 každé vojsko, které
Molot ve střední fázi postavil** (rovnováha −0,42), a tabulka tvrdila, že je všechno v pořádku.

Univerzální vojsko by poznal řádek, ve kterém ani nejlepší odpověď nevyhrává.

<!-- tab:orakulum -->

| Dvojice          | Fáze    | Rovnováha | Vojsk v tabulce |
| ---------------- | ------- | --------- | --------------- |
| Molot – Benthos  | střední | **+0,06** | 5 × 5           |
| Benthos – Pluton | střední | **−0,15** | 5 × 5           |
| Pluton – Molot   | střední | **+0,04** | 4 × 5           |
| Molot – Benthos  | pozdní  | **−0,03** | 5 × 5           |
| Benthos – Pluton | pozdní  | **−0,18** | 5 × 5           |
| Pluton – Molot   | pozdní  | **+0,06** | 5 × 5           |

**Molot a Benthos, střední fáze**

| Kdo     | Silné vojsko                                    | Co na něj platí                                 | O kolik |
| ------- | ----------------------------------------------- | ----------------------------------------------- | ------- |
| Molot   | Kordit 75, Impaktor 25                          | Alpheus 40, Diadema 30, Archelon 20, Ocypode 10 | +0,12   |
| Molot   | Impaktor 65, Kordit 30, Thermit 5               | Ocypode 100                                     | +0,10   |
| Benthos | Diadema 60, Archelon 40                         | Kordit 85, Impaktor 15                          | +0,26   |
| Benthos | Alpheus 50, Diadema 35, Ocypode 10, Archelon 5  | Impaktor 75, Kordit 25                          | +0,29   |
| Benthos | Alpheus 40, Diadema 30, Archelon 20, Ocypode 10 | Impaktor 65, Kordit 30, Thermit 5               | +0,34   |
| Benthos | Ocypode 100                                     | Kordit 85, Impaktor 15                          | +0,32   |

**Benthos a Pluton, střední fáze**

| Kdo     | Silné vojsko                                    | Co na něj platí                                 | O kolik |
| ------- | ----------------------------------------------- | ----------------------------------------------- | ------- |
| Benthos | Alpheus 30, Archelon 30, Diadema 20, Ocypode 20 | Paragon 40, Slipstream 40, Refractor 20         | +0,20   |
| Benthos | Diadema 40, Alpheus 40, Archelon 20             | Paragon 50, Refractor 40, Slipstream 10         | +0,62   |
| Pluton  | Refractor 70, Paragon 20, Slipstream 10         | Archelon 40, Diadema 20, Alpheus 20, Ocypode 20 | −0,04   |
| Pluton  | Paragon 40, Slipstream 40, Refractor 20         | Diadema 50, Alpheus 50                          | +0,17   |

**Pluton a Molot, střední fáze**

| Kdo    | Silné vojsko                        | Co na něj platí                         | O kolik |
| ------ | ----------------------------------- | --------------------------------------- | ------- |
| Pluton | Refractor 55, Paragon 45            | Kordit 85, Impaktor 15                  | +0,05   |
| Pluton | Paragon 50, Pulsar 50               | Kordit 50, Megaton 35, Impaktor 15      | +0,20   |
| Pluton | Paragon 60, Refractor 20, Pulsar 20 | Kordit 74, Megaton 21, Impaktor 5       | +0,04   |
| Molot  | Kordit 74, Megaton 21, Impaktor 5   | Refractor 55, Paragon 45                | +0,06   |
| Molot  | Megaton 55, Kordit 30, Impaktor 15  | Refractor 45, Paragon 35, Slipstream 20 | +0,44   |
| Molot  | Kordit 85, Impaktor 15              | Paragon 50, Pulsar 50                   | +0,25   |

**Molot a Benthos, pozdní fáze**

| Kdo     | Silné vojsko                                    | Co na něj platí                                 | O kolik |
| ------- | ----------------------------------------------- | ----------------------------------------------- | ------- |
| Molot   | Kordit 58, Tokamak 32, Impaktor 11              | Archelon 42, Alpheus 32, Diadema 21, Ocypode 5  | +0,30   |
| Molot   | Impaktor 60, Kordit 40                          | Diadema 40, Archelon 30, Alpheus 20, Ocypode 10 | +0,10   |
| Benthos | Diadema 40, Archelon 30, Alpheus 20, Ocypode 10 | Kordit 58, Tokamak 32, Impaktor 11              | +0,01   |
| Benthos | Archelon 42, Alpheus 32, Diadema 21, Ocypode 5  | Impaktor 60, Kordit 40                          | +0,50   |

**Benthos a Pluton, pozdní fáze**

| Kdo     | Silné vojsko                                               | Co na něj platí                                | O kolik |
| ------- | ---------------------------------------------------------- | ---------------------------------------------- | ------- |
| Benthos | Alpheus 40, Diadema 35, Archelon 20, Ocypode 5             | Paragon 40, Refractor 30, Eclipse 30           | +0,21   |
| Pluton  | Refractor 40, Paragon 25, Pulsar 15, Eclipse 10, Vector 10 | Alpheus 40, Diadema 35, Archelon 20, Ocypode 5 | −0,16   |
| Pluton  | Refractor 40, Paragon 35, Pulsar 15, Eclipse 10            | Alpheus 40, Archelon 30, Diadema 25, Ocypode 5 | −0,03   |
| Pluton  | Paragon 40, Refractor 30, Eclipse 30                       | Diadema 85, Archelon 10, Alpheus 5             | +0,52   |

**Pluton a Molot, pozdní fáze**

| Kdo    | Silné vojsko                                                  | Co na něj platí                                   | O kolik |
| ------ | ------------------------------------------------------------- | ------------------------------------------------- | ------- |
| Pluton | Refractor 48, Paragon 24, Pulsar 24, Slipstream 5             | Kordit 85, Tokamak 10, Impaktor 5                 | +0,04   |
| Pluton | Refractor 48, Paragon 24, Pulsar 14, Eclipse 10, Slipstream 5 | Kordit 70, Impaktor 20, Solenoid 10               | +0,35   |
| Molot  | Kordit 85, Tokamak 10, Impaktor 5                             | Paragon 50, Pulsar 50                             | +0,22   |
| Molot  | Kordit 45, Tokamak 45, Solenoid 10                            | Refractor 48, Paragon 24, Pulsar 24, Slipstream 5 | +0,07   |
| Molot  | Kordit 70, Impaktor 20, Solenoid 10                           | Paragon 50, Pulsar 50                             | +0,50   |

<!-- /tab -->

**Pluton proti Benthosu** vychází za stejnou cenu o 15 až 18 setin líp. Je to schválně: v celých partiích to Benthos dorovná, protože se zadarmo hojí
a ztrácí míň dělníků (Pluton v desáté minutě průměrně osmnáct, Benthos dva až pět). Dokud Refractor neměl o dva body silnější ránu, vyhrával Benthos
62 % partií.

Podle stejných vojsk hraje i soupeř (`src/data/souhra.js`): vyjde ze svého oblíbeného, a když vidí, co staví nepřítel, přejde na to, které na to platí.
Helium si rozděluje do přihrádek, aby se dostalo i na drahé stroje.

## 3. Co přidá který výzkum

Tisíce bitev s náhodnými sadami výzkumů na obou stranách; číslo říká, o kolik jeden výzkum posune výsledek. Druhý stupeň stojí skoro dvakrát
tolik co první. Nejvíc dávají první stupně útoku a Anaerobiosis, kolem třetiny převahy, a je to tak schválně: kdo nezkoumá, má prohrávat. Víc
už by žádný dávat neměl, na jednom vylepšení nemá stát celá partie.

<!-- tab:vyzkum -->

| Národ   | Výzkum              | Cena | O kolik posune bitvu        |
| ------- | ------------------- | ---- | --------------------------- |
| Molot   | Wolframové jádro    | 175  | Benthos +0,33, Pluton +0,37 |
| Molot   | Hlaveň L/60         | 150  | Benthos +0,05, Pluton +0,17 |
| Molot   | Tříštivá munice     | 225  | Benthos +0,09, Pluton +0,19 |
| Molot   | Kompozitní pancíř   | 175  | Benthos +0,10, Pluton +0,08 |
| Molot   | Dálkoměr            | 200  | Benthos +0,08, Pluton +0,12 |
| Molot   | Wolframové jádro II | 325  | Benthos +0,21, Pluton +0,10 |
| Benthos | Hydrolasis          | 175  | Molot +0,22, Pluton +0,19   |
| Benthos | Radula              | 175  | Molot +0,19, Pluton +0,21   |
| Benthos | Anaerobiosis        | 400  | Molot +0,38, Pluton +0,40   |
| Benthos | Conotoxin           | 200  | Molot +0,08, Pluton +0,15   |
| Benthos | Radula II           | 325  | Molot +0,19, Pluton +0,14   |
| Benthos | Carapax             | 175  | Molot +0,14, Pluton +0,03   |
| Pluton  | Phase Alignment     | 175  | Molot +0,25, Benthos +0,27  |
| Pluton  | Perovskite Shell    | 175  | Molot +0,19, Benthos +0,17  |
| Pluton  | Superconductor      | 175  | Molot +0,13, Benthos +0,18  |
| Pluton  | Phase Alignment II  | 325  | Molot +0,19, Benthos +0,25  |
| Pluton  | Perovskite Shell II | 325  | Molot +0,17, Benthos +0,18  |
| Pluton  | Diamond Optics      | 200  | Molot +0,11, Benthos +0,04  |

<!-- /tab -->

Měřeno, když Anaerobiosis držela těla 0,55 s; teď je to 0,45 s, takže dává o něco míň, než ukazuje tabulka.

Podle téhle tabulky je seřazené i pořadí, ve kterém zkoumá soupeř (`LAB` v `src/sim/ai_plany.js`).

## 4. Celé partie počítačů

Obě strany hraje Velitel. Každá dvojice hraje každé otevření proti každému, z obou míst, se zahalenými místy a událostmi.

<!-- tab:partie -->

| Dvojice          | Výhry   | Podíl prvního | 95% interval | Podíl podle četnosti otevření |
| ---------------- | ------- | ------------- | ------------ | ----------------------------- |
| Molot – Benthos  | 59 : 66 | 47 %          | 39–56 %      | 45 %                          |
| Benthos – Pluton | 71 : 54 | 57 %          | 48–65 %      | 58 %                          |
| Pluton – Molot   | 71 : 48 | 60 %          | 51–68 %      | 60 %                          |

| Národ   | Výhry     | Podíl | otevření vyrovnané | otevření rychlý útok | otevření hospodářské |
| ------- | --------- | ----- | ------------------ | -------------------- | -------------------- |
| Molot   | 107 z 244 | 44 %  | 52 %               | 38 %                 | 41 %                 |
| Benthos | 137 z 250 | 55 %  | 72 %               | 38 %                 | 54 %                 |
| Pluton  | 125 z 244 | 51 %  | 64 %               | 44 %                 | 44 %                 |

| Mapa           | Molot | Benthos | Pluton |
| -------------- | ----- | ------- | ------ |
| Přehrada Sigma | 14    | 20      | 20     |
| Solné zrcadlo  | 14    | 19      | 19     |
| Ossarium       | 14    | 24      | 14     |
| Kaldera        | 19    | 16      | 19     |
| Acheron        | 13    | 19      | 21     |
| Lethe          | 18    | 23      | 10     |
| Relé Lambda    | 15    | 16      | 22     |

Partií 384, z toho 15 bez vítěze do 40 minut. Obvyklá délka 14 minut.

<!-- /tab -->

**Co z partií plyne a co ne**

- Interval počítá s nezávislými partiemi. Partie se stejným otevřením na stejné mapě se ale podobají, skutečná nejistota je o něco větší.
- Každá partie má vlastní semínko. Dřívější měření používala jedno pro všechny mapy a dvojice, takže se v nich opakovala stejná povaha
  soupeře (jak brzy a s jak velkým vojskem vyráží) a výsledek uhýbal o 6 až 12 bodů.
- Startovní místo: na mapách pro dva je vyrovnané (39 až 59 % pro první místo). Na Kaldeře vyhrávalo první místo 70 % partií, když oba
  začínali v sousedních rozích; proti sobě je to 27 z 53 a na Relé Lambda 26 z 48. Hra proto dva hráče na mapě pro čtyři staví proti sobě.
- Počítač nehraje jako člověk: neumí číhat, obcházet ani přesně načasovat útok podle světla. Kdo to umí, bude mít s Benthosem a Plutonem
  víc než podíl v tabulce. Proti lidem zatím vyvážení nikdo neměřil.

## 5. Nerovné souboje

Obě strany hraje počítač, ale jedna z nich hraje jinak.

<!-- tab:souboje -->

**Výhry první strany: jen základní jednotky bez výzkumu proti normální hře** (Přehrada Sigma, Solné zrcadlo, Ossarium, Lethe)

| První strana | proti Molot | proti Benthos | proti Pluton |
| ------------ | ----------- | ------------- | ------------ |
| Molot        | 0 z 8       | 1 z 8         | 1 z 8        |
| Benthos      | 3 z 8       | 0 z 8         | 1 z 8        |
| Pluton       | 8 z 16      | 2 z 16        | 4 z 16       |

| Partie skončila    | do 9 minut | 9 až 11 | 11 až 15 | nad 15 | celkem  | obvyklá délka |
| ------------------ | ---------- | ------- | -------- | ------ | ------- | ------------- |
| výhry první strany | 5 z 6      | 11 z 33 | 2 z 40   | 2 z 17 | 20 z 96 | 11 minut      |

**Výhry první strany: Stratég proti úrovni Velitel** (Kaldera)

| První strana | proti Molot | proti Benthos | proti Pluton |
| ------------ | ----------- | ------------- | ------------ |
| Molot        | 3 z 3       | 3 z 3         | 3 z 3        |
| Benthos      | 3 z 3       | 3 z 3         | 3 z 3        |
| Pluton       | 2 z 2       | 2 z 2         | 1 z 2        |

| Partie skončila    | do 9 minut | 9 až 11 | 11 až 15 | nad 15 | celkem  | obvyklá délka |
| ------------------ | ---------- | ------- | -------- | ------ | ------- | ------------- |
| výhry první strany | –          | 7 z 7   | 10 z 11  | 6 z 6  | 23 z 24 | 12 minut      |

<!-- /tab -->

**Jen základní jednotky bez výzkumu.** Ondřej 24. 12. 2026: nesmí platit „vykašli se na upgrady, stav jen základní jednotky, vyhraješ“. Taková strana smí
vyhrát jen brzkým útokem, dokud druhá zaplatila laboratoř a techniku a ještě z nich nic nemá.

Ve verzi 2.4.0 to neplatilo pro Pluton: vyhrál tak 28 ze 72 partií (39 %), Molot s Benthosem 6 ze 48.

**Co pomohlo: síla schovaná ve výzkumu.** Phase Alignment přidává Plutonu čtvrtinu rány za stupeň (dřív 18 %) a zbraně bez něj jsou o 6 % slabší. S prvním
výzkumem je Pluton stejně silný jako dřív, bez něj slabší: 23 výher z 96 (24 %). Benthos a Pluton s výzkumem ho teď porážejí ve čtyřech partiích z pěti, Molotu
to dělá potíže dál (13 z 32).

**Co by pomohlo víc, a zatím je to vypnuté.** Rozbor bitev (`tools/mereni/bitvy.mjs`) ukázal, že strana s výzkumem kolem šesté minuty sama vyrazí se slabším
vojskem k cizí základně, ztratí tam 800 až 1 300 surovin, obránce nic, a protiútok ji dorazí. Když Velitel poprvé vyráží až se čtyřmi výzkumy (`vycka`
v `ai_plany.js`), vyhraje strana bez výzkumu jen 10 partií z 93. V běžné hře ale tehdy Benthos porážel Pluton v 64 % a Pluton Molot v 68 % (202 partií). Část toho
dělají nová čísla Plutonu sama: bez čekání je to 57 a 60 % (258 partií) a rozdíl mezi oběma měřeními je v mezích náhody. Nejdřív se proto musí dorovnat obě
dvojice a teprve pak čekání zkusit znovu.

Nepomohlo: otočit vojsko před přesilou, srazit ho dohromady až u cizí základny, vázat lom paprsku Refractoru na výzkum, ubrat mu ránu proti lehkým strojům
a stavět halu pro těžké stroje později. Podrobnosti jsou v deníku.

**Obtížnosti.** Stratég těží o 15 % víc a zkoumá ve dvou laboratořích. Na Kaldeře s tím porazil Velitele 23 : 1. S dřívějšími třiceti procenty to bylo 21 : 0
a partie končila kolem desáté minuty, bez přídavku 6 : 7. Hospodářství tedy rozhoduje víc než cokoli jiného: patnáct procent surovin navíc je skoro jistá výhra.
Druhá laboratoř sama nepomůže.

## Tažení

Mise se vyvažují zvlášť, rovnost národů v nich není cílem. Za hráče hraje jednoduchý bot (`test/mise.mjs`), který neumí schopnosti ani
obcházení, takže je to spodní odhad pozorného hráče. Výhry z osmi partií na misi a obtížnost, v závorce verze 2.1:

| Mise          | Lehká | Střední | Těžká |
| ------------- | ----- | ------- | ----- |
| Studený start | 8 (8) | 8 (8)   | 8 (8) |
| Čtyři světla  | 8 (8) | 8 (8)   | 6 (4) |
| Rezonance     | 8 (8) | 8 (8)   | 7 (7) |
| Zlom          | 8 (8) | 7 (8)   | 7 (7) |

Chytřejší soupeř by z posledního _Zlomu_ na těžkou udělal zeď (jedna výhra z osmi). Vossova garda proto přišla o přídavek k těžbě.
_Čtyři světla_ na těžkou jsou záměrně nejtvrdší: útok proti času, vlny každých 78 vteřin.

## Co se kvůli číslům měnilo ve verzi 2.5

| Nález                                                 | Úprava                                                                                                                                                      |
| ----------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Pluton vyhrával i bez jediného výzkumu** (28 ze 72) | výzkum útoku +25 % za stupeň (18 %), všechny zbraně Plutonu o 6 % slabší: Paragon 16,5, Refractor 17,5, Slipstream 13, Pulsar 14,5, Vector 11,5, Eclipse 12 |

## Co se kvůli číslům měnilo ve verzi 2.4

Měřilo se už s transportéry a zvěří. V závorce je číslo z verze 2.3.

| Nález                                                                                         | Úprava                                                                                                                                     |
| --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| **Diadema s Archelony a trochou Alpheů porážela ve střední fázi každé vojsko Molotu**         | Diadema proti těžkým +2 (4), Alpheus škoda 21,5 (23)                                                                                       |
| **Kordit s Tokamakem a pár Solenoidy neměl v pozdní fázi u Plutonu odpověď** (−0,41)          | Refractor +12 a Pulsar +10 proti kolosům (nic), Tokamak škoda 41 (48) a 800 zdraví (860)                                                   |
| Pestré vojsko Plutonu s jedním Eclipse a Vectorem nemělo v pozdní fázi odpověď u Benthosu     | Eclipse škoda 13 (15), výzkum útoku dává Benthosu 12 % (10)                                                                                |
| **Anaerobiosis posouvala každou bitvu o polovinu převahy**, dvakrát víc než druhý nejsilnější | tělo bojuje po smrtelném zásahu 0,45 s (1 s), cena 200 + 200 (175 + 150), výzkum 90 s (70), soupeř na ni sahá až po Conotoxinu a Radule II |
| Vojsko kolosů Molotu nemělo odpověď ani u Benthosu                                            | Alpheus dává kolosům o 36 víc (nic)                                                                                                        |
| Ani kolosy Benthosu a Plutonu nesměly zůstat bez odpovědi                                     | Solenoid proti kolosům +18 (14); Cetus 950 zdraví (860), aby se vyplatil; Eclipse 440 zdraví (430)                                         |
| Impaktory vyhrávaly nad vším, co Pluton postavil                                              | Paragon +4 proti těžkým (nic), Pulsar škoda 15,5 (14) a +8 proti těžkým (6)                                                                |
| Pěchota Molotu neměla na Pluton nic zvláštního a v 7. až 11. minutě proti němu prohrávala     | oheň vyřadí štíty Plutonu o polovinu rychleji, Impaktor +6 proti sklu (nic)                                                                |
| Hromada Korditů porážela všechno, na co má Pluton helium                                      | střepiny Korditu berou okolí 15 % rány (40), Refractor škoda 18,5 (16,5) a +2 proti strojům (nic)                                          |
| Molotu se nevyplácelo nic kromě Korditu                                                       | Impaktor 320 zdraví (290), Thermit škoda 10 (9), Megaton 57 (52)                                                                           |
| Molot nosil do bitvy o desetinu slabší vojsko                                                 | hlavně opravený soupeř (viz 6. níže), Konvertor vytaví o 8 % víc iridia (6)                                                                |
| Pluton po 20. minutě vyhrával skoro všechno, vrt mu těží i po vyčerpání ložisek               | vrt 1,0 iridia za vteřinu (1,1)                                                                                                            |

**Co vypadalo jako síla národa, a nebyla to pravda.** Stojí za zapamatování, protože každá z těch chyb pohnula výsledkem partií o desítky bodů
a žádná nebyla v číslech jednotek:

1. Benthos nemohl založit základnu vedle dravců, ale soupeř to nevěděl a zkoušel to donekonečna. Partie ukazovaly, že prohrává s Molotem
   41 : 59.
2. Oprava mu stavbu vedle dravců dovolila, takže měl třetí základnu o minutu a půl dřív než ostatní a vyhrával 80 %. Dravce teď čistí každý.
3. Vojsko Benthosu na doupě sice došlo, ale dravci si ho nevšímají a ono jich taky ne, takže se vrátilo s prázdnou. Brzy vyhrával, pozdě
   hladověl.
4. Stavební plány soupeře se lišily národ od národa a nákup vojska šel podle soubojů dvojic. Partie pak měřily, jak dobře je napsaný plán.
5. Soupeř čekal u nepřítele stokrát větší vojsko, než měl (procenta místo podílů), a dokud neviděl všechno, stavěl skoro jen jeden druh.
   Pluton k tomu zakládal jednu Resonance Core za druhou, i když ty první stály bez helia. Proti Benthosu vyhrával 8 % partií.
6. Počítač směl mít nejvýš pět až šest dílen jednoho druhu. Molotu proto mezi devátou a třináctou minutou leželo ladem 570 až 960 iridia a každý
   přídavek k těžbě se ztratil ve skladu. Zároveň zakládal třetí a čtvrtý Kombinát, i když ty první půlku času stály. Než jsem na to přišla, dostal Molot
   těžbu +18 %, Kordit ránu proti sklu a Benthos daň z nákladu. Po opravě se všechno vrátilo skoro na původní čísla.

**A co vypadalo jako výsledek, a byla to náhoda.** Měření se stejným semínkem hraje tytéž partie. Tři „nezávislá“ kola 24. 12. byla jedno a totéž
a interval vyšel skoro dvakrát užší, než byl doopravdy: dvojice Benthos–Pluton měla 29 : 7, s novými semínky 12 : 11 a 12 : 23. Každé kolo tedy
potřebuje nové číslo semínka. A 32 partií nerozliší 40 % od 60 %.

Proto se před laděním čísel vždycky nejdřív porovná hospodářství v míru (kolik kdo do osmé minuty vytěží), co soupeř opravdu nakupuje a kolik
mu zbývá ve skladu (`tools/mereni/procne.mjs`, `rozpzak.mjs`).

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

1. Podívej se, jestli partie nerozhoduje hospodářství nebo rozum soupeře, viz šest chyb výš.
2. Najdi vojska bez odpovědi: `node tools/orakulum.mjs vse --kol 4 --json out/o.json --zapis out/o.jsonl` (45 minut).
3. Zjisti, která čísla rovnováhou hýbou, všechna naráz: `node tools/orakulum.mjs --znovu out/o.json --citlivost '{"vyhen.w.dmg":[38,45], …}' --n 1700`
   (7 minut). Hledej číslo, které pohne jednou dvojicí a druhou nechá být.
4. Zkus je: `node tools/orakulum.mjs --znovu out/o.json --uprav '{"vyhen.w.dmg":41}'` (2 minuty). Skutečný posun bývá větší než součet z tabulky,
   protože si strany vybírají jiná vojska.
5. Zapiš je do `src/data/units.js` a **hledej znovu** (`--json` se stejným souborem začne z vojsk, která už zná). Na nová čísla si obě strany
   najdou nová vojska a rovnováha se zase kousek pohne.
6. Pusť `node tools/duely.mjs` (tabulka protiváh v nápovědě), výsledek hledání ulož jako `docs/mereni/orakulum.json` a z bitev, které přitom vznikly,
   nauč soupeře nakupovat: `node tools/smesi.mjs --model out/o.jsonl … --zapis`.
7. Přeměř všechny vrstvy (příkazy jsou v hlavičce `tools/vyvazeni.py`) a pusť `python3 tools/vyvazeni.py`, vloží tabulky sem.
8. `npm test`, projdi boty tažení (`npm run tazeni`, asi minuta), zvedni `RULES` v `src/game/ukladani.js`.

Slepé cesty jsou v deníku (`.std/journal.jsonl`) a v `docs/PREDAVKA_2026-12-22.md`.
