# Co dál

## Čeká na Ondřeje

- [ ] **Rychlost na T460.** Zahrát bitvu, v *Nastavení → Údaje o výkonu* dát *Zkopírovat údaje* a poslat. Zatím je plynulost jen odhad:
      zkoušky běží bez grafické karty.
- [ ] **Zvuk na reproduktorech.** Poměr hudby a boje je nastavený jen podle měření.
- [ ] **Obtížnost proti člověku.** Vyvážení je změřené jen v zápasech počítače proti počítači (32 partií: Wolfram 10, Axiom 12, Abyssalis 10).
- [ ] **Licence repa.** Repo je veřejné a licenci nemá; návrh MIT jako u Dinoše. Rozhodnout může jen autor.

## Rozdělané: verze 2.1 (Ondřejova zpráva z 22. 12. 2026, 15:57)

- [ ] **Databáze zvuků**, asi 1024 kusů CC0, popsaná a roztříděná, s poslechovou stránkou; vybrané použít ve hře (`tools/zvuky/`).
- [ ] **Hudba ze Suna:** 16 zadání je v `docs/HUDBA_SUNO.md`. Až přijdou skladby do `prijem/hudba/`: převod, stopy, prolínání na dobu.
- [ ] **Hlasy z ElevenLabs:** texty jsou hotové (`src/data/hlasy.js`), čeká se na klíč v tajemství repa `ELEVENLABS_API_KEY`.
- [ ] **Zahalená místa a překvapení** na mapách, události během partie, viditelná vylepšení, hodnosti jednotek.

## Další kroky (podle přínosu)

- [ ] Podle čísel z T460 doladit předvolby v `src/game/quality.js`.
- [ ] Animace: přechody mezi postojem, chůzí a střelbou u Wolframu, otřesy podvozků na nerovnostech.
- [ ] Interiér dílen za vraty (teď jen žár), pohyblivé jeřáby v Aerodoku.
- [ ] Rozdělit `src/ui/hud.js` a `src/ui/input.js` (standard B1, meze 600 řádků).
- [ ] Instalátor místo přenosného souboru, který se při každém spuštění rozbaluje.

## Nápady

- Hra dvou lidí po síti: simulace je na to připravená, posílaly by se jen rozkazy.
- Editor map, další tři mise za Vossovu stranu.
