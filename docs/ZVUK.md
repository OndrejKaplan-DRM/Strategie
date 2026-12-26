# Zvuk

## Co kde je

| Co                                                                                             | Kde                                                                                                                     |
| ---------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Databáze 1024 zvuků, FLAC 48 kHz, 217 MB                                                       | větev `zvuky` tohoto repa: `git clone --depth 1 --branch zvuky https://github.com/OndrejKaplan-DRM/Strategie.git zvuky` |
| Katalog: kód, skupina, český popis, délka, autor, odkaz                                        | `zvuky/katalog.csv` (středníky, otevře se v Excelu)                                                                     |
| Stránka na poslech s označováním                                                               | https://claude.ai/artifact/Kr4CLDiH9YqRfdeJbJpE77                                                                       |
| Které zvuky z databáze hraje hra                                                               | `zvuky/hra.json`, zadání `tools/zvuk/hra_vyber.py`                                                                      |
| Hotové soubory hry                                                                             | `assets/audio/zvuky.mp3` (mono), `smycky.mp3` (stereo), `tabulka.json` (výřezy a skladby)                               |
| Hlasy ve hře: `hlas_<národ>`, `hlas_<národ>_cs` (jednotky česky), `hlas_m1`–`hlas_m4` (tažení) | `assets/audio`, výřezy v `tabulka.json`                                                                                 |
| Hlasy bez efektů (surové nahrávky a časy znaků)                                                | větev `hlasy` tohoto repa                                                                                               |
| Stránka na poslech hlasů s označováním                                                         | https://claude.ai/artifact/HRTnxXohr9ZtbFpYi6Wr5o                                                                       |
| Hudba: 16 zadání pro Suno                                                                      | `docs/HUDBA_SUNO.md`, stránka https://claude.ai/artifact/CkA6tP7C961nNFjbiymtA8                                         |
| Příchozí skladby a nahrávky                                                                    | `prijem/hudba`, `prijem/zvuk`                                                                                           |

Všechno v databázi je CC0 1.0 (volné dílo). Autory uvádíme v katalogu, i když se to nemusí.

## Jak databáze vznikla (`tools/zvuk`)

Data leží mimo repo ve složce `ZVUK` (výchozí `/home/claude/zvuk`).

1. `kategorie.py`: 68 skupin, u každé počet, délka, hledání v názvu a popis pro neuronovou síť.
2. `hledej.py` → `stahni.py`: kandidáti z 228 tisíc CC0 nahrávek z Freesound (datová sada `benjamin-paine/freesound-laion-640k`).
3. `analyza.py`, `oga.py`: rozstříhání na jednotlivé zvuky, měření (špička, šířka pásma, odstup od šumu, přebuzení) a shoda s popisem.
   „Ucho“ je CLAP (`Xenova/larger_clap_general` v ONNX, `clap.py`): převede zvuk i větu do stejného prostoru a porovná je.
4. `vyber.py`: 1024 kusů. Shoda se skupinou, čistota, pestrost, nejvýš pár kusů od jednoho autora; řeč, hudba a šum pryč.
5. `sestav.py`: výřez, srovnaná hlasitost, smyčky beze švu, český popis z naměřených vlastností.
6. `stranka.py`: stránka na poslech.

**Nikdo to neposlouchal.** Výběr stojí na měření a na síti. Rozhoduje Ondřejův poslech: na stránce označí ✓ a ✕ a výběr pošle.

## Zvuky hry

`tools/zvuk/hra_vyber.py` je tabulka: jméno ve hře, nejdelší délka, hlasitost v dB a varianty. Varianta se skládá z vrstev, třeba
`delo_05+kov_tezky_13@-12` je výstřel houfnice a pod ním tichá rána do kovu. `*0.8` zpomalí a prohloubí, `<2` přeskočí začátek, `>0.35` zpozdí.
Po změně `PYTHONPATH=tools/zvuk python3 tools/zvuk/hra.py` (asi minuta, s přepínačem `-I` nejde) a `node test/zvuky.mjs` (hlídá, že hra nevolá zvuk, který neexistuje).

- Od 2.4 přibyly zvuky transportérů a zvěře: `houf` (úprk), `krotke` (přivyknutí), `dravec` a `dravec_utok`, `nora` (červ), `dar` (iridium
  ze žaludku). Zvířata nemluví a nemají hlas národa.
- Zvuk s koncovkou `_dal` se hraje místo základního, když je daleko od kamery.
- `src/audio/prostredi.js`: vítr a noc podle mapy, bouře, šum zahalených míst, hučení vojska v záběru, vzdálené zvuky, ozvěna krajiny.
- Hlasitost smyček se mění nejvýš čtyřikrát za sekundu (častější plánování shodilo Arénu na nedostatek paměti).

## Hudba

`src/audio/hudba.js`: menu, klid, nebezpečí, boj, záhada, pauza, výhra, prohra. Nová skladba nastupuje na začátku taktu té hrané, pokud
zná tempo. Tempo, první dobu a hlasitost měří `tools/zvuk/hudba.py` a píše je do `tabulka.json`.

