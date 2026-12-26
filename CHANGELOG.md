# Změny

## 2.5.0 (26. 12. 2026)

Tři zkušební úrovně, ve kterých postupně přibývají možnosti, a výzkum, který má pro Pluton větší cenu. Pravidla se změnila: záznamy starších
verzí v ní nejdou přehrát, uložené pozice platí dál.

**Zkušební úrovně** (v hlavní nabídce)

- **1. První závod:** malá mapa, tři stavby, dva stroje a jasné úkoly. Zkouška, jestli hráč chápe základ hry.
- **2. Druhé ložisko:** osm staveb, šest strojů a první stupeň výzkumu. Soupeř má náskok, ale ani on nemá konečné technologie. Vrak na mapě dá hotový
  Dálkoměr.
- **3. Plné nasazení:** mapa 128 × 128, bez zákazů, soupeř podle volby. Partie kolem dvaceti minut.
- Panel „Co umíš“ ukáže, co se smí stavět, vyrábět a zkoumat a co je nové. Pod seznamem jde odemknout všechny úrovně najednou.
- Plán na dvanáct úrovní je v `docs/UROVNE.md`.

**Výzkum má pro Pluton větší cenu**

- Phase Alignment dává Plutonu o čtvrtinu větší ránu za stupeň (dřív 18 %) a jeho zbraně bez výzkumu jsou o 6 % slabší. S prvním výzkumem je stejně
  silný jako dřív.
- Kdo za Pluton staví jen základní stroje a nezkoumá, vyhraje proti stejně dobrému počítači 24 % partií místo 39 %. Molot a Benthos 13 %.
- Daň za to: v běžné hře počítačů je Pluton proti Molotu o něco silnější než dřív (60 % partií, předtím 50 %). Dorovná se v příští verzi.

**Opravy**

- **Nabídky na telefonu:** styl pro malý displej platí hned od první obrazovky, ne až po první bitvě. Na šířku je hlavní nabídka ve dvou sloupcích a vejde
  se celá, hráči ve vlastní hře a uložené pozice už nemají tlačítka přes sebe. Zkouška projde všechny obrazovky v šesti velikostech telefonu a tabletu.
- Graf na výsledkové obrazovce nemá na telefonu popisky přes sebe.
- Soupeř nespadne, když má v misi zakázaný průduch nebo centrálu.

## 2.4.0 (25. 12. 2026)

Transportéry, zvěř, obydlená zem a nová podoba krystalů. Pravidla se změnila: záznamy starších verzí v ní nejdou přehrát, uložené pozice
platí dál.

**Transportéry a výsadky**

- Každý národ má svůj: **Dural** (Molot) se čtyřmi velkými rotory na nosnících nad trupem spouští rampu, **Nautilus** (Benthos) nese vojsko
  ve schránce, **Tesseract** (Pluton) ho drží v magnetickém poli, dobíjí mu štíty a vysadí všechny naráz. Vejde se osm míst.
- Naloží se pravým tlačítkem, vysadí klávesou nebo tlačítkem na místo, za letu i přes útesy. Na dotyku stačí ťuknout.
- Soupeř výsadky dělá a brání se jim. Stroj vyletí napřed a vojsko vyrazí tak, aby oba dorazili zároveň; před přesilou se otočí. Když
  nepřítel vysadí u tvé základny, ozve se poradce a místo zabliká na malé mapě.

**Zvěř**

- V každé krajině žijí **plachá**, **krotká** a **dravá** zvířata, celkem sedm druhů: Ligia, Talitrus, Limulus, Bathynomus, Mixopterus,
  Macrocheira a Eunice.
