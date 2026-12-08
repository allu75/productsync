# Deployment og drift

Dette dokument beskriver produktionsmiljøet for ProductSync. Hemmeligheder som adgangskoder, API-nøgler, serveradresse og SSH-nøgler må ikke skrives i repositoryet.

## Arkitektur

ProductSync kører på én Ubuntu-VPS og består af:

- Vue/Vite-frontend, bygget som statiske filer
- Express-API, administreret som en systemd-service
- MySQL 8.4 til ProductSync
- PrestaShop med en separat MySQL-database
- Caddy som reverse proxy og HTTPS-terminering
- Docker Compose til databaserne og PrestaShop

Kun port 22, 80 og 443 er offentligt tilgængelige.

ProductSync-databasen og PrestaShop er bundet til VPS’ens lokale interface:

- ProductSync MySQL: `127.0.0.1:3307`
- PrestaShop: `127.0.0.1:8080`
- Express-API: port `3000`, tilgået gennem Caddy

## Forudsætninger

Serveren anvender:

- Ubuntu 24.04 LTS
- Node.js 24
- npm 11
- Docker Engine
- Docker Compose
- Caddy
- Git

Adgang til serveren sker med en passphrase-beskyttet SSH-nøgle. Login med SSH-adgangskode og direkte root-login er deaktiveret.

## Repository

Repositoryet placeres på serveren i:

```text
/opt/productsync
```

Serveren henter repositoryet fra GitHub med en read-only deploy key.

Følgende filer må ikke commits:

```text
.env
.env.*
```

Eksempelfiler som `.env.example` må gerne versionsstyres, hvis de kun indeholder ufølsomme eksempelværdier.

## Miljøfiler

Produktionsmiljøet anvender blandt andet:

```text
/opt/productsync/apps/api/.env
/opt/productsync/infra/production/.env
```

Filerne skal ejes af en administrativ bruger og have begrænsede rettigheder:

```bash
chmod 600 /opt/productsync/apps/api/.env
chmod 600 /opt/productsync/infra/production/.env
```

Miljøfilerne indeholder blandt andet databaseoplysninger, PrestaShop Webservice-nøgler og domæneindstillinger. Deres indhold må ikke vises i dokumentation, terminaludskrifter eller commits.

## Installation og build

Kommandoerne køres fra `/opt/productsync`:

```bash
npm ci
npm run build
npm test
npm audit --omit=dev
```

Et produktionsbuild skal gennemføres uden fejl. Produktionsafhængigheder kontrolleres med `npm audit --omit=dev`.

## Docker Compose

Produktionscontainerne startes med:

```bash
cd /opt/productsync
docker compose \
  --env-file infra/production/.env \
  -f infra/production/compose.yaml \
  up -d
```

Status kontrolleres med:

```bash
docker compose \
  --env-file infra/production/.env \
  -f infra/production/compose.yaml \
  ps
```

De to databasecontainere skal være `healthy`, og PrestaShop-containeren skal være `Up`.

Logs kan undersøges uden at vise miljøfiler:

```bash
docker compose \
  --env-file infra/production/.env \
  -f infra/production/compose.yaml \
  logs --tail=100
```

## Database

ProductSync anvender databasen `productsync_dev` med en særskilt databasebruger, som kun har adgang til denne database.

Fra repositoryets rod kan forbindelsen og migrationerne kontrolleres med:

```bash
npm run db:check -w @productsync/api
npm run db:migrate -w @productsync/api
npm run db:codegen -w @productsync/api
```

Migrationerne er den autoritative beskrivelse af databaseskemaet. `db:codegen` køres efter skemaændringer og opdaterer de genererede Kysely-typer.

## Express-API

API’en kører som systemd-servicen:

```text
productsync-api.service
```

Status kontrolleres med:

```bash
sudo systemctl status productsync-api --no-pager
```

Efter et nyt build genstartes API’en med:

```bash
sudo systemctl restart productsync-api
```

Den lokale health-check kan testes med:

```bash
curl -fsS http://127.0.0.1:3000/health
```

## Caddy og HTTPS

Caddy håndterer HTTPS og videresender forespørgsler til de interne services:

- ProductSync-frontend leveres som statiske filer.
- `/api/*` og `/health` videresendes til Express-API’en.
- PrestaShop-domænet videresendes til `127.0.0.1:8080`.

