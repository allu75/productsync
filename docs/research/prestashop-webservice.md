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

Det verificerer forbindelse, autentifikation og read-only-adgang til produktressourcen. Det verificerer på dette trin endnu ikke oprettelse, opdatering eller billeder.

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

## Varianter og lager

Demo-produkt 1 havde otte `combinations`, seks `product_option_values` og ni `stock_availables`. Relationerne blev verificeret gennem ressourcerne:

- `combinations`
- `product_option_values`
- `product_options`
- `stock_availables`

Hver kombination havde to egenskabsværdier: én størrelse og én farve. Kombinationerne dækkede størrelserne S, M, L og XL samt farverne White og Black, i alt otte varianter.

Lagerrelationen bruger `stock_available.id_product_attribute`:

- værdien `0` repræsenterede hovedproduktets samlede lagerpost,
- værdierne `1`–`8` pegede på kombinationerne med samme id.

Hver af de otte demo-varianter havde lagerantal 300. Adapterens read-only-funktion sammenkobler kombination, egenskabsgruppe, egenskabsværdi og lagerpost og validerer alle fire svar med Zod.

Kombinationens `price` og `weight` blev observeret som tillæg til hovedproduktets værdier. De navngives derfor `priceImpact` og `weightImpact` i adapterresultatet og må ikke behandles som variantens endelige pris eller vægt.

## Produkt- og variantbilleder

Demo-produkt 1 havde billed-id 1 og 2, og `id_default_image` var 1. Kombinationernes `associations.images` viste følgende mønster:

- kombination 1, 3, 5 og 7 brugte billede 2,
- kombination 2, 4, 6 og 8 brugte billede 1.

Det bekræfter, at billeder tilhører produktet, mens kombinationer refererer til relevante produktbilleder. ProductSync skal derfor bevare både produktets billedliste, standardbilledet og variantrelationerne; et billede må ikke modelleres som en uafhængig kopi pr. variant.

Selve billedet blev hentet read-only fra `/api/images/products/1/1` efter særskilt `GET`-rettighed til `images`. Svaret var HTTP 200, `image/jpeg` og 63.862 bytes.

Den tekniske billedfunktion:

- sender nøglen i `Authorization`-headeren,
- accepterer kun GIF, JPEG og PNG,
- afviser tomme billeder og billeder over 10 MB,
- returnerer bytes i hukommelsen og skriver ikke automatisk til disk.

Dette ændrer ikke den godkendte feltpolitik: eksisterende PrestaShop-billeder er beskyttede og må ikke automatisk overskrives af leverandørdata.

## Kategorier, producent og leverandør

Demo-produkt 1 havde standardkategori 4 og kategorirelationerne 2, 3 og 4. Ressourceopslag viste hierarkiet:

1. Home (id 2, parent 1)
2. Clothes (id 3, parent 2)
3. Men (id 4, parent 3 og produktets standardkategori)

Produktets `id_manufacturer=1` pegede på `Studio Design`, og `id_supplier=1` pegede på `Fashion supplier`. Alle returnerede poster var aktive.

Adapterfunktionen bevarer kategoriens `parentId` og markeringen af standardkategorien. Producent og leverandør returneres som nullable relationer: PrestaShop-værdien `0` eller et tomt opslag bliver `null` og må ikke erstattes af opdigtede standarddata.

Kategorier læses som beskyttet PrestaShop-kontekst. Denne afprøvning giver ikke leverandørdata ret til automatisk at ændre produktets kategorier.

## Pagination, filtrering og fejlklassificering

Produktlisten understøtter nu kontrollerede sider med:

- et nulbaseret `offset`,
- en `limit` mellem 1 og 100,
- et valgfrit eksakt referencefilter.

Den verificerede forespørgsel med offset 0 og limit 2 returnerede de to første demo-produkter og `hasMore=true`. Et eksakt filter på `demo_1` returnerede ét produkt. Tegn, der ændrer PrestaShops filtersyntaks (`[`, `]`, `|`, `,` og `%`), afvises i denne eksakte filterfunktion før netværkskaldet.

Et fælles request-lag anvender som udgangspunkt 10 sekunders timeout og klassificerer fejl uden at inkludere API-nøgle eller response body:

| Situation | Kategori | Må genforsøges senere |
|---|---|---:|
| HTTP 401/403 | `authentication` | Nej |
| HTTP 404 | `not_found` | Nej |
| HTTP 429 | `rate_limited` | Ja |
| HTTP 5xx | `server` | Ja |
| Timeout | `timeout` | Ja |
| Netværksfejl | `network` | Ja |

`retryable=true` udløser ikke automatisk et genforsøg. Det er metadata til den senere job- og genforsøgspolitik, hvor idempotens, maksimalt antal forsøg og ventetid skal fastlægges.

