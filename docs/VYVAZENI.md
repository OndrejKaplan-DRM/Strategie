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
v dlouhých bitvách je do ±0,1.

## 1. Rané střety

Směsi prvních dvou jednotek každého národa, skupiny za 500, 1 000 a 1 600 rudy, světlo i tma.

Na začátku tvoří národy kolečko: Molot má navrch proti Benthosu, Benthos proti Plutonu a Pluton proti Molotu. Nikdo tedy nemá výhodu proti
oběma. Dotahovat ta čísla až k nule by celým partiím neprospělo, o výsledku rozhoduje kapitola 4.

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

## 2. Vojska, na která by nebyla odpověď

Dvě vojska za stejné peníze, k tomu pět vln posil, světlo se střídá s tmou. Střední fáze je bez letectva a kolosů a bez výzkumu nebo s půlkou,
pozdní má všechno. Helia smí být ve vojsku nejvýš asi pětina ceny, víc ho v partii na vojsko nezbude.

Vojska nevybírá člověk. Obě strany začnou třemi, odehrají je každé s každým a pak každá hledá nové, které porazí to, co druhá právě hraje:
zkusí dvacet dva kandidátů, pět nejlepších znovu, a co vyhraje, přidá do tabulky. Pořád dokola, dokud se dá něco najít. Vybraná vojska
tu do 24. 12. byla taky, jenže mezi nimi chybělo to nejlepší: **Diadema s Archelony a trochou Alpheů porážela v náhledu 2.4 každé vojsko, které
Molot ve střední fázi postavil** (rovnováha −0,42), a tabulka tvrdila, že je všechno v pořádku.

Univerzální vojsko by poznal řádek, ve kterém ani nejlepší odpověď nevyhrává.

<!-- tab:orakulum -->

<!-- /tab -->

Podle stejných vojsk hraje i soupeř (`src/data/souhra.js`): vyjde ze svého oblíbeného, a když vidí, co staví nepřítel, přejde na to, které na to platí.
Helium si rozděluje do přihrádek, aby se dostalo i na drahé stroje.

## 3. Co přidá který výzkum

Tisíce bitev s náhodnými sadami výzkumů na obou stranách; číslo říká, o kolik jeden výzkum posune výsledek. Druhý stupeň stojí skoro dvakrát
tolik co první. Nejvíc dávají první stupně útoku a Anaerobiosis, kolem třetiny převahy, a je to tak schválně: kdo nezkoumá, má prohrávat. Víc
už by žádný dávat neměl, na jednom vylepšení nemá stát celá partie.

<!-- tab:vyzkum -->

<!-- /tab -->

Měřeno, když Anaerobiosis držela těla 0,55 s; teď je to 0,45 s, takže dává o něco míň, než ukazuje tabulka.

Podle téhle tabulky je seřazené i pořadí, ve kterém zkoumá soupeř (`LAB` v `src/sim/ai_plany.js`).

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

## 5. Nerovné souboje

Obě strany hraje počítač, ale jedna z nich hraje jinak.

<!-- tab:souboje -->

<!-- /tab -->

**Jen základní jednotky bez výzkumu.** Taková strana smí vyhrát útokem v osmé až desáté minutě, kdy druhá zaplatila laboratoř a techniku a ještě z nich
nic nemá. V delší partii má prohrát: vojsko za stejné peníze má bez výzkumu slabší rány i pancíř, a když obě strany narazí na strop 120 míst, rozhoduje
jen to, co se do nich vejde.

- **Molot a Benthos** to splňují: 6 výher ze 48, poslední v 10:02.
- **Pluton ne:** 11 z 24, čtyři z nich po dvanácté minutě. Jeho základní dílna umí tři jednotky a dvě z nich spotřebují helium, takže mu bez techniky skoro nic
  nechybí. Náprava patří k první vlně nových upgradů (`docs/UPGRADY.md`); nejjednodušší možnost je dát Slipstream až za Resonance Core.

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
