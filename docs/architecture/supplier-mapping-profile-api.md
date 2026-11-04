# API til leverandørprofiler

API'et gør de versionerede leverandørprofiler tilgængelige for ProductSync-brugerfladen uden at starte en import eller skrive til PrestaShop.

## Adgang

Alle ruter kræver en aktiv personlig session. Både administratorer og medarbejdere kan læse, oprette og ændre profiler, som aftalt for leverandørmapping. Bruger-id'et til audit hentes altid fra den validerede serversession og accepteres aldrig fra requestens indhold.

## Ruter

- `GET /api/supplier-mapping-profiles` viser de aktuelle profiler.
- `GET /api/supplier-mapping-profiles/:profileId` viser én aktuel profil.
- `POST /api/supplier-mapping-profiles` opretter version 1 med et servergenereret id.
- `PUT /api/supplier-mapping-profiles/:profileId` opdaterer en profil og kræver `expectedVersion`.

Oprettelses- og opdateringsrequests valideres med samme Zod-kontrakt som mappingmotoren. Ugyldige dokumenter afvises med HTTP 422.

## Samtidige ændringer

En opdatering lykkes kun, hvis `expectedVersion` stadig svarer til databaseversionen. Hvis en anden bruger allerede har ændret profilen, returneres HTTP 409 med koden `SUPPLIER_MAPPING_PROFILE_CONFLICT`. Brugerfladen skal herefter genindlæse profilen og lade brugeren tage stilling til den nyere version.

## Sikkerhedsgrænse

API'et gemmer kun konfigurationen til fortolkning af leverandørdata. Det modtager ikke en leverandørfil, starter ikke en import og foretager ingen ændringer i PrestaShop.

Den lokale HTTP-kontrol verificerer manglende adgang uden session samt oprettelse, listevisning, detaljelæsning og opdatering til version 2 med en rigtig session og MySQL. Den midlertidige profil og dens auditposter fjernes efter kontrollen.
