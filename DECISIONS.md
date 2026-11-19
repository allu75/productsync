# Beslutningslog

Loggen fastholder projektets vigtigste valg og deres begrundelser. Nye beslutninger tilføjes nederst; eksisterende poster ændres kun, hvis status eller konsekvenser skal præciseres.

Status kan være `Accepteret`, `Foreslået`, `Erstattet` eller `Afvist`.

## D-001 — Projektet er en selvstændig webbaseret integrationsløsning

- **Dato:** Aftalt før 29. oktober 2026
- **Status:** Accepteret
- **Beslutning:** ProductSync udvikles som et selvstændigt webbaseret system og ikke som en funktion, der bygges direkte ind i PrestaShop.
- **Begrundelse:** Det understøtter en generisk integrationsmotor, en tydelig brugerrejse og mulighed for at holde platformspecifik kode isoleret.
- **Konsekvens:** Kommunikation med PrestaShop placeres bag en adapter.

## D-002 — PrestaShop er første destinationsplatform

- **Dato:** Aftalt før 29. oktober 2026
- **Status:** Accepteret
- **Beslutning:** Den konkrete bachelorversion integrerer med PrestaShop.
- **Begrundelse:** Projektet skal demonstrere et realistisk, komplet integrationsforløb, samtidig med at den generiske kerne kan diskuteres og evalueres.
- **Konsekvens:** Andre platforme ligger uden for første versions scope.

## D-003 — CSV og XML understøttes som leverandørformater

- **Dato:** Aftalt før 29. oktober 2026
- **Status:** Accepteret
- **Beslutning:** Systemet skal kunne importere produktdata fra CSV og XML.
- **Begrundelse:** Formaterne repræsenterer almindelige, men strukturelt forskellige leverandørfeeds og er egnede til at afprøve den generiske importarkitektur.
- **Konsekvens:** Parserne skal levere data til samme normaliserede model og ikke kobles direkte til PrestaShop.

## D-004 — Eksisterende produktdata beskyttes som et centralt designmål

- **Dato:** Aftalt før 29. oktober 2026
- **Status:** Accepteret
- **Beslutning:** ProductSync må ikke behandle synkronisering som ukritisk overskrivning. Forskelle skal vises, regler skal være tydelige, og risikable ændringer skal kunne kræve brugerens godkendelse.
- **Begrundelse:** Databeskyttelse er en del af den godkendte problemformulering og afgørende for en pålidelig integration.
- **Konsekvens:** Preview, feltregler, konfliktklassifikation, validering og logning bliver centrale funktioner.

## D-005 — Produktmatch og konfliktbehandling er selvstændige ansvar

- **Dato:** Aftalt før 29. oktober 2026
- **Status:** Accepteret
- **Beslutning:** Det skal være tydeligt adskilt, om systemet har fundet det rigtige produkt, og om værdierne på det matchede produkt er i konflikt.
- **Begrundelse:** Et usikkert match og en uenighed mellem to kendte produkter er forskellige problemer og kræver forskellige brugerbeslutninger.
- **Konsekvens:** Matchresultater skal kunne udtrykke sikkerhed eller årsag, før data sammenlignes og ændringer foreslås.

## D-006 — UI/UX er en bærende del af løsningen

- **Dato:** Aftalt før 29. oktober 2026
- **Status:** Accepteret
- **Beslutning:** Brugergrænsefladen skal aktivt støtte opsætning, overblik, review og konfliktløsning.
- **Begrundelse:** Brugeren skal kunne forstå datakonflikter og konsekvenserne af sine valg; det kan ikke løses alene med en teknisk integrationsmotor.
- **Konsekvens:** Brugerflows, prototyper og evaluering planlægges på lige fod med backend-arbejdet.

## D-007 — Brugeren skriver selv applikationen

- **Dato:** Aftalt før 29. oktober 2026
- **Status:** Accepteret
- **Beslutning:** Codex og ChatGPT anvendes til sparring, afgrænsede forslag, review, fejlsøgning, tests og dokumentation, men skal ikke generere hele applikationen.
- **Begrundelse:** Bachelorprojektet skal dokumentere brugerens egen læring, forståelse og faglige ansvar.
- **Konsekvens:** Væsentlig AI-assistance registreres i `AI-LOG.md`, og kode accepteres først, når brugeren forstår og har vurderet den.

## D-008 — Den godkendte problemformulering fastholdes

- **Dato:** Bekræftet før 29. oktober 2026
- **Status:** Accepteret
- **Beslutning:** Projektet arbejder ud fra problemformuleringen i `PROJECT.md`.
- **Begrundelse:** Den samler projektets tre centrale hensyn: pålidelig synkronisering, beskyttelse af eksisterende data samt brugerens identifikation og håndtering af konflikter.

## D-009 — TypeScript, Node.js/Express samt Vue med Vite vælges som teknisk grundlag

- **Dato:** 2026-10-29
- **Status:** Accepteret
- **Beslutning:** Backend udvikles med Node.js og Express, frontend udvikles med Vue.js og Vite, og TypeScript anvendes på tværs af frontend og backend. Koden versionsstyres med Git og placeres på GitHub.
- **Begrundelse:** Teknologierne er kendt fra uddannelsen, så projektets tid kan bruges på integrations-, data- og UX-problemer frem for på at lære en helt ny grundstak. Vite er Vue-projektets officielle anbefaling til nye projekter og leverer udviklingsserver og produktionsbuild. TypeScript giver desuden eksplicitte datakontrakter, hvilket er nyttigt ved import, normalisering og kommunikation med PrestaShop.
- **Alternativer:** JavaScript uden TypeScript samt andre backend- og frontend-frameworks. De giver ikke en tydelig fordel, der opvejer brugerens eksisterende erfaring og projektets begrænsede tid.
- **Konsekvens:** Delte datatyper kan overvejes, men frontend og backend må ikke blive unødigt tæt koblede. Database, dataadgang, tests, deployment og repository-struktur kræver stadig særskilte beslutninger.

## D-010 — MySQL vælges som database

- **Dato:** 2026-10-29
- **Status:** Accepteret
- **Beslutning:** ProductSync anvender MySQL som relationel database.
- **Begrundelse:** Projektets centrale data har klare relationer mellem blandt andet leverandører, importkørsler, produkter, match, konflikter, ændringsforslag og synkroniseringsresultater. MySQL understøtter disse behov, transaktioner og nødvendige integritetsregler. Brugeren har samtidig mest erfaring med MySQL, hvilket mindsker implementeringsrisikoen uden at gå på kompromis med de identificerede krav.
- **Alternativer:** PostgreSQL blev overvejet og ville også være velegnet, blandt andet ved mere avanceret brug af JSON og databasespecifikke funktioner. Der er endnu ikke identificeret et krav i bachelorprojektets scope, som gør disse fordele nødvendige. En dokumentdatabase blev fravalgt som primær database, fordi kerneinformationen er relationel og kræver tydelig konsistens og sporbarhed.
- **Konsekvens:** Datamodellen skal bruge relationer, constraints og transaktioner aktivt. Fleksible rå importdata kan gemmes separat fra den validerede, normaliserede domænemodel. Valg af dataadgangsteknologi træffes særskilt.

## D-011 — Kysely vælges til dataadgang

- **Dato:** 2026-10-29
- **Status:** Accepteret
- **Beslutning:** Backend anvender Kysely som typesikker SQL query builder og `mysql2` som driver til MySQL.
- **Begrundelse:** Kysely passer direkte til TypeScript og MySQL, understøtter transaktioner og migrations og bevarer en tæt forbindelse til almindelige SQL-begreber. Det giver compile-time kontrol uden at skjule databasens relationer og forespørgsler bag et tungt ORM-lag. Det passer til bachelorprojektets læringsmål og behovet for at kunne forklare dataintegritet og transaktioner.
- **Alternativer:** Prisma blev fravalgt, fordi den aktuelle hovedversion ikke understøtter MySQL. Drizzle blev fravalgt på nuværende tidspunkt, fordi den officielle MySQL-opsætning anvender release-candidate-pakker. Sequelize blev fravalgt, fordi den officielle dokumentation beskriver TypeScript-understøttelsen som delvist igangværende og kræver mere manuel typedeklaration. Direkte brug af `mysql2` ville give fuld kontrol, men mindre typesikkerhed i forespørgslerne.
- **Konsekvens:** Brugeren skal stadig forstå SQL, relationer, constraints og transaktioner. Databasetyper og migrations skal være versionsstyrede. Kysely-typer må ikke forveksles med domænemodeller eller API-kontrakter.

## D-012 — ProductSync bygges som en modulær monolit i ét repository

- **Dato:** 2026-10-29
- **Status:** Accepteret
- **Beslutning:** Vue-frontend og Express-backend placeres i samme repository som separate applikationer. Backenden bygges som én deploybar applikation, men opdeles i forretningsmoduler såsom leverandører, import, produkter, matching, konflikter og synkronisering. Frontend og backend kommunikerer via et REST-API.
- **Begrundelse:** Arkitekturen giver klare faglige grænser og mulighed for isoleret test uden drifts- og integrationskompleksiteten fra microservices. Ét repository gør projektet overskueligt for én udvikler og ligner den kendte full-stack-arbejdsform fra Modulex, men gør backendens modulgrænser mere eksplicitte.
- **Alternativer:** En traditionel lagdelt monolit ville være enklere i starten, men kan sprede én funktion over mange globale mapper. Microservices og flere repositories blev fravalgt, fordi de øger deployment, netværk, fejlhåndtering og koordinering uden et dokumenteret behov i projektets scope.
- **Konsekvens:** Modulerne skal have tydelige ansvar og må ikke omgå hinandens offentlige grænser. PrestaShop placeres bag en adapter. Kysely og databaseobjekter forbliver i backend, mens en lille `contracts`-pakke kun må dele relevante API-typer og validering. En jobkø eller separat worker tilføjes kun, hvis målinger eller realistiske kørsler viser et behov.

## D-013 — Databaseskemaet ændres gennem versionsstyrede migrationer

- **Dato:** 2026-10-29
- **Status:** Accepteret
- **Beslutning:** Alle ændringer af MySQL-skemaet udføres gennem nummererede Kysely-migrationer i repositoryet. Migrationerne køres i rækkefølge mod udviklings-, test- og senere produktionsmiljøer. Kyselys `Database`-interface genereres ved introspektion af en database, hvor alle migrationer er anvendt.
- **Begrundelse:** Migrationerne giver en læsbar og reproducerbar historik over skemaet. Generering fra det faktiske skema reducerer risikoen for forskelle mellem MySQL og TypeScript-typerne. Kyselys officielle dokumentation anbefaler automatisk generering af `Database`-interfacet til produktionsapplikationer.
- **Alternativer:** Manuelt vedligeholdte TypeScript-tabeller blev fravalgt som hovedstrategi, fordi de kan komme ud af takt med databasen. Automatisk schema-push uden migrationshistorik blev fravalgt, fordi ændringerne bliver sværere at gennemgå, forklare og gentage sikkert.
- **Konsekvens:** Direkte manuelle skemaændringer i MySQL må ikke være en normal arbejdsgang. En skemaændring består af migration, anvendelse på lokal database, regenerering af databasetyper og relevante tests. Genererede databasetyper er infrastrukturtyper og må ikke bruges direkte som API-kontrakter eller domænemodeller. Det konkrete codegen-værktøj og politikken for at committe output bekræftes under projektopsætningen.

## D-014 — Vitest og Playwright anvendes som testværktøjer

- **Dato:** 2026-10-29
- **Status:** Accepteret
- **Beslutning:** Vitest anvendes til enheds-, komponent- og integrationstests. Playwright anvendes til et begrænset antal kritiske end-to-end-tests i en rigtig browser.
- **Begrundelse:** Vitest passer direkte til TypeScript, Vue og Vite og giver hurtig feedback på import, normalisering, matching, konfliktregler, services og UI-komponenter. Playwright kan kontrollere, at de vigtigste brugerflows fungerer gennem frontend, API og database og kan dokumentere fejl med traces og screenshots.
- **Alternativer:** Kun manuelle tests blev fravalgt, fordi de er svære at gentage og ikke beskytter mod regressioner. Kun end-to-end-tests blev fravalgt, fordi de er langsommere og gør det vanskeligere at lokalisere fejl. Andre test runners ville kunne løse opgaven, men giver ingen tydelig fordel i den valgte Vue/Vite-stack.
- **Konsekvens:** Størstedelen af testsuiten skal være hurtige Vitest-tests omkring risikofyldt forretningslogik. Playwright reserveres til få centrale flows såsom import, konfliktbehandling, godkendelse og synkronisering. PrestaShop-fejl skal kunne simuleres kontrolleret. Testdækning bruges som indikator og ikke som erstatning for relevante testscenarier.

## D-015 — Repositoryet organiseres med npm workspaces

- **Dato:** 2026-10-30
- **Status:** Accepteret
- **Beslutning:** ProductSync placeres i ét GitHub-repository med npm som package manager. `apps/web`, `apps/api` og `packages/contracts` oprettes som npm workspaces. Repositoryet bruger én `package-lock.json`.
- **Begrundelse:** Brugeren har erfaring med npm, og npm workspaces kan installere, forbinde og køre scripts på tværs af projektets få pakker uden et ekstra monorepo-værktøj. Hvert workspace kan bevare egne runtime-afhængigheder, mens roden tilbyder enkle fælles kommandoer.
- **Alternativer:** Separate repositories blev fravalgt, fordi frontend, backend og kontrakter udvikles samlet af én person. pnpm eller Yarn workspaces kunne løse samme opgave, men giver ikke en nødvendig fordel i dette projekt. Nx og Turborepo blev fravalgt foreløbigt, fordi avanceret build-orkestrering og remote caching ikke er dokumenterede behov.
- **Konsekvens:** Afhængigheder skal installeres i det workspace, der ejer dem. Rodens `package.json` markeres privat og indeholder workspace-definitioner og få fælles scripts. Et ekstra monorepo-værktøj indføres kun, hvis opbygning eller CI senere viser et konkret problem.

## D-016 — TypeScript og Zod anvendes til API-kontrakter

- **Dato:** 2026-10-30
- **Status:** Accepteret
- **Beslutning:** TypeScript anvendes på både frontend og backend. Zod 4 anvendes til runtime-validering af delte request-, response- og fejlkontrakter i `packages/contracts`. TypeScript-typer udledes fra Zod-schemaerne, hvor det er relevant.
- **Begrundelse:** TypeScript opdager fejl i projektets egen kode under udvikling, men kan ikke validere data ved runtime. Zod kontrollerer data fra eksempelvis browseren ved API-grænsen og kan samtidig levere de statiske typer, så schema og type ikke vedligeholdes separat.
- **Alternativer:** JavaScript uden statiske typer blev fravalgt, fordi ProductSync flytter komplekse data gennem mange trin og har høj risiko ved forkerte antagelser. Manuelt duplikerede TypeScript-typer og valideringsfunktioner blev fravalgt, fordi de kan komme ud af takt. Validering kun i Vue blev fravalgt, fordi API'et også kan kaldes uden om frontenden.
- **Konsekvens:** Express validerer alle indgående API-data. Vue kan genbruge relevante schemaer til hurtig formularfeedback. Zod-schemaer må ikke overtage database-constraints eller forretningsregler, der kræver domæneviden eller databaseopslag. Database-, leverandør- og PrestaShop-schemaer forbliver private i backenden.

