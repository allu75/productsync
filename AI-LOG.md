# AI-log

## Formål

Loggen gør brugen af Codex, ChatGPT og andre AI-værktøjer gennemsigtig. Den skal gøre det muligt at forklare, hvad AI bidrog med, og hvad brugeren selv vurderede, ændrede og implementerede.

Loggen erstatter ikke commits, kildehenvisninger eller almindelig dokumentation. Studieordningens og institutionens regler for AI-brug har altid forrang.

## Hvad registreres?

Registrér AI-brug, når den har væsentlig indflydelse på eksempelvis:

- afgrænsning eller problemforståelse,
- arkitektur- og teknologivalg,
- kode, tests eller fejlsøgning,
- UX-design og evaluering,
- analyse, argumentation eller tekst til rapporten.

Små sproglige rettelser og almindelig autocomplete kan samles i en kort periodepost, hvis institutionens regler tillader det.

## Poster

### 2026-10-29 — Fælles projektstruktur

- **Værktøj:** Codex, med kontekst fra tidligere ChatGPT-samtale.
- **Formål:** Samle den aftalte retning i en overskuelig mappe- og dokumentstruktur.
- **Input:** Godkendt problemformulering samt aftaler om selvstændig webapplikation, generisk motor, CSV/XML, PrestaShop-adapter, produktmatch, datakonflikter, UI/UX og AI som sparringspartner.
- **AI-bidrag:** Første udkast til `PROJECT.md`, `DECISIONS.md`, `TASKS.md`, `AI-LOG.md` og en teknologineutral mappestruktur.
- **Brugerens ansvar:** Kontrollere at beslutninger og scope er korrekt gengivet; indsætte officielle deadlines; vælge stack; godkende eller tilpasse strukturen; skrive applikationen.
- **Resultat:** Projektgrundlag oprettet. Konkrete deadlines og teknologivalg står fortsat åbne.

### 2026-10-29 — Teknisk grundlag

- **Værktøj:** Codex, med brugerens oplysninger om tidligere erfaring og drøftelser.
- **Formål:** Fastholde projektets grundlæggende teknologistak.
- **Input:** Frit teknologivalg samt erfaring med Node.js/Express, Vue.js, JavaScript/TypeScript og GitHub fra uddannelsen.
- **AI-bidrag:** Anbefalede TypeScript på tværs af frontend og backend og formulerede begrundelse, alternativer og konsekvenser i beslutningsloggen.
- **Brugerens ansvar:** Bekræfte at valget fortsat passer til egne kompetencer og implementere løsningen.
- **Resultat:** TypeScript, Node.js/Express, Vue.js samt Git/GitHub registreret; database og øvrige værktøjer er fortsat åbne valg.

### 2026-10-29 — Valg af database

- **Værktøj:** Codex.
- **Formål:** Vurdere MySQL i forhold til ProductSync frem for alene at vælge ud fra vane.
- **Input:** Brugeren har mest erfaring med MySQL, men prioriterer den database, der passer bedst til applikationen.
- **AI-bidrag:** Sammenholdt projektets relationelle data- og transaktionsbehov med MySQL, PostgreSQL og en dokumentdatabase og formulerede beslutningens begrundelse og konsekvenser.
- **Brugerens ansvar:** Udforme, forstå og validere den konkrete datamodel og dens integritetsregler.
- **Resultat:** MySQL valgt; dataadgangsteknologien er fortsat et åbent valg.

### 2026-10-29 — Valg af dataadgang

- **Værktøj:** Codex med opslag i officiel dokumentation for Kysely, Prisma, Drizzle og Sequelize.
- **Formål:** Vælge dataadgang til TypeScript og MySQL uden tidligere brugerpræference.
- **Input:** Den valgte stack og brugerens oplysning om ikke at have erfaring med de nævnte dataadgangsværktøjer.
- **AI-bidrag:** Sammenlignede MySQL-understøttelse, TypeScript-understøttelse, transaktioner, migrations, modenhed og læringsværdi.
- **Brugerens ansvar:** Lære og forstå de anvendte SQL-forespørgsler, migrations og transaktionsgrænser samt kontrollere valget gennem en lille prototype.
- **Resultat:** Kysely med `mysql2` valgt. Strategi for migrations og databasetyper skal afprøves og dokumenteres.

### 2026-10-29 — Overordnet applikationsarkitektur

- **Værktøj:** Codex.
- **Formål:** Vælge en overskuelig arkitektur for ProductSync og sammenholde den med den kendte struktur fra Modulex-projektet.
- **Input:** Ønske om Vue-frontend og Express-backend i samme repository samt behov for klare grænser mellem import, matching, konflikter, synkronisering og PrestaShop.
- **AI-bidrag:** Foreslog en modulær monolit og forklarede forskellen mellem repository-struktur, traditionel lagdelt monolit og modulær monolit.
- **Brugerens ansvar:** Fastholde modulgrænserne under implementeringen og vurdere, om strukturen fortsat understøtter de konkrete brugerflows.
- **Resultat:** Modulær monolit i ét repository valgt; microservices, separat worker og jobkø tilføjes ikke uden et dokumenteret behov.

### 2026-10-29 — Migrationer og databasetyper

- **Værktøj:** Codex med opslag i Kyselys officielle dokumentation.
- **Formål:** Fastlægge én reproducerbar arbejdsgang for MySQL-skema og TypeScript-databasetyper.
- **Input:** MySQL, Kysely og krav om sporbarhed og dataintegritet.
- **AI-bidrag:** Foreslog versionsstyrede migrationer som skemahistorik og generering af `Database`-interfacet fra den migrerede database.
- **Brugerens ansvar:** Skrive og gennemgå migrationerne, forstå deres konsekvenser og kontrollere de genererede typer.
- **Resultat:** Migration-first-strategi valgt; konkret codegen-værktøj afprøves under opsætningen.

### 2026-10-29 — Testværktøjer

- **Værktøj:** Codex med opslag i den officielle dokumentation for Vitest og Playwright.
- **Formål:** Vælge værktøjer til hurtige automatiske tests og komplette browserforløb.
- **Input:** Vue/Vite-frontend, Express-backend og ProductSyncs risikofyldte import-, match-, konflikt- og synkroniseringsregler.
- **AI-bidrag:** Forklarede forskellen mellem testniveauerne og anbefalede mange Vitest-tests samt få målrettede Playwright-tests.
- **Brugerens ansvar:** Udforme relevante testscenarier, forstå assertions og mocks og vurdere resultaterne kritisk.
- **Resultat:** Vitest og Playwright accepteret som projektets testværktøjer.

### 2026-10-30 — Repository og package manager

- **Værktøj:** Codex med opslag i npm's officielle dokumentation.
- **Formål:** Vælge en enkel struktur til frontend, backend og delte kontrakter i samme repository.
- **Input:** Erfaring med npm fra Modulex og beslutningen om en modulær monolit i ét repository.
- **AI-bidrag:** Sammenlignede npm workspaces med separate repositories og ekstra monorepo-værktøjer.
- **Brugerens ansvar:** Forstå placeringen af afhængigheder og vedligeholde scripts og låsefil under implementeringen.
- **Resultat:** npm workspaces valgt; Nx/Turborepo tilføjes ikke uden et senere dokumenteret behov.

### 2026-10-30 — TypeScript og API-validering

- **Værktøj:** Codex med opslag i Zods officielle dokumentation.
- **Formål:** Vælge en forståelig strategi for statiske typer og validering af data ved runtime.
- **Input:** ProductSyncs TypeScript-stack og behov for at dele REST-API-kontrakter mellem Vue og Express.
- **AI-bidrag:** Forklarede forskellen mellem TypeScript, Zod, domæneregler og database-constraints og anbefalede Zod 4 til API-kontrakter.
- **Brugerens ansvar:** Forstå schemaerne, udforme relevante fejlbeskeder og undgå at placere al forretningslogik i valideringslaget.
- **Resultat:** TypeScript og Zod 4 accepteret; grænsen mellem transport-, domæne- og databaseregler er dokumenteret.

### 2026-10-30 — Struktur for kravspecifikation

- **Værktøj:** Codex.
- **Formål:** Etablere en trinvis og sporbar kravproces før implementeringen.
- **Input:** Problemformuleringen, den aftalte afgrænsning og de hidtidige tekniske beslutninger.
- **AI-bidrag:** Oprettede første udkast til problemkontekst, interessenter, systemgrænse, brugerflow, kravkategorier og afklaringsspørgsmål.
- **Brugerens ansvar:** Korrigere antagelser, bidrage med den faktiske arbejdsgang og validere krav og prioriteringer.
- **Resultat:** `REQUIREMENTS.md` oprettet som arbejdsdokument; konkrete krav afventer første afklaringsrunde.

### 2026-10-30 — Nuværende arbejdsgang i referencecase

- **Værktøj:** Codex.
- **Formål:** Omsætte brugerens praktikerfaring til et tydeligt udgangspunkt for kravanalysen.
- **Input:** Ejer/medarbejder finder produktdata på leverandørens side og overfører dem manuelt til PrestaShop.
- **AI-bidrag:** Formulerede den observerede arbejdsgang og adskilte den fra foreløbige antagelser om tidsforbrug, fejl og datarisiko.
- **Brugerens ansvar:** Korrigere beskrivelsen og levere konkrete eksempler på problemer og relevante produktfelter.
- **Resultat:** Primær aktør og referenceproces præciseret; problemkonsekvenser mangler validering.

### 2026-10-30 — Produktdata i referencecasen

- **Værktøj:** Codex med visuel gennemgang af brugerens skærmbilleder.
- **Formål:** Identificere bredden og kompleksiteten af de data, der blev overført manuelt i praktikken.
- **Input:** Oplysning om at alle tilgængelige data inklusive billeder typisk blev hentet samt fire skærmbilleder af varianter, beskrivelse, specifikationer og størrelsesdata.
- **AI-bidrag:** Samlede de observerede felter i datakategorier og fremhævede kravmæssige konsekvenser ved varianter, billeder, priser, lager og fleksible attributter.
- **Brugerens ansvar:** Bekræfte feltfortolkningerne og prioritere, hvilke datakategorier bachelorversionen skal håndtere.
- **Resultat:** Referencecasens feltlandskab dokumenteret; MVP-feltlisten er fortsat åben.

### 2026-10-30 — Beskyttede produktfelter

- **Værktøj:** Codex.
- **Formål:** Omsætte praktikerfaring til en testbar regel for beskyttelse af eksisterende produktdata.
- **Input:** Leverandørdata måtte ikke overskrive salgspris, EAN, kategorier eller billeder.
- **AI-bidrag:** Formulerede BR-001 med begrundelse, Must-prioritet og acceptkriterier og identificerede åbne tilfælde for tomme felter og nye produkter.
- **Brugerens ansvar:** Bekræfte reglerne for tomme felter og oprettelse af nye produkter.
- **Resultat:** Første validerede forretningsregel og acceptkriterier tilføjet til kravspecifikationen.

### 2026-10-30 — Manglende beskyttede felter

- **Værktøj:** Codex.
- **Formål:** Afklare forskellen mellem at overskrive en eksisterende værdi og udfylde et tomt felt.
- **Input:** Brugeren vurderede, at manglende EAN og billeder kunne udfyldes, eventuelt efter medarbejderens bekræftelse.
- **AI-bidrag:** Foreslog manuel godkendelse efter sikkert match og adskilte EAN/billeder fra lokalt bestemte salgspriser/kategorier.
- **Brugerens ansvar:** Godkendte reglen og skal senere medvirke til at definere kriterierne for sikkert match.
- **Resultat:** BR-002 valideret med acceptkriterier.

### 2026-10-30 — Opdaterbare felter og lagerafgrænsning

- **Værktøj:** Codex.
- **Formål:** Klassificere hvilke leverandørfelter ProductSync må foreslå, hvilke der kræver særskilt godkendelse, og hvilke der ikke må skrives i MVP'en.
- **Input:** Beskrivelse, tekniske specifikationer, mål og vægt som relevante opdateringer samt usikkerhed om indkøbspris og lagerstatus.
- **AI-bidrag:** Foreslog feltbaseret risikoklassifikation og afgrænsede lagerstatus til informativ visning i MVP'en.
- **Brugerens ansvar:** Godkendte klassifikationen og skal senere afklare prisgrundlag og konkrete specifikationsfelter.
- **Resultat:** BR-003–BR-006 valideret med acceptkriterier.

### 2026-10-30 — Produktmatch

- **Værktøj:** Codex.
- **Formål:** Omsætte den praktiske identifikation af produkter til en sikker og testbar matchstrategi.
- **Input:** Match blev primært foretaget med EAN, derefter varenummer/SKU og til sidst manuel vurdering.
- **AI-bidrag:** Formulerede prioritering, entydighedskrav, tvetydige tilfælde, matchstatusser og acceptkriterier.
- **Brugerens ansvar:** Bekræfte om matching skal foregå på produkt- eller variantniveau og senere validere normaliseringsreglerne.
- **Resultat:** BR-007 valideret.

### 2026-10-30 — Variantmatch og hovedreference

- **Værktøj:** Codex.
- **Formål:** Skelne mellem match af varianter og gruppering under et hovedprodukt.
- **Input:** Varianter skal matches enkeltvis; referencecasen oprettede en intern hovedreference ved at ændre en variantreference, eksempelvis `259600120` til `259600000`.
- **AI-bidrag:** Formulerede variantkrav, krav om gruppering uden leveret hovedreference og markerede nulstillingsreglen som lokal frem for generisk.
- **Brugerens ansvar:** Bekræfte MVP'ens flow for manuel eller foreslået intern hovedreference.
- **Resultat:** BR-008 valideret; BR-009 delvist valideret.

### 2026-10-30 — MVP-flow for intern hovedreference

- **Værktøj:** Codex.
- **Formål:** Afgrænse en sikker, generisk løsning på manglende leverandør-hovedreference.
- **Input:** Brugeren godkendte manuel gruppering og manuel hovedreference i MVP'en.
- **AI-bidrag:** Tilføjede unikhedskontrol, separat internt ID og placerede automatiske leverandørregler uden for MVP'en.
- **Brugerens ansvar:** Indtaste og kontrollere hovedreferencen i det senere brugerflow.
- **Resultat:** BR-009 færdigvalideret.

### 2026-10-30 — Oprettelse af nye produkter

- **Værktøj:** Codex.
- **Formål:** Afklare om bachelorversionen kun opdaterer eksisterende produkter eller også opretter nye.
- **Input:** Brugeren fastslog, at ProductSync skal kunne oprette helt nye produkter.
- **AI-bidrag:** Formulerede FR-001 for hovedprodukt, varianter, oprettelsesplan og resultatsporing og identificerede åbne publicerings- og feltregler.
- **Brugerens ansvar:** Fastlægge kladde-/publiceringsflow og de lokale felter, der kræves før oprettelse.
- **Resultat:** Oprettelse af nye produkter og varianter klassificeret som Must.

### 2026-10-30 — Inaktiv oprettelse

- **Værktøj:** Codex.
- **Formål:** Beskytte webshoppen mod automatisk publicering af ufuldstændige nye produkter.
- **Input:** Brugeren godkendte, at nye produkter oprettes inaktive i MVP'en.
- **AI-bidrag:** Formulerede BR-010 og acceptkriterier for status og tydelig efterfølgende medarbejderhandling.
- **Brugerens ansvar:** Kontrollere og aktivere produktet gennem det senere aftalte flow.
- **Resultat:** Inaktiv oprettelse fastlagt som Must-regel.

### 2026-10-30 — Aktivering i PrestaShop

- **Værktøj:** Codex.
- **Formål:** Placere ansvaret for den endelige publicering af nye produkter.
- **Input:** Brugeren godkendte, at medarbejderen aktiverer produktet direkte i PrestaShop.
- **AI-bidrag:** Præciserede systemgrænsen og resultatvisningens nødvendige besked.
- **Brugerens ansvar:** Foretage den endelige kontrol og aktivering i PrestaShop.
- **Resultat:** ProductSync opretter, men publicerer ikke, nye produkter i MVP'en.

### 2026-10-30 — Prioritering af importkilder

- **Værktøj:** Codex.
- **Formål:** Afgrænse ønsket om manuel og automatisk import fra filer, URL, FTP og API.
- **Input:** Brugeren ønskede, at ProductSync også kunne hente filer automatisk fra URL, FTP eller API.
- **AI-bidrag:** Opdelte kilderne efter kompleksitet og foreslog MoSCoW-prioritering samt en fælles `ImportSource`-grænse.
- **Brugerens ansvar:** Godkendte prioriteringen og skal senere levere realistiske CSV/XML-eksempler.
- **Resultat:** Manuel upload er Must, brugerstartet HTTPS er Should, planlagt URL/SFTP er Could, og FTP/leverandør-API er Won't i MVP'en.

### 2026-10-30 — Feltmapping

- **Værktøj:** Codex.
- **Formål:** Forklare og afgrænse oversættelsen fra leverandørfelter til ProductSyncs fælles produktmodel.
- **Input:** Behovet for en generisk motor på tværs af CSV/XML og forskellige leverandørformater.
- **AI-bidrag:** Forklarede mapping, normalisering, transformationer, leverandørprofiler og forskellen mellem CSV- og XML-kompleksitet og foreslog MoSCoW-afgrænsning.
- **Brugerens ansvar:** Godkendte retningen og skal senere bidrage med realistiske filer og kontrollere mappingens betydning.
- **Resultat:** FR-005 og FR-006 valideret; universel XML-/transformationsdesigner er uden for MVP'en.

### 2026-10-30 — Administrativ adgang

- **Værktøj:** Codex.
- **Formål:** Afgrænse brugere, roller og adgangsstyring i MVP'en.
- **Input:** Ét fælles administrativt login er tilstrækkeligt.
- **AI-bidrag:** Formulerede adgangskrav og tydeliggjorde konsekvensen for audit-sporbarhed og senere produktionsbrug.
- **Brugerens ansvar:** Godkendte afgrænsningen og skal senere vælge loginoplysninger og opbevaring efter den valgte sikkerhedsmekanisme.
- **Resultat:** FR-007 blev først valideret med ét fælles login; beslutningen blev senere erstattet samme dag.

### 2026-10-30 — Personlige konti og roller

- **Værktøj:** Codex.
- **Formål:** Revurdere adgangsmodellen ud fra behovet for ansvarlighed og opfølgning på fejl.
- **Input:** Brugeren fremhævede, at personlige logins gør det muligt at spore, hvilken medarbejder der udførte en handling.
- **AI-bidrag:** Foreslog rollerne administrator og medarbejder, en minimal brugeradministration og identitet i audit-loggen uden et avanceret rettighedssystem.
- **Brugerens ansvar:** Samtykkede til at erstatte den tidligere beslutning om fælles login.
- **Resultat:** FR-007 revideret og FR-008 valideret; fælles login er ikke længere gældende.

### 2026-10-30 — Historik og rollback

- **Værktøj:** Codex.
- **Formål:** Afgrænse nødvendig sporbarhed og ønskelig genopretning efter synkroniseringsfejl.
- **Input:** Brugeren bad om fordele og ulemper ved rollback og godkendte niveau 1 som Must og niveau 2 som Should.
- **AI-bidrag:** Skelnede mellem audit-log, kontrolleret rollback-plan og fuldautomatisk kompensation af eksterne API-kald.
- **Brugerens ansvar:** Godkendte prioriteringen og skal senere evaluere, om Should-funktionen kan nås efter kerneflowet.
- **Resultat:** FR-009 og FR-010 valideret; automatisk rollback og automatisk produktsletning er uden for MVP'en.

### 2026-10-30 — Delvise fejl og genforsøg

- **Værktøj:** Codex.
- **Formål:** Definere pålidelig adfærd, når enkelte produkter eller hele integrationen fejler under en kørsel.
- **Input:** Brugeren ønskede fortsat behandling af øvrige produkter og præcis efterfølgende status.
- **AI-bidrag:** Foreslog isolering pr. hovedprodukt, fatale stopbetingelser, afhængighed mellem hovedprodukt og varianter samt kontrolleret genforsøg.
- **Brugerens ansvar:** Godkendte den præciserede strategi.
- **Resultat:** NFR-001 og FR-011 valideret som Must.

### 2026-10-30 — Analyse af Centrano XML-katalog

- **Værktøj:** Codex med lokal, skrivebeskyttet XML-analyse.
- **Formål:** Erstatte antagelser om feedstruktur og datamængde med en realistisk referencefil.
- **Input:** `catalog (1).xml`, cirka 3,1 MB, downloadet af brugeren fra Centrano.
- **AI-bidrag:** Optalte poster og grupper, analyserede felter, identifikatorer, priser, lager, dimensioner og datakvalitetsafvigelser og udledte kravmæssige konsekvenser.
- **Brugerens ansvar:** Kontrollere leverandørens dokumentation og rettigheder samt bekræfte betydning, enheder og prisgrundlag.
- **Resultat:** Analyse gemt i `docs/research/centrano-catalog-analysis.md`; NFR-002 fastsat til mindst 7.500 poster. Originalkataloget blev ikke kopieret til repositoryet.

### 2026-10-30 — Afgrænsning af generiskhed

- **Værktøj:** Codex.
- **Formål:** Forhindre at én leverandørs referencefil bliver behandlet som universelt format.
- **Input:** Brugeren fremhævede, at andre leverandørers XML/CSV sandsynligvis ser anderledes ud.
- **AI-bidrag:** Præciserede forskellen mellem en generisk, konfigurerbar mappingmotor og automatisk forståelse af vilkårlige filer.
- **Brugerens ansvar:** Bidrage med eller godkende en strukturelt anderledes CSV-referencecase.
- **Resultat:** Kildespecifikke felter er eksplicit isoleret til leverandørprofiler, og generiskhed skal demonstreres på tværs af CSV og XML.

### 2026-10-30 — Første normaliserede produktmodel

- **Værktøj:** Codex.
- **Formål:** Samle de validerede krav i en leverandørneutral model, som kan bruges til mapping og senere wireframes.
- **Input:** Feltpolitikken, variantmatch, Centrano-analysen, generiskhedskravet og MVP-prioriteringen.
- **AI-bidrag:** Oprettede første modeludkast for produktgruppe, variant, specifikationer, penge, lager, billeder, proveniens og feltstatus.
- **Brugerens ansvar:** Gennemgå begreber og prioritering og bidrage til de åbne feltafgrænsninger.
- **Resultat:** `docs/architecture/normalized-product-model.md` oprettet; modellen er designudkast og ikke implementeringskode.

### 2026-10-30 — Minimumsfelter for nyt produkt

