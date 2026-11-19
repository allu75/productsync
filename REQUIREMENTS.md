# Kravspecifikation for ProductSync

## Dokumentets formål

Kravspecifikationen beskriver, hvilket problem ProductSync skal løse, for hvem og under hvilke kvalitetskrav. Den skal styre afgrænsning, design, implementering, test og evaluering.

Kravene udvikles iterativt. Ubekræftede antagelser markeres tydeligt og må ikke behandles som endelige krav, før de er undersøgt eller godkendt.

## Problemformulering

> Hvordan kan en webbaseret integrationsløsning designes og udvikles til at understøtte pålidelig synkronisering af leverandørdata med PrestaShop, samtidig med at eksisterende produktdata beskyttes, og brugeren understøttes i at identificere og håndtere datakonflikter?

## Statusmarkering

- **Bekræftet:** Aftalt eller dokumenteret.
- **Antagelse:** Foreløbig forståelse, der skal valideres.
- **Åbent:** Kræver undersøgelse eller beslutning.

## 1. Problem og kontekst

### Bekræftet

- Leverandørdata skal kunne modtages som CSV eller XML.
- Data skal synkroniseres med produkter i PrestaShop.
- Eksisterende produktdata skal beskyttes mod utilsigtet overskrivning.
- Brugeren skal kunne identificere og håndtere datakonflikter.
- Løsningen skal være en selvstændig webapplikation med stærk UI/UX.
- Den generiske integrationsmotor skal holdes adskilt fra den konkrete PrestaShop-adapter.

### Foreløbig problembeskrivelse

Leverandørdata kan have andre feltnavne, formater og værdier end de eksisterende produktdata i PrestaShop. En direkte import kan derfor skabe forkerte match, ugyldige værdier eller utilsigtet overskrivning. ProductSync skal skabe et kontrolleret forløb, hvor data indlæses, valideres, normaliseres, matches og sammenlignes, før godkendte ændringer sendes til PrestaShop.

### Skal undersøges

- Hvilke konkrete problemer eller fejl opstår i den nuværende arbejdsgang?
- Hvor ofte importeres leverandørdata, og hvor store er filerne typisk?
- Hvilke dele af processen kræver mest tid eller skaber størst risiko?

### Nuværende arbejdsgang — referencecase fra praktik

**Kilde:** Brugerens erfaring fra praktik med PrestaShop og leverandørdata.

1. En ejer eller medarbejder identificerer produkter, der skal oprettes eller opdateres.
2. Personen finder produktdata på leverandørens side.
3. Personen vurderer og overfører oplysningerne manuelt.
4. Produktdata tastes eller kopieres ind i PrestaShop.

Arbejdsgangen bruges som konkret referencecase for krav og evaluering. ProductSync skal fortsat designes generisk, så løsningen ikke bliver bundet til én bestemt virksomhed eller leverandørs hjemmeside.

### Foreløbige konsekvenser — skal valideres

Den manuelle overførsel kan sandsynligvis medføre:

- stort tidsforbrug ved mange produkter eller felter,
- risiko for taste- og kopieringsfejl,
- uensartet behandling af produktdata,
- manglende overblik over, hvilke værdier der er ændret,
- risiko for utilsigtet overskrivning af lokalt vedligeholdte værdier.

Punkterne er analytiske antagelser og skal understøttes af konkrete eksempler, observationer, interview eller evaluering, før de beskrives som dokumenterede problemer i rapporten.

### Observerede produktdata i referencecasen

**Kilde:** Brugerens praktikerfaring og skærmbilleder fra en leverandørs produktvisning.

I praksikken blev som udgangspunkt alle tilgængelige og relevante produktoplysninger overført, herunder billeder. Skærmbillederne viser følgende datakategorier:

- produktnavn og brand,
- produktbeskrivelse,
- produktvarianter,
- variantattributter som farve og diameter,
- leverandørens varenummer/SKU,
- EAN,
- leverandørpris og vejledende udsalgspris,
- aktuel lagerstatus og oplysning om indgående lager,
- tekniske specifikationer som hårdhed, profil, materiale, kugleleje og akseldiameter,
- pakkemængde,
- fysiske mål: dybde, bredde og højde,
- volumen og vægt,
- et eller flere produkt- og variantbilleder.

Listen beskriver feltlandskabet i referencecasen og er ikke automatisk lig med MVP'ens feltliste. Varianter, billeder, lagerdata og frie tekniske attributter har hver deres kompleksitet og skal prioriteres særskilt.

### Empirisk XML-referencekatalog

Et Centrano XML-katalog downloadet 30. oktober 2026 er analyseret i `docs/research/centrano-catalog-analysis.md`.

- 7.198 produkt-/variantposter.
- 2.646 grupper identificeret med `group_id`.
- 7.198 unikke modeller/SKU'er.
- 7.010 unikke, gyldige EAN-værdier og 188 poster uden EAN.
- Op til 40 poster i samme produktgruppe.
- Feedet indeholder pris, vejledende pris, lagerindikator og dimensioner, men ikke beskrivelser, billeder, kategorier eller tekniske specifikationer.

Kataloget anvendes som realistisk reference for struktur, datakvalitet og kapacitet, men må ikke gøre den generiske motor afhængig af Centrano-feltnavne.

### Afgrænsning af begrebet "generisk"

Andre leverandører kan anvende helt andre:

- element- og kolonnenavne,
- XML-hierarkier og CSV-opbygninger,
- identifikatorer og grupperingsmetoder,
- enheder, valutaer og talformater,
- måder at repræsentere varianter, billeder, lager og specifikationer på.

ProductSyncs generiske motor må derfor ikke have forretningslogik, der direkte forventer Centranos `group_id`, `model`, `in_stock` eller andre kildespecifikke felter. Disse navne hører hjemme i en leverandørprofil og mappes til neutrale interne begreber som produktgruppe, variant-SKU og leverandørlager.

"Generisk" betyder i bachelorversionen, at flere dokumenterede CSV/XML-strukturer kan forbindes med samme normaliserede model gennem konfiguration og mapping. Det betyder ikke, at ProductSync uden opsætning kan forstå enhver vilkårlig XML- eller CSV-fil.

Generiskhed betyder heller ikke udokumenteret kompatibilitet med alle PrestaShop-versioner. Den generiske motor skal være uafhængig af PrestaShop, mens adapteren må håndtere platforms- og versionsspecifikke forskelle. PrestaShop 9.2 er det primære tekniske testmål. PrestaShop 1.7.8.11 dokumenterer referencecasens kontekst og kan anvendes som supplerende kompatibilitetstest.

MVP'en synkroniserer lokaliserede felter til ét aktivt målsprog, som vælges pr. PrestaShop-forbindelse. Flere oversættelser af samme produkt kan tilføjes senere, hvis tiden tillader det, men er ikke et krav til MVP'en.

Første udkast til den fælles model og MVP-feltliste findes i `docs/architecture/normalized-product-model.md`. Modellen skal valideres gennem kravarbejde, mappingeksempler og wireframes, før den omsættes til kode eller database.

### Kravmæssige observationer

- Ét leverandørprodukt kan repræsentere flere varianter med egne identifikatorer, attributter, lageroplysninger og eventuelt billeder.
- Nogle felter er strukturerede og forholdsvis generiske, eksempelvis EAN, vægt og mål.
- Tekniske specifikationer kan variere mellem produktkategorier og kræver derfor en fleksibel attributmodel eller en klart afgrænset MVP.
- Billeder er eksterne ressourcer og kræver beslutninger om kilde, download, format, dubletter, rækkefølge og beskyttelse af eksisterende billeder.
- Lagerstatus kan bestå af både aktuel beholdning og forventet fremtidig tilgængelighed og må derfor ikke reduceres til ét uklart tekstfelt uden en bevidst mapping.
- Prisfelter kræver tydelig betydning, valuta, momsbehandling og regler for, om en leverandørpris må påvirke en salgspris.

## 2. Interessenter og aktører

### Primær aktør — understøttet af referencecase

**Ejer eller medarbejder med ansvar for webshopprodukter**

Personen har ansvar for at vedligeholde produkter i PrestaShop og overfører i referencecasen manuelt data fra leverandørens side. I ProductSync skal personen kunne importere leverandørdata, gennemgå foreslåede ændringer og træffe beslutninger om match og konflikter.

### Mulige øvrige interessenter

- Webshop- eller virksomhedsejer, som er afhængig af korrekte produktdata.
- Kunder, som indirekte påvirkes af priser, beskrivelser og lagerdata.
- Leverandører, som leverer produktfeeds.
- Teknisk administrator eller udvikler, som konfigurerer integrationen og undersøger fejl.

### Åbne spørgsmål

- Skal "ejer eller medarbejder" opdeles i forskellige roller, eller har de samme ansvar i bachelorversionen?
- Er der flere brugerroller med forskellige rettigheder?
- Hvem konfigurerer feltmapping og matchregler?
- Hvem må godkende og gennemføre en synkronisering?
- Findes der konkrete personer, som kan interviewes eller deltage i brugertest?

## 3. Systemgrænse

### ProductSync skal som udgangspunkt

