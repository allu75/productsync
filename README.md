# ProductSync

ProductSync er et bachelorprojekt om kontrolleret synkronisering af leverandørdata med PrestaShop. Projektet udvikles som en modulær monolit med en Vue-frontend, en Express-API og delte Zod-kontrakter.

Projektets problemformulering, afgrænsning og beslutninger findes i `PROJECT.md`, `REQUIREMENTS.md` og `DECISIONS.md`.

## Forudsætninger

- Node.js 24 LTS
- npm 11 eller nyere
- MySQL 8.4 LTS
- Git
- Docker Desktop med WSL 2 til det isolerede PrestaShop-testmiljø

## Struktur

```text
apps/
  web/        Vue 3 + Vite
  api/        Express + TypeScript
packages/
  contracts/  Delte Zod-kontrakter og afledte TypeScript-typer
tests/
  e2e/        Playwright-scenarier
infra/
  prestashop/ Isoleret PrestaShop 9.2-testmiljø
```

## Installation

Den samlede trin-for-trin-vejledning til en ny lokal installation, korrekt Docker-opstart og en sikker demo findes i [`docs/setup/installation-and-demo.md`](docs/setup/installation-and-demo.md).

```powershell
npm.cmd install
```

På Windows anvendes `npm.cmd`, hvis PowerShell blokerer det usignerede `npm.ps1`-script.

Kopiér `apps/api/.env.example` til `apps/api/.env`, når API'et får brug for databaseforbindelsen. Indsæt lokale værdier i `.env`; filen må ikke committes.

Databaseforbindelsen angives som separate lokale felter for host, port, databasenavn, bruger og password. Passwordet må aldrig skrives i dokumentation, logs eller commits.

`AUTH_COOKIE_SECURE` skal vælges eksplicit i `apps/api/.env`. Brug `false` ved lokal udvikling over `http://localhost`; brug `true`, når API'et tilgås gennem HTTPS. Produktionslignende miljøer må ikke anvende `false`.

## Udvikling

Start frontend og API i hver sin terminal:

```powershell
npm.cmd run dev:web
```

```powershell
npm.cmd run dev:api
```

- Frontend: `http://localhost:5173`
- API health check: `http://localhost:3000/health`
- Login-API: `POST http://localhost:3000/api/auth/login`
- Aktuel session: `GET http://localhost:3000/api/auth/session`
- Logout: `POST http://localhost:3000/api/auth/logout`
- Brugerliste: `GET http://localhost:3000/api/admin/users`
- Opret bruger: `POST http://localhost:3000/api/admin/users`
- Deaktivér bruger: `PATCH http://localhost:3000/api/admin/users/:userId/status`

Frontendens udviklingsserver videresender lokale `/api`-kald til Express på port 3000. Start derfor API'et før frontenden, når det rigtige loginflow skal afprøves. Loginvisningen anvender personlige konti, genfinder en aktiv session ved sideindlæsning og viser den validerede rolle i administrationsrammen.

En administrator kan åbne **Brugere** i venstremenuen og se en read-only oversigt over personlige konti, roller, status og oprettelsestidspunkt. Medarbejdere får ikke menupunktet. Oprettelse og deaktivering tilføjes som separate, bekræftede UI-trin.

Administratorens **Opret bruger**-formular kræver e-mail, rolle, mindst 12 tegn i adgangskoden og en identisk gentagelse. Adgangskodefelterne ryddes efter både succes og serverfejl. En vellykket oprettelse genindlæser listen og viser en bekræftelse; adgangskoden vises aldrig igen.

En aktiv konto kan deaktiveres gennem et særskilt bekræftelsestrin. Administratorens egen konto får ingen deaktiveringsknap. Efter bekræftelse genindlæses status fra serveren, og brugerens aktive sessioner tilbagekaldes; tidligere auditspor bevares.

Import-siden kan forhåndsvise en lokal CSV- eller XML-fil på højst 1 MB. CSV understøtter komma eller semikolon, mens XML kræver en enkel poststi som `catalog.product`. Hele filen valideres på serveren, men kun de første fem poster vises. Forhåndsvisningen gemmer ingen data og ændrer ikke PrestaShop.

