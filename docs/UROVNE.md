# Úrovně: tři zkušební a plán na dvanáct

Zadání: `docs/ZADANI_UROVNE.md`. Větev `urovne`, naposledy spojená se `spoj25` 51e4621 (připravená 2.5.0). Stav 26. 12. 2026.

## 1. Tři zkušební úrovně

|                | 1. První závod                                                    | 2. Druhé ložisko                                                                                 | 3. Plné nasazení                                |
| -------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | ----------------------------------------------- |
| Soubor         | `src/game/mise/uroven_zakladni.js`                                | `src/game/mise/uroven_stredni.js`                                                                | `src/game/mise/uroven_plna.js`                  |
| Mapa           | 56 × 52, jedna cesta, jeden průduch                               | 80 × 80, hlavní a druhé ložisko, slané jezero uprostřed                                          | 128 × 128, pět ložisek na hráče                 |
| Hráč smí       | 3 stavby, 2 stroje                                                | 8 staveb, 6 strojů, 8 výzkumů prvního stupně                                                     | 9 staveb, 9 strojů, 11 výzkumů                  |
| Soupeř         | Benthos, `Rekrut`, kolonie s pevným počtem staveb                 | Pluton, `Velitel`, hotová druhá základna, dva výzkumy, Resonance Core                            | volitelný národ; Důstojník, Velitel, Stratég    |
| Úkoly          | 4 Energobloky, Arzenál, 20 Korditů, zničit, rozebrat trosky jímky | udržet základnu do setmění, obsadit ložisko, zničit; nepovinně vrak s cívkami                    | zničit                                          |
| Jak se omezuje | zákazy vrstvy 1                                                   | zákazy vrstvy 2, tempo podle počtu Daystarů                                                      | bez zákazů, řízené tempo a vlny, věže u nájezdu |
| Co se nese dál | trosky jímky (povinné) → Kondenzátor                              | vrak u ložiska → Dálkoměr hned; nepovinný vrak transportéru → Tokamak; nejvýš tři hotové výzkumy | –                                               |

### Naměřeno s čísly 2.5.0 (26. 12., tři obtížnosti × osm semínek)

Semínka 11 až 18, na kterých se neladilo (kromě jedné úpravy: těžká druhá úroveň podle nich přišla o jeden Pulsar). Výhry hráče.

| Úroveň                | Kdo hraje za hráče                                               | Lehká | Střední | Těžká | Medián a rozpětí       |
| --------------------- | ---------------------------------------------------------------- | ----- | ------- | ----- | ---------------------- |
| První                 | pomalý bot, jeden rozkaz za 14 vteřin                            | 8/8   | 8/8     | 8/8   | 9:34 (8:11 až 11:17)   |
| Druhá                 | klidný bot, rozhoduje se po dvou vteřinách, vyráží až po setmění | 8/8   | 5/8     | 3/8   | kolem 12:00, až 45:04  |
| Třetí, soupeř Benthos | počítačový `Velitel`, nic si nenese                              | 8/8   | 4/8     | 2/8   | 18:29 (10:59 až 43:07) |

- **Vyplatí se výzkum z druhé úrovně?** Třetí na střední: se třemi hotovými výzkumy 7/8, bez nich 4/8.
- **Vyplatí se jen Kordity?** Druhá na střední, semínka 1 až 8: pestré vojsko 8/8 (medián 21:55), samé Kordity 6/8 (19:45). S čísly 2.5.0 to bez zásahu bylo 7/8 už
  v osmé minutě, proto stojí před Plutonem tři Pulsary. Šest Pulsarů Kordity zastavilo úplně (0/8), jenže partie s pestrým vojskem pak trvaly 50 minut.
- Třetí na střední proti Plutonu 7/8 (medián 20:19) a proti Molotu 7/8 (20:45). Nejtěžší soupeř je Benthos. Lehká a těžká proti nim jsou měřené jen s 2.4.0.
- Kdo jen stojí, prohraje druhou i třetí úroveň vždycky (měřeno s 2.4.0).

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

