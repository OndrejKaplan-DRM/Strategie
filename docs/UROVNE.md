# Úrovně: tři zkušební a plán na dvanáct

Zadání: `docs/ZADANI_UROVNE.md`. Větev `urovne`, naposledy spojená s `vyvoj` 05c7150 (2.4.0 a dvě drobné změny po ní). Stav k 25. 12. 2026.

## 1. Tři zkušební úrovně

|                | 1. První závod                                    | 2. Druhé ložisko                                                      | 3. Plné nasazení                                |
| -------------- | ------------------------------------------------- | --------------------------------------------------------------------- | ----------------------------------------------- |
| Soubor         | `src/game/mise/uroven_zakladni.js`                | `src/game/mise/uroven_stredni.js`                                     | `src/game/mise/uroven_plna.js`                  |
| Mapa           | 56 × 52, jedna cesta, jeden průduch               | 80 × 80, hlavní a druhé ložisko, slané jezero uprostřed               | 128 × 128, pět ložisek na hráče                 |
| Hráč smí       | 3 stavby, 2 stroje                                | 8 staveb, 6 strojů, 8 výzkumů prvního stupně                          | 9 staveb, 9 strojů, 11 výzkumů                  |
| Soupeř         | Benthos, `Rekrut`, kolonie s pevným počtem staveb | Pluton, `Velitel`, hotová druhá základna, dva výzkumy, Resonance Core | volitelný národ; Důstojník, Velitel, Stratég    |
| Úkoly          | 4 Energobloky, Arzenál, 20 Korditů, zničit        | udržet základnu do setmění, obsadit ložisko, zničit                   | zničit                                          |
| Jak se omezuje | zákazy vrstvy 1                                   | zákazy vrstvy 2, tempo podle počtu Daystarů                           | bez zákazů, řízené tempo a vlny, věže u nájezdu |
| Co se získá    | jímka Benthosu → Kondenzátor                      | vrak u ložiska → Dálkoměr hned; cívky ze štítů → Tokamak              | –                                               |

### Naměřeno (tři obtížnosti × osm semínek)

Výhry hráče, v závorce medián délky.

| Úroveň                | Kdo hraje za hráče                                               | Lehká       | Střední     | Těžká       | Kdo jen stojí |
| --------------------- | ---------------------------------------------------------------- | ----------- | ----------- | ----------- | ------------- |
| První                 | pomalý bot, jeden rozkaz za 14 vteřin                            | 8/8         | 8/8         | 8/8         | prohraje vždy |
| Druhá                 | klidný bot, rozhoduje se po dvou vteřinách, vyráží až po setmění | 8/8 (10:30) | 8/8 (13:39) | 6/8 (22:36) | prohraje vždy |
| Třetí, soupeř Benthos | počítačový `Velitel`                                             | 6/8 (22:59) | 5/8 (19:37) | 3/8 (17:19) | prohraje vždy |
| Třetí, soupeř Pluton  | počítačový `Velitel`                                             | 8/8 (20:45) | 6/8 (14:52) | 4/8 (24:29) |               |
| Třetí, soupeř Molot   | počítačový `Velitel`                                             | 7/8 (23:05) | 5/8 (18:36) | 2/8 (17:13) |               |

První úroveň: medián 8:39, rozpětí 7:45 až 10:39. Třetí dohromady: 46 ze 72 (21, 16 a 9 z 24), medián 20:20, rozpětí 10:48 až 50:23.

**Vyplatí se jen Kordity?** Ondřej nechce, aby stačilo stavět základní stroje. Druhá úroveň na střední a těžkou: pestré vojsko 14 z 16, samé Kordity 9 z 16 a tři
partie bez konce i po 75 minutách. Třetí na střední proti Benthosu: 5 z 8 proti 3 z 8. Je to tedy horší volba, ale ne prohraná: na střední ve druhé úrovni
vyhrály samé Kordity 6 z 8. Víc se s tím dá udělat jen čísly strojů (hlavní sešna, 2.4.1).

**Pozor na výklad:** bot není člověk. Rychlé příkazy mu nahrazují přehled, který hráč má, a naopak. Jestli je první útok (4:30 až 5:00) akorát, ukáže až
Ondřejovo hraní.

## 2. Plán dvanácti úrovní

Pořadí, názvy a nálezy jsou z `docs/PRIBEH.md`; tady je k nim velikost mapy, co nového hráč dostane a odkud. Nová věc má vždycky jeden ze tří původů:

- **vynález:** dá ho vlastní laboratoř, stojí suroviny a čas,
- **nález:** leží na mapě a musí se pro něj dojít,
- **rozebraný stroj:** zůstane po poraženém nepříteli a patří do další úrovně.

