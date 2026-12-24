# Další upgrady: návrh

Stav 24. 12. 2026: 33 kroků, 11 na národ. StarCraft s Brood War jich má se stupni přes sto. Ondřej (20:42): upgrady mají **skokově ztížit útoky
základními jednotkami**, ale raději jich méně a hra, která šlape bez problémů. Tohle je návrh, nic z něj ve hře není.

## Pravidla pro nový upgrade

1. **Změní způsob boje, ne číslo.** „O 5 % víc“ nestojí za tlačítko. Hráč musí poznat, že ho nepřítel má, a něco s tím udělat.
2. **Dvě až tři na národ v jedné verzi**, všechny tři národy naráz. Po každé vlně se přeměří všechno (asi dvě hodiny strojového času).
3. **Opora ve skutečné fyzice nebo biologii**, jako dosud.
4. **Každý má původ:** vynález, nález nebo rozebraný stroj nepřítele. V úrovních se podle toho odemyká (`docs/ZADANI_UROVNE.md`).

## Nejdřív Pluton

Zkouška „jen základní jednotky bez výzkumu“ ukázala 24. 12. díru: Molot a Benthos bez výzkumu skoro nevyhrávají (6 ze 48), **Pluton ano (11 z 24)**. Jeho základní
dílna staví tři jednotky a dvě z nich umějí využít helium. Návrh: Slipstream až po stavbě Resonance Core, stejně jako mají ostatní národy třetí jednotku
až v technické dílně.

## Vlna 1: proti masám

Každý národ dostane jednu věc, která trestá hromadu levných jednotek na jednom místě. Kdo ji potká, musí se rozestoupit, nebo přidat těžké stroje.

| Národ   | Upgrade              | Co udělá                                                                                                                         | Čím se platí                       |
| ------- | -------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- |
| Molot   | **Kazetový granát**  | Granát Megatonu se nad cílem rozpadne na sedm náloží a pokryje kruh o poloměru tří polí.                                         | Jednomu těžkému stroji ublíží méně |
| Benthos | **Cavitatio**        | Klepeto Alphea vypálí kavitační bublinu, jako u skutečných pistolových krevet. Lehké jednotky kolem cíle na půl vteřiny ochromí. | Rána samotná nezesílí              |
| Pluton  | **Difrakční mřížka** | Paprsek Refractoru se za cílem rozdělí na tři slabší a zasáhne i ty, kdo stojí za ním.                                           | Na osamocený cíl nemá žádný vliv   |

## Vlna 2: postavení na bojišti

| Národ   | Upgrade      | Co udělá                                                                                       | Čím se platí                      |
| ------- | ------------ | ---------------------------------------------------------------------------------------------- | --------------------------------- |
| Molot   | **Okop**     | Kordit, který tři vteřiny stojí, se zapře: o dva body pancíře víc a dostřel o pole delší.      | Vteřinu trvá, než se zase rozejde |
| Benthos | **Byssus**   | Zásah Ocypodu přilepí nohy cíle vlákny, jaká má slávka: na vteřinu a půl o čtvrtinu pomalejší. | Nepůsobí na kolosy a letce        |
| Pluton  | **Meissner** | Paragon s plným štítem odkloní každou čtvrtou kovovou střelu. Na světle, kde se štít nabíjí.   | Ve tmě a proti ohni nefunguje     |

## Vlna 3: hospodářství a informace

| Národ   | Upgrade          | Co udělá                                                             | Čím se platí                       |
| ------- | ---------------- | -------------------------------------------------------------------- | ---------------------------------- |
| Molot   | **Přetavba**     | Vyčerpané ložisko se dá čtvrtinovou rychlostí těžit dál.             | Karbidy u něj stojí a jsou na ráně |
| Benthos | **Chemosyntéza** | Physalia na průduchu vyrábí vedle helia i trochu iridia.             | Prozradí ji záře                   |
| Pluton  | **Gravimetrie**  | Deepcore jednou za dvě minuty ukáže, kde má nepřítel nejtěžší stroj. | Nepřítel uvidí, odkud se díváš     |

Po třech vlnách by měl každý národ 20 kroků, dohromady 60.

## Jak se pozná, že upgrade funguje

- Zkouška `tools/souboje.mjs zaklad`: strana bez výzkumu proti straně s ním. Po vlně 1 má v partiích nad devět minut vyhrávat nejvýš jednu z dvaceti.
- Tabulka výzkumů (`tools/vyzkum.mjs`): žádný nový nesmí posunout bitvu o víc než třetinu převahy.
- Celé partie na všech mapách: každá dvojice národů mezi 43 a 57 %.
- Snímek ze hry, na kterém je bez popisku vidět, že upgrade zabral.
