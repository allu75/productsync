# Reproducerbare procedurer for den tekniske testmatrix

## Formål

Dette dokument er kørselsindekset for T-01–T-22 i `test-evaluation-matrix.md`. Matrixen forklarer risiko, forventning og status; dette indeks angiver de autoritative fixtures, tests og manuelle kontroller, som kan gentage evidensen.

Kommandoerne køres fra repositoryets rod på Node.js 24. Ingen kommando må vise credentials. Databasekontroller kræver lokal `.env`, migreret ProductSync-database og de containere, der er beskrevet i `docs/setup/installation-and-demo.md`.

## Fælles kvalitetsporte

```powershell
npm.cmd run typecheck
npm.cmd test
npm.cmd run test:e2e
```

De fulde porte bruges før release eller samlet regression. En enkelt målrettet test kan bruges under udvikling, men erstatter ikke den efterfølgende samlede kørsel.

## Scenarieindeks

| ID | Autoritativ fixture eller test | Målrettet procedure | Bestået når |
|---|---|---|---|
| T-01 | `samples/csv/alternate-supplier.csv`, `csv-normalization.test.ts`, `csv-parser.test.ts` | `npm.cmd test --workspace @productsync/api -- src/integration/csv-normalization.test.ts src/importing/csv-parser.test.ts` | Begge CSV-former parses, og to poster bliver ét normaliseret produkt med to varianter. |
| T-02 | `samples/xml/centrano-sanitized.xml`, `xml-normalization.test.ts`, `xml-parser.test.ts` | `npm.cmd test --workspace @productsync/api -- src/integration/xml-normalization.test.ts src/importing/xml-parser.test.ts` | Gentagne XML-poster, underfelter, manglende EAN og nulværdier bevares i den fælles model. |
| T-03 | `fixtures/invalid/malformed.csv`, `malformed.xml`, `invalid-source-fixtures.test.ts` | `npm.cmd test --workspace @productsync/api -- src/integration/invalid-source-fixtures.test.ts` | Begge filer giver den forventede forståelige `422`, og PrestaShop-kaldet er nul. |
| T-04 | `fixtures/mixed-records.csv`, `mixed-record-import.test.ts` | `npm.cmd test --workspace @productsync/api -- src/integration/mixed-record-import.test.ts` | Den ugyldige post isoleres, og den uafhængige gyldige post fortsætter. |
| T-05 | CSV-fixturen samt `transformation-engine.test.ts` | `npm.cmd test --workspace @productsync/api -- src/integration/csv-normalization.test.ts src/importing/transformation-engine.test.ts` | Normalisering, enheder, status, rå værdi, proveniens og feltfejl stemmer med forventningen. |
| T-06 | `identifiers.test.ts` og CSV-/XML-integrationerne | `npm.cmd test --workspace @productsync/api -- src/matching/identifiers.test.ts` | EAN/SKU behandles som tekst og mister ikke indledende nuller. |
| T-07 | Profilen med det manglende `old_price` i `tests/e2e/smoke.spec.ts` | `npm.cmd run test:e2e` | Browseren viser feltets navn og åbner feltkontrollen; fraværet bliver ikke lydløst til en tom værdi. |
| T-08–T-10 | `variant-matcher.test.ts`, `synchronization-happy-path.test.ts` | `npm.cmd test --workspace @productsync/api -- src/matching/variant-matcher.test.ts src/integration/synchronization-happy-path.test.ts` | EAN prioriteres, SKU er fallback, og tvetydige/uafhængige varianter klassificeres korrekt. |
| T-11–T-13 | `field-protection-plan.test.ts` | `npm.cmd test --workspace @productsync/api -- src/integration/field-protection-plan.test.ts` | Beskyttede felter kan ikke vælges, manglende beskyttet værdi kræver aktivt valg, og udeladt valg skaber ingen opdatering. |
| T-14 | `stale-destination-run.test.ts` | `npm.cmd test --workspace @productsync/api -- src/integration/stale-destination-run.test.ts` | Nyere destinationsværdi giver `DESTINATION_VALUE_CHANGED` og nul PATCH-kald. |
| T-15 | `approved-multi-action-run.test.ts` | `npm.cmd test --workspace @productsync/api -- src/integration/approved-multi-action-run.test.ts` | Kun godkendte snapshots udføres én gang; ændret indhold afvises før adapterkald. |
| T-16 | `product-create-executor.test.ts`, `product-create-run-orchestrator.test.ts` | `npm.cmd test --workspace @productsync/api -- src/adapters/prestashop/product-create-executor.test.ts src/synchronization/product-create-run-orchestrator.test.ts` | En restriktiv kladde kan oprettes uden EAN, og resultat eller klassificeret fejl bevares. Den tidligere live-kontrol er supplerende evidens og skal ikke gentages ved almindelig regression. |
| T-17–T-18 | `synchronization-partial-failure.test.ts`, `sync-run-repository-check.ts` | Kør først `npm.cmd test --workspace @productsync/api -- src/integration/synchronization-partial-failure.test.ts`; med lokal testdatabase kan `npm.cmd run db:sync-runs-check --workspace @productsync/api` derefter verificere persistens. | En succes bevares ved en anden handlings fejl, og et nyt genforsøg indeholder kun `failed`/`blocked`. |
| T-19 | `import-capacity.test.ts`, deterministisk generator i testen | `npm.cmd test --workspace @productsync/api -- src/integration/import-capacity.test.ts` | 7.500 poster behandles uden datatab eller nedbrud, og tid samt maksimal RSS udskrives. |
| T-20 | `auth-http.test.ts`, `synchronization-routes.test.ts`, `user-administration-http.test.ts` | `npm.cmd test --workspace @productsync/api -- src/auth/auth-http.test.ts src/api/synchronization-routes.test.ts src/auth/user-administration-http.test.ts` | Manglende session og forkert rolle afvises ved backendgrænsen. |
| T-21 | `audit-chain-check.ts` | `npm.cmd run db:audit-chain-check --workspace @productsync/api -- --email <lokal-testbruger>` | Matchvalg, konfliktvalg, plan, godkendelse, handling og resultat genlæses med sammenhængende bruger, id'er og tider uden PrestaShop-skrivning. |
| T-22 | Ingen fixture, fordi CSV-eksport er en ikke-implementeret Should-funktion | Ingen kørsel i MVP'en. Hvis funktionen senere implementeres, skal fixture og procedure tilføjes før status kan ændres fra planlagt. | Ikke relevant for den afleverede MVP; må ikke rapporteres som bestået. |

## Live-kontroller

Live-skrivning mod PrestaShop indgår ikke i almindelig regression. De historiske, eksplicit bekræftede kontroller er allerede dokumenteret i `docs/research/prestashop-webservice.md` og `docs/testing/mvp-evaluation.md`. En ny live-kørsel kræver fortsat:

1. dedikeret lokal testinstallation og begrænset API-nøgle,
2. et identificerbart inaktivt testprodukt eller en restriktiv kladde,
3. grønt automatiseret testgrundlag,
4. eksplicit kommandoflag og efterverifikation,
5. skrivefri diagnose ved en uklar sluttilstand.

## Registrering

Ved den endelige regression registreres commit, dato, Node/npm-version og samlet resultat. For database- eller live-kontroller registreres også miljø- og PrestaShop-version. Rå tokens, passwords, API-nøgler og følsomme svar må aldrig kopieres til rapport eller log.
