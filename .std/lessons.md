# Lekce projektu (nejvýš 40 řádků)

- **Vada, která vypadá jako styl, je pořád vada.** Překryv ostrovů v textuře (až 45 %) jsem tři kola brala jako „rezavý vzhled“. Co jde
  spočítat (překryv, díry, překročený půdorys), počítej testem hned při vzniku modelu. Rozsah: všechny zapékané modely. Důkaz:
  `test/models.mjs`, 44 z 66 modelů před opravou.
- **`xatlas.add_uv_mesh` slepí ostrovy se shodnou hranou v UV.** Před balením dej každý ostrov na vlastní místo. Rozsah: xatlas 0.0.11.
- **Vzhled posuzuj ze hry.** Blender ukázal hezký vak, hra „oči“; Blender hezký kouř, hra zakrytou bitvu. Rozsah: všude, kde hra kreslí
  jinak než nástroj.
- **Test cyklu najde, co počty kreslení ne.** Po každé partii zůstávalo v grafice 106 geometrií. Rozsah: všechny hry s více partiemi.
- **Svítící plochy zeslabuj podle denního světla** a jejich barvu drž tmavou, jinak ve dne vypadají jako oranžový nebo bílý nátěr.
- **Skeny s barvou ve vrcholech** (Poly Haven `rock_07`) po sloučení zčernají; před zapečením násobení odpojit.
- **Matoucí snímek nejdřív ověř.** Kus těsně po `addUnit` roste a vypadá rozbitý; tmavý čtverec při skrytém HUD je portrét.
- **Dělení souborů skriptem + shoda dvou celých partií** (stejné semínko před a po) dovolí přeskládat i simulaci bez obav.
