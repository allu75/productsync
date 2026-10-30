# ProductSync

## Formål

ProductSync er et selvstændigt, webbaseret integrationssystem, der skal gøre det muligt at importere leverandørdata, matche dem med produkter i PrestaShop og gennemføre kontrollerede synkroniseringer uden utilsigtet at overskrive eksisterende produktdata.

Projektet er et bachelorprojekt. Løsningen skal derfor både være et fungerende produkt og danne grundlag for at undersøge, begrunde og evaluere centrale design- og udviklingsvalg.

## Godkendt problemformulering

> Hvordan kan en webbaseret integrationsløsning designes og udvikles til at understøtte pålidelig synkronisering af leverandørdata med PrestaShop, samtidig med at eksisterende produktdata beskyttes, og brugeren understøttes i at identificere og håndtere datakonflikter?

## Produktvision

Brugeren skal kunne:

1. oprette en leverandør og en importkonfiguration,
2. indlæse produktdata fra CSV eller XML,
3. mappe leverandørens felter til et fælles internt produktformat,
4. matche importerede produkter med eksisterende produkter i PrestaShop,
5. gennemgå ændringer og konflikter før synkronisering,
6. vælge, hvilke data der må opdateres,
7. gennemføre synkroniseringen og efterfølgende se resultat og fejl.

## Aftalt afgrænsning

### Indgår i projektet

- En selvstændig webapplikation med tydelig og brugervenlig UI/UX.
- En generisk integrationsmotor, som ikke er bundet direkte til ét filformat eller én webshop.
- Import af CSV og XML.
- Et internt, normaliseret produktformat.
- En PrestaShop-adapter som første konkrete webshopintegration.
- Produktmatch mellem leverandørdata og eksisterende produkter.
- Identifikation og håndtering af datakonflikter.
- Beskyttelse af eksisterende produktdata gennem eksplicitte regler, forhåndsvisning og kontrollerede opdateringer.
- Logning og sporbarhed for imports og synkroniseringer.

### Indgår ikke som udgangspunkt

- En fuld PIM- eller ERP-løsning.
- Understøttelse af flere webshopplatforme i den første version.
- Automatisk overskrivning af alle produktfelter uden brugerens kontrol.
- En komplet produktionsklar SaaS-platform med betaling, organisationer og avanceret rettighedsstyring.
- At Codex eller ChatGPT genererer hele applikationen. Brugeren skriver selv koden og bruger AI til sparring, afgrænsede kodeforslag, review, testidéer og dokumentation.

## Foreslået systemopdeling

- **Import**: læser CSV/XML og rapporterer format- og valideringsfejl.
- **Normalisering**: omsætter kildedata til et fælles produktformat.
- **Mapping**: forbinder leverandørfelter med interne felter.
- **Matching**: finder det sandsynlige eksisterende produkt ud fra valgte identifikatorer og regler.
- **Konflikter**: sammenligner værdier, klassificerer uoverensstemmelser og registrerer brugerens valg.
- **Synkronisering**: planlægger og udfører godkendte ændringer på en kontrolleret måde.
- **Adaptere**: isolerer platformspecifik kommunikation; PrestaShop er første adapter.
- **Web-UI**: guider brugeren gennem opsætning, import, review, konfliktløsning og resultat.
- **Logning**: gemmer hændelser og resultater, så en kørsel kan forklares og fejlsøges.

Dette er en foreløbig logisk opdeling, ikke en beslutning om konkrete frameworks, processer eller deployment.

## Valgt teknisk grundlag

- **Sprog:** TypeScript på både frontend og backend.
- **Backend:** Node.js med Express.
- **Frontend:** Vue.js med Vite som udviklings- og buildværktøj.
- **Database:** MySQL.
- **Dataadgang:** Kysely med MySQL-driveren `mysql2`.
- **Skemastyring:** Versionsstyrede Kysely-migrationer; databasetyper genereres fra det migrerede MySQL-skema.
- **Test:** Vitest til enheds-, komponent- og integrationstests; Playwright til kritiske end-to-end-brugerflows.
- **Repository og pakker:** Ét repository organiseret med npm workspaces.
- **API-validering:** Zod 4-schemaer i `packages/contracts`, med TypeScript-typer udledt fra schemaerne.
- **Versionsstyring og repository:** Git og GitHub.

Valget bygger på brugerens erfaring fra uddannelsen og gør det muligt at arbejde med samme sprog på tværs af løsningen. MySQL passer til de relationelle data omkring leverandører, importer, produkter, match, konflikter og synkroniseringshistorik. Kysely giver typesikre forespørgsler, men holder SQL-begreberne synlige. Testværktøjer, deployment og den præcise projektopsætning vælges særskilt, så hvert valg kan begrundes uden at gøre stakken unødigt omfattende.

## Kvalitetsmål

- Eksisterende data ændres kun efter tydelige, dokumenterede regler.
- Brugeren kan se forskellen mellem kilde- og destinationsdata før en ændring.
- Fejl i enkelte produkter må ikke gøre en hel import uforståelig.
- Samme input og konfiguration skal give et forudsigeligt resultat.
- Platformsafhængig kode holdes adskilt fra den generiske motor.
- Centrale handlinger skal være sporbare.
- UI'et skal forklare konsekvenser og støtte brugerens beslutninger frem for blot at vise rå data.

