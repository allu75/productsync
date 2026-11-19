# Risikoanalyse for sikkerhed, privatliv og datakvalitet

## Formål og skala

Analysen samler de væsentligste risici i ProductSyncs MVP. Den beskriver både implementerede beskyttelser og resterende risiko; den er ikke en påstand om, at prototypen er sikkerhedsgodkendt til produktion.

- **Sandsynlighed:** lav, middel eller høj i den beskrevne anvendelse.
- **Konsekvens:** lav, middel eller høj for data, drift eller personer.
- **Resterende risiko:** vurderingen efter de nuværende kontroller.

## Risikoregister

| ID | Område og risiko | Sandsynlighed / konsekvens | Nuværende beskyttelse | Resterende risiko og næste kontrol |
|---|---|---|---|---|
| R-01 | En API-nøgle, adgangskode eller session lækkes gennem Git, svar, logs eller auditdata | Middel / høj | `.env` ignoreres; eksempelkonfiguration indeholder kun pladsholdere; tokens gemmes som hash; offentlige fejl er generiske; credential-test fører markører gennem centrale fejlgrænser | **Lav–middel.** Produktionsdrift kræver en egentlig secret store, nøgleudskiftning og kontrolleret logopsamling. |
| R-02 | En bruger tilgår en anden brugers planer eller udfører handlinger uden korrekt rolle/ejerskab | Middel / høj | Personlige serverlagrede sessioner, `HttpOnly`/`SameSite=Strict`, backendkontrol af rolle og ejerskab samt actor fra sessionen | **Lav–middel.** Kræver HTTPS og `Secure` cookie uden for lokal udvikling samt løbende adgangstest. |
| R-03 | En skadelig eller ekstrem fil belaster serveren eller omgår validering | Middel / middel | Aktiv filudvælgelse, grænse på 1 MB, afgrænsede CSV/XML-strukturer, runtime-validering og ingen direkte skrivning under preview | **Middel.** Produktion kræver samlet requestgrænse, rate limiting, timeout, måling af parserressourcer og fortsat defensiv XML-konfiguration. |
| R-04 | Fremtidig HTTPS-import bruges til at kontakte interne adresser eller hente uventet indhold | Middel / høj | Funktionen er ikke implementeret i MVP'en | **Ikke accepteret til implementering endnu.** Kræver SSRF-beskyttelse, kun HTTPS, DNS/IP-kontrol ved hvert redirect, hostpolitikker, timeout, størrelsesgrænse og indholdskontrol. |
| R-05 | Forkert EAN/SKU-match sender data til det forkerte produkt | Middel / høj | Normaliserede identifikatorer, EAN-prioritet, SKU-fallback, tvetydig status ved modstrid, personligt manuelt valg og synligt matchgrundlag | **Middel.** Match kan stadig være fagligt forkert; UI og audit reducerer, men eliminerer ikke behovet for brugerens domænekendskab. |
| R-06 | Leverandørdata overskriver lokalt vedligeholdte eller beskyttede felter | Middel / høj | Feltpolitik på serveren, `keep-existing` som sikker standard, eksplicit konfliktvalg, uforanderlig plan og indholdsbundet godkendelse | **Lav–middel for understøttede felter.** Hver ny feltexecutor skal have egne semantiske regler og test før aktivering. |
| R-07 | PrestaShop ændres mellem planlægning og udførelse | Middel / høj | Aktuelle destinationsværdier genlæses før understøttede writes; ændringer blokeres med stabil kode; målværdi efterverificeres | **Lav for den testede beskrivelsesexecutor.** Samme kontrol skal dokumenteres særskilt for hver senere handlingstype. |
| R-08 | Netværksudfald efter ekstern skrivning skaber dublet eller ukendt resultat ved genforsøg | Middel / høj | Stabil reference, efterverifikation, idempotente repositories, observerbar genoptagelse og selektivt genforsøg, som ikke gentager registrerede succeser | **Middel.** Eksterne API-kald og lokal persistens kan ikke udgøre én transaktion; uklar ekstern sluttilstand skal altid diagnosticeres før ny skrivning. |
| R-09 | En produktspecifik fejl skjules som succes eller stopper uafhængige handlinger | Middel / høj | Status pr. handling, serverberegnet samlet status, fælles timeout-/HTTP-klassifikation, orkestratortests for begge MVP-kørselstyper, `partially-failed` og testet fejlisolering | **Lav–middel for de nuværende operationer.** Fatale infrastrukturfejl og hver fremtidig adapteroperation kræver fortsat samme klassifikation og særskilt test. |
| R-10 | Gamle eller manipulerede databaseobjekter anvendes som gyldige planer eller beslutninger | Lav–høj / høj | Runtime-validering ved genlæsning, uforanderlige dokumenter, fingeraftryk, idempotens og sikker afvisning eller ignorering af inkompatible historiske planer | **Lav–middel.** Dokumentversionering og migrationspolitik bør formaliseres før langvarig produktionsdrift. |
| R-11 | Personoplysninger opbevares længere end nødvendigt eller eksponeres i testmateriale | Middel / middel | MVP'en gemmer primært arbejds-e-mail og auditidentitet; fixtures er anonymiserede; rå credentials og tokens udelades; brugere deaktiveres frem for at slette historisk identitet | **Middel.** Retention, indsigt, sletning/anonymisering og behandlingsgrundlag skal defineres organisatorisk før rigtig drift. |
| R-12 | Auditsporet bliver misvisende eller kan ikke kobles til den ansvarlige person | Lav–middel / høj | Actor og tidspunkt kommer fra serveren; beslutninger er append-only; planer, godkendelser, kørsler og resultater har sammenhængende id'er; auditkæden er databaseverificeret | **Lav–middel.** Databaseadministratorer er fortsat en privilegeret tillidsrolle; produktion kræver backup, adgangslog og integritetskontrol. |
| R-13 | Uventede nulværdier, enheder, valuta eller momsgrundlag giver fagligt forkerte ændringer | Høj / middel–høj | Oprindelige værdier bevares, transformationer er synlige, vægtenhed er eksplicit, indkøbspris kræver særskilt godkendelse, automatisk valutakonvertering er fravalgt, og `data-quality-policy.md` skelner nul fra manglende/ugyldig værdi | **Middel–høj.** Prisgrundlag, moms og valuta er fortsat åbne; den fulde visuelle advarselskode for mistænkelige nulværdier er ikke implementeret. |
| R-14 | PrestaShop-version eller svarformat afviger fra den testede adapteradfærd | Middel / middel–høj | Versionskontrol, strikte schemas, defensive formatkontroller og testet målversion 9.2.1 | **Middel.** Skrivekompatibilitet med 1.7.8.11 er ikke dokumenteret; nye versioner kræver regression og eventuel adaptervariant. |
| R-15 | Produktdata med HTML eller tekst vises eller gemmes på en måde, der muliggør scriptkørsel | Lav–middel / høj | Vue interpolerer almindelig tekst sikkert; serveren validerer kontrakter; UI'et bør ikke stole på leverandør- eller PrestaShop-indhold som markup | **Middel.** Enhver fremtidig brug af rå HTML kræver eksplicit sanitization, CSP og sikkerhedstest. |
| R-16 | Tab af ProductSync-databasen fjerner beslutninger, audit og mulighed for forklaring | Lav–middel / høj | Migrationer er versionsstyrede, repositories bruger transaktioner, og konfigurationen adskiller ProductSync fra PrestaShop | **Middel.** Lokal MVP har ikke dokumenteret backup/restore, kryptering, overvågning eller disaster recovery. |

