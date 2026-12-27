# Hydrologie v testovací verzi 0.1.0

**Vodní stav v profilu neurčuje bezpečnost plavby.** ČHMÚ zveřejňuje operativní měření před kontrolou. Mohou být ovlivněna například ledem nebo pracemi v korytě. Z hodnot nelze odvodit průjezd jezu, sjízdnost úseku ani aktuální stav jiného místa. [ČHMÚ, popis dat now a recent](https://opendata.chmi.cz/hydrology/hydrologicka_data_now_a_recent_popis.pdf)

## Zdroj a licence

Český hydrometeorologický ústav (ČHMÚ), [otevřená hydrologická data](https://opendata.chmi.cz/hydrology/now/), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). [Podmínky na webu ČHMÚ](https://www.chmi.cz/o-chmu/produkty-a-sluzby/data-a-vyhodnoceni)

Vodní cesty vybírají stanice na Ohři a Vltavě, spojují jejich metadata, vybírají hodnoty podle času, převádějí zobrazení do českého času a označují stáří. Aplikace je samostatný projekt. Licence zdrojových dat se nevztahuje na vlastní kód projektu.

## Reprodukce místního balíčku

Z kořene projektu s Pythonem 3.10+ a Node.js lze spustit následující příkazy.

```sh
node --test tests/hydro.test.js
python -X utf8 tools/hydrology.py
```

Stahování používá HTTPS a standardní knihovnu Pythonu. Vytvoří nebo přepíše dva místní soubory. Obsah se během dne mění a nepatří do veřejného repozitáře.

- `.local/stations.json` obsahuje pole záznamů `{id,name,river,lat,lon,profile}`. Vstupem je [meta1](https://opendata.chmi.cz/hydrology/now/metadata/meta1.json), přesný název toku a celé `objID`. Poloha stanice pochází z polí GEOGR1 a GEOGR2. Číslo profilu HPPS je řetězec z odkazů v [meta3](https://opendata.chmi.cz/hydrology/now/metadata/meta3.json) nebo `null`. Odkazy a údaje o totožnosti stanice musí souhlasit. Profily, které jsou jen v meta3, se automaticky nezařadí.
- `.local/water.json` obsahuje pro každý dostupný identifikátor původní objekt z [now/data](https://opendata.chmi.cz/hydrology/now/data/). Při HTTP 404 stanice zůstane v katalogu bez naměřených dat. Při chybě přenosu po opakovaných pokusech nebo při nesouhlasu identifikátoru nástroj skončí před zápisem. Záznamy v now se během dne doplňují. Po denní obměně mohou dočasně chybět.

## Totožnost profilu

| Profil | Identifikátor ČHMÚ | Kontrola |
|---|---|---|
| [Český Krumlov, Vltava](https://hydro.chmi.cz/hpps/pov/objekt/307039) | [0-203-1-CB110100](https://opendata.chmi.cz/hydrology/now/data/0-203-1-CB110100.json) | Pouze H |
| [Český Krumlov, Polečnice](https://hydro.chmi.cz/hpps/pov/objekt/307216) | 0-203-1-110200 | Vyloučen z pilotu |
| [Zátoň, Vltava](https://hydro.chmi.cz/hpps/pov/objekt/307038) | [0-203-1-109500](https://opendata.chmi.cz/hydrology/now/data/0-203-1-109500.json) | Samostatný profil |
| [Březí, Vltava](https://hydro.chmi.cz/hpps/pov/objekt/307156) | [0-203-1-111000](https://opendata.chmi.cz/hydrology/now/data/0-203-1-111000.json) | Samostatný profil |
| [Karlovy Vary – Drahovice, Ohře](https://hydro.chmi.cz/hpps/pov/objekt/307297) | [0-203-1-214000](https://opendata.chmi.cz/hydrology/now/data/0-203-1-214000.json) | Samostatný profil |

## Časová kontrola

Popis ČHMÚ mluví o SEČ a SELČ. Časové značky v odpovědích JSON končí znakem `Z`. Při kontrole 27. prosince 2026 jsme porovnali údaje H z každého ze čtyř zahrnutých profilů v tabulce s přehledem měření na HPPS. Použili jsme časové body dostupné při všech třech uvažovaných posunech a pro porovnání zaokrouhlili výšku na celé centimetry podle zobrazení HPPS.

| Posun oproti času JSON | Shody ze 72 porovnání |
|---|---:|
| Bez posunu | 44 |
| +1 hodina (SEČ) | 72 |
| +2 hodiny | 43 |

Proto čteme `dt` jako UTC. Při zobrazení používáme pásmo `Europe/Prague`. Letní posun ověřuje test s umělým datem. Letní vzorek přímo proti HPPS zatím ověřen nebyl. HPPS může mít novější měření než otevřená data. Čas stažení, datum sestavení aplikace ani čas otevření obrazovky nesmějí nahradit čas měření.

## Rozhraní pro aplikaci

`Hydro.read(raw, id, nowMs)` očekává již rozbalený objekt jedné stanice, její celé ID z katalogu a dnešní okamžik v milisekundách od unixové epochy. Výchozí hodiny poskytuje zařízení. Nesprávně nastavené hodiny tedy ovlivní výběr i stáří. Funkce je dostupná přes `window.Hydro` a CommonJS.

| Klíč | Veličina | Jednotka ve zdroji | Volba časového bodu |
|---|---|---|---|
| H | Vodní stav v cm | CM | Poslední měření do teď |
| Q | Průtok v m³/s | M3_S | Poslední měření do teď |
| TH | Teplota vody v °C | 0C | Poslední měření do teď |
| H_F | Model vodního stavu | CM | Nejbližší dosud neuplynulá platnost |
| Q_F | Model průtoku | M3_S | Nejbližší dosud neuplynulá platnost |

Každý klíč obsahuje `null` nebo `{value,time,stale,affected}`. Při prázdném výsledku zobrazit „Nedostupné“. Číselná nula ve zdroji může být skutečné měření. Nejasný čas, rozdílné hodnoty ve stejném vybraném okamžiku, neodpovídající jednotka, duplicitní řada či záměna stanice nesmějí vytvořit zdánlivě platné číslo.

- U měření je `time` čas pozorování v milisekundách. Od stáří 90 minut včetně vracíme `stale: true`. Jde o konzervativní volbu aplikace pro hodinově doplňovaný zdroj. ČHMÚ tím žádnou aktuálnost negarantuje.
- `affected: true` u měření označuje příznak ovlivnění nebo chybějící potvrzení hodnoty 0 ve zdroji. Aplikace nemá hádat příčinu.
- U modelu `time` udává platnost předpovědi. Čas vydání v této řadě chybí. `stale` varuje při starém nebo nedostupném odpovídajícím měření. Hodnota `false` nepotvrzuje čerstvost modelu. Model se zobrazuje odděleně a nikdy nedoplňuje chybějící měření.
