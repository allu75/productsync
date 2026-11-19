# Opgaver og milepæle

## Sådan bruges filen

- Flyt kun en opgave til `I gang`, når der reelt arbejdes på den.
- Hold højst 1–3 større opgaver i gang samtidigt.
- Tilføj en ansvarlig og en dato, når projektets officielle kalender er kendt.
- En opgave er først færdig, når resultatet er dokumenteret eller testet.
- Registrér begrundede arkitekturvalg i `DECISIONS.md`.

## Næste handlinger

- [ ] Indsæt datoer for vejledning, intern demo og eventuelt forsvar, når de er kendt.
- [x] Vælg teknisk grundlag: TypeScript, Node.js/Express, Vue.js med Vite samt Git/GitHub.
- [x] Vælg MySQL som relationel database.
- [x] Vælg Kysely og `mysql2` til dataadgang.
- [x] Vælg modulær monolit med Vue-frontend og Express-backend i samme repository.
- [x] Fastlæg migration-first-strategi og generér Kyselys databasetyper fra det migrerede MySQL-skema.
- [x] Vælg Vitest og Playwright som testværktøjer.
- [x] Vælg npm workspaces og én `package-lock.json` til repositoryet.
- [x] Vælg TypeScript og Zod 4 til delte API-kontrakter og runtime-validering.
- [x] Vælg konkret codegen-værktøj og politik for genereret output under projektopsætningen.
- [x] Etablér eller få adgang til en isoleret PrestaShop-testinstallation.
- [x] Vælg PrestaShop 9.2 som primært testmål og 1.7.8.11 som reference/valgfri kompatibilitetstest.
- [x] Afgræns MVP'en til ét valgt aktivt målsprog pr. PrestaShop-forbindelse.
- [x] Indsaml eller konstruér 1–2 realistiske og anonymiserede leverandørfiler i CSV/XML.
- [x] Validér og færdigafgræns MVP'ens produktfelter ud fra `docs/architecture/normalized-product-model.md`.
- [x] Prioritér varianter, billeder, priser, lagerdata og fleksible tekniske attributter særskilt i MVP'en.
- [x] Afklar regler for beskyttede felter ved oprettelse af helt nye produkter.
- [x] Fastlæg faglige minimumsfelter for nye inaktive produkter.
- [x] Verificér PrestaShops tekniske minimumsfelter for inaktiv oprettelse i testmiljøet.
- [x] Definér sikkerhed og begrænsninger for HTTPS-filimport.
- [x] Definér obligatoriske normaliserede felter for match, opdatering og oprettelse.
- [x] Fastlæg MVP'ens konkrete CSV- og XML-afgrænsning.
- [x] Vælg MVP'ens konkrete transformationstyper.
- [x] Fastlæg rettigheder, bekræftelse, forhåndsvisning og audit for leverandørmapping.
- [x] Fastlæg grundlæggende valideringspolitik for filfejl, postfejl og advarsler.
- [x] Fremskaf eller konstruér en strukturelt anderledes CSV-referencecase til demonstration af generisk mapping.
- [x] Vælg sikker sessions- og autentifikationsmekanisme til personlige konti.
- [x] Design minimal brugeradministration for administrator og medarbejder.
- [x] Definér audit-hændelser og nødvendig opbevaring af gamle/nye værdier.
- [x] Design synkroniseringshistorik med status pr. produkt, variant og felt.
- [x] Design kontrolleret rollback-plan efter kerneflowet, hvis Should-scope kan nås.
- [x] Klassificér produktspecifikke og fatale fejl og design statusovergange for kørsler.
- [x] Design idempotent, kontrolleret genforsøg af fejlede og ikke-udførte elementer.
- [x] Fastlæg resultatstatus, fremdriftsvisning, filtre og sammenkædning af genforsøg.
- [ ] Afklar valuta, moms og rabatgrundlag for leverandørens indkøbspris.
- [x] Afgræns hvilke tekniske specifikationer MVP'en modellerer struktureret.
- [x] Fastlæg variantniveau som matchniveau.
- [x] Beslut manuelt MVP-flow for intern hovedreference, når leverandøren ikke leverer en.
- [x] Definér sikker normalisering og validering af EAN og SKU.
- [x] Beskriv et første komplet brugerflow fra import til synkroniseringsresultat.
- [x] Definér foreløbige succeskriterier for pålidelig synkronisering, databeskyttelse og brugerunderstøttelse.

