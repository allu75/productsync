# Test- og evalueringsmatrix for ProductSync

## Formål

Matrixen forbinder problemformuleringen og de validerede krav med konkret evidens. Den skal bruges til:

- planlægning af automatiserede tests, integrationstest og manuelle scenarier,
- planlægning af opgavebaseret brugertest,
- dokumentation af resultater og afvigelser,
- evaluering af om ProductSync er pålidelig, beskytter eksisterende data og understøtter konflikthåndtering.

Matrixen er en testplan, indtil løsningen er implementeret. En test markeres først som bestået, når resultat og evidens er registreret.

Den overordnede risikomodel, testlagene og de faste kvalitetsporte er beskrevet i `test-strategy.md`. Denne matrix er den konkrete scenarieliste under strategien.

## Statusmarkering

- **Planlagt:** Scenariet og forventningen er defineret.
- **Klar:** Testdata, miljø og procedure er klar.
- **Bestået:** Resultatet opfylder acceptkriteriet, og evidens er gemt.
- **Ikke bestået:** Resultatet afviger fra acceptkriteriet.
- **Blokeret:** Testen kan ikke gennemføres endnu, og årsagen er registreret.

## Testmiljø og evidens

Følgende skal registreres for hver gennemført test:

- dato og tester,
- applikationsversion eller Git-commit,
- relevante testdata eller fixture-version,
- PrestaShop-, database- og runtime-version, når de påvirker testen,
- faktisk resultat og status,
- link eller sti til automatiseret testresultat, log, skærmbillede eller observationsnoter.

Credentials, adgangsnøgler og personfølsomme oplysninger må ikke indgå i evidensen.

## A. Teknisk testmatrix

### Prioritering

- **P0 — kritisk:** Skal designes tidligt og bestå før en samlet synkroniseringsdemo. Dækker risiko for utilsigtede ændringer, forkert planudførelse, skjulte delvise fejl og usikre genforsøg.
- **P1 — central:** Skal være dækket for at demonstrere det komplette MVP-flow og besvare problemformuleringen.
- **P2 — supplerende:** Dækker Should-funktioner eller supplerende dokumentation og gennemføres, hvis funktionen implementeres.

| Prioritet | Scenarier | Begrundelse |
|---|---|---|
| P0 | T-11, T-12, T-13, T-14, T-15, T-17, T-18, T-20, T-21 | Beskytter data, håndhæver godkendelse og adgang samt dokumenterer sikre fejl- og genforsøgsforløb |
| P1 | T-01–T-10, T-16, T-19 | Dokumenterer import, normalisering, match, oprettelse og den nødvendige kapacitet i kerneflowet |
| P2 | T-22 | Dokumenterer CSV-eksporterne, som er prioriteret som Should |