- **Værktøj:** Codex.
- **Formål:** Fastlægge hvornår ProductSync fagligt må oprette et nyt inaktivt produkt.
- **Input:** Brugeren godkendte forslaget om navn, hovedreference og mindst én variant med SKU samt valgfri EAN.
- **AI-bidrag:** Adskilte faglige minimumskrav fra eventuelle ekstra tekniske API-krav i PrestaShop.
- **Brugerens ansvar:** Godkendte feltminimum og skal senere medvirke til API-verifikation i testmiljøet.
- **Resultat:** FR-001 præciseret og feltminimum lukket som kravspørgsmål.

## Skabelon

```markdown
### ÅÅÅÅ-MM-DD — Kort titel

- **Værktøj/model:**
- **Formål:**
- **Input/prompt i korte træk:**
- **AI-bidrag:**
- **Brugerens kontrol og ændringer:**
- **Resultat:**
- **Berørte filer/afsnit:**
```

## Principper for AI-samarbejdet

- Bed om forklaringer, alternativer og kritik frem for automatisk at acceptere første forslag.
- Brug AI til afgrænsede opgaver, så løsningen kan forstås og verificeres.
- Indsæt ikke kode i projektet, før dens funktion, risici og testbehov er forstået.
- Kontrollér tekniske påstande i primær dokumentation, især om PrestaShop, sikkerhed og biblioteker.
- Del ikke adgangskoder, API-nøgler, persondata eller fortrolige leverandørdata med AI.
- Bevar prompts eller relevante uddrag, hvis uddannelsens regler kræver dokumentation.
# 2026-10-30 — Low-fidelity-flow og brugerhistorier

- Det overordnede wireframe-flow blev accepteret af brugeren.
- UI-betegnelser blev markeret som foreløbige; især "feltmapping" bør erstattes af en mere forståelig brugerrettet tekst, eksempelvis "Tilpas leverandørdata".
- Det validerede flow blev omsat til 15 prioriterede brugerhistorier i `docs/ux/user-stories.md` med acceptkriterier for MVP'ens hovedforløb.
- Der er ikke genereret applikationskode; materialet er et planlægnings- og valideringsgrundlag.

## Valideringspolitik godkendt

- Brugeren godkendte tre niveauer af importvalidering.
- Filfejl og ufortolkelig grundstruktur stopper hele importen.
- Postfejl isolerer det berørte produkt eller den berørte variant, mens uafhængige poster kan fortsætte.
- Advarsler tillader fortsat behandling, men skal vises tydeligt.
- Beslutningen er registreret som FR-012 og BR-011 i kravspecifikationen.

## Datakvalitetsvisning godkendt

- Brugeren godkendte en oversigt med antal gyldige poster, postfejl og advarsler.
- Valideringsfund skal kunne filtreres og vise post/variant, felt, problem, kildeværdi og om muligt en løsning.
- CSV-eksport af fejlrapporten blev prioriteret som Should.
- Beslutningen er registreret som FR-013 og FR-014.

## Leverandørmapping og rettigheder godkendt

- ProductSync må foreslå feltforbindelser, men brugeren skal aktivt bekræfte dem.
- Kildefelt, eksempelværdi, målfelt og normaliseret forhåndsvisning skal understøtte beslutningen.
- En gemt opsætning genbruges, men ændringer i den forventede filstruktur skal udløse en advarsel.
- Både administratorer og medarbejdere må oprette og ændre mappingen.
- Mappingændringer registreres med bruger og tidspunkt.

## Transformationer i MVP'en godkendt

- MVP'en understøtter trimning, tom tekst som manglende værdi, decimalpunkt/-komma, kg/g, cm/mm og konfigureret oversættelse af ja/nej- og lagerstatusværdier.
- EAN og SKU behandles som tekst, så indledende nuller bevares.
- Oprindelig og omdannet værdi skal vises i forhåndsvisningen.
- Vilkårlige scripts, valutakonvertering og avancerede brugerformler er fravalgt.

## CSV- og XML-afgrænsning godkendt

- CSV understøttes med kolonnenavne, komma/semikolon, citerede værdier og UTF-8; hver række er som udgangspunkt én variant.
- XML understøttes gennem et valgt gentaget postelement og enkle stier til underliggende elementer eller attributter.
- XML namespaces, mixed content og vilkårligt komplekse eller rekursive strukturer er fravalgt i MVP'en.
- Begge formater leverer til samme mapping-, normaliserings-, validerings-, match- og konfliktforløb.

## Matchoversigt og arbejdsgang godkendt

- Match vises som sikkert EAN-match, sikkert SKU-match, tvetydigt, ikke matchet eller manuelt bekræftet.
- Sikre match kan fortsætte til konfliktsammenligning og kan kontrolleres af brugeren.
- Tvetydige og ikke-matchede varianter kræver individuel behandling eller kan ignoreres.
- Ikke-matchede varianter kan knyttes til et eksisterende produkt eller markeres til oprettelse som nyt.
- Massehandlinger tillades kun for sikre match, og manuelle beslutninger auditeres.

## Feltbaseret konfliktbehandling godkendt

- Ændringer grupperes efter produkt og variant og viser eksisterende værdi, leverandørværdi og valgt handling.
- Hvis brugeren ikke træffer et valg, bevares den eksisterende værdi.
- Beskyttede felter er låste, mens udfyldning af manglende EAN eller billeder kræver særskilt godkendelse.
- Beskrivelse og indkøbspris behandles i separate godkendelsesgrupper.
- Specifikationer, mål og vægt kan godkendes samlet inden for deres feltgruppe.
- Massehandlinger må kun gælde én tydelig feltgruppe ad gangen.

## Ændringsplan og kontrol mod nyere data godkendt

- Ændringsplanen viser samlede antal og giver adgang til alle planlagte handlinger.
- Nye produkter markeres tydeligt som inaktive, og blokerende konflikter forhindrer gennemførelse.
- Synkronisering kræver en eksplicit bekræftelse, og planen gemmes med bruger og tidspunkt.
- ProductSync kontrollerer den aktuelle PrestaShop-værdi igen umiddelbart før opdatering.
- Hvis værdien er ændret siden planlægningen, springes ændringen over og rapporteres som en ny konflikt i stedet for at overskrive nyere arbejde.

## Resultatvisning og genforsøg godkendt

- Under synkronisering vises behandlede, gennemførte, fejlede og resterende elementer.
- En afsluttet kørsel klassificeres som gennemført, delvist gennemført eller fejlet.
- Resultater kan filtreres efter gennemført, sprunget over, ny konflikt og fejl.
- Fejl viser berørt produkt/variant, handling, årsag og om muligt næste skridt.
- Genforsøg oprettes som en ny kørsel knyttet til den oprindelige og gentager ikke allerede gennemførte ændringer.
- CSV-eksport af kørselsresultatet er prioriteret som Should.
- Hele hovedforløbet fra datakilde til kørselsresultat er nu gennemgået på kravniveau.

## Succeskriterier godkendt

- Problemformuleringens begreber "pålidelig", "beskyttet" og "understøttet" er operationaliseret i kravspecifikationen.
- Pålidelighed vurderes gennem overensstemmelse med ændringsplanen, tydelige slutstatusser, fejlisolering, sikre genforsøg og behandling af mindst 7.500 repræsentative poster.
- Databeskyttelse vurderes blandt andet gennem nul utilsigtede ændringer af beskyttede felter i de definerede tests, sikker standardadfærd, kontrol mod nyere data og auditspor.
- Brugerunderstøttelse vurderes gennem realistiske opgaver om identifikation, forståelse, beslutning og efterfølgende kontrol af konflikter.
- Ved få brugertestdeltagere rapporteres resultater deskriptivt og kvalitativt frem for som statistisk generaliserbare.

## Første test- og evalueringsmatrix

- En første matrix er oprettet i `docs/testing/test-evaluation-matrix.md`.
- Matrixen indeholder 22 tekniske scenarier for import, normalisering, match, feltbeskyttelse, ændringsplan, PrestaShop-adapter, fejl, genforsøg, kapacitet, adgang og audit.
- Seks opgavebaserede UX-scenarier dækker datakvalitet, leverandørmapping, variantmatch, konflikter, ændringsplan og delvist gennemført kørsel.
- For hvert scenarie er forventet resultat, kravreference, evidens og status angivet.
- Der er defineret foreløbig beståelseslogik uden at opfinde statistiske grænser før deltagerantal og testdesign er kendt.

## Testprioritering

- Testscenarierne er prioriteret som P0, P1 og P2.
- P0 omfatter databeskyttelse, godkendelsesplan, kontrol mod nyere værdier, fejlisolering, genforsøg, adgangskontrol og audit.
- P1 dokumenterer kerneflowet og kapacitetskravet.
- P2 omfatter CSV-eksporterne, der er prioriteret som Should.
- Matrixen kobler testforberedelse til syv foreslåede udviklingstrin, så testene designes sammen med funktionerne.

## Udviklingsrækkefølge revideret og godkendt

- Udviklingsforløbet er opdelt i ni trin.
- En PrestaShop-risikoprototype gennemføres tidligt, før adapteren anvendes i det fulde flow.
- Login- og auditfundament placeres før import-, match- og konfliktfunktionerne, fordi brugeridentitet og backend-beskyttelse påvirker arkitekturen.
- Projektfundamentet er nedbrudt i små opsætningsopgaver; der er ikke genereret applikationskode.

## Kontrol af udviklingsmiljø

- Der blev udført en skrivebeskyttet kontrol af de lokale udviklingsværktøjer.
- Node.js 24.17.0, npm 11.17.0, Git 2.47.1 og VS Code 1.142.0 blev fundet.
- Git-identitet er konfigureret; de konkrete identitetsoplysninger blev ikke skrevet i dokumentationen.
- MySQL, Docker og Docker Compose blev ikke fundet.
- Den officielle Node.js-oversigt viste Node 24.22.2 som LTS på kontroldatoen. Det anbefales foreløbigt at beholde Node 24-linjen, men opdatere den installerede 24.x-version før projektopsætningen.
- Resultatet er dokumenteret i `docs/setup/environment-check.md`; der er ikke installeret eller ændret software.

## Node- og databaseafvikling godkendt

- Brugeren godkendte Node 24 LTS som projektets understøttede hovedversion.
- Den lokale Node 24-installation skal opdateres til nyeste sikkerhedsopdaterede 24.x LTS.
- Lokal MySQL på Windows blev valgt frem for containerbaseret MySQL.
- Docker kan fortsat vurderes særskilt til PrestaShop-testmiljøet.
- Beslutningen er registreret som D-018; der er endnu ikke installeret eller opdateret software.

## Node 24 opdateret

- Brugeren installerede Node.js 24.22.2 LTS gennem det officielle Windows-installationsprogram.
- Codex verificerede efterfølgende `node v24.22.2` og `npm 11.17.0`.
- Den aktive Node-installation ligger under Windows' almindelige Program Files-installation.

## Lokal MySQL installeret

- Brugeren installerede og konfigurerede MySQL Community Server 8.4.13 LTS gennem det officielle MSI-program.
- Codex verificerede, at Windows-tjenesten `MySQL84` kører og starter automatisk.
- Serveren lytter på TCP-port 3306 og X Protocol-port 33060.
- MySQL-klienten findes i standardinstallationen, men `bin`-mappen er endnu ikke føjet til brugerens `PATH`.
- Der er endnu ikke oprettet ProductSync-database eller en begrænset udviklingsbruger.

## MySQL-klient føjet til brugerens PATH

- Brugeren føjede `C:\Program Files\MySQL\MySQL Server 8.4\bin` til sin bruger-PATH.
- Codex verificerede den permanente miljøvariabel. Den allerede kørende Codex-proces havde endnu ikke genindlæst værdien.

## ProductSync-database og udviklingsbruger verificeret

- Brugeren oprettede databasen `productsync_dev` og den lokale bruger `productsync_app` med databaseafgrænsede rettigheder.
- Brugeren loggede ind som `productsync_app` direkte på databasen og verificerede med `SELECT DATABASE();`, som returnerede `productsync_dev`.
- Ingen databasepasswords blev delt med Codex eller skrevet i projektdokumenterne.

## Første repositoryfundament oprettet

- Git og npm workspaces er initialiseret med `apps/web`, `apps/api` og `packages/contracts`.
- Der er oprettet et minimalt Vue/Vite-fundament, et minimalt Express-API med `/health` og en tom kontraktpakke med Zod tilgængelig.
- TypeScript 6.0.3 blev valgt frem for TypeScript 7, fordi den aktuelle `typescript-eslint`-version angiver understøttelse til under TypeScript 6.1.
- Brugeren installerede afhængighederne og godkendte `esbuild`-installationsscriptet. npm rapporterede nul kendte sårbarheder.
- Typekontrol, ESLint, tre Vitest-smoke-tests og produktions-build blev gennemført med succes.
- `README.md` og en første GitHub Actions-konfiguration er oprettet. Playwright-smoke-testen er konfigureret, men browserinstallationen og lokal kørsel mangler stadig.
- Der er ikke implementeret ProductSync-domænefunktionalitet.

## Playwright-smoke-test verificeret

- Brugeren installerede Playwrights Chromium-testbrowser.
- Den første kørsel viste en npm-advarsel om videresendelse af `--host`; webserverkommandoen blev rettet til at kalde web-workspacet direkte.
- Browser-smoke-testen bestod med én test.
- Markdown-dokumenterne er undtaget fra automatisk Prettier-formatering for at undgå store mekaniske ændringer i projektets eksisterende arbejdsdokumenter.

## Databasefundament og codegen-valg

- Den forældede tomme `src/`-rodstruktur blev fjernet; kode placeres nu entydigt under workspaces.
- API-workspacet har fået validering af `DATABASE_URL`, Kysely/MySQL-forbindelsesfabrik, forbindelseskontrol og en filbaseret migrationsrunner.
- Der er ikke oprettet domænetabeller eller migrationer endnu.
- `kysely-codegen` 0.20.0 blev valgt og registreret som D-019. Migrationer er autoritative, og den genererede TypeScript-fil committes efter migration.
- Databasecredentials forbliver i en ignoreret lokal `.env`-fil og må ikke deles med Codex.

## Databaseforbindelse og migrationsrunner verificeret

- Brugeren oprettede en lokal `apps/api/.env` uden at dele indholdet med Codex.
- `db:check` bekræftede forbindelsen gennem `productsync_app` til `productsync_dev`.
- Git blev kontrolleret og ignorerer `.env`-filen gennem repositoryets `.gitignore`.
- Den tomme migrationsrunner blev gennemført med resultatet "Databasemigrationerne er ajour".
- `kysely-codegen` køres først efter den første egentlige skemamigration, så den midlertidige tomme DB-type ikke overskrives unødigt.

## PrestaShop-version og generiskhed præciseret

- Praktikstedets skærmbillede identificerede PrestaShop 1.7.8.11 som referenceversion.
- Brugeren påpegede korrekt, at et generisk produkt ikke bør bindes til praktikstedets version.
- Beslutningen blev revideret: den generiske motor er PrestaShop-uafhængig, mens adapteren er versionsbevidst.
- PrestaShop 9.2 er primært teknisk testmål. Version 1.7.8.11 bruges som kontekst og eventuel supplerende kompatibilitetstest.
- ProductSync må kun påstå kompatibilitet med versioner, som de relevante adapteroperationer faktisk er testet imod.

## Lokalt PrestaShop-testmiljø etableret

- WSL 2, Docker Desktop og Docker Compose blev installeret og verificeret med Dockers `hello-world`-container.
- Der blev tilføjet en isoleret Compose-opsætning til PrestaShop 9.2 med en separat MySQL-container og persistente Docker-volumener.
- PrestaShop er kun tilgængelig lokalt på port 8080, og testdatabasens port eksponeres ikke mod Windows.
- Lokale database- og administratorpasswords placeres i en Git-ignoreret `.env`-fil og må ikke deles med Codex eller committes.
- Den første installation blev ufuldstændig, fordi begge containere kun var tilsluttet et helt internt Docker-netværk. PrestaShop fik derfor et separat webnetværk, mens databasen forblev på det interne netværk.
- Det fejlbehæftede, endnu tomme testmiljø blev nulstillet, hvorefter den automatiske installation gennemførte med engelsk standardsprog.
- Butiksporten `http://localhost:8080`, den genererede administrationsadresse og administratorlogin blev verificeret. Den tilfældigt genererede administrationssti aflæses lokalt fra installationsloggen og gemmes ikke i projektdokumentationen.

## Første PrestaShop Webservice-adgang verificeret

- Webservice-funktionen blev aktiveret i PrestaShop 9.2.1.
- Brugeren oprettede en separat lokal udviklingsnøgle med kun `GET`-rettighed til `products` og delte ikke nøglen med Codex.
- API-roden på `/api/` returnerede XML og bekræftede, at læsning var tilladt, mens `POST`, `PUT`, `PATCH` og `DELETE` var afvist.
- API-nøglen skal opbevares i den ignorerede `apps/api/.env`; eksempelkonfigurationen indeholder kun en pladsholder.
- API-workspacet fik en lille read-only forbindelseskontrol, separat Zod-validering af PrestaShop-konfigurationen og enhedstests med falske HTTP-svar.
- Den rigtige lokale kontrol gennemførte og bekræftede adgang til `products` uden at logge nøglen.
- Brugeren kørte API-workspacets Vitest-suite lokalt: to testfiler og alle fire tests bestod.
- Den første afgrænsede produktforespørgsel hentede ét PrestaShop 9.2.1-demo-produkt med eksplicitte felter og `limit=1`.
- En lille adapterfunktion validerer JSON-svaret med Zod og normaliserer tom reference/EAN samt aktiv-status uden at omdanne pris til et flydende tal.
- Brugeren kørte den udvidede API-testsuite lokalt: to testfiler og alle seks tests bestod.
- PrestaShop-nøglen blev udvidet med read-only-adgang til `combinations`, `product_options`, `product_option_values` og `stock_availables`.
- Demo-produkt 1 bekræftede otte kombinationer, størrelse/farve-relationer og én lagerpost pr. kombination samt en separat hovedproduktpost.
- En read-only variantfunktion sammenkobler de fire ressourcer og returnerer otte validerede varianter med egenskaber og lager. Pris og vægt fra kombinationen navngives som påvirkninger frem for endelige værdier.
- Brugeren kørte den udvidede API-testsuite lokalt: tre testfiler og alle otte tests bestod.
- Webservice-nøglen blev udvidet med `GET` til `images`; en kontrol før ændringen gav HTTP 401, og samme billedkald gav derefter HTTP 200.
- Demo-produktets to billeder og kombinationernes billedrelationer blev kortlagt. Varianterne refererer til produktbilleder frem for at eje separate kopier.
- En read-only billedfunktion validerer MIME-type og en grænse på 10 MB og returnerer bytes i hukommelsen uden automatisk lagring.
- Brugeren kørte den udvidede API-testsuite lokalt: fire testfiler og alle 11 tests bestod.
- Webservice-nøglen blev udvidet med read-only-adgang til `categories`, `manufacturers` og `suppliers`.
- Demo-produktets kategorihierarki, standardkategori, producent og leverandør blev verificeret mod PrestaShop 9.2.1.
- En katalogkontekstfunktion bevarer kategori-parentrelationer og håndterer manglende producent eller leverandør som `null` uden at skabe falske værdier.
- Brugeren kørte den udvidede API-testsuite lokalt: fem testfiler og alle 13 tests bestod.
- Produktlisten fik sidevis hentning med offset/limit, eksakt valideret referencefilter og `hasMore`.
- En rigtig PrestaShop-kontrol returnerede to produkter på første side og ét produkt for referencefilteret `demo_1`.
- Et fælles request-lag klassificerer autentifikation, ikke fundet, rate limit, serverfejl, timeout og netværksfejl uden at eksponere API-nøglen. Retryable-markeringen udfører endnu ikke automatisk genforsøg.
- Brugeren kørte den udvidede API-testsuite lokalt: seks testfiler og alle 21 tests bestod.
- Variant-, lager-, egenskabs-, billed- og katalogkald blev migreret til det fælles request-lag med samme timeout og fejlklassificering som produktlisten.
- Typekontrol, lint, formattering, build og de tre live-checks for varianter, billeder og katalogkontekst bestod efter migreringen.
- Brugeren kørte regressionstesten efter migreringen: seks testfiler og alle 21 tests bestod uden ændret adfærd.
- PrestaShop 9.2.1-testmiljøet havde ét aktivt sprog: engelsk med id 1. Produktets lokaliserede felter blev returneret som tekst både med og uden `language=1`.
- Brugeren godkendte ét valgt aktivt målsprog pr. forbindelse som MVP-afgrænsning. Flersproget synkronisering kan prioriteres senere, hvis tiden tillader det.
- API-konfigurationen fik et obligatorisk `PRESTASHOP_LANGUAGE_ID`; det lokale miljø bruger id 1.
- Sproglisten valideres gennem Webservice API'et, og forbindelsen afviser et valgt sprog, hvis det mangler eller er inaktivt.
- Produktnavne, kategorinavne og variantegenskaber hentes nu med det eksplicit valgte sprog-id. Live-checks bevarede de forventede engelske værdier.
- Brugeren kørte den udvidede API-testsuite lokalt: syv testfiler og alle 23 tests bestod.

## Første kontrollerede PrestaShop-skriveoperation afgrænset

