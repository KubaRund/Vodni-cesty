# Vodní cesty

**Testovací verze 0.2.0 pro Android · Ohře a Vltava**

Vodní cesty spojují plán po etapách, ruční aktualizaci údajů o vodě a soukromý deník. Fungují bez účtu. **Pilot neurčuje sjízdnost ani bezpečnost plavby.** Linie v mapě mají mezery, stanice nejsou ověřená místa nástupu a aplikace nezná bezpečné průjezdy překážkami.

## Co přibylo na Ohři

V **Mapě** vyber **Ohři**. Vrstvy **Evidence a místa** a **OSM** pokrývají 16 oblastí od Egerquelle po Labe. Celou osu včetně Bavorska uvidíš ve vrstvě OSM. V evidenci zkus vyhledat `187,742` a otevři horní jez v Lokti. V detailu rozbal půdorys a archivní fotografii. Mapy, seznam, půdorysy, archivní snímky a poslední uložené hodnoty jsou dostupné offline. Aktualizace a webové zdroje potřebují internet.

V předaném APK má evidence 345 karet a samostatná databáze OSM 983 záznamů. Místa se mohou opakovat. Úplná osa toku neznamená úplný seznam překážek a služeb. [Přehled úseků, počtů a mezer](docs/ohre.md), [fotografie a autoři](docs/ohre-media.md) a [ověření aktualizace](docs/overeni-0.2.0.md) popisují přesný rozsah.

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

Veřejná větev umožňuje sestavení se základními podklady. Pro zpracování pasportu přidej do prostředí Pythonu balíčky `pyproj` a `pyshp`. Z kořene repozitáře připrav podklady z ČHMÚ a ČÚZK. Síťové služby se mohou změnit, při změně kontrolních otisků je nutné znovu ověřit výběr.

```sh
python -X utf8 tools/hydrology.py
python -X utf8 tools/geometry.py
python -X utf8 tools/ohre_geo.py
```

Doplň archivy, metadata a výstup příkazu `tools/ohre_water.py` podle [návodu k překážkám a měření](docs/ohre-km.md). [Samostatná databáze OSM](data/osm/README.md) už je ve větvi. Pokračuj sestavením a kontrolou.

```sh
python -X utf8 tools/build.py --core
node --test tests/*.test.js
python -X utf8 -m unittest discover -s tests -p "test*.py"
python -X utf8 tests/check_apk.py
```

Výběr `--core` vynechává místní balíček 69 karet služeb a 19 fotografií. Plný příkaz bez přepínače potřebuje také zkontrolované místní soubory v `.local/ohre-places.json`, `.local/media` a `.local/extra-media`. Základní sestavení proto nemá stejný obsah ani otisk jako předaný APK.

Sestavení vytvoří místní testovací klíč, podepíše APK, ověří podpis, zarovnání i obsah a uloží `out/Vodni-cesty-0.2.0.apk` a kontrolní součet SHA-256. Složky `.local` a `out` nepublikuj. Obsahují mimo jiné stažená data a soukromé soubory pro podpis. Pro aktualizaci již nainstalovaného pilotu zachovej původní podpisový klíč.

## Licence

Licence vlastního kódu ani dokumentace zatím nebyla zvolena. Samostatná databáze [© OpenStreetMap contributors](data/osm/README.md) má licenci ODbL 1.0. [Registr překážek](docs/ohre-km.md), [turistické služby](docs/ohre-mista.md) a [fotografie](docs/ohre-media.md) mají samostatně popsaný původ a podmínky. Místní balíček používá výběry dat [ČHMÚ](https://www.chmi.cz/o-chmu/produkty-a-sluzby/data-a-vyhodnoceni) a [ČÚZK, INSPIRE HY_P](https://atom.cuzk.cz/api/responses/CZ-00025712-CUZK_HY-P.jsonld) pod [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Informace o autorství a úpravách jsou u podkladů v aplikaci a v dokumentaci.
