# Původ a licence

Hra je původní dílo: kód, pravidla, jednotky, mapy, texty, skladby i tvary modelů vznikly pro ni. Napsala ji AI (Claude, vystupuje jako
Kristína) podle zadání Ondřeje Kaplana. Ze StarCraftu I nic nepřebírá: žádné jednotky, názvy, grafiku, zvuky ani mapy. Inspirací je jen
druh hry (strategie v reálném čase, tři rozdílné strany).

## Kód a písma

| Část | Kde | Licence |
| --- | --- | --- |
| three.js | vložené v `app.js` | MIT, © three.js authors |
| AgX (tónování obrazu) | `src/gfx/glsl.js` | matice a polynom podle three.js (MIT), postup Troy Sobotka |
| Grenze Gotisch | `src/ui/fonts.css` | SIL Open Font License 1.1, © The Grenze Gotisch Project Authors |
| Alegreya Sans | `src/ui/fonts.css` | SIL Open Font License 1.1, © The Alegreya Sans Project Authors |
| Electron | jen ve Windows verzi | MIT, © OpenJS Foundation; obsahuje Chromium a Node.js s jejich licencemi (`LICENSES.chromium.html` v balíku) |

## Zvuk

| Část | Kde | Licence |
| --- | --- | --- |
| 288 zvuků z databáze (347 autorů, Freesound a OpenGameArt) | `assets/audio/zvuky.mp3`, `smycky.mp3` | CC0 1.0; autor a odkaz ke každému kusu v `zvuky/katalog.csv`, použití ve hře v `zvuky/hra.json` |
| VSCO 2 Community Edition | nástroje v hudbě | CC0 1.0, Versilian Studios |

Hudba je zatím syntéza v `tools/audio`.

### Hlasy

Vytvořené modelem Eleven v4 od ElevenLabs (placený tarif Creator, který dovoluje i komerční použití), texty a zpracování jsou vlastní.
Nejde o nahrávky herců. Hlasy z jejich veřejné knihovny: Ales; Martin – Calm, Confident; Jiri – Deep, Reflective and Husky; Zdeněk;
Romáro; Anet – Low, Soft; Chroust – Deep Narrator; Pawel – Cinematic, Deep; Marketa; Nabucandesar; Alex – Deep, Resonant; Rusty Malone;
Matthew Schmitz – Hissing; Sable; Elettra; Corrado Noventa; Tosca; Aurelio; Luca Brasi – Deep; Nikol – Charismatic, Mystical; Eva –
Futuristic Robot; Maverick – Commanding; Jessica Anne Bogart; Hydranaga; Sigma Centauri; Giles; Ian – Distorted Alien; Elariel X; Jordan –
Steady; Erich. Halden mluví vlastním hlasem z autorova účtu. Nahrávky jsou součást hry, nejsou volně k použití jinde.

## Skeny povrchů a předmětů

Povrchy modelů a země vznikly v Blenderu ze skenů skutečných materiálů. Ve hře nejsou skeny samotné, ale textury z nich vypečené.
Zdrojové soubory (asi 735 MB) v repu nejsou, stáhne je `blender/stahni.py`.

<!-- kredity:začátek (vyrábí tools/kredity.py) -->
**Poly Haven** (CC0 1.0, polyhaven.com)

