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

## Afgrænsning

Routeren er afhængighedsinjiceret og kan testes med simulerede repositories. Den er endnu ikke monteret med produktionsafhængigheder i `server.ts`, fordi det personlige login- og sessionslag ikke er implementeret. Produktionsserveren må ikke aktivere skrive-endpointet ved at stole på klientleverede headers eller request-data.

API-kontrakten er verificeret sammen med resten af backenden: 39 testfiler og 230 tests bestod.