## I gang

- [ ] Gennemfør kravanalysens første afklaringsrunde: aktør, nuværende arbejdsgang og konkrete problemer.

### Trin 1 — Projektfundament

- [x] Kontrollér installerede versioner af Node.js, npm, Git, MySQL og relevante udviklingsværktøjer.
- [x] Opdatér og verificér Node 24.22.2 LTS.
- [x] Installér og verificér lokal MySQL 8.4.13 som Windows-tjeneste.
- [x] Tilføj og verificér MySQLs `bin`-mappe i brugerens permanente `PATH`.
- [x] Opret og verificér `productsync_dev` samt den databaseafgrænsede bruger `productsync_app`.
- [x] Beslut Node 24 LTS som understøttet hovedversion; registrering i repositoryet udføres ved initialisering.
- [x] Opret Git-repository og npm-workspace-struktur uden domænefunktionalitet.
- [x] Fjern den forældede tomme `src/`-rodstruktur efter overgangen til `apps/` og `packages/`.
- [x] Initialisér et minimalt Vue 3-fundament med Vite og TypeScript.
- [x] Initialisér et minimalt Express-fundament med TypeScript, `tsx` og health endpoint.
- [x] Opret en delt TypeScript-pakke til Zod-kontrakter uden at definere hele domænemodellen på forhånd.
- [x] Tilføj fælles TypeScript-, lint- og formatteringskonfiguration.
- [x] Installér databaseværktøjerne og verificér MySQL-forbindelse samt migrationsrunner gennem API-workspacet.
- [x] Etablér Kysely-forbindelse, miljøvalidering og migration-first-struktur uden domænetabeller.
- [x] Vælg og dokumentér `kysely-codegen` til genererede databasetyper.
- [x] Tilføj miljøskabelon uden credentials og dokumentér lokal opsætning.
- [x] Konfigurér Vitest og verificér én smoke-test i hvert workspace.
- [x] Installér Playwright Chromium og verificér browser-smoke-testen lokalt.
- [x] Tilføj scripts til udvikling, build, typekontrol og test fra repositoryets rod.
- [x] Opret en enkel CI-kørsel til installation, typekontrol, lint, test, build og browser-smoke-test.
- [x] Dokumentér installation, lokal opstart og kvalitetskommandoer i `README.md`.

## Backlog

### Analyse og metode

- [ ] Validér den foreløbige aktør- og problembeskrivelse i `REQUIREMENTS.md`.
- [x] Validér det primære end-to-end-brugerflow på low-fidelity-niveau.
- [x] Formulér og prioriter funktionelle krav, ikke-funktionelle krav, forretningsregler og datakrav.
- [x] Tilføj testbare acceptkriterier til alle Must-krav.
- [x] Operationalisér problemformuleringens begreber: pålidelig, beskyttet og understøttet.
- [x] Omsæt succeskriterierne til en første test- og evalueringsmatrix.
- [x] Prioritér scenarierne i `docs/testing/test-evaluation-matrix.md` som P0/P1/P2.
- [x] Gennemgå og godkend koblingen mellem testscenarier og udviklingsrækkefølge.
- [x] Opret fixtures og konkrete testprocedurer til matrixens tekniske scenarier.
- [ ] Bekræft Centrano-feedets lagerbetydning, enheder, prisgrundlag og stabilitet for `group_id`.
- [x] Identificér relevante interessenter og primære brugere.
- [x] Planlæg dataindsamling og UX-evaluering.
- [x] Udarbejd realistiske brugertestopgaver for match, konflikter, ændringsplan og fejlresultat.
- [x] Formulér første udkast til opgavebaserede UX-scenarier i test- og evalueringsmatrixen.
- [x] Undersøg PrestaShop Webservice/API og relevante begrænsninger.
- [x] Dokumentér sikkerheds-, privatlivs- og datakvalitetsrisici.
- [x] Udarbejd rapportdisposition og kobling mellem produkt og undersøgelse.