- modtage og læse CSV- og XML-filer,
- validere og normalisere leverandørdata,
- lade brugeren konfigurere eller kontrollere feltmapping,
- hente relevante eksisterende produkter fra PrestaShop,
- matche leverandørprodukter med eksisterende produkter,
- identificere forskelle og konflikter,
- præsentere ændringer og konflikter forståeligt,
- registrere brugerens beslutninger,
- sende godkendte ændringer gennem PrestaShop-adapteren,
- registrere resultat, fejl og nødvendig historik.

### Uden for den foreløbige systemgrænse

- At være et komplet PIM- eller ERP-system.
- Integration til flere webshopplatforme i bachelorversionen.
- Ukontrolleret automatisk overskrivning af alle produktfelter.
- Betaling, abonnementer og avanceret organisation/tenant-håndtering.
- Avanceret automatiseret jobafvikling, medmindre kravanalysen viser et nødvendigt behov.

## 4. Primært end-to-end-brugerflow

1. Brugeren vælger eller opretter en leverandørkonfiguration.
2. Brugeren uploader en CSV- eller XML-fil.
3. Systemet validerer filen og viser forståelige fejl.
4. Leverandørfelter forbindes med ProductSyncs normaliserede produktfelter.
5. Systemet henter relevante eksisterende produkter fra PrestaShop.
6. Systemet forsøger at matche importerede og eksisterende produkter.
7. Brugeren gennemgår sikre, tvetydige og manglende match.
8. Systemet sammenligner feltværdier og identificerer konflikter.
9. Brugeren accepterer, afviser eller justerer foreslåede ændringer.
10. Systemet viser en samlet ændringsplan før udførelse.
11. Brugeren godkender synkroniseringen.
12. ProductSync sender de godkendte ændringer til PrestaShop.
13. Brugeren ser resultat, fejl og historik for kørslen.

Flowets overordnede rækkefølge blev godkendt på baggrund af low-fidelity-wireframes 2026-10-30. Detaljer, ordvalg og skærmopdeling kan fortsat ændres gennem brugertest og implementering. De afledte brugerhistorier findes i `docs/ux/user-stories.md`.

Tekniske begreber skal ikke uden videre anvendes som brugerrettede betegnelser. Eksempelvis er *feltmapping* krav- og domænebegrebet, mens en mere forståelig UI-tekst kan være *Tilpas leverandørdata*.

## 5. Kravkategorier

Kravene formuleres løbende, efterhånden som aktør, arbejdsgang og regler afklares.

### Funktionelle krav

Nummereres `FR-001`, `FR-002` osv. og beskriver, hvad systemet skal kunne.

### Ikke-funktionelle krav

Nummereres `NFR-001`, `NFR-002` osv. og beskriver kvaliteter som pålidelighed, brugervenlighed, sikkerhed, sporbarhed og ydeevne.

### Forretningsregler

Nummereres `BR-001`, `BR-002` osv. og beskriver regler for match, konflikter, beskyttede felter, godkendelse og synkronisering.

### Datakrav

Nummereres `DR-001`, `DR-002` osv. og beskriver nødvendige data, formater, relationer, historik og opbevaring.

## 5.1 Første validerede forretningsregler

### FR-001 — Oprettelse af nye produkter og varianter

- **Krav:** ProductSync skal kunne oprette et nyt hovedprodukt med en eller flere varianter i PrestaShop, når leverandørproduktet ikke svarer til et eksisterende produkt.
- **Begrundelse:** Referencearbejdsgangen omfatter overførsel af hele nye leverandørprodukter, ikke kun ajourføring af eksisterende produkter.
- **Prioritet:** Must
- **Kilde:** Godkendt af brugeren 2026-10-30.
- **Acceptkriterier:**
  - Givet et leverandørprodukt, som ikke er matchet med et eksisterende PrestaShop-produkt,
  - når medarbejderen vælger at oprette det som nyt,
  - så skal ProductSync kunne gruppere og vise hovedproduktet og dets varianter før oprettelse.
  - Medarbejderen skal kunne kontrollere de data, der sendes til PrestaShop, herunder variantidentifikatorer og lokalt bestemte felter.
  - Et nyt produkt skal mindst have et produktnavn, en unik hovedreference og mindst én variant med en unik SKU.
  - EAN er valgfrit og må ikke forhindre oprettelse, hvis de øvrige minimumskrav er opfyldt.
  - Ingen oprettelse må sendes til PrestaShop, før medarbejderen har godkendt den samlede oprettelsesplan.
  - Det nye produkt skal oprettes som inaktivt og må ikke være synligt for webshoppens kunder.
  - Resultatet for hovedprodukt og hver variant skal registreres, herunder eventuelle delvise fejl.
- **Status:** Valideret; PrestaShops tekniske minimumsfelter skal verificeres i testmiljøet.

### FR-002 — Manuel import af CSV og XML

- **Krav:** Medarbejderen skal kunne uploade en CSV- eller XML-fil manuelt og starte en import gennem ProductSyncs fælles importpipeline.
- **Begrundelse:** Manuel filimport er den nødvendige og afgrænsede indgang til at demonstrere validering, normalisering, matching og konfliktbehandling.
- **Prioritet:** Must
- **Kilde:** Projektets godkendte scope og brugeren, 2026-10-30.
- **Acceptkriterier:**
  - Givet en understøttet CSV- eller XML-fil,
  - når medarbejderen uploader og starter importen,
  - så skal filen valideres og sendes gennem samme normaliserings-, match- og konfliktflow.
  - Givet en fil med ugyldigt format eller indhold,
  - så skal importen afvises eller markeres delvist fejlbehæftet med forståelige fejl og placering, uden at PrestaShop ændres.
- **Status:** Valideret

### FR-003 — Hent fil fra HTTPS-URL

- **Krav:** ProductSync bør kunne hente en CSV- eller XML-fil fra en konfigureret HTTPS-URL, når medarbejderen aktivt starter hentningen.
- **Begrundelse:** URL-hentning reducerer den manuelle filhåndtering uden at kræve planlægning og baggrundskørsler i første omgang.
- **Prioritet:** Should
- **Kilde:** Godkendt prioritering, 2026-10-30.
- **Acceptkriterier:**
  - Givet en tilladt HTTPS-URL, som returnerer en understøttet fil,
  - når medarbejderen starter hentningen,
  - så skal ProductSync validere svar, filtype og størrelse og sende filen gennem samme pipeline som en manuel upload.
  - Netværks-, autentifikations- og formatfejl skal vises uden at starte en synkronisering.
- **Status:** Valideret som Should og sikkerhedsafgrænset i `docs/architecture/https-import-boundary.md`; ikke implementeret i MVP'en.

### FR-004 — Udvidelige importkilder

- **Krav:** Importarkitekturen skal have en tydelig kildegrænse, så planlagt URL-hentning, SFTP og leverandørspecifikke API-adaptere kan tilføjes senere uden at omskrive normalisering, matching og konfliktbehandling.
- **Begrundelse:** ProductSync skal være generisk, selv om bachelorversionen implementerer et begrænset antal kilder.
- **Prioritet:** Must for arkitekturgrænsen; Could/Won't for de konkrete ekstra adaptere.
- **Kilde:** Godkendt prioritering, 2026-10-30.
- **Acceptkriterier:**
  - Manuel upload og eventuel HTTPS-kilde skal levere et fælles input til den efterfølgende pipeline.
  - Parser-, match- og konfliktmoduler må ikke afhænge direkte af upload-, URL-, SFTP- eller API-specifik kode.
  - Normaliserings-, match- og konfliktmoduler må ikke afhænge af Centranos eller en anden leverandørs konkrete felt- og elementnavne.
- **Status:** Valideret

### FR-005 — Feltmapping og genbrugelig leverandørprofil

- **Krav:** Medarbejderen skal kunne forbinde felter fra en CSV- eller XML-kilde med ProductSyncs normaliserede produktfelter og gemme mappingen som en leverandørprofil til senere importer.
- **Begrundelse:** Leverandører anvender forskellige feltnavne, strukturer, enheder og værdiformater. Den efterfølgende import-, match- og konfliktlogik skal arbejde med én fælles model frem for leverandørspecifikke felter.
- **Prioritet:** Must
- **Kilde:** Godkendt af brugeren 2026-10-30.
- **Acceptkriterier:**
  - Givet en understøttet kildefil,
  - når ProductSync analyserer filen,
  - så skal medarbejderen kunne se fundne kildefelter og relevante eksempelværdier.
  - Medarbejderen skal kunne forbinde kildefelter med understøttede ProductSync-felter, og UI'et skal beskrive opgaven i et forståeligt sprog, eksempelvis som "Tilpas leverandørdata".
  - Obligatoriske felter og ugyldige eller manglende mappings skal vises før importen kan fortsætte.
  - En gyldig mapping skal kunne gemmes på en navngiven leverandørprofil og genbruges ved en senere import.
  - Hvis et forventet kildefelt mangler eller strukturen har ændret sig, skal ProductSync advare eller stoppe den berørte behandling i stedet for lydløst at levere tomme værdier.
  - Mappingen skal resultere i en forhåndsvisning af normaliserede produkter og varianter før matching.
  - Både administratorer og medarbejdere må oprette og ændre mappingen på en leverandørprofil.
  - Oprettelse og ændring af en mapping skal registreres med bruger og tidspunkt.
