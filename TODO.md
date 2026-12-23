# Co dál

## Čeká na Ondřeje

- [ ] **Poslech zvuků.** Stránka [Zvukovna](https://claude.ai/artifact/Kr4CLDiH9YqRfdeJbJpE77): začít volbou „Jen ze hry“ (288 kusů),
      1 = dobrý, 0 = vyhodit, výběr zkopírovat do chatu. Sešna pak upraví `tools/zvuk/hra_vyber.py`, pustí `hra.py` a `stranka.py`.
- [ ] **16 skladeb ze Suna** podle [zadání](https://claude.ai/artifact/CkA6tP7C961nNFjbiymtA8) (text i v `docs/HUDBA_SUNO.md`). Ondřej má
      platby na několik dní pozastavené (23. 12. 2026), sám se ozve; nepřipomínat. Pak poslat do chatu nebo nahrát do `prijem/hudba/`,
      dál `docs/ZVUK.md`, část Hudba.
- [ ] **Která sada Molotu zůstane.** Nová barevná je výchozí, původní je v *Nastavení → Vzhled Molotu*. Až se rozhodne, druhou smazat
      z `assets/mod_puvodni` (11,6 MB).
- [ ] **Veřejné vydání 2.3.** Actions → Windows → Run workflow, zaškrtnuté „vydat“. Sešna vydání vytvořit nesmí.
- [ ] **Rychlost na T460.** Zahrát bitvu, v *Nastavení → Údaje o výkonu* dát *Zkopírovat údaje* a poslat. Zatím je plynulost jen odhad:
      zkoušky běží bez grafické karty.
- [ ] **Obtížnost proti člověku.** Vyvážení je změřené jen v zápasech počítače proti počítači.
- [ ] **Licence repa.** Repo je veřejné a licenci nemá; návrh MIT jako u Dinoše. Rozhodnout může jen autor.

## Další kroky (podle přínosu)

- [ ] **Vyvážení po mapách.** Po verzi 2.3 je celek rovný, ale na Kaldeře vyhrává Molot a na Ossariu Pluton častěji (54 partií na mapu, může to
      být náhoda). Druhé semínko: `node tools/otevreni.mjs hraz,zrcadlo,zebra,kotel 2`, asi hodina a půl.
- [ ] **Zjednodušit příběh.** Ondřej 23. 12. 2026: moc symbolických výrazů, „ze skoro nechapu, o co jde, kdyz to posloucham“, zatím ho ale
      nechat být. Až na to dojde: nejdřív prosté texty misí a poradců, pak přemluvit (cenu říct předem), Kronika nakonec.
- [ ] **Transportér** pro každý národ (posádka z bunkru je na to připravená) a další z `docs/SROVNANI_STARCRAFT.md`.
- [ ] Hudba a opravy zvuků, jakmile budou podklady (výše).
- [ ] Podle čísel z T460 doladit předvolby v `src/game/quality.js`.
- [ ] Animace: přechody mezi postojem, chůzí a střelbou u Molotu, otřesy podvozků na nerovnostech.
- [ ] Interiér dílen za vraty (teď jen žár), pohyblivé jeřáby v Aerodoku.
- [ ] Soupeř ve vlastní hře: v *Závodě o iridium* hospodaří a v *Jatkách* podle skóre útočí dřív, nebo šetří vojsko. Neumí ale v závodě
      cíleně ničit cizí těžbu ani v posledních minutách jatek ubránit náskok ústupem.
- [ ] Standard B2, dlouhé funkce: `buildMap` (269 řádků), `drawUnit` (230), `bitva` v `menu_bitva.js` (225), `drawConsole` (215), `army` soupeře
      (202), `stepCombat` (143). Dělit, až se v nich bude něco měnit; simulaci hlídá shoda celých partií před a po (postup v lekcích).
- [ ] Soupeř v čelní bitvě stejných národů na Ossariu vyhrává z jižní základny častěji (asi 62 : 38). Příčinou je rozestavění základny
      soupeřem, ne mapa ani světlo; pro hráče to nic neznamená, ale stálo by za to.
- [ ] Instalátor místo přenosného souboru, který se při každém spuštění rozbaluje.

## Nápady

- Hra dvou lidí po síti: simulace je na to připravená, posílaly by se jen rozkazy.
- Editor map (nová mapa je dnes záznam v `src/data/maps.js`, správnost hlídá `test/mapy.mjs`), mapy pro tři hráče, další tři mise za Vossovu stranu, výprava za obsahem Kroniky (záznamy z terénu).
