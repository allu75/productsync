# Kapitel 7 — Test og resultater

## 7.1 Evalueringsgrundlag

Testen af ProductSync er organiseret efter problemformuleringens tre kvaliteter: pålidelig synkronisering, beskyttelse af eksisterende produktdata og understøttelse af konflikthåndtering. Testantal anvendes som regressionskontekst, men ikke som selvstændigt bevis. Den centrale evidens er, om konkrete risici og forretningsregler er undersøgt med et passende testlag og et tydeligt beståelseskriterium.

Den tekniske testmatrix omfatter 22 scenarier. P0-scenarier dækker risici, som kan ændre forkerte data eller skjule et forkert resultat. P1 dokumenterer det komplette MVP-flow, herunder import, normalisering, match, konfliktbehandling og kapacitet. P2 omfatter supplerende Should-funktioner, som kun testes, hvis de implementeres. CSV-eksport er eksempelvis ikke implementeret og fremstilles derfor heller ikke som testet.

Evidensen kombinerer enhedstest, API- og komponenttests, browsertests, databasekontroller, simulerede ende-til-ende-forløb og afgrænsede live-kontroller mod PrestaShop 9.2.1. Testlagene supplerer hinanden. En enhedstest kan dokumentere en deterministisk regel præcist, mens en databasekontrol kan vise, at den persistente auditkæde hænger sammen. En live-kontrol anvendes kun, når kompatibiliteten med den faktiske PrestaShop-adapter skal bekræftes.

## 7.2 Samlet regressionsresultat

Den senest dokumenterede samlede regression bestod med:

- API: 71 testfiler og 367 tests,
- web: 9 testfiler og 42 tests,
- contracts: 2 testfiler og 2 tests,
- browser: 4 Playwright-tests.

Den efterfølgende CI/Actions-kørsel var grøn. Resultatet viser, at de undersøgte regler og brugerflows bestod samlet på den versionsbestemte kode. Det viser ikke, at systemet er fejlfrit, eller at scenarier uden for matrixen automatisk er dækket.

Browserpakken kontrollerer login, administratorens brugeroversigt, forberedelse og eksplicit start af en godkendt synkronisering samt forhåndsvisning af en CSV uden importskrivning. Under udviklingen afdækkede browsertesten blandt andet en tvetydig tekstlocator efter ændret hjælpetekst. Testen blev præciseret til den relevante UI-del og bestod derefter. Eksemplet illustrerer, at en fejlet test både kan skyldes produktadfærd og testens egen måde at identificere elementet på; årsagen skal fastslås, før resultatet kan fortolkes.

## 7.3 Import og normalisering

CSV- og XML-vejene er testet med små, versionsstyrede og anonymiserede fixtures. CSV-integrationen fører en semikolonsepareret fil med citeret tekst, tom EAN, dansk decimalkomma, variantattributter, lagerstatus og gramvægt gennem parser, mapping og kandidatbygger. To poster samles til ét normaliseret produkt med to varianter. Testen kontrollerer samtidig proveniens med rå prisværdi og den anvendte transformation.

XML-integrationen anvender et renset strukturelt udsnit af Centrano-kataloget. Gentagne `data.product`-elementer, topfelter og et dimensionsunderfelt føres gennem samme normaliserede model som CSV. Testen bekræfter gruppering af to poster, manglende EAN og bevarelse af numeriske nulværdier.

Ugyldige CSV- og XML-fixtures afvises ved HTTP-grænsen med en forståelig valideringsfejl og uden PrestaShop-kald. En separat postisoleringstest indeholder én ugyldig pris og én gyldig uafhængig post. Begge fremgår af valideringsresultatet, mens kun den brugbare kandidat fortsætter. Dermed dokumenteres forskellen mellem en ugyldig grundstruktur, som stopper filen, og en lokal feltfejl, som ikke behøver stoppe andre poster.

Genbrug af en leverandørprofil på en ændret filstruktur dækkes i browserflowet. En gemt profil forventer feltet `old_price`, som ikke findes i den nye fil. ProductSync viser det manglende feltnavn og åbner feltkontrollen, mens de fire genkendte forbindelser fortsat kan anvendes. Fraværet bliver dermed ikke til en lydløs tom værdi.

## 7.4 Match og feltbeskyttelse

Matchtestene dokumenterer, at EAN og SKU behandles som tekst, så indledende nuller bevares. Ét entydigt EAN-match prioriteres, og SKU anvendes som fallback, når EAN ikke giver et anvendeligt resultat. Hvis EAN og SKU peger på forskellige destinationer, klassificeres varianten som tvetydig. Flere varianter vurderes uafhængigt, så et sikkert match ikke arves af en anden variant.

