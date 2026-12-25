# Co dál

## Rozdělané: 2.4.1, Pluton nesmí vyhrávat bez výzkumu (větev `pluton`)

Stav 25. 12. 2026 v 9:55, přerušeno limitem. Verze 2.4.0 je vydaná a celá, tohle na ni navazuje.

- **Proč:** strana, která staví jen základní stroje a nic nevyzkoumá, vyhrává za Pluton 28 ze 72 partií (39 %); za Molot a Benthos 6 ze 48.
- **Na větvi `pluton` už je:**
  - část síly Plutonu přesunutá do výzkumu Phase Alignment (18 → 25 %, základ zbraní −6 %): bez výzkumu 24 % (58 z 239, součet pěti podobných variant);
  - Benthos a Pluton (Velitel, Stratég) vyrážejí poprvé až se dvěma výzkumy (`VYCKA`): proti starému chování 32 : 14; Molot nečeká, jemu to škodilo 8 : 16;
  - hala pro těžké stroje o 12 zázemí později (`technika`): proti starému chování 44 : 28, ale bez výzkumu proti němu Pluton vyhrál 18 ze 48. Nerozhodnuto.
- **Nepomohlo (nezkoušet znovu stejně):** otočit vojsko před přesilou 1,2× (32 : 40), poslední shromáždění u cizí základny (30 : 41), lom paprsku až
  s Diamond Optics, menší přídavek Refractoru proti lehkým.
- **Co jsem zjistila:** o výsledku nerozhodují čísla, ale útoky. Kolem 6. minuty vyrazí strana s výzkumem se slabším vojskem k cizí základně, ztratí 800–1 300
  surovin a obránce nic (`tools/mereni/bitvy.mjs`). Pak ji dorazí protiútok.
- **Další krok:** soupeř nemá útočit, když nemá jasně víc. Vyzkoušet: průzkumník kolem 4. minuty, odhad cizího vojska podle vlastního příjmu,
  útok až při přesile 1,3×, doma se bránit u věží. Měřit `tools/mereni/ab.mjs` a `tools/souboje.mjs zaklad`.
- **Před vydáním:** `RULES` a verze 2.4.1, `src/data/vs.js`, všechny tři dvojice znovu (378 partií, asi 90 minut), tabulky ve `docs/VYVAZENI.md`, `npm test`.

## Čeká na Ondřeje

- [ ] **Poslech zvuků.** Stránka [Zvukovna](https://claude.ai/artifact/Kr4CLDiH9YqRfdeJbJpE77): začít volbou „Jen ze hry“ (288 kusů),
      1 = dobrý, 0 = vyhodit, výběr zkopírovat do chatu. Sešna pak upraví `tools/zvuk/hra_vyber.py`, pustí `hra.py` a `stranka.py`.
- [ ] **16 skladeb ze Suna** podle [zadání](https://claude.ai/artifact/CkA6tP7C961nNFjbiymtA8) (text i v `docs/HUDBA_SUNO.md`). Ondřej má
      platby na několik dní pozastavené (23. 12. 2026), sám se ozve; nepřipomínat. Pak poslat do chatu nebo nahrát do `prijem/hudba/`,
      dál `docs/ZVUK.md`, část Hudba.
- [ ] **Která sada Molotu zůstane.** Nová barevná je výchozí, původní je v _Nastavení → Vzhled Molotu_. Až se rozhodne, druhou smazat
      z `assets/mod_puvodni` (11,6 MB).
- [ ] **Scénář první epizody.** 72 replik ke čtení v [dokumentu](https://claude.ai/artifact/8o1ioXLmFxKrdNJY1ipWiR), záložka „Epizoda 1: scénář“.
      Dokud ho neschválí, nic se nenahrává (asi 1 000 kreditů).
- [ ] **Veřejné vydání 2.4.** Actions → Windows → Run workflow, zaškrtnuté „vydat“. Sešna vydání vytvořit nesmí.
- [ ] **Rychlost na T460.** Zahrát bitvu, v _Nastavení → Údaje o výkonu_ dát _Zkopírovat údaje_ a poslat. Zatím je plynulost jen odhad:
      zkoušky běží bez grafické karty.
- [ ] **Obtížnost proti člověku.** Vyvážení je změřené jen v zápasech počítače proti počítači.
- [ ] **Licence repa.** Repo je veřejné a licenci nemá; návrh MIT jako u Dinoše. Rozhodnout může jen autor.

## Další kroky (podle přínosu)

- [ ] **Tři zkušební úrovně** (Ondřej 24. 12. ve 20:08): základní, střední, plná. Celé zadání je v `docs/ZADANI_UROVNE.md`, větev `urovne`. K tomu plán
      na dvanáct úrovní, kde nové věci přibývají vynálezem, nálezem nebo převzetím od nepřítele.
- [ ] **Soupeř, který je silnější bez podvádění.** Stratég s poctivou těžbou vyhrává nad Velitelem jen v polovině partií, s 15 % navíc skoro vždy
      (`docs/VYVAZENI.md`, kapitola 5). Chce to taktiku: ustoupit před přesilou, neposílat vojsko po kouskách, obejít obranu, útočit na dvou místech.
- [ ] **Pluton bez výzkumu je moc dobrý** (11 výher z 24, ostatní 6 ze 48). Zkusit Slipstream až za Resonance Core, pak přeměřit `tools/souboje.mjs zaklad`
      i partie Plutonu.
- [ ] **Upgrady 2.5, vlna 1: proti masám** (`docs/UPGRADY.md`), pro každý národ jeden. Ondřej návrh ještě neviděl celý. Pak přeměřit všechno.
- [ ] **První epizoda příběhu** (Ondřej schválil 24. 12. v 9:40: tři tisíce let, každá epizoda za jiný národ, začít hned po 2.4). Kostra je v
      `docs/PRIBEH.md`. Tři mise za Závod Delta (Ticho, Cizí stroj, Zběhové), nálezy, jejich laboratoř a přehled. Scénář
      čeká na přečtení, kostra první mise je ve větvi `epizoda1`. Jména, texty a hlasy se změní **najednou**, před nahráváním mu říct cenu.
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