- Brugeren godkendte et skrive-spike mod PrestaShop 9.2 med en separat Webservice-nøgle, som kun får `GET` og `PATCH` til `products`.
- Spiket anvender et dedikeret, inaktivt testprodukt og må kun ændre et ufarligt lokaliseret beskrivelsesfelt.
- Den aktuelle værdi skal kontrolleres umiddelbart før skrivning. Resultatet skal læses tilbage, og den oprindelige værdi skal gendannes og verificeres.
- Salgspris, EAN, kategorier, billeder og andre ikke-godkendte felter må ikke indgå i anmodningen.
- Skrivekompatibilitet med PrestaShop 1.7.8.11 er ikke en del af spiket, fordi den dokumenterede Webservice-opdatering dér kræver fuld `PUT` frem for delvis `PATCH`.
- Den lokale testsuite bestod med otte testfiler og alle 27 tests, herunder fire tests af minimal XML, reversibel ændring, krav om inaktivt produkt og stop ved ændret før-værdi. Der blev ikke sendt en rigtig skriveanmodning under testen.
- Brugeren oprettede et inaktivt standardprodukt med referencen `PRODUCTSYNC-WRITE-TEST` og en separat lokal nøgle med kun `GET` og `PATCH` til `products`.
- Live-spiket fandt testprodukt 20, verificerede en midlertidig ændring af `description_short` og verificerede derefter, at den oprindelige værdi var gendannet.
- Adapteren læser nu den autentificerede `PSWS-Version`-header. Kun den konkret verificerede version 9.2.1 tillades til skrivning; manglende, ugyldige og øvrige versioner blokeres før produktdata læses eller ændres.
- Den udvidede lokale testsuite bestod med ni testfiler og alle 32 tests. En read-only live-kontrol observerede PrestaShop 9.2.1 som verificeret til både læsning og skrivning.
- Det reversible live-spike blev gentaget med versionsgrænsen aktiv. Produkt 20 blev ændret og gendannet som forventet.
- PrestaShop 9.2.1 returnerede 69 topniveau-felter i produktets blank-skema. Synopsis markerede kun `price` som påkrævet og `new`, `manufacturer_name` samt `quantity` som read-only.
- Det manuelt oprettede, inaktive testprodukt 20 blev læst som reference for Back Office-standarder: pris 0, standardkategori 2, butik 1, afgiftsregelgruppe 0, produkttype `standard`, synlighed `both`, bestilling tilladt og pris vist.
- Live-svaret returnerede `state` numerisk, mens de øvrige undersøgte booleske produktfelter blev returneret som tekst. Adapterkontrakten blev præciseret efter den observerede 9.2.1-adfærd uden at gøre alle felter løst typede.
- Brugeren godkendte en restriktiv kladdepolitik for API-oprettede produkter: inaktiv, skjult, ikke bestillingsklar og uden vist placeholder-pris. Lokale kategori-, afgifts- og butiksvalg må ikke gættes fra leverandørdata eller hardcodes globalt.
- En valideret XML-planbygger fastlåser kladdepolitikken og udelader EAN, billeder og leverandørfelter. Den foretager ingen netværkskald og kræver eksplicitte lokale id'er samt godkendt reference, navn, URL-navn og produkttype.
- Den samlede API-testsuite bestod med 12 testfiler og alle 42 tests efter skema-, standardværdi- og oprettelsesplanarbejdet.
- Brugeren godkendte et kontrolleret oprettelsesspike og udvidede midlertidigt den separate skrivenøgle med `POST` til `products`; `PUT`, `DELETE` og øvrige ressourcer forblev afvist.
- PrestaShop 9.2.1 returnerede et tomt topniveau-array ved et eksakt produktfilter uden resultater. Adapteren accepterer nu kun det tomme array som en tom side og afviser fortsat ikke-tomme ukendte topniveau-arrays. Testsuiten bestod derefter med 13 testfiler og alle 48 tests.
- Live-spiket oprettede produkt 21 med referencen `PRODUCTSYNC-CREATE-TEST` og verificerede det som inaktiv, skjult, ikke bestillingsklart og uden vist placeholder-pris. Der blev sendt én `POST` uden automatisk genforsøg.
- Efter den vellykkede kørsel fjernede brugeren `POST`-rettigheden igen. Den lokale skrivenøgle har dermed igen kun `GET` og `PATCH` til `products`.

## Fælles rå importkontrakt etableret

- Efter den afsluttede PrestaShop-risikoprototype godkendte brugeren, at arbejdet fortsætter med den generiske importmotor.
- En backend-intern `ParsedSourceDocument`-kontrakt adskiller formatspecifik parsing fra leverandørmapping og normalisering. Poster bevarer rå tekstværdier, rækkefølge og en CSV-række eller XML-elementplacering.
- Leverandørfelter er dynamiske nøgler og er ikke hardkodet som fælles domæneegenskaber. Simple XML-underfelter repræsenteres som relative stier som `dimensions.weight`.
- Der blev tilføjet et lille renset Centrano-lignende XML-eksempel og en strukturelt anderledes, semikolonsepareret CSV-reference med separate variantkolonner.
- API-testsuiten bestod med 14 testfiler og alle 51 tests efter kontrakten og referencefilerne.

## Afgrænset CSV-parser implementeret

- Brugeren godkendte `csv-parse` som formatspecifik parser frem for hjemmelavet opdeling af CSV-tekst.
- Parseren kræver et eksplicit valg mellem komma og semikolon, bruger første ikke-tomme række som kolonnenavne og leverer poster gennem den fælles `ParsedSourceDocument`-kontrakt.
- Citerede værdier, UTF-8 BOM og tomme linjer understøttes. Tomme feltværdier bliver `null`, mens rå tekst som decimalkomma og nul bevares uden produktfortolkning.
- Tomme og dublerede kolonnenavne samt ujævnt kolonneantal afvises med klassificerede fejl. Poster bevarer deres fysiske CSV-række til senere fejlvisning og audit.
- Typekontrol og lint bestod. Brugeren kørte hele API-testsuiten lokalt: 15 testfiler og alle 57 tests bestod, herunder seks CSV-tests.

## Afgrænset XML-parser implementeret

- Brugeren godkendte `fast-xml-parser` og en eksplicit, punktsepareret poststi som XML-indgang til den fælles importkontrakt.
- Gentagne elementer på poststien bliver rå poster. Simple attributter markeres med `@`, og underfelter flades til stier som `dimensions.weight` med højst to feltsegmenter.
- Tomme og manglende felter bliver `null`; tal, booleske værdier og enheder bevares som tekst uden produktfortolkning.
- Ugyldig XML, manglende eller tvetydig poststi, namespaces, `DOCTYPE`/brugerdefinerede entities, mixed content, gentagne felter i samme post og dybere strukturer afvises med klassificerede fejl.
- Attributter ordnes eksplicit før underelementer, så feltvisningen er stabil og ikke afhænger af parserbibliotekets interne objektrækkefølge.
- Den rensede Centrano-lignende referencefil gav to poster og 13 rå felter via `data.product`. Typekontrol, lint og build bestod, og brugeren kørte hele API-testsuiten lokalt: 16 testfiler og alle 66 tests bestod.

## Normaliseret produktmodel fastlagt

- Brugeren godkendte millimeter, gram og kubikcentimeter som interne måleenheder samt decimaltekst, ISO-valuta og eksplicit momsgrundlag for penge.
- Den backend-interne Zod-kontrakt repræsenterer ufuldstændige leverandørdata uden at kræve database-ID'er. Nul bevares som værdi og adskilles fra `null`.
- Produktværdier holdes enkle, mens feltsti, kildepost, kildefelt, rå værdi og transformation gemmes separat som proveniens.
- Identifikatorer som EAN og SKU bevares som tekst. Fleksible specifikationer og variantattributter bruger navn, værdi og valgfri enhed.
- Matching og opdatering kan arbejde videre med ufuldstændige kandidater. Kun oprettelsesvalideringen kræver produktnavn, hovedreference og en unik SKU for hver variant.
- Typekontrol og lint bestod. Brugeren kørte hele API-testsuiten lokalt: 17 testfiler og alle 73 tests bestod, herunder syv tests af modellen og dens kontekstafhængige validering.

## Leverandørprofilens mappingkontrakt fastlagt

- Brugeren godkendte, at mappingprofilens struktur og validering implementeres før selve transformationsmotoren og UI'et.
- Profilen beskriver CSV- eller XML-parserindstilling, valgfrit grupperingsfelt og eksplicitte forbindelser mellem kildefelter og et afgrænset sæt ProductSync-målfelter.
- Målfelterne dækker gruppe-/variantidentitet, navn, dimensioner, vægt, indkøbspris, informativ lagerstatus samt navngivne variantattributter og tekniske specifikationer.
- Transformationerne kan beskrive trimning, tom tekst til `null`, decimalfortolkning, centimeter/millimeter, kilogram/gram og konfigurerede lagertekster. De udføres endnu ikke i dette trin.
- Valideringen afviser forkert kildeformat, ukendt grupperingsfelt, ukendte aktive kildefelter og flere aktive mappings til samme målfelt. Automatisk mapping accepteres ikke.
- Typekontrol og lint bestod. Brugeren kørte hele API-testsuiten lokalt: 18 testfiler og alle 80 tests bestod, herunder syv tests af mappingprofilen.

## Sporbar transformationsmotor implementeret

- Mappingprofilens transformationer udføres nu af en ren backendfunktion uden database- eller netværkskald.
- Hvert transformationstrin registrerer indeks, type, input og output. Et vellykket resultat bevarer dermed en komplet forhåndsvisningsklar sporingskæde.
- Fejl klassificeres som typekonflikt, ugyldigt decimaltal, ugyldig måleværdi eller ukendt lagertekst og knyttes til kildepost, kildefelt, rå værdi og præcist transformationstrin.
- Decimaler med konfigureret komma eller punktum normaliseres til decimaltekst. Centimeter/millimeter og kilogram/gram konverteres til modellens eksplicitte enheder.
- Lagertekster fortolkes kun gennem profilens synlige regler. Ukendte værdier giver fejl frem for et skjult standardgæt.
- Typekontrol og lint bestod. Brugeren kørte hele API-testsuiten lokalt: 19 testfiler og alle 89 tests bestod, herunder ni tests af transformationsmotoren.

## Første read-only mappingforhåndsvisning implementeret

- Parserresultat, leverandørprofil og transformationsmotor er forbundet i et read-only-flow uden database- eller PrestaShop-kald.
- Forhåndsvisningen viser pr. kildepost dens CSV-række eller XML-forekomst, rå grupperingsværdi samt hvert kilde-/målfelt med rå værdi, transformationsspor og resultat.
- En ugyldig profil stopper forhåndsvisningen med profilproblemer. En lokal feltfejl markerer kun den berørte post, mens uafhængige poster fortsat forhåndsvises.
- CSV-parseren blev præciseret til at bevare ydre mellemrum i feltværdier. Kolonnenavne trimmes fortsat, mens værdier kun trimmes gennem en eksplicit, sporbar transformation.
- Samme forhåndsvisningsfunktion blev testet med både CSV og XML og demonstrerer dermed, at det efterfølgende flow ikke afhænger af kildeformatet.
- Typekontrol og lint bestod. Brugeren kørte hele API-testsuiten lokalt: 20 testfiler og alle 94 tests bestod.

## Grupperede normaliserede produktkandidater implementeret

- Brugeren godkendte, at den transformerede eksterne gruppereference er den eneste automatiske grupperingsnøgle. Et valgt grupperingsfelt skal derfor være mappet eksplicit til produktgruppens eksterne reference.
- Transformationen `parse-integer` blev tilføjet til ikke-negative, sikre heltal, eksempelvis leverandørens rapporterede lagerantal.
- Én kildepost bliver én variant. Poster med samme transformerede gruppereference samles i én kandidat, mens manglende eller ugyldige gruppereferencer holdes separat og markeres til manuel gruppering.
- Modstridende værdier på gruppeniveau registreres uden automatisk overskrivning. En lokal mappingfejl udelukker kun det berørte felt, så øvrige brugbare data og deres proveniens bevares.
- Kandidatbyggeren er read-only og foretager hverken database-, matching- eller PrestaShop-operationer.
- Brugeren kørte hele API-testsuiten lokalt: 21 testfiler og alle 100 tests bestod.

## Prioriteret variantmatch implementeret

- Matchmotoren arbejder på den neutrale normaliserede model og et neutralt destinationsindeks uden database- eller PrestaShop-skrivning.
- EAN-8 og EAN-13 valideres som tekst med kontrolciffer. SKU trimmes kun for ydre mellemrum og sammenlignes eksakt og case-sensitivt; indledende nuller bevares.
- Et entydigt EAN prioriteres. Et entydigt SKU anvendes som fallback, når EAN mangler, er ugyldigt eller ikke findes. Ugyldige EAN-værdier bevarer deres valideringsårsag i resultatet.
- Dubletter og EAN/SKU, der peger på forskellige destinationer, bliver tvetydige. Hver leverandørvariant klassificeres selvstændigt som sikkert EAN-match, sikkert SKU-match, tvetydigt eller ikke matchet.
- Den første testkørsel afslørede et ugyldigt kontrolciffer i test-fixturen `5701234567892`. Produktionsvalideringen blev bevaret, og testdata blev rettet til det gyldige `5701234567899`.
- Brugeren kørte derefter hele API-testsuiten lokalt: 23 testfiler og alle 113 tests bestod.

## Manuel matchbeslutningskontrakt implementeret

- Der blev etableret et særskilt beslutningslag oven på det automatiske variantmatch uden database- eller PrestaShop-skrivning.
- Medarbejderen kan vælge en eksisterende destination, markere varianten til oprettelse eller ignorere den i den aktuelle import. En valgfri begrundende note kan gemmes.
- Brugerkommandoen kan ikke indeholde auditidentitet. Beslutnings-id, importkørsel, bruger-id og tidspunkt leveres gennem en separat, valideret backendkontekst.
- Kandidatnøgle, kildevariant, kildepost og et uafhængigt øjebliksbillede af det automatiske matchgrundlag bevares, så en senere tilsidesættelse kan forklares.
- Kontrakten tillader også manuel korrektion af et automatisk sikkert match. Markering til oprettelse er kun et flowvalg og opretter ikke i sig selv noget i PrestaShop.
- Typekontrol og lint bestod. Brugeren kørte hele API-testsuiten lokalt: 24 testfiler og alle 120 tests bestod.

## PrestaShop-destinationsindeks til variantmatch implementeret

- Produktpagination og kombinationslæsning blev samlet i et read-only indeks, som leverer den neutrale destinationskontrakt til matchmotoren.
- Standardprodukter bliver én destination med `variantId=null`. For produkter med kombinationer medtages kun kombinationerne, så hovedproduktets reference eller EAN ikke skaber en kunstig variant eller dublet.
- Produktnavn, læsbar variantlabel og aktiv-status bevares til den senere matchoversigt. En eksplicit produktgrænse og kontrol mod fastlåst pagination beskytter katalogindlæsningen.
- PrestaShops tomme topniveau-array ved manglende kombinationer normaliseres til en tom liste; andre ukendte formater afvises fortsat.
- Brugeren kørte hele API-testsuiten lokalt: 25 testfiler og alle 126 tests bestod.
- En read-only live-kontrol mod den lokale PrestaShop 9.2.1-installation læste 21 produkter og dannede 49 destinationer: 10 standardprodukter og 39 kombinationer.

## Første feltvise konfliktpolitik implementeret

- Konfliktmotoren sammenligner normaliserede eksisterende værdier og leverandørværdier uden database- eller PrestaShop-skrivning. Eksisterende værdi er altid standardhandlingen.
- Uafklarede match blokerer feltbehandling. Manglende leverandørværdier medfører ikke forslag om at rydde eksisterende data.
- Salgspris, kategorier samt eksisterende EAN og billeder er låste. Manglende EAN og billeder kan foreslås efter afklaret match, men kræver aktiv godkendelse.
- Beskrivelse og indkøbspris har separate godkendelsesgrupper. Specifikationer, mål og vægt samles som tekniske data, mens leverandørlager forbliver informativt og ikke kan anvendes som lagerændring.
- Resultatet indeholder gammel og ny værdi, klassifikation, årsag, godkendelsesgruppe, sikker standard og tilladte handlinger til den senere UI- og ændringsplan.
- Typekontrol og lint bestod. Brugeren kørte hele API-testsuiten lokalt: 26 testfiler og alle 138 tests bestod.

## Auditérbare konfliktbeslutninger implementeret

- Et særskilt beslutningslag registrerer `keep-existing` eller `use-supplier` oven på den klassificerede feltsammenligning uden endnu at skrive til database eller PrestaShop.
- Handlingen kontrolleres mod feltets `allowedActions`. Forsøg på at anvende leverandørværdi på beskyttede, informative, blokerede eller ellers låste felter afvises server-side med en klassificeret fejl.
- Beslutningen knyttes til importkørsel, kandidat, kildevariant og PrestaShop-destination. Bruger-id og tidspunkt leveres gennem en separat backendkontekst og kan ikke indsendes som en del af brugerkommandoen.
- Den valgte værdi og et uafhængigt øjebliksbillede af gammel værdi, leverandørværdi, klassifikation og tilladte handlinger bevares til senere audit og ændringsplan.
- Typekontrol og lint bestod. Brugeren kørte hele API-testsuiten lokalt: 27 testfiler og alle 148 tests bestod.

## Read-only ændringsplan implementeret

- Godkendte konfliktbeslutninger og planlagte produktoprettelser samles nu i én skrivebeskyttet plan før PrestaShop kan ændres.
- Kun `use-supplier` bliver til en feltændring. `keep-existing`, beskyttede, informative og uændrede felter skaber ingen skriveoperation.
- Manglende beslutninger, uafklarede match, dublerede beslutninger, forældreløse beslutninger og ændrede sammenligningsgrundlag blokerer planen.
- Hver planlagt opdatering bevarer den forventede eksisterende værdi til en senere kontrol umiddelbart før skrivning.
- Nye produkter markeres som inaktive, skjulte og ikke-bestilbare kladder. Opsummeringen tæller ændringer, produkter, varianter, bevarede værdier og blokeringer.
- TypeScript-build bestod. Brugeren kørte hele API-testsuiten lokalt: 28 testfiler og alle 156 tests bestod.

## Auditérbar godkendelse af ændringsplan implementeret

- Kun en eksplicit bekræftet plan i tilstanden `ready-for-approval` uden blokeringer kan godkendes.
- Godkendelseskommandoen kan ikke angive bruger-id eller tidspunkt; disse værdier leveres gennem en separat, valideret backendkontekst.
- Godkendelsen bevarer et uafhængigt planøjebliksbillede og et deterministisk SHA-256-fingeraftryk. Både den aktuelle plan og det gemte øjebliksbillede kan derfor kontrolleres før senere udførelse.
- En ændret plan eller et ændret godkendelsesøjebliksbillede passer ikke længere til godkendelsen. Planen skal da godkendes på ny.
- Laget udfører ingen PrestaShop-skrivning og persisterer endnu ikke godkendelsen. TypeScript-build og lint bestod. Brugeren kørte hele API-testsuiten lokalt: 29 testfiler og alle 162 tests bestod.

## Feltvis friskhedskontrol før skrivning implementeret

- En godkendt plans forventede eksisterende værdier kan nu sammenholdes med nyindlæste destinationsværdier før skrivning.
- En ændret, manglende eller tvetydigt genlæst værdi blokerer kun den berørte feltændring. Uafhængige ændringer bevares som klare, og resultatet klassificeres som `ready`, `partially-blocked` eller `blocked`.
- Ændrede værdier registreres med både planens handling og den aktuelle destinationsværdi, så de kan vises som nye konflikter og forklares i kørselsresultatet.
- Hvis planen eller godkendelsesøjebliksbilledet er ændret efter godkendelsen, afvises hele kontrolgrundlaget.
- Kontrollen er read-only og modtager de aktuelle værdier som input. Direkte genlæsning gennem PrestaShop-adapteren implementeres separat. TypeScript-build og lint bestod. Brugeren kørte hele API-testsuiten lokalt: 30 testfiler og alle 168 tests bestod.

## PrestaShop-beskrivelse koblet til friskhedskontrol

- Adapteren kan nu genlæse `description` for et standardprodukt i det valgte sprog og sende værdien direkte til den godkendte plans friskhedskontrol.
- Produkt-id og svarformat valideres, gentagne beskrivelsesændringer for samme produkt medfører kun én læsning, og nyere PrestaShop-indhold blokerer den planlagte ændring.
- Kombinationer og øvrige felter afvises med en eksplicit fejl. Denne konservative afgrænsning undgår skjulte antagelser om blandt andet vægtenheder, kombinationspåvirkninger og associationer.
- En lokal `prestashop:freshness`-diagnose bygger en midlertidig godkendt plan omkring det dedikerede testprodukt og genlæser beskrivelsen uden at skrive noget.
- TypeScript-build og lint bestod. Brugeren kørte hele API-testsuiten lokalt: 31 testfiler og alle 175 tests bestod. Den read-only lokale diagnose genlæste derefter beskrivelsen for PrestaShop-produkt 20 og gav status `ready` uden skrivning.

## Databasestruktur til ændringsplan og godkendelse defineret

- Den første domænemigration opretter separate tabeller til ændringsplaner og godkendelser.
- Planen gemmer importkørsel, status, tidspunkt, indholdsfingeraftryk og hele JSON-dokumentet. Databasen begrænser de tilladte plantilstande og fingeraftrykkets format.
- Godkendelsen gemmer planreference, ansvarlig bruger, tidspunkt, note, fingeraftryk og det godkendte planøjebliksbillede. En unik begrænsning tillader højst én godkendelse pr. plan.
- Godkendelsen kan ikke eksistere uden planen, og planen kan ikke slettes, mens godkendelsen refererer til den.
- Bruger- og importkørsels-id gemmes uden fremmednøgler, indtil de tilhørende tabeller etableres. Repositorylaget implementeres efter den lokale migration er verificeret.
- Den første migrationskørsel afslørede, at Kyselys standard-filprovider sendte en rå Windows-sti til Node 24s ESM-loader. Migrationsindlæseren konverterer nu eksplicit stien til en `file://`-URL.
- Migration `001_change_plans` blev derefter gennemført mod den lokale MySQL-database. Codegen-konfigurationen blev gjort selvstændig for at fungere gennem værktøjets midlertidige CommonJS-indlæsning, og outputstien blev rettet relativt til konfigurationsfilen.
- Kysely-codegen introspekterede de to tabeller og opdaterede `src/db/generated.ts`. TypeScript-build og lint bestod efter den lokale migration og typegenerering. Brugeren kørte derefter hele API-testsuiten lokalt: 31 testfiler og alle 175 tests bestod.

## Repository til ændringsplan og godkendelse implementeret

- Plan- og godkendelsesdokumenter har nu Zod-runtimevalidering, som anvendes både før skrivning og efter genindlæsning fra databasen.
- Repositoryet beregner planfingeraftryk på serveren og krydstjekker dokumentet mod id, importkørsel, status og fingeraftryk.
- Identisk gentagelse er idempotent, mens genbrug af plan-id med ændret indhold og en anden godkendelse af samme plan afvises.
- Plan og godkendelse gemmes i én Kysely-transaktion. Godkendelsen skal passe til både den indsendte plan og den allerede gemte planversion.
- En lokal integrationskontrol opretter entydige diagnoseposter og rydder kun disse poster op igen. TypeScript-build og lint bestod. Brugeren kørte hele API-testsuiten lokalt: 32 testfiler og alle 181 tests bestod. MySQL-kontrollen gemte og genindlæste derefter plan og godkendelse, verificerede idempotens samt konfliktbeskyttelse og gennemførte oprydningen.

## Synkroniseringskørsel og handlingskontrakt defineret

