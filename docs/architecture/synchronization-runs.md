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

Repositorylaget gemmer nu en forberedt kørsel og alle dens handlinger i én transaktion. Det indlæser udelukkende den validerede plan og godkendelse fra databasen; en klientkopi kan derfor ikke bruges som skrivegrundlag. Gentagelse med samme run-id og identisk indhold er idempotent, mens andet indhold afvises. En retry får et nyt run-id og skal referere til en eksisterende kørsel af samme plan.

Statusovergange, udførelse af handlinger og adapterkald implementeres separat. Repositorylaget udfører ingen PrestaShop-skrivning.

## Lokal verifikation

Migration `002_sync_runs` er gennemført mod den lokale MySQL-database. Kysely-codegen introspekterede derefter fire domænetabeller og genererede typer til `sync_runs` og `sync_run_actions` sammen med plan- og godkendelsestabellerne. Build, lint og den fulde unit-testsuite bestod.

Den lokale kommando `npm.cmd run db:sync-runs-check -w @productsync/api` opretter midlertidigt en godkendt plan, en original kørsel og en retry. Den kontrollerer genindlæsning, idempotens og konfliktbeskyttelse og sletter derefter præcis sine egne diagnoseposter.

Kontrollen er gennemført mod den lokale MySQL-database: original og retry blev genindlæst korrekt, gentagelsen var idempotent, og der blev ikke skrevet til PrestaShop. Den fulde API-testsuite bestod samtidig med 34 testfiler og 194 tests.
