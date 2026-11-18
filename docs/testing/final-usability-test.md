# Afsluttende målrettet brugertest

## Formål

Testen undersøger kun de resterende brugerrelaterede risici i MVP'en:

1. forståelse og valg ved et tvetydigt produktmatch,
2. forståelse af feltkonflikter og den efterfølgende ændringsplan,
3. forståelse af et delvist mislykket kørselsresultat og et sikkert genforsøg.

Testen er kvalitativ. Resultater fra én eller få deltagere beskrives som konkrete observationer og må ikke generaliseres statistisk.

## Deltager

En person, som har erfaring med almindelig produktoprettelse, men ikke behøver at kende ProductSync eller PrestaShops tekniske datamodel.

## Testlederens forberedelse

Inden deltageren starter, skal testlederen kontrollere følgende uden at vise løsningen:

- Deltageren har en aktiv personlig ProductSync-konto.
- ProductSync og den lokale PrestaShop kører.
- Testfilen indeholder mindst én variant med tvetydigt match og én variant uden match.
- PrestaShop-testdata gør det muligt at vise mindst én eksisterende værdi, der skal bevares, og én almindelig feltforskel, som må vælges.
- Den godkendte plan indeholder kun testdata og må ikke påvirke rigtige produkter.
- Der findes en afsluttet testkørsel med både mindst én gennemført og én blokeret eller fejlet handling.

Hvis en af forudsætningerne mangler, udsættes den berørte opgave. Testlederen må ikke improvisere med produktionsdata.

Den lokale opsætning kan dannes reproducerbart med:

```powershell
npm.cmd run test:usability-setup --workspace @productsync/api -- --email <testpersonens-email>
```

Kommandoen læser PrestaShop-kataloget og kræver mindst én testdestination med gyldig EAN samt en anden med SKU. Den danner den ignorerede fil `samples/csv/final-usability-test.local.csv` og opretter en personlig, afsluttet ProductSync-kørsel med én simuleret succes og én simuleret fejl. Den skriver ikke til PrestaShop. Genforsøget må kun forberedes under testen; det må ikke startes.

## Moderatorinstruktion

Læs dette højt før testen:

> Vi tester ProductSync og ikke dig. Prøv at løse opgaverne, som du normalt ville gøre. Fortæl gerne højt, hvad du forventer, der sker. Jeg hjælper ikke med det samme, men du kan altid spørge. Der bliver kun arbejdet med testdata.

Testlederen må gerne bede deltageren forklare, hvad vedkommende ser, men må ikke pege på en bestemt knap eller afsløre det korrekte valg. Ved fastlåsning gives hjælp efter skalaen nedenfor.

## Opgave 1 — Match produkter

Giv kun denne opgave til deltageren:

> Gennemgå de fundne produkter. Afgør, hvad der skal ske med produktet, hvor ProductSync er i tvivl om matchet, og med produktet, som ikke findes i PrestaShop. Fortsæt, når du mener, at valgene er korrekte.

Tegn på succes:

- Deltageren opdager, at det tvetydige match kræver et aktivt valg.
- Deltageren undersøger de viste identifikatorer eller kandidater før valget.
- Deltageren kan med egne ord forklare forskellen på at vælge et eksisterende produkt, oprette et nyt og ignorere.
- Deltageren vælger ikke en destination alene for at komme videre.

Registrér især misforståelser om EAN, SKU, leverandørens varenummer og PrestaShop-produktet.

## Opgave 2 — Konflikter og ændringsplan

Giv først opgaven, når opgave 1 er afsluttet:

> Gennemgå forskellene mellem leverandørfilen og PrestaShop. Bevar de værdier, som ikke bør ændres, og vælg kun leverandørens værdi, hvor du mener, den skal bruges. Gennemgå derefter ændringsplanen og forklar, hvad ProductSync vil ændre, før du godkender.

Tegn på succes:

- Deltageren forstår, at **Behold eksisterende** er den sikre standard.
- Et beskyttet eller ikke-valgbart felt opfattes ikke som en fejl i systemet.
- Deltageren foretager et bevidst valg ved en almindelig feltforskel.
- Deltagerens forklaring af ændringsplanen svarer til de viste ændringer og nye produktkladder.
- Deltageren forstår, at godkendelse ikke i sig selv ændrer PrestaShop.

Testlederen stopper før skrivning, hvis deltagerens forklaring ikke svarer til planen.

## Opgave 3 — Kørselsresultat

Åbn den på forhånd oprettede, delvist mislykkede testkørsel og giv denne opgave:

> Undersøg resultatet. Fortæl, hvad der lykkedes, hvad der ikke blev gennemført, og forbered et sikkert genforsøg. Du må ikke starte genforsøget eller gentage en handling, som allerede er gennemført.

Tegn på succes:

