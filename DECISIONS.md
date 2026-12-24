# DECISIONS – proč je to takhle

Každý záznam: **datum – rozhodnutí** · proč · co to stojí / kdy to přehodnotit. Nové záznamy přidávej nahoru do příslušného oddílu.
Kdo rozhodl: **O** = Ondřej, **K** = Kristína (AI) v mezích zadání. Totéž strojově čitelně: `.std/journal.jsonl`. Změny verzí: `CHANGELOG.md`.

## Postup a správa repa

- **24. 12. 2026 (O, K)** – Dvě sešny souběžně, každá na své větvi a se svým strojem: hlavní (`vyvoj`, `main`) vydává 2.4, druhá (`urovne`) staví zkušební
  úrovně. Proč: Ondřej chtěl využít kredity, které jinak propadnou, a přesun hlavní sešny by ukončil běžící měření. Kdo smí co měnit, je
  v `docs/ZADANI_UROVNE.md`. Víc než dvě sešny naráz si lezou do stejných souborů.
- **22. 12. 2026 (O)** – Paměť sešen patří do repa (`CLAUDE.md`, `TODO.md`, `DECISIONS.md`, `docs/PREDAVKA_*.md`), standardy a deník podle
  STANDARDS. Důvod: další sešny začínají s prázdnou hlavou.
- **22. 12. 2026 (O)** – Nad repem `Strategie` má AI plnou kontrolu: pracuje se rovnou v `main`, bez schvalování.
- **22. 12. 2026 (K)** – Program pro Windows staví GitHub Actions, spouští ho push do `desktop/vydani.txt`. Proč: z cloudové sešny nejde
  workflow spustit ručně (proxy vrací 403) a zdejší Linux neumí vyrobit přenosné `.exe`. Výsledky zkoušky čti z větve `ci-results`.
- **22. 12. 2026 (K)** – Zkoušky hlídají chování (Playwright ve skutečné stránce), vzhled hlídají oči nad snímky ze hry, ne z Blenderu.
  Vady jako „oči“ na vaku, kostkovaný štěrk, příliš hustý kouř nebo lososová místo červené byly vidět až ve hře.

## Grafika

- **22. 12. 2026 (O)** – Styl: temný, průmyslový, kovový, co nejrealističtější; blíž náladě původního StarCraftu. Verze 1 dostala 2,5 z 5:
  „některé věci jsou infantilní a odfláknuté – přesvětlené, chybí průmyslový a kovový vzhled, nepřátelé nejsou ani zajímaví, ani hezcí“.
  Rozložení ovládání a styl hry se mu líbí, neměnit.
- **22. 12. 2026 (K)** – Nálada ano, kopie ne: žádné jednotky, názvy ani tvary ze StarCraftu. Molot je litina a pára, Benthos hlubokomořská
  fauna, Pluton myslící krystal. Důvod: cizí značka a repo je veřejné.
- **22. 12. 2026 (K)** – Modely ze skriptů v Blenderu, povrch zapečený ze skenů skutečných materiálů (Poly Haven, ambientCG, CC0). Proč:
  procedurální shadery z verze 1 vypadaly jako hračka. Zamítnuto: generátory modelů (Ondřej je jinde odmítl), hotové balíky (styl nesedí).
  Stojí to asi 1 až 3 minuty zapékání na model a 38 MB dat.
- **22. 12. 2026 (K)** – Osvětlení GGX s odrazy skutečné oblohy a haly, tónování AgX, expozice 0,78, záře až od jasu 1,9. Proč: stížnost na
  přesvětlení. AgX jasné barvy ztlumí místo přepálení. Přehodnotit: kdyby byl obraz na jeho displeji moc tmavý (přidat posuvník jasu).
- **22. 12. 2026 (K)** – Vlastní stínová mapa promítnutá podél místního směru slunce. Proč: světlo putuje a na každém místě mapy svítí
  odjinud, jedna stínová kamera to neumí. Meze: předpokládá skoro rovnou zem, na útesech stín trochu uhýbá.
- **22. 12. 2026 (K)** – Ohně a kouř z vlastní simulace proudění (C, 4 minuty výpočtu, 0,7 MB výsledku). Zamítnuto: objemové kreslení
  (Intel HD 520 by ho neutáhl), šum ve shaderu (vypadal kresleně).
- **22. 12. 2026 (K)** – Barva hráče jen na lakovaných částech a tmavší odstín (`lak`), kov a kůže si nechávají svou barvu.
- **22. 12. 2026 (K)** – Ve hře se drží v paměti jen modely národů, které hrají; slabé karty dostanou poloviční textury.

## Obsah a pravidla

