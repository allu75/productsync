# Plan for kilder og henvisninger

## Formål

Kildearbejdet skal gøre det synligt, hvad rapporten bygger på, uden at eksterne kilder bruges som pynt eller som erstatning for projektets egen evidens. Planen skelner derfor mellem:

1. **ekstern teori og standarder**, som kræver almindelig kildehenvisning,
2. **officiel teknisk dokumentation**, som underbygger en konkret integrationskontrakt,
3. **egen empiri**, eksempelvis kataloganalyse, automatiske test og brugertest,
4. **projektartefakter**, eksempelvis krav, beslutninger, arkitektur og kode.

Projektbeskrivelsen kræver Coventry University Harvard. Teksthenvisninger anvender derfor forfatter og år uden komma, mens litteraturlisten følger CU Harvards rækkefølge, tegnsætning, onlineangivelse og adgangsdato.

## Placering af eksterne kilder

| Rapportafsnit | Påstand eller fagligt formål | Anbefalet kilde | Bemærkning |
|---|---|---|---|
| 3.1 Iterativ og risikobaseret udvikling | Sammenhængen mellem problem, mål, design, demonstration og evaluering | Peffers et al. (2007) | Bruges som metodisk ramme, ikke som påstand om at projektet har fulgt alle trin mekanisk. |
| 3.6 Brugertest | Concurrent think-aloud som metode og dens begrænsninger | Fan et al. (2019); Hertzum (2024) | Kobl kilderne til metodevalget. Projektets konkrete observationer er egen empiri. |
| 2 og 5, HTTPS-import | Risiko ved serverbaseret hentning af brugerangivne URL'er | OWASP Foundation, *Server Side Request Forgery Prevention Cheat Sheet* | Underbygger sikkerhedsafgrænsningen; funktionen er ikke implementeret i MVP'en. |
| 5, autoritativ servergrænse | Serverkontrol af adgang og forretningsflow | OWASP Foundation, *REST Security Cheat Sheet* og *Transaction Authorization Cheat Sheet* | Brug kun ved de generelle sikkerhedsprincipper. ProductSyncs konkrete kontroller dokumenteres af egne test og kode. |
| 4–6, PrestaShop-integration | Ressourcer, metoder og rettigheder i Webservice API'et | PrestaShop Project, *Webservice reference* og *Create a product from start to finish with Webservices* | Officiel dokumentation supplerer de observerede svar fra det lokale 9.2.1-miljø. |
| 5, 6 og 9, genforsøg | HTTP-metoders idempotens og forsigtighed ved automatisk gentagelse | Fielding, Nottingham og Reschke (2022), RFC 9110 | Skeln mellem HTTP-idempotens og ProductSyncs egen applikationslogik med handlings-id'er og gemte resultater. |

## Egen empiri og projektartefakter

Følgende skal ikke forsynes med en tilfældig ekstern kilde. De skal i stedet henvises til et bilag eller et versionsbundet projektartefakt:

- Centrano-katalogets størrelse, felter og datakvalitet er **egen kataloganalyse**.
- Testantal, svartider, hukommelsesforbrug og konkrete fejlscenarier er **egne målinger**.
- Brugertestens varighed, problemer og svar er **egne kvalitative observationer**.
- Den valgte feltpolitik, rollemodel og afgrænsning er **projektspecifikke beslutninger**.
- ProductSyncs arkitektur, tilstande og sikkerhedskæde er **egen løsning**, som dokumenteres med diagrammer, kode, beslutningslog og test.
- Påstanden om, at løsningen virker i PrestaShop 9.2.1, er **lokal teknisk evidens** og må ikke omskrives til generel kompatibilitet med alle PrestaShop-versioner.

## Påstande som fortsat kræver ekstern afklaring

Disse forhold kan ikke løses med en generel litteraturkilde og må forblive begrænsninger, indtil den relevante organisation eller leverandør har svaret:

- referencevirksomhedens aktuelle arbejdsgang og rollefordeling,
- leverandørens valuta-, moms- og rabatgrundlag,
- betydningen af lagergrænsen 20,
- enheder for mål og vægt,
- stabiliteten af `group_id`,
- eventuelle separate feeds for beskrivelser, billeder og specifikationer.

## Arbejdsgang ved indsættelse

1. Anvend Coventry University Harvard konsekvent i tekst og litteraturliste.
2. Indsæt henvisninger ved de konkrete påstande ovenfor, ikke samlet i kapitelafslutninger.
3. Bevar de nu indsatte bilagshenvisninger og kontrollér deres numre efter samling i rapportskabelonen.
4. Kontrollér begge veje: alle henvisninger findes i litteraturlisten, og alle poster i litteraturlisten anvendes i teksten.
5. Kontrollér sidetal for artikler og afsnit for lange standarder i den endelige version.

