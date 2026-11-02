# Synkroniseringskørsler og handlingsresultater

## Formål

En synkroniseringskørsel forbinder en gemt ændringsplan og dens godkendelse med de konkrete handlinger, der senere skal udføres. Første trin definerer kontrakten og databasestrukturen, men udfører ingen PrestaShop-skrivning.

## Kørsel

`sync_runs` gemmer:

- kørslens id,
- plan, godkendelse og planfingeraftryk,
- brugeren der startede kørslen,
- valgfri reference til en tidligere kørsel ved genforsøg,
- status samt forberedt-, start- og sluttidspunkt.

En kørsel starter som `prepared`. Senere mulige tilstande er `running`, `completed`, `partially-failed` og `failed`.

## Handlinger

`sync_run_actions` indeholder én post pr. godkendt feltændring eller produktoprettelse. Hver handling gemmer:

- stabilt id og rækkefølge i kørslen,
- handlingstype og status,
- kandidat og kildevarianter,
- eventuel PrestaShop-destination og feltnavn,
- et uforanderligt snapshot af planhandlingen,
- eventuel klassificeret fejl og tidsstempler.

En handling starter som `pending` og kan senere blive `succeeded`, `blocked` eller `failed`. Den unikke kombination af kørsel og handlingsindeks forhindrer dubletter i samme kørsel.

## Forberedelse

`prepareSyncRun` kontrollerer planens godkendelsesfingeraftryk og danner handlingerne deterministisk: feltændringer først og produktoprettelser derefter. Konteksten med kørsel, bruger, tidspunkt og eventuel retry-relation leveres af backenden. En tom plan kan ikke blive til en kørsel.

## Afgrænsning

Migrationen og domænekontrakten gemmer eller udfører endnu ikke kørslen. Repositorylaget skal i næste trin indlæse den gemte plan og godkendelse, oprette kørsel og handlinger transaktionelt og sikre idempotens. Statusovergange og adapterudførelse implementeres separat.

## Lokal verifikation

Migration `002_sync_runs` er gennemført mod den lokale MySQL-database. Kysely-codegen introspekterede derefter fire domænetabeller og genererede typer til `sync_runs` og `sync_run_actions` sammen med plan- og godkendelsestabellerne. Build, lint og den fulde unit-testsuite bestod.
