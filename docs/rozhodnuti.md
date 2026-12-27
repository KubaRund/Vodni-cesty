# Vodní cesty · Rozhodnutí pro Android 0.1.0

Výběr funkcí je uzavřený. **F01–F21** vycházejí z přímého výběru, **F22–F32** z pověřeného rozhodnutí týmu. Písmena v každém řádku označují zvolené varianty v pořadí uvedených názvů. Znak + spojuje více variant.

Tabulky vymezují rozsah testovací verze. Pomlčka v posledním sloupci znamená, že ze zvolené varianty nic dalšího neodkládáme. U odložených částí není stanoven termín vydání.

**Pilot zahrnuje Ohři a Vltavu.** Stanice slouží jako orientační body. Aplikace neověřuje přístup k vodě, průjezd překážkou ani sjízdnost. Chybějící údaje označuje jako nedostupné.

## Vzhled a ovládání

| Funkce | Volba | V testovací verzi 0.1.0 | Odloženo |
| --- | --- | --- | --- |
| F01 · Vizuální styl | A+C · Laguna, Noc | Ruční přepínání světlého a tmavého vzhledu. | — |
| F02 · Pohyb v aplikaci | A · Dolní lišta | Čtyři záložky Plán, Mapa, Na vodě a Deník. | — |
| F03 · Úvodní obrazovka | A+B+C · Můj plán, Nejprve voda, Rozcestník | Na úvodní obrazovce lze založit plán, projít etapy, zkontrolovat měření vybrané stanice a použít zkratky. | — |
| F04 · Hlavní ovládání | C · Spodní panel | Podrobnosti a formuláře se otevírají od dolního okraje obrazovky. | — |

## Mapa a podmínky

| Funkce | Volba | V testovací verzi 0.1.0 | Odloženo |
| --- | --- | --- | --- |
| F05 · Mapa a seznam | B · Půl na půl | Mapa s výřezy vodních toků z podkladů ČÚZK a seznam 16 stanic ČHMÚ sdílejí obrazovku. Čísla propojují body se seznamem. Výřezy mají mezery. | — |
| F06 · Filtry míst | A · Rychlé volby | Výběr oblasti (Ohře, jih nebo sever Vltavy) a filtr podle dostupnosti stavu, průtoku či teploty. | — |
| F07 · Detail místa | A+B+C · Stručná karta, Podle témat, Zdroj první | Karta uvádí stanici, řeku a zdroj. Detail odděluje měření, model, použití v plánu a původ dat. | Karty dalších typů míst po ověření podkladů. |
| F08 · Živé podmínky | A+B+C · Měření první, Oddělené řady, Podle stanic | Ruční obnova po stanicích. Stav, průtok a teplota podle dostupnosti. Měření od stáří 90 minut nese upozornění. Detail rozlišuje čas měření, platnost modelu a čas stažení. | Procházení historie časových řad. |

## Vícedenní plán

| Funkce | Volba | V testovací verzi 0.1.0 | Odloženo |
| --- | --- | --- | --- |
| F09 · Založení výletu | B · Dvojice míst | Start a cíl etapy na vybrané řece lze zadat vlastním textem nebo vybrat ze stanic. | — |
| F10 · Úprava etapy | A+B+C · Rozdělit, Přesunout, Zkrátit | Rozdělení etapy, změna pořadí etap a zkrácení změnou cíle. Poslední změnu lze vrátit. | — |
| F11 · Čas a zázemí | B · Zastávky | Vlastní seznam zastávek v pořadí plavby. Provoz služeb, otevírací dobu kempů ani konkrétní dopravní spoje aplikace nepotvrzuje. | Ověřené údaje o zázemí u zastávek. |
| F12 · Před odjezdem | A+B+C · Seznam úkolů, Denní přehled, Výpis pro skupinu | Jednoduchý kontrolní seznam a přehled etap. | Samostatný rozpis podle dní a výpis plánu pro skupinu. |

## Na vodě

| Funkce | Volba | V testovací verzi 0.1.0 | Odloženo |
| --- | --- | --- | --- |
| F13 · Na vodě | A · Příští bod | Časomíra a ruční přechod na další bod plánu. Bez ověřené trasy zůstává zbývající vzdálenost nedostupná. | Automatický postup po trase a výpočet zbývající délky po řece. |
| F14 · Upozornění | A+B+C · Pruh v aplikaci, Vibrace a text, Zvuk a text | Textové zprávy o událostech v aplikaci s volitelnou vibrací a zvukem. | Upozornění podle polohy vůči bodům trasy. |
| F15 · Ochrana před dotykem | A+B+C · Velké cíle, Podržení, Zámek úprav | Velká tlačítka a ruční zámek úprav. Čtení i ukončení časomíry zůstávají dostupné při zamčení. | Ovládání podržením. |
| F16 · Bez připojení | A+B+C · Jen plán, Podle etap, Po vrstvách | Plán a mapové výřezy jsou v telefonu. Měření lze stáhnout jednotlivě nebo pro všechny pilotní stanice. Bez sítě lze číst jen úspěšně uložené hodnoty včetně jejich stáří. | Výběr obsahu ke stažení podle etap a vrstev. |

## Deník a profil

