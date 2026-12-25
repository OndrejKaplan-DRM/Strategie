# Grafika: dílna, formáty, pravidla

Ondřej 22. 12. 2026 po první verzi: grafika „infantilní a odfláknutá – přesvětlená, chybí průmyslový a kovový vzhled“, cíl „tak
hyperrealisticky, jak je to jen možné“. Od verze 2 proto platí: **skutečné skeny materiálů + fyzikální osvětlení + tlumený jas**.

## 1. Podklady

`blender/seznam.json` → `python3 -I blender/stahni.py` stáhne CC0 skeny (Poly Haven, ambientCG) do `/home/claude/cc0/zdroj` (~735 MB, mimo
repo). Cesta je v `blender/dilna.py` (`ZD`). Co se opravdu používá, vypíše `python3 tools/kredity.py` do `CREDITS.md`.

## 2. Modely

Každý model je funkce v Pythonu pro Blender 5.2.2 (`pip install bpy==5.2.2 xatlas`), která staví **jemnou** a **hrubou** podobu zároveň.
Cycles pak zapeče jemnou do textur hrubé.

| Soubor                     | Obsah                                                                                                                |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `dilna.py`                 | základ: třída `Model`, tvary (`box, cyl, lathe, tube, plate, ball, rivets, greeble, text, scan`), materiály ze skenů |
| `sada.py`                  | stavebnice Molotu (`hut`): laky, oceli, pásy, kola, písty, výfuky, zábradlí, nádrže, haly                            |
| `hut.py`, `hut_b.py`       | jednotky a stavby Molotu: původní sada, tvar                                                                         |
| `hut_c.py`, `hut_d.py`     | druhá sada Molotu (od 2.3): palety, značky a výrazné díly staveb a strojů, bunkr Kasemata                            |
| `organika.py`              | tvorové: hmota z distančních polí (`Org`), krunýř, kůže, blána, kost                                                 |
| `priliv.py`, `priliv_b.py` | jednotky a stavby Benthosu                                                                                           |
| `chor.py`, `chor_b.py`     | jednotky a stavby Plutonu (tmavé sklo a leštěný kov)                                                                 |
| `preprava.py`              | tři transportéry (od 2.4)                                                                                            |
| `zver.py`                  | sedm druhů zvěře (od 2.4)                                                                                            |
| `svet.py`                  | ložisko rudy, průduch, skály, vraky, kosti                                                                           |
| `peceni.py`                | ořez neviditelných ploch, UV (xatlas), zapékání, uložení                                                             |
| `stavba.py`                | příkaz: `python3 -I blender/stavba.py <jméno>…`                                                                      |
| `zeme.py`, `prostredi.py`  | povrchy země a odrazy oblohy                                                                                         |

```
python3 -I blender/stavba.py nytar kovar                      # zapeče do assets/mod (25–150 s na model, 2 jádra)
python3 -I blender/stavba.py nytar --jemny --az=35 --el=38    # jen náhled jemné podoby → /tmp/nahled/nytar_hi.jpg
sh blender/nahledy.sh /tmp/arch.jpg nytar topic kovar         # arch náhledů
node tools/fit.mjs > src/data/fit.js                      # po změně modelů: rámování ikon a portrétů
```

### Čitelnost

Měří ji `node tools/play.mjs test/scen/citelnost.mjs 1536 864` (devět minut, čtyři mapy, den i noc): podíl bodů kusu, které se od země kolem
liší aspoň o 14 ΔE. Verze 2.2.1 → 2.3, průměr přes jednotky národa:

| Mapa           | Molot noc / den   | Benthos noc / den | Pluton noc / den  | Zdroje noc / den  |
| -------------- | ----------------- | ----------------- | ----------------- | ----------------- |
| Přehrada Sigma | 26 → 74 / 54 → 81 | 30 → 56 / 60 → 70 | 50 → 72 / 80 → 87 | 27 → 63 / 38 → 81 |
| Solné zrcadlo  | 30 → 64 / 46 → 68 | 30 → 41 / 52 → 59 | 46 → 55 / 63 → 68 | 58 → 76 / 60 → 84 |
| Ossarium       | 20 → 72 / 55 → 79 | 26 → 66 / 62 → 73 | 49 → 79 / 82 → 86 | 17 → 63 / 40 → 82 |
| Kaldera        | 19 → 71 / 48 → 70 | 26 → 56 / 47 → 58 | 47 → 73 / 65 → 75 | 27 → 53 / 42 → 65 |