- Plaché houfy utečou před vojskem. Když se to stane poblíž základny, dozvíš se to, i když nevidíš, kdo jde.
- Krotké zvíře si přivedeš pravým tlačítkem (stačí jeden dělník) a ono pak samo nosí iridium. Bez dozoru ho může odvést soupeř.
- Dravci hlídají vzdálenější ložiska. Než tam začneš stavět, musíš je vyčistit; za každého je iridium.
- Každý národ dráždí jiný smysl: Molot dupe a houfy plaší zdaleka, Benthos voní povědomě, takže na něj dravci sami nezaútočí,
  Pluton je tichý, ale jeho světlo dravce láká.
- Ve vlastní hře jde zvěř vypnout, v Kronice má svou kapitolu. V tažení zatím nežije.

**Obydlená zem**

- Kolem staveb a na cestách, kudy se hodně chodí, se krajina mění: u Molotu betonové panely a ušlapaná struska, u Benthosu povlak, u Plutonu
  slinuté sklo. Jednotky jsou na ní u základny líp vidět. Je to jen obraz, na pravidla nemá vliv, a uloží se s pozicí.

**Síla národů**

- **Benthos měl vojsko, na které nebyla odpověď**: Diadema s Archelony a trochou Alpheů porážela ve střední fázi všechno, co Molot postavil.
  Našlo ho hledání, které obě strany nechává střídavě vymýšlet vojsko proti tomu druhému. Diadema teď dává těžkým strojům jen o 2 víc (4) a
  Alpheus má slabší ránu (21,5 místo 23). Zato kolosům dá Alpheus o 36 víc, takže i Benthos na ně má zbraň.
- **Molot měl takové vojsko v pozdní hře**: Kordit s Tokamakem a pár Solenoidy porážel všechno, co proti němu Pluton postavil. Tokamak má
  slabší ránu (41 místo 48) i méně zdraví a Pluton dostal na kolosy zbraň.
- Každý národ má teď něco na kolosy: Molot Solenoid, Benthos Alpheus, Pluton Refractor a Pulsar. Tokamak a Eclipse jsou o něco slabší, Cetus
  naopak vydrží víc.
- **Anaerobiosis** nechává těla bojovat po smrtelném zásahu necelou půlvteřinu místo celé a stojí víc. Byl to zdaleka nejsilnější výzkum ve hře.
  Benthos za to dostal silnější výzkum útoku (12 % místo 10).
- **Pluton je křehčí, než vypadá.** Oheň vyřadí jeho štíty o polovinu rychleji a Impaktor má proti sklu silnější ránu. Mantle Bore čerpá
  o desetinu míň, po dvacáté minutě kvůli němu Pluton vyhrával skoro všechno.
- Konvertor Molotu vytaví z každého nákladu o 8 % víc iridia (6), protože jeho dělníci staví sami a mezitím netěží.
- Hromada Korditů už neporazí každé vojsko Plutonu: střepiny jejich střel berou okolí jen lehce, Refractor strojům ubírá víc, Paragon a Pulsar
  mají silnější ránu proti těžkým. Impaktor, Thermit a Megaton jsou o něco lepší, takže se Molotu vyplatí vojsko míchat.
- **Kašlat na výzkum se nevyplatí**, aspoň u Molotu a Benthosu. V nové zkoušce staví jedna strana jen základní jednotky a nic nezkoumá: vyhrála 6 ze 48 partií,
  vždy útokem do desáté minuty. Pluton je výjimka (11 z 24), jeho základní dílna umí sama moc; čeká na něj další verze.
- Čísla jsou změřená čtyřmi způsoby: rané střety, hledání vojsk bez odpovědi, nerovné souboje a celé partie na všech sedmi mapách
  (`docs/VYVAZENI.md`).

**Soupeř**

- **Chytřeji nakupuje.** Zná vojska, která se osvědčila, vybere to, které platí na tvoje, a helium si rozděluje, aby se dostal i k drahým
  strojům. Dřív ho rozházel za levnější jednotky a Pulsary skoro nestavěl.
- Výzkumy bere podle toho, co mu dají nejvíc, a výrobny staví podle vojska, které chce.
- Dělníci před vojskem utečou k jiné základně nebo za centrálu a po boji se vrátí. Přepady na tvé dělníky dělá míň často, ale na místo,
  které hlídáš nejhůř.
