# Bilagsoversigt til bachelorrapporten

## Formål

Bilagene skal understøtte rapportens argumentation med sporbar evidens. De skal ikke gentage hele rapporten eller fungere som en ukritisk eksport af repositoryet.

Den endelige rapport bør henvise til bilag med faste betegnelser, eksempelvis **Bilag A**, og til konkrete afsnit eller tabeller, når det er muligt. Filstierne nedenfor er de autoritative kilder frem til den endelige PDF-samling.

## Udvalgte bilag

| Bilag | Titel | Autoritativ kilde | Dokumenterer |
|---|---|---|---|
| A | Kravspecifikation og acceptkriterier | `REQUIREMENTS.md` | Problem, aktører, funktionelle krav, forretningsregler og succeskriterier bag evalueringen. |
| B | Arkitektur og sikker synkronisering | `docs/architecture/change-plan.md`, `docs/architecture/synchronization-runs.md`, `docs/architecture/authentication.md`, `docs/report/figure-plan.md` | Opdeling mellem plan, godkendelse og udførelse; kørselsstatus, genforsøg, roller, sessioner og rapportens forenklede diagramgrundlag. |
| C | Teststrategi og evalueringsmatrix | `docs/testing/test-strategy.md`, `docs/testing/test-evaluation-matrix.md` | Risikobaseret testtilgang, tekniske scenarier, UX-opgaver og sporbarhed til krav. |
| D | Afsluttende brugertest | `docs/testing/final-usability-test.md`, `docs/report/screenshot-plan.md` samt eventuel godkendt etikblanket og samtykkedokumentation | Moderatorguide, procedure, observationer, iterationer, resultater, begrænsningen til én deltager, anonymiseret visuel dokumentation og forskningsetisk grundlag. En manglende forhåndsgodkendelse må ikke efterkonstrueres, men skal afklares med vejleder. |
| E | Samlet MVP-evaluering | `docs/testing/mvp-evaluation.md` | Samlet vurdering af pålidelighed, databeskyttelse og konflikthåndtering med både resultater og begrænsninger. |
| F | Reproducerbar installation, demo og versionsbinding | `docs/setup/installation-and-demo.md`, `docs/report/submission-version-record.md` | Forudsætninger, to adskilte databaser, konfiguration, opstart, kontrolpunkter, skrivefrit demonstrationsforløb og binding til afleveringsversionen. |
| G | Kataloganalyse og anonymiserede eksempeldata | `docs/research/centrano-catalog-analysis.md`, `samples/csv/alternate-supplier.csv`, `samples/xml/centrano-sanitized.xml` | Det målte kataloggrundlag og afprøvning af den fælles importmodel med strukturelt forskellige CSV- og XML-kilder. |
| H | AI-anvendelse, prompts, fulde svar og væsentlige beslutninger | Eksporteret samtaledokumentation samt relevante poster fra `AI-LOG.md` og `DECISIONS.md` | Hvilke dele der er AI-genererede, samtlige afleveringsrelevante prompts og fulde AI-svar samt hvilke beslutninger brugeren har vurderet og godkendt. Det endelige format skal afklares med IBA. |

## Teknisk evidens, som citeres uden fuld kodeudskrift

Rapporten kan henvise til repository og commit for den fulde implementering. Følgende filer er særligt relevante som verificerbar teknisk evidens, men bør normalt ikke indsættes som lange kodebilag:

| Emne | Primære testfiler og kontroller |
|---|---|
| Samlet godkendt udførelse | `apps/api/src/integration/approved-multi-action-run.test.ts` |
| Delvis fejl og selektivt genforsøg | `apps/api/src/integration/synchronization-partial-failure.test.ts`, `apps/api/src/db/sync-run-repository-check.ts` |
| Feltbeskyttelse | `apps/api/src/integration/field-protection-plan.test.ts` |
| Friskhed før skrivning | `apps/api/src/integration/stale-destination-run.test.ts` |
| Credential-grænser | `apps/api/src/integration/credential-boundaries.test.ts` |
| Kapacitet på 7.500 poster | `apps/api/src/integration/import-capacity.test.ts` |
| Sammenhængende auditspor | `apps/api/src/db/audit-chain-check.ts` |
| Kritiske browserflows | `tests/e2e/smoke.spec.ts` |

De senest dokumenterede samlede resultater er:

- API: 71 testfiler og 367 tests,
- web: 9 testfiler og 42 tests,
- contracts: 2 testfiler og 2 tests,
- browser: 4 Playwright-tests,
- efterfølgende grøn CI/Actions.

Ved aflevering skal rapporten eller bilagsforsiden angive den afleverede Git-commit eller release-tag, så resultaterne kan knyttes til en entydig version.

## Materiale, der ikke bør medtages ukritisk

- `.env`-filer, passwords, cookies og PrestaShop API-nøgler må aldrig indgå.
- `AI-LOG.md`, `DECISIONS.md` og `TASKS.md` kan ikke erstatte studieordningens krav om prompts og fulde AI-svar. Interne projektlogs bør kun medtages i det omfang, de er relevante, persondatakontrollerede og nødvendige for at forklare AI-anvendelsen.
- Hele kildekoden bør afleveres som repository eller særskilt kodearkiv frem for som hundredvis af sider i rapportens bilag.
- Midlertidige lokale testfiler, rå serverlogs og skærmbilleder med personlige oplysninger skal ikke vedlægges.
- Testantal må ikke stå alene som kvalitetsargument; bilag C og E forklarer, hvilke risici testene dækker.

## Klargøring før endelig aflevering

1. Eksportér bilag A–H til det format, uddannelsen kræver, uden at ændre indholdets betydning.
2. Brug samme bilagsbogstaver i rapportens tekst, indholdsfortegnelse og filnavne.
3. Angiv den afleverede Git-commit eller release-tag og dato for den sidste samlede testkørsel.
4. Kontrollér alle interne henvisninger efter PDF-eksport.
5. Gennemgå de endelige filer for credentials, personoplysninger og lokale absolutte filstier.
6. Åbn den samlede aflevering på en anden computer eller i et rent miljø, og følg bilag F frem til en fungerende lokal opstart.
7. Kontrollér, at alle bilag er nummererede, har fortløbende sidenumre og faktisk omtales i rapportteksten.