| Mechanika                                           | Kde běží                                          |
| --------------------------------------------------- | ------------------------------------------------- |
| Zákazy staveb, strojů i výzkumu pro hráče i soupeře | všechny tři; jedna tabulka `VRSTVY` v `urovne.js` |
| Nález na mapě, který dá hotový výzkum               | druhá: vrak u ložiska → Dálkoměr                  |
| Věc do další úrovně z trosek a z výzkumu            | první → druhá, druhá → třetí                      |
| Soupeř s náskokem, který neroste donekonečna        | druhá: `tempo()`                                  |
| Úkol vázaný na světlo                               | druhá: udrž základnu, než se setmí                |

### Jak se věci nosí do další úrovně

1. V úrovni leží vrak: `vrak()` přidá úkol, kruh v krajině a značku na mapě, `rozebirej()` odečítá šest vteřin, po které u něj stojí Karbid.
2. Při výhře `odnes()` zapíše věci a hotové výzkumy do `M.zisk`. Hra je uloží (`urovneZisk`), nalezené se už neztrácí.
3. Další úroveň má `prenos(zisk)`: vrátí hotové výzkumy (nejvýš tři) a co chybí. Je to součást nastavení partie, takže platí i v uložené pozici a v záznamu.
4. Kdo předchozí úroveň přeskočil tlačítkem „Odemknout všechny“, o nic nepřijde.

## 3. Jak přidat další úroveň

1. Nový soubor `src/game/mise/uroven_*.js` podle `uroven_stredni.js`, zapsat do `UROVNE` v `src/game/missions.js`.
2. Co se smí, určuje `vrstva` a tabulka `VRSTVY` v `urovne.js`. Panel „Co umíš“ i karty stavění se z ní berou samy.
3. V `setup()` v tomhle pořadí: `spawnStart` → `styl` → `omez` → stavby a stroje → `povaha`, `tempo` → `recount`.
4. Bot do `test/boti_urovni.mjs`, pak `node test/urovne.mjs mereni <id> 0,1,2 1,2,3,4,5,6,7,8 0.5` (`--nic` hráč, který stojí; `--kordity` samé Kordity).
5. `node test/urovne.mjs` hlídá zákazy, uložení a načtení, délku textů a jestli stavby na začátku nestojí na průduchu nebo srázu.
6. Snímky z hry, ne náhled mapy: na nich bylo vidět, že Energoblok stojí na průduchu.

## 4. Pro hlavní sešnu

**Připojit:** větev `urovne` do `spoj25` (nebo rovnou do `vyvoj`). `spoj25` je v ní už sloučená, takže to půjde bez konfliktu až na vygenerovaný výtah deníku. Otisk
tří běžných partií je stejný jako na `spoj25`: `7f9db2b1`, `a90fa304`, `a95ca0d0`. Do `CHANGELOG.md` patří navíc: nálezy a výzkum se nosí do další úrovně, tlačítko
„Zkopírovat průběh partie“.

**Po každé změně čísel přeměřit druhou a třetí úroveň na nových semínkách:** `node test/urovne.mjs mereni stredni 0,1,2 21,22,23,24,25,26,27,28 0.5` a totéž s `plna … 1`
(přepínače `--souper=chor`, `--prenos`, `--kordity`). Ladí se tabulkou `TEMPO` v `uroven_plna.js` a strážemi a `tempo()` v `uroven_stredni.js`, nikdy čísly strojů.

**Soubory mimo povolený seznam ze zadání**, které jsem musela změnit:

