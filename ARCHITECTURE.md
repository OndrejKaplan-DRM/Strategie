# Architektura

Hra je jedna stránka: `src/main.js` → esbuild → `app.js`, vedle ní složky `g/` (grafika) a `audio/`. Žádný framework, jediná knihovna
za běhu je three.js r188. Kreslí se ve WebGL 2.

## Vrstvy

```
data/   pravidla, ceny, texty, mapy, krajiny          ← jediný zdroj pravdy pro čísla
sim/    svět, 20 kroků za vteřinu, bez DOM a bez grafiky  ← stejný vstup = stejný výsledek
game/   jedna partie (session), mise, kvalita obrazu
gfx/    obraz: čte svět, nikdy do něj nezapisuje
ui/     HUD, nabídky, vstup: do světa jen přes command()
audio/  zvuky, hlasy, hudba podle událostí světa
main.js stavy aplikace: start → menu ⇄ hra ⇄ pauza → konec; ukládání
```

- **Jediná cesta do světa je `sim/commands.js` → `command(W, hráč, jednotky, rozkaz)`.** Používá ji člověk, soupeř (`sim/ai.js`) i mise.
- **Záznam** = semínko + seznam rozkazů, při přehrání se partie znovu odehraje. **Uložená pozice** má k tomu snímek celého světa
  (`game/snimek.js`), otevře se proto hned. Obojí stojí na tom, že stejný svět pokračuje vždy stejně: v `sim/` nesmí být `Math.random`,
  skutečný čas ani nic závislého na snímcích obrazu a ve světě nesmí být funkce ani odkazy ven. Změna pravidel zneplatní záznamy →
  zvýšit `RULES` v `src/game/ukladani.js`; pozice platí dál, dokud se nezmění tvar snímku (`TVAR` v `game/snimek.js`).
- Svět hlásí dění polem `W.events` (výstřel, zásah, smrt…). `gfx/fx.js` a `audio/` z něj dělají efekty.
- V simulaci se suroviny jmenují zkratkami `J` (iridium) a `R` (helium-3); `cost: [iridium, helium]`. Jména, barvy a vysvětlení pro hráče
  jsou jen v `data/suroviny.js`.

## Pravidla navíc (od 2.1)

| Soubor                                                     | Úkol                                                                                                         |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `data/upgrades.js`                                         | 27 vylepšení: ceny, texty, komu pomáhají (`pro`, funkce `prospiva`); větve a příběh jsou v `data/pribehy.js` |
| `sim/mista.js`                                             | zahalená místa a události: co kde je (losuje semínko), kdy se otevřou, co z nich vypadne, strážce hnízda     |
| `sim/combat.js`                                            | rozptyl Molotu, jed, život bez kyslíku, implozní pulz, paprsek proti letcům                                  |
| `sim/fog.js`                                               | postranní čára a seismika (pohyb v mlze), zahalené ostrůvky, bouře                                           |
| `game/zpravy_sveta.js`                                     | hlášení o místech a událostech, odemykání záznamů v Kronice, odhad hrozby pro hudbu                          |
| `gfx/mlha.js`, `gfx/fx_svet.js`                            | vrstvy mlhy nad ostrůvkem a její rozplynutí; meteorit, bouře, hnízdo, zrcadlo                                |
| `ui/hud_vyber.js`                                          | popis vybrané jednotky: údaje, vylepšení, zničené cíle, hodnost, fronta                                      |
| `sim/druhy.js`, `game/soutez.js`                           | druhy vlastní hry: kdo a kdy vyhrál (v simulaci), úkol, stav a hlášení (na obrazovce)                        |
| `sim/units.js`                                             | krok všech jednotek: omráčení a náprah, pak funkce rozkazu z tabulky `ROZKAZY`                               |
| `sim/rozkazy.js`, `sim/delnici.js`, `sim/telesa.js`        | další v řadě a uváznutí; těžba, stavění a opravy; setrvačnost, vytlačování a zdi                             |
| `sim/pohyb.js`, `sim/schopnosti.js`, `sim/hospodarstvi.js` | hledání cesty, schopnosti a běh staveb (fronty, výzkum, voda)                                                |
| `ui/ovladani.js`                                           | registr kláves: čte ho vstup (`ui/input_klavesy.js`), nápověda i `test/klavesy.mjs`                          |
| `gfx/technika.js`                                          | technický pohled: pomocné obrazy dosahů, maska siluet, síť polí na zemi                                      |

## Přibylo ve verzi 2.3