## D-017 — Udviklingsrækkefølgen prioriterer tidlige risici

- **Dato:** 2026-10-30
- **Status:** Accepteret
- **Beslutning:** ProductSync udvikles i ni overordnede trin: projektfundament; risikoprototyper; login- og auditfundament; import og validering; variantmatch; konflikter; ændringsplan og synkronisering; resultat og genforsøg; samlet UX-evaluering og Should-funktioner.
- **Begrundelse:** PrestaShop-integrationen, adgangskontrol og audit påvirker arkitekturen og indebærer væsentlig projektrisiko. De skal derfor afprøves eller grundlægges før det fulde brugerflow bygges.
- **Alternativer:** En ren lag-for-lag-udvikling med hele brugergrænsefladen eller hele importmotoren først blev fravalgt, fordi kritiske integrationsbegrænsninger da opdages sent. Login og audit til sidst blev fravalgt, fordi brugeridentitet ellers skal eftermonteres i væsentlige handlinger.
- **Konsekvens:** Den komplette brugeradministration behøver ikke være færdig tidligt, men backend-beskyttelse, brugeridentitet og auditstruktur etableres før væsentlige handlinger. Hvert udviklingstrin forbereder samtidig de relevante tests i test- og evalueringsmatrixen.

## D-018 — Node 24 LTS og lokal MySQL anvendes i udviklingsmiljøet

- **Dato:** 2026-10-30
- **Status:** Accepteret
- **Beslutning:** Repositoryet understøtter Node.js 24 LTS. Udviklingsdatabasen afvikles som en lokal MySQL-installation på Windows frem for i Docker.
- **Begrundelse:** Node 24 er en moden LTS-linje, som allerede er installeret, og reducerer risikoen ved et unødvendigt hovedversionsskift. Brugeren har erfaring med MySQL, mens Docker ikke er installeret; lokal MySQL giver derfor færre nye driftsdele i den første udviklingsfase.
- **Alternativer:** Node 26 LTS blev ikke valgt nu, fordi projektet ikke har et krav, der nødvendiggør den nyere hovedversion. Containerbaseret MySQL blev fravalgt til lokal udvikling, fordi Docker ellers kun ville blive indført for databasen. Docker kan stadig vurderes separat til et isoleret PrestaShop-testmiljø.
- **Konsekvens:** Den lokale Node-installation opdateres til nyeste sikkerhedsopdaterede 24.x LTS. MySQL installeres lokalt og konfigureres med en særskilt ProductSync-database og udviklingsbruger. Credentials gemmes kun lokalt gennem miljøvariabler og må ikke committes.

## D-019 — Kysely-databasetyper genereres med kysely-codegen

- **Dato:** 2026-10-31
- **Status:** Accepteret
- **Beslutning:** `kysely-codegen` anvendes til at generere `apps/api/src/db/generated.ts` fra det migrerede MySQL-skema.
- **Begrundelse:** Værktøjet understøtter MySQL og Kysely direkte og passer til den godkendte migration-first-strategi. Migrationerne forbliver skemaets autoritative kilde, mens typerne afspejler den database, der faktisk er migreret.
- **Alternativer:** Manuelt vedligeholdte databaseinterfaces blev fravalgt, fordi de kan komme ud af takt med migrationerne. En ORM, der genererer både schema og klient, blev fravalgt, fordi Kysely og migration-first allerede er valgt.
- **Konsekvens:** Efter en skemaændring køres migrationerne først og derefter codegen. Den genererede fil committes, så typeændringer kan gennemgås. Databasefelterne opbevares kun i den ignorerede lokale `.env`-fil, og codegen bygger forbindelses-URL'en i hukommelsen.

## D-020 — PrestaShop 9.2 er primært testmål, mens 1.7.8.11 er referencecase

- **Dato:** 2026-10-31
- **Status:** Accepteret
- **Beslutning:** ProductSyncs generiske motor er versionsuafhængig. PrestaShop-adapteren er versionsbevidst og testes primært mod PrestaShop 9.2. Praktikstedets PrestaShop 1.7.8.11 anvendes som reference for arbejdsgang og kan indgå som en supplerende kompatibilitetstest, hvis tiden tillader det.
- **Begrundelse:** Et nyt selvstændigt produkt bør ikke bindes teknisk til en forældet version alene, men integration kan heller ikke kaldes universel uden konkrete tests. Skellet gør det muligt at genbruge motoren og samtidig være præcis om dokumenteret adapterkompatibilitet.
- **Alternativer:** Kun 1.7.8.11 blev fravalgt som primært teknisk mål, fordi løsningen ellers bygges omkring en ældre referenceinstallation. En påstand om støtte til alle PrestaShop-versioner blev fravalgt, fordi den ikke kan dokumenteres inden for projektets scope.
- **Konsekvens:** Testmiljøet bruger en fast PrestaShop 9.2-version. Forbindelsen registrerer den observerede PrestaShop-version, og ukendte eller ikke-testede versioner håndteres tydeligt. Rapporten skelner mellem arkitektonisk udvidelighed og faktisk verificeret kompatibilitet.

## D-021 — PrestaShop-testmiljøet afvikles isoleret med Docker Compose

- **Dato:** 2026-10-31
- **Status:** Accepteret
- **Beslutning:** PrestaShop 9.2 og dens separate MySQL 8.0-testdatabase afvikles lokalt med Docker Desktop, WSL 2 og Docker Compose. ProductSyncs egen udviklingsdatabase forbliver den lokale MySQL 8.4-installation på Windows.
- **Begrundelse:** Et reproducerbart og isoleret miljø gør risikofyldte API- og synkroniseringstests mulige uden at påvirke ProductSyncs data eller en rigtig webshop. Adskillelsen gør det også tydeligt, hvilken database der tilhører henholdsvis systemet og integrationsmålet.
- **Alternativer:** En ekstern delt PrestaShop-installation blev fravalgt på nuværende tidspunkt, fordi den giver mindre kontrol over version, data og nulstilling. En manuel Windows-installation blev fravalgt, fordi PrestaShops officielle container-image giver en mere reproducerbar opsætning.
- **Konsekvens:** Compose-konfigurationen committes, mens credentials gemmes i en ignoreret lokal `.env`-fil. Kun PrestaShops webport publiceres på `127.0.0.1:8080`; testdatabasens porte publiceres ikke. Testmiljøets Docker-volumener kan nulstilles uafhængigt af `productsync_dev`.

## D-022 — Adapterens første snit bruger PrestaShop Webservice API

- **Dato:** 2026-10-31
- **Status:** Accepteret
- **Beslutning:** MVP-adapterens første snit bruger PrestaShops klassiske Webservice API med HTTP Basic Authentication. Hver forbindelse bruger en særskilt nøgle med mindst mulige rettigheder; den første lokale nøgle har kun `GET` til `products`.
- **Begrundelse:** Webservice API'et findes i både PrestaShop 9.2 og referenceversionen 1.7.8.11 og giver derfor et realistisk fælles integrationspunkt. Den nye Admin API i PrestaShop 9 er teknisk mere moderne, men ville gøre første adapterversion 9.x-specifik.
- **Alternativer:** PrestaShop 9 Admin API med OAuth2 blev vurderet, men udsættes som mulig senere adaptervariant. Direkte databaseadgang blev fravalgt, fordi den omgår platformens integrationsgrænse og kobler ProductSync til interne tabeller.
- **Konsekvens:** Nøgler opbevares kun som secrets uden for Git, sendes i `Authorization`-headeren og må ikke indgå i URL eller logs. Rettigheder udvides trinvist pr. dokumenteret operation. Lokal HTTP er kun tilladt i det isolerede testmiljø; eksterne miljøer kræver HTTPS.

## D-023 — MVP'en synkroniserer ét valgt målsprog pr. PrestaShop-forbindelse

- **Dato:** 2026-11-01
- **Status:** Accepteret
- **Beslutning:** Hver PrestaShop-forbindelse vælger ét aktivt målsprog. Alle lokaliserede produktkald bruger dette sprogs id eksplicit. Synkronisering af flere oversættelser for samme produkt er ikke en del af MVP'en, men kan prioriteres som en senere udvidelse, hvis tiden tillader det.
- **Begrundelse:** Ét eksplicit målsprog gør mapping, konfliktvisning og adapteradfærd deterministisk uden at gøre alle felter og brugerflows flerdimensionelle. Det reducerer projektrisikoen, samtidig med at datamodellen kan udvides senere.
- **Alternativer:** At stole på PrestaShops standardsprog blev fravalgt, fordi standardsprog og id varierer mellem installationer. Fuld flersproget synkronisering i MVP'en blev fravalgt på grund af den ekstra kompleksitet i mapping, validering, konflikter og UI.
- **Konsekvens:** Forbindelsesopsætningen skal hente aktive sprog og kræve et valg. Sprog-id må aldrig hardcodes globalt. Det lokale testmiljø bruger engelsk med id 1, mens andre forbindelser kan vælge eksempelvis dansk med et andet id.

## Beslutninger der mangler

Opret en ny nummereret post, når hvert punkt er afklaret:

- Databasetype og den første datamodel.
- Nødvendige PrestaShop Webservice-ressourcer, skriveoperationer og begrænsninger.
- Matchstrategi og regler for tvetydige match.
- Feltpolitik: automatiske, manuelt godkendte og beskyttede felter.
- Konflikttyper og prioritering i UI'et.
- Minimumskrav til audit-log, fejlhåndtering og eventuel rollback.
- Metode for brugerundersøgelse og UX-evaluering.
- Endelig MVP-afgrænsning og succeskriterier.

## D-024 — Første skriveoperation afprøves som en begrænset og reversibel PATCH

- **Dato:** 2026-11-01
- **Status:** Accepteret
- **Beslutning:** Det første skrive-spike anvender en separat lokal Webservice-nøgle med kun `GET` og `PATCH` til `products`. Spiket må kun ændre et ufarligt lokaliseret beskrivelsesfelt på et dedikeret, inaktivt testprodukt i PrestaShop 9.2. Den aktuelle værdi læses og kontrolleres umiddelbart før skrivning, resultatet læses tilbage, og den oprindelige værdi gendannes og verificeres bagefter.
- **Begrundelse:** En delvis `PATCH` begrænser ændringen til de eksplicit sendte felter og reducerer risikoen for at overskrive pris, EAN, kategorier, billeder eller andre eksisterende data. En særskilt nøgle og et særskilt testprodukt begrænser konsekvensen af fejl og gør forsøget reproducerbart.
- **Alternativer:** At udvide den eksisterende read-only-nøgle blev fravalgt for at bevare en tydelig rettighedsgrænse. Et fuldt `PUT` blev fravalgt i første skrive-spike, fordi hele produktrepræsentationen da skal håndteres korrekt. Skrivning mod PrestaShop 1.7.8.11 udsættes, da den dokumenterede Webservice-opdatering dér anvender fuld `PUT` frem for delvis `PATCH`.
- **Konsekvens:** Skrive-spiket understøtter kun den primære testversion PrestaShop 9.2. Koden skal kræve en separat skrivecredential, kontrollere forventet før-værdi, sende minimal XML, verificere efter-værdien og forsøge en kontrolleret gendannelse. Spiket må ikke bruges som generel synkroniseringsfunktion eller som dokumentation for skrivekompatibilitet med PrestaShop 1.7.

## D-025 — API-oprettede produkter behandles som utilgængelige kladder

- **Dato:** 2026-11-01
- **Status:** Accepteret
- **Beslutning:** Nye produkter oprettes med `active=false`, `visibility=none`, `available_for_order=false`, `show_price=false` og en teknisk prisplaceholder på 0. `state=1` anvendes som verificeret PrestaShop-standard. Produkttypen vælges ud fra den godkendte produktstruktur. Navn, URL-navn, hovedreference, kategori og afgiftsregelgruppe skal fremgå af den godkendte oprettelsesplan. Butiks-id hentes fra forbindelseskonteksten. EAN og billeder medtages kun efter eksplicit godkendelse.
- **Begrundelse:** Back Office oprettede ganske vist testproduktet inaktivt, men beholdt synlighed, bestillingsmulighed og prisvisning. ProductSyncs mere konservative kladdepolitik reducerer konsekvensen, hvis et ufærdigt produkt senere aktiveres uden fuld kontrol. Pris 0 er en teknisk placeholder og må ikke forveksles med leverandørens eller webshoppens salgspris.
- **Alternativer:** PrestaShops observerede Back Office-standarder blev fravalgt, fordi de gør produktet synligt og bestillingsklart straks ved aktivering. En fast standardkategori og afgiftsregelgruppe blev fravalgt, fordi de er lokale forretningsvalg. Automatisk aktivering blev allerede fravalgt i BR-010.
- **Konsekvens:** Oprettelsesplanen og UI'et skal kræve lokale valg, hvor de ikke kan udledes sikkert. Adapteren skal danne eksplicit XML ud fra den godkendte plan og må ikke kopiere leverandørens salgspris eller kategori. Medarbejderen færdiggør og aktiverer fortsat produktet i PrestaShop.

## D-026 — Første produktoprettelse bruger en engangs-POST med fast testreference

- **Dato:** 2026-11-01
- **Status:** Accepteret
- **Beslutning:** Det første oprettelsesspike bruger en midlertidig `POST`-rettighed til `products`, en fast reference `PRODUCTSYNC-CREATE-TEST`, verificeret version, eksakt dubletkontrol og én enkelt anmodning uden automatisk genforsøg. Produktet læses tilbage og kontrolleres mod D-025. Efter den vellykkede kørsel fjernes `POST`-rettigheden igen.
- **Begrundelse:** En fast reference og kontrol før skrivning begrænser risikoen for dubletter. Manglende automatisk genforsøg er vigtigt, fordi et netværkssvar kan gå tabt efter, at PrestaShop har oprettet produktet. Midlertidig mindst mulig rettighed begrænser testnøglens varige skriveadgang.
- **Alternativer:** Automatisk rollback med `DELETE` blev fravalgt, fordi det ville kræve en yderligere destruktiv rettighed. En tilfældig reference ved hver kørsel blev fravalgt, fordi gentagelser så kunne skabe skjulte dubletter. Permanent `POST`-rettighed blev fravalgt efter spiket.
- **Konsekvens:** Testprodukt 21 forbliver inaktivt som dokumenteret testdata, indtil det eventuelt slettes manuelt. Spiket dokumenterer teknisk oprettelse i 9.2.1, men er ikke i sig selv den generelle ProductSync-synkroniseringsfunktion. Produktionsflowet skal senere bruge gemte oprettelsesplaner, audit, brugerens godkendelse og kontrolleret fejlhåndtering.

## D-027 — Gruppering kræver en eksplicit transformeret hovedreference