### Domæne og arkitektur

- [x] Tegn et systemkontekstdiagram.
- [x] Definér det normaliserede produktformat.
- [x] Definér grænser mellem kerne, import, adapter og web-UI.
- [x] Modellér importkørsel, produktpost, match, ændringsforslag og konflikt.
- [x] Modellér synkroniseringskørsel og resultat pr. planhandling.
- [x] Beslut lagring af konfiguration, logs og kørselshistorik.
- [x] Opret første databasestruktur til uforanderlige ændringsplaner og deres godkendelser.
- [x] Implementér valideret, transaktionel og idempotent lagring af ændringsplan og godkendelse.
- [x] Definér bruger- og sessionstabeller samt kryptografisk password- og sessionstoken-grundlag uden standardkonto.
- [x] Implementér bruger- og sessionsrepositories samt eksplicit bootstrap af første administrator.
- [x] Opret den første lokale administrator gennem det eksplicitte bootstrap-flow.
- [x] Implementér login, logout og middleware, der sætter servervalideret actor-kontekst.
- [x] Verificér credentials, session og logout mod den lokale administratorkonto uden at vise tokenet.
- [x] Bind autentificering og sikker cookiepolitik i serverens composition root.
- [x] Verificér de monterede login-, session- og logout-ruter over lokal HTTP.
- [x] Implementér administratorbeskyttet oprettelse, listevisning og deaktivering af personlige konti.
- [x] Migrér og verificér transaktionelt auditspor samt sessionstilbagekaldelse ved deaktivering.
- [x] Verificér administratorruter, rollebeskyttelse og deaktivering over lokal HTTP.
- [x] Bind den sessionsbeskyttede synkroniserings-API til MySQL og PrestaShop-adapteren i serverens composition root.
- [x] Verificér monteret, sessionsbeskyttet læsning af ændringsplan og kørselsstatus over lokal HTTP.
- [x] Implementér og verificér Vue-login, automatisk sessionskontrol, logout og en rollebevidst administrationsramme.
- [x] Implementér og verificér administratorens read-only brugerliste med rolle og aktiv status.
- [x] Implementér og verificér kontrolleret brugeroprettelse i Vue med rollevalg og adgangskodebekræftelse.
- [x] Implementér og verificér bekræftet brugerdeaktivering samt tilbagekaldelse af aktive sessioner gennem Vue-flowet.
- [x] Implementér en sessionsbeskyttet, skrivefri CSV/XML-forhåndsvisning med filstørrelsesgrænse.
- [x] Implementér første Vue-importtrin med filvalg, formatindstillinger, fundne felter og højst fem eksempelposter.
- [x] Implementér og verificér skrivefri feltforbindelse med forslag, eksplicit fravalg og transformerede eksempelværdier.
- [x] Forbind og verificér farve og størrelse som fleksible, navngivne variantegenskaber.
- [x] Tilføj skrivefri, eksplicit oversættelse af leverandørens lagertekster til informativ lagerstatus.
- [x] Persistér versionerede leverandørprofiler med transaktionelt auditspor.
- [x] Montér og verificér en sessionsbeskyttet API til læsning, oprettelse og versionssikker opdatering af leverandørprofiler.
- [x] Lad brugeren navngive og gemme servervaliderede feltforbindelser som leverandørprofil version 1 uden at starte import.
- [x] Genbrug en eksisterende leverandørprofil i importflowet og kræv ny skrivefri kontrol af forbindelserne.
- [x] Vis skrivefri, normaliserede produktgrupper og varianter før produktmatch.
- [x] Vis skrivefri variantmatch mod PrestaShop med EAN-prioritet, SKU-fallback og tydelige tvetydige eller manglende resultater.
- [x] Lav en lille teknisk prototype af den mest risikable integration.