| Soubor                                                    | Úkol                                                                                                                                                  |
| --------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `sim/posadka.js`                                          | bunkr: nástup, výstup, střelba ze střílen, ochrana posádky. Kdo je uvnitř, není ve `W.units`, ale ve `W.uvnitr` a v `b.uv`, a má `u.v` = číslo stavby |
| `sim/place.js`                                            | kde jde stavět: `canPlace` (zákaz a důvod), `vyhrada` (jde to, ale škodí: v cestě dělníkům, u ložiska, u průduchu)                                    |
| `sim/commands.js` → `sken`                                | radar: zóna `eye` s příznakem `sken`, `sim/fog.js` v ní odhalí i číhající; přebíjení je v `b.skenT`                                                   |
| `game/ztraty.js`                                          | padlé jednotky sečte po 0,55 s do jedné zprávy, hlas, křížek na malé mapě                                                                             |
| `gfx/kresli_zdroje.js`                                    | krystaly a průduchy: záře, rozsvícení při vybraném dělníkovi, helium nad průduchem                                                                    |
| `gfx/batch.js`                                            | obrys v barvě hráče (`obrysy`, šablona hloubky) a tón těla `uTon`                                                                                     |
| `ui/input_stavba.js`                                      | umístění stavby: barevná pole, důvod, druhé kliknutí u oranžové, tažení na dotyku                                                                     |
| `ui/zarizeni.js`, `ui/lista.js`, `ui/styl/mobil.css`      | poznání telefonu a tabletu (třídy na `<body>`), palcová lišta, rozložení; `proPrst()` přepíše nápovědu z myši na prst                                 |
| `gfx/models/index.js` → `PUVODNI`, `main.js` → `vzhled()` | dvě sady modelů Molotu, archiv je v `assets/mod_puvodni`                                                                                              |

## Přibylo ve verzi 2.4

| Soubor                               | Úkol                                                                                                                                               |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `sim/preprava.js`                    | transportéry (`def.naklad`): nástup, let, výsadek po jednom nebo naráz, pád s posádkou. Palubu vede `posadka.js` stejně jako bunkr                 |
| `sim/ai_vysadek.js`                  | soupeř: kdy se výsadek vyplatí, kudy letět mimo protiletadla, výsadek současně s útokem vojska, obrana vlastní základny proti výsadku              |
| `sim/ai_vyroba.js`, `data/souhra.js` | soupeř: cílové složení vojska podle změřeného modelu a viděných jednotek, helium po přihrádkách. Tabulky vyrábí `tools/smesi.mjs`, ručně se nemění |
| `data/zver.js`                       | sedm druhů zvířat, co žije v které krajině (`ZVER`) a na jakou vzdálenost si které zvíře všimne kterého národa (`SMYSLY`)                          |
| `sim/zver.js`                        | houfy a doupata: rozmístění souměrné podle mapy, útěk, ochočení (`ochoc`), nošení iridia, návrat dravců k doupěti. Stav je v `W.stada` a v `u.zv`  |
| `sim/ai_zver.js`                     | soupeř zvěř ochočuje, před stavbou vzdálené základny čistí doupata a dělníky k nim neposílá                                                        |
| `sim/cile.js` → `neskodne`           | vojáci si plachých a krotkých zvířat nevšímají; dravci si nevšímají Benthosu, dokud je sám nenapadne                                               |
| `game/rady.js`                       | rady začátečníkům: co chybí v rozjezdu a jednou za život i triky                                                                                   |
| `gfx/stopy.js`                       | obydlená zem: cesty a zázemí staveb tří národů, jen obraz; ukládá se s pozicí jako `V.stopy`                                                       |
| `gfx/poses/zver.js`                  | pohyb a velikost zvířat, barvu podle krajiny dává `pigment()`                                                                                      |
| `ui/input_paluba.js`                 | nakládání a výsadek myší i prstem                                                                                                                  |

Zvěř patří neutrálnímu hráči (`p.neutral`). Neodkrývá mapu, neplete se do statistik, vítězství ani do obydlené země. Vypíná ji volba _Zvěř_
ve vlastní hře (`opt.zver`), v misích není.

## Uložené hry (od 2.1)

| Soubor              | Úkol                                                                                                                        |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `game/snimek.js`    | `sejmi(W)` udělá ze světa (i s rozepsanou misí) prostá data, `ozivni()` z nich zase svět; co je v datech hry, se jen odkáže |
| `game/uloziste.js`  | databáze prohlížeče (seznam a data zvlášť); když není, paměť a jen rozkazy v malém úložišti                                 |
| `game/ukladani.js`  | pozice, rychlé, samočinné a záchranné uložení, záznamy dohraných her, nahrání                                               |
| `ui/menu_pozice.js` | stránky _Uložit hru_ a _Nahrát hru_                                                                                         |

Děj misí se plánuje jménem (`M.after(16, 'prvniNajezd')` → funkce v `deje` mise), ne funkcí: jinak by mise nešla uložit. Hlídá to
`test/snimek.mjs` (oživený svět musí pokračovat krok po kroku stejně) a `test/scen/ukladani.mjs`.

Zahalená místa a události zapíná `opt.mista` a `opt.udalosti` (volba _Neznámo_). Vzhled čte jen `W.mista` a události z `W.events`.

## Zvuk (`src/audio`)

