# Vodní cesty

**Testovací verze 0.1.0 pro Android · Ohře a Vltava**

Vodní cesty spojují plán po etapách, ruční aktualizaci údajů o vodě a soukromý deník. Fungují bez účtu. **Pilot neurčuje sjízdnost ani bezpečnost plavby.** Linie v mapě mají mezery, stanice nejsou ověřená místa nástupu a aplikace nezná bezpečné průjezdy překážkami.

## První vyzkoušení

1. V **Plánu** vyber řeku, zadej start a cíl etapy a přidej vlastní zastávky. Etapy můžeš rozdělit, přesunout a upravit.
2. V **Mapě** vyber oblast a stanici. Zkontroluj čas měření. Platnost modelu a čas stažení uvidíš zvlášť. V **Podkladech** můžeš stáhnout měření pro všech 16 pilotních stanic. Před odjezdem zkontroluj, co se skutečně uložilo.
3. Na záložce **Na vodě** spusť časomíru. Další bod vybíráš ručně. Zámek chrání před nechtěnou změnou, časomíru lze ukončit i při zamčení. Zbývající délka bez ověřené trasy zůstává nedostupná.
4. V **Deníku** potvrď průběh vybrané etapy. Celkový čas, čas pohybu a vlastní odhad délky zůstávají oddělené. U výpisu zkontroluj náhled před volbou cílového souboru.

Plán, deník i stažená měření jsou v místním úložišti aplikace. Odinstalování nebo vymazání dat je může odstranit. Ruční výpis deníku ve formátu JSON slouží ke čtení a dalšímu zpracování. Obnovu z něj pilot neumí. Volitelná kontrola GPS ukazuje přesnost signálu během aktivní plavby v popředí. Aplikace polohu neukládá.

## Rozsah a podklady

- [Rozhodnutí F01–F32](docs/rozhodnuti.md) rozlišují funkce verze 0.1.0 a další záměry.
- [Stanice ČHMÚ](docs/hydrologie.md) uvádějí původ, výklad časů a kontrolu totožnosti. Operativní data se mohou změnit.
- [Říční linie ČÚZK](docs/geometrie.md) popisují územní výběr a zjednodušení podkladu.
- [Zásady práce s nejistotou](docs/zasady.md) a [ověření pilotu](docs/testovani.md) doplňují meze použití.

## Sestavení testovacího APK

Aplikace používá systémový WebView a místní HTML, CSS a JavaScript. Vyžaduje Android 8 (API 26) nebo novější s aktuálním WebView. Ověřená konfigurace je Android 15 (API 35). Pro sestavení nastav `JAVA_HOME` na JDK 17 a `ANDROID_HOME` na Android SDK s platformou 35 a Build Tools 35.0.0. Na počítači použij Python 3.12 a pro testy také Node.js 22 nebo novější.

Z kořene repozitáře spusť následující příkazy. První dva potřebují přístup ke službám ČHMÚ a ČÚZK. Výběr i počet dostupných hodnot se mohou při dalším sestavení změnit.

```sh
python -X utf8 tools/hydrology.py
python -X utf8 tools/geometry.py
python -X utf8 tools/build.py
node --test tests/*.test.js
python -X utf8 -m unittest discover -s tests -p "test*.py"
python -X utf8 tests/check_apk.py
```

Sestavení vytvoří místní testovací klíč, podepíše APK, ověří podpis, zarovnání i obsah a uloží `out/Vodni-cesty-0.1.0.apk` a kontrolní součet SHA-256. Složky `.local` a `out` nepublikuj. Obsahují mimo jiné stažená data a soukromé soubory pro podpis. Pro aktualizaci již nainstalovaného pilotu zachovej původní podpisový klíč.

## Licence

Licence vlastního kódu ani dokumentace zatím nebyla zvolena. Repozitář obsahuje vlastní zdrojové soubory, testy a dokumentaci. Místní balíček používá výběry dat [ČHMÚ](https://www.chmi.cz/o-chmu/produkty-a-sluzby/data-a-vyhodnoceni) a [ČÚZK, INSPIRE HY_P](https://atom.cuzk.cz/api/responses/CZ-00025712-CUZK_HY-P.jsonld) pod [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Informace o autorství a úpravách jsou u podkladů v aplikaci a v dokumentaci.
