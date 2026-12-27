# Ohře · česká osa toku, místa a půdorysy

**K 27. prosinci 2026 jsme z dat ČÚZK vybrali 452 povrchových linií Ohře a 239 míst s půdorysem.** Výběr pokrývá území od státní hranice po ústí do Labe. V ose zůstávají čtyři mezery. Počty na této stránce platí jen pro uvedený zdroj. Německý úsek, jiné vrstvy, aktuální provoz a ověření v terénu do nich nevstupují.

## Jak číst mapu

- Čára toku představuje evidovanou osu. Pro mapu jsme každou povrchovou linii zjednodušili zvlášť. Z 5 624 vrcholů zůstalo 4 563. Původních 320 linií Vltavy je beze změny.
- V místním půdorysu jsou původní úsečky ze zdroje, bez zjednodušení. Zvýrazněný prvek může být i osa přítoku, odbočky nebo Labe. U mostů a hrází jde o linii prvku. Skutečná šířka tělesa, výška pod mostem, poloha pilířů či vhodný průjezd se z ní určit nedají.
- Okolní obrysy jsou převzaté hranice vody a souše v okolí, včetně sousedních vodních ploch. Zdroj u nich neudává současnou polohu hladiny. U uzlu Lužického potoka v prostoru nádrže chybí obrys v rozsahu výřezu. Zbylých 238 půdorysů obsahuje i tyto obrysy.
- Žádný bod této vrstvy nepotvrzuje přístup k vodě, sjízdnost, přenášení ani provoz zařízení. Objekty ČÚZK zde nemají doloženou říční kilometráž. Zůstává prázdná. Z délky linie ani z pořadí bodů ji neodvozujeme.

## Co představuje 239 míst

| Druh | Počet | Pravidlo výběru |
| --- | ---: | --- |
| Mostní linie | 108 | Průsečík mostu nebo lávky s osou Ohře. Vlastní jméno má 12 linií. Souběžné konstrukce téhož mostu mohou tvořit dva prvky. |
| Hráz nebo jez bez rozlišení | 36 | Geometrické křížení společné třídy `DamOrWeir` s povrchovou osou. Zdroj v této třídě nerozlišuje obě možnosti samostatným atributem. |
| Přímo pojmenované jezy | 2 | Označení jez je součástí jména objektu, u Ottova a Tuhnického jezu. |
| Pojmenované hráze | 3 | Skalka, Kadaňský stupeň a Nechranice. Značka leží v původním vrcholu linie objektu u mezery v ose. |
| Brody | 3 | Průsečík objektu `Ford` s osou. Přístup ani možnost přechodu nejsou ověřeny. |
| Napojení pojmenovaných toků | 81 | Osa pojmenovaného toku nebo ramene končí přesně ve společném uzlu s Ohří. |
| Odbočení | 5 | Osa pojmenované větve začíná ve společném uzlu. Směr aktuálního proudění neznáme. |
| Ústí do Labe | 1 | Koncový uzel Ohře je současně koncem a začátkem dvou navazujících linií Labe. |

Jednotkou počtu je objekt nebo kontakt s osou. Součet neudává počet samostatných staveb v terénu. Například u Pražského mostu se s Ohří kříží dvě různé linie stejného jména. Krátké kódy u nepojmenovaných prvků vznikají v aplikaci z identifikátoru ČÚZK. Nejsou to oficiální názvy. Nezahrnujeme okolní objekty jen na základě blízkosti. Mimo výběr tak mohou zůstat objekty na vedlejších ramenech, bodové značky či díla, která nedosahují až k ose.

## Přehled po úsecích

Hranice skupin jsme pro snazší orientaci položili do skutečných uzlů osy u uvedených měst. Vymezují skupiny v průvodci. Nevyjadřují hranice obcí, vodácká nástupiště ani doporučené etapy. Každé místo v tabulce má vlastní půdorys.

| Úsek | Povrchové linie | Mezery | Místa |
| --- | ---: | ---: | ---: |
| 03 · státní hranice – Cheb | 28 | 1 | 9 |
| 04 · Cheb – Kynšperk nad Ohří | 72 | 0 | 31 |
| 05 · Kynšperk nad Ohří – Sokolov | 35 | 0 | 16 |
| 06 · Sokolov – Loket | 20 | 0 | 17 |
| 07 · Loket – Karlovy Vary | 27 | 0 | 14 |
| 08 · Karlovy Vary – Kyselka | 30 | 0 | 25 |
| 09 · Kyselka – Stráž nad Ohří | 47 | 0 | 18 |
| 10 · Stráž nad Ohří – Klášterec nad Ohří | 30 | 0 | 11 |
| 11 · Klášterec nad Ohří – Kadaň | 18 | 0 | 9 |
| 12 · Kadaň – Žatec | 30 | 3 | 13 |
| 13 · Žatec – Louny | 33 | 0 | 21 |
| 14 · Louny – Libochovice | 39 | 0 | 28 |
| 15 · Libochovice – Budyně nad Ohří | 7 | 0 | 6 |
| 16 · Budyně nad Ohří – Litoměřice | 36 | 0 | 21 |
| **Celkem** | **452** | **4** | **239** |

