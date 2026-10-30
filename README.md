# ProductSync

ProductSync er et bachelorprojekt om kontrolleret synkronisering af leverandørdata med PrestaShop. Projektet udvikles som en modulær monolit med en Vue-frontend, en Express-API og delte Zod-kontrakter.

Projektets problemformulering, afgrænsning og beslutninger findes i `PROJECT.md`, `REQUIREMENTS.md` og `DECISIONS.md`.

## Forudsætninger

- Node.js 24 LTS
- npm 11 eller nyere
- MySQL 8.4 LTS
- Git

## Struktur

```text
apps/
  web/        Vue 3 + Vite
  api/        Express + TypeScript
packages/
  contracts/  Delte Zod-kontrakter og afledte TypeScript-typer
tests/
  e2e/        Playwright-scenarier
```

## Installation

```powershell
npm.cmd install
```

På Windows anvendes `npm.cmd`, hvis PowerShell blokerer det usignerede `npm.ps1`-script.

Kopiér `apps/api/.env.example` til `apps/api/.env`, når API'et får brug for databaseforbindelsen. Indsæt lokale værdier i `.env`; filen må ikke committes.

Databaseforbindelsen angives som separate lokale felter for host, port, databasenavn, bruger og password. Passwordet må aldrig skrives i dokumentation, logs eller commits.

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