### Import og normalisering

- [x] Definér en fælles kontrakt for importkilder.
- [x] Implementér og test CSV-import på et afgrænset eksempel.
- [x] Implementér og test XML-import på et afgrænset eksempel.
- [ ] Implementér HTTPS-filimport efter det manuelle kerneflow, hvis Should-scope kan nås.
- [x] Design feltmapping og nødvendige transformationer.
- [x] Afgræns understøttede CSV- og XML-strukturer for MVP'en.
- [x] Design leverandørprofil, mappingvalidering og forhåndsvisning.
- [x] Vis forståelige valideringsfejl med række/element og felt.
- [x] Fastlæg datakvalitetsregler for mistænkelige nulværdier som vægt `0`.

### PrestaShop-adapter

- [x] Afklar autentifikation, endpoints og nødvendige produktoperationer.
- [x] Registrér og håndtér observeret PrestaShop-version i adapterforbindelsen.
- [x] Dokumentér præcist hvilke PrestaShop-versioner adapteroperationerne er testet mod.
- [x] Implementér læsning af et afgrænset produktudsnit.
- [x] Afprøv read-only-sammenkobling af kombinationer, variantegenskaber og lager.
- [x] Afprøv read-only-produkt- og variantbilleder med type- og størrelseskontrol.
- [x] Afprøv read-only-kategorier, producent og leverandør med nullable relationer.
- [x] Opret en separat lokal Webservice-nøgle med kun `GET` og `PATCH` til `products`.
- [x] Opret et dedikeret, inaktivt produkt til reversible skrivetests.
- [x] Afprøv en minimal `PATCH` af et beskrivelsesfelt med før-kontrol, efterkontrol og gendannelse.
- [x] Implementér opdatering af udvalgte felter i testmiljøet.
- [x] Håndtér timeouts, API-fejl og delvise fejl kontrolleret på tværs af alle nuværende adapteroperationer.
- [x] Afprøv pagination, eksakt referencefilter og klassificering af timeout/HTTP-fejl på produktlisten.
- [x] Anvend fælles timeout og fejlklassificering på alle nuværende read-only PrestaShop-kald.
- [x] Skriv integrationstests eller en reproducerbar testprocedure.

### Match og konflikter

- [x] Definér og begrund matchnøgler og deres prioritet.
- [x] Definér resultaterne: sikkert match, tvetydigt match og intet match.
- [x] Fastlæg matchoversigt, filtre, manuelle handlinger og begrænsning af massehandlinger.
- [x] Definér feltvise sammenlignings- og normaliseringsregler.
- [x] Klassificér konflikter efter risiko og nødvendig brugerhandling.
- [x] Fastlæg feltbaseret konfliktvisning, sikker standard og massehandlinger pr. feltgruppe.
- [x] Definér beskyttede felter og standardpolitik for opdatering.
- [x] Test med dubletter, manglende værdier og ændrede identifikatorer.

### UI/UX