- **Dato:** 2026-11-01
- **Status:** Accepteret
- **Beslutning:** Et valgt grupperingsfelt skal også være mappet til `group.externalGroupReference`. Den transformerede værdi bruges som grupperingsnøgle, og hver kildepost bliver én variant. Manglende eller ugyldige grupperingsværdier holdes som separate kandidater til manuel gruppering. Modstridende gruppeværdier registreres som problemer og overskrives ikke automatisk.
- **Begrundelse:** Reglen gør samlingen af varianter deterministisk og sporbar uden at gætte en hovedreference. Den beskytter samtidig mod, at produkter fejlagtigt blandes sammen, eller at leverandørdata skjult vinder ved en konflikt.
- **Alternativer:** Gruppering direkte på den rå værdi blev fravalgt, fordi eksempelvis trimning da ikke ville påvirke nøglen. Automatisk dannede hovedreferencer blev fravalgt, fordi de kan skjule usikre relationer. Første eller sidste værdi vinder ved konflikt blev fravalgt, fordi datatab da ikke bliver synligt.
- **Konsekvens:** Leverandørprofiler med automatisk gruppering skal indeholde den eksplicitte mapping. UI'et skal senere vise kandidater, der kræver manuel gruppering, og gruppeniveaukonflikter. Kandidatbyggeren bevarer feltfejl og proveniens uden at skrive til database eller PrestaShop.

## D-028 — Variantmatch prioriterer valideret EAN og eksakt SKU

- **Dato:** 2026-11-01
- **Status:** Accepteret
- **Beslutning:** Matching udføres selvstændigt pr. variant. Et gyldigt, entydigt EAN-8/EAN-13 prioriteres, hvorefter en eksakt, case-sensitiv SKU kan bruges som fallback. Ydre mellemrum fjernes, mens indledende nuller og øvrige tegn bevares. Dubletter og EAN/SKU, der peger på forskellige destinationer, klassificeres som tvetydige. Manglende match sendes til manuel behandling.
- **Begrundelse:** EAN er den stærkeste identifikator i referencecasen, men mangler på nogle leverandørposter. Kontrolciffer og eksakt sammenligning begrænser falske positive match. En konservativ SKU-regel undgår skjulte antagelser om leverandørernes formater.
- **Alternativer:** Match på navn eller attributter blev fravalgt som automatisk grundlag, fordi værdierne ikke er stabile eller nødvendigvis entydige. Case-insensitiv SKU og fjernelse af tegn blev fravalgt som global standard, fordi forskellige SKU'er kan blive slået sammen. Første fund ved dubletter blev fravalgt, fordi resultatet ikke er sikkert.
- **Konsekvens:** Matchresultatet registrerer status, årsag, normaliserede identifikatorer, kandidater og eventuel destination. Ugyldige EAN-værdier kan ikke skabe EAN-match, men deres valideringsårsag bevares. Manuel behandling og audit implementeres separat.

## D-029 — Manuelle matchvalg bevarer det automatiske matchgrundlag

- **Dato:** 2026-11-01
- **Status:** Accepteret
- **Beslutning:** En medarbejder kan vælge en eksisterende destination, markere varianten til oprettelse eller ignorere den i importkørslen. Kommandoen indeholder kun handling, destination og valgfri note. Backenden tilføjer bruger-id, tidspunkt, beslutnings-id og importkørsel og bevarer et uafhængigt øjebliksbillede af det automatiske matchresultat.
- **Begrundelse:** Den endelige beslutning skal kunne forklares og spores tilbage til både systemets forslag og den ansvarlige medarbejder. Serverejet auditkontekst forhindrer klienten i selv at angive en falsk bruger eller et falsk tidspunkt.
- **Alternativer:** At overskrive det automatiske matchresultat blev fravalgt, fordi matchgrundlaget da går tabt. At acceptere bruger-id og tidspunkt direkte fra klienten blev fravalgt af hensyn til auditintegritet. Kun at tillade manuelle valg ved tvetydige resultater blev fravalgt, fordi en medarbejder også skal kunne korrigere et tilsyneladende sikkert, men faktisk forkert match.
- **Konsekvens:** Den senere API-service skal hente brugeridentiteten fra sessionen og tidspunktet fra serveren. Beslutningen skal gemmes transaktionelt og indgå i audit-loggen. `create-new` er kun en beslutning om næste trin og opretter ikke i sig selv et produkt.

## D-030 — PrestaShop-kombinationer er selvstændige matchdestinationer

- **Dato:** 2026-11-01
- **Status:** Accepteret
- **Beslutning:** Et PrestaShop-standardprodukt uden kombinationer repræsenteres som én matchdestination. Har produktet kombinationer, repræsenteres hver kombination som en selvstændig destination, og hovedproduktets EAN/reference medtages ikke som en ekstra variantdestination.
- **Begrundelse:** ProductSync matcher på variantniveau. Hvis hovedproduktets identifikator samtidig blev behandlet som en variant, kunne leverandørdata blive knyttet til det forkerte niveau eller skabe kunstige dubletter.
- **Alternativer:** Altid at matche mod hovedproduktet blev fravalgt, fordi kombinationernes egne EAN- og SKU-værdier da ignoreres. At indeksere både hovedprodukt og kombinationer blev fravalgt, fordi det kan give tvetydighed, som alene skyldes datamodellen.
- **Konsekvens:** Adapteren skal først afgøre, om et produkt har kombinationer. Matchdestinationen bevarer produkt-id og eventuelt kombinations-id samt visningskontekst. Den lokale PrestaShop 9.2.1-kontrol gav 49 destinationer fra 21 produkter: 10 standardprodukter og 39 kombinationer.

## D-031 — Feltkonflikter er sikre som standard og følger eksplicitte feltregler

- **Dato:** 2026-11-01
- **Status:** Accepteret
- **Beslutning:** Alle feltforskelle bevarer som standard den eksisterende værdi. Tekniske data kan gennemgås samlet; beskrivelse og indkøbspris kræver særskilt godkendelse; salgspris og kategorier er låste; eksisterende EAN og billeder er låste; manglende EAN og billeder kan kun foreslås efter afklaret match og aktiv godkendelse; leverandørlager er informativt. Uafklarede match blokerer feltbehandling.
- **Begrundelse:** Felterne har forskellig forretningsmæssig risiko. En ensartet handling eller automatisk leverandørprioritet ville kunne overskrive lokale beslutninger og modarbejde problemformuleringens krav om databeskyttelse og brugerunderstøttelse.
- **Alternativer:** Automatisk anvendelse af alle leverandørforskelle blev fravalgt som usikkert. En enkelt generel godkendelsesgruppe blev fravalgt, fordi den skjuler forskellen mellem objektive produktegenskaber og lokale forretningsdata. At rydde felter ved manglende leverandørværdi blev fravalgt for at undgå utilsigtet datatab.
- **Konsekvens:** Sammenligningsresultatet skal altid indeholde gammel og ny værdi, klassifikation, årsag, standardhandling og tilladte handlinger. UI og senere ændringsplan må ikke åbne låste eller informative felter gennem generelle massehandlinger. Værdier normaliseres før sammenligning; skjult semantisk normalisering er ikke tilladt.

## D-032 — Konfliktbeslutninger kan ikke omgå feltpolitikken

- **Dato:** 2026-11-01
- **Status:** Accepteret
- **Beslutning:** Et feltvalg er enten `keep-existing` eller `use-supplier` og valideres mod den allerede klassificerede sammenlignings tilladte handlinger. Backenden tilføjer beslutnings-id, importkørsel, kandidat, kildevariant, destination, bruger-id og tidspunkt. Den valgte værdi og et uafhængigt øjebliksbillede af sammenligningen bevares.
- **Begrundelse:** UI-begrænsninger er ikke tilstrækkelig beskyttelse. Serverlogikken skal afvise en manipuleret anmodning, der forsøger at anvende leverandørdata på et beskyttet, informativt eller blokeret felt. Øjebliksbilledet gør beslutningen forklarlig og auditérbar.
- **Alternativer:** At stole på de knapper, som frontend viser, blev fravalgt som en utilstrækkelig sikkerhedsgrænse. Kun at gemme den valgte slutværdi blev fravalgt, fordi gammel værdi, leverandørværdi og klassifikation da går tabt. Klientejet bruger-id og tidspunkt blev fravalgt af hensyn til auditintegritet.
- **Konsekvens:** Den senere API-service skal genbruge beslutningsfunktionen og hente identitet fra sessionen og tid fra serveren. Beslutninger skal gemmes transaktionelt. Feltpolitikkens `allowedActions` er autoritativ og må ikke udvides af generelle massehandlinger.

## D-033 — En godkendelse låser den konkrete ændringsplan

- **Dato:** 2026-11-01
- **Status:** Accepteret
- **Beslutning:** Kun en plan i tilstanden `ready-for-approval` uden blokeringer kan godkendes. Godkendelsen kræver eksplicit bekræftelse, får bruger-id og tidspunkt fra backenden og bevarer både et øjebliksbillede og et deterministisk SHA-256-fingeraftryk af planen. En ændret plan passer ikke længere til godkendelsen og skal godkendes på ny.
- **Begrundelse:** En generel eller genanvendelig godkendelse ville kunne dække andre værdier end dem, medarbejderen faktisk gennemgik. Øjebliksbillede og fingeraftryk gør koblingen mellem brugerens valg og det efterfølgende skrivegrundlag entydig og auditérbar.
- **Alternativer:** Kun at gemme plan-id blev fravalgt, fordi planens indhold da kunne ændres under samme identitet. At lade klienten levere bruger-id eller tidspunkt blev fravalgt af hensyn til auditintegritet. At udføre planen direkte ved godkendelse blev fravalgt, så persistens, friskhedskontrol og kontrolleret udførelse kan udgøre separate sikkerhedstrin.
- **Konsekvens:** Godkendelsen skal senere gemmes transaktionelt. Før udførelse skal systemet kontrollere fingeraftrykket og derefter genlæse de aktuelle PrestaShop-værdier. En ændring af planen kræver en ny godkendelse.

## D-034 — Nyere destinationsværdier blokerer kun de berørte feltændringer

- **Dato:** 2026-11-01
- **Status:** Accepteret
- **Beslutning:** Umiddelbart før skrivning skal den aktuelle destinationsværdi sammenlignes med planens `expectedExistingValue`. En manglende, tvetydig eller ændret værdi blokerer den berørte feltændring og registreres med en konkret årsag. Uafhængige feltændringer kan fortsat klassificeres som klare, mens en ændret eller beskadiget godkendelsesplan afviser hele kontrolgrundlaget.
- **Begrundelse:** En medarbejder eller et andet system kan have forbedret produktdata efter planlægningen. Feltvis kontrol beskytter den nyere værdi uden at skjule status for resten af kørslen og understøtter projektets beslutning om kontrolleret fortsættelse ved delvise fejl.
- **Alternativer:** At stole på den tidligere læsning blev fravalgt, fordi det kan give tabte opdateringer. At stoppe alle uafhængige ændringer ved én nyere feltværdi blev fravalgt, fordi kørslen skal kunne fortsætte kontrolleret. At overskrive og blot logge forskellen bagefter blev fravalgt som utilstrækkelig databeskyttelse.
- **Konsekvens:** PrestaShop-adapteren skal senere genlæse værdien så tæt på skriveoperationen som muligt. Det blokerede felt skal vises som en ny konflikt, mens klare felter kan behandles og rapporteres separat. Kontrollen er ikke en database-transaktion på tværs af ProductSync og PrestaShop, men reducerer tidsvinduet for tabte opdateringer.

## D-035 — Friskhedsadapteren udvides felt for felt med eksplicit semantik

- **Dato:** 2026-11-01
- **Status:** Accepteret
- **Beslutning:** Den første direkte PrestaShop-friskhedskontrol understøtter kun beskrivelsen på et standardprodukt i det valgte sprog. Kombinationer og andre felter afvises eksplicit, indtil deres præcise repræsentation og eventuelle enhedskonvertering er fastlagt og testet.
- **Begrundelse:** PrestaShop fordeler data mellem produkt, kombination, associationer og konfigurerbare enheder. En generisk antagelse kan sammenligne forskellige betydninger, eksempelvis produktvægt og kombinationens vægtpåvirkning, og dermed give falsk sikkerhed.
- **Alternativer:** At hente `full` og mappe alle felter direkte blev fravalgt, fordi formatlighed ikke dokumenterer semantisk lighed. At behandle ikke-understøttede felter som manglende blev fravalgt, fordi en konfigurationsmangel da kan ligne en midlertidig læsefejl.
- **Konsekvens:** Ikke-understøttede planfelter stopper adapterkontrollen med en klassificeret fejl. Hvert nyt felt skal have dokumenteret mapping, normalisering og tests for både uændret og nyere destinationsværdi. Beskrivelsespiloten kan afprøves lokalt uden at skrive til PrestaShop.

## D-036 — Ændringsplan og godkendelse lagres som separate uforanderlige poster

- **Dato:** 2026-11-01
- **Status:** Accepteret
- **Beslutning:** Ændringsplanens dokument og indholdsfingeraftryk lagres i `change_plans`. Den eksplicitte godkendelse lagres separat med ansvarlig bruger, tidspunkt, samme planfingeraftryk og et godkendt planøjebliksbillede. Der tillades højst én godkendelse pr. plan.
- **Begrundelse:** Planen eksisterer før godkendelsen og kan være blokeret. Separate poster bevarer dette forløb og gør det muligt at dokumentere præcis, hvilken plan der senere blev godkendt, uden at overskrive den oprindelige planpost.
- **Alternativer:** Én tabel med nullable godkendelsesfelter blev fravalgt, fordi planens og godkendelsens forskellige livscyklusser da blandes sammen. Kun at gemme plan-id og fingeraftryk blev fravalgt, fordi det fulde auditgrundlag så afhænger af andre mutable data. Flere godkendelser på samme plan blev fravalgt i første version; en ændret plan skal have et nyt plan-id og godkendes på ny.
- **Konsekvens:** Repositorylaget skal være insert-orienteret og kontrollere, at planens dokument svarer til fingeraftrykket. Godkendelsen skal gemmes transaktionelt og må kun referere til en eksisterende, godkendelig plan. Bruger- og importkørselsrelationer får fremmednøgler, når de tabeller etableres.

## D-037 — Repositoryskrivninger er idempotente og dokumenter genvalideres

- **Dato:** 2026-11-02
- **Status:** Accepteret
- **Beslutning:** Gentagen lagring af samme plan eller godkendelse med identisk indhold returnerer den eksisterende post. Genbrug af samme plan-id med andet indhold eller en anden godkendelse af planen afvises. Plan og godkendelse gemmes i én transaktion, og JSON, indeksfelter samt fingeraftryk valideres igen ved genindlæsning.
- **Begrundelse:** Netværksfejl kan gøre det uklart, om en anmodning nåede databasen. Idempotens gør et sikkert genforsøg muligt uden dubletgodkendelser. Genvalidering forhindrer, at beskadigede eller manuelt ændrede databaseposter bruges som skrivegrundlag.
- **Alternativer:** At returnere databasefejl ved enhver gentagelse blev fravalgt, fordi klienten så ikke sikkert kan gentage en identisk anmodning. Upsert med overskrivning blev fravalgt, fordi en godkendt plan skal være uforanderlig. Kun at validere før indsættelse blev fravalgt, fordi databasedata også skal behandles som en sikkerhedsgrænse ved senere brug.
- **Konsekvens:** API-laget skal genbruge de idempotente repositoryfunktioner og må ikke opdatere planens JSON. En ændret plan får nyt id og ny godkendelse. En senere synkroniseringskørsel skal indlæse den validerede, gemte godkendelse frem for at stole på klientens kopi.