- En forberedt kørsel knyttes til plan, godkendelse, fingeraftryk, backend-bruger og tidspunkt samt valgfri tidligere kørsel ved genforsøg.
- Hver godkendt feltændring og produktoprettelse bliver en selvstændig, deterministisk indekseret handling med eget plansnapshot og startstatus `pending`.
- En plan uden handlinger kan ikke blive til en synkroniseringskørsel, og en plan der er ændret efter godkendelsen afvises.
- Migration `002_sync_runs` definerer tabeller til kørsler og handlinger, statusbegrænsninger, relationer og unik rækkefølge pr. kørsel.
- Dette trin udfører ingen PrestaShop-skrivning og gemmer endnu ikke kørslen. Brugeren kørte hele API-testsuiten lokalt: 33 testfiler og alle 187 tests bestod. Migration `002_sync_runs` blev gennemført lokalt, og Kysely-codegen introspekterede de nu fire domænetabeller. TypeScript-build og lint bestod med de nygenererede typer.

## Repository til forberedte synkroniseringskørsler implementeret

- Repositoryet indlæser den validerede plan og godkendelse fra MySQL og danner ikke en kørsel ud fra klientleveret planindhold.
- Kørsel og alle handlinger indsættes transaktionelt. Identisk gentagelse er idempotent, mens samme run-id med andet indhold afvises.
- En retry får et nyt run-id og valideres mod en eksisterende kørsel af samme plan. Originalen overskrives ikke.
- Genindlæsning kontrollerer databasefelter, handlingernes rækkefølge, snapshots og startstatus mod det godkendte grundlag. JSON sammenlignes kanonisk, så MySQLs nøglerækkefølge ikke skaber falske konflikter.
- En lokal integrationskontrol er tilføjet og rydder kun sine egne midlertidige plan-, godkendelses-, kørsels- og handlingsposter op. Kontrollen udfører ingen PrestaShop-skrivning.
- TypeScript-build og lint bestod. Brugeren kørte hele API-testsuiten lokalt: 34 testfiler og alle 194 tests bestod.
- Den lokale MySQL-kontrol gemte og genindlæste en forberedt kørsel, verificerede idempotens og konfliktbeskyttelse samt oprettede en retry med korrekt reference til originalen. Kontrollen ryddede sine egne midlertidige poster op og udførte ingen PrestaShop-skrivning.

## Ren livscyklus for kørselsresultater implementeret

- En forberedt kørsel kan nu startes med et backend-ejet tidspunkt, hvorefter handlinger registreres enkeltvis som gennemført, blokeret eller fejlet.
- Resultatkommandoen kan ikke angive audit-tidspunkter. En succes må ikke bære en fejl, mens blokerede og fejlede handlinger kræver både kode og meddelelse.
- Ukendte handlinger, gentagen afslutning og ugyldig tidsrækkefølge afvises. Kørslen kan ikke afsluttes, før alle handlinger har et resultat.
- Samlet status beregnes deterministisk som `completed`, `partially-failed` eller `failed` ud fra handlingsresultaterne.
- Laget er rent og udfører hverken database- eller PrestaShop-skrivning. TypeScript-build og lint bestod. Brugeren kørte hele API-testsuiten lokalt: 35 testfiler og alle 203 tests bestod.

## Kørselslivscyklus koblet atomisk til MySQL

- Repositoryet starter kun en `prepared` kørsel, registrerer kun resultater på `pending` handlinger i en `running` kørsel og afslutter kun, når ingen handlinger afventer.
- Kørsel og handling låses under overgangen, og databaseopdateringen kræver fortsat den forventede tidligere status. Det reducerer risikoen for samtidige, modstridende resultater.
- Identisk gentagelse af start, handling eller afslutning returnerer den gemte tilstand. Samme identitet med andet indhold afvises som en konflikt.
- Slutstatus beregnes ud fra de gemte handlingsresultater. Klienten kan ikke selv vælge `completed`, `partially-failed` eller `failed`.
- Den lokale MySQL-diagnose er udvidet til at gennemføre og gentage hele statusforløbet uden PrestaShop-kald. TypeScript-build og lint bestod. Brugeren kørte hele API-testsuiten lokalt: 36 testfiler og alle 209 tests bestod.
- MySQL-kontrollen gemte, startede og afsluttede derefter en kørsel idempotent med status `completed`. Retry-relationen blev genindlæst korrekt, diagnoseposterne blev ryddet op, og der blev ikke skrevet til PrestaShop.

## Første kontrollerede PrestaShop-beskrivelsesexecutor implementeret

- Udførelsesadapteren accepterer kun én godkendt beskrivelsesændring på et standardprodukt. Planer med flere ændringer, produktoprettelser, kombinationer eller andre felter afvises.
- Den verificerer først den eksplicit understøttede PrestaShop-version og genlæser derefter destinationsbeskrivelsen umiddelbart før skrivning.
- Hvis før-værdien ikke længere svarer til den godkendte plan, returneres et blokeret resultat uden `PATCH`. Ellers sendes en minimal lokaliseret XML-patch.
- Beskrivelsen genlæses efter skrivningen. Manglende bekræftelse klassificeres som udførelsesfejl frem for falsk succes.
- Tests bruger simulerede PrestaShop-svar; dette trin har ikke udført en live-skrivning. TypeScript-build og lint bestod. Brugeren kørte hele API-testsuiten lokalt: 37 testfiler og alle 214 tests bestod.

## Gemt beskrivelseskørsel orkestreret ende-til-ende

- Orkestratoren tager kun imod run-id og indlæser den forberedte handling, plan og godkendelse fra databasen. Den accepterer ikke klientleveret planindhold.
- Kørsel startes før adapterkaldet. Adapterens succes eller friskhedsblokering registreres på handlingen, hvorefter kørslen afsluttes med repositoryets beregnede status.
- Klassificerede PrestaShop-fejl bliver stabile auditkoder. Ukendte fejl registreres med en generisk meddelelse, så interne detaljer ikke lækkes til resultatloggen.
- Afbrudt kontekstindlæsning starter ikke kørslen. Testene bruger injicerede afhængigheder og simulerede adaptersvar; der udføres ingen live-skrivning.
- TypeScript-build og lint bestod. Brugeren kørte hele API-testsuiten lokalt: 38 testfiler og alle 219 tests bestod.

## Sikker genoptagelse af beskrivelseskørsel implementeret

- Executoren genkender nu, når den godkendte nye beskrivelse allerede står i PrestaShop, og returnerer succes uden endnu en `PATCH`.
- Orkestratoren kan indlæse både en `prepared` og en `running` kørsel, men kræver fortsat præcis én valideret beskrivelseshandling samt overensstemmelse mellem handlingssnapshot, plan, godkendelse og fingeraftryk.
- En `running` kørsel med en ventende handling fortsætter ved genlæsning af destinationen. En `running` kørsel med et allerede gemt terminalt handlingsresultat springer adapteren over og afslutter kun kørslen.
- Dette dækker afbrud både efter ekstern skrivning og efter lokal resultatlagring. Andre operationstyper skal have deres egen idempotensregel.
- TypeScript-build og lint bestod. Brugeren kørte hele API-testsuiten lokalt: 38 testfiler og alle 222 tests bestod. Ingen live-skrivning er udført.

## Lokal ende-til-ende-diagnose med MySQL og simuleret PrestaShop tilføjet

- Diagnosen opretter en unik plan, godkendelse og synkroniseringskørsel i den lokale ProductSync-database og anvender de rigtige repositories og orkestrator.
- PrestaShop-version, læsninger og `PATCH` simuleres lokalt uden netværksadgang. Kontrollen kræver præcis én patch og efterverificerer den simulerede målværdi.
- Handlingen skal ende som `succeeded` uden fejl, og kørslen skal ende som `completed`. Alle diagnoseposter slettes i `finally` i relationelt sikker rækkefølge.
- TypeScript-build og lint bestod. Den lokale MySQL-diagnose gennemførte derefter hele forløbet med én simuleret patch, handlingsstatus `succeeded` og kørselsstatus `completed`. Diagnoseposterne blev ryddet op, og ingen live PrestaShop-skrivning blev udført.

## Kontrolleret live-diagnose for beskrivelse forberedt

- Scriptet kræver `--confirm-live-write`; uden flaget stopper det før database- eller PrestaShop-handlinger.
- Det finder kun den faste reference `PRODUCTSYNC-WRITE-TEST` og kræver, at produktet er inaktivt. Produkt-id vælges ikke frit eller hårdkodes.
- Den aktuelle PrestaShop-beskrivelse læses som planens før-værdi. En tidsstemplet ny beskrivelse går derefter gennem samme godkendelses-, kørsels-, friskheds-, skrive- og verifikationskæde som den implementerede vertikale funktion.
- En succesfuld live-test bevarer både den nye testbeskrivelse og alle auditposter. Der udføres ikke automatisk rollback eller sletning.
- TypeScript-build og lint bestod. Brugeren kørte hele API-testsuiten lokalt: 38 testfiler og alle 222 tests bestod.
- Den eksplicit bekræftede live-diagnose gennemførte derefter kørsel `description-live-run-1793658192488`. ProductSync opdaterede og efterverificerede beskrivelsen på det inaktive PrestaShop-testprodukt 20, afsluttede kørslen og bevarede plan, godkendelse, handling og resultat i MySQL.

## Beskyttet synkroniserings-API defineret

- En afhængighedsinjiceret Express-router eksponerer læsning af ændringsplan og kørselsstatus samt bekræftet udførelse af den afgrænsede beskrivelseskørsel.
- Alle endpoints kræver en servervalideret actor. Operatører kan læse, mens kun administratorer kan udføre. Udførelse kræver den strikte body `{ "confirm": true }`.
- Klientleveret bruger-id anvendes ikke. Orkestratoren kontrollerer også, at den autentificerede administrator er kørslens gemte initiativtager.
- Ukendte serverfejl returnerer en generisk kode uden intern fejltekst. Tests starter en lokal, midlertidig HTTP-server med simulerede afhængigheder.
- Routeren er ikke monteret i produktionsserveren, før et rigtigt personligt login- og sessionslag findes. TypeScript-build og lint bestod. Brugeren kørte hele API-testsuiten lokalt: 39 testfiler og alle 230 tests bestod.

## Personligt login- og sessionsgrundlag defineret

- Brugertabellen afgrænser rollerne til administrator og medarbejder/operator, gemmer normaliseret e-mail og indeholder kun et afledt password-hash.
- Adgangskoder afledes med Nodes `scrypt`, tilfældig salt og faste parametre. Verifikation bruger konstant-tids-sammenligning og afviser ukendte hashformater sikkert.
- Sessioner anvender tilfældige 256-bit tokens. Kun SHA-256-hash gemmes i databasen; cookiepolitikken er `HttpOnly`, `SameSite=Strict` og `Secure` under HTTPS.
- Migrationen opretter ingen standardkonto eller adgangskode. Første administrator kræver et senere, eksplicit bootstrap-trin.
- Eksisterende actor-id'er fra lokale diagnoser bevares uden nye fremmednøgler, så historiske auditposter ikke gør migrationen ugyldig.
- TypeScript-build og lint bestod. Brugeren kørte hele API-testsuiten lokalt: 41 testfiler og alle 238 tests bestod.
- Migration `003_users_sessions` blev anvendt på den lokale MySQL-database. Efterfølgende codegen fandt seks tabeller og opdaterede Kyselys genererede databasetyper.

## Bruger- og sessionsrepositories samt administrator-bootstrap implementeret

- Brugerrepositoryet normaliserer e-mail, validerer roller og aktiv-status ved databasegrænsen og klassificerer dubletter som persistenskonflikter.
- Sessionsrepositoryet opretter tidsafgrænsede sessioner, slår dem op via token-hash og accepterer kun aktive brugere med en gyldig, ikke-tilbagekaldt session.
- Den første administrator oprettes med en eksplicit lokal kommando. Adgangskoden indtastes skjult og bekræftes; scriptet stopper, hvis der allerede findes en bruger.
- Ingen login-route eller synkroniseringsroute er monteret endnu. Først skal sessionmiddleware implementeres og testes.
- TypeScript-build og lint bestod. Den samlede lokale testsuite og MySQL-bootstrap skal verificeres af brugeren.
- Brugeren kørte hele API-testsuiten lokalt: 44 testfiler og alle 251 tests bestod. Den første lokale administrator blev derefter oprettet med den valgte e-mail og en adgangskode, som ikke blev delt eller logget.
- MySQL-kontrollen fandt den aktive administrator, oprettede og validerede en midlertidig session, tilbagekaldte den og bekræftede, at den ikke længere kunne autentificere. Sessionen blev derefter slettet, og tokenet blev aldrig vist.

## Login, logout og sessionmiddleware implementeret

- Login validerer et strengt requestformat og returnerer samme offentlige fejl ved ukendt e-mail, forkert adgangskode og deaktiveret konto. En ukendt konto bruger et gyldigt dummy-hash under passwordkontrollen.
- En vellykket loginservice opretter en serverlagret session og returnerer kun ufølsomme brugerdata sammen med tokenet til cookiegrænsen.
- HTTP-laget sætter en `HttpOnly`, `SameSite=Strict` sessioncookie, viser den aktuelle validerede bruger og tilbagekalder samt rydder sessionen ved logout.
- Middleware accepterer kun den navngivne, syntaktisk gyldige cookie og sætter actor ud fra databasesessionen. En forfalsket brugerheader påvirker ikke identiteten i synkroniserings-API'et.
- Produktionsserveren monterer endnu ikke lagene. Før dette sker, skal den skjulte live-login-kontrol bestå, og miljøets HTTPS-status skal styre cookieflaget `Secure`.
- Brugeren kørte hele API-testsuiten lokalt: 46 testfiler og alle 264 tests bestod. Den skjulte MySQL-kontrol verificerede derefter administratorens credentials, oprettede og genvaliderede sessionen samt tilbagekaldte den ved logout uden at vise tokenet.

## Autentificering bundet til den rigtige API-server

- Serverens composition root opretter ProductSync-databasen og binder login, sessionvalidering og logout til de eksisterende repositories.
- `AUTH_COOKIE_SECURE` er en obligatorisk, strengt valideret miljøværdi. Lokal HTTP skal bruge `false`; HTTPS skal bruge `true`.
- Serveren forsøger kontrolleret at lukke både HTTP-server og databasepool ved `SIGINT` og `SIGTERM` uden at logge interne fejl eller credentials.
- Synkroniseringsrouteren forbliver afkoblet. Før næste servertrin skal autentificeringsruterne verificeres over lokal HTTP med den rigtige administratorkonto.
- Brugeren tilføjede `AUTH_COOKIE_SECURE=false` i den ignorerede lokale `.env` og kørte hele API-testsuiten: 47 testfiler og alle 267 tests bestod.
- Første serverstart afslørede, at udviklingsscriptet ikke indlæste `.env`; scriptet blev rettet til eksplicit `--env-file=.env`, hvorefter API'et startede på port 3000.
- Den skjulte HTTP-diagnose verificerede de faktisk monterede ruter: login satte sessionscookien, sessionsopslaget returnerede den validerede administrator, logout tilbagekaldte sessionen, og den gamle cookie blev efterfølgende afvist med `401`. Hverken adgangskode eller cookie blev vist.

## Minimal brugeradministration implementeret

- En administratorbeskyttet API-grænse kan liste konti, oprette en konto med rollen `admin` eller `operator` og deaktivere en anden konto.
- Liste- og mutationssvar indeholder kun ufølsomme kontofelter; password-hash vælges ikke ved listevisning og returneres aldrig.
- Oprettelse og deaktivering registreres i den nye append-orienterede tabel `user_admin_events` med actor, målbruger, handling, resultat og tidspunkt.
- Deaktivering, tilbagekaldelse af alle målbrugerens aktive sessioner og auditpost udføres i samme transaktion. Administratoren kan ikke deaktivere sin egen konto.
- En lokal databasekontrol er forberedt til at oprette en tilfældig midlertidig medarbejder, verificere en session, deaktivere kontoen, kontrollere sessionstilbagekaldelse og auditspor samt rydde testdata op.
- Brugeren kørte hele API-testsuiten: 49 testfiler og alle 278 tests bestod.
- Migration `004_user_admin_events` blev gennemført, og Kysely-typerne blev genereret fra syv tabeller.
- Databasekontrollen verificerede oprettelse, session, deaktivering, sessionstilbagekaldelse og præcis to auditposter for en midlertidig medarbejder.
- Den efterfølgende HTTP-kontrol verificerede oprettelse, listevisning, rollebeskyttelse, deaktivering og afvisning af den tilbagekaldte medarbejdersession. Testdata blev ryddet op, og hverken adgangskoder eller sessionstokens blev vist.

## Synkroniserings-API bundet til autentificeret server

- Serverens composition root binder nu planlæsning til ændringsplanrepositoryet, kørselsstatus til livscyklusrepositoryet og administratorbekræftet udførelse til den eksisterende beskrivelsesorkestrering.
- Synkroniseringsrouteren kører efter sessionmiddleware og bruger kun actor-id og rolle fra den servervaliderede session.
- En ny read-only HTTP-diagnose logger ind uden at vise credentials eller cookie, kontrollerer afvisning uden session og læser en eksisterende plan samt kørselsstatus gennem de monterede routes.
- Diagnosen kalder ikke udførelses-endpointet og udfører derfor ingen PrestaShop-skrivning.
- Brugeren kørte hele API-testsuiten efter serverbindingen: 49 testfiler og alle 278 tests bestod.
- Den read-only HTTP-diagnose blev gennemført mod den startede server og verificerede sessionsbeskyttet læsning af en gemt ændringsplan og kørselsstatus uden PrestaShop-skrivning.

## Første beskyttede Vue-brugerflade

- En lille frontendklient håndterer sessionsopslag, login og logout med relative cookie-baserede API-kald og validerer, at brugersvaret har en kendt rolle.
- Vue viser en tilgængelig loginformular uden aktiv session og en responsiv administrationsramme med e-mail, rolle og logout ved en gyldig session. Administratorens kommende brugerområde skjules for medarbejderrollen.
- Vite videresender `/api` til den lokale Express-server, så HttpOnly-sessionen kan bruges uden at lægge tokenet i klientens JavaScript-lager.
- ESLint blev korrigeret til at analysere TypeScript inde i `.vue`-filer; efter mekanisk formattering bestod lint og Vue-typekontrol.
- Frontendens 2 testfiler og alle 7 tests bestod. Playwrights login-smoke-test bestod også.
- Brugeren verificerede visuelt logout til loginformularen, nyt login, visning af administratorrollen og genkendelse af den aktive session ved sideindlæsning.

## Read-only brugeroversigt i Vue

- En separat frontendklient henter administratorens brugerliste med sessioncookie og validerer alle ufølsomme kontofelter, før de vises.
- Brugersiden viser e-mail, internt id, dansk rollebetegnelse, aktiv/deaktiveret status, oprettelsestidspunkt og samlet antal konti. Fejltilstanden kan forsøges igen.
- Menupunktet er kun tilgængeligt for den servervaliderede administratorrolle. Dette trin indeholder ingen oprettelses- eller deaktiveringshandlinger.
- Frontendens 3 testfiler og alle 12 tests bestod. Efter præcisering af en tvetydig tekstselektor bestod begge Playwright-scenarier.
- Brugeren verificerede siden visuelt med den rigtige lokale administrator: én konto blev vist med korrekt rolle og aktiv status.

## Brugeroprettelse i Vue

- Administratorens brugerside fik en separat oprettelsesformular med e-mail, rolle, adgangskode og gentagelse. Frontenden kræver mindst 12 tegn og identiske adgangskoder, mens serveren fortsat udfører den autoritative validering.
- Klienten klassificerer dublet, ugyldige input, manglende rettighed og ukendte serverfejl uden at vise interne fejltekster.
- Adgangskodefelterne ryddes efter både succes og fejl. Ved succes genindlæses den autoritative brugerliste, og der vises en kort bekræftelse.
- Frontendens 3 testfiler og alle 15 tests bestod. Begge Playwright-scenarier bestod, inklusive simuleret oprettelse og genindlæsning af tabellen.
- Brugeren oprettede den midlertidige medarbejder `productsync-ui-test@example.com` gennem den rigtige brugerflade og bekræftede, at kontoen blev vist som aktiv. Adgangskoden blev ikke delt.

## Brugerdeaktivering i Vue

- Den aktuelle administrators bruger-id sendes som prop til brugersiden, så egen konto ikke får en deaktiveringsknap. Backenden beholder sin uafhængige selvbeskyttelse.
- En aktiv anden konto kan vælges til deaktivering, hvorefter en særskilt bekræftelse viser e-mail, øjeblikkeligt adgangstab, sessionstilbagekaldelse og bevarelse af auditspor.
- Frontendklienten sender kun den strikte statuskommando `{ active: false }`, validerer svaret og genindlæser listen fra serveren efter succes.
- Frontendens 3 testfiler og alle 16 tests bestod. Begge Playwright-scenarier bestod, inklusive oprettelse, bekræftelse og visning af deaktiveret status.
- Brugeren loggede ind som den midlertidige medarbejder i et privat browservindue, deaktiverede kontoen fra administratorvinduet og bekræftede status **Deaktiveret**. Efter `F5` blev medarbejderens tidligere session afvist, og loginformularen blev vist.

## Første skrivefri importforhåndsvisning

- En sessionsbeskyttet API-rute modtager afgrænsede CSV- eller XML-filer og genbruger de eksisterende, testede parsere. Ugyldige filer returnerer forståelige parserfejl uden interne detaljer.
- Filindholdet begrænses til 1 MB. Hele dokumentet valideres, men svaret indeholder kun feltnavne, samlet antal og højst fem eksempelposter; der udføres ingen database- eller PrestaShop-skrivning.
- Vue-menuens Import-punkt åbner et selvstændigt første trin med filvalg, CSV-skilletegn eller XML-poststi og en tabelbaseret forhåndsvisning med kildeplacering.
- Typekontrol og lint bestod. Vitest kunne ikke startes i Codex-miljøet på grund af den kendte Windows-fejl `spawn EPERM`; testene skal derfor køres i brugerens PowerShell.
- Brugeren kørte hele testsuiten: API'et bestod 50 testfiler og 281 tests, webklienten bestod 4 testfiler og 18 tests, og kontraktpakken bestod sine tests. Alle tre Playwright-scenarier bestod.
- Den rigtige sessionsbeskyttede server blev derefter verificeret visuelt med `alternate-supplier.csv`: 2 poster og 9 felter blev vist korrekt, en manglende barcode blev vist som tom værdi, og UI'et oplyste tydeligt, at ingen data var gemt eller ændret i PrestaShop.

## Skrivefri feltforbindelse i importflowet

