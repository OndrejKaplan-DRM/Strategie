# Lekce projektu (nejvýš 40 řádků)

- **Vada, která vypadá jako styl, je pořád vada.** Překryv ostrovů v textuře (až 45 %) jsem tři kola brala jako „rezavý vzhled“. Co jde
  spočítat (překryv, díry, půdorys), počítej testem hned. Rozsah: zapékané modely. Důkaz: `test/models.mjs`, vadných bylo 44 z 66 modelů.
- **`xatlas.add_uv_mesh` slepí ostrovy se shodnou hranou v UV.** Před balením dej každý ostrov na vlastní místo. Rozsah: xatlas 0.0.11.
- **Vzhled posuzuj ze hry, ne z nástroje.** Blender ukázal hezký vak, hra „oči“; Blender hezký kouř, hra zakrytou bitvu. Rozsah: všude.
- **Test cyklu najde, co počty kreslení ne.** Po každé partii zůstávalo v grafice 106 geometrií. Rozsah: všechny hry s více partiemi.
- **Nevyrovnané partie nejdřív znamenají nestejné hospodářství nebo rozum soupeře, ne čísla jednotek.** Porovnej v míru vytěžené suroviny po
  minutách, vypiš odmítnuté rozkazy, co soupeř chce a kupuje **a co mu leží ve skladu**. Když přídavek surovin výsledkem nepohne, ztrácí se
  jinde: strop pěti dílen nechával ladem až 900 iridia. Šest takových chyb pohnulo výsledkem o 20–40 bodů. Důkaz: `docs/VYVAZENI.md`.
- **Vojska k porovnání nevybírej, nech si je hledat obě strany.** Předem vybraná ukazovala rovnost, hledání našlo dvě vojska, na která druhá
  strana neměla odpověď (0,42 a 0,41). Pak citlivost všech čísel z jednoho měření. Rozsah: hry se skládáním vojska. `tools/orakulum.mjs`.
- **Každý měřený zápas potřebuje vlastní semínko.** Se společným se náhodná povaha soupeře opakuje ve všech partiích a výsledek uhne
  o 6–12 bodů, i když interval spolehlivosti vypadá těsně. **A každé kolo nová semínka:** tři kola se stejnými byla jedno a totéž měření
  (29 : 7, s novými 12 : 23). Rozsah: všechna měření s losováním. Důkaz: `tools/otevreni.mjs`.
- **Rozehraná hra jde uložit, jen když je její stav čistá data.** Funkce a uzávěry v misích se musely přepsat na jména akcí. Rozsah: všechny
  hry s ukládáním, myslet na to od začátku. Důkaz: `src/game/snimek.js`, `test/snimek.mjs`.
- **Sjednocený obrys mnoha kruhů** kresli jako pole vzdáleností se směsí „větší vyhrává“ a čáru dej tam, kde je nula. Žádné počítání
  průniků, 400 dosahů za jeden průchod. Rozsah: dosahy, zóny, dohled. Důkaz: `src/gfx/technika.js`.
- **Hlas pro krátké hlášky nahrávej po rolích, ne po větách.** Celá role jedním dechem, pokyn k náladě mezi odstavci, křik až na konec, střih
  podle časů znaků. Rozsah: ElevenLabs v4. Důkaz: 575 vět z 53 nahrávek, žádná k předělání.
- **Srozumitelnost měř až po efektech.** Suché nahrávce rozuměl přepis všude, po ozvěně a šepotu osmi českým větám ne. Kontrola hotových
  souborů hry trvá deset minut a řekne, kde ubrat. Rozsah: všude, kde se hlas zpracovává. Důkaz: `tools/hlasy/kontrola.py --hra`.
- **Klíč, který sešna nesmí vidět, patří do tajných proměnných repa** a práci s ním dělá Actions: úkol tam jde commitem, výsledek zpátky
  větví. Údaje z účtu šifruj, logy veřejného repa čte kdokoli.
- **Data a tabulka k nim musí přijít ze stejné verze.** Zvuk pod stejným jménem vezme prohlížeč z paměti a nová tabulka ho rozstříhá špatně.
  Načítat s `cache: 'no-cache'`, nebo dát do jména otisk. Rozsah: hry s balenými zvuky. Důkaz: zkouška se serverem `max-age=3600`.
- **Výměnu hlasu ověř otiskem mluvčího.** Id, stránka a nahrávka jsou tři místa, kde se dá splést; shoda s ukázkou, kterou člověk vybral,
  je 0,70–0,92, s ostatními pod 0,61. Rozsah: obsazování hlasů.
- **Čitelnost dělá odstín a obrys, ne jas.** Zesvětlení kusů nic nezvedlo (54 → 48 %), nátěr v barvě hráče a linka ano (v noci 26 → 71 %).
  U ostnatých tvarů linku ztenčit, jinak je slije do skvrny. Rozsah: hry shora. Důkaz: `test/scen/citelnost.mjs`, `docs/GRAFIKA.md`.
- **Rovnováhu nesuď ze dvou map.** Tatáž pravidla: dvě mapy 58 % pro Molot, druhé dvě 40 %, dohromady 49 %. Důkaz: `docs/VYVAZENI.md`.
- **Délku mise řídí tempo soupeře, ne čísla strojů.** Strop zázemí rostoucí s časem a věže u nájezdu: medián z 10 na 20 minut. Samotné zpomalení
  partie zkrátilo, soupeř padl při prvním útoku. Rozsah: úrovně proti počítači. Důkaz: `docs/UROVNE.md`.
- **Rozbor deníku (26. 12.):** ze 40 chyb 11 v rozumu soupeře, 9 v rozložení na telefonu nebo malém okně, 5 v umístění na mapě, 4 v modelech.
  Co se opakuje, dostane hlídače: `velikosti.mjs` projde nabídky i na telefonu a tabletu. Hned první spuštění našlo, že telefonní styl platil až po první
  bitvě. Prvek před měřením posunout doprostřed, jinak ho „překryje“ lišta u okraje a polovina nálezů je falešná.
- **Celá sada zkoušek i po změně, která vypadá jako jen vzhled:** oprava stylu hlášek zastavila každý záznam mise (26. 12.).
- **Většina nápadů na soupeře nevyjde** (18 z 48 nevydařených pokusů). Nejdřív nové chování proti starému na nových semínkách, hned potom i
  rovnováha národů, a měnit jednu věc naráz: 25. 12. jsem posun rovnováhy připsala čekání soupeře, a půlku dělala nová čísla Plutonu.
