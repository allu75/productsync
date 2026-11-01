# Isoleret PrestaShop-testmiljø

Miljøet bruges til at afprøve ProductSyncs PrestaShop-adapter mod projektets primære testmål, PrestaShop 9.2. Det er adskilt fra ProductSyncs lokale MySQL-database.

## Første opstart

Kør fra repositoryets rod i PowerShell:

```powershell
Copy-Item infra/prestashop/.env.example infra/prestashop/.env
```

Åbn derefter `infra/prestashop/.env`, og erstat alle tre eksempelpasswords med forskellige lokale passwords. Værdierne må ikke deles eller committes.

Start miljøet:

```powershell
docker compose --env-file infra/prestashop/.env -f infra/prestashop/compose.yaml up -d
```

Første opstart henter container-images og installerer PrestaShop automatisk. Det kan tage flere minutter. Følg status med:

```powershell
docker compose --env-file infra/prestashop/.env -f infra/prestashop/compose.yaml ps
```

Følg om nødvendigt PrestaShop-loggen med:

```powershell
docker compose --env-file infra/prestashop/.env -f infra/prestashop/compose.yaml logs -f prestashop
```

Når installationen er klar, åbnes butikken på `http://localhost:8080`. Administrationsadressen findes i containerloggen efter den automatiske installation og bruger mail og password fra den lokale `.env`-fil.

## Stop og genstart

Stop containerne uden at slette testdata:

```powershell
docker compose --env-file infra/prestashop/.env -f infra/prestashop/compose.yaml stop
```

Start dem igen:

```powershell
docker compose --env-file infra/prestashop/.env -f infra/prestashop/compose.yaml start
```

## Slet hele testmiljøet

Følgende kommando sletter containerne og alle lokale PrestaShop-testdata i Docker-volumenerne. Brug den kun, når miljøet bevidst skal nulstilles:

```powershell
docker compose --env-file infra/prestashop/.env -f infra/prestashop/compose.yaml down --volumes
```

ProductSyncs lokale database `productsync_dev` berøres ikke af kommandoen.