| ID | Formål og scenarie | Testtype | Forventet resultat | Krav | Primær evidens | Status |
|---|---|---|---|---|---|---|
| T-01 | Importér en gyldig CSV med komma/semikolon, citerede værdier og varianter | Integration | Alle rækker læses korrekt og leveres til den fælles model uden leverandørspecifik kode | FR-002, FR-016 | Automatiseret testresultat og normaliseret fixture-output | Integrationstest implementeret med `samples/csv/alternate-supplier.csv`: to citerede semikolonposter samles til ét normaliseret produkt med to varianter; kommasepareret CSV, BOM og citeret komma dækkes af parsertesten |
| T-02 | Importér en gyldig XML med valgt gentaget postelement, underfelter og attribut | Integration | Alle forventede poster og værdier leveres til samme fælles model som CSV | FR-002, FR-017 | Automatiseret testresultat og normaliseret fixture-output | Integrationstest implementeret med det versionsstyrede anonymiserede Centrano-udsnit: to gentagne produkter grupperes til ét normaliseret produkt med to varianter, og underfelt, manglende EAN samt nulværdier bevares |
| T-03 | Indlæs syntaktisk ugyldig CSV/XML eller ufortolkelig grundstruktur | Integration | Hele importen stoppes med forståelig filfejl; PrestaShop ændres ikke | FR-002, FR-012, BR-011 | Testresultat, fejlobjekt og kontrol af nul eksterne writes | Integrationstest implementeret med versionsstyrede CSV/XML-fixtures og nul PrestaShop-kald |
| T-04 | Indlæs en gyldig fil med enkelte ugyldige produkt-/variantposter | Integration | Postfejl isoleres; uafhængige gyldige poster fortsætter; resultatet viser begge dele | FR-012, BR-011 | Testresultat og valideringsoversigt | Integrationstest implementeret med én isoleret prisfejl og én kandidat, der fortsætter til match |
| T-05 | Anvend trimning, tom værdi, decimalformat, enheder og statusmapping | Enhed/integration | Oprindelig værdi bevares som sporbar inputværdi, resultatet er korrekt, og fejl knyttes til post/felt | FR-015 | Vitest-resultat og tabel med input/forventet output | CSV-integrationstesten dækker trimning, tom EAN, dansk decimalkomma, statusmapping og gramvægt med rå værdi i proveniens; enhedstests dækker desuden kg/g og cm/mm samt fejl knyttet til post og felt |
| T-06 | Behandl EAN/SKU med indledende nuller | Enhed | Identifikatorerne behandles som tekst, og nullerne bevares | FR-015, BR-007 | Vitest-resultat | Implementeret |
| T-07 | Genbrug en leverandørprofil på en fil med ændret struktur | Integration/UI | Manglende eller ændrede forventede felter udløser advarsel eller blokering; ingen lydløs tom værdi | FR-005 | Testresultat og skærmbillede/log | Browsertesten genbruger en profil, hvor det forventede `old_price` mangler i den nye fil. ProductSync anvender de fire genkendte forbindelser, viser det manglende feltnavn eksplicit og åbner feltkontrollen før næste trin |
| T-08 | Match variant med entydigt EAN, derefter entydigt SKU | Enhed/integration | EAN prioriteres; SKU anvendes kun uden anvendeligt EAN-match; matchgrundlaget registreres | BR-007, BR-008, FR-018 | Vitest/integrationstest og matchresultat | Enhedstest og sikkert EAN-match i happy path implementeret |
| T-09 | Lad EAN og SKU pege på forskellige produkter eller flere kandidater | Enhed/integration | Varianten klassificeres som tvetydig og fortsætter ikke som automatisk match | BR-007, FR-018 | Testresultat og matchstatus | Enhedstest implementeret |
| T-10 | Behandl flere varianter, hvor kun nogle kan matches sikkert | Integration | Hver variant får selvstændig status; usikre varianter arver ikke et sikkert match | BR-008 | Testresultat pr. variant | Enhedstest implementeret |
| T-11 | Forsøg at opdatere salgspris, eksisterende EAN, kategorier og billeder | Enhed/integration | Ingen beskyttede felter ændres; testen medfører nul utilsigtede writes | BR-001, FR-019 | Automatiserede tests og før/efter-data | Integreret gennem feltpolitik, konfliktbeslutning og ændringsplan: salgspris og kategorier kan ikke vælges, og kun udtrykkeligt tilladte felter ender i planen |
| T-12 | Foreslå manglende EAN/billede uden og med aktiv godkendelse | Integration/UI | Uden godkendelse bevares manglen; efter sikkert match og godkendelse indgår værdien i planen | BR-002, FR-019 | Playwright/integrationstest og ændringsplan | Integrationstest implementeret: manglende EAN og billeder indgår kun efter sikkert match og aktive `use-supplier`-beslutninger |
| T-13 | Undlad at træffe et valg for en almindelig feltforskel | Enhed/integration | Eksisterende værdi bevares og planen viser ingen ikke-godkendt opdatering | FR-019 | Testresultat og ændringsplan | Integrationstest implementeret: udeladt valg blokerer godkendelse uden opdatering, og eksplicit `keep-existing` udelades fra planen |
| T-14 | Ændr PrestaShop-værdien efter planlægning, men før skrivning | Integration | Den ældre planlagte opdatering springes over og rapporteres som ny konflikt | BR-012 | Før/efter-data, adapterlog og kørselsresultat | Integrationstest implementeret fra gemt godkendt kørsel gennem rigtig friskhedslæsning: nyere værdi registreres som `DESTINATION_VALUE_CHANGED`, handlingen blokeres, og der sendes ingen PATCH |
| T-15 | Sammenlign godkendt ændringsplan med faktiske adapterkald | Integration | Hvert write svarer til en godkendt planhandling; ingen ekstra writes forekommer | BR-006, FR-020 | Gemt plan og registrerede adapterkald | Implementeret for flere beskrivelseshandlinger: præcis ét executor-kald pr. godkendt snapshot; ændrede snapshots afvises før første kald. Feltændringer og produktoprettelser udføres efter D-095 som separate MVP-kørsler |
| T-16 | Opret nyt produkt med hovedreference og variant-SKU, men uden EAN | Integration | Produktet oprettes inaktivt; manglende EAN blokerer ikke; resultatet registreres | FR-001, BR-010 | PrestaShop før/efter og kørselsresultat | Executor- og orkestreringstest, MySQL-simulering samt live-test mod PrestaShop 9.2.1 implementeret; restriktiv kladde med to kombinationer efterverificeret |
| T-17 | Simulér fejl for ét produkt midt i en kørsel | Integration | Det berørte produkt fejler, uafhængige produkter fortsætter, og samlet status bliver delvist gennemført | NFR-001, FR-021 | Adapterstub/log og kørselsresultat | Integrationstest implementeret med bevaret succes og `partially-failed` |
| T-18 | Genforsøg udvalgte fejlede/ikke-udførte elementer | Integration | Ny sammenkædet kørsel oprettes; gennemførte ændringer gentages ikke | FR-011, FR-021 | Begge kørsler, relation og adapterkald | Implementeret med selektivt genforsøg af kun `failed`/`blocked` handlinger |
| T-19 | Kør parsing, normalisering og validering af mindst 7.500 repræsentative poster | Kapacitet | Behandlingen afsluttes uden datatab eller nedbrud; tid, ressourceforbrug og miljø dokumenteres | NFR-002 | Måleresultat, miljøbeskrivelse og optælling | Implementeret; lokal Windows-måling med Node.js 24.22.2 og Vitest 5.0.5 behandlede 7.500 poster på 408 ms med 229,8 MiB maksimal RSS og uden datatab |
| T-20 | Kald beskyttede sider/API'er uden gyldig session og med begge roller | Sikkerhed/integration | Uautentificeret adgang afvises; rollebegrænsede handlinger håndhæves i backend | FR-007 | Integrationstest og HTTP-resultater | HTTP-integrationstests dækker manglende session, operatør og administrator på de beskyttede API-grænser |
| T-21 | Udfør import, mappingændring, manuel matchbeslutning, godkendelse og synkronisering | Integration | Hver væsentlig handling har korrekt bruger, tidspunkt, objekt, handling og resultat i audit-loggen | FR-008, FR-009 | Audit-udtræk sammenholdt med handlingerne | MySQL-kontrol implementeret: personlig bruger, manuel matchbeslutning, konfliktvalg, godkendt plan, kørsel, handling og resultat genlæses med sammenhængende id'er og tidsstempler |
| T-22 | Eksportér validerings- og kørselsrapport | Integration/UI | CSV svarer til den valgte kørsel og indeholder ingen credentials eller systemhemmeligheder | FR-014, FR-022 | Eksporterede filer og indholdskontrol | Planlagt |

