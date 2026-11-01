# Kontrol af udviklingsmiljø

## Kontrol udført

- **Dato:** 2026-10-30
- **Miljø:** Windows
- **Formål:** Kontrollere forudsætningerne før ProductSync-repositoryet initialiseres.

## Resultat

| Værktøj | Fundet version | Status | Bemærkning |
|---|---:|---|---|
| Node.js | 24.22.2 | Opdateret | Den valgte Node 24 LTS-version er installeret og verificeret 2026-10-30 |
| npm | 11.17.0 | Fundet | Følger den installerede Node/npm-opsætning |
| Git | 2.47.1.windows.1 | Fundet | Globalt Git-navn og e-mail er konfigureret |
| VS Code | 1.142.0 | Fundet | Kommandolinjeværktøjet `code` er tilgængeligt |
| MySQL | 8.4.13 | Installeret | Tjenesten `MySQL84` kører automatisk; serveren lytter på 3306 og X Protocol på 33060 |
| WSL | 2 | Installeret | Ubuntu kører med WSL 2 |
| Docker | 29.9.2 | Installeret | Docker Desktop med WSL 2 blev verificeret med `hello-world` 2026-10-31 |
| Docker Compose | 5.6.1 | Installeret | Compose bruges til det isolerede PrestaShop-testmiljø |

## Foreløbig anbefaling

- Behold Node 24 som projektets hovedversion for at anvende en moden LTS-linje og minimere unødvendige versionsskift.
- Node 24.22.2 er installeret og kan anvendes ved initialisering af repositoryet.
- MySQL 8.4.13 LTS er installeret lokalt og verificeret som kørende Windows-tjeneste.
- Docker bruges kun til det isolerede PrestaShop-testmiljø; ProductSyncs egen udviklingsdatabase forbliver den lokale MySQL-installation.

Den officielle Node.js-oversigt viste ved kontrollen Node 24.22.2 som LTS. Versionsnummeret er tidsafhængigt og skal kontrolleres igen på installationstidspunktet.

## Godkendte beslutninger

- Node 24 LTS er repositoryets understøttede hovedversion.
- Node-installationen er opdateret til 24.22.2 LTS og verificeret fra en ny proces.
- MySQL installeres lokalt på Windows og anvendes uden Docker i den første udviklingsfase.
- MySQL 8.4.13 er installeret som tjenesten `MySQL84` med automatisk opstart.
- WSL 2 og Docker Desktop er installeret til et reproducerbart PrestaShop-testmiljø.

## Praktisk bemærkning

MySQLs `bin`-mappe er føjet til brugerens Windows `PATH`. Den eksisterende Codex-proces havde ved kontrollen endnu ikke genindlæst miljøvariablen, men posten blev verificeret i brugerens permanente miljø.

## ProductSync-database

- Databasen `productsync_dev` er oprettet med `utf8mb4` og den valgte MySQL 8.4-collation.
- Den lokale bruger `productsync_app` er oprettet med rettigheder afgrænset til `productsync_dev`.
- Brugeren verificerede login med `productsync_app` og kørte `SELECT DATABASE();`, som returnerede `productsync_dev`.
- Root-password og app-password er ikke delt med Codex og må ikke skrives i repositoryet.
- API-workspacets forbindelseskontrol er gennemført med succes via den ignorerede lokale `.env`-fil.
- Den tomme Kysely-migrationsrunner er gennemført og rapporterer, at migrationerne er ajour.

## PrestaShop-testmiljø

- PrestaShop 9.2 kører i Docker sammen med en separat MySQL 8.0-container.
- Butikken er kun publiceret lokalt på `http://localhost:8080`; testdatabasens porte publiceres ikke mod Windows.
- PrestaShop bruger både et lokalt webnetværk og et internt databasenetværk. Databasen er kun tilsluttet det interne netværk.
- Installation, butiksadgang, den genererede administrationsadresse og administratorlogin er verificeret.
- Lokale credentials ligger i `infra/prestashop/.env`, som ignoreres af Git.
