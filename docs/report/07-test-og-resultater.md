# Kapitel 7 — Test og resultater

## 7.1 Evalueringsgrundlag

Testen er organiseret efter problemformuleringens tre kvaliteter: pålidelig synkronisering, beskyttelse af data og konflikthåndtering. Testantal er regressionskontekst, ikke et kvalitetsbevis. En matrix med 22 scenarier prioriterer P0-risici for forkerte eller skjulte resultater og P1-scenarier for MVP-flow og kapacitet. Ikke-implementerede Should-funktioner fremstilles ikke som testet.

Evidensen kombinerer enheds-, API-, komponent- og browsertests med MySQL-kontroller, simulerede ende-til-ende-forløb og afgrænsede live-kontroller mod PrestaShop 9.2.1. Hvert lag besvarer forskellige spørgsmål: regler isoleret, persistent sammenhæng eller konkret adapterkompatibilitet.

## 7.2 Samlet regression

Den senest dokumenterede regression bestod med 71 API-testfiler og 367 tests, 9 webtestfiler og 42 tests, 2 kontrakttestfiler og 2 tests samt 4 Playwright-tests. Den efterfølgende CI-kørsel var grøn. Resultatet gælder den versionsbestemte kode og de undersøgte scenarier, ikke alle mulige fejl.

Browserpakken dækker login, brugeradministration, forberedelse og start af en godkendt kørsel samt skrivefri CSV-forhåndsvisning. Under udviklingen afslørede en fejl en tvetydig tekstlocator frem for produktadfærd; lokatoren blev præciseret. Fejlede tests kræver således årsagsanalyse, før de kan fortolkes.

## 7.3 Import, match og feltbeskyttelse

CSV- og XML-fixtures føres gennem parser, mapping og kandidatbygger til samme model. Testene dækker citeret tekst, dansk decimalkomma, tom EAN, attributter, gruppering, nulværdier og proveniens. Ugyldig grundstruktur afvises uden PrestaShop-kald, mens en lokal feltfejl isoleres, så uafhængige poster fortsætter. En ændret leverandørfil viser desuden et manglende profilfelt i stedet for at omdanne det lydløst til tom værdi.

Matchtestene bevarer identifikatorer som tekst, prioriterer ét entydigt EAN-match og anvender SKU som fallback. Modstridende nøgler giver tvetydighed, og varianter vurderes uafhængigt.

Feltpolitikken er testet fra konfliktvalg til plan. Salgspris og kategori afviser leverandørvalget. Beskyttede felter kommer ikke i planen, manglende nødvendige valg blokerer godkendelse, og `keep-existing` bliver ikke en skrivehandling. Resultatet var nul utilsigtede planhandlinger for de definerede beskyttede felter.

## 7.4 Godkendelse og friskhed

En flerhandlingsintegrationstest viser, at kun de godkendte snapshots når executoren, præcis én gang og i forventet rækkefølge. Ændres et snapshot, afvises kørslen før adapterkald.

Friskhedstesten genlæser den aktuelle PrestaShop-beskrivelse gennem adapteren. Når værdien afviger fra planens førværdi, gemmes `DESTINATION_VALUE_CHANGED`, handlingen blokeres, og intet `PATCH` sendes. Evidensen gælder ikke automatisk alle modelområder: beskrivelse er den eneste generelle eksisterende-produktopdatering med fuldt executorflow.

## 7.5 Delvise fejl og genforsøg

I en test med to uafhængige handlinger lykkes én, mens én fejler. Succesen bevares, fejlen klassificeres, og kørslen bliver `partially-failed`. Et nyt genforsøg refererer til originalen og indeholder kun den fejlede handling. MySQL-kontrollen verificerer også idempotent forberedelse og afviser modstridende gentagelser.

Ved genoptagelse registreres succes uden ny skrivning, hvis målværdien allerede findes eksternt. Er handlingsresultatet gemt, men slutstatus mangler, udføres kun afslutningen. Det reducerer dubletrisiko, men skaber ikke en atomisk transaktion mellem ProductSync og PrestaShop.

## 7.6 Restriktiv produktoprettelse

Enheds- og orkestreringstests dækker oprettelsesplan, aktør, persistens, klassificerede fejl og skjulte interne detaljer. En MySQL-kontrol verificerer et simuleret produkt med to kombinationer uden live-skrivning.

Den godkendte live-test mod PrestaShop 9.2.1 stoppede først efter produktet og første kombination. En skrivefri diagnose viste den restriktive kladde og det konkrete kombinations- og lagerformat. Efter rettelse blev kladden genoptaget i stedet for duplikeret, og slutdiagnosen verificerede ét produkt, to kombinationer og lager nul. Forløbet dokumenterer genoptagelse efter delvis ekstern oprettelse, men ikke generel produktionskompatibilitet.

## 7.7 Adgang og audit

En integrationstest førte unikke markører for password, API-nøgle og sessionstoken gennem HTTP-svar, adapterfejl, log og auditlag uden lækage. HTTP-tests dækker session, roller og ejerskab; brugeridentiteten kommer fra sessionen og kan ikke erstattes i requesten. Produktion kræver fortsat HTTPS, sikre cookies og hemmelighedshåndtering.

En MySQL-kontrol genlæser kæden bruger, matchvalg, konfliktvalg, plan, kørsel, handling og resultat med relationer og tidsstempler. Det dokumenterer sporbarhed i applikationen, men ikke manipulationssikkerhed over for en privilegeret databaseadministrator.

## 7.8 Kapacitet

En deterministisk test behandler 7.500 varianter fordelt på 3.750 produktgrupper og kontrollerer optællinger samt første og sidste variant. En isoleret måling på Windows, Node.js 24.22.2 og Vitest 5.0.5 tog 408 ms med 229,8 MiB maksimal RSS. I en parallel regression tog samme test 781 ms med 209,9 MiB. Begge opfyldte behovet uden datatab eller nedbrud. Målingen omfatter ikke netværk, fuldt katalog eller samtidige produktionsbrugere.

## 7.9 Samlet vurdering

Testene dokumenterer status pr. handling, fejlisolering, selektivt genforsøg, feltpolitik, friskhedsblokering og audit for de understøttede kørselstyper. Skriveevidensen er smallere end import- og planmodellen og gælder især beskrivelsesopdatering og restriktiv produktoprettelse. Tekniske tests kan vise korrekte valgmuligheder, men ikke brugerens forståelse; dette undersøges i kapitel 8.

Resultaterne viser, at den tekniske tilgang er realiserbar inden for MVP'en. De er ikke en sikkerhedsgodkendelse eller dokumentation for produktionsmodenhed. Uafprøvede versioner, bredere feltskrivning og drift forbliver begrænsninger.

## Kildegrundlag for kapitlet

Teststrategi og scenarier dokumenteres i Bilag C og den samlede vurdering i Bilag E. Den endelige rapport skal knytte resultaterne til afleveringscommit eller release-tag, dato og miljøversioner.
