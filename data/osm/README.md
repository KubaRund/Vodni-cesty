# Ohře · samostatná databáze OpenStreetMap

**© OpenStreetMap contributors** · [autorství a podmínky](https://www.openstreetmap.org/copyright) · [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/)

[Strojově čitelný soubor ohre.json](ohre.json) je samostatná odvozená databáze dostupná pod ODbL 1.0. Práva k jednotlivým položkám popisují [Database Contents License a podmínky OSM](https://osmfoundation.org/wiki/Licence/Licence_and_Legal_FAQ). Toto licenční označení se týká výběru dat OSM. Vlastní kód projektu a jiné datové vrstvy se řeší odděleně.

## Původ a změny

Z veřejných výřezů Geofabrik pro [Horní Franky](https://download.geofabrik.de/europe/germany/bayern/oberfranken.html), [Karlovarský kraj](https://download.geofabrik.de/europe/czech-republic/karlovarsky.html) a [Ústecký kraj](https://download.geofabrik.de/europe/czech-republic/ustecky.html) vychází stav k 26. 12. 2026 ve 21.21.21 UTC. Výběr neobsahuje autorská uživatelská metadata, fotky ani dlaždice.

- Osa vychází pouze z 37 členů `main_stream` [relace Ohře 1736630](https://www.openstreetmap.org/relation/1736630). Posloupnost obsahuje 5 323 vrcholů od [pramene](https://www.openstreetmap.org/node/292732419) po [společný uzel s Labem](https://www.openstreetmap.org/node/1508945643). Kontrolujeme návaznost referencí, nekreslíme náhradní spojnice a nepřidáváme boční ramena. Topologická návaznost v mapě nedokládá sjízdnost.
- Členění na 16 skupin používá původní vrcholy nejbližší průmětům pojmenovaných sídel OSM a prvnímu průsečíku s hranicí v OSM. Orientační řezy se mohou lišit od řezů českých podkladů. Číslování vymezuje oblast pro hledání. Nejde o říční kilometráž.
- `rows` obsahuje 983 záznamů se samostatnými identifikátory. Předpona n značí uzel a w cestu. Pro názorné umístění používáme původní bod, průsečík, koncový uzel přítoku nebo původní vrchol na okraji areálu. Takový vrchol není vchod. Přesnost zaměření není doložena. Duplicitní reprezentace stejného místa zůstávají rozlišitelné podle ID.
- Přibližná pásma od osy, použitá jen při výběru, jsou 100 m pro vodácké body a vodoměry, 175 m pro občerstvení, 200 m pro rampy, 230 m pro autobusy, 350 m pro tábořiště a obchody, 950 m pro sídla a 1 200 m pro železnici. Přepočet v místní rovině používá 71 300 a 111 200 metrů na jeden stupeň délky a šířky. Jde o výběr blízkých objektů v mapě. Není z něj odvozena pěší vzdálenost, spojení s břehem ani vhodnost nástupu.
- `plans` obsahuje původní linie 252 objektů protínajících osu řeky, z toho dvě shodné geometrie pro různé režimy mostu. Značka `edge` ukazuje první průsečík s uzavřeným obvodem objektu. Linie nezachycuje bezpečný směr průjezdu. Čas posledního terénního ověření, sjízdnost, přístup, provoz a přenášení nejsou známy.

## Opakování výběru

Pro kontrolu použij Python 3.12, osmium 4.4.0 a shapely 2.2.0. Vlož tři veřejné soubory PBF stejného data do `.local/osm/` pod názvy `karlovarsky.osm.pbf`, `ustecky.osm.pbf` a `oberfranken.osm.pbf`. Pak spusť z kořene projektu `python -X utf8 tools/ohre_osm.py --read`. Příkaz přepíše místní výběr i soubor v této složce. Před novým vydáním zkontroluj vztahy v datech, počty, datum a shodu odkazu na poskytovanou revizi. Pro běžné sestavení stačí již připravený JSON.