Feltbeskyttelsen er testet samlet fra konfliktpolitik over beslutning til ændringsplan. Salgspris og kategorier afviser leverandørvalget. Manglende EAN og billeder kan kun komme i planen efter sikkert match og aktive `use-supplier`-beslutninger. Hvis et almindeligt feltvalg mangler, blokeres godkendelsen uden at skabe en opdatering. Et eksplicit `keep-existing` registreres som bevaret, men bliver ikke til en skrivehandling.

Denne integration er stærkere end isolerede tests af en rullemenu, fordi den kontrollerer, at serverens feltpolitik fortsat gælder, når beslutningen omsættes til en plan. Resultatet var nul utilsigtede planhandlinger for de beskyttede felter i de definerede testcases.

## 7.5 Godkendt udførelse og friskhed

En flerhandlingsintegrationstest sammenholder en persistent, godkendt plan med de handlinger, der når executoren. For flere beskrivelsesændringer udføres præcis ét kald pr. godkendt snapshot og i den forventede rækkefølge. Hvis et snapshot er ændret, afvises kørslen før første adapterkald. Testen viser dermed, at browseren ikke kan udvide skriveomfanget efter godkendelsen.

Friskhedstesten starter med en gemt og godkendt kørsel og genlæser beskrivelsen gennem den rigtige adaptergrænse. Når PrestaShop-værdien er nyere end planens forventede førværdi, registreres `DESTINATION_VALUE_CHANGED`. Handlingen afsluttes som blokeret, og testen bekræfter, at der ikke sendes en `PATCH`. Resultatet dokumenterer hele sikkerhedskæden for beskrivelsesexecutoren, ikke kun den rene sammenligningsfunktion.

Evidensen gælder ikke automatisk for alle felter i den brede model. Beskrivelse er den eneste generelle opdatering af eksisterende produkter med fuldt dokumenteret executorflow. Nye felter skal have deres egen PrestaShop-semantik, friskhedslæsning, minimal skrivning og efterverifikation, før de kan få samme status.

## 7.6 Delvise fejl og selektivt genforsøg

En integrationstest med to uafhængige handlinger simulerer, at den ene gennemføres, mens den anden fejler. Den gennemførte handling bevares som succes, den anden får klassificeret fejl, og den samlede kørsel bliver `partially-failed`. Fejlen skjules således ikke som fuld succes og ændrer heller ikke en tidligere succes til fiasko.

Det efterfølgende genforsøg oprettes som en ny kørsel med reference til originalen og indeholder kun den fejlede handling. Den gennemførte handling kopieres ikke. Repositorykontrollen verificerer desuden idempotent forberedelse og afvisning af modstridende gentagelser mod rigtig MySQL-persistens. PrestaShop kontaktes ikke i denne databasekontrol.

Genoptagelsestestene dækker afbrud på begge sider af den lokale resultatlagring. Hvis målværdien allerede findes eksternt, registreres succes uden en ny skrivning. Hvis handlingsresultatet allerede er gemt, men den samlede kørsel stadig står som `running`, udføres kun den deterministiske afslutning. Resultaterne reducerer risikoen for dubletter efter proces- eller netværksafbrydelse, men kan ikke skabe en atomisk transaktion på tværs af ProductSync og PrestaShop.

## 7.7 Restriktiv produktoprettelse

Produktoprettelsen er undersøgt på flere niveauer. Enhedstests dækker oprettelsesplan og executor. Orkestreringstests dækker korrekt aktør, persistent handling, klassificerede PrestaShop-fejl og skjulte interne fejldetaljer. En MySQL-kontrol simulerer hele forløbet med rigtig persistens og verificerer produkt med to kombinationer uden live-skrivning.

Den efterfølgende, eksplicit godkendte live-test mod PrestaShop 9.2.1 afdækkede først en fejl efter oprettelsen af produktet og den første kombination. En skrivefri diagnose viste den eksisterende inaktive, skjulte og ikke-bestilbare kladde samt PrestaShops konkrete kombinations- og lagerformat. Efter rettelse blev den eksisterende kladde genoptaget frem for oprettet igen. Slutdiagnosen verificerede ét produkt og to kombinationer med lager nul.

Forløbet er relevant, fordi en simpel happy-path-test ikke ville have vist adfærden efter delvis ekstern oprettelse. Resultatet dokumenterer restriktive standarder, observerbar genoptagelse og efterverifikation i det lokale testmiljø. Funktionen er fortsat deaktiveret som standard og dokumenterer ikke generel produktionskompatibilitet.

