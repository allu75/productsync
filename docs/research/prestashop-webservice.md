# PrestaShop Webservice — første tekniske afprøvning

## Formål

Afprøvningen skal reducere risikoen ved ProductSyncs første destinationsadapter og dokumentere faktisk kompatibilitet frem for at antage, at alle PrestaShop-versioner opfører sig ens.

## Verificeret miljø

- **Dato:** 2026-10-31
- **PrestaShop:** 9.2.1, afviklet i projektets Docker-testmiljø
- **Endpoint:** `http://localhost:8080/api/`
- **Autentifikation:** HTTP Basic Authentication med webservice-nøglen som brugernavn og tomt password
- **Nøgle:** Separat lokal udviklingsnøgle; selve nøglen opbevares ikke i repositoryet
- **Rettighed ved første test:** Kun `GET` på ressourcen `products`

API-roden returnerede XML og bekræftede følgende rettigheder for `products`:

- `GET=true`
- `POST=false`
- `PUT=false`
- `PATCH=false`
- `DELETE=false`

Det verificerer forbindelse, autentifikation og read-only-adgang til produktressourcen. Det verificerer endnu ikke hentning af konkrete produktdata, oprettelse, opdatering, varianter, lager eller billeder.

ProductSyncs første tekniske forbindelseskontrol blev efterfølgende kørt mod miljøet og bekræftede samme read-only-adgang. Kontrollen validerer lokal konfiguration med Zod, sender nøglen via `Authorization`-headeren og viser ikke nøglen i succes- eller fejlbeskeder.

## Første produktudsnit

En efterfølgende forespørgsel anvendte:

- ressourcen `/api/products/`
- `display=[id,reference,name,ean13,price,active]`
- `limit=1`
- `output_format=JSON`

PrestaShop 9.2.1 returnerede HTTP 200 og ét demo-produkt. Følgende formater blev observeret:

- `id` som tal
- `reference`, `ean13`, `price`, `active` og `name` som tekst
- tom EAN som en tom tekstværdi
- aktiv-status som `"0"` eller `"1"`
- pris som decimaltekst med seks decimaler

Adapterfunktionen validerer svaret med Zod, omsætter tom reference/EAN til `null` og aktiv-status til boolean. Prisen bevares som decimaltekst for ikke at indføre binære afrundingsfejl.

## Sikkerhed og afgrænsning

- API-nøglen behandles som et password og må ikke indsættes i URL'er, logs, dokumentation eller commits.
- ProductSyncs lokale API-nøgle placeres i den Git-ignorerede `apps/api/.env`.
- HTTP accepteres kun i det lokale, isolerede testmiljø. En ekstern eller produktionslignende installation skal bruge HTTPS.
- Rettigheder udvides kun, når en konkret adapteroperation skal afprøves.

## Observeret Docker-særtilfælde

PrestaShops statusside rapporterer, at `http://localhost:8080/api` ikke kan nås fra selve containeren. Det skyldes, at `localhost:8080` inde i containeren ikke er den publicerede Windows-port. Ekstern adgang fra Windows-browseren er verificeret og returnerer det forventede XML-svar.

## Næste undersøgelser

1. Kortlæg nødvendige read-only-ressourcer for produkter, varianter, lager, kategorier, producenter, leverandører og billeder.
2. Dokumentér pagination, filtrering og fejlsvar.
3. Undersøg lokaliserede felter og variantrelationer med konkrete demo-data.
4. Opret senere en særskilt testnøgle til kontrollerede skriveoperationer i testmiljøet.
5. Sammenlign kun med PrestaShop 1.7.8.11, hvis den supplerende kompatibilitetstest prioriteres.