- [x] Beskriv det primære brugerflow.
- [x] Lav low-fidelity-wireframes for upload/kildevalg, mapping, importresultat, match, konfliktbehandling, ændringsplan og kørselsresultat.
- [x] Gennemgå og validér brugerhistorierne i `docs/ux/user-stories.md`.
- [x] Erstat den testede tekniske betegnelse "Forbind felter" med en opgaveorienteret forklaring af kolonnernes betydning.
- [x] Gennemgå de resterende brugerrettede betegnelser og erstat unødigt tekniske ord som "feltmapping".
- [x] Design importstatus, valideringsfejl og tomme tilstande.
- [x] Afgræns hovedflowets resultatvisning og prioriter CSV-eksport som Should.
- [x] Definér konkrete valideringskoder og brugerrettede fejltekster for MVP-felterne.
- [x] Fastlæg informationsindholdet i datakvalitetsvisningen og prioriter CSV-fejlrapport som Should.
- [x] Design en sammenligningsvisning for gammel og ny værdi.
- [x] Tilføj skrivefri filtrering og midlertidige medarbejdervalg til matchforhåndsvisningen.
- [x] Persistér manuelle matchbeslutninger append-only med bruger, tidspunkt og automatisk matchøjebliksbillede.
- [x] Tilføj sessionsbeskyttet og idempotent API til lagring af manuelle matchbeslutninger.
- [x] Kobl matchforhåndsvisningens eksplicitte gemmehandling til den auditérbare beslutnings-API.
- [x] Gør den aktuelle brugers seneste gemte matchvalg tilgængelige som skrivefrit konfliktgrundlag.
- [x] Definér en skrivefri konfliktforhåndsvisning for gemte matchvalg og aktuelle destinationssnapshots.
- [x] Kobl leverandørfil, personlige matchvalg og friske PrestaShop-snapshots i et beskyttet skrivefrit endpoint.
- [x] Vis skrivefrie feltkonflikter i importflowet efter eksplicit gemte matchvalg.
- [x] Tilføj lokale konfliktvalg med **Behold eksisterende** som sikker standard og domænestyrede handlinger.
- [x] Persistér konfliktbeslutninger append-only med bruger, tidspunkt, valgt værdi og konfliktsnapshot.
- [x] Tilføj sessionsbeskyttet API, der genopbygger konfliktgrundlaget før lagring af feltvalg.
- [x] Kobl konfliktvisningens eksplicitte gemmehandling til den auditérbare beslutnings-API.
- [x] Genindlæs seneste konfliktbeslutninger som grundlag for en skrivefri ændringsplan.
- [x] Tilføj eksplicit, auditérbar godkendelse af den viste ændringsplan uden at blande nye produkter ind i opdateringsflowet.
- [x] Vis den indloggede brugers seneste godkendte planer i en skrivefri synkroniseringsoversigt.
- [x] Lad godkendelsens ejer forberede en kørsel idempotent efter en særskilt bekræftelse uden at starte den.
- [x] Lad planens ejer starte sin forberedte, understøttede kørsel efter en ny eksplicit bekræftelse og vis resultatet.
- [x] Design behandling af mange konflikter uden at miste overblik.
- [x] Gennemfør en tidlig brugertest, registrér stop i trin 2 og omsæt fundet til en første UI-forenkling.
- [x] Gentest login, filvisning og kolonneforståelse med samme målgruppe.
- [x] Iterér og evaluer den sammenhængende løsning.

### Synkronisering, sikkerhed og sporbarhed

- [x] Generér en read-only ændringsplan før eksterne data ændres.
- [x] Definér og test auditérbar godkendelse efter projektets felt- og konfliktpolitik.
- [x] Persistér plan og godkendelse transaktionelt med fingeraftrykskontrol.
- [x] Håndhæv den gemte godkendelse ved transaktionel og idempotent oprettelse af en synkroniseringskørsel.
- [x] Fastlæg ændringsplanens informationsindhold og eksplicitte godkendelse.
- [x] Definér og test feltvis friskhedskontrol mod nyere destinationsværdier før opdatering.
- [x] Kobl standardproduktets beskrivelse til read-only genlæsning og friskhedskontrol i PrestaShop-adapteren.
- [x] Kobl friskhedskontrollen til genlæsning fra PrestaShop umiddelbart før hver skriveoperation.
- [x] Implementér første afgrænsede beskrivelsesexecutor med versionskontrol, friskhedstjek og efterverifikation.
- [x] Orkestrér én gemt beskrivelseshandling fra godkendt plan til klassificeret kørselsresultat.
- [x] Understøt sikker genoptagelse af den første beskrivelsesexecutor efter afbrudt resultatlagring eller kørselsafslutning.
- [x] Tilføj en lokal ende-til-ende-diagnose med rigtig MySQL-persistens og simuleret PrestaShop.
- [x] Forbered en eksplicit bekræftet live-diagnose, der kun kan ændre det inaktive ProductSync-testprodukt.
- [x] Definér og test en beskyttet HTTP-API-grænse til planvisning, kørselsstatus og bekræftet udførelse.
- [x] Genlæs aktuelle EAN-, indkøbspris- og vægtværdier for valgte PrestaShop-destinationer uden skrivning.
- [x] Sørg for, at genforsøg ikke skaber ukontrollerede dobbeltændringer i den første afgrænsede beskrivelsesexecutor.
- [x] Log hvem/hvad/hvornår/resultat for hver kørsel og vis brugerens gemte historik efter genindlæsning.
- [x] Definér kørsels- og handlingskontrakt med bruger, tider, snapshots og fejlplads.
- [x] Definér og test sikre statusovergange samt samlet resultat for en synkroniseringskørsel.
- [x] Persistér kørselsstart, handlingsresultater og afslutning atomisk og idempotent.
- [x] Undersøg og beslut behovet for rollback.
- [x] Beskyt credentials og undgå følsomme data i logs og repository.