Pravidla: nejvýš šest nových věcí najednou, nová stavba dřív než stroj, který z ní jezdí, a každá nová věc se musí v téže úrovni hodit.

| #   | Úroveň          | Mapa      | Co je nové                                                           | Odkud                                                                                                       | Soupeř                                                 | Délka     |
| --- | --------------- | --------- | -------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ | --------- |
|     | **Molot**       |           |                                                                      |                                                                                                             |                                                        |           |
| 1   | Ticho           | 64 × 64   | Konvertor, Energoblok, Arzenál, Karbid, Kordit; ke konci Kondenzátor | základ má od začátku; Kondenzátor je nález: stará armatura na průduchu                                      | tma a dravá zvěř, ke konci pár krabů                   | 10–12 min |
| 2   | Cizí stroj      | 80 × 80   | Kombinát, Blok VX, Bastion, Kasemata, Impaktor; Dálkoměr             | Blok VX a výzkum jsou vynálezy; Dálkoměr je z optiky rozebraného stroje Plutonu                             | Pluton, hlídka s jednou základnou                      | 15–20 min |
| 3   | Zběhové         | 96 × 96   | Thermit, Megaton, Solenoid, Aerodok s Aerostatem a Duralem           | Aerodok převezme od Vossovy gardy; kdo ho neobsadí, nemá letectvo                                           | Molot, Vossova garda, o kus napřed                     | 20–30 min |
|     | **Benthos**     |           |                                                                      |                                                                                                             |                                                        |           |
| 4   | Díra v ledu     | 72 × 72   | Acropora, Tubularia, Nidus, Pagurus, Ocypode, Physalia               | základ má od začátku; Physalia je nález: divoká u prvního průduchu                                          | světlo a hlídka Molotu                                 | 12–15 min |
| 5   | Posel           | 88 × 88   | Charybdis, Tridacna, Actinia, Diadema, Archelon                      | Archelon a Diadema jsou zkrocená divoká zvířata (nález, stejná značka v DNA), zbytek vynálezy               | Molot za hradbou s Bastiony                            | 18–22 min |
| 6   | Přetržený kabel | 104 × 104 | Alpheus, Chironex, Turritella s Mobulou a Nautilem                   | Turritella roste z převzaté kolonie Legio Vagans; plynové vaky z rozebraného Aerostatu                      | Benthos, Legio Vagans, dvě základny                    | 25–30 min |
|     | **Pluton**      |           |                                                                      |                                                                                                             |                                                        |           |
| 7   | Zapnutí         | 72 × 72   | Deepcore, Daystar, Threshold, Splinter, Paragon, Cryowell            | všechno je ve skladu a zapíná se postupně podle toho, kolik je světla                                       | tma a dravá zvěř                                       | 12–15 min |
| 8   | Dvě kopie       | 96 × 96   | Resonance Core, Refractor, Slipstream, Pulsar, Focal Array           | vynálezy; Pulsar až po rozebrání kusu druhé kopie                                                           | Pluton, zrcadlová kopie se stejným vývojem             | 20–25 min |
| 9   | Místnost 21 °C  | 112 × 112 | Diamond Anvil, Catalyst, Aperture s Vectorem a Tesseractem           | nález: výkresy v místnosti, kterou stroje vytápějí                                                          | Molot a Benthos ze dvou stran                          | 25–30 min |
|     | **Společně**    |           |                                                                      |                                                                                                             |                                                        |           |
| 10  | Tři čísla       | 112 × 112 | druhý stupeň výzkumu; stroje spojenců se dají přebrat                | vynález všech tří laboratoří dohromady                                                                      | dva národy, každý z jedné strany                       | 25–35 min |
| 11  | Vrak            | 128 × 128 | Tokamak, Cetus, Eclipse                                              | Tokamak z cívek ze štítů Plutonu, Eclipse z převzatého Projektu Tokamak, Cetus z hlubiny pod vrakem (nález) | všechny tři národy se sjíždějí k jednomu místu         | 30–40 min |
| 12  | Vysílání        | 128 × 128 | nic, jen všechno najednou                                            | –                                                                                                           | vlny ze všech stran, dokud zrcadla neodvysílají zprávu | 35–45 min |

### Co z toho už zkušební úrovně ověřily