- Importflowets andet trin viser leverandørens feltnavne med redigerbare forslag i almindelige brugerbetegnelser. Ukendte felter fravælges som sikker standard.
- Den sessionsbeskyttede mapping-preview-rute opbygger en midlertidig profil og genbruger den eksisterende validerings- og transformationsmotor. Tekst trimmes, tomme værdier bevares som manglende, DKK-priser fortolkes med decimalkomma, og gramvægt valideres numerisk.
- API-testsuiten bestod 50 testfiler og 282 tests; webklienten bestod 4 testfiler og 19 tests. Alle tre Playwright-scenarier bestod efter udvidelsen med feltforbindelser.
- Brugeren verificerede live `alternate-supplier.csv`: de foreslåede kernefelter gav 2 poster og 0 feltfejl, `249,95` blev fortolket som `249.95`, og manglende EAN forblev tom. UI'et bekræftede, at forbindelserne ikke var gemt.

## Fleksible variantegenskaber for farve og størrelse

- Mappinggrænsen understøtter nu to sikre valg, som omsættes til normaliserede, navngivne variantegenskaber: `Farve` og `Størrelse`.
- Forslagslogikken genkender `colour`/`color` og `size`, mens brugeren fortsat kan ændre eller fravælge forbindelsen.
- API-testsuiten bestod fortsat 50 testfiler og 282 tests; webklienten bestod 4 testfiler og 19 tests. Browsertesten blev udvidet med præcise kontroller af begge forslag og bestod 3 af 3 scenarier.
- Brugeren verificerede live, at `colour` og `size` blev foreslået korrekt, og at `Blue`/`Red` samt `M`/`L` gav 2 poster og 0 feltfejl gennem den rigtige servermotor.

## Kontrolleret oversættelse af leverandørlager

- Importflowet kan forbinde et lagerfelt til den normaliserede, informative leverandørstatus.
- Brugerfladen viser de forskellige lagerværdier i eksempelposterne og kræver en eksplicit betydning for hver værdi. De præcise engelske værdier `available`, `limited` og `unavailable` foreslås, men kan ændres.
- Serveren genbruger den eksisterende transformation `map-stock-status`; ukendte eller uafklarede værdier giver en synlig fejl frem for et gæt.
- Lagerstatus er fortsat skrivefri og kan ikke ændre PrestaShop-beholdning i MVP'en.
- Brugeren verificerede live `alternate-supplier.csv`: `available` blev foreslået som **På lager**, `limited` som **Begrænset lager**, og serverkontrollen gav 2 poster og 0 feltfejl med de forventede normaliserede værdier.

## Databasestruktur til genanvendelige leverandørprofiler

- Der blev defineret en migration for den aktuelle, versionerede leverandørprofil og et separat append-only auditspor.
- Profildokumentet adskilles fra leverandørfilens produktdata og fra konkrete import- og synkroniseringskørsler.
- Oprettende og senest ændrende bruger samt hvert versionsøjebliksbillede bevares.
- Migration `005_supplier_mapping_profiles` blev anvendt, og databaseinterfacet blev genereret fra alle 9 tabeller.
- Det transaktionelle repository opretter version 1, kræver forventet version ved opdatering og gemmer profil og auditpost atomisk.
- Alle tests bestod: API 51 testfiler og 287 tests, web 4 testfiler og 19 tests samt kontrakter 2 testfiler og 2 tests.
- MySQL-integrationskontrollen oprettede og opdaterede en unik leverandørprofil og verificerede version 1 og 2 samt oprettelses- og opdateringsaudit. Der blev ikke udført import eller skrivning til PrestaShop.

## Sessionsbeskyttet API til leverandørprofiler

- API'et tilbyder listevisning, detaljelæsning, oprettelse og versionssikker opdatering af leverandørprofiler for brugere med en aktiv personlig session.
- Profil-id'et oprettes på serveren, og aktøren hentes fra sessionen. Klienten kan derfor ikke vælge en anden auditidentitet.
- Opdatering kræver klientens forventede profilversion. En forældet version giver en kontrolleret konflikt i stedet for at overskrive nyere ændringer.
- API-testsuiten bestod 52 testfiler og 294 tests. Typekontrol og lint bestod også.
- Den monterede lokale server blev verificeret med rigtig session og MySQL: en midlertidig profil blev oprettet, listet, læst og opdateret til version 2. Kontrollen ryddede profilen op og udførte ingen import eller PrestaShop-skrivning.

## Gem leverandørprofil fra importflowet

- Importflowets serverkontrol returnerer nu det præcise, validerede profildokument med feltforbindelser og transformationer. Browseren rekonstruerer derfor ikke reglerne selv.
- Efter et resultat uden profilfejl kan brugeren give opsætningen et tydeligt navn og gemme den som leverandørprofil version 1 gennem den sessionsbeskyttede API.
- Brugerfladen adskiller kontrolresultatet fra gemmehandlingen og oplyser eksplicit, at kun forbindelser og regler gemmes; der startes ingen import, og PrestaShop ændres ikke.
- Typekontrol og lint bestod. Brugeren kørte testsuiterne: API 52 testfiler og 294 tests, web 5 testfiler og 22 tests samt kontrakter 2 testfiler og 2 tests. Alle tre Playwright-scenarier bestod, inklusive profiloprettelsen.
- Brugeren gennemførte derefter flowet mod den rigtige lokale server og MySQL. `alternate-supplier.csv` blev kontrolleret, og **Alternate supplier CSV** blev gemt som version 1. UI'et bekræftede, at profilen var klar til genbrug, mens import og PrestaShop-skrivning forblev inaktive.

## Genbrug leverandørprofil i importflowet

- Importflowet henter brugerens gemte leverandørprofiler og kan anvende en valgt versions feltforbindelser og lagerregler på en ny filforhåndsvisning.
- Kun felter, der findes i den aktuelle fil og understøttes af brugerfladen, udfyldes. Skift tilbage til standardvalget gendanner filbaserede forslag, og forbindelserne skal altid kontrolleres igen.
- Profilsvar valideres i webklienten, og forskellig filtype afvises synligt. Valg og anvendelse af en profil starter hverken import eller PrestaShop-skrivning.
- Typekontrol og lint bestod. Brugeren kørte testsuiterne: API 52 testfiler og 294 tests, web 5 testfiler og 24 tests samt kontrakter 2 testfiler og 2 tests. Alle tre Playwright-scenarier bestod.
- Ved manuel kontrol mod den rigtige lokale server og MySQL blev **Alternate supplier CSV (version 1)** hentet, alle 9 feltforbindelser blev udfyldt, og serverkontrollen gav 2 poster og 0 feltfejl uden import eller PrestaShop-skrivning.

## Skrivefri produkt- og variantforhåndsvisning

- Den sessionsbeskyttede feltkontrol genbruger nu serverens eksisterende normaliseringsmotor til at gruppere leverandørposter og opbygge varianter. Browseren modtager højst 20 produktgrupper samt samlet gruppe- og fejlantal.
- Vue viser gruppereference, variantnavn, SKU, EAN, fleksible egenskaber, indkøbspris, vægt og informativ leverandørlagerstatus. Manglende EAN markeres som en synlig datamangel.
- Produktdata bliver ikke gemt, matchet eller sendt til PrestaShop. Det efterfølgende produktmatch er fortsat et særskilt trin.
- Typekontrol og lint bestod. Brugeren kørte testsuiterne: API 52 testfiler og 294 tests, web 5 testfiler og 24 tests samt kontrakter 2 testfiler og 2 tests. Alle tre Playwright-scenarier bestod.
- Ved manuel kontrol blev `FAMILY-10` vist som én produktgruppe med to varianter. Farve, størrelse, pris, vægt og lagerstatus blev vist korrekt, og varianten `ITEM-10-RED` blev markeret med manglende EAN. Vægten `0 g` blev identificeret som en senere datakvalitetsregel.

## Skrivefri matchforhåndsvisning mod PrestaShop

- Feltkontrollen kan nu hente et aktuelt read-only matchindeks fra PrestaShop og genbruge den eksisterende matchmotor på de normaliserede varianter.
- Resultatet viser sikkert EAN-match, sikkert SKU-match, manuel vurdering eller intet match samt den fundne PrestaShop-destination. En variant uden EAN kan derfor fortsat matches kontrolleret på en unik SKU.
- En fejl ved læsning af PrestaShop kasserer ikke fil- og normaliseringsresultatet; matchtrinnet markeres i stedet som midlertidigt utilgængeligt.
- Der gemmes ingen matchbeslutning, oprettes ingen ændringsplan og udføres ingen PrestaShop-skrivning.
- Typekontrol og lint bestod. Vitest kunne ikke startes i Codex-miljøet på grund af den kendte Windows-fejl `spawn EPERM`; tests skal derfor køres i brugerens PowerShell.
- Brugeren kørte alle testsuiter: API 52 testfiler og 294 tests, web 5 testfiler og 24 tests samt kontrakter 2 testfiler og 2 tests. Alle tre Playwright-scenarier bestod efter præcisering af en locator, fordi teksten "Mangler EAN" nu vises i to relevante tabeller.
- Ved manuel kontrol læste ProductSync 21 produkter fra den lokale PrestaShop. Begge varianter i `alternate-supplier.csv` gav korrekt **Intet match** og **Opret som ny**; resultatet blev kun forhåndsvist, og PrestaShop blev ikke ændret.

## Lokal gennemgang af matchresultater

- Matchforhåndsvisningen er udvidet med tællere og filtre for alle, sikre, tvetydige og umatchede varianter.
- Varianter uden sikkert automatisk match kan lokalt markeres til en eksisterende PrestaShop-destination, oprettelse som ny eller ignorering.
- API'et returnerer højst 200 læsbare destinationer til valget og oplyser, hvis listen er afgrænset.
- Valgene gemmes ikke, opretter ingen ændringsplan og skriver ikke til PrestaShop. Typekontrol for API og web samt lint bestod; den samlede testkørsel udføres i brugerens PowerShell.
- Brugeren kørte alle testsuiter: API 52 testfiler og 294 tests, web 5 testfiler og 24 tests samt kontrakter 2 testfiler og 2 tests. Alle tre Playwright-scenarier bestod.
- Ved manuel kontrol mod den lokale PrestaShop blev 21 produkter undersøgt. De to umatchede leverandørvarianter kunne henholdsvis markeres som **Opret som ny** og forbindes til en eksisterende PrestaShop-variant. Tælleren viste 2 midlertidige valg, mens siden fortsat oplyste, at intet var gemt eller ændret i PrestaShop.

## Persistensfundament for manuelle matchbeslutninger

- Der blev defineret en append-only migration til medarbejderens matchvalg med bruger, tidspunkt, import- og kildereferencer, handling, eventuel PrestaShop-destination og automatisk matchøjebliksbillede.
- Databasebegrænsninger sikrer, at `select-existing` har et produkt-id, mens `create-new` og `ignore` ikke kan bære destinations-id'er.
- Beslutningshistorikken overskrives ikke. Et senere repository skal validere og gemme domænedokumenterne idempotent, før brugerfladen kobles til lagringen.
- Trinnet starter ingen import, opretter ingen ændringsplan og skriver ikke til PrestaShop.
- Migrationen blev anvendt, og databaseinterfacet blev genereret fra 10 tabeller.
- Repository-codec validerer kolonner og matchøjebliksbillede samlet. Lagringen er append-only, identiske gentagelser er idempotente, og modstridende genbrug af et beslutnings-id afvises.
- API-testsuiten bestod 53 testfiler og 298 tests. Typekontrol og lint bestod også.
- MySQL-kontrollen gemte og genindlæste en midlertidig beslutning, accepterede en identisk gentagelse uden dublet og afviste samme id med andet indhold. Testposten blev ryddet op, og der blev ikke udført import eller PrestaShop-skrivning.

## Beskyttet API til manuelle matchbeslutninger

- Der blev tilføjet et sessionsbeskyttet endpoint til append-only lagring af medarbejderens matchvalg.
- Browseren kan ikke fastsætte auditbrugeren eller tidspunktet; begge værdier kommer fra den validerede serversession og serveruret.
- Requesten valideres strengt med det viste matchøjebliksbillede og handlingen `select-existing`, `create-new` eller `ignore`.
- Identiske genforsøg med samme beslutnings-id returnerer den gemte beslutning, mens modstridende genbrug af id'et afvises med konflikt.
- API'et er monteret med det eksisterende repository. Det opretter ingen ændringsplan og skriver ikke til PrestaShop.
- API-typekontrollen bestod. Den målrettede Vitest-kørsel kunne ikke starte i Codex-miljøet på grund af Windows-fejlen `spawn EPERM`; testen skal køres i brugerens PowerShell.

## Gem matchvalg fra forhåndsvisningen

- Matchforhåndsvisningen har fået en eksplicit **Gem matchvalg**-handling med synligt antal gemte og ikke-gemte valg.
- Hver beslutning bruger et stabilt id til idempotente genforsøg. Ændres et allerede gemt valg, får det næste auditøjebliksbillede et nyt id i overensstemmelse med append-only-princippet.
- Webklienten sender kun den strengt validerede matchkontrakt til API'et; visningsfelter som produktnavn og aktiv-status fjernes fra auditrequesten.
- UI'et gemmer kun matchbeslutningen. Der oprettes ingen ændringsplan, ingen produktændring godkendes, og PrestaShop ændres ikke.
- Web-TypeScript-kontrollen bestod. Vite/Vitest kunne ikke startes i Codex-miljøet på grund af Windows-fejlen `spawn EPERM`; de relevante testkommandoer skal køres i brugerens PowerShell.

## Genlæsning af seneste personlige matchvalg

- Den sessionsbeskyttede match-API kan nu returnere den aktuelle brugers seneste append-only valg pr. leverandørvariant for en bestemt importforhåndsvisning.
- Repository-laget afgrænser på både importreference og bruger-id, bevarer hele historikken og udvælger deterministisk det nyeste valg pr. kandidat og variant.
- Resultatet er alene et skrivefrit grundlag for den kommende konfliktsammenligning. Det starter ingen import, opretter ingen ændringsplan og skriver ikke til PrestaShop.
- API-TypeScript-kontrollen bestod. Den målrettede Vitest-kørsel udføres i brugerens PowerShell.

## Domænegrundlag for konfliktforhåndsvisning

- En ny skrivefri konfliktbygger forbinder normaliserede leverandørvarianter, seneste gemte matchvalg og aktuelle destinationssnapshots.
- Første version anvender den centrale feltpolitik på EAN, indkøbspris og vægt og holder leverandørlager informativt. Ækvivalente decimaltekster normaliseres før sammenligning.
- `create-new` og `ignore` holdes uden for eksisterende produktkonflikter. En manuelt valgt destination, der ikke kan genlæses, markeres blokeret.
- Der oprettes ingen konfliktbeslutning eller ændringsplan, og PrestaShop ændres ikke. API-TypeScript, lint og målrettede tests kontrolleres efter implementeringen.

## Aktuelle PrestaShop-snapshots til konfliktforhåndsvisning

- En ny læseadapter genlæser kun de valgte produkt- og variantdestinationers EAN, indkøbspris og vægt.
- Butikkens vægtenhed angives eksplicit. Kombinationens vægttillæg lægges til produktets grundvægt, mens kombinationens egen indkøbspris anvendes direkte.
- Læsningen er afgrænset til 200 destinationer og afviser manglende eller uoverensstemmende svar. Den gemmer intet og skriver ikke til PrestaShop.
- API-testsuiten bestod 56 testfiler og 317 tests. En flydende decimalafvigelse i vægtberegningen blev fundet af testen og rettet med kontrolleret gramafrunding.

## Beskyttet konfliktforhåndsvisning

- Import-API'et kan nu reproducere leverandørgrundlaget på serveren og forbinde det med den aktuelle brugers seneste gemte matchvalg.
- Kun deduplikerede, manuelt valgte eksisterende destinationer genlæses fra PrestaShop. Browseren leverer hverken aktuelle destinationsværdier eller færdige normaliserede produkter.
- Den eksplicitte PrestaShop-vægtenhed er føjet til miljøkontrakten. Forhåndsvisningen gemmer intet, opretter ingen ændringsplan og skriver ikke til PrestaShop.
- TypeScript-build og lint bestod. Den samlede API-suite bestod 56 testfiler og 318 tests; testen fangede først et manglende lagerfelt i fixturet, som derefter blev gjort eksplicit.

## Skrivefri konfliktvisning i importflowet

- Webflowet kan nu hente den autoritative konfliktforhåndsvisning efter eksplicit gemte matchvalg.
- Visningen sammenholder aktuelle PrestaShop-værdier med leverandørværdier og viser vurderingsbehov, blokeringer samt den sikre standard **Behold eksisterende**.
- Nye, ignorerede og manglende destinationer forklares særskilt. Trinnet indeholder ingen godkendelse, opretter ingen ændringsplan og skriver ikke til PrestaShop.
- Web-TypeScript-kontrollen og lint bestod. Den fulde Vite-pakning skal verificeres i brugerens PowerShell, fordi Codex-miljøet stoppede processtarten med Windows-fejlen `spawn EPERM`.

## Lokale feltvalg i konfliktvisningen

- Konfliktvisningen forvælger nu **Behold eksisterende** og tilbyder kun **Brug leverandørværdi**, når konfliktmotorens tilladte handlinger indeholder valget.
- Beskyttede og informative felter vises låst til den sikre standard. Midlertidige leverandørvalg tælles og nulstilles ved en ny autoritativ kontrol.
- Valgene gemmes eller godkendes ikke, der oprettes ingen ændringsplan, og PrestaShop ændres ikke.
- Den samlede Vitest-kørsel bestod 56 API-testfiler med 318 tests, 6 webtestfiler med 29 tests og 2 kontrakttests. Alle 3 Playwright-flows bestod, inklusive valg af leverandørværdi i konfliktvisningen.

## Append-only lagring af konfliktbeslutninger

- Konfliktbeslutninger har fået en særskilt databasekontrakt med bruger, servertidspunkt, destination, felt, handling, valgt værdi og det fulde sammenligningssnapshot.
- Repositoryet tillader et identisk genforsøg, men afviser samme beslutnings-id med andet indhold. Ved genlæsning valideres, at felt, handling og valgt værdi stemmer med snapshottet.
- En reproducerbar databasekontrol er tilføjet. Etapen opretter ingen ændringsplan og skriver ikke til PrestaShop.
- API-TypeScript-kontrollen bestod. Vitest skal køres i brugerens PowerShell, fordi Codex-miljøet ramte den kendte Windows-fejl `spawn EPERM` under teststarteren.

## Beskyttet lagring af konfliktvalg

- Import-API'et har fået et sessionsbeskyttet endpoint, der gemmer ét feltvalg ad gangen med et stabilt beslutnings-id.
- Før lagring genopbygger serveren leverandørgrundlaget, henter brugerens seneste matchvalg og genlæser det aktuelle destinationssnapshot fra PrestaShop. Browserens snapshot og valgte værdi betragtes ikke som autoritative.
- Feltpolitikken afgør fortsat, om **Brug leverandørværdi** er tilladt. Forældede grundlag og forbudte handlinger afvises, mens **Behold eksisterende** forbliver den sikre standard.
- TypeScript-buildet bestod. Den målrettede Vitest-kørsel kunne ikke starte i Codex-miljøet på grund af den kendte Windows-fejl `spawn EPERM` og skal derfor køres i brugerens PowerShell.

## Konfliktvalg gemmes fra brugerfladen

- Konfliktvisningen har fået en eksplicit **Gem konfliktvalg**-handling med synligt antal gemte og ikke-gemte feltvalg.
- Alle viste valg gemmes enkeltvis, også den sikre standard **Behold eksisterende**, så auditsporet dokumenterer hele medarbejderens vurdering.
- Hvert felt bruger et stabilt beslutnings-id til idempotente genforsøg. Et ændret, tidligere gemt valg bliver en ny append-only beslutning.
- Gemningen opretter ingen ændringsplan, godkender ingen produktændring og skriver ikke til PrestaShop.
- Web-TypeScript-kontrollen og lint bestod. Vite-pakningen kunne ikke startes i Codex-miljøet på grund af den kendte Windows-fejl `spawn EPERM`; Vitest og Playwright skal køres i brugerens PowerShell.

## Skrivefri ændringsplan fra gemte konfliktvalg

- Import-API'et kan nu genopbygge det autoritative konfliktgrundlag og forbinde det med den indloggede brugers seneste append-only konfliktbeslutninger.
- Den centrale planbygger afviser manglende, forældede og overflødige beslutninger og returnerer enten en blokeret plan eller en plan, der er klar til en senere eksplicit godkendelse.
- Første UI-version viser opsummering, feltændringer og blokeringer. Nye varianter holdes uden for planen og oplyses særskilt, så oprettelse ikke blandes sammen med opdatering af eksisterende data.
- Forhåndsvisningen gemmer eller godkender ikke planen og skriver ikke til PrestaShop. En vist plan nulstilles, når dens fil-, mapping-, match- eller konfliktgrundlag ændres.
- API-TypeScript-kontrollen og webens Vue-TypeScript-kontrol bestod. Vite/Vitest-processerne kunne ikke startes i Codex-miljøet på grund af Windows-fejlen `spawn EPERM`; de fulde kontroller udføres derfor i brugerens PowerShell.

## Eksplicit og auditérbar godkendelse af ændringsplan

- Ændringsplanens UI har fået en særskilt bekræftelse, valgfri bemærkning og handlingen **Godkend planen**. Knappen er utilgængelig, indtil brugeren aktivt har bekræftet gennemgangen, og en blokeret plan kan ikke godkendes.
- Serveren genopbygger planen fra det autoritative import-, match-, konflikt- og PrestaShop-grundlag ved selve godkendelsen. Et stabilt grundlagsfingeraftryk ignorerer kun nyt plan-id og oprettelsestidspunkt; ændrede forretningsdata afvises som forældede.
- Planen og godkendelsen gemmes transaktionelt med serverbestemt bruger og tidspunkt. Handlingen starter ingen synkroniseringskørsel og skriver ikke til PrestaShop.
- API-build, Vue-TypeScript og lint bestod uden fejl. Vite/Vitest kunne ikke startes i Codex-miljøet på grund af den kendte Windows-fejl `spawn EPERM`; de samlede tests køres derfor i brugerens PowerShell.

## Skrivefri oversigt over godkendte ændringsplaner

- Synkroniseringssiden viser den indloggede brugers seneste godkendte planer med tidspunkt, ændringstal, status og godkendelsesbemærkning.
- Et sessionsbeskyttet endpoint filtrerer planlisten på brugeridentiteten fra serverens autentificerede session og begrænser resultatet til 50 planer.
- Oversigten er bevidst skrivefri: den opretter eller starter ingen synkroniseringskørsel og ændrer ikke PrestaShop.
- API-build og Vue-TypeScript-kontrol bestod. De samlede Vitest- og Playwright-kørsler udføres i brugerens PowerShell.