### Test og aflevering

- [x] Gennemfør første tidlige brugertest og registrér afbrudt feltforbindelsesopgave.
- [x] Gentest kolonneforståelsen efter sproglig og visuel forenkling (4 minutter, hjælpeniveau 1).
- [x] Saml importarbejdsgangen i fire progressive faser med forklaring af formål og sikkerhedsgrænse.
- [x] Gentest hele fire-fase-forløbet med en person, der ikke har fået arbejdsgangen forklaret på forhånd (gennemført på 6 minutter).
- [x] Reducér informationsmængden i fase 2 ved at vise forslag først og kolonnedetaljer efter behov.
- [x] Gør den tekniske værdi-for-værdi-kontrol valgfri ved succes og automatisk synlig ved fejl.
- [x] Gentest den forenklede fase 2 (hjælpeniveau 1) og tydeliggør, at tekniske detaljer kun er relevante ved fejl.
- [x] Bekræft ved afsluttende gentest, at fase 2 kan gennemføres selvstændigt uden yderligere hjælp (hjælpeniveau 0).
- [x] Bekræft, at fase 3 kan gennemføres uden hjælp, inklusive et selvstændigt valg om at oprette to fundne poster som nye.
- [x] Bekræft, at fase 4 kan gennemføres uden hjælp frem til godkendelse af ændringsplanen, uden at synkroniseringen startes.
- [x] Tilføj en tydelig og sikker overgang fra den godkendte ændringsplan til den separate synkroniseringsside.
- [x] Medtag gemte "Opret som ny"-valg som restriktive produktoprettelser i den autoritative ændringsplan.
- [x] Gem komplette variant-snapshots i produktoprettelseshandlinger, så en godkendt plan er selvbærende.
- [x] Implementér en isoleret executor til restriktive produkter og kombinationer med egenskabs-preflight og efterverifikation.
- [x] Kobl produktoprettelsesexecutoren til planens ejers separate starttrin med tydelig udføreridentitet i auditsporet og en deaktiveret standardlås.
- [x] Verificér produktoprettelsen ende-til-ende med rigtig MySQL-persistens og simulerede PrestaShop-operationer.
- [x] Gennemfør en særskilt bekræftet live-test af produktoprettelsen som en inaktiv, restriktiv testkladde.
- [x] Definér teststrategi og prioriter de risikofyldte regler.
- [x] Opret stabile fixtures for CSV, XML og PrestaShop-svar.
- [x] Udarbejd et lille renset XML-fixture fra referencekatalogets strukturelle cases.
- [x] Mål parsing og normalisering med mindst 7.500 repræsentative poster.
- [x] Test et komplet happy path-forløb fra leverandør-CSV til afsluttet simuleret synkronisering.
- [x] Test en delvist mislykket kørsel med bevaret succes for en uafhængig handling.
- [x] Test et selektivt genforsøg, som ikke gentager allerede gennemførte handlinger.
- [x] Kontrollér samlet, at credentials ikke optræder i HTTP-fejl, logs eller auditdata.
- [x] Test ugyldige filer, netværksfejl, konflikter og delvist mislykkede kørsler.
- [x] Evaluér løsningen op imod problemformuleringen og succeskriterierne.
  - [x] Udarbejd en foreløbig evidensbaseret MVP-evaluering med tydelige begrænsninger og resterende huller.
  - [x] Sammenhold en godkendt flerhandlingsplan med præcis de udførte beskrivelses-executorkald.
  - [x] Verificér den komplette auditkæde fra personlig bruger og beslutninger til gemt kørselsresultat.
  - [x] Saml feltbeskyttelsen for udeladt valg, manglende EAN/billeder samt beskyttet salgspris og kategorier.
  - [x] Verificér en nyere PrestaShop-værdi fra gemt godkendt kørsel til blokeret resultat uden PATCH.
  - [x] Fasthold blandede feltændringer og produktoprettelser som separate MVP-kørsler.
  - [x] Saml moderatorguide og registreringsskema til den afsluttende målrettede brugertest.
  - [x] Tilføj en brugerhandling til selektivt genforsøg, så U-06 kan gennemføres fuldt.
  - [x] Klargør reproducerbar lokal testfil og personlig delvis testkørsel uden PrestaShop-skrivning.
  - [x] Gør tvetydige og manglende matchvalg selvforklarende ud fra brugertestfundet.
  - [x] Find og ret den reproducerbare fejl ved dannelse af ændringsplanen i den afsluttende brugertest.
  - [x] Gennemfør den afsluttende målrettede brugertest uden live-skrivning og registrér resultaterne kvalitativt.
  - [x] Luk de prioriterede evidenshuller og skriv den endelige MVP-vurdering.
