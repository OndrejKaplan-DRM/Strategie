# Světlolom

Původní strategie v reálném čase pro Windows a prohlížeč, celá v češtině. Planeta Morana nemá slunce, krajinou putuje pás světla od
zrcadel na oběžné dráze. Tři národy z něj mají každý něco jiného:

- **Wolfram** (pancíř, tlak a reaktor) světlo neřeší: stavby musí postavit a umí je opravovat,
- **Abyssalis** (dravci z oceánu pod ledem) se ve tmě hojí a zrychluje, jeho Diademy v ní mizí,
- **Axiom** (umělé mysli v krystalu) si na světle nabíjí štíty, ve tmě mu je vrátí jen Daystar.

Obsah: 24 jednotek, 24 staveb, 4 mapy pro volnou bitvu, tažení o 4 misích s mluvenými dialogy, 4 úrovně soupeře, záznamy partií,
vlastní hudba a zvuky.

## Jak si zahrát

| Co chceš | Jak na to |
| --- | --- |
| **Program pro Windows** | Na stránce [Releases](https://github.com/OndrejKaplan-DRM/Strategie/releases) stáhni `Svetlolom_….exe` a poklepej. Nic se neinstaluje. Soubor je velký a při každém spuštění se chvíli rozbaluje; rychleji startuje složka ze `Svetlolom_…_slozka.zip` (rozbalit, spustit `Svetlolom.exe`). |
| **Bez programu** | Tamtéž `Svetlolom_….html`: celá hra v jednom souboru, stačí ji otevřít v Chromu nebo Edgi, i bez internetu. |

Windows u staženého programu ukážou modré okno „Systém Windows ochránil váš počítač“, protože program nemá placený podpis: *Další
informace → Přesto spustit*. Nároky: Windows 10 nebo 11 (64 bitů) a grafika s WebGL 2, stačí i Intel HD 520.

## Ovládání

| Myš a klávesy | Co dělá |
| --- | --- |
| Levé tlačítko, tažení | vybrat jednotku, stavbu, skupinu |
| Pravé tlačítko | jít, těžit, útočit podle toho, na co ukážeš; se Shiftem se rozkazy řadí |
| `Q W E R / A S D F / Y X C V` | příkazy ve čtvercích vpravo dole (česká klávesnice) |
| `A` a levé tlačítko | útok s postupem |
| `Ctrl` + číslo, číslo | uložit a vyvolat skupinu |
| `F2`, `H`, mezerník | celé vojsko, hlavní stavba, poslední událost |
| Kolečko, okraj obrazovky, šipky | přiblížení a posun |
| `Esc` / `P` | nabídka / zastavit čas |
| `F8`, `F11` | ukazatel výkonu, okno a celá obrazovka |

Celý seznam je ve hře pod *O hře*.

## Pro vývoj

```
npm install
npm run dev        # vývojová verze do out/dev
npm run build      # ostrá verze do dist/, stačí nahrát na libovolný statický web
npm run offline    # jeden soubor out/Svetlolom.html
npm test           # kontrola modelů a kódu
npm run zkousky    # zkoušky ve skutečné stránce (potřebují Chrome a Playwright)
```

| Kde | Co tam je |
| --- | --- |
| [CLAUDE.md](CLAUDE.md) | pravidla a paměť pro další sešny s AI, tady začni |
| [ARCHITECTURE.md](ARCHITECTURE.md) | vrstvy kódu, pořadí snímku, sestavení |
| [docs/GRAFIKA.md](docs/GRAFIKA.md) | dílna: modely v Blenderu, zapékání, povrchy, oheň |
| [docs/VYDANI.md](docs/VYDANI.md) | jak vzniká program pro Windows, web a jeden soubor |
| [DECISIONS.md](DECISIONS.md), [CHANGELOG.md](CHANGELOG.md), [TODO.md](TODO.md) | rozhodnutí, změny, co dál |
| [CREDITS.md](CREDITS.md) | původ a licence všeho cizího |

Složky: `src/` hra, `assets/` hotová data, `blender/` skripty modelů, `tools/` sestavení a měření, `test/` zkoušky, `desktop/` obal pro
Windows.

## Autorství

Zadání a kritika: Ondřej Kaplan. Kód, pravidla, modely, hudbu a texty vytvořila AI (Claude, vystupuje jako Kristína). Hra se
StarCraftem inspiruje druhem a náladou, nic z něj nepřebírá.