## Eksplicit forberedelse af synkroniseringskørsel

- Synkroniseringsoversigten har fået en totrinsbekræftelse, som tydeligt forklarer, at kørslen kun lægges klar.
- Et sessionsbeskyttet endpoint kontrollerer, at den indloggede bruger ejer godkendelsen, og opretter derefter en kørsel med status `prepared`.
- Et stabilt request-id gør dobbeltklik og genforsøg idempotente. Forberedelsen starter ingen handlinger og skriver ikke til PrestaShop.
- API'ets TypeScript-build og webklientens Vue-TypeScript-kontrol bestod. Vitest og Playwright køres i brugerens PowerShell på grund af den kendte Windows-fejl `spawn EPERM` i Codex-miljøet.

## Administratorbekræftet start af synkroniseringskørsel

- Synkroniseringsoversigten viser nu en særskilt startknap til administratorer, efter at en kørsel er lagt klar.
- Start kræver endnu en tydelig bekræftelse, som forklarer, at handlingen kan ændre produktdata i PrestaShop. Operatører kan ikke starte kørslen.
- Browseren sender kun den eksplicitte bekræftelse og run-id'et. Serveren anvender fortsat den gemte plan, godkendelse, autentificerede bruger, friskhedskontrol og det afgrænsede beskrivelsesflow.
- UI'et viser efterfølgende antal gennemførte og ikke-gennemførte handlinger. API-build og Vue-TypeScript-kontrol bestod; Vitest kunne ikke startes i Codex-miljøet på grund af den kendte Windows-fejl `spawn EPERM` og køres derfor i brugerens PowerShell.

## Verificeret genoptagelse uden dobbeltskrivning

- Den afgrænsede beskrivelsesexecutor genlæser fortsat PrestaShop umiddelbart før skrivning og efterverificerer en udført ændring.
- Hvis et genforsøg observerer, at den godkendte målværdi allerede er skrevet, returnerer executoren succes med `writePerformed: false` og sender ingen ny `PATCH`.
- En ny orkestreringstest dokumenterer, at dette resultat gemmes som succes, og at den afbrudte kørsel afsluttes normalt uden endnu en ekstern ændring.
- Beskyttelsen gælder den nuværende beskrivelsesexecutor. Andre fremtidige skrivetyper skal definere og teste deres egen observerbare idempotensregel.

## Personlig, persistent kørselshistorik

- De eksisterende auditposter for synkroniseringskørsler vises nu igen efter genindlæsning med tidspunkt, aktør, plan, status og resultatoptælling.
- Serveren filtrerer historikken på bruger-id'et fra den autentificerede session og begrænser listen til de seneste 50 kørsler.
- Visningen er kun til læsning. Den starter eller genstarter ingen kørsel og udfører ingen PrestaShop-skrivning.
- TypeScript-kontrol og lint bestod uden fejl. Vitest kunne ikke startes i Codex-miljøet på grund af den kendte Windows-fejl `spawn EPERM` og køres derfor i brugerens PowerShell.

## Konfliktoverblik med søgning og filtre

- Konfliktoversigten kan nu søges på variant, SKU, EAN, felt, værdi og vurdering.
- Lokale filtre viser alle konflikter, felter der kræver vurdering, ikke-gemte valg eller blokerede felter samt antallet af synlige sammenligninger.
- Filtrering ændrer ikke konfliktgrundlaget eller medarbejderens valg. Gemning behandler fortsat hele den autoritative forhåndsvisning, også når enkelte rækker er skjult.
- TypeScript-kontrol og lint bestod uden fejl; eksisterende lintadvarsler er uændrede. De fulde Vitest- og Playwright-kørsler udføres i brugerens PowerShell.

## Første brugertest og forenklet kolonneforståelse

- En testperson med praktisk produktarbejde, men begrænset PrestaShop-erfaring, gennemførte login og filvisning på 45 sekunder uden hjælp.
- Testen blev afbrudt i trin 2, fordi betegnelsen **Forbind felter** og sidens informationsmængde krævede så meget forklaring, at resten ikke længere kunne vurderes selvstændigt.
- Trin 2 hedder derfor nu **Fortæl hvad kolonnerne betyder**, forklarer formålet i almindeligt sprog og viser et konkret eksempel fra kildekolonne til produktoplysning.
- Genbrug af en tidligere leverandøropsætning er flyttet ind under et sammenklappet, valgfrit valg, så førstegangsbrugeren ikke møder det som en hovedopgave.
- Et opfølgende spørgsmål i testen viste, at trin 5 ikke tydeligt fortalte, hvad leverandørprofilen indeholder. Trinnet siger nu direkte, at valgene fra trin 2 og tilhørende regler gemmes, mens produktdata, match- og konfliktvalg ikke gemmes.
- Ved gentesten var det fortsat uklart, om eksempelvis `parent_code` kom fra leverandørfilen, og om navnet varierer mellem leverandører. Hvert valg viser derfor nu eksplicit kolonnen fra den aktuelle fil, en eksempelværdi og spørgsmålet om, hvad kolonnen indeholder.
- Gentesten afslørede samtidig, at trin 4 visuelt stod umiddelbart efter trin 1. Importvisningen har nu en eksplicit progressiv visningsrækkefølge, og lagring af leverandørprofilen er mærket som valgfrit genbrug i stedet for endnu et trin 5.
- Vue-TypeScript-kontrollen bestod. Vitest kunne ikke starte i Codex-miljøet på grund af den kendte Windows-fejl `spawn EPERM`; web- og Playwright-tests skal derfor køres i brugerens PowerShell.
- Gentesten af kolonneforståelsen blev gennemført på 4 minutter med hjælpeniveau 1, mod afbrudt opgave og hjælpeniveau 3 i første forsøg.
- Testpersonen gennemførte derefter forløbet, men oplevede stadig siden som lang og vanskelig at orientere sig i. Importen er derfor samlet i fire synlige faser: **Vælg fil**, **Forstå data**, **Sammenlign** og **Godkend**.
- Kun den aktive fase vises. Hver fase forklarer både formålet og sikkerhedsgrænsen, og brugeren kan gå tilbage til tidligere faser uden at miste valgene.
- Vue-TypeScript-kontrol og lint bestod efter ændringen.
- Den samlede fire-fase-arbejdsgang blev efterfølgende gennemført på 6 minutter. Testpersonen kunne fuldføre forløbet, men oplevede fase 2 som informationstung.
- Fase 2 viser derfor nu en kort opsummering af ProductSyncs forslag som standard. Den fulde liste over kolonner og lagerregler ligger under **Vis og ret alle kolonner** og åbnes automatisk, hvis valideringen finder et problem.
- Den efterfølgende værdi-for-værdi-kontrol fyldte fortsat en hel skærm uden at tilføre den normale arbejdsgang en ny beslutning. Den er nu erstattet af et kort resultat og den valgfrie udfoldning **Vis teknisk kontrol af værdier**. Ved feltfejl åbnes kontrollen automatisk.
- Ved gentest af den forenklede fase 2 var hjælpeniveauet 1. Testpersonen åbnede de valgfrie tekniske detaljer og spurgte, om de krævede handling, men vurderede samtidig fase 2 som forbedret. Udfoldningen er derfor omdøbt til **Tekniske detaljer – kun ved fejl** og forklarer, at den normalt ikke skal åbnes.
- Efter denne præcisering gennemførte testpersonen fase 2 uden yderligere hjælp, svarende til hjælpeniveau 0. Fase 2 betragtes derfor som valideret for denne testperson, og der planlægges ikke flere ændringer på baggrund af den aktuelle test.
- Testpersonen fortsatte selvstændigt gennem fase 3 og valgte at oprette begge fundne poster som nye. Fasen krævede ingen hjælp; det begrænsede antal relevante valgmuligheder blev oplevet som intuitivt.
- Fase 4 blev også gennemført uden hjælp. Testen sluttede med godkendelse af ændringsplanen. Der blev ikke startet en synkronisering, og denne test dokumenterer derfor forståelse og godkendelse af planen, men ikke udførelse mod PrestaShop.
- Brugertesten tydeliggjorde, at godkendelse var sidste handling i importflowet, uden en synlig overgang til den separate synkronisering. Efter godkendelse viser fase 4 derfor nu, at PrestaShop endnu ikke er ændret, og tilbyder **Gå til synkronisering**. Selve synkroniseringen kræver fortsat en særskilt, bevidst handling på siden Synkroniseringer.
- De to varianter, som testpersonen valgte som **Opret som ny**, forsvandt tidligere fra ændringsplanen. De samles nu pr. produktgruppe og vises som en restriktiv produktoprettelse med inaktiv, skjult og ikke-bestilbar standardtilstand.
- Ændringsplanens eksisterende `product-create`-handling bruges nu som den sporbare overgang til synkronisering. Den faktiske PrestaShop-oprettelse er fortsat adskilt fra godkendelsen og må ikke ske automatisk.

## Sikker executor til restriktiv produktoprettelse

- Den autoritative ændringsplan gemmer nu variantnavn, SKU, EAN, egenskaber og vægt for hver planlagt ny variant. Planen kan derfor udføres og revideres uden den oprindelige browserfil.
- En ny isoleret PrestaShop-executor understøtter præcis én komplet produktoprettelse ad gangen. Den kontrollerer godkendelsesfingeraftrykket og den verificerede PrestaShop-version før skrivning.
- Alle farver, størrelser og øvrige variantegenskaber skal findes entydigt i PrestaShop, før produktet oprettes. Manglende eller tvetydige værdier stopper hele handlingen før første produkt-POST.
- Produktet oprettes som restriktiv kladde og genlæses. Kombinationerne oprettes derefter enkeltvis med nul prisforskel og genlæses efter hver skrivning.
- Ved genforsøg genbruges en allerede korrekt restriktiv kladde og allerede verificerede kombinationer. En eksisterende reference med andet indhold blokerer handlingen.
- Executoren er med vilje endnu ikke koblet til administratorens startknap. Før live-aktivering skal udføreridentitet, orkestrering og en eksplicit live-test være på plads.
- TypeScript-kontrol og lint bestod. De fulde Vitest-kørsler udføres i brugerens PowerShell på grund af den kendte Windows-begrænsning i Codex-miljøet.

## Administratorstart og udføreridentitet

- Synkroniseringskørsler registrerer nu både medarbejderen, der forberedte kørslen, og administratoren, der faktisk startede den.
- Beskrivelsesorkestratoren kan derfor udføre en medarbejders forberedte kørsel uden at miste initiativtageren. En allerede kørende handling kan kun genoptages af den samme registrerede administrator.
- En særskilt produktoprettelsesorkestrator validerer den gemte handling mod plan og godkendelse, starter kørslen, klassificerer resultatet og afslutter auditsporet gennem de eksisterende transaktionelle repositories.
- Serveren vælger executor ud fra den gemte handlingstype. Produktoprettelse er fortsat låst som standard med `PRESTASHOP_PRODUCT_CREATE_ENABLED=false`, indtil migration og live-verifikation er gennemført.

## Simuleret ende-til-ende-kontrol af produktoprettelse

- En lokal diagnose gemmer en medarbejdergodkendt produktoprettelsesplan og en forberedt kørsel i den rigtige MySQL-database.
- En anden brugeridentitet repræsenterer administratoren, der starter kørslen. Kontrollen bekræfter, at initiativtager og udfører gemmes hver for sig.
- PrestaShop-operationerne simulerer et restriktivt produkt og to kombinationer, mens de rigtige repositories, statusovergange og auditposter anvendes.
- Kørsel `product-create-run-check-1794515914591` sluttede som `completed` med én vellykket handling. Diagnoseposterne blev derefter slettet, og ingen live PrestaShop-skrivning blev udført.
- Live-produktoprettelse er fortsat låst med `PRESTASHOP_PRODUCT_CREATE_ENABLED=false`.

## Bekræftet live-produktoprettelse og kontrolleret genoptagelse

- Skrive-API-nøglen blev først verificeret skrivefrit mod PrestaShop 9.2.1 og 25 variantegenskabsværdier. Den første afvisning skyldtes manglende GET-rettigheder til variantressourcerne og blev løst uden skrivning.
- Den eksplicit godkendte live-kørsel oprettede produkt 22 som inaktivt, skjult, ikke-bestillingsbart og uden synlig pris samt den første kombination. Kørslens auditresultat blev `failed`, fordi PrestaShop udelod `images` fra en kombination uden billeder.
- En skrivefri diagnose viste den præcise deltilstand. Variantadapteren normaliserer nu tomme topniveau-arrays og manglende billedassociationer, dækket af regressionstests.
- En ny eksplicit godkendt retry-kørsel genbrugte samme plan, produkt og allerede verificerede blå kombination og oprettede kun den manglende røde kombination. Retry-relationen til den fejlede kørsel er bevaret.
- Den afsluttende skrivefri kontrol bekræftede ét produkt med to kombinationer og lager nul. API-testsuiten bestod med 59 testfiler og 342 tests før genoptagelsen. Standardlåsen for almindelig live-produktoprettelse forbliver deaktiveret.

## Risikobaseret start af almindelige synkroniseringer

- Den obligatoriske administratorstart er erstattet af en ejerskabsregel for de aktuelt understøttede almindelige synkroniseringer.
- Planens ejer kan efter forberedelse starte sin egen kørsel gennem en ny eksplicit bekræftelse. Godkendelse og udførelse er fortsat to adskilte handlinger.
- Serveren kontrollerer `initiated_by_user_id` før valg af executor og returnerer ikke en fremmed kørsel til udførelse. Udføreridentiteten kommer fortsat fra den validerede session.
- Administratorrollen bevarer brugeradministration. Fremtidige højrisikohandlinger skal klassificeres særskilt og kan kræve ekstra godkendelse uden at belaste det almindelige produktflow.

## Risikobaseret teststrategi

- Testindsatsen er samlet i P0 for risiko for forkerte writes, adgangsbrud, skjulte delvise fejl og dubletter; P1 for det komplette MVP-flow og kapacitet; samt P2 for supplerende funktioner.
- Strategien adskiller enheds-, API-, browser-, database-, simulerede ende-til-ende-, live- og brugertests og fastlægger kvalitetsporte før commit, integration og live-skrivning.
- De næste prioriterede huller blev fastlagt som et samlet automatiseret happy path, delvis fejl med uafhængige handlinger, selektivt genforsøg, en deterministisk 7.500-posters kapacitetsmåling og en samlet credential-kontrol.

## Samlet automatiseret happy path

- En ny integrationstest fører én leverandørpost gennem CSV-parsing, feltmapping, normalisering, sikkert EAN-match, feltkonflikt, eksplicit valg, ændringsplan og godkendelse.
- Den godkendte plan forberedes som en synkroniseringskørsel, handlingen registreres som simuleret succes, og kørslen afsluttes med status `completed` uden database- eller PrestaShop-skrivning.
- Testen bruger de eksisterende produktionsfunktioner gennem hele kæden, så kontraktbrud mellem moduler opdages, selv når de enkelte modulers enhedstests fortsat består.
- TypeScript-kontrollen er grøn. Den fulde API-testsuite blev derefter bekræftet i brugerens PowerShell med 60 beståede testfiler og 344 beståede tests.

## Delvist mislykket synkronisering

- En ny integrationstest bygger en rigtig godkendt ændringsplan med to uafhængige feltopdateringer og forbereder dem som én synkroniseringskørsel.
- Den første handling registreres som gennemført, mens den anden registreres som fejlet med en klassificeret timeout-årsag.
- Slutstatus bliver `partially-failed`, og testen bekræfter, at den første succes og begge handlingers snapshots bevares uændret i auditsporet.
- Ingen database- eller PrestaShop-skrivning udføres. Den fulde API-testsuite blev bekræftet med 61 beståede testfiler og 345 beståede tests.

## Selektivt og sikkert genforsøg

- Et genforsøg kan nu kun oprettes fra en afsluttet kørsel med status `failed` eller `partially-failed` og skal bruge samme godkendte plan.
- Den nye kørsel indeholder kun handlinger, der sluttede som `failed` eller `blocked`. Handlinger med status `succeeded` kopieres ikke og kan derfor ikke udføres igen ved en fejl.
- Integrationstesten udvider scenariet med delvis fejl: den første handling forbliver gennemført, den anden genforsøges alene og afsluttes med succes i en ny sammenkædet kørsel.
- Repositorykontrollen simulerer en fejlet handling og bekræfter, at det gemte genforsøg kun indeholder denne handling. Kontrollen udfører ingen PrestaShop-skrivning.

## Deterministisk kapacitetsmåling

- En ny integrationstest genererer 7.500 repræsentative CSV-poster deterministisk og fører dem gennem parsing, mapping, transformation, gruppering og normalisering.
- Datasættet danner 3.750 produktgrupper med to varianter i hver og ni kildefelter for reference, identifikatorer, navn, egenskaber, pris, lagerstatus og vægt.
- Testen kontrollerer alle optællinger samt første og sidste normaliserede variant, så tab eller afkortning ikke kan skjules af en vellykket afslutning.
- Den endelige lokale Windows-måling med Node.js 24.22.2 og Vitest 5.0.5 behandlede alle 7.500 poster på 408 ms med 229,8 MiB maksimal RSS for testprocessen. Den fulde API-testsuite bestod med 62 testfiler og 348 tests. Ingen database- eller PrestaShop-skrivning blev udført.

## Samlet credential-kontrol

- En ny integrationstest fører unikke markører for password, PrestaShop-API-nøgle og sessionstoken gennem interne HTTP-, netværks- og synkroniseringsfejl.
- Testen kontrollerer samlet, at markørerne ikke optræder i klientens HTTP-svar, den klassificerede adapterfejl, konsollogs eller det auditresultat, som sendes videre til databaselaget.
- Den kontrollerer også, at sessionens hash ikke eksponeres. Forløbet udfører ingen database- eller PrestaShop-skrivning. Den fulde API-testsuite blev bekræftet med 63 beståede testfiler og 349 beståede tests.

## Stabile fejl-fixtures

- Syntaktisk ugyldig CSV og XML er flyttet til små, anonymiserede og versionsstyrede fixtures.
- En ny integrationstest sender begge filer gennem HTTP-importgrænsen, forventer en forståelig `422`-fejl med den specifikke parserkode og bekræfter, at PrestaShop ikke kontaktes.
- PrestaShop-fejlklassifikationerne bruger nu en fælles fixture for authentication, validation, not-found, rate limit og serverfejl. HTTP `400/422` har fået den særskilte, ikke-genforsøgelige type `validation`, og rå fejlsvar eksponeres ikke.
- Typekontrollen og den fulde API-testsuite blev bekræftet med 64 beståede testfiler og 352 beståede tests. Ingen database- eller PrestaShop-skrivning blev udført.

## Isolering af ugyldige poster

- Et nyt versionsstyret CSV-fixture indeholder to uafhængige produktposter: én med ugyldig pris og én med en gyldig pris.
- HTTP-integrationstesten bekræfter, at begge poster bevares i valideringsresultatet med henholdsvis `has-errors` og `ready`, mens kun den fejlfri kandidat fortsætter til produktmatch.
- Fejlramte kandidater filtreres nu også fra den efterfølgende konfliktbehandling. Brugerfladen viser ved feltfejl, hvor mange poster der fortsat kan fortsætte.
- API- og web-typekontrollen var grøn. Den samlede testkørsel bestod med API 65/353, web 9/41, contracts 2/2 og browser 4/4. Ingen database- eller PrestaShop-skrivning blev udført.

## Foreløbig evaluering mod problemformuleringen

- Problemformuleringens tre centrale begreber er vurderet særskilt mod den eksisterende tekniske og kvalitative evidens.
- Pålidelig synkronisering, beskyttelse af eksisterende data og brugerunderstøttelse vurderes alle som delvist opfyldt: prototypen viser et sammenhængende, defensivt flow, men den endelige konklusion kræver yderligere ende-til-ende- og brugerevidens.
- Evalueringen fremhæver både positive resultater og afgrænsninger. De vigtigste åbne huller er præcis sammenhæng mellem godkendt flerhandlingsplan og adapterkald, komplet auditkæde samt brugertest af tvetydige match, feltkonflikter, kørselsresultat og genforsøg.
- Testmatrixen er samtidig opdateret med den allerede gennemførte produktoprettelse, rollebeskyttelse og de dokumenterede dele af brugertesten.

## Godkendt flerhandlingsplan og executor-kald

- Kortlægningen viste, at serveren kunne forberede flere handlinger, mens beskrivelsesexecutoren kun accepterede en kørsel med præcis én handling.
- Den autoritative kørsel validerer nu alle feltændringers antal, rækkefølge og snapshots mod den gemte, fingerprint-godkendte plan før første executor-kald.
- Hver ventende beskrivelseshandling udføres og auditeres separat. Allerede afsluttede handlinger springes over ved genoptagelse, og en ændret handling afviser hele starten uden adapterkald.
- Integrationstesten bekræfter præcis to executor-kald for to godkendte snapshots og ingen ekstra kald. API-testsuiten bestod med 66 testfiler og 355 tests. Blandede planer med både feltændringer og produktoprettelser er fortsat en dokumenteret afgrænsning.

## Komplet auditkæde i MySQL

- En ny skrivefri PrestaShop-kontrol opretter midlertidigt en sammenhængende auditkæde i den rigtige MySQL-database.
- Kæden omfatter en aktiv personlig bruger, en manuel matchbeslutning med automatisk snapshot, et feltvist konfliktvalg, en fingerprint-godkendt ændringsplan, en forberedt og startet kørsel samt en afsluttet handling med resultat.
- Kontrollen genlæser de rå rækker og verificerer bruger-id, import-id, kandidat, beslutnings-id, plan-id, godkendelses-id, kørsels-id, status og alle centrale tidsstempler på tværs af tabellerne.
- Kørsel `audit-run-1794952394301` bestod. Alle midlertidige poster blev slettet igen, og PrestaShop blev ikke kontaktet.

## Feltbeskyttelse gennem beslutning og ændringsplan

- En ny integrationstest samler feltpolitikken, konfliktbeslutningerne og den autoritative ændringsplan i samme forløb.
- Udeladt valg for en almindelig feltforskel skaber ingen opdatering og blokerer godkendelse. Et eksplicit valg om at beholde den eksisterende værdi udelades ligeledes fra planen.
- Salgspris og kategorier kan ikke vælges til leverandøropdatering. Manglende EAN og billeder kommer kun med efter sikkert match og aktive beslutninger, og den godkendte plan indeholder præcis disse to tilladte felter.
- TypeScript- og formatkontrollen var grøn. Den fulde API-testsuite bestod med 67 testfiler og 357 tests. Der blev ikke udført database- eller PrestaShop-skrivning.