## D-038 — Synkroniseringsresultater registreres pr. godkendt planhandling

- **Dato:** 2026-11-02
- **Status:** Accepteret
- **Beslutning:** En synkroniseringskørsel indeholder én selvstændig handling pr. godkendt feltændring eller produktoprettelse. Handlingerne starter som `pending` og bevarer deres plansnapshot, kandidat, kildevarianter og eventuelle destination. Kørsel og handlinger har separate statusser, og en ny kørsel kan referere til en tidligere kørsel som genforsøg.
- **Begrundelse:** Projektets krav om at fortsætte efter enkeltfejl og vise præcise resultater kan ikke opfyldes med én samlet succesmarkering. Handlinger skal kunne lykkes, blokeres eller fejle uafhængigt og stadig spores til det godkendte grundlag.
- **Alternativer:** Én status pr. produkt blev fravalgt, fordi flere feltændringer kan få forskellige resultater. Én samlet logtekst blev fravalgt, fordi den ikke understøtter filtrering, genforsøg eller maskinel evaluering. At genbruge samme kørsel ved retry blev fravalgt, fordi historikken da overskrives.
- **Konsekvens:** Kørslens repository skal oprette alle handlinger transaktionelt og idempotent. Udførelseslaget skal opdatere hver handling separat og beregne samlet status ud fra delresultaterne. Et genforsøg får nyt run-id og en reference til den tidligere kørsel.

## D-039 — En forberedt kørsel dannes kun fra det gemte godkendelsesgrundlag

- **Dato:** 2026-11-02
- **Status:** Accepteret
- **Beslutning:** Repositoryet indlæser plan og godkendelse fra databasen og opretter kørsel samt alle handlinger i én transaktion. Samme run-id med identisk indhold er idempotent; andet indhold afvises. En retry får nyt run-id og må kun referere til en tidligere kørsel af samme plan.
- **Begrundelse:** Klienten må ikke kunne udskifte den plan, som medarbejderen godkendte. Transaktion og idempotens beskytter mod halve kørsler og usikre gentagelser efter netværksfejl, mens en særskilt retry bevarer historikken.
- **Alternativer:** At indsende hele planen ved kørselsstart blev fravalgt, fordi klientkopien kan være ændret. At overskrive en eksisterende kørsel blev fravalgt, fordi auditsporet da går tabt. At genbruge samme run-id ved retry blev fravalgt, fordi originalens resultat skal bevares.
- **Konsekvens:** Kørsel og handlinger genvalideres ved indlæsning mod den gemte plan og godkendelse. Statusovergange og PrestaShop-skrivninger skal bygges som et separat lag oven på den uforanderlige forberedelse.

## D-040 — Kørslens samlede resultat afledes af alle handlingsresultater

- **Dato:** 2026-11-02
- **Status:** Accepteret
- **Beslutning:** En handling går direkte fra `pending` til `succeeded`, `blocked` eller `failed` og kan kun afsluttes én gang. Kørslen afsluttes først, når alle handlinger har et resultat. Alle succeser giver `completed`; en blanding af succes og blokering/fejl giver `partially-failed`; ingen succeser giver `failed`.
- **Begrundelse:** Resultatet skal præcist vise, hvad der lykkedes og fejlede, samtidig med at uafhængige handlinger kan fortsætte. En deterministisk beregning forhindrer, at kørselsstatus modsiger handlingsloggen.
- **Alternativer:** At stoppe ved første fejl blev fravalgt i overensstemmelse med den godkendte fortsættelsespolitik. En manuelt angivet samlet status blev fravalgt, fordi den kan blive inkonsistent. At regne en helt blokeret kørsel som delvist mislykket blev fravalgt, fordi ingen ændring da lykkedes.
- **Konsekvens:** Backend ejer tidspunkter og statusovergange. Blokerede og fejlede handlinger skal have kode og meddelelse; succeser må ikke have en fejl. Repositorylaget skal senere håndhæve overgangen atomisk og afvise gentagen afslutning.

## D-041 — Statusovergange lagres atomisk og kan gentages sikkert

- **Dato:** 2026-11-02
- **Status:** Accepteret
- **Beslutning:** Hver statusovergang låser den berørte kørsel eller handling og opdaterer kun fra den forventede tidligere status. En identisk gentagelse accepteres som idempotent, mens et andet resultat under samme identitet afvises. Kørslens slutstatus beregnes fra de gemte handlingsresultater.
- **Begrundelse:** Afbrudte netværksforbindelser kan gøre det uklart, om et resultat blev gemt. Sikker gentagelse forebygger dubletbehandling, mens betingede opdateringer beskytter mod samtidige eller modstridende overgange.
- **Alternativer:** Ubetingede opdateringer blev fravalgt, fordi de kan overskrive et afsluttet resultat. At lade klienten angive samlet status blev fravalgt, fordi den kan modsige handlingerne. At behandle enhver gentagelse som fejl blev fravalgt, fordi et sikkert retry efter forbindelsesfejl da ikke er muligt.
- **Konsekvens:** Backend ejer status og tidspunkter. Repositoryet registrerer kun resultater og udfører ingen adapterhandling. Det senere udførelseslag skal levere en stabil handlingsidentitet og klassificerede fejl til repositoryet.

## D-042 — Første skriveexecutor afgrænses til én godkendt produktbeskrivelse

- **Dato:** 2026-11-02
- **Status:** Accepteret
- **Beslutning:** Første udførelsesadapter accepterer kun en godkendt plan med præcis én beskrivelsesændring på et standardprodukt og ingen produktoprettelser. Den kræver verificeret PrestaShop-version, genlæser beskrivelsen umiddelbart før skrivning, sender en minimal lokaliseret `PATCH` og genlæser værdien bagefter.
- **Begrundelse:** En smal vertikal funktion gør det muligt at evaluere hele sikkerhedskæden uden skjulte antagelser om kombinationer, enheder eller andre PrestaShop-felter. Efterverifikation opdager svar, hvor API-kaldet lykkes teknisk, men værdien ikke blev anvendt som forventet.
- **Alternativer:** En generisk feltskriver blev fravalgt, fordi felter har forskellig semantik og placering i PrestaShop. At stole på HTTP-succes uden genlæsning blev fravalgt som utilstrækkelig dokumentation. At udføre flere planhandlinger i første version blev fravalgt for at holde risiko og fejlsøgning afgrænset.
- **Konsekvens:** Andre felter, kombinationer, produktoprettelser og planer med flere handlinger afvises eksplicit. Næste orkestreringslag skal hente planen fra databasen og registrere adapterresultatet i kørselsrepositoryet. Lokal live-test må kun bruge det dedikerede inaktive testprodukt.

## D-043 — Orkestratoren bruger kun serverlagret kontekst og afslutter med et klassificeret resultat

- **Dato:** 2026-11-02
- **Status:** Accepteret
- **Beslutning:** Run-id er orkestratorens eneste reference til skrivegrundlaget. Plan, godkendelse og handlings-id indlæses fra databasen. Efter adapterkaldet registreres handlingen altid som `succeeded`, `blocked` eller `failed`, hvorefter kørslen afsluttes ud fra de gemte resultater.
- **Begrundelse:** Klienten må ikke kunne udskifte godkendt indhold under udførelse. En afsluttet resultatpost gør både succes, friskhedsblokering og teknisk fejl synlig og understøtter projektets krav om præcis rapportering efter fortsat kørsel.
- **Alternativer:** Klientleveret plan og godkendelse blev fravalgt som en omgåelse af persistensgrænsen. At lade adapterfejl afbryde uden resultatregistrering blev fravalgt, fordi kørslen da forbliver uforklarligt uafsluttet. Rå ukendte fejltekster blev fravalgt af hensyn til sikkerhed og stabil UI-kommunikation.
- **Konsekvens:** Kendte PrestaShop-fejl og friskhedsblokeringer får stabile koder; ukendte fejl gemmes med en generisk meddelelse. Før live-kørsel skal genoptagelse efter et muligt udfald mellem ekstern skrivning og lokal resultatlagring afklares og testes.

## D-044 — Genoptagelse verificerer observeret tilstand før nyt adapterkald

- **Dato:** 2026-11-02
- **Status:** Accepteret
- **Beslutning:** En `running` beskrivelseskørsel med en ventende handling må genoptages. Hvis PrestaShop allerede indeholder præcis den godkendte målværdi, registreres succes uden ny `PATCH`. Hvis handlingsresultatet allerede er gemt, springes adapteren helt over, og kun kørslen afsluttes.
- **Begrundelse:** En forbindelse kan afbrydes efter ekstern skrivning eller efter lokal resultatlagring. Uden observeret genkontrol kan et retry enten sende en unødvendig dobbeltændring eller efterlade kørslen permanent åben.
- **Alternativer:** Blind gentagelse af `PATCH` blev fravalgt som usikker. At markere den allerede nye værdi som konflikt blev fravalgt, fordi det godkendte mål allerede er opnået. Automatisk rollback blev fravalgt; første niveau er fortsat fremadrettet genoptagelse og præcis audit.
- **Konsekvens:** Den første executor er sikkert genoptagelig for en idempotent beskrivelsesmålværdi. Andre adapteroperationer skal definere deres egen observerbare idempotensregel, før de kobles til automatisk genforsøg. Plan, godkendelse og handlingssnapshot genvalideres fortsat fra databasen.

## D-045 — Live-diagnosen er eksplicit, målbegrænset og bevarer auditsporet

- **Dato:** 2026-11-02
- **Status:** Accepteret
- **Beslutning:** Live-diagnosen kræver kommandoflaget `--confirm-live-write`, finder produktet via den faste reference `PRODUCTSYNC-WRITE-TEST` og stopper, hvis produktet er aktivt. Den læser den aktuelle beskrivelse som planens før-værdi, skriver en ny tidsstemplet testbeskrivelse og bevarer plan, godkendelse, kørsel og handlingsresultat i ProductSync-databasen.
- **Begrundelse:** En reel vertikal verifikation kræver en observerbar ekstern ændring, men må ikke kunne ramme et vilkårligt eller aktivt produkt. Det bevarede auditspor dokumenterer sammenhængen mellem før-værdi, godkendelse, skrivning og resultat.
- **Alternativer:** Automatisk valg af produkt-id blev fravalgt som farligt. Automatisk rollback blev fravalgt, fordi det ville skjule den verificerede sluttilstand og kræve en ekstra ekstern skrivning. Automatisk sletning af auditposter blev fravalgt, fordi live-testens dokumentationsværdi da går tabt.
- **Konsekvens:** Testproduktets beskrivelse forbliver den nye testværdi efter en vellykket kørsel. Scriptet må kun køres efter særskilt brugeraccept og med den lokale skrive-nøgle. Resultatet skal efterfølgende kontrolleres både i PrestaShop og ProductSyncs database.

## D-046 — API-identitet må kun komme fra serverens autentificeringskontekst

- **Dato:** 2026-11-02
- **Status:** Accepteret
- **Beslutning:** Plan- og resultatlæsning kræver et personligt login. Operatør og administrator må læse; kun administrator må udføre en kørsel. Bruger-id og rolle hentes fra serverens autentificeringsmiddleware og accepteres ikke fra request-body eller vilkårlige headers. Udførelse kræver desuden `{ "confirm": true }`.
- **Begrundelse:** Auditsporet mister sin værdi, hvis klienten selv kan påstå at være en anden bruger. Planer og kørselsresultater indeholder også forretningsdata, som ikke bør være offentligt læsbare. Eksplicit bekræftelse mindsker risikoen for et utilsigtet klik eller automatisk request.
- **Alternativer:** Et fælles administrativt login blev tidligere erstattet af personlige logins. En midlertidig `X-User-Id`-header blev fravalgt, fordi den kan forfalskes. At montere skrive-API'et før loginlaget blev fravalgt som en farlig genvej.
- **Konsekvens:** Routeren forbliver afhængighedsinjiceret og umonteret i produktionsserveren, indtil session og roller er implementeret. Autentificeringsmiddleware er den eneste komponent, der må sætte requestens actor-kontekst. Udførelseslaget kontrollerer samtidig actor mod kørslens gemte initiativtager.

## D-047 — Adgangskoder hashes med scrypt, og sessionstokens gemmes kun som hash

- **Dato:** 2026-11-02
- **Status:** Accepteret
- **Beslutning:** Personlige konti bruger normaliserede e-mailadresser og adgangskoder afledt med Nodes `scrypt` samt en tilfældig salt. Browsersessioner bruger kryptografisk tilfældige, uigennemsigtige tokens; kun SHA-256-hash af tokenet gemmes i MySQL. Cookien skal være `HttpOnly`, `SameSite=Strict` og `Secure` i HTTPS-miljøer. Ingen standardadministrator eller standardadgangskode oprettes automatisk.
- **Begrundelse:** Løsningen kan implementeres med Node-platformens vedligeholdte kryptografi uden at gemme genanvendelige adgangskoder eller sessionstokens. Personlige sessioner giver et servervalideret bruger-id til auditsporet, mens fraværet af en standardkonto undgår en kendt bagdør i installationen.
- **Alternativer:** Klartekst eller reversibel kryptering af adgangskoder blev afvist. JWT i browseren blev fravalgt til MVP'en, fordi tilbagekaldelse og aktiv sessionskontrol er enklere med serverlagrede sessioner. Et fælles login og en automatisk standardadministrator blev fravalgt af hensyn til sporbarhed og sikker installation.
- **Konsekvens:** Databasen får `users` og `user_sessions`, men eksisterende diagnosebaserede actor-id'er får ikke fremmednøgler endnu. Første administrator kræver et senere eksplicit bootstrap-trin. Login-API, repositories og middleware implementeres efter migrationsgrundlaget, og synkroniseringsrouteren forbliver umonteret indtil da.

## D-048 — Første administrator oprettes kun gennem et lokalt engangsbootstrap

- **Dato:** 2026-11-03
- **Status:** Accepteret
- **Beslutning:** Den første administrator oprettes med en eksplicit lokal kommando, der kræver e-mail og skjult dobbelt indtastning af adgangskoden. Kommandoen må kun gennemføre, når brugertabellen er tom. Senere konti skal oprettes gennem den kommende beskyttede brugeradministration.
- **Begrundelse:** En installation skal kunne få sin første betroede identitet uden en hardkodet standardkonto. Den tomme-tabel-regel gør bootstrap til en afgrænset installationshandling og forhindrer, at kommandoen senere bruges som en alternativ vej uden om adgangskontrollen.
- **Alternativer:** En bruger i migrationen og credentials i `.env` eller kommandolinjeargumenter blev fravalgt, fordi hemmeligheder da kan ende i repository, procesliste eller terminalhistorik. En permanent ubeskyttet oprettelsesroute blev fravalgt som en alvorlig adgangsvej.
- **Konsekvens:** Bootstrap-scriptet må ikke logge adgangskoden og returnerer kun ufølsomme brugerdata. Loginlaget skal genbruge repositories til aktive brugere og serverlagrede sessioner. Glemt administratoradgang kræver en særskilt, senere dokumenteret recovery-procedure og må ikke løses ved at genåbne bootstrap automatisk.

