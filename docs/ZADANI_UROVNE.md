# Zadání pro souběžnou sešnu: tři zkušební úrovně

Napsala hlavní sešna 24. 12. 2026 ve 21:00. Hlavní sešna mezitím dokončuje verzi 2.4 (vyrovnanost národů, vydání) na větvi `vyvoj` a na `main`.
Ty stavíš úrovně na větvi `urovne`. Hotovou práci připojí hlavní sešna po vydání 2.4.

## Co chce Ondřej (24. 12., 20:08, jeho slova)

> Chtel bych, aby bylo mozne level skalovat moznostmi... Ze by bylo nekolik levelu a postupne by pribyvaly moznosti - s tim, co by se vynalezlo,
> zjistilo, naslo, objevilo... Prevzalo od "nepratel" atd... Tim by hra ziskala nejakou dynamiku... Mnozstvi upgradu a rozsah mnozstvi staveb
> a jednotek by byl regulovan od zakladnich v prvnich levelech na malych mapach s kratkymi ukoly az k rozsahlym hram na mapach podobnych
> Starcraftu...
>
> Samozrejme - je o plan do budoucna... Jen bych chtel mit k otestovani 3 ruzne mapy - zakladni level, neco jako bylo ve Warcraftu I, neco uplne
> primitivniho jako test toho, ze hrac vubec chrape hru... Zde bychom to podminili stavbou urciteho mnozstvi budov a jednotek a porazku nepritele
> s nizsi urovni kompetence a sily...
>
> Pak stredni level - kdy by nebyly vrcholove moznosti. Nepritel by ale uz "jel na maximum", ale ani on by nemel finalni technologie, nicmene at je
> malinko napred, at je to zajimavejsi..
>
> Pak maximalni level - zadne omezeni, maximalni rozsah upgradu a technologii

A ve 20:42: nemá platit „vykašli se na upgrady, stav jen základní jednotky – vyhraješ“; raději míň věcí a hra, která šlape bez problémů.

## Tři úrovně

|                         | 1. Základní                                                                         | 2. Střední                                                                        | 3. Plná                                    |
| ----------------------- | ----------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- | ------------------------------------------ |
| Mapa                    | malá, asi 48 × 48 až 56 × 56, jedna cesta k nepříteli, jeden průduch                | asi 80 × 80, vlastní základna a jedna další                                       | 128 × 128, čtyři a víc základen na hráče   |
| Hráč (Molot) smí stavět | Konvertor, Energoblok, Arzenál, Kondenzátor až ke konci nebo vůbec                  | bez Aerodoku; bez Tokamaku; výzkum jen první stupně                               | všechno                                    |
| Jednotky                | Karbid a Kordit                                                                     | Karbid, Kordit, Thermit, Impaktor, Megaton, Solenoid                              | všechno                                    |
| Soupeř                  | slabý, `Rekrut` nebo skript; stejné omezení                                         | `Velitel`; stejné omezení, ale kousek napřed (hotová druhá základna, dva výzkumy) | `Velitel`, na nejtěžší obtížnost `Stratég` |
| Úkoly                   | postav N staveb, vycvič N jednotek, pak znič nepřítele; pořád je vidět, kolik chybí | udrž základnu, obsaď druhou, znič nepřítele                                       | znič nepřítele                             |
| Délka                   | 8–12 minut                                                                          | 15–25 minut                                                                       | 25–45 minut                                |

Národ hráče je Molot. Nepřítel: v první úrovni Benthos, ve druhé Pluton, ve třetí si hráč může zvolit (když to nejde jednoduše, Benthos).
Jména úrovní věcná, bez symbolů. Texty krátké a prosté, jedna až dvě věty; Ondřejovi vadí přepálený příběh. **Bez hlasů**, nic se nenamlouvá.
Do děje schváleného v `docs/PRIBEH.md` nesahej, tohle jsou zkušební úrovně.

K tomu napiš `docs/UROVNE.md`: plán na dvanáct úrovní jako tabulku. U každé velikost mapy, nové věci a **odkud se vezmou** (vynález, nález, rozebraný stroj
nepřítele), soupeř a délka. Opři ho o `docs/PRIBEH.md` (příběh se skládá z nálezů).