## Zdroj, oprávnění a úpravy

Český úřad zeměměřický a katastrální (ČÚZK), 2026. Použili jsme [INSPIRE Vodstvo – Fyzické vody, HY_P](https://atom.cuzk.cz/api/responses/CZ-00025712-CUZK_HY-P.jsonld) odvozené ze ZABAGED®. Katalog u konkrétní [distribuce WFS HY_P](https://geoportal.cuzk.gov.cz/geoserver/hy-p/wfs?service=wfs&request=getcapabilities) uvádí [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) pro autorské dílo, databázi jako dílo i zvláštní práva pořizovatele. Datum v záznamech odpovídá datu odpovědi služby. Jednotlivé objekty mohly být zaměřeny dříve.

Vodní cesty provedly územní a atributový výběr, převod GML do JSON, přeuspořádání souřadnic do pořadí zeměpisná délka a šířka, odstranění opakovaných objektů, topologickou kontrolu a rozdělení do úseků, výpočet průsečíků a přípravu výřezů. Souřadnice jsou ve WGS 84. Počet desetinných míst ani výpočet průsečíku nedokládají geodetickou přesnost. Původní jména, pokud jsou dostupná, se vztahují k objektům zdroje. Vysvětlující poznámky, rozdělení do úseků a kódy výběru jsme doplnili sami.

## Kontrola a obnova

Z kořene repozitáře spusť následující příkazy. První zajistí podklad Vltavy podle [postupu pro pilot](geometrie.md). Další dvě operace ověří výpočet a sestaví rozšíření.

```sh
python -X utf8 tools/geometry.py
python -X utf8 -m unittest discover -s tests -p test_ohre_geo.py
python -X utf8 tools/ohre_geo.py
```

- Nástroj po ověření licence používá 18 výřezů u každé z vrstev Watercourse, Crossing a LandWaterBoundary. Pro DamOrWeir, Ford, Lock a Falls používá po šesti širších výřezech. Každá odpověď má limit tisíc prvků. Neúplný výřez zastaví sestavení. Při stejném identifikátoru a rozdílném obsahu je nutné znovu prověřit zdroj.
- Na osu vybíráme jen linie se jménem Ohře. Všechny její segmenty musejí být po celé své délce uvnitř obou soustav výřezů. Všech 456 objektů se v datech přesně napojilo koncovými body bez větvení. Čtyři podzemní prvky s neznámým vymezením se vynechávají v mapě i v půdorysech. Jde o Skalku, Kadaň a dvě místa v okolí Nechranic. Zůstává pět oddělených částí. Přímé spojnice mezi nimi nevytváříme.
- U tří pojmenovaných hrází vybíráme vrchol linie objektu nejblíže začátku příslušné mezery v ose. Přesná poloha podzemního vedení se nezobrazuje. U jiných příčných objektů musí výpočet najít právě jeden průsečík s povrchovou osou. Blízké části téhož jména u hrází a jezů se kreslí odděleně.
- Půdorysy vybírají původní úsečky v okolí bodu, přibližně 220 m na každou stranu v místním přepočtu. Úsečky zasahující do výřezu svým ohraničením mohou pokračovat za něj. Vlastní linie stavby může být podstatně delší. U všech 239 výřezů jsme zkontrolovali, že každá úsečka pochází beze změny ze zdroje. Každý bod leží na zvýrazněném prvku. U 236 bodů se současně shoduje s polohou na povrchové ose. Výjimkou jsou tři výše uvedené hráze.
- Při změně posloupnosti identifikátorů hlavní osy je nutné znovu ověřit začátky skupin v `CUTS` a aktualizovat kontrolní otisk `GRAPH`. Příkaz s přepínačem `--reuse` zpracuje již uložené odpovědi WFS bez sítě.

Výsledky zůstávají ve složce `.local`. Soubor `geometry2.json` obsahuje souběžně původní Vltavu a rozšířenou Ohři. Soubor `ohre-geo.json` nese místa s původem, `ohre-plans.json` obsahuje půdorysy dle identifikátoru místa a `ohre-sections.json` uvádí indexy řezů a mezery. Původní podklad `geometry.json` se při spuštění samotného rozšíření nemění.