Názvy souborů: `hudba_<slot>.mp3`. Sloty: `menu`, `pauza`, `molot_klid`, `molot_boj`, `benthos_klid`, `benthos_boj`, `pluton_klid`,
`pluton_boj`, `mapa_prehrada`, `mapa_sul`, `mapa_ossarium`, `mapa_kaldera`, `nebezpeci`, `anomalie`, `vitezstvi`, `porazka`.
Co chybí, zastoupí stará skladba národa (`hut_klid`…, syntéza v `tools/audio`) nebo hraje dál předchozí.

Příchod skladeb ze Suno: originály neměnit, údaj o původu (Suno, id) v souboru nechat, jméno účtu nepsat, převod `ffmpeg -nostdin`,
pak `python3 tools/zvuk/hudba.py`.

## Hlasy

Mluví ElevenLabs, model Eleven v4. Molot česky, Benthos latinsky, Pluton anglicky, poradci, příběh a vypravěč česky; _Nastavení → Řeč
jednotek_ přepne i Benthos a Pluton do češtiny. Texty jsou v `src/data/hlasy.js` (`originál|český překlad`) a v misích, postup v `tools/hlasy`:

1. `rezie.py`: obsazení (34 hlasů, jeden z nich z Ondřejova účtu), nálada každé hlášky a mluvené znění cizích jmen (Thermit → Termit).
2. `davka.py [--jen role] [--id hláška,hláška] [--cesky]` složí `zvuky/hlasy/ukol.json`. Jedna nahrávka = všechny hlášky role za sebou, protože
   samotné slovo model přečte bez charakteru. Křik je na konci, jinak nakazí klidné věty za sebou.
3. Push na `vyvoj` se změněným `zvuky/hlasy/ukol.json` spustí `.github/workflows/hlasy.yml`. Klíč je jen v tajných proměnných repa
   (`ELEVEN_API_KEY`), sešna ho nevidí a vidět nemá. Výsledek přijde do větve `hlasy-vystup`, příští běh ho přepíše.
4. `kontrola.py <složka>` rozstříhá nahrávku podle časů znaků (`strih.py`) a každou hlášku přepíše zpátky na text (Whisper). `kontrola.py
--hra <výsledek>` totéž udělá s hotovými soubory po efektech.
5. `sestav.py <složka> [<novější složka>]` přidá zpracování národa (`efekty.py`) a zabalí soubory hry.
6. `stranka.py` a `test/scen/portrety.mjs` vyrobí stránku na poslech.

| Národ   | Zpracování                                                                         |
| ------- | ---------------------------------------------------------------------------------- |
| Molot   | vysílačka a maska, u velkých strojů spodní oktáva a dozvuk haly                    |
| Benthos | šeptaná vrstva s posunutými rezonancemi, hluboká vrstva, voda; Ocypode mluví rojem |
| Pluton  | srovnaná výška tónu, sbor z vokodéru, rezonance skla                               |

- Cena: 0,44 kreditu za znak u běžných hlasů, dražší mají sazbu 0,75 až 1,05. Všechno dohromady (zkoušky, obsazení, repliky, česká verze,
  vypravěč, výměna 14 hlasů) stálo 17 981 kreditů, k tomu 18 vět
  pro verzi 2.3 (odhadem 500) a tři transportéry s hlášením o výsadku pro verzi 2.4 (749). Ze slíbených 20 000 je utraceno asi 19 250.
  Než pustíš dávku, řekni Ondřejovi číslo; ze stejného předplatného mluví i Soustava 200.
- Přemluvit pár vět: `davka.py --id top_v1,top_u0 --semeno 8`, nahrát, rozstříhat do nové složky a dát ji `sestav.py` jako poslední.
- Hlas může z knihovny zmizet, když ho majitel stáhne. Hotové nahrávky platí dál, proto jsou surové verze ve větvi `hlasy`.
- `test/zvuky.mjs` hlídá, že nahrávku má každá hláška, že žádná nezůstala navíc a že nahrávka říká totéž co text
  (`zvuky/hlasy/namluveno.json`). Změna textu v `hlasy.js` nebo v zadání mise proto znamená novou nahrávku.
- České verze Benthosu mají slabší ozvěnu a šepot (`JASNE` v `efekty.py`): hráč u nich čeká, že rozumí každému slovu.
- **Nový příběh se namluví najednou, až ho Ondřej schválí** (23. 12. 2026: „prejmenujeme to vse najednou i namluvime“). Do té doby texty
  misí a poradců neměnit, každá změna věty by se platila dvakrát.
- Obsazení vybral Ondřej poslechem 23. 12. 2026 (14 rolí vyměnil, ostatní nechal, žádnou větu nevrátil). Měnit jen na jeho přání.
- Výměna hlasu: id do `rezie.py`, `davka.py --jen role` (u Benthosu a Plutonu ještě `--cesky`), nahrát, `kontrola.py`, `sestav.py` se všemi
  složkami v pořadí nahrávání, nakonec vyprázdnit `zvuky/hlasy/ukol.json`, aby další push nezaplatil totéž znovu.

Knihovny pro skripty jsou v `requirements.txt`; `parselmouth` v `tools/hlasy/usi.py` se instaluje jako `praat-parselmouth`.
