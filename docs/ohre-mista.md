# Ohře · služby na břehu a omezení

Ke dni 27. prosince 2026 jsme sestavili 69 jednotlivých karet služeb a upozornění pro českou část Ohře. Karty odkazují na 51 různých zdrojových stránek na 34 hostitelích. **Počet karet neznamená počet různých areálů.** Například tábořiště, jeho občerstvení a místo pro výstup mohou sdílet areál, jejich podmínky se ale liší. Údaje slouží k přípravě a individuálnímu ověření. Německý úsek, hydrologie, vodní díla a samostatné mapové vrstvy se do těchto počtů nezahrnují.

| Karty | Počet |
| --- | ---: |
| Tábořiště a kempy | 15 |
| Občerstvení | 16 |
| Zásobování | 11 |
| Nástupy a výstupy popsané provozovatelem | 5 a 3 |
| Přístupy, pěší cesty a veřejná mola | 4 |
| Doprava | 3 |
| Omezení a upozornění | 3 a 2 |
| Další místa a provozovny | 5 a 2 |

## Průvodce a podmínky použití

| Zdroj | Způsob použití | Co chybí a proč |
| --- | --- | --- |
| [Vodácká navigace](https://www.vodackanavigace.cz/ohre-vodacky-pruvodce) | Kontrola očekávaných témat a odkaz. [Podmínky](https://www.vodackanavigace.cz/podminky.aspx) upozorňují na nejistotu údajů. [Možnosti propojení](https://www.vodackanavigace.cz/propojeniWeb) popisují odkazy a vkládání interaktivního obsahu na web. | Pro zabalení databáze kilometráže, nákresů a fotografií do offline aplikace jsme nedoložili oprávnění. Obsah jsme nepřevzali. |
| [Raft.cz](https://www.raft.cz/CECHY/ohre.aspx) | Porovnání rozsahu průvodce, odkaz. | [Pravidla autorských práv](https://www.raft.cz/obecne.aspx) výslovně omezují další publikování i ukládání obsahu do databází. Souhlas pro aplikaci nemáme. |
| [Dronte, přehled řeky](https://www.dronte.cz/cs/rivers/72-ohre) | Vlastní stručná sdělení o jednotlivých službách doložených přímo provozovatelem, např. [výstup v Kynšperku](https://ohre.dronte.cz/cs/vylet-trsnice-kynsperk) a [tábořiště v Sokolově](https://www.dronte.cz/cs/5-taboriste-sokolov). | Nedoložili jsme licenci k převzetí celého průvodce, itinerářů, ceníků či map. Objednatelnost lodi nedokládá zimní provoz kempu. |
| Další provozovatelé a obce | Výběr jednotlivých faktů z vlastních prezentací, případně městských a regionálních zdrojů. Každá karta má svoji zdrojovou adresu a datum kontroly. | Nesdílíme fotografie, kresby, texty stránek ani jejich databáze. Provozní doby, průchodnost břehu, rezervace a aktuální dostupnost jsou neověřené. |
| [ČÚZK · INSPIRE Adresy (AD)](https://atom.cuzk.cz/api/responses/CZ-00025712-CUZK_AD.jsonld) | Český úřad zeměměřický a katastrální, 2026, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Výběr adresních bodů, dohledání identifikátoru, výstup WGS84. Licence u distribucí ATOM i WFS byla uvedena pro dílo, databázi jako dílo i zvláštní práva pořizovatele. | Bod adresy neříká, kde je vchod, molo nebo přístup k vodě. Licence adresních bodů se nevztahuje na obsah webů obchodníků. |

## Poloha a říční kilometr

- **6 bodů** pochází z GPS údajů, které provozovatelé uvádějí u vlastních provozoven. U tří [základen Rafting Putzer](https://ohre.putzer.cz/kontakt), [areálu Na Špici](https://radosovbeach.cz/) a [tábořiště Velichov](https://www.taboristevelichov.cz/mapa.html) jsme převedli stupně, minuty a vteřiny na desetinné stupně. [Hubertus](https://www.taboristehubertus.cz/) uvádí přímo desetinné souřadnice. Přesnost v metrech není doložená.
- **14 dalších bodů** má původ v [adresních datech ČÚZK](https://atom.cuzk.gov.cz/AD/AD.xml). V souboru obce jsme porovnali část obce nebo ulici, číslo popisné, případné číslo orientační a typ čísla. Identifikátor následně prošel [WFS ČÚZK](https://services.cuzk.gov.cz/wfs/inspire-AD-wfs.asp?service=WFS&request=GetCapabilities) s požadavkem na EPSG 4326. Přejímáme zeměpisnou šířku a délku přímo z bodu ve vráceném objektu. Každá karta nese identifikátor ve tvaru AD.číslo. [Příklad dotazu na veřejný adresní bod](https://services.cuzk.gov.cz/wfs/inspire-AD-wfs.asp?service=WFS&VERSION=2.0.0&request=GetFeature&storedQuery_id=urn:ogc:def:query:OGC-WFS::GetFeatureById&Id=AD.20740484&srsName=urn:ogc:def:crs:EPSG::4326)
- **49 karet bez potvrzené polohy** patří jen do výpisu úseku. Bod jsme nedopočítávali z názvu, přiřazení k úseku, blízké obce, jiného místa v areálu ani ze vzdálenosti po řece. Poloha prodejny může ležet dál od vody.
- **6 říčních kilometrů uváděných provozovateli** je odlišeno od úřední kilometráže. Jde o Tršnici, Sokolov, Loket, Karlovy Vary u Chebského mostu, Hubertus a Velichov. Karty neuvádějí zbývající délku plavby. U zbývajících 63 karet máme kilometráž nedostupnou.

## Rozložení karet

| Český úsek | Karet | S bodem | Příklad a hranice použitelnosti |
| --- | ---: | ---: | --- |
| 03 · Hranice–Cheb | 3 | 0 | [Povodí Ohře](https://povodiohre.cz/v-zatopovem-uzemi-vodni-nadrze-skalka-a-jesenice-jsme-instalovali-informacni-cedule/d-11719) rozlišuje zákaz stanování, ohně a vjezdu na svých pozemcích u Skalky od obecného užívání hladiny. [Cheb](https://tic.cheb.cz/co-delat-v-chebu/sportoviste-a-koupani/koupani/) upozorňuje na sezónní sinice. Údaje o dnešní kvalitě vody chybějí. |
| 04 · Cheb–Kynšperk | 5 | 2 | [Nástup v Tršnici](https://ohre.dronte.cz/cs/vylet-trsnice-kynsperk) je popsaný pro klienty půjčovny. Provozovna, nástup a přístup autem jsou tři různé informace. |
| 05 · Kynšperk–Sokolov | 6 | 1 | [Kynšperk](https://ohre.dronte.cz/cs/kynsperk) má doložené výchozí zázemí. Veřejný přístup k přesnému místu nástupu není potvrzen. |
| 06 · Sokolov–Loket | 6 | 1 | [Obec Královské Poříčí](https://www.kralovske-porici.cz/clanek/367-vodacke-taboriste-kemp-baron/) uvádí sezónní zázemí Baron. Provoz konkrétní den se neověřoval. |
| 07 · Loket–Karlovy Vary | 7 | 2 | [AOPK ČR](https://slavkovskyles.aopk.gov.cz/-/pri-stavbe-nove-lavky-pres-ohri-bude-omezeny-vstup-do-narodni-prirodni-pamatky-svatosske-skaly?redirect=%2Faktuality-detail) popsala červencové omezení pěšího přístupu u Svatošských skal kvůli stavbě v létě a na podzim 2026. Další trvání není potvrzené. |
| 08 · Karlovy Vary–Kyselka | 11 | 4 | [Hubertus](https://www.taboristehubertus.cz/jak-se-k-nam-dostanete/) uvádí zákaz vjezdu do areálu. Zastávka na opačném břehu nedokládá pěší propojení. [Dubina 67](https://www.coopclub.cz/prodejny/jednota-kyselka-dubina-67/) má poštovní označení Kyselka, adresní místo patří pod obec Šemnice. |
| 09 · Kyselka–Stráž nad Ohří | 7 | 3 | [HZS ČR](https://hzscr.gov.cz/hasicien/photoDetail.aspx?docType=I40&docid=21761907) popisuje dřívější vážné nebezpečí na jezu Radošov. [Velichov](https://www.taboristevelichov.cz/) uvádí výstupní molo, jeho vlastní poloha a stav nejsou doložené. |
| 10 · Stráž nad Ohří–Klášterec nad Ohří | 3 | 0 | [U Včelky](https://www.taboristeuvcelky.cz/) v Okounově leží v okolí Perštejna. Zázemí pro stany nedokládá přesné místo přistání. |
| 11 · Klášterec nad Ohří–Kadaň | 2 | 1 | [Autokemp U Jezu](https://www.krusnehory.cz/cs/sluzby/ubytovani/autokemp-u-jezu-434.html) má doloženou adresu. Pro [obchod na Chomutovské 210](https://www.itesco.cz/prodejny/kl%C3%A1%C5%A1terec-nad-oh%C5%99%C3%AD/chomutovsk%C3%A1-210) jsme ve městě našli dvě odpovídající čísla popisná v různých částech obce. Souřadnice vynecháváme. |
| 12 · Kadaň–Žatec | 4 | 1 | [Půjčovna na nábřeží v Kadani](https://kadan.eu/aktivity/pujcovna-lodicek/) má uvedené občerstvení. [Vikletice](https://www.nechranice.cz/) mají zázemí u nádrže. Dostupnost vlastním plavidlem chybí. |
| 13 · Žatec–Louny | 4 | 0 | [Žatec](https://www.mesto-zatec.cz/mesto/aktualne/rekonstrukce-sportovniho-arealu-lodenice-u-reky-ohre-4789cs.html?lang=cs&mapa-webu=1) uvádí záměr rekonstrukce loděnice. Adresa [Kadaňská 3034](https://prodejny.kaufland.cz/aktualne/servis/prodejna/zatec-3510.html) neměla potvrzenou shodu s bodem ČÚZK. [Registr AOPK](https://drusop.aopk.gov.cz/ost/chrobjekty/evl/brow.php?ID=11803&SHOW_ONE=1) eviduje překryv přírodní památky Březno u Postoloprt s lokalitou Ohře. |
| 14 · Louny–Libochovice | 2 | 1 | [Městský zpravodaj Loun](https://www.louny.eu/files/80-.pdf#page=3) dokládá instalaci odpočinkového mola v Masarykových sadech. Využití pro spouštění lodí není doložené. |
| 15 · Libochovice–Budyně nad Ohří | 2 | 2 | [NPÚ](https://www.zamek-libochovice.cz/cs) uvádí zámek u levého břehu. U restaurace Černý Orel se shodují [dvě](https://kamjitjist.cz/restaurant/2413-restaurace-erny-orel-libochovice) [evidence](https://www.firmy.cz/detail/13059230-restaurace-cerny-orel-libochovice-libochovice.html). Provoz zůstává neověřený. |
| 16 · Budyně nad Ohří–Litoměřice | 7 | 2 | [AOPK ČR](https://portal.nature.cz/w/uzemi-3150) dokládá rezervaci Pístecký les. [Kemp Brozany](https://www.kempbrozany.cz/Kontakty.html) oznámil uzavření od října 2026 a uvádí číslo 355, [regionální portál](https://www.branadocech.cz/cs/article/brozany-nad-ohri-kemp-brozany/1138/8/0) číslo 372. Polohu vynecháváme. [T93](https://www.litomerice.cz/aktuality-infocentrum/lodni-linka-mezi-litomericemi-a-terezinem-vyplouva-se-zacatkem-kvetna) je sezónní nabídka bez ověřeného spoje. |

## Co zůstává neověřené

Poloha úředně evidované adresy nepotvrzuje pěší průchod, možnost využití soukromého areálu ani dostupnost zboží. Údaj o výstupu pro klienty půjčovny nepřevádíme na veřejné oprávnění přistát. Chráněná lokalita sama o sobě neurčuje pravidla plavby na celém úseku. Chybí aktuálně doložené cesty přenášení a spolehlivě ověřený souvislý soupis nástupů, výstupů a provozoven. Žádná karta netvrdí, že určitý úsek je sjízdný.
