# Autentificeringsgrundlag

## Formål og afgrænsning

ProductSync skal bruge personlige konti, så godkendelser og synkroniseringer kan spores til den medarbejder, der udførte dem. Første trin etablerer kun datamodel og kryptografiske byggesten. Det opretter ingen standardbruger og monterer endnu ingen login-endpoints.

## Brugere og roller

Tabellen `users` gemmer en normaliseret e-mailadresse, et password-hash, aktiv-status og én af to roller:

- `admin`: må senere administrere brugere og udføre systemkritiske handlinger.
- `operator`: må arbejde med de almindelige import- og kontrolflows.

E-mailadresser trimmes og gemmes med små bogstaver. Adgangskoder gemmes aldrig direkte. De afledes med Nodes `scrypt`, en tilfældig salt og faste, versionskontrollerede parametre.

## Sessioner

Efter et senere succesfuldt login skal browseren modtage et tilfældigt, uigennemsigtigt sessionstoken. Kun tokenets SHA-256-hash gemmes i `user_sessions`. Hvis databasen lækkes, indeholder den derfor ikke et token, som direkte kan bruges som en aktiv browsersession.

Sessioncookien er planlagt med disse egenskaber:

- `HttpOnly`, så frontend-JavaScript ikke kan læse tokenet.
- `SameSite=Strict`, så cookien ikke normalt sendes fra andre websites.
- `Secure` i HTTPS-miljøer.
- fælles sti `/` og en afgrænset levetid på otte timer.

En session kan udløbe eller tilbagekaldes. De rå tokens må aldrig logges eller gemmes i auditdata.

## Ingen automatisk administrator

Migrationen opretter kun tabeller. Den opretter ikke en kendt standardkonto eller adgangskode. Den første administrator skal oprettes gennem et senere eksplicit lokalt bootstrap-trin, der kræver brugerens bevidste handling og ikke committer credentials.

## Relation til eksisterende auditdata

Eksisterende plan- og kørselsrækker indeholder lokale diagnose-id'er som brugerreferencer. Der tilføjes derfor endnu ikke fremmednøgler fra disse historiske kolonner til `users`. Relationerne kan strammes, når lokale testdata er migreret eller klassificeret, uden at ødelægge det eksisterende auditspor.

## Næste trin

1. Migrér tabellerne og generér Kysely-typer.
2. Implementér repositories til brugere og sessioner.
3. Tilføj et eksplicit bootstrap-flow til den første administrator.
4. Implementér login, logout og sessionvaliderende middleware.
5. Montér først den beskyttede synkroniseringsrouter, når middleware leverer en servervalideret actor.
