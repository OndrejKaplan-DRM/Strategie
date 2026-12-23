# Srovnání se StarCraftem I

Co z původní hry (a z datadisku Brood War) Dinferno má, co mu chybí a co stojí za to přidat. Sestaveno 23. 12. 2026 po Ondřejově prvním
delším hraní, projitím kódu i hry. Srovnávají se **funkce**, nic se nepřebírá (jména, vzhled, zvuk ani mapy).

Značky: ✓ má · ◐ má jinak nebo zčásti · ✗ nemá. Sloupec Verze říká, odkdy to v Dinfernu je.

## Hospodářství a základna

| StarCraft | Dinferno | Verze |
|---|---|---|
| Minerály a plyn | ✓ iridium (svítící krystaly) a helium-3 (fialové průduchy) | 1.0, nová podoba 2.3 |
| Rafinerie na gejzíru | ✓ jímací stavba, ve tmě teče čtyřikrát rychleji | 1.0 |
| Zásobovací stavby a strop | ✓ zázemí, strop 120 (ve čtyřech 90) | 1.0 |
| Fronta výroby, místo srazu | ✓ i rovnou na ložisko; od 2.3 i do bunkru | 1.0 |
| Oprava strojů dělníkem | ✓ Karbid, Energoblok opravuje stavby kolem | 1.0 |
| Kolonie roste jen na svém území | ✓ Benthos | 1.0 |
| Energetické pole pylonů | ◐ Pluton má místo toho světlo stavby Daystar | 1.0 |
| Pojistka proti zastavění gejzíru a cesty | ✓ lepší: zelená, oranžová a červená pole, zazdít průduch nejde | 2.3 |
| Přístavby (addon) | ✗ | |
| Vzlétající stavby Terranů | ✗ | |

## Boj

| StarCraft | Dinferno | Verze |
|---|---|---|
| Útok s postupem, hlídka, držet pozici | ✓ | 1.0 |
| **Bunkr** | ✓ Kasemata: čtyři pěší, dostřel +1, posádka je v bezpečí | 2.3 |
| Obléhací tank | ✓ Megaton, před střelbou se zakotví | 1.0 |
| Plošné zásahy, bonusy proti druhům | ✓ | 1.0 |
| Výhoda kopce | ✓ −25 % poškození zdola | 1.0 |
| Neviditelnost a detekce | ✓ číhání, odhalí ho Solenoid, Bastion a obdoby | 1.0 |
| Štíty | ✓ Pluton, dobíjejí se na světle | 1.0 |
| Kouzla za energii | ✓ | 1.0 |
| Letectvo | ✓ Molot jeden druh, Benthos a Pluton po dvou | 1.0 |
| Lékař | ◐ Solenoid opravuje stroje kolem sebe | 1.0 |
| Vylepšení zbraní a pancíře | ✓ | 1.0 |
| **Transportéry a výsadky** | ✓ Dural, Nautilus a Tesseract, osm míst, výsadek i za letu | 2.4 |
| Zahrabání na povel | ◐ Benthos číhá, když stojí | 1.0 |
| **Skener (Comsat)** | ✓ radar Bloku VX: na deset vteřin ukáže kus mapy i s číhajícími, mířit jde i do malé mapy | 2.3 |
| Miny, jaderný úder | ✗ | |
| Vlastní palba zraňuje i naše | ✗ schválně, víc zlobí, než baví | |
| Zvěř na mapě (critters) | ✓ navíc: plachá prozradí pohyb, krotká nosí iridium, dravci hlídají ložiska | 2.4 |

## Ovládání a přehled

| StarCraft | Dinferno | Verze |
|---|---|---|
| Skupiny Ctrl + číslo | ✓ bez omezení na 12 kusů | 1.0 |
| Řazení rozkazů Shiftem | ✓ | 1.0 |
| Mezerník na poslední událost | ✓ | 1.0 |
| **„Unit lost“ a značka na malé mapě** | ✓ sčítá ztráty do jedné zprávy, kliknutím skočí na místo | 2.3 |
| Hlas poradce | ✓ namluvený pro každý národ | 2.2 |
| Uložená místa kamery (F2–F4) | ✓ F3, F4, F6, F7 | 2.3 |
| Portréty, reakce jednotek | ✓ i netrpělivost při opakovaném klikání | 2.2 |
| Dosahy a siluety na klávesu | ✓ navíc: technický pohled | 2.1 |
| Dotykové ovládání, telefon | ✓ navíc: palcová lišta, od 2.3 vlastní rozložení | 2.3 |

## Režimy

| StarCraft | Dinferno | Verze |
|---|---|---|
| Tažení | ◐ čtyři mise jednoho příběhu, StarCraft jich má třicet | 1.0 |
| Vlastní hra proti počítači, spojenci | ✓ i s druhy vítězství, zásobami, mlhou | 2.1 |
| Uložit, nahrát, záznamy, divák | ✓ | 2.1 |
| Tabulka a graf na konci | ✓ | 1.0 |
| Rychlost hry | ✓ | 1.0 |
| Hra po síti | ✗ | |
| Editor map | ✗ | |

## Co dál, podle poměru užitku a práce

1. **Mapy s ostrovy.** Transportéry od verze 2.4 jsou, mapa, kde se bez nich nikam nedostaneš, zatím ne. Soupeř by se na ní musel naučit
   stavět druhou základnu za vodou.
2. **Další mise.** Nejdřív nový příběh (`docs/SVET.md`, čeká na Ondřejovo schválení), teprve pak rozšiřovat.
3. **Editor map.** Mapa je popis tvarů v `src/data/maps.js`, editor by ho skládal myší.
4. **Hra po síti.** Simulace je na to připravená (stejné semínko a rozkazy dají stejnou bitvu), chybí server, který rozkazy rozesílá.
5. **Miny a jaderný úder** až naposled: silné zbraně rozhodí vyvážení, které je teď změřené.