- **Status:** Valideret

### FR-006 — Mappingforslag og afgrænsede transformationer

- **Krav:** ProductSync bør kunne foreslå oplagte feltmappings og tilbyde et afgrænset sæt enkle transformationer, som medarbejderen aktivt bekræfter.
- **Begrundelse:** Forslag reducerer gentaget arbejde, mens menneskelig bekræftelse beskytter mod fejltolkning af leverandørfelter.
- **Prioritet:** Should
- **Kilde:** Godkendt prioritering, 2026-10-30.
- **Acceptkriterier:**
  - Kendte synonymer som `ean`, `barcode` eller `gtin` må vises som forslag til EAN, men må ikke accepteres automatisk.
  - Et forslag skal vise kildefelt, eksempelværdi og foreslået ProductSync-felt og kræve aktiv bekræftelse.
  - Enkle dokumenterede transformationer, eksempelvis kilogram til gram eller decimalkomma til decimaltal, skal vise kilde- og resultatværdi i forhåndsvisningen.
  - En transformationsfejl skal knyttes til det konkrete felt og den konkrete post.
- **Status:** Valideret som Should for automatiske mappingforslag

### FR-015 — Afgrænsede datatransformationer

- **Krav:** ProductSync skal kunne udføre et lille, dokumenteret sæt datatransformationer, som er nødvendige for at normalisere de valgte MVP-felter.
- **Begrundelse:** Leverandører kan repræsentere samme værdi forskelligt, men transformationerne skal forblive forståelige, testbare og sporbare.
- **Prioritet:** Must
- **Kilde:** Godkendt af brugeren 2026-10-30.
- **Acceptkriterier:**
  - MVP'en skal understøtte fjernelse af overflødige mellemrum og konvertering af tom tekst til en manglende værdi.
  - MVP'en skal kunne fortolke dokumenterede decimaltal med punktum eller komma.
  - MVP'en skal understøtte konfigurerede enhedskonverteringer for kilogram/gram og centimeter/millimeter.
  - MVP'en skal kunne mappe et afgrænset sæt dokumenterede ja/nej- og lagerstatusværdier til fælles interne værdier.
  - EAN og SKU skal behandles som tekst, så eksempelvis indledende nuller bevares.
  - Ved en transformation skal både oprindelig værdi og resultatværdi kunne ses i forhåndsvisningen.
  - En transformationsfejl skal knyttes til det konkrete felt og den konkrete post.
- **Status:** Valideret

### FR-016 — Afgrænset CSV-understøttelse

- **Krav:** ProductSync skal kunne importere almindelige tabelbaserede CSV-filer og omdanne rækkerne til den fælles normaliserede model.
- **Begrundelse:** CSV er et centralt leverandørformat, men MVP'en skal have en tydelig og testbar formatafgrænsning.
- **Prioritet:** Must
- **Kilde:** Godkendt af brugeren 2026-10-30.
- **Acceptkriterier:**
  - Første række skal kunne anvendes som kolonnenavne.
  - Komma og semikolon skal understøttes som separatorer.
  - Korrekt citerede værdier, herunder værdier som indeholder separatoren, skal kunne læses.
  - UTF-8 skal være det understøttede standardtegnsæt i MVP'en.
  - Hver datarække behandles som udgangspunkt som én produktvariant og kan grupperes gennem et mappet gruppefelt.
  - Kolonnenavne må ikke være hardkodet til en bestemt leverandør, men forbindes gennem leverandørprofilens mapping.
- **Status:** Valideret

### FR-017 — Afgrænset XML-understøttelse

- **Krav:** ProductSync skal kunne importere velstrukturerede XML-filer ved at identificere et gentaget element som produkt- eller variantpost og mappe værdier gennem enkle stier.
- **Begrundelse:** Leverandørers XML-strukturer varierer, og en konfigurerbar poststi gør parseren genbrugelig uden at love understøttelse af vilkårlig XML.
- **Prioritet:** Must
- **Kilde:** Godkendt af brugeren 2026-10-30.
- **Acceptkriterier:**
  - XML-filen skal være syntaktisk gyldig, før poster behandles.
  - Brugeren skal kunne vælge eller bekræfte det gentagne element, der repræsenterer en produkt- eller variantpost.
  - Enkle stier til underliggende elementer og attributter skal kunne forbindes med den normaliserede model.
  - Hver identificeret post behandles som udgangspunkt som én variant og kan grupperes gennem et mappet gruppefelt.
  - Elementnavne og stier må ikke være hardkodet til Centrano eller en anden leverandør.
- **Status:** Valideret

### FR-018 — Matchoversigt og manuel behandling

- **Krav:** ProductSync skal vise variantmatch i en filtrerbar arbejdsoversigt og kræve manuel behandling af tvetydige og ikke-matchede varianter.
- **Begrundelse:** Brugeren skal kunne kontrollere matchgrundlaget og løse usikre tilfælde uden at miste overblikket ved store importer.
- **Prioritet:** Must
- **Kilde:** Godkendt af brugeren 2026-10-30.
- **Acceptkriterier:**
  - Oversigten skelner mellem sikkert EAN-match, sikkert SKU-match, tvetydigt match, ikke matchet og manuelt bekræftet.
  - Brugeren kan filtrere varianter efter matchstatus.
  - Et sikkert match kan fortsætte til konfliktsammenligning uden en individuel manuel beslutning, men brugeren kan åbne det og kontrollere matchgrundlaget.
  - Et tvetydigt match kan ikke fortsætte som et accepteret match, før brugeren har valgt og bekræftet en destination eller ignoreret varianten.
  - For en ikke-matchet variant kan brugeren vælge en eksisterende destination, markere den til oprettelse som nyt produkt eller ignorere den.
  - Massegodkendelse eller tilsvarende massehandling må kun anvendes på sikre match og må ikke omfatte tvetydige eller ikke-matchede varianter.
  - En manuel beslutning registreres med bruger, tidspunkt, kildevariant, valgt handling og eventuel destination.
- **Status:** Valideret

### FR-019 — Feltbaseret konfliktbehandling

- **Krav:** ProductSync skal vise eksisterende og leverede feltværdier side om side og lade brugeren træffe kontrollerede beslutninger efter feltets risikokategori.
- **Begrundelse:** Felter har forskellige regler og konsekvenser. En ensartet massehandling på tværs af alle felter kan medføre utilsigtet overskrivning.
- **Prioritet:** Must
- **Kilde:** Godkendt af brugeren 2026-10-30.
- **Acceptkriterier:**
  - Ændringer grupperes efter produkt og variant.
  - Hver ændringsrække viser felt, eksisterende værdi, leverandørværdi og den valgte handling.
  - Brugeren kan som udgangspunkt vælge mellem at anvende leverandørværdien og bevare den eksisterende værdi, medmindre en strengere forretningsregel gælder.
  - Hvis brugeren ikke træffer en beslutning, er standardhandlingen at bevare den eksisterende værdi.
  - Beskyttede felter vises som låste med en forståelig forklaring og kan ikke åbnes gennem en generel massehandling.
  - Forslag om at udfylde et manglende EAN eller manglende billeder vises særskilt og kræver aktiv godkendelse.
  - Beskrivelse og indkøbspris placeres i separate godkendelsesgrupper.
  - Tekniske specifikationer, mål og vægt kan godkendes samlet inden for deres tydelige feltgruppe.
  - En massehandling må kun gælde én klart navngivet feltgruppe ad gangen og skal vise, hvor mange værdier den påvirker.
  - Beslutningerne indgår i ændringsplanen og audit-loggen.
- **Status:** Valideret

### FR-020 — Godkendelse af samlet ændringsplan

- **Krav:** ProductSync skal vise og gemme en samlet ændringsplan, som brugeren eksplicit godkender, før synkroniseringen starter.
- **Begrundelse:** Brugeren skal kunne forstå konsekvenserne samlet og opdage uafklarede eller fejlagtige handlinger, før eksterne data ændres.
- **Prioritet:** Must
- **Kilde:** Godkendt af brugeren 2026-10-30.
- **Acceptkriterier:**
  - Oversigten viser antal nye produkter, opdaterede produkter og berørte varianter.
  - Oversigten viser antal feltændringer, bevarede værdier, ignorerede poster og uafklarede konflikter.
  - Brugeren kan filtrere og åbne de enkelte planlagte handlinger.
  - Nye produkter er tydeligt markeret som oprettelse i inaktiv tilstand.
  - Planen kan ikke gennemføres, mens den indeholder blokerende uafklarede konflikter.
  - Synkronisering kræver en eksplicit handling med en entydig tekst som "Gennemfør synkronisering".
  - Den godkendte plan gemmes med bruger og tidspunkt, før udførelsen starter.
- **Status:** Valideret

### FR-021 — Fremdrift og detaljeret kørselsresultat