| Funkce | Volba | V testovací verzi 0.1.0 | Odloženo |
| --- | --- | --- | --- |
| F17 · Deník po plavbě | C · Souhrny | Místní deník se souhrnem potvrzených plaveb a kartami zápisů. Plán ani spuštění časomíry samo o sobě zápis nevytvoří. | — |
| F18 · Statistiky | A · Podle období | Tento měsíc, letos nebo vše. Celkový čas, doba pohybu a odhad délky se zadávají a sčítají zvlášť. Zápis bez délky zvýší jen počet plaveb a případné vyplněné časy. | Měřená délka. Plánované kilometry ani ruční odhad ji nenahrazují. |
| F19 · Profil a soukromí | B · Moje karta | Nepovinná místní přezdívka a zkratky k zápisům, výpisu a koši. Bez účtu a veřejného profilu. | — |
| F20 · Export zápisů | C · Vlastní balíček | Výpis JSON za zvolené období s výběrem polí a náhledem před uložením. Přezdívka, původní plán, popis odchylek a koš zůstávají mimo výpis. | Přesná stopa a přílohy pouze po samostatném výslovném výběru. |

## Správa dat

| Funkce | Volba | V testovací verzi 0.1.0 | Odloženo |
| --- | --- | --- | --- |
| F21 · Fronta správce | C · Podle zdroje | Místní přehled zdrojů, stavu dat a obnovy. Import měření je omezen na předem určené stanice ČHMÚ. | Sdílená fronta úkolů správce. |
| F22 · Přiřazení profilu | A+B+C · Dvojí výběr, Porovnání, Fronta rozporů | Pevný seznam váže stanici k řece. Při obnově se kontroluje identifikátor ve staženém souboru. Shoda názvu nestačí. | Ruční párování, porovnání kandidátů a řešení rozporů ve frontě. |
| F23 · Kvalita podkladů | A+B+C · Kontrolní seznam, Podle překážky, Náhled dopadu | Kontrola jednotek, času a rozporných hodnot. U měření se zobrazuje i informace o možném ovlivnění. | Kontrolní seznam správce, prověření jednotlivých překážek a náhled dopadu změn. |
| F24 · Vydání a opravy | A+B+C · Předání ke kontrole, Balík změn, Historie verzí | Telefon před nahrazením místního měření kontroluje příchozí údaje. V aplikaci nelze vydat veřejnou opravu. | Předávání ke kontrole, vydávání balíků změn a historie verzí s možností návratu. |

## Poloha a ukládání

| Funkce | Volba | V testovací verzi 0.1.0 | Odloženo |
| --- | --- | --- | --- |
| F25 · Přístup k poloze | A+B+C · Bez GPS, Při zobrazení, Po dobu plavby | Aplikaci lze používat bez GPS. Volitelná kontrola přesnosti GPS vyžaduje souhlas a funguje jen na záložce Na vodě při běžící časomíře v popředí. Po ztrátě platné polohy přesnost zmizí. Souřadnice se nezobrazují. | Samostatný režim přístupu po celou plavbu, vždy se souhlasem. |
| F26 · Ukládání průběhu | A+B+C · Pouze zápis, Jen součty, Výslovná stopa | Ve výchozím stavu stačí zápis. Časy a odhad délky jsou volitelné. Poloha se neukládá. | Automatické součty z pohybu a záznam přesné stopy jen po výslovném zapnutí. Import GPX není součástí pilotu. |
| F27 · Z plánu do deníku | B+C · Po etapách, Jen rozdíly | Uživatel vybere etapu, porovná původní plán se skutečností, popíše změny a potvrdí průběh. Původní plán zůstane zachován. | Samostatné zobrazení pouze odlišných polí. |
| F28 · Oprava a mazání | A+B+C · Po částech, Celý zápis, Podle období | Jednotlivá pole lze opravit. Před přesunem celého zápisu do koše se zobrazí dopad na souhrny a žádost o potvrzení. Zápis lze obnovit. | Obnova dřívějších hodnot jednotlivých polí a hromadné mazání za období s náhledem, potvrzením a obnovou. |

## Další možnosti

| Funkce | Volba | V testovací verzi 0.1.0 | Odloženo |
| --- | --- | --- | --- |
| F29 · Výbava a příprava | A+B+C · Jeden seznam, Podle zavazadla, Podle rolí | Jeden kontrolní seznam společný s přípravou před odjezdem. | Rozdělení výbavy podle zavazadel a rolí. |
| F30 · Rychlá poznámka | A+B+C · Jeden řádek, K bodu plánu, Podle štítku | Textová poznámka v zápisu deníku. | Rychlé zadání jedním řádkem, vazba na konkrétní bod a štítky. |
| F31 · Čitelnost a dosah | A+B+C · Větší text, Ovládání u palce, Text a symbol | Zvýrazněné hlavní hodnoty, ovládání u dolního okraje a textové popisky u symbolů. | Samostatná volba většího textu. |
| F32 · Podnět k opravě | A+B+C · Z karty místa, Přímo u údaje, Koncept bez sítě | Na kartě stanice lze zkontrolovat původ údaje. Aplikace podněty nepřijímá ani nezveřejňuje. | Podnět z karty nebo u jednotlivého údaje, místní koncept bez sítě a předání ke kontrole. |

Další souvislosti popisují [zásady práce s nejistotou](zasady.md) a [podklady k hydrologii](hydrologie.md).