## D-049 — Login bruger serverlagret session og én generisk credential-fejl

- **Dato:** 2026-11-03
- **Status:** Accepteret
- **Beslutning:** Login opretter en uigennemsigtig serverlagret session og sender tokenet i en `HttpOnly`, `SameSite=Strict` cookie. Ukendt e-mail, forkert adgangskode og deaktiveret konto returnerer samme offentlige credential-fejl. Middleware henter actor-identiteten fra den validerede session; body og brugerheaders kan ikke angive identiteten.
- **Begrundelse:** En ensartet fejl reducerer direkte kontoopremsning, mens dummy-passwordkontrol undgår en åbenlys hurtig kodevej for ukendte adresser. Serverlagrede sessioner kan tilbagekaldes straks og passer til kravet om personligt, auditérbart login.
- **Alternativer:** Forskellige fejl for e-mail og adgangskode blev fravalgt, fordi de afslører konti. JWT i browserlager og klientleveret actor blev fravalgt på grund af vanskeligere tilbagekaldelse og risiko for identitetsforfalskning. GET-baseret logout blev fravalgt, fordi logout ændrer sessionstilstand.
- **Konsekvens:** Login, sessionsvisning og logout er afhængighedsinjicerede API-routes. Logout er idempotent og rydder cookien. Produktionsserveren må først montere dem med rigtig database og korrekt `Secure`-indstilling; beskyttelse mod gentagne loginforsøg skal tilføjes før offentlig drift.

## D-050 — Cookie-sikkerhed vælges eksplicit ved serverstart

- **Dato:** 2026-11-03
- **Status:** Accepteret
- **Beslutning:** Serverens composition root monterer autentificeringsruterne med den rigtige MySQL-database. Miljøvariablen `AUTH_COOKIE_SECURE` er obligatorisk og må kun være `true` eller `false`; lokal HTTP bruger `false`, og HTTPS-miljøer bruger `true`. Databasepoolen lukkes ved kontrolleret processtop.
- **Begrundelse:** Express kan ikke selv afgøre pålideligt, om en installation terminerer HTTPS foran applikationen. Et eksplicit og valideret valg undgår både en cookie, der ikke virker lokalt, og en tavs usikker cookie i drift. Composition root er samtidig det rigtige sted at binde konkrete databaseafhængigheder til det testbare HTTP-lag.
- **Alternativer:** Automatisk valg ud fra `NODE_ENV` blev fravalgt, fordi miljønavnet ikke beviser transportformen. En standardværdi på `false` blev fravalgt som en usikker fejlretning. At montere synkroniserings-API'et samtidig blev fravalgt, så loginserveren kan verificeres separat først.
- **Konsekvens:** Den lokale `.env` skal opdateres med `AUTH_COOKIE_SECURE=false`. En HTTPS-installation skal vælge `true`. Health check og autentificeringsruter er aktive ved normal serverstart; synkroniseringsruterne forbliver afkoblet indtil næste kontrollerede servertrin.

## D-051 — Brugeradministration er administratorbeskyttet og transaktionelt auditeret

- **Dato:** 2026-11-03
- **Status:** Accepteret
- **Beslutning:** Kun en autentificeret administrator må liste, oprette og deaktivere brugere. Oprettelse og deaktivering skriver en særskilt auditpost med actor, mål, tidspunkt, handling og resultat. Deaktivering, tilbagekaldelse af målbrugerens aktive sessioner og auditpost udføres i samme transaktion. En administrator må ikke deaktivere sin egen konto.
- **Begrundelse:** Personlige konti giver kun reel sporbarhed, hvis kontolivscyklussen selv er beskyttet og kan undersøges. Transaktionen forhindrer en tilstand, hvor kontoen er deaktiveret, men sessioner eller auditspor mangler. Selvbeskyttelsen reducerer risikoen for utilsigtet administrativ lockout.
- **Alternativer:** Selvregistrering og en ubeskyttet brugerroute blev fravalgt i kravanalysen. At gemme audit i almindelige applikationslogs blev fravalgt, fordi de ikke giver samme relationelle integritet. At slette brugere blev fravalgt, fordi tidligere auditidentitet skal bevares.
- **Konsekvens:** Databasen får `user_admin_events`. API-svar indeholder aldrig password-hash. Før commit skal migration, codegen, tests samt en midlertidig opret/deaktiver-kontrol gennemføres. Password-reset og genaktivering er ikke del af dette trin.

## D-052 — Synkroniserings-API'et bruger kun servervalideret actor og eksplicit skrivebekræftelse

- **Dato:** 2026-11-03
- **Status:** Accepteret
- **Beslutning:** Den eksisterende synkroniseringsrouter monteres efter sessionmiddleware og bindes til MySQL-repositories samt den afgrænsede PrestaShop-beskrivelsesorkestrering. Læsning kræver en aktiv personlig session. Udførelse kræver administratorrollen, body `{ "confirm": true }` og et actor-id fra den validerede session.
- **Begrundelse:** Bindingen forbinder det udviklede kerneflow med den autentificerede server uden at åbne en alternativ identitetsvej. Eksplicit bekræftelse og rollekrav reducerer risikoen for utilsigtet skrivning, mens repositorydata fortsat er den autoritative plan og kørselsstatus.
- **Alternativer:** Klientleveret bruger-id og særskilte ubeskyttede integrationsroutes blev fravalgt, fordi de kan omgå sporbarheden. Automatisk udførelse ved læsning eller serverstart blev fravalgt som en farlig sideeffekt.
- **Konsekvens:** Serverstart kræver også den validerede PrestaShop-skriveforbindelse. En read-only HTTP-diagnose verificerer monteringen uden at kalde skrive-endpointet. Senere UI skal vise en tydelig, særskilt bekræftelse før udførelse.

## D-053 — Frontenden genbruger den serverlagrede session

- **Dato:** 2026-11-03
- **Status:** Accepteret
- **Beslutning:** Vue-klienten spørger ved opstart efter den aktuelle session og viser enten login eller en beskyttet administrationsramme. Login og logout bruger relative `/api`-kald med cookies; Vite videresender dem lokalt til Express. Klienten viser kun e-mail og rolle fra det servervaliderede svar og lagrer ikke sessionstokenet i JavaScript-lager.
- **Begrundelse:** Løsningen bevarer serveren som autoritet for identitet og rolle, understøtter genindlæsning uden nyt login og undgår at eksponere sessionstokenet for klientkode. En enkel ramme giver et stabilt UX-grundlag for de kommende arbejdsflows.
- **Alternativer:** Token i `localStorage`, klientleveret rolle og et separat frontend-login uden sessionsopslag blev fravalgt på grund af svagere sikkerhed eller dårligere brugeroplevelse. En fuld router- og designsystemopsætning blev udskudt, fordi dette trin kun etablerer den første beskyttede skærm.
- **Konsekvens:** API og frontend skal køre samtidigt lokalt. Administratorer ser det kommende brugerområde; medarbejdere gør ikke. De viste menupunkter er foreløbige pladsholdere og skal kobles til testede arbejdsflows trinvist.

## D-054 — Brugeroprettelse adskilles fra deaktivering i UI'et

- **Dato:** 2026-11-03
- **Status:** Accepteret
- **Beslutning:** Administratorens brugerflade tilføjer oprettelse som et selvstændigt, sammenklappeligt flow med e-mail, rolle, adgangskode og gentagelse. Adgangskodefelterne ryddes straks efter requesten, og listen genindlæses fra serveren efter succes. Deaktivering implementeres som et separat senere flow med egen bekræftelse.
- **Begrundelse:** Oprettelse og deaktivering har forskellige risici og feedbackbehov. Et afgrænset flow gør brugerens handling tydelig, reducerer risikoen for utilsigtede statusændringer og undgår at beholde adgangskoden i frontendens tilstand længere end nødvendigt.
- **Alternativer:** Direkte redigering i tabellen og én samlet formular til alle kontooperationer blev fravalgt som mindre tydeligt. Automatisk genereret eller vist standardadgangskode blev fravalgt, fordi den lettere kan blive delt eller gemt usikkert.
- **Konsekvens:** Frontenden viser forståelige fejl ved dublet og ugyldige felter, men serveren er fortsat autoritet for validering og rolle. Password-reset og genaktivering er fortsat uden for dette trin.

## D-055 — Deaktivering kræver målrettet bekræftelse og beskytter egen konto

- **Dato:** 2026-11-03
- **Status:** Accepteret
- **Beslutning:** Kun aktive konti, som ikke er den aktuelle administrators egen konto, får en deaktiveringshandling i Vue. Handlingen åbner en målrettet bekræftelse med kontoens e-mail og konsekvensen for aktive sessioner. Først den eksplicitte bekræftelse sender den strikte statuskommando til API'et.
- **Begrundelse:** Deaktivering afbryder adgang med det samme og er derfor en væsentlig handling. En særskilt bekræftelse mindsker fejl, mens både frontend- og backendbeskyttelse af egen konto reducerer risikoen for administrativ lockout.
- **Alternativer:** Direkte deaktivering fra tabellen uden bekræftelse og klientkontrol alene blev fravalgt. Sletning af kontoen blev allerede fravalgt, fordi historisk auditidentitet skal bevares.
- **Konsekvens:** Listen genindlæses efter succes og viser den serverlagrede status. Eksisterende sessioner bliver ugyldige og sender brugeren tilbage til login ved næste sessionskontrol. Genaktivering og password-reset er fortsat uden for dette flow.

## D-056 — Manuel filimport starter med en skrivefri, afgrænset forhåndsvisning

- **Dato:** 2026-11-03
- **Status:** Accepteret
- **Beslutning:** Første importtrin accepterer lokale CSV- og XML-filer på højst 1 MB. CSV kræver valg mellem komma og semikolon; XML kræver en enkel poststi. Serveren validerer hele filen, men returnerer højst fem eksempelposter. Trinnet gemmer intet og skriver ikke til PrestaShop.
- **Begrundelse:** En tydelig forhåndsvisning giver brugeren mulighed for at opdage forkert filtype, skilletegn, XML-sti og uventede felter før mapping og synkronisering. En fast grænse beskytter den synkrone HTTP-proces i MVP'en.
- **Alternativer:** Direkte import ved filvalg blev fravalgt som for risikabelt. Parsing kun i browseren blev fravalgt, fordi serverens eksisterende, testede parser skal være autoritativ. Ubegrænset upload og automatisk gæt af komplekse XML-strukturer blev udskudt.
- **Konsekvens:** Ruten kræver en aktiv personlig session. UI'et bruger almindelige betegnelser og markerer eksplicit, at visningen ikke gemmer eller synkroniserer data. Mapping, leverandørprofil og egentlig import bliver efterfølgende, separate trin.

## D-057 — Første feltforbindelse bruger sikre forslag og eksplicit fravalg

- **Dato:** 2026-11-03
- **Status:** Accepteret
- **Beslutning:** Efter filforhåndsvisningen foreslår ProductSync forbindelser for produktgruppereference, produktnavn, SKU, EAN, variantnavn, indkøbspris i DKK og vægt i gram. Brugeren kan ændre hvert forslag eller vælge "Brug ikke dette felt". Forbindelserne kontrolleres skrivefrit af serverens mapping- og transformationsmotor.
- **Begrundelse:** Almindelige brugerbetegnelser gør mapping forståelig uden at skjule beslutningen. Eksplicit fravalg forhindrer, at ukendte felter fortolkes automatisk, og serverkontrollen viser værdier efter transformation før lagring.
- **Alternativer:** Automatisk mapping uden bekræftelse blev fravalgt som for risikabelt. Farve, størrelse og lagerstatus blev ikke presset ind i simple felter, fordi de kræver navngivne variantegenskaber og leverandørspecifikke oversættelsesregler.
- **Konsekvens:** Midlertidige forbindelser gemmes endnu ikke. Dublette målfelter afvises. Pris fortolkes foreløbigt som DKK med decimalkomma og ukendt momsgrundlag; dette skal kunne konfigureres i leverandørprofilen senere.

## D-058 — Farve og størrelse modelleres som fleksible variantegenskaber

- **Dato:** 2026-11-03
- **Status:** Accepteret
- **Beslutning:** Leverandørfelter for farve og størrelse forbindes til navngivne egenskaber på varianten med navnene `Farve` og `Størrelse`, ikke til nye faste felter i den normaliserede variantmodel.
- **Begrundelse:** Leverandører kan have mange forskellige variantdimensioner. En fælles navngiven egenskabsstruktur understøtter både farve, størrelse og senere værdier som materiale eller diameter uden at udvide kernemodellen for hver leverandør.
- **Alternativer:** Faste topniveau-felter for farve og størrelse blev fravalgt som mindre generiske. At ignorere felterne blev fravalgt, fordi de er centrale for at skelne varianter og senere oprette PrestaShop-kombinationer.
- **Konsekvens:** Mappingforslag genkender foreløbigt almindelige engelske feltnavne. Egenskabsnavne og værdier skal senere kobles kontrolleret til PrestaShops attributgrupper og attributværdier.

## D-059 — Leverandørens lagertekster kræver eksplicit oversættelse

- **Dato:** 2026-11-04
- **Status:** Accepteret
- **Beslutning:** Når et leverandørfelt forbindes til lagerstatus, viser ProductSync hver forskellig lagerværdi og kræver en kontrollerbar oversættelse til `available`, `limited`, `unavailable` eller `unknown`. Almindelige engelske værdier kan foreslås, men kan ændres af brugeren. Alle værdier skal være afklaret før forhåndsvisningen fortsætter.
- **Begrundelse:** Leverandører bruger forskellige ord og betydninger for lager. En eksplicit regel beskytter mod, at tekst som `limited` eller en ukendt kode fejlagtigt bliver fortolket som en faktisk PrestaShop-beholdning.
- **Alternativer:** Automatisk gæt ud fra alle tænkelige tekster blev fravalgt som upålideligt. At ignorere lagerfeltet blev fravalgt, fordi informativ lagerstatus har værdi ved produktgennemgangen.
- **Konsekvens:** Lagerstatus er fortsat kun informativ i MVP'en og kan ikke skrive lagerantal til PrestaShop. Reglerne forhåndsvises, men gemmes først senere som del af en leverandørprofil.

## D-060 — Leverandørprofiler versioneres og bevarer øjebliksbilleder