## Friskhedskontrol fra gemt kørsel til adaptergrænse

- En ny integrationstest starter med en gemt kørsel, hvis handling, plan og fingerprint-godkendelse stemmer overens.
- Den rigtige beskrivelsesexecutor verificerer PrestaShop-versionen og genlæser den aktuelle beskrivelse gennem adapterens HTTP-grænse. Testsvaret indeholder en værdi, der er nyere end planens forventede før-værdi.
- Handlingen registreres som `blocked` med `DESTINATION_VALUE_CHANGED`, og testen bekræfter, at de eneste to kald er versions- og beskrivelseslæsning; der sendes ingen PATCH.
- TypeScript-kontrollen var grøn. Den fulde API-testsuite bestod med 68 testfiler og 358 tests. Der blev ikke udført database- eller live PrestaShop-skrivning.

## Blandede kørsler afgrænset fra MVP'en

- Feltændringer og restriktive produktoprettelser fastholdes som to understøttede, men separate kørselstyper i MVP'en.
- Afgrænsningen bevarer entydig status, fejlisolering, selektivt genforsøg og auditspor, fordi handlingstyperne har forskellige friskheds- og deltilstandsregler.
- En fælles blandet kørsel er ikke nødvendig for at besvare problemformuleringen og kan genovervejes efter MVP'en med særskilte acceptkriterier. Beslutningen er registreret som D-095 og krævede ingen kodeændring eller PrestaShop-skrivning.

## Afsluttende målrettet brugertest forberedt

- En kort moderatorguide samler de resterende UX-scenarier: tvetydigt og manglende match, feltkonflikter og ændringsplan samt forståelse af et delvist mislykket kørselsresultat.
- Guiden indeholder neutrale opgaver, tegn på succes, stopregel, hjælpeniveau 0–3, registrering af kritiske fejl og afsluttende spørgsmål.
- Gennemgangen viste, at historikken kan vise delvise fejl, men at brugerfladen endnu ikke kan klargøre et selektivt genforsøg. U-06 kan derfor kun teste resultatforståelse, indtil denne handling er tilføjet.

## Selektivt genforsøg tilgængeligt i brugerfladen

- Kørselshistorikken tilbyder kun genforsøg for afsluttede `failed` eller `partially-failed` kørsler med blokerede eller fejlede handlinger.
- Den sessionsbeskyttede API kontrollerer ejerskab og opretter idempotent en ny kørsel med repositoryets eksisterende selektive retry-regel. Gennemførte handlinger kopieres ikke.
- UI'et kræver først bekræftelse af den skrivefri forberedelse og derefter en særskilt bekræftelse før start. Det forklarer både, at gennemførte handlinger ikke gentages, og at genforsøget er en ny kørsel.
- API-tests bestod med 68 testfiler og 360 tests, webtests med 9 testfiler og 42 tests, kontrakttests med 2 testfiler og 2 tests samt browserflowet med 4 Playwright-tests. TypeScript og lint havde ingen fejl; eksisterende lintadvarsler er uændrede.

## Reproducerbar opsætning til afsluttende brugertest

- En skrivefri katalogopsætning kombinerer en gyldig EAN fra én testdestination med en SKU fra en anden og danner dermed et reelt tvetydigt match samt en særskilt ikke-matchet post i en lokal, Git-ignoreret CSV.
- Samme kommando opretter for testpersonens personlige konto en afsluttet ProductSync-kørsel med én simuleret succes og én simuleret fejl. Den bruger de rigtige plan-, godkendelses-, kørsels- og handlingsrepositories, men udfører ingen PrestaShop-skrivning.
- Kataloget havde først nul gyldige EAN-destinationer. Den eksisterende inaktive og skjulte testkladde, produkt 22, fik derfor den gyldige EAN `5701234567899` på sin blå testkombination. Derefter blev `final-usability-test.local.csv` og kørsel `usability-partial-run-1794957894212` oprettet korrekt til `tester1@test.com`.
- Fixture-testen dokumenterer, at EAN/SKU-kombinationen klassificeres som `IDENTIFIERS_CONFLICT`. API-testsuiten bestod med 69 testfiler og 361 tests før den afsluttende opsætning.

## Brugertestfund i produktmatch

- Testpersonen gennemførte frem til fase 3 uden hjælp, men kunne ikke udlede, hvorfor et match var tvetydigt, eller hvad valgene i rullemenuerne betød. Den ikke-matchede post blev derfor sprunget over.
- Matchvisningen forklarer nu direkte, at EAN og SKU peger på forskellige produkter, og de relevante kandidater mærkes med henholdsvis `EAN peger hertil` og `SKU peger hertil`. Opret og spring over beskriver nu også konsekvensen.
- Fixture-navnene er ændret fra testtekniske betegnelser til almindelige produktnavne. Den efterfølgende planfejl kunne reproduceres efter en frisk opsætning og blev sporet til dobbelt JSON-fortolkning af en allerede aflæst tekstværdi fra MySQL. En EAN, der lignede et tal, blev derfor ændret fra tekst til tal og afvist som modstridende. Repositoryet bevarer nu den allerede fortolkede tekstværdi, og en regressionstest dækker tilfældet.
- Efter rettelsen kunne planen dannes, men tidligere standardvalg for felter, der nu var uændrede eller kun informative, blev fejlagtigt klassificeret som forældreløse beslutninger. Planlæggeren bruger dem ikke til skrivning og markerer dem nu som sikkert håndteret uden at blokere planen; et regressionsscenarie dækker overgangen fra et tidligere valg til en nu uændret værdi.

## Afsluttende målrettet brugertest gennemført

- Efter iterationen gennemgik deltageren en ændringsplan med to feltændringer og én restriktiv produktkladde på cirka ét minut uden hjælp og kunne forklare sine valg.
- Deltageren fandt en delvist gennemført kørsel og forberedte på cirka tre minutter et genforsøg med kun den ene tidligere ikke-gennemførte handling. Genforsøget blev ikke startet. Deltageren svarede korrekt, at den allerede gennemførte handling ikke ville blive gentaget, men med en smule usikkerhed.
- En historisk plan med ældre dokumentformat blokerede først hele oversigten. Listen springer nu inkompatible historiske planer over med en serveradvarsel, så nyere gyldige planer og personlig kørselshistorik fortsat kan anvendes.
- Moderatorguiden, UX-matrixen og MVP-evalueringen er opdateret med både de understøttende resultater, de afkræftende fund og begrænsningen til én deltager. Ingen synkronisering eller live PrestaShop-skrivning blev startet under testen.
- Den afsluttende regression var grøn med 69 API-testfiler og 363 tests, 9 webtestfiler og 42 tests, 2 kontrakttestfiler og 2 tests samt 4 Playwright-tests. TypeScript- og formatkontrollen var ligeledes grøn.

## Reproducerbar installation og demo samlet

- En samlet lokal vejledning beskriver forudsætninger, installation, de to adskilte MySQL-miljøer, API-konfiguration, migrationer, administrator-bootstrap og opstart af API og web.
- Docker-kommandoerne angiver altid både miljøfilen og `infra/prestashop/compose.yaml`, så opstarten ikke afhænger af den aktuelle mappe eller en Compose-fil i repositoryets rod.
- Vejledningen indeholder stopkontroller for PrestaShop, database, API og frontend samt et kort skrivefrit demoforløb. Credentials og lokale `.env`-filer forbliver uden for Git.

## Rapportbilag udvalgt

- Bilagsoversigten afgrænser otte bilag, som direkte dokumenterer krav, arkitektur, teststrategi, brugertest, MVP-evaluering, reproducerbar installation, eksempeldata og AI-/beslutningssporbarhed.
- Teknisk testkode henvises til via repository og en entydig commit i stedet for at blive indsat som lange kodeudskrifter. Oversigten forbinder de vigtigste risici med konkrete integrationstests og databasekontroller.
- Oversigten indeholder en afsluttende kontrol for interne henvisninger, reproducerbarhed, credentials, personoplysninger og lokale filstier. Milestone for demo, bilag og installationsvejledning er dermed klargjort; selve rapporteksporten følger uddannelsens afleveringsformat.

## Opgaveoversigt afstemt med evidensen

- Ældre åbne punkter i `TASKS.md` blev sammenholdt med krav, beslutninger, arkitekturdokumentation, implementering, tests og den afsluttende evaluering.
- Kun punkter med entydig eksisterende evidens blev markeret afsluttet, herunder audit og historik, fejlklassifikation, krav og acceptkriterier, PrestaShop-undersøgelse, arkitekturgrænser, risikoprototype, integrationstests, rollbackbeslutning, credential-beskyttelse, fixtures og samlet MVP-evaluering.
- Reelle rester som kalenderdatoer, ekstern validering af problemkonteksten, valuta/moms, HTTPS-import, rapportdisposition og systemkontekstdiagram forbliver åbne. Oprydningen ændrer ikke kode eller testresultater.

## Rapportdisposition koblet til problemformuleringen

- En foreslået rapportstruktur organiserer argumentet efter problemformuleringens tre dele frem for efter udviklingens kronologi.
- Hvert kapitel har formål, centralt indhold, dokumentgrundlag og relevante forbehold. En sporbarhedstabel forbinder pålidelig synkronisering, databeskyttelse og konflikthåndtering med kapitler og konkret evidens.
- Dispositionen fastholder væsentlige begrænsninger: én testdeltager, lokalt testmiljø, testet PrestaShop-version, separate kørselstyper og forskellen mellem en demonstreret MVP og produktionsmodenhed.

## Systemkontekst dokumenteret

- Et versionsstyret Mermaid-diagram viser medarbejder, administrator, leverandørfil, Vue-klient, Express-API, ProductSync-database og det isolerede PrestaShop-miljø.
- Dokumentet tydeliggør tillidsgrænserne: browseren er ikke autoritativ, actor-identitet kommer fra sessionen, credentials forbliver på serveren, og PrestaShop tilgås gennem Webservice-adapteren frem for direkte databaseadgang.
- ProductSyncs lokale MySQL 8.4 og PrestaShops interne Docker-MySQL er vist som to databaser med forskellige ejere og formål. Diagrammet beskriver MVP'ens lokale kontekst og hævder ikke produktionsmodenhed.

## Tværgående risikoanalyse samlet

- En samlet risikoanalyse beskriver 16 sikkerheds-, privatlivs-, integrations- og datakvalitetsrisici med sandsynlighed, konsekvens, nuværende beskyttelse og resterende kontrolbehov.
- Analysen skelner mellem dokumenterede MVP-kontroller og produktionskrav. Den fremhæver blandt andet sessions- og credentialbeskyttelse, filinput, fremtidig SSRF-risiko, forkert match, forældede værdier, delvise fejl, auditintegritet, privacy/retention og prissemantik.
- Datakvalitet behandles som en sikkerhedsrisiko, fordi en teknisk korrekt handling stadig kan være fagligt forkert ved ukendt enhed, valuta, moms eller nulværdi. Åbne forhold må derfor ikke automatiseres lydløst.

## MVP'ens produktfelter endeligt afgrænset

- En samlet feltmatrix skelner mellem import og normalisering, match, konfliktsammenligning, skrivning til eksisterende produkter og restriktiv oprettelse af nye produkter.
- Dokumentet gør det eksplicit, at bred model- og planunderstøttelse ikke betyder generel skriveadgang. Beskrivelse er den eneste almindelige feltopdatering med fuld executor; nye kladder bruger navn, reference og variantdata under restriktive standarder.
- Varianter, billeder, pris, lager og specifikationer er prioriteret særskilt. Tekniske specifikationer forbliver fleksible navn/værdi/enhed-par, mens ukendt valuta/moms, billedupload og automatisk lager-, kategori- eller salgsprisændring er uden for MVP'ens skriveflow.

## Brugerrettet sprog og tilstande samlet

- Et UX-dokument forbinder interne begreber som mapping, candidate, destination, conflict, prepare og execute med de opgaveorienterede formuleringer, der anvendes i brugerfladen.
- Importens fire faser, indlæsning, tomme tilstande, delvise resultater, midlertidige fejl og blokeringer er samlet med de sikkerhedsforklaringer, som adskiller preview, auditlagring, godkendelse, forberedelse og ekstern udførelse.
- Valideringskategorier og skriveprincipper gør fejl handlingsorienterede uden at eksponere tekniske eller følsomme detaljer. CSV-række eller XML-forekomst, kildefelt, rå værdi og feltfejl vises kun, når det er relevant.

## HTTPS-filimport sikkerhedsafgrænset og udsat

- HTTPS-import forbliver en ikke-implementeret Should-funktion. Manuel upload er tilstrækkelig til MVP'ens centrale flow, mens serverbaseret URL-hentning ville introducere en væsentlig ny angrebsflade.
- En fremtidig grænse er dokumenteret med allowlist, offentlige DNS/IP-adresser, validering af hvert redirect, timeout, streamingbaseret størrelsesgrænse, formatkontrol, secret-håndtering, audit og konkrete fejlkategorier.
- Beslutning D-096 afviser fri brugerleveret URL, credentials i URL og kontrol af protokol alene. Funktionen må først aktiveres efter særskilte SSRF-, redirect-, ressource- og credentialtests.

## Datakvalitetspolitik for nulværdier fastlagt

- Politikken skelner mellem manglende værdi, ugyldig værdi, mistænkelig nulværdi og en dokumenteret fagligt gyldig nulværdi. Nul bevares sammen med rå værdi og proveniens og må ikke lydløst ændres til `null`.
- Vægt, mål, priser, lagerantal, identifikatorer, nye produktkladder og PrestaShops variantvægt har særskilte fortolkningsregler. Et mistænkeligt nul kan vises og sammenlignes, men **Behold eksisterende** er fortsat standard, og leverandørværdien kræver et eksplicit valg.
- MVP'en bevarer og sammenligner nul korrekt, men har ikke en særskilt visuel advarselskode for alle nulværdier. Denne forskel mellem fastlagt politik og fuldt implementeret advarselsfunktion er dokumenteret eksplicit.

# 2026-11-19 — Brugerhistorier valideret mod MVP-evidens

- De 15 brugerhistorier er gennemgået enkeltvis mod den implementerede prototype, testmatrixen, MVP-evalueringen, PrestaShop-kontrollerne og den kvalitative brugertest.
- Hver historie har nu en eksplicit status som opfyldt, delvist opfyldt eller afgrænset med konkrete rester, så dokumentationen ikke sidestiller gennemgang med fuld implementering.
- HTTPS-import, CSV-eksport, fuld forbindelsesadministration og rollback fremgår fortsat som ikke implementerede eller afgrænsede funktioner.
- Gennemgangen ændrer ingen applikationskode og kræver derfor kun dokumentkontrol.

# 2026-11-19 — Åbne eksterne afklaringer samlet

- Administrative datoer, problem- og aktørvalidering samt leverandørens pris-, lager-, enheds- og grupperingssemantik er samlet i én handlingsorienteret oversigt.
- Hvert punkt angiver ansvarlig kilde, ønsket evidens og en konservativ behandling, hvis svaret ikke kan indhentes før aflevering.
- Oversigten gør det eksplicit, at ukendte leverandørfelter må analyseres, men ikke må drive automatiske eksterne ændringer på baggrund af gæt.
- Ingen åbne opgaver er markeret afsluttet; dokumentet gør blot det resterende eksterne arbejde reproducerbart og rapportegnet.

# 2026-11-19 — XML-normalisering dækket som integration

- Det anonymiserede XML-udsnit føres nu gennem parser, mapping-preview og kandidatbygger i én integrationstest.
- Testen verificerer to gentagne XML-poster som ét normaliseret produkt med to varianter og kontrollerer topfelter, underfelt, manglende EAN samt bevarede nulværdier.
- T-02 er opdateret med konkret fixture- og resultatevidens. Den bredere opgave om fixtures og procedurer for hele matrixen forbliver åben.

# 2026-11-19 — Ændret leverandørstruktur gøres synlig

- Ved genbrug af en leverandørprofil registrerer importflowet nu de forventede kildefelter, som ikke findes i den aktuelle fil.
- Brugeren får antal og feltnavne i en synlig advarsel, og den detaljerede feltkontrol åbnes automatisk. De forbindelser, der stadig passer, kan fortsat genbruges efter kontrol.
- Browsertesten dækker en gemt profil med det manglende felt `old_price`, og T-07 er opdateret med den konkrete evidens.

# 2026-11-19 — Adapterens fejlgrænse afsluttet for MVP-operationerne

- En kodegennemgang bekræftede, at alle nuværende PrestaShop-læsninger og -skrivninger bruger den fælles requestfunktion med timeout og klassificerede HTTP-/netværksfejl.
- Produktoprettelsens orkestrator har fået samme testbevis som beskrivelsesforløbet: en timeout gemmes som `PRESTASHOP_TIMEOUT`, kørslen afsluttes kontrolleret, og en uventet intern fejl mister sine følsomme detaljer.
- Dokumentationen afgrænser afslutningen til MVP'ens eksisterende operationer. Fremtidige operationer kræver fortsat den fælles grænse samt egne friskheds-, idempotens- og fejlsluttilstandstests.

# 2026-11-19 — CSV-fixture dækker normalisering og proveniens

- Det versionsstyrede alternative leverandørudsnit føres nu samlet gennem CSV-parser, mapping-preview og kandidatbygger.
- Testen dækker citeret tekst, variantgruppering, tom EAN, decimalkomma, attributter, lagerstatus og nulvægt samt bevarer den rå pris og transformationen i proveniensen.
- T-01 og T-05 er opdateret med konkret fixtureevidens; parserens eksisterende tests supplerer med kommaafgrænsning, BOM og enhedskonverteringer.

# 2026-11-19 — Teknisk testmatrix gjort reproducerbar

- T-01–T-22 er samlet i et kørselsindeks med autoritative fixtures/testfiler, målrettede kommandoer og konkrete beståelseskriterier.
- Database- og live-kontroller er adskilt fra almindelig regression, og live-skrivning kræver fortsat eksplicit bekræftelse og efterverifikation.
- T-22 har bevidst ingen falsk testprocedure, fordi CSV-eksport er en ikke-implementeret Should-funktion. Fixture- og procedureopgaven kan dermed afsluttes uden at fremstille funktionen som leveret.

# 2026-11-19 — Samlet regression efter afsluttende fixturearbejde

- Brugeren kørte hele workspace-suiten: API 71 testfiler/367 tests, web 9/42 og contracts 2/2; alle bestod.
- Kapacitetstesten behandlede 7.500 poster på 781 ms med 209,9 MiB maksimal RSS i denne parallelle kørsel.
- Den efterfølgende Playwright-kørsel bestod med 4 af 4 browsertests på 8,1 sekunder.
- Rapportens MVP-evaluering og bilagsoversigt er opdateret til den nye samlede baseline.

# 2026-11-19 — Første rapportkapitel udarbejdet

- Et sammenhængende udkast til indledning og problemfelt er skrevet ud fra projektgrundlag, krav, Centrano-analysen, systemkonteksten og listen over eksterne afklaringer.
- Teksten adskiller praktikerfaring fra målte effekter og fremstiller ikke tidsforbrug, fejlfrekvens eller ukendt leverandørsemantik som dokumenterede forhold.
- Kapitlet introducerer problemets tre dele, gengiver problemformuleringen og afgrænser ProductSync som en lokal bachelor-MVP frem for en produktionsmoden integrationsplatform.

# 2026-11-19 — Krav- og afgrænsningskapitel udarbejdet

- Rapportens andet kapitel forklarer kravtyper, Must/Should-prioritering, aktører, hovedflow, feltpolitik og forskellen mellem bred datamodel og smal skriveadgang.
- Pålidelighed, databeskyttelse og brugerunderstøttelse er operationaliseret til konkrete test- og evalueringskriterier.
- Ikke-implementerede Should-funktioner og åbne leverandørregler er bevaret som eksplicitte afgrænsninger frem for at blive fremstillet som leverede funktioner.

# 2026-11-19 — Metodekapitel udarbejdet

- Rapportens metodekapitel samler den iterative og risikobaserede udvikling, de tekniske PrestaShop-forsøg, den lagdelte teststrategi og den opgavebaserede brugertest i én argumenteret fremgangsmåde.
- AI-anvendelse, reproducerbarhed, datasikkerhed og brugerens faglige ansvar er beskrevet eksplicit.
- Begrænsningerne ved én testdeltager, et lokalt PrestaShop 9.2.1-miljø og uafklarede eksterne forretningsregler er bevaret, så evidensen ikke generaliseres ud over projektets grundlag.

# 2026-11-19 — Data- og integrationsanalyse udarbejdet

- Rapportens fjerde kapitel forklarer kæden fra rå CSV/XML over mapping og normalisering til variantmatch, feltkonflikt og afgrænset skriveadgang.
- Centrano-katalogets målte struktur og de uafklarede betydninger af lager, priser, enheder og gruppeidentitet er adskilt tydeligt fra systemets generelle model.
- Kapitlet fremhæver forskellen mellem en bred import- og beslutningsmodel og en smal ekstern skriveflade som et centralt databeskyttelsesvalg.

# 2026-11-19 — Design- og arkitekturkapitel udarbejdet

- Rapportens femte kapitel beskriver ProductSync som en modulær monolit med browser, autoritativ API-grænse, separat auditdatabase og versionsbevidst PrestaShop-adapter.
- Identitet, append-only beslutninger, uforanderlig plan, indholdsbundet godkendelse, friskhedskontrol, efterverifikation og selektivt genforsøg forklares som en samlet sikkerhedskæde.
- Kapitlet gør det tydeligt, at delvise fejl og afbrud ikke kan fjernes, men skal give klassificerede og genoptagelige tilstande uden at gentage registrerede succeser.

# 2026-11-24 — Implementeringskapitel udarbejdet

- Rapportens sjette kapitel følger det vertikale brugerflow fra lokal CSV/XML over mapping, match, konflikter og skrivefri plan til særskilt synkronisering og resultat.
- Hvert brugertrin kobles til den autoritative serverkontrol og den persistente tilstand, så forskellen mellem læsning, lagring, godkendelse og ekstern skrivning fremgår konkret.
- Restriktiv produktoprettelse og selektivt genforsøg beskrives som separate, kontrollerede forløb frem for generiske klientstyrede skrivekommandoer.

# 2026-11-24 — Test- og resultatkapitel udarbejdet

