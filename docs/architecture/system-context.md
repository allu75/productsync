# Systemkontekst for ProductSync

## Formål

Diagrammet viser ProductSyncs vigtigste aktører, eksterne systemer, datakilder og tillidsgrænser. Det er et kontekstdiagram, ikke et detaljeret komponentdiagram.

```mermaid
flowchart LR
  employee["Medarbejder<br/>importerer, vurderer og godkender"]
  administrator["Administrator<br/>administrerer brugere og kan udføre højrisikohandlinger"]
  supplier["Leverandørdata<br/>lokal CSV eller XML"]

  subgraph productsync["ProductSync"]
    web["Vue-webgrænseflade<br/>localhost:5173"]
    api["Express-API og domænelogik<br/>localhost:3000"]
    appdb[("ProductSync MySQL 8.4<br/>planer, beslutninger, brugere og kørsler")]

    web -->|"sessionsbeskyttede /api-kald"| api
    api -->|"validerede, transaktionelle læsninger og skrivninger"| appdb
  end

  subgraph shop["Isoleret PrestaShop-testmiljø"]
    prestashop["PrestaShop 9.2.1 Webservice<br/>localhost:8080"]
    shopdb[("PrestaShop MySQL 8.0<br/>intern Docker-database")]

    prestashop -->|"PrestaShops egen dataadgang"| shopdb
  end

  employee -->|"bruger browseren"| web
  administrator -->|"bruger browseren"| web
  supplier -->|"aktivt valgt filupload"| web
  api -->|"afgrænsede GET/PATCH/POST-kald<br/>med serveropbevaret API-nøgle"| prestashop
```

## Ansvar og grænser

### Aktører

- **Medarbejderen** kan importere leverandørdata, gennemgå match og konflikter, godkende den konkrete ændringsplan og starte egne understøttede kørsler.
- **Administratoren** har desuden brugeradministration og kan udføre handlinger, der er klassificeret som højrisiko. Rollen betyder ikke, at alle almindelige produktændringer kræver obligatorisk dobbeltgodkendelse.
- Begge anvender personlige konti. Brugeridentiteten kommer fra den servervaliderede session og ikke fra data, som browseren selv kan angive.

### Leverandørdata

- MVP'en accepterer en fil, som brugeren aktivt vælger fra sin computer.
- CSV og XML fortolkes gennem kildeadaptere og leverer data til den samme normaliserede model.
- Filen betragtes som utroværdigt input og valideres, før den kan indgå i match, konflikter eller en ændringsplan.
- Automatisk hentning fra en ekstern HTTPS-adresse er en Should-udvidelse og indgår ikke i den implementerede MVP.

### ProductSync

- Vue-klienten viser data og indsamler eksplicitte valg, men er ikke en autoritativ sikkerhedsgrænse.
- Express-API'et validerer session, rolle, request og domæneregler. Det genopbygger autoritative previews og planer fra serverdata frem for at stole på browserens kopi.
- ProductSync-databasen gemmer brugere, sessionshashes, leverandørprofiler, append-only beslutninger, uforanderlige planer, godkendelser og kørselsresultater.
- Rå adgangskoder, sessionstokens og PrestaShop-nøgler gemmes ikke i auditsporet.

### PrestaShop

- ProductSync kommunikerer kun med PrestaShop gennem den versionsbevidste adapter og Webservice-grænsen.
- Læse- og skrivenøgler opbevares på serversiden og får mindst mulige rettigheder til de operationer, som er afprøvet.
- Aktuelle destinationsværdier genlæses umiddelbart før understøttede skriveoperationer. En nyere værdi kan blokere handlingen i stedet for at blive overskrevet.
- Det lokale PrestaShop-testmiljøs MySQL-container er intern. ProductSync har ingen direkte adgang til den database.

## To databaser med forskellige formål

| Database | Ejes af | Formål | Direkte adgang fra ProductSync |
|---|---|---|---|
| `productsync_dev` | ProductSync | Identitet, konfiguration, beslutninger, planer, godkendelser, kørsler og auditspor | Ja, gennem Kysely-repositories |
| PrestaShop-databasen | PrestaShop-containeren | Webshoppens produkt-, variant- og lagerdata | Nej; kun gennem PrestaShop Webservice |

Adskillelsen er vigtig for reproducerbarhed og sikkerhed. Docker-containeren med PrestaShop erstatter ikke ProductSyncs lokale MySQL-database.

## Centrale dataforløb

1. Brugeren vælger en leverandørfil i browseren.
2. API'et validerer, normaliserer og sammenholder leverandørdata med et aktuelt read-only PrestaShop-snapshot.
3. Brugerens match- og konfliktvalg gemmes personligt og append-only i ProductSync.
4. Serveren danner en skrivefri ændringsplan med konkrete før- og efterværdier.
5. En indholdsbundet godkendelse gemmes uden at starte synkronisering.
6. En særskilt bekræftet kørsel udfører kun understøttede planhandlinger gennem PrestaShop-adapteren.
7. Status og resultat gemmes i ProductSync; delvise fejl kan danne et selektivt genforsøg uden at gentage succesfulde handlinger.

## Lokal kontra produktionslignende drift

Diagrammets porte beskriver det lokale udviklingsmiljø. Lokal HTTP accepteres kun i det isolerede miljø. Et eksternt eller produktionslignende miljø kræver blandt andet HTTPS, sikre cookies, hemmelighedshåndtering, driftsmæssig overvågning og en selvstændig sikkerhedsvurdering. Den nuværende kontekst dokumenterer derfor MVP'en og ikke et færdigt produktionsdeployment.