Alle nuværende read-only-kald bruger request-laget: forbindelse, produktliste, varianter, lager, egenskaber, billeder, kategorier, producenter og leverandører. De eksisterende live-checks returnerede samme resultater efter migreringen. Opgaven om samlet fejlhåndtering forbliver åben, indtil skriveoperationer og delvise kørselsfejl også er designet og testet.

## Sprog og lokaliserede felter

Testmiljøet havde ét aktivt sprog: `English (English)` med ISO-kode `en` og id 1. Produktets `name` og `description_short` blev returneret som almindelig tekst både uden sprogparameter og med `language=1`, fordi installationen kun har ét sprog.

MVP'en bruger ét eksplicit valgt aktivt målsprog pr. PrestaShop-forbindelse. Forbindelsesopsætningen skal:

1. hente sproglisten med credentials,
2. vise aktive sprog,
3. kræve valg af ét målsprog,
4. gemme det valgte id på forbindelsen.

Produktnavne, beskrivelser, kategorinavne og variantegenskabernes gruppe-/værdinavne hentes med `language={valgtId}`. Dermed afhænger adapteren ikke skjult af PrestaShops standardsprog. Det lokale miljø bruger id 1, men id'et må ikke hardcodes for andre forbindelser.

Flere oversættelser af samme produkt er en mulig senere udvidelse. Det vil kræve sprogbevidst mapping, feltvise konflikter pr. sprog og ændringer i UI og datamodel og er derfor ikke et MVP-krav.

## Versionsregistrering og kompatibilitetsgrænse

En autentificeret Webservice-respons indeholder HTTP-headeren `PSWS-Version`. PrestaShops kernekode sætter headeren til den installerede `_PS_VERSION_`, og den officielle Webservice-klient anvender samme header til versionskontrol:

- [PrestaShop `WebserviceRequest`](https://github.com/PrestaShop/PrestaShop/blob/develop/classes/webservice/WebserviceRequest.php)
- [PrestaShop Webservice library](https://github.com/PrestaShop/PrestaShop-webservice-lib/blob/master/PSWebServiceLibrary.php)

Adapteren læser og validerer headeren uden yderligere Webservice-rettigheder. Den lokale live-kontrol observerede version 9.2.1.

Kompatibilitet registreres pr. operationstype. Kun den konkret testede version 9.2.1 er i dette spike verificeret til både læsning og skrivning. Manglende eller ugyldig version afvises. Andre syntaktisk gyldige versioner registreres som ikke-verificerede, og skriveoperationer blokeres, før produktdata læses eller ændres. Det gælder også referenceversionen 1.7.8.11 og fremtidige versioner, indtil relevante operationer er testet særskilt.

## Kontrolleret skrive-spike

Den første skriveoperation blev afprøvet mod PrestaShop 9.2.1 med en separat lokal nøgle, som kun havde `GET` og `PATCH` til `products`. Den eksisterende read-only-nøgle blev ikke udvidet.

Spiket anvendte et dedikeret, inaktivt standardprodukt med referencen `PRODUCTSYNC-WRITE-TEST`. Forløbet:

1. verificerede installationsversionen før produktopslag,
2. fandt præcis ét produkt med den faste testreference,
3. afviste produktet, hvis det var aktivt,
4. læste den oprindelige `description_short`,
5. læste produktet igen og stoppede, hvis værdien var ændret,
6. sendte en minimal XML-`PATCH` med kun produkt-id og det valgte sprogs `description_short`,
7. læste og verificerede den midlertidige værdi,
8. gendannede den oprindelige værdi med en ny `PATCH`,
9. læste og verificerede gendannelsen.

Live-kørslen lykkedes for testprodukt 20. Salgspris, EAN, kategorier, billeder og øvrige produktfelter indgik ikke i XML-anmodningen.

PrestaShop 8/9 dokumenterer delvise opdateringer med `PATCH`. PrestaShop 1.7-dokumentationen beskriver derimod fuld opdatering med `PUT`; skrive-spiket dokumenterer derfor kun skriveadfærd for den testede 9.2.1-installation. Read-only-kompatibilitet og skrivekompatibilitet skal rapporteres separat.

## Produktskema og observerede oprettelsesstandarder

PrestaShop 9.2.1 returnerede 69 direkte produktfelter i `/api/products?schema=blank`. Det tilsvarende `schema=synopsis` markerede:

- `price` som det eneste påkrævede topniveau-felt,
- `new`, `manufacturer_name` og `quantity` som read-only.

Dette er Webservice-skemaets tekniske minimum og er ikke i sig selv en tilstrækkelig ProductSync-oprettelsesplan. Den [officielle PrestaShop 9-produktguide](https://devdocs.prestashop-project.org/9/webservice/tutorials/create-product-az/) sender flere identitets-, type-, butiks-, kategori- og lokaliserede felter ved oprettelse.

Det manuelt oprettede, inaktive standardprodukt med referencen `PRODUCTSYNC-WRITE-TEST` havde følgende observerede værdier:

| Felt | Værdi |
|---|---|
| Produkt-id | 20 |
| Pris | `0.000000` |
| Aktiv | `false` |
| Standardkategori | 2 (`Home` i testmiljøet) |
| Standardbutik | 1 |
| Afgiftsregelgruppe | 0 |
| Produkttype | `standard` |
| Tilstand/state | `true` |
| Synlighed | `both` |
| Kan bestilles | `true` |
| Vis pris | `true` |

`state` blev returneret som et tal i JSON, mens de øvrige undersøgte booleske produktfelter blev returneret som tekstværdierne `0` eller `1`. Adapterens validering afspejler denne observerede forskel eksplicit.

At Back Office anvender `visibility=both`, `available_for_order=true` og `show_price=true` er ikke automatisk ProductSyncs ønskede kladdepolitik. Produktet er beskyttet af `active=false`, men en senere oprettelsesplan bør tage eksplicit stilling til mere konservative værdier, den lokale kategori, afgiftsregler og salgspris frem for blindt at kopiere standarderne.

Den godkendte ProductSync-planbygger anvender derfor `active=0`, `visibility=none`, `available_for_order=0`, `show_price=0` og `price=0`. Den kræver eksplicitte lokale id'er for kategori, butik og afgiftsregelgruppe samt godkendt reference, navn, URL-navn og produkttype. EAN, billeder og leverandørfelter er ikke en del af den første oprettelses-payload. Planbyggeren er en ren funktion og sender ikke selv data til PrestaShop.

### Kontrolleret live-oprettelse

Det første live-spike brugte en fast reference `PRODUCTSYNC-CREATE-TEST`. Før `POST` kontrollerede adapteren version 9.2.1 og søgte eksakt efter referencen. PrestaShop returnerede i dette tilfælde et tomt topniveau-array `[]` frem for `{ "products": [] }`. Adapteren normaliserer nu specifikt det tomme array til en tom side, men afviser ikke-tomme ukendte topniveau-arrays.

Skrivenøglen fik midlertidigt `POST` til `products`; `PUT`, `DELETE` og øvrige ressourcer var fortsat afvist. Der blev sendt præcis én anmodning uden automatisk genforsøg. PrestaShop oprettede produkt 21, hvorefter adapteren læste det tilbage via den faste reference og verificerede hele den restriktive kladdepolitik.

Efter forsøget blev `POST`-rettigheden fjernet igen. Produkt 21 forbliver inaktivt testdata og kan senere slettes manuelt i Back Office. Spiket dokumenterer, at den valgte minimale payload virker mod PrestaShop 9.2.1; det dokumenterer ikke et færdigt produktionsflow med audit, brugerens godkendelse, varianter eller delvis fejlhåndtering.

## Read-only matchdestinationsindeks

Det sideinddelte produktkatalog og kombinationsadapteren blev samlet i et read-only destinationsindeks til den generiske matchmotor. Standardprodukter repræsenteres med produkt-id og `variantId=null`. For produkter med kombinationer anvendes kun kombinationernes egne EAN- og referenceværdier som variantdestinationer.

Den lokale kontrol mod PrestaShop 9.2.1 læste 21 produkter og dannede 49 destinationer:

- 10 standardprodukter,
- 39 kombinationer.

Kontrollen foretog ingen skriveoperationer. Den bekræftede samtidig, at PrestaShop kan returnere et tomt topniveau-array, når et produkt ikke har kombinationer. Adapteren accepterer kun det tomme array som en tom liste og afviser fortsat andre ukendte svarformer.

## Sikkerhed og afgrænsning

- API-nøglen behandles som et password og må ikke indsættes i URL'er, logs, dokumentation eller commits.
- ProductSyncs lokale API-nøgle placeres i den Git-ignorerede `apps/api/.env`.
- HTTP accepteres kun i det lokale, isolerede testmiljø. En ekstern eller produktionslignende installation skal bruge HTTPS.
- Rettigheder udvides kun, når en konkret adapteroperation skal afprøves.

## Fælles timeout- og fejlgrænse

Alle nuværende HTTP-operationer i PrestaShop-adapteren går gennem `requestPrestaShop`. Det gælder produkt-, variant-, billede-, sprog-, katalog-, versions- og friskhedslæsning samt de understøttede `PATCH`- og `POST`-operationer. Grænsen:

- afbryder som standard efter 10 sekunder,
- klassificerer timeout og netværksfejl som midlertidige og mulige at genforsøge,
- skelner autentifikation, validering, manglende ressource, rate limiting, serverfejl og uventet status,
- viser ikke rå svar eller API-nøglen i den klassificerede fejl.

Ved udførelse omsætter både beskrivelses- og produktoprettelsesorkestratoren adapterfejlen til en stabil `PRESTASHOP_*`-kode og gemmer handlingen som fejlet, før den samlede kørselsstatus beregnes. Uventede interne fejl gemmes med en generisk besked uden den oprindelige fejldetalje. En handling, der fejler, overskriver ikke registrerede succeser, og det eksisterende genforsøg kopierer kun tidligere `failed` eller `blocked` handlinger.

Afslutningen gælder de operationer, som findes i MVP'en. En fremtidig adapteroperation skal fortsat bruge den fælles requestgrænse og have en særskilt semantisk test af uklar ekstern sluttilstand, friskhed og idempotens, før den kan aktiveres.

## Observeret Docker-særtilfælde

PrestaShops statusside rapporterer, at `http://localhost:8080/api` ikke kan nås fra selve containeren. Det skyldes, at `localhost:8080` inde i containeren ikke er den publicerede Windows-port. Ekstern adgang fra Windows-browseren er verificeret og returnerer det forventede XML-svar.

## Næste undersøgelser

1. Udvid ikke skrive-spiket til generel synkronisering, før ændringsplan, brugerens godkendelse, audit og delvis fejlhåndtering er implementeret.
2. Sammenlign kun med PrestaShop 1.7.8.11, hvis den supplerende kompatibilitetstest prioriteres.

## Read-only friskhedskontrol

Den første adapterkobling genlæser `description` fra `/api/products/` med eksakt `filter[id]`, eksplicit sprog og JSON-format. Værdien sendes til ændringsplanens generiske friskhedskontrol, som sammenligner med den godkendte før-værdi.

Koblingen er foreløbig begrænset til standardproduktets beskrivelse. Felter med enheder, associationer eller kombinationssemantik understøttes ikke, før deres mapping er dokumenteret. Den lokale kommando `npm.cmd run prestashop:freshness -w @productsync/api` udfører to læsninger af det dedikerede testprodukt og ingen skrivning.

Den første live-kørsel viste, at enkeltprodukt-endpointets JSON-format afveg fra listeformatet. Læsningen blev derfor flyttet til `/api/products/` med et eksakt `filter[id]`, samme validerede `products`-struktur som adapterens øvrige produktlæsninger og kontrol af præcis ét forventet produkt. Den efterfølgende live-kørsel genlæste produkt 20 og gav status `ready` uden skrivning.

## Afgrænset beskrivelsesexecutor

Den første egentlige executor er begrænset til en godkendt plan med præcis én ændring af `description` på et standardprodukt. Den verificerer PrestaShop-versionen, genlæser før-værdien, anvender den eksisterende friskhedskontrol og sender kun `PATCH`, hvis værdien stadig svarer til planen.

Patchen indeholder kun produkt-id og den lokaliserede beskrivelse i XML. Efter skrivning genlæses beskrivelsen; en teknisk succesrespons er ikke i sig selv nok til at registrere handlingen som gennemført. Kombinationsbeskrivelser, andre felter, produktoprettelser og planer med flere handlinger er fortsat eksplicit afvist. Foreløbig er forløbet kun verificeret med simulerede API-svar og har ikke udført en ny live-skrivning.

Den samlede API-testsuite bestod efter implementeringen med 37 testfiler og 214 tests.

Ved genoptagelse læser executoren beskrivelsen før en eventuel ny patch. Hvis værdien allerede svarer til den godkendte målværdi, returneres succes med markering af, at ingen ny skrivning blev udført. Denne regel er specifik for den idempotente beskrivelsesmålværdi og kan ikke uden videre overføres til eksempelvis lagerjusteringer eller andre ikke-idempotente operationer.

### Forberedt live-diagnose

Live-diagnosen bruger skrive-nøglen og kræver det eksplicitte flag `--confirm-live-write`. Før planlægning slår den den faste reference `PRODUCTSYNC-WRITE-TEST` op og kræver, at produktet er inaktivt. Den aktuelle `description` bliver planens forventede før-værdi, mens den nye værdi er en tidsstemplet ProductSync-testtekst.

En vellykket kørsel efterlader den nye beskrivelse på testproduktet og bevarer alle auditposter i ProductSyncs MySQL-database. Der foretages ikke automatisk rollback eller oprydning af live-sporet.

Før live-kørslen bestod den fulde API-testsuite med 38 testfiler og 222 tests.

Den eksplicit bekræftede live-kørsel `description-live-run-1793658192488` opdaterede derefter `description` på det inaktive testprodukt 20. Executoren genlæste og verificerede målværdien, kørslen sluttede som gennemført, og auditposterne blev bevaret i ProductSync-databasen. Dette dokumenterer den første komplette vertikale vej fra godkendt plan til verificeret ekstern ændring og lokalt resultatspor.