Co pomohlo: tenká linka v barvě hráče (obal modelu roztažený o bod, vidět je jen mimo siluety), plech do studené oceli, sytý nátěr
a v noci kaluž světla pod jednotkou. Co nepomohlo: samotné přisvícení, ve dne tmavý stroj přiblíží jasu země.

Benthos má schválně tenčí obrys (`obrys` v `poses/priliv.js`) a slabší barvu hráče (`nater`): plná linka kolem ostnů a nohou slije tvora do
jedné skvrny a kresba těla zmizí. Pár bodů čitelnosti to stojí.

### Dvě sady Molotu

Ondřej 23. 12. 2026: budovy lidí „ac se mi libi“ schovat a navrhnout „vzajemne jasne odlisitelne“, stroje „az priliz barvove sjednocene“.
Tvar zůstal, `hut_c.py` a `hut_d.py` každému kusu vymění paletu (`sada.PALETA`: `lak`, `pisek`, `rez`, `mosaz`, `vlnity`…) a přidají díly
a značku (`tabule`). Původní vypečené modely jsou v `assets/mod_puvodni` a zapíná je _Nastavení → Vzhled Molotu_; znovu je vypeče
`stavba.py --puvodni <jméno>`. Do jednoho souboru (`offline.mjs`) se nevejdou, volba tam proto není.

- Tenké desky, značky a malé díly natírej `barva()`, ne `lak()`: ten podle hran odírá barvu a z tenkého plechu zbude holá ocel.
- Barva hráče na tenkých plechách (blatníky, lišty, křídla) je `tymova()`: `lak(TYM)` ji na nich odře a stroj zhnědne. Holá barva bez
  špíny ale vypadá jako plastová hračka, proto `spina=.8`.
- `g_lathe` uzavře konce otevřeného profilu: z prstence je plný disk. Prstenec dělá `m.tube` do kruhu nebo `mezikruzi()`.
- Čistý chrom (kov 1) je ve hře skoro černý, protože odráží tmavou oblohu. `chrom()` má proto kov 0,5 a světlý základ.

### Transportéry, krystaly, zvěř (2.4)

- **Dural.** Ondřej 23. 12. 2026: „2krat vetsi plochu vrtuli, vrtule mohutnejsi na nosnicich, ktere vystupuji nad rovinu transporteru“. Čtyři
  rotory stojí na příhradových nosnících nad trupem a zčásti ho překrývají. Točí se schválně pomalu, aby bylo vidět,
  jak jsou mohutné.
- **Krystaly iridia** jsou granátové (`svet.py`, `ruda`), žár je rezavý a slabý: svítí do sebe, ne do okolí. Modrá patří Plutonu.
- **Zvěř** jsou skuteční mořští tvorové: stejnonožci Ligia a Bathynomus, blešivec Talitrus, ostrorep Limulus, mořský štír Mixopterus,
  krab Macrocheira a červ Eunice. Kresba je zapečená, barvu hřbetu dává hra podle krajiny (`pigment()`, kanál barvy hráče).
  Velikost ve hře je `mer` v `poses/zver.js`, ne v Blenderu.
- **Kontrola děr.** `test/models.mjs` počítá, kolik obrazu shora ukazuje rub plochy. Hra rub nekreslí, takže je tam díra. Zkouška vznikla,
  když zvířatům chyběla půlka krunýře: lem skořápek měl opačný směr a čištění skrytých ploch pak vyhodilo vnější stěnu. Odhalila díry
  i ve starších kusech (stěna Arzenálu a Kombinátu, střecha Duralu), protože čištění zkoušelo jen čtyři body velkého trojúhelníku.

### Formát `assets/mod/<id>`

- `<id>.bin`: u32 délka hlavičky, JSON (`id, v` vrcholů, `i` indexů, `sc` měřítko, `R` poloměr, `H` výška, `skin`, `bones: [{ n, p, o, a }]`),
  pak pole i16×4 poloha + třepotání, i8×4 normála + znaménko, i8×4 tečna, u16×2 UV, u8×4 kost, druhá kost, váha, 0; nakonec indexy.
- `<id>_a.webp`: barva (sRGB).
- `<id>_d.webp`: šedá mozaika 2 × 3 pole: normála x, y / drsnost, √zastínění / kov, a v polovičním rozlišení záře a barva hráče.

Kosti a jejich klidové polohy určuje model, pohyb je v `src/gfx/poses/*`: `pose(P, a, v, B)`, kde `P` zapisuje klouby (`P.j`, `P.osa`), `a` je
stav animace (`w` krok, `v` rychlost, `k` průběh útoku, `T` čas, `work`, `carry`, `aim`, `set`, `hp`, `prod`…), `B` je jméno kosti → číslo.