- **Krav:** ProductSync skal vise fremdrift under synkroniseringen og efterfølgende præsentere et filtrerbart resultat med status og forklaring for de enkelte handlinger.
- **Begrundelse:** Brugeren skal kunne følge en større kørsel og bagefter forstå præcist, hvad der blev gennemført, sprunget over eller fejlede.
- **Prioritet:** Must
- **Kilde:** Godkendt af brugeren 2026-10-30.
- **Acceptkriterier:**
  - Under kørslen vises mindst antal behandlede, gennemførte, fejlede og resterende elementer.
  - En afsluttet kørsel klassificeres som `gennemført`, `delvist gennemført` eller `fejlet` efter dokumenterede regler.
  - Resultatet kan filtreres efter mindst gennemført, sprunget over, ny konflikt og fejl.
  - Et fejlet element viser produkt eller variant, den forsøgte handling, en forståelig årsag og om muligt et anbefalet næste skridt.
  - Resultatet gemmes som del af synkroniseringshistorikken og er knyttet til den godkendte ændringsplan.
- **Status:** Valideret

### FR-022 — Eksport af kørselsresultat

- **Krav:** Medarbejderen bør kunne hente kørselsresultatet som CSV.
- **Begrundelse:** En eksport gør det lettere at undersøge mange resultater, dokumentere en kørsel og følge op uden for ProductSync.
- **Prioritet:** Should
- **Kilde:** Godkendt af brugeren 2026-10-30.
- **Acceptkriterier:**
  - Eksporten afspejler den valgte kørsel og indeholder mindst produkt/variant, handling, resultatstatus og fejlbeskrivelse, når relevant.
  - Eksporten må ikke indeholde credentials eller systemhemmeligheder.
- **Status:** Valideret som Should

### BR-012 — Beskyt mod ændringer efter planlægning

- **Regel:** ProductSync skal kontrollere den relevante aktuelle PrestaShop-værdi igen umiddelbart før en planlagt opdatering gennemføres.
- **Begrundelse:** En medarbejder eller et andet system kan have ændret værdien, efter ændringsplanen blev dannet. En ældre plan må ikke lydløst overskrive nyere arbejde.
- **Prioritet:** Must
- **Kilde:** Godkendt af brugeren 2026-10-30.
- **Acceptkriterier:**
  - Hvis den aktuelle PrestaShop-værdi stadig svarer til planens registrerede oprindelige værdi, må den godkendte opdatering fortsætte.
  - Hvis værdien har ændret sig siden planlægningen, må den planlagte ændring ikke gennemføres automatisk.
  - Den berørte ændring markeres som sprunget over på grund af en nyere konflikt og vises i kørselsresultatet.
  - Uafhængige ændringer kan fortsætte efter reglerne for fejlisolering.
  - Kontrollen og resultatet registreres i historikken.
- **Status:** Valideret; den konkrete tekniske sammenligningsstrategi skal verificeres mod PrestaShop API'et.

### Afgrænsning af XML i MVP'en

MVP'en lover ikke generel understøttelse af:

- XML namespaces,
- mixed content, hvor tekst og elementer blandes i samme felt,
- vilkårligt indlejrede eller rekursive produktstrukturer,
- transformationssprog som XPath/XSLT indtastet af brugeren,
- indlejret HTML som strukturerede produktdata.

Filer uden for afgrænsningen skal afvises med en forståelig forklaring eller kræve en senere leverandørspecifik udvidelse.

### Fælles behandling efter parsing

CSV- og XML-parserne er kun indgange til importforløbet. Efter parsing skal begge formater levere poster til samme mapping-, normaliserings-, validerings-, match- og konfliktmoduler. Ingen af de efterfølgende moduler må afhænge af, om kilden oprindeligt var CSV eller XML.

### Afgrænsning af transformationer i MVP'en

MVP'en understøtter ikke:

- vilkårlige brugerdefinerede scripts,
- automatisk valutakonvertering,
- avancerede tekstformler eller regulære udtryk indtastet af brugeren,
- skjulte transformationer uden forhåndsvisning,
- automatisk ændring af EAN eller SKU ud over en dokumenteret og sikker behandling af overflødige ydre mellemrum.

Disse muligheder er fravalgt for at holde transformationerne forståelige, testbare og sporbare.

### FR-012 — Valideringsresultat før matching

- **Krav:** ProductSync skal validere den indlæste fil, dens struktur og de enkelte normaliserede poster og vise resultatet, før matching og synkronisering fortsætter.
- **Begrundelse:** Brugeren skal kunne forstå datakvaliteten og vide, hvilke data der fortsætter, uden at en lokal fejl unødigt stopper hele importen.
- **Prioritet:** Must
- **Kilde:** Godkendt af brugeren 2026-10-30.
- **Acceptkriterier:**
  - Givet en fil med ugyldigt CSV/XML-format eller en grundstruktur, der ikke kan fortolkes sikkert,
  - når filen valideres,
  - så skal hele importen stoppes, og ingen data må sendes til PrestaShop.
  - Givet en forståelig fil med en ugyldig produkt- eller variantpost,
  - så skal den berørte post udelades eller markeres som blokeret, mens uafhængige gyldige poster fortsat kan behandles.
  - Givet en advarsel, eksempelvis manglende EAN, som ikke bryder postens minimumskrav,
  - så må posten fortsætte med en tydelig advarsel.
  - Valideringsoversigten skal vise, hvad der kan fortsætte, hvad der er udeladt, og hvorfor.
  - Brugeren skal kunne åbne en fejl og identificere den berørte post og det berørte felt, når dette kan bestemmes.
- **Status:** Valideret

### FR-013 — Forståelig visning af datakvalitet

- **Krav:** ProductSync skal præsentere valideringsresultatet som en oversigt og en filtrerbar liste, så medarbejderen kan finde og forstå konkrete problemer i store importer.
- **Begrundelse:** En rå teknisk fejllog er ikke tilstrækkelig for den almindelige bruger og giver ikke et brugbart overblik ved mange poster.
- **Prioritet:** Must
- **Kilde:** Godkendt af brugeren 2026-10-30.
- **Acceptkriterier:**
  - Oversigten viser antal poster, der kan fortsætte, antal postfejl og antal advarsler.
  - Brugeren kan filtrere listen efter mindst filfejl, postfejl og advarsler.
  - Hvert fund viser den berørte produkt- eller variantpost, feltet, en forståelig problembeskrivelse og om muligt en foreslået løsning.
  - Brugeren kan åbne et fund og se den relevante kildeværdi, når den findes.
  - Visningen markerer tydeligt, om hele importen er stoppet, eller om gyldige poster kan fortsætte.
- **Status:** Valideret

### FR-014 — Eksport af fejlrapport

- **Krav:** Medarbejderen bør kunne hente valideringsfund som en CSV-rapport til videre undersøgelse og eventuel rettelse ved kilden.
- **Begrundelse:** En eksport gør det lettere at arbejde med mange fejl og dele konkrete problemer med den person eller leverandør, der vedligeholder dataene.
- **Prioritet:** Should
- **Kilde:** Godkendt af brugeren 2026-10-30.
- **Acceptkriterier:**
  - Rapporten indeholder mindst postidentifikation, variantidentifikation hvis relevant, felt, klassifikation og problembeskrivelse.
  - Eksporten må ikke indeholde credentials eller andre systemhemmeligheder.
  - Rapportens indhold skal svare til den valideringskørsel, brugeren ser.
- **Status:** Valideret som Should

### FR-007 — Personlige konti og to roller

- **Krav:** ProductSync skal beskytte administrationsgrænsefladen og API'et med personlige konti og rollerne `administrator` og `medarbejder`.
- **Begrundelse:** Personlige konti gør væsentlige handlinger sporbare til den bruger, der udførte dem. To enkle roller beskytter systemkritisk konfiguration uden at indføre et omfattende rettighedssystem.
- **Prioritet:** Must
- **Kilde:** Revideret og godkendt af brugeren 2026-10-30.
- **Acceptkriterier:**
  - En ikke-autentificeret bruger må ikke kunne åbne beskyttede sider eller udføre import-, match-, godkendelses- eller synkroniseringshandlinger.
  - En bruger med en aktiv personlig konto skal kunne logge ind og ud.
  - En administrator skal kunne oprette og deaktivere brugerkonti samt tildele en af de to roller.
  - Kun en administrator må administrere brugere, PrestaShop-forbindelse, credentials og anden systemkritisk konfiguration.
  - En medarbejder skal kunne importere, behandle match og konflikter samt klargøre og gennemføre synkroniseringer inden for det godkendte flow.
  - Både administrator og medarbejder må oprette og ændre leverandørens feltmapping, når ændringen forhåndsvises og registreres i audit-loggen.
  - Loginoplysninger må ikke lagres eller logges i klartekst.
  - En udløbet eller ugyldig session skal afvises på backend, også hvis API'et kaldes uden om Vue-frontenden.
- **Status:** Implementeret og backend-verificeret for login, logout, personlige konti, roller, oprettelse og deaktivering. Frontend til brugeradministration udestår.

### Afgrænsning af brugeradministration

- Der implementeres ikke selvregistrering.
- Der implementeres ikke login via eksterne identitetsudbydere.
- Der implementeres ikke to-faktor-login i MVP'en.
- Der implementeres ikke vilkårlige roller eller rettigheder pr. produkt og felt.
- Glemt-adgangskode-flow via mail er ikke et Must-krav; administratoren kan håndtere nulstilling i MVP'en.