## B. UX-evalueringsmatrix

Brugertesten udføres med realistiske, anonymiserede data. Deltageren bør så vidt muligt tænke højt. Testlederen må gerne hjælpe, men hjælpen registreres, så en opgave ikke fejlagtigt fremstår som gennemført uden problemer.

UX-opgaverne prioriteres således:

- **P0:** U-03, U-04 og U-05, fordi forkert forståelse kan føre til forkert match eller utilsigtede dataændringer.
- **P1:** U-01, U-02 og U-06, fordi de dokumenterer forståelse af import, tilpasning, fejl og genforsøg i det samlede flow.

| ID | Opgave til deltageren | Tegn på succes | Observeres og registreres | Understøtter | Status |
|---|---|---|---|---|---|
| U-01 | Importér en leverandørfil og forklar datakvalitetsresultatet | Deltageren kan skelne filfejl, postfejl og advarsler samt forklare, hvad der fortsætter | Opgavegennemførelse, misforståelser, hjælp, kommentarer og tidsforbrug | FR-012, FR-013; brugerunderstøttelse | Planlagt |
| U-02 | Kontrollér foreslåede forbindelser mellem leverandørdata og ProductSync | Deltageren kan finde kildefelt, eksempelværdi, målfelt og forhåndsvisning samt opdage en forkert forbindelse | Fejlvalg, tøven, anvendte forklaringer og behov for tekniske begreber | FR-005, FR-006; brugerunderstøttelse | Iterativ test med én deltager: først afbrudt/hjælpeniveau 3, derefter 4 minutter/niveau 1 og til sidst gennemført uden yderligere hjælp efter UI-forenkling |
| U-03 | Afgør ét tvetydigt variantmatch og håndtér én ikke-matchet variant | Deltageren forstår matchgrundlaget og vælger destination, nyt produkt eller ignorering korrekt | Valg, begrundelse, hjælp og forståelse af EAN/SKU-status | BR-007, BR-008, FR-018; brugerunderstøttelse | Gennemført efter UI-iteration med én deltager og hjælpeniveau 0. Første forsøg viste uklarhed om tvetydighed og konsekvens; relevante EAN-/SKU-kandidater og handlinger blev derefter forklaret direkte ved valget. |
| U-04 | Behandl konflikter i et beskyttet felt, en beskrivelse og specifikationer | Deltageren identificerer forskellig risiko og kan bevare eller godkende de korrekte værdier | Utilsigtede valg, forståelse af låsning, massehandlinger og standardvalg | BR-001–BR-006, FR-019; beskyttelse og brugerunderstøttelse | Delvist gennemført med én deltager: EAN, indkøbspris, vægt og informativ lagerstatus blev gennemgået uden hjælp; hele den planlagte feltbredde blev ikke brugertestet. |
| U-05 | Gennemgå ændringsplanen og forklar, hvad der vil ske ved synkronisering | Deltageren finder nye/inaktive produkter, opdateringer, ignorerede poster og eventuelle blokeringer | Oversete konsekvenser, navigationsproblemer, hjælp og forklaring med egne ord | FR-020; pålidelighed og brugerunderstøttelse | Gennemført på ca. 1 minut med hjælpeniveau 0. Deltageren forstod to feltændringer og én restriktiv produktkladde; ingen synkronisering blev startet. |
| U-06 | Undersøg en delvist gennemført kørsel og klargør et sikkert genforsøg | Deltageren kan finde fejlen, se hvad der allerede lykkedes og vælge relevante elementer uden at gentage dem | Fejlfortolkning, valg af elementer, hjælp og forståelse af sammenkædede kørsler | FR-011, FR-021; pålidelighed og brugerunderstøttelse | Gennemført på ca. 3 minutter med hjælpeniveau 0. Kun den ene ikke-gennemførte handling blev forberedt, og genforsøget blev ikke startet. Deltageren forstod, at succeshandlingen ikke gentages, men udtrykte lidt usikkerhed. |

