# Dinferno

![Kasemata kryje základnu Molotu před Benthosem](docs/obr/uvod.jpg)

Původní strategie v reálném čase pro Windows a prohlížeč, celá v češtině. Na noční stranu planety Dinferno svítí jen pás světla od
zrcadel na oběžné dráze. Před šesti sty lety tu přistála jedna loď, dnes jsou z ní tři národy a každý chce to světlo jinak:

- **Molot** (těžký průmysl, litina, velké ráže) světlo neřeší: stavby musí postavit a umí je opravovat,
- **Benthos** (živá technologie z oceánu pod ledem) se ve tmě hojí a zrychluje, jeho Diademy v ní mizí,
- **Pluton** (mysli v krystalu z pláště planety) si na světle nabíjí štíty, ve tmě mu je vrátí jen Daystar.

Mapy skrývají zahalená místa (opuštěné sklady, spící stroje, hnízdo, miny) a partii občas změní pád meteoritu, výpadek zrcadel nebo
písečná bouře. V každé krajině žije zvěř: plachá prozradí, že jde někdo kolem, krotkou si dělník přivede a ona pak nosí iridium, dravou
musíš od vzdálenějších ložisek vyhnat.

Obsah: 27 jednotek včetně transportérů, 25 staveb, 27 vylepšení ve třech větvích pro každý národ, 7 druhů zvířat, tažení o 4 misích, vlastní hra na 7 mapách (týmy, čtyři druhy
hry, zásoby a další pravidla), 4 úrovně soupeře, uložené pozice a záznamy partií, hudba, která se mění podle dění, a zvuky z vlastní
databáze 1024 nahrávek. Hra mluví: Molot česky, Benthos latinsky, Pluton anglicky, příběh a poradci česky.

## Jak si zahrát

| Co chceš                | Jak na to                                                                                                                                                                                                                                                                                |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Program pro Windows** | Na stránce [Releases](https://github.com/OndrejKaplan-DRM/Strategie/releases) stáhni `Dinferno_….exe` a poklepej. Nic se neinstaluje. Soubor je velký a při každém spuštění se chvíli rozbaluje; rychleji startuje složka ze `Dinferno_…_slozka.zip` (rozbalit, spustit `Dinferno.exe`). |
| **Bez programu**        | Tamtéž `Dinferno_….html`: celá hra v jednom souboru, stačí ji otevřít v Chromu nebo Edgi, i bez internetu.                                                                                                                                                                               |

Windows u staženého programu ukážou modré okno „Systém Windows ochránil váš počítač“, protože program nemá placený podpis: _Další
informace → Přesto spustit_. Nároky: Windows 10 nebo 11 (64 bitů) a grafika s WebGL 2, stačí i Intel HD 520.

## Ovládání

| Myš a klávesy                   | Co dělá                                                                                   |
| ------------------------------- | ----------------------------------------------------------------------------------------- |
| Levé tlačítko, tažení           | vybrat jednotku, stavbu, skupinu                                                          |
| Pravé tlačítko                  | jít, těžit, útočit, nastoupit, ochočit podle toho, na co ukážeš; se Shiftem řadí rozkazy  |
| `Q W E R / A S D F / Y X C V`   | příkazy ve čtvercích vpravo dole (česká klávesnice)                                       |
| `A` a levé tlačítko             | útok s postupem                                                                           |
| `Ctrl` + číslo, číslo           | uložit a vyvolat skupinu                                                                  |
| `F2`, `H`, mezerník             | celé vojsko, hlavní stavba, poslední událost                                              |
| `F3`, `F4`, `F6`, `F7`          | uložená místa kamery, se Shiftem uložit                                                   |
| Kolečko, okraj obrazovky, šipky | přiblížení a posun                                                                        |
| `Esc` / `P`                     | nabídka / zastavit čas                                                                    |
| levý `Alt`                      | technický pohled: síť polí, siluety stran, dostřel a dohled (ťuknutí 3 s, podržení stále) |
| `F5`, `F9`                      | rychlé uložení a návrat k němu; pojmenované pozice jsou v nabídce pod `Esc`               |
| `F8`, `F11`                     | ukazatel výkonu, okno a celá obrazovka                                                    |

Celý seznam je ve hře pod _O hře_. Na telefonu a tabletu se hraje prsty: ťuknutí vybírá a posílá, prst posouvá, dva prsty přibližují
a palcová lišta nahrazuje klávesy (celé vojsko, výběr rámečkem, dělník, skupiny).

![Technický pohled na obranu základny](docs/obr/technicky_pohled.jpg)

_Technický pohled na levém Altu: zelená je tvoje, červená soupeřova, plná čára dostřel, přerušovaná dohled._

## Pro vývoj

```
npm install
npm run dev        # vývojová verze do out/dev
npm run build      # ostrá verze do dist/, stačí nahrát na libovolný statický web
npm run offline    # jeden soubor out/Dinferno.html
npm test           # kontrola modelů, pravidel, zvuků a kódu
npm run zkousky    # zkoušky ve skutečné stránce (potřebují Chrome a Playwright)
```

| Kde                                                                            | Co tam je                                                 |
| ------------------------------------------------------------------------------ | --------------------------------------------------------- |
| [CLAUDE.md](CLAUDE.md)                                                         | pravidla a paměť pro další sešny s AI, tady začni         |
| [ARCHITECTURE.md](ARCHITECTURE.md)                                             | vrstvy kódu, pořadí snímku, sestavení                     |
| [docs/GRAFIKA.md](docs/GRAFIKA.md)                                             | dílna: modely v Blenderu, zapékání, povrchy, oheň         |
| [docs/ZVUK.md](docs/ZVUK.md)                                                   | databáze 1024 zvuků (větev `zvuky`), hlasy a hudba ve hře |
| [docs/VYVAZENI.md](docs/VYVAZENI.md)                                           | jak se měří a jak dopadlo vyvážení národů                 |
| [docs/VYDANI.md](docs/VYDANI.md)                                               | jak vzniká program pro Windows, web a jeden soubor        |
| [DECISIONS.md](DECISIONS.md), [CHANGELOG.md](CHANGELOG.md), [TODO.md](TODO.md) | rozhodnutí, změny, co dál                                 |
| [CREDITS.md](CREDITS.md)                                                       | původ a licence všeho cizího                              |

Složky: `src/` hra, `assets/` hotová data, `blender/` skripty modelů, `tools/` sestavení a měření, `test/` zkoušky, `desktop/` obal pro
Windows.

## Autorství

Zadání a kritika: Ondřej Kaplan. Kód, pravidla, modely, hudbu a texty vytvořila AI (Claude, vystupuje jako Kristína). Zvuky pocházejí
od 347 autorů, kteří je dali k volnému použití (CC0), seznam je v [zvuky/katalog.csv](zvuky/katalog.csv). Hlasy vytvořil model
Eleven v4 od ElevenLabs. Hra sama zatím žádnou licenci nemá, práva zůstávají autorovi; cizí části mají licence podle
[CREDITS.md](CREDITS.md). Hra se StarCraftem inspiruje druhem a náladou, nic z něj nepřebírá.
