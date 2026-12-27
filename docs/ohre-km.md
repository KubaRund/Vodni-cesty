# Ohře · evidence překážek a měřicích profilů

Kontrola zdrojů proběhla 27. prosince 2026. Tato část podkladů zahrnuje **130 českých záznamů** s vlastní polohou. Jde o výběr pro hlavní tok Ohře v ČR. Německý tok Eger, turistické služby, dopravní spoje a jiné mapové vrstvy se do těchto počtů nezapočítávají.

**Z evidence nelze určit sjízdnost, možnost podjezdu nebo přenášení, stav propusti či právo vstoupit na břeh.** V pasportu mohou chybět objekty a po mapování se stav mohl změnit. Prázdné místo v seznamu neznamená úsek bez překážek.

## Rozsah a mezery

| Zdroj | Počet | Co údaj znamená |
| --- | ---: | --- |
| [Pasport AOPK, vrstva 135](https://data.aopk.gov.cz/ds/135) | 117 | Celý výběr z této vrstvy s IDVT 10100004 a názvem Ohře. Z něj 101 záznamů pochází z projektu AOPK a 16 z pasportizace správcem Povodí Ohře. |
| [Starší mapování AOPK](https://data.aopk.gov.cz/sds/8) | 6 | Archivní místa z let 2016–2017. Dva jezy, jeden stupeň a tři skluzy. Bez potvrzení současné existence. |
| [ČHMÚ, meta3](https://opendata.chmi.cz/hydrology/now/metadata/meta3.json) | 7 | Sedm profilů na Ohři. Šest lze propojit s hydrologií aplikace, Terezín je zde pouze odkaz na profil. |

Vrstva 135 obsahuje **69 mostů, 35 objektů v souhrnné třídě stupeň nebo jez, 7 nízkých stupňů nebo prahů, 3 hráze a 3 skluzy**. V aplikaci je prvních 35 a dalších 7 bodů pod společným filtrem. Počet skutečných jezů ze souhrnné třídy nelze přesně rozlišit. Zdrojem jednotlivých dat mapování je pole `DATUM`. U tří hrází toto pole chybí. Aktualizace celé vrstvy z 25. února 2026 není datem kontroly konkrétní překážky.

Především pod Nechranicemi tato vrstva nemá žádné mosty. Pro jejich hledání je nutné použít další zdroje. Celý import jednoho pasportu nezaručuje úplnost objektů na řece.

Rozpis zachycuje původní přiřazení zdrojových bodů před propojením s geometrií ČÚZK. U pěti bodů se po propojení změnil úsek. [Výsledný přehled APK](ohre.md) počítá již propojené karty.

| Úsek pro procházení | Mosty | Jezy, stupně a prahy | Hráze | Skluzy | Archiv | Vodoměry |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 03 · hranice–Cheb | 1 | 1 | 1 | 0 | 0 | 0 |
| 04 · Cheb–Kynšperk | 12 | 5 | 0 | 1 | 1 | 1 |
| 05 · Kynšperk–Sokolov | 8 | 3 | 0 | 0 | 2 | 1 |
| 06 · Sokolov–Loket | 11 | 1 | 0 | 0 | 0 | 0 |
| 07 · Loket–Karlovy Vary | 8 | 2 | 0 | 0 | 1 | 0 |
| 08 · Karlovy Vary–Kyselka | 14 | 5 | 0 | 1 | 0 | 1 |
| 09 · Kyselka–Stráž nad Ohří | 8 | 4 | 0 | 0 | 0 | 0 |
| 10 · Stráž nad Ohří–Klášterec | 3 | 1 | 0 | 1 | 0 | 0 |
| 11 · Klášterec–Kadaň | 2 | 1 | 0 | 0 | 1 | 0 |
| 12 · Kadaň–Žatec | 2 | 5 | 2 | 0 | 1 | 1 |
| 13 · Žatec–Louny | 0 | 4 | 0 | 0 | 0 | 1 |
| 14 · Louny–Libochovice | 0 | 5 | 0 | 0 | 0 | 1 |
| 15 · Libochovice–Budyně | 0 | 1 | 0 | 0 | 0 | 0 |
| 16 · Budyně–Litoměřice | 0 | 4 | 0 | 0 | 0 | 1 |

Úseky jsou redakční skupiny pro vyhledávání. V témže městě může být více bodů. Názvy typu „Most · Cheb“ odkazují na katastr bodu, nikoli na oficiální jméno stavby. V záznamech se shodným názvem rozlišuje objekty zdrojový kilometr. Hráz Skalka a vodoměr VD Skalka jsou dvě různá místa.

## Kilometráž se liší podle evidence

U 128 záznamů je dostupný zdrojový kilometr. U vodoměrů Kadaň a Terezín ČHMÚ pole `RICKM` nevyplnil. Vložení bodů na mapu vychází přímo ze souřadnic. Není provedeno dopočítávání kilometráže, převod mezi evidencemi ani výpočet zbývající délky plavby.

| Vodní dílo | Pasport AOPK, RICNI_KM | Karta správce Povodí Ohře, ř. km |
| --- | ---: | ---: |
| Skalka | 237,453 | [242,410](https://www.povodiohre.cz/vodni-dilo-skalka/d-2615) |
| Kadaň | 122,540 | [126,0](https://www.povodiohre.cz/vodni-dilo-kadan/d-2600) |
| Nechranice | 104,431 | [103,44](https://www.povodiohre.cz/vodni-dilo-nechranice/d-2598) |

Rozdíly nemají jednotný posun. Na každé z těchto karet v aplikaci je hlavní číslo z pasportu a samostatná poznámka s údajem správce. Tři jednotlivé faktické údaje a názvy jsme porovnali s veřejně indexovanými kartami správce. Přímý automatický přístup při kontrole odkazů vracel HTTP 403. Texty, fotografie, nákresy ani databáze správce jsme nestahovali do balíčku.

Přesné zdroje kilometráže jsou `RICNI_KM` v pasportu 135, `RICNI_KM` v samostatných historických vrstvách a `RICKM` v meta3. Ani jedna z těchto řad nepokrývá každý kilometr toku. [DIBAVOD A12](https://www.dibavod.cz/index.php?id=27&id_dib=12) uvádí odvození z osy toku v roce 2005. Pro tuto distribuci jsme neověřili otevřenou licenci k převzetí. Vrstva se do balíčku nenačítá.

## Zdroje, oprávnění a úpravy

- **(c) AOPK ČR** · [Pasportizace vodních toků](https://data.aopk.gov.cz/sds/21), [vrstva 135](https://data.aopk.gov.cz/ds/135) a [databáze migračních bariér](https://data.aopk.gov.cz/sds/8). Licence příslušných vrstev [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Filtrování toku, zaokrouhlení souřadnic na šest desetinných míst, seskupení typů, vlastní texty a propojení s katastry. Vrstvu 135 jsme načetli podle definice `.prj` přímo ve WGS 84. Archivní vrstvy poskytují souřadnice v atributech `WGS_X` a `WGS_Y`. Počet desetinných míst neurčuje přesnost měření.
- **(c) AOPK ČR, 2017** · ze starších údajů jsme samostatně vybrali [jezy](https://data.aopk.gov.cz/ds/117) 9406 a 7553, [stupeň](https://data.aopk.gov.cz/ds/119) 8141 a [skluzy](https://data.aopk.gov.cz/ds/121) 7052, 7046 a 7048. Jsou oddělené od nového pasportu a počítají se pouze do archivu. Další starší body jsme nepřidali jako nové překážky kvůli možné duplicitě nebo nejasné identifikaci.
- **(c) AOPK ČR, 2017** · [malé vodní elektrárny](https://data.aopk.gov.cz/ds/128). V 22 případech z 23 existoval jediný nemostní bod nového pasportu v okolí do 40 metrů. V detailu je k němu uvedena poznámka s číslem archivního záznamu. Jde o blízkost dvou měření, bez závěru o totožnosti, provozu, přístupu nebo vodácké průjezdnosti. Bod 4 zůstal bez přiřazení. Tyto poznámky nezvyšují počet míst.
- **ČÚZK, 2026** · [RÚIAN, data pro stát ve formátu SHP](https://atom.cuzk.gov.cz/api/responses/CZ-00025712-CUZK_RUIAN-STATY-SHP.jsonld), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Bod z AOPK byl pouze pro vyhledání katastru transformován do S-JTSK (EPSG:5514) a přiřazen podle polygonu katastrálního území. Obec se připojuje podle kódu. Hranice mohou procházet tokem. Pojmenování katastru neidentifikuje přístupový břeh ani zastávku.
- **ČHMÚ** · [otevřená data](https://www.chmi.cz/o-chmu/produkty-a-sluzby/data-a-vyhodnoceni), [metadata profilů](https://opendata.chmi.cz/hydrology/now/metadata/meta3.json), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Filtrování podle řeky a identifikátoru, přímé použití GEOGR1 a GEOGR2, odkaz na HPPS a propojení aktivních stanic přes úplné ID. [Další podrobnosti](hydrologie.md).

## Opakování kontroly uložených podkladů

Nástroj [ohre_water.py](../tools/ohre_water.py) čte pouze místní soubory v `.local`. Pro kontrolu jsme používali Python 3.12 s pyshp 3.2.0 a pyproj 3.8.0. Zdrojové soubory, knihovny ani vygenerovaný balíček nejsou nutnou součástí veřejného repozitáře.

1. Z výše uvedených licenčních stránek AOPK stáhni původní archivy SHP pro čísla 135, 117, 119, 121 a 128. Ulož každý jako `.local/ohre-water-ČÍSLO.zip`.
2. [ČÚZK, archiv RÚIAN pro stát v S-JTSK](https://services.cuzk.gov.cz/shp/stat/epsg-5514/1.zip) ulož jako `.local/ohre-water-ruian.zip`. Čtou se jen vrstvy OBCE_P a KATUZE_P.
3. Připrav katalog stanic podle [návodu pro hydrologii](hydrologie.md). Z kořene repozitáře sestav lokální výběr meta3 a spusť kontrolu.

```sh
python -X utf8 -c "from tools.hydrology import metadata, OUTPUT, json; rows = [r for r in metadata('meta3') if r['STREAM_NAME']=='Ohře']; (OUTPUT/'ohre-water-meta3.json').write_text(json.dumps(rows,ensure_ascii=False),encoding='utf-8')"
python -X utf8 tools/ohre_water.py
```

Výstupem je `.local/ohre-water.json`. Kontrolní otisk se počítá před zápisem s konci řádků LF. Při změně výsledku se předchozí soubor zachová. Nové vydání vyžaduje znovu prověřit podmínky, vazby na katastry, zařazení do úseků, historické výjimky a datum kontroly.