## Kde začít

```
git fetch origin && git checkout -b urovne origin/vyvoj && git merge origin/epizoda1
npm install && npm test
```

Větev `epizoda1` umí v nabídce skupiny misí (`EPIZODY`, `VSECHNY_MISE`, `mise`, `rada` v `src/game/missions.js`). Úrovně přidej jako další skupinu
„Zkušební úrovně“. **Epizodu 1 v nabídce schovej**, Ondřej její scénář ještě neschválil.

- Mise jsou `src/game/mise/*.js`, vzor `pec.js`: mapa, hráči, `setup`, `deje`, `tick`, `goals`. Ve stavu mise jen data, žádné funkce.
- Zákaz: `W.players[i].ban = new Set(['valcovna', 'vyhen', …])`. Platí pro stavby i jednotky (`World.missing`) a počítačový soupeř ho při stavění respektuje.
  U výzkumu (`labItems` v `src/sim/commands.js`) ověř, že platí taky, jinak to doplň. Zakázaná věc se v kartě staveb neukazuje; u jednotek
  a výzkumu to doplň stejně.
- Mapy se popisují tvary (`src/data/maps.js`), kontroluje je `node test/mapy.mjs`.
- Dokončenou úroveň si nabídka pamatuje stejně jako mise; druhá se odemkne po první, ale nech volbu „odemknout všechny“, Ondřej je chce zkoušet hned.

## Co smíš měnit

| Smíš                                                                  | Nesahej (patří hlavní sešně)                                                              |
| --------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `src/game/mise/*` (nové soubory), `src/game/missions.js`              | `src/data/units.js`, `upgrades.js`, `factions.js`, `buildings.js`, `souhra.js`, `vs.js`   |
| `src/ui/menu*.js`, `src/ui/hud_karta.js` jen kvůli zákazům a skupinám | `src/sim/ai*.js`, `src/sim/konstanty.js`                                                  |
| `test/mise.mjs` a nová zkouška úrovní, `test/scen/*` nové soubory     | `CHANGELOG.md`, `README.md`, `TODO.md`, `docs/PREDAVKA_*`, `docs/VYVAZENI.md`, `desktop/` |
| `docs/UROVNE.md`, `.std/journal.jsonl` (přidávat řádky)               | větve `vyvoj` a `main`, artefakt hry „Dinferno“, `zvuky/hlasy/`                           |

Když soupeř v úrovni dělá hloupost, zapiš ji do `docs/UROVNE.md` (část „Pro hlavní sešnu“) a obejdi ji v misi. Pravidla běžné partie se nesmí změnit:
otisk partií v `npm test` musí vyjít stejně.

## Jak poznáš, že je hotovo

1. `npm test` projde. Boti hráče v `test/mise.mjs` projdou každou úroveň na všech třech obtížnostech s osmi semínky:
   základní vyhraje i pomalý bot (aspoň 22 z 24) za 6–14 minut; ve střední bot, který jen stojí, prohraje; plnou odehraje za hráče `Velitel` (AI) a vyhraje
   zhruba v polovině případů, partie mají medián nad 20 minut.
2. Ve skutečné stránce projde jedna úroveň od nabídky po výsledek (vzor `test/scen/tazeni.mjs`) i na telefonu (`test/scen/telefon.mjs`).
3. Podívala ses na snímky map z hry (`tools/play.mjs`) a mapy nejsou prázdné ani nepřehledné.
4. `std check . --ratchet` bez zhoršení, deník psaný průběžně, větev `urovne` pushnutá po každém hotovém kroku.
5. Ondřej si úrovně může zahrát hned: ostré sestavení (`npm run build`) publikuj jako **nový soukromý artefakt** „Dinferno – zkušební úrovně“
   (návod `docs/VYDANI.md`). Artefakt „Dinferno“ nepřepisuj.
6. Na konec `docs/UROVNE.md` napiš, co je hotové, co ne a co má hlavní sešna připojit.

Měření partií nepouštěj na víc než dvou jádrech naráz a do hlavní větve nic neposílej. Ondřejovi piš česky, krátce a poctivě (pravidla v `CLAUDE.md`).