- **24. 12. 2026 (O)** – Úrovně s přibývajícími možnostmi: plán na deset až dvanáct, nové věci přijdou vynálezem, nálezem nebo převzetím od nepřítele. Nejdřív
  tři zkušební: základní (test, že hráč hru chápe), střední (bez vrcholných technologií, soupeř kousek napřed), plná bez omezení.
- **24. 12. 2026 (O)** – Nesmí platit „vykašli se na upgrady, stav jen základní jednotky – vyhraješ“. Hlídá to zkouška `tools/souboje.mjs zaklad`: strana bez výzkumu
  smí vyhrát rychlým útokem, dlouhou partii ne.
- **24. 12. 2026 (O, K)** – Raději méně upgradů a hra, která šlape bez problémů. 2.4 zůstává u 33 kroků (StarCraft jich má přes sto), další přibudou po dvou až třech
  na národ v každé verzi, každý přeměřený a takový, který změní způsob boje.
- **24. 12. 2026 (K)** – Stratég těží o 15 % víc místo o 30 % a zkoumá ve dvou laboratořích. Změřeno na Kaldeře proti Veliteli: s třiceti procenty 21 : 0, s patnácti 23 : 1,
  bez přídavku 6 : 7. Druhá laboratoř sama nestačí, rozhoduje hospodářství. Cíl je poctivě silnější soupeř (taktika), pak přídavek zrušit.
- **24. 12. 2026 (K)** – Velitel staví dílny podle toho, kolik mu leží ladem, a nezakládá další, dokud základní stojí. Proč: pevný strop pěti dílen nechával Molotu
  až 900 iridia ve skladu a já to dvě verze léčila čísly jednotek a těžby. Berličky (daň Benthosu, Kordit proti sklu) jsou zase pryč.
- **22. 12. 2026 (O)** – „Těžit jantar z jantarového stromu je divné.“ → **ruda** z ložisek (na slunci praská skála a odkrývá novou, proto
  ve světle dorůstá) a **voda** sražená z páry horkých průduchů. Pravidla zůstala stejná, změnil se vzhled, texty a hlasy.
- **22. 12. 2026 (K)** – `RULES` 1.0.2 se nezvyšuje, dokud se nezmění simulace. Uložené hry z verze 1 platí dál.
- **21. 12. 2026 (K)** – Putující pás světla jako hlavní nápad: každý národ z něj má jinou výhodu, takže má smysl hlídat čas a místo boje.
- **21. 12. 2026 (K)** – Uložená hra = semínko a seznam rozkazů (od 22. 12. to platí pro záznamy, pozice mají i snímek). Zadarmo z toho jsou záznamy, divák a zkoušky na shodu. Cena: v simulaci
  nesmí být náhoda ani čas mimo svět a změna pravidel staré partie zneplatní.

- **22. 12. 2026 (O)** – Hra se jmenuje **Dinferno**. Světlolom se Ondřejovi špatně vyslovoval. V příběhu je to přezdívka planety _Inferno d_.
- **22. 12. 2026 (O + K)** – Národy mají jména podle toho, čím jsou: **Molot** (kladivo: těžký průmysl), **Benthos** (život na dně: živá
  technologie), **Pluton** (podsvětí a hlubinná hornina: fyzika a chemie pláště). Zavrženo: Huť, Příliv, Chór (infantilní), Wolfram,
  Abyssalis, Axiom (nic neříkají o tom, co národ je). Vnitřní id (`hut`, `priliv`, `chor`, `kovar`…) zůstala: jsou v uložených hrách,
  v modelech i v testech a hráč je nevidí. Jednotky: Molot technicky, Benthos latinsky podle zvířat, Pluton anglicky. Ze StarCraftu nic.
- **22. 12. 2026 (O + K)** – Společný původ: jedna loď, tři oddíly (biologové, vrtná posádka, stavební divize), šest set let odděleného
  vývoje. Schopnosti každého národa musí vyplývat z jeho původu a patřit do jedné ze tří větví (`src/data/pribehy.js`).
- **22. 12. 2026 (K)** – Každý národ mluví jinou řečí: Molot česky, Benthos latinsky (zápisky biologů), Pluton anglicky (palubní protokol),
  překlad je v titulku. Příběh a důležitá hlášení jsou česky u všech, protože na ně hráč musí reagovat hned.

- **22. 12. 2026 (O)** – Schopnosti ladit do logických celků podle národa a dobře vyvážit, aby si v dlouhých bitvách byly všechny národy
  rovné a žádný neměl univerzální výhodu.