- povrchy (19): [aerial_ground_rock](https://polyhaven.com/a/aerial_ground_rock), [brown_mud_dry](https://polyhaven.com/a/brown_mud_dry), [burned_ground_01](https://polyhaven.com/a/burned_ground_01), [coral_gravel](https://polyhaven.com/a/coral_gravel), [corrugated_iron_02](https://polyhaven.com/a/corrugated_iron_02), [dark_rock](https://polyhaven.com/a/dark_rock), [dark_rock_02](https://polyhaven.com/a/dark_rock_02), [dirt_aerial_03](https://polyhaven.com/a/dirt_aerial_03), [factory_wall](https://polyhaven.com/a/factory_wall), [gray_rocks](https://polyhaven.com/a/gray_rocks), [green_metal_rust](https://polyhaven.com/a/green_metal_rust), [ground_grey](https://polyhaven.com/a/ground_grey), [moon_macro_01](https://polyhaven.com/a/moon_macro_01), [mud_cracked_dry_riverbed_002](https://polyhaven.com/a/mud_cracked_dry_riverbed_002), [rock_boulder_dry](https://polyhaven.com/a/rock_boulder_dry), [rusty_painted_metal](https://polyhaven.com/a/rusty_painted_metal), [seaside_rock](https://polyhaven.com/a/seaside_rock), [terrain_red_01](https://polyhaven.com/a/terrain_red_01), [tiger_rock](https://polyhaven.com/a/tiger_rock)
- skenované modely (30): [barrel_03](https://polyhaven.com/a/barrel_03), [barrel_stove](https://polyhaven.com/a/barrel_stove), [boulder_01](https://polyhaven.com/a/boulder_01), [caged_hanging_light](https://polyhaven.com/a/caged_hanging_light), [concrete_road_barrier](https://polyhaven.com/a/concrete_road_barrier), [drill_press_01](https://polyhaven.com/a/drill_press_01), [exterior_aircon_unit](https://polyhaven.com/a/exterior_aircon_unit), [lambis_shell](https://polyhaven.com/a/lambis_shell), [namaqualand_boulder_02](https://polyhaven.com/a/namaqualand_boulder_02), [namaqualand_boulder_03](https://polyhaven.com/a/namaqualand_boulder_03), [namaqualand_boulder_04](https://polyhaven.com/a/namaqualand_boulder_04), [namaqualand_boulder_05](https://polyhaven.com/a/namaqualand_boulder_05), [namaqualand_boulder_06](https://polyhaven.com/a/namaqualand_boulder_06), [namaqualand_cliff_01](https://polyhaven.com/a/namaqualand_cliff_01), [namaqualand_cliff_02](https://polyhaven.com/a/namaqualand_cliff_02), [old_military_compressor](https://polyhaven.com/a/old_military_compressor), [old_tyre](https://polyhaven.com/a/old_tyre), [portable_generator](https://polyhaven.com/a/portable_generator), [propane_tank](https://polyhaven.com/a/propane_tank), [rock_07](https://polyhaven.com/a/rock_07), [rock_09](https://polyhaven.com/a/rock_09), [rock_face_02](https://polyhaven.com/a/rock_face_02), [root_cluster_01](https://polyhaven.com/a/root_cluster_01), [root_cluster_02](https://polyhaven.com/a/root_cluster_02), [rusted_wheel_rim_01](https://polyhaven.com/a/rusted_wheel_rim_01), [small_lpg_tank](https://polyhaven.com/a/small_lpg_tank), [stone_01](https://polyhaven.com/a/stone_01), [utility_box_01](https://polyhaven.com/a/utility_box_01), [utility_box_02](https://polyhaven.com/a/utility_box_02), [vintage_spacecraft_instrument](https://polyhaven.com/a/vintage_spacecraft_instrument)
- oblohy (4): [industrial_sunset_02_puresky](https://polyhaven.com/a/industrial_sunset_02_puresky), [industrial_workshop_foundry](https://polyhaven.com/a/industrial_workshop_foundry), [kloofendal_48d_partly_cloudy_puresky](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky), [moonlit_golf](https://polyhaven.com/a/moonlit_golf)

**ambientCG** (CC0 1.0, ambientcg.com)

- povrchy (17): [Concrete034](https://ambientcg.com/a/Concrete034), [DiamondPlate008C](https://ambientcg.com/a/DiamondPlate008C), [Leather030](https://ambientcg.com/a/Leather030), [Leather037](https://ambientcg.com/a/Leather037), [Marble006](https://ambientcg.com/a/Marble006), [Metal027](https://ambientcg.com/a/Metal027), [Metal038](https://ambientcg.com/a/Metal038), [Metal046A](https://ambientcg.com/a/Metal046A), [Metal053B](https://ambientcg.com/a/Metal053B), [Metal055A](https://ambientcg.com/a/Metal055A), [Metal058A](https://ambientcg.com/a/Metal058A), [Onyx015](https://ambientcg.com/a/Onyx015), [PaintedMetal004](https://ambientcg.com/a/PaintedMetal004), [PaintedMetal010](https://ambientcg.com/a/PaintedMetal010), [PaintedMetal012](https://ambientcg.com/a/PaintedMetal012), [Rubber004](https://ambientcg.com/a/Rubber004), [Rust004](https://ambientcg.com/a/Rust004)
<!-- kredity:konec -->
