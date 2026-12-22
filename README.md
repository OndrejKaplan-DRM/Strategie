# Světlolom

Původní strategie v reálném čase pro prohlížeč. Planeta Morana nemá slunce, krajinou putuje pás světla od zrcadel na obloze. Tři národy z toho mají každý něco jiného:

- **Huť** (železo a pára) světlo neřeší, stavby musí postavit a umí je opravovat,
- **Příliv** (mořský lid) se ve tmě hojí, zrychluje a jeho Ježovky v ní mizí,
- **Chór** (zpívající sklo) má na světle ochranný lesk, ve tmě mu ho vrátí jen Maják.

Obsah: 24 jednotek, 24 staveb, 4 mapy pro volnou bitvu, tažení o 4 misích s mluvenými dialogy, 4 úrovně soupeře, záznamy partií, vlastní hudba, zvuky a hlasy.

## Spuštění

```
npm install          # three, esbuild (playwright jen pro zkoušky)
node tools/pack.mjs         # ostrá verze do dist/
node tools/pack.mjs --dev   # vývojová verze do out/dev, vystaví window.app
node tools/offline.mjs      # jeden soubor out/Svetlolom.html i se zvukem
```

`dist/` stačí nahrát na libovolný statický web. Jeden soubor z `offline.mjs` funguje i otevřený z disku.

## Jak je to postavené

| Složka | Co v ní je |
| --- | --- |
| `src/sim` | Simulace: 20 kroků za vteřinu, bez grafiky a bez DOM, stejný vstup dá vždy stejný výsledek. Běží i v Node. |
| `src/data` | Jednotky, stavby, mapy, národy, texty hlášek. `fit.js` a `vs.js` jsou vypočítané. |
| `src/gfx` | Kreslení ve three.js: terén, modely z kódu, světlo, částice, portréty. Povrchy jsou obrázky z `assets/tex`. |
| `src/ui` | Ovládání, spodní panel, minimapa, nabídky. |
| `src/audio` | Přehrávání zvuků, hlasů a hudby podle dění. |
| `src/game` | Jedna partie, mise tažení, kvalita obrazu. |
| `tools` | Sestavení, výroba zvuku (`tools/audio`, Python) a povrchů (`tools/povrchy`), měření vyvážení. |
| `test` | Zkoušky v Node a ve skutečné stránce (Playwright). |

Hráč, soupeř i mise ovládají svět jedinou cestou, funkcí `command()`. Uložená hra je semínko a seznam rozkazů, při načtení se partie znovu rychle odehraje. Z toho plyne jediné tvrdé pravidlo: **nic v simulaci nesmí záviset na snímcích, `Math.random` ani na skutečném čase.** Změna pravidel zneplatní uložené hry, proto při ní zvyš `RULES` v `src/main.js` (`VERSION` je jen číslo vydání).

## Zkoušky

```
node test/models.mjs                    # modely: síť, půdorysy, pózy
node test/soubezne.mjs                  # načítání se souběžným překladem shaderů (jako Chrome na Windows)
node test/mise.mjs vse 0,1,2 1,2        # celé tažení odehraje bot
node tools/match.mjs hut chor zebra 2 5 # jedna partie soupeř proti soupeři
node tools/serie.mjs hraz 1,2,3         # série pro vyvážení
node tools/duely.mjs -v                 # souboje stejně drahých skupin, přepíše src/data/vs.js
node tools/play.mjs test/scen/ovladani.mjs   # skutečná myš a klávesnice ve stránce
node tools/play.mjs test/scen/pruchod.mjs    # celé tažení ve stránce: uložení, výhra, prohra, závěr
node tools/play.mjs test/scen/ostra.mjs      # ostrá verze i se zvukem, adresa v proměnné URL
node tools/diag.mjs                          # zaseknuté jednotky a pomalé kroky simulace
node tools/sirka.mjs                         # nejužší průchody na mapách
node tools/pochod.mjs                        # pochody skupin: kolik jednotek a kdy dojde
node tools/obtiznosti.mjs                    # úrovně soupeře proti sobě
```

Uloženou hru, záznam a dlouhé simulace zkoušejí ještě `test/scen/zaznam.mjs`, `divak.mjs` a `test/mise.mjs`. Snímky pro kontrolu vzhledu dělají `bitva.mjs`, `efekty.mjs`, `pozar.mjs`, `nabidka.mjs` a `shoda.mjs` (porovnání před a po úpravě kreslení).

## Zvuk

`tools/audio` zvuky, hlasy i hudbu vyrobí znovu od nuly. Potřebuje sbírku VSCO 2 CE a model hlasu Piper „jirka“ ve složce `dl/` (nejsou součástí zdrojáků). Hotové MP3 leží v `assets/audio`.

## Licence cizích částí

three.js (MIT), písma Grenze Gotisch a Alegreya Sans (SIL OFL 1.1), nástroje VSCO 2 Community Edition (CC0), hlasový model Piper cs_CZ „jirka“ (nahrávky CC0). Podrobnosti jsou v `LICENCE_CIZI.md`.
