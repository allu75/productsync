# Reproducerbar lokal installation og demo

Denne vejledning starter ProductSync, den lokale applikationsdatabase og det isolerede PrestaShop 9.2-testmiljø. Alle kommandoer køres i PowerShell fra repositoryets rod, medmindre andet er angivet.

## 1. Forudsætninger

- Node.js 24 LTS og npm 11 eller nyere
- MySQL 8.4 med en kørende lokal tjeneste
- Docker Desktop med WSL 2
- Git

Kontrollér de vigtigste værktøjer:

```powershell
node --version
npm.cmd --version
mysql --version
docker version
docker compose version
```

## 2. Hent afhængigheder

```powershell
npm.cmd install
npx.cmd playwright install chromium
```

## 3. Start PrestaShop-testmiljøet

PrestaShop har sin egen MySQL-container. Den er adskilt fra ProductSyncs database og må ikke bruges som `productsync_dev`.

Ved første opstart:

```powershell
Copy-Item infra/prestashop/.env.example infra/prestashop/.env
```

Åbn `infra/prestashop/.env`, og erstat alle eksempelpasswords med lokale værdier. Start derefter containerne med den eksplicitte Compose-fil:

```powershell
docker compose --env-file infra/prestashop/.env -f infra/prestashop/compose.yaml up -d
docker compose --env-file infra/prestashop/.env -f infra/prestashop/compose.yaml ps
```

Begge services skal være startet, og databasen skal blive `healthy`. Butikken åbnes på `http://localhost:8080`. Første installation kan tage flere minutter.

Fejlen `no configuration file provided: not found` betyder normalt, at `-f infra/prestashop/compose.yaml` mangler, eller at kommandoen ikke blev kørt fra repositoryets rod.

## 4. Opret ProductSync-databasen

ProductSync bruger en lokal MySQL 8.4-database på Windows. Log ind som en lokal MySQL-administrator, og opret database og en afgrænset applikationsbruger. Vælg selv et stærkt lokalt password:

```sql
CREATE DATABASE productsync_dev
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;
CREATE USER 'productsync_app'@'127.0.0.1' IDENTIFIED BY 'VÆLG_ET_LOKALT_PASSWORD';
GRANT ALL PRIVILEGES ON productsync_dev.* TO 'productsync_app'@'127.0.0.1';
FLUSH PRIVILEGES;
```

Hvis databasen og brugeren allerede findes, skal de ikke oprettes igen.

## 5. Konfigurér API'et

```powershell
Copy-Item apps/api/.env.example apps/api/.env
```

Udfyld mindst databasefelterne og disse lokale værdier i `apps/api/.env`:

```dotenv
AUTH_COOKIE_SECURE=false
PRESTASHOP_BASE_URL=http://localhost:8080
```

Indsæt desuden de lokale PrestaShop Webservice-nøgler. `PRESTASHOP_API_KEY` er læsenøglen. `PRESTASHOP_WRITE_API_KEY` er den særskilte, mindst muligt privilegerede skrivenøgle. Ingen `.env`-fil eller nøgle må committes.

Kontrollér database og PrestaShop, og kør migrationerne:

```powershell
npm.cmd run db:check -w @productsync/api
npm.cmd run db:migrate -w @productsync/api
npm.cmd run prestashop:check -w @productsync/api
```

## 6. Opret første administrator

Dette trin anvendes kun, når brugertabellen er tom. Adgangskoden indtastes skjult to gange og skal være mindst 12 tegn.

```powershell
npm.cmd run auth:bootstrap-admin -w @productsync/api -- --email "DIN_EMAIL"
```

Efter første login oprettes øvrige personlige konti fra siden **Brugere**.

## 7. Start ProductSync

Start API'et i den første PowerShell-terminal:

```powershell
npm.cmd run dev:api
```

Vent på teksten `ProductSync API lytter på http://localhost:3000`. Kontrollér eventuelt `http://localhost:3000/health`.

Start webgrænsefladen i en anden terminal:

```powershell
npm.cmd run dev:web
```

Åbn `http://localhost:5173`, og log ind med en personlig konto.

Hvis webgrænsefladen vises, men data ikke kan hentes, skal API-terminalen kontrolleres først. En kørende frontend beviser ikke, at API eller database virker.

## 8. Kort, sikker demo

Demoen kan gennemføres uden live-skrivning til PrestaShop:

1. Log ind, og vis rolle og personlig session.
2. Åbn **Import**, og vælg `samples/csv/alternate-supplier.csv`.
3. Gennemgå filkontrol og feltforbindelser.
4. Vis produktmatch, datakonflikter og den skrivefri ændringsplan.
5. Forklar, at godkendelse og synkronisering er to separate handlinger.
6. Åbn **Synkroniseringer**, og vis planstatus, kørselshistorik og selektivt genforsøg.
7. Start ikke en live-kørsel, medmindre den er særskilt planlagt og godkendt til testmiljøet.

Den afsluttende brugertest har sin egen moderatorguide i `docs/testing/final-usability-test.md`.

## 9. Kvalitetskontrol

```powershell
npm.cmd run typecheck
npm.cmd run lint
npm.cmd run test
npm.cmd run build
npm.cmd run test:e2e
```

## 10. Stop miljøet

Stop udviklingsserverne med `Ctrl+C`. Stop PrestaShop uden at slette testdata:

```powershell
docker compose --env-file infra/prestashop/.env -f infra/prestashop/compose.yaml stop
```

Start de eksisterende containere igen med:

```powershell
docker compose --env-file infra/prestashop/.env -f infra/prestashop/compose.yaml start
```