## Privatlivsafgrænsning

ProductSync behandler ikke kundekøb eller slutkundedata i det implementerede flow. De centrale personoplysninger er brugernes arbejds-e-mail, rolle, konto- og sessionstilstand samt deres identitet i auditsporet. Produkt- og leverandørdata kan være forretningsfortrolige, selv når de ikke er personoplysninger.

Før anvendelse i en rigtig virksomhed skal den dataansvarlige mindst fastlægge:

- formål og behandlingsgrundlag for bruger- og auditdata,
- adgang til historik og administrative funktioner,
- opbevaringsperioder for sessioner, beslutninger og kørsler,
- procedure for indsigt, deaktivering og eventuel anonymisering,
- backup, gendannelse, sletning og håndtering af sikkerhedshændelser.

## Datakvalitet som sikkerhedsproblem

Datakvalitet er ikke kun en brugeroplevelsesfejl. Forkert identifikator, enhed, prisbetydning eller nulværdi kan føre til en korrekt udført, men fagligt forkert ændring. ProductSync reducerer risikoen ved at bevare rå input, vise før/efter-værdier og kræve eksplicitte beslutninger. Systemet kan dog ikke afgøre alle leverandørspecifikke betydninger uden konfiguration eller faglig viden.

Følgende forbliver derfor blokerende for bredere automatisering:

- ukendt valuta-, moms- eller rabatgrundlag,
- uklare lagertekster eller enheder,
- mistænkelige nulværdier,
- tvetydige identifikatorer,
- nye felter uden eksplicit konflikt- og friskhedspolitik.

## Samlet vurdering

MVP'ens stærkeste kontroller ligger omkring autoritativ servervalidering, personligt auditspor, feltpolitik, indholdsbundet godkendelse, friskhedskontrol og sikre genforsøg. De reducerer risikoen for utilsigtede ændringer i det testede lokale miljø.

De største resterende risici handler om produktionsdrift og bredere automatisering: ekstern filhentning, organisatorisk privacy/retention, backup og overvågning, prissemantik, flere skriveoperationer og kompatibilitet med andre PrestaShop-versioner. Disse forhold skal behandles som egentlige design- og acceptkrav før en produktionslancering.