## 3. Krajina

`python3 -I blender/zeme.py` → `assets/zem/<id>_{a,d}.webp`, 1024 px. Krajina (`src/data/biomes.js`) bere pět vrstev: základ, druhá, krusta, skála, suť;
k tomu společná `struska` (sutiny). Shader je míchá podle výšky zrna, takže štěrk vystupuje z hlíny.
Základ se čte ve dvou měřítkách, aby nebylo vidět opakování.

**Obydlená zem (2.4).** `blender/zeme_narody.py` dělá tři povrchy: betonové panely se struskou (Molot), povlak (Benthos), slinuté sklo (Pluton).
`src/gfx/stopy.js` vede dvě mapy po půl poli: zázemí staveb, které doroste za necelé tři minuty, a vyšlapané cesty podle toho, kudy se
chodí. Cesta zem nejdřív utuží, povrch národa se na ní objeví až při velkém provozu. V mlze zůstává stav, jaký hráč naposledy viděl.
Proč: Ondřej chtěl „zdanlivou terestrifikaci“ a aby jednotky u základny „lepe kontrastovaly“.

## 4. Světlo

- Slunce je místní: směr i barva závisí na poloze v pásu světla (`glsl.js`). Stín musí být promítnutý **podél místního směru**, proto vlastní
  stínová mapa (poloha − směr × výška), ne běžná kamera světla.
- Osvětlení GGX + odrazy z předpočítané oblohy dne a noci (`assets/env`, RGB9E5, drsnost v úrovních).
- Jas: slunce ~3,6, denní obloha ~0,55, měsíc ~0,7, albedo ze skenů (0,03–0,4). Expozice 0,78, AgX. **Když něco vypadá „přesvětleně“, sniž
  albedo nebo záři, neubírej slunce.** Barvy hráčů na modelech jsou tmavší odstín `lak`, ne barva z rozhraní.

## 5. Oheň, kouř, prach

`tools/fx/dym.c` je simulace proudění (116 × 140 × 116 buněk, advekce s opravou chyby, víření, chladnutí povrchu) i vykreslení do listu 8 × 8
snímků; `python3 tools/fx/sbal.py` ji spustí (4 minuty) a sbalí do `assets/fx/ohen.webp`: vrstvy výbuch, plamen, prach; kanály světlo zboku,
světlo shora, žár, krytí. Kouř se tak ve hře nasvítí sluncem, měsícem i blízkým ohněm.

## 6. Pasti

- Sken s barvami vrcholů (`rock_07`, `root_cluster_02`) po sloučení sítí násobí barvu nulou a zapeče se černě. Hlídá `dilna.nacti`.
- `recalc_face_normals` jen na uzavřených tvarech; otevřené obrátí.
- Průchod AO pouštět s prostým materiálem (112 s → 3–11 s).
- Tenké sklo: poloměr masky hran musí být menší než tloušťka, jinak je celé bílé.
- Svítící koule nebo kruh na oblé bláně vypadají jako oko a tvor je hned roztomilý. Totéž dvě kulaté lampy vedle sebe.
- Souběžně nic nepéct a neměřit: na 2 jádrech se obojí zdvojnásobí.
- Kontrola vždy ve hře (`test/scen/foto.mjs`), ne jen v Blenderu.
- Měřítko a náklon modelu čti z definice (`m.def.mer`, `m.def.naklon`), ne z načteného modelu. Tam nejsou a tiše vyjde 1 a 0.
- Zvíře vyfoť i zespodu a zezadu (`--az=160 --el=16`): klenuté pláty bez těla pod sebou jsou dutý tunel a nohy jimi prolézají.

## 7. Snímky ke kritice

```
node tools/pack.mjs --dev
S='[["pec",-1,-3],["nytar",0,3,0.4,{"k":0.1}]]' L=1 D=22 N=zkouska node tools/play.mjs test/scen/foto.mjs 1536 864   # out/zkouska.jpg
A=hut B=priliv LOCK=0 TT=3,6 D=22 node tools/play.mjs test/scen/bitva.mjs 1536 864                                    # skutečná bitva
```

`S` = seznam [druh, x, z, natočení, volby], `L` světlo 0–1, `D` vzdálenost kamery, `FS` frakce (kvůli načtení modelů), `MAP`, `AT=x,z`, `P` sklon, `Y` otočení.