- **Dato:** 2026-11-04
- **Status:** Accepteret
- **Beslutning:** En genanvendelig leverandørprofil gemmes som et valideret profildokument med stabilt id, unikt navn, kildeformat, versionsnummer og oprettende/senest ændrende bruger. Hver oprettelse og ændring bevares desuden som en append-only auditpost med et fuldt øjebliksbillede.
- **Begrundelse:** Feltforbindelser og transformationer påvirker alle senere fortolkninger af leverandørdata. Version og historik gør det muligt at forklare, hvilken konfiguration der blev brugt, og hvem der ændrede den.
- **Alternativer:** Kun at gemme den aktuelle profil blev fravalgt, fordi tidligere beslutninger så ikke kan rekonstrueres. At gemme leverandørfilens produktdata sammen med profilen blev fravalgt, fordi konfiguration og importkørsel har forskellige livscyklusser.
- **Konsekvens:** Profilændring og auditpost skal gemmes transaktionelt. Dette trin starter ingen import og skriver ikke til PrestaShop. En senere API- og UI-udvidelse skal lade brugeren vælge, oprette og opdatere profiler.

## D-061 — Leverandørprofil-API bruger sessionens identitet og versionskontrol

- **Dato:** 2026-11-04
- **Status:** Accepteret
- **Beslutning:** Både administratorer og medarbejdere med en aktiv personlig session må læse, oprette og opdatere leverandørprofiler. Serveren opretter profil-id'et, henter auditaktøren fra sessionen og kræver det forventede versionsnummer ved opdatering.
- **Begrundelse:** Mapping er en del af det almindelige importarbejde, mens serverstyret identitet og optimistisk versionskontrol beskytter sporbarheden og forhindrer ubemærkede overskrivninger mellem brugere.
- **Alternativer:** Kun administratoradgang blev fravalgt som unødigt begrænsende. Bruger-id fra requesten og opdatering uden versionskrav blev fravalgt, fordi begge dele svækker audit og databeskyttelse.
- **Konsekvens:** En forældet opdatering returnerer konflikt og skal genindlæses i brugerfladen. API-trinnet gemmer kun konfiguration og starter hverken import eller PrestaShop-skrivning.

## D-062 — Kun servervaliderede forbindelser kan gemmes som leverandørprofil

- **Dato:** 2026-11-04
- **Status:** Accepteret
- **Beslutning:** Efter en vellykket, skrivefri feltkontrol returnerer serveren det præcise profildokument, den selv har valideret. Brugeren skal give opsætningen et navn, før dokumentet kan gemmes som leverandørprofil version 1.
- **Begrundelse:** Browseren bør ikke genopbygge transformationer eller lagerregler efter kontrollen, da en forskel mellem forhåndsvisning og lagret profil ville svække pålideligheden. Et synligt navn gør profilen genkendelig ved senere leverandørfiler.
- **Alternativer:** At konstruere profildokumentet igen i Vue blev fravalgt på grund af risikoen for afvigelser. Automatisk lagring ved feltkontrol blev fravalgt, fordi brugeren skal skelne mellem en midlertidig forhåndsvisning og en bevidst, auditérbar gemmehandling.
- **Konsekvens:** Gemmehandlingen kræver en aktiv session og starter hverken import, synkronisering eller PrestaShop-skrivning. Ændres en feltforbindelse efter kontrollen, bortfalder det tidligere resultat, og forbindelserne skal kontrolleres igen.

## D-063 — Gemte leverandørprofiler udfylder forbindelser, men kræver ny kontrol

- **Dato:** 2026-11-04
- **Status:** Accepteret
- **Beslutning:** Brugeren kan vælge en eksisterende, versioneret leverandørprofil før filforhåndsvisningen. Når filen er læst, udfylder ProductSync kun de gemte forbindelser og lagerregler, som findes i den aktuelle fils felter og understøttes af brugerfladen. Brugeren skal kontrollere forbindelserne igen, før flowet kan fortsætte.
- **Begrundelse:** Genbrug sparer gentaget arbejde, mens en ny serverkontrol beskytter mod ændrede leverandørfiler, manglende felter og forældede antagelser. Profilens version og navn gør den anvendte opsætning synlig.
- **Alternativer:** Automatisk fortsættelse uden kontrol blev fravalgt som for risikabelt. At kopiere ukendte eller ikke-understøttede forbindelser skjult blev fravalgt, fordi brugeren skal kunne forstå og efterprøve resultatet.
- **Konsekvens:** Valg af profil starter ingen import og skriver ikke til PrestaShop. Valg af standardforslag gendanner filbaserede forslag. Ugyldige profilsvar afvises, og en profil med en anden filtype anvendes ikke.

## D-064 — Normaliserede produktgrupper forhåndsvises før match

- **Dato:** 2026-11-04
- **Status:** Accepteret
- **Beslutning:** Efter en vellykket feltkontrol viser ProductSync en skrivefri forhåndsvisning af de normaliserede produktgrupper og deres varianter. Visningen omfatter gruppereference, variantnavn, SKU, EAN, egenskaber, indkøbspris, vægt og informativ leverandørlagerstatus. Manglende EAN markeres synligt.
- **Begrundelse:** Brugeren skal kunne kontrollere, hvordan leverandørrækkerne bliver samlet og fortolket, før systemet forsøger produktmatch eller opretter en ændringsplan. Det gør transformationsfejl og manglende identifikatorer forståelige tidligt i flowet.
- **Alternativer:** At gå direkte fra feltforbindelser til automatisk match blev fravalgt, fordi grupperings- og normaliseringsfejl ellers bliver sværere at opdage. At bygge en separat normaliseringslogik i Vue blev fravalgt; serverens eksisterende motor er autoritativ.
- **Konsekvens:** Serveren returnerer højst 20 produktgrupper til visningen, men oplyser samlet antal og fejlantal. Produktdata gemmes, matches eller sendes ikke til PrestaShop. Værdier som vægt `0` skal senere indgå i en eksplicit datakvalitetspolitik.

## D-065 — Produktmatch forhåndsvises skrivefrit med EAN før SKU

- **Dato:** 2026-11-04
- **Status:** Accepteret
- **Beslutning:** Efter normaliseringen sammenligner ProductSync hver leverandørvariant med et aktuelt, read-only indeks fra PrestaShop. En unik EAN giver førsteprioritet, en unik SKU bruges som fallback, og dubletter eller modstridende identifikatorer kræver manuel vurdering. Intet match vises som kandidat til et nyt produkt.
- **Begrundelse:** Matchresultatet skal være synligt og forståeligt, før brugeren træffer beslutninger eller godkender ændringer. Den aftalte prioritet beskytter mod svagere SKU-match, når en entydig EAN findes, og bevarer en praktisk fallback for varianter uden EAN.
- **Alternativer:** Automatisk lagring af match blev fravalgt, fordi tvetydige resultater kræver en personlig, auditérbar beslutning. Match kun på SKU blev fravalgt som mindre pålideligt. At blokere hele feltkontrollen ved en utilgængelig PrestaShop blev fravalgt; normaliseringen kan stadig forhåndsvises.
- **Konsekvens:** Matchvisningen er read-only og viser matchmetode samt destination. Den gemmer ingen beslutning, opretter ingen ændringsplan og skriver ikke til PrestaShop. PrestaShop-fejl vises som en utilgængelig matchforhåndsvisning uden at kassere den allerede validerede filfortolkning.

## D-066 — Manuel matchvurdering afprøves lokalt før auditlagring

- **Dato:** 2026-11-04
- **Status:** Accepteret
- **Beslutning:** Matchoversigten opdeles i sikre, tvetydige og umatchede varianter. For tvetydige og umatchede varianter kan medarbejderen i forhåndsvisningen vælge en eksisterende PrestaShop-variant, markere varianten til oprettelse som ny eller ignorere den. Valget er midlertidigt og gemmes endnu ikke.
- **Begrundelse:** Arbejdsgangen og benævnelserne skal kunne afprøves, før de kobles til den auditérbare beslutningskontrakt. Det reducerer risikoen for at persistere en uhensigtsmæssig brugeroplevelse.
- **Alternativer:** Automatisk oprettelse ved manglende match blev fravalgt som for risikabelt. Direkte lagring af første UI-version blev fravalgt, fordi beslutningsflowet endnu ikke er brugertestet.
- **Konsekvens:** API'et returnerer en afgrænset liste over mulige destinationer. Filtre og medarbejdervalg findes kun i browserens aktuelle forhåndsvisning og forsvinder ved ny kontrol. Der oprettes ingen auditpost eller ændringsplan, og PrestaShop ændres ikke.

## D-067 — Manuelle matchbeslutninger gemmes append-only med matchøjebliksbillede

- **Dato:** 2026-11-04
- **Status:** Accepteret
- **Beslutning:** Et manuelt matchvalg gemmes som en uforanderlig auditpost med importkørsel, kandidat, variant, kildepost, personlig bruger, tidspunkt, handling, eventuel destination og et fuldt øjebliksbillede af det automatiske matchresultat. Et ændret valg bliver en ny beslutning frem for en overskrivning.
- **Begrundelse:** Både systemets forslag og medarbejderens valg skal kunne forklares, også hvis kataloget eller matchresultatet senere ændrer sig. Append-only historik understøtter ansvarlig opfølgning uden at skjule tidligere vurderinger.
- **Alternativer:** Kun at gemme det seneste valg blev fravalgt, fordi historikken forsvinder. At gemme bruger-id og tidspunkt fra browseren blev fravalgt, fordi auditidentiteten skal komme fra den validerede serversession.
- **Konsekvens:** Databasen får en særskilt beslutningstabel med reference til brugeren og eksterne PrestaShop-id'er. Et senere repository og API skal validere dokumentet, håndtere gentagne requests idempotent og vælge den seneste gyldige beslutning. Dette trin skriver ikke til PrestaShop.

## D-068 — Matchbeslutninger modtages gennem en sessionsbeskyttet, idempotent API

- **Dato:** 2026-11-04
- **Status:** Accepteret
- **Beslutning:** Browseren sender beslutnings-id, importreference, det viste automatiske matchøjebliksbillede og medarbejderens valg. Serveren fastsætter den personlige bruger og tidspunktet fra den validerede session og serveruret, validerer hele dokumentet og gemmer det append-only.
- **Begrundelse:** Auditoplysninger må ikke kunne vælges af browseren. Et beslutnings-id gør samtidig et sikkert genforsøg muligt, hvis forbindelsen afbrydes efter lagring.
- **Alternativer:** Bruger-id og tidspunkt fra browseren blev fravalgt som utroværdige auditdata. Automatisk godkendelse eller oprettelse af en ændringsplan blev fravalgt, fordi et gemt matchvalg fortsat skal være adskilt fra en senere godkendelse og skrivning.
- **Konsekvens:** En identisk gentagelse returnerer den eksisterende beslutning, mens samme id med ændret indhold afvises. API'et starter ingen import, opretter ingen ændringsplan og skriver ikke til PrestaShop. Matchøjebliksbilledet er dokumentation for det viste grundlag og bliver ikke i sig selv en autoritativ skriveinstruktion.

## D-069 — Matchvalg gemmes eksplicit fra forhåndsvisningen

- **Dato:** 2026-11-05
- **Status:** Accepteret
- **Beslutning:** Medarbejderen vælger først handlinger lokalt og gemmer dem derefter samlet med knappen **Gem matchvalg**. Hvert nyt eller ændret valg får et stabilt beslutnings-id til sikre genforsøg, mens importreferencen oprettes for den aktuelle, kontrollerede forhåndsvisning.
- **Begrundelse:** En særskilt gemmehandling gør forskellen mellem afprøvning og auditlagring tydelig. Stabilt beslutnings-id beskytter mod dubletter ved afbrudte svar, og serveren er fortsat autoritativ for bruger og tidspunkt.
- **Alternativer:** Automatisk lagring ved hvert dropdown-skift blev fravalgt, fordi fejlklik ellers straks bliver auditbeslutninger. At sende visningsfelter som produktnavne i matchøjebliksbilledet blev fravalgt; kun den strengt validerede matchkontrakt gemmes.
- **Konsekvens:** UI'et viser antal gemte og ikke-gemte valg og kan genforsøge en afbrudt lagring. En ændring efter lagring bliver en ny append-only beslutning. Gemning opretter ingen ændringsplan, godkender ingen produktændring og skriver ikke til PrestaShop.

## D-070 — Seneste personlige matchvalg danner skrivefrit konfliktgrundlag

- **Dato:** 2026-11-05
- **Status:** Accepteret
- **Beslutning:** For en given importforhåndsvisning kan serveren genfinde den aktuelle brugers seneste append-only beslutning for hver leverandørvariant. Ældre valg bevares i auditloggen, men indgår ikke som det aktuelle grundlag for den kommende konfliktsammenligning.
- **Begrundelse:** Konfliktflowet skal bygge på et eksplicit og auditérbart matchvalg frem for midlertidig browsertilstand. Afgrænsning til den validerede bruger beskytter samtidig en importreference mod at afsløre en anden medarbejders valg.
- **Alternativer:** At overskrive tidligere beslutninger blev fravalgt, fordi historikken skal bevares. At returnere alle medarbejderes valg for samme importreference blev fravalgt, fordi det blander personlige arbejdsgange og svækker adgangsgrænsen.
- **Konsekvens:** Læsningen starter ingen import, opretter ingen ændringsplan og skriver ikke til PrestaShop. En senere konfliktsammenligning skal fortsat genlæse aktuelle destinationsdata og må ikke behandle matchøjebliksbilledet som en skriveinstruktion.

## D-071 — Konflikter kræver gemt match og et aktuelt destinationssnapshot

- **Dato:** 2026-11-05
- **Status:** Accepteret
- **Beslutning:** Første konfliktforhåndsvisning sammenligner EAN, indkøbspris og vægt for manuelt valgte eksisterende destinationer. Leverandørlager vises informativt. Oprettelse som ny og ignorering behandles uden for eksisterende produktkonflikter.
- **Begrundelse:** En konflikt kan kun vurderes meningsfuldt, når både leverandørvarianten, medarbejderens auditérbare matchvalg og destinationens aktuelle værdier er kendt. Det forhindrer, at et gammelt matchøjebliksbillede bliver behandlet som aktuelle PrestaShop-data.
- **Alternativer:** At sammenligne direkte mod det gemte matchøjebliksbillede blev fravalgt, fordi det kun indeholder beslutningsgrundlaget og kan være forældet. At blande nye produkter og eksisterende produktkonflikter blev fravalgt, fordi de kræver forskellige sikkerhedsregler.
- **Konsekvens:** En manglende destination blokerer forhåndsvisningen for den pågældende variant. Decimalværdier normaliseres før sammenligning. Trinnet gemmer ingen konfliktbeslutning, opretter ingen ændringsplan og skriver ikke til PrestaShop.

## D-072 — PrestaShop-vægt fortolkes med eksplicit butiksenhed

