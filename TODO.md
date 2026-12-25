# Co dál

## Rozdělané: vydání 2.5.0 (větev `spoj25`)

Stav 25. 12. 2026 v 15:05, před pauzou kvůli limitu. Hraje se vydaná 2.4.0; 2.5.0 = zkušební úrovně (větev `urovne`, připojeno po be666a4) + výzkum
s větší cenou pro Pluton.

- **Hotovo:** sloučení, čísla, texty (`CHANGELOG.md`, `docs/VYDANI_TEXT.md`, `docs/VYVAZENI.md` kap. 5), `RULES` 2.5.0, standardy 1.4 bez padlé brány, `npm test`,
  úrovně přeměřené s novými čísly, ve stránce prošly pruchod, zaznam, ukladani a uroven (počítač i telefon na výšku).
- **Naměřeno (neúplně, 144 partií, čtyři mapy):** Pluton–Molot 49 %, Benthos–Pluton 57 %, interval ±12.
- **Zbývá do vydání:**
  1. `git merge origin/urovne`, kdyby druhá sešna ještě něco přidala, a znovu `npm test`;
  2. zbytek `node tools/zkousky.mjs` (hlavně urovne_dal, ostra, cyklus, telefon);
  3. doměřit dvojice na zrcadle, lambdě a acheronu a Molot–Benthos (`tools/otevreni.mjs`, semínko 241), pak `python3 tools/vyvazeni.py`;
  4. `npm run build`, artefakt, `desktop/vydani.txt` pokus 9, `spoj25` → `vyvoj` → `main`.
- **Po vydání:** Benthos o kousek lepší než Pluton; soupeř, který čeká na výzkum (`vycka`), jen spolu s novými čísly dvojic; útok s přesilou a průzkumník.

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