### FR-008 — Brugeridentitet i audit-loggen

- **Krav:** Væsentlige handlinger skal registreres med den autentificerede bruger, tidspunkt, handling, berørt objekt og resultat.
- **Begrundelse:** Sporbarhed gør det muligt at undersøge fejl, forstå beslutninger og følge op på arbejdsgange, så lignende fejl kan forebygges.
- **Prioritet:** Must
- **Kilde:** Godkendt af brugeren 2026-10-30.
- **Acceptkriterier:**
  - Import, oprettelse eller ændring af mapping, manuel matchbeslutning, konfliktløsning, godkendelse af ændringsplan og start af synkronisering skal knyttes til brugerens ID og tidspunkt.
  - For dataændringer skal loggen, hvor det er relevant, kunne vise produkt/felt samt gammel og ny værdi.
  - En deaktiveret bruger må ikke kunne udføre nye handlinger, men tidligere logposter skal fortsat bevare identiteten.
  - Adgangskoder, sessionshemmeligheder og credentials må aldrig gemmes i audit-loggen.
- **Status:** Valideret

### FR-009 — Detaljeret synkroniseringshistorik

- **Krav:** ProductSync skal gemme en detaljeret historik for hver synkroniseringskørsel med status for hvert berørt produkt, variant og felt samt gammel og ny værdi, hvor det er relevant.
- **Begrundelse:** Historikken gør det muligt at undersøge fejl, dokumentere hvad der skete og foretage en kontrolleret manuel genopretning.
- **Prioritet:** Must
- **Kilde:** Godkendt af brugeren 2026-10-30.
- **Acceptkriterier:**
  - En synkroniseringskørsel skal have et stabilt ID, tidspunkt, bruger, overordnet status og relation til den anvendte import og ændringsplan.
  - Hver planlagt ændring skal registrere, om den lykkedes, fejlede eller blev sprunget over.
  - For ændrede felter skal den tidligere og den skrevne værdi gemmes i en form, der kan vises forståeligt.
  - Fejl skal gemmes med en sikker og handlingsorienteret beskrivelse uden credentials eller andre hemmeligheder.
  - Brugeren skal kunne åbne en tidligere kørsel og se resultatet uden at genudføre den.
- **Status:** Valideret

### FR-010 — Kontrolleret rollback-plan

- **Krav:** ProductSync bør kunne danne en foreslået omvendt ændringsplan ud fra en tidligere synkronisering. Planen må kun udføres efter kontrol af aktuelle PrestaShop-værdier og medarbejderens godkendelse.
- **Begrundelse:** En rollback-plan kan reducere manuelt genopretningsarbejde uden at give falsk sikkerhed om, at eksterne API-ændringer altid kan rulles perfekt tilbage.
- **Prioritet:** Should
- **Kilde:** Godkendt af brugeren 2026-10-30.
- **Acceptkriterier:**
  - ProductSync skal sammenligne den værdi, systemet tidligere skrev, med den aktuelle værdi i PrestaShop.
  - Hvis den aktuelle værdi er ændret siden synkroniseringen, skal tilbageførslen markeres som konflikt og må ikke udføres automatisk.
  - Medarbejderen skal se gammel, skrevet og aktuel værdi og aktivt godkende sikre tilbageførsler.
  - En rollback skal registreres som en ny, sporbar kørsel og ikke slette den oprindelige historik.
- **Status:** Valideret som Should

### Afgrænsning af rollback

- ProductSync udfører ikke fuldautomatisk rollback uden medarbejderens kontrol i MVP'en.
- Nyoprettede produkter slettes ikke automatisk ved rollback; de kan forblive inaktive og håndteres manuelt.
- En række PrestaShop API-kald betragtes ikke som én garanteret databasetransaktion. Eventuel tilbageførsel består af nye, kompenserende ændringer.

### NFR-001 — Fejlisolering under synkronisering

- **Krav:** En produktspecifik fejl må ikke forhindre behandling af uafhængige hovedprodukter. Fatale fejl, som sandsynligvis påvirker resten af kørslen, skal stoppe eller pausere videre behandling.
- **Begrundelse:** Et enkelt ugyldigt produkt bør ikke blokere en stor gyldig kørsel, mens gentagelse af samme autentifikations-, forbindelses- eller systemfejl for alle produkter skaber unødvendige kald og uoverskuelig fejllogning.
- **Prioritet:** Must
- **Kilde:** Godkendt af brugeren 2026-10-30.
- **Acceptkriterier:**
  - Hele ændringsplanen skal valideres, før eksterne ændringer starter.
  - Givet en fejl, der kun vedrører ét hovedprodukt eller dets data,
  - så skal produktet markeres som fejlet eller delvist lykkedes, mens næste uafhængige hovedprodukt behandles.
  - Hvis oprettelse af et hovedprodukt fejler, skal afhængige varianter markeres som sprunget over og må ikke oprettes uden deres hovedprodukt.
  - Givet en fatal fejl som ugyldig autentifikation, utilgængelig PrestaShop, gentagne serverfejl eller tab af ProductSyncs databaseforbindelse,
  - så skal resten af kørslen stoppes eller pauses, og ikke-behandlede elementer markeres som ikke udført.
  - Kørslen skal afsluttes med optælling og detaljer for lykkedes, delvist lykkedes, fejlede, sprunget over og ikke udførte elementer.
- **Status:** Valideret

### NFR-002 — Importkapacitet for referencekatalog

- **Krav:** ProductSync skal kunne analysere og validere en import med mindst 7.500 variantposter uden at ændre PrestaShop, før brugeren godkender en ændringsplan.
- **Begrundelse:** Det analyserede referencekatalog indeholder 7.198 poster. En mindre kapacitetsgrænse ville gøre løsningen uegnet til den konkrete referencecase.
- **Prioritet:** Must
- **Kilde:** Analyse af Centrano XML-katalog, 2026-10-30.
- **Acceptkriterier:**
  - En testfil med mindst 7.500 repræsentative poster skal kunne parses, valideres og normaliseres uden datatab eller ukontrolleret programfejl.
  - Systemet skal vise fremdrift eller tydelig behandlingsstatus, hvis operationen ikke opleves øjeblikkelig.
  - Fejl i enkelte poster skal rapporteres med placering og må ikke skjule det samlede resultat.
  - Den konkrete tidsgrænse fastsættes efter en tidlig prototype og måling i udviklingsmiljøet.
- **Status:** Valideret på datamængde; målbart tidskrav er åbent.

### FR-011 — Kontrolleret genforsøg

- **Krav:** Medarbejderen skal kunne vælge fejlede eller ikke-udførte elementer til et nyt, kontrolleret genforsøg uden at genudføre succesfulde ændringer.
- **Begrundelse:** Genforsøg reducerer manuelt arbejde efter midlertidige eller produktspecifikke fejl og beskytter samtidig allerede gennemførte ændringer mod dobbeltbehandling.
- **Prioritet:** Must
- **Kilde:** Godkendt af brugeren 2026-10-30.
- **Acceptkriterier:**
  - Kun elementer med en genforsøgsegnet status må vælges.
  - ProductSync skal genvalidere den aktuelle PrestaShop-tilstand og vise eventuelle nye konflikter før genforsøget.
  - Medarbejderen skal godkende den nye ændringsplan.
  - Det nye forsøg skal have sin egen kørselshistorik og relation til det oprindelige forsøg.
  - Succesfulde elementer fra den oprindelige kørsel må ikke genudføres som en skjult del af genforsøget.
- **Status:** Valideret

### Præcisering af genforsøg

- Et genforsøg oprettes som en ny kørsel og knyttes til den oprindelige kørsel.
- Brugeren kan vælge relevante fejlede eller ikke-udførte elementer.
- Allerede gennemførte ændringer må ikke udføres igen som en utilsigtet del af genforsøget.
- Den nye kørsel anvender de normale sikkerhedskontroller, herunder kontrol af aktuelle PrestaShop-værdier.

### Afgrænsning af mapping i MVP'en

- Én realistisk CSV-struktur og én afgrænset XML-struktur skal kunne demonstreres end-to-end.
- Vilkårlig brugerprogrammering eller scripts til transformationer implementeres ikke.
- Automatisk mapping uden medarbejderens kontrol implementeres ikke.
- En universel visuel designer til enhver mulig XML-struktur implementeres ikke.
- Generiskhed demonstreres med mindst én realistisk CSV-struktur og én strukturelt anderledes XML-struktur, som begge ender i samme normaliserede model.

### Prioritering af importkilder

| Importkilde | Prioritet | Bachelorversion |
|---|---|---|
| Manuel CSV/XML-upload | Must | Implementeres |
| HTTPS-URL startet af medarbejderen | Should | Implementeres efter stabilt kerneflow, hvis tiden tillader det |
| Planlagt automatisk hentning fra URL | Could | Udvidelsespunkt |
| SFTP | Could | Udvidelsespunkt |
| Almindelig FTP | Won't | Implementeres ikke |
| Leverandørspecifikt API | Won't | Implementeres ikke, medmindre ét konkret API senere vælges som afgrænset prototype |

### BR-010 — Nye produkter oprettes inaktive

