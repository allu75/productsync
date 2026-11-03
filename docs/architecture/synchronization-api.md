# HTTP-API til ændringsplaner og synkroniseringskørsler

## Formål

API-grænsen gør den eksisterende domæne- og repositorylogik tilgængelig for den senere Vue-klient uden at lade klienten levere brugeridentitet, godkendt planindhold eller en frit valgt slutstatus.

## Endpoints

Alle endpoints kræver en autentificeret serverkontekst:

- `GET /api/change-plans/:planId` returnerer en gemt og runtime-valideret ændringsplan.
- `GET /api/sync-runs/:runId` returnerer kørselsstatus og resultatoptælling.
- `POST /api/sync-runs/:runId/execute` kræver administratorrollen samt den strikte body `{ "confirm": true }` og starter den afgrænsede beskrivelsesorkestrering.

En operatør kan læse plan og resultat, men kan ikke udføre kørslen. Bruger-id i body eller en vilkårlig HTTP-header anvendes ikke som identitet. Udførelsen modtager kun bruger-id fra autentificeringsmiddleware og kontrollerer, at det stemmer med kørslens serverlagrede initiativtager.

## Fejlgrænse

Validerings-, adgangs- og ikke-fundet-fejl returnerer stabile koder. Ukendte serverfejl returnerer kun `INTERNAL_SERVER_ERROR`; interne fejltekster eller credentials sendes ikke til klienten.

## Serverbinding og afgrænsning

Routeren er afhængighedsinjiceret og kan testes med simulerede repositories. Produktionsserveren binder den til de eksisterende MySQL-repositories, den afgrænsede beskrivelsesorkestrering og PrestaShop-forbindelsen. Sessionmiddleware kører før routeren, så klientleverede headers eller request-data aldrig vælges som actor-identitet.

Den lokale HTTP-diagnose er read-only: den kontrollerer afvisning uden session samt autentificeret læsning af en gemt ændringsplan og kørselsstatus. Den kalder ikke udførelses-endpointet og skriver derfor ikke til PrestaShop.

Diagnosen er gennemført mod den startede API-server med den lokale administratorkonto og rigtige MySQL-data. Både plan og kørselsstatus blev genlæst korrekt gennem sessionbeskyttelsen, mens requesten uden session blev afvist.

Efter serverbindingen bestod hele API-testsuiten fortsat med 49 testfiler og 278 tests.