- **22. 12. 2026 (K)** – Vyvážení se měří dvěma nezávislými způsoby (`docs/VYVAZENI.md`): dlouhé bitvy složených vojsk a celé partie
  počítačů. Souboje po dvou jednotkách nestačí: Aerostat v nich vypadal dobře a v bitvě prohrával všude.
- **22. 12. 2026 (K)** – Zahalená místa jsou souměrná (oba hráči mají stejně blízko ke stejnému), obsah se losuje. Proč: překvapení ano, ale
  nesmí rozhodnout partii. Kdo je nechce, vypne _Neznámo_.
- **22. 12. 2026 (O)** – Technický pohled na jednu klávesu, který zazáří a zase zmizí, aby nerušil přirozenost hry. **(K)** Klávesa levý `Alt`:
  Ctrl patří skupinám, Shift řazení rozkazů, Enter dialogům. Překryv řeší splynutí křivek i barev: dosahy jedné strany mají společný obrys
  a sytost plochy ukazuje, kolik zbraní tam dostřelí. Zavrženo: kruh kolem každé jednotky zvlášť (u třiceti jednotek nečitelná změť).
- **22. 12. 2026 (O)** – Ukládání a nahrávání pozic, restart a vlastní hra jako v původním StarCraftu a jeho datadisku. **(K)** Druhy hry
  odpovídají tomu, co tam hráči znali (zničení, náhlá smrt, závod o suroviny, počítání zničeného), jména a pravidla jsou vlastní.
- **22. 12. 2026 (K)** – Pokračování samočinné pozice je tatáž partie, z ručně uložené se odvíjí nová. Proč: jinak by návrat o deset minut
  zpět přepsal samočinné uložení pozdějšího postupu.
- **22. 12. 2026 (K)** – Výzkum útoku nedává všem stejně: Molot +12 % a proráží pancíř, Benthos +10 %, Pluton +18 %. Proč: při stejném
  výzkumu vyhrával Benthos dlouhé bitvy s Molotem o 40 %, protože pancíř víc ubírá zbraním s malými zásahy.
- **22. 12. 2026 (K)** – Hodnost jednotky je jen čest a sílu nemění. Proč: odměna za zabíjení by posilovala toho, kdo už vyhrává, a rozhodila
  by vyvážení (nejvíc kolosy).

- **23. 12. 2026 (O → K)** – Ondřej nechal volbu jazyka na mně („nevím, jestli v angličtině, v češtině, nebo i to, plus třeba v latině“).
  Platí všechny tři: Molot česky, Benthos latinsky, Pluton anglicky, poradci, příběh a vypravěč česky. Proč: řeč patří k původu národa
  a po dvou vteřinách se pozná, kdo mluví; co hráč musí pochopit hned, je česky. Pojistka: nastavení _Řeč jednotek → Česky_, nahrávky jsou
  hotové v obou verzích. Zavrženo: všechno česky (národy splynou), všechno anglicky (nic pro českého hráče).
- **23. 12. 2026 (K)** – Každý druh jednotky má vlastní hlas a národ vlastní zpracování; celá role se nahrává jedním dechem a teprve pak
  stříhá. Proč: samotné „Rozumím.“ přečte model bez charakteru.
- **23. 12. 2026 (O)** – Obsazení hlasů po poslechu: 14 rolí dostalo jiný hlas, ostatní zůstaly, žádná věta se nevrací k přemluvení. Jména jsou
  v `tools/hlasy/rezie.py`. **(K)** Mater má hlas vybraný pro hlášení i v příběhu, je to jedna postava.

- **23. 12. 2026 (O)** – Po prvním delším hraní. **Zůstává:** náročnost útoků, výsledková obrazovka, pohyb, ráz mapy, nepřátelské budovy,
  atmosféra („to je důležité“), rychlost, technický pohled, rozhraní Zvukovny. **Vadí:** jednotky splývají se zemí, není poznat, co se
  těží, ztráta vojáka se nehlásí, hejno ryb na souši, stejně vypadající budovy lidí, na telefonu chybí nabídka. **Odloženo:** hudba ze Suna
  (platby na několik dní pozastavené), zjednodušení příběhu (moc symbolických slov; „to zatím nechme být“).
- **23. 12. 2026 (K)** – Jednotku od země odlišuje **odstín a obrys, ne jas**. Změřeno: přisvícení ve dne čitelnost zhorší (tmavý stroj se
  přiblíží jasu země), studená ocel místo hnědé, sytý nátěr a tenká linka v barvě hráče ji zvednou z 26 na 71 % zřetelných bodů v noci.
