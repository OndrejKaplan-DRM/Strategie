# Vydání

Tři podoby hry ze stejného sestavení `npm run build` (složka `dist/`):

| Podoba | Jak vzniká | Kam |
| --- | --- | --- |
| Program pro Windows | GitHub Actions, `.github/workflows/windows.yml` | u běhu v Actions; po ručním spuštění i stránka Releases: `Dinferno_<verze>.exe` (jeden soubor) a `Dinferno_<verze>_slozka.zip` |
| Web | obsah `dist/` | artefakt na claude.ai (vlastní Ondřej), případně jakýkoli statický web |
| Jeden soubor | `npm run offline` → `out/Dinferno.html` (dělá ho i workflow) | Releases: `Dinferno_<verze>.html`; na flashku, běží i bez internetu |

## Postup

1. Zvedni verzi v `package.json`, napiš `CHANGELOG.md` a text vydání `docs/VYDANI_TEXT.md`.
2. `npm test`, `npm run zkousky`, `npm run build`, `npm run offline`.
3. Commit a push do `main`.
4. Program pro Windows: zvyš číslo pokusu v `desktop/vydani.txt` a push. Workflow program sestaví, vyzkouší a exe nechá u běhu
   (Actions → Windows → poslední běh → Artifacts, 90 dní, potřebuje přihlášení). Asi za 10 minut:
   `git fetch origin ci-results && git show origin/ci-results:souhrn.txt`. Větev obsahuje i `smoke.json` a snímky z Windows.
5. Veřejné vydání na stránce Releases spouští jen Ondřej: Actions → Windows → Run workflow → větev `main`, zaškrtnuté „vydat“.
   Sešně s Claudem GitHub proxy vydání zakazuje (403), proto ho nedělá ani oklikou přes push. Verze 2.0.0 tak ještě vznikla.
6. Artefakt: nejdřív zjistit seznam souborů, pak poslat změněné soubory z `dist/` (najednou nejvýš 256 souborů a 64 MB) a smazat ty, které
   už v `dist/` nejsou.

## Program pro Windows

`desktop/main.cjs` je tenký obal v Electronu: okno přes celou obrazovku, hra se čte z přibalené složky přes vlastní protokol `app://`
(umí i přetáčet hudbu po částech). Uložené hry leží v profilu uživatele (`%APPDATA%\Dinferno`).

| Přepínač | K čemu |
| --- | --- |
| `--okno` | spustí hru v okně |
| `--smoke` | samočinná zkouška: počká na nabídku, odehraje bitvu počítačů, uloží `nabidka.png`, `bitva.png`, `smoke.json` do `SMOKE_OUT` a skončí kódem 0 nebo 1 |

Zkouška v Linuxu bez Windows: `npm run build && cd desktop && npm install && node node_modules/electron/install.js`, pak
`SMOKE_OUT=/tmp/smoke xvfb-run -a node_modules/.bin/electron . --smoke --no-sandbox`.

Program není podepsaný (certifikát stojí tisíce korun ročně), proto Windows při prvním spuštění varují.
