# Lagring af ændringsplaner og godkendelser

## Formål

En godkendelse skal kunne knyttes til præcis den ændringsplan, medarbejderen gennemgik. Migrationen `001_change_plans.ts` opretter derfor separate tabeller til planer og godkendelser.

## `change_plans`

Tabellen gemmer:

- planens id og importkørslens id,
- planens tilstand,
- oprettelsestidspunkt,
- et SHA-256-indholdsfingeraftryk,
- hele planens JSON-dokument.

Tilstanden begrænses i databasen til `blocked` eller `ready-for-approval`. Fingeraftrykket valideres strukturelt som 64 små hex-tegn.

## `change_plan_approvals`

Tabellen gemmer:

- godkendelsens id og planens id,
- den ansvarlige brugers id,
- godkendelsestidspunkt og valgfri note,
- planens godkendte fingeraftryk,
- det godkendte planøjebliksbillede som JSON.

Der kan højst være én godkendelse pr. plan. Fremmednøglen forhindrer, at en godkendt plan slettes, mens godkendelsen findes.

## Bevidst afgrænsning

Tabeller til brugere og importkørsler er endnu ikke oprettet. `actor_user_id` og `import_run_id` gemmes derfor som obligatoriske identifikatorer uden fremmednøgler. Relationerne skal tilføjes, når de tilhørende domænetabeller etableres.

## Repositoryregler

`apps/api/src/db/change-plan-repository.ts` validerer alle dokumenter ved både skrivning og genindlæsning.

- En plan får beregnet sit indholdsfingeraftryk på serveren.
- Gentagen lagring af samme plan-id og samme indhold er idempotent.
- Samme plan-id med ændret indhold afvises som en konflikt.
- Plan og godkendelse kan gemmes i én databasetransaktion.
- Godkendelsen skal passe til både den indsendte og den allerede gemte planversion.
- Højst én godkendelse accepteres pr. plan; en identisk gentagelse er idempotent.
- JSON-dokument, indeksfelter og fingeraftryk krydstjekkes ved genindlæsning. Ugyldige eller manipulerede poster afvises.

Den lokale `db:plans-check`-kontrol opretter entydige diagnose-id'er, gemmer og genindlæser plan og godkendelse, kontrollerer idempotens samt afvisning af ændret indhold og fjerner derefter præcis sine egne poster.

Kontrollen er gennemført mod den lokale MySQL-database: plan og godkendelse blev gemt og genindlæst, en identisk gentagelse blev accepteret idempotent, og samme plan-id med ændret indhold blev afvist. `finally`-oprydningen fjernede diagnoseposterne.

API-ruter, bruger-session og oprettelse af en egentlig synkroniseringskørsel er fortsat ikke implementeret.

## Lokal verifikation

Migration `001_change_plans` er gennemført mod projektets lokale MySQL-database. Efter migrationen introspekterede Kysely-codegen præcis tabellerne `change_plans` og `change_plan_approvals` og genererede de tilsvarende TypeScript-typer i `apps/api/src/db/generated.ts`.

På Windows med Node 24 leverer migrationsproviderens brugerdefinerede importfunktion en `file://`-URL. Codegen-konfigurationen er selvstændig, fordi `kysely-codegen` indlæser TypeScript-konfigurationen gennem en midlertidig CommonJS-fil, hvor projektets `.js`-import til en TypeScript-kildefil ikke kunne opløses.