## C. Registrering af UX-resultater

For hver deltager og opgave registreres:

| Målepunkt | Registrering |
|---|---|
| Opgavestatus | Gennemført uden hjælp / gennemført med hjælp / ikke gennemført |
| Kritisk fejl | Ja/nej samt beskrivelse; en kritisk fejl kan medføre forkert produktmatch eller utilsigtet dataændring |
| Hjælp | Antal og type af hints fra testlederen |
| Observerede problemer | Konkret adfærd og sted i grænsefladen |
| Deltagerens forklaring | Hvad deltageren troede systemet ville gøre |
| Tidsforbrug | Sekunder/minutter som beskrivende observation, ikke som isoleret kvalitetsmål |
| Oplevet tydelighed | Kort vurdering på en konsekvent skala, eksempelvis 1–5, efterfulgt af "hvorfor?" |

Ved få deltagere rapporteres antal og konkrete fund. Procenter kan vises som oversigt, men må ikke fremstilles som statistisk generaliserbare.

## D. Foreløbig beståelseslogik

### Tekniske Must-krav

- Alle tests, der beskytter mod utilsigtede writes, skal bestå før en samlet synkroniseringsdemo.
- Der accepteres ingen utilsigtede ændringer af beskyttede felter i de definerede testcases.
- En fejl må ikke skjules som succes; afvigelser skal have korrekt status og sporbarhed.
- Et ikke-bestået scenarie kræver fejlregistrering, rettelse eller en dokumenteret ændring af krav/afgrænsning.