## 7.8 Credential- og adgangsgrænser

En samlet integrationstest fører unikke markører for password, PrestaShop-API-nøgle og sessionstoken gennem centrale fejlgrænser. Markørerne må ikke optræde i HTTP-svar, adapterfejl, logoutput eller det auditresultat, der sendes til databaselaget. Testen bestod for de undersøgte grænser.

HTTP-tests dækker desuden manglende session, medarbejder- og administratorrolle samt ejerskab på beskyttede endpoints. Brugeridentiteten udledes fra sessionen og kan ikke erstattes af et bruger-id i requesten. Testen reducerer risikoen for klientmanipulation, men produktionsdrift ville fortsat kræve HTTPS, sikre cookies, egentlig hemmelighedshåndtering og operationel logkontrol.

## 7.9 Auditkæde

En særskilt MySQL-kontrol gemmer og genlæser en sammenhængende kæde bestående af personlig bruger, manuel matchbeslutning, konfliktvalg med sammenligningssnapshot, godkendt plan, kørsel, handling, resultat og tidsstempler. Kæden verificeres gennem de relationer og id'er, som den almindelige implementering anvender. Kontrollen udfører ingen PrestaShop-skrivning og rydder sine egne diagnoseposter op.

Resultatet viser, at en gennemført eller blokeret handling kan føres tilbage til det beslutningsgrundlag og den servervaliderede aktør, der skabte den. Det beviser ikke manipulationssikker lagring mod en privilegeret databaseadministrator; backup, adgangslog og integritetskontrol er fortsat produktionskrav.

## 7.10 Kapacitet

Kapacitetstesten genererer deterministisk 7.500 variantposter fordelt på 3.750 produktgrupper med ni repræsentative felter. Testen fører dem gennem parsing, validering og normalisering og kontrollerer både optællinger og første og sidste variant, så en hurtig kørsel ikke kan skjule datatab.

En isoleret lokal måling på Windows med Node.js 24.22.2 og Vitest 5.0.5 behandlede posterne på 408 ms med 229,8 MiB maksimal RSS. I den senere samlede parallelle regression blev den samme kapacitetstest målt til 781 ms og 209,9 MiB maksimal RSS. Variationerne viser, at tiden påvirkes af testmiljø og samtidig belastning. Begge kørsler afsluttede over det fastsatte behov på mindst 7.500 poster uden datatab eller nedbrud.

Målingen omfatter ikke netværkstiden til et fuldt PrestaShop-katalog eller en produktionsserver med samtidige brugere. Den dokumenterer kapaciteten af det afgrænsede import- og normaliseringsforløb i udviklingsmiljøet.

## 7.11 Vurdering mod problemformuleringen

For pålidelig synkronisering dokumenterer testen korrekt status pr. handling, fejlisolering, indholdsbundet udførelse og selektivt genforsøg. Pålideligheden er stærkt demonstreret for de understøttede kørselstyper, men feltændringer og produktoprettelser udføres bevidst i separate kørsler.

For beskyttelse af eksisterende data dokumenterer testen feltpolitik, fravalg af uvalgte ændringer, friskhedsblokering, credential-grænser og audit. Den fulde skriveevidens er smallere end konflikt- og planmodellen og gælder især beskrivelsesopdatering samt restriktiv produktoprettelse.

For konflikthåndtering dokumenterer de tekniske tests, at systemets valgmuligheder og planer følger reglerne. Om brugeren forstår valgene kan imidlertid ikke afgøres af disse tests alene og behandles i næste kapitel gennem den opgavebaserede brugerevaluering.

Samlet viser resultaterne, at problemformuleringens tekniske tilgang er realiserbar inden for MVP-afgrænsningen. Resultaterne er ikke en sikkerhedsgodkendelse eller dokumentation for produktionsmodenhed. De stærkeste påstande er knyttet til konkrete tests, den lokale PrestaShop 9.2.1 og den versionsbestemte kode, mens uafprøvede versioner, bredere feltskrivning og produktionsdrift forbliver begrænsninger.

## Kildegrundlag for kapitlet

Kapitlet bygger på Bilag C og E, `docs/testing/test-strategy.md`, `test-evaluation-matrix.md`, `mvp-evaluation.md`, de udpegede integrations- og databasekontroller i bilagsoversigten samt de registrerede samlede testresultater. Den endelige rapport skal angive afleveringscommit eller release-tag, dato og relevante miljøversioner, så resultaterne knyttes til én entydig version.