- Když mu dochází iridium, přestěhuje se na nové ložisko. Dřív po dvanácté minutě často hladověl.
- Na druhou centrálu opravdu ušetří. Dřív někdy pět minut seděl na 300 iridia a kupoval jen nejlevnější jednotky, nejčastěji Molot.
- Neposílá dělníky jednoho za druhým na staveniště, které hlídají dravci.
- Helium mu neleží ve skladu. Když se hromadí, přidá těžké stroje a postaví na ně další dílnu.
- Iridium taky ne. Velitel přidává dílny a zázemí podle toho, kolik mu zbývá, a nezakládá další, dokud ty první stojí.
- **Stratég** zkoumá ve dvou laboratořích naráz a těží o 15 % víc místo o 30. Teď umí suroviny využít, a i tak porazí Velitele skoro vždycky.
- Bunkry staví jen Důstojník. Veliteli se vojsko zavřené v bunkru nevyplácelo, chybělo mu v poli.
- Když je přesné místo pro centrálu zabrané, postaví ji vedle.
- Důstojník útočí stejně často a stejně velkým vojskem jako dřív, jen líp složeným. Velitel je o dost silnější.

**Vzhled a texty**

- Krystaly iridia jsou granátově červené a jemně rezavě žhnou, takže se nepletou s modrou Plutonu.
- Rada o transportérech a krotkých zvířatech, technický pohled ukáže u dravce vzdálenost, na kterou si tě všimne.

**Opravy**

- Nautilus se kreslil o třetinu menší a nenakláněl se spirálou ke kameře, Dural byl o osminu menší. Měřítko modelu se nepoužívalo.
- Některé starší modely měly díry (stěny Kombinátu a Arzenálu, střecha Aerodoku a další). Všechny jsou přepečené a hlídá to zkouška.
- Meteorit už nemůže zasypat krystaly místo, kam se staví nová základna.
- **Relé Lambda:** u první další základny leželo zahalené místo tak blízko, že si dělníci při těžbě sami otevřeli hnízdo a stráže jich několik
  zabily. Místo je teď dál a dravci z vedlejšího ložiska těžaře neloví. Na ostatních mapách to hlídá zkouška.
- Na telefonu jde ťuknout na letící stroj, i když se míří vedle trupu.

## 2.3.0 (23. 12. 2026)

Odpověď na Ondřejovo první delší hraní na počítači i na telefonu. Pravidla se změnila: záznamy starších verzí v ní nejdou přehrát, uložené
pozice platí dál.

**Je vidět, co je co**

- **Jednotky a stavby se odlišují od země.** Mají tenký obrys v barvě hráče (_Nastavení → Obrys jednotek_: žádný, jemný, výrazný), sytější
  nátěr a plech do studené oceli místo hnědé. V noci kolem sebe nesou kaluž světla.
- **Molot má novou sadu strojů a staveb.** Každá stavba má vlastní barvu a značku podle toho, k čemu je: žlutý Energoblok s bleskem,
  chromový Kondenzátor s fialovým heliem, olivový Arzenál s náboji, oranžový Kombinát, modrobílý Aerodok, bílý Blok VX s tyrkysovým sklem.
  Stroje dostaly výrazné díly: Karbid žlutou stavební výstroj, Kordit světlý pancíř, Thermit oranžovou nádrž, Impaktor pruhovanou radlici,
  Solenoid modrou palubu a měděné vinutí, Megaton olivovou palubu a pruhy na hlavni, Aerostat modré pruhy, Tokamak žhavý prstenec a znak
  záření. Barva hráče je na všech. Původní sada zůstala v archivu a vrátí ji _Nastavení → Vzhled Molotu_ (ne v jednosouborové verzi).
