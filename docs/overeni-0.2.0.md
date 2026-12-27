# Ověření pilotu 0.2.0 · 27. prosince 2026

**Výsledek** · Prošlo 70 testů JavaScriptu a 21 testů Pythonu. Navíc proběhla kontrola archivu APK, ověření podpisu, porovnání dat a dvě zkoušky na emulátorech Androidu 15. Použili jsme pouze oddělená testovací data.

## Jaký soubor byl ověřen

- Verze 0.2.0, kód verze 2, identifikátor `cz.vodnicesty.pilot`. Velikost 5 282 707 bajtů.
- SHA-256 souboru `7dd9aa85d3afd2819c05ba071372fc26bf17f16f6552f14ee052d4a6efbe3f37`.
- Testovací certifikát z verze 0.1.0, SHA-256 `8e93f38787f9852a1240e8f07c169275e67d8d6bd527d7a3a13189b01367dfb9`. Kontrola pomocí apksigner v2 a v3 a zipalign. Podpis umožňuje aktualizovat stejný pilot, neslouží k vydání do obchodu.
- Nainstalované APK mělo v obou případech totožný kontrolní součet s předávaným souborem.

## Kontrola na Androidu

| Zkouška | Výsledek |
| --- | --- |
| Přímá aktualizace na druhém čistém emulátoru | Z ikony verze 0.1.0 vznikla etapa Zátoň → Březí. Instalace finálního souboru přes původní verzi zvýšila kód z 1 na 2. Čas první instalace zůstal stejný. Po spuštění z ikony se etapa zachovala. |
| Bez připojení od první instalace | V režimu letadlo s vypnutou Wi-Fi zůstala dostupná vestavěná data. Údaj o obnovení 0 z 16 odpovídal zkoušce. Zátoň byla označena jako staré měření s neznámým časem stažení. |
| Aktualizace s dříve staženými hodnotami | Na prvním emulátoru se přes meziverzi 0.2.0 zachovala etapa Vyšší Brod → Zátoň, potvrzený deník bez měřené vzdálenosti a místní sada 16 z 16 profilů. Po ukončení procesu následovalo nové otevření z ikony v režimu letadlo bez Wi-Fi. |
| Kontrola původních funkcí v průběhu vývoje | Přepnutí na Vltavu, hladina v Českém Krumlově, oddělené časové údaje, šest profilů Ohře, zámek a ukončení časomíry, potvrzená plavba bez přičtení kilometrů. |
| Finální APK bez sítě | Otevření mapy a skupiny bodů, hledání 187.742, horní jez v Lokti, půdorys s měřítkem, archivní snímek z 21. dubna 2025 s autorem a licencí. |

## Kontrola dat a chyb

- V APK jsme porovnali původních 320 linií Vltavy a soubory stanic a měření s předchozím pilotem. Zůstaly shodné. Zvlášť jsme zkontrolovali [geometrii Ohře u hranice](ohre.md), počet bodů, zdrojové odkazy, obsah a otisky všech 19 fotografií.
- Kontrola kódu odhalila dvě chyby. Po opravě při poškozených podkladech zůstává dostupné původní rozhraní. Číselné hledání kilometrů přijímá čárku i tečku a nevybírá shody v identifikátorech. Testy pokrývají také chybějící půdorys, archivní snímek a zachování plánu a deníku.
- [Předchozí ověření 0.1.0](testovani.md) a [postup sestavení](../README.md) uvádějí podrobnosti. Zde uvedené počty karet a otisk platí pro místní plné sestavení.

## Meze ověření

Neproběhla kontrola v terénu, na fyzickém telefonu, na všech verzích Androidu ani kontrola každého odkazu v externím prohlížeči. Zobrazení aplikace v režimu letadlo neznamená aktuálnost stavů vody. Přesná poloha uživatele ani záznam skutečné plavby nebyly součástí ověření. Provoz, přístup, sjízdnost a možnost přenášení zůstávají bez samostatného potvrzení neznámé.