- [x] Klargør demo, rapportbilag og reproducerbar installationsvejledning.
  - [x] Skriv én reproducerbar lokal installations- og opstartsvejledning med fejlkontroller.
  - [x] Beskriv et kort, skrivefrit demonstrationsforløb.
  - [x] Udvælg og klargør de endelige rapportbilag.

## Færdig

- [x] Godkend problemformuleringen.
- [x] Fastlæg hovedretningen: webbaseret integrationssystem, generisk motor, CSV/XML, PrestaShop, produktmatch, konflikter og stærk UI/UX.
- [x] Aftal, at brugeren selv koder med Codex og ChatGPT som sparringspartnere.

## Milepæle og deadlines

Den officielle afleveringsfrist er **11. december 2026 kl. 12.00 via WISEflow**. Datoer for vejledning, intern demo og eventuelt forsvar er endnu ikke registreret. Interne milepæle skal planlægges baglæns fra afleveringsfristen og markeres tydeligt som projektets egne arbejdsfrister.

| Milepæl | Resultat | Dato | Status |
|---|---|---:|---|
| M0 — Projektgrundlag | Scope, beslutningslog, backlog og arbejdsform | 29.10.2026 | I gang |
| M1 — Afgrænsning | MVP, stack, succeskriterier og testmiljø besluttet | Uafklaret | Ikke startet |
| M2 — Risikoprototype | Filimport og PrestaShop-kommunikation afprøvet | Uafklaret | Ikke startet |
| M3 — Første vertikale flow | Import → match → preview → testopdatering | Uafklaret | Ikke startet |
| M4 — Konflikt-UX | Konfliktflow implementeret og tidligt evalueret | Uafklaret | Ikke startet |
| M5 — Samlet evaluering | Tests, brugerevaluering og analyse gennemført | Uafklaret | Ikke startet |
| M6 — Afleveringsklar | Kode, rapport, bilag og demo kvalitetssikret | Uafklaret | Ikke startet |
| Officiel aflevering | Endelig aflevering via WISEflow | 11.12.2026 kl. 12.00 | Bekræftet |

## Definition of Done for en funktion

- Krav og forventet brugeradfærd er forståelige.
- Koden er skrevet eller aktivt gennemgået og forstået af brugeren.
- Relevant happy path og mindst én vigtig fejltilstand er testet.
- Fejl vises eller logges på en måde, der kan handles på.
- Nye større valg er registreret i beslutningsloggen.
- Bruger- eller rapportdokumentation er opdateret, hvor det er relevant.