| Mechanika                                           | Kde běží                                            |
| --------------------------------------------------- | --------------------------------------------------- |
| Zákazy staveb, strojů i výzkumu pro hráče i soupeře | všechny tři; jedna tabulka `VRSTVY` v `urovne.js`   |
| Nález na mapě, který dá hotový výzkum               | druhá: vrak u ložiska → Dálkoměr                    |
| Věc do další úrovně z trosek                        | první a druhá, zatím jen textem; zámek hlídá pořadí |
| Soupeř s náskokem, který neroste donekonečna        | druhá: `tempo()`                                    |
| Úkol vázaný na světlo                               | druhá: udrž základnu, než se setmí                  |

**Co zatím chybí:** aby si hráč neobsazený nález opravdu neodnesl do další úrovně (úroveň 3). Je na to potřeba uložit do postupu i získané věci, dnes se
ukládá jen nejvyšší dohraná obtížnost.

## 3. Jak přidat další úroveň

1. Nový soubor `src/game/mise/uroven_*.js` podle `uroven_stredni.js`, zapsat do `UROVNE` v `src/game/missions.js`.
2. Co se smí, určuje `vrstva` a tabulka `VRSTVY` v `urovne.js`. Panel „Co umíš“ i karty stavění se z ní berou samy.
3. V `setup()` v tomhle pořadí: `spawnStart` → `styl` → `omez` → stavby a stroje → `povaha`, `tempo` → `recount`.
4. Bot do `test/boti_urovni.mjs`, pak `node test/urovne.mjs mereni <id> 0,1,2 1,2,3,4,5,6,7,8 0.5` (`--nic` hráč, který stojí; `--kordity` samé Kordity).
5. `node test/urovne.mjs` hlídá zákazy, uložení a načtení, délku textů a jestli stavby na začátku nestojí na průduchu nebo srázu.
6. Snímky z hry, ne náhled mapy: na nich bylo vidět, že Energoblok stojí na průduchu.

## 4. Pro hlavní sešnu

**Připojit:** větev `urovne` do `vyvoj`. S 2.4.0 šla spojit bez konfliktu. Otisk tří běžných partií vychází stejně jako na `vyvoj` (`node tools/otisk.mjs`), pravidla
se nezměnila.

**Po sloučení větve `pluton` (2.4.1) přeměřit druhou a třetí úroveň.** Mění čísla strojů, výzkumy i plány soupeře a obě úrovně na nich stojí. Stačí
`node test/urovne.mjs mereni stredni 0,1,2 1,2,3,4,5,6,7,8 0.5` a totéž s `plna … 1` (dohromady asi 40 minut na jednom jádru). Ladí se tabulkou `TEMPO` v `uroven_plna.js`
a voláním `tempo()` v `uroven_stredni.js`, nikdy čísly strojů.

**Soubory mimo povolený seznam ze zadání**, které jsem musela změnit:

| Soubor                                                                  | Proč                                                                                                                                                                                                            |
| ----------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/sim/commands.js` (`labItems`)                                      | zakázaný výzkum se ukazoval a soupeř se o zakázaný druhý stupeň pokoušel dokola, takže po třech výzkumech přestal                                                                                               |
| `src/game/session.js`, `src/main.js`                                    | zvěř a výkyvy světla v misi, volba národa soupeře, začátek kamery na výšku, poradce mlčí o heliu, které hráč nemá                                                                                               |
| `src/game/mise/skript.js`                                               | `players()` dostane zvoleného soupeře; `zprava()` = krátká psaná zpráva bez hlasu                                                                                                                               |
| `src/ui/hud_vyber.js`, `src/ui/zarizeni.js`                             | průduch bez Kondenzátoru, rady k úkolům na dotyku                                                                                                                                                               |
| `src/ui/styl/nabidky.css`, `kronika.css`, `mobil.css`                   | stránka úrovní; na telefonu bylo zadání mise uříznuté a výsledek neměl vidět tlačítka (i v tažení)                                                                                                              |
| `src/ui/hud.js`, `mobil.css`, `hlaseni.css`                             | hlášky na telefonu ležely přes úkoly, velká čísla vytlačila tlačítko Menu z displeje; hláška druhu `tip` zakrývala ostatní hlášky (i na počítači a v běžné partii, protože třída `tip` patří plovoucí nápovědě) |
| `package.json`, `test/mapy.mjs`, `tools/otisk.mjs`, `tools/zkousky.mjs` | zkouška úrovní v `npm test`, kontrola jejich map, otisk partií, zkoušky ve stránce                                                                                                                              |

**Chyby soupeře, které jsem obešla v misi:**

1. Když má soupeř zakázaný průduch, zázemí nebo centrálu, spadne v `src/sim/ai_hospodarstvi.js` na `d.req[0]` (tyhle stavby `req` nemají). Obchází to `omez()`,
   který zakázané stavby vyškrtne z plánu. Oprava na místě: `d.req?.[0]`.
2. `need` útočné vlny roste o 7 za každou vlnu bez ohledu na to, kolik vojska soupeř vůbec může mít. S omezeným zázemím pak čeká doma napořád, i když je hráč na
   dně. V druhé úrovni drží `waveN` na dvou až třech.
3. `Rekrut` s plným hospodářstvím má v 4:30 devatenáct krabů. Na úplného začátečníka je to moc i v běžné partii; stálo by za to zpomalit mu výrobu.
4. Větev `pluton` mění první útok Plutonu (čeká na dva výzkumy). Druhá úroveň mu dva výzkumy dává na začátku, takže se jí to netýká; po změně čísel Plutonu
   ji ale přeměřit.
5. `Důstojník` za Benthos poráží `Velitele` za Molot: má v šesté minutě míň dělníků a větší vojsko. Vyšší obtížnost tedy neznamená silnějšího soupeře v prvním
   střetu, jen v delší partii.

**Drobnosti, které jsem viděla a nechala být:**

- Na velkých plochách kostěné země (třetí úroveň, Ossarium) je z výšky vidět, jak se opakují světlé skvrny v textuře.
- Graf na výsledkové obrazovce má na telefonu první dva popisky času přes sebe („0 min1 min“).
- Nové standardy 1.4 mají bránu K1 (importy existují) a padá na `tools/mereni/*.mjs`: skripty po přesunu hledají `./match.mjs` a `../src/…`. Ráčna je bez regrese.

## 5. Co jsem rozhodla sama

- Epizoda 1 je v nabídce skrytá (`EPIZODY[0].skryta` v `missions.js`), její soubory zůstaly.
- Úroveň 2 začíná s hotovým malým závodem z první úrovně. Od nuly by se první tři minuty jen opakovaly.
- Ve druhé úrovni má Pluton zakázaný Mantle Bore: po vytěžení ložisek by těžil dál z hloubky a hráč ne.
- Těžba soupeře ve druhé úrovni po desáté minutě klesá, aby se vyrovnaná partie nevlekla. Bez toho měly některé přes hodinu.
- Úrovně nemají hlasy. Zprávy jsou psané.
- Tlačítko „Odemknout všechny“ je pod seznamem úrovní, ne až u zamčené. Kdo si chce jen vyzkoušet třetí, nemusí hrát první dvě.
- Rada v třetí úrovni se mění podle toho, kolik má hráč základen, ne podle času.
- Třetí úroveň na střední a těžkou obtížnost jsem o kousek zpomalila, viz měření.

## 6. Co je hotové a co ne

Hotové podle zadání: tři úrovně, plán dvanácti, boti na všech obtížnostech, `npm test`, průchod ve skutečné stránce (počítač 1536 × 864, telefon na výšku i na šířku,
všechny tři úrovně od nabídky po výsledek), snímky map z hry, soukromý artefakt „Dinferno – zkušební úrovně“.

Není hotové:

- **Nikdo z lidí to nehrál.** Obtížnost je nastavená podle botů. Nejvíc nejistý je první útok v první úrovni (kolem 4:30) a celá třetí úroveň na střední.
- Úrovně se zamykají jen podle pořadí. Nález, který hráč nechá ležet, se do další úrovně zatím nepromítne (viz konec části 2).
- Třetí úroveň hraje za hráče počítačový `Velitel`, který neumí obléhat věže Megatonem z dálky. Člověk to umí, takže pro něj bude nejspíš lehčí, než říkají čísla.

### Jak se ladila třetí úroveň

Hráč je `Velitel` za Molot, soupeř Benthos; výhry a medián.

| Zásah                                              | Lehká       | Střední     | Těžká       |
| -------------------------------------------------- | ----------- | ----------- | ----------- |
| běžná partie bez zásahu                            | 1/6 (10:40) | 4/8 (17:50) | 0/6 (12:15) |
| první útok až v šesté minutě                       |             | 3/8 (15:05) |             |
| omezené vlny, zázemí bez stropu                    | 1/4         | 1/8         | 0/4         |
| zázemí roste s časem a má strop                    | 6/8 (23:46) | 3/8 (20:58) | 2/8 (17:04) |
| totéž o něco pomaleji                              |             | 5/8 (12:43) |             |
| k tomu 2, 3 nebo 4 věže u nájezdu na druhé ložisko |             | 3/8 (16:32) | 3/8 (20:55) |
| konečné hodnoty (tabulka nahoře)                   | 6/8 (22:59) | 5/8 (19:37) | 3/8 (17:19) |

Osm partií má chybu asi ±17 bodů, takže rozdíly o jednu až dvě výhry nic neznamenají.
