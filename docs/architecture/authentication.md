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

## Repository- og bootstrap-grænse

Brugerrepositoryet validerer databasefelterne ved både skrivning og læsning, normaliserer e-mailadressen og afviser dubletter. Sessionsrepositoryet:

- opretter en otte timers session og returnerer det rå token præcis én gang,
- slår sessionen op via tokenets hash,
- accepterer kun en aktiv bruger samt en ikke-udløbet og ikke-tilbagekaldt session,
- kan tilbagekalde sessionen uden at gemme eller returnere tokenet igen.

Den første administrator oprettes med den lokale kommando `auth:bootstrap-admin`. E-mailen gives eksplicit, og adgangskoden indtastes skjult to gange. Kommandoen stopper, hvis brugertabellen ikke er tom. Dermed kan den ikke bruges til at overskrive en konto eller indsætte en skjult ekstra administrator efter den første opsætning.

## Login, cookie og middleware

Det afhængighedsinjicerede HTTP-lag definerer:

- `POST /api/auth/login` med e-mail og adgangskode,
- `GET /api/auth/session` til den aktuelle, servervaliderede bruger,
- `POST /api/auth/logout`, som tilbagekalder sessionen og rydder cookien.

Ukendt e-mail, forkert adgangskode, deaktiveret bruger og andre ugyldige credentials giver samme offentlige fejl. Ved en ukendt bruger udføres passwordafledningen mod et fast dummy-hash, så denne kodevej ikke springer den dyre kontrol over.

Middleware læser kun det uigennemsigtige token fra den navngivne cookie, slår tokenets hash op gennem sessionsrepositoryet og sætter derefter actor-konteksten. Bruger-id eller rolle fra body og vilkårlige headers ignoreres. En manglende eller ugyldig session efterlader requesten uden actor, så beskyttede routes svarer med `401`.

Routeren monteres nu gennem `createApp`, og serverens composition root binder den til den lokale MySQL-database. Den lokale live-login-kontrol har verificeret credentials, session og logout mod MySQL. `AUTH_COOKIE_SECURE` er obligatorisk og accepterer kun den eksplicitte tekst `true` eller `false`; lokal HTTP bruger `false`, mens HTTPS kræver `true`.

Serveren lukker databasepoolen ved `SIGINT` og `SIGTERM`. Synkroniseringsrouteren er fortsat ikke monteret, så dette trin eksponerer kun health check og autentificeringsruterne.

Den lokale HTTP-diagnose er gennemført mod den startede API-server. Den verificerede login, sessionsopslag, logout og afvisning af den tilbagekaldte cookie uden at vise credentials eller token. Udviklingsscriptet indlæser eksplicit `apps/api/.env`.

## Minimal brugeradministration

Den monterede administratorgrænse definerer:

- `GET /api/admin/users`, som kun returnerer ufølsomme kontofelter,
- `POST /api/admin/users`, som opretter en personlig konto med rollen `admin` eller `operator`,
- `PATCH /api/admin/users/:userId/status` med den strikte kommando `{ "active": false }`.

Alle tre routes kræver en aktiv administratorsession. Oprettelse hasher adgangskoden før persistens, og hverken adgangskode eller hash indgår i svaret. En administrator må ikke deaktivere sin egen konto. Deaktivering ændrer kontoen, tilbagekalder alle dens aktive sessioner og skriver auditposten i samme transaktion.

Tabellen `user_admin_events` bevarer actor, målbruger, handling, resultat, tidspunkt samt målbrugerens e-mail og rolle på handlingstidspunktet. Den opbevarer ingen adgangskoder, hashes eller sessionstokens. Oprettelse og deaktivering registreres som separate, uforanderlige hændelser.

## Næste trin

Den første lokale administrator er oprettet. Databasekontrollen har verificeret oprettelse af en midlertidig medarbejder, session, deaktivering, sessionstilbagekaldelse og begge auditposter. HTTP-kontrollen har derefter verificeret oprettelse, listevisning, rollebeskyttelse, deaktivering og afvisning af den tilbagekaldte session gennem de monterede routes.

Den beskyttede synkroniseringsrouter er nu monteret gennem samme middleware. Plan- og kørselslæsning kræver en aktiv session; udførelse kræver desuden administratorrollen og en eksplicit bekræftelse. Brugeridentiteten kommer alene fra den servervaliderede session.