- **Těží se iridium a helium-3** (dřív ruda a voda). Iridium jsou modře zářící krystaly, helium stoupá z fialových průduchů. Když vybereš
  dělníka, zdroje se jemně rozzáří; najetí myší řekne, co to je, kolik zbývá a k čemu je to dobré.
- **Ocypode** je houf dvanácti krabů místo hejna ryb.

**Stavění**

- Při stavění se rozsvítí pole: zelená jdou, červená ne, oranžová jdou, ale škodí (místo dělníkům v cestě, u ložiska nebo u průduchu); ty
  se potvrzují druhým kliknutím a hra řekne proč. Volné průduchy a místa pro hlavní stavbu svítí samy.
- Zazdít průduch nebo krystaly nejde vůbec.

**Ztráty**

- „Jednotka ztracena: Kordit“, u větších bitev souhrn („Ztráty: 3× Kordit, Impaktor“), hlas poradce, zvuk a křížek na malé mapě, který
  sedm vteřin drží. Kliknutí na zprávu skočí na místo.

**Ze StarCraftu chybělo, teď je** (celé srovnání: `docs/SROVNANI_STARCRAFT.md`)

- **Kasemata**, bunkr Molotu: vejdou se čtyři pěší stroje, střílejí ven o pole dál a nic je netrefí, dokud stojí. Na kopuli svítí
  kontrolka za každého uvnitř. Nastupuje se pravým tlačítkem, tlačítkem _Obsadit_, nebo rovnou z výrobny přes místo srazu. Staví ji
  a obsazuje i soupeř.
- **Radar** Bloku VX: jednou za minutu ukáže na deset vteřin kus mapy kdekoli, i to, co v něm číhá. Mířit jde i do malé mapy.
- **Uložená místa kamery** na `F3`, `F4`, `F6` a `F7` (se Shiftem uložit).

**Telefon a tablet**

- Viditelné tlačítko **Menu** (nastavení, uložit, nahrát) a pauza, vlastní rozložení desky na výšku i na šířku.
- Palcová lišta: výběr rámečkem, celé vojsko, dělník, základna, skok na místo boje, dosahy, zrušení výběru, čtyři skupiny a přepínač, jestli
  vojsko cestou útočí. Stavba se umísťuje tažením a potvrzuje tlačítkem _Postavit_. Podržení příkazu ukáže popis.
- Nápověda mluví o prstech, ne o myši. _Nastavení → Rozložení_ jde přepnout ručně.

**Drobnosti:** 18 nových vět kvůli novým jménům surovin, krabům a ztrátám; Kronika vysvětluje, co se těží a proč; divák na telefonu nevidí
povely, které nemůže dát. Rovnováha národů se po přidání bunkru přeměřila (216 partií) a drží.

## 2.2.1 (23. 12. 2026)

- **Nové obsazení podle poslechu:** 14 rolí mluví jiným hlasem (Karbid, Kordit, Thermit, Megaton, Solenoid, Aerostat, Tokamak, Pagurus,
  Paragon, všichni tři poradci, v příběhu Halden, Voss a Mater). Texty i pravidla jsou stejné.
- **Oprava:** po nové verzi si prohlížeč ověří, že má čerstvé zvuky. Jinak by mohl stříhat věty podle nové tabulky ze starého souboru.

## 2.2.0 (23. 12. 2026)

Hra mluví. Pravidla se nezměnila, uložené pozice a záznamy z verze 2.1 platí dál.

- **Hlasy pro všechno:** 389 replik pro 24 druhů jednotek, tři poradce, postavy tažení a vypravěče, 31 různých hlasů. Molot mluví česky,
  Benthos latinsky (zápisky biologů ze staré lodi), Pluton anglicky (palubní protokol). Poradci a příběh jsou česky u všech, protože na ně
  hráč musí reagovat hned. Překlad cizích hlášek je dál v bublině.
