# HTTP-API til ændringsplaner og synkroniseringskørsler

## Formål

API-grænsen gør den eksisterende domæne- og repositorylogik tilgængelig for den senere Vue-klient uden at lade klienten levere brugeridentitet, godkendt planindhold eller en frit valgt slutstatus.

## Endpoints

Alle endpoints kræver en autentificeret serverkontekst:

- `GET /api/change-plans/:planId` returnerer en gemt og runtime-valideret ændringsplan.
- `POST /api/change-plans/:planId/prepare` kræver den strikte body `{ "confirm": true, "requestId": "<uuid>" }` og opretter idempotent en kørsel med status `prepared` for godkendelsens ejer.
- `GET /api/sync-runs/:runId` returnerer kørselsstatus og resultatoptælling.
- `POST /api/sync-runs/:runId/retry` kræver den strikte body `{ "confirm": true, "requestId": "<uuid>" }` og opretter en ny forberedt kørsel med kun den afsluttede kildes `failed` eller `blocked` handlinger.
- `POST /api/sync-runs/:runId/execute` kræver, at den autentificerede bruger ejer den forberedte kørsel, samt den strikte body `{ "confirm": true }`. Endpointet starter den understøttede orkestrering uden at acceptere en brugeridentitet fra klienten.

En operatør kan læse sine planer og resultater og udføre sin egen forberedte kørsel. Bruger-id i body eller en vilkårlig HTTP-header anvendes ikke som identitet. Udførelsen modtager kun bruger-id fra autentificeringsmiddleware og kontrollerer, at det stemmer med kørslens serverlagrede initiativtager.

Forberedelses-endpointet udleder ligeledes brugeridentiteten fra sessionen og skjuler planer, som ikke tilhører den aktuelle bruger. Request-id'et bliver kørslens stabile id, så samme bekræftelse kan gentages sikkert. Endpointet starter ikke kørslen og foretager ingen PrestaShop-skrivning.

Vue-klienten holder forberedelse og udførelse adskilt. Efter en skrivefri forberedelse får planens ejer handlingen **Start synkronisering**. Den åbner endnu en bekræftelse, som udtrykkeligt oplyser, at godkendte ændringer nu udføres mod PrestaShop. Resultatet vises som antal gennemførte og ikke-gennemførte handlinger. En bruger kan ikke starte en anden brugers kørsel ved at kende dens id.

En afsluttet `failed` eller `partially-failed` kørsel med ikke-gennemførte handlinger tilbyder **Forbered sikkert genforsøg**. Første bekræftelse opretter kun en ny sammenkædet kørsel og forklarer, at succesfulde handlinger ikke gentages. Den nye kørsel skal derefter startes med den samme særskilte udførelsesbekræftelse som andre kørsler.

## Fejlgrænse

Validerings-, adgangs- og ikke-fundet-fejl returnerer stabile koder. Ukendte serverfejl returnerer kun `INTERNAL_SERVER_ERROR`; interne fejltekster eller credentials sendes ikke til klienten.

## Serverbinding og afgrænsning

Routeren er afhængighedsinjiceret og kan testes med simulerede repositories. Produktionsserveren binder den til de eksisterende MySQL-repositories, den afgrænsede beskrivelsesorkestrering og PrestaShop-forbindelsen. Sessionmiddleware kører før routeren, så klientleverede headers eller request-data aldrig vælges som actor-identitet.

Udførelses-endpointet er bevidst smallere end ændringsplanens samlede model. Det anvender den eksisterende, friskhedskontrollerede beskrivelsesexecutor og accepterer ikke vilkårlige skriveinstruktioner fra browseren. Planer med endnu ikke understøttede handlingstyper skal derfor afvises sikkert, indtil deres egne afgrænsede executors er implementeret.

Den lokale HTTP-diagnose er read-only: den kontrollerer afvisning uden session samt autentificeret læsning af en gemt ændringsplan og kørselsstatus. Den kalder ikke udførelses-endpointet og skriver derfor ikke til PrestaShop.

Diagnosen er gennemført mod den startede API-server med den lokale administratorkonto og rigtige MySQL-data. Både plan og kørselsstatus blev genlæst korrekt gennem sessionbeskyttelsen, mens requesten uden session blev afvist.

Efter serverbindingen bestod hele API-testsuiten fortsat med 49 testfiler og 278 tests.