`audio.js` směs, hlasitosti, zvuky jednotek; `soubory.js` načítání výřezů; `prostredi.js` vítr, bouře, hučení vojska, ozvěna;
`hudba.js` skladby podle dění s nástupem na začátku taktu. Podrobnosti a dílna: `docs/ZVUK.md`.

## Moduly obrazu (`src/gfx`)

| Soubor                                                                        | Úkol                                                                                                                 |
| ----------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `engine.js`                                                                   | cílový obraz s vysokým rozsahem, mapa světel, záře, závěrečný průchod (tónování, vyhlazení, zrno), měření času karty |
| `glsl.js`                                                                     | sdílené uniformy `U`, putující světlo (`sunAt`, `sunDir`, `sunCol`), mlha války, AgX tónování                        |
| `pbr.js`                                                                      | mikrofasetové osvětlení `svit()`, odrazy okolí, odběr stínové mapy                                                   |
| `shadow.js`                                                                   | stínová mapa promítnutá podél místního směru slunce nebo měsíce                                                      |
| `ao.js`                                                                       | měkké zastínění pod jednotkami a stavbami                                                                            |
| `terrain.js`                                                                  | krajina po kusech, 7 vrstev skenovaných povrchů, voda a láva, otisky bitvy, mlha války                               |
| `flora.js`                                                                    | trsy a chrastí                                                                                                       |
| `model.js`                                                                    | načtení vypečených modelů z `g/mod`                                                                                  |
| `pose.js`                                                                     | zápis matic kostí do textury                                                                                         |
| `batch.js`                                                                    | kreslení: jeden druh = jedno volání, stíny, rozestavěné a mizející kusy, náhled stavby                               |
| `poses/*`                                                                     | pohyb: `hut`, `priliv`, `chor`, `svet`; `kroky.js` je chůze s chodidly na zemi                                       |
| `view.js`                                                                     | pohled na svět: kamera, plynulost mezi kroky simulace, skládání snímku                                               |
| `trosky.js`                                                                   | pád těl, rozlet dílů, zřícení staveb, suť                                                                            |
| `kresli_jednotku.js`, `kresli_stavbu.js`, `kresli_strely.js`, `rozmisteni.js` | metody pohledu: jednotka, stavba, střela, skály a vraky                                                              |
| `pruzeni.js`                                                                  | setrvačnost těl: rozjezd, brzdění, zatáčka, zásah, zpětný ráz                                                        |
| `fx.js`, `fx_boj.js`, `fx_dilo.js`, `fx_barvy.js`                             | efekty z událostí: základ a ovzduší, boj, práce a schopnosti, barvy                                                  |
| `particles.js`                                                                | částice a paprsky; ohně a kouře ze simulace                                                                          |
| `overlay.js`                                                                  | kruhy výběru, ukazatele zdraví, dosahy                                                                               |
| `portrait.js`                                                                 | portrét a ikony z týchž modelů ve studiovém světle                                                                   |

Velké třídy (`View`, `FX`, `Menu`, `AI`) mají metody v několika souborech, na konci hlavního souboru je spojí
`Object.assign(Třída.prototype, …)`. V simulaci takhle: `sim/ai.js` (rozum), `ai_hospodarstvi.js`, `ai_vyroba.js`, `ai_vojsko.js`, `ai_plany.js` (data).
Mise jsou po jedné v `game/mise/`, společné skriptování v `skript.js`.

Pořadí snímku (`View.render`): mapa světel → stínová mapa (krajina, modely) → modely → krajina → kontaktní zastínění → tráva → voda →
značky → částice → technický pohled → značky navrch → portrét → závěrečný průchod.

Jak vznikají modely a povrchy a jak vypadá jejich formát: `docs/GRAFIKA.md`.

## Data za běhu

`src/core/data.js` bere soubor buď z `window.__DATA` (jednosouborová verze), nebo z `g/…`. Binární `.bin` se podávají jako base64 `.txt`,
protože leckterý hostitel (i artefakty na claude.ai) `.bin` nepodá. Modely se načítají podle potřeby: nabídka jen své, partie podle
frakcí, Kronika podle otevřené záložky.

## Kvalita obrazu

`game/quality.js`: předvolby `auto`, `usporna`, `vyvazena`, `plna`. `auto` měří skutečné snímky (a čas karty, když ho prohlížeč nabízí)
a mění rozlišení v 7 stupních; když nestačí ani nejnižší, ubere stíny, trávu a částice. Slabé karty (Intel, mobilní) dostanou modely
s polovičními texturami a menší stínovou mapu.

## Sestavení

| Příkaz                      | Výstup                                            |
| --------------------------- | ------------------------------------------------- |
| `node tools/pack.mjs`       | `dist/` ostrá verze (web, artefakt, Electron)     |
| `node tools/pack.mjs --dev` | `out/dev/` pro zkoušky, vystaví `window.app`      |
| `node tools/offline.mjs`    | `out/Dinferno.html`, všechno v jednom souboru     |
| `desktop/` + GitHub Actions | `Dinferno.exe` pro Windows (viz `docs/VYDANI.md`) |