- **Každý národ zní jinak:** Molot z vysílačky a z reproduktorů strojů, Benthos z hloubky a přes šepot, Pluton jako mysl v krystalu.
- **Nastavení → Řeč jednotek:** _Podle národa_, nebo _Česky_ (pak mluví česky i Benthos a Pluton).
- **Vypravěč** přečte zadání mise, tlačítkem u textu ho pustíš znovu.
- **Rozhovory v misích** počkají, až postava domluví; poradce do příběhu nevstupuje.
- **Kronika:** jednotka se po kliknutí představí a její věta zůstane pod jménem i s překladem.
- Opravy: tři hlášky Plutonu volaly dělníka starým jménem, dva české překlady byly v mužském rodě pod ženským hlasem.

## 2.1.0 (22. 12. 2026)

Schopnosti národů dostaly smysl, mapy tajemství a hra zvuk. Přibyl technický pohled, uložené pozice a vlastní hra s pravidly podle
hráče. Pravidla se změnila, záznamy a uložené hry z verze 2.0 v ní nejdou otevřít.

- **Technický pohled** (levý `Alt` nebo tlačítko s okem): síť polí 1×1, zelené siluety vlastních a červené cizích jednotek i staveb,
  dostřel plnou a dohled přerušovanou čarou. Kruhy jedné strany se slévají do jednoho obrysu a plocha je sytější tam, kam dostřelí víc
  zbraní; vybrané jednotky (nejvýš dvanáct) mají navíc každá svůj kruh. Barvy stran dostane i minimapa. Ťuknutí ho rozsvítí na tři
  vteřiny, podržení na celou dobu. Neprozradí nic, co hráč nevidí.
- **Uložené pozice:** vlastní jméno, obrázek bojiště, kolik jich chceš. Otevřou se hned a platí i pro mise. `F5` uloží rychle, `F9` se
  vrátí. Hra se sama uloží při pauze, odchodu i skrytí okna a po pádu prohlížeče z ní zůstane záchranný záznam. V pauze je _Uložit_,
  _Nahrát_, _Začít znovu_ a _Ovládání_; co nejde vzít zpátky, se nejdřív zeptá. Od téhle verze pozice přežijí i ladění čísel jednotek.
- **Vlastní hra** místo volné bitvy: týmy (každý sám, dva na dva, jeden proti třem), čtyři druhy hry (_Zničení_, _Náhlá smrt_, _Závod
  o rudu_, _Jatka_), zásoby na začátku, velikost ložisek, strop vojska, známý nebo odkrytý terén, startovní místa.
- **Tři nové mapy:** _Acheron_ (lávová řeka se třemi brody), _Lethe_ (zatopený kráter), _Relé Lambda_ (čtyři hráči kolem náhorní plošiny).
  Voda se vlní bez pravidelné mřížky.

- **Schopnosti podle národa**, každý má tři větve výzkumu, které vyplývají z jeho příběhu:
  - _Molot_ – ráže, pancíř s opravami a průmysl. Rány mají větší sílu, ale asi pětina jde vedle. Nové: Tříštivá munice, Dálkoměr, Polní
    dílna, Sériová výroba. Solenoid umí sundat letce.
  - _Benthos_ – jedy a enzymy, smysly, tělo. Nové: Conotoxin (jed homolice), Hydrolasis (enzymy rozloží padlého), Linea Lateralis
    (postranní čára cítí pohyb v mlze), Anaerobiosis (život bez kyslíku). Velká těla odolají tlaku výbuchů.
  - _Pluton_ – hlubinná těžba, krystaly a světlo, tlak a pole. Nové: Mantle Bore (ruda přímo z pláště), Ringwoodite (víc vody), Seismic
    Array (cítí kroky na dálku), Implosion Core (výbuch dovnitř, který stáhne jednotky k sobě).
- **Zahalená místa.** Na každé mapě leží ostrůvky husté mlhy. Skrývají opuštěný sklad, spící stroj, hnízdo s Prastarým, starý vysílač,
  úlomek zrcadla, nebo miny. Co kde je, se v každé partii losuje; soutěžní mapy to mají souměrné.