- **23. 12. 2026 (K)** – Suroviny se jmenují **iridium** a **helium-3**. Proč: skutečné látky, u kterých se dá jednou větou říct, k čemu jsou
  (nejodolnější kov, palivo pro fúzi), a obě mohou svítit každá jinou barvou. Zavrženo: ruda a voda (nic neříkají a nesvítí).
- **23. 12. 2026 (K)** – Ocypode jsou krabi (jméno patří skutečnému rychlému krabovi z pláží). Čísla jednotky se nezměnila.
- **23. 12. 2026 (O → K)** – Budovy lidí schovat a navrhnout rozeznatelné varianty. Původní sada je v `assets/mod_puvodni` a v nastavení
  _Vzhled Molotu_; nová dává každé stavbě barvu a značku podle účelu. Totéž stroje („krásné, jen až příliš barevně sjednocené“): každý má
  vlastní výrazné díly, barva hráče zůstává na všech.
- **23. 12. 2026 (K)** – Stavění škodlivá místa **nezakazuje, varuje** oranžově a chce druhé kliknutí; úplně zakázané je jen zazdění průduchu
  a ložiska. Proč: někdy hráč cestu zastavět chce (hradba), ale průduch bez rafinerie nechce nikdy.
- **23. 12. 2026 (O → K)** – Bunkr. Má ho jen Molot (Kasemata): sedí k národu, který se opevňuje, a Benthos s Plutonem mají jinou obranu
  (kolonie, světlo). Posádku nejde zranit, dokud bunkr stojí; po zničení vyjde ven živá, jako v původní hře.
- **23. 12. 2026 (K)** – Radar dostal Blok VX, ne hlavní stavba: přijde až s výzkumem a stavba na střeše parabolu už měla. Je zdarma
  a omezuje ho jen přebíjení, protože energii u staveb hra nezná. Transportér, miny a jaderný úder čekají (`docs/SROVNANI_STARCRAFT.md`).
- **23. 12. 2026 (K)** – Telefon má vlastní rozložení, ne zmenšenou desku počítače. Vojsko na dotyk cestou útočí: přesun bez boje je na
  telefonu skoro vždy omyl a jde vypnout na palcové liště.

- **23. 12. 2026 (O → K)** – Transportér má každý národ a je zvláštní podle povahy národa: Dural po sestřelení dosedne a posádka přežije,
  Nautilus zraněné uvnitř hojí, Tesseract vysadí všechny naráz s dobitými štíty. Osm míst všude, velké stroje jich zaberou víc.
- **23. 12. 2026 (O → K)** – Krystaly iridia jsou **granátové s rezavým žárem**. Modrá patří Plutonu a pletla by se. Čistě rubínová ne, tu má
  barva hráče. Žár je slabý, aby neprosvítil tmu, na které hra stojí.
- **23. 12. 2026 (O)** – Příběh se vypráví jako **řetěz fyzikálních a společenských příčin**, který by fyzik, biolog ani sociolog
  nerozporoval, a stojí na ztroskotání (nouze vysvětlí boj o kus země zblízka). Pluton nemá fotosyntézu. Návrh je v `docs/SVET.md`,
  každá věta má stupeň jistoty. Přejmenování, texty a hlasy půjdou do hry **najednou, až příběh schválí**.
- **24. 12. 2026 (O → K)** – Příběh se bude **skládat z nálezů** (`docs/PRIBEH.md`): žádný úvod, čtyři epizody, na mapách bojují odříznuté
  osady, ne celé národy, a společný původ vyjde najevo až na konci. Uplynuly tři tisíce let: 600 je málo na zapomnění, 120 000 moc na
  dochované stopy. Číslo je klíč k vraku (místo pádu + rychlost ledu × čas). Ondřej potvrdil 24. 12. v 9:40.
- **23. 12. 2026 (O → K)** – Zvěř v každé krajině: plachá, krotká a dravá. Rozdíly mezi národy dělají tři smysly: Molot dupe, Benthos voní
  povědomě, Pluton svítí. Proč smysly: drží se fyziky příběhu a jsou to tři páky pro vyvážení začátků. Zvíře nikdy nebojuje na něčí straně,
  krotké jen nosí iridium. V tažení zvěř není, mise mají vlastní děj a rovnováhu.
- **23. 12. 2026 (K)** – Vojáci si plachých a krotkých zvířat sami nevšímají a kliknutí na plaché zvíře je jen pohyb. Proč: jinak by se
  vojsko rozběhlo za houfem přes půl mapy.
- **23. 12. 2026 (O → K)** – Obydlená zem („terestrifikace“) je jen obraz, na pravidla nemá vliv. Proč: kdyby něco dávala, musela by se
  vyvažovat a hráč by ji četl jako území. Účel je, aby jednotky u základny vynikly.
