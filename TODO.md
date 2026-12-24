# Co dál

## Čeká na Ondřeje

- [ ] **Poslech zvuků.** Stránka [Zvukovna](https://claude.ai/artifact/Kr4CLDiH9YqRfdeJbJpE77): začít volbou „Jen ze hry“ (288 kusů),
      1 = dobrý, 0 = vyhodit, výběr zkopírovat do chatu. Sešna pak upraví `tools/zvuk/hra_vyber.py`, pustí `hra.py` a `stranka.py`.
- [ ] **16 skladeb ze Suna** podle [zadání](https://claude.ai/artifact/CkA6tP7C961nNFjbiymtA8) (text i v `docs/HUDBA_SUNO.md`). Ondřej má
      platby na několik dní pozastavené (23. 12. 2026), sám se ozve; nepřipomínat. Pak poslat do chatu nebo nahrát do `prijem/hudba/`,
      dál `docs/ZVUK.md`, část Hudba.
- [ ] **Která sada Molotu zůstane.** Nová barevná je výchozí, původní je v _Nastavení → Vzhled Molotu_. Až se rozhodne, druhou smazat
      z `assets/mod_puvodni` (11,6 MB).
- [ ] **Příběh.** Nová kostra podle jeho poznámek z 24. 12. je v záložce
      [Příběh z nálezů](https://claude.ai/artifact/8o1ioXLmFxKrdNJY1ipWiR#1419d0c3-c367), kopie v `docs/PRIBEH.md`. Čeká na odpověď „1a 2a 3a“ na
      tři otázky na konci. Potom první epizoda (tři mise za Závod Delta: Ticho, Cizí stroj, Zběhové) s nálezy a laboratoří. Jména, texty
      a hlasy se změní **najednou** (jeho slova z 23. 12.). Před nahráváním říct cenu.
- [ ] **Veřejné vydání 2.4.** Actions → Windows → Run workflow, zaškrtnuté „vydat“. Sešna vydání vytvořit nesmí.
- [ ] **Rychlost na T460.** Zahrát bitvu, v _Nastavení → Údaje o výkonu_ dát _Zkopírovat údaje_ a poslat. Zatím je plynulost jen odhad:
      zkoušky běží bez grafické karty.
- [ ] **Obtížnost proti člověku.** Vyvážení je změřené jen v zápasech počítače proti počítači.
- [ ] **Licence repa.** Repo je veřejné a licenci nemá; návrh MIT jako u Dinoše. Rozhodnout může jen autor.

## Další kroky (podle přínosu)

- [ ] **Mapa s ostrovy**, kam se bez transportéru nedá, a soupeř, který na ní umí založit druhou základnu (`docs/SROVNANI_STARCRAFT.md`).
- [ ] **Zvěř v tažení.** Zatím jen ve vlastní hře. Po schválení příběhu by jedna mise mohla stát na ní (chov, který utekl).
- [ ] Hudba a opravy zvuků, jakmile budou podklady (výše).
- [ ] Podle čísel z T460 doladit předvolby v `src/game/quality.js`.
- [ ] Animace: přechody mezi postojem, chůzí a střelbou u Molotu, otřesy podvozků na nerovnostech.
- [ ] Interiér dílen za vraty (teď jen žár), pohyblivé jeřáby v Aerodoku.
- [ ] Soupeř ve vlastní hře: v _Závodě o iridium_ hospodaří a v _Jatkách_ podle skóre útočí dřív, nebo šetří vojsko. Neumí ale v závodě
      cíleně ničit cizí těžbu ani v posledních minutách jatek ubránit náskok ústupem.
- [ ] Standard B2, dlouhé funkce: `buildMap` (269 řádků), `drawUnit` (230), `bitva` v `menu_bitva.js` (225), `drawConsole` (215), `army` soupeře
      (202), `stepCombat` (143). Dělit, až se v nich bude něco měnit; simulaci hlídá shoda celých partií před a po (postup v lekcích).
- [ ] Soupeř v čelní bitvě stejných národů na Ossariu vyhrává z jižní základny častěji (asi 62 : 38). Příčinou je rozestavění základny
      soupeřem, ne mapa ani světlo; pro hráče to nic neznamená, ale stálo by za to.
- [ ] Instalátor místo přenosného souboru, který se při každém spuštění rozbaluje.

## Nápady

- Hra dvou lidí po síti: simulace je na to připravená, posílaly by se jen rozkazy.
- Editor map (nová mapa je dnes záznam v `src/data/maps.js`, správnost hlídá `test/mapy.mjs`), mapy pro tři hráče, další tři mise za Vossovu stranu, výprava za obsahem Kroniky (záznamy z terénu).