Efter filkontrollen kan brugeren under **Forbind felter** vælge betydningen af leverandørens felter eller fravælge dem. ProductSync foreslår almindelige forbindelser og viser oprindelige samt fortolkede værdier gennem den eksisterende mappingmotor. Forbindelserne er stadig midlertidige og gemmes ikke i dette trin.

Farve og størrelse behandles som fleksible variantegenskaber med navnene `Farve` og `Størrelse`. Det samme mønster kan senere udvides med andre leverandørafhængige egenskaber uden nye faste felter i kernemodellen.

Et felt med leverandørlager kan forbindes til en informativ lagerstatus. Hver forskellig leverandørværdi får en eksplicit betydning som **På lager**, **Begrænset lager**, **Ikke på lager** eller **Ukendt**. Lageroplysningerne forhåndsvises kun og ændrer ikke beholdningen i PrestaShop.

Login-, sessions-, brugeradministrations- og synkroniseringsruterne er monteret med den lokale MySQL-database. Synkroniseringsruterne kræver en valideret session, og udførelse kræver administratorrollen samt eksplicit bekræftelse. Adgangskoder og sessionstokens må ikke kopieres til dokumentation eller logs.

Med API-serveren kørende kan det lokale autentificeringsflow verificeres uden at vise adgangskode eller cookie:

```powershell
npm.cmd run auth:http-check -w @productsync/api -- --email "DIN_EMAIL"
```

Brugeradministrationen kan tilsvarende verificeres med en midlertidig konto, der ryddes op efter kontrollen:

```powershell
npm.cmd run auth:user-admin-http-check -w @productsync/api -- --actor-email "DIN_EMAIL"
```

Den monterede synkroniseringsgrænse kan kontrolleres read-only mod gemte planer og kørsler:

```powershell
npm.cmd run sync:http-check -w @productsync/api -- --actor-email "DIN_EMAIL"
```

## Kvalitetskontrol

```powershell
npm.cmd run typecheck
npm.cmd run lint
npm.cmd run test
npm.cmd run build
npm.cmd run test:e2e
```

Playwrights Chromium-browser skal installeres én gang lokalt:

```powershell
npx.cmd playwright install chromium
```

## Databaser

Den lokale udviklingsdatabase hedder `productsync_dev`. Applikationen skal anvende en særskilt lokal bruger, som kun har rettigheder til denne database. Databasepasswords må ikke skrives i repositoryet, dokumentationen eller commits.

Fra `apps/api` kan forbindelsen, migrationerne og de genererede typer håndteres med:

```powershell
npm.cmd run db:check
npm.cmd run db:migrate
npm.cmd run db:codegen
```

Migrationer er den autoritative beskrivelse af skemaet. `db:codegen` køres efter en skemaændring og overskriver `apps/api/src/db/generated.ts` med Kyselys TypeScript-databasetyper.

## PrestaShop-testmiljø

PrestaShop og dens testdatabase kører isoleret i Docker og deler ikke database med ProductSync. Se `infra/prestashop/README.md` for første opstart, stop og kontrolleret nulstilling.

API'ets lokale `apps/api/.env` skal indeholde `PRESTASHOP_BASE_URL` og `PRESTASHOP_API_KEY`. Nøglen må ikke deles eller committes. Den aktuelle read-only-forbindelse kan kontrolleres fra repositoryets rod med:

```powershell
npm.cmd run prestashop:check -w @productsync/api
```

Et enkelt, afgrænset produktudsnit kan hentes read-only med:

```powershell
npm.cmd run prestashop:products -w @productsync/api
```

Varianter, egenskaber og lager for demo-produkt 1 kan kontrolleres read-only med:

```powershell
npm.cmd run prestashop:variants -w @productsync/api
```

Demo-produktets første billede kan hentes og valideres i hukommelsen med:

```powershell
npm.cmd run prestashop:images -w @productsync/api
```

Kategorier, producent og leverandør for demo-produkt 1 kan kontrolleres read-only med:

```powershell
npm.cmd run prestashop:catalog -w @productsync/api
```

Forbindelsens aktive sprog og valgte målsprog kan kontrolleres med:

```powershell
npm.cmd run prestashop:languages -w @productsync/api
```