- **23. 12. 2026 (O → K)** – Oheň vyřadí štíty Plutonu o polovinu rychleji. Proč: Ondřejův nápad se supravodivostí a křehkostí na teplo;
  zároveň dává pěchotě Molotu srozumitelnou odpověď na sklo.
- **24. 12. 2026 (K)** – Dravce musí z ložiska vyčistit každý, i Benthos. Zkoušela jsem, aby Benthos směl stavět vedle nich: třetí
  základnu pak měl o minutu a půl dřív a vyhrával 80 % partií. Výhoda mu zůstává v tom, že na něj sami nezaútočí a chvíli si vybere on.
- **24. 12. 2026 (K)** – Soupeř má pro všechny národy stejný stavební plán a nakupuje podle změřeného modelu smíšených bitev, ne podle
  soubojů dvojic. Proč: jinak partie měří, jak dobře jsem napsala plán, ne jak silný je národ.
- **24. 12. 2026 (K)** – Výsadek počítače patří k útoku a přistává zároveň s ním. Proč: samostatné výsadky padaly do vojska, které stálo doma.
- **23. 12. 2026 (K)** – Proti kolosům má každý národ svou zbraň: Molot Solenoid, Benthos Alpheus, Pluton letku a Pulsar. Proč: vojsko
  kolosů bylo v každé tabulce nejsilnější a Benthos na něj neměl nic. Lepší dát protizbraň než kolosy udělat slabé: na ty se hráč těší.

## Technika

- **23. 12. 2026 (K)** – Nahrává GitHub Actions, protože klíč ElevenLabs je jen v tajných proměnných repa a sešna ho nemá vidět. Účet
  (zůstatek, hlasy) se do veřejných logů nepíše, průzkum se šifruje klíčem sešny. Zavrženo: klíč v chatu nebo v souboru.
- **23. 12. 2026 (K)** – Surové nahrávky jsou ve větvi `hlasy` (jako zvuky ve `zvuky`): změna efektů nestojí žádné kredity a hra má zálohu,
  kdyby majitel hlas z knihovny stáhl.

- **22. 12. 2026 (K)** – Uložená pozice je snímek celého světa v databázi prohlížeče, záznam zůstává seznamem rozkazů. Proč: přehrání dvaceti
  minut trvá na slabém notebooku desítky vteřin a hráč čeká. Zavrženo: jen snímek (nešel by z něj záznam), průběžné ukládání snímků za hry
  (cuká obraz; místo něj se každých 45 s zapíší jen rozkazy).
- **22. 12. 2026 (K)** – Uložená pozice přežije změnu čísel jednotek, záznam ne. Proč: ladění rovnováhy by jinak po každém vydání smazalo
  rozehrané hry. Snímek má vlastní číslo tvaru (`TVAR`), číslo pravidel (`RULES`) platí jen pro přehrání z rozkazů.
- **22. 12. 2026 (K)** – Děj misí se plánuje jménem funkce, ne funkcí samotnou. Proč: funkce se nedá uložit.
- **22. 12. 2026 (K)** – Zvuky jen CC0 (Freesound, OpenGameArt), vybrané měřením a neuronovou sítí, která porovná zvuk s popisem.
  Zamítnuto: placené balíky (nesmí do veřejného repa), licence CC-BY (stovky autorů by musely být uvedené ve hře).
- **22. 12. 2026 (K)** – Originály zvuků (217 MB) jsou ve vlastní větvi `zvuky`, ne v `main`. Klon hry tak zůstane malý. Zamítnuto: Git LFS
  (kvóta), Releases (sešna je nesmí tvořit).
- **22. 12. 2026 (K)** – Veřejné vydání spouští jen Ondřej (Actions → Run workflow). GitHub proxy sešně vydání zakazuje a obcházet to přes push
  by bylo obcházení pravidla.

- **22. 12. 2026 (K)** – `.bin` se podává jako base64 v `.txt`. Hostitel artefaktů na claude.ai `.bin` nepodá a jednotný formát zjednoduší
  i jednosouborovou verzi. Cena: o třetinu větší soubory modelů (jen geometrie, 8 MB).
- **22. 12. 2026 (K)** – Pohled na svět rozdělen na soubory přes `Object.assign(View.prototype, …)`, ne na nové třídy: metody sdílejí hodně
  stavu a oddělení tříd by přidalo jen předávání. Přehodnotit při dalším růstu `view.js`.
- **21. 12. 2026 (K)** – Bez frameworku, za běhu jen three.js. HUD je obyčejné HTML nad plátnem.
