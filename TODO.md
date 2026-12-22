# Co dál

## Čeká na Ondřeje

- [ ] **Poslech zvuků.** Stránka [Zvukovna](https://claude.ai/artifact/Kr4CLDiH9YqRfdeJbJpE77): začít volbou „Jen ze hry“ (288 kusů),
      1 = dobrý, 0 = vyhodit, výběr zkopírovat do chatu. Sešna pak upraví `tools/zvuk/hra_vyber.py`, pustí `hra.py` a `stranka.py`.
- [ ] **16 skladeb ze Suna** podle [zadání](https://claude.ai/artifact/CkA6tP7C961nNFjbiymtA8) (text i v `docs/HUDBA_SUNO.md`). Poslat do
      chatu nebo nahrát do `prijem/hudba/`. Dál `docs/ZVUK.md`, část Hudba.
- [ ] **Klíč ElevenLabs** do tajných proměnných repa: Settings → Secrets and variables → Actions → `ELEVENLABS_API_KEY`. Do chatu ne.
      Pak: ukázky obsazení na poslech, teprve potom všechny hlášky (`src/data/hlasy.js`).
- [ ] **Veřejné vydání 2.1.** Actions → Windows → Run workflow, zaškrtnuté „vydat“. Sešna vydání vytvořit nesmí.
- [ ] **Rychlost na T460.** Zahrát bitvu, v *Nastavení → Údaje o výkonu* dát *Zkopírovat údaje* a poslat. Zatím je plynulost jen odhad:
      zkoušky běží bez grafické karty.
- [ ] **Obtížnost proti člověku.** Vyvážení je změřené jen v zápasech počítače proti počítači.
- [ ] **Licence repa.** Repo je veřejné a licenci nemá; návrh MIT jako u Dinoše. Rozhodnout může jen autor.

## Další kroky (podle přínosu)

- [ ] Hlasy a hudba, jakmile budou podklady (výše).
- [ ] Podle čísel z T460 doladit předvolby v `src/game/quality.js`.
- [ ] Animace: přechody mezi postojem, chůzí a střelbou u Molotu, otřesy podvozků na nerovnostech.
- [ ] Interiér dílen za vraty (teď jen žár), pohyblivé jeřáby v Aerodoku.
- [ ] Soupeř ve vlastní hře: v *Závodě o rudu* hospodaří a v *Jatkách* podle skóre útočí dřív, nebo šetří vojsko. Neumí ale v závodě
      cíleně ničit cizí těžbu ani v posledních minutách jatek ubránit náskok ústupem.
- [ ] Rozdělit `src/sim/units.js` a `src/sim/combat.js` (standard B1, mez 600 řádků) a dlouhé funkce v `src/gfx/kresli_jednotku.js` (B2).
- [ ] Soupeř v čelní bitvě stejných národů na Ossariu vyhrává z jižní základny častěji (asi 62 : 38). Příčinou je rozestavění základny
      soupeřem, ne mapa ani světlo; pro hráče to nic neznamená, ale stálo by za to.
- [ ] Instalátor místo přenosného souboru, který se při každém spuštění rozbaluje.

## Nápady

- Hra dvou lidí po síti: simulace je na to připravená, posílaly by se jen rozkazy.
- Editor map (nová mapa je dnes záznam v `src/data/maps.js`, správnost hlídá `test/mapy.mjs`), mapy pro tři hráče, další tři mise za Vossovu stranu, výprava za obsahem Kroniky (záznamy z terénu).