Caddy-konfigurationen valideres før genindlæsning:

```bash
sudo caddy validate --config /etc/caddy/Caddyfile
sudo systemctl reload caddy
```

Status kontrolleres med:

```bash
sudo systemctl status caddy --no-pager
```

## PrestaShop Webservice

ProductSync anvender to separate PrestaShop Webservice-nøgler:

1. En read-only-nøgle til opslag og sammenligning.
2. En begrænset write-nøgle til de nødvendige skriveoperationer.

Ingen af nøglerne har DELETE-rettigheder. Oprettelse af produkter er som udgangspunkt deaktiveret med:

```text
PRESTASHOP_PRODUCT_CREATE_ENABLED=false
```

Nøglerne må kun gemmes i serverens miljøfil og en godkendt password manager.

## Firewall

UFW tillader kun:

- `22/tcp` til SSH
- `80/tcp` til HTTP
- `443/tcp` til HTTPS

Status kontrolleres med:

```bash
sudo ufw status verbose
```

Port 3000, 3307 og 8080 må ikke åbnes i firewallen.

Lokale lytteporte kontrolleres med:

```bash
sudo ss -ltnp
```

Port 3307 og 8080 skal være bundet til `127.0.0.1`.

## Backup

OVH Automated Backup er aktiveret som ekstern gendannelsesmulighed.

Derudover opretter serveren dagligt en lokal backup af:

- ProductSync-databasen
- PrestaShop-databasen
- PrestaShop-filer
- SHA-256-kontrolsummer

Backup-scriptet findes på serveren som:

```text
/usr/local/sbin/productsync-backup
```

Den automatiske kørsel styres af:

```text
productsync-backup.timer
productsync-backup.service
```

Timeren kontrolleres med:

```bash
systemctl list-timers productsync-backup.timer
```

Seneste kørsel kontrolleres med:

```bash
sudo systemctl status productsync-backup.service --no-pager
```

Backupfiler skal være større end 0 byte, og kontrolsummerne skal findes. En backup er ikke fuldt verificeret, før en gendannelse er afprøvet.

## Opdatering af applikationen

Ved deployment af en ny version:

```bash
ssh productsync-vps
cd /opt/productsync
git status --short
git pull --ff-only
npm ci
npm run build
npm test
npm audit --omit=dev
npm run db:migrate -w @productsync/api
sudo systemctl restart productsync-api
sudo systemctl reload caddy
```

Hvis Compose-konfigurationen er ændret:

```bash
docker compose \
  --env-file infra/production/.env \
  -f infra/production/compose.yaml \
  up -d
```

Efter opdateringen kontrolleres:

```bash
curl -fsS http://127.0.0.1:3000/health
sudo systemctl status productsync-api --no-pager
sudo systemctl status caddy --no-pager
```

Til sidst testes login, CSV-import, produktsammenligning og hentning af PrestaShop-produkter gennem brugergrænsefladen.

## Fejlsøgning

API-logs:

```bash
sudo journalctl -u productsync-api -n 100 --no-pager
```

Caddy-logs:

```bash
sudo journalctl -u caddy -n 100 --no-pager
```

Containerstatus:

```bash
docker ps
```

Compose-logs:

```bash
docker compose \
  --env-file infra/production/.env \
  -f infra/production/compose.yaml \
  logs --tail=100
```

Disk og hukommelse:

```bash
df -h /
free -h
```

Ved fejlsøgning må kommandoer, der udskriver miljøvariabler, adgangskoder eller API-nøgler, ikke kopieres til dokumentation eller offentlige fejlrapporter.

## Verificeret produktionsstatus

Ved den afsluttende kontrol blev følgende bekræftet:

- ProductSync kan tilgås via HTTPS.
- Login fungerer.
- CSV-import og produktsammenligning fungerer.
- ProductSync kan hente produkter fra PrestaShop.
- API’ens health-check returnerer HTTP 200.
- Databaserne er healthy.
- Caddy og ProductSync-API’en er aktive og starter automatisk.
- Kun port 22, 80 og 443 er offentligt åbne.
- Interne porte er kun bundet lokalt.
- Automatiske sikkerhedsopdateringer er aktiveret.
- Daglig backup er aktiveret.
- VPS’en har tilstrækkelig ledig diskplads og hukommelse.