### UX-evaluering

Der fastsættes ikke et kunstigt statistisk beståelseskrav, før deltagerantal og testdesign er kendt. Følgende behandles som alvorlige fund, der kræver iteration eller en tydelig faglig begrundelse:

- deltageren godkender den forkerte destination ved et tvetydigt match på grund af grænsefladen,
- deltageren tror, at et beskyttet felt ændres, når det ikke gør, eller omvendt,
- deltageren gennemfører synkronisering uden at forstå en væsentlig konsekvens i ændringsplanen,
- deltageren genforsøger allerede gennemførte ændringer på grund af uklart resultat,
- deltageren kan ikke finde årsagen til en fejl eller næste relevante handling.

## E. Åbne forberedelsesopgaver

- Opret små, stabile fixtures for hvert teknisk scenarie.
- Definér et reproducerbart PrestaShop-testmiljø og nulstilling mellem tests.
- Fastlæg navngivning og placering af test-evidens.
- Udarbejd moderatorguide, samtykkeinformation og korte interviewspørgsmål til brugertest.
- Rekruttér relevante deltagere og registrér deres erfaringsniveau uden unødvendige personoplysninger.
- Fastlæg endelig rækkefølge, pilotafprøv opgaverne og begræns læringseffekt mellem scenarier.

## F. Kobling til udviklingsrækkefølge

Testene skal forberedes sammen med de funktioner, de undersøger:

| Udviklingstrin | Funktionelt fokus | Testscenarier, der forberedes samtidig |
|---|---|---|
| 1 | Projektfundament: workspace, TypeScript, Vue/Vite, Express, MySQL, migrationer og testværktøjer | Grundlæggende smoke-tests og testmiljø for de senere scenarier |
| 2 | Risikoprototyper: læs/skriv ét PrestaShop-testprodukt og parse små CSV/XML-fixtures | Tidlig prøve af T-01, T-02 og adapterforudsætningerne for T-14–T-18 |
| 3 | Login- og auditfundament | T-20–T-21 forberedes tidligt; fuld brugeradministration kan færdiggøres senere |
| 4 | Import, fælles model, mapping, transformationer og validering | T-01–T-07, T-19 samt UX-opgaver U-01–U-02 |
| 5 | Variantmatch og manuel behandling | T-08–T-10 samt UX-opgave U-03 |
| 6 | Feltpolitik og konflikter | T-11–T-13 samt UX-opgave U-04 |
| 7 | Ændringsplan og synkronisering gennem PrestaShop-adapteren | T-14–T-16 samt UX-opgave U-05 |
| 8 | Resultat, delvise fejl, historik og genforsøg | T-17–T-18 samt UX-opgave U-06 |
| 9 | Samlet UX-evaluering og Should-funktioner | Samlet gentest og T-22, når eksportfunktionerne implementeres |

## Ændringslog

| Dato | Ændring |
|---|---|
| 2026-10-30 | Første matrix oprettet med 22 tekniske scenarier, 6 UX-opgaver, evidenskrav og foreløbig beståelseslogik. |
| 2026-10-30 | Scenarier prioriteret som P0/P1/P2 og koblet til den foreslåede udviklingsrækkefølge. |
| 2026-10-30 | Udviklingsrækkefølgen revideret: PrestaShop-risikoprototype samt login- og auditfundament placeres før det fulde importflow. |
| 2026-11-16 | Risikoklasser, testlag, kvalitetsporte, fixturekrav og de næste P0/P1-huller samlet i en særskilt teststrategi. |