## Minimum viable bachelor-version

Den første sammenhængende version bør demonstrere ét komplet forløb:

1. Importér en realistisk CSV- eller XML-fil.
2. Normalisér og validér produkterne.
3. Hent relevante produkter fra en PrestaShop-testinstallation.
4. Match produkterne efter en dokumenteret strategi.
5. Vis nye værdier, eksisterende værdier og konflikter i UI'et.
6. Lad brugeren godkende eller afvise ændringer.
7. Send de godkendte ændringer gennem PrestaShop-adapteren.
8. Vis og gem resultatet af kørslen.

## Arbejdsform

- Brugeren ejer arkitektur, implementering og faglige valg.
- Codex og ChatGPT bruges som sparringspartnere, ikke som erstatning for læring eller selvstændigt udviklingsarbejde.
- AI-genereret kode skal forstås, vurderes, tilpasses og testes af brugeren før den accepteres.
- Større beslutninger registreres i `DECISIONS.md`.
- Arbejdet prioriteres og følges i `TASKS.md`.
- Væsentlig AI-assistance registreres kort i `AI-LOG.md`.

## Projektstruktur

```text
ProductSync/
├── package.json               Privat workspace-rod og fælles scripts
├── package-lock.json          Én versionslåst afhængighedsgraf
├── PROJECT.md                 Projektets retning, scope og kvalitetsmål
├── DECISIONS.md               Beslutningslog
├── TASKS.md                   Opgaver, milepæle og deadlines
├── AI-LOG.md                  Sporbarhed for væsentlig AI-assistance
├── REQUIREMENTS.md            Krav, aktører, flows og acceptkriterier
├── docs/
│   ├── architecture/          Diagrammer, datamodel og arkitekturnoter
│   ├── research/              Empiri, metode, kilder og undersøgelsesnoter
│   └── ux/                    Brugerflows, wireframes og evaluering
├── samples/
│   ├── csv/                   Anonymiserede eksempeldata
│   └── xml/
├── apps/
│   ├── api/                   Express-backend som modulær monolit
│   │   ├── src/modules/       Leverandører, import, match, konflikter og sync
│   │   ├── src/adapters/      Eksterne integrationer, herunder PrestaShop
│   │   ├── src/database/      Kysely, MySQL-forbindelse og databasekode
│   │   └── tests/
│   └── web/                   Vue-frontend organiseret efter brugerfunktioner
│       ├── src/features/      Import, match, konflikter og synkronisering
│       ├── src/components/    Genbrugelige UI-komponenter
│       └── tests/
├── packages/
│   └── contracts/             Delte API-kontrakter og valideringsregler
├── database/
│   ├── migrations/            Versionsstyrede databaseskemaændringer
│   └── seeds/                 Kontrollerede udviklings- og testdata
└── tests/
    └── fixtures/              Stabile testdata på tværs af applikationerne
```

Mapperne er ansvarszoner. Backendmodulerne organiseres efter forretningsområder frem for kun tekniske lag. Den præcise interne struktur udvikles gradvist, når det første vertikale flow implementeres.

`apps/web`, `apps/api` og `packages/contracts` bliver selvstændige npm workspaces med hver sin `package.json`. Afhængigheder placeres i det workspace, der faktisk anvender dem; roden bruges primært til fælles kommandoer og udviklingsværktøjer. Repositoryet anvender én `package-lock.json`.

`packages/contracts` indeholder kun de request-, response- og fejlformater, der krydser REST-API'et. Vue kan bruge schemaerne til formularfeedback, mens Express altid validerer indgående data ved API-grænsen. Kysely-typer, databasemodeller, leverandørformater, PrestaShop-svar og interne domæneregler deles ikke med frontenden gennem denne pakke.

## Åbne spørgsmål

- Hvilket konkret codegen-værktøj skal anvendes til Kyselys `Database`-interface, og skal den genererede fil committes?
- Hvilke API-kontrakter og valideringsregler har reel værdi af at blive delt mellem frontend og backend?
- Skal webapplikationen være en samlet applikation eller have separat frontend og API?
- Hvordan skal PrestaShop-testmiljøet etableres, og hvilken API-version skal anvendes?
- Hvilke produktfelter er med i bachelorprojektets første version?
- Hvilke identifikatorer skal bruges til sikkert match: reference/SKU, EAN, leverandør-ID eller en prioriteret kombination?
- Hvordan klassificeres en konflikt, og hvilke konflikter kræver altid manuel behandling?
- Hvilke felter må aldrig overskrives uden eksplicit godkendelse?
- Skal en gennemført synkronisering kunne rulles tilbage, eller er audit-log og manuel genopretning tilstrækkeligt i projektets scope?
- Hvilke brugere skal UX-evalueringen udføres med, og hvordan måles resultatet?
- Hvilke konkrete afleverings-, vejlednings- og demonstrationsdatoer gælder?

## Dokumentstatus

Oprettet 29. oktober 2026. Dokumentet er et levende projektgrundlag og opdateres, når åbne spørgsmål bliver til begrundede beslutninger.