- Rapportens syvende kapitel organiserer evidensen efter import, feltbeskyttelse, godkendt udførelse, friskhed, delvise fejl, genforsøg, produktoprettelse, credentials, audit og kapacitet.
- Den samlede grønne regression sættes i relation til konkrete risici frem for at bruge testantallet som selvstændigt kvalitetsargument.
- Resultaterne afgrænses til de definerede MVP-scenarier, det lokale miljø og den implementerede skriveflade; produktionsmodenhed eller generel PrestaShop-kompatibilitet påstås ikke.

# 2026-11-24 — Brugerevalueringskapitel udarbejdet

- Rapportens ottende kapitel beskriver den iterative brugertest fra det første afbrudte, informationstunge flow til tre afsluttende opgaver gennemført uden hjælp.
- Observationer om tvetydigt match, feltvalg, ændringsplan og selektivt genforsøg kobles til de konkrete UI-ændringer uden at generalisere fra én deltager.
- De tre tekniske fejl, som det realistiske gentagne forløb afdækkede, og den resterende usikkerhed om genforsøg bevares som centrale evalueringsfund.

# 2026-11-24 — Diskussionskapitel udarbejdet

- Rapportens niende kapitel vurderer resultaternes styrke og begrænsninger på tværs af pålidelighed, databeskyttelse og brugerunderstøttelse.
- Trade-offs mellem sikkerhed og arbejdsgang, generisk motor og konkret adapter, separate og blandede kørsler samt genoptagelse og rollback diskuteres eksplicit.
- Lokal PrestaShop 9.2.1-evidens, én testdeltager og uafklaret leverandørsemantik afgrænser overførbarheden og fører til konkrete krav for videre validering.

# 2026-11-24 — Konklusion og perspektivering udarbejdet

- Rapportens tiende kapitel besvarer problemformuleringens tre dele særskilt og samler dem i et direkte svar inden for MVP-afgrænsningen.
- Konklusionen skelner mellem den brede import- og planmodel og den smalle, dokumenterede skriveflade samt mellem ét kvalitativt brugerfund og generaliserbar evidens.
- Perspektiveringen prioriterer bredere validering, afklaring af leverandørsemantik, gradvis udvidelse af executors og nødvendige produktionskontroller.

# 2026-11-24 — Samlet rapportkontrol gennemført

- De ti kapiteludkast er optalt til cirka 14.385 ord og gennemgået for problemformulering, roller, kørselstyper, versionspåstande og evalueringsbegrænsninger.
- En ældre parallel kapacitetsmåling i MVP-evalueringen er rettet til den senest registrerede samlede baseline på 781 ms og 209,9 MiB; den isolerede måling på 408 ms og 229,8 MiB bevares separat.
- En afleveringskontrol samler de resterende formelle opgaver om rapportskabelon, kilder, figurer, bilag, versionsbinding og ekstern afklaring uden at markere dem som fagligt afsluttede.

# 2026-11-24 — Kildegrundlag kortlagt

- Rapportens påstande er opdelt i ekstern teori, officiel teknisk dokumentation, egen empiri og projektartefakter, så egne resultater ikke fremstilles som litteraturfund.
- Et fokuseret kildesæt dækker udviklingsmetode, think-aloud, SSRF og serverautorisation, HTTP-idempotens samt PrestaShops officielle Webservice-kontrakter.
- En foreløbig litteraturliste og konkrete indsættelsespunkter er oprettet, men den endelige referenceform afventer uddannelsens officielle krav.

# 2026-11-24 — Første kildehenvisninger indsat

- Metodekapitlet er knyttet til design science og forskning om concurrent think-aloud med en eksplicit begrænsning af, hvad kilderne kan underbygge.
- Arkitekturkapitlet henviser til OWASP ved SSRF og serverautorisation samt til PrestaShops officielle Webservice-kontrakt.
- Diskussionen skelner nu mellem HTTP-idempotens i RFC 9110 og ProductSyncs egen applikationslogik for sikre genforsøg.

# 2026-11-24 — Litteraturlisten krydskontrolleret

- De resterende kilder er knyttet til konkrete påstande om indholdsbundet autorisation og PrestaShops officielle produktoprettelsesflow.
- Alle poster i den foreløbige litteraturliste har dermed et fagligt anvendelsessted i rapportudkastet; den endelige formatering afventer fortsat uddannelsens standard.

# 2026-11-24 — Rapportens figurgrundlag udarbejdet

- Tre forenklede diagrammer er udarbejdet til systemkontekst, data- og beslutningsflow samt plan-, kørsels- og genforsøgstilstande.
- Hver figur har anbefalet placering, billedtekst, kildeangivelse og forslag til henvisning i brødteksten.
- Diagrammerne er egen tilvirkning på baggrund af projektets dokumenterede arkitektur og skal fortsat eksporteres og kontrolleres i den endelige rapportskabelon.

# 2026-11-24 — Resumé og abstract udarbejdet

- Et dansk resumé og et tilsvarende engelsk abstract sammenfatter problem, metode, centrale resultater, begrænsninger og konklusion uden ny evidens.
- Begge tekster fastholder MVP-afgrænsningen, den lokale PrestaShop-version og begrænsningen ved én brugertestdeltager.
- Teksterne er arbejdsudkast og skal tilpasses uddannelsens officielle længde- og sprogkrav før aflevering.

# 2026-11-24 — Kapitelhenvisninger omsat til bilag

- Kapitelafslutningernes interne repository-stier er erstattet med læserrettede henvisninger til Bilag A–H.
- Bilag G omfatter nu både den målte kataloganalyse og de anonymiserede CSV-/XML-eksempeldata.
- Den fulde kodeevidens forbliver knyttet til et afleveringscommit eller release-tag, som først kan fastlægges ved den endelige version.

# 2026-11-24 — Rapportens skærmbilleder afgrænset

- Tre argumentbærende motiver er valgt: tvetydigt match, skrivefri ændringsplan samt delvist resultat med selektivt genforsøg.
- Hvert motiv har anbefalet placering, tilstand, billedtekst og faglig pointe, så billederne ikke bliver en generel UI-rundvisning.
- Eksisterende arbejdsbilleder skal ikke bruges direkte; planen kræver anonym testkonto, tæt beskæring og fjernelse af browser-, sti- og personoplysninger.

# 2026-11-24 — Rapportens konsistens genkontrolleret

- Rollemodel, PrestaShop-versioner, testbaseline, separate kørselstyper og afgrænsede Should-funktioner er gennemgået på tværs af rapportfilerne uden fund af modstridende påstande.
- Omtalen af administratorstart og PrestaShop 1.7.8.11 er bevaret, fordi den tydeligt beskriver henholdsvis en tidligere model og en uprøvet referenceversion.
- Kilde-, evidens- og sproglige kontrolpunkter er kun markeret afsluttet, hvor de kan verificeres før den endelige rapportskabelon og afleveringsversion findes.

# 2026-11-24 — Afleveringsversionens evidenspost forberedt

- En særskilt post samler de commit-, miljø- og testfelter, der først må udfyldes efter sidste rapportændring og afsluttende regression.
- Den senest dokumenterede baseline er bevaret som arbejdsgrundlag, men er tydeligt adskilt fra den endnu ikke kørte afleveringsregression.
- Versionsposten indeholder kontrol for rent arbejdstræ, migrationssammenhæng, reproducerbar installation samt fravær af credentials og personoplysninger.

# 2026-11-25 — Kapiteloverskrifter og fagtermer ensrettet

- Metodekapitlets hovedoverskrift følger nu samme format som de øvrige ni kapitler.
- Enkelte engelske arbejdsord er erstattet med rapportens eksisterende danske betegnelser: anmodning, skrivefri og API.
- Præcise statusnavne, kodebegreber og brugerfladens tekster er bevaret, hvor deres ordlyd er en del af den tekniske evidens.

# 2026-11-25 — Rapportens samlerækkefølge og omfang opdateret

- Da repositoryet ikke indeholder en institutionsspecifik skabelon, er en neutral rækkefølge for titelblad, resumé, kapitler, litteraturliste og bilag føjet til dispositionen uden at opfinde formkrav.
- De ti hovedkapitler er genoptalt efter kilde-, bilags- og sprogrettelser til cirka 14.666 ord; resumé- og abstractfilen er opgjort separat.
- Omfangstallene er arbejdsestimater baseret på Markdown-filer og skal sammenholdes med uddannelsens officielle optællingsregel i den endelige skabelon.

# 2026-11-25 — Projektbeskrivelsens formkrav indarbejdet

- Den udleverede projektbeskrivelse er gennemgået, og bekræftede krav til sprog, omfang, aflevering, online produktlink, bilag og eksamination er samlet i et særskilt kontrolgrundlag.
- Coventry University Harvard er fastlagt som referencestandard; arbejdslisten og de eksisterende teksthenvisninger er tilpasset standardens forfatter-år-format.
- Projektbeskrivelsens modstridende eksamensår samt manglende definition af en normalside er bevaret som åbne afklaringspunkter i stedet for at blive udfyldt med antagelser.

# 2026-11-25 — Rapportens pladsbudget og bilagsrolle kontrolleret

- Et konservativt arbejdsbudget fordeler 29 af de maksimalt 30 normalsider mellem resumé, abstract og de ti kapitler, så én side foreløbig bevares som margin.
- Budgettet er udtrykkeligt markeret som redaktionelt, fordi projektbeskrivelsen ikke definerer en normalside, og den endelige optælling derfor skal ske i uddannelsens skabelon.
- Kapiteludkastenes bilagshenvisninger er gennemgået; centrale påstande, resultater og begrænsninger står i brødteksten, mens bilagene bruges til uddybning og sporbar dokumentation.

# 2026-11-25 — Eksterne kilder kontrolleret i begge retninger

- Alle ni poster i den foreløbige litteraturliste er knyttet til en konkret anvendelse i rapportens brødtekst.
- Alle eksterne forfatter-år-henvisninger i kapitel 1–10 har en tilsvarende post i litteraturlisten.
- Kontrollen skelner mellem eksterne kilder og projektets egen empiri, test og artefakter, som fortsat dokumenteres gennem bilag og versionsbinding.

# 2026-11-25 — Titelblads- og afleveringsdata samlet

- Bekræftede oplysninger om uddannelse, semester, hold, vejleder, projektperiode, afleveringsfrist, sprog og referencestandard er samlet fra projektbeskrivelsen.
- Navn, studienummer, endelig projekttitel og offentlig produkt-URL er bevaret som åbne felter og er ikke udfyldt med antagelser.
- En beskrivende arbejdstitel er foreslået, men er tydeligt markeret som et redaktionelt forslag, indtil forfatteren vælger den endelige titel.

# 2026-11-25 — Resumé og abstract indholdskontrolleret

- Det danske resumé og det engelske abstract er sammenholdt med problemformuleringen og konklusionen.
- Begge tekster dækker problem, metode, centrale resultater, samlet konklusion og væsentlige begrænsninger uden at introducere ny evidens.
- Længde og endelig placering forbliver åbne, indtil IBA's skabelon og definition af en normalside er afklaret.

# 2026-11-25 — Resterende afleveringsblokeringer prioriteret

- Formelle forhold, der faktisk blokerer en færdig aflevering, er adskilt fra leverandør- og virksomhedsafklaringer, som kan forblive tydelige faglige begrænsninger.
- Skabelon og normalsidebegreb, personoplysninger, titel, offentlig produkt-URL, eksamensdato, afleveringsversion og samlet PDF er placeret i en konkret rækkefølge.
- Den eksisterende afklaringsliste er opdateret med den dokumenterede afleveringsfrist, det modstridende eksamensår, normalsidebegrebet og den manglende produkt-URL.

# 2026-11-25 — Rapportdiagrammer gjort eksportklare

- Systemkontekst, dataflow og kørselslivscyklus er udskilt som tre selvstændige Mermaid-kildefiler med de numre, der anvendes i figurplanen.
- Billedtekster, placeringer, brødteksthenvisninger og kildeangivelse bevares i figurplanen, mens figurmappen er det direkte eksportgrundlag.
- SVG-eksport og visuel kontrol er fortsat åbne, fordi repositoryet ikke har en registreret Mermaid-renderer, og en uregistreret lokal generator derfor ikke er gjort til en skjult afhængighed.

# 2026-11-26 — Rapportdiagrammer forankret i brødteksten

- Kapitel 5 henviser nu direkte til systemkonteksten dér, hvor tillidsgrænserne forklares.
- Kapitel 6 henviser til dataflowet ved introduktionen til det vertikale flow og til kørselslivscyklussen efter forklaringen af selektivt genforsøg.
- Placeringsmarkører og foreløbige billedtekster gør det tydeligt, hvor de senere SVG-figurer skal indsættes i rapportskabelonen.

# 2026-11-30 — Figurregister og skærmbilledplaceringer samlet

- De tre planlagte skærmbilleder er forankret ved de konkrete brugerfund om tvetydigt match, ændringsplan og selektivt genforsøg i kapitel 8.
- Et samlet register angiver nummer, titel, placering, kilde og produktionsstatus for rapportens seks planlagte figurer.
- Kapiteludkastene har endnu ingen selvstændige argumentbærende tabeller; planlægningsdokumenternes tabeller skal derfor ikke automatisk med i rapportens tabelfortegnelse.

# 2026-11-30 — Rapportmaterialet kontrolleret for fortrolige oplysninger

- Markdown-materialet i rapportmappen er søgt igennem for e-mailadresser, lokale stier, localhost-adresser, credentials, cookies, secrets og tokens.
- Der blev ikke fundet konkrete credentials, personlige e-mailadresser eller lokale absolutte bruger-stier; de registrerede forekomster er generelle sikkerhedsforklaringer og kontrolinstruktioner.
- Kontrollen er foreløbig og skal gentages på de endelige skærmbilleder, PDF-filer, bilag og kodeleverancen efter sidste eksport.

# 2026-11-30 — Rapportens arbejdsomfang genoptalt

- De ti hovedkapitler er genoptalt efter de seneste figurhenvisninger til cirka 14.809 ord; resumé og abstract udgør yderligere cirka 542 ord inklusive overskrifter og nøgleord.
- Optællingen anvender samme Unicode-baserede ordgenkendelse for alle Markdown-filer, så kapiteltallene kan sammenlignes internt.
- Ordtallene er fortsat arbejdsestimater og kan ikke erstatte IBA's endnu uafklarede definition af en normalside i den endelige skabelon.

# 2026-11-30 — Kapiteludkastene kontrolleret for gentagelser

- Alle ti kapitler er kontrolleret for identiske sætninger og stærkt overlappende formuleringer på tværs af filer.
- Den eneste markante overlapning var den tilsigtede ordrette problemformulering i indledningen og konklusionen; den er bevaret for at gøre det direkte svar efterprøvbart.
- Kontrollen skal gentages efter samling i rapportskabelonen, fordi overgange, figurer og eventuelle flytninger kan skabe nye gentagelser.

# 2026-12-01 — PDF'ens fulde formkrav og tegnloft indarbejdet

- Alle seks sider i PDF-versionen af projektbeskrivelsen er visuelt kontrolleret; den indeholder krav, som ikke fremgik af det tidligere Word-udtræk.
- En normalside er fastlagt til 2.400 anslag inklusive mellemrum, hvilket giver et maksimum på 72.000 anslag for et individuelt projekt.
- Det foreløbige Markdown-estimat for resumé, abstract og kapitel 1–10 er cirka 119.271 anslag eller 49,7 normalsider; rapporten kræver derfor en væsentlig redaktionel forkortelse.
- Titelbladets obligatoriske felter, rapportens minimumsafsnit og formulerings- og staveevnens omtrentlige vægt på 10 procent er føjet til afleveringskontrollen.

# 2026-12-01 — Kapitel 1–3 forkortet til tegnbudgettet

- Indledning, krav og metode er redigeret fra cirka 30.255 til 14.481 anslag inklusive mellemrum, mens problemformulering, kravgrænser, metodekilder og centrale begrænsninger er bevaret.
- De tre kapitler ligger nu under deres samlede arbejdsbudget på 16.800 anslag og giver cirka 2.300 anslag i reserve til den endelige samling.
- Det samlede manuskriptestimat er reduceret fra cirka 119.271 til 103.497 anslag; de resterende kapitler kræver fortsat cirka 33.900 anslags reduktion for at nå arbejdsbudgettet på 69.600.

# 2026-12-01 — Kapitel 4–6 forkortet til tegnbudgettet

- Dataanalyse, arkitektur og implementeringsflow er redigeret fra cirka 41.286 til 21.564 anslag inklusive mellemrum.
- Referencekatalogets nøgletal, match- og feltregler, sikkerhedsargumenter, eksterne kildehenvisninger samt figurplaceringer er bevaret.
- Det samlede manuskriptestimat er reduceret til cirka 83.775 anslag; kapitel 7–10 og resumé/abstract skal fortsat reduceres med cirka 14.175 anslag for at nå arbejdsbudgettet på 69.600.

# 2026-12-01 — Rapportudkastet bragt under tegnloftet

- Resumé, abstract og kapitel 7–10 er kondenseret med bevarelse af nøgletal, testbegrænsninger, brugerfund, eksterne kildehenvisninger, figurplaceringer og problemformuleringens direkte besvarelse.
- Det samlede Markdown-estimat er reduceret fra cirka 119.271 til 60.238 anslag inklusive mellemrum, svarende til cirka 25,1 normalsider.
- Estimatet ligger 11.762 anslag under det officielle maksimum og 9.362 under arbejdsbudgettet; den endelige optælling skal fortsat foretages efter samling og figurplacering i rapportskabelonen.

# 2026-12-01 — Rapportdiagrammer leveret som SVG

- De tre argumentbærende diagrammer om systemkontekst, dataflow og kørselslivscyklus er oprettet som selvstændige SVG-filer uden nye projektafhængigheder.
- SVG-filerne har dansk tekst, fælles grøn farveskala, alternativ beskrivelse og ingen lokale porte eller persondata; Mermaid-kilderne bevares som redigerbart grundlag.
- Browsermiljøets sikkerhedspolitik tillod ikke visning af lokale SVG-filer, så den visuelle kontrol ved rapportens faktiske sidebredde og i den endelige PDF forbliver åben og er ikke markeret som gennemført.

# 2026-12-01 — Reproducerbar optagelse af rapportskærmbilleder forberedt

- Browsertesten kan nu ved et eksplicit `REPORT_SCREENSHOTS=1` optage den skrivefri ændringsplan og det forberedte selektive genforsøg med konstruerede, anonyme API-data.
- Almindelige testkørsler producerer fortsat ingen billedfiler, og optagelsen udfører ingen PrestaShop-skrivning.
- Den lokale optagelse kunne ikke køres i Codex-miljøet, fordi browserprocessen blev afvist med `spawn EPERM`; figur 8.1 kræver desuden fortsat den særlige tvetydige brugertesttilstand.

# 2026-12-01 — To rapportskærmbilleder optaget og kontrolleret

- Den valgfrie Playwright-optagelse bestod med 2 af 2 scenarier og oprettede figur 8.2 og 8.3 med konstruerede, anonyme testdata.
- Begge PNG-filer er visuelt kontrolleret for læsbarhed og beskæring; de indeholder ingen e-mailadresse, browseradresse, proceslinje eller lokale filstier.
- Figur 8.2's billedtekst er præciseret til det faktisk viste feltforslag, mens figur 8.3 tydeligt viser delvis status og et genforsøg med kun den tidligere ikke-gennemførte handling. Figur 8.1 er fortsat åben.

# 2026-12-01 — Tvetydigt match optaget til rapporten

- Rapporttilstanden i browsertesten viser nu et konstrueret modstridende EAN-/SKU-resultat med to mulige destinationer uden at ændre den almindelige testadfærd.
- Optagelsen bestod sammen med de øvrige to rapportscenarier og blev gentaget ved 1.800 pixels browserbredde, så hele medarbejderens valgkolonne kom med.
- Figur 8.1 er visuelt kontrolleret: matchstatus, begge cases, konsekvenstekster og sikkerhedsnote er læsbare, og billedet indeholder ingen konto, URL, proceslinje eller lokal filsti.

# 2026-12-02 — National og institutionel studieordning indarbejdet

- Bachelorprojektets formål, 15 ECTS, eksterne censur og samlede individuelle bedømmelse er kontrolleret mod studieordningens nationale del.
- Institutionsdelen bekræfter 30 normalsider ved individuelt projekt og præciserer, at én normalside er 2.400 tegn inklusive mellemrum og fodnoter; forside, indholdsfortegnelse, litteraturliste, kodeeksempler og bilag er undtaget.
- Krav om institutionel forside, WISEFLOW-aflevering, fungerende prototype-URL og formulerings- og staveevnens vægt på 10 procent er føjet til afleveringskontrollen.
- Institutionsdelen kræver tydelig markering af AI-genererede dele samt bilag med prompts og fulde AI-svar. Modsætningen mellem Coventry Harvard i projektbeskrivelsen og APA for AI i institutionsdelen er registreret som en ekstern afklaring frem for løst ved antagelse.

# 2026-12-02 — Coventry University Harvard bekræftet for eksamen

- Brugeren har bekræftet, at den konkrete eksamensbeskrivelses krav om Coventry University Harvard er den gældende referencestandard for prøven.
- Rapporten skal derfor ikke blande Coventry Harvard og APA; Coventry Harvard anvendes konsekvent, også ved dokumentation af AI-anvendelsen.
- Kravet om tydelig markering af AI-genererede dele samt bilag med prompts og fulde svar består og behandles særskilt fra valget af referencestandard.

# 2026-12-02 — IBA's generelle skrivevejledning indarbejdet

- *IBA Retningslinjer projektskrivning DK*, revideret januar 2020, er gennemgået som et generelt supplement til eksamensbeskrivelsen og studieordningen; den konkrete eksamensbeskrivelse har fortsat forrang ved modstrid.
- Vejledningen bekræfter Coventry University Harvard og tilføjer kontrolpunkter for layout, titelblad, indholdsfortegnelse, figurkilder, bilagsnummerering og etiske overvejelser.
- Research Ethics Approval Form og dokumentation af samtykke til brugertesten er registreret som et åbent forhold, der skal afklares med vejleder. En eventuel manglende forhåndsgodkendelse må ikke efterkonstrueres.
- Rapportbyggeren og det genererede Word-arbejdsudkast er tilpasset vejledningens A4-format, 1,5 linjeafstand og marginer på 3,5 cm top, 2,5 cm venstre og 2,0 cm højre/bund. Den institutionelle skabelon har fortsat forrang.
- De resterende uddannelsesafhængige spørgsmål om eksamensår, omfangsberegning, AI-bilag og forskningsetik er samlet i én kort forespørgsel til vejleder med en tabel til registrering og efterfølgende indarbejdelse af svarene.