- **Dato:** 2026-11-05
- **Status:** Accepteret
- **Beslutning:** Aktuelle konfliktsnapshots genlæser EAN, indkøbspris og vægt fra de valgte PrestaShop-destinationer. Butikkens vægtenhed skal angives eksplicit som kilogram eller gram. For kombinationer er indkøbsprisen kombinationens egen værdi, mens den endelige vægt er produktets grundvægt plus kombinationens vægttillæg.
- **Begrundelse:** PrestaShop lagrer vægt i butikkens valgte enhed og kombinationsvægten som en påvirkning. Et skjult kilogramgæt eller brug af vægttillægget som slutvægt kan derfor skabe falske konflikter og forkerte ændringsforslag.
- **Alternativer:** Altid at antage kilogram blev fravalgt, fordi systemet skal være generisk. At bruge produktets indkøbspris for alle kombinationer blev fravalgt, fordi kombinationen har sit eget felt. At bruge kombinationsvægten alene blev fravalgt, fordi feltet er et tillæg.
- **Konsekvens:** Ugyldige eller uoverensstemmende snapshots afvises. Læsningen er afgrænset til højst 200 destinationer og udfører ingen lagring, godkendelse eller PrestaShop-skrivning.

## D-073 — Konfliktgrundlaget genopbygges på serveren

- **Dato:** 2026-11-05
- **Status:** Accepteret
- **Beslutning:** Konfliktforhåndsvisningen genfortolker leverandørfilen og feltforbindelserne på serveren, henter den indloggede brugers seneste gemte matchvalg og genlæser kun de valgte PrestaShop-destinationer. Butikkens vægtenhed angives eksplicit i miljøopsætningen.
- **Begrundelse:** Browseren må ikke kunne indsende opdigtede aktuelle PrestaShop-værdier eller en ændret normaliseret kandidat. Samme serverlogik skal derfor reproducere leverandørgrundlaget og forbinde det med auditvalg og friske destinationsdata.
- **Alternativer:** At sende færdige kandidater og destinationsværdier fra browseren blev fravalgt, fordi de ikke er autoritative. At sammenligne mod det oprindelige matchøjebliksbillede blev fravalgt, fordi det kan være forældet.
- **Konsekvens:** Endpointet er sessionsbeskyttet, afgrænser valg til bruger og importreference og returnerer kun en skrivefri forhåndsvisning. Uoverensstemmende eller forældede grundlag afvises, og der oprettes hverken konfliktbeslutning, ændringsplan eller PrestaShop-skrivning.

## D-074 — Konflikter vises først efter gemte matchvalg

- **Dato:** 2026-11-05
- **Status:** Accepteret
- **Beslutning:** Brugeren kan først åbne konfliktforhåndsvisningen, når alle aktuelle matchvalg er gemt. Visningen startes eksplicit, genlæser aktuelle PrestaShop-værdier og viser den sikre standard **Behold eksisterende** uden at godkende eller udføre ændringer.
- **Begrundelse:** Konflikter skal bygge på auditérbare matchvalg og friske destinationsdata. En særskilt brugerhandling gør det tydeligt, at match og feltkonflikter er forskellige trin, og at visningen fortsat er skrivefri.
- **Alternativer:** Automatisk konfliktindlæsning ved hvert lokalt matchvalg blev fravalgt, fordi ugemte valg ikke er et autoritativt grundlag. At vise leverandørværdien som valgt standard blev fravalgt, fordi det kan true eksisterende produktdata.
- **Konsekvens:** Brugerfladen viser sammenligninger, vurderingsbehov og blokeringer pr. variant. Nye og ignorerede varianter forklares særskilt, mens manglende destinationer blokeres. Der gemmes ingen konfliktbeslutning, oprettes ingen ændringsplan og skrives ikke til PrestaShop.

## D-075 — Feltvalg starter lokalt med sikker standard

- **Dato:** 2026-11-05
- **Status:** Accepteret
- **Beslutning:** Konfliktvisningen forvælger **Behold eksisterende** for alle felter. Kun felter, hvor domænereglen tillader `use-supplier`, kan lokalt ændres til **Brug leverandørværdi**. Valgene gemmes eller godkendes endnu ikke.
- **Begrundelse:** Brugeren skal kunne gennemgå konsekvenserne før en auditérbar godkendelse, mens beskyttede og informative felter fortsat håndhæves af den samme centrale feltpolitik.
- **Alternativer:** At forvælge leverandørværdien blev fravalgt som usikkert. At vise begge handlinger for alle felter blev fravalgt, fordi brugerfladen da kunne antyde en handling, som serveren korrekt ville afvise.
- **Konsekvens:** Midlertidige leverandørvalg tælles synligt og forsvinder ved en ny konfliktkontrol. Der oprettes ingen konfliktbeslutning eller ændringsplan, og PrestaShop ændres ikke. Næste trin skal gøre en eventuel gemme- eller godkendelseshandling eksplicit og auditérbar.

## D-076 — Konfliktbeslutninger gemmes append-only

- **Dato:** 2026-11-05
- **Status:** Accepteret
- **Beslutning:** Et eksplicit feltvalg gemmes som en ny, uforanderlig konfliktbeslutning med bruger, servertidspunkt, destination, valgt værdi og hele det feltvise konfliktsnapshot. Et identisk genforsøg er tilladt, mens genbrug af samme id med andet indhold afvises.
- **Begrundelse:** Det skal kunne forklares præcist, hvem der valgte hvad og på hvilket sammenligningsgrundlag. Snapshottet beskytter auditsporet mod senere ændringer i leverandørdata eller PrestaShop.
- **Alternativer:** At opdatere én aktuel række blev fravalgt, fordi historikken dermed forsvinder. At gemme browserens valg uden servervalidering blev fravalgt, fordi klientdata ikke er autoritative.
- **Konsekvens:** Repositoryet er append-only og validerer handling, valgt værdi og snapshot ved genlæsning. Denne etape opretter ingen ændringsplan og skriver ikke til PrestaShop; næste etape skal tilføje en sessionsbeskyttet API, som genopbygger konfliktgrundlaget på serveren.

## D-077 — Konfliktvalg genvalideres mod et frisk servergrundlag

- **Dato:** 2026-11-05
- **Status:** Accepteret
- **Beslutning:** Ét feltvalg gemmes ad gangen gennem en sessionsbeskyttet API. Serveren genfortolker leverandørdata, henter brugerens seneste matchvalg og genlæser destinationen fra PrestaShop, før feltpolitikken validerer og gemmer beslutningen.
- **Begrundelse:** Browserens viste sammenligning kan være forældet eller manipuleret. Et frisk, autoritativt grundlag sikrer, at kun en handling, som stadig er tilladt for det konkrete felt, bliver en auditbeslutning.
- **Alternativer:** Samlet lagring af alle browserens feltsnapshots blev fravalgt, fordi ét forældet eller ugyldigt felt gør fejlhåndtering og sikre genforsøg uklare. At stole på browserens valgte værdi blev fravalgt, fordi serveren selv skal udlede værdien af handlingen.
- **Konsekvens:** Forældede destinationer og forbudte handlinger afvises. Et stabilt beslutnings-id gør genforsøg idempotente. Endpointet opretter ingen ændringsplan og skriver ikke til PrestaShop.

## D-078 — Alle viste konfliktvalg gemmes eksplicit som auditbeslutninger

- **Dato:** 2026-11-05
- **Status:** Accepteret
- **Beslutning:** Konfliktvisningen gemmer hvert viste feltvalg enkeltvis efter brugerens eksplicitte handling **Gem konfliktvalg**. Det gælder både **Behold eksisterende** og **Brug leverandørværdi**. Hvert felt får et stabilt beslutnings-id til sikre genforsøg.
- **Begrundelse:** Et komplet auditspor skal også vise, at medarbejderen aktivt har beskyttet en eksisterende værdi. En samlet brugerhandling er samtidig tydeligere end automatisk lagring ved hvert dropdown-skift, mens den feltvise API bevarer præcis fejl- og genforsøgshåndtering.
- **Alternativer:** Kun at gemme afvigelser fra standardvalget blev fravalgt, fordi fravær af en post ikke dokumenterer, om feltet blev vurderet. Automatisk lagring ved hvert valg blev fravalgt, fordi midlertidige fejlklik ellers straks bliver auditbeslutninger.
- **Konsekvens:** UI'et viser antal gemte og ikke-gemte feltvalg. Ændres et gemt valg, oprettes næste gang en ny append-only beslutning. Gemningen godkender ingen produktændring, opretter ingen ændringsplan og skriver ikke til PrestaShop.

## D-079 — Ændringsplanen genopbygges skrivefrit fra friske konfliktdata

- **Dato:** 2026-11-06
- **Status:** Accepteret
- **Beslutning:** En ændringsplan kan kun forhåndsvises, når serveren har genopbygget konfliktgrundlaget og indlæst den aktuelle brugers seneste gemte konfliktbeslutninger. Forhåndsvisningen omfatter i første version kun eksisterende destinationer; nye varianter tælles og henvises til et særskilt oprettelsesflow.
- **Begrundelse:** Planen skal være afledt af autoritative leverandørdata, friske PrestaShop-værdier og auditérbare brugerbeslutninger. Det gør det muligt at forklare præcist, hvilke felter der foreslås ændret, uden at en browser kan indsende en opdigtet plan.
- **Alternativer:** At bygge planen direkte i browseren blev fravalgt, fordi grundlaget kan manipuleres eller være forældet. At blande opdatering af eksisterende produkter og oprettelse af nye varianter blev fravalgt, fordi de har forskellige sikkerheds- og godkendelseskrav.
- **Konsekvens:** Endpointet gemmer og godkender ikke planen og skriver ikke til PrestaShop. Brugerfladen kasserer en vist plan, hvis fil, mapping, match eller konfliktvalg ændres. En senere etape skal håndtere eksplicit godkendelse og separat sikker produktoprettelse.

## D-080 — Plangodkendelse kræver et genopbygget og uændret grundlag

- **Dato:** 2026-11-06
- **Status:** Accepteret
- **Beslutning:** Brugeren godkender ændringsplanen gennem en særskilt handling. Serveren genopbygger planen fra leverandørfilen, feltforbindelserne, de seneste gemte beslutninger og friske PrestaShop-værdier. Godkendelsen accepteres kun, når det autoritative grundlag har samme fingeraftryk som den viste plan; tekniske preview-id'er og oprettelsestidspunkter indgår ikke i dette grundlagsfingeraftryk.
- **Begrundelse:** En preview-plan er kortlivet og må ikke kunne godkendes, hvis de forretningsmæssige data har ændret sig. Samtidig må en sikker genopbygning ikke fejle alene, fordi serveren tildeler et nyt plan-id eller tidspunkt.
- **Alternativer:** At gemme og godkende browserens plan direkte blev fravalgt, fordi klientdata kan være forældede eller manipulerede. At sammenligne hele planfingeraftrykket blev fravalgt, fordi ny teknisk metadata ellers gør enhver genopbygning kunstigt forskellig.
- **Konsekvens:** Plan og godkendelse gemmes transaktionelt som auditspor med serverbestemt bruger og tidspunkt. Godkendelsen starter ikke en synkroniseringskørsel og skriver ikke til PrestaShop. Et ændret datagrundlag giver konflikt og kræver en ny forhåndsvisning.

## D-081 — Synkroniseringsoversigten starter som en personlig, skrivefri planliste

- **Dato:** 2026-11-06
- **Status:** Accepteret
- **Beslutning:** Synkroniseringssiden viser den indloggede brugers seneste 50 godkendte ændringsplaner med godkendelsestidspunkt, antal feltændringer, nye produkter, status og bemærkning. Visningen må ikke starte en kørsel eller skrive til PrestaShop.
- **Begrundelse:** Brugeren skal kunne se, at godkendelsen er gemt, før projektet introducerer en separat og mere risikofyldt udførelseshandling. Filtrering på den autentificerede bruger gør ejerskab og auditspor tydeligt.
- **Alternativer:** En fælles global planliste blev udskudt, fordi adgangsregler og administrative behov først skal afklares. Automatisk oprettelse eller start af en synkroniseringskørsel ved godkendelse blev fravalgt, fordi godkendelse og udførelse skal være to tydelige handlinger.
- **Konsekvens:** API'et udleder brugeridentiteten fra sessionen og returnerer kun denne brugers godkendelser. UI'et mærker planerne som godkendte, men tilbyder endnu ingen startknap.

## D-082 — Forberedelse af en kørsel kræver en særskilt bekræftelse

- **Dato:** 2026-11-06
- **Status:** Accepteret
- **Beslutning:** Ejeren af en godkendt ændringsplan kan efter en særskilt bekræftelse oprette en kørsel med status `prepared`. Et stabilt request-id gør gentagne klik og genforsøg idempotente. Forberedelsen starter ikke kørslen og skriver ikke til PrestaShop.
- **Begrundelse:** Godkendelse af ændringer, forberedelse af en kørsel og egentlig udførelse skal være tre tydelige og sporbare handlinger. Det mindsker risikoen for utilsigtede eksterne ændringer.
- **Alternativer:** Automatisk forberedelse ved godkendelse og direkte udførelse fra planlisten blev fravalgt, fordi begge muligheder udvisker sikkerhedsgrænsen mellem gennemgang og eksekvering.
- **Konsekvens:** UI'et bruger en totrinsbekræftelse. API'et kontrollerer ejerskab og opretter kun en forberedt kørsel. En senere, separat og administratorbeskyttet handling skal stå for start og PrestaShop-skrivning.

## D-083 — Udførelse kræver administratorrolle og en ny bekræftelse

- **Dato:** 2026-11-06
- **Status:** Accepteret
- **Beslutning:** En forberedt kørsel kan kun startes af en administrator efter en ny, tydelig totrinsbekræftelse. Klienten sender kun `{ "confirm": true }`; serveren bruger den gemte plan, godkendelse, kørsel og autentificerede bruger som autoritativt grundlag.
- **Begrundelse:** Selve udførelsen er det første trin, der kan ændre PrestaShop, og skal derfor være tydeligt adskilt fra både plangodkendelse og skrivefri forberedelse.
- **Alternativer:** Automatisk start efter forberedelse og udførelse for operatørrollen blev fravalgt, fordi de svækker sikkerhedsgrænsen omkring eksterne produktændringer. En bred generisk executor blev udskudt, indtil hver handlingstype har tilsvarende friskheds- og auditbeskyttelse.
- **Konsekvens:** UI'et viser resultatoptællingen efter udførelse. Den nuværende executor forbliver afgrænset til den verificerede beskrivelsesopdatering; ikke-understøttede planer må fejle sikkert uden bredere PrestaShop-skrivninger.

## D-084 — Kørselshistorikken er personlig og skrivefri

- **Dato:** 2026-11-06
- **Status:** Accepteret
- **Beslutning:** Synkroniseringssiden viser de seneste 50 gemte kørsler, som den indloggede bruger selv har startet. Hver række viser tidspunkt, aktør, plan, status og resultatoptælling. Listen er kun til læsning.
- **Begrundelse:** Auditdata skal kunne genfindes efter en genindlæsning og må ikke afhænge af browserens kortlivede tilstand. Serverbaseret filtrering beskytter andre brugeres kørsler.
- **Alternativer:** En fælles historik for alle brugere blev udskudt, fordi den kræver særskilte administrative adgangsregler. Browserlagret historik blev fravalgt, fordi den ikke er et pålideligt auditspor.
- **Konsekvens:** API'et udleder brugeren fra sessionen og returnerer kun vedkommendes kørsler. Historikvisningen kan ikke starte, genstarte eller ændre en kørsel og foretager ingen PrestaShop-skrivning.