| Soubor                                                                  | Proč                                                                                                                                                                                                            |
| ----------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/sim/commands.js` (`labItems`)                                      | zakázaný výzkum se ukazoval a soupeř se o zakázaný druhý stupeň pokoušel dokola, takže po třech výzkumech přestal                                                                                               |
| `src/game/session.js`, `src/main.js`                                    | zvěř a výkyvy světla v misi, volba národa soupeře, začátek kamery na výšku, poradce mlčí o heliu, které hráč nemá                                                                                               |
| `src/game/mise/skript.js`                                               | `players()` dostane zvoleného soupeře; `zprava()` = krátká psaná zpráva bez hlasu                                                                                                                               |
| `src/ui/hud_vyber.js`, `src/ui/zarizeni.js`                             | průduch bez Kondenzátoru, rady k úkolům na dotyku                                                                                                                                                               |
| `src/ui/styl/nabidky.css`, `kronika.css`, `mobil.css`                   | stránka úrovní; na telefonu bylo zadání mise uříznuté a výsledek neměl vidět tlačítka (i v tažení)                                                                                                              |
| `src/ui/hud.js`, `mobil.css`, `hlaseni.css`                             | hlášky na telefonu ležely přes úkoly, velká čísla vytlačila tlačítko Menu z displeje; hláška druhu `tip` zakrývala ostatní hlášky (i na počítači a v běžné partii, protože třída `tip` patří plovoucí nápovědě) |
| `src/game/prubeh.js`, `src/ui/menu_hra.js`                              | průběh úrovně jako text ke zkopírování, aby šla obtížnost ladit podle člověka                                                                                                                                   |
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

## 5. Co jsem rozhodla sama

- Epizoda 1 je v nabídce skrytá (`EPIZODY[0].skryta` v `missions.js`), její soubory zůstaly.
- Úroveň 2 začíná s hotovým malým závodem z první úrovně. Od nuly by se první tři minuty jen opakovaly.
- Ve druhé úrovni má Pluton zakázaný Mantle Bore: po vytěžení ložisek by těžil dál z hloubky a hráč ne.
- Těžba soupeře ve druhé úrovni po desáté minutě klesá, aby se vyrovnaná partie nevlekla. Bez toho měly některé přes hodinu.
- Úrovně nemají hlasy. Zprávy jsou psané.
- Trosky jímky v první úrovni jsou povinné, aby začátečník o nic nepřišel. Vrak s cívkami ve druhé je nepovinný a má následky.
- Do třetí úrovně se nesou nejvýš tři výzkumy, ty první dokončené.
- Tlačítko „Odemknout všechny“ je pod seznamem úrovní, ne až u zamčené. Kdo si chce jen vyzkoušet třetí, nemusí hrát první dvě.
- Rada v třetí úrovni se mění podle toho, kolik má hráč základen, ne podle času.
- Třetí úroveň na střední a těžkou obtížnost jsem o kousek zpomalila, viz měření.

## 6. Co je hotové a co ne

Hotové podle zadání: tři úrovně, plán dvanácti, boti na všech obtížnostech, `npm test`, průchod ve skutečné stránce (počítač 1536 × 864, telefon na výšku i na šířku,
všechny tři úrovně od nabídky po výsledek), snímky map z hry, soukromý artefakt „Dinferno – zkušební úrovně“.

**Co zkontrolovat při hraní:** přijde první útok v první úrovni (kolem 4:30) brzy, akorát, nebo pozdě? Je jasné, co dělat s troskami jímky? Všimneš si ve druhé úrovni
nepovinného vraku a stojí za to pro něj jít? Po partii tlačítko „Zkopírovat průběh partie“ a vložit do chatu.

Není hotové:

- **Nikdo z lidí to nehrál.** Obtížnost je nastavená podle botů. Nejvíc nejistý je první útok v první úrovni (kolem 4:30) a celá třetí úroveň na střední.
- Třetí úroveň hraje za hráče počítačový `Velitel`, který neumí obléhat věže Megatonem z dálky. Člověk to umí, takže pro něj bude nejspíš lehčí, než říkají čísla.

### Jak se ladila třetí úroveň (s čísly 2.4.0)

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
