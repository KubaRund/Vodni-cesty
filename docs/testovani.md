# Ověření pilotu 0.1.0

Testováno 27. prosince 2026 na samostatném emulátoru Androidu 15 (API 35, x86_64). Aplikace se spouštěla z ikony **Vodní cesty**. Osobní data, skutečná poloha ani záznamy z terénu nebyly součástí ověření. Zkušební pořadí stanic sloužilo výhradně k ověření ovládání.

## Automatické kontroly

Prošlo **58 testů JavaScriptu a 7 testů Pythonu**. [Postup spuštění](../README.md#sestavení-testovacího-apk) zahrnuje také samostatnou kontrolu hotového APK. Ta se do 65 testů nepočítá.

| Oblast | Co jsme ověřili |
| --- | --- |
| Měření | Správná řeka a identifikátor, čas UTC a zobrazení v Praze, stáří od 90 minut, neplatná jednotka, konflikt ve stejném čase, nula i malá nenulová hodnota. Oddělené řady modelu. |
| Aktualizace a výpadky | Starší nebo poškozená odpověď nepřepíše novější měření. Chybná kopie jednoho profilu nezablokuje načtení plánu. |
| Mapa | Oddělené linie a oblasti, kontrola souřadnic, vynechání nevhodných prvků a neúplných odpovědí. Filtry nepoužívají model místo měření. |
| Změna řeky | Plán Ohře po výběru stanice na Vltavě zobrazí výzvu k výběru správné stanice. Mapa otevřená z plánu se přepne na Ohři. |
| Plán | Zastávky a jejich pořadí, změna cíle, dělení etap, odstranění a návrat poslední etapy po restartu. Odmítnutý zápis do úložiště nemá vypadat jako úspěch. |
| Ovládání a GPS | Ruční režim bez polohy. Simulace ztráty, nepřesné a staré polohy. Po ztrátě údaje zmizí přesnost. V uloženém stavu nejsou souřadnice. |
| Zázemí a doprava | Na zkušebních vstupech se z otevřené restaurace nevyvozuje provoz zimního kempu a z existence jízdního řádu se nevyvozuje dostupnost spoje. Kontrola přípravy výslovně uvádí nedostupnost obou údajů. V pilotu chybí živá data těchto služeb. |
| Deník | Potvrzení, rozlišení odhadu a měření, čas pohybu nejvýše jako čas celkový, souhrny podle období, náhled před změnou, obnovitelný koš, soukromí výpisu a odmítnuté uložení. |

## Zkouška v Androidu

1. Po instalaci podepsaného APK jsme v aplikaci zvolili **Podklady → Stáhnout všechna měření**. Všech 16 stanic se uložilo. Dříve zabalené výchozí hodnoty se nepočítají jako stažení.
2. Zapnuli jsme režim letadlo, vypnuli Wi-Fi, ukončili proces aplikace a otevřeli ji znovu z ikony. Přehled hlásil 16 z 16 obnovených profilů, bez sítě nebylo možné spustit stahování. Mapa měla 676 místních linií. Kontrolovali jsme oba vzhledy.
3. Na Vltavě v Českém Krumlově se ukázal pouze stav hladiny. Průtok i teplota zůstaly nedostupné. Čas posledního měření se lišil od času stažení.
4. Nezávislý tester založil etapu, přešel ručně na další bod a spustil časomíru. Při zamčení zůstal bod čitelný a nešel změnit. Časomíru šlo zastavit. Samotné zastavení nevytvořilo zápis.
5. Nepotvrzený zápis se neuložil. Potvrzení zvýšilo počet plaveb o jednu. Prázdná délka, pohyb a celkový čas zůstaly nedostupné.

## Meze ověření

- Čas srovnaný s HPPS odpovídal v zimě přepočtu na SEČ v 72 z 72 kontrol. Letní čas pokrývají připravené testovací hodnoty. Živé letní porovnání zbývá. [Metoda ověření](hydrologie.md#časová-kontrola)
- Podpis APK byl ověřen schématy v2 a v3. Soubor získaný zpět z testovací instalace byl bajt po bajtu shodný s výsledným souborem. Testovací klíč slouží jen pro tento pilot.
- Fyzické telefony, další verze Androidu, chování v terénu, skutečný příjem GPS, vibrace, slyšitelnost upozornění ani spotřeba baterie se neověřovaly.
- Testy pokrývají sestavení obsahu výpisu a jeho náhled. Zápis k různým poskytovatelům úložišť nebyl ověřen. Vybraná složka může soubory synchronizovat.
- Import GPX, práce s přílohami, výpočet délky z přesné stopy a veřejná redakce dat v této verzi chybějí. Nelze proto ověřit odstraňování duplicit GPX, zachování mezer ani zpracování segmentů.