## D-085 — Konfliktfiltre ændrer kun visningen

- **Dato:** 2026-11-06
- **Status:** Accepteret
- **Beslutning:** Konfliktoversigten kan søges og filtreres efter vurderingsbehov, ikke-gemte valg og blokeringer. Filtrene skjuler kun rækker i browseren; de ændrer hverken konfliktgrundlaget, medarbejderens valg eller de beslutninger, som gemmes.
- **Begrundelse:** Mange feltkonflikter skal kunne gennemgås uden at brugeren mister overblik eller risikerer, at skjulte rækker utilsigtet forsvinder fra auditsporet.
- **Alternativer:** Serverbaseret filtrering blev udskudt, fordi hele det afgrænsede konfliktgrundlag allerede er nødvendigt for sikker gemning og planlægning. Automatisk gemning ved filtrering blev fravalgt, fordi visning og beslutning skal være adskilte handlinger.
- **Konsekvens:** Søgning og filtre er lokale og skrivefrie. Gemning arbejder fortsat på hele den autoritative forhåndsvisning, og UI'et viser altid antallet af synlige rækker i forhold til det samlede antal.

## D-086 — Feltforbindelse forklares som kolonnebetydning

- **Dato:** 2026-11-11
- **Status:** Accepteret
- **Beslutning:** Førstegangsbrugeren møder trin 2 som **Fortæl hvad kolonnerne betyder** med en kort forklaring og et konkret eksempel. Genbrug af en tidligere leverandøropsætning er valgfrit og sammenklappet i trin 1.
- **Begrundelse:** Den første brugertest viste, at testpersonen kunne logge ind og vise filen uden hjælp, men ikke forstod **Forbind felter**. Den synlige profilvælger og informationsmængden gjorde desuden siden svær at afkode.
- **Alternativer:** Mere mundtlig oplæring og flere tekniske hjælpetekster blev fravalgt som primær løsning, fordi arbejdsgangens grundformål skal kunne forstås direkte i brugerfladen.
- **Konsekvens:** Ordvalg og visuel prioritering er enklere, mens datakontrakter, forslag, validering og sikkerhedsgrænser er uændrede. Trin 1 og 2 skal gentestes, før resten af brugertesten fortsættes.

## D-087 — Importforløbet vises som fire progressive faser

- **Dato:** 2026-11-11
- **Status:** Accepteret
- **Beslutning:** Den lange importside opdeles visuelt i fire faser: **Vælg fil**, **Forstå data**, **Sammenlign** og **Godkend**. Kun den aktive fase vises, mens de eksisterende tekniske kontroller og sikkerhedsgrænser bevares.
- **Begrundelse:** Gentesten viste en tydelig forbedring af kolonneforståelsen, men testpersonen oplevede stadig for mange synlige trin og for meget information på én gang.
- **Alternativer:** At fjerne validering, match, konfliktgennemgang eller særskilt godkendelse blev fravalgt, fordi det ville svække sikkerheden. En uændret lang side med flere hjælpetekster blev fravalgt, fordi hovedproblemet også var informationsmængden.
- **Konsekvens:** Brugerfladen giver én hovedopgave og én kort sikkerhedsforklaring ad gangen. Brugeren kan genbesøge tidligere faser, og browsertesten skal kontrollere faseovergangene.

## D-088 — Kolonnedetaljer vises efter behov

- **Dato:** 2026-11-11
- **Status:** Accepteret
- **Beslutning:** Fase 2 viser som standard en kort opsummering af de foreslåede kolonnebetydninger. Alle kolonner og lagerregler kan åbnes og redigeres efter behov, og området åbnes automatisk ved valideringsfejl.
- **Begrundelse:** Den komplette fire-fase-test blev gennemført på 6 minutter, men testpersonen oplevede fortsat fase 2 som informationstung. De fleste normale filer får allerede brugbare forslag og bør ikke kræve gennemgang af alle detaljer.
- **Alternativer:** At fjerne feltforbindelserne eller godkende dem helt automatisk blev fravalgt, fordi brugeren fortsat skal kunne kontrollere leverandørspecifikke betydninger. At opdele dem i flere hovedfaser blev fravalgt, fordi det ville gøre processen længere.
- **Konsekvens:** Standardforløbet bliver kortere, mens manuel kontrol, lagerregler og fejlretning fortsat er tilgængelige. Browsertesten åbner detaljerne eksplicit, når den kontrollerer redigeringen.

## D-089 — Teknisk værdikontrol er valgfri ved succes

- **Dato:** 2026-11-12
- **Status:** Accepteret
- **Beslutning:** En vellykket kolonnevalidering vises som et kort resultat med antal poster og feltfejl. Den fulde tabel med oprindelige og fortolkede værdier er valgfri og sammenklappet. Ved feltfejl åbnes den automatisk.
- **Begrundelse:** Tabellen er vigtig som dokumentation og fejlsøgningsværktøj, men gentager mange værdier og gør fase 2 unødigt lang for brugeren, når alle værdier allerede er fortolket korrekt.
- **Alternativer:** At fjerne tabellen helt blev fravalgt, fordi den fortsat er værdifuld ved fejl og for avanceret kontrol. At vise den permanent blev fravalgt på baggrund af brugertestens observation om informationsmængden.
- **Konsekvens:** Normalforløbet viser resultatet først og tekniske beviser efter behov. Datavalidering og kvalitet ændres ikke.

## D-090 — Nye matchvalg bliver restriktive produktoprettelser

- **Dato:** 2026-11-12
- **Status:** Accepteret
- **Beslutning:** Varianter, som medarbejderen vælger som **Opret som ny**, grupperes efter leverandørens produktgruppe og medtages i den autoritative ændringsplan som én produktoprettelse. Produktet planlægges inaktivt, skjult og uden mulighed for bestilling.
- **Begrundelse:** Brugertesten viste, at valget var forståeligt, men den efterfølgende plan viste nul nye produkter og ingen handlinger. Det brød sammenhængen mellem medarbejderens valg, godkendelsen og synkroniseringssiden.
- **Alternativer:** At fortsætte med at udelade nye varianter blev fravalgt, fordi godkendelsen så var misvisende. Automatisk direkte oprettelse blev fravalgt, fordi det ville omgå den særskilte godkendelse og synkronisering.
- **Konsekvens:** Fase 4 viser de planlagte kladder og antal varianter. Den godkendte plan kan danne en sporbar `product-create`-handling, mens den faktiske skrivning fortsat kræver et særskilt sikkert udførelsestrin.

## D-091 — Produktoprettelser er selvbærende og kontrolleres før skrivning

- **Dato:** 2026-11-12
- **Status:** Accepteret
- **Beslutning:** En godkendt produktoprettelse gemmer det fulde nødvendige variant-snapshot. Før første skrivning skal alle variantens egenskaber kunne findes entydigt blandt eksisterende PrestaShop-egenskaber. ProductSync opretter ikke globale egenskaber automatisk. Produktet oprettes inaktivt, skjult, ikke-bestilbart og uden synlig pris, hvorefter produkt og kombinationer genlæses og kontrolleres.
- **Begrundelse:** En synkronisering kan ske senere end filvisningen og må derfor ikke være afhængig af en fil i browseren. Samtidig kan en delvist oprettet variantstruktur være vanskelig at rydde sikkert op, så fejl i farver, størrelser eller andre egenskaber skal opdages før produktet oprettes.
- **Alternativer:** At genlæse den oprindelige leverandørfil under synkronisering blev fravalgt, fordi filen ikke er et stabilt auditgrundlag. Automatisk oprettelse af nye globale PrestaShop-egenskaber blev fravalgt, fordi det udvider ændringens omfang og risiko.
- **Konsekvens:** Executoren kan genkende en allerede korrekt oprettet restriktiv kladde og fortsætte uden dubletter. Den kobles ikke til live-starten, før administratorudførelse, auditidentitet og en særskilt live-test er på plads.

## D-092 — Forbereder og udfører registreres separat

- **Dato:** 2026-11-12
- **Status:** Erstattet af D-094
- **Beslutning:** En medarbejder må forberede en synkroniseringskørsel, mens kun en administrator må starte den. Kørslens initiativtager og faktiske udfører gemmes derfor som to separate identiteter. Produktoprettelsesorkestreringen er koblet til administratorstarten, men er låst som standard af `PRESTASHOP_PRODUCT_CREATE_ENABLED=false`.
- **Begrundelse:** Den tidligere beskrivelsesorkestrering krævede, at initiativtageren også udførte kørslen. Det gjorde det umuligt at bevare både medarbejderens forberedelse og administratorens særskilte ansvar i auditsporet.
- **Alternativer:** At overskrive initiativtageren med administratoren blev fravalgt, fordi medarbejderens handling så forsvinder fra auditsporet. At aktivere produktoprettelse direkte blev fravalgt, indtil migration og live-verifikation er gennemført.
- **Konsekvens:** Starttidspunktet får en `started_by_user_id`, og genoptagelse af en kørende udførelse kræver samme administrator. Produktoprettelse kan først aktiveres eksplicit efter de resterende kontroller.

## D-093 — Delvist oprettede restriktive kladder genoptages observerbart

- **Dato:** 2026-11-16
- **Status:** Accepteret
- **Beslutning:** Et genforsøg får et nyt run-id og refererer til den afsluttede fejlede kørsel af samme godkendte plan. Executoren genlæser den eksisterende restriktive kladde og dens kombinationer, genbruger allerede verificerede dele og opretter kun manglende kombinationer.
- **Begrundelse:** Den første live-test oprettede produktet og én kombination, før et lovligt PrestaShop-svar uden `images` stoppede aflæsningen. En ny produktoprettelse eller ukontrolleret gentagelse ville kunne skabe dubletter, mens observerbar genoptagelse bevarer både sikkerhed og auditspor.
- **Alternativer:** Sletning af den delvise kladde blev fravalgt som unødvendigt destruktiv. Et helt nyt produkt blev fravalgt, fordi den eksisterende kladde allerede matchede den godkendte plan. Genbrug af samme afsluttede run-id blev fravalgt, fordi kørselsresultatet skal forblive uforanderligt.
- **Konsekvens:** Retry-valideringen accepterer en tidligere kørsel af samme plan, også når den er afsluttet. PrestaShop-svar med tomme toplister og kombinationer uden billedassociation normaliseres sikkert. Standardlåsen for almindelig produktoprettelse forbliver deaktiveret, selv om den særskilte live-kontrol er gennemført.

## D-094 — Almindelige synkroniseringer kræver ejerskab frem for administratorrolle

- **Dato:** 2026-11-16
- **Status:** Accepteret
- **Beslutning:** Den bruger, som har godkendt og forberedt en understøttet almindelig synkronisering, må selv starte den efter en ny eksplicit bekræftelse. Serveren kræver, at brugeren ejer kørslen, og registrerer den sessionsvaliderede identitet som udfører. Ekstra administratorgodkendelse reserveres til fremtidige handlinger, der klassificeres som højrisiko.
- **Begrundelse:** I målgruppens mindre virksomheder vil obligatorisk dobbeltgodkendelse af alle varer skabe en flaskehals og ekstra ressourceforbrug. De nuværende handlinger er allerede begrænset af forhåndsvisning, godkendelse, friskhedskontrol, auditspor og restriktive standarder for nye produktkladder.
- **Alternativer:** Obligatorisk administratorstart for alle synkroniseringer blev fravalgt som uproportional. At lade enhver autentificeret bruger starte enhver kørsel blev fravalgt, fordi det bryder personligt ansvar og adgangsafgrænsning.
- **Konsekvens:** Godkendelse og start forbliver to adskilte handlinger, men kan udføres af samme person. En bruger kan ikke starte en anden brugers kørsel ved at kende dens id. Administratorrollen bevarer brugeradministration, mens en senere risikomodel skal definere konkrete tærskler for handlinger, der kræver ekstra godkendelse.

## D-095 — MVP-kørsler blander ikke feltændringer og produktoprettelser

- **Dato:** 2026-11-17
- **Status:** Accepteret
- **Beslutning:** En synkroniseringskørsel i MVP'en indeholder enten feltændringer på eksisterende produkter eller restriktive produktoprettelser, men ikke begge handlingstyper. Hvis en godkendt arbejdsgang omfatter begge dele, skal de udføres som separate, selvstændigt sporbare kørsler.
- **Begrundelse:** Handlingstyperne har forskellige risici, friskhedskontroller, deltilstande og genforsøgsregler. Separate kørsler gør det tydeligt for brugeren, hvad der udføres, og gør status, fejl og auditspor entydige uden at fjerne nogen af funktionerne.
- **Alternativer:** En fælles blandet kørsel blev fravalgt i MVP'en, fordi den kræver yderligere orkestrering af delvise fejl på tværs af opdateringer og oprettelser. At fjerne en af handlingstyperne blev fravalgt, fordi begge allerede er relevante og dokumenteret hver for sig.
- **Konsekvens:** Forberedelse og start skal afvise en blandet kørsel eller opdele den eksplicit. UI og rapport skal beskrive, at separate kørsler er en bevidst sikkerhedsafgrænsning, ikke en manglende understøttelse af de enkelte handlinger. En senere version kan genoverveje blanding med særskilte acceptkriterier for status, genforsøg og auditspor.

## D-096 — HTTPS-filimport udsættes bag en eksplicit SSRF-grænse

- **Dato:** 2026-11-19
- **Status:** Accepteret
- **Beslutning:** Automatisk filhentning forbliver en ikke-implementeret Should-funktion i MVP'en. En senere implementation må kun hente fra en administratorgodkendt HTTPS-kilde og skal håndhæve domæne- og IP-kontrol, eksplicit redirectvalidering, timeout, streamingbaseret størrelsesgrænse, sikker credentialopbevaring og samme parserpipeline som manuel upload.
- **Begrundelse:** Manuel upload besvarer det centrale integrationsspørgsmål, mens vilkårlig serverbaseret URL-hentning åbner for SSRF, interne netværkskald, credentiallæk og ressourceangreb. En halv implementering ville derfor øge risikoen mere end den øger MVP'ens evidens.
- **Alternativer:** Fri HTTPS-URL indtastet af medarbejderen blev fravalgt på grund af SSRF. En leverandør-URL med credentials i query eller URL blev fravalgt på grund af lækagerisiko. Kun at kontrollere protokollen blev fravalgt, fordi DNS og redirects fortsat kan føre til interne adresser.
- **Konsekvens:** Arkitekturgrænsen og acceptkriterierne er dokumenteret, men UI og API eksponerer ikke URL-import. Funktionen må ikke aktiveres, før sikkerhedstestene i `docs/architecture/https-import-boundary.md` er gennemført.

## Skabelon til næste beslutning

```markdown
## D-097 — Kort titel

- **Dato:** ÅÅÅÅ-MM-DD
- **Status:** Foreslået | Accepteret | Erstattet | Afvist
- **Beslutning:** Hvad er valgt?
- **Begrundelse:** Hvorfor passer valget til problemformuleringen og projektets rammer?
- **Alternativer:** Hvilke realistiske muligheder blev overvejet?
- **Konsekvens:** Hvad betyder valget for kode, UI, test og rapport?
```