- **Události:** pád meteoritu plného rudy, výpadek zrcadel, písečná bouře. V nastavení bitvy je volba _Neznámo_ (vypnuto, jen místa, vše).
- **Kronika** si zapisuje, co už jsi v terénu objevil.
- **Zvuk od začátku:** databáze 1024 volně použitelných zvuků (68 skupin, česky popsaných), z ní 288 ve hře. Vzdálené rány znějí jinak než
  blízké, krajina má ozvěnu, vítr a noc podle mapy, vojsko v záběru hučí.
- **Hudba s přechody:** klid, blížící se nebezpečí, boj, záhada, pauza. Nová skladba nastoupí na začátku taktu. Zatím hrají skladby
  z verze 1, místa pro nových šestnáct jsou připravená.
- **Vyvážení** raných střetů, dlouhých bitev a celých partií, postup a čísla jsou v `docs/VYVAZENI.md`. První jednotky všech národů mají
  nová čísla, Thermit už nepálí celou řadu plnou silou. Výzkum útoku má každý národ jinak silný a Wolframové jádro proráží pancíř.
  Molot vytaví z rudy o 6 % víc, protože mu dělníci při stavbě netěží.
- **Jas** v nastavení; noční bouře už obraz tolik nezatmí a oko si na tmu zvykne.
- **Vylepšení jsou vidět:** stroje, krunýře a krystaly s každým stupněm víc září, po dokončení výzkumu projede vojskem vlna. V panelu
  jednotky je seznam vylepšení, která jí pomáhají, počet zničených cílů a hodnost.
- **Soupeř** zkoumá zahalená místa, vyhýbá se jejich strážcům, nové schopnosti používá a umí rychlý útok na těžaře. Každý velitel má trochu
  jinou povahu, útoky nechodí na vteřinu stejně. V závodě o rudu hospodaří, v jatkách podle skóre spěchá, nebo šetří vojsko.
- **Klávesa `G`** přepíná ukazatele zdraví (u zraněných, u všech, jen u vybraných). Dva hráči na mapě pro čtyři začínají proti sobě.
- **Opravy:** Mobula nezraňovala pozemní cíle (střela zmizela bez účinku, i ve verzi 2.0); strop vojska ve dvou hráčích byl omylem 90 místo
  120, když mapa měla zahalená místa; dva popisky používaly staré jméno dělníka.

## 2.0.0 (22. 12. 2026)

Reakce na hodnocení 2,5 z 5: nová grafika od základu, pravidla hry zůstala stejná a uložené hry platí dál.

- **Modely:** všech 66 kusů (jednotky, stavby, krajina) postavených znovu v Blenderu, povrch zapečený ze skenů skutečných kovů, rzi,
  betonu, kamene a kůže. Molot jsou těžké stroje a ocel, Benthos tvorové z hlubiny, Pluton tmavé sklo a titan.
- **Světlo:** fyzikální odlesky s odrazy oblohy, stínová mapa, filmové tónování. Obraz je tmavší a kontrastnější, ve dne nic nepřepaluje.
- **Krajina:** skenované povrchy, skály a útesy, kolem Molotu struska, kolem Benthosu porost kolonie, voda s vlnami a odrazem oblohy,
  prach hnaný větrem. Kde se hodně chodí, vznikají vyšlapané cesty.
- **Pohyb:** stroje při rozjezdu zvednou příď, při brzdění ji skloní, zásah a zpětný ráz jimi cuknou.
- **Efekty:** oheň, výbuchy a kouř ze simulace proudění, prach a hlína podle krajiny, trosky, padlé stroje zůstanou ležet, stavby se
  sesypou.
