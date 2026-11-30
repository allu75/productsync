# Kapitel 3 — Metode

## 3.1 Metodisk tilgang

Projektet er gennemført iterativt, hvor prototypen både er resultat og undersøgelsesredskab. Problemanalyse, tekniske forsøg, implementering, automatiseret test og brugerevaluering har påvirket hinanden. Tilgangen ligger i forlængelse af design science, hvor problem, design, demonstration og evaluering forbindes (Peffers et al. 2007), uden at projektet følger metoden som en mekanisk faseplan.

Metoden kombinerer teknisk og kvalitativ evidens. Tests undersøger reproducerbare regler og fejlforløb, mens brugertesten undersøger, om beslutningerne kan forstås. En korrekt serverregel dokumenterer ikke i sig selv forståelighed, og en vellykket brugeropgave beviser ikke databeskyttelse ved tekniske fejl.

## 3.2 Risikobaseret udvikling

Arbejdet prioriterede fejl med størst konsekvens: ikke-godkendt udførelse, overskrivning af beskyttede felter, manglende ejerskab, ændret destination før skrivning og genforsøg af allerede gennemførte handlinger. Sikkerheden blev derfor fordelt på identitet, feltpolitik, snapshots, planfingeraftryk, friskhedskontrol, restriktive produktstandarder og auditspor. Ønsker som HTTPS-import, eksport og rollback blev fravalgt frem for implementeret uden tilstrækkelig begrundelse.

Funktioner blev så vidt muligt ført vertikalt fra domæneregel gennem database og API til brugerflade og test. Det gjorde kritiske antagelser testbare tidligt og begrænsede omarbejde.

## 3.3 Integrationsmiljø og tekniske forsøg

Afgrænsede PrestaShop-forsøg undersøgte autentifikation, version, produkt- og kombinationsformater, standardskemaer og fejlklassifikation før det fulde flow. En eksplicit live-afprøvning af produktoprettelse afdækkede et uventet kombinations- og lagerformat i PrestaShop 9.2.1. Fortolkningen blev rettet, diagnosticeret skrivefrit og genoptaget kontrolleret.

Miljøet består af lokal PrestaShop 9.2.1 i containere og en separat ProductSync-database. Live-skrivning er begrænset til identificerede testprodukter, bekræftelsesflag og efterkontrol; almindelige tests skriver ikke til PrestaShop. Forsøgene dokumenterer feasibility for denne version, ikke generel kompatibilitet eller produktionsmodenhed.

## 3.4 Teststrategi og reproducerbarhed

Testlagene har forskellige formål. Domænetests dækker parsing, normalisering, match, konfliktvalg, planer og kørselstilstande. API-tests kontrollerer adgang og validering. Databasetests genlæser bruger, beslutning, plan, handling og resultat. Integrationstests undersøger CSV/XML-proveniens, feltbeskyttelse, ændret destination, delvise fejl og selektivt genforsøg. Browsertests dækker centrale brugerforløb, mens live-kontroller kun bruges til adapterkontrakter, der ikke kan verificeres tilstrækkeligt ved simulation.

Typekontrol, lint, test og relevante browserforløb fungerer som kvalitetsporte. Testantal er kontekst, ikke et kvalitetsmål; testmatrixen forbinder centrale scenarier med risici. En deterministisk kapacitetstest behandler 7.500 poster og måler datatab, tid og hukommelse i udviklingsmiljøet.

Testdata er anonymiserede og versionsstyrede. Små fixtures dækker formater, manglende identifikatorer, nulværdier, varianter og konflikter, mens større datasæt genereres deterministisk. Installationsvejledning, testindeks og versionshistorik understøtter gentagelse, men resultaterne er fortsat miljø- og versionsafhængige.

## 3.5 Opgavebaseret brugertest

Én deltager med erfaring i produktoprettelse gennemførte opgaver om tvetydigt og manglende match, feltkonflikter og plan samt delvist resultat og sikkert genforsøg. Moderatoren stillede neutrale spørgsmål og registrerede hjælp fra 0 til 3. Concurrent think-aloud indfangede deltagerens umiddelbare fortolkning, men kan påvirke forløb og tid (Fan et al. 2019; Hertzum 2024). Tider anvendes derfor kun beskrivende, og testen omfattede ingen live-synkronisering.

Første gennemgang viste uklare begreber og informationsrækkefølge samt fejl i historiske, gemte dokumenter. Efter iteration blev faser, kandidater og genforsøgets indhold tydeligere. Den afsluttende planopgave tog cirka ét minut og genforsøgsopgaven cirka tre minutter, begge uden hjælp. Fundene er formative og kan ikke generaliseres statistisk fra én deltager.

## 3.6 AI, etik og begrænsninger

Generativ AI er anvendt til sparring om løsningsforslag, kode, tests, fejlsøgning og dokumentation. Væsentlig anvendelse er registreret i AI-loggen. Output er vurderet i kodebasen; projektets forfatter har truffet valg, kørt kontroller og har ansvaret for kode, empiri og tekst.

Projektet bruger ikke kunde- eller produktionsdata. Testdata er anonymiserede, credentials holdes uden for repository og dokumentation, og live-kontroller kræver eksplicit bekræftelse. Evidensen er stærkest for de definerede MVP-scenarier i lokal PrestaShop 9.2.1. Den kan ikke bevise fravær af fejl, produktionsmodenhed eller bred anvendelighed. Leverandørsemantik og referencevirksomhedens konkrete arbejdsgang er fortsat uafklarede.

## Kildegrundlag for kapitlet

Teststrategi og evalueringsmatrix findes i Bilag C, brugertesten i Bilag D, risici og arkitektur i Bilag B samt relevant AI-anvendelse og beslutninger i Bilag H.
