# Říční linie ve verzi 0.1.0

Mapa ukazuje výběr povrchových os toků. Čára neoznačuje sjízdný průjezd.
Výběr neobsahuje břehy, bezpečné přístupy, průjezdy překážkami ani doporučené trasy.
Z těchto linií aplikace nemá počítat kilometráž ani zbývající vzdálenost.

## Pokrytí pilotu

| Řeka | Oblasti výběru | Samostatné linie | Vrcholy po zjednodušení |
|---|---|---:|---:|
| Ohře | Okolí Skalky, Citic, Karlových Varů, Kadaně, Žatce a Loun | 356 | 3 532 |
| Vltava | Okolí Vyššího Brodu až Českých Budějovic a samostatně Zbraslavi až Vraňan | 320 | 2 526 |

Počty platí pro výběr z 27. prosince 2026. Ani uvnitř oblastí není zaručena
souvislost. Například linie vedené pod zemí jsou vynechány.
V mapě začíná každá linie samostatným tahem. Místa mezi výřezy zůstávají prázdná.
Polohy měřicích stanic ČHMÚ tvoří samostatnou vrstvu. Blízkost stanice k čáře
nedokládá místo nástupu ani přístup k vodě.

## Zdroj a uvedení autorství

Český úřad zeměměřický a katastrální (ČÚZK), 2026.
[INSPIRE Vodstvo – Fyzické vody (HY_P)](https://atom.cuzk.cz/api/responses/CZ-00025712-CUZK_HY-P.jsonld)
ze ZABAGED®. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
Vodní cesty provedly územní a atributový výběr, převod GML na JSON, změnu
pořadí souřadnic, odstranění opakovaných objektů a zjednodušení linií.
Rok označuje získání výběru ze služby. Datum zaměření jednotlivých objektů se může lišit.

V metadatech distribuce [WFS HY_P](https://geoportal.cuzk.gov.cz/geoserver/hy-p/wfs?service=wfs&request=getcapabilities)
uvádí ČÚZK tuto licenci pro autorské dílo, databázi jako dílo i zvláštní práva
k databázi. Totéž bylo ověřeno pro WFS
[HY_NET](https://atom.cuzk.cz/api/responses/CZ-00025712-CUZK_HY-NET.jsonld).
Pro pilot stačí HY_P, kde je název přiřazen přímo k objektu toku.
Ověření se týká konkrétních distribucí. Nepokrývá automaticky jiné produkty
ČÚZK, dlaždice, fotografie ani vlastní kód aplikace.

## Obnova lokálního výběru

V kořeni projektu spusť s Pythonem 3.10 nebo novějším tyto příkazy.
První pracuje offline se syntetickými příklady. Druhý vyžaduje internet.

```sh
python -m unittest discover -s tests -p test_geometry.py -v
python tools/geometry.py
```

Nástroj nejprve ověřuje licenci u distribuce WFS. Následuje 17 jednotlivých
dotazů na pevně určené oblasti s limitem 1 000 prvků na odpověď.
Nesleduje další stránky. Při neúplné odpovědi nebo chybě během importu zůstává
poslední soubor zachován. Pokud oblast přesáhne limit, rozděl ji v seznamu
`BOXES` na menší obdélníky a znovu ověř pokrytí.

- Ze služby WFS 2.0.0 přijímá jen objekty `hy-p:Watercourse` s přesným názvem
  Ohře nebo Vltava, známým vymezením a úrovní `onGroundSurface`.
- Zachovává celé nalezené `gml:LineString`, včetně konců za hranicí výřezu.
  Shodné objekty odstraňuje podle `gml:id`. Rozdílné verze téhož objektu import zastaví.
- V odpovědi EPSG:4326 je první šířka. V JSON je pořadí `[délka, šířka]` ve WGS 84.
  Douglasův–Peuckerův algoritmus odebírá nadbytečné vrcholy uvnitř jednotlivých
  linií s tolerancí přibližně jednoho metru v lokálním přepočtu. Tolerance
  není údaj o přesnosti zdroje.
- Pouze lokální výstup `.local/geometry.json` obsahuje původ, rok, licenci,
  odkaz na metadata a pole `lines`. Zdrojové souřadnice se do repozitáře neukládají.

U prvního výběru bylo všech 6 058 vrcholů porovnáno s původními 7 481
vrcholy unikátních linií. Každá výsledná linie zachovala pořadí a oba konce.
Výstup měl 176 270 bajtů a SHA-256
`e1a297b891eced9004b0494032f729030eb8811df5c29e5a3aa91f3c20d9f254`.
Živá služba se aktualizuje. Další běh může mít jiné počty a kontrolní součet.