- **Suroviny:** místo jantaru ze stromů ruda z ložisek (ve světle praská skála a odkrývá novou) a místo rosy voda sražená z páry průduchů.
- **Nové jméno hry:** Dinferno (dřív Světlolom). Uložené hry a nastavení se převezmou.
- **Jména a příběh:** Molot (technické názvy), Benthos (latina podle zvířat) a Pluton (anglické sci-fi) místo Huti, Přílivu a Chóru.
  Všichni tři pocházejí z jedné lodi, jejich původ a vývoj je v Kronice.
  Nové názvy mají i všechny jednotky, stavby, vylepšení, mapy, postavy a mise, dialogy jsou vážnější.
- **Hlasy:** umělá čeština je pryč. Jednotky zatím odpovídají zvukem a titulkem, skutečné hlasy přijdou v další verzi.
- **Program pro Windows** na stránce Releases.
- Ukazatel výkonu (F8 nebo Nastavení) a údaje ke zkopírování; verze a sestavení v _O hře_.
- Opravy: ovládací panel zakrýval nastavení otevřené z pauzy; uložení nové hry mazalo starší uložené hry; krajina za okrajem mapy
  prosvítala z neprozkoumané tmy; po každé partii zůstával v paměti grafiky zbytek krajiny.

## 1.0.4 (22. 12. 2026)

- Ostřejší kresba povrchů, hlavně při sníženém rozlišení. Ve dne méně záře, jednotky v bitvě jsou čitelnější.

## 1.0.3 (22. 12. 2026)

- Rozlišení obrazu se řídí skutečným časem grafické karty, trefí se napoprvé a příště se rovnou použije. Hra běží i bez grafické karty, jen s nejúspornějším obrazem.
- Zničená stavba zanechá stopu podle národa. Uložené hry z verze 1.0.2 zůstávají platné.

## 1.0.2 (22. 12. 2026)

- Načítání: povrchy krajiny jsou hotové obrázky (`assets/tex`, vyrábí je `tools/povrchy/vyrob.mjs`), dřív je při startu počítala grafika. Shadery se překládají souběžně za načítací obrazovkou a za hry už žádný nepřibude.
- Stavba, která rodí pozemní jednotky, nejde založit na místě bez cesty ven. Soupeř si tak dřív uvěznil část vojska.
- Učeň posílá malé vlny: první asi šest jednotek v 5:30, další po 2:20 a postupně větší. Dřív přišel v 7:20 rovnou se sedmnácti.

## 1.0.1 (22. 12. 2026)

- Pohyb: velké jednotky projdou i úzkou uličkou mezi stavbami, skupiny se nemotají kolem cíle, dělníci se u stromu střídají ve frontě. Nájezdy na plošiny jsou širší, na Kotli je horní na lepším místě.
- Soupeř: staví proti tomu, co u tebe viděl, rozšiřuje se až pod ochranou vojska, útočí ve světle nebo ve tmě podle toho, co komu svědčí, a utrácí přebytek. Bez dělníků vyrazí do posledního útoku.
- Pravidla: kdo přijde o všechny hlavní stavby, tomu soupeř po 30 vteřinách uvidí i zbytek. Partie se tak nezasekne kvůli jedné schované stavbě. Maják brání Přílivu, aby se v jeho světle hojil.
- Vyvážení podle změřených soubojů a 32 partií: Huť 10, Chór 12, Příliv 10 výher.
- Obraz: nové výbuchy, plameny, kouř a ožehnutá zem. Kamera v hlavní nabídce sleduje boj. Neprozkoumaná krajina a voda stojí méně výkonu.

## 1.0.0 (22. 12. 2026)

První hratelná verze.

- Tři národy, 24 jednotek, 24 staveb, výzkum, schopnosti, 4 mapy, putující světlo.
- Soupeř na 4 úrovních. Staví podle toho, co viděl, útočí podle světla a hlídá si základnu.
- Tažení: Zhasnutá pec, Čtyři světla, Jdi se světlem, Světlolom.
- Skupiny, řazení rozkazů, hlídky, zastavení času s rozkazy, uložení, záznamy a sledování soupeřů.
- Hudba pro klid a boj každého národa, hlášky všech jednotek, mluvené dialogy.