- **Regel:** Alle nye produkter, som ProductSync opretter i PrestaShop i MVP'en, skal oprettes som inaktive. ProductSync må ikke publicere eller aktivere dem. Medarbejderen foretager den endelige kontrol og aktivering direkte i PrestaShop.
- **Begrundelse:** Leverandørdata indeholder ikke nødvendigvis webshoppens korrekte salgspris, kategorier, tekster eller øvrige publiceringsvalg. Inaktiv oprettelse forhindrer, at ufuldstændige eller fejlagtige produkter bliver synlige for kunder.
- **Prioritet:** Must
- **Kilde:** Godkendt af brugeren 2026-10-30.
- **Acceptkriterier:**
  - Givet en godkendt oprettelsesplan for et nyt produkt,
  - når ProductSync opretter produktet og dets varianter i PrestaShop,
  - så skal hovedproduktet være inaktivt efter oprettelsen,
  - og ProductSync må ikke ændre det til aktivt som en del af samme eller en senere automatisk kørsel.
  - Resultatvisningen skal tydeligt oplyse, at produktet kræver kontrol og aktivering direkte i PrestaShop.
- **Status:** Valideret

### BR-013 — Nye produkter oprettes med en restriktiv kladdepolitik

- **Regel:** Et nyt produkt, som ProductSync opretter, skal ud over at være inaktivt have `visibility=none`, `available_for_order=false` og `show_price=false`. Den teknisk påkrævede pris sættes til 0 som placeholder og må ikke komme fra leverandørens salgspris. Navn, URL-navn, hovedreference, kategori, afgiftsregelgruppe og produkttype skal fremgå af den godkendte oprettelsesplan. Butiks-id hentes fra forbindelsen. EAN og billeder medtages kun efter eksplicit godkendelse.
- **Begrundelse:** En restriktiv kladde begrænser konsekvensen af manglende lokale forretningsdata og utilsigtet aktivering. Den adskiller tekniske standardværdier fra de værdier, en medarbejder skal fastlægge.
- **Prioritet:** Must
- **Kilde:** Godkendt af brugeren 2026-11-01 efter analyse af PrestaShop 9.2.1-skema og Back Office-standarder.
- **Acceptkriterier:**
  - Givet en godkendt oprettelsesplan for et nyt produkt,
  - når ProductSync danner og sender oprettelsen,
  - så skal produktet være inaktivt, skjult, ikke kunne bestilles og ikke vise placeholder-prisen,
  - og kategorien, afgiftsregelgruppen og butikken skal komme fra godkendte lokale forbindelses- eller planværdier frem for leverandørens data eller hardcodede globale id'er.
  - EAN eller billeder må kun indgå, hvis medarbejderen har godkendt dem eksplicit.
- **Status:** Valideret; teknisk POST-spike er endnu ikke gennemført.

### BR-011 — Tre niveauer af importvalidering

- **Regel:** Valideringsfund klassificeres som `filfejl`, `postfejl` eller `advarsel`.
- **Prioritet:** Must
- **Kilde:** Godkendt af brugeren 2026-10-30.
- **Konsekvenser:**
  - En **filfejl** betyder, at filen eller dens nødvendige grundstruktur ikke kan fortolkes sikkert, og hele importen stoppes.
  - En **postfejl** betyder, at et konkret produkt eller en variant ikke kan behandles sikkert; posten isoleres, mens uafhængige gyldige poster kan fortsætte.
  - En **advarsel** betyder, at posten kan fortsætte, men at brugeren skal gøres opmærksom på en mulig mangel eller usikkerhed.
  - Klassifikationen skal bestemmes af dokumenterede valideringsregler og må ikke afhænge alene af brugergrænsefladen.
- **Status:** Valideret

### BR-001 — Beskyttede felter på eksisterende produkter

- **Regel:** Leverandørdata må ikke overskrive et eksisterende PrestaShop-produkts salgspris, EAN, kategorier eller billeder.
- **Begrundelse:** Felterne vedligeholdes lokalt og kan have en forretningsmæssig betydning, som leverandørens data ikke afspejler.
- **Prioritet:** Must
- **Kilde:** Brugerens praktikerfaring, 2026-10-30.
- **Acceptkriterier:**
  - Givet et eksisterende PrestaShop-produkt med salgspris, EAN, kategorier og billeder,
  - og en import med andre værdier for et eller flere af disse felter,
  - når systemet danner en ændringsplan,
  - så må ændringsplanen ikke indeholde opdateringer af de beskyttede felter,
  - og brugeren skal kunne se, at felterne er beskyttede eller udeladt.
- **Status:** Valideret

### BR-002 — Udfyldning af manglende beskyttede felter

- **Regel:** Hvis EAN eller billeder mangler på et eksisterende PrestaShop-produkt, må ProductSync foreslå at udfylde feltet fra leverandørdata, men kun efter et sikkert produktmatch og eksplicit godkendelse fra en medarbejder. Salgspris og kategorier må ikke udfyldes fra leverandørdata.
- **Begrundelse:** Manglende EAN og billeder kan suppleres uden at erstatte lokale værdier, men fejl kan stadig knytte data til det forkerte produkt. Salgspris og kategorier afspejler webshoppens egne forretningsbeslutninger og kan ikke udledes direkte af leverandørens data.
- **Prioritet:** Must
- **Kilde:** Godkendt af brugeren 2026-10-30.
- **Acceptkriterier:**
  - Givet et sikkert matchet eksisterende produkt med tomt EAN-felt,
  - og leverandørdata med et gyldigt EAN,
  - når systemet viser ændringsforslaget,
  - så skal medarbejderen aktivt godkende EAN, før det indgår i ændringsplanen.
  - Givet et sikkert matchet eksisterende produkt uden billeder,
  - og leverandørdata med et eller flere billeder,
  - når systemet viser ændringsforslaget,
  - så skal medarbejderen kunne gennemgå og aktivt godkende billederne, før de indgår i ændringsplanen.
  - Givet et eksisterende produkt med en eksisterende EAN-værdi eller eksisterende billeder,
  - så må leverandørdata ikke erstatte eller fjerne disse værdier.
  - Givet et eksisterende produkt uden salgspris eller kategorier,
  - så må ProductSync ikke udfylde felterne fra leverandørdata.
- **Status:** Valideret

### BR-003 — Leverandørstyrede produktoplysninger

- **Regel:** Tekniske specifikationer, mål og vægt må indgå som almindelige ændringsforslag for sikkert matchede produkter. Brugeren skal kunne gennemgå forskellene og godkende dem enkeltvis eller samlet, før de kommer med i ændringsplanen.
- **Begrundelse:** Felterne beskriver objektive produktegenskaber, hvor leverandøren normalt er en relevant autoritativ kilde, men mapping- eller datafejl skal fortsat kunne opdages før synkronisering.
- **Prioritet:** Must
- **Kilde:** Godkendt af brugeren 2026-10-30.
- **Acceptkriterier:**
  - Givet et sikkert matchet produkt med forskellige tekniske specifikationer, mål eller vægt,
  - når brugeren gennemgår importen,
  - så skal eksisterende og foreslåede værdier vises forståeligt,
  - og værdierne må først indgå i ændringsplanen efter brugerens godkendelse.
  - Brugeren skal kunne godkende relevante ændringer samlet uden at godkende beskyttede felter.
- **Status:** Valideret

### BR-004 — Beskrivelse og indkøbspris kræver særskilt godkendelse

- **Regel:** Ændringer af eksisterende produktbeskrivelse eller indkøbspris skal behandles som særskilte konflikter og kræve aktiv godkendelse. Salgsprisen er fortsat beskyttet og må ikke påvirkes.
- **Begrundelse:** Beskrivelsen kan være oversat eller lokalt tilpasset, mens leverandørens pris kan afhænge af valuta, moms, rabatter og andre betingelser.
- **Prioritet:** Must for beskrivelse; Should for indkøbspris i MVP'en.
- **Kilde:** Godkendt af brugeren 2026-10-30.
- **Acceptkriterier:**
  - Givet en eksisterende beskrivelse og en afvigende leverandørbeskrivelse,
  - så skal begge værdier vises, og ingen ændring må vælges uden aktiv godkendelse.
  - Givet en afvigende indkøbspris,
  - så skal leverandørværdien vises særskilt fra salgsprisen med kendt valuta og prisgrundlag,
  - og den må ikke ændre salgsprisen.
- **Status:** Valideret; indkøbsprisens valuta- og momsregler er åbne.

### BR-005 — Lagerstatus er informativ i MVP'en

- **Regel:** Leverandørens lagerstatus må importeres, normaliseres og vises, men må ikke opdatere PrestaShops lagerbeholdning i MVP'en.
- **Begrundelse:** Leverandørlager og webshoppens lokale beholdning er forskellige størrelser. En sikker opdatering kræver yderligere regler for beholdning, reserveringer, opdateringsfrekvens og datadatering.
- **Prioritet:** Must som informationsfelt; Won't som automatisk lageropdatering i MVP'en.
- **Kilde:** Godkendt af brugeren 2026-10-30.
- **Acceptkriterier:**
  - Givet importeret leverandørlager,
  - når brugeren gennemgår et produkt,
  - så må lagerinformationen vises med tydelig kilde og eventuelt tidspunkt,
  - men ændringsplanen må ikke indeholde en opdatering af PrestaShops lagerbeholdning.