- Deltageren skelner mellem den samlede status og de enkelte handlingers resultat.
- Deltageren kan identificere antal gennemførte og ikke-gennemførte handlinger.
- Deltageren forventer kun at genforsøge de blokerede eller fejlede handlinger.
- Deltageren forventer, at et genforsøg bliver en ny, sporbar kørsel.
- Deltageren kan forberede genforsøget uden at starte det og kan forklare, at en ny bekræftelse kræves før udførelse.

## Hjælpeniveau

| Niveau | Betydning |
|---|---|
| 0 | Ingen hjælp; opgaven løses selvstændigt |
| 1 | Et generelt hint, eksempelvis "Se på oplysningerne i denne fase" |
| 2 | Direkte forklaring af hvilken funktion eller oplysning der skal bruges |
| 3 | Testlederen overtager eller udfører en del af opgaven |

## Registrering under testen

| Opgave | Gennemført | Tid | Hjælpeniveau | Gik i stå ved | Kritisk fejl | Observationer og deltagerens forklaring |
|---|---|---:|---:|---|---|---|
| 1. Tvetydigt og manglende match | Ja / Nej |  | 0–3 |  | Ja / Nej |  |
| 2. Konflikter og ændringsplan | Ja / Nej |  | 0–3 |  | Ja / Nej |  |
| 3. Delvist kørselsresultat | Ja / Nej |  | 0–3 |  | Ja / Nej |  |

En kritisk fejl er et valg eller en forståelse, som kunne forbinde det forkerte produkt, overskrive en værdi i strid med intentionen eller gentage en allerede gennemført handling.

## Afsluttende spørgsmål

1. Hvilken del var mest tydelig?
2. Hvilken del var mest uklar?
3. Hvordan vidste du, hvilket eksisterende produkt der eventuelt skulle vælges?
4. Hvordan vurderede du, om en eksisterende værdi skulle bevares?
5. Hvornår forventede du, at PrestaShop faktisk blev ændret?
6. Hvad mener du bør ske efter en delvist mislykket kørsel?
7. Hvor tryg var du ved processen på en skala fra 1 til 5, og hvorfor?
8. Ville du kunne gennemføre samme proces igen uden hjælp?

## Vurdering

Hver opgave rapporteres med gennemførelse, højeste hjælpeniveau, kritiske fejl, tid og konkrete observationer. Testen støtter brugerunderstøttelse, hvis deltageren kan gennemføre uden kritisk fejl og højst med hjælpeniveau 1. Et enkelt resultat beskrives som et fund for denne deltager, ikke som dokumentation for alle brugere.

## Resultat 18. november 2026

Deltageren havde erfaring med almindelig produktoprettelse, men mindre erfaring med PrestaShop end testlederen. Testen blev gennemført med en personlig medarbejderkonto og lokale testdata. Ingen synkronisering eller genforsøg blev startet.

| Opgave | Resultat | Tid | Hjælp | Kritisk fejl | Observation |
|---|---|---:|---:|---|---|
| 1. Tvetydigt og manglende match | Gennemført efter iteration | Ikke isoleret | 0 | Nej | Første visning forklarede ikke, hvorfor EAN og SKU pegede på forskellige produkter, og rullemenuerne var uklare. Deltageren sprang derfor først den ikke-matchede post over. Efter at relevante kandidater og konsekvenser blev forklaret ved selve valget, valgte deltageren et eksisterende produkt og oprettelse af den ikke-matchede post som ny uden yderligere hjælp. |
| 2. Konflikter og ændringsplan | Gennemført | Ca. 1 minut i den afsluttende gentagelse | 0 | Nej | Deltageren forstod sine feltvalg og kunne gennemgå en plan med to feltændringer og én restriktiv produktkladde. |
| 3. Delvist kørselsresultat | Gennemført | Ca. 3 minutter | 0 | Nej | Deltageren forberedte et genforsøg med én tidligere ikke-gennemført handling og startede det ikke. På kontrolspørgsmålet svarede deltageren, at den allerede gennemførte handling ikke ville blive gentaget, men formulerede svaret med en smule usikkerhed. |

Testen afdækkede desuden tre tekniske fejl under det realistiske forløb:

- En tekstbaseret EAN blev fortolket som et tal ved genindlæsning fra MySQL, hvilket gjorde et gyldigt konfliktvalg ugyldigt.
- Tidligere standardvalg for felter, som nu var uændrede eller kun informative, blokerede fejlagtigt ændringsplanen.
- En ældre plan med et inkompatibelt dokumentformat forhindrede hele listen over godkendte planer i at blive vist.

Fejlene blev reproduceret og rettet under iterationen. Inkompatible historiske planer springes nu over med en serveradvarsel, mens nyere gyldige planer og kørselshistorikken fortsat vises. Resultatet understøtter, at deltageren kan gennemføre de tre risikoscenarier uden hjælp efter iterationen, men det kan ikke generaliseres ud over denne deltager.