- **Status:** Valideret

### BR-006 — Synlig ændringsplan før synkronisering

- **Regel:** Ingen leverandørbaseret produktændring må udføres, før brugeren har set og godkendt en samlet ændringsplan.
- **Begrundelse:** En forhåndsvisning gør konsekvenserne forståelige og understøtter beskyttelse af eksisterende produktdata.
- **Prioritet:** Must
- **Kilde:** Afledt af problemformuleringen og godkendt feltpolitik, 2026-10-30.
- **Acceptkriterier:**
  - Givet en import med godkendte ændringsforslag,
  - når brugeren går videre til synkronisering,
  - så skal systemet vise hvilke produkter og felter der ændres, gamle og nye værdier samt udeladte/beskyttede felter,
  - og ingen ændring må sendes til PrestaShop før brugerens eksplicitte godkendelse.
- **Status:** Valideret

### BR-007 — Prioriteret produktmatch

- **Regel:** ProductSync forsøger først at matche på EAN, derefter på varenummer/SKU og til sidst gennem manuel vurdering. Automatisk match kræver ét entydigt resultat uden modstridende identifikatorer.
- **Begrundelse:** EAN var den primære identifikator i referencecasens arbejdsgang, mens SKU/varenummer fungerede som sekundær identifikator. Manuel vurdering er nødvendig, når data mangler eller er tvetydige.
- **Prioritet:** Must
- **Kilde:** Brugerens praktikerfaring, 2026-10-30.
- **Acceptkriterier:**
  - Givet et gyldigt leverandør-EAN, som svarer entydigt til ét PrestaShop-produkt, og ingen modstridende SKU-oplysning,
  - når matching gennemføres,
  - så klassificeres resultatet som et sikkert EAN-match.
  - Givet intet anvendeligt EAN-match og et varenummer/SKU, som svarer entydigt til ét PrestaShop-produkt,
  - så klassificeres resultatet som et sikkert SKU-match.
  - Givet at EAN og SKU peger på forskellige produkter, eller at en identifikator giver flere kandidater,
  - så klassificeres resultatet som tvetydigt og må ikke accepteres automatisk.
  - Givet at hverken EAN eller SKU giver et entydigt match,
  - så klassificeres produktet som ikke matchet og sendes til manuel vurdering.
  - Givet at en medarbejder vælger et produkt manuelt,
  - så registreres valget og matchgrundlaget, før ændringsforslag kan godkendes.
- **Status:** Valideret

### BR-008 — Matching udføres på variantniveau

- **Regel:** ProductSync skal matche den enkelte leverandørvariant med den tilsvarende PrestaShop-kombination. Hver variant kan have eget EAN, SKU/varenummer, attributter, lagerinformation og andre værdier.
- **Begrundelse:** Farve, størrelse eller diameter kan skabe varianter med forskellige identifikatorer. Et match alene på hovedproduktet kan derfor knytte data til den forkerte kombination.
- **Prioritet:** Must
- **Kilde:** Brugerens praktikerfaring og viste leverandøreksempel, 2026-10-30.
- **Acceptkriterier:**
  - Givet et leverandørprodukt med flere varianter,
  - når matching gennemføres,
  - så skal hver variant få sit eget matchresultat.
  - Givet at én variant matches sikkert og en anden er tvetydig eller ikke matchet,
  - så må den usikre variant ikke arve den sikre variants match.
  - Matchgrundlaget skal registreres for hver variant.
- **Status:** Valideret

### BR-009 — Varianter skal kunne grupperes uden leverandørens hovedreference

- **Regel:** ProductSync skal kunne repræsentere et hovedprodukt med varianter, selv når leverandøren kun leverer identifikatorer på variantniveau og ikke en fælles hoved-EAN eller hoved-SKU. I MVP'en skal medarbejderen bekræfte grupperingen og indtaste en intern hovedreference manuelt.
- **Begrundelse:** Referencecasen indeholder produkter, hvor varianterne har egne referencer, men leverandøren ikke nødvendigvis leverer en fælles reference til hovedproduktet.
- **Prioritet:** Must
- **Kilde:** Brugerens praktikerfaring, 2026-10-30.
- **Acceptkriterier:**
  - Givet flere varianter, som hører til samme produkt, men ingen leveret hovedreference,
  - så skal brugeren kunne gruppere dem under én intern hovedreference,
  - og den interne reference må ikke erstatte eller forveksles med varianternes EAN eller SKU.
  - Den indtastede hovedreference skal valideres for nødvendig form og unikhed, før den accepteres.
  - Gruppens oprindelse og eventuelle manuelle beslutning skal kunne spores.
  - Produktgruppen skal have et separat stabilt internt ID, som ikke afhænger af hovedreferencen.
- **Status:** Valideret

### Observeret lokal konvention for hovedreference

I referencecasen oprettede ejer/medarbejder selv en hovedreference, når leverandøren ikke leverede en. Eksempel:

```text
Variantreference: 259600120
Intern hovedreference: 259600000
```

Konventionen må ikke implementeres som en universel regel. Det er endnu ikke dokumenteret, at de sidste cifre altid repræsenterer varianten, eller at andre leverandører anvender samme nummersystem. I en generisk løsning skal en sådan afledning derfor enten konfigureres pr. leverandør eller foreslås og bekræftes manuelt.

I MVP'en implementeres ingen automatisk afledning. Leverandørspecifikke regler for forslag eller automatisk dannelse klassificeres som en senere `Could`-udvidelse.

### Matchresultater i brugergrænsefladen

Systemet skal som minimum skelne mellem:

- **Sikkert EAN-match:** ét entydigt match uden modstridende data.
- **Sikkert SKU-match:** ét entydigt match, når EAN ikke gav et anvendeligt resultat.
- **Tvetydigt match:** flere kandidater eller modstrid mellem EAN og SKU.
- **Ikke matchet:** ingen kandidat fundet.
- **Manuelt bekræftet:** medarbejderen har valgt og bekræftet destinationen.

Navn og øvrige produktdata kan vises som støtte ved manuel vurdering, men må ikke alene skabe et automatisk sikkert match i MVP'en.

### Afledte krav og åbne afgrænsninger

- Beskyttelsen skal håndhæves i backend og må ikke afhænge alene af, hvad brugergrænsefladen skjuler.
- EAN kan muligvis anvendes til produktmatch uden at være et felt, som systemet må opdatere.
- Leverandørpris skal holdes adskilt fra PrestaShops salgspris.
- Det skal afklares, hvilke værdier der anvendes til salgspris, EAN, kategorier og billeder ved oprettelse af helt nye produkter.
- Det skal verificeres, om PrestaShop API'et teknisk kræver yderligere felter ved inaktiv oprettelse; eventuelle tekniske standardværdier må ikke forveksles med godkendte forretningsværdier.
- Adapteren skal registrere eller kontrollere den observerede PrestaShop-version og må ikke påstå verificeret kompatibilitet med ikke-testede versioner.
- Det skal defineres, hvordan EAN og SKU normaliseres uden at ændre identifikatorernes betydning.
- Det skal afklares, hvordan leverandørens indkøbspris angiver valuta, moms og eventuelle rabatbetingelser.
- Det skal afklares, hvilke tekniske specifikationer der modelleres struktureret i MVP'en, og hvilke der håndteres som fleksible attributter.
- HTTPS-filimportens URL-politik, filstørrelse, timeout og autentifikationsgrænse er defineret i `docs/architecture/https-import-boundary.md`; funktionen er ikke implementeret i MVP'en.
- Det skal defineres, hvilke ProductSync-felter der er obligatoriske for henholdsvis matching, opdatering og oprettelse.
- Det skal vælges, hvilke enkle transformationstyper MVP'en konkret understøtter.

## 5.2 Foreløbige succeskriterier

Succeskriterierne operationaliserer problemformuleringens tre centrale begreber og skal bruges til at planlægge test, brugerevaluering og projektets endelige vurdering. De kan præciseres, når testmiljø, tekniske begrænsninger og deltagere til brugertest er kendt.

### Pålidelig synkronisering

ProductSync betragtes som tilstrækkeligt pålidelig i bachelorprojektets afgrænsning, når:

- kun ændringer fra en eksplicit godkendt og gemt ændringsplan sendes til PrestaShop,
- gennemførte ændringer svarer til ændringsplanen eller tydeligt rapporteres som sprunget over eller fejlet,
- produktspecifikke fejl isoleres, uden at resultatet for andre uafhængige produkter skjules eller forvrænges,
- alle planlagte handlinger får en tydelig slutstatus,
- genforsøg ikke skaber utilsigtede dobbeltændringer,
- en import med mindst 7.500 repræsentative poster kan parses, normaliseres og valideres uden datatab eller nedbrud.

Der fastsættes ikke et vilkårligt tidsmål, før der findes et kendt testmiljø og en målt baseline. Behandlingstid og ressourceforbrug skal dokumenteres sammen med testmiljøet.

### Beskyttelse af eksisterende produktdata

Eksisterende data betragtes som tilstrækkeligt beskyttet, når:

- salgspris, EAN, kategorier og billeder ikke overskrives i strid med den godkendte feltpolitik,
- manglende EAN og billeder kun kan udfyldes efter sikkert match og aktiv godkendelse,
- den eksisterende værdi bevares, når brugeren ikke har valgt en ændring,
- nyere ændringer i PrestaShop opdages før skrivning og den ældre planlagte ændring springes over,
- de relevante automatiserede og manuelle sikkerhedstests medfører nul utilsigtede ændringer af beskyttede felter,
- gammel og ny værdi, beslutning, resultat, tidspunkt og ansvarlig bruger kan spores, hvor det er relevant.

Kriteriet om nul utilsigtede ændringer gælder de definerede testcases og er ikke i sig selv en påstand om, at software aldrig kan indeholde fejl.

### Understøttelse af konflikthåndtering

Brugeren betragtes som tilstrækkeligt understøttet, når realistiske evalueringsopgaver viser, at brugeren kan:

- identificere berørt produkt, variant og felt,
- sammenligne eksisterende værdi og leverandørværdi,
- forstå hvorfor en beslutning eller handling er nødvendig,
- acceptere, afvise, ignorere eller udskyde ændringen efter de gældende regler,
- kontrollere konsekvensen i den samlede ændringsplan,
- finde resultatet og relevante fejl efter synkroniseringen.

Evalueringen skal registrere opgavegennemførelse, observerede problemer, behov for hjælp og deltagernes forklaringer eller oplevelse. Ved få deltagere rapporteres resultaterne deskriptivt og kvalitativt; de fremstilles ikke som statistisk generaliserbare.

### Sporbarhed fra kriterium til evidens

| Begreb | Primær evidens |
|---|---|
| Pålidelig synkronisering | Automatiserede tests, integrationstest, fejlscenarier, kapacitetsmåling og kørselsresultater |
| Beskyttelse af data | Tests af feltpolitik, ændringsplan, kontrol mod nyere værdier og audit-log |
| Understøttelse af brugeren | Opgavebaseret brugertest, observationer, interviewspørgsmål og UX-fund |

## 6. Kravskabelon

```markdown
### FR-001 — Kort titel

- **Krav:** Systemet skal ...
- **Begrundelse:** Hvorfor er kravet nødvendigt?
- **Prioritet:** Must | Should | Could | Won't
- **Kilde:** Interview, problemformulering, teknisk begrænsning eller beslutning
- **Acceptkriterier:**
  - Givet ...
  - Når ...
  - Så ...
- **Status:** Udkast | Valideret | Implementeret | Verificeret
```

## 7. Prioriteringsmetode

- **Must:** Nødvendigt for at besvare problemformuleringen eller gennemføre det primære flow.
- **Should:** Vigtigt og forventet, men løsningen kan demonstreres uden.
- **Could:** Nyttigt, hvis tiden tillader det.
- **Won't:** Bevidst uden for bachelorversionen; kan være relevant senere.

## 8. Første afklaringsrunde

Før de konkrete krav skrives, skal følgende afklares:

1. Den faktiske primære bruger og brugerens ansvar.
2. Den nuværende arbejdsgang uden ProductSync.
3. Konkrete problemer, fejl og risici i arbejdsgangen.
4. Typiske leverandørfiler, produktfelter og datamængder.
5. Hvilke PrestaShop-data der må og ikke må ændres.
6. Hvad et sikkert produktmatch betyder i praksis.
7. Hvad brugeren skal kunne beslutte ved en konflikt.
8. Hvilke resultater der skal til, før løsningen kan kaldes pålidelig.

## 9. Sporbarhed

Når kravene er valideret, kobles de til:

- relevante beslutninger i `DECISIONS.md`,
- opgaver i `TASKS.md`,
- tests og acceptscenarier,
- evaluering og relevante afsnit i bachelorrapporten.

## 10. Ændringslog

| Dato | Ændring |
|---|---|
| 2026-10-30 | Første struktur oprettet med kendt kontekst, foreløbig aktør og brugerflow. |
| 2026-10-30 | Referencecase fra praktik tilføjet: manuel overførsel fra leverandørside til PrestaShop udført af ejer/medarbejder. |
| 2026-10-30 | Observerede produktfelter fra leverandørvisning tilføjet, inklusive varianter, lager, tekniske specifikationer, mål og billeder. |
| 2026-10-30 | BR-001 tilføjet: salgspris, EAN, kategorier og billeder er beskyttede på eksisterende produkter. |
| 2026-10-30 | BR-002 valideret: manglende EAN og billeder kan foreslås efter sikkert match og manuel godkendelse; salgspris og kategorier udfyldes ikke. |
| 2026-10-30 | BR-003–BR-006 valideret: specifikationer/mål/vægt kan godkendes, beskrivelse og indkøbspris kræver særskilt godkendelse, lager er informativt, og alle ændringer vises i en ændringsplan. |
| 2026-10-30 | BR-007 valideret: match prioriteres efter EAN, SKU/varenummer og manuel vurdering. |
| 2026-10-30 | BR-008 valideret og BR-009 delvist valideret: match sker pr. variant, og varianter skal kunne grupperes uden en leveret hovedreference. |
| 2026-10-30 | BR-009 færdigvalideret: manuel gruppering og hovedreference i MVP'en; automatiske leverandørregler udskydes. |
| 2026-10-30 | FR-001 valideret på hovedniveau: MVP'en skal kunne oprette nye hovedprodukter og varianter i PrestaShop. |
| 2026-10-30 | BR-010 valideret: nye produkter oprettes altid inaktive og publiceres ikke automatisk. |
| 2026-10-30 | BR-010 præciseret: endelig kontrol og aktivering sker direkte i PrestaShop. |
| 2026-10-30 | FR-001 præciseret: navn, unik hovedreference og mindst én variant med unik SKU er minimum for inaktiv oprettelse; EAN er valgfrit. |
| 2026-10-30 | FR-002–FR-004 valideret og importkilder prioriteret med MoSCoW. |
| 2026-10-30 | FR-005–FR-006 valideret: gemt feltmapping er Must; forslag og enkle transformationer er Should. |
| 2026-10-30 | FR-007 først formuleret med ét fælles administrativt login. |
| 2026-10-30 | FR-007 revideret og FR-008 tilføjet: personlige konti, to roller og brugeridentitet i audit-loggen. |
| 2026-10-30 | FR-009–FR-010 valideret: detaljeret historik er Must; kontrolleret rollback-plan er Should; fuldautomatisk rollback fravælges. |
| 2026-10-30 | NFR-001 og FR-011 valideret: produktspecifikke fejl isoleres, fatale fejl stopper/pauser, og fejlede elementer kan genforsøges kontrolleret. |
| 2026-10-30 | Centrano XML-reference analyseret; NFR-002 fastsætter mindst 7.500 poster pr. import. |
| 2026-10-30 | Generiskhed præciseret: leverandørfelter isoleres i mappingprofiler; vilkårlige filer forstås ikke automatisk. |
| 2026-10-30 | Det overordnede low-fidelity-flow blev godkendt; brugerhistorier blev samlet i `docs/ux/user-stories.md`, og UI-terminologi blev markeret som foreløbig. |
| 2026-10-30 | FR-012 og BR-011 valideret: filfejl stopper hele importen, postfejl isoleres, og advarsler tillader fortsat behandling. |
| 2026-10-30 | FR-013–FR-014 valideret: filtrerbar datakvalitetsvisning er Must, og CSV-eksport af fejlrapport er Should. |
| 2026-10-30 | FR-005–FR-008 præciseret: begge roller må ændre leverandørmapping; forslag kræver bekræftelse, resultatet forhåndsvises, og ændringer auditeres. |
| 2026-10-30 | FR-006 og FR-015 afgrænser mappingforslag og simple, synlige transformationer; scripts, valutakonvertering og avancerede brugerformler er fravalgt i MVP'en. |
| 2026-10-30 | FR-016–FR-017 valideret: CSV og XML har en tydelig MVP-afgrænsning og leverer begge til samme normaliserede behandlingsforløb. |
| 2026-10-30 | FR-018 valideret: filtrerbar matchoversigt, individuel behandling af usikre match og massehandlinger kun for sikre match. |
| 2026-10-30 | FR-019 valideret: feltbaseret konfliktvisning, sikker standard om at bevare eksisterende værdier og afgrænsede massehandlinger pr. feltgruppe. |
| 2026-10-30 | FR-020 og BR-012 valideret: samlet godkendt ændringsplan og ny kontrol af PrestaShop-værdien umiddelbart før opdatering. |
| 2026-10-30 | FR-021–FR-022 valideret: fremdrift, filtrerbart kørselsresultat og sammenkædede genforsøg er Must; CSV-eksport af resultatet er Should. |
| 2026-10-30 | Foreløbige målbare og evaluerbare succeskriterier fastlagt for pålidelig synkronisering, databeskyttelse og understøttelse af konflikthåndtering. |
| 2026-10-31 | Generiskhed præciseret på platformsniveau: motoren er PrestaShop-uafhængig, adapteren er versionsbevidst, 9.2 er primært testmål, og 1.7.8.11 er reference/valgfri kompatibilitetstest. |